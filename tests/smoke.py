"""Browser smoke test. Serves the site, opens it at phone and desktop width, and clicks through the main features.
Run: pip install playwright && playwright install chromium && python tests/smoke.py"""
import os
import socket
import subprocess
import sys
import time

from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))


def free_port():
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    port = s.getsockname()[1]
    s.close()
    return port


failures = []


def check(cond, msg):
    if not cond:
        failures.append(msg)
        print("FAIL:", msg)


port = free_port()
server = subprocess.Popen(
    [sys.executable, "-m", "http.server", str(port), "--bind", "127.0.0.1"],
    cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
)
try:
    time.sleep(1.0)
    url = "http://127.0.0.1:%d/" % port
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for width in (400, 1100):
            tag = "[%dpx] " % width
            page = browser.new_page(viewport={"width": width, "height": 800})
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.goto(url + "?debug")
            page.wait_for_timeout(500)

            check(page.evaluate("document.getElementById('picker').getBoundingClientRect().height") == 0, tag + "picker should be closed at load")
            check(not page.evaluate("document.documentElement.scrollWidth > window.innerWidth"), tag + "page scrolls sideways")
            check(page.evaluate("document.querySelectorAll('.slotwrap').length") == 5, tag + "expected 5 enemy slots")
            check(page.evaluate("document.querySelectorAll('#plan .items li').length") >= 1, tag + "plan is empty")
            check(page.evaluate("document.querySelectorAll('#rollout .kv').length") == 6, tag + "roulette did not render")
            check(page.evaluate("document.querySelectorAll('.team .tm').length") == 5, tag + "enemy icon row missing")
            check("version" in page.evaluate("document.getElementById('dbg') ? document.getElementById('dbg').textContent : ''"), tag + "debug panel missing")

            for i in range(4):
                page.click(".tab >> nth=%d" % i)
                check(page.evaluate("document.getElementById('plan').textContent.length") > 20, tag + "tab %d is empty" % i)

            page.click("#mepick")
            check(page.evaluate("document.getElementById('picker').getBoundingClientRect().height") > 0, tag + "picker did not open")
            check(page.evaluate("document.querySelectorAll('.pk-item').length") >= 150, tag + "picker grid is short")
            page.fill("#pks", "cho")
            check(page.evaluate("document.querySelectorAll('.pk-item').length") == 1, tag + "picker search failed")
            page.click(".pk-item")
            check(page.evaluate("document.getElementById('me').value") == "Cho'Gath", tag + "picking a champion failed")
            check(page.evaluate("document.getElementById('picker').getBoundingClientRect().height") == 0, tag + "picker did not close")

            for opt in page.eval_on_selector_all("#style option", "els => els.map(e => e.value)"):
                page.select_option("#style", opt)
                check(page.evaluate("document.getElementById('plan').textContent.length") > 20, tag + "style %s broke the plan" % opt)
            for opt in page.eval_on_selector_all("#role option", "els => els.map(e => e.value)"):
                page.select_option("#role", opt)
            page.click(".tab >> nth=3")
            for i in range(6):
                page.click("#rx .chip >> nth=%d" % i)
            check(page.evaluate("document.querySelectorAll('#plan .items li').length") >= 1, tag + "reactions did not render")

            for _ in range(20):
                page.click("#roll")
            check(page.evaluate("document.querySelectorAll('#rollout .kv').length") == 6, tag + "roulette broke after rerolls")
            check(not errors, tag + "script errors: %s" % errors)
            page.close()
        browser.close()
finally:
    server.terminate()

if failures:
    print("\n%d check(s) failed" % len(failures))
    sys.exit(1)
print("Smoke test passed")
