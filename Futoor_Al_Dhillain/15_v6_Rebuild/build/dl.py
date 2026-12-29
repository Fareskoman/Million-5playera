import json,sys,subprocess,os
f,outdir,mapping=sys.argv[1],sys.argv[2],json.loads(sys.argv[3])
d=json.load(open(f)); print(d.get('status_counts'))
links={g['generation_id']:g['download_url'] for g in d['generation_links']}
os.makedirs(outdir,exist_ok=True)
for g in d['generations']:
    sid=[s for s in mapping if s in json.dumps(g)] 
for s,name in mapping.items():
    gs=[g for g in d['generations'] if s in g.get('content_url','')]
    if not gs: print(name,'missing'); continue
    g=gs[0]
    if g['status']!='completed': print(name,g['status']); continue
    ext=g['content_url'].split('?')[0].rsplit('.',1)[1]
    subprocess.run(['curl','-s','-o',f'{outdir}/{name}.{ext}',g['content_url']]); print(name,'ok')
