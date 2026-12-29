# -*- coding: utf-8 -*-
"""Futoor Al Dhillain v3 — cinematic cut with ElevenLabs voices.
Keyframes: gemini_image3.1_flash with character references.
Motion shots: klingO3_pro (first frame + references). Lip-sync shots: seedance2_5 + referenceAudio.
Hard budget guard: never let total spend (from the 3,745 starting balance) pass CAP.
  python3 film_v3.py keys [ids]   |   python3 film_v3.py video [ids]
"""
import base64, io, json, os, sys, time, urllib.request, urllib.error
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "12_Film_v3"); os.makedirs(f"{OUT}/keys", exist_ok=True); os.makedirs(f"{OUT}/clips", exist_ok=True)
STATE = f"{OUT}/state.json"; LOG = f"{OUT}/budget_log.txt"
START_BALANCE, CAP = 3745, 3500
API = "https://api.dev.runwayml.com/v1"; H = {"X-Runway-Version": "2024-11-06", "Content-Type": "application/json", "Authorization": "Bearer x"}

R = {  # references
    "dana": "00_References/IMG_1709_Dana.png", "fat": "00_References/IMG_1708_Fatfoot.png",
    "hash": "00_References/IMG_1711_Uncle_Hashem.png", "uml": "00_References/IMG_1710_Um_Lin.png",
    "packs": "00_References/IMG_1705_Home_Flour_Packs.png", "set": "12_Film_v3/keys/SHADOW.png",
    "scale": "12_Film_v3/keys/SCALE.png", "shadow": "12_Film_v3/keys/SHADOW.png",
}
V = "11_Voices/final/"
LOOK = ("Stylized 3D animated family feature film, warm cinematic lighting, shallow depth of field. Jeddah bakery: ivory square tiles, "
        "wooden worktable, stone oven, carved wooden roshan window, narrow wooden shelf with an old black metal desk lamp. ")
RULES = ("Fatfoot is a TINY hamster, palm-sized, always smaller than a flour pack, exactly as in the scale reference. "
         "The big shadow on the tiles is ALWAYS Fatfoot's own shadow cast by the desk lamp: a giant chubby HAMSTER silhouette with a round body, a chef hat, two small round ears, short stubby arms and tiny paws, exactly like the shadow reference. It is never a human figure. It is flat, soft-edged, uniformly dark grey, never coloured, never with a face. "
         "The shadow falls on the vertical tiled WALL behind, never on the table or floor. ")
DANA = "Dana (dusty-pink hijab, sage-green dress, floury beige apron)"
FAT = "Fatfoot (tiny golden hamster chef: white chef hat, red neckerchief, short wheat apron)"
HASH = "Uncle Hashem (grey beard, white thobe, red shemagh, black agal) with a brass dallah and small handle-less Saudi coffee cups"
UML = "Um Lin (black embroidered abaya, dark shawl with beige flowers, woven basket)"

