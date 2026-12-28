import test from 'node:test';
import assert from 'node:assert/strict';
import { catalogueAuthors, worksBy } from '../src/authors.js';

test('authors appear once, sorted by surname, and filter the catalogue', () => {
    const books = ['Émile Zola', 'Honoré de Balzac', 'Marcel Proust', 'Honoré de Balzac']
        .map((author, id) => ({ author, id: String(id) }));
    const authors = catalogueAuthors(books);
    assert.deepEqual(authors.map(item => item.label), ['Balzac', 'Proust', 'Zola']);
    assert.equal(authors[0].id, 'balzac');
    assert.deepEqual(worksBy(books, authors[0]), [books[1], books[3]]);
    assert.equal(worksBy(books), books);
});

test('shared surnames and existing book IDs remain distinct', () => {
    const authors = catalogueAuthors([
        { author: 'Jean Dupont', id: 'jean-dupont' },
        { author: 'Marie Dupont', id: 'dupont' },
        { id: 'unknown' }
    ]);
    assert.deepEqual(authors.map(item => item.label), ['Jean Dupont', 'Marie Dupont']);
    assert.deepEqual(authors.map(item => item.id), ['jean-dupont-2', 'marie-dupont']);
});
