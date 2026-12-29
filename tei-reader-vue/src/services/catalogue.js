import { loadProsopography, surname } from './prosopography.js';

const catalogues = new Map();

// The reader lists documents with a stable route ID. Collections and individual
// files of a multipart document have no independent reader route.
export function bibliographyBooks(bibliography, people) {
    const graph = bibliography['@graph'];
    const nodes = new Map(graph.map(node => [node['@id'], node]));
    const authors = new Map(people.map(person => [person['@id'], person]));
    const documents = graph.filter(node => node['@type'] === 'DigitalDocument');
    const parts = new Map();
    for (const part of documents.filter(doc => doc.isPartOf)) {
        if (!parts.has(part.isPartOf)) parts.set(part.isPartOf, []);
        parts.get(part.isPartOf).push(part);
    }

    function workOf(doc) {
        const work = nodes.get(doc.exampleOfWork);
        if (!work?.name) throw new Error('Missing work for ' + doc['@id']);
        return work;
    }

    return documents.filter(doc => doc.identifier).map(doc => {
        const work = workOf(doc);
        const person = authors.get(work.author);
        if (!person) throw new Error('Unknown author for ' + work.name + ': ' + work.author);
        const book = {
            id: doc.identifier,
            title: work.name,
            author: { id: person.identifier, name: person.name, label: surname(person) },
            year: work.datePublished
        };
        const files = parts.get(doc['@id']);
        if (files) {
            book.parts = files.sort((a, b) => a.position - b.position).map(part => ({
                n: part['denfert:partNumber'],
                title: workOf(part).name,
                file: part['@id'],
                divisions: part['denfert:divisionCount']
            }));
        } else {
            book.file = doc['@id'];
        }
        return book;
    }).sort((a, b) => a.id.localeCompare(b.id));
}

async function fetchCatalogue(language) {
    const response = await fetch('/' + language + '/bibliography/bibliography.jsonld');
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const data = await response.json();
    const books = bibliographyBooks(data, await loadProsopography());
    const ids = new Set(books.map(book => book.id));
    for (const { author } of books) {
        if (author && (!author.id || !author.name || !author.label || ids.has(author.id))) {
            throw new Error('Invalid or conflicting author ID: ' + author.id);
        }
    }
    return books;
}

export function loadCatalogue(language) {
    if (!catalogues.has(language)) {
        const request = fetchCatalogue(language).catch(error => {
            catalogues.delete(language);
            throw error;
        });
        catalogues.set(language, request);
    }
    return catalogues.get(language);
}
