# -*- coding: utf-8 -*-
"""Final edit of Futoor Al Dhillain v2 from the Runway clips.
python3 assemble_v2.py  ->  10_Final/Futoor_Al_Dhillain_v2.mp4 (+ stems)
Per-shot in-points live in IN_POINTS; everything else comes from shots.py.
"""
import os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from shots import S, FPS, DURATION, DIALOGUE  # noqa
from speech_map import speech_spans

CLIPS = os.path.join(ROOT, "09_Runway", "clips")
OUT = os.path.join(ROOT, "10_Final"); WORK = os.path.join(OUT, "work")
os.makedirs(WORK, exist_ok=True)
W, H = 1920, 1080
AMIRI_B = "/usr/share/fonts/opentype/fonts-hosny-amiri/Amiri-Bold.ttf"
F = lambda size: ImageFont.truetype(AMIRI_B, size, layout_engine=ImageFont.Layout.RAQM)
CREAM = (243, 233, 218); BROWN = (90, 58, 34)

# seconds into each 8 s Runway clip where the shot's cut begins (tuned after viewing)
IN_POINTS = {}
OUT_POINTS = {'7.3': 7.0, '7.1': 7.0, '4.1': 6.5}   # manual overrides: shot id -> seconds of clip to use


def cut_len(s):
    if s['id'] in OUT_POINTS: return OUT_POINTS[s['id']]
    nominal = s['end'] - s['start']
    if any(d[0] == s['id'] for d in DIALOGUE):
        sp = speech_spans(os.path.join(CLIPS, f"SH{s['id']}.mp4"))
        end = (sp[-1][1] + 0.5) if sp else 8.0
        return round(min(8.0, max(nominal, end)), 2)
    return round(min(8.0, nominal + 1.0), 2)
BOARD_INSERT = 1.5
STILL_DUR = {'3.2': 5.0, '4.2': 5.0, '6.2': 4.0, '6.3': 4.0}   # seconds of chalkboard insert at the head of shot 7.3


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode: raise SystemExit(" ".join(cmd[:6]) + "\n" + r.stderr[-2000:])


