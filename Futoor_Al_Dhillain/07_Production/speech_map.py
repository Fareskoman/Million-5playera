# -*- coding: utf-8 -*-
"""Print where speech sits in each Runway clip (WebRTC VAD on a voice-band-filtered copy)."""
import glob, os, subprocess, sys
import webrtcvad

CLIPS = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "09_Runway", "clips")


def speech_spans(path, aggressive=3):
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-af", "highpass=f=250,lowpass=f=3400", "-ac", "1", "-ar", "16000",
                          "-f", "s16le", "-"], capture_output=True).stdout
    vad = webrtcvad.Vad(aggressive); fr = 480 * 2  # 30 ms
    flags = [vad.is_speech(pcm[i:i+fr], 16000) for i in range(0, len(pcm) - fr, fr)]
    spans, start = [], None
    for i, f in enumerate(flags + [False]):
        t = i * 0.03
        if f and start is None: start = t
        if not f and start is not None:
            if t - start > 0.25: spans.append((round(start, 2), round(t, 2)))
            start = None
    merged = []
    for a, b in spans:
        if merged and a - merged[-1][1] < 0.35: merged[-1] = (merged[-1][0], b)
        else: merged.append((a, b))
    return merged


if __name__ == "__main__":
    for p in sorted(glob.glob(os.path.join(CLIPS, "*.mp4"))):
        print(os.path.basename(p), speech_spans(p))
