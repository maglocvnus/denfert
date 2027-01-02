import test from 'node:test';
import assert from 'node:assert/strict';
import { readerMatcher } from '../src/services/readerHighlights.js';

function token(ana) {
    const attrs = { 'xml:id': 'w9', lemma: 'archevêque', pos: 'NOUN', ana };
    return {
        getAttribute: key => attrs[key],
        closest: () => ({ getAttribute: key => ({ 'xml:id': 'm1', ref: '/id/character/c1' })[key] })
    };
}
const word = token('/id/sense/fr/noun/archevêque/s1');
const lexeme = { kind: 'lexeme', id: 'lexeme:fr:noun:archevêque', record: { pos: 'NOUN' } };
const sense = { kind: 'sense', id: 'sense:fr:noun:archevêque:s1' };

test('reader highlights respect language and explicitly assigned senses', () => {
    assert.ok(readerMatcher(lexeme, 'fr')(word));
    assert.ok(!readerMatcher(lexeme, 'de')(word));
    const concept = { kind: 'concept', links: [{ label: 'Lexicalised by', other: sense }] };
    for (const node of [sense, concept]) {
        const matches = readerMatcher(node, 'fr');
        assert.ok(matches(word));
        assert.ok(!matches(token()));
        assert.ok(!matches(token('/id/sense/fr/noun/archevêque/s2')));
        assert.ok(!matches(token('/id/sense/fr/noun/évêque/s1')));
    }
});

test('affix, reference and token highlights follow the respective links', () => {
    const prefix = { kind: 'lexeme', record: { pos: 'PREFIX' }, links: [{ label: 'Component of', other: lexeme }] };
    assert.ok(readerMatcher(prefix, 'fr')(word));
    assert.ok(readerMatcher({ kind: 'expression', id: 'm1' }, 'fr')(word));
    assert.ok(readerMatcher({ kind: 'character', path: '/id/character/c1' }, 'fr')(word));
    assert.ok(readerMatcher({ kind: 'occurrence', id: 'w9' }, 'fr')(word));
    assert.ok(!readerMatcher({ kind: 'occurrence', id: 'w10' }, 'fr')(word));
    assert.equal(readerMatcher(null, 'fr'), null);
});

test('a pronoun highlights with its resolved character in People mode', () => {
    const pronoun = { getAttribute: () => null, closest: () => null };
    const groups = new Map([[pronoun, { key: 'c1' }]]);
    const matches = id => readerMatcher({ kind: 'character', path: '/id/character/' + id }, 'fr', groups);
    assert.ok(matches('c1')(pronoun));
    assert.ok(!matches('c2')(pronoun));
});

test('both words of an indirect expression highlight with its resolved character', () => {
    const span = { getAttribute: () => null };
    const groups = new Map([[span, { key: 'c2' }]]);
    const matches = readerMatcher({ kind: 'character', path: '/id/character/c2' }, 'fr', groups);
    for (const id of ['w31', 'w32']) {
        assert.ok(matches({ getAttribute: key => key === 'xml:id' ? id : null, closest: () => span }));
    }
});
