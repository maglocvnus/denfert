import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from "node:fs/promises";
import { describeWordFamily, describeWordMorphology } from '../src/utils/wordMorphology.js';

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

test('family links distinguish homographs and missing entries', async () => {
    const noun = { lemma: 'héritier', pos: 'NOUN' };
    const groups = await describeWordFamily({
        derivatives: [noun],
        compounds: [{ ...noun, pos: 'VERB' }]
    });
    assert.deepEqual(groups[0].words, [{ ...noun, label: 'masculine noun', available: true }]);
    assert.equal(groups[1].words[0].available, false);
});
