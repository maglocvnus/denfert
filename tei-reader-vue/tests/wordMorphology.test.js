import test from 'node:test';
import assert from 'node:assert/strict';
import { describeWordMorphology } from '../src/utils/wordMorphology.js';

for (const pos of ['NOUN', 'ADJ', 'VERB']) {
    test(pos + ' describes its immediate base', async () => {
        const base = { lemma: 'unir', pos: 'VERB' };
        const result = await describeWordMorphology({ pos, morphology: { type: 'derived', base } });
        assert.deepEqual(result.parts, [{ lemma: 'unir', label: 'verb' }]);
    });

    test(pos + ' preserves compound component order', async () => {
        const components = [{ lemma: 'grand', pos: 'ADJ' }, { lemma: 'faire', pos: 'VERB' }];
        const result = await describeWordMorphology({ pos, morphology: { type: 'compound', components } });
        assert.deepEqual(result.parts.map(part => part.lemma), ['grand', 'faire']);
    });

    test(pos + ' omits simple morphology', async () => {
        assert.equal(await describeWordMorphology({ pos, morphology: { type: 'simple' } }), null);
    });
}
