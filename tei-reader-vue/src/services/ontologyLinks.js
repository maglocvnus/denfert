export const domains = {
    person: { file: 'persons.jsonld', root: 'person' },
    artifact: { file: 'artifacts.jsonld', root: 'artifact' },
    chess: { file: 'chess.jsonld', root: 'piece' }
};

function indexClasses(document, domain) {
    const prefix = '/id/concept/' + domain + '/';
    const root = domains[domain].root;
    function classKey(id) {
        const key = typeof id === 'string' && id.startsWith(prefix) && id.slice(prefix.length);
        if (!key || /[:/?#]/.test(key)) throw new Error(`Invalid ${domain} class URI: ${id}`);
        return key;
    }
    if (document['@context'] !== '/contexts/lexicon.jsonld' || !Array.isArray(document['@graph'])) {
        throw new Error(`Invalid ${domain} ontology document.`);
    }
    const types = Object.create(null);
    for (const node of document['@graph']) {
        const key = classKey(node['@id']);
        if (node['@type'] !== 'owl:Class' || Object.hasOwn(types, key)) {
            throw new Error(`Invalid or duplicate ${domain} class: ` + key);
        }
        const label = node['skos:prefLabel']?.['@value'];
        const definition = node['skos:definition']?.['@value'];
        if (!label?.trim() || !definition?.trim()) throw new Error('Missing label or definition: ' + key);
        // A domain root can itself be a subclass in another registered domain.
        const parents = [].concat(node['rdfs:subClassOf'] ?? []).map(parent => {
            const uri = parent['@id'];
            const external = /^\/id\/concept\/([^/]+)\/([^/:?#]+)$/.exec(uri);
            if (key === root && external && Object.hasOwn(domains, external[1])) {
                return `type:${external[1]}:${external[2]}`;
            }
            return `type:${domain}:` + classKey(uri);
        });
        if ((key === root) === parents.some(id => id.startsWith(`type:${domain}:`))) throw new Error('Invalid root or missing parent: ' + key);
        types[key] = { label, definition, parents };
    }
    if (!types[root]) throw new Error(`Missing ${domain} root.`);
    return types;
}

// Use fully qualified keys for shared links. Person-specific views keep local keys.
export function indexOntologies(documents, lexicons, persons) {
    const classes = new Map();
    const types = {};
    for (const [domain, document] of Object.entries(documents)) {
        types[domain] = indexClasses(document, domain);
        for (const [key, concept] of Object.entries(types[domain])) {
            classes.set(`type:${domain}:${key}`, concept);
        }
    }
    const checked = new Set();
    function visit(key, path = []) {
        if (checked.has(key)) return;
        if (!classes.has(key)) throw new Error('Unknown parent ' + key);
        if (path.includes(key)) throw new Error('Circular type hierarchy: ' + key);
        for (const parent of classes.get(key).parents) visit(parent, [...path, key]);
        checked.add(key);
    }
    for (const key of classes.keys()) visit(key);
    populateLinks(classes, lexicons, persons);
    return { types: types.person, classes };
}

export function indexPersonClasses(document, lexicons, persons) {
    return indexOntologies({ person: document }, lexicons, persons).types;
}

export function syncOntologyLinks(concepts, lexicons, persons) {
    const types = new Map(Object.entries(concepts).map(([key, concept]) => ['type:person:' + key, concept]));
    populateLinks(types, lexicons, persons);
}

function populateLinks(types, lexicons, persons = {}) {
    for (const concept of types.values()) {
        concept.children = [];
        concept.lexicalisations = [];
        concept.instances = [];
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

    for (const [key, { instanceOf = [] }] of Object.entries(persons)) {
        const token = `token:person:${key}`;
        if (!Array.isArray(instanceOf)) throw new Error(`Expected instanceOf array for ${token}`);
        for (const type of new Set(instanceOf)) {
            if (!type.startsWith('type:person:') || !types.has(type)) throw new Error(`Unknown type ${type} for ${token}`);
            types.get(type).instances.push(token);
        }
    }
}

function addLexicalisations(types, lang, entries) {
    for (const { lemma, pos, lexemeKey, senses = [] } of entries) {
        for (const { id, concept } of senses) {
            if (concept === undefined) continue;
            if (!id) throw new Error(`Missing sense ID for ${lemma} (${pos})`);
            if (!types.has(concept)) {
                throw new Error(`Unknown concept ${concept} for sense ${id}`);
            }
            const link = { lang, lemma, pos, sense: id };
            if (lexemeKey) link.lexemeKey = lexemeKey;
            types.get(concept).lexicalisations.push(link);
        }
    }
}
