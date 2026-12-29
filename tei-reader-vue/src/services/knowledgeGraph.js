import { languages } from '../navigation.js';
import { authorMenus } from '../authors.js';
import { loadBibliography, loadCatalogue } from './catalogue.js';
import { loadProsopography } from './prosopography.js';
import { loadCharacters, loadPersons, loadRelationshipTypes } from './persons.js';

export const entities = {
    person: 'Historical people', character: 'Characters', collection: 'Collections',
    work: 'Works', chapter: 'Chapters & sections'
};
export const relations = {
    author: 'Authorship', part: 'Composition', appearance: 'Appearances',
    family: 'Kinship', correspondence: 'Correspondences'
};

const list = value => value == null ? [] : [].concat(value);
const entry = (code, id, query = {}) => ({ name: code + '/texts/entry', params: { id }, query });

// Wikidata IDs are shared. Fragment IDs and character prefixes are local to a register.
function key(code, id) {
    if (id.startsWith('#')) return code + id;
    return id.replace(/^character:/, 'character:' + code + ':');
}

export async function loadKnowledgeGraph() {
    const resources = languages.map(async language => {
        const { code } = language;
        const [bibliography, books, characters] = await Promise.all([
            loadBibliography(code), loadCatalogue(code), loadCharacters(language)
        ]);
        return { code, graph: bibliography['@graph'], books, characters };
    });
    const [people, persons, types, corpora] = await Promise.all([
        loadProsopography(), loadPersons(), loadRelationshipTypes(), Promise.all(resources)
    ]);
    return buildGraph(people, persons, types, corpora);
}

export function buildGraph(people, persons, types, corpora) {
    const nodes = new Map();
    const edges = new Map();
    const identifiers = new Map();
    function add(id, kind, label, to) {
        if (!nodes.has(id) || !nodes.get(id).to) nodes.set(id, { id, kind, label, to });
    }
    function connect(source, target, kind, label, note) {
        const id = JSON.stringify([source, target, kind, label]);
        edges.set(id, { id, source, target, kind, label, note });
    }
    for (const person of people) {
        identifiers.set(person.identifier, person['@id']);
        add(person['@id'], 'person', person.name, {
            name: 'biography', params: { person: person.identifier }
        });
    }
    for (const { code, graph, books, characters } of corpora) {
        const byId = new Map(graph.map(n => [n['@id'], n]));
        const routes = new Map();
        // Follow the reader's division order, including multi-division Proust files.
        for (const book of books) {
            let first = 1;
            function visit(node) {
                routes.set(node['@id'], entry(code, book.id, { division: String(first) }));
                if (node.url) first += node['denfert:divisionCount'] ?? 1;
                else for (const id of node.hasPart ?? []) visit(byId.get(id));
            }
            visit(byId.get(book.workId));
            routes.set(book.workId, entry(code, book.id));
        }
        for (const author of authorMenus(books, code, graph)) {
            function collections(items) {
                for (const item of items.filter(i => i.children)) {
                    routes.set(item.path.split('/').at(-1), entry(code, author.id, { menu: item.path }));
                    collections(item.children);
                }
            }
            collections(author.children);
        }
        for (const node of graph) {
            const raw = node['@id'];
            const id = key(code, raw);
            const kind = { Collection: 'collection', Chapter: 'chapter', CreativeWork: 'work' }[node['@type']];
            if (!kind) continue;
            add(id, kind, node.name || 'Chapter ' + node.position, routes.get(raw));
            for (const author of list(node.author)) connect(author, id, 'author', 'author of');
            for (const parent of list(node.isPartOf)) connect(id, key(code, parent), 'part', 'part of');
        }
        for (const character of characters) {
            const id = key(code, character['@id']);
            identifiers.set(character.identifier, id);
            const first = persons[character.identifier].firstAppearance;
            add(id, 'character', character.name, first && entry(code, first.book, {
                division: String(first.division), character: character.identifier
            }));
            for (const work of list(character.appearsIn)) {
                connect(id, key(code, work['@id']), 'appearance', 'appears in');
            }
        }
    }
    // Only authored assertions. Both hasPart and inverseRelationships are derived.
    for (const [identifier, person] of Object.entries(persons)) {
        for (const [kind, links] of Object.entries(person.relationships ?? {})) {
            const type = types[kind];
            for (const link of links) {
                const label = type.category === 'correspondence'
                    ? link.certainty + ' historical counterpart' : type.label;
                connect(identifiers.get(identifier), identifiers.get(link.ref.slice('token:person:'.length)),
                    type.category, label, link.note);
            }
        }
    }
    return {
        nodes: [...nodes.values()],
        edges: [...edges.values()].filter(edge => nodes.has(edge.source) && nodes.has(edge.target))
    };
}

export function filterGraph(graph, kinds, relationships, includeCollections = false) {
    const nodes = graph.nodes.filter(node => kinds.includes(node.kind));
    const visibleKinds = new Map(nodes.map(n => [n.id, n.kind]));
    const edges = graph.edges.filter(e =>
        relationships.includes(e.kind) && visibleKinds.has(e.source) && visibleKinds.has(e.target) &&
        (includeCollections || e.kind !== 'author' || visibleKinds.get(e.target) !== 'collection')
    );
    return { nodes, edges };
}
