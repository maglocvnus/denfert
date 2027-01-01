import json,datetime
from pathlib import Path
from rdflib import Graph,Namespace, RDF, URIRef
base=Path('public/prosopography')
read=lambda p:json.loads(Path(p).read_text())
old=read(base/'persons.json')
author_ids={b['author'] for f in Path('public').glob('*/bibliography/bibliography.jsonld') for b in read(f)['@graph'] if 'author' in b}
authors={p['identifier']:p['name'] for p in read(base/'prosopography.jsonld')['@graph'] if p['@id'] in author_ids}
names=authors|{k:v['name'] for k,v in old.items() if v['type']=='historical'}
ctx={'@vocab':'https://schema.org/','wd':'http://www.wikidata.org/entity/','denfert':'urn:denfert:vocab:','type':{'@id':'urn:denfert:type:','@prefix':True},'sameAs':{'@id':'https://schema.org/sameAs','@type':'@id'},'source':{'@id':'http://purl.org/dc/terms/source','@type':'@id'}}
def entity(t,n,q=None):
 return ({'@id':'wd:Q'+str(q)} if q else {})|{'@type':t,'name':n}
def place(n,q=None):return entity('Place',n,q)
def job(n,q=None):return entity('Occupation',n,q)
people=[]
def add(key,q,first,last,born,bp,died,dp,viaf,bnf=None):
 assert first+' '+last==names[key]
 assert datetime.date.fromisoformat(born)<datetime.date.fromisoformat(died)
 p=entity('Person',names[key],q)
 p.update(identifier=key,givenName=first,familyName=last,gender='Male',birthDate=born,birthPlace=bp,deathDate=died,deathPlace=dp)
 if key!='jean-de-watteville':p['nationality']=entity('Country','France',142)
 p['hasOccupation']=[job('Romancier',6625963)] if key in authors else []
 p['sameAs']=['https://viaf.org/viaf/'+viaf]+(['https://catalogue.bnf.fr/ark:/12148/cb'+bnf] if bnf else [])
 people.append(p)
 return p
paris=place('Paris',90)
add('balzac',9711,'Honoré','de Balzac','1799-05-20',place('Tours',288),'1850-08-18',paris,'29529595','118900414')
add('flaubert',43444,'Gustave','Flaubert','1821-12-12',place('Rouen',30974),'1880-05-08',place('Croisset',3003231),'9846192','11902894q')
add('proust',7199,'Marcel','Proust','1871-07-10',paris,'1922-11-18',paris,'32001793','119207126')
r=add('rohan-chabot',1084611,'Louis-François-Auguste','de Rohan-Chabot','1788-02-29',paris,'1833-02-08',place('Chenecey'),'204869180','107477882')
concept=old['rohan-chabot']['instanceOf'][0]
assert '/id/concept/person/'+concept.split(':')[-1] in {c['@id'] for c in read('public/thesaurus/persons.jsonld')['@graph']}
r['hasOccupation']=[{'@type':'Role','startDate':'1828','endDate':'1833','hasOccupation':job('Archevêque de Besançon')|{'denfert:concept':{'@id':concept}},'source':'https://pop.culture.gouv.fr/notice/palissy/PM25000364'}]
r['source']='https://www.senat.fr/pair-de-france/leon_louis_francois_augustepf1239.html'
j=add('jean-de-watteville',3175764,'Jean Gérard Joseph','de Watteville','1618-11-01',place('Milan',490),'1702-01-04',place('Baume-les-Messieurs',675625),'17149043')
j['alternateName']='Jean de Watteville'
j['hasOccupation']=[job('Abbé de Baume-les-Messieurs'),job('Diplomate',193391)]
j['source']='https://hls-dhs-dss.ch/fr/articles/045774/2013-05-16/'
s=json.dumps({'@context':ctx,'@graph':people},ensure_ascii=False,indent=2)+'\n'
g=Graph().parse(data=s,format='json-ld')
schema=Namespace('https://schema.org/')
assert len(set(g.subjects(RDF.type,schema.Person)))==len(names)==len(people)
assert set(names)=={p['identifier'] for p in people}
assert (None,URIRef('urn:denfert:vocab:concept'),URIRef('urn:denfert:'+concept)) in g
print(len(g))
(base/'prosopography.jsonld').write_text(s)
