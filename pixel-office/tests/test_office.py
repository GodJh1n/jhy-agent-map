"""Lifecycle and source regressions, using only disposable desktop-shaped metadata."""

import hashlib
import json
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from http.server import ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from unittest.mock import patch
from urllib.error import HTTPError
from urllib.request import Request, urlopen
from uuid import UUID

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from catalog import capture, repository
from demo import create_demo
from office import Conflict, InvalidAction, Office
from serve import Handler


A, B, ALICE, BOB = [str(UUID(int=i)) for i in (101, 102, 201, 202)]
TWIN, LONG, MISSING = [str(UUID(int=i)) for i in (1, 2, 3)]


class DesktopFixture:
    def __init__(self, directory):
        self.home = directory / "desktop"
        self.home.mkdir()
        self.roots = [directory / "alpha", directory / "beta"]
        for root in self.roots:
            root.mkdir()
        self.projects = {pid: {"id": pid, "name": name, "rootPaths": [str(root)]}
                         for pid, name, root in zip((A, B), ("alpha", "beta"), self.roots)}
        self.order = [A, B]
        self.assignments = {tid: {"projectKind": "local", "projectId": pid}
                            for tid, pid in ((ALICE,A),(BOB,B),(TWIN,A),(LONG,A),(MISSING,A))}
        self.settings = self.home / ".codex-global-state.sqlite"
        self.index = self.home / "state_5.sqlite"
        with sqlite3.connect(self.settings) as db:
            db.execute("CREATE TABLE settings(key TEXT PRIMARY KEY,value TEXT)")
        self.save_registry()
        with sqlite3.connect(self.index) as db:
            db.execute("CREATE TABLE threads(id TEXT PRIMARY KEY,name TEXT,title TEXT,"
                       "archived INTEGER,first_user_message TEXT,preview TEXT)")
            db.executemany("INSERT INTO threads VALUES(?,?,?,?,?,?)", [
                (tid,name,title,0,"BODY_SENTINEL","PREVIEW_SENTINEL") for tid,name,title in
                [(ALICE,"同名","unused"),(BOB,"小夜灯","unused"),(TWIN,"同名","unused"),(LONG,"","长"*35077)]
            ])

    def save_registry(self):
        with sqlite3.connect(self.settings) as db:
            for key,value in (("local-projects",self.projects),("project-order",self.order),
                              ("thread-project-assignments",self.assignments)):
                db.execute("INSERT OR REPLACE INTO settings VALUES(?,?)",(key,json.dumps(value)))

    def archive(self, tid, archived):
        with sqlite3.connect(self.index) as db:
            db.execute("UPDATE threads SET archived=? WHERE id=?", (archived,tid))


class OfficeTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.base = Path(tmp.name)
        self.desktop = DesktopFixture(self.base)
        self.app = Office(self.desktop.home, self.base / "office")
        self.addCleanup(lambda:self.app.db.close())
        self.app.refresh()
        self.edit(A, ALICE, "admit", role="ideation", name="构思员")
        self.edit(B, BOB, "admit", role="research", name="调研员")

    def office(self, pid):
        return self.app.view(pid)["office"]

    def thread(self, pid, tid):
        return next(t for t in self.office(pid)["threads"] if t["threadId"] == tid)

    def edit(self, pid, tid, action, **fields):
        p = self.thread(pid, tid)["profile"]
        self.app.edit(dict(projectId=pid,threadId=tid,action=action,version=p["version"] if p else 0,**fields))

    def test_first_sync_leaves_all_chats_unassigned(self):
        fresh = Office(self.desktop.home, self.base / "fresh")
        with closing(fresh.db):
            fresh.refresh()
            for pid, root in zip((A, B), self.desktop.roots):
                view = fresh.view(pid)
                self.assertFalse(view["demo"])
                self.assertEqual(view["office"]["root"], str(root))
                self.assertTrue(view["office"]["threads"])
                self.assertTrue(all(t["profile"] is None for t in view["office"]["threads"]))
                self.assertEqual(view["manualInbox"], [])

    def test_metadata_projection_identity_and_readonly(self):
        files = [self.desktop.settings,self.desktop.index]
        before = [hashlib.sha256(x.read_bytes()).digest() for x in files]
        snap = capture(self.desktop.home)
        persisted = self.app.db.execute("SELECT snapshot FROM catalog").fetchone()[0]
        self.assertEqual([hashlib.sha256(x.read_bytes()).digest() for x in files], before)
        for sentinel in ("BODY_SENTINEL","PREVIEW_SENTINEL","unused","长"*80):
            self.assertNotIn(sentinel, persisted)
        self.assertEqual(set(snap["threads"][0]), {"threadId","hostId","projectId","archived","title"})
        self.assertEqual(self.thread(A,LONG)["title"], "长"*79+"…")
        self.assertEqual(self.thread(A,TWIN)["title"], self.thread(A,ALICE)["title"])
        self.assertNotEqual(self.thread(A,TWIN)["threadId"], self.thread(A,ALICE)["threadId"])
        self.assertEqual(self.office(A)["unindexed"], 1)

    def test_full_and_vacant_seats_reentry_and_stale_edits(self):
        self.edit(A,TWIN,"admit",role="research",name="甲")
        self.edit(A,ALICE,"profile",role="research",name="乙")
        self.assertEqual(self.thread(A,TWIN)["profile"]["seat"],0)
        p = self.thread(A,ALICE)["profile"]
        self.assertEqual((p["number"],p["seat"]), (1,1))
        self.edit(A,TWIN,"leave")
        self.edit(A,LONG,"admit",role="research",name="丙")
        self.assertEqual(self.thread(A,LONG)["profile"]["seat"],0)
        self.assertEqual(self.thread(A,ALICE)["profile"],p)
        self.edit(A,TWIN,"admit")
        p2 = self.thread(A,TWIN)["profile"]
        self.assertEqual((p2["number"],p2["name"],p2["role"],p2["seat"]),(2,"甲","research",2))
        with self.assertRaises(Conflict):
            self.app.edit({"action":"leave","projectId":A,"threadId":TWIN,"version":1})
        self.app.db.close()
        self.app = Office(self.desktop.home, self.base/"office")
        self.app.refresh()
        self.assertEqual(self.thread(A,TWIN)["profile"], p2)

    def test_archive_restore_and_transfer_across_offices(self):
        self.edit(A,ALICE,"manual",manual="确认资料")
        self.desktop.archive(ALICE,1)
        self.app.refresh()
        self.assertNotIn(ALICE,[t["threadId"] for t in self.office(A)["threads"]])
        self.desktop.archive(ALICE,0)
        self.app.refresh()
        self.assertIsNone(self.thread(A,ALICE)["profile"]["seat"])
        self.edit(A,ALICE,"admit")
        self.assertEqual(self.thread(A,ALICE)["profile"]["manual"],"确认资料")
        self.desktop.assignments[ALICE]["projectId"] = B
        self.desktop.save_registry()
        self.app.refresh()
        self.assertIsNone(self.thread(B,ALICE)["profile"])
        self.edit(B,ALICE,"admit",role="review",name="乙项目职员")
        self.assertEqual(self.thread(B,ALICE)["profile"]["number"],2)
        self.assertEqual(self.thread(B,ALICE)["profile"]["manual"],"")
        with self.assertRaises(Conflict):
            self.app.visible_thread(A,ALICE)
        self.desktop.assignments[ALICE]["projectId"] = A
        self.desktop.save_registry()
        self.app.refresh()
        p = self.thread(A,ALICE)["profile"]
        self.assertEqual((p["number"],p["name"],p["seat"]),(1,"构思员",None))

    def test_index_gap_keeps_profile_and_reserves_seat(self):
        with sqlite3.connect(self.desktop.index) as db:
            db.execute("DELETE FROM threads WHERE id=?", (ALICE,))
        self.app.refresh()
        self.assertEqual(next(r for r in self.office(A)["roles"] if r["id"]=="ideation")["reserved"],[0])
        self.edit(A,TWIN,"admit",role="ideation",name="新职员")
        self.assertEqual(self.thread(A,TWIN)["profile"]["seat"],1)
        with sqlite3.connect(self.desktop.index) as db:
            db.execute("INSERT INTO threads(id,name,archived) VALUES(?,?,0)",(ALICE,"索引恢复"))
        self.app.refresh()
        self.assertEqual(self.thread(A,ALICE)["profile"]["seat"],0)

    def test_archive_withdrawn_assignment_and_missing_index(self):
        self.edit(A,ALICE,"manual",manual="恢复后核对")
        assignment = self.desktop.assignments.pop(ALICE)
        self.desktop.save_registry()
        with sqlite3.connect(self.desktop.index) as db:
            db.execute("DELETE FROM threads WHERE id=?", (ALICE,))
        self.app.refresh()
        def reserved():
            return next(r for r in self.office(A)["roles"] if r["id"]=="ideation")["reserved"]
        self.assertEqual(reserved(),[0])
        with sqlite3.connect(self.desktop.index) as db:
            db.execute("INSERT INTO threads(id,name,archived) VALUES(?,?,0)", (ALICE,"UNASSIGNED_PRIVATE_TITLE"))
        self.app.refresh()
        self.assertEqual(reserved(),[0])
        self.desktop.archive(ALICE,1)
        self.app.refresh()
        self.assertEqual(reserved(),[])
        self.assertNotIn("UNASSIGNED_PRIVATE_TITLE", self.app.db.execute("SELECT snapshot FROM catalog").fetchone()[0])
        self.assertFalse(self.app.view(A)["manualInbox"])
        self.desktop.archive(ALICE,0)
        self.desktop.assignments[ALICE] = assignment
        self.desktop.save_registry()
        self.app.refresh()
        p = self.thread(A,ALICE)["profile"]
        self.assertEqual((p["number"],p["name"],p["seat"],p["manual"]),(1,"构思员",None,"恢复后核对"))
        self.edit(A,ALICE,"admit")
        self.assertEqual(self.thread(A,ALICE)["profile"]["number"],1)

    def test_manual_inbox_membership_and_host(self):
        self.edit(A,ALICE,"manual",manual="甲事项")
        self.edit(B,BOB,"manual",manual="乙事项")
        self.edit(A,ALICE,"leave")
        def items():
            return [(g["projectId"], t["hostId"], t["threadId"], t["number"], t["manual"])
                    for g in self.app.view(B)["manualInbox"] for t in g["items"]]
        a, b = (A,"local",ALICE,1,"甲事项"), (B,"local",BOB,1,"乙事项")
        self.assertEqual(items(),[a,b])
        with self.assertRaises(Conflict):
            self.edit(B,BOB,"manual",hostId="remote",manual="错误")
        self.desktop.order.reverse()
        self.desktop.save_registry()
        self.app.refresh()
        self.assertEqual(items(),[b,a])
        self.desktop.archive(ALICE,1)
        self.app.refresh()
        self.assertEqual(items(),[b])
        self.desktop.archive(ALICE,0)
        self.desktop.assignments[ALICE]["projectId"]=B
        self.desktop.save_registry()
        self.app.refresh()
        self.assertEqual(items(),[b])
        with sqlite3.connect(self.desktop.index) as db:
            db.execute("DELETE FROM threads WHERE id=?", (BOB,))
        self.app.refresh()
        self.assertEqual(items(),[])

    def test_registry_refresh_order_multi_root_and_fallback(self):
        new = str(UUID(int=44))
        self.desktop.projects[new]={"id":new,"name":"新增","rootPaths":[str(self.base)]}
        self.desktop.projects[B]["name"]="改名"
        self.desktop.projects[B]["rootPaths"].append(str(self.base/"beta"/"nested"))
        self.desktop.order=[B,new,A]
        self.desktop.save_registry()
        self.app.refresh()
        view=self.app.view(B)
        self.assertEqual([p["id"] for p in view["projects"]],[B,new,A])
        self.assertEqual(view["office"]["name"],"改名")
        self.assertEqual(len(view["projects"][0]["roots"]),2)
        self.desktop.index.rename(self.base/"offline")
        self.app.refresh()
        self.assertEqual(self.app.view()["sync"]["mode"],"cached")
        self.assertEqual(self.app.view()["sync"]["capturedAt"],view["sync"]["capturedAt"])
        (self.base/"offline").rename(self.desktop.index)
        self.app.refresh()
        self.assertEqual(self.app.view()["sync"]["mode"],"live")
        with sqlite3.connect(self.desktop.home/"state_6.sqlite") as db:
            db.execute("CREATE TABLE threads(id TEXT)")
        self.app.refresh()
        self.assertEqual(self.app.view()["sync"]["mode"],"cached")

    def test_mapping_and_repository_precedence(self):
        root=self.desktop.roots[1]
        for name in ["lab","other"]:
            path=root/name
            subprocess.run(["git","init","-q",str(path)],check=True)
            subprocess.run(["git","-C",str(path),"remote","add","origin",f"git@github.com:demo/{name}.git"],check=True)
        self.assertIsNone(repository([str(root)],"")["url"])
        self.desktop.projects[B]["rootPaths"] += [str(root/"lab"),str(root/"other")]
        self.desktop.save_registry()
        self.app.refresh()
        repo=self.office(B)["repository"]
        self.assertIsNone(repo["url"]); self.assertEqual(len(repo["candidates"]),2)
        self.app.edit({"projectId":B,"action":"settings","github":"https://github.com/demo/chosen","root":str(root)})
        self.assertEqual(self.office(B)["repository"]["url"],"https://github.com/demo/chosen")
        self.app.edit({"projectId":B,"action":"settings","role":"research","path":"other/../lab"})
        r=next(r for r in self.office(B)["roles"] if r["id"]=="research")
        self.assertEqual(r["path"],str(root/"lab")); self.assertTrue(r["exists"])
        with self.assertRaises(InvalidAction):
            self.app.edit({"projectId":B,"action":"settings","role":"research","path":"../../outside"})
        with self.assertRaises(InvalidAction):
            self.app.edit({"projectId":B,"action":"settings","github":"https://example.org/demo/a","root":""})
        self.assertEqual(self.office(B)["repository"]["source"],"人工指定")

    def test_parallel_admissions_get_distinct_numbers_and_seats(self):
        with ThreadPoolExecutor(2) as pool:
            jobs = [pool.submit(self.app.edit,dict(projectId=A,threadId=t,action="admit",
                        version=0,role="ideation",name=t[-4:])) for t in (LONG,TWIN)]
            for job in jobs:
                job.result()
        profiles = [self.thread(A,t)["profile"] for t in (ALICE,LONG,TWIN)]
        self.assertEqual({p["number"] for p in profiles},{1,2,3})
        self.assertEqual({p["seat"] for p in profiles},{0,1,2})


