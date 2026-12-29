import { readFileSync, writeFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { syncOntologyLinks, syncRelationships } from './ontology-links.js';

import { languages } from '../src/navigation.js';

const counts = { derivatives: 0, compounds: 0 };
function syncLanguage(code) {
    const directory = new URL('../public/' + code + '/lexicon/', import.meta.url);
    const files = ['nouns', 'verbs', 'adjectives', 'other'].map(name => {
        const path = new URL(name + '.json', directory);
        const source = readFileSync(path, 'utf8');
        return { path, source, entries: JSON.parse(source) };
    });

    function id({ lemma, pos }) {
        return JSON.stringify([lemma, pos]);
    }

    const index = new Map();
    for (const { entries } of files) {
        for (const entry of Object.values(entries)) {
            const key = id(entry);
            if (index.has(key)) throw new Error('Duplicate lexical entry ' + key);
            index.set(key, entry);
            delete entry.derivatives;
            delete entry.compounds;
        }
    }

    // Rebuild both reverse indexes from the explicit morphology references.
    function link(entry, reference, field) {
        const target = reference && index.get(id(reference));
        if (!target) throw new Error('Missing lexical reference for ' + id(entry) + ': ' + JSON.stringify(reference));
        target[field] ??= [];
        target[field].push({ lemma: entry.lemma, pos: entry.pos });
        counts[field]++;
    }

    for (const entry of index.values()) {
        const morphology = entry.morphology;
        if (morphology?.type === 'derived') {
            link(entry, morphology.base, 'derivatives');
        } else if (morphology?.type === 'compound') {
            const { components } = morphology;
            if (!Array.isArray(components) || !components.length) {
                throw new Error('Missing components for ' + id(entry));
            }
            // A repeated component still belongs to this compound only once.
            const seen = new Set();
            for (const component of components) {
                const key = id(component);
                if (seen.has(key)) continue;
                seen.add(key);
                link(entry, component, 'compounds');
            }
        }
    }

    return { files, entries: index.values() };
}

const files = [];
const lexicons = {};
for (const { code } of languages) {
    const result = syncLanguage(code);
    files.push(...result.files);
    lexicons[code] = result.entries;
}

const ontologyPath = new URL('../public/thesaurus/persons.json', import.meta.url);
const ontologySource = readFileSync(ontologyPath, 'utf8');
const concepts = JSON.parse(ontologySource);
const personsPath = new URL('../public/prosopography/persons.json', import.meta.url);
const personsSource = readFileSync(personsPath, 'utf8');
const persons = JSON.parse(personsSource);
const relationshipPath = new URL('../public/thesaurus/relationships.json', import.meta.url);
syncRelationships(persons, JSON.parse(readFileSync(relationshipPath, 'utf8')));
files.push({ path: personsPath, source: personsSource, entries: persons });
syncOntologyLinks(concepts, lexicons, persons);
files.push({ path: ontologyPath, source: ontologySource, entries: concepts });

for (const { path, source, entries } of files) {
    if (isDeepStrictEqual(JSON.parse(source), entries)) continue;
    // Retain blank lines between entries and compact lists of strings.
    const output = JSON.stringify(entries, null, 2)
        .replace(/^  },$/gm, '  },\n')
        .replace(/"(parents|children|instances|instanceOf)": \[\n([^]*?)\n    \]/g,
            (_, field, items) => '"' + field + '": [' + items.trim().split(/,\n +/).join(', ') + ']')
        .replace(/"translations": \[\n([^]*?)\n        \]/g,
            (_, items) => '"translations": [' + items.trim().split(/,\n +/).join(', ') + ']');
    if (!isDeepStrictEqual(JSON.parse(output), entries)) throw new Error('Formatting error in ' + path);
    writeFileSync(path, output + '\n');
}
console.log(`Synced ${counts.derivatives} derivative links and ${counts.compounds} compound links.`);
console.log(`Synced children, lexicalisations and instances for ${Object.keys(concepts).length} concepts.`);
