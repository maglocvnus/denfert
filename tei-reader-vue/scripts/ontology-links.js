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

// Resolve a gender-specific inverse using the person who will own that inverse.
function inverseOf(types, kind, person) {
    const inverse = types[kind]?.inverse;
    return typeof inverse === 'string' ? inverse : inverse?.[person.gender];
}

export function syncRelationships(persons, types) {
    const register = new Map();
    for (const [key, person] of Object.entries(persons)) {
        register.set('token:person:' + key, person);
        delete person.inverseRelationships;
    }
    const seen = new Set();
    for (const [source, person] of register) {
        for (const [kind, links] of Object.entries(person.relationships ?? {})) {
            if (!Object.hasOwn(types, kind) || !Array.isArray(links)) {
                throw new Error('Invalid relationship ' + kind + ' for ' + source);
            }
            const correspondence = types[kind].category === 'correspondence';
            if (correspondence && (kind !== 'fictionalCounterpartOf' || person.type !== 'fictional')) {
                throw new Error('Author correspondence on the fictional person: ' + source);
            }
            for (const link of links) {
                const target = register.get(link?.ref);
                if (!target || source === link.ref) {
                    throw new Error('Invalid relative for ' + source + ': ' + link?.ref);
                }
                if (correspondence && (target.type !== 'historical' ||
                    typeof link.certainty !== 'string' || !link.certainty.trim())) {
                    throw new Error('Expected a historical target and certainty for ' + source);
                }
                const inverse = inverseOf(types, kind, target);
                if (!inverse || inverseOf(types, inverse, person) !== kind) {
                    throw new Error('Invalid inverse for ' + source + ' ' + kind + ' ' + link.ref);
                }
                const assertion = JSON.stringify([source, kind, link.ref]);
                if (seen.has(assertion)) throw new Error('Duplicate relationship ' + assertion);
                seen.add(assertion);
                seen.add(JSON.stringify([link.ref, inverse, source]));
                target.inverseRelationships ??= {};
                target.inverseRelationships[inverse] ??= [];
                target.inverseRelationships[inverse].push({ ...link, ref: source });
            }
        }
    }
}
