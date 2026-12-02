"""Read the desktop's local project registry and its bounded thread labels."""

import json
import re
import sqlite3
import subprocess
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit
from uuid import UUID


ROLES = {
    "ideation": ("构思", "Ideation"),
    "research": ("调研", "Research"),
    "execution": ("执行", "Execution"),
    "understanding": ("理解", "Understanding"),
    "review": ("审查", "Review"),
    "project-operations": ("项目运营", "Project Operations"),
}


class CatalogError(Exception):
    """The source cannot provide a consistent, supported snapshot."""


def now():
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds")


def readonly(path):
    db = sqlite3.connect(path.as_uri() + "?mode=ro", uri=True, timeout=2)
    db.execute("PRAGMA query_only=ON")
    return db


def registry(db):
    expected = {"local-projects": "object", "project-order": "array",
                "thread-project-assignments": "object"}
    types = dict(db.execute(
        "SELECT key, json_type(value) FROM settings WHERE key IN (?,?,?)", tuple(expected)
    ))
    if types != expected:
        raise CatalogError("桌面项目设置的结构已变化")
    rows = db.execute("""
        SELECT p.key, json_extract(p.value, '$.id'), json_extract(p.value, '$.name'),
               json_extract(p.value, '$.rootPaths')
        FROM settings, json_each(settings.value) AS p WHERE settings.key='local-projects'
    """)
    projects = {}
    for key, project_id, name, raw_roots in rows:
        roots = json.loads(raw_roots) if isinstance(raw_roots, str) else None
        if (key != project_id or not isinstance(name, str) or not isinstance(roots, list)
                or not all(isinstance(r, str) and Path(r).is_absolute() for r in roots)):
            raise CatalogError("桌面项目的标识或根目录格式已变化")
        projects[key] = {"id": key, "name": name, "roots": roots}
    order = db.execute("""
        SELECT p.value FROM settings, json_each(settings.value) AS p
        WHERE settings.key='project-order' ORDER BY p.key
    """)
    ordered = dict.fromkeys([key for key, in order if key in projects] + list(projects))
    rows = db.execute("""
        SELECT a.key, json_extract(a.value,'$.projectKind'), json_extract(a.value,'$.projectId'),
               json_extract(a.value,'$.hostId')
        FROM settings, json_each(settings.value) AS a WHERE settings.key='thread-project-assignments'
    """)
    assignments = {}
    for thread_id, kind, project_id, host in rows:
        if not isinstance(kind, str) or (kind == "local" and not isinstance(project_id, str)):
            raise CatalogError("聊天归属格式已变化")
        if kind == "local" and host in (None, "local") and project_id in projects:
            if not valid_thread_id(thread_id):
                raise CatalogError("本机聊天标识格式已变化")
            assignments[thread_id] = project_id
    return [projects[key] for key in ordered], assignments


def read_registry(path):
    try:
        with closing(readonly(path)) as db:
            db.execute("BEGIN")
            return registry(db)
    except sqlite3.OperationalError as exc:
        kind = getattr(exc, "sqlite_errorname", "")
        if not path.exists():
            raise CatalogError("找不到项目设置库，请检查 --codex-home 目录") from exc
        if kind.startswith("SQLITE_CANTOPEN"):
            raise CatalogError("无法打开项目设置库，请检查 --codex-home 目录及文件读取权限") from exc
        if kind.startswith(("SQLITE_BUSY", "SQLITE_LOCKED")) or str(exc) in (
                "database is locked", "database table is locked"):
            raise CatalogError("项目设置库正忙，请稍后重试同步") from exc
        raise


def valid_thread_id(value):
    try:
        return isinstance(value, str) and str(UUID(value)) == value
    except ValueError:
        return False


def capture(home):
    snapshot, _ = capture_with_archives(home, ())
    return snapshot


