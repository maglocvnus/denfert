import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from "node:fs/promises";
import { describeWordFamily, describeWordMorphology } from '../src/utils/wordMorphology.js';
import { lookupLemma } from '../src/services/lexicon.js';

test.before(() => {
    test.mock.method(globalThis, 'fetch', async path =>
        new Response(await readFile(new URL('../public' + path, import.meta.url))));
});

for (const [pos, label] of Object.entries({ NOUN: 'noun', ADJ: 'adjective', VERB: 'verb' })) {
    test(pos + ' describes its immediate base', async () => {
        const base = { lemma: 'hériter', pos: 'VERB' };
        const result = await describeWordMorphology({ pos, morphology: { type: 'derived', base } });
        assert.equal(result.phrase, `This ${label} is derived from`);
        assert.deepEqual(result.parts, [{ lemma: 'hériter', pos: 'VERB', label: 'verb', available: true }]);
    });

    test(pos + ' preserves compound component order', async () => {
        const components = [{ lemma: 'grand', pos: 'ADJ' }, { lemma: 'faire', pos: 'VERB' }];
        const result = await describeWordMorphology({ pos, morphology: { type: 'compound', components } });
        assert.equal(result.phrase, `This ${label} is composed of`);
        assert.deepEqual(result.parts.map(part => part.lemma), ['grand', 'faire']);
    });

    test(pos + ' describes a compound with one recorded component', async () => {
        const components = [{ lemma: 'grand', pos: 'ADJ' }];
        const result = await describeWordMorphology({ pos, morphology: { type: 'compound', components } });
        assert.equal(result.phrase, `This ${label} is a compound containing`);
    });

    test(pos + ' omits simple morphology', async () => {
        assert.equal(await describeWordMorphology({ pos, morphology: { type: 'simple' } }), null);
    });
}

for (const [pos, file] of Object.entries({ NOUN: 'nouns', ADJ: 'adjectives', VERB: 'verbs' })) {
    test(pos + ' entries have morphology and their bases or components link back', async () => {
        const entries = JSON.parse(await readFile(new URL(`../public/fr/lexicon/${file}.json`, import.meta.url)));
        for (const [lemma, word] of Object.entries(entries)) {
            assert.equal(word.pos, pos, lemma);
            assert.equal(word.lemma, lemma);
            const type = word.morphology?.type;
            assert.ok(['simple', 'derived', 'compound'].includes(type), lemma);
            if (type === 'simple') continue;

            const description = await describeWordMorphology(word);
            assert.ok(description?.parts.length, lemma);
            const title = type === 'derived' ? 'Derivatives of this word are:' : 'Compounds of this word are:';
            for (const part of description.parts) {
                const context = `${lemma} → ${part.lemma} (${part.pos})`;
                assert.ok(part.available, context);
                const entry = await lookupLemma(part.lemma, part.pos);
                const groups = await describeWordFamily(entry);
                const group = groups.find(g => g.title === title);
                const links = group?.words.filter(w => w.lemma === lemma && w.pos === pos);
                assert.equal(links?.length, 1, context);
                assert.ok(links[0].available, context);
            }
        }
    });
}

test('family links distinguish homographs and missing entries', async () => {
    const noun = { lemma: 'héritier', pos: 'NOUN' };
    const groups = await describeWordFamily({
        derivatives: [noun],
        compounds: [{ ...noun, pos: 'VERB' }]
    });
    assert.deepEqual(groups[0].words, [{ ...noun, label: 'masculine noun', available: true }]);
    assert.equal(groups[1].words[0].available, false);
});
