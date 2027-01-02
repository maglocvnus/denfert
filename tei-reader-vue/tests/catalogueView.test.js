import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { catalogue, classes, dataset, languageNodes, pageSize } from '../src/services/catalogueView.js';
import { loadResourceIndex } from '../src/services/resources.js';

test('dataset, class and language addresses resolve independently of ontology concepts', async t => {
    t.mock.method(globalThis, 'fetch', async file =>
        new Response(await readFile(new URL('../public' + file, import.meta.url))));
    const index = await loadResourceIndex();
    for (const node of [dataset, ...classes, ...languageNodes]) {
        assert.equal(index.resolve(node.path), node);
        assert.equal(index.get(node.id), node);
    }
    assert.notEqual(index.resolve('/id/class/person'), index.resolve('/id/concept/person/person'));
    const data = catalogue(index, {});
    const nouns = await data.browse('lexeme', { language: 'fr', pos: 'NOUN', q: 'ARCHEVEQUE' });
    assert.deepEqual(nouns.rows.map(row => row[0].label), ['archevêque']);
    assert.equal(nouns.rows[0][1].path, '/id/language/fr');
    const works = await data.browse('work', { sort: '3', order: 'desc' });
    assert.equal(works.rows.at(-1)[3], undefined);
    assert.ok(works.rows[0][3] >= works.rows[1][3]);
    assert.equal(data.count('chapter', 'fr'), data.count('chapter'));
    const german = await data.browse('lexeme', { language: 'de', q: 'Figur' });
    const figur = german.rows.find(row => row[0].label === 'Figur');
    assert.equal(figur[1].path, '/id/language/de');
    assert.equal(figur[3], 2);
    const page = await data.browse('lexeme', {page: '2'});
    assert.equal(page.rows.length, pageSize);
    assert.equal(page.page, 2);
});
