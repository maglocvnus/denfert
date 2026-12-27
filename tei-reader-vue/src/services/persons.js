const TEI_NS = 'http://www.tei-c.org/ns/1.0';

const PERSON_PREFIX = 'token:person:';

export async function loadPersons() {
    const response = await fetch('/entities/persons.json');
    if (!response.ok) throw new Error('Could not load the person register.');
    return response.json();
}

export function indexPersonMentions(chapters) {
    const mentions = new WeakMap();
    for (const { element } of chapters) {
        const groups = new Map();
        for (const word of element.getElementsByTagNameNS(TEI_NS, 'w')) {
            const reference = word.getAttribute('corresp');
            if (!reference?.startsWith(PERSON_PREFIX)) continue;
            const key = reference.slice(PERSON_PREFIX.length);
            if (!key || word.closest('head, note')) continue;
            // All mentions in this chapter share one selection identity.
            if (!groups.has(key)) groups.set(key, { key, first: word });
            mentions.set(word, groups.get(key));
        }
    }
    return mentions;
}

export async function loadRelationshipTypes() {
    const response = await fetch('/ontology/relationships.json');
    if (!response.ok) throw new Error('Could not load relationship types.');
    return response.json();
}

export function relatedPeople(person, persons, types, category) {
    const results = [];
    for (const group of [person.relationships, person.inverseRelationships]) {
        for (const [kind, links] of Object.entries(group ?? {})) {
            const type = types[kind];
            if (type?.category !== category) continue;
            for (const link of links) {
                const key = link.ref.slice(PERSON_PREFIX.length);
                const relative = persons[key];
                const label = type.relative?.[relative.gender] ?? type.relative?.default;
                results.push({ ...link, key, kind, name: relative.name, label });
            }
        }
    }
    return results;
}
