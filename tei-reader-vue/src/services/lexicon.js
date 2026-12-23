const lexiconFiles = {
    VERB: '/lexicon/verbs.json',
    NOUN: '/lexicon/nouns.json',
    ADJ: '/lexicon/adjectives.json'
};

const cache = new Map();

function getLexiconFile(pos) {
    return lexiconFiles[pos] || '/lexicon/other.json';
}

async function loadLexiconFile(file) {
    if (!cache.has(file)) {
        const promise = fetch(file)
            .then(response => {
                if (!response.ok) {
                    throw new Error(
                        `Failed to load ${file}: ${response.status}`
                    );
                }
                return response.json();
            })
            .catch(error => {
                cache.delete(file);
                throw error;
            });
        cache.set(file, promise);
    }
    return cache.get(file);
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
