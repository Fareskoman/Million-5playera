"""v6 edit + dialogue-first mix. usage: python3 assemble_v6.py"""
import subprocess, os, json
R="/home/user/Million-5playera/Futoor_Al_Dhillain/15_v6_Rebuild/"; C=R+"clips/"; A=R+"audio/"; T=R+"work/"; os.makedirs(T,exist_ok=True)
FPS=24
# (id, src, in, dur, vf_extra, embedded_audio)
SEG=[("01","S01.mp4",0,3.0,"",False),("02","S02.mp4",0,2.6,"",False),("03","S03_ls.mp4",0,4.08,"",True),
("04","S04.mp4",0,4.04,"",False),("05","S05.mp4",0,3.6,"PACK",False),("06","S06.mp4",0,3.5,"",False),
("07","S07.mp4",0,3.5,"",False),("08","S08.mp4",0,4.0,"",False),("09","S09_ls.mp4",0,3.4,"",True),
("10","S10.mp4",0,3.5,"",False),("11","S11_ls.mp4",0,3.0,"",True),("12","S12.mp4",0,4.6,"",False),
("13","S13.mp4",0,3.0,"",False),("14","S14.mp4",0,3.5,"",False),("15","S15.mp4",0,3.6,"",False),
("16","S16_sh.mp4",0,3.5,"",False),("17","S17.mp4",0,5.5,"",False)]
def run(c): subprocess.run(c,check=True)
start={}; t=0
for sid,src,i,d,x,emb in SEG:
    start[sid]=t; out=f"{T}v{sid}.mp4"; n=round(d*FPS)
    base=f"fps={FPS},scale=1920:1080,tpad=stop_mode=clone:stop_duration=2,trim=start={i}:end={i+d},setpts=PTS-STARTPTS"
    if x=="PACK":
        ex="if(lt(t\\,0.4)\\,-430\\,if(lt(t\\,1.0)\\,-430+580*((t-0.4)/0.6)*(2-(t-0.4)/0.6)\\,150))"
        run(["ffmpeg","-loglevel","error","-y","-i",C+src,"-loop","1","-i",R+"design/brown_slide.png","-filter_complex",
             f"[0]{base}[b];[b][1]overlay=x='{ex}':y=720:shortest=1","-frames:v",str(n),"-c:v","libx264","-crf","15","-pix_fmt","yuv420p","-an",out])
    else:
        run(["ffmpeg","-loglevel","error","-y","-i",C+src,"-vf",base,"-frames:v",str(n),"-c:v","libx264","-crf","15","-pix_fmt","yuv420p","-an",out])
    t+=n/FPS
TOTAL=t
open(T+"list.txt","w").write("".join(f"file 'v{s[0]}.mp4'\n" for s in SEG))
run(["ffmpeg","-loglevel","error","-y","-f","concat","-safe","0","-i",T+"list.txt","-c","copy",T+"video.mp4"])
# ---- audio events: (file, abs_time, gain_dB, kind)
def at(sid,off): return start[sid]+off
DLG=[("D1.mp3",at("02",1.2)),("C:S03_ls.mp4",at("03",0)),("D2fast.wav",at("04",0.15)),("D3.mp3",at("05",1.4)),
     ("C:S09_ls.mp4",at("09",0)),("C:S11_ls.mp4",at("11",0)),("H3.mp3",at("12",0.1)),("F2.mp3",at("12",2.55)),
     ("U1.mp3",at("14",0.5)),("H4.mp3",at("15",0.4)),("N1.mp3",at("17",0.5))]
SFX=[("sfx_flip.mp3",at("01",0.45),-4),("sfx_tick.mp3",at("03",0.0),-10),("sfx_tick.mp3",at("04",0.0),-14),("sfx_slide.mp3",at("05",0.35),-6),
     ("sfx_pops.mp3",at("07",0.3),-6),("sfx_scratch.mp3",at("08",2.45),-6),("sfx_cannon.mp3",at("13",0.1),-3),("sfx_flip.mp3",at("17",1.4),-10)]
