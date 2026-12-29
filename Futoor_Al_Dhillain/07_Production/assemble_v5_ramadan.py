# -*- coding: utf-8 -*-
"""Edit «سفرة الظلّين» (Ramadan v5): full short film + 30 s promo + 15 s vertical.
Speaking shots use ElevenLabs lip-sync clips (R04L/R05L/R14L/R15L) whose audio is the exact recorded line,
so dialogue stays frame-locked. Off-screen lines (shadow) are placed only where no mouth is visible.
  python3 assemble_v5_ramadan.py [film|promo|vertical|all]
"""
import json, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
V5 = os.path.join(ROOT, "14_Ramadan_v5"); C = f"{V5}/clips"; A = f"{V5}/audio"; VO = f"{V5}/voices"
CF = f"{V5}/clips_fixed"  # shots whose AI-misspelled pack labels were corrected (fix_pack_labels.py)


def clip(name):
    fx = f"{CF}/{name}.mp4"
    return fx if os.path.exists(fx) else f"{C}/{name}.mp4"
WORK = f"{V5}/work/edit"; OUT = os.path.join(ROOT, "10_Final"); os.makedirs(WORK, exist_ok=True)
W, H, FPS = 1920, 1080, 24
AMIRI_B = "/usr/share/fonts/opentype/fonts-hosny-amiri/Amiri-Bold.ttf"

# (name, source, in-point, duration or None=full, keep clip audio (lip-synced line))
FILM = [
    ("R01", "R01", 0, 5.0, False), ("R02", "R02", 0, 4.0, False), ("R03", "R03", 0, 4.0, False),
    ("R04", "R04L", 0, None, True), ("R05", "R05L", 0, None, True),
    ("R06", "R06", 0, 3.2, False), ("R07", "R07", 0, 2.6, False),
    ("R08", "R08", 0, 4.0, False), ("R09", "R09", 0, 4.0, False), ("R10", "R10", 0, 4.0, False), ("R11", "R11", 0, 4.0, False),
    ("R12", "R12", 0, 6.0, False), ("R13", "R13", 0, 5.0, False),
    ("R14", "R14L", 0, None, True), ("R15", "R15L", 0, None, True),
    ("R16", "R16", 0, 6.0, False), ("END", None, 0, 4.0, False),
]
# off-screen / narration voices: shot -> [(file, offset)]
OVER = {"R06": [("V06_Fatfoot_awwal.mp3", 0.0)], "R07": [("V07_Fatfoot_dahheen.mp3", 0.45)], "R16": [("V16_Narrator.mp3", 0.3)]}
SFX = {"R01": [("alley.mp3", 0.0, 0.30, 6.0)], "R05": [("alley.mp3", 8.0, 0.18, 5.0)],
       "R06": [("sfx_tin.mp3", 0.35, 0.8, None)], "R07": [("sfx_glint.mp3", 1.9, 0.9, None)],
       "R08": [("sfx_flourfall.mp3", 0.2, 0.7, None), ("sfx_bread.mp3", 2.6, 0.6, None)],
       "R12": [("alley.mp3", 15.0, 0.12, 4.0), ("cannon_a.mp3", 0.0, 1.0, 8.0, 4.4)],
       "R16": [("sfx_glint.mp3", 3.2, 0.7, None)], "END": [("sfx_glint.mp3", 0.4, 0.6, None)]}
MUSIC_DIP = ("R12", 4.0, 2.6)   # shot, offset, length: music almost silent around the iftar cannon

PROMO = ["R01", "R04", "R07", "R08", "R10", "R12", "R14", "R16", "END"]
PROMO_TRIM = {"R01": 2.5, "R08": 2.5, "R10": 2.0, "R12": 3.5, "R16": 6.0, "END": 2.5}
VERT = ["R04", "R07", "R16", "END"]
VERT_TRIM = {"R16": 6.0, "END": 2.0}


def run(c): subprocess.run(c, check=True)
def dur(p): return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p], capture_output=True, text=True).stdout)


def text_layer(txt, size, fill, shadow=True):
    f = ImageFont.truetype(AMIRI_B, size); t = txt
    bb = ImageDraw.Draw(Image.new("RGBA", (10, 10))).textbbox((0, 0), t, font=f, direction="rtl"); w, h = bb[2] - bb[0] + 40, bb[3] - bb[1] + 60
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    if shadow:
        sh = Image.new("RGBA", (w, h), (0, 0, 0, 0)); ImageDraw.Draw(sh).text((20 - bb[0], 30 - bb[1]), t, font=f, fill=(0, 0, 0, 200), direction="rtl")
        im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(6)))
    d.text((20 - bb[0], 30 - bb[1]), t, font=f, fill=fill, direction="rtl"); return im


