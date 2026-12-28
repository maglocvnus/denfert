import test from 'node:test';
import assert from 'node:assert/strict';
import { buildContents, getContents } from '../src/services/teiParser.js';

const namespaceURI = 'http://www.tei-c.org/ns/1.0';
function div(type, title, children = [], attributes = {}) {
    const head = title ? [{ namespaceURI, localName: 'head', textContent: title }] : [];
    return {
        namespaceURI, localName: 'div', children: [...head, ...children],
        getAttribute: name => ({ type, ...attributes })[name]
    };
}

test('part, chapter and section menus share one reading order', () => {
    const start = div('section', 'Opening', [div('conversation')], { 'xml:id': 'intro' });
    const body = { children: [
        div('part', 'First', [div('chapter', 'I', [start, div('section', '', [], { n: 'ii' })])]),
        div('group', 'Second', [div('chapter', 'I')]),
        div('chapter', 'Afterword')
    ] };
    const { stacks, chapters } = getContents(body, 'Book');
    assert.deepEqual(chapters.map(c => c.title), ['First — I — Opening', 'First — I — Section ii', 'Second — I', 'Afterword']);
    assert.equal(chapters[0].element, start);
    assert.equal(chapters[0].id, 'intro');
    const stack = stacks.get(chapters[0].menu);
    assert.deepEqual(stack.map(item => item.label), ['Book', 'First', 'I']);
    assert.deepEqual(stack.map(item => item.children[0].kind), ['Part', 'Chapter', 'Section']);
    assert.equal(stack.at(-1).children[1].index, 1);
    assert.equal(stacks.get('contents')[0].children[1].kind, 'Part');
});

test('an undivided body is still readable', () => {
    const body = { children: [div('conversation')] };
    const { chapters } = getContents(body, 'Book');
    assert.equal(chapters[0].element, body);
    assert.equal(chapters.length, 1);
});

test('only explicit TEI numbers appear beside division types', () => {
    for (const [type, kind] of [['part', 'Part'], ['group', 'Part'], ['chapter', 'Chapter'], ['section', 'Section']]) {
        const { stacks } = getContents({ children: [
            div(type, 'Opening', [], { n: 'IV' }),
            div(type, 'Finale'),
            div(type, ''),
            div(type, '', [], { n: '02' })
        ] }, 'Book');
        const items = stacks.get('contents')[0].children;
        assert.deepEqual(items.map(item => item.caption), [kind + ' IV', kind, kind, kind + ' 02']);
        assert.deepEqual(items.map(item => item.label), ['Opening', 'Finale', '', '']);
    }
});

test('reader captions include numbered ancestors and avoid repeating heading numbers', () => {
    const { chapters } = getContents({ children: [
        div('part', 'First', [div('chapter', 'Opening', [
            div('section', 'Arrival', [], { n: 'ii' })
        ], { n: '20' })], { n: 'I' }),
        div('chapter', 'Chapitre 3 — Retour', [], { n: '3' }),
        div('chapter', 'Afterword'),
        div('chapter', '', [], { n: 'IV' })
    ] }, 'Book');
    assert.deepEqual(chapters.map(c => c.caption), ['Part I · Chapter 20 · Section ii', '', '', 'Chapter IV']);
    assert.equal(chapters[3].hasHeading, false);
});

test('unnumbered sections use opening words only as menu labels', () => {
    const section = div('section', '', [
        { localName: 'milestone' },
        { localName: 'p', textContent: "C' est ainsi que , pendant longtemps , quand je me réveillais" }
    ]);
    const { chapters, stacks } = getContents({ children: [section] }, 'Book');
    const item = stacks.get('contents')[0].children[0];
    assert.equal(item.label, "C'est ainsi que, pendant longtemps…");
    assert.equal(item.caption, 'Section');
    assert.equal(chapters[0].hasHeading, false);
});

test('a split volume keeps its division links regardless of which part loads first', () => {
    const first = { n: 'I', title: 'Combray', file: 'first.xml', divisions: 5 };
    const second = { n: 'II', title: 'Un amour de Swann', file: 'second.xml', divisions: 1 };
    const body = { children: [div('part', second.title, [], second)] };
    const initial = buildContents('Swann', [{ part: first }, { part: second, body }]);
    assert.equal(initial.chapters[5].path, 'contents/2');
    assert.equal(initial.stacks.get('contents')[0].children[1].index, 5);
    const chapters = [2, 3].map(count => div('chapter', '', Array.from({ length: count }, () => div('section', ''))));
    const loaded = buildContents('Swann', [
        { part: first, body: { children: [div('part', first.title, chapters, first)] } },
        { part: second }
    ]);
    assert.equal(loaded.chapters[4].menu, 'contents/1/2');
    assert.equal(loaded.chapters[5].file, second.file);
    assert.equal(loaded.stacks.get('contents')[0].children[1].index, 5);
    assert.throws(() => buildContents('Swann', [{ part: first, body }]), /division count/);
});
