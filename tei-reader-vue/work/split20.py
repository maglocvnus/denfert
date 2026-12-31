from pathlib import Path
import re,json,unicodedata,subprocess,xml.etree.ElementTree as ET
b=Path('public/fr/bibliography')
p=b/'bibliography.jsonld'
data=json.loads(p.read_text())
g=data['@graph']
parent=next(w for w in g if w['@id']=='#albert-savarus-chapitre-20')
old=b/parent.pop('url')
parent.pop('denfert:divisionCount')
folder=old.with_suffix('')
master=old.parent/'master.xml'
def check():
 r=ET.fromstring(subprocess.check_output(['xmllint','--nonet','--xinclude',str(master)]))
 for e in r.iter():
  e.attrib.pop('{http://www.w3.org/XML/1998/namespace}base',None)
  if e.tag.endswith('}div'):e.attrib.pop('{http://www.w3.org/XML/1998/namespace}lang',None)
 return ET.tostring(r)
before=ET.fromstring(check())
twenty=before.find('.//{*}body/{*}div[@n="20"]')
for sub in twenty.findall('{*}div'):sub.set('type','section')
folder.mkdir()
records=[]
def split(m):
 raw=m[0]
 div=ET.fromstring(raw)
 n=int(div.get('n'))
 assert n==len(records)+1
 title=div.findtext('head')
 slug=re.sub('[^a-z0-9]+','-',unicodedata.normalize('NFKD',title.lower().replace('œ','oe').replace('’','-')).encode('ascii','ignore').decode()).strip('-')
 file=folder/f'{n:02}-{slug}.xml'
 file.write_text(raw.replace('<div ', '<div xmlns="http://www.tei-c.org/ns/1.0" xml:lang="fr" ',1).replace('type="chapter"','type="section"',1)+'\n')
 records.append({'@id':parent['@id']+f'-section-{n:02}','@type':'Chapter','name':title,'isPartOf':parent['@id'],'position':n,'url':file.relative_to(b).as_posix()})
 return f'<xi:include href="{file.name}"/>'
s=re.sub(r'(?<=        )<div type="(?:chapter|section)" n="\d+">.*?^        </div>',split,old.read_text(),flags=re.S|re.M)
assert len(records)==18
(folder/'master.xml').write_text(s.replace('<div ','<div xmlns:xi="http://www.w3.org/2001/XInclude" ',1))
master.write_text(master.read_text().replace(old.name,folder.name+'/master.xml'))
assert ET.tostring(before)==check()
i=g.index(parent)+1
g[i:i]=records
p.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
old.unlink()
print('18 sections, assembled XML verified')
