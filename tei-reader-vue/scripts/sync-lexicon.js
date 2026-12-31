import { readFileSync, writeFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { readPersonRegister } from './read-person-register.js';
import { syncOntologyLinks } from './ontology-links.js';
import { languages } from '../src/navigation.js';
import { indexLexicon, lexiconFiles } from '../src/services/lexicon.js';
import jsonld from 'jsonld';

const context = JSON.parse(readFileSync(new URL('../public/contexts/lexicon.jsonld', import.meta.url)));
const lexicons = {};
for (const { code } of languages) {
    const docs = lexiconFiles.map(name => JSON.parse(readFileSync(
        new URL(`../public/${code}/lexicon/${name}.jsonld`, import.meta.url))));
    const index = indexLexicon(code, docs);
    // Expand offline to catch undefined terms and invalid JSON-LD before publishing.
    for (const doc of docs) {
        await jsonld.expand({ ...doc, ...context }, { base: 'https://example.org/', safe: true });
    }
    lexicons[code] = [...index.values()];
    console.log(`Validated ${index.size} lexical entries (${code}).`);
}

const ontologyPath = new URL('../public/thesaurus/persons.json', import.meta.url);
const ontologySource = readFileSync(ontologyPath, 'utf8');
const concepts = JSON.parse(ontologySource);
const persons = readPersonRegister();
syncOntologyLinks(concepts, lexicons, persons);
if (!isDeepStrictEqual(JSON.parse(ontologySource), concepts)) {
    const output = JSON.stringify(concepts, null, 2)
        .replace(/^  },$/gm, '  },\n')
        .replace(/"(parents|children|instances)": \[\n([^]*?)\n    \]/g,
            (_, field, items) => '"' + field + '": [' + items.trim().split(/,\n +/).join(', ') + ']');
    if (!isDeepStrictEqual(JSON.parse(output), concepts)) throw new Error('Formatting error in person ontology');
    writeFileSync(ontologyPath, output + '\n');
}

// Publish the class targets of ontolex:reference from the existing person thesaurus.
const classes = {
    '@context': '/contexts/lexicon.jsonld',
    '@graph': Object.entries(concepts).map(([key, concept]) => ({
        '@id': '/id/concept/person/' + key,
        '@type': 'owl:Class',
        'rdfs:label': { '@value': concept.label, '@language': 'en' },
        'rdfs:comment': { '@value': concept.definition, '@language': 'en' },
        'rdfs:subClassOf': concept.parents.map(parent => ({
            '@id': '/id/concept/person/' + parent.slice('type:person:'.length)
        }))
    }))
};
const classPath = new URL('../public/thesaurus/persons.jsonld', import.meta.url);
writeFileSync(classPath, JSON.stringify(classes, null, 2) + '\n');
console.log(`Synced children, lexicalisations and instances for ${Object.keys(concepts).length} concepts.`);
