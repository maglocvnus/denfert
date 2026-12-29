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

// A reader route belongs to a work. Its TEI can be a single file or ordered parts.
function readerBooks(bibliography, people) {
    const graph = bibliography['@graph'];
    const nodes = new Map(graph.map(node => [node['@id'], node]));
    const authors = new Map(people.map(person => [person['@id'], person]));
    function readerParts(parent) {
        const parts = [];
        for (const id of parent.hasPart ?? []) {
            const node = nodes.get(id);
            const chapter = node['@type'] === 'Chapter';
            const children = node.url ? [] : readerParts(node);
            if (!node.url && !children.length) continue;
            const part = {
                kind: chapter ? (parent['@type'] === 'Chapter' ? 'Section' : 'Chapter') : 'Part',
                n: chapter ? String(node.position) : node['denfert:partNumber'],
                title: node.name ?? ''
            };
            if (children.length) {
                part.parts = children;
                part.divisions = children.reduce((sum, child) => sum + child.divisions, 0);
            } else {
                part.file = node.url;
                part.divisions = node['denfert:divisionCount'] ?? 1;
            }
            parts.push(part);
        }
        return parts;
    }

    const books = [];
    for (const work of graph) {
        if (work['@type'] !== 'CreativeWork' || !work.identifier) continue;
        const parts = work.url ? [] : readerParts(work);
        if (!work.url && !parts.length) continue;
        const person = authors.get(work.author);
        if (!person) throw new Error('Unknown author for ' + work.name + ': ' + work.author);
        const book = {
            id: work.identifier,
            workId: work['@id'],
            title: work.name,
            author: { id: person.identifier, name: person.name, label: surname(person) },
            year: work.datePublished
        };
        if (work.url) {
            book.file = work.url;
        } else {
            book.parts = parts;
        }
        books.push(book);
    }
    return books.sort((a, b) => a.id.localeCompare(b.id));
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
