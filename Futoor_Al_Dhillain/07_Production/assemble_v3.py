# -*- coding: utf-8 -*-
"""Final edit of Futoor Al Dhillain v3.
Picture: Runway clips in shot order + chalkboard insert + end card (frozen product frame + tagline) + post-credit tag.
Sound: lip-sync shots keep their own (ElevenLabs) voice; other lines are laid as off-screen/shadow voice;
one continuous oud score ducked under dialogue and dropped for the shadow blackout; SFX on cue.
"""
import os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.path.insert(0, HERE)
import importlib.util
spec = importlib.util.spec_from_file_location("f", os.path.join(HERE, "film_v3.py")); F = importlib.util.module_from_spec(spec); spec.loader.exec_module(F)
from assemble_v2 import chalkboard_png, still_clip, text_img, F as FONT, CREAM, BROWN  # reuse tested helpers
from PIL import Image

V3 = os.path.join(ROOT, "12_Film_v3"); CL = f"{V3}/clips"; W = f"{V3}/work"; os.makedirs(W, exist_ok=True)
VO = os.path.join(ROOT, "11_Voices/final"); AU = f"{V3}/audio"
FPS = 24

# off-screen / shadow lines: shot -> [(voice file, seconds into the shot)]
OVER = {"C07": [("04_Fatfoot.mp3", 1.2)], "C09": [("05_Fatfoot.mp3", 1.0)], "C12": [("06_Fatfoot.mp3", 0.2), ("07_Dana.mp3", 1.9)],
        "C17": [("08_Dana.mp3", 0.1), ("09_Fatfoot.mp3", 2.7)], "C19": [("10_Dana.mp3", 2.0)], "C20": [("11_Fatfoot.mp3", 0.3)],
        "C23": [("13_Fatfoot.mp3", 0.8)], "C27": [("15_Hashem.mp3", 0.3)], "C29": [("17_Narrator.mp3", 0.4)]}
SFX = {"C07": [("sfx_tin.mp3", 0.0)], "C09": [("sfx_glint.mp3", 2.4)], "C10": [("sfx_glint.mp3", 2.0)], "C15": [("sfx_bread.mp3", 0.0)],
       "C16": [("sfx_glint.mp3", 2.6)], "C20": [("sfx_cup.mp3", 0.0)], "C21": [("sfx_glint.mp3", 0.6)], "C30": [("sfx_flourfall.mp3", 1.2)]}
QUIET = {"C19", "C20", "C25"}   # music dips out: shadow blackout, the question, the tasting


def run(c):
    r = subprocess.run(c, capture_output=True, text=True)
    if r.returncode: raise SystemExit(" ".join(c[:8]) + "\n" + r.stderr[-1500:])


def dur(p):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p], capture_output=True, text=True).stdout)


def norm_clip(src, out, keep_audio):
    a = ["-af", "aresample=48000"] if keep_audio else ["-af", "volume=0,aresample=48000"]
    has_a = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a", "-show_entries", "stream=index", "-of", "csv=p=0", src],
                           capture_output=True, text=True).stdout.strip()
    inp = ["-i", src] if has_a else ["-i", src, "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo"]
    run(["ffmpeg", "-y", "-v", "error", *inp, "-shortest", "-vf", f"scale=1920:1080:flags=lanczos,fps={FPS},setsar=1", *a,
         "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", "-c:a", "aac", "-ar", "48000", "-ac", "2", out])


