// Only parents and sense.concept are authored. Rebuild both indexes on every sync.
export function syncOntologyLinks(concepts, lexicons) {
    const types = new Map();
    for (const [key, concept] of Object.entries(concepts)) {
        types.set(`type:person:${key}`, concept);
        concept.children = [];
        concept.lexicalisations = [];
    }

    for (const [id, { parents }] of types) {
        if (!Array.isArray(parents)) throw new Error(`Missing parents array for ${id}`);
        for (const parent of new Set(parents)) {
            if (!types.has(parent)) {
                throw new Error(`Unknown parent ${parent} for ${id}`);
            }
            types.get(parent).children.push(id);
        }
    }

    for (const [language, entries] of Object.entries(lexicons)) {
        const [lang] = Intl.getCanonicalLocales(language);
        addLexicalisations(types, lang, entries);
    }
}

function addLexicalisations(types, lang, entries) {
    for (const { lemma, pos, senses = [] } of entries) {
        for (const { id, concept } of senses) {
            if (concept === undefined) continue;
            if (!id) throw new Error(`Missing sense ID for ${lemma} (${pos})`);
            if (!types.has(concept)) {
                throw new Error(`Unknown concept ${concept} for sense ${id}`);
            }
            types.get(concept).lexicalisations.push({ lang, lemma, pos, sense: id });
        }
    }
}
