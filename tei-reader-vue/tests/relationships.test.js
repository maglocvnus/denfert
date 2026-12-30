import { readPersonRegister } from '../scripts/read-person-register.js';
import { bibliographyBooks } from '../src/services/catalogue.js';
import { historicalPeople } from '../src/services/prosopography.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { syncRelationships } from '../src/services/personRegister.js';
import { relatedPeople } from '../src/services/persons.js';

const read = path => readFile(new URL('../public/' + path, import.meta.url), 'utf8');
const persons = readPersonRegister();
const types = JSON.parse(await read('thesaurus/relationships.json'));

test('published family links regenerate and display from each relative’s perspective', () => {
    const copy = structuredClone(persons);
    syncRelationships(copy, types);
    assert.deepEqual(copy, persons);
    const family = key => Object.fromEntries(relatedPeople(persons[key], persons, types, 'family')
        .map(({ label, key }) => [label, key]));
    const father = 'monsieur-de-watteville';
    const mother = 'baronne-de-watteville';
    const daughter = 'philomene-de-watteville';
    const uncle = 'fameux-watteville';
    assert.deepEqual(family(father), { Wife: mother, Daughter: daughter, 'Great-uncle': uncle });
    assert.deepEqual(family(mother), { Husband: father, Daughter: daughter });
    assert.deepEqual(family(daughter), { Father: father, Mother: mother });
    assert.deepEqual(family(uncle), { 'Great-nephew': father });
    assert.deepEqual(family('jean-de-watteville'), {});
});

test('the two narrative mentions refer to the fictional great-uncle', async () => {
    const xml = await read('fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml');
    const mentions = [...xml.matchAll(/<rs xml:id="m\d+" type="person" corresp="token:person:fameux-watteville">([\s\S]*?)<\/rs>/g)];
    const phrases = mentions.map(([, content]) => content.replace(/<[^>]+>/g, '').trim().replace(/\s+/g, ' '));
    assert.deepEqual(phrases, ['du fameux Watteville', 'son grand-oncle']);
    assert.doesNotMatch(xml, /corresp="token:person:jean-de-watteville"/);
    const [link] = persons['fameux-watteville'].relationships.fictionalCounterpartOf;
    assert.equal(link.ref, 'token:person:jean-de-watteville');
    assert.equal(link.certainty, 'probable');
    assert.deepEqual(persons['jean-de-watteville'].inverseRelationships.historicalCounterpartOf,
        [{ ...link, ref: 'token:person:fameux-watteville' }]);
});

test('inverse links preserve evidence and disappear when the assertion is removed', () => {
    const people = {
        a: { gender: 'male', relationships: { greatNephewOf: [{ ref: 'token:person:b', note: 'example' }] } },
        b: { gender: 'female' }
    };
    syncRelationships(people, types);
    assert.deepEqual(people.b.inverseRelationships.greatAuntOf, [{ ref: 'token:person:a', note: 'example' }]);
    delete people.a.relationships;
    syncRelationships(people, types);
    assert.equal(people.b.inverseRelationships, undefined);
});

test('reject invalid targets, unknown types and duplicate symmetric or inverse assertions', () => {
    const link = key => [{ ref: 'token:person:' + key }];
    const sync = (a, b) => syncRelationships({ a: { relationships: a }, b: { relationships: b } }, types);
    assert.throws(() => sync({ parentOf: link('a') }), /Invalid relative/);
    assert.throws(() => sync({ parentOf: link('missing') }), /Invalid relative/);
    assert.throws(() => sync({ unknown: link('b') }), /Invalid relationship/);
    assert.throws(() => sync({ spouseOf: link('b') }, { spouseOf: link('a') }), /Duplicate/);
    assert.throws(() => sync({ parentOf: link('b') }, { childOf: link('a') }), /Duplicate/);
});