def capture_with_archives(home, seated_ids):
    """Read bounded labels inside SQLite, then recheck the registry across the two files."""
    candidates = [(int(p.stem.split("_")[1]), p) for p in home.glob("state_*.sqlite")
                  if re.fullmatch(r"state_\d+", p.stem)]
    settings = home / ".codex-global-state.sqlite"
    for _ in range(2):
        projects, assignments = read_registry(settings)
        if not candidates:
            raise CatalogError("缺少本机线程索引")
        index = max(candidates)[1]
        threads, unresolved, archived_seats = [], [], set()
        with closing(readonly(index)) as db:
            db.execute("BEGIN")
            columns = {row[1] for row in db.execute("PRAGMA table_info(threads)")}
            if not {"id", "name", "title", "archived"} <= columns:
                raise CatalogError("线程索引缺少已验证的元数据字段")
            for thread_id, project_id in sorted(assignments.items()):
                ref = {"hostId": "local", "threadId": thread_id, "projectId": project_id}
                row = db.execute("""
                    SELECT CASE WHEN length(t)>80 THEN substr(t,1,79)||'…' ELSE t END, archived
                    FROM (SELECT COALESCE(NULLIF(name,''),title,'') AS t, archived
                          FROM threads WHERE id=?)
                """, (thread_id,)).fetchone()
                if row is None:
                    unresolved.append(ref)
                elif row[1] in (0, 1) and isinstance(row[0], str):
                    threads.append({**ref, "title": row[0], "archived": bool(row[1])})
                else:
                    raise CatalogError("聊天标题或归档位格式已变化")
            # A removed assignment grants no access to the title. A positive archive
            # bit is sufficient to release a previously registered local seat.
            for tid in set(seated_ids).difference(assignments):
                row = db.execute("SELECT archived FROM threads WHERE id=?", (tid,)).fetchone()
                if row and row[0] == 1:
                    archived_seats.add(tid)
        if (projects, assignments) == read_registry(settings):
            return {"schemaVersion": 1, "capturedAt": now(), "source": index.name,
                    "projects": projects, "threads": threads, "unindexed": unresolved}, archived_seats
    raise CatalogError("采集期间项目归属持续变化，请重新同步")


def github_url(value, *, remote=False):
    """Return only a GitHub repository's canonical web address."""
    if not isinstance(value, str):
        return None
    value = value.strip()
    if remote and value.startswith("git@github.com:"):
        value = "ssh://git@github.com/" + value.split(":", 1)[1]
    try:
        url = urlsplit(value)
        if (url.hostname != "github.com" or url.query or url.fragment or url.port is not None
                or url.scheme not in (("https", "http", "ssh", "git") if remote else ("https",))
                or (not remote and url.username is not None)):
            return None
    except ValueError:
        return None
    parts = url.path.strip("/").removesuffix(".git").split("/")
    if (len(parts) != 2 or any(p in (".", "..") for p in parts)
            or not re.fullmatch(r"[A-Za-z0-9-]+", parts[0])
            or not re.fullmatch(r"[A-Za-z0-9_.-]+", parts[1])):
        return None
    return "https://github.com/" + "/".join(parts)


def repository(roots, override):
    if override:
        return {"url": override, "source": "人工指定", "candidates": []}
    candidates = {}
    for root in dict.fromkeys(roots):
        if not Path(root).is_dir():
            continue
        try:
            result = subprocess.run(
                ["git", "-C", root, "config", "--local", "--get-regexp", r"^remote\..*\.url$"],
                capture_output=True, text=True, timeout=2, errors="replace",
            )
        except (OSError, subprocess.TimeoutExpired):
            continue
        for line in result.stdout.splitlines():
            fields = line.split(maxsplit=1)
            url = github_url(fields[1], remote=True) if len(fields) == 2 else None
            if url:
                candidates.setdefault(url.casefold(), url)
    urls = list(candidates.values())
    return {"url": urls[0] if len(urls) == 1 else None,
            "source": "Git 远端" if len(urls) == 1 else "待配置", "candidates": urls}