# id, model(K/S/none), seconds, refs, keyframe prompt, motion prompt, audio file (S only)
SHOTS = [
 ("C01","K",4,["dana","set","fat"],f"Extreme close-up of a giant hamster-chef shadow on ivory tiles, rolling dough with a long rolling pin; at frame edge {DANA}'s hands copy the motion.",
  "Dramatic slow dolly back from the giant hamster-chef shadow on the tiles to reveal Dana copying every rolling stroke. Epic, mock-serious mood.",None),
 ("C02","K",3,["dana","set","fat"],f"Medium shot: {DANA} at the worktable, the giant hamster-chef shadow on the wall tiles mid somersault over its rolling pin. Fatfoot himself is NOT visible anywhere in this frame, only his shadow.",
  "The flat hamster shadow flips head-over-heels over its rolling pin; Dana stops mid-move, stunned. Locked camera.",None),
 ("C04","S",4,["fat","scale","set"],f"Shelf-level close-up: {FAT} dangling in mid-air by his apron tie caught on a miniature rolling pin at the shelf edge, in front of the glowing desk lamp.",
  f"{FAT} dangles by his apron tie, kicks his tiny feet, straightens his chef hat with dignity and proudly speaks the line in the reference audio with exact lip sync. Slow push-in.", "02_Fatfoot.mp3"),
 ("C05","K",3,["fat","dana","scale","set"],f"Wide shot: {DANA} laughing at the table, high on the shelf tiny {FAT} just landed beside the lamp.",
  "The tiny hamster unhooks and drops onto the shelf with a small bump and dusts off his hat; Dana laughs with a hand over her mouth. Gentle crane down.",None),
 ("C06","S",4,["hash","set"],f"Through the carved wooden serving hatch: {HASH} holding a small chalkboard with one empty chalk box, palms and roshan behind him at dawn.",
  f"{HASH} turns the chalkboard toward camera and speaks the line in the reference audio with exact lip sync, warm and jolly. Slow push-in.", "03_Hashem.mp3"),
 ("C07","K",4,["dana","set"],f"Medium shot: {DANA} shaking an old dented unlabeled tin canister; on the tiles behind her the lamp casts a shadow of the hamster hunched over like a little old grandmother leaning on a cane.",
  "Dana shakes the empty tin; the shadow hobbles like a grandmother with a cane; Dana bursts out laughing. Slow orbit to the right.",None),
 ("C08","K",3,["fat","set"],"Close on the ivory tiles: a giant flat hamster-chef shadow wagging one huge finger 'no'.",
  "The grandmother shadow straightens into the hamster-chef silhouette and wags its giant finger side to side. Locked camera.",None),
 ("C09","K",4,["fat","packs","scale","set"],f"High angle: tiny {FAT} on the shelf swivelling the desk lamp; its warm spotlight lands on three Modern Mills packs on the table below.",
  "The spotlight glides across the table and lands on the three flour packs; the gold wheat logos glint. Camera tilts down from the shelf to the packs.",None),
 ("C10","K",4,["dana","packs","set"],f"Medium shot: {DANA} reaching for an old wooden sieve while a giant shadow finger wags 'no' on the tiles; beside her the Modern Mills Brown flour pack.",
  "Dana pulls her hand back from the sieve and lifts the Brown flour pack, front label to camera; the gold wheat logo glints. Slow push-in.",None),
 ("C11","K",3,["packs"],"Macro: flour pouring from a Modern Mills Brown pack into a ceramic bowl on a kitchen scale, flour dust in warm light.",
  "Flour cascades into the bowl, a soft cloud rises in the light. Slow motion, slight push-in.",None),
 ("C12","K",4,["fat","dana","scale","set"],f"Side angle: tiny {FAT} on the shelf near the lamp holding his arms wide apart to show a size; on the wall his big flat hamster shadow shows wide arms; below, {DANA} happily shapes a very large round of bread dough.",
  "Fatfoot spreads his paws; the giant shadow paws spread across the wall; Dana copies and makes a huge loaf. Slow pan from shelf down to the loaf.",None),
 ("C13","K",3,["dana","set"],f"Over-the-shoulder from behind {DANA} looking up at the giant shadow paws on the tiles.",
  "Dana tilts her head at the giant shadow, comically comparing hands. Locked camera, her face unseen.",None),
 ("C14","K",4,["fat","dana","scale","set"],f"{FAT} stepping back from the lamp so his shadow shrinks; {DANA} below shaping small round brown loaves.",
  "The shadow shrinks to a small loaf size; Dana shapes small round brown loaves with two pats. Match-cut feel, slow push-in.",None),
 ("C15","K",3,["dana","set"],f"Close-up: {DANA}'s hands breaking open a round brown wholewheat loaf fresh from the oven, steam rising.",
  "Her thumbs break the crusty loaf open, steam curls up from the brown crumb. Macro, slow motion.",None),
 ("C16","K",4,["dana","packs","fat","set"],f"{DANA} wagging her own finger at an old cracked wooden spoon; behind her the shadow frozen mid-wag; the Modern Mills Pastry pack beside her.",
  "Dana wags her finger at the spoon before the shadow can; the shadow freezes then claps; she lifts the Pastry flour pack, gold logo glints. Slow arc.",None),
 ("C17","K",4,["fat","scale","set"],f"Close-up: tiny {FAT} on the shelf with comically puffed cheeks, eyes wide, looking down at an overstuffed white-cheese pastry.",
  "The hamster's cheeks puff up, eyes dart side to side, mouth tightly closed. Slow push-in.",None),
 ("C18","K",3,["dana","set"],f"Macro: {DANA}'s fingers sealing a half-moon white-cheese fatayer pastry with three pinches on the edge.",
  "Three neat pinches seal the half-moon pastry. Macro, locked camera.",None),
 ("C19","K",4,["dana","fat","set"],f"Side view: {DANA} in an oven mitt sliding a tray of golden half-moon cheese fatayer onto a tall rack between the lamp and the wall; the shadow half covered.",
  "The tray's edge slowly wipes the hamster-chef shadow off the wall until the wall is plain. Locked camera, still and quiet.",None),
 ("C20","K",4,["dana","set"],f"{DANA} near the cooling tray turning toward the hatch where a small handle-less Saudi coffee cup sits on the sill beside a brass dallah.",
  "Focus racks from Dana's oven mitt to the coffee cup on the hatch sill; she turns her head, curious. Shallow depth of field.",None),
 ("C21","S",4,["dana","packs","set"],f"{DANA} confidently pulling the Modern Mills Superior flour pack toward a bowl of butter and green cardamom.",
  f"{DANA} pulls the Superior flour pack forward with a decisive smile and speaks the line in the reference audio with exact lip sync. Slow push-in.", "12_Dana.mp3"),
 ("C22","K",4,["dana","set"],"Macro: the base of a clean handle-less coffee cup with a raised rosette pressing into squares of cardamom shortbread dough.",
  "The cup presses and lifts three times, leaving crisp rosette imprints. Slow slide along the row.",None),
 ("C23","K",4,["dana","fat","scale","set"],f"{DANA} holding up a golden rosette-stamped cookie; the hamster-chef shadow has returned on the tiles, leaning in amazed; tiny {FAT} on the shelf staring.",
  "The lamp beam returns and the shadow leans in toward the cookie in amazement. Slow push-in.",None),
 ("C24","S",3,["dana","set"],f"Medium close-up: {DANA} proudly presenting a golden flower-stamped cardamom cookie near her face, warm bakery light.",
  f"{DANA} tilts her head like a proud chef and speaks the line in the reference audio with exact lip sync, confident and warm. Locked close-up.", "14_Dana.mp3"),
 ("C25","K",4,["hash","uml","set"],f"At the hatch in honey morning light: {HASH} and {UML} tasting a brown loaf, a half-moon cheese fatayer and a stamped cookie.",
  "They take bites and close their eyes, savouring; cheese stretches, crumbs fall into a saucer. Slow push-in.",None),
 ("C26","S",3,["hash","set"],f"Close-up of {HASH} at the hatch, just swallowed a bite, amazed.",
  f"{HASH} speaks the line in the reference audio with exact lip sync, amazed and delighted. Locked close-up.", "15_Hashem.mp3"),
 ("C27","K",4,["dana","packs","hash","set"],f"{DANA} turning the three Modern Mills packs to face {HASH}; behind her on the tiles her shadow hand high-fives the tiny hamster's paw shadow.",
  "Dana turns the packs toward Hashem with a smile; behind her the two shadows meet in a high five. Slow arc.",None),
 ("C28","S",3,["uml","set"],f"Medium close-up of {UML} at the cafe hatch raising two fingers.",
  f"{UML} raises two fingers and speaks the line in the reference audio with exact lip sync, confident neighbourhood warmth. Locked camera.", "16_UmLin_padded.mp3"),
 ("C29","K",4,["packs","fat","scale","set"],f"Frontal product shot: three Modern Mills packs left to right Brown, Superior, Pastry, each with its bake in front on a long plate (round brown loaf, rosette cookie, half-moon cheese fatayer); high on the shelf tiny {FAT} bowing, the old tin now holding wooden spoons.",
  "Very slow push-in; the hamster sweeps his hat in a bow, his shadow bows high on the tiles away from the packs. Packs stay sharp and still.",None),
 ("C30","K",4,["fat","scale","set"],f"Tiny {FAT} on the worktable holding a tiny coffee cup over a cookie, a mound of flour beside him.",
  "He tries to stamp the cookie, slips and tumbles into the flour mound with a puff, pops out completely white and strikes a proud pose; his giant shadow strikes the same pose. Locked camera.",None),
]
SHOTS.insert(2, ("C03","S",3,["dana","set"],f"Medium shot: {DANA} at the worktable, arms crossed, eyebrow raised, looking at the giant hamster-chef shadow on the tiles. Fatfoot himself is NOT visible, only his shadow.",
  f"{DANA} crosses her arms, raises an eyebrow at the giant hamster shadow and speaks the line in the reference audio with exact lip sync, amused and playful. Slow push-in to a medium close-up.", "01_Dana.mp3"))