def text_img(txt, font, fill):
    d = ImageDraw.Draw(Image.new("RGBA", (10, 10)))
    bb = d.textbbox((0, 0), txt, font=font, direction="rtl")
    im = Image.new("RGBA", (bb[2]-bb[0]+20, bb[3]-bb[1]+20), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((10-bb[0], 10-bb[1]), txt, font=font, fill=fill, direction="rtl")
    return im


def chalkboard_png(path):
    """Chalkboard close-up: wooden frame, slate, chalk title + dish name (accurate Arabic)."""
    rng = np.random.default_rng(7)
    bg = Image.new("RGB", (W, H), (120, 84, 52))
    wood = (rng.normal(0, 1, (H, W)).cumsum(axis=1) % 40 - 20) * 0.6
    wood = Image.fromarray(np.clip(np.stack([120 + wood, 84 + wood*0.7, 52 + wood*0.5], -1), 0, 255).astype("uint8"))
    bg = wood.filter(ImageFilter.GaussianBlur(1.2))
    slate = np.full((H-200, W-260, 3), (38, 46, 42), float) + rng.normal(0, 6, (H-200, W-260, 1))
    smudge = Image.fromarray(np.clip(slate, 0, 255).astype("uint8")).filter(ImageFilter.GaussianBlur(2))
    bg.paste(smudge, (130, 100))
    ink = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    t1 = text_img("فطور اليوم", F(120), (236, 232, 220, 235))
    t2 = text_img("فطور الظلّين", F(210), (250, 246, 236, 255))
    ink.alpha_composite(t1, ((W - t1.width)//2, 170))
    d = ImageDraw.Draw(ink)
    d.line((520, 400, W-520, 400), fill=(236, 232, 220, 200), width=5)
    d.rectangle((360, 470, W-360, 900), outline=(236, 232, 220, 170), width=5)
    ink.alpha_composite(t2, ((W - t2.width)//2, 540))
    a = np.array(ink).astype(float)  # chalk grain: punch random holes in the strokes
    a[..., 3] *= (rng.random((H, W)) > 0.22) * rng.uniform(0.75, 1, (H, W))
    ink = Image.fromarray(a.astype("uint8")).filter(ImageFilter.GaussianBlur(0.6))
    bg = bg.convert("RGBA"); bg.alpha_composite(ink); bg.convert("RGB").save(path)


def endcard_png(path):
    pk = Image.open(os.path.join(ROOT, "01_Storyboard", "panels", "B3_S8_Product_Pairs.png")).convert("RGB")
    bg = Image.new("RGB", (W, H), CREAM)
    pw = 1520; ph = int(pk.height * pw / pk.width)
    bg.paste(pk.resize((pw, ph), Image.LANCZOS), ((W - pw)//2, 28))
    tg = text_img("لكلّ وصفة دقيقها.", F(78), BROWN + (255,))
    bg = bg.convert("RGBA"); bg.alpha_composite(tg, ((W - tg.width)//2, 28 + ph + 18)); bg.convert("RGB").save(path)


def still_clip(png, dur, out, zoom_to=1.06):
    n = int(round(dur * FPS))
    run(["ffmpeg", "-y", "-loglevel", "error", "-loop", "1", "-i", png, "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo",
         "-vf", f"scale=3840:-1,zoompan=z='1+({zoom_to}-1)*on/{n}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={n}:s={W}x{H}:fps={FPS}",
         "-frames:v", str(n), "-t", f"{dur}", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "16", "-c:a", "aac", "-ar", "48000", out])


def shot_segment(s, out, dur, offset=0.0):
    src = os.path.join(CLIPS, f"SH{s['id']}.mp4")
    run(["ffmpeg", "-y", "-loglevel", "error", "-ss", f"{offset}", "-i", src, "-t", f"{dur}",
         "-vf", f"scale={W}:{H}:flags=lanczos,fps={FPS},setsar=1",
         "-af", f"aresample=48000,afade=t=in:d=0.06,afade=t=out:st={max(0, dur-0.08)}:d=0.08",
         "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "16", "-c:a", "aac", "-ar", "48000", "-ac", "2", out])


def main():
    segs = []
    for s in S:
        have = os.path.exists(os.path.join(CLIPS, f"SH{s['id']}.mp4"))
        dur = (cut_len(s) if have else STILL_DUR.get(s["id"], 4.0)) if s["id"] != "8.2" else 4.0
        if s["id"] == "7.3": dur += BOARD_INSERT
        out = os.path.join(WORK, f"seg_{s['id']}.mp4")
        if s["id"] == "8.2":
            png = os.path.join(WORK, "endcard.png"); endcard_png(png); still_clip(png, dur, out, 1.0)
        elif s["id"] == "7.3":
            png = os.path.join(WORK, "board.png"); chalkboard_png(png)
            b = os.path.join(WORK, "seg_7.3_board.mp4"); still_clip(png, BOARD_INSERT, b, 1.08)
            c = os.path.join(WORK, "seg_7.3_clip.mp4"); shot_segment(s, c, dur - BOARD_INSERT, IN_POINTS.get("7.3", 0))
            segs += [b, c]; continue
        elif not os.path.exists(os.path.join(CLIPS, f"SH{s['id']}.mp4")):
            dur = STILL_DUR.get(s["id"], 4.0)   # not animated yet: approved keyframe with gentle push-in
            still_clip(os.path.join(ROOT, "09_Runway", "keyframes", f"SH{s['id']}.png"), dur, out, 1.08)
        else:
            shot_segment(s, out, dur, IN_POINTS.get(s["id"], 0))
        segs.append(out); print(s["id"], dur, flush=True)
    lst = os.path.join(WORK, "list.txt")
    open(lst, "w").write("".join(f"file '{p}'\n" for p in segs))
    joined = os.path.join(WORK, "joined.mp4")
    run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", joined])
    final = os.path.join(OUT, "Futoor_Al_Dhillain_v2.mp4")
    run(["ffmpeg", "-y", "-loglevel", "error", "-i", joined,
         "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-pix_fmt", "yuv420p",
         "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-ac", "2", "-movflags", "+faststart", final])
    run(["ffmpeg", "-y", "-loglevel", "error", "-i", final, "-vn", "-c:a", "pcm_s16le", os.path.join(OUT, "Futoor_Al_Dhillain_v2_audio.wav")])
    print("done", final)


if __name__ == "__main__":
    main()
