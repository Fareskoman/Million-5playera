# -*- coding: utf-8 -*-
"""Animate the last shots with a hard spending cap.
Before each shot: read the live balance; stop if (spent so far + expected cost of the next shot) > CAP.
After each shot: log the real cost from the balance difference.
"""
import json, os, subprocess, sys, urllib.request

CAP = 1300
EXPECTED = 320          # Veo 3.1, 8 s, 1080p, with audio (measured: 4807 credits / 15 clips)
SHOTS = ["6.3", "3.2", "4.2", "6.2"]   # most important first: 6.3 carries «هذي… حديثة»
HERE = os.path.dirname(os.path.abspath(__file__))
LOG = os.path.join(os.path.dirname(HERE), "09_Runway", "budget_log.txt")


def balance():
    r = urllib.request.Request("https://api.dev.runwayml.com/v1/organization",
                               headers={"X-Runway-Version": "2024-11-06", "Authorization": "Bearer proxy-injected"})
    return json.load(urllib.request.urlopen(r, timeout=60))["creditBalance"]


def log(msg):
    print(msg, flush=True); open(LOG, "a").write(msg + "\n")


start = balance(); log(f"START balance={start} cap={CAP}")
for sid in SHOTS:
    spent = start - balance()
    if spent + EXPECTED > CAP:
        log(f"STOP before {sid}: spent={spent}, next would exceed cap"); break
    b0 = balance()
    r = subprocess.run([sys.executable, os.path.join(HERE, "runway_make.py"), "video", sid], capture_output=True, text=True)
    b1 = balance()
    log(f"{sid}: cost={b0 - b1} balance={b1} total_spent={start - b1} rc={r.returncode} {r.stdout.strip().splitlines()[-1:] } {r.stderr.strip()[-300:]}")
    if r.returncode: log("STOP on error"); break
log(f"END total_spent={start - balance()}")
