import test from 'node:test';
import assert from 'node:assert/strict';
import { describeWord } from '../src/utils/wordDescription.js';

const adjectiveCases = [
    ['petites', 'petit', 'Number=Plur|Gender=Fem', 'the feminine plural form of the adjective petit'],
    ['Petit', 'petit', 'Gender=Masc|Number=Sing', 'a masculine singular adjective form'],
    ['considérable', 'considérable', null, 'an adjective'],
    ['petite', 'petit', 'Gender=Fem', 'the feminine form of the adjective petit'],
    ['petits', 'petit', 'Number=Plur', 'the plural form of the adjective petit'],
    ['petit', 'petit', 'Gender=Masc', 'a masculine adjective form'],
    ['petit', 'petit', 'Number=Sing', 'a singular adjective form'],
    ['petites', 'petit', null, 'a form of the adjective petit'],
    ['petit', 'petit', 'Number=Unknown', 'an adjective']
];

for (const [text, lemma, msd, expected] of adjectiveCases) {
    test(`${text} is ${expected}`, () => {
        const result = describeWord({ text, pos: 'ADJ', lemma, msd });
        assert.equal([result.phrase, result.lemma].filter(Boolean).join(' '), expected);
    });
}

const nounCases = [
    ['salon', 'Number=Plur|Gender=Fem', 'masculine', 'the plural form of the masculine common noun', 'salon'],
    ['dame', 'Number=Plur', 'feminine', 'the plural form of the feminine common noun', 'dame'],
    ['salon', 'Gender=Masc|Number=Plur', null, 'the plural form of the common noun', 'salon'],
    ['archevêque', 'Number=Sing', 'masculine', 'a masculine common noun'],
    ['dame', null, 'feminine', 'a feminine common noun'],
    ['salon', null, 'masculine', 'a masculine common noun'],
    ['salon', 'Gender=Masc', null, 'a common noun'],
    [null, 'Number=Plur', null, 'a plural common noun']
];

for (const [lemma, msd, gender, phrase, displayedLemma] of nounCases) {
    test(`${lemma} (${msd}, ${gender}) gives ${phrase}`, () => {
        const entry = gender ? { gender } : null;
        const result = describeWord({ text: lemma || 'salons', pos: 'NOUN', lemma, msd }, entry);
        assert.equal(result.phrase, phrase);
        assert.equal(result.lemma, displayedLemma);
    });
}

const verbCases = [
    ['Produisait', 'produire', 'Tense=Imp', 'produisait is an imperfect tense form of the verb produire'],
    ['produit', 'produire', null, 'produit is a form of the verb produire'],
    ['produire', 'produire', null, 'produire is a verb'],
    ['Être', 'être', null, 'être is a verb'],
    ['fût', 'être', 'Tense=Imp|Mood=Sub', 'fût is an imperfect tense form of the verb être'],
    ['serait', 'être', 'Mood=Cnd', 'serait is a form of the verb être'],
    ['sera', 'être', 'Tense=Fut', 'sera is a future tense form of the verb être'],
    ['Est', 'être', 'Tense=Pres', 'est is a present tense form of the verb être'],
    ['fut', 'être', 'Tense=Past', 'fut is a past tense form of the verb être'],
    ['Produit', null, null, 'produit is a verb']
];

for (const [text, lemma, msd, expected] of verbCases) {
    test(expected, () => {
        const result = describeWord({ text, pos: 'VERB', lemma, msd });
        assert.equal([result.text, 'is', result.phrase, result.lemma].filter(Boolean).join(' '), expected);
    });
}

test('capitalised nouns and adjectives start in lowercase', () => {
    assert.equal(describeWord({ text: 'Salons', pos: 'NOUN' }).text, 'salons');
    assert.equal(describeWord({ text: 'Grand', pos: 'ADJ' }).text, 'grand');
});
