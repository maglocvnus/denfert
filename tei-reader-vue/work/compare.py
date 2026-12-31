import re,html,xml.etree.ElementTree as E,subprocess
from pathlib import Path
p=Path('work')
def norm(s):
 s=s[s.index('Il se trouve dans certaines'):].split('corruptions du monde')[0]
 return re.findall('[^\\W_]+',s.lower().replace('œ','oe').replace('æ','ae'))
def write(f,s):
 a=norm(s); print(f,len(a));(p/f).write_text('\n'.join(a)+'\n')
write('pg', (p/'pg-new.txt').read_text().replace('\n',' '))
write('hou',html.unescape(re.sub('<[^>]*>','',(p/'1855.html').read_text())))
write('fc',''.join(E.parse(p/'grandet-FC.xml').getroot().itertext()))
for f in ['hou','fc']:
 r=subprocess.run(['git','diff','--no-index','--histogram','-U0','work/pg','work/'+f],capture_output=True,text=True).stdout
 print(f,r.count('\n-'),r.count('\n+'))
 (p/(f+'.diff')).write_text(r)
