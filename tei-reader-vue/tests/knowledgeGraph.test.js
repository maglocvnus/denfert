import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { authorGraph, loadKnowledgeGraph, filterGraph, relations, buildGraph } from '../src/services/knowledgeGraph.js';
import { authorPositions, spreadLabels } from '../src/services/graphLayout.js';

test('graph joins the JSON-LD registers and keeps reader routes and historical evidence', async t => {
    const requests = [];
    t.mock.method(globalThis, 'fetch', async path => {
        requests.push(path);
        return new Response(await readFile(new URL('../public' + path, import.meta.url)));
    });
    const graph = await loadKnowledgeGraph();
    assert.equal(new Set(requests).size, requests.length);
    assert.ok(!requests.some(path => path.endsWith('.xml')));
    const nodes = new Map(graph.nodes.map(n => [n.id, n]));
    assert.equal(nodes.size, graph.nodes.length);
    const novel = 'wd:Q2740921';
    assert.equal(nodes.get(novel).to.params.id, 'FRA00501_Balzac');
    const author = graph.edges.filter(e => e.source === 'wd:Q9711' && e.target === novel);
    assert.equal(author.length, 1);
    assert.equal(author[0].kind, 'author');
    const chapter = 'fr#albert-savarus-chapitre-20';
    assert.equal(nodes.get(chapter).to.query.division, '20');
    assert.equal(nodes.get(chapter + '-section-18').to.query.division, '37');
    assert.equal(nodes.get('fr#albert-savarus-chapitre-21').to.query.division, '38');
    assert.equal(nodes.get('wd:Q3548307').to.query.division, '6');
    const archbishop = 'character:c1';
    assert.equal(nodes.get(archbishop).to.query.character, 'c1');
    assert.equal(nodes.get(archbishop).label, "L'archevêque de Besançon (Balzac)");
    for (const node of graph.nodes.filter(n => n.kind === 'character' && n.record.appearsIn?.some(w => w['@id'] === novel))) {
        assert.equal(node.label, node.record.name + ' (Balzac)');
    }
    const links = graph.edges.filter(e => e.source === archbishop && e.target === 'wd:Q1084611');
    assert.equal(links.length, 1);
    assert.match(links[0].label, /probable/);
    const kinds = ['person', 'character', 'work', 'collection'];
    const visible = filterGraph(graph, kinds, Object.keys(relations));
    const all = filterGraph(graph, kinds, Object.keys(relations), true);
    const collectionAuthors = all.edges.filter(e => e.kind === 'author' && nodes.get(e.target).kind === 'collection');
    assert.ok(collectionAuthors.length > 0);
    assert.deepEqual(visible.edges, all.edges.filter(e => !collectionAuthors.includes(e)));
    assert.deepEqual(visible.nodes, all.nodes);
    assert.ok(visible.edges.includes(author[0]));
    assert.deepEqual(filterGraph(graph, kinds, ['part'], true), filterGraph(graph, kinds, ['part']));
    assert.ok(!visible.nodes.some(n => n.kind === 'chapter'));
    assert.ok(!visible.edges.some(e => e.target === chapter || e.source === chapter));
    assert.ok(filterGraph(graph, ['person', 'work'], ['author']).edges.every(e => e.kind === 'author'));
    assert.deepEqual(filterGraph(graph, [], []), { nodes: [], edges: [] });
});

test('language-local fragments remain distinct while shared Wikidata nodes merge', () => {
    const graph = buildGraph([], {}, {}, ['fr', 'de'].map(code => ({
        code, graph: [
            { '@id': 'wd:Q1', '@type': 'CreativeWork', name: 'Title' },
            { '@id': '#section', '@type': 'Chapter', name: 'Section', isPartOf: 'wd:Q1' }
        ], books: [], characters: []
    })));
    assert.deepEqual(graph.nodes.map(n => n.id), ['wd:Q1', 'fr#section', 'de#section']);
    assert.equal(graph.edges.length, 2);
});

