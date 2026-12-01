# -*- coding: utf-8 -*-
"""Build every deliverable of the 'Futoor Al Dhillain' preview package.
Run from anywhere:  python3 07_Production/build.py
"""
import csv, os, subprocess, sys, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from shots import S, DIALOGUE, SFX, MUSIC_OFF, FPS, DURATION, REFS, CHARACTERS, FLOURS  # noqa

W, H = 1920, 1080
NF = FPS * DURATION  # 2448
SR = 48000
P = lambda *a: os.path.join(ROOT, *a)

KUFI_B = "/usr/share/fonts/truetype/noto/NotoKufiArabic-Bold.ttf"
NASKH = "/usr/share/fonts/opentype/fonts-hosny-amiri/Amiri-Regular.ttf"
NASKH_B = "/usr/share/fonts/opentype/fonts-hosny-amiri/Amiri-Bold.ttf"
MONO = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"
F = lambda path, size: ImageFont.truetype(path, size, layout_engine=ImageFont.Layout.RAQM)

BROWN = (90, 58, 34)
CREAM = (243, 233, 218)


def tc(sec, fps=FPS):
    fr = int(round(sec * fps))
    return f"{fr // (3600*fps):02d}:{fr // (60*fps) % 60:02d}:{fr // fps % 60:02d}:{fr % fps:02d}"


def mmss(sec):
    return f"{int(sec)//60:02d}:{int(sec)%60:02d}"


def dlg_for(sid):
    return [d for d in DIALOGUE if d[0] == sid]


