"""Generic hand-keyed hamster-shadow compositor. One fixed silhouette set -> consistent shadow every shot."""
import math, subprocess, numpy as np
from PIL import Image, ImageFilter
D="/home/user/Million-5playera/Futoor_Al_Dhillain/15_v6_Rebuild/design/sil/"
POSE={n:Image.open(D+n+".png").convert("L") for n in ["stand","crouch","tuck","stretch","land","knead","bow","finger"]}
REF_H=POSE["stand"].size[1]; FPS=24; W,H=1920,1080
def ease(t): return t*t*(3-2*t)
def state(keys,f):
    for a,b in zip(keys,keys[1:]):
        if a[0]<=f<=b[0]:
            t=(f-a[0])/max(1,b[0]-a[0]); te=ease(t)
            return ((a[1] if t<0.5 else b[1]),)+tuple(a[i]+(b[i]-a[i])*(t if i==3 else te) for i in (2,3,4,5,6))
    k=keys[-1]; return (k[1],)+tuple(k[2:7])
# key: (frame, pose, dx, dy, rot, sx, sy)  dx/dy in shadow-heights
KEYS={
"flip":[(0,"stand",0,0,0,1,1),(8,"stand",0,0,0,1,1),(13,"crouch",0,0,0,1.12,.82),(16,"stretch",0,-.2,0,.9,1.15),
        (19,"tuck",0,-.42,-90,1,1),(23,"tuck",0,-.5,-180,1,1),(27,"tuck",0,-.42,-270,1,1),(30,"stretch",0,-.15,-360,.92,1.1),
        (33,"land",0,0,-360,1.18,.8),(37,"stand",0,0,-360,.97,1.04),(41,"stand",0,0,-360,1,1),(48,"finger",0,0,-360,1,1),(72,"finger",0,0,-360,1,1)],
"knead":[(f,"knead",0,0,0,(1.06 if (f//6)%2 else .97),(.94 if (f//6)%2 else 1.03)) for f in range(0,90,6)],
"hops":sum([[(o,"stand",d,0,0,1,1),(o+4,"crouch",d,0,0,1.1,.85),(o+8,"stretch",d+.08,-.25,0,.9,1.12),(o+13,"land",d+.16,0,0,1.12,.86)] for o,d in ((0,-.3),(17,-.14),(34,.02))],[])+[(55,"finger",.18,0,0,1,1),(84,"finger",.18,0,0,1,1)],
"juggle":[(f,("stretch" if (f//7)%2 else "stand"),0,(-.06 if (f//7)%2 else 0),0,1,1) for f in range(0,50,7)]+[(52,"stand",0,0,0,1,1),(60,"bow",0,0,0,1,1),(96,"bow",0,0,0,1,1)],
"watch":[(0,"stand",0,0,0,1,1),(30,"stand",0,0,0,1.02,.98),(48,"finger",0,0,0,1,1),(96,"finger",0,0,0,1,1)],
}
def frames_from(src,n):
    if src.endswith(".mp4"):
        p=subprocess.run(["ffmpeg","-loglevel","error","-i",src,"-vf",f"scale={W}:{H}","-f","rawvideo","-pix_fmt","rgb24","-"],capture_output=True).stdout
        fr=np.frombuffer(p,np.uint8).reshape(-1,H,W,3); return [fr[min(i,len(fr)-1)] for i in range(n)]
    a=np.asarray(Image.open(src).convert("RGB").resize((W,H),Image.LANCZOS)); return [a]*n
def render(src,out,keyset,cx,cy,sh,n,push=.05,opacity=.6,overlay=None,start=0,flip_x=False):
    frs=frames_from(src,n); keys=KEYS[keyset]; ov=Image.open(overlay).convert("RGBA") if overlay else None
    p=subprocess.Popen(["ffmpeg","-y","-loglevel","error","-f","rawvideo","-pix_fmt","rgb24","-s",f"{W}x{H}","-r",str(FPS),"-i","-",
        "-c:v","libx264","-crf","16","-pix_fmt","yuv420p",out],stdin=subprocess.PIPE); prev=None
    for f in range(n):
        g=f-start
        if g<0: a=np.zeros((H,W),np.float32)
        else:
            pose,dx,dy,rot,sx,sy=state(keys,g); sil=POSE[pose]; s=sh/REF_H
            im=sil.resize((max(1,int(sil.size[0]*s*sx)),max(1,int(sil.size[1]*s*sy))),Image.LANCZOS)
            if flip_x: im=im.transpose(Image.FLIP_LEFT_RIGHT)
            if rot: im=im.rotate(rot,resample=Image.BICUBIC,expand=True)
            m=Image.new("L",(W,H),0); x=int(cx+dx*sh-im.size[0]/2)
            y=int(cy+dy*sh-im.size[1]) if not rot else int(cy+dy*sh-sh/2-im.size[1]/2)
            m.paste(im,(x,y)); a=np.asarray(m.filter(ImageFilter.GaussianBlur(5))).astype(np.float32)/255
            if prev is not None: a=np.maximum(a,prev*.25)
        prev=a
        o=frs[f].astype(np.float32)/255*(1+.03*math.sin(f*.9)+.02*math.sin(f*2.3))
        o=np.clip(o*(1-a[...,None]*opacity)+o*np.array([.32,.2,.14])*(a[...,None]*opacity),0,1)
        img=Image.fromarray((o*255).astype(np.uint8))
        if ov: img=img.convert("RGBA"); img.alpha_composite(ov); img=img.convert("RGB")
        z=1+push*ease(f/max(1,n-1))
        if z>1: cw,ch=W/z,H/z; img=img.crop((int((W-cw)/2),int((H-ch)/2),int((W+cw)/2),int((H+ch)/2))).resize((W,H),Image.BICUBIC)
        p.stdin.write(img.tobytes())
    p.stdin.close(); p.wait()
