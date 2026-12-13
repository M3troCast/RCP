"""Checks that pressing P in the helper's window turns on phone access without a restart.
Runs the helper with a pseudo terminal as its keyboard. Run: python tests/phone-key.py"""
import os
import select
import socket
import subprocess
import sys
import time
import urllib.request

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


def lan_ip():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("10.255.255.255", 1))
        ip = s.getsockname()[0]
        s.close()
        return None if ip.startswith("127.") else ip
    except Exception:
        return None


def reachable(host, port):
    try:
        urllib.request.urlopen("http://%s:%d/api/live" % (host, port), timeout=1).read()
        return True
    except Exception:
        return False


def read_until(fd, text, seconds=6):
    buf = b""
    end = time.time() + seconds
    while time.time() < end:
        r, _, _ = select.select([fd], [], [], 0.2)
        if r:
            try:
                buf += os.read(fd, 4096)
            except OSError:
                break
        if text.encode() in buf:
            break
    return buf.decode(errors="replace")


port = free_port()
master, slave = os.openpty()
proc = subprocess.Popen(
    ["node", os.path.join(ROOT, "helper", "rcp-helper.js"), "--no-open", "--port", str(port), "--game-url", "http://127.0.0.1:1"],
    stdin=slave, stdout=slave, stderr=slave, close_fds=True,
)
os.close(slave)
try:
    out = read_until(master, "Press P")
    check("Press P" in out, "the helper should offer the P key: %r" % out)
    check("On your phone" not in out, "phone address should not show before P is pressed")
    ip = lan_ip()
    if ip:
        check(not reachable(ip, port), "helper should not answer on the network address before P is pressed")
    os.write(master, b"p")
    out = read_until(master, "Press Ctrl+C", 6)
    check("Press Ctrl+C" in out, "the helper should print its address again after P: %r" % out)
    if ip:
        check("http://%s:%d" % (ip, port) in out, "the phone address should be printed after P: %r" % out)
        check(reachable(ip, port), "helper should answer on the network address after P")
    check(reachable("127.0.0.1", port), "helper should still answer on this PC after P")
    if not ip:
        print("note: no network address in this environment, so only the local checks ran")
finally:
    proc.terminate()
    proc.wait()

if failures:
    print("\n%d check(s) failed" % len(failures))
    sys.exit(1)
print("Phone key test passed")
