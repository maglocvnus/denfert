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

const list = value => value == null ? [] : [].concat(value);

const kinshipRoles = {
    'great-uncle': 'greatUncleOf', 'great-aunt': 'greatAuntOf',
    'great-nephew': 'greatNephewOf', 'great-niece': 'greatNieceOf',
    grandparent: 'grandparentOf', grandchild: 'grandchildOf'
};

function describe(node, type) {
    const person = { name: node.name, type, gender: node.gender?.toLowerCase() };
    if (node.slug) person.slug = node.slug;
    if (node.birthDate) person.birth = Number(node.birthDate.slice(0, 4));
    if (node.deathDate) person.death = Number(node.deathDate.slice(0, 4));
    if (type === 'fictional' && node.alternateName) person.alternativeNames = list(node.alternateName);
    const concepts = new Set();
    for (const role of list(node.hasOccupation)) {
        const occupation = role.hasOccupation ?? role;
        for (const category of list(occupation.occupationalCategory)) {
            if (category['@id']?.startsWith('type:person:')) concepts.add(category['@id']);
        }
    }
    if (concepts.size) person.instanceOf = [...concepts];
    const appearance = node['denfert:firstAppearance'];
    if (appearance) person.firstAppearance = {
        book: appearance['denfert:book'], division: appearance['denfert:division']
    };
    return person;
}

function addLink(person, kind, key, evidence = {}) {
    if (!key || !kind) throw new Error('Unresolved relationship for ' + person.name);
    person.relationships ??= {};
    person.relationships[kind] ??= [];
    person.relationships[kind].push({ ref: 'token:person:' + key, ...evidence });
}

// Resolve compact JSON-LD references locally, keeping the TEI keys used by the reader.
export function buildPersonRegister(characterGraphs, people, types) {
    const persons = {};
    const historical = new Map(people.map(person => [person['@id'], person.identifier]));
    function add(node, type) {
        const key = node.identifier;
        if (!key || key in persons) throw new Error('Missing or duplicate person identifier: ' + key);
        persons[key] = describe(node, type);
    }

    const keys = new Map(characterGraphs.flat().map(node => [node['@id'], node.identifier]));
    for (const graph of characterGraphs) {
        for (const node of graph) {
            add(node, 'fictional');
            const person = persons[node.identifier];
            for (const [property, kind] of Object.entries({ spouse: 'spouseOf', children: 'parentOf', parent: 'childOf', sibling: 'siblingOf' })) {
                for (const id of list(node[property])) addLink(person, kind, keys.get(id));
            }
            for (const role of list(node.relatedTo)) {
                // roleName describes the target, so the source has the inverse kinship.
                const targetKind = kinshipRoles[role.roleName];
                addLink(person, inverseOf(types, targetKind, person), keys.get(role.relatedTo['@id']));
            }
            for (const link of list(node['denfert:historicalCounterpart'])) {
                const evidence = { certainty: link['denfert:certainty'] };
                if (link['denfert:note']) evidence.note = link['denfert:note'];
                addLink(person, 'fictionalCounterpartOf', historical.get(link['denfert:person']['@id']), evidence);
            }
        }
    }
    for (const node of people) add(node, 'historical');
    syncRelationships(persons, types);
    return persons;
}