DROP = {"C08", "C11", "C13", "C26"}
DUR = {"C03":4,"C04":4,"C06":5,"C10":3,"C14":3,"C16":3,"C19":3,"C20":3,"C22":3,"C23":3,"C24":4,"C25":3,"C28":4,"C30":3}
SHOTS = [(a, m, DUR.get(a, d), *rest) for (a, m, d, *rest) in SHOTS if a not in DROP]
BY = {s[0]: s for s in SHOTS}


def data_uri(path, maxside=1600, kind="image"):
    p = os.path.join(ROOT, path)
    if kind == "audio":
        return "data:audio/mpeg;base64," + base64.b64encode(open(p, "rb").read()).decode()
    im = Image.open(p).convert("RGB"); im.thumbnail((maxside, maxside)); b = io.BytesIO(); im.save(b, "JPEG", quality=88)
    return "data:image/jpeg;base64," + base64.b64encode(b.getvalue()).decode()


def call(method, path, body=None):
    r = urllib.request.Request(API + path, method=method, headers=H, data=json.dumps(body).encode() if body else None)
    try:
        return json.loads(urllib.request.urlopen(r, timeout=180).read())
    except urllib.error.HTTPError as e:
        raise SystemExit(f"HTTP {e.code}: {e.read().decode()[:800]}")


