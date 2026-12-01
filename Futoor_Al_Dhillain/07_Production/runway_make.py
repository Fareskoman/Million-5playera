# -*- coding: utf-8 -*-
"""Runway production for Futoor Al Dhillain v2.
  python3 runway_make.py key 1.1        -> keyframe image for shot 1.1
  python3 runway_make.py video 1.1      -> animate the approved keyframe
  python3 runway_make.py all            -> every missing keyframe then every missing video
The API key is injected by the session proxy; nothing secret lives here.
State is kept in 09_Runway/state.json so no task is ever submitted twice by accident.
"""
import base64, io, json, os, sys, time, urllib.request, urllib.error
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from shots import S, REFS  # noqa

API = "https://api.dev.runwayml.com/v1"
HDR = {"X-Runway-Version": "2024-11-06", "Content-Type": "application/json", "Authorization": "Bearer proxy-injected"}
OUT = os.path.join(ROOT, "09_Runway"); os.makedirs(os.path.join(OUT, "keyframes"), exist_ok=True); os.makedirs(os.path.join(OUT, "clips"), exist_ok=True)
STATE = os.path.join(OUT, "state.json")
KEY_MODEL = os.environ.get("KEY_MODEL", "gemini_image3.1_flash")
VID_MODEL = os.environ.get("VID_MODEL", "veo3.1")
SHADOW_RULE = ("RULE: the shadow is only a flat, soft-edged, uniformly dark grey silhouette cast by the desk lamp onto the tiles; "
               "it never gains colour, face, clothing details or a 3D body, and no object ever appears on the wall itself.")
NEG = "coloured shadow, shadow with face, figure painted on wall, objects flying on wall, text, captions, subtitles, watermark, logo distortion, extra fingers, duplicate characters, mirrored characters, realistic human photo"


def load():
    return json.load(open(STATE)) if os.path.exists(STATE) else {}


def save(st):
    json.dump(st, open(STATE, "w"), indent=1, ensure_ascii=False)


def req(method, path, body=None):
    r = urllib.request.Request(API + path, method=method, headers=HDR, data=json.dumps(body).encode() if body else None)
    try:
        with urllib.request.urlopen(r, timeout=120) as f:
            return json.loads(f.read())
    except urllib.error.HTTPError as e:
        raise SystemExit(f"HTTP {e.code} {path}: {e.read().decode()[:1500]}")


def data_uri(path, maxside=1400):
    im = Image.open(path).convert("RGB"); im.thumbnail((maxside, maxside))
    b = io.BytesIO(); im.save(b, "JPEG", quality=90)
    return "data:image/jpeg;base64," + base64.b64encode(b.getvalue()).decode()


def ref_path(k):
    return os.path.normpath(os.path.join(ROOT, "00_References", REFS[k][0]))


def wait(task_id, label):
    t0 = time.time()
    while True:
        t = req("GET", f"/tasks/{task_id}")
        st = t.get("status")
        if st == "SUCCEEDED":
            return t["output"]
        if st in ("FAILED", "CANCELLED"):
            raise SystemExit(f"{label} {st}: {t.get('failure')} {t.get('failureCode')}")
        print(f"  {label}: {st} {int(time.time()-t0)}s", flush=True)
        time.sleep(10)


def download(url, dest):
    with urllib.request.urlopen(url, timeout=300) as f, open(dest, "wb") as o:
        o.write(f.read())


def shot_by_id(sid):
    return next(s for s in S if s["id"] == sid)


def make_key(sid, st, force=False):
    s = shot_by_id(sid); dest = os.path.join(OUT, "keyframes", f"SH{sid}.png")
    if s["key"].startswith("("): return
    if os.path.exists(dest) and not force: return
    refs = [k for k in s["refs"] if k in REFS][:6]
    body = None if (st.get(sid, {}).get("key_task") and not force) else {"model": KEY_MODEL, "ratio": "1344:768",
            "promptText": s["key"] + " Keep every character exactly like the reference images (same face, outfit, colours, proportions). Flour packs must match the reference artwork exactly, letters unchanged." + (" There are NO flour bags, sacks, jars with labels or any packaging anywhere in the frame." if "pack" not in s["key"].lower() else " The ONLY packaging in the frame is the Modern Mills packs described; no other bags, sacks or brands.") + " No text, letters or logos anywhere else.",
            "referenceImages": [{"uri": data_uri(ref_path(k)), "tag": k.lower().replace("_", "")} for k in refs]}
    tid = st.get(sid, {}).get("key_task") if not force else None
    if not tid:
        tid = req("POST", "/text_to_image", body)["id"]; st.setdefault(sid, {})["key_task"] = tid; save(st)
    url = wait(tid, f"key {sid}")[0]
    download(url, dest); print("  saved", dest, flush=True)


def make_video(sid, st, force=False):
    s = shot_by_id(sid); key = os.path.join(OUT, "keyframes", f"SH{sid}.png")
    dest = os.path.join(OUT, "clips", f"SH{sid}.mp4")
    if s["key"].startswith("(") or (os.path.exists(dest) and not force): return
    dur = 8  # 1080p supports 8 s only; trimmed in the edit
    body = None if (st.get(sid, {}).get("vid_task") and not force) else {"model": VID_MODEL, "promptImage": data_uri(key, 1920), "ratio": "1920:1080", "duration": dur,
            "promptText": ((SHADOW_RULE + " ") if "shadow" in s["prompt"].lower() else "") + s["prompt"], "audio": True, "negativePrompt": NEG}
    tid = st.get(sid, {}).get("vid_task") if not force else None
    if not tid:
        tid = req("POST", "/image_to_video", body)["id"]; st.setdefault(sid, {})["vid_task"] = tid; save(st)
    url = wait(tid, f"video {sid}")[0]
    download(url, dest); print("  saved", dest, flush=True)


if __name__ == "__main__":
    mode, *ids = sys.argv[1:]
    st = load(); force = "--force" in ids; ids = [i for i in ids if i != "--force"]
    todo = ids or [s["id"] for s in S]
    if mode in ("key", "all"):
        for i in todo: make_key(i, st, force)
    if mode in ("video", "all"):
        for i in todo: make_video(i, st, force)
