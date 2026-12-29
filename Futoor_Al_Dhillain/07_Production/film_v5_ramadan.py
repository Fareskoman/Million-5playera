# -*- coding: utf-8 -*-
"""«سفرة الظلّين» — Ramadan short film (v5). Keyframes on Runway (gemini_image3.1_flash, ~7 credits each).
Video + lip-sync are produced in ElevenLabs (Kling O3 Pro / ElevenLabs Lipsync) after approval.
  python3 film_v5_ramadan.py keys [ids] [--force]
"""
import base64, io, json, os, sys, time, urllib.request, urllib.error
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "14_Ramadan_v5"); os.makedirs(f"{OUT}/keys", exist_ok=True)
STATE = f"{OUT}/state.json"; RUNWAY_FLOOR = 250   # never let the Runway balance drop below this
API = "https://api.dev.runwayml.com/v1"; H = {"X-Runway-Version": "2024-11-06", "Content-Type": "application/json", "Authorization": "Bearer x"}
R = {"dana": "00_References/IMG_1709_Dana.png", "fat": "00_References/IMG_1708_Fatfoot.png", "hash": "00_References/IMG_1711_Uncle_Hashem.png",
     "uml": "00_References/IMG_1710_Um_Lin.png", "packs": "00_References/IMG_1705_Home_Flour_Packs.png",
     "scale": "12_Film_v3/keys/SCALE.png", "shadow": "14_Ramadan_v5/keys/SHADOW.png"}

LOOK = ("Premium stylized 3D animated feature-film still, Pixar-like quality, cinematic composition, rich warm Ramadan evening light. "
        "Setting: a small bakery in historic Jeddah Al-Balad during Ramadan before sunset: ivory square wall tiles, wooden worktable, stone oven, "
        "carved wooden roshan windows, strings of glowing Ramadan lanterns and crescent decorations, a brass Ramadan lantern (fanoos) on a narrow wooden shelf. ")
RULES = ("Fatfoot is a TINY golden hamster chef (white chef hat, red neckerchief, short wheat apron), palm-sized, smaller than a flour pack, exactly as in the scale reference. "
         "His big shadow on the wall is cast by the brass fanoos: a giant chubby HAMSTER silhouette with chef hat, two small round ears, stubby arms, never a human figure, "
         "flat, soft-edged, uniformly dark, on the vertical wall only. Everyone is fasting: nobody eats or drinks before the sunset iftar scenes. ")
DANA = "Dana (young Saudi baker: dusty-pink hijab, sage-green dress, floury beige apron)"
HASH = "Uncle Hashem (jolly cafe owner: grey beard, white thobe, red shemagh, black agal)"
UML = "Um Lin (black embroidered abaya, dark shawl with beige flowers, woven basket)"

SHOTS = [  # id, refs, keyframe prompt
 ("R01", ["dana"], "Wide establishing shot at golden hour: a narrow historic Jeddah Al-Balad alley with coral-stone houses, wooden roshan balconies, strings of Ramadan lanterns, neighbours carrying trays; the warm bakery window glows in the centre, and through it only the giant hamster shadow is seen on the inner wall. Fatfoot himself is NOT visible. No people eating."),
 ("R02", ["dana", "shadow"], f"Inside the bakery: {DANA} rolling dough at the table, copying the giant hamster-chef shadow kneading dough on the wall behind her, cast by the brass fanoos. Fatfoot himself is not visible, only his shadow."),
 ("R03", ["dana", "shadow"], f"The giant hamster-chef shadow on the wall mid-somersault over its rolling pin; {DANA} below freezes, eyebrows raised. Fatfoot himself is not visible."),
 ("R04", ["fat", "scale", "shadow"], "Shelf-level close-up: tiny Fatfoot dangling in mid-air by his apron tie caught on a miniature rolling pin, right beside the glowing brass fanoos, his giant shadow on the wall behind, proud expression."),
 ("R05", ["hash"], f"Through the carved wooden serving hatch: {HASH} holding a small chalkboard; behind him in the alley a long empty iftar sufra mat with empty plates being laid, golden late-afternoon light, lanterns."),
 ("R06", ["dana", "shadow"], f"{DANA} shaking an old dented unlabeled tin canister, puzzled; on the wall behind her the fanoos casts the hamster shadow hunched like a little old grandmother leaning on a cane."),
 ("R07", ["fat", "packs", "scale"], "High angle: tiny Fatfoot on the shelf turning the brass fanoos; its warm patterned light falls on three Modern Mills home flour packs on the table below (left to right Brown, Superior, Pastry), the gold wheat logos glinting."),
 ("R08", ["dana", "packs"], f"Close: {DANA} pouring the Modern Mills Brown flour pack into a bowl; next to it Jeddah shurayk breads, round braided sesame bread rings, golden, fresh from the oven."),
 ("R09", ["dana", "packs", "fat", "scale"], f"Close: {DANA} folding crisp triangular sambosa pastries beside the Modern Mills Pastry flour pack; tiny Fatfoot helps press an edge with a tiny fork."),
 ("R10", ["packs"], "Macro food shot: golden luqaimat dumplings in a bowl drizzled with glossy date syrup and sesame, the Modern Mills Superior flour pack softly in the background, warm steam. No characters in this shot."),
 ("R11", ["dana", "shadow"], f"On the wall the hamster shadow and {DANA}'s shadow carry one huge tray together; below, Dana and tiny Fatfoot carry a tray of shurayk, sambosa and luqaimat toward the door."),
 ("R12", ["hash", "uml", "dana"], f"Sunset in the Al-Balad alley: a long iftar sufra on the ground with dates, Arabic coffee dallah, shurayk, sambosa, luqaimat; {HASH}, {UML} with two children, {DANA} and neighbours sit waiting, hands resting, nobody eating yet, lanterns glowing, sky orange to blue."),
 ("R13", ["shadow"], "On the coral-stone wall above the sufra, all the family shadows gather together side by side; the tiny hamster-chef shadow holds hands with a woman's shadow; lantern light, magical warm mood."),
 ("R14", ["hash"], f"Iftar has begun after sunset: {HASH} at the sufra taking his first bite of shurayk after a date, eyes closing with delight, blue-hour sky, lanterns."),
 ("R15", ["dana", "packs", "uml"], f"At the sufra {DANA} smiling turns the three Modern Mills packs toward the guests; {UML} beside her laughing and holding two plates."),
 ("R16", ["packs", "fat", "scale"], "Hero product shot at night: the three Modern Mills home flour packs left to right Brown, Superior, Pastry on a wooden table, before them shurayk, luqaimat and sambosa on plates, a brass fanoos and a crescent decoration glowing; tiny Fatfoot bowing with his hat on the shelf above. Packs sharp, labels exact."),
]
BY = {s[0]: s for s in SHOTS}


