const lexiconFiles = {
    VERB: 'verbs.json',
    NOUN: 'nouns.json',
    ADJ: 'adjectives.json'
};

const cache = new Map();

function getLexiconFile(pos) {
    return lexiconFiles[pos] || 'other.json';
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

export async function lookupLemma(lemma, pos, language = 'fr') {

    if (!lemma || !pos) return null;

    const file = '/' + language + '/lexicon/' + getLexiconFile(pos);

    const lexicon = await loadLexiconFile(file);

    const key = file.endsWith('other.json')
        ? `${lemma}|${pos}`
        : lemma;

    return lexicon[key] || null;
}

export async function loadLexicon(language) {
    const files = [...Object.values(lexiconFiles), 'other.json'];
    const dictionaries = await Promise.all(files.map(file =>
        loadLexiconFile('/' + language + '/lexicon/' + file)));
    return dictionaries.flatMap(dictionary => Object.values(dictionary));
}

export function lexemeId(language, { lemma, pos }) {
    return `lexeme:${language}:${pos.toLowerCase()}:${lemma}`;
}

export function senseId(language, word, sense) {
    return lexemeId(language, word).replace(/^lexeme:/, 'sense:') + ':' + sense.id;
}
