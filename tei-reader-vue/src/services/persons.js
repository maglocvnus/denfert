import { languages } from '../navigation.js';
import { loadProsopography } from './prosopography.js';
import { buildPersonRegister } from './personRegister.js';

const TEI_NS = 'http://www.tei-c.org/ns/1.0';

const PERSON_PREFIX = 'token:person:';

const characterGraphs = new Map();
export function loadCharacters({ code }) {
    if (!characterGraphs.has(code)) {
        characterGraphs.set(code, fetchCharacters(code).catch(error => {
            characterGraphs.delete(code);
            throw error;
        }));
    }
    return characterGraphs.get(code);
}

async function fetchCharacters(code) {
    const response = await fetch('/' + code + '/bibliography/characters.jsonld');
    if (!response.ok) throw new Error('Could not load characters for ' + code);
    return (await response.json())['@graph'];
}

let register;
export function loadPersons() {
    register ??= Promise.all([
        Promise.all(languages.map(loadCharacters)), loadProsopography(), loadRelationshipTypes()
    ]).then(([graphs, people, types]) => buildPersonRegister(graphs, people, types))
        .catch(error => {
            register = undefined;
            throw error;
        });
    return register;
}

export function indexPersonMentions(chapters) {
    const mentions = new Map();
    for (const { element } of chapters) {
        const groups = new Map();
        for (const expression of element.getElementsByTagNameNS(TEI_NS, 'rs')) {
            if (expression.getAttribute('type') !== 'person') continue;
            const reference = expression.getAttribute('corresp');
            if (!reference?.startsWith(PERSON_PREFIX)) continue;
            const key = reference.slice(PERSON_PREFIX.length);
            if (!key || expression.closest('head, note')) continue;
            // Group by person for the first-mention marker, keeping each expression as its own map key.
            if (!groups.has(key)) groups.set(key, { key, first: expression });
            mentions.set(expression, groups.get(key));
        }
    }
    return mentions;
}

let relationships;
export function loadRelationshipTypes() {
    relationships ??= fetchRelationshipTypes().catch(error => {
        relationships = undefined;
        throw error;
    });
    return relationships;
}

async function fetchRelationshipTypes() {
    const response = await fetch('/thesaurus/relationships.json');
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