def data_uri(path, m=1500):
    im = Image.open(os.path.join(ROOT, path)).convert("RGB"); im.thumbnail((m, m)); b = io.BytesIO(); im.save(b, "JPEG", quality=88)
    return "data:image/jpeg;base64," + base64.b64encode(b.getvalue()).decode()


def call(method, path, body=None):
    r = urllib.request.Request(API + path, method=method, headers=H, data=json.dumps(body).encode() if body else None)
    try:
        return json.loads(urllib.request.urlopen(r, timeout=180).read())
    except urllib.error.HTTPError as e:
        raise SystemExit(f"HTTP {e.code}: {e.read().decode()[:600]}")


def key(sid, force=False):
    dest = f"{OUT}/keys/{sid}.png"
    if os.path.exists(dest) and not force: return
    if call("GET", "/organization")["creditBalance"] - 8 < RUNWAY_FLOOR: raise SystemExit("Runway floor reached")
    st = json.load(open(STATE)) if os.path.exists(STATE) else {}
    if sid == "SHADOW":
        refs, desc = ["fat", "scale"], ("Tiny Fatfoot stands on a narrow wooden shelf right in front of a glowing brass Ramadan fanoos; the fanoos casts his giant shadow on the ivory tiled wall: "
                                       "a huge chubby hamster silhouette with chef hat, small round ears, stubby arms. No packs, no text.")
    else:
        _, refs, desc = BY[sid]
    packs = "pack" in desc.lower()
    prompt = LOOK + desc + " " + RULES + ("The only packaging is the real Modern Mills packs exactly as in the packs reference. " if packs
                                          else "No flour bags, packs or labels anywhere. ") + "No text or logos except on those packs. Characters identical to their references."
    refs = [r for r in refs if os.path.exists(os.path.join(ROOT, R[r]))]
    tid = None if force else st.get(sid)
    if not tid:
        tid = call("POST", "/text_to_image", {"model": "gemini_image3.1_flash", "ratio": "1344:768", "promptText": prompt,
                                               "referenceImages": [{"uri": data_uri(R[r]), "tag": r} for r in refs]})["id"]
        st[sid] = tid; json.dump(st, open(STATE, "w"))
    while True:
        t = call("GET", f"/tasks/{tid}")
        if t["status"] == "SUCCEEDED": break
        if t["status"] in ("FAILED", "CANCELLED"): print(f"{sid} FAILED {t.get('failure')}", flush=True); return
        time.sleep(8)
    open(dest, "wb").write(urllib.request.urlopen(t["output"][0], timeout=120).read()); print(f"key {sid} ok", flush=True)


if __name__ == "__main__":
    _, *ids = sys.argv[1:] if len(sys.argv) > 1 else ["keys"]
    force = "--force" in ids; ids = [i for i in ids if i != "--force"] or ["SHADOW"] + [s[0] for s in SHOTS]
    for i in ids: key(i, force)
