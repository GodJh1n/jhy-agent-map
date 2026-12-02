#!/usr/bin/env python3
"""Run the local Codex office on a loopback address."""

import argparse
import json
import os
import sqlite3
import subprocess
import sys
import tempfile
from contextlib import ExitStack
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from catalog import valid_thread_id
from office import Conflict, InvalidAction, Office


STATIC = Path(__file__).resolve().parent / "static"
ASSETS = {"/": ("index.html", "text/html"), "/app.css": ("app.css", "text/css"),
          "/app.js": ("app.js", "text/javascript"), "/art.js": ("art.js", "text/javascript"),
          "/project-picker.js": ("project-picker.js", "text/javascript"),
          "/studio.css": ("studio.css", "text/css"), "/studio.webp": ("studio.webp", "image/webp")}
for index in range(6):
    asset = f"characters/char_{index}.png"
    ASSETS["/" + asset] = (asset, "image/png")


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def send_bytes(self, status, mime, body):
        self.send_response(status)
        self.send_header("Content-Type", mime + ("; charset=utf-8" if mime.startswith("text/")
                                                or mime == "application/json" else ""))
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Content-Security-Policy", "default-src 'self'; img-src 'self' data:; object-src 'none'; "
                         "frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
        self.end_headers()
        try:
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def reply(self, status, data):
        self.send_bytes(status, "application/json", json.dumps(data, ensure_ascii=False).encode())

    def local(self, write=False):
        port = self.server.server_port
        host = self.headers.get("Host")
        if host not in (f"127.0.0.1:{port}", f"localhost:{port}"):
            self.reply(403, {"error": "仅接受本机办公室地址"})
            return False
        if write and (self.headers.get("Origin") != "http://" + host
                      or self.headers.get_content_type() != "application/json"):
            self.reply(403, {"error": "请从本机办公室执行操作"})
            return False
        return True

    def do_GET(self):
        if not self.local():
            return
        url = urlsplit(self.path)
        if url.path == "/api/office":
            self.reply(200, self.server.office.view(parse_qs(url.query).get("project", [None])[0]))
        elif url.path in ASSETS:
            filename, mime = ASSETS[url.path]
            self.send_bytes(200, mime, (STATIC / filename).read_bytes())
        elif url.path == "/favicon.ico":
            self.send_bytes(204, "image/x-icon", b"")
        else:
            self.reply(404, {"error": "未找到该页面"})

    def do_POST(self):
        if not self.local(write=True):
            return
        app = self.server.office
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 24000:
                raise InvalidAction("请求大小无效")
            data = json.loads(self.rfile.read(size))
            if not isinstance(data, dict):
                raise InvalidAction("需要一个 JSON 对象")
            pid = data.get("projectId")
            if self.path == "/api/refresh":
                app.refresh()
            elif self.path == "/api/edit":
                with app.lock:
                    app.refresh()
                    app.edit(data)
            elif self.path == "/api/open-thread":
                if app.demo:
                    raise InvalidAction("演示聊天只在本页面中使用")
                tid = data.get("threadId")
                if not valid_thread_id(tid):
                    raise InvalidAction("聊天 ID 无效")
                with app.lock:
                    app.refresh()
                    app.visible_thread(pid, tid, data.get("hostId", "local"))
                uri = "codex://threads/" + tid
                try:
                    subprocess.run(["xdg-open", uri], timeout=8, check=True,
                                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                except (subprocess.SubprocessError, OSError):
                    self.reply(502, {"error": "系统未能打开原聊天，可复制聊天 ID 在 Codex 中定位"})
                    return
                self.reply(200, {"uri": uri})
                return
            else:
                self.reply(404, {"error": "未知操作"})
                return
            self.reply(200, app.view(pid))
        except Conflict as exc:
            self.reply(409, {"error": str(exc)})
        except (ValueError, TypeError, UnicodeError) as exc:
            self.reply(400, {"error": str(exc) if isinstance(exc, InvalidAction) else "请求格式无效"})
        except sqlite3.Error:
            self.reply(503, {"error": "办公室资料暂时无法写入，请再试一次"})


def main():
    default_data = Path(os.environ.get("XDG_DATA_HOME") or Path.home() / ".local/share")
    parser = argparse.ArgumentParser(description="本机 Codex 对话办公室")
    parser.add_argument("--demo", action="store_true", help="用临时生成的虚构数据体验办公室")
    parser.add_argument("--codex-home", default=os.environ.get("CODEX_HOME") or Path.home() / ".codex")
    parser.add_argument("--data-dir", default=default_data / "codex-dialog-office")
    parser.add_argument("--port", type=int, default=8765)
    args = parser.parse_args()
    try:
        with ExitStack() as stack:
            server = stack.enter_context(ThreadingHTTPServer(("127.0.0.1", args.port), Handler))
            if args.demo:
                from demo import create_demo
                directory = stack.enter_context(tempfile.TemporaryDirectory(prefix="pixel-office-"))
                server.office = create_demo(Path(directory))
            else:
                server.office = Office(args.codex_home, args.data_dir)
                server.office.refresh()
            stack.callback(server.office.db.close)
            print(f"对话办公室  http://127.0.0.1:{server.server_port}/", flush=True)
            try:
                server.serve_forever()
            except KeyboardInterrupt:
                pass
    except (OSError, sqlite3.Error, ValueError) as exc:
        sys.exit(f"办公室启动失败：{exc}")


if __name__ == "__main__":
    main()
