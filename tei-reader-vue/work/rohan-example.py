import json,datetime
from pathlib import Path
from rdflib import *
old=json.load(open('work/rohan-chabot.jsonld'))
ctx=old['@context']|{'denfert':'urn:denfert:vocab:','type':{'@id':'urn:denfert:type:','@prefix':True}}
person,office=old['@graph']
ref=lambda x:{'@id':x}
def date(x):
 if len(x)>4:datetime.date.fromisoformat(x)
 return {'@type':'fpo:Date','fpo:hasISO8601Date':x}
def span(a,b):
 return {'@type':'fpo:DateRangeTEI','fpo:isFrom':a,'fpo:isTo':b}
person['fpo:hasLifeDates']=span(ref('#birth-date'),ref('#death-date'))
source={'@id':'#senat-opening','@type':'fpo:SourceCitation','fpo:hasPlaceInSource':'Notice biographique, première phrase','fpo:fromSource':{'@id':'https://www.senat.fr/pair-de-france/leon_louis_francois_augustepf1239.html','@type':'fpo:Source','fpo:hasSourceName':'Sénat — LÉON Louis-François-Auguste, duc de Rohan-Chabot'}}
def event(k,name,d,place):
 key='#'+k+'-date'
 return {'@id':'#rohan-chabot-'+k,'@type':'fpo:EventFactoid','fpo:hasEventName':name,'fpo:occurredOn':span(ref(key)|date(d),ref(key)),'fpo:hasReference':[office['fpo:hasReference'],{'@type':'fpo:LocationReference','fpo:referencesLocation':{'@type':'fpo:Location','fpo:hasLocationName':place}}],'fpo:sourcedFrom':ref('#senat-opening')}
key='archbishop-of-besancon'
classes=json.load(open('public/thesaurus/persons.jsonld'))['@graph']
assert any(c['@id']=='/id/concept/person/'+key for c in classes)
register=json.load(open('public/prosopography/others.jsonld'))['@graph']
rohan=next(p for p in register if p.get('identifier')=='rohan-chabot')
assert any(role.get('hasOccupation',role).get('occupationalCategory',{}).get('@id')=='type:person:'+key for role in rohan['hasOccupation'])
office['fpo:dateForAssertion']=span(date('1828'),date('1833'))
office['denfert:office']=ref('type:person:'+key)
doc={'@context':ctx,'@graph':[person,event('birth','Naissance','1788-02-29','Paris'),office,event('death','Décès','1833-02-08','Chenecey (Doubs)'),source]}
s=json.dumps(doc,indent=2,ensure_ascii=False)+'\n'
o=Graph().parse('work/fpo.owl',format='turtle')
g=Graph().parse(data=s,format='json-ld',publicID='https://example.org/rohan.jsonld')
for sub,p,v in g:
 for t in [p,v]:
  if str(t).startswith(ctx['fpo']): assert (t,RDF.type,None) in o
 for t,k in [(sub,RDFS.domain),(v,RDFS.range)]:
  for c in o.objects(p,k):
   if isinstance(t,Literal):assert c==XSD.string
   else:assert any(c in o.transitive_objects(a,RDFS.subClassOf) for a in g.objects(t,RDF.type)),(t,c)
assert (None,URIRef('urn:denfert:vocab:office'),URIRef('urn:denfert:type:person:'+key)) in g
print(len(g))
Path('work/rohan-chabot-complete.jsonld').write_text(s)
