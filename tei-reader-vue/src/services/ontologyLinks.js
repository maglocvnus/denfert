const prefix = '/id/concept/person/';

function classKey(id) {
    const key = typeof id === 'string' && id.startsWith(prefix) && id.slice(prefix.length);
    if (!key || /[:/?#]/.test(key)) throw new Error('Invalid person class URI: ' + id);
    return key;
}

// Read the compact JSON-LD profile shared by the browser and offline validator.
export function indexPersonClasses(document, lexicons, persons) {
    if (document['@context'] !== '/contexts/lexicon.jsonld' || !Array.isArray(document['@graph'])) {
        throw new Error('Invalid person ontology document.');
    }
    const types = Object.create(null);
    for (const node of document['@graph']) {
        const key = classKey(node['@id']);
        if (node['@type'] !== 'owl:Class' || Object.hasOwn(types, key)) {
            throw new Error('Invalid or duplicate person class: ' + key);
        }
        const label = node['skos:prefLabel']?.['@value'];
        const definition = node['skos:definition']?.['@value'];
        if (!label?.trim() || !definition?.trim()) throw new Error('Missing label or definition: ' + key);
        const parents = [].concat(node['rdfs:subClassOf'] ?? []).map(parent =>
            'type:person:' + classKey(parent['@id']));
        if ((key === 'person') !== (parents.length === 0)) throw new Error('Invalid root or missing parent: ' + key);
        types[key] = { label, definition, parents };
    }
    if (!types.person) throw new Error('Missing person root.');
    syncOntologyLinks(types, lexicons, persons);
    const checked = new Set();
    function visit(key, path = []) {
        if (checked.has(key)) return;
        if (path.includes(key)) throw new Error('Circular person type hierarchy: ' + key);
        for (const parent of types[key].parents) visit(parent.slice('type:person:'.length), [...path, key]);
        checked.add(key);
    }
    for (const key of Object.keys(types)) visit(key);
    return types;
}

// Rebuild reverse links from parents, sense.concept and person.instanceOf.
export function syncOntologyLinks(concepts, lexicons, persons = {}) {
    const types = new Map();
    for (const [key, concept] of Object.entries(concepts)) {
        types.set(`type:person:${key}`, concept);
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
            if (!types.has(type)) throw new Error(`Unknown type ${type} for ${token}`);
            types.get(type).instances.push(token);
        }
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
