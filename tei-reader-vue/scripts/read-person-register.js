import { readFileSync } from 'node:fs';
import { languages } from '../src/navigation.js';
import { historicalPeople } from '../src/services/prosopography.js';
import { buildPersonRegister } from '../src/services/personRegister.js';

function read(path) {
    return JSON.parse(readFileSync(new URL('../public/' + path, import.meta.url), 'utf8'));
}

export function readPersonRegister() {
    return buildPersonRegister(
        languages.map(({ code }) => read(code + '/bibliography/characters.jsonld')['@graph']),
        historicalPeople(read('prosopography/authors.jsonld'), read('prosopography/others.jsonld')),
        read('thesaurus/relationships.json')
    );
}
