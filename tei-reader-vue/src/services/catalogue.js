import { loadProsopography, surname } from './prosopography.js';

const catalogues = new Map();

// Derive immediate children only. Copy nodes so the authored graph stays intact.
export function withHasPart(bibliography) {
    const graph = bibliography['@graph'].map(({ hasPart, ...node }) => node);
    const nodes = new Map(graph.map(node => [node['@id'], node]));
    for (const child of graph) {
        for (const id of new Set([].concat(child.isPartOf ?? []))) {
            const parent = nodes.get(id);
            if (!parent) continue; // A reference may point outside this bibliography.
            parent.hasPart ??= [];
            parent.hasPart.push(child['@id']);
        }
    }
    for (const node of graph) {
        node.hasPart?.sort((a, b) =>
            (nodes.get(a).position ?? Infinity) - (nodes.get(b).position ?? Infinity));
    }
    return {
        '@context': {
            ...bibliography['@context'],
            hasPart: { '@id': 'https://schema.org/hasPart', '@type': '@id' }
        },
        '@graph': graph
    };
}

export function bibliographyBooks(bibliography, people) {
    return readerBooks(withHasPart(bibliography), people);
}

// Only documents with stable route IDs appear in the reader menu.
function readerBooks(bibliography, people) {
    const graph = bibliography['@graph'];
    const nodes = new Map(graph.map(node => [node['@id'], node]));
    const authors = new Map(people.map(person => [person['@id'], person]));
    const documents = graph.filter(node => node['@type'] === 'DigitalDocument');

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
            workId: doc.exampleOfWork,
            title: work.name,
            author: { id: person.identifier, name: person.name, label: surname(person) },
            year: work.datePublished
        };
        const files = doc.hasPart?.map(id => nodes.get(id)).filter(part => part['@type'] === 'DigitalDocument');
        if (files?.length) {
            book.parts = files.map(part => ({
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
    const bibliography = withHasPart(await response.json());
    const books = readerBooks(bibliography, await loadProsopography());
    const ids = new Set(books.map(book => book.id));
    for (const { author } of books) {
        if (author && (!author.id || !author.name || !author.label || ids.has(author.id))) {
            throw new Error('Invalid or conflicting author ID: ' + author.id);
        }
    }
    return { bibliography, books };
}

function loadResources(language) {
    if (!catalogues.has(language)) {
        const request = fetchCatalogue(language).catch(error => {
            catalogues.delete(language);
            throw error;
        });
        catalogues.set(language, request);
    }
    return catalogues.get(language);
}

export async function loadCatalogue(language) {
    return (await loadResources(language)).books;
}

export async function loadBibliography(language) {
    return (await loadResources(language)).bibliography;
}
