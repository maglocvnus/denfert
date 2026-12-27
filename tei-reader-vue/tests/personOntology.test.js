import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

async function readJSON(path) {
    return JSON.parse(await readFile(new URL('../public/' + path, import.meta.url), 'utf8'));
}

const concepts = await readJSON('ontology/persons.json');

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
        for (const parent of parents) visit(parent, [...path, id]);
        checked.add(id);
    }
    visit('person');
    for (const id of Object.keys(concepts)) visit(id);
});

test('French noun senses resolve to the corresponding person types', async () => {
    const nouns = await readJSON('lexicon/nouns.json');
    for (const [lemma, id] of Object.entries({
        archevêque: 'archbishop', évêque: 'bishop', prêtre: 'priest', clerc: 'cleric', personne: 'person'
    })) {
        const sense = nouns[lemma].senses.find(s => s.id === `${lemma}-${id}`);
        assert.equal(sense?.concept, id, lemma);
        assert.ok(Object.hasOwn(concepts, id), id);
    }
});

test('the archbishop hierarchy reaches person through bishop, priest and cleric', () => {
    let id = 'archbishop';
    for (const parent of ['bishop', 'priest', 'cleric', 'person']) {
        assert.ok(concepts[id].parents.includes(parent), id);
        id = parent;
    }
});
