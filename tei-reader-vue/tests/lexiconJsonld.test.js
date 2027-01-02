import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import jsonld from 'jsonld';
import { indexLexicon, lexiconFiles } from '../src/services/lexicon.js';

const read = async file => JSON.parse(await readFile(new URL('../public/' + file, import.meta.url)));
const docs = await Promise.all(lexiconFiles.map(name => read('fr/lexicon/' + name + '.jsonld')));
const context = await read('contexts/lexicon.jsonld');

test('JSON-LD produces OntoLex senses, class references, components and typed HTML', async () => {
    const base = 'https://example.org/';
    const graph = await jsonld.toRDF({
        ...context, '@graph': [...docs, await read('thesaurus/persons.jsonld')].flatMap(d => d['@graph'])
    }, { base, safe: true });
    const { ontolex, lexinfo, decomp, rdfs, rdf, owl, skos } = context['@context'];
    const noun = base + 'id/lexeme/fr/noun/archevêque';
    const prefix = base + 'id/lexeme/fr/prefix/arche-';
    const sense = base + 'id/sense/fr/noun/archevêque/s1';
    const concept = base + 'id/concept/person/archbishop';
    function objects(subject, predicate) {
        return graph.filter(q => q.subject.value === subject && q.predicate.value === predicate)
            .map(q => q.object);
    }
    function includes(subject, predicate, object) {
        assert.ok(objects(subject, predicate).some(term => term.value === object), predicate);
    }
    includes(noun, ontolex + 'sense', sense);
    includes(sense, ontolex + 'reference', concept);
    includes(sense, 'urn:denfert:vocab:hasSubsense', base + 'id/sense/fr/noun/archevêque/s2');
    includes(concept, rdf + 'type', owl + 'Class');
    includes(concept, rdfs + 'subClassOf', base + 'id/concept/person/bishop');
    assert.equal(skos, 'http://www.w3.org/2004/02/skos/core#');
    includes(concept, skos + 'prefLabel', 'archbishop');
    includes(concept, skos + 'definition', 'a bishop of higher rank, typically the head of an archdiocese');
    assert.equal(objects(concept, skos + 'prefLabel')[0].language, 'en');
    assert.equal(objects(concept, skos + 'definition')[0].language, 'en');
    includes(noun, lexinfo + 'partOfSpeech', lexinfo + 'noun');
    includes(noun, decomp + 'subterm', prefix);
    includes(prefix, rdf + 'type', lexinfo + 'Prefix');
    assert.equal(objects(noun, rdfs + 'comment')[0].datatype.value, rdf + 'HTML');
    const form = objects(noun, ontolex + 'canonicalForm')[0];
    const text = objects(form.value, ontolex + 'writtenRep')[0];
    assert.equal(text.language, 'fr');
    assert.equal(text.value, 'archevêque');
});

test('reject duplicate lexemes, broken component links and inconsistent sense IDs', () => {
    assert.throws(() => indexLexicon('fr', [...docs, docs[0]]), /Duplicate lexeme/);
    assert.throws(() => indexLexicon('fr', docs.slice(0, -1)), /Unknown component/);
    const broken = structuredClone(docs);
    broken[0]['@graph'].find(n => n.senses).senses[0]['@id'] = '/incorrect';
    assert.throws(() => indexLexicon('fr', broken), /Invalid or duplicate sense/);
});

test('sense numbers are stable within each lexeme and may repeat across lexemes', () => {
    const copy = structuredClone(docs);
    const senses = copy[0]['@graph'].find(n => n['@id'].endsWith('/restauration')).senses;
    senses.reverse();
    const entries = indexLexicon('fr', copy);
    assert.equal(entries.get('lexeme:fr:noun:restauration').senses.find(s => s.id === 's1').legacyId, 'restauration-bourbon');
    assert.equal(entries.get('lexeme:fr:noun:archevêque').senses[0].id, 's1');
    const first = senses[0]['@id'];
    for (const invalid of ['s0', 's01', 'descriptive', 's1']) {
        senses[0]['@id'] = first.replace(/s3$/, invalid);
        assert.throws(() => indexLexicon('fr', copy), /Invalid or duplicate sense/);
    }
});

test('nested senses retain their immediate parent and share one ID space per lexeme', () => {
    const copy = structuredClone(docs);
    const entry = copy[0]['@graph'].find(n => n['@id'].endsWith('/restauration'));
    const [first, second, third] = entry.senses;
    entry.senses = [first];
    first.subsenses = [second];
    second.subsenses = [third];
    const indexed = indexLexicon('fr', copy).get('lexeme:fr:noun:restauration');
    assert.deepEqual(indexed.senses.map(s => s.parentId), [undefined, 's1', 's2']);
    third['@id'] = first['@id'];
    assert.throws(() => indexLexicon('fr', copy), /duplicate sense/);
});
