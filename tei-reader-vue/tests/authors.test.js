import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { authorMenus, catalogueAuthors, worksBy } from '../src/authors.js';
import { loadCatalogue } from '../src/services/catalogue.js';
import { lookupLemma } from '../src/services/lexicon.js';

test('authors use stable IDs and explicit labels, including compound surnames', () => {
    const first = { id: 'lafayette', name: 'Madame de La Fayette', label: 'La Fayette' };
    const second = { id: 'dupont', name: 'Jean Dupont', label: 'Dupont' };
    const books = [{ author: first }, { author: second }, { author: { ...first } }];
    assert.deepEqual(catalogueAuthors(books), [second, first]);
    assert.deepEqual(worksBy(books, first), [books[0], books[2]]);
    assert.equal(worksBy(books), books);
});

test('catalogues resolve their own TEI files and lexicons by language', async t => {
    t.mock.method(globalThis, 'fetch', async path =>
        new Response(await readFile(new URL('../public' + path, import.meta.url))));
    const fr = await loadCatalogue('fr');
    const de = await loadCatalogue('de');
    assert.notEqual(fr, de);
    for (const [language, books] of Object.entries({ fr, de })) {
        for (const book of books) {
            for (const { file } of book.parts ?? [book]) {
                assert.ok(file.startsWith(book.author.id + '/'));
                await access(new URL('../public/' + language + '/corpus/' + file, import.meta.url));
            }
        }
    }
    assert.ok(await lookupLemma('archevêque', 'NOUN', 'fr'));
    assert.equal(await lookupLemma('archevêque', 'NOUN', 'de'), null);
});

test('author menus sort titles without reordering the catalogue', () => {
    const author = { id: 'a', label: 'A' };
    const books = [
        { id: 'z', title: 'Zéro', author },
        { id: 'b', title: 'Bleu', author: { id: 'b1', label: 'B' } },
        { id: 'e', title: 'Été', author }
    ];
    const [first, second] = authorMenus(books, 'fr');
    assert.equal(first.path, 'fr/texts/a');
    assert.deepEqual(first.children, [{ id: 'e', label: 'Été' }, { id: 'z', label: 'Zéro' }]);
    assert.deepEqual(second.children, [{ id: 'b', label: 'Bleu' }]);
    assert.equal(books[0].id, 'z');
});
