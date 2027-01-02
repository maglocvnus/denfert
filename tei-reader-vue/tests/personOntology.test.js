import { indexLexicon, lexiconFiles } from '../src/services/lexicon.js';
import { readPersonRegister } from '../scripts/read-person-register.js';
import { describePersonType } from '../src/services/personOntology.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { indexPersonClasses, indexOntologies, syncOntologyLinks } from '../src/services/ontologyLinks.js';

async function readJSON(path) {
    return JSON.parse(await readFile(new URL('../public/' + path, import.meta.url), 'utf8'));
}

const ontologyDocument = await readJSON('thesaurus/persons.jsonld');
const docs = await Promise.all(lexiconFiles.map(name => readJSON(`fr/lexicon/${name}.jsonld`)));
const german = await Promise.all(lexiconFiles.map(name => readJSON(`de/lexicon/${name}.jsonld`)));
const { types: concepts, classes } = indexOntologies({
    artifact: await readJSON('thesaurus/artifacts.jsonld'),
    person: ontologyDocument, chess: await readJSON('thesaurus/chess.jsonld')
}, { fr: indexLexicon('fr', docs).values(), de: indexLexicon('de', german).values() }, readPersonRegister());

test('each chess concept is lexicalised by French and German nouns', () => {
    for (const [id, concept] of classes) {
        if (!id.startsWith('type:chess:')) continue;
        for (const lang of ['fr', 'de']) {
            assert.ok(concept.lexicalisations.some(l => l.lang === lang && l.pos === 'NOUN'), lang + ' ' + id);
        }
    }
});

test('the two archbishop classes have independent lexicalisations', () => {
    assert.deepEqual(classes.get('type:chess:archbishop').lexicalisations,
        [{ lang: 'fr', lemma: 'archevêque', pos: 'NOUN', sense: 's2' },
         { lang: 'de', lemma: 'Erzbischof', pos: 'NOUN', sense: 's1' }]);
    assert.deepEqual(concepts.archbishop.lexicalisations.map(l => l.sense), ['s1']);
});

test('class indexing rejects duplicate IDs, invalid parents and cycles', () => {
    const doc = structuredClone(ontologyDocument);
    const nodes = doc['@graph'];
    const bishop = nodes.find(node => node['@id'].endsWith('/bishop'));
    nodes.push(bishop);
    assert.throws(() => indexPersonClasses(doc, {}), /duplicate/);
    nodes.pop();
    bishop['rdfs:subClassOf'] = [{ '@id': '/id/concept/place/person' }];
    assert.throws(() => indexPersonClasses(doc, {}), /Invalid person class URI/);
    bishop['rdfs:subClassOf'] = [{ '@id': '/id/concept/person/archbishop' }];
    assert.throws(() => indexPersonClasses(doc, {}), /Circular/);
});

test('reverse links are derived without writing them to the class document', async () => {
    assert.deepEqual(ontologyDocument, await readJSON('thesaurus/persons.jsonld'));
    const persons = readPersonRegister();
    const office = 'type:person:archbishop-of-besancon';
    assert.ok(concepts.archbishop.children.includes(office));
    for (const key of ['c1', 'rohan-chabot']) {
        assert.deepEqual(persons[key].instanceOf, [office]);
        assert.ok(concepts['archbishop-of-besancon'].instances.includes('token:person:' + key));
        assert.ok(!concepts.archbishop.instances.includes('token:person:' + key));
    }
    assert.ok(concepts.bishop.children.includes('type:person:archbishop'));
    assert.ok(concepts.bishop.lexicalisations.some(link =>
        link.lang === 'fr' && link.lemma === 'évêque' && link.pos === 'NOUN' && link.sense === 's1'));
});

test('instances are direct, unique and removed when the register changes', () => {
    const types = { a: { parents: [] }, b: { parents: ['type:person:a'] } };
    const person = { instanceOf: ['type:person:b', 'type:person:b'] };
    syncOntologyLinks(types, {}, { example: person });
    assert.deepEqual(types.a.instances, []);
    assert.deepEqual(types.b.instances, ['token:person:example']);
    syncOntologyLinks(types, {}, { example: {} });
    assert.deepEqual(types.b.instances, []);
    person.instanceOf = ['token:person:b'];
    assert.throws(() => syncOntologyLinks(types, {}, { example: person }), /Unknown type/);
});

