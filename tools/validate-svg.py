import subprocess,json,xml.etree.ElementTree as ET
p=subprocess.Popen(['node','tools/export-frames.mjs'],stdout=subprocess.PIPE,text=True)
n=0
for line in p.stdout:
 d=json.loads(line); r=ET.fromstring(d['svg']); ids=[x.get('id') for x in r.iter() if x.get('id')];assert len(ids)==len(set(ids)),d['f'];n+=1
assert p.wait()==0 and n==2598
print('XML parse + unique IDs: PASS',n)
with open('test-results-SVG.json','w') as f:json.dump({'frames':n,'xml':'PASS','uniqueIds':'PASS'},f,indent=2)