def balance():
    return call("GET", "/organization")["creditBalance"]


def log(m):
    print(m, flush=True); open(LOG, "a").write(m + "\n")


def st_load():
    return json.load(open(STATE)) if os.path.exists(STATE) else {}


def st_save(s):
    json.dump(s, open(STATE, "w"), indent=1)


def wait(tid):
    while True:
        t = call("GET", f"/tasks/{tid}")
        if t["status"] == "SUCCEEDED": return t["output"][0]
        if t["status"] in ("FAILED", "CANCELLED"): raise SystemExit(f"task {tid} {t['status']}: {t.get('failure')}")
        time.sleep(12)


def fetch(url, dest):
    open(dest, "wb").write(urllib.request.urlopen(url, timeout=300).read())


def guard(expected):
    spent = START_BALANCE - balance()
    if spent + expected > CAP:
        log(f"STOP: spent={spent}, next≈{expected} would pass cap {CAP}"); sys.exit(2)
    return spent


def key(sid, force=False):
    dest = f"{OUT}/keys/{sid}.png"
    if os.path.exists(dest) and not force: return
    st = st_load()
    if sid == "SHADOW":
        refs = ["fat", "scale"]
        prompt = (LOOK + "Shadow reference: tiny Fatfoot the hamster chef stands on the shelf right in front of the glowing desk lamp, and the lamp casts his "
                  "giant shadow on the ivory tiles: a huge chubby round hamster silhouette with a chef hat, two small round ears, stubby arms and tiny paws. "
                  "The shadow is flat, soft-edged, uniformly dark grey. " + RULES)
    elif sid == "SCALE":
        refs = ["fat", "dana", "packs"]
        prompt = (LOOK + "Scale reference sheet on a wooden worktable: tiny Fatfoot the golden hamster chef standing next to a Modern Mills flour pack "
                  "(he reaches only to the lower third of the pack) and next to Dana's open hand (he is about the size of her palm). Clean, even light. " + RULES)
    else:
        s = BY[sid]; refs = [r for r in s[3] if r != "scale" or os.path.exists(os.path.join(ROOT, R["scale"]))]
        packs = ("pack" in s[4].lower())
        prompt = (LOOK + s[4] + " " + RULES + ("The only packaging is the real Modern Mills packs exactly as in the packs reference (white bag, gold wheat logo, coloured front panel), no other bags. "
                  if packs else "There are NO flour bags, packs, sacks or labels anywhere in the frame. ") + "No text or logos except on those packs. Keep every character identical to the references.")
        refs = [r for r in refs if r != "packs" or packs]
    guard(8)
    tid = st.get(sid, {}).get("key") if not force else None
    if not tid:
        body = {"model": "gemini_image3.1_flash", "ratio": "1344:768", "promptText": prompt,
                "referenceImages": [{"uri": data_uri(R[r]), "tag": r} for r in refs]}
        tid = call("POST", "/text_to_image", body)["id"]; st.setdefault(sid, {})["key"] = tid; st_save(st)
    fetch(wait(tid), dest); log(f"key {sid} ok balance={balance()}")