test('label spacing separates coincident nodes on a narrow display', () => {
    const points = spreadLabels(Array.from({length: 27}, () => ({ x: 0, y: 0 })), .6);
    for (const [i, a] of points.entries()) {
        for (const b of points.slice(i+1)) {
            assert.ok(Math.abs(a.x-b.x) >= 150 || Math.abs(a.y-b.y) >= 58);
        }
    }
});

test('author hierarchies show only relevant works, ancestors and optional people', async t => {
    t.mock.method(globalThis, 'fetch', async path =>
        new Response(await readFile(new URL('../public' + path, import.meta.url))));
    const graph = await loadKnowledgeGraph();
    const id = 'wd:Q9711';
    const balzac = authorGraph(graph, id);
    const kinds = kind => balzac.nodes.filter(n => n.kind === kind);
    assert.equal(kinds('work').length, 3);
    assert.equal(kinds('collection').length, 6);
    assert.equal(balzac.nodes.length, 10);
    assert.ok(balzac.edges.filter(e => e.kind === 'author').every(e => kinds('work').some(n => n.id === e.target)));
    const positions = authorPositions(balzac, id);
    for (const edge of balzac.edges) {
        assert.ok(positions.get(edge.target).y > positions.get(edge.source).y);
    }
    const people = authorGraph(graph, id, { collections: false, characters: true, counterparts: true });
    assert.ok(!people.nodes.some(n => n.kind === 'collection'));
    assert.equal(people.nodes.filter(n => n.kind === 'character').length, 5);
    assert.equal(people.edges.filter(e => e.kind === 'correspondence').length, 2);
    assert.ok(people.edges.some(e => e.kind === 'family'));
    assert.deepEqual(authorGraph(graph, id, { works: false, collections: false }).nodes.map(n => n.id), [id]);
    const proust = authorGraph(graph, 'wd:Q7199');
    assert.ok(proust.nodes.some(n => n.label === 'Combray' && n.to.query.division === '1'));
    assert.ok(!proust.nodes.some(n => n.kind === 'chapter'));
    for (const sample of [proust, people, balzac]) {
        for (const narrow of [true, false]) {
            const points = [...authorPositions(sample, sample.nodes.find(n => n.kind === 'person').id, narrow).values()];
            for (const [i, a] of points.entries()) {
                for (const b of points.slice(0, i)) {
                    assert.ok(Math.abs(a.x - b.x) >= 150 || Math.abs(a.y - b.y) >= 58);
                }
            }
        }
    }
});

test('a shared collection does not bring a second author into the hierarchy', () => {
    const nodes = ['person', 'person', 'work', 'work', 'collection'].map((kind, id) => ({ id, kind }));
    const edges = [
        { source: 0, target: 2, kind: 'author' }, { source: 1, target: 3, kind: 'author' },
        { source: 2, target: 4, kind: 'part' }, { source: 3, target: 4, kind: 'part' }
    ];
    assert.deepEqual(authorGraph({ nodes, edges }, 0).nodes.map(n => n.id), [0, 2, 4]);
});

test('character labels combine distinct authors and leave unattributed names alone', () => {
    const people = ['A', 'B'].map(name => ({ '@id': name, identifier: name, name }));
    const characters = [
        { identifier: 'c1', name: 'Shared', appearsIn: [{ '@id': 'one' }, { '@id': 'two' }] },
        { identifier: 'c2', name: 'Unknown' }
    ];
    const graph = buildGraph(people, { c1: {}, c2: {} }, {}, [{
        code: 'fr', books: [], characters, graph: [
            { '@id': 'one', '@type': 'CreativeWork', name: 'First', author: 'A' },
            { '@id': 'two', '@type': 'CreativeWork', name: 'Second', author: ['A', 'B'] }
        ]
    }]);
    assert.deepEqual(graph.nodes.filter(n => n.kind === 'character').map(n => n.label),
        ['Shared (A, B)', 'Unknown']);
    assert.equal(characters[0].name, 'Shared');
});