test('identical lexical references in different languages remain distinct', () => {
    const types = { guide: { parents: [] } };
    const entry = { lemma: 'guide', pos: 'NOUN', senses: [{ id: 'guide-1', concept: 'type:person:guide' }] };
    syncOntologyLinks(types, { fr: [entry], en: [entry] });
    assert.deepEqual(types.guide.lexicalisations, [
        { lang: 'fr', lemma: 'guide', pos: 'NOUN', sense: 'guide-1' },
        { lang: 'en', lemma: 'guide', pos: 'NOUN', sense: 'guide-1' }
    ]);
});

test('sync supports multiple parents and shared concepts, removing obsolete links', () => {
    const types = { a: { parents: [] }, b: { parents: ['type:person:a'] }, c: { parents: ['type:person:a', 'type:person:b'] } };
    const entries = [
        { lemma: 'x', pos: 'NOUN', senses: [{ id: 'x1', concept: 'type:person:c' }, { id: 'x2' }] },
        { lemma: 'y', pos: 'ADJ', senses: [{ id: 'y1', concept: 'type:person:c' }] }
    ];
    syncOntologyLinks(types, { fr: entries });
    assert.deepEqual(types.a.children, ['type:person:b', 'type:person:c']);
    assert.deepEqual(types.b.children, ['type:person:c']);
    assert.deepEqual(types.c.lexicalisations.map(link => link.sense), ['x1', 'y1']);

    types.c.parents = ['type:person:b'];
    syncOntologyLinks(types, {});
    assert.deepEqual(types.a.children, ['type:person:b']);
    assert.deepEqual(types.b.children, ['type:person:c']);
    assert.deepEqual(types.c.lexicalisations, []);
});

test('sync rejects unknown parents and sense targets', () => {
    assert.throws(() => syncOntologyLinks({ a: { parents: ['type:person:missing'] } }, {}), /Unknown parent/);
    assert.throws(() => syncOntologyLinks({}, { fr: [
        { lemma: 'x', pos: 'NOUN', senses: [{ id: 'x1', concept: 'type:person:missing' }] }
    ] }), /Unknown concept/);
});

test('every person type has a definition and all parent paths lead to person', () => {
    const checked = new Set();
    function visit(id, path = []) {
        if (checked.has(id)) return;
        assert.ok(Object.hasOwn(concepts, id), `Unknown person type: ${id}`);
        assert.ok(!path.includes(id), `Cycle: ${[...path, id].join(' → ')}`);
        const { label, definition, parents } = concepts[id];
        assert.ok(label?.trim() && definition?.trim(), id);
        assert.ok(Array.isArray(parents), id);
        assert.equal(parents.length === 0, id === 'person', id);
        for (const parent of parents) {
            assert.match(parent, /^type:person:[^:]+$/);
            visit(parent.slice('type:person:'.length), [...path, id]);
        }
        checked.add(id);
    }
    visit('person');
    for (const id of Object.keys(concepts)) visit(id);
});

test('French noun senses resolve to the corresponding person types', async () => {
    const nouns = (await readJSON('fr/lexicon/nouns.jsonld'))['@graph'];
    for (const [lemma, id] of Object.entries({
        archevêque: 'archbishop', évêque: 'bishop', prêtre: 'priest', clerc: 'cleric', personne: 'person',
        religieux: 'male-religious', religieuse: 'female-religious', catholique: 'church-member',
        moniale: 'nun', frère: 'male-sibling'
    })) {
        const sense = nouns.find(n => n.canonicalForm.writtenRep.fr === lemma).senses.find(s => s['@id'] === '/id/sense/fr/noun/' + lemma + '/s1');
        assert.equal(sense?.concept, `/id/concept/person/${id}`, lemma);
        assert.ok(Object.hasOwn(concepts, id), id);
    }
});

