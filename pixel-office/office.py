"""Office-owned state. Each reconciliation or edit commits as one SQLite transaction."""

import json
import sqlite3
import threading
from pathlib import Path

from catalog import CatalogError, ROLES, capture_with_archives, github_url, now, repository


class InvalidAction(ValueError):
    pass


class Conflict(InvalidAction):
    pass


def bounded_text(value, maximum, label):
    if not isinstance(value, str) or len(value.strip()) > maximum or "\x00" in value:
        raise InvalidAction(f"{label}格式错误或超过 {maximum} 个字符")
    return value.strip()


def project_path(value, base, roots):
    if not value:
        return ""
    path = Path(value).expanduser()
    if not path.is_absolute():
        if not base:
            raise InvalidAction("请指定已登记项目中的绝对路径")
        path = Path(base) / path
    try:
        path = path.resolve()
        if any(path.is_relative_to(Path(root).resolve()) for root in roots):
            return str(path)
    except (OSError, RuntimeError):
        pass
    raise InvalidAction("目录必须位于该项目已登记的根目录内")


class Office:
    def __init__(self, home, directory, *, demo=False):
        self.demo = demo
        self.home = Path(home).expanduser().resolve()
        directory = Path(directory).expanduser()
        directory.mkdir(parents=True, mode=0o700, exist_ok=True)
        state = directory / "office.sqlite3"
        self.db = sqlite3.connect(state, check_same_thread=False, timeout=4)
        state.chmod(0o600)
        self.db.row_factory = sqlite3.Row
        self.lock = threading.RLock()
        self.db.executescript("""
            CREATE TABLE IF NOT EXISTS catalog (
                singleton INTEGER PRIMARY KEY CHECK(singleton=1), home TEXT NOT NULL, snapshot TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS profiles (
                project TEXT NOT NULL, thread TEXT NOT NULL, number INTEGER NOT NULL,
                name TEXT NOT NULL, role TEXT NOT NULL, seat INTEGER, manual TEXT NOT NULL DEFAULT '',
                version INTEGER NOT NULL DEFAULT 1,
                PRIMARY KEY(project,thread), UNIQUE(project,number), UNIQUE(project,role,seat)
            );
            CREATE TABLE IF NOT EXISTS rooms (
                project TEXT NOT NULL, role TEXT NOT NULL, capacity INTEGER NOT NULL,
                PRIMARY KEY(project,role)
            );
            CREATE TABLE IF NOT EXISTS config (project TEXT PRIMARY KEY, value TEXT NOT NULL);
        """)
        saved = self.db.execute("SELECT home,snapshot FROM catalog").fetchone()
        if saved and saved["home"] != str(self.home):
            self.db.close()
            raise ValueError("数据目录已关联另一 Codex 目录，请用 --data-dir 指定独立目录")
        self.snapshot = json.loads(saved["snapshot"]) if saved else None
        self.index = {}
        self.problem = ""
        self.attempted = None
        self._index_snapshot()

    def _index_snapshot(self):
        self.index = {t["threadId"]: t for t in self.snapshot["threads"]} if self.snapshot else {}

    def refresh(self):
        with self.lock:
            self.attempted = now()
            with self.db:
                self.db.execute("BEGIN IMMEDIATE")
                seated = self.db.execute("SELECT project,thread FROM profiles WHERE seat IS NOT NULL").fetchall()
                try:
                    snap, archived = capture_with_archives(self.home, [r["thread"] for r in seated])
                except (CatalogError, sqlite3.Error, OSError, ValueError) as exc:
                    self.problem = str(exc) if isinstance(exc, CatalogError) else "无法读取或解析桌面元数据"
                    return
                by_id = {t["threadId"]: t for t in snap["threads"]}
                assigned = {t["threadId"]: t["projectId"] for t in snap["unindexed"]}
                assigned.update({tid: t["projectId"] for tid, t in by_id.items()})
                for pid, tid in seated:
                    # A missing index row alone does not establish an archive or transfer.
                    if tid in archived or (tid in assigned and assigned[tid] != pid) or by_id.get(tid, {}).get("archived"):
                        self.db.execute(
                            "UPDATE profiles SET seat=NULL,version=version+1 WHERE project=? AND thread=?",
                            (pid, tid),
                        )
                self.db.execute("INSERT OR REPLACE INTO catalog VALUES(1,?,?)",
                                (str(self.home), json.dumps(snap, ensure_ascii=False)))
            self.snapshot = snap
            self._index_snapshot()
            self.problem = ""

    def project(self, pid):
        for project in self.snapshot["projects"] if self.snapshot else ():
            if project["id"] == pid:
                return project
        raise Conflict("当前清单中找不到该项目，请重新选择办公室")

    def visible_thread(self, pid, tid, host="local"):
        thread = self.index.get(tid)
        if not thread or thread["projectId"] != pid or thread["hostId"] != host or thread["archived"]:
            raise Conflict("这条对话的项目归属或归档状态已变化，请刷新办公室")
        return thread

    def settings(self, pid):
        row = self.db.execute("SELECT value FROM config WHERE project=?", (pid,)).fetchone()
        return json.loads(row[0]) if row else {"root": "", "paths": {}, "github": ""}

    @staticmethod
    def output_root(project, config):
        return config["root"] or next(iter(project["roots"]), "")

    def _seat(self, pid, role):
        used = {r[0] for r in self.db.execute(
            "SELECT seat FROM profiles WHERE project=? AND role=? AND seat IS NOT NULL", (pid, role))}
        seat = next(n for n in range(len(used) + 1) if n not in used)
        self.db.execute("""
            INSERT INTO rooms VALUES(?,?,?) ON CONFLICT(project,role) DO UPDATE
            SET capacity=max(capacity,excluded.capacity)
        """, (pid, role, seat + 1))
        return seat

    def _admit(self, pid, tid, role, name):
        number = self.db.execute("SELECT coalesce(max(number),0)+1 FROM profiles WHERE project=?",
                                 (pid,)).fetchone()[0]
        self.db.execute("INSERT INTO profiles(project,thread,number,name,role,seat) VALUES(?,?,?,?,?,?)",
                        (pid, tid, number, name, role, self._seat(pid, role)))

    def edit(self, data):
        with self.lock, self.db:
            self.db.execute("BEGIN IMMEDIATE")
            pid, tid, action = data.get("projectId"), data.get("threadId"), data.get("action")
            project = self.project(pid)
            if action == "settings":
                self._configure(project, data)
                return
            self.visible_thread(pid, tid, data.get("hostId", "local"))
            profile = self.db.execute("SELECT * FROM profiles WHERE project=? AND thread=?", (pid, tid)).fetchone()
            if data.get("version") != (profile["version"] if profile else 0):
                raise Conflict("职员资料已更新，请核对最新版本")
            if action == "admit" and not profile:
                name, role = self._identity(data)
                self._admit(pid, tid, role, name)
                return
            if not profile:
                raise InvalidAction("请先为对话登记职员资料")
            seat, role, name, manual = (profile[k] for k in ("seat", "role", "name", "manual"))
            if action == "admit" and seat is None:
                seat = self._seat(pid, role)
            elif action == "leave" and seat is not None:
                seat = None
            elif action == "profile" and seat is not None:
                name, new_role = self._identity(data)
                if new_role != role:
                    role = new_role
                    seat = self._seat(pid, role)
            elif action == "manual":
                manual = bounded_text(data.get("manual"), 500, "人工待办")
            else:
                raise Conflict("当前入驻状态不支持这项操作，请刷新")
            self.db.execute("""
                UPDATE profiles SET seat=?,role=?,name=?,manual=?,version=version+1
                WHERE project=? AND thread=?
            """, (seat, role, name, manual, pid, tid))

    @staticmethod
    def _identity(data):
        name = bounded_text(data.get("name"), 40, "名字")
        role = data.get("role")
        if not name or role not in ROLES:
            raise InvalidAction("请填写职员名字并选择一个职责")
        return name, role

    def _configure(self, project, data):
        pid, roots = project["id"], project["roots"]
        config = self.settings(pid)
        if "role" in data:
            role = data["role"]
            if role not in ROLES:
                raise InvalidAction("未知职责")
            value = bounded_text(data.get("path"), 4096, "职责目录")
            if value:
                project_path(value, self.output_root(project, config), roots)
                config["paths"][role] = value
            else:
                config["paths"].pop(role, None)
        else:
            raw_root = bounded_text(data.get("root"), 4096, "产出根目录")
            config["root"] = project_path(raw_root, roots[0] if roots else "", roots)
            for value in config["paths"].values():
                project_path(value, self.output_root(project, config), roots)
            raw_url = bounded_text(data.get("github"), 512, "GitHub 地址")
            config["github"] = github_url(raw_url) if raw_url else ""
            if raw_url and not config["github"]:
                raise InvalidAction("请输入完整的 https://github.com/所有者/仓库 地址")
        self.db.execute("INSERT OR REPLACE INTO config VALUES(?,?)",
                        (pid, json.dumps(config, ensure_ascii=False)))

    def manual_inbox(self, projects):
        groups = {p["id"]: {"projectId": p["id"], "name": p["name"], "items": []} for p in projects}
        rows = self.db.execute("""
            SELECT project,thread,number,name,manual FROM profiles WHERE manual<>'' ORDER BY project,number
        """)
        for pid, tid, number, name, manual in rows:
            thread = self.index.get(tid)
            if thread and not thread["archived"] and thread["projectId"] == pid and pid in groups:
                groups[pid]["items"].append({"projectId": pid, "hostId": thread["hostId"], "threadId": tid,
                                             "number": number, "name": name, "manual": manual})
        return [group for group in groups.values() if group["items"]]

    def view(self, pid=None):
        with self.lock:
            snap = self.snapshot
            projects = snap["projects"] if snap else []
            result = {
                "demo": self.demo, "projects": projects, "office": None, "manualInbox": self.manual_inbox(projects),
                "sync": {"mode": "cached" if self.problem and snap else
                         "unavailable" if not snap else "live",
                         "capturedAt": snap["capturedAt"] if snap else None, "attemptedAt": self.attempted,
                         "source": snap["source"] if snap else None, "problem": self.problem},
            }
            if not projects:
                return result
            project = next((p for p in projects if p["id"] == pid), projects[0])
            pid = project["id"]
            config = self.settings(pid)
            root = self.output_root(project, config)
            capacities = dict(self.db.execute("SELECT role,capacity FROM rooms WHERE project=?", (pid,)))
            profile_rows = self.db.execute("SELECT * FROM profiles WHERE project=?", (pid,)).fetchall()
            roles = []
            for key, (label, english) in ROLES.items():
                mapping = config["paths"].get(key, "")
                try:
                    path = project_path(mapping or key, root, project["roots"]) if root else ""
                except InvalidAction:
                    path = ""
                reserved = [p["seat"] for p in profile_rows if p["role"] == key and
                            p["seat"] is not None and p["thread"] not in self.index]
                roles.append({"id": key, "label": label, "english": english, "path": path,
                              "mapping": mapping, "exists": bool(path and Path(path).is_dir()),
                              "capacity": capacities.get(key, 1), "reserved": reserved})
            profiles = {r["thread"]: {k: r[k] for k in ("number", "name", "role", "seat", "manual", "version")}
                        for r in profile_rows}
            threads = [{**t, "profile": profiles.get(t["threadId"]), "system": None}
                       for t in self.index.values() if t["projectId"] == pid and not t["archived"]]
            result["office"] = {
                "id": pid, "name": project["name"], "root": root, "config": config, "roles": roles,
                "threads": threads,
                "unindexed": sum(t["projectId"] == pid for t in snap["unindexed"]),
            }
            roots = () if self.demo else tuple(project["roots"])
            override = config["github"]
        result["office"]["repository"] = repository(roots, override)
        return result
