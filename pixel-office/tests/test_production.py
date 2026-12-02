"""Exercise both HTTP entry points with a private, disposable desktop fixture."""

import json
import sqlite3
import subprocess
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from http.server import ThreadingHTTPServer
from pathlib import Path
from threading import Event, Thread
from unittest.mock import patch
from urllib.request import Request, urlopen

from test_office import A, ALICE, B, BOB, DesktopFixture, Office
from catalog import repository
from serve import Handler


class ProductionTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.desktop = DesktopFixture(self.root)
        self.office = Office(self.desktop.home, self.root / "office")
        self.addCleanup(self.office.db.close)
        self.office.refresh()
        for pid, tid in ((A, ALICE), (B, BOB)):
            thread = next(t for t in self.office.view(pid)["office"]["threads"] if t["threadId"] == tid)
            if thread["profile"] is None:
                self.office.edit(dict(projectId=pid, threadId=tid, action="admit", version=0,
                                      name="Sample", role="review"))
        server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        server.office = self.office
        self.origin = f"http://127.0.0.1:{server.server_port}"
        worker = Thread(target=server.serve_forever, kwargs={"poll_interval": 0.02}, daemon=True)
        worker.start()
        self.addCleanup(server.server_close)
        self.addCleanup(worker.join)
        self.addCleanup(server.shutdown)

    def request(self, path, body=None):
        request = Request(self.origin + path, data=None if body is None else json.dumps(body).encode(),
                          headers={"Origin": self.origin, "Content-Type": "application/json"})
        with urlopen(request, timeout=12) as reply:
            return json.load(reply)

    def test_four_source_diagnostics_preserve_snapshot_and_recover(self):
        def refresh():
            return self.request("/api/refresh", {"projectId": A})

        def check(before, expected):
            after = refresh()
            self.assertEqual(after["sync"]["mode"], "cached")
            self.assertIn(expected, after["sync"]["problem"])
            self.assertEqual(after["sync"]["capturedAt"], before["sync"]["capturedAt"])
            self.assertEqual(after["office"]["threads"], before["office"]["threads"])
            self.assertEqual(after["manualInbox"], before["manualInbox"])

        def live():
            view = refresh()
            self.assertEqual(view["sync"]["mode"], "live")
            self.assertEqual(view["sync"]["problem"], "")
            return view

        for path, expected in ((self.desktop.settings, "--codex-home"),
                               (self.desktop.index, "缺少本机线程索引")):
            before = live()
            backup = path.with_suffix(".away")
            path.rename(backup)
            try:
                check(before, expected)
                self.assertFalse(path.exists())
            finally:
                backup.rename(path)
        before = live()
        with closing(sqlite3.connect(self.desktop.settings)) as lock:
            lock.execute("BEGIN EXCLUSIVE")
            check(before, "稍后重试")
        before = live()
        newer = self.desktop.index.with_name("state_99.sqlite")
        with closing(sqlite3.connect(newer)) as db:
            db.execute("CREATE TABLE threads(id TEXT)")
        check(before, "线程索引缺少已验证的元数据字段")
        newer.unlink()
        live()

    def test_slow_repository_probe_does_not_hold_other_project_writes(self):
        left, right = self.desktop.roots
        nested = left / "nested"
        nested.mkdir()
        extra = self.root / "extra"
        extra.mkdir()
        for root, name in ((left, "left"), (right, "right"), (extra, "extra")):
            subprocess.run(["git", "init", "-q", str(root)], check=True)
            subprocess.run(["git", "-C", str(root), "remote", "add", "origin",
                            "https://github.com/example/" + name], check=True)
        self.desktop.projects[A]["rootPaths"] = [str(nested)]
        self.desktop.save_registry()
        self.office.refresh()
        entered, release = Event(), Event()

        def paused(roots, override):
            if tuple(roots) == (str(nested),) and not entered.is_set():
                entered.set()
                if not release.wait(10):
                    raise AssertionError("repository probe was never released")
            return repository(roots, override)

        def saved():
            with closing(sqlite3.connect(self.root / "office" / "office.sqlite3")) as db:
                return dict(db.execute("SELECT project,manual FROM profiles WHERE number=1"))

        with patch("office.repository", side_effect=paused), ThreadPoolExecutor(2) as pool:
            pending = pool.submit(self.request, "/api/office?project=" + A)
            try:
                self.assertTrue(entered.wait(3))
                write = pool.submit(self.request, "/api/edit", dict(projectId=B, threadId=BOB, version=1,
                                    action="manual", manual="only the second office"))
                other = write.result(timeout=3)["office"]
                self.assertEqual(saved(), {A: "", B: "only the second office"})
                self.assertFalse(pending.done())
                self.assertEqual((other["id"], other["repository"]["url"]),
                                 (B, "https://github.com/example/right"))
                self.desktop.projects[A]["rootPaths"].append(str(extra))
                self.desktop.save_registry()
                mixed = self.request("/api/refresh", {"projectId": A})["office"]["repository"]
                self.assertIsNone(mixed["url"])
                self.assertEqual(set(mixed["candidates"]),
                                 {"https://github.com/example/left", "https://github.com/example/extra"})
                explicit = self.request("/api/edit", dict(projectId=A, action="settings", root="",
                                        github="https://github.com/example/chosen"))["office"]
                self.assertEqual(explicit["repository"]["url"], "https://github.com/example/chosen")
            finally:
                release.set()
            first = pending.result(timeout=4)
        self.assertEqual(first["office"]["id"], A)
        self.assertEqual(next(p["roots"] for p in first["projects"] if p["id"] == A), [str(nested)])
        self.assertEqual(first["office"]["config"]["github"], "")
        self.assertEqual(first["office"]["repository"]["url"], "https://github.com/example/left")
