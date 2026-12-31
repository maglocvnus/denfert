import {bibliographyBooks} from '../src/services/catalogue.js';
import {readFileSync} from 'node:fs';
const read=file=>JSON.parse(readFileSync('public/'+file));
for(const lang of ['fr','de']) console.log(JSON.stringify(bibliographyBooks(read(lang+'/bibliography/bibliography.jsonld'),read('prosopography/prosopography.jsonld')['@graph'])));
