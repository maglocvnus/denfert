import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadKnowledgeGraph, filterGraph, relations, buildGraph } from '../src/services/knowledgeGraph.js';
import { spreadLabels } from '../src/services/graphLayout.js';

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
    const archbishop = 'character:fr:archeveque-besancon';
    assert.equal(nodes.get(archbishop).to.query.character, 'archeveque-besancon');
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
