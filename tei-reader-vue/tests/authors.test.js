import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { authorMenus, branchWorks, bibliographyStacks, catalogueAuthors, worksBy } from '../src/authors.js';
import { bibliographyBooks, loadBibliography, loadCatalogue, withHasPart } from '../src/services/catalogue.js';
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
    const french = await loadBibliography('fr');
    const studies = french['@graph'].find(node => node['@id'] === 'wd:Q19363291');
    assert.deepEqual(studies.hasPart, ['wd:Q19363249', 'wd:Q19363281', 'wd:Q19363290']);
    assert.deepEqual((await loadBibliography('de'))['@graph'], []);
    const paths = fetch.mock.calls.map(call => call.arguments[0]);
    for (const language of ['fr', 'de']) {
        assert.ok(paths.includes('/' + language + '/bibliography/bibliography.jsonld'));
    }
    assert.deepEqual(de, []);
    function files(node) {
        return node.parts ? node.parts.flatMap(files) : [node];
    }
    for (const [language, books] of Object.entries({ fr, de })) {
        for (const book of books) {
            for (const { file } of files(book)) {
                assert.ok(file.startsWith('tei/' + book.author.id + '/'));
                await access(new URL('../public/' + language + '/bibliography/' + file, import.meta.url));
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

test('French books resolve author names and multipart order independently of graph order', async () => {
    const read = async path => JSON.parse(await readFile(new URL('../public/' + path, import.meta.url)));
    const data = await read('fr/bibliography/bibliography.jsonld');
    const people = await read('prosopography/authors.jsonld');
    data['@graph'].reverse();
    const books = bibliographyBooks(data, people['@graph']);
    assert.deepEqual(books.find(b => b.id === 'FRA00501_Balzac').author,
        { id: 'balzac', name: 'Honoré de Balzac', label: 'Balzac' });
    const swann = books.find(b => b.id === 'FRA03601_Proust');
    assert.deepEqual(swann.parts.map(p => [p.n, p.divisions]), [['I', 5], ['II', 1], ['III', 1]]);
    assert.throws(() => bibliographyBooks(data, []), /Unknown author/);
});

test('hasPart is derived once per direct child, in position order, without editing the source', () => {
    const source = { '@graph': [
        { '@id': 'second', isPartOf: 'parent', position: 2 },
        { '@id': 'parent', isPartOf: 'root' },
        { '@id': 'first', isPartOf: ['parent', 'parent'], position: 1 },
        { '@id': 'root' }
    ] };
    const result = withHasPart(source);
    assert.deepEqual(result['@graph'][1].hasPart, ['first', 'second']);
    assert.deepEqual(result['@graph'][3].hasPart, ['parent']);
    assert.equal(source['@graph'][1].hasPart, undefined);
    assert.deepEqual(withHasPart(result), result);
});

test('bibliography stacks follow literary collections from the author to each readable work', async () => {
    const read = async path => JSON.parse(await readFile(new URL('../public/' + path, import.meta.url)));
    const data = await read('fr/bibliography/bibliography.jsonld');
    const people = await read('prosopography/authors.jsonld');
    const books = bibliographyBooks(data, people['@graph']);
    const authors = authorMenus(books, 'fr', withHasPart(data)['@graph']);
    const stacks = bibliographyStacks(authors);
    const trail = id => stacks.get(id).map(item => item.label);
    assert.deepEqual(trail('FRA00502_Balzac'), ['Balzac', 'La Comédie humaine', 'Études de mœurs',
        'Scènes de la vie parisienne', 'Les Parents pauvres']);
    assert.equal(trail('FRA00501_Balzac').at(-1), 'Scènes de la vie privée');
    assert.equal(trail('FRA00503_Balzac').at(-1), 'Scènes de la vie de campagne');
    assert.deepEqual(trail('FRA01302_Flaubert'), ['Flaubert']);
    assert.deepEqual(trail('FRA03601_Proust'), ['Proust', 'À la recherche du temps perdu']);
    for (const book of books) {
        const parent = stacks.get(book.id).at(-1);
        assert.equal(stacks.get(parent.path).at(-1), parent);
        assert.ok(parent.children.some(child => child.id === book.id && !child.children));
    }
});

test('direct TEI URLs retain work routes and keep unlinked works out of the reader', () => {
    const author = { '@id': 'wd:Q9711', identifier: 'balzac', name: 'Honoré de Balzac', familyName: 'de Balzac' };
    const work = { '@type': 'CreativeWork', '@id': 'wd:Q2740921', author: author['@id'],
        identifier: 'FRA00501_Balzac', name: 'Albert Savarus', datePublished: '1842' };
    assert.deepEqual(bibliographyBooks({ '@graph': [work] }, [author]), []);
    const url = 'tei/example.xml';
    const [book] = bibliographyBooks({ '@graph': [{ ...work, url }] }, [author]);
    assert.equal(book.file, url);
    assert.equal(book.id, work.identifier);
    assert.equal(book.workId, work['@id']);
});

test('author tables follow graph order, scope and nested collection membership', () => {
    const books = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
    const subset = { children: [{ children: [{ id: 'b' }] }, { id: 'a' }] };
    const author = { children: [subset, { id: 'b' }, { id: 'c' }] };
    assert.deepEqual(branchWorks(subset, books), [books[1], books[0]]);
    assert.deepEqual(branchWorks(author, books), [books[1], books[0], books[2]]);
    assert.deepEqual(branchWorks({ children: [] }, books), []);
});
