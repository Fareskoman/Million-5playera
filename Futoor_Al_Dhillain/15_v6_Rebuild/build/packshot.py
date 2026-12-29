"""S17 packshot: official Modern Mills pack art + official logo composited on the plate. Zero AI-generated text."""
from PIL import Image, ImageFilter, ImageDraw, ImageFont, ImageEnhance
import numpy as np
B="brand/"; W,H=1920,1080
bg=Image.open("design/board/S17.png").convert("RGB").resize((W,H),Image.LANCZOS)
out=bg.convert("RGBA")
# left->right: بُر (Brown) above shurayk, فاخر (Superior) above luqaimat, المعجنات (Pastry) above sambosa
packs=[("brown_pack.png",520),("superior_pack.png",960),("pastry_pack.png",1400)]
base_y=850; ph=450
for f,cx in packs:
    p=Image.open(B+f).convert("RGBA"); s=ph/p.size[1]; p=p.resize((int(p.size[0]*s),ph),Image.LANCZOS)
    # warm grade to match lantern light
    rgb=ImageEnhance.Color(p.convert("RGB")).enhance(0.95); arr=np.asarray(rgb).astype(np.float32)
    arr*=np.array([1.04,0.98,0.88]); arr=np.clip(arr*0.93,0,255)
    p=Image.merge("RGBA",(*Image.fromarray(arr.astype(np.uint8)).split(),p.split()[3]))
    # contact shadow
    sh=Image.new("L",(W,H),0); d=ImageDraw.Draw(sh)
    d.ellipse((cx-p.size[0]*0.55,base_y-22,cx+p.size[0]*0.55,base_y+18),fill=150)
    sh=sh.filter(ImageFilter.GaussianBlur(18))
    out=Image.composite(Image.new("RGBA",(W,H),(25,14,8,255)),out,sh.point(lambda v:int(v*0.8)))
    out.alpha_composite(p,(int(cx-p.size[0]/2),base_y-ph))
# re-lay the dishes over the pack bottoms (dishes sit in FRONT of packs)
dish=bg.crop((0,860,W,H)).convert("RGBA")
m=Image.new("L",dish.size,0); dm=ImageDraw.Draw(m)
for cx in (520,960,1400): dm.ellipse((cx-200,0,cx+200,230),fill=255)
m=m.filter(ImageFilter.GaussianBlur(6))
out.paste(dish,(0,860),m)
# official logo on the wall + tagline
logo=Image.open(B+"logo_dark.png"); lw=620; logo=logo.resize((lw,int(logo.size[1]*lw/logo.size[0])),Image.LANCZOS)
out.alpha_composite(logo,(int(W/2-lw/2),60))
d=ImageDraw.Draw(out)
f=ImageFont.truetype("/usr/share/fonts/truetype/noto/NotoKufiArabic-Bold.ttf",54)
t="رمضان يجمعنا، ولكلّ وصفة دقيقها"
bb=d.textbbox((0,0),t,font=f,direction="rtl",language="ar")
d.text((W/2-(bb[2]-bb[0])/2,250),t,font=f,fill=(54,39,32,255),direction="rtl",language="ar")
out.convert("RGB").save("design/S17_packshot.png")
