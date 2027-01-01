import { characterState } from './character-ids.js';
import { readFileSync } from 'node:fs';
import { readPersonRegister } from './read-person-register.js';
import { indexPersonClasses } from '../src/services/ontologyLinks.js';
import { languages } from '../src/navigation.js';
import { indexLexicon, lexiconFiles } from '../src/services/lexicon.js';
import jsonld from 'jsonld';

characterState();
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

const ontology = JSON.parse(readFileSync(new URL('../public/thesaurus/persons.jsonld', import.meta.url)));
const concepts = indexPersonClasses(ontology, lexicons, readPersonRegister());
await jsonld.expand({ ...ontology, ...context }, { base: 'https://example.org/', safe: true });
console.log(`Validated ${Object.keys(concepts).length} person classes and their links.`);