test('historical Latin clerical grades distinguish tonsure, minor orders and major orders', () => {
    for (const grade of ['tonsured-cleric-without-orders', 'cleric-in-minor-orders', 'cleric-in-major-orders']) {
        assert.deepEqual(concepts[grade].parents, ['type:person:cleric']);
        assert.ok(concepts.cleric.children.includes('type:person:' + grade));
    }
    for (const kind of ['subdeacon', 'deacon', 'priest']) {
        assert.deepEqual(concepts[kind].parents, ['type:person:cleric-in-major-orders']);
        assert.ok(concepts['cleric-in-major-orders'].children.includes('type:person:' + kind));
    }
});

test('the archbishop hierarchy reaches person through cleric in major orders', () => {
    let id = 'archbishop';
    for (const parent of ['bishop', 'priest', 'cleric-in-major-orders', 'cleric', 'church-member', 'person']) {
        assert.ok(concepts[id].parents.includes(`type:person:${parent}`), id);
        id = parent;
    }
});

test('ontology references require a person type, even when the local key matches', () => {
    for (const ref of ['bishop', 'token:person:bishop', 'type:place:bishop']) {
        const types = { bishop: { parents: [] } };
        assert.throws(() => syncOntologyLinks(types, { fr: [
            { lemma: 'évêque', pos: 'NOUN', senses: [{ id: 's1', concept: ref }] }
        ] }), /Unknown concept/);
        types.archbishop = { parents: [ref] };
        assert.throws(() => syncOntologyLinks(types, {}), /Unknown parent/);
    }
});

test('the reader resolves the archbishop path, French sense and registered individual', async () => {
    const persons = readPersonRegister();
    const ontology = { types: concepts, persons };
    const result = describePersonType(ontology, 'type:person:archbishop');
    assert.deepEqual(result.paths[0].map(type => type.label),
        ['person', 'member of the Catholic Church', 'cleric', 'cleric in major orders', 'priest', 'bishop', 'archbishop']);
    const office = describePersonType(ontology, 'type:person:archbishop-of-besancon');
    assert.deepEqual(office.parents.map(parent => parent.ref), [result.ref]);
    assert.ok(result.lexicalisations.some(link => link.lemma === 'archevêque'));
    const archbishop = office.instances.find(item => item.ref === 'token:person:c1');
    assert.equal(archbishop.person, persons['c1']);
    assert.equal(archbishop.person.type, 'fictional');
    assert.equal(archbishop.person.identification, undefined);
    const historical = office.instances.find(item => item.ref === 'token:person:rohan-chabot');
    assert.equal(historical.person.type, 'historical');
    assert.deepEqual(archbishop.person.relationships.fictionalCounterpartOf, [{ ref: historical.ref, certainty: 'probable' }]);
    assert.deepEqual(historical.person.inverseRelationships.historicalCounterpartOf, [{ ref: archbishop.ref, certainty: 'probable' }]);
    const bishop = describePersonType(ontology, 'type:person:bishop');
    assert.ok(bishop.children.some(child => child.ref === result.ref));
    assert.ok(bishop.lexicalisations.some(link => link.sense === 's1'));
});

test('People mode follows the registered type and excludes only the selected individual', async () => {
    const persons = readPersonRegister();
    const key = 'c1';
    const [reference] = persons[key].instanceOf;
    const result = describePersonType({ types: concepts, persons }, reference, key);
    assert.equal(result.label, 'archbishop of Besançon');
    assert.ok(result.instances.every(item => item.ref !== 'token:person:' + key));
    assert.ok(result.instances.some(item => item.person === persons['rohan-chabot']));
});

test('the reader follows each parent path and rejects cycles', () => {
    const root = { parents: [], children: [], instances: [] };
    const types = { a: root, b: root, c: { ...root, parents: ['type:person:a', 'type:person:b'] } };
    const view = () => describePersonType({ types, persons: {} }, 'type:person:c');
    assert.equal(view().paths.length, 2);
    types.c.parents.push('type:person:c');
    assert.throws(view, /Circular/);
});

