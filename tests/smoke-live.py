"""Browser test for automatic enemy detection. Starts a fake League game, the helper, and a browser.
Run: python tests/smoke-live.py  (needs: pip install playwright && playwright install chromium)"""
import os
import socket
import subprocess
import sys
import time
import urllib.request

from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
failures = []


def check(cond, msg):
    if not cond:
        failures.append(msg)
        print("FAIL:", msg)


def free_port():
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    p = s.getsockname()[1]
    s.close()
    return p


def wait_http(url, tries=40):
    for _ in range(tries):
        try:
            urllib.request.urlopen(url, timeout=1)
            return
        except Exception:
            time.sleep(0.15)
    raise RuntimeError("server did not start: " + url)


def scenario(game_port, name):
    urllib.request.urlopen("http://127.0.0.1:%d/__set?scenario=%s" % (game_port, name), timeout=2).read()


game_port, helper_port, site_port = free_port(), free_port(), free_port()
procs = [
    subprocess.Popen(["node", os.path.join(ROOT, "tests", "fake-game.js"), str(game_port)]),
    subprocess.Popen(["node", os.path.join(ROOT, "helper", "rcp-helper.js"), "--no-open", "--port", str(helper_port), "--game-url", "http://127.0.0.1:%d" % game_port], stdout=subprocess.DEVNULL),
    subprocess.Popen([sys.executable, "-m", "http.server", str(site_port), "--bind", "127.0.0.1"], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL),
]


def enemies(page):
    return page.evaluate("[0,1,2,3,4].map(i => document.getElementById('en'+i).value)")


def wait_for(page, js, ms=6000):
    try:
        page.wait_for_function(js, timeout=ms)
        return True
    except Exception:
        return False


