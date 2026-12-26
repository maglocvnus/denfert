import test from 'node:test';
import assert from 'node:assert/strict';
import { describeWordMorphology } from '../src/utils/wordMorphology.js';

for (const [pos, label] of Object.entries({ NOUN: 'noun', ADJ: 'adjective', VERB: 'verb' })) {
    test(pos + ' describes its immediate base', async () => {
        const base = { lemma: 'unir', pos: 'VERB' };
        const result = await describeWordMorphology({ pos, morphology: { type: 'derived', base } });
        assert.equal(result.phrase, `This ${label} is derived from`);
        assert.deepEqual(result.parts, [{ lemma: 'unir', label: 'verb' }]);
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
