import test from 'node:test';
import assert from 'node:assert/strict';
import { getContents } from '../src/services/teiParser.js';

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
    assert.deepEqual(chapters.map(c => c.title), ['First — I — Opening', 'First — I — ii', 'Second — I', 'Afterword']);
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
