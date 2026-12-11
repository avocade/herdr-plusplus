#!/usr/bin/env python3
"""Write layouts/herdr-plusplus.json: Herdr's own `main` layout with the Claude
status bar along the bottom of the work area. Creates one new file; refuses to
overwrite it. Usage: new-layout.py <herdr-app home>"""
import json, os, subprocess, sys

home = sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser("~/.config/herdr-app")
src = os.path.join(home, "layouts", "main.json")
dst = os.path.join(home, "layouts", "herdr-plusplus.json")
if not os.path.exists(src):
    sys.exit(f"no {src}: open Herdr once first")
if os.path.lexists(dst):
    sys.exit(f"{dst} exists already; remove it first to make it again")

def find(node, id_):
    if isinstance(node, dict):
        if node.get("id") == id_:
            return node
        for v in node.values():
            hit = find(v, id_)
            if hit:
                return hit
    elif isinstance(node, list):
        for v in node:
            hit = find(v, id_)
            if hit:
                return hit
    return None

layout = json.load(open(src))
work = find(layout, "work")
if not work or not isinstance(work.get("children"), list):
    sys.exit("Herdr's main layout changed shape (no 'work' area); add the status block by hand, see claude-status/README.md")
try:
    version = subprocess.run(["herdr-app", "--version"], capture_output=True, text=True).stdout.split()[-1]
except Exception:
    version = None
layout["title"] = "Herdr-plusplus"
layout["cloned_from"] = {"name": "main", "version": version}
status = {"id": "status", "type": "block", "size": {"px": 28}, "content": {"mod": "claude-status"}}
ids = [c.get("id") for c in work["children"]]
if "status" not in ids:
    if "work-bottom" in ids:
        work["children"][ids.index("work-bottom")] = status
    else:
        work["children"].append(status)
with open(dst, "w") as f:
    json.dump(layout, f, indent=2)
    f.write("\n")
print(f"wrote {dst}\nshow it: herdr-app do layout.switch --name herdr-plusplus")
