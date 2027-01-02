// One index per language so component links can cross part-of-speech files.
export const lexiconFiles = ['nouns', 'verbs', 'adjectives', 'other', 'affixes'];
const tags = {
    noun: 'NOUN', adjective: 'ADJ', verb: 'VERB', adverb: 'ADV', pronoun: 'PRON',
    determiner: 'DET', preposition: 'ADP', conjunction: 'CCONJ', interjection: 'INTJ'
};

export function lexemeId(language, { lemma, pos, lexemeKey = lemma }) {
    return `lexeme:${language}:${pos.toLowerCase()}:${lexemeKey}`;
}

export function senseId(language, word, sense) {
    return lexemeId(language, word).replace(/^lexeme:/, 'sense:') + ':' + sense.id;
}

// Keep the written form unchanged when a homonym needs its own URI.
export function matchesLemma(key, lemma) {
    return key === lemma || (key.startsWith(lemma + '-') && /^[1-9]\d*$/.test(key.slice(lemma.length + 1)));
}

// A preorder index keeps all senses searchable while preserving the immediate parent.
function* senseTree(senses = [], parentId) {
    if (!Array.isArray(senses)) throw new Error('Expected an array of lexical senses');
    for (const sense of senses) {
        yield { sense, parentId };
        yield* senseTree(sense.subsenses, sense['@id'].split('/').at(-1));
    }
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
            const lexemeKey = uri.split('/').at(-1).replaceAll('%20', ' ');
            if (!lemma || !pos || !matchesLemma(lexemeKey, lemma) || node.canonicalForm['@type'] !== 'Form' ||
                uri !== `/id/lexeme/${language}/${pos.toLowerCase()}/${lexemeKey.replaceAll(' ', '%20')}`) {
                throw new Error('Inconsistent lexeme ' + uri);
            }
            if (byUri.has(uri)) throw new Error('Duplicate lexeme ' + uri);
            const senses = Array.from(senseTree(node.senses), ({ sense, parentId }) => {
                const path = sense?.['@id'] ?? '';
                const id = path.split('/').at(-1);
                if (!/^s[1-9]\d*$/.test(id) || sense['@type'] !== 'LexicalSense' || seen.has(path) ||
                    path !== uri.replace('/lexeme/', '/sense/') + '/' + id) {
                    throw new Error('Invalid or duplicate sense ' + path);
                }
                seen.add(path);
                const concept = sense.concept?.replace(/^\/id\/concept\//, 'type:').replaceAll('/', ':');
                if (sense.legacyId) {
                    const alias = uri.replace('/lexeme/', '/sense/') + '/' + sense.legacyId;
                    if (seen.has(alias) || /^s[1-9]\d*$/.test(sense.legacyId)) {
                        throw new Error('Invalid or duplicate sense alias ' + alias);
                    }
                    seen.add(alias);
                }
                return { id, parentId, concept, legacyId: sense.legacyId, shortLabel: sense.shortLabel, gloss: sense.gloss, usageNote: sense.usageNote };
            });
            const entry = { lemma, pos, gender: node.gender, etymology: node.etymology,
                senses, components: [], componentOf: [] };
            if (lexemeKey !== lemma) entry.lexemeKey = lexemeKey;
            byUri.set(uri, entry);
            entries.set(lexemeId(language, entry), entry);
        }
    }
    const ref = ({ lemma, pos, lexemeKey }) => lexemeKey ? { lemma, pos, lexemeKey } : { lemma, pos };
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
