import { displayFor } from './resourceDisplay.js';
import { dataset, classes, languageNodes } from './catalogueView.js';
import { loadKnowledgeGraph } from './knowledgeGraph.js';
export const resourceRoute = '/id/:resource+';

export const types = {
    person: 'Person', character: 'Character', work: 'Work', collection: 'Collection', chapter: 'Chapter',
    concept: 'Concept', lexeme: 'Lexeme', sense: 'Lexical sense',
    occurrence: 'Word occurrence', persName: 'Name', expression: 'Expression'
};

// Preserve the register scope of local identifiers. A literal # would start a URL fragment.
export function resourcePath({ kind, id }) {
    const key = id.replace(/^wd:/, '').replace(/^(character|type|lexeme|sense):/, '').split(/[:#]/);
    return '/id/' + kind + '/' + key.map(encodeURIComponent).join('/');
}

const fields = {
    birthDate: 'Born', birthPlace: 'Birthplace', deathDate: 'Died', deathPlace: 'Place of death',
    datePublished: 'Published', inLanguage: 'Language', position: 'Position', gender: 'Gender',
    nationality: 'Nationality', alternateName: 'Also known as', slug: 'Alias', legacyId: 'Former identifier', identifier: 'Identifier', definition: 'Definition', gloss: 'Gloss', usageNote: 'Usage note', lemma: 'Lemma', pos: 'Part of speech'
};

const inverse = {
    'broader concept': 'Narrower concept', 'instance of': 'Has instance',
    'has sense': 'Sense of', 'has subsense': 'Subsense of', denotes: 'Lexicalised by',
    'has component': 'Component of',
    'author of': 'Author', 'part of': 'Has part', 'appears in': 'Has character',
    'parent of': 'Child of', 'spouse of': 'Spouse of', 'great-nephew of': 'Great-aunt or great-uncle of'
};

function relationship(edge, outgoing) {
    if (outgoing) return edge.label;
    if (edge.kind === 'correspondence') return edge.label.replace('historical counterpart', 'fictional counterpart')
        .replace(/^./, initial => initial.toUpperCase());
    return inverse[edge.label] ?? '← ' + edge.label;
}

export function canRead(resource) {
    return !!resource?.to && displayFor(resource.kind).readable;
}

export function readerDivision(resource, query) {
    return resource.to.query.division ?? query.division ?? '1';
}

export function buildResourceIndex({ nodes, edges }) {
    const byId = new Map();
    const byPath = new Map();
    for (const node of nodes) {
        const path = resourcePath(node);
        if (byPath.has(path)) throw new Error('Duplicate resource path ' + path);
        const properties = [];
        for (const [field, label] of Object.entries(fields)) {
            if (displayFor(node.kind).omitFields.includes(field)) continue;
            const value = node.record?.[field];
            const text = Array.isArray(value) ? value.join(', ') : value?.name ?? value?.type ?? value;
            if (typeof text === 'string' || typeof text === 'number') properties.push({ label, text });
        }
        for (const role of [].concat(node.record?.hasOccupation ?? [])) {
            const dates = [role.startDate, role.endDate].filter(Boolean).join('–');
            const name = (role.hasOccupation ?? role).name;
            if (name) properties.push({ label: 'Occupation', text: dates ? name + ' (' + dates + ')' : name });
        }
        const resource = { ...node, path, properties, links: [] };
        if (node.kind === 'sense' && node.record?.legacyId) {
            resource.legacyPath = path.slice(0, path.lastIndexOf('/') + 1) + encodeURIComponent(node.record.legacyId);
        }
        byId.set(node.id, resource);
        byPath.set(path, resource);
        if (resource.legacyPath) byPath.set(resource.legacyPath, resource);
    }
    for (const edge of edges) {
        const source = byId.get(edge.source);
        const target = byId.get(edge.target);
        source.links.push({ edge, other: target, label: relationship(edge, true) });
        if (target !== source) target.links.push({ edge, other: source, label: relationship(edge, false) });
    }
    // Work pages keep their identity as the reader moves through the book.
    // Chapters (and works inside a volume) follow the resource at each division.
    const books = new Map();
    for (const resource of byId.values()) {
        if (!canRead(resource)) continue;
        const { language, params, query } = resource.to;
        const key = language + '/' + params.id;
        if (!books.has(key)) books.set(key, new Map());
        books.get(key).set(query.division, resource);
    }
    function readingLocation(resource, division, menu, query) {
        const to = resource.work?.to ?? resource.to;
        const book = books.get(to.language + '/' + to.params.id);
        const part = to.query.division && book.get(division);
        const target = part ?? book.get(undefined) ?? resource;
        return {
            path: target.path,
            query: { ...query, character: undefined, view: 'read', menu, division: part ? undefined : division }
        };
    }
    for (const node of [dataset, ...classes, ...languageNodes]) {
        byPath.set(node.path, node);
        byId.set(node.id, node);
    }
    function firstAppearance(character) {
        const to = character.to;
        const work = to && books.get(to.language + '/' + to.params.id)?.get(undefined);
        return work && { path: work.path, query: { ...to.query, view: 'read' } };
    }
    return {
        firstAppearance,
        all: [...byId.values()],
        individuals: nodes.filter(node => ['person', 'character'].includes(node.kind)).map(node => byId.get(node.id)),
        readingLocation,
        resolve: path => byPath.get(path),
        get: id => byId.get(id)
    };
}

// Only pass display data to Cytoscape, never the cyclic resource index.
export function neighbourhood(resource, links = resource.links) {
    const nodes = new Map();
    for (const { id, kind, label } of [resource, ...links.map(link => link.other)]) {
        nodes.set(id, { id, kind, label });
    }
    // Show the editorial tree without parallel lexeme shortcuts. A filtered
    // or paged view still needs a direct edge if the parent is off screen.
    const edges = links.map(({ other, edge }) => {
        if (!displayFor(resource.kind).senseTree || !other.record?.parentId) return edge;
        const parent = other.links.find(l => l.label === 'Subsense of');
        return parent && nodes.has(parent.other.id) ? parent.edge : edge;
    });
    return { nodes: [...nodes.values()], edges };
}

export async function loadResourceIndex() {
    return buildResourceIndex(await loadKnowledgeGraph());
}