def endcard(png):
    raw = f"{WORK}/r16_last.png"
    run(["ffmpeg", "-y", "-v", "error", "-sseof", "-0.1", "-i", clip("R16"), "-frames:v", "1", "-vf", f"scale={W}:{H}", raw])
    bg = Image.open(raw).convert("RGBA")
    grad = Image.new("RGBA", (W, H), (0, 0, 0, 0)); g = ImageDraw.Draw(grad)
    for y in range(H):  # dark band at the top for the titles
        a = int(200 * max(0, 1 - y / (H * 0.42)))
        g.line([(0, y), (W, y)], fill=(20, 12, 4, a))
    bg.alpha_composite(grad)
    t1 = text_layer("رمضان يجمعنا", 120, (246, 214, 140, 255)); bg.alpha_composite(t1, ((W - t1.width) // 2, 40))
    t2 = text_layer("المطاحن الحديثة… لكلّ وصفة دقيقها.", 64, (255, 248, 232, 255)); bg.alpha_composite(t2, ((W - t2.width) // 2, 40 + t1.height - 10))
    bg.convert("RGB").save(png)


def endcard_vertical(png):
    raw = f"{WORK}/r16_last.png"
    run(["ffmpeg", "-y", "-v", "error", "-sseof", "-0.1", "-i", clip("R16"), "-frames:v", "1", "-vf", f"scale={W}:{H}", raw])
    fr = Image.open(raw).convert("RGBA").resize((1500, 844), Image.LANCZOS).crop((210, 0, 1290, 844))
    bg = Image.new("RGBA", (1080, 1920), (24, 14, 6, 255)); bg.alpha_composite(fr, (0, 820))
    fade = Image.new("RGBA", (1080, 160), (0, 0, 0, 0)); g = ImageDraw.Draw(fade)
    for y in range(160): g.line([(0, y), (1080, y)], fill=(24, 14, 6, int(255 * (1 - y / 160))))
    bg.alpha_composite(fade, (0, 820))
    t1 = text_layer("رمضان يجمعنا", 130, (246, 214, 140, 255)); bg.alpha_composite(t1, ((1080 - t1.width) // 2, 330))
    t2 = text_layer("المطاحن الحديثة", 72, (255, 248, 232, 255)); bg.alpha_composite(t2, ((1080 - t2.width) // 2, 330 + t1.height))
    t3 = text_layer("لكلّ وصفة دقيقها.", 64, (255, 248, 232, 255)); bg.alpha_composite(t3, ((1080 - t3.width) // 2, 330 + t1.height + t2.height - 10))
    bg.convert("RGB").save(png)


def seg(name, src, tin, d, keep, out, vertical=False):
    vf = f"scale={W}:{H}:flags=lanczos,fps={FPS},setsar=1"
    if vertical: vf = f"scale=-2:1920:flags=lanczos,crop=1080:1920,fps={FPS},setsar=1"
    if name == "END":
        png = f"{WORK}/endcard{'_v' if vertical else ''}.png"; (endcard_vertical if vertical else endcard)(png)
        ow, oh = (1080, 1920) if vertical else (W, H)
        zf = f"scale={ow*2}:-1,zoompan=z='1+0.04*on/{int(d*FPS)}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={int(d*FPS)}:s={ow}x{oh}:fps={FPS}"
        run(["ffmpeg", "-y", "-v", "error", "-loop", "1", "-i", png, "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo",
             "-vf", zf, "-frames:v", str(int(d * FPS)), "-t", f"{d}", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "16", "-c:a", "aac", "-ar", "48000", "-ac", "2", out]); return d
    p = clip(src); d = d or (dur(p) - 0.04)
    a = ["-map", "0:v:0"]
    if keep: a += ["-map", "0:a:0", "-af", f"aresample=48000,apad,atrim=0:{d}"]
    else: a = ["-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo", "-map", "0:v:0", "-map", "1:a:0"]
    cmd = ["ffmpeg", "-y", "-v", "error", "-ss", f"{tin}", "-i", p] + a + ["-t", f"{d}", "-vf", vf, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "16",
           "-c:a", "aac", "-ar", "48000", "-ac", "2", "-shortest", out]
    run(cmd); return d


def build(plan, tag, vertical=False, music_from=0.0):
    segs, t, starts = [], 0.0, {}
    for name, src, tin, d, keep in plan:
        o = f"{WORK}/{tag}_{name}.mp4"; real = seg(name, src, tin, d, keep, o, vertical)
        real = dur(o); starts[name] = t; t += real; segs.append(o)
    lst = f"{WORK}/{tag}_list.txt"; open(lst, "w").write("".join(f"file '{s}'\n" for s in segs))
    picture = f"{WORK}/{tag}_picture.mp4"
    run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", picture])
    total = dur(picture)
    # extra audio layers: voices (ducking key) and sfx
    ins, vox, fx = [], [], []
    def add(path, at, vol, length=None, src_off=0.0):
        i = len(ins) // 4 + 2; ins.extend(["-ss", f"{src_off}", "-i", path])
        f = f"[{i}:a]aresample=48000,aformat=channel_layouts=stereo" + (f",atrim=0:{length},afade=t=out:st={max(0, length-0.8)}:d=0.8" if length else "") + \
            f",volume={vol},adelay={int(at*1000)}|{int(at*1000)}[x{i}]"
        return f, f"[x{i}]"
    filt = []
    for name, lines in OVER.items():
        if name in starts:
            for fn, off in lines:
                f, l = add(f"{VO}/{fn}", starts[name] + off, 1.0); filt.append(f); vox.append(l)
    for name, cues in SFX.items():
        if name in starts:
            for c in cues:
                fn, off, vol, length = c[:4]; srcoff = c[4] if len(c) > 4 else 0.0
                # alley ambience uses `off` as source offset, placed at shot start
                if fn == "alley.mp3": f, l = add(f"{A}/{fn}", starts[name], vol, length, off)
                elif fn.startswith("cannon"): f, l = add(f"{A}/{fn}", starts[name] + srcoff, vol, length)
                else: f, l = add(f"{A}/{fn}", starts[name] + off, vol, length)
                filt.append(f); fx.append(l)
    dip = ""
    if MUSIC_DIP[0] in starts:
        s0 = starts[MUSIC_DIP[0]] + MUSIC_DIP[1]; s1 = s0 + MUSIC_DIP[2]
        dip = f",volume='if(between(t,{s0:.2f},{s1:.2f}),0.12,1)':eval=frame"
    nv = len(vox)
    filt.append(f"[0:a]aresample=48000[dlg]")  # lip-synced lines from the clips
    filt.append(f"[dlg]{''.join(vox)}amix=inputs={nv+1}:normalize=0:duration=first,asplit=2[voice][key]" if nv else "[dlg]asplit=2[voice][key]")
    filt.append(f"[1:a]aresample=48000,atrim={music_from}:{music_from+total},asetpts=PTS-STARTPTS,volume=0.55{dip},"
                f"afade=t=in:d=1.0,afade=t=out:st={total-2.5:.2f}:d=2.5[mus]")
    filt.append("[mus][key]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=350[mducked]")
    filt.append(f"[voice][mducked]{''.join(fx)}amix=inputs={2+len(fx)}:normalize=0:duration=first,loudnorm=I=-15:TP=-1.5:LRA=9[aout]")
    out = os.path.join(OUT, f"Sufrat_Al_Dhillain_Ramadan_{tag}.mp4")
    run(["ffmpeg", "-y", "-v", "error", "-i", picture, "-i", f"{A}/music.mp3"] + ins +
        ["-filter_complex", ";".join(filt), "-map", "0:v", "-map", "[aout]", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-t", f"{total}", out])
    json.dump(starts, open(f"{WORK}/{tag}_timeline.json", "w"), indent=1)
    print(tag, out, round(total, 2), "s", flush=True); return out


def sub(plan_names, trims):
    by = {p[0]: p for p in FILM}; res = []
    for n in plan_names:
        name, src, tin, d, keep = by[n]
        res.append((name, src, tin, trims.get(n, d), keep))
    return res


if __name__ == "__main__":
    what = sys.argv[1] if len(sys.argv) > 1 else "all"
    if what in ("film", "all"): build(FILM, "film")
    if what in ("promo", "all"): build(sub(PROMO, PROMO_TRIM), "promo30", music_from=28.0)
    if what in ("vertical", "all"): build(sub(VERT, VERT_TRIM), "vertical15", vertical=True, music_from=28.0)
