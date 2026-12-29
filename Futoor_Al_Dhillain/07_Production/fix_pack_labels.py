# -*- coding: utf-8 -*-
"""Replace AI-misspelled flour-pack labels with correctly typeset ones, tracked frame by frame.

AI video/image models cannot spell «المطاحن الحديثة» reliably. For every pack we mark, on one reference frame,
the coloured product box and the brand band above it. A clean decal (brand line AR/EN + coloured box with
«دقيق …») is rendered with real fonts, tracked with optical flow (per-pack similarity transform) and
composited with the frame's own colours and lighting.
  python3 fix_pack_labels.py R16 [--preview]
"""
import json, os, subprocess, sys
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
V5 = os.path.join(ROOT, "14_Ramadan_v5"); CL = f"{V5}/clips"; OUT = f"{V5}/clips_fixed"; DBG = f"{V5}/work/fix"
os.makedirs(OUT, exist_ok=True); os.makedirs(DBG, exist_ok=True)
KUFI_B = "/usr/share/fonts/truetype/noto/NotoKufiArabic-Bold.ttf"
KUFI_R = "/usr/share/fonts/truetype/noto/NotoKufiArabic-Regular.ttf"
INTER_B = "/usr/share/fonts/opentype/inter/Inter-Bold.otf"
PRODUCT = {"bur": "بُر", "fakher": "فاخر", "pastry": "المعجنات"}

# per shot: reference frame index and packs: kind, box [x0,y0,x1,y1], band_top (y where brand band starts, just under wheat logo),
# optional clip_bottom (y in ref frame below which the decal is not drawn, e.g. plates/hands in front)
CFG = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "pack_label_cfg.json"), encoding="utf-8"))


def font(p, s): return ImageFont.truetype(p, max(6, int(s)))


def draw_center(d, cx, cy, txt, f, fill, rtl=False):
    kw = {"direction": "rtl"} if rtl else {}
    bb = d.textbbox((0, 0), txt, font=f, **kw)
    d.text((cx - (bb[0] + bb[2]) / 2, cy - (bb[1] + bb[3]) / 2), txt, font=f, fill=fill, **kw)


def fit_font(path, txt, max_w, max_h, rtl):
    s = max_h
    while s > 6:
        f = font(path, s); bb = ImageDraw.Draw(Image.new("L", (1, 1))).textbbox((0, 0), txt, font=f, **({"direction": "rtl"} if rtl else {}))
        if bb[2] - bb[0] <= max_w and bb[3] - bb[1] <= max_h: return f
        s -= 1
    return font(path, 6)


def text_layer(kind, bw, bh, band_h, S=4):
    """Text-only RGBA in ref-frame pixels ×S, origin (box_x0, band_top)."""
    W, H = int(bw * S), int((band_h + bh) * S)
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im); bandH = band_h * S
    far = fit_font(KUFI_B, "المطاحن الحديثة", W * 0.94, bandH * 0.50, True)
    draw_center(d, W / 2, bandH * 0.36, "المطاحن الحديثة", far, (52, 40, 30, 255), True)
    fen = fit_font(INTER_B, "MODERN MILLS", W * 0.88, bandH * 0.27, False)
    draw_center(d, W / 2, bandH * 0.80, "MODERN MILLS", fen, (38, 42, 56, 255))
    y0 = bandH; bhS = H - y0
    gold = (222, 184, 104, 255); m = max(2, int(W * 0.04)); lw = max(2, int(W * 0.012))
    d.rectangle([m, y0 + m, W - m, H - m], outline=gold, width=lw)
    cream = (252, 246, 232, 255)
    f1 = fit_font(KUFI_R, "دقيق", W * 0.66, bhS * 0.23, True); f2 = fit_font(KUFI_R, PRODUCT[kind], W * 0.82, bhS * 0.25, True)
    draw_center(d, W / 2, y0 + bhS * 0.31, "دقيق", f1, cream, True)
    draw_center(d, W / 2, y0 + bhS * 0.59, PRODUCT[kind], f2, cream, True)
    d.arc([W * 0.32, y0 + bhS * 0.70, W * 0.68, y0 + bhS * 0.84], 25, 155, fill=gold, width=lw)
    return np.array(im).astype(np.float32) / 255.0


