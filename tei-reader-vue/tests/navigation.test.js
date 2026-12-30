import test from 'node:test';
import assert from 'node:assert/strict';
import { destinations, menus, publicPath } from '../src/navigation.js';

test('every overview and resource has a unique canonical path', () => {
    assert.deepEqual([...destinations.keys()].sort(), [
        '', 'de', 'de/texts', 'de/words', 'entities', 'entities/authors', 'entities/others', 'fr', 'fr/texts',
        'fr/words', 'knowledge-graph', 'ontology'
    ]);
});

test('texts and words are available under each language only', () => {
    const labels = path => menus.get(path).at(-1).children.map(item => item.label);
    assert.deepEqual(labels(''), ['French', 'German', 'Thesaurus', 'Prosopography', 'Knowledge Graph']);
    for (const language of ['fr', 'de']) {
        assert.deepEqual(labels(language), ['Bibliography', 'Lexicon']);
        assert.equal(destinations.get(language + '/texts').item.label, 'Bibliography');
        assert.equal(destinations.get(language + '/words').item.label, 'Lexicon');
        assert.equal(destinations.get(language).parent, '');
    }
});

test('public paths use scholarly labels while resource keys stay stable', () => {
    assert.equal(publicPath(''), '/');
    assert.equal(publicPath('ontology'), '/thesaurus');
    assert.equal(publicPath('entities'), '/prosopography');
    for (const language of ['fr', 'de']) {
        assert.equal(publicPath(language + '/texts'), '/' + language + '/bibliography');
        assert.equal(publicPath(language + '/words'), '/' + language + '/lexicon');
    }
});

test('Prosopography branches use separate registers and canonical paths', () => {
    const groups = menus.get('entities').at(-1).children;
    assert.deepEqual(groups.map(item => item.label), ['Authors', 'Others']);
    assert.deepEqual(menus.get('entities/authors').map(item => item.label),
        ['Main menu', 'Prosopography', 'Authors']);
    for (const item of groups) {
        assert.equal(publicPath(item.path), '/prosopography/' + item.group);
        assert.equal(destinations.get(item.path).parent, 'entities');
    }
});
