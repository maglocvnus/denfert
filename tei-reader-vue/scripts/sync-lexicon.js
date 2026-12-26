import { readFileSync, writeFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';

const directory = new URL('../public/lexicon/', import.meta.url);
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
const counts = { derivatives: 0, compounds: 0 };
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

for (const { path, source, entries } of files) {
    if (isDeepStrictEqual(JSON.parse(source), entries)) continue;
    // Retain blank lines between entries and compact translation lists.
    const output = JSON.stringify(entries, null, 2)
        .replace(/^  },$/gm, '  },\n')
        .replace(/"translations": \[\n([^]*?)\n        \]/g,
            (_, items) => '"translations": [' + items.trim().split(/,\n +/).join(', ') + ']');
    if (!isDeepStrictEqual(JSON.parse(output), entries)) throw new Error('Formatting error in ' + path);
    writeFileSync(path, output + '\n');
}
console.log(`Synced ${counts.derivatives} derivative links and ${counts.compounds} compound links.`);
