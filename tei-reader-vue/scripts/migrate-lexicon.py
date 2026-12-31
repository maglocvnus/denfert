"""Reproduce the initial JSON-LD files in an empty destination directory."""
import json
from pathlib import Path
import sys

archive = Path(__file__).resolve().parents[1] / 'archive/pre-jsonld'
pos_names = dict(NOUN='noun', VERB='verb', ADJ='adjective', DET='determiner',
                 PRON='pronoun', ADP='preposition', ADV='adverb')


def convert(lang, word):
    def path(part):
        return f"/id/lexeme/{lang}/{part['pos'].lower()}/{part['lemma']}"

    lemma = word['lemma']
    entry = {'@id': path(word), '@type': 'Word', 'pos': pos_names[word['pos']]}
    if 'gender' in word:
        entry['gender'] = word['gender']
    entry['canonicalForm'] = {'@type': 'Form', 'writtenRep': {lang: lemma}}
    morphology = word.get('morphology', {})
    parts = [morphology['base']] if 'base' in morphology else morphology.get('components', [])
    if parts:
        entry['components'] = [path(part) for part in parts]
    if lang == 'fr' and lemma == 'archevêque':
        entry['components'].insert(0, '/id/lexeme/fr/prefix/arche-')
    if 'etymology' in word:
        entry['etymology'] = word['etymology']
    for sense in word.get('senses', []):
        uri = path(word).replace('/lexeme/', '/sense/') + '/' + sense['id']
        item = {'@id': uri, '@type': 'LexicalSense'}
        if 'concept' in sense:
            item['concept'] = '/id/concept/' + sense['concept'][5:].replace(':', '/')
        entry.setdefault('senses', []).append(item)
    return entry


def migrate(root):
    for folder in archive.iterdir():
        if not folder.is_dir():
            continue
        lang = folder.name
        out = root / lang / 'lexicon'
        out.mkdir(parents=True, exist_ok=True)
        graphs = {file.stem: [convert(lang, w) for w in json.loads(file.read_bytes()).values()]
                  for file in folder.glob('*.json')}
        graphs['affixes'] = [{
            '@id': '/id/lexeme/fr/prefix/arche-', '@type': 'Prefix',
            'canonicalForm': {'@type': 'Form', 'writtenRep': {'fr': 'arche-'}}
        }] if lang == 'fr' else []
        for name, entries in graphs.items():
            with (out / (name + '.jsonld')).open('x', encoding='utf8') as target:
                json.dump({'@context': '/contexts/lexicon.jsonld', '@graph': entries},
                          target, ensure_ascii=False, indent=2)
                target.write('\n')


if __name__ == '__main__':
    migrate(Path(sys.argv[1]))