class DemoTest(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name)
        self.app = create_demo(self.root)
        self.addCleanup(self.app.db.close)

    def test_demo_projects_have_separate_rosters_and_tasks(self):
        with patch("catalog.subprocess.run", side_effect=AssertionError("unexpected external program")):
            view = self.app.view()
            self.assertTrue(view["demo"])
            self.assertEqual(len(view["projects"]), 2)
            for project in view["projects"]:
                self.assertTrue(Path(project["roots"][0]).is_relative_to(self.root))
                self.assertIsNone(self.app.view(project["id"])["office"]["repository"]["url"])
        a, b = [group["items"][0] for group in view["manualInbox"]]
        self.assertEqual((a["number"], b["number"]), (1, 1))
        self.assertNotEqual(a["projectId"], b["projectId"])
        self.assertNotEqual(a["manual"], b["manual"])
        profile = next(t["profile"] for t in view["office"]["threads"] if t["threadId"] == a["threadId"])
        self.app.edit({**a, "action": "manual", "manual": "", "version": profile["version"]})
        self.assertEqual(self.app.view()["manualInbox"][0]["items"], [b])

    def test_demo_cannot_launch_a_desktop_chat(self):
        item = self.app.view()["manualInbox"][0]["items"][0]
        with ThreadingHTTPServer(("127.0.0.1", 0), Handler) as server:
            server.office = self.app
            origin = f"http://127.0.0.1:{server.server_port}"
            worker = Thread(target=server.serve_forever, kwargs={"poll_interval": 0.02}, daemon=True)
            worker.start()
            try:
                req = Request(origin + "/api/open-thread", data=json.dumps(item).encode(),
                              headers={"Origin": origin, "Content-Type": "application/json"})
                with patch("serve.subprocess.run") as launch, self.assertRaises(HTTPError) as caught:
                    urlopen(req, timeout=3)
                launch.assert_not_called()
                self.assertEqual(caught.exception.code, 400)
                with closing(caught.exception) as response:
                    self.assertIn("演示", json.load(response)["error"])
            finally:
                server.shutdown()
                worker.join()


if __name__ == "__main__":
    unittest.main()
