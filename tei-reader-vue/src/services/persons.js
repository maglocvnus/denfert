import { languages } from '../navigation.js';
import { loadProsopography } from './prosopography.js';
import { buildPersonRegister } from './personRegister.js';

const TEI_NS = 'http://www.tei-c.org/ns/1.0';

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

export function indexPersonNames(element) {
    const names = new Map();
    const first = new Map();
    for (const node of element?.querySelectorAll('persName') ?? []) {
        if (node.namespaceURI !== TEI_NS || node.closest('head, note')) continue;
        const key = /^\/id\/character\/(c[1-9]\d*)$/.exec(node.getAttribute('ref'))?.[1];
        if (key && !first.has(key)) first.set(key, node);
        names.set(node, { key, first: first.get(key) });
    }
    return names;
}

export function indexPersonMentions(chapters) {
    const mentions = new Map();
    for (const { element } of chapters) {
        const groups = new Map();
        const expressions = Array.from(element.querySelectorAll('persName[ref], rs[type="person"], w[ref], w[corresp]'))
            .filter(node => node.namespaceURI === TEI_NS);
        const byId = new Map(expressions.map(node => [node.getAttribute('xml:id'), node]));
        for (const expression of expressions) {
            let target = expression;
            const visited = new Set();
            while (target && !visited.has(target) && target.hasAttribute('corresp')) {
                visited.add(target);
                target = byId.get(target.getAttribute('corresp').slice(1));
            }
            const key = /^\/id\/character\/(c[1-9]\d*)$/.exec(target?.getAttribute('ref'))?.[1];
            if (!key || expression.closest('head, note')) continue;
            // A pronoun can precede the first direct reference in the chapter.
            if (!groups.has(key)) groups.set(key, { key, first: expression, firstDirect: null, antecedents: new Map() });
            const group = groups.get(key);
            if (expression === target) group.firstDirect ??= expression;
            // Each direct expression anchors its own chain, even for the same character.
            group.antecedents.set(expression, target);
            mentions.set(expression, group);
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
                const key = link.ref.slice('token:person:'.length);
                const relative = persons[key];
                const label = type.relative?.[relative.gender] ?? type.relative?.default;
                results.push({ ...link, key, kind, name: relative.name, label });
            }
        }
    }
    return results;
}
