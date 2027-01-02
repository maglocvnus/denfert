import { characterState } from './character-ids.js';
import { readFileSync } from 'node:fs';
import { readPersonRegister } from './read-person-register.js';
import { domains, indexOntologies } from '../src/services/ontologyLinks.js';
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

const documents = {};
for (const [domain, { file }] of Object.entries(domains)) {
    const doc = JSON.parse(readFileSync(new URL('../public/thesaurus/' + file, import.meta.url)));
    await jsonld.expand({ ...doc, ...context }, { base: 'https://example.org/', safe: true });
    documents[domain] = doc;
}
const { classes } = indexOntologies(documents, lexicons, readPersonRegister());
console.log(`Validated ${classes.size} ontology classes and their links.`);
