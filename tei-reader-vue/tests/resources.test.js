import { catalogue } from '../src/services/catalogueView.js';
import { denotedConcept, displayProperties, senseDefinition, senseGloss } from '../src/services/resourceDisplay.js';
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
    const historical = index.resolve('/id/person/Q1084611');
    assert.equal(historical.links.find(l => l.other === bishop).label, 'Probable fictional counterpart');
    assert.equal(bishop.links.find(l => l.other === historical).label, 'probable historical counterpart');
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
    for (const node of index.all.filter(n => n.kind === 'sense')) {
        assert.ok(!Object.hasOwn(node.record, 'definition'));
        assert.ok(!node.properties.some(field => field.label === 'Definition'));
    }
    const abbotSense = index.resolve(encodeURI('/id/sense/fr/noun/abbé/s1'));
    const title = abbotSense.links.find(l => l.label === 'has subsense').other;
    assert.ok(abbotSense.links.some(l => l.other === index.resolve('/id/concept/person/abbot')));
    assert.ok(title.links.some(l => l.other === index.resolve('/id/concept/person/cleric')));
    const vicar = index.resolve('/id/concept/person/vicar-general');
    assert.ok(vicar.links.some(l => l.label === 'Lexicalised by' &&
        l.other === index.resolve(encodeURI('/id/sense/fr/noun/vicaire-général/s1'))));
    assert.ok(vicar.links.some(l => l.label === 'Narrower concept' &&
        l.other === index.resolve('/id/concept/person/vicar-general-of-besancon')));
    const office = index.resolve('/id/concept/person/archbishop-of-besancon');
    const instances = office.links.filter(l => l.label === 'Has instance');
    assert.deepEqual(new Set(instances.map(l => l.other.kind)), new Set(['character', 'person']));
    const concept = index.resolve('/id/concept/person/archbishop');
    assert.ok(concept.links.some(l => l.other === office && l.label === 'Narrower concept'));
    assert.ok(concept.links.some(l => l.other.label === 'bishop' && l.label === 'broader concept'));
    const sense = concept.links.find(l => l.label === 'Lexicalised by').other;
    assert.equal(sense.kind, 'sense');
    assert.equal(sense.record.id, 's1');
    assert.equal(sense.path, encodeURI('/id/sense/fr/noun/archevêque/s1'));
    assert.equal(index.resolve(encodeURI('/id/sense/fr/noun/archevêque/archevêque-archbishop')), sense);
    assert.ok(sense.links.some(l => l.label === 'denotes' && l.other === concept));
    const word = index.resolve(encodeURI('/id/lexeme/fr/noun/archevêque'));
    const chess = index.resolve(encodeURI('/id/sense/fr/noun/archevêque/s2'));
    assert.deepEqual([sense, chess, abbotSense, title].map(senseGloss), [
        'a bishop of higher rank, typically the head of an archdiocese',
        'a fairy chess piece that moves and captures like a bishop or a knight',
        'the head of an abbey',
        'title used for a clergyman'
    ]);
    assert.deepEqual([sense, chess, abbotSense, title].map(s => denotedConcept(s).path), [
        '/id/concept/person/archbishop', '/id/concept/chess/archbishop',
        '/id/concept/person/abbot', '/id/concept/person/cleric'
    ]);
    assert.equal(denotedConcept({ links: [] }), undefined);
    assert.equal(senseDefinition(title), 'a member of the Catholic Church formally set apart for ecclesiastical service through tonsure or ordination');
    assert.match(title.record.usageNote, /ordination/);
    assert.match(chess.record.usageNote, /princesse/);
    for (const shared of [sense, chess, abbotSense]) {
        assert.equal(shared.record.gloss, undefined);
        assert.equal(senseGloss(shared), shared.links.find(l => l.label === 'denotes').other.record.definition);
    }
    const graphNodes = neighbourhood(chess).nodes;
    assert.equal(graphNodes.find(n => n.kind === 'concept').record, denotedConcept(chess).record);
    assert.equal(graphNodes.find(n => n.id === chess.id).record, undefined);
    assert.equal(chess.label, 'archevêque — chess piece');
    assert.match(senseDefinition(chess), /bishop or a knight/);
    const piece = index.resolve('/id/concept/chess/archbishop');
    assert.equal(chess.links.find(l => l.label === 'denotes').other, piece);
    assert.equal(piece.links.find(l => l.label === 'Lexicalised by').other, chess);
    const fairy = index.resolve('/id/concept/chess/fairy-piece');
    const nonPawn = index.resolve('/id/concept/chess/non-pawn-piece');
    assert.deepEqual(new Set(piece.links.filter(l => l.label === 'broader concept').map(l => l.other.id)),
        new Set([fairy.id, nonPawn.id]));
    assert.deepEqual(nonPawn.links.filter(l => l.label === 'Narrower concept').map(l => l.other.path).sort(),
        ['archbishop', 'bishop', 'king', 'knight', 'queen', 'rook'].map(key => '/id/concept/chess/' + key));
    assert.equal(nonPawn.links.find(l => l.label === 'broader concept').other.path, '/id/concept/chess/piece');
    assert.equal(fairy.links.find(l => l.label === 'Narrower concept').other, piece);
    assert.equal(fairy.links.find(l => l.label === 'broader concept').other.path, '/id/concept/chess/piece');
    const broad = index.resolve(encodeURI('/id/sense/fr/noun/pièce/s1'));
    const general = index.resolve('/id/concept/chess/piece');
    const artifact = index.resolve('/id/concept/artifact/artifact');
    assert.equal(general.links.find(l => l.label === 'broader concept').other, artifact);
    assert.equal(artifact.links.find(l => l.label === 'Narrower concept').other, general);
    const pawn = index.resolve('/id/concept/chess/pawn');
    assert.deepEqual(pawn.links.filter(l => l.label === 'broader concept').map(l => l.other.id), [general.id]);
    assert.ok(general.links.some(l => l.label === 'Narrower concept' && l.other === pawn));
    assert.equal(senseGloss(broad), general.record.definition);
    assert.equal(broad.label, 'pièce — chess piece');
    assert.match(senseDefinition(broad), /including a pawn/);
    assert.equal(broad.links.find(l => l.label === 'denotes').other, general);
    assert.equal(general.links.find(l => l.label === 'Lexicalised by').other, broad);
    const narrow = index.resolve(encodeURI('/id/sense/fr/noun/pièce/s2'));
    assert.equal(narrow.label, 'pièce — non-pawn chess piece');
    assert.equal(narrow.links.find(l => l.label === 'denotes').other, nonPawn);
    assert.equal(nonPawn.links.find(l => l.label === 'Lexicalised by').other, narrow);
    const germanSenses = {
        'Schachfigur/s1': 'piece', 'Figur/s1': 'piece', 'Figur/s2': 'non-pawn-piece',
        'Märchenfigur/s1': 'fairy-piece', 'Bauer/s1': 'pawn', 'Läufer/s1': 'bishop',
        'Turm/s1': 'rook', 'Springer/s1': 'knight', 'Dame/s1': 'queen',
        'König/s1': 'king', 'Erzbischof/s1': 'archbishop'
    };
    for (const [suffix, key] of Object.entries(germanSenses)) {
        const sense = index.resolve(encodeURI('/id/sense/de/noun/' + suffix));
        const target = index.resolve('/id/concept/chess/' + key);
        assert.equal(sense.links.find(l => l.label === 'denotes').other, target);
        assert.ok(target.links.some(l => l.label === 'Lexicalised by' && l.other === sense));
    }
    const chessNames = {
        piece: ['pièce'], 'non-pawn-piece': ['pièce'], 'fairy-piece': ['pièce féerique'],
        pawn: ['pion'], bishop: ['fou'], rook: ['tour-2'], knight: ['cavalier'],
        king: ['roi'], queen: ['dame', 'reine'], archbishop: ['archevêque']
    };
    for (const [key, names] of Object.entries(chessNames)) {
        const node = index.resolve('/id/concept/chess/' + key);
        const paths = node.links.filter(l => l.label === 'Lexicalised by')
            .map(l => l.other.links.find(r => r.label === 'Sense of').other.path);
        for (const name of names) assert.ok(paths.includes(encodeURI('/id/lexeme/fr/noun/' + name)), key);
    }
    assert.equal(index.resolve('/id/lexeme/fr/noun/tour').record.gender, 'masculine');
    assert.equal(index.resolve('/id/lexeme/fr/noun/tour-2').record.gender, 'feminine');
    const fou = index.resolve('/id/sense/fr/noun/fou/s1');
    const chessBishop = index.resolve('/id/concept/chess/bishop');
    assert.equal(fou.links.find(l => l.label === 'Sense of').other.path, '/id/lexeme/fr/noun/fou');
    assert.equal(fou.links.find(l => l.label === 'denotes').other, chessBishop);
    assert.equal(chessBishop.links.find(l => l.label === 'Lexicalised by').other, fou);
    assert.deepEqual(word.links.filter(l => l.label === 'has sense').map(l => l.other.id), [sense.id, chess.id]);
    assert.equal(sense.links.find(l => l.label === 'Sense of').other, word);
    assert.equal(sense.links.find(l => l.label === 'has subsense').other, chess);
    assert.equal(chess.links.find(l => l.label === 'Subsense of').other, sense);
    const tree = neighbourhood(word);
    assert.deepEqual(tree.edges.filter(e => e.kind === 'sense').map(e => [e.source, e.label, e.target]),
        [[word.id, 'has sense', sense.id], [sense.id, 'has subsense', chess.id]]);
    const filtered = neighbourhood(word, word.links.filter(l => l.other === chess));
    assert.equal(filtered.edges[0].source, word.id);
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

test('sense views follow denotes at display time, including after a definition changes', async () => {
    const concept = { record: { definition: 'original' } };
    const sense = { kind: 'sense', record: {}, properties: [], links: [{ label: 'denotes', other: concept }] };
    const view = catalogue({ all: [sense] }, {});
    for (const text of ['original', 'revised']) {
        concept.record.definition = text;
        assert.equal(senseGloss(sense), text);
        assert.deepEqual(displayProperties(sense), [{ label: 'Definition', text }]);
        assert.equal((await view.browse('sense', {})).rows[0][2], text);
        assert.deepEqual(sense.properties, []);
    }
    sense.links = [];
    assert.equal(senseDefinition(sense), undefined);
    assert.deepEqual(displayProperties(sense), []);
});
