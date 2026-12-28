import test from 'node:test';
import assert from 'node:assert/strict';
import { destinations, menus } from '../src/navigation.js';

test('every overview and resource has a unique canonical path', () => {
    assert.deepEqual([...destinations.keys()].sort(), [
        '', 'de', 'de/texts', 'de/words', 'entities', 'fr', 'fr/texts',
        'fr/words', 'languages', 'ontology', 'texts', 'words'
    ]);
});

test('both sidebar paths lead to the same resource with a language-first default', () => {
    for (const language of ['fr', 'de']) {
        for (const collection of ['texts', 'words']) {
            const path = language + '/' + collection;
            for (const menu of [language, collection]) {
                assert.ok(menus.get(menu).at(-1).children.some(item => item.path === path));
            }
            assert.equal(destinations.get(path).parent, language);
        }
    }
});
