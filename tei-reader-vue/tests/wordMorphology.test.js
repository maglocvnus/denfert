import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from "node:fs/promises";
import { describeWordFamily, describeWordMorphology } from '../src/utils/wordMorphology.js';
import { loadLexicon, lookupLemma } from '../src/services/lexicon.js';

test.before(() => {
    test.mock.method(globalThis, 'fetch', async path =>
        new Response(await readFile(new URL('../public' + path, import.meta.url))));
});

test('every component resolves and links back exactly once across files', async () => {
    for (const word of await loadLexicon('fr')) {
        const description = await describeWordMorphology(word);
        if (!word.components.length) {
            assert.equal(description, null);
            continue;
        }
        assert.equal(description.parts.length, word.components.length);
        for (const part of description.parts) {
            assert.ok(part.available);
            const entry = await lookupLemma(part.lemma, part.pos);
            const [group] = await describeWordFamily(entry);
            assert.equal(group.title, 'Component of');
            const links = group.words.filter(w => w.lemma === word.lemma && w.pos === word.pos);
            assert.equal(links.length, 1);
            assert.ok(links[0].available);
        }
    }
});

test('prefix and noun components are independently navigable', async () => {
    const word = await lookupLemma('archevêque', 'NOUN');
    const { parts } = await describeWordMorphology(word);
    assert.deepEqual(parts.map(p => [p.lemma, p.label]), [['arche-', 'prefix'], ['évêque', 'masculine noun']]);
    assert.equal((await lookupLemma('arche-', 'PREFIX')).componentOf[0].lemma, 'archevêque');
});

test('family links distinguish homographs and missing entries', async () => {
    const noun = { lemma: 'héritier', pos: 'NOUN' };
    const [group] = await describeWordFamily({ componentOf: [noun, { ...noun, pos: 'VERB' }] });
    assert.deepEqual(group.words[0], { ...noun, label: 'masculine noun', available: true });
    assert.equal(group.words[1].available, false);
});
