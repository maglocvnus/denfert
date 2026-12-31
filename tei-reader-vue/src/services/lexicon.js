// One index per language so component links can cross part-of-speech files.
export const lexiconFiles = ['nouns', 'verbs', 'adjectives', 'other', 'affixes'];
const tags = {
    noun: 'NOUN', adjective: 'ADJ', verb: 'VERB', adverb: 'ADV', pronoun: 'PRON',
    determiner: 'DET', preposition: 'ADP', conjunction: 'CCONJ', interjection: 'INTJ'
};

export function lexemeId(language, { lemma, pos }) {
    return `lexeme:${language}:${pos.toLowerCase()}:${lemma}`;
}

export function senseId(language, word, sense) {
    return lexemeId(language, word).replace(/^lexeme:/, 'sense:') + ':' + sense.id;
}

export function indexLexicon(language, documents) {
    const entries = new Map();
    const byUri = new Map();
    const seen = new Set();
    for (const doc of documents) {
        if (doc['@context'] !== '/contexts/lexicon.jsonld') throw new Error('Unexpected lexicon context');
        for (const node of doc['@graph']) {
            const uri = node['@id'];
            const lemma = node.canonicalForm?.writtenRep?.[language];
            const type = node['@type'];
            const pos = ['Prefix', 'Suffix', 'Affix'].includes(type) ? type.toUpperCase() : tags[node.pos];
            if (!lemma || !pos || node.canonicalForm['@type'] !== 'Form' ||
                uri !== `/id/lexeme/${language}/${pos.toLowerCase()}/${lemma}`) {
                throw new Error('Inconsistent lexeme ' + uri);
            }
            if (byUri.has(uri)) throw new Error('Duplicate lexeme ' + uri);
            const senses = (node.senses ?? []).map(sense => {
                const path = sense['@id'];
                const id = path.split('/').at(-1);
                if (!id || sense['@type'] !== 'LexicalSense' || seen.has(path) ||
                    path !== uri.replace('/lexeme/', '/sense/') + '/' + id) {
                    throw new Error('Invalid or duplicate sense ' + path);
                }
                seen.add(path);
                const concept = sense.concept?.replace(/^\/id\/concept\//, 'type:').replaceAll('/', ':');
                return { id, concept };
            });
            const entry = { lemma, pos, gender: node.gender, etymology: node.etymology,
                senses, components: [], componentOf: [] };
            byUri.set(uri, entry);
            entries.set(lexemeId(language, entry), entry);
        }
    }
    const ref = ({ lemma, pos }) => ({ lemma, pos });
    for (const doc of documents) {
        for (const node of doc['@graph']) {
            const entry = byUri.get(node['@id']);
            for (const uri of new Set(node.components)) {
                const part = byUri.get(uri);
                if (!part) throw new Error('Unknown component ' + uri + ' in ' + node['@id']);
                entry.components.push(ref(part));
                part.componentOf.push(ref(entry));
            }
        }
    }
    return entries;
}

const cache = new Map();
function getIndex(language) {
    if (!cache.has(language)) {
        const files = lexiconFiles.map(async name => {
            const path = '/' + language + '/lexicon/' + name + '.jsonld';
            const response = await fetch(path);
            if (!response.ok) throw new Error('Failed to load ' + path);
            return response.json();
        });
        cache.set(language, Promise.all(files).then(docs => indexLexicon(language, docs)).catch(error => {
            cache.delete(language);
            throw error;
        }));
    }
    return cache.get(language);
}

export async function lookupLemma(lemma, pos, language = 'fr') {
    if (!lemma || !pos) return null;
    return (await getIndex(language)).get(lexemeId(language, { lemma, pos })) ?? null;
}

export async function loadLexicon(language) {
    return [...(await getIndex(language)).values()];
}
