import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadResourceIndex } from '../src/services/resources.js';
import { createSearch } from '../src/services/resourceSearch.js';

test('search resolves local resources and authorities without fetching external URLs or scanning tokens', async t => {
    t.mock.method(globalThis, 'fetch', async path => {
        assert.ok(path.startsWith('/') && !path.endsWith('.xml'));
        return new Response(await readFile(new URL('../public' + path, import.meta.url)));
    });
    const index = await loadResourceIndex();
    const lookup = t.mock.fn(async path => path === '/id/occurrence/w9'
        ? { path, label: 'archevêque', id: 'w9', kind: 'occurrence' } : undefined);
    const search = createSearch(index, { resolve: lookup }, [
        { path: '/id/expression/m1', id: 'm1', label: "l'archevêque de Besançon", kind: 'persName' }
    ]);
    const origin = 'https://reader.example';
    const paths = async q => (await search(q, origin)).map(r => r.path);
    for (const id of ['Q9711', 'wd:Q9711', 'http://www.wikidata.org/entity/Q9711',
        'https://www.wikidata.org/wiki/Q9711', 'https://viaf.org/viaf/29529595', '/id/person/Q9711']) {
        assert.deepEqual(await paths(id), ['/id/person/Q9711']);
    }
    assert.equal((await search('c1', origin))[0].label, "L'archevêque de Besançon (Balzac)");
    for (const alias of ['c1', 'archeveque-besancon', 'token:person:archeveque-besancon',
        '/id/character/fr/archeveque-besancon', 'urn:denfert:character:fr:archeveque-besancon']) {
        assert.deepEqual(await paths(alias), ['/id/character/c1']);
    }
    assert.deepEqual(await paths('type:person:archbishop'), ['/id/concept/person/archbishop']);
    assert.deepEqual(await paths('urn:denfert:type:person:archbishop'), ['/id/concept/person/archbishop']);
    assert.deepEqual(await paths(origin + '/id/class/lexeme?language=fr&pos=NOUN'), ['/id/class/lexeme?language=fr&pos=NOUN']);
    assert.deepEqual(await paths('/id/lexeme/fr/noun/archevêque'), [encodeURI('/id/lexeme/fr/noun/archevêque')]);
    assert.deepEqual(await paths('/id/language/fr'), ['/id/language/fr']);
    assert.deepEqual(await paths('/'), ['/']);
    assert.deepEqual(await paths('/id/%zz'), []);
    assert.deepEqual(await paths('https://other.example/id/person/Q9711'), []);
    assert.deepEqual(await paths('   '), []);
    assert.ok((await paths('Madame Watteville')).includes('/id/character/c2'));
    const matches = await search('ARCHEVEQUE', origin);
    assert.equal(matches[0].kind, 'lexeme');
    for (const kind of ['character', 'sense', 'persName', 'concept']) assert.ok(matches.some(r => r.kind === kind));
    assert.equal(lookup.mock.callCount(), 0);
    assert.deepEqual(await paths('/id/occurrence/w9?view=read'), ['/id/occurrence/w9?view=read']);
    assert.deepEqual(await paths('w9999999'), []);
});
