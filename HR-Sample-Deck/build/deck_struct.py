"""Pick template slides, duplicate where needed (each copy gets its own chart part), set order, clean."""
import sys, os, re, shutil, subprocess, zipfile
SK='/root/.claude/skills/synced/327b86f1-4966-46c9-a2f8-10992396af49_42f54d92-852f-4b6b-bc70-a3826ee3948c/pptx/scripts'
tpl, out, spec = sys.argv[1], sys.argv[2], sys.argv[3]
# spec: comma list of items "N" or "N:chartSrc" ; N = template slide number to use (dup if repeated or chartSrc given)
work = out + '.d'; shutil.rmtree(work, ignore_errors=True)
zipfile.ZipFile(tpl).extractall(work)
def rd(p): return open(os.path.join(work,p),encoding='utf-8').read()
def wr(p,s): open(os.path.join(work,p),'w',encoding='utf-8').write(s)
used=set(); order=[]
def next_name(folder, stem, ext):
    i=1
    while os.path.exists(os.path.join(work,folder,f'{stem}{i}{ext}')): i+=1
    return f'{stem}{i}{ext}'
for item in spec.split(','):
    n, _, src = item.partition(':'); n=int(n)
    name=f'slide{n}.xml'
    if n in used or src:
        r=subprocess.run(['python3',SK+'/add_slide.py',work,name],capture_output=True,text=True); 
        m=re.search(r'(slide\d+\.xml) from',r.stdout+r.stderr); assert m, r.stdout+r.stderr
        name=m.group(1)
        relp=f'ppt/slides/_rels/{name}.rels'; rels=rd(relp)
        cm=re.search(r'Target="\.\./charts/(chart\d+\.xml)"',rels)
        if cm:
            srcchart = f'chart{src}.xml' if src else cm.group(1)
            new=next_name('ppt/charts','chart','.xml')
            shutil.copy(os.path.join(work,'ppt/charts',srcchart), os.path.join(work,'ppt/charts',new))
            crel=rd(f'ppt/charts/_rels/{srcchart}.rels')
            em=re.search(r'embeddings/([^"]+)',crel).group(1)
            newem=next_name('ppt/embeddings','Microsoft_Excel_Worksheet_c','.xlsx')
            shutil.copy(os.path.join(work,'ppt/embeddings',em), os.path.join(work,'ppt/embeddings',newem))
            wr(f'ppt/charts/_rels/{new}.rels', crel.replace(em,newem))
            wr(relp, rels.replace(cm.group(0), f'Target="../charts/{new}"'))
            ct=rd('[Content_Types].xml')
            ct=ct.replace('</Types>', f'<Override PartName="/ppt/charts/{new}" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/></Types>')
            wr('[Content_Types].xml', ct)
    used.add(n); order.append(name)
# order slides
prels=rd('ppt/_rels/presentation.xml.rels')
rid={t:i for i,t in re.findall(r'Id="(rId\d+)"[^>]*Target="slides/(slide\d+\.xml)"',prels)}
rid.update({t:i for t,i in re.findall(r'Target="slides/(slide\d+\.xml)"[^>]*Id="(rId\d+)"',prels)})
pres=rd('ppt/presentation.xml')
ids=dict((r,i) for i,r in re.findall(r'<p:sldId id="(\d+)" r:id="(rId\d+)"/>',pres))
lst=''.join(f'<p:sldId id="{ids[rid[s]]}" r:id="{rid[s]}"/>' for s in order)
pres=re.sub(r'<p:sldIdLst>.*?</p:sldIdLst>', '<p:sldIdLst>'+lst+'</p:sldIdLst>', pres, flags=re.S)
wr('ppt/presentation.xml', pres)
subprocess.run(['python3',SK+'/clean.py',work],check=True,capture_output=True)
if os.path.exists(out): os.remove(out)
subprocess.run(f'cd "{work}" && zip -qXrDy "{os.path.abspath(out)}" .',shell=True,check=True)
print('slides:',order)
