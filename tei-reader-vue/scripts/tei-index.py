"""Build disposable, paged TEI indexes. Only --assign writes source files."""
from collections import defaultdict
from pathlib import Path
import gzip
import json
import os
import re
import sys
import xml.etree.ElementTree as ET
from xml.parsers import expat

PUBLIC = Path(__file__).resolve().parents[1] / 'public'
OUT = PUBLIC / 'text-index'
COUNTERS = Path(__file__).with_name('tei-counters.json')
NS = '{http://www.tei-c.org/ns/1.0}'
ID = '{http://www.w3.org/XML/1998/namespace}id'
PREFIX = {NS+'w': 'w', NS+'rs': 'm', NS+'persName': 'm'}
SIZE = 512


def assign(path, counters):
    # Insert at parser byte offsets so comments, whitespace, quoting and line endings survive.
    data = path.read_bytes()
    parser = expat.ParserCreate(namespace_separator='}')
    pieces = []
    offset = 0
    def start(tag, attrs):
        nonlocal offset
        prefix = PREFIX.get('{' + tag)
        if not prefix or ID[1:] in attrs:
            return
        counters[prefix] += 1
        pos = parser.CurrentByteIndex
        end = re.match(rb'<[^\s/>]+', data[pos:pos+100]).end() + pos
        pieces.extend([data[offset:end], f' xml:id="{prefix}{counters[prefix]}"'.encode()])
        offset = end
    parser.StartElementHandler = start
    parser.Parse(data, True)
    if pieces:
        pieces.append(data[offset:])
        updated = b''.join(pieces)
        if b''.join(pieces[::2]) != data:
            raise ValueError(path)
        path.write_bytes(updated)


def sources():
    for catalogue in sorted(PUBLIC.glob('*/bibliography/bibliography.jsonld')):
        lang = catalogue.parent.parent.name
        graph = json.loads(catalogue.read_bytes())['@graph']
        children = defaultdict(list)
        for node in graph:
            parents = node.get('isPartOf', [])
            for parent in parents if isinstance(parents, list) else [parents]:
                children[parent].append(node)
        def files(node):
            if node.get('url'):
                yield node
            else:
                for child in sorted(children[node['@id']], key=lambda c: c.get('position', 0)):
                    yield from files(child)
        for book in graph:
            if book['@type'] != 'CreativeWork' or not book.get('identifier'):
                continue
            parts = list(files(book))
            if len(parts) > 1:
                master = catalogue.parent / os.path.commonpath([node['url'] for node in parts]) / 'master.xml'
                if master.exists():
                    yield master, lang, book, book, None
            first = 1
            for node in parts:
                yield catalogue.parent / node['url'], lang, book, node, first
                first += node.get('denfert:divisionCount', 1)


def leaves(element):
    parts = [e for e in element if e.tag == NS+'div' and e.get('type') in ('chapter','part','group','section')]
    if not parts:
        yield element
    for part in parts:
        yield from leaves(part)


def write(name, data):
    raw = json.dumps(data, ensure_ascii=False, separators=(',', ':')).encode()
    if name == 'manifest':
        (OUT / 'manifest.json').write_bytes(raw)
    else:
        (OUT / (name + '.json.gz')).write_bytes(gzip.compress(raw, compresslevel=1, mtime=0))


