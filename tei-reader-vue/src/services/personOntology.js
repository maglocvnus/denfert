import { languages } from '../navigation.js';
import { loadLexicon } from './lexicon.js';
import { domains, indexOntologies } from './ontologyLinks.js';
import { loadPersons } from './persons.js';

let pending;

export function loadPersonOntology() {
    pending ??= Promise.all([
        Promise.all(Object.entries(domains).map(async ([domain, { file }]) => {
            const response = await fetch('/thesaurus/' + file);
            if (!response.ok) throw new Error(`Could not load the ${domain} ontology.`);
            return [domain, await response.json()];
        })),
        loadPersons(),
        Promise.all(languages.map(async ({ code }) => [code, await loadLexicon(code)]))
    ]).then(([documents, persons, lexicons]) => ({
        ...indexOntologies(Object.fromEntries(documents), Object.fromEntries(lexicons), persons), persons
    })).catch(error => {
        pending = null;
        throw error;
    });
    return pending;
}

export function describePersonType({ types, persons }, reference, personKey) {
    function resolve(ref) {
        const key = ref.startsWith('type:person:') && ref.slice('type:person:'.length);
        if (!key || !Object.hasOwn(types, key)) throw new Error('Unknown person type: ' + ref);
        return { ...types[key], ref };
    }

    function pathsTo(type, visited = []) {
        if (visited.includes(type.ref)) throw new Error('Circular person type hierarchy.');
        if (!type.parents.length) return [[type]];
        return type.parents.flatMap(parent =>
            pathsTo(resolve(parent), [...visited, type.ref]).map(path => [...path, type]));
    }

    const type = resolve(reference);
    const selectedPerson = personKey && `token:person:${personKey}`;
    return {
        ...type,
        parents: type.parents.map(resolve),
        paths: pathsTo(type),
        children: type.children.map(resolve),
        instances: type.instances.filter(ref => ref !== selectedPerson).map(ref => {
            const key = ref.slice('token:person:'.length);
            const person = ref.startsWith('token:person:') && Object.hasOwn(persons, key)
                ? persons[key] : null;
            return { ref, person };
        })
    };
}