test('supertypes include only immediate parents and stop at the root', () => {
    const ontology = { types: concepts, persons: {} };
    const archbishop = describePersonType(ontology, 'type:person:archbishop');
    assert.deepEqual(archbishop.parents.map(parent => parent.ref), ['type:person:bishop']);
    assert.deepEqual(describePersonType(ontology, 'type:person:person').parents, []);
});

test('religious profession and clerical status have independent paths', () => {
    const ontology = { types: concepts, persons: {} };
    for (const [kind, parents] of Object.entries({
        'monastic-religious': ['religious'],
        'religious-in-solemn-vows': ['religious'],
        'religious-in-simple-vows': ['religious'],
        monk: ['male-religious', 'monastic-religious'],
        nun: ['female-religious', 'monastic-religious', 'religious-in-solemn-vows'],
        'religious-sister': ['female-religious', 'religious-in-simple-vows'],
        'religious-brother': ['male-religious', 'non-cleric'],
        'religious-priest': ['male-religious', 'priest'],
        'monastic-priest': ['monk', 'priest'],
        layperson: ['non-cleric', 'non-religious-member'],
        abbot: ['monk'], abbess: ['nun']
    })) {
        const ref = 'type:person:' + kind;
        const { paths } = describePersonType(ontology, ref);
        assert.deepEqual(concepts[kind].parents, parents.map(id => 'type:person:' + id), kind);
        if (['monk', 'nun', 'religious-sister', 'religious-brother', 'religious-priest'].includes(kind)) {
            assert.ok(!concepts.religious.children.includes(ref));
            assert.ok(paths.some(path => path.at(-3)?.ref === 'type:person:religious'));
        }
        for (const parent of parents) {
            assert.ok(paths.some(path => path.at(-2).ref === 'type:person:' + parent), kind);
            assert.ok(concepts[parent].children.includes(ref), parent);
        }
    }
    assert.deepEqual(concepts.religious.parents, ['type:person:church-member']);
    assert.deepEqual(concepts.abbot.parents, ['type:person:monk']);
});

test('clerics and religious retain their ecclesiastical and personal classifications', () => {
    for (const [kind, status, sex] of [
        ['cleric', 'church-member', 'male-person'],
        ['male-religious', 'religious', 'male-person'],
        ['female-religious', 'religious', 'female-person']
    ]) {
        assert.deepEqual(concepts[sex].parents, ['type:person:person']);
        assert.deepEqual(concepts[kind].parents, [status, sex].map(id => 'type:person:' + id));
        assert.ok(concepts[sex].children.includes('type:person:' + kind));
    }
    const { paths } = describePersonType({ types: concepts, persons: {} }, 'type:person:archbishop');
    assert.ok(paths.some(path => path.some(type => type.ref === 'type:person:male-person')));
});

test('kinship senses have religious subsenses with independent concept hierarchies', async () => {
    const nouns = (await readJSON('fr/lexicon/nouns.jsonld'))['@graph'];
    assert.deepEqual(concepts.sibling.parents, ['type:person:person']);
    for (const [lemma, sex, role, rootId, childId] of [
        ['sœur', 'female', 'sister', 's2', 's1'],
        ['frère', 'male', 'brother', 's1', 's2']
    ]) {
        const prefix = '/id/sense/fr/noun/' + lemma + '/';
        const [root] = nouns.find(w => w['@id'] === '/id/lexeme/fr/noun/' + lemma).senses;
        const [child] = root.subsenses;
        assert.equal(root['@id'], prefix + rootId);
        assert.equal(child['@id'], prefix + childId);
        assert.equal(root.concept, '/id/concept/person/' + sex + '-sibling');
        assert.equal(child.concept, '/id/concept/person/religious-' + role);
        assert.deepEqual(concepts[sex + '-sibling'].parents, ['type:person:sibling', 'type:person:' + sex + '-person']);
        assert.ok(!concepts['religious-' + role].parents.includes('type:person:' + sex + '-sibling'));
    }
});