SIFT = cv2.SIFT_create(nfeatures=12000)


def homographies(frames, refs, rects):
    """Per pack, per frame homography ref->frame, matched directly against the reference (no drift), then smoothed."""
    n = len(frames); g = [cv2.cvtColor(f, cv2.COLOR_BGR2GRAY) for f in frames]
    kps = [SIFT.detectAndCompute(x, None) for x in g]
    bf = cv2.BFMatcher(cv2.NORM_L2); out = []
    valid_all = []
    for ref, (x0, y0, x1, y1) in zip(refs, rects):
        rk = [i for i, k in enumerate(kps[ref][0]) if x0 <= k.pt[0] <= x1 and y0 <= k.pt[1] <= y1]
        rpts = np.float32([kps[ref][0][i].pt for i in rk]); rdes = kps[ref][1][rk]
        corners = np.float32([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]).reshape(-1, 1, 2)
        Hs = [None] * n; Hs[ref] = np.eye(3); val = [False] * n; val[ref] = True
        for order in (range(ref + 1, n), range(ref - 1, -1, -1)):
            prev = np.eye(3)
            for i in order:
                pred = cv2.perspectiveTransform(corners, prev).reshape(-1, 2); mx = (pred[:, 0].max() - pred[:, 0].min()) * 0.4
                fk, fd = kps[i]
                sel = [j for j, k in enumerate(fk) if pred[:, 0].min() - mx <= k.pt[0] <= pred[:, 0].max() + mx and pred[:, 1].min() - mx <= k.pt[1] <= pred[:, 1].max() + mx]
                H = None
                if len(sel) > 10:
                    ms = bf.knnMatch(rdes, fd[sel], k=2)
                    good = [m for m, n2 in (x for x in ms if len(x) == 2) if m.distance < 0.75 * n2.distance]
                    if len(good) >= 12:
                        H, inl = cv2.findHomography(rpts[[m.queryIdx for m in good]], np.float32([fk[sel[m.trainIdx]].pt for m in good]), cv2.RANSAC, 2.5)
                        if H is not None and inl.sum() < 10: H = None
                Hs[i] = H if H is not None else prev; prev = Hs[i]; val[i] = H is not None
        # smooth corner trajectories
        C = np.array([cv2.perspectiveTransform(corners, H).reshape(-1) for H in Hs])
        k = np.array([1, 2, 3, 2, 1], float); k /= k.sum(); Cp = np.pad(C, ((2, 2), (0, 0)), mode="edge")
        Cs = np.array([sum(k[t] * Cp[i + t] for t in range(5)) for i in range(n)])
        out.append([cv2.getPerspectiveTransform(corners.reshape(-1, 2), c.reshape(4, 2).astype(np.float32)) for c in Cs])
        # a frame counts only if it and its neighbours matched (avoid flicker on isolated hits)
        v = np.array(val); vv = v.copy()
        for i in range(n): vv[i] = v[max(0, i - 1):i + 2].sum() >= 2 and v[i]
        valid_all.append(vv)
    return out, valid_all


def clean(frame, mask, mode, ksz):
    """Remove dark text on light (mode='close') or light text on dark (mode='open') inside mask."""
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (ksz, ksz))
    op = cv2.MORPH_CLOSE if mode == "close" else cv2.MORPH_OPEN
    c = cv2.morphologyEx(frame, op, k)
    c = cv2.GaussianBlur(c, (0, 0), ksz * 0.35)
    m = cv2.GaussianBlur(mask, (0, 0), 1.5)[..., None]
    return frame * (1 - m) + c * m


TINT = {"fakher": np.array([1.38, 1.02, 0.70], np.float32)}  # BGR multipliers on luminance: brand blue


