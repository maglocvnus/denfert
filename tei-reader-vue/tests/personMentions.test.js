import { readPersonRegister } from '../scripts/read-person-register.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { indexPersonMentions, indexPersonNames } from '../src/services/persons.js';

function expression(ref, type = 'person', excluded = false, id, corresp) {
    return {
        namespaceURI: 'http://www.tei-c.org/ns/1.0',
        hasAttribute: name => name === 'corresp' && !!corresp,
        getAttribute: name => ({ type, ref, 'xml:id': id, corresp })[name],
        closest: selector => excluded && selector === 'head, note'
    };
}

function chapter(...expressions) {
    return { element: { querySelectorAll(selector) {
        assert.ok(selector.includes('w[corresp]'));
        return expressions.filter(e => e.getAttribute('type') === 'person');
    } } };
}

test('Names includes unlinked names and marks only the first visible name of each character', () => {
    const ref = '/id/character/c2';
    const hidden = expression(ref, 'person', true);
    const first = expression(ref);
    const another = expression(ref);
    const unlinked = expression(null);
    const names = indexPersonNames({ querySelectorAll(selector) {
        assert.equal(selector, 'persName');
        return [hidden, first, another, unlinked];
    } });
    assert.equal(names.size, 3);
    assert.equal(names.get(first).first, first);
    assert.equal(names.get(another).first, first);
    assert.equal(names.get(unlinked).first, undefined);
    assert.equal(names.get(unlinked).key, undefined);
});

test('The reference index groups expressions within a chapter and marks the first visible direct mention', () => {
    const ref = '/id/character/c2';
    const excluded = [expression(ref, 'person', true), expression(ref, 'place'),
        expression('type:person:baroness'), expression('/id/character/'), expression('/id/character/de/other'), expression(null)];
    const forward = expression(null, 'person', false, 'w6', '#m3');
    const first = expression(ref, 'person', false, 'm3');
    const pronoun = expression(null, 'person', false, 'w1', '#m3');
    const chained = expression(null, 'person', false, 'w2', '#w1');
    const other = expression(ref, 'person', false, 'm4');
    const next = expression(ref);
    const mentions = indexPersonMentions([chapter(...excluded, forward, first, pronoun, chained, other), chapter(next)]);
    for (const member of [forward, first, pronoun, chained]) {
        assert.equal(mentions.get(member).antecedents.get(member), first);
    }
    assert.equal(mentions.get(other).antecedents.get(other), other);
    assert.equal(mentions.get(first).key, 'c2');
    assert.equal(mentions.get(forward).first, forward);
    assert.equal(mentions.get(forward).firstDirect, first);
    assert.equal(mentions.get(pronoun).firstDirect, first);
    assert.equal(mentions.get(next).firstDirect, next);
    assert.equal(mentions.get(first), mentions.get(pronoun));
    assert.equal(mentions.get(chained).firstDirect, first);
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
    const spans = [...xml.matchAll(/(?:<rs xml:id="m\d+" type="person"|<persName xml:id="m\d+") (?:ref="\/id\/character\/([^"]+)"|corresp="#[mw]\d+")>([\s\S]*?)<\/(?:rs|persName)>/g)];
    assert.equal(spans.length, (xml.match(/(?:<rs\b[^>]*type="person"|<persName\b[^>]* ref=)/g) ?? []).length);
    const characters = JSON.parse(await read(base + 'characters.jsonld'))['@graph'];
    for (const [, key] of spans) if (key) assert.ok(characters.some(c => c['@id'] === '/id/character/' + key && c.identifier === key));
    for (const [, key] of spans) if (key) assert.ok(Object.hasOwn(persons, key));
    const phrases = spans.map(([, , body]) => body.replace(/<[^>]+>/g, '').trim().replace(/\s+/g, ' '));
    assert.ok(phrases.includes('madame la baronne de Watteville'));
    assert.ok(phrases.includes('Monsieur le baron de Watteville'));
    assert.equal(spans.length, 16);
    assert.equal(phrases[3], 'le personnage féminin le plus considérable peut-être de Besançon');
    assert.equal(phrases[2], 'cette dame');
    assert.ok(spans[2][0].startsWith('<rs xml:id="m4" type="person" corresp="#m3">'));
    for (const [, , body] of spans) assert.ok(body.match(/<w\b/g).length > 1);
    const pronouns = [...xml.matchAll(/<w xml:id="(w\d+)"[^>]*corresp="#(m\d+)">([^<]+)<\/w>/g)];
    assert.deepEqual(pronouns.map(m => m.slice(1)), [
        ['w6', 'm1', 'se'], ['w18', 'm1', 'il'], ['w95', 'm5', 'il'], ['w234', 'm16', 'Elle'], ['w287', 'm18', 'il']
    ]);
    assert.ok(phrases.includes('une fille'));
    assert.match(spans[0][2], /ana="\/id\/sense\/fr\/noun\/archevêque\/s1"/);
});
