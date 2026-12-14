#!/usr/bin/env python3
"""Red Canyon Dust self-test: opens index.html?fresh=1&autostart=1&selftest=1 in headless Chrome and
prints the "TEST ..." console lines (selfTest() in js/14-main.js). Exit code 1 on any TEST FAIL or page error.

    python3 tests/selftest.py            # writes tests/selftest.log too
"""
import pathlib, sys, time
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
LOG = ROOT / "tests" / "selftest.log"
lines, done = [], [False]
def on_console(m):
    t = m.text
    if t.startswith("TEST") or m.type == "error":
        lines.append(t); print(t, flush=True)
        if t == "TEST done": done[0] = True
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", args=["--use-angle=swiftshader", "--autoplay-policy=no-user-gesture-required", "--js-flags=--expose-gc", "--enable-precise-memory-info"])
    pg = b.new_page(viewport={"width": 1280, "height": 800})
    pg.on("console", on_console); pg.on("pageerror", lambda e: (lines.append(f"pageerror: {e}"), print(f"pageerror: {e}", flush=True)))
    pg.goto((ROOT / "index.html").as_uri() + "?fresh=1&autostart=1&selftest=1")
    t0 = time.time()
    while not done[0] and time.time() - t0 < 280: pg.wait_for_timeout(500)
    b.close()
LOG.write_text("\n".join(lines) + "\n")
ok = sum(1 for l in lines if l.startswith("TEST ok")); bad = [l for l in lines if "FAIL" in l or (l.startswith("pageerror") and "Pointer Lock" not in l)]   # headless Chrome has no pointer lock
print(f"\n{ok} ok, {len(bad)} failed{'' if done[0] else ', DID NOT FINISH'}")
sys.exit(0 if done[0] and not bad else 1)
