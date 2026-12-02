"""Build two fictional offices entirely inside the caller's temporary directory."""

import json
import sqlite3
from contextlib import closing
from uuid import uuid4

from office import Office


def create_demo(directory):
    home = directory / "desktop"
    home.mkdir()
    projects, assignments, threads, staff = {}, {}, [], []
    examples = [
        ("纸飞机工作室", "paper-planes", [
            ("比较两种机翼折法", "折页员", "ideation", "选定周末展出的机翼样式"),
            ("试折宽翼样机", "试飞员", "execution", ""),
            ("记录飞行路线", "领航员", "execution", ""),
            ("设计展台名牌", "", "", ""),
        ]),
        ("萤火灯工坊", "firefly-lamps", [
            ("试配纸灯的颜色", "调色师", "research", "确认纸灯的最终配色"),
            ("检查灯罩图样", "校样员", "review", ""),
            ("绘制星形灯罩", "", "", ""),
        ]),
    ]
    for name, slug, roster in examples:
        pid = str(uuid4())
        root = directory / "projects" / slug
        root.mkdir(parents=True)
        projects[pid] = {"id": pid, "name": name, "rootPaths": [str(root)]}
        for title, person, role, note in roster:
            tid = str(uuid4())
            assignments[tid] = {"projectId": pid, "projectKind": "local", "hostId": "local"}
            threads.append((tid, title, "", 0))
            if person:
                (root / role).mkdir(exist_ok=True)
                staff.append((pid, tid, person, role, note))

    with closing(sqlite3.connect(home / ".codex-global-state.sqlite")) as db, db:
        db.execute("CREATE TABLE settings(key TEXT PRIMARY KEY,value TEXT)")
        registry = {"local-projects": projects, "project-order": list(projects),
                    "thread-project-assignments": assignments}
        db.executemany("INSERT INTO settings VALUES(?,?)",
                       [(key, json.dumps(value)) for key, value in registry.items()])
    with closing(sqlite3.connect(home / "state_1.sqlite")) as db, db:
        db.execute("CREATE TABLE threads(id TEXT PRIMARY KEY,name TEXT,title TEXT,archived INTEGER)")
        db.executemany("INSERT INTO threads VALUES(?,?,?,?)", threads)

    app = Office(home, directory / "office", demo=True)
    app.refresh()
    for pid, tid, person, role, note in staff:
        record = {"projectId": pid, "threadId": tid}
        app.edit({**record, "action": "admit", "version": 0, "role": role, "name": person})
        if note:
            app.edit({**record, "action": "manual", "version": 1, "manual": note})
    return app
