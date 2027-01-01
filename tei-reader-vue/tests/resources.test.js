import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadKnowledgeGraph } from '../src/services/knowledgeGraph.js';
import { canRead, readerDivision, buildResourceIndex, neighbourhood, resourcePath, resourceRoute } from '../src/services/resources.js';

test('resource paths round-trip and preserve reader links and both directions', async t => {
    t.mock.method(globalThis, 'fetch', async path =>
        new Response(await readFile(new URL('../public' + path, import.meta.url))));
    const graph = await loadKnowledgeGraph();
    const index = buildResourceIndex(graph);
    for (const node of graph.nodes) {
        const path = resourcePath(node);
        assert.equal(index.resolve(new URL(path, 'https://example.org').pathname).id, node.id);
    }
    assert.equal(index.resolve('/id/work/missing'), undefined);
    const balzac = index.resolve('/id/person/Q9711');
    assert.equal(balzac.record.identifier, 'balzac');
    assert.ok(!balzac.properties.some(field => field.label === 'Identifier'));
    const novel = index.resolve('/id/work/Q2740921');
    assert.equal(novel.record.identifier, 'FRA00501_Balzac');
    assert.ok(!novel.properties.some(field => field.label === 'Identifier'));
    assert.ok(novel.properties.some(field => field.text === '1842'));
    assert.ok(balzac.links.some(link => link.other === novel && link.label === 'author of'));
    assert.ok(novel.links.some(link => link.other === balzac && link.label === 'Author'));
    const chapter = index.resolve('/id/chapter/fr/albert-savarus-chapitre-01');
    assert.equal(chapter.to.query.division, '1');
    assert.ok(chapter.links.some(link => link.other === novel));
    const bishop = index.resolve('/id/character/fr/archeveque-besancon');
    assert.equal(bishop, index.resolve('/id/character/c1'));
    assert.equal(canRead(bishop), false);
    assert.equal(canRead(balzac), false);
    assert.equal(canRead(novel), true);
    assert.equal(canRead(chapter), true);
    assert.equal(readerDivision(novel, {}), '1');
    assert.equal(readerDivision(chapter, { division: '9' }), '1');
    const next = index.readingLocation(novel, '2', 'contents', { type: 'chapter' });
    assert.equal(next.path, novel.path);
    assert.equal(readerDivision(novel, next.query), '2');
    assert.equal(next.query.view, 'read');
    assert.equal(next.query.type, 'chapter');
    const section = index.readingLocation(chapter, '37', 'contents/20', {});
    assert.equal(section.path, '/id/chapter/fr/albert-savarus-chapitre-20-section-18');
    assert.equal(readerDivision(index.resolve(section.path), section.query), '37');
    const proust = index.get('wd:Q3548307');
    assert.equal(readerDivision(proust, {}), '6');
    assert.equal(index.readingLocation(proust, '5', 'contents', {}).query.division, '5');
    const filtered = neighbourhood(novel, novel.links.filter(link => link.other === bishop));
    assert.deepEqual(filtered.nodes.map(n => n.id), [novel.id, bishop.id]);
    assert.equal(filtered.edges[0].source, bishop.id);
    assert.equal(filtered.edges[0].target, novel.id);
    assert.equal(neighbourhood(novel, []).nodes.length, 1);
});

test('view changes preserve nested resource paths', async () => {
    const { createRouter, createMemoryHistory } = await import('vue-router');
    const router = createRouter({ history: createMemoryHistory(), routes: [
        { name: 'resource', path: resourceRoute, component: {} }
    ] });
    const path = '/id/chapter/fr/albert-savarus-chapitre-01';
    await router.push(path);
    await router.push({ query: { view: 'graph' } });
    assert.equal(router.currentRoute.value.fullPath, path + '?view=graph');
});

test('concepts, senses and word formation connect to distinct individuals and lexemes', async t => {
    t.mock.method(globalThis, 'fetch', async path =>
        new Response(await readFile(new URL('../public' + path, import.meta.url))));
    const graph = await loadKnowledgeGraph();
    const index = buildResourceIndex(graph);
    const office = index.resolve('/id/concept/person/archbishop-of-besancon');
    const instances = office.links.filter(l => l.label === 'Has instance');
    assert.deepEqual(new Set(instances.map(l => l.other.kind)), new Set(['character', 'person']));
    const concept = index.resolve('/id/concept/person/archbishop');
    assert.ok(concept.links.some(l => l.other === office && l.label === 'Narrower concept'));
    assert.ok(concept.links.some(l => l.other.label === 'bishop' && l.label === 'broader concept'));
    const sense = concept.links.find(l => l.label === 'Lexicalised by').other;
    assert.equal(sense.kind, 'sense');
    assert.equal(sense.record.id, 'archevêque-archbishop');
    assert.ok(sense.links.some(l => l.label === 'denotes' && l.other === concept));
    const word = index.resolve(encodeURI('/id/lexeme/fr/noun/archevêque'));
    assert.equal(sense.links.find(l => l.label === 'Sense of').other, word);
    assert.ok(word.links.some(l => l.label === 'has component' && l.other.label === 'évêque'));
    assert.ok(word.links.some(l => l.label === 'Component of' && l.other.label === 'archevêché'));
    const dame = index.resolve('/id/lexeme/fr/noun/dame');
    assert.ok(dame.links.some(l => l.label === 'Component of' && l.other.label === 'madame'));
    const det = index.resolve('/id/lexeme/fr/det/le');
    const pron = index.resolve('/id/lexeme/fr/pron/le');
    assert.equal(det.label, pron.label);
    assert.notEqual(det.path, pron.path);
    for (const node of graph.nodes.filter(n => n.kind === 'lexeme')) {
        const word = index.get(node.id);
        const { senses = [], componentOf = [] } = word.record;
        for (const [label, refs] of [['has sense', senses], ['Component of', componentOf]]) {
            assert.equal(word.links.filter(l => l.label === label).length, refs.length, word.id);
        }
    }
});