test('correspondences preserve independent certainties and remove stale inverses', () => {
    const character = certainty => ({
        type: 'fictional',
        relationships: { fictionalCounterpartOf: [{ ref: 'token:person:h', certainty }] }
    });
    const people = { a: character('probable'), b: character('possible'), h: { type: 'historical' } };
    syncRelationships(people, types);
    assert.deepEqual(people.h.inverseRelationships.historicalCounterpartOf, [
        { ref: 'token:person:a', certainty: 'probable' },
        { ref: 'token:person:b', certainty: 'possible' }
    ]);
    delete people.a.relationships;
    people.b.relationships.fictionalCounterpartOf = [];
    syncRelationships(people, types);
    assert.equal(people.h.inverseRelationships, undefined);
});

test('correspondence requires fictional to historical direction, certainty and unique targets', () => {
    const link = { ref: 'token:person:h', certainty: 'probable' };
    const sync = (links, source = 'fictional', kind = 'fictionalCounterpartOf') =>
        syncRelationships({
            a: { type: source, relationships: { [kind]: links } },
            h: { type: 'historical' }, f: { type: 'fictional' }
        }, types);
    assert.throws(() => sync([link], 'historical'), /fictional person/);
    assert.throws(() => sync([link], 'fictional', 'historicalCounterpartOf'), /fictional person/);
    assert.throws(() => sync([{ ...link, ref: 'token:person:f' }]), /historical target/);
    assert.throws(() => sync([{ ref: link.ref }]), /certainty/);
    assert.throws(() => sync([link, link]), /Duplicate/);
});

test('People mode resolves both correspondence directions independently of family', () => {
    for (const [fictional, historical] of [
        ['archeveque-besancon', 'rohan-chabot'], ['fameux-watteville', 'jean-de-watteville']
    ]) {
        const links = key => relatedPeople(persons[key], persons, types, 'correspondence');
        assert.deepEqual(links(fictional).map(link => link.key), [historical]);
        assert.deepEqual(links(historical).map(link => link.key), [fictional]);
        assert.equal(links(fictional)[0].note, links(historical)[0].note);
    }
});

test('historical counterparts in the People panel have matching biography identifiers', async () => {
    const people = historicalPeople(JSON.parse(await read('prosopography/authors.jsonld')),
        JSON.parse(await read('prosopography/others.jsonld')));
    const ids = new Set(people.map(p => p.identifier));
    const links = Object.values(persons).filter(p => p.type === 'fictional')
        .flatMap(p => relatedPeople(p, persons, types, 'correspondence'));
    assert.ok(links.length);
    for (const link of links) {
        assert.equal(persons[link.key].type, 'historical');
        assert.ok(ids.has(link.key), link.key);
    }
});

test('each historical counterpart links to a registered character in a catalogued work', async () => {
    const books = bibliographyBooks(
        await read('fr/bibliography/bibliography.jsonld').then(JSON.parse),
        historicalPeople(JSON.parse(await read('prosopography/authors.jsonld')))
    );
    for (const person of Object.values(persons).filter(p => p.type === 'historical')) {
        for (const { key } of relatedPeople(person, persons, types, 'correspondence')) {
            const { book, division } = persons[key].firstAppearance;
            const work = books.find(entry => entry.id === book);
            assert.ok(Number.isInteger(division) && division > 0);
            let offset = division;
            let target = work;
            while (target.parts) {
                target = target.parts.find(({ divisions }) => {
                    if (offset <= divisions) return true;
                    offset -= divisions;
                    return false;
                });
            }
            const xml = await read('fr/bibliography/' + target.file);
            assert.ok(xml.includes('corresp="token:person:' + key + '"'));
        }
    }
});

test('browser and build resolve the same JSON-LD people and aliases', async t => {
    const { loadPersons } = await import('../src/services/persons.js');
    t.mock.method(globalThis, 'fetch', async path => new Response(await read(path.slice(1))));
    const loaded = await loadPersons();
    assert.deepEqual(loaded, persons);
    assert.ok(loaded['baronne-de-watteville'].alternativeNames.includes('Mademoiselle de Rupt'));
    assert.equal(loaded['rohan-chabot'].birth, 1788);
    assert.equal(loaded['jean-de-watteville'].death, 1702);
    assert.equal(loaded['fameux-watteville'].firstAppearance.division, 1);
    assert.match(loaded['fameux-watteville'].relationships.fictionalCounterpartOf[0].note, /1702/);
});