def video(sid, force=False):
    s = BY[sid]; dest = f"{OUT}/clips/{sid}.mp4"
    if os.path.exists(dest) and not force: return
    st = st_load(); model, secs = s[1], s[2]
    expected = secs * (68 if model == "S" else 17) + 5
    b0 = balance(); guard(expected)
    tid = st.get(sid, {}).get("vid") if not force else None
    if not tid:
        refimgs = [data_uri(R[r]) for r in s[3] if os.path.exists(os.path.join(ROOT, R[r]))][:4]
        if model == "K":
            body = {"model": "klingO3_pro", "promptImage": data_uri(f"12_Film_v3/keys/{sid}.png", 1920), "ratio": "1920:1080",
                    "duration": secs, "promptText": RULES + s[5], "references": [{"uri": u} for u in refimgs[:3]]}
        else:
            body = {"model": "seedance2_5", "ratio": "1920:1080", "duration": secs, "promptText": LOOK + RULES + s[5],
                    "promptImage": [{"uri": data_uri(f"12_Film_v3/keys/{sid}.png")}] + [{"uri": u} for u in refimgs[:2]],
                    "referenceAudio": [{"type": "audio", "uri": data_uri(V + s[6], kind="audio")}]}
        res = call("POST", "/image_to_video", body); tid = res["id"]
        st.setdefault(sid, {})["vid"] = tid; st_save(st); log(f"{sid} submitted est={res.get('estimatedCost')}")
    fetch(wait(tid), dest); b1 = balance()
    log(f"video {sid} ok cost={b0 - b1} total_spent={START_BALANCE - b1}")


if __name__ == "__main__":
    mode, *ids = sys.argv[1:]; force = "--force" in ids; ids = [i for i in ids if i != "--force"]
    ids = ids or [s[0] for s in SHOTS]
    for i in ids:
        (key if mode == "keys" else video)(i, force)
