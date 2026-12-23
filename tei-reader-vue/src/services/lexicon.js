const lexiconFiles = {
    VERB: '/lexicon/verbs.json',
    NOUN: '/lexicon/nouns.json',
    ADJ: '/lexicon/adjectives.json'
};

const cache = {};

function getLexiconFile(pos) {
    return lexiconFiles[pos] || '/lexicon/other.json';
}

async function loadLexiconFile(file) {

    if (cache[file]) {
        return cache[file];
    }

    const response = await fetch(file);

    if (!response.ok) {
        throw new Error(
            `Failed to load ${file}: ${response.status}`
        );
    }

    const data = await response.json();

    cache[file] = data;

    return data;
}

export async function lookupLemma(lemma, pos) {

    if (!lemma || !pos) return null;

    const file = getLexiconFile(pos);

    const lexicon = await loadLexiconFile(file);

    const key = file.endsWith('other.json')
        ? `${lemma}|${pos}`
        : lemma;

    return lexicon[key] || null;
}
