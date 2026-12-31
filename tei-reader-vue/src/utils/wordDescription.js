const numbers = { Sing: 'singular', Plur: 'plural' };
const genders = { Masc: 'masculine', Fem: 'feminine' };
const tenses = { Imp: 'imperfect', Pres: 'present', Past: 'past', Fut: 'future' };

function withArticle(phrase) {
    return `${/^[aeiou]/i.test(phrase) ? 'an' : 'a'} ${phrase}`;
}

export function describeWord({ text, pos, msd, lemma }, entry) {
    const form = text.toLocaleLowerCase('fr');
    return { text: form, ...describeGrammar(form, pos, msd, lemma, entry) };
}

function describeGrammar(form, pos, msd, lemma, entry) {
    const features = Object.fromEntries(
        (msd || '').split('|').map(pair => pair.trim().split('='))
    );
    if (pos === 'NOUN') {
        const noun = entry?.gender ? `${entry.gender} common noun` : 'common noun';
        if (features.Number === 'Plur') {
            return lemma
                ? { phrase: `the plural form of the ${noun}`, lemma }
                : { phrase: `a plural ${noun}` };
        }
        return { phrase: `a ${noun}` };
    }

    if (pos === 'VERB') {
        const tense = tenses[features.Tense];
        if (tense && lemma) {
            return { phrase: withArticle(`${tense} tense form of the verb`), lemma };
        }
        if (lemma && form !== lemma.toLocaleLowerCase('fr')) {
            return { phrase: 'a form of the verb', lemma };
        }
        return { phrase: tense ? withArticle(`${tense} tense verb`) : 'a verb' };
    }

    if (pos === 'ADJ') {
        const attributes = [genders[features.Gender], numbers[features.Number]]
            .filter(Boolean).join(' ');
        if (lemma && form !== lemma.toLocaleLowerCase('fr')) {
            const phrase = attributes
                ? `the ${attributes} form of the adjective`
                : 'a form of the adjective';
            return { phrase, lemma };
        }
        return { phrase: attributes ? `a ${attributes} adjective form` : 'an adjective' };
    }
    if (pos === 'PREFIX') return { phrase: 'a prefix' };
    if (pos === 'SUFFIX') return { phrase: 'a suffix' };
    return { phrase: 'a word' };
}