def build():
    OUT.mkdir(exist_ok=True)
    manifest = {'size': SIZE, 'sources': [], 'groups': {}, 'shards': [], 'directRefs': defaultdict(list)}
    pending = defaultdict(list)
    shards = defaultdict(dict)
    seen = set()
    attested = defaultdict(dict)
    counts = defaultdict(int)
    def link(key, kind, row):
        groups = manifest['groups'].setdefault(key, {})
        if kind not in groups:
            groups[kind] = [len(pending), 0]
        group = groups[kind]
        rows = pending[group[0]]
        rows.append(row)
        if len(rows) == SIZE:
            write(f'g{group[0]}-{group[1]//SIZE}', rows)
            rows.clear()
        group[1] += 1
    for path, lang, book, node, first in sources():
        root = ET.parse(path).getroot()
        body = root if root.tag == NS+'div' else root.find('.//'+NS+'body')
        divisions = list(leaves(body)) if first else []
        if book != node and len(divisions) != node.get('denfert:divisionCount', 1):
            raise ValueError(f'Unexpected divisions in {path}')
        division = {e:i for i,div in enumerate(divisions,first or 1) for e in div.iter() if e.tag in PREFIX}
        source = len(manifest['sources'])
        owner = node['@id'].replace('#',lang+'#')
        work = book['@id'].replace('#',lang+'#')
        manifest['sources'].append([lang, work, owner, str(path.relative_to(PUBLIC))])
        containers = {w:m.get(ID) for m in root.iter() if PREFIX.get(m.tag) == 'm' for w in m.iter(NS+'w')}
        references = {e.get(ID): e for e in root.iter() if e.tag in PREFIX and
                       (e.get('ref') or e.get('corresp'))}
        # Collect immediate pointers before writing shards, including forward references.
        anaphors = defaultdict(list)
        for uid, element in references.items():
            if element.get('corresp'):
                anaphors[element.get('corresp')[1:]].append(uid)

        def referent(el):
            visited = set()
            while el.get('corresp'):
                pointer = el.get('corresp')
                if el in visited or el.get('ref') or not pointer.startswith('#') or pointer[1:] not in references:
                    raise ValueError(f'Invalid or cyclic antecedent {pointer} on {el.get(ID)} in {path}')
                visited.add(el)
                el = references[pointer[1:]]
            return el.get('ref')
        tokens = [e for e in root.iter() if e.tag in (NS+'w',NS+'pc')]
        positions = {e:i for i,e in enumerate(tokens)}
        forms = [''.join(e.itertext()).strip() for e in tokens]
        def phrase(a,b):
            return re.sub(r"(['’]) | (?=[.,…)])", r'\1', ' '.join(forms[a:b]))
        for el in root.iter():
            prefix = PREFIX.get(el.tag)
            if not prefix:
                continue
            uid = el.get(ID, '')
            if not re.fullmatch(prefix+r'[1-9]\d*',uid) or uid in seen:
                raise ValueError(f'Missing, invalid or duplicate ID {uid} in {path}. Run npm run tei:assign for missing IDs.')
            seen.add(uid)
            counts[prefix] += 1
            words = list(el.iter(NS+'w'))
            start, stop = positions[words[0]], positions[words[-1]]+1
            label = phrase(start,stop)
            context = phrase(max(0,start-6),min(len(forms),stop+6))
            div = division.get(el)
            row = [uid,label,context,source,div]
            is_name = el.tag == NS+'persName'
            if is_name:
                row.append('persName')
                counts['names'] += 1
            for key in {owner,work}:
                if is_name:
                    link(key,'n',row)
                # Expression membership follows markup. Mention membership follows reference.
                link(key, 'e' if prefix == 'm' else 'w', row)
            data = {'source':source,'division':div,'label':label,'context':context}
            if is_name and el.get('corresp'):
                raise ValueError(f'Use ref or leave the name unlinked on {uid} in {path}')
            if uid in references:
                ref = referent(el)
                if uid in anaphors:
                    data['anaphors'] = anaphors[uid]
                data['ref'] = ref
                if el.get('corresp'):
                    data['antecedent'] = el.get('corresp')[1:]
                else:
                    # Only authored references have an inverse on the character.
                    manifest['directRefs'][ref].append(uid)
                for key in {owner, work, ref}:
                    link(key, 'm', row)
                if is_name:
                    link(ref,'n',row)
            if prefix == 'w':
                lemma, pos = el.get('lemma',''), el.get('pos','')
                annotation = el.get('ana')
                lexical_key = lemma
                if annotation is not None and sense_keys.get(annotation, ())[:3] != (lang, lemma, pos):
                    raise ValueError(f'Invalid lexical sense {annotation} for {lemma} ({pos}) on {uid} in {path}')
                if annotation:
                    lexical_key = sense_keys[annotation][3]
                    if lexical_key != lemma:
                        data['lexemeKey'] = lexical_key
                sense = annotation.rsplit('/', 1)[1] if annotation else ''
                data.update(lemma=lemma,pos=pos,msd=el.get('msd'),sense=sense,expression=containers.get(el))
                key = f'{lang}:{pos.lower()}:{lexical_key}'
                if lexemes.get((lang, lexical_key, pos)) == lemma:
                    variants = attested['lexeme:'+key]
                    features = '|'.join(sorted(filter(None, (el.get('msd') or '').split('|'))))
                    variant = variants.setdefault((label, features), dict(form=label, msd=features, count=0, first=uid))
                    variant['count'] += 1
                    link('lexeme:'+key,prefix,row)
                    if sense:
                        link('sense:'+key+':'+sense,prefix,row)
            else:
                data.update(kind='persName' if is_name else 'expression',words=[w.get(ID) for w in words],category=el.get('type'))
            shard = prefix+str(int(uid[1:])//SIZE)
            if shard not in shards:
                manifest['shards'].append(shard)
            shards[shard][uid] = data
            if len(shards[shard]) == SIZE:
                write(shard,shards.pop(shard))
    for shard, rows in shards.items():
        write(shard,rows)
    for groups in manifest['groups'].values():
        for number,count in groups.values():
            if pending[number]:
                write(f'g{number}-{count//SIZE}',pending[number])
    write('forms', {key: sorted(rows.values(), key=lambda row: -row['count'])
                    for key, rows in attested.items()})
    write('manifest',manifest)
    print('Indexed sources:', len(manifest['sources']))
    print('Indexed', counts['w'], 'words and', counts['m'], 'spans including', counts['names'], 'names')


def walk_senses(senses):
    for sense in senses:
        yield sense
        yield from walk_senses(sense.get('subsenses', []))


if __name__ == '__main__':
    if '--assign' in sys.argv:
        counters = json.loads(COUNTERS.read_bytes()) if COUNTERS.exists() else {'w':0,'m':0}
        for path,*_ in sources():
            assign(path,counters)
        COUNTERS.write_text(json.dumps(counters)+'\n')
    lexemes = {}
    sense_keys = {}
    for file in PUBLIC.glob('*/lexicon/*.jsonld'):
        for entry in json.loads(file.read_bytes())['@graph']:
            _, _, _, lang, pos, lemma = entry['@id'].split('/', 5)
            key = lemma.replace('%20', ' ')
            lemma = entry['canonicalForm']['writtenRep'][lang]
            lexemes[lang, key, pos.upper()] = lemma
            for sense in walk_senses(entry.get('senses', [])):
                sense_keys[sense['@id']] = (lang, lemma, pos.upper(), key)
    build()