# =================================================================== 1. shot list
def build_shotlist():
    os.makedirs(P("03_Shotlist"), exist_ok=True)
    head = ["اللقطة", "المشهد", "عنوان المشهد", "من", "إلى", "TC In", "TC Out", "إطار In", "إطار Out", "عدد الإطارات",
            "المكان", "الشخصيات", "الدقيق", "المراجع", "العدسة / الزاوية", "الإضاءة", "الفعل", "الحوار", "الصوت",
            "لوحة المعاينة", "المعاينة", "التحريك النهائي", "تسجيل الحوار", "المؤثرات الحقيقية"]
    rows = []
    for s in S:
        d = " / ".join(f"{x[3]}: «{x[4]}»" for x in dlg_for(s["id"])) or "—"
        rows.append([s["id"], s["scene"], s["title"], mmss(s["start"]), mmss(s["end"]), tc(s["start"]), tc(s["end"]),
                     s["start"]*FPS, s["end"]*FPS - 1, (s["end"]-s["start"])*FPS,
                     s["place"], "، ".join(s["chars"]), FLOURS[s["flour"]], ", ".join(s["refs"]), s["lens"], s["light"],
                     s["action"], d, s["sfx"], s["panel"] + ".png",
                     "منجز (لوحة)", "متبقٍ", "متبقٍ" if dlg_for(s["id"]) else "لا يوجد حوار", "متبقٍ (مؤقت مركّب)"])
    with open(P("03_Shotlist", "Futoor_Shotlist.csv"), "w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f); w.writerow(head); w.writerows(rows)

    from openpyxl import Workbook
    from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
    wb = Workbook(); ws = wb.active; ws.title = "قائمة اللقطات"; ws.sheet_view.rightToLeft = True
    ws.append(head)
    for r in rows: ws.append(r)
    hdr = PatternFill("solid", fgColor="5A3A22"); thin = Side(style="thin", color="D9C9B0")
    for c in ws[1]:
        c.font = Font(bold=True, color="FFFFFF", name="Arial"); c.fill = hdr
        c.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
    widths = [8, 7, 14, 7, 7, 13, 13, 9, 9, 9, 22, 20, 14, 18, 26, 26, 60, 40, 30, 28, 12, 14, 14, 16]
    for i, wdt in enumerate(widths): ws.column_dimensions[chr(65+i) if i < 26 else "A"].width = wdt
    flour_fill = {"دقيق بُر": "E8D3BF", "دقيق المعجنات": "F2D3C4", "دقيق فاخر": "D3DDEB"}
    done = PatternFill("solid", fgColor="DDEFD9"); todo = PatternFill("solid", fgColor="FBE3D6")
    for row in ws.iter_rows(min_row=2):
        for c in row:
            c.alignment = Alignment(vertical="top", wrap_text=True); c.border = Border(top=thin, bottom=thin, left=thin, right=thin)
            c.font = Font(name="Arial", size=10)
        fl = row[12].value
        if fl in flour_fill: row[12].fill = PatternFill("solid", fgColor=flour_fill[fl])
        row[20].fill = done
        for c in row[21:]: c.fill = todo if "متبق" in str(c.value) else PatternFill()
    ws.freeze_panes = "B2"; ws.row_dimensions[1].height = 32

    ws2 = wb.create_sheet("دليل الأصول"); ws2.sheet_view.rightToLeft = True
    ws2.append(["المعرّف", "الملف", "الوصف", "يُستخدم في اللقطات"])
    for k, (fn, desc) in REFS.items():
        ws2.append([k, "00_References/" + fn, desc, ", ".join(s["id"] for s in S if k in s["refs"]) or "مرجع ثانوي"])
    ws2.append(["Grid A", "00_References/Concept_Grid_A.png", "لوحات مفهوم: 2 · 1 · 4 · 3", "لوحات المعاينة"])
    ws2.append(["Grid B", "00_References/Concept_Grid_B.png", "لوحات مفهوم: 6 · 5 · 8 · 7", "لوحات المعاينة"])
    for c in ws2[1]: c.font = Font(bold=True, color="FFFFFF"); c.fill = hdr
    for col, wdt in zip("ABCD", [12, 42, 70, 40]): ws2.column_dimensions[col].width = wdt

    ws3 = wb.create_sheet("الشخصيات"); ws3.sheet_view.rightToLeft = True
    ws3.append(["الشخصية", "English", "المرجع", "الدور", "ثوابت الشكل", "الصوت المطلوب", "عدد اللقطات"])
    for ch in CHARACTERS:
        n = sum(1 for s in S if any(ch["name"].replace("َ", "").replace("ْ", "") in c.replace("َ", "").replace("ْ", "") for c in s["chars"]))
        ws3.append([ch["name"], ch["en"], ch["ref"], ch["role"], ch["lock"], ch["voice"], n])
    for c in ws3[1]: c.font = Font(bold=True, color="FFFFFF"); c.fill = hdr
    for col, wdt in zip("ABCDEFG", [12, 14, 12, 30, 70, 45, 10]): ws3.column_dimensions[col].width = wdt

    ws4 = wb.create_sheet("المتبقي للنسخة النهائية"); ws4.sheet_view.rightToLeft = True
    ws4.append(["البند", "اللقطات", "الحالة"])
    for r in REMAINING: ws4.append(list(r))
    for c in ws4[1]: c.font = Font(bold=True, color="FFFFFF"); c.fill = hdr
    for col, wdt in zip("ABC", [70, 30, 18]): ws4.column_dimensions[col].width = wdt
    wb.save(P("03_Shotlist", "Futoor_Shotlist.xlsx"))


REMAINING = [
    ("تحريك ثلاثي الأبعاد حقيقي لكل الشخصيات (وضعيات، نقل وزن، تلامس اليد مع الكيس والعجين)", "1.1 → 8.1 (17 لقطة)", "متبقٍ"),
    ("اختبار المصباح/الرف/الجدار بكاميرا جانبية وتثبيته", "1.1، 3.2، 5.1، 7.2، 8.1", "متبقٍ"),
    ("تسجيل ممثلين بشريين بلهجة حجازية خفيفة (5 أصوات) + مزامنة الشفاه", "17 سطر حوار", "متبقٍ"),
    ("تسجيل مؤثرات حقيقية: ورق، نشّابة، كف، فنجان، قرص حواف، كسر بسكوت، طبشور", "انظر عمود الصوت", "مؤقت مركّب"),
    ("موسيقى أصلية بعود حي", "الفيلم كاملًا", "مؤقت مركّب"),
    ("ملفات العبوات الأمامية عالية الدقة (بُر / فاخر / المعجنات) للتتبّع والتركيب", "2.2، 3.1، 4.1، 6.1، 8.1، 8.2", "بانتظار ملف العبوة"),
    ("مشهد فطيرة الجبن (هلال بثلاث قرصات): لوحات المفهوم تُظهر كرواسون — يحتاج أصل طعام جديد", "4.2، 5.1، 7.1، 8.1", "متبقٍ"),
    ("بسكوت بزهرة مطبوعة في صحن فتفوت الصغير + ظل يلتقي (لوحة جديدة)", "6.3، 7.2", "متبقٍ"),
]


# =================================================================== 2. dialogue sheet + SRT
def build_dialogue():
    os.makedirs(P("04_Dialogue"), exist_ok=True)
    def srt_t(s):
        ms = int(round(s*1000)); return f"{ms//3600000:02d}:{ms//60000%60:02d}:{ms//1000%60:02d},{ms%1000:03d}"
    with open(P("04_Dialogue", "Futoor_Dialogue_AR.srt"), "w", encoding="utf-8") as f:
        for i, (sid, a, b, who, line) in enumerate(DIALOGUE, 1):
            f.write(f"{i}\n{srt_t(a)} --> {srt_t(b)}\n{who}: {line}\n\n")
    L = ["# فطور الظلّين — ورقة الحوار وعلامات التوقيت",
         "", "24 إطارًا/ث · 1920×1080 · المدة 01:42 (2448 إطارًا). التوقيت من بداية الفيلم. يُقرأ الحوار حرفيًا؛ وصف الفعل لا يُقرأ.",
         "", "> **حالة المسار:** مسار الحوار في المعاينة **صامت** عمدًا (لا قراءة آلية). تُضاف تسجيلات الممثلين على هذه العلامات قبل تسمية أي نسخة «نهائية».",
         "", "## توجيه الأصوات", "", "| الشخصية | الدور | توجيه الصوت |", "|---|---|---|"]
    for ch in CHARACTERS: L.append(f"| {ch['name']} | {ch['role']} | {ch['voice']} |")
    L += ["", "## ملاحظات أداء عامة", "",
          "- إغلاق الشفتين واضح على الميم والباء، وتلامس الشفة السفلى بالأسنان العليا على الفاء (فتفوت، فطور، فيهم، فرّقهم).",
          "- احتفظ بالوقفة قبل النكتة: «… أنا؟» (4.2) و«مع قهوتك إنتِ…» (5.2) و«ها…» (7.2).",
          "- عمّ هاشم يتذوّق **قبل** الكلام؛ لا كلمة له في 7.1.",
          "- تنفّس فتفوت ونبره يتبعان الجهد (معلّق في 1.2، خدّان منفوخان في 4.2).",
          "- الراوي على جملة المنتج فقط.", "",
          "## جدول السطور", "", "| # | اللقطة | TC In | TC Out | إطار In–Out | الشخصية | السطر | ملاحظة أداء |", "|---|---|---|---|---|---|---|---|"]
    notes = {
        0: "تقليد مرح وهي تلهث قليلًا", 1: "وهو يفك مريوله، كبرياء مجروح", 2: "دافئ، يقلب اللوحة", 3: "واثقة، ابتسامة",
        4: "معلّم معتز", 5: "عيناها على الظل، مكر خفيف", 6: "للهلال المنتفخ، ضاحكة", 7: "خدّان منفوخان — بعد فراغ موسيقي",
        8: "قلق خفيف، الظل اختفى", 9: "من خلف الصينية، وقفة بعد «إنتِ»", 10: "قرار واضح — نضج", 11: "دهشة معتزة",
        12: "تحدٍّ لطيف", 13: "ترقّب", 14: "وهو يجمع الثلاثة، ابتسامة", 15: "ترفع إصبعين، ثقة أهل الحارة", 16: "هادئ واثق، بلا مبالغة"}
    for i, (sid, a, b, who, line) in enumerate(DIALOGUE):
        L.append(f"| {i+1} | {sid} | {tc(a)} | {tc(b)} | {int(round(a*FPS))}–{int(round(b*FPS))} | {who} | «{line}» | {notes.get(i,'')} |")
    L += ["", "## ورقة لكل ممثل", ""]
    for ch in CHARACTERS:
        lines = [d for d in DIALOGUE if d[3] == ch["name"]]
        if not lines: continue
        L.append(f"### {ch['name']} ({len(lines)} سطر)")
        for d in lines: L.append(f"- `{tc(d[1])}` [{d[0]}] «{d[4]}»")
        L.append("")
    open(P("04_Dialogue", "Futoor_Dialogue_Sheet.md"), "w", encoding="utf-8").write("\n".join(L))


# =================================================================== 3. EDL
def build_edl():
    L = ["TITLE: FUTOOR_AL_DHILLAIN_PREVIEW_V01", "FCM: NON-DROP FRAME", ""]
    for i, s in enumerate(S, 1):
        dur = s["end"] - s["start"]
        L.append(f"{i:03d}  SH{s['id'].replace('.', '_'):<6} V     C        00:00:00:00 {tc(dur)} {tc(s['start'])} {tc(s['end'])}")
        L.append(f"* FROM CLIP NAME: SH{s['id'].replace('.', '_')}_{s['panel']}.png")
        L.append(f"* COMMENT: SCENE {s['scene']} SHOT {s['id']}")
        L.append("")
    open(P("06_Preview", "Futoor_Al_Dhillain_PREVIEW_v01.edl"), "w").write("\n".join(L))


# =================================================================== 4. prompts
STYLE = ("Stylized 3D family-feature animation look, soft subsurface skin, groomed fur, warm practical lighting, "
         "Jeddah bakery attached to a café: matte ivory tile wall, wooden worktable, oven screen-right, metal cooling rack, "
         "carved wooden roshan at the hatch to the café. Light moves from blue dawn to honey morning. 1920x1080, 24 fps, 16:9.")
NEG = ("No on-screen text except the chalkboard title/dish name and the end tagline (both added in compositing). "
       "No invented lettering on flour packs; use the supplied front artwork as a tracked texture. No feed or commercial "
       "bags on set. No health or superiority claims. No logos of tools or watermarks. Do not mirror Fatfoot's paw between "
       "front and side angles. Hat shadow never crosses a pack face. Flour never turns into food instantly — mix, rest, bake.")

def build_prompts():
    L = ["# فطور الظلّين — البرومبتات (Prompts)", "",
         "كل لقطة لها برومبت إنجليزي جاهز لأدوات توليد/تحريك الفيديو، مربوط بمراجعه. ابدأ كل لقطة من وضعية تتسق مع نهاية اللقطة السابقة.", "",
         "## كتلة الأسلوب الثابتة (تُلصق قبل كل برومبت)", "", "```", STYLE, "```", "",
         "## القيود (Negative / Constraints)", "", "```", NEG, "```", "",
         "## برومبتات الشخصيات (لوحات الزوايا — Turnaround)", ""]
    turn = {
        "Fatfoot": "Character turnaround sheet, front / 3/4 / side / back / 3/4 back, neutral cream background: Fatfoot, a chubby golden hamster chef with cream belly, big brown eyes, pink ears, white pleated chef hat, red knotted neckerchief, NEW very short wheat-coloured chef apron with a side tie. Plus expression row: proud, embarrassed, cheeks puffed, delighted, bowing with hat. Match reference IMG_1708 exactly.",
        "Dana": "Character turnaround sheet: Dana, young Saudi baker, dusty-pink hijab draped over shoulder, calm sage-green long dress with gathered sleeves, beige apron with light flour marks, cream flats, rolling pin. Right hand works, left hand steadies the bowl. Expressions: playful laugh, focused, thoughtful looking at a cup, decisive. Match IMG_1709 exactly.",
        "Uncle Hashem": "Character turnaround sheet: Uncle Hashem, warm café owner in his 50s, white thobe with a pen in the pocket, grey beard, red-white shemagh, black agal, brass dallah and small cups with palm motif and raised geometric base. Expressions: tasting with eyes closed, satisfied smile, glancing at shadows. Match IMG_1711.",
        "Um Lin": "Character sheet: Um Lin, neighbourhood woman in her 40s, black embroidered abaya, dark shawl with beige floral pattern, woven vegetable basket. No child. Expressions: knowing smile, raising two fingers. Match IMG_1710.",
    }
    for k, v in turn.items(): L += [f"### {k}", "", "```", v, "```", ""]
    L += ["## برومبتات اللقطات", ""]
    for s in S:
        dl = dlg_for(s["id"])
        L += [f"### {s['id']} · {s['title']} · {mmss(s['start'])}–{mmss(s['end'])} ({(s['end']-s['start'])*FPS} إطار)", "",
              f"- **المراجع:** {', '.join(s['refs'])}  ·  **الدقيق:** {FLOURS[s['flour']]}  ·  **العدسة:** {s['lens']}",
              f"- **الحوار:** " + (" / ".join(f"{d[3]}: «{d[4]}»" for d in dl) if dl else "—"),
              f"- **الصوت:** {s['sfx']}", "", "```", s["prompt"], "```", ""]
    open(P("05_Prompts", "Futoor_Prompts.md"), "w", encoding="utf-8").write("\n".join(L))


# =================================================================== 5. audio (TEMP)
def ks_pluck(freq, dur, bright=0.5, decay=0.996):
    n = int(SR * dur); N = max(2, int(SR / freq))
    rng = np.random.default_rng(int(freq * 100))
    buf = rng.uniform(-1, 1, N)
    buf = np.convolve(buf, np.ones(3) / 3, mode="same") * (1 - bright) + buf * bright
    out = np.zeros(n + N)
    out[:N] = buf
    k = N
    while k < n:
        e = min(k + N, n)
        prev = out[k - N:e - N]
        prev2 = out[k - N - 1:e - N - 1] if k - N - 1 >= 0 else np.concatenate([[0], out[k - N:e - N - 1]])
        out[k:e] = decay * 0.5 * (prev + prev2)
        k = e
    y = out[:n]
    y *= np.minimum(1, np.linspace(0, 40, n))  # tiny attack smooth
    return y


def build_music():
    t = DURATION
    mus = np.zeros((int(SR * t), 2))
    Dn = {"D3": 146.83, "A2": 110.0, "D4": 293.66, "Eb4": 311.13, "F#4": 369.99, "G4": 392.0, "A4": 440.0,
          "Bb4": 466.16, "C5": 523.25, "D5": 587.33, "G3": 196.0, "A3": 220.0}
    beat = 0.6  # 100 bpm
    motifs = {
        "play": [("D4", .5), ("F#4", .5), ("G4", .5), ("A4", 1), ("G4", .5), ("F#4", .5), ("Eb4", .5), ("D4", 1)],
        "calm": [("A4", 1), ("Bb4", .5), ("A4", .5), ("G4", 1), ("F#4", 1)],
        "busy": [("D4", .5), ("Eb4", .5), ("F#4", .5), ("G4", .5), ("A4", .5), ("G4", .5), ("F#4", .5), ("Eb4", .5)],
        "warm": [("G4", 1), ("A4", .5), ("Bb4", .5), ("A4", 1), ("G4", .5), ("F#4", .5), ("D4", 2)],
        "end": [("A4", .5), ("Bb4", .5), ("A4", .5), ("G4", .5), ("F#4", .5), ("Eb4", .5), ("D4", 3)],
    }
    plan = [(0.3, 10, "play"), (10, 22, "calm"), (22, 50, "busy"), (61, 78, "calm"), (85, 94, "warm"), (94.2, 101.5, "end")]
    for a, b, m in plan:
        x = a; i = 0
        seq = motifs[m]
        while x < b - 0.2:
            note, ln = seq[i % len(seq)]
            if m == "end" and i >= len(seq): break
            d = min(ln * beat + 0.8, b - x + 0.5)
            y = ks_pluck(Dn[note], d, 0.6, 0.997) * 0.35
            s0 = int(x * SR); e0 = min(s0 + len(y), len(mus))
            pan = 0.45 + 0.1 * np.sin(i)
            mus[s0:e0, 0] += y[:e0 - s0] * (1 - pan); mus[s0:e0, 1] += y[:e0 - s0] * pan
            if i % 4 == 0:  # bass drone pluck
                yb = ks_pluck(Dn["D3"] if m != "calm" else Dn["G3"], beat * 3, 0.3, 0.998) * 0.28
                e1 = min(s0 + len(yb), len(mus)); mus[s0:e1] += yb[:e1 - s0, None] * 0.5
            x += ln * beat; i += 1
    # duck out windows with 0.4 s fades
    tt = np.arange(len(mus)) / SR
    g = np.ones(len(mus))
    for a, b in MUSIC_OFF:
        g = np.minimum(g, np.clip(np.maximum((a - tt) / 0.4, (tt - b) / 0.4), 0, 1))
    g *= np.clip((DURATION - 0.3 - tt) / 1.2, 0, 1)
    mus *= g[:, None]
    return mus


def lowpass(x, a):
    y = np.zeros_like(x); acc = 0.0
    for i, v in enumerate(x): acc += a * (v - acc); y[i] = acc
    return y


def sfx_sample(kind):
    rng = np.random.default_rng(abs(hash(kind)) % 2**32)
    def env(n, tau): return np.exp(-np.arange(n) / (SR * tau))
    if kind in ("cup_ding", "cup_tap"):
        n = int(SR * (1.6 if kind == "cup_ding" else 0.5)); t = np.arange(n) / SR
        y = sum(np.sin(2*np.pi*f*t) * a * np.exp(-t / d) for f, a, d in [(2093, .5, .5), (3380, .3, .3), (5230, .18, .15), (7020, .08, .08)])
        return y * (0.6 if kind == "cup_ding" else 0.35), 0.82   # screen right
    if kind == "pat":
        n = int(SR*.09); return lowpass(rng.normal(0, 1, n) * env(n, .015), .08) * 2.2, .5
    if kind == "tiny_thud":
        n = int(SR*.15); t = np.arange(n)/SR; return np.sin(2*np.pi*140*t) * env(n, .03) * .35, .6
    if kind == "wood_roll":
        n = int(SR*.9); t = np.arange(n)/SR
        return lowpass(rng.normal(0, 1, n), .05) * (0.5 + 0.5*np.sin(2*np.pi*9*t)) * np.hanning(n) * 1.4, .55
    if kind in ("paper", "tear", "roll"):
        n = int(SR*(.5 if kind == "paper" else .35 if kind == "tear" else .8))
        y = rng.normal(0, 1, n) * (rng.random(n) > (0.6 if kind == "paper" else 0.2)) * np.hanning(n)
        y = y - lowpass(y, .2) if kind == "paper" else lowpass(y, .15)
        return y * .25, .45
    if kind == "pinch":
        n = int(SR*.05); return lowpass(rng.normal(0, 1, n) * env(n, .01), .25) * .5, .5
    if kind == "stamp":
        n = int(SR*.18); t = np.arange(n)/SR
        return (np.sin(2*np.pi*90*t) * env(n, .04) + lowpass(rng.normal(0, 1, n) * env(n, .02), .06)) * .45, .5
    if kind in ("crust", "snap"):
        n = int(SR*(.35 if kind == "crust" else .09))
        clicks = (rng.random(n) > (0.985 if kind == "crust" else 0.9)) * rng.normal(0, 1, n)
        return (clicks + rng.normal(0, .15, n)) * env(n, .12 if kind == "crust" else .03) * .6, .5
    if kind == "chalk_scratch":
        n = int(SR*1.1); t = np.arange(n)/SR
        y = rng.normal(0, 1, n); y = y - lowpass(y, .3)
        return y * (0.4 + 0.6*(np.sin(2*np.pi*7*t) > 0)) * np.hanning(n) * .25, .4
    if kind == "chalk_tap":
        n = int(SR*.06); y = rng.normal(0, 1, n) * env(n, .008); return (y - lowpass(y, .3)) * .5, .4
    return np.zeros(10), .5


def build_audio():
    d = P("06_Preview", "stems"); os.makedirs(d, exist_ok=True)
    n = int(SR * DURATION)
    mus = build_music()
    sfx = np.zeros((n, 2))
    for at, kind in SFX:
        y, pan = sfx_sample(kind)
        s0 = int(at * SR); e0 = min(n, s0 + len(y))
        sfx[s0:e0, 0] += y[:e0-s0] * (1 - pan) * 2; sfx[s0:e0, 1] += y[:e0-s0] * pan * 2
    dlg = np.zeros((n, 2))
    def wr(name, x):
        x = np.clip(x, -1, 1); pcm = (x * 32767).astype("<i2")
        with wave.open(os.path.join(d, name), "wb") as w:
            w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    mus *= 0.5 / max(1e-6, np.abs(mus).max()); sfx *= 0.7 / max(1e-6, np.abs(sfx).max())
    wr("Futoor_MUSIC_TEMP.wav", mus)
    wr("Futoor_SFX_TEMP.wav", sfx)
    wr("Futoor_DIALOGUE_PLACEHOLDER_silent.wav", dlg)
    wr("Futoor_MIX_TEMP.wav", mus * 0.55 + sfx * 0.9)


# =================================================================== 6. video
def text_img(txt, font, fill, stroke=0, sfill=(0, 0, 0)):
    d = ImageDraw.Draw(Image.new("RGBA", (10, 10)))
    bb = d.textbbox((0, 0), txt, font=font, direction="rtl", stroke_width=stroke)
    im = Image.new("RGBA", (bb[2]-bb[0]+8, bb[3]-bb[1]+8), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((4-bb[0], 4-bb[1]), txt, font=font, fill=fill, direction="rtl", stroke_width=stroke, stroke_fill=sfill)
    return im


def ease(u):
    u = min(1, max(0, u)); return u*u*(3-2*u)


def build_video():
    panels = {s["panel"]: Image.open(P("01_Storyboard", "panels", s["panel"] + ".png")).convert("RGB") for s in S}
    f_sub = F(NASKH_B, 46); f_name = F(NASKH_B, 34); f_tag = F(NASKH_B, 74); f_mono = ImageFont.truetype(MONO, 26)
    subs = []
    for sid, a, b, who, line in DIALOGUE:
        body = text_img(line.replace("…", "..."), f_sub, (255, 255, 255, 255), 2, (0, 0, 0))
        nm = text_img(who + ":", f_name, (245, 205, 140, 255), 2, (0, 0, 0))
        w = body.width + nm.width + 20; h = max(body.height, nm.height) + 24
        box = Image.new("RGBA", (w + 40, h), (0, 0, 0, 150))
        box.alpha_composite(body, (20, (h - body.height)//2)); box.alpha_composite(nm, (20 + body.width + 14, (h - nm.height)//2 + 4))
        subs.append((a, b, box, sid == "8.2"))
    tag = text_img("لكلّ وصفة دقيقها.", f_tag, BROWN + (255,))
    badge = text_img("معاينة | لوحة قصصية متحركة | v01", F(NASKH_B, 28), (255, 255, 255, 235), 2, (0, 0, 0))

    def ff(name, vf):
        return subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                                 "-r", str(FPS), "-i", "-", "-i", P("06_Preview", "stems", "Futoor_MIX_TEMP.wav"),
                                 "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p",
                                 "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2", "-shortest", "-movflags", "+faststart",
                                 P("06_Preview", name)], stdin=subprocess.PIPE)
    clean = ff("Futoor_Al_Dhillain_PREVIEW_Animatic_v01_clean.mp4", None)
    review = ff("Futoor_Al_Dhillain_PREVIEW_Animatic_v01_review.mp4", None)
    os.makedirs(P("01_Storyboard", "frames"), exist_ok=True)

    card_t0, card_t1 = 96.5, 97.6
    for fr in range(NF):
        t = fr / FPS
        s = next(x for x in S if x["start"] <= t < x["end"])
        u = ease((t - s["start"]) / (s["end"] - s["start"]))
        (x0, y0, w0), (x1, y1, w1) = s["cam"]
        cx, cy, cw = x0 + (x1-x0)*u, y0 + (y1-y0)*u, w0 + (w1-w0)*u
        ch = cw * 9 / 16
        pim = panels[s["panel"]]
        cx = min(max(cx, cw/2), pim.width - cw/2); cy = min(max(cy, ch/2), pim.height - ch/2)
        frame = pim.transform((W, H), Image.EXTENT, (cx-cw/2, cy-ch/2, cx+cw/2, cy+ch/2), Image.BICUBIC)
        if t >= card_t0:  # pull back to end card with negative space for tagline
            k = ease((t - card_t0) / (card_t1 - card_t0))
            sc = 1 - 0.22 * k
            bg = Image.new("RGB", (W, H), CREAM)
            small = frame.resize((int(W*sc), int(H*sc)), Image.LANCZOS)
            bg.paste(small, ((W - small.width)//2, int(20*k))); frame = bg
            if t >= 98.0:
                a = ease((t - 98.0) / 0.35)
                tg = tag.copy(); tg.putalpha(tg.getchannel("A").point(lambda v: int(v*a)))
                frame = frame.convert("RGBA"); frame.alpha_composite(tg, ((W - tg.width)//2, 868)); frame = frame.convert("RGB")
        if t < 0.5:
            frame = Image.blend(Image.new("RGB", (W, H)), frame, t/0.5)
        clean.stdin.write(frame.tobytes())
        if fr == s["start"]*FPS + 12:
            frame.resize((640, 360), Image.LANCZOS).save(P("01_Storyboard", "frames", f"SH{s['id']}.jpg"), quality=88)
        # review overlays
        rv = frame.convert("RGBA")
        rv.alpha_composite(badge, (W - badge.width - 30, 24))
        d = ImageDraw.Draw(rv)
        lab = f"SC{s['scene']}  SH {s['id']}   {tc(t)}   F{fr:04d}"
        d.rectangle((24, 24, 24 + 26*len(lab)*0.62 + 24, 66), fill=(0, 0, 0, 150)); d.text((36, 30), lab, font=f_mono, fill=(255, 255, 255))
        for a, b, box, top in subs:
            if a <= t < b:
                rv.alpha_composite(box, ((W - box.width)//2, H - box.height - (6 if top else 40)))
        review.stdin.write(rv.convert("RGB").tobytes())
        if fr % 240 == 0: print("frame", fr, flush=True)
    for p in (clean, review):
        p.stdin.close(); p.wait()


# =================================================================== 7. boards
def build_boards():
    f_t = F(KUFI_B, 26); f_s = F(NASKH, 21); f_m = ImageFont.truetype(MONO, 20)
    cols, tw, th = 3, 600, 338; cellh = th + 150
    rows = (len(S) + cols - 1)//cols
    sheet = Image.new("RGB", (cols*tw + (cols+1)*30, rows*cellh + 160), CREAM)
    d = ImageDraw.Draw(sheet)
    title = text_img("فطور الظلّين | اللوحة القصصية (18 لقطة | 01:42)", F(NASKH_B, 44), BROWN + (255,))
    sheet.paste(title, (sheet.width - title.width - 30, 40), title)
    for i, s in enumerate(S):
        c = cols - 1 - (i % cols); r = i // cols  # RTL reading order
        x = 30 + c*(tw+30); y = 140 + r*cellh
        im = Image.open(P("01_Storyboard", "frames", f"SH{s['id']}.jpg")).resize((tw, th))
        sheet.paste(im, (x, y)); d.rectangle((x, y, x+tw, y+th), outline=BROWN, width=2)
        hd = text_img(f"{s['id']} | {s['title']} | {FLOURS[s['flour']]}", F(NASKH_B, 26), BROWN + (255,))
        sheet.paste(hd, (x + tw - hd.width, y + th + 6), hd)
        d.text((x, y + th + 14), f"{mmss(s['start'])}-{mmss(s['end'])}", font=f_m, fill=BROWN)
        dl = dlg_for(s["id"])
        txt = (" / ".join(f"{q[3]}: «{q[4]}»" for q in dl) if dl else s["sfx"])
        # wrap
        words, lines, cur = txt.split(), [], ""
        for wd in words:
            trial = (cur + " " + wd).strip()
            if ImageDraw.Draw(Image.new("RGB", (1, 1))).textlength(trial, font=f_s, direction="rtl") > tw - 10: lines.append(cur); cur = wd
            else: cur = trial
        lines.append(cur)
        for j, ln in enumerate(lines[:3]):
            li = text_img(ln.replace("…", "...").replace("·", "،").replace("—", "-"), f_s, (40, 30, 20, 255)); sheet.paste(li, (x + tw - li.width, y + th + 50 + j*32), li)
    sheet.save(P("01_Storyboard", "Futoor_Storyboard_Sheet.png"))

    # character line-up
    refs = [("IMG_1709_Dana.png", "دانة"), ("IMG_1708_Fatfoot.png", "فَتْفوت"), ("IMG_1711_Uncle_Hashem.png", "عمّ هاشم"), ("IMG_1710_Um_Lin.png", "أمّ لين")]
    ch_h = 760; ims = [Image.open(P("00_References", f)).convert("RGB") for f, _ in refs]
    ims = [im.resize((int(im.width*ch_h/im.height), ch_h)) for im in ims]
    Wt = sum(im.width for im in ims) + 30*(len(ims)+1)
    board = Image.new("RGB", (Wt, ch_h + 470), CREAM); d = ImageDraw.Draw(board)
    t = text_img("فطور الظلّين | بطاقات الشخصيات (مرجع ثابت للوجه والملابس)", F(NASKH_B, 40), BROWN + (255,))
    board.paste(t, (Wt - t.width - 30, 20), t)
    x = Wt - 30
    for im, (f, nm) in zip(ims, refs):
        x -= im.width; board.paste(im, (x, 100))
        ch = next(c for c in CHARACTERS if c["name"] == nm)
        n = text_img(nm, F(KUFI_B, 38), BROWN + (255,)); board.paste(n, (x + im.width - n.width, 100 + ch_h + 10), n)
        words, lines, cur = ch["lock"].split(), [], ""
        for wd in words:
            trial = (cur + " " + wd).strip()
            if d.textlength(trial, font=f_s, direction="rtl") > im.width - 10: lines.append(cur); cur = wd
            else: cur = trial
        lines.append(cur)
        for j, ln in enumerate(lines[:8]):
            li = text_img(ln.replace("…", "...").replace("·", "،").replace("—", "-"), f_s, (40, 30, 20, 255)); board.paste(li, (x + im.width - li.width, 100 + ch_h + 70 + j*34), li)
        x -= 30
    board.save(P("02_Characters", "Futoor_Character_Lineup.png"))


if __name__ == "__main__":
    steps = sys.argv[1:] or ["shotlist", "dialogue", "edl", "prompts", "audio", "video", "boards"]
    for st in steps:
        print("==>", st, flush=True)
        {"shotlist": build_shotlist, "dialogue": build_dialogue, "edl": build_edl, "prompts": build_prompts,
         "audio": build_audio, "video": build_video, "boards": build_boards}[st]()
