import { loadPersonOntology } from './personOntology.js';
import { loadLexicon, lexemeId, senseId } from './lexicon.js';
import { languages } from '../navigation.js';
import { authorMenus } from '../authors.js';
import { loadBibliography, loadCatalogue } from './catalogue.js';
import { loadProsopography } from './prosopography.js';
import { loadCharacters, loadRelationshipTypes } from './persons.js';

export const entities = {
    person: 'Historical people', character: 'Characters', collection: 'Collections',
    work: 'Works', chapter: 'Chapters & sections',
    concept: 'Concepts', lexeme: 'Lexemes', sense: 'Lexical senses'
};
export const relations = {
    author: 'Authorship', part: 'Composition', appearance: 'Appearances',
    family: 'Kinship', correspondence: 'Correspondences',
    hierarchy: 'Concept hierarchy', classification: 'Classification',
    sense: 'Lexical senses', denotation: 'Denotation', morphology: 'Word formation'
};

const list = value => value == null ? [] : [].concat(value);
const entry = (code, id, query = {}) => ({ language: code, params: { id }, query });

// Wikidata IDs are shared. Fragment IDs and character prefixes are local to a register.
function key(code, id) {
    if (id.startsWith('#')) return code + id;
    return id.replace(/^character:/, 'character:' + code + ':');
}

export async function loadKnowledgeGraph() {
    const resources = languages.map(async language => {
        const { code } = language;
        const [bibliography, books, characters, lexicon] = await Promise.all([
            loadBibliography(code), loadCatalogue(code), loadCharacters(language), loadLexicon(code)
        ]);
        return { code, graph: bibliography['@graph'], books, characters, lexicon };
    });
    const [people, ontology, types, corpora] = await Promise.all([
        loadProsopography(), loadPersonOntology(), loadRelationshipTypes(), Promise.all(resources)
    ]);
    return buildGraph(people, ontology.persons, types, corpora, ontology.types);
}

export function buildGraph(people, persons, types, corpora, concepts = {}) {
    const nodes = new Map();
    const edges = new Map();
    const identifiers = new Map();
    function add(id, kind, label, to, record) {
        if (!nodes.has(id) || !nodes.get(id).to) nodes.set(id, { id, kind, label, to, record });
    }
    function connect(source, target, kind, label, note) {
        const id = JSON.stringify([source, target, kind, label]);
        edges.set(id, { id, source, target, kind, label, note });
    }
    for (const person of people) {
        identifiers.set(person.identifier, person['@id']);
        add(person['@id'], 'person', person.name, undefined, person);
    }
    for (const [key, concept] of Object.entries(concepts)) {
        const id = 'type:person:' + key;
        add(id, 'concept', concept.label, undefined, concept);
        for (const parent of concept.parents) connect(id, parent, 'hierarchy', 'broader concept');
    }
    for (const { code, graph, books, characters, lexicon = [] } of corpora) {
        // Reverse links are derived by the resource index, including derivatives and compounds.
        for (const word of lexicon) {
            const id = lexemeId(code, word);
            const context = { inLanguage: code, lemma: word.lemma, pos: word.pos };
            add(id, 'lexeme', word.lemma, undefined, { ...word, ...context });
            const morphology = word.morphology;
            if (morphology?.base) connect(id, lexemeId(code, morphology.base), 'morphology', 'derived from');
            for (const component of morphology?.components ?? []) {
                connect(id, lexemeId(code, component), 'morphology', 'has component');
            }
            for (const sense of word.senses ?? []) {
                const ref = senseId(code, word, sense);
                const label = word.lemma + ' — ' + (sense.translations?.join(', ') || sense.definition || sense.id);
                add(ref, 'sense', label, undefined, { ...sense, ...context });
                connect(id, ref, 'sense', 'has sense');
                if (sense.concept) connect(ref, sense.concept, 'denotation', 'denotes');
            }
        }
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
            add(id, kind, node.name || 'Chapter ' + node.position, routes.get(raw), node);
            for (const author of list(node.author)) connect(author, id, 'author', 'author of');
            for (const parent of list(node.isPartOf)) connect(id, key(code, parent), 'part', 'part of');
        }
        for (const character of characters) {
            const id = key(code, character['@id']);
            identifiers.set(character.identifier, id);
            const first = persons[character.identifier].firstAppearance;
            add(id, 'character', character.name, first && entry(code, first.book, {
                division: String(first.division), character: character.identifier
            }), character);
            for (const work of list(character.appearsIn)) {
                connect(id, key(code, work['@id']), 'appearance', 'appears in');
            }
        }
    }
    // Only authored assertions. Both hasPart and inverseRelationships are derived.
    for (const [identifier, person] of Object.entries(persons)) {
        for (const concept of person.instanceOf ?? []) {
            connect(identifiers.get(identifier), concept, 'classification', 'instance of');
        }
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

// Follow containment upwards for collections and downwards for named works.
// Never descend from a shared collection into another author's works.
export function authorGraph(graph, authorId, options = {}) {
    const { collections = true, works = true, characters = false, counterparts = false } = options;
    const kinds = new Map(graph.nodes.map(n => [n.id, n.kind]));
    const ids = new Set([authorId]);
    const queue = [];
    function include(id) {
        if (ids.has(id)) return;
        ids.add(id);
        queue.push(id);
    }
    for (const edge of graph.edges) {
        if (edge.kind === 'author' && edge.source === authorId && kinds.get(edge.target) === 'work') {
            include(edge.target);
        }
    }
    for (const id of queue) {
        for (const { source, target, kind } of graph.edges) {
            if (kind !== 'part') continue;
            if (source === id && kinds.get(target) === 'collection') include(target);
            if (target === id && kinds.get(id) === 'work' && kinds.get(source) === 'work') include(source);
        }
    }
    if (characters && works) {
        for (const edge of graph.edges) {
            if (edge.kind === 'appearance' && ids.has(edge.target)) ids.add(edge.source);
        }
        if (counterparts) {
            for (const edge of graph.edges) {
                if (edge.kind === 'correspondence' && ids.has(edge.source)) ids.add(edge.target);
            }
        }
    }
    const nodes = graph.nodes.filter(n => ids.has(n.id) &&
        (works || n.kind !== 'work') && (collections || n.kind !== 'collection'));
    return filterGraph({ nodes, edges: graph.edges }, Object.keys(entities), Object.keys(relations));
}
