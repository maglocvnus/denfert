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

test('Albert Savarus reserves all 60 reading positions before opening any chapter', async () => {
    const { readFile } = await import('node:fs/promises');
    const { bibliographyBooks } = await import('../src/services/catalogue.js');
    const base = new URL('../public/fr/bibliography/', import.meta.url);
    const json = async path => JSON.parse(await readFile(new URL(path, base), 'utf8'));
    const people = await json('../../prosopography/prosopography.jsonld');
    const books = bibliographyBooks(await json('bibliography.jsonld'), people['@graph']);
    const { parts, file } = books.find(book => book.id === 'FRA00501_Balzac');
    assert.equal(file, undefined);
    assert.equal(parts.length, 43);
    const nested = parts[19];
    assert.equal(nested.file, undefined);
    assert.equal(nested.parts.length, 18);
    assert.equal(nested.divisions, 18);
    for (const part of parts.flatMap(part => part.parts ?? [part])) {
        const text = await readFile(new URL(part.file, base), 'utf8');
        assert.ok(text.includes('type="' + part.kind.toLowerCase() + '" n="' + part.n + '"'));
        assert.equal(text.match(/<head>([^<]*)<\/head>/)?.[1] ?? '', part.title);
        assert.equal((text.match(/<div type="(?:section|chapter)"/g) ?? []).length || 1, part.divisions);
    }
    const { chapters, stacks } = buildContents('Albert Savarus', parts.map(part => ({ part })));
    assert.equal(chapters.length, 60);
    const menu = stacks.get('contents/20')[1];
    assert.equal(menu.children.length, 18);
    for (const [i, section] of nested.parts.entries()) {
        assert.equal(section.kind, 'Section');
        assert.equal(section.n, String(i + 1));
        assert.equal(menu.children[i].index, 19 + i);
        assert.equal(chapters[19 + i].file, section.file);
    }
    const last = nested.parts.at(-1);
    const bodies = new Map([[last.file, { children: [div('section', last.title, [], { n: '18' })] }]]);
    const loaded = buildContents('Albert Savarus', parts.map(part => ({ part })), bodies);
    assert.equal(loaded.chapters[36].path, 'contents/20/18');
    assert.equal(loaded.chapters[36].title, nested.title + ' — Conclusion');
    assert.equal(loaded.chapters[37].file, parts[20].file);
    assert.equal(chapters[36].menu, 'contents/20');
    assert.equal(chapters[37].file, parts[20].file);
    assert.equal(stacks.get('contents')[0].children[42].caption, 'Chapter 43');
});