run(["ffmpeg","-loglevel","error","-y","-i",A+"D2.mp3","-af","silenceremove=stop_periods=-1:stop_duration=0.18:stop_threshold=-40dB,atempo=1.12",T+"D2fast.wav"])
# dialogue bus
ins=[];flt=[]
for k,(f,ts) in enumerate(DLG):
    src=C+f[2:] if f.startswith("C:") else (T+f if f.endswith(".wav") else A+f)
    ins+=["-i",src]; flt.append(f"[{k}:a]aformat=sample_rates=48000:channel_layouts=stereo,loudnorm=I=-18:TP=-2:LRA=7,adelay={int(ts*1000)}|{int(ts*1000)}[d{k}]")
flt.append("".join(f"[d{k}]" for k in range(len(DLG)))+f"amix=inputs={len(DLG)}:normalize=0,apad=whole_dur={TOTAL}[dlg]")
run(["ffmpeg","-loglevel","error","-y",*ins,"-filter_complex",";".join(flt),"-map","[dlg]","-t",str(TOTAL),T+"dlg.wav"])
# fx bus
ins=[];flt=[]
for k,(f,ts,g) in enumerate(SFX):
    ins+=["-i",A+f]; flt.append(f"[{k}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume={g}dB,adelay={int(ts*1000)}|{int(ts*1000)}[s{k}]")
k=len(SFX); ins+=["-stream_loop","-1","-i",A+"sfx_room.mp3"]
flt.append(f"[{k}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=-24dB,afade=t=out:st={start['13']-1}:d=1[room]")
flt.append("".join(f"[s{j}]" for j in range(k))+f"[room]amix=inputs={k+1}:normalize=0,apad=whole_dur={TOTAL}[fx]")
run(["ffmpeg","-loglevel","error","-y",*ins,"-filter_complex",";".join(flt),"-map","[fx]","-t",str(TOTAL),T+"fx.wav"])
# music bus: low, silent from the hat-drop scratch through the lantern lift, back at the reveal
s0=at("08",2.45); s1=start["11"]
vol=f"volume='if(between(t,{s0},{s1}),0.0,1)':eval=frame"
run(["ffmpeg","-loglevel","error","-y","-i",A+"music.mp3","-af",
     f"aformat=sample_rates=48000:channel_layouts=stereo,loudnorm=I=-30:TP=-6,{vol},afade=t=in:st={s1}:d=0.3,apad=whole_dur={TOTAL},afade=t=out:st={TOTAL-1.2}:d=1.2",
     "-t",str(TOTAL),T+"music.wav"])
# final: duck music under dialogue (sidechain), sum, master (social -16 LUFS / TV -23 LUFS)
for tag,I in (("social",-16),("tv",-23)):
    run(["ffmpeg","-loglevel","error","-y","-i",T+"dlg.wav","-i",T+"fx.wav","-i",T+"music.wav","-filter_complex",
         "[0]asplit[d][sc];[2][sc]sidechaincompress=threshold=0.02:ratio=6:attack=20:release=400[m];"
         f"[d][1][m]amix=inputs=3:normalize=0,loudnorm=I={I}:TP=-1:LRA=11[o]","-map","[o]","-ar","48000",T+f"mix_{tag}.wav"])
os.makedirs(R+"final",exist_ok=True)
for tag in ("social","tv"):
    run(["ffmpeg","-loglevel","error","-y","-i",T+"video.mp4","-i",T+f"mix_{tag}.wav","-vf","fade=t=in:st=0:d=0.15,fade=t=out:st="+str(TOTAL-0.6)+":d=0.6",
         "-c:v","libx264","-crf","17","-preset","slow","-pix_fmt","yuv420p","-c:a","aac","-b:a","256k","-shortest",R+f"final/Sufrat_Al_Dhillain_v6_film_{tag}.mp4"])
json.dump({"start":start,"total":TOTAL},open(T+"timeline.json","w"),indent=1); print("total",round(TOTAL,2))