def endcard(out_png):
    fr = f"{W}/c29_last.png"
    run(["ffmpeg", "-y", "-v", "error", "-sseof", "-0.1", "-i", f"{CL}/C29.mp4", "-frames:v", "1", fr])
    im = Image.open(fr).convert("RGB").resize((1920, 1080)); band = Image.new("RGBA", (1920, 170), CREAM + (235,))
    im = im.convert("RGBA"); im.alpha_composite(band, (0, 910))
    tg = text_img("لكلّ وصفة دقيقها.", FONT(84), BROWN + (255,)); im.alpha_composite(tg, ((1920 - tg.width)//2, 920))
    im.convert("RGB").save(out_png)


def main():
    order = [s[0] for s in F.SHOTS]
    segs, cues, t = [], [], 0.0      # cues: (kind, file, absolute time)
    for sid in order:
        if sid == "C28":            # chalkboard insert right before Um Lin
            png = f"{W}/board.png"; chalkboard_png(png); b = f"{W}/seg_board.mp4"; still_clip(png, 1.6, b, 1.08); segs.append(b); t += 1.6
        if sid == "C30":            # end card before the post-credit tag
            png = f"{W}/endcard.png"; endcard(png); e = f"{W}/seg_end.mp4"; still_clip(png, 4.0, e, 1.0); segs.append(e); t += 4.0
        src = f"{CL}/{sid}.mp4"
        if not os.path.exists(src):
            print("MISSING", sid); continue
        out = f"{W}/seg_{sid}.mp4"; norm_clip(src, out, keep_audio=(F.BY[sid][1] == "S")); d = dur(out)
        for f, off in OVER.get(sid, []): cues.append(("vo", f"{VO}/{f}", t + off))
        for f, off in SFX.get(sid, []): cues.append(("sfx", f"{AU}/{f}", t + off))
        if sid in QUIET: cues.append(("quiet", None, (t, t + d)))
        segs.append(out); t += d
    # tag line «حديثة!» from Fatfoot's line 02 (2.0 s – end) over the tag shot
    tagv = f"{W}/tag_hadeetha.wav"; run(["ffmpeg", "-y", "-v", "error", "-ss", "1.95", "-i", f"{VO}/02_Fatfoot.mp3", tagv])
    cues.append(("vo", tagv, t - 1.4))
    total = t
    lst = f"{W}/list.txt"; open(lst, "w").write("".join(f"file '{p}'\n" for p in segs))
    picture = f"{W}/picture.mp4"
    run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", picture])

    # --- sound mix ---
    vo_inputs, vo_filters, n = [], [], 0
    for kind, f, at in cues:
        if kind in ("vo", "sfx"):
            vo_inputs += ["-i", f]; n += 1
            vol = "1.6" if kind == "vo" else "0.8"
            vo_filters.append(f"[{n}:a]aresample=48000,aformat=channel_layouts=stereo,volume={vol},adelay={int(at*1000)}|{int(at*1000)}[c{n}]")
    quiet = [c[2] for c in cues if c[0] == "quiet"]
    music_gain = "+".join([f"between(t,{a:.2f},{b:.2f})" for a, b in quiet]) or "0"
    mi = n + 1
    filt = ";".join(vo_filters) + ";" if vo_filters else ""
    mixins = "".join(f"[c{i}]" for i in range(1, n + 1))
    filt += f"[0:a]aresample=48000[clipa];[clipa]{mixins}amix=inputs={n+1}:normalize=0:duration=first[dia];"
    filt += f"[{mi}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:{total:.2f},volume='if({music_gain},0.06,0.32)':eval=frame,afade=t=out:st={total-2.5:.2f}:d=2.5[mus];"
    filt += "[dia]asplit=2[dia1][dia2];[mus][dia2]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=350[duck];"
    filt += "[dia1][duck]amix=inputs=2:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11[aout]"
    final = os.path.join(ROOT, "10_Final", "Futoor_Al_Dhillain_v3.mp4")
    run(["ffmpeg", "-y", "-v", "error", "-i", picture, *vo_inputs, "-i", f"{AU}/music.mp3", "-filter_complex", filt,
         "-map", "0:v", "-map", "[aout]", "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-pix_fmt", "yuv420p",
         "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-movflags", "+faststart", final])
    share = final.replace(".mp4", "_share.mp4")
    run(["ffmpeg", "-y", "-v", "error", "-i", final, "-c:v", "libx264", "-crf", "24", "-preset", "slow", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", share])
    print("done", final, round(total, 2))


if __name__ == "__main__":
    main()