def fill_box(frame, mask, sigma, tint=None):
    """Smooth box colour from the box's own non-text pixels (normalised convolution) — keeps lighting, drops text."""
    lum = cv2.cvtColor(np.clip(frame, 0, 255).astype(np.uint8), cv2.COLOR_BGR2GRAY).astype(np.float32)
    inside = mask > 0.5
    if inside.sum() < 50: return frame
    med = np.median(lum[inside])
    valid = (inside & (lum < med + 18) & (lum > med - 40)).astype(np.float32)
    num = cv2.GaussianBlur(frame * valid[..., None], (0, 0), sigma); den = cv2.GaussianBlur(valid, (0, 0), sigma)[..., None]
    c = num / np.maximum(den, 1e-3)
    if tint is not None:
        l = (0.114 * c[..., 0] + 0.587 * c[..., 1] + 0.299 * c[..., 2])[..., None]
        c = 0.35 * c + 0.65 * l * tint
    m = cv2.GaussianBlur(mask, (0, 0), 1.2)[..., None]
    return frame * (1 - m) + c * m


def surface_mask(frame, mask, stroke, tol=38):
    """Pixels of the coloured box that are box-coloured or thin bright text strokes (not foreground objects)."""
    f8 = np.clip(frame, 0, 255).astype(np.uint8); inside = mask > 0.5
    if inside.sum() < 50: return mask
    lab = cv2.cvtColor(f8, cv2.COLOR_BGR2LAB).astype(np.float32); L = lab[..., 0]
    med = np.median(L[inside]); c0 = np.median(lab[inside & (L < med + 12)], 0)
    boxlike = (np.linalg.norm(lab - c0, axis=-1) < tol) & inside
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (stroke * 3 | 1, stroke * 3 | 1))
    th = cv2.morphologyEx(L.astype(np.uint8), cv2.MORPH_TOPHAT, k) > 28
    near = cv2.dilate(boxlike.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (stroke * 2 | 1, stroke * 2 | 1))) > 0
    surf = (boxlike | (th & near & inside)).astype(np.uint8)
    surf = cv2.morphologyEx(surf, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    return surf.astype(np.float32) * mask


def run(shot, preview=False):
    c = CFG[shot]; src = f"{CL}/{c.get('src', shot)}.mp4"
    cap = cv2.VideoCapture(src); fps = cap.get(cv2.CAP_PROP_FPS); frames = []
    while True:
        ok, f = cap.read()
        if not ok: break
        frames.append(f)
    ref = c["ref"]; packs = c["packs"]; S = 4; h, w = frames[0].shape[:2]
    layers = []
    for p in packs:
        x0, y0, x1, y1 = p["box"]; bt = p["band_top"]
        layers.append(text_layer(p["kind"], x1 - x0, y1 - y0, y0 - bt, S))
    rects = [[p["box"][0] - 0.3 * (p["box"][2] - p["box"][0]), p["band_top"] - 0.9 * (p["box"][1] - p["band_top"]),
              p["box"][2] + 0.3 * (p["box"][2] - p["box"][0]), p["box"][3] + 0.1 * (p["box"][3] - p["box"][1])] for p in packs]
    cache = f"{DBG}/{shot}_H.npy"; key = json.dumps(c, sort_keys=True)
    if os.path.exists(cache) and os.path.exists(cache + ".key") and open(cache + ".key").read() == key:
        HH = list(np.load(cache)); VV = list(np.load(cache + ".valid.npy"))
    else:
        HH, VV = homographies(frames, [p.get("ref", ref) for p in packs], rects)
        np.save(cache, np.array(HH)); np.save(cache + ".valid.npy", np.array(VV)); open(cache + ".key", "w").write(key)
    out = []
    for i, f in enumerate(frames):
        g = f.astype(np.float32)
        for k, p in enumerate(packs):
            fr = p.get("frames", [0, len(frames) - 1])
            if not (fr[0] <= i <= fr[1]) or not VV[k][i]: continue
            H = HH[k][i]; x0, y0, x1, y1 = p["box"]; bt = p["band_top"]; m_ = 2
            scale = np.sqrt(abs(np.linalg.det(H[:2, :2])))
            band = np.zeros((h, w), np.float32); box = np.zeros((h, w), np.float32)
            q = lambda pts: cv2.perspectiveTransform(np.float32(pts).reshape(-1, 1, 2), H).reshape(-1, 2).astype(np.int32)
            cv2.fillConvexPoly(band, q([[x0 + m_, bt + 1], [x1 - m_, bt + 1], [x1 - m_, y0 - 1], [x0 + m_, y0 - 1]]), 1.0)
            cv2.fillConvexPoly(box, q([[x0 + 1, y0 + 1], [x1 - 1, y0 + 1], [x1 - 1, y1 - 1], [x0 + 1, y1 - 1]]), 1.0)
            if p.get("clip_bottom"):
                yl = q([[x0, p["clip_bottom"]]])[0, 1]; band[max(0, yl):] = 0; box[max(0, yl):] = 0
            for bx in p.get("blank", []):
                bm = np.zeros((h, w), np.float32); a0, b0, a1, b1 = bx
                cv2.fillConvexPoly(bm, q([[a0, b0], [a1, b0], [a1, b1], [a0, b1]]), 1.0)
                g = fill_box(g, bm, max(2.0, (a1 - a0) * scale * 0.12))
            if p.get("band_only"): box[:] = 0
            g = clean(g, band, "close", max(5, int((y0 - bt) * scale * 0.45)) | 1)
            if p.get("occlusion"):
                box = surface_mask(g, box, max(2, int((x1 - x0) * scale * 0.04)), p.get("occ_tol", 38))
            if not p.get("band_only"): g = fill_box(g, box, max(3.0, (x1 - x0) * scale * 0.10), TINT.get(p["kind"]))
            # text layer
            A = np.array([[1 / S, 0, x0], [0, 1 / S, bt], [0, 0, 1]], float)
            wl = cv2.warpPerspective(layers[k], H @ A, (w, h), flags=cv2.INTER_AREA, borderValue=(0, 0, 0, 0))
            a = wl[..., 3:4] * np.clip(band + box, 0, 1)[..., None]
            # light the ink with the local illumination of the cleaned surface
            bl = np.median(cv2.cvtColor(np.clip(g, 0, 255).astype(np.uint8), cv2.COLOR_BGR2GRAY)[band > 0.5]) if (band > 0.5).sum() > 20 else 210.0
            gain = float(np.clip(bl / 215.0, 0.75, 1.05))
            ink = wl[..., 2::-1] * 255.0 * gain
            g = g * (1 - a) + ink * a
        o = np.clip(g + np.random.normal(0, 1.0, g.shape), 0, 255).astype(np.uint8); out.append(o)
    if preview:
        for i in sorted({0, ref, len(out) // 2, len(out) - 1}):
            cv2.imwrite(f"{DBG}/{shot}_fixed_{i}.jpg", out[i], [cv2.IMWRITE_JPEG_QUALITY, 95])
    dst = f"{OUT}/{c.get('src', shot)}.mp4"; tmp = dst + ".video.mp4"
    vw = cv2.VideoWriter(tmp, cv2.VideoWriter_fourcc(*"mp4v"), fps, (w, h))
    for o in out: vw.write(o)
    vw.release()
    has_audio = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a", "-show_entries", "stream=index", "-of", "csv=p=0", src], capture_output=True, text=True).stdout.strip()
    cmd = ["ffmpeg", "-y", "-v", "error", "-i", tmp] + (["-i", src, "-map", "0:v", "-map", "1:a", "-c:a", "copy"] if has_audio else []) + \
          ["-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "14", dst]
    subprocess.run(cmd, check=True); os.remove(tmp); print(shot, "->", dst, len(out), "frames", flush=True)


if __name__ == "__main__":
    run(sys.argv[1], "--preview" in sys.argv)
