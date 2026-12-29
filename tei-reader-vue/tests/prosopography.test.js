import { bibliographyBooks } from '../src/services/catalogue.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { historicalPeople } from '../src/services/prosopography.js';

test('sorts historical people by surname, ignoring French particles', () => {
    const entries = ['de Watteville', 'Proust', 'de Balzac', 'Flaubert'].map(familyName => ({
        '@type': 'Person', familyName
    }));
    const people = historicalPeople({ '@graph': [...entries, { '@type': 'Place' }] });
    assert.deepEqual(people.map(p => p.familyName), ['de Balzac', 'Flaubert', 'Proust', 'de Watteville']);
});

test('each biographical record has a unique URL identifier', async () => {
    const file = new URL('../public/prosopography/prosopography.jsonld', import.meta.url);
    const people = historicalPeople(JSON.parse(await readFile(file, 'utf8')));
    assert.ok(people.length);
    for (const person of people) assert.match(person.identifier, /^[a-z0-9-]+$/);
    assert.equal(new Set(people.map(p => p.identifier)).size, people.length);
});

test('each French catalogue work belongs to exactly one biography through its author ID', async () => {
    const { worksBy } = await import('../src/authors.js');
    const read = async path => JSON.parse(await readFile(new URL('../public/' + path, import.meta.url), 'utf8'));
    const people = historicalPeople(await read('prosopography/prosopography.jsonld'));
    const books = bibliographyBooks(
        await read('fr/bibliography/bibliography.jsonld'),
        people
    );
    const linked = people.flatMap(person => worksBy(books, { id: person.identifier }));
    assert.deepEqual(linked.map(book => book.id).sort(), books.map(book => book.id).sort());
});
