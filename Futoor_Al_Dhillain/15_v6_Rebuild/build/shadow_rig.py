"""Hand-keyed hamster shadow rig (Disney principles: anticipation, arcs, squash & stretch, slow in/out).
The shadow is ONE fixed silhouette set -> it can never morph into a man or a tailed rat.
usage: python3 shadow_rig.py PLATE.png OUT.mp4 [cx cy height]"""
import sys, math, subprocess, numpy as np
from PIL import Image, ImageFilter
D = "/home/user/Million-5playera/Futoor_Al_Dhillain/15_v6_Rebuild/design/sil/"
POSE = {n: Image.open(D + n + ".png").convert("L") for n in ["stand","crouch","tuck","stretch","land","knead","bow","finger"]}
FPS, W, H = 25, 1920, 1080

def ease(t): return t*t*(3-2*t)
def lerp(a,b,t): return a+(b-a)*t

# keyframes: (frame, pose, dy (in units of shadow height, up=neg), rot deg, sx, sy)
KEYS = [(0,"stand",0,0,1,1),(10,"stand",0,0,1,1),(16,"crouch",0,0,1.12,0.82),   # anticipation
        (20,"stretch",-0.2,0,0.9,1.15),                                       # launch
        (24,"tuck",-0.42,-90,1,1),(28,"tuck",-0.5,-180,1,1),(32,"tuck",-0.42,-270,1,1),  # flip on an arc
        (36,"stretch",-0.15,-360,0.92,1.1),(39,"land",0,-360,1.18,0.8),          # squash on landing
        (44,"stand",0,-360,0.97,1.04),(48,"stand",0,-360,1,1),(56,"finger",0,-360,1,1),(75,"finger",0,-360,1,1)]

def state(f):
    for a,b in zip(KEYS,KEYS[1:]):
        if a[0]<=f<=b[0]:
            t=(f-a[0])/max(1,b[0]-a[0]); te=ease(t)
            pose=a[1] if t<0.5 else b[1]
            return pose, lerp(a[2],b[2],te), lerp(a[3],b[3],t), lerp(a[4],b[4],te), lerp(a[5],b[5],te)
    k=KEYS[-1]; return k[1],k[2],k[3],k[4],k[5]

def render(plate, out, cx, cy, sh, n=75, push=0.06, opacity=0.62):
    base = Image.open(plate).convert("RGB").resize((W,H), Image.LANCZOS)
    arr = np.asarray(base).astype(np.float32)/255
    p = subprocess.Popen(["ffmpeg","-y","-loglevel","error","-f","rawvideo","-pix_fmt","rgb24","-s",f"{W}x{H}","-r",str(FPS),"-i","-",
                          "-c:v","libx264","-crf","16","-pix_fmt","yuv420p",out], stdin=subprocess.PIPE)
    prev=None
    for f in range(n):
        pose,dy,rot,sx,sy = state(f)
        sil = POSE[pose]; s = sh/POSE["stand"].size[1]
        im = sil.resize((max(1,int(sil.size[0]*s*sx)), max(1,int(sil.size[1]*s*sy))), Image.LANCZOS)
        if rot: im = im.rotate(rot, resample=Image.BICUBIC, expand=True)
        m = Image.new("L",(W,H),0)
        x = int(cx - im.size[0]/2); y = int(cy + dy*sh - im.size[1]) if not rot else int(cy + dy*sh - sh/2 - im.size[1]/2)
        m.paste(im,(x,y))
        m = m.filter(ImageFilter.GaussianBlur(5))                  # soft penumbra (big light, far wall)
        a = np.asarray(m).astype(np.float32)/255
        if prev is not None: a = np.maximum(a, prev*0.25)          # motion trail ~ motion blur
        prev = a
        flick = 1 + 0.03*math.sin(f*0.9) + 0.02*math.sin(f*2.3)   # fanoos flame flicker
        sh_col = np.array([0.32,0.20,0.14])                        # warm shadow tint, not grey
        o = arr*flick
        o = o*(1-a[...,None]*opacity) + (o*sh_col)*(a[...,None]*opacity)
        o = np.clip(o,0,1)
        z = 1 + push*ease(f/(n-1))                                  # slow push-in
        img = Image.fromarray((o*255).astype(np.uint8))
        if z>1:
            cw,ch=W/z,H/z; img=img.crop((int((W-cw)/2),int((H-ch)/2),int((W+cw)/2),int((H+ch)/2))).resize((W,H),Image.BICUBIC)
        p.stdin.write(img.tobytes())
    p.stdin.close(); p.wait()

if __name__=="__main__":
    a=sys.argv; cx,cy,sh=(float(a[3]),float(a[4]),float(a[5])) if len(a)>5 else (1250,820,560)
    render(a[1],a[2],cx,cy,sh)
