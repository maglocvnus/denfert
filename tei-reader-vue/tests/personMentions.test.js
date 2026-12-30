import { readPersonRegister } from '../scripts/read-person-register.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { indexPersonMentions } from '../src/services/persons.js';

function expression(ref, type = 'person', excluded = false) {
    return {
        getAttribute: name => ({ type, corresp: ref })[name],
        closest: selector => excluded && selector === 'head, note'
    };
}

function chapter(...expressions) {
    return { element: { getElementsByTagNameNS(ns, tag) {
        assert.equal(ns, 'http://www.tei-c.org/ns/1.0');
        assert.equal(tag, 'rs');
        return expressions;
    } } };
}

test('People mode groups expressions within a chapter and marks the first visible mention', () => {
    const ref = 'token:person:baronne-de-watteville';
    const excluded = [expression(ref, 'person', true), expression(ref, 'place'),
        expression('type:person:baroness'), expression('token:person:'), expression(null)];
    const first = expression(ref);
    const pronoun = expression(ref);
    const next = expression(ref);
    const mentions = indexPersonMentions([chapter(...excluded, first, pronoun), chapter(next)]);
    assert.equal(mentions.get(first).key, 'baronne-de-watteville');
    assert.equal(mentions.get(pronoun).first, first);
    assert.equal(mentions.get(first), mentions.get(pronoun));
    assert.equal(mentions.get(next).first, next);
    for (const item of excluded) assert.ok(!mentions.has(item));
});

test('Albert Savarus links complete expressions to registered people, preserving lexical senses', async () => {
    const read = path => readFile(new URL('../public/' + path, import.meta.url), 'utf8');
    const persons = readPersonRegister();
    const base = 'fr/bibliography/';
    const graph = JSON.parse(await read(base + 'bibliography.jsonld'))['@graph'];
    const files = graph.filter(node => node.url?.startsWith('tei/balzac/albert-savarus-Q2740921/'))
        .map(node => node.url);
    files.unshift('tei/balzac/albert-savarus-Q2740921/master.xml');
    const xml = (await Promise.all(files.map(file => read(base + file)))).join('\n');
    assert.doesNotMatch(xml, /<w\b[^>]*corresp="token:person:/);
    const spans = [...xml.matchAll(/<rs xml:id="m\d+" type="person" corresp="token:person:([^"]+)">([\s\S]*?)<\/rs>/g)];
    for (const [, key] of spans) assert.ok(Object.hasOwn(persons, key));
    const phrases = spans.map(([, , body]) => body.replace(/<[^>]+>/g, '').trim().replace(/\s+/g, ' '));
    assert.ok(phrases.includes('madame la baronne de Watteville'));
    assert.ok(phrases.includes('Monsieur le baron de Watteville'));
    assert.ok(phrases.includes('Elle'));
    assert.ok(phrases.includes('une fille'));
    assert.match(spans[0][2], /ana="#archevêque-archbishop"/);
});
