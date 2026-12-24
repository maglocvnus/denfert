import test from 'node:test';
import assert from 'node:assert/strict';
import { describeWord } from '../src/utils/wordDescription.js';

const cases = [
    ['produisait', 'VERB', 'Tense=Imp', 'an imperfect tense verb'],
    ['salons', 'NOUN', 'Number=Plur|Gender=Masc', 'a plural common noun'],
    ['archevêque', 'NOUN', 'Number=Sing|Gender=Masc', 'a singular common noun'],
    ['dame', 'NOUN', 'Gender=Fem|Number=Sing', 'a singular common noun'],
    ['petites', 'ADJ', 'Number=Plur|Gender=Fem', 'a feminine plural adjective'],
    ['grand', 'ADJ', 'Gender=Masc|Number=Sing', 'a masculine singular adjective'],
    ['fût', 'VERB', 'Tense=Imp|Mood=Sub', 'an imperfect subjunctive verb'],
    ['serait', 'VERB', 'Mood=Cnd', 'a conditional verb'],
    ['sera', 'VERB', 'Tense=Fut', 'a future tense verb'],
    ['est', 'VERB', 'Tense=Pres', 'a present tense verb'],
    ['fut', 'VERB', 'Tense=Past', 'a past tense verb'],
    ['salons', 'NOUN', null, 'a common noun'],
    ['salon', 'NOUN', 'Gender=Masc', 'a common noun'],
    ['petit', 'ADJ', 'Number=Unknown', 'an adjective'],
    ['produisait', 'VERB', null, 'a verb']
];

for (const [text, pos, msd, expected] of cases) {
    test(`${text} is ${expected}`, () => {
        assert.equal(describeWord({ pos, msd }), expected);
    });
}
