from pathlib import Path
from xml.etree import ElementTree as ET
from xml.sax.saxutils import quoteattr
import unicodedata as u, re,subprocess
b=Path('public/fr/bibliography')
old=b/'tei/balzac/albert-savarus-Q2740921.xml'
folder=old.with_suffix('')
s=old.read_text()
Path('work/savarus-original.xml').write_bytes(old.read_bytes())
folder.mkdir(exist_ok=True)
ns='http://www.tei-c.org/ns/1.0'
spans=[]
def split(m):
 raw=m.group(0)
 d=ET.fromstring(raw)
 n=d.get('n')
 title=d.findtext('head','')
 slug=re.sub('[^a-z0-9]+','-',u.normalize('NFKD',title.lower().replace('œ','oe')).encode('ascii','ignore').decode()).strip('-')
 name='00-liminal.xml' if not n else f'{int(n):02}-'+(slug or 'chapitre')+'.xml'
 start=s.count('\n',0,m.start())+1
 spans.append((start,start+raw.count('\n'),name))
 fragment=raw.replace('<div ',f'<div xmlns="{ns}" xml:lang="fr" ',1)

 (folder/name).write_text(fragment+'\n')
 attrs=''
 if n:
  count=len([x for x in d.findall('div') if x.get('type') in ('section','chapter')]) or 1
  attrs=f' d:n="{n}" d:title={quoteattr(title)} d:divisions="{count}"'
 return f'<xi:include href="{name}"{attrs}/>'
master=re.sub(r'(?<=      )<div type="(?:liminal|chapter)"[^>]*>.*?^      </div>',split,s,flags=re.S|re.M)
assert len(spans)==44,len(spans)
master=master.replace('<body>','<body xmlns:d="urn:denfert:tei">').replace('href="../','href="../../').replace('href="style.css"','href="../style.css"')
out=folder/'master.xml'
out.write_text(master)
assembled=subprocess.check_output(['xmllint','--nonet','--xinclude',str(out)])
def norm(xml):
 root=ET.fromstring(xml)
 for el in root.iter():
  el.attrib.pop('{http://www.w3.org/XML/1998/namespace}base',None)
  if el.tag=='{'+ns+'}div' and el.get('{http://www.w3.org/XML/1998/namespace}lang')=='fr':del el.attrib['{http://www.w3.org/XML/1998/namespace}lang']
  for attr in ['text','tail']:
   v=getattr(el,attr)
   if v and not v.strip():setattr(el,attr,None)
 return ET.tostring(root)
a,c=norm(s),norm(assembled)
if a!=c:
 i=next(i for i,(x,y) in enumerate(zip(a,c)) if x!=y)
 print(a[i-90:i+130],c[i-90:i+130])
assert a==c
print('matched',len(spans))
def link(m):
 l=int(m[1])
 for first,last,name in spans:
  if first<=l<=last:return folder.name+'/'+name+'#L'+str(l-first+1)
 return folder.name+'/master.xml#L'+str(l-sum(last-first for first,last,name in spans if last<l))
for path in [Path('README.md'),Path('TEI-MARKUP.md'),b/'bibliography.jsonld']:
 data=re.sub(re.escape(old.name)+r'#L(\d+)',link,path.read_text()).replace(old.name,folder.name+'/master.xml')
 path.write_text(data)
old.unlink()