try:
    wait_http("http://127.0.0.1:%d/" % helper_port)
    wait_http("http://127.0.0.1:%d/" % site_port)
    scenario(game_port, "none")
    with sync_playwright() as p:
        browser = p.chromium.launch()

        # 1. Page served by the helper itself (the normal way to use it)
        page = browser.new_page(viewport={"width": 400, "height": 900})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto("http://127.0.0.1:%d/?livems=300&debug" % helper_port)
        check(wait_for(page, "document.getElementById('livestate').textContent === 'Waiting for a game'"), "should say it is waiting when no game runs")
        check(enemies(page)[0] == "Malphite", "example team should stay until a game is found: %s" % enemies(page))
        check(page.evaluate("document.getElementById('livedl').hidden"), "download link should be hidden when the helper is running")
        check(page.evaluate("document.getElementById('installbtn').hidden"), "install button should be hidden until the browser offers it")
        page.evaluate("""() => { window.__prompted = 0; const e = new Event('beforeinstallprompt'); e.prompt = () => { window.__prompted++; return Promise.resolve(); }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); window.dispatchEvent(e); }""")
        check(not page.evaluate("document.getElementById('installbtn').hidden"), "install button should show when the browser offers install")
        page.click("#installbtn")
        check(page.evaluate("window.__prompted") == 1, "install button did not open the browser's install prompt")
        check(page.evaluate("document.getElementById('installbtn').hidden"), "install button should hide after it is used")

        scenario(game_port, "a")
        check(wait_for(page, "document.getElementById('en0').value === 'Wukong'"), "enemy team did not fill in: %s" % enemies(page))
        check(enemies(page) == ["Wukong", "Nunu", "LeBlanc", "Kai'Sa", "Renata Glasc"], "wrong enemies: %s" % enemies(page))
        check(page.evaluate("document.getElementById('me').value") == "Cho'Gath", "my champion not detected")
        check(page.evaluate("document.getElementById('role').value") == "Jungle", "my role not detected")
        check(page.evaluate("document.getElementById('style').value") in ("chotank", "choap"), "Cho'Gath style not kept")
        check(page.evaluate("document.getElementById('lane').value") == "1", "lane opponent should be the enemy jungler")
        check("Filled in from your game" in page.inner_text("#livemsg"), "status text: " + page.inner_text("#livemsg"))
        check(page.evaluate("document.querySelectorAll('.team .tm').length") == 5, "enemy icon row missing")
        check(page.evaluate("document.getElementById('plan').textContent.length") > 40, "plan did not update")
        check("Wukong" in page.inner_text("#read"), "enemy read did not update")

        # 2. A manual edit is not overwritten while the same game runs
        page.fill("#en0", "Garen")
        page.wait_for_timeout(1500)
        check(page.evaluate("document.getElementById('en0').value") == "Garen", "manual edit was overwritten mid-game")

        # 3. Fill in now puts the game back
        page.click("#livenow")
        check(page.evaluate("document.getElementById('en0').value") == "Wukong", "Fill in now did not restore the game")

        # 4. A new game replaces the team
        scenario(game_port, "none")
        page.wait_for_timeout(2500)
        scenario(game_port, "b")
        check(wait_for(page, "document.getElementById('en0').value === 'Garen' && document.getElementById('en1').value === 'Zed'"), "second game did not load: %s" % enemies(page))

        # 5. Auto off: nothing changes by itself, Fill in now still works
        page.uncheck("#liveauto")
        scenario(game_port, "none")
        page.wait_for_timeout(2500)
        scenario(game_port, "c")
        page.wait_for_timeout(2000)
        check(enemies(page)[0] == "Garen", "auto-fill happened while switched off: %s" % enemies(page))
        check(wait_for(page, "!document.getElementById('livenow').hidden"), "Fill in now should show when a game is found")
        page.click("#livenow")
        check(enemies(page) == ["Ornn", "Sejuani", "Malphite", "Ezreal", "Leona"], "Fill in now (auto off): %s" % enemies(page))
        page.check("#liveauto")

        # 6. Helper stops: the page says so and keeps the team
        for proc in procs[1:2]:
            proc.terminate()
            proc.wait()
        check(wait_for(page, "document.getElementById('livestate').textContent === 'Helper not found'"), "should say the helper is gone")
        check(not page.evaluate("document.getElementById('livedl').hidden"), "download link should show when the helper goes away")
        check(enemies(page)[0] == "Ornn", "team should stay when the helper goes away")
        check(not errors, "script errors: %s" % errors)
        page.close()

        # 7. Page hosted elsewhere, helper on this PC (cross-origin)
        procs[1] = subprocess.Popen(["node", os.path.join(ROOT, "helper", "rcp-helper.js"), "--no-open", "--port", str(helper_port), "--game-url", "http://127.0.0.1:%d" % game_port], stdout=subprocess.DEVNULL)
        wait_http("http://127.0.0.1:%d/" % helper_port)
        scenario(game_port, "a")
        page = browser.new_page(viewport={"width": 1100, "height": 900})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto("http://127.0.0.1:%d/?livems=300&helper=http://127.0.0.1:%d" % (site_port, helper_port))
        check(wait_for(page, "document.getElementById('en0').value === 'Wukong'", 8000), "hosted page could not reach the helper: %s" % enemies(page))
        check(not errors, "script errors (hosted): %s" % errors)
        page.close()

        # 8. No helper at all
        page = browser.new_page()
        page.goto("http://127.0.0.1:%d/?livems=300" % site_port)
        check(wait_for(page, "document.getElementById('livestate').textContent === 'Helper not found'"), "no-helper message missing")
        check(not page.evaluate("document.getElementById('livedl').hidden"), "download link should show when there is no helper")
        check(page.evaluate("document.getElementById('livedl').getAttribute('href')").endswith("/releases/latest/download/RCP-Helper.exe"), "download link points at the wrong file")
        check(page.evaluate("document.getElementById('en0').value") == "Malphite", "example team should stay without a helper")
        page.close()
        browser.close()
finally:
    for proc in procs:
        proc.terminate()

if failures:
    print("\n%d check(s) failed" % len(failures))
    sys.exit(1)
print("Live smoke test passed")
