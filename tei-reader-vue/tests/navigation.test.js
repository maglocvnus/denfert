import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createMemoryHistory, createRouter } from 'vue-router';
import { legacyRoutes, legacyEntry } from '../src/services/legacyRoutes.js';
import { loadResourceIndex } from '../src/services/resources.js';
import { catalogue } from '../src/services/catalogueView.js';

function browser(index) {
    const router = createRouter({ history: createMemoryHistory(), routes: [
        ...legacyRoutes({}), { path: '/', component: {} }, { path: '/id/:path+', component: {} }
    ] });
    router.beforeEach(to => to.meta.legacy ? legacyEntry(index, to) : undefined);
    return async url => {
        await router.push(url);
        return router.currentRoute.value;
    };
}

test('legacy graph bookmarks select the home graph and retain the entity', async () => {
    const open = browser();
    assert.equal((await open('/knowledge-graph')).fullPath, '/?view=graph');
    const selected = await open('/knowledge-graph?entity=wd:Q2740921#selection');
    assert.equal(selected.path, '/');
    assert.deepEqual(selected.query, { view: 'graph', entity: 'wd:Q2740921' });
    assert.equal(selected.hash, '#selection');
});

test('old menus open the matching language, class or filtered class', async () => {
    const open = browser();
    for (const [path, expected] of Object.entries({
        browse: '/', languages: '/id/class/language', texts: '/id/class/work', words: '/id/class/lexeme',
        ontology: '/id/class/concept', thesaurus: '/id/class/concept',
        entities: '/id/class/person', prosopography: '/id/class/person'
    })) assert.equal((await open('/' + path)).fullPath, expected);
    for (const code of ['fr','de']) {
        assert.equal((await open('/' + code)).path, '/id/language/' + code);
        for (const segment of ['corpus','texts','bibliography','words','lexicon']) {
            const kind = ['words','lexicon'].includes(segment) ? 'lexeme' : 'work';
            const to = await open('/' + code + '/' + segment + '?view=graph');
            assert.equal(to.path, '/id/class/' + kind);
            assert.deepEqual(to.query, { view: 'graph', language: code });
        }
    }
});

test('legacy reader, register and collection links use catalogue identities', async t => {
    t.mock.method(globalThis, 'fetch', async file =>
        new Response(await readFile(new URL('../public' + file, import.meta.url))));
    const index = await loadResourceIndex();
    const open = browser(index);
    const data = catalogue(index, {});
    for (const base of ['/entities','/prosopography']) {
        for (const group of ['authors','others']) {
            const to = await open(base + '/' + group);
            assert.equal(to.path, '/id/class/person');
            assert.equal(to.query.group, group);
            const register = JSON.parse(await readFile(new URL('../public/prosopography/' + group + '.jsonld', import.meta.url)));
            const people = register['@graph'].filter(p => p['@type'] === 'Person');
            const results = await data.browse('person', to.query);
            assert.deepEqual(new Set(results.rows.map(row => row[0].id)), new Set(people.map(p => p['@id'])));
            for (const p of people) assert.equal((await open(base + '/' + p.identifier)).path, index.get(p['@id']).path);
        }
    }
    for (const segment of ['corpus','bibliography','texts']) {
        const base = '/fr/' + segment + '/';
        assert.equal((await open(base + 'balzac')).path, '/id/person/Q9711');
        const old = base + 'FRA00501_Balzac';
        const to = await open(old + '?division=37&menu=contents/20#passage');
        assert.equal(to.path, '/id/work/Q2740921');
        assert.equal(to.hash, '#passage');
        assert.deepEqual(to.query, { view:'read', division:'37', menu:'contents/20' });
        assert.equal((await open(old + '?division=1&character=archeveque-besancon')).query.character, 'archeveque-besancon');
        assert.equal((await open(old + '?view=graph')).query.view, 'graph');
        assert.ok((await open(base + 'unknown')).meta.legacy);
    }
    for (const c of index.all.filter(n => n.kind === 'collection' && n.to)) {
        assert.equal((await open('/fr/bibliography/' + c.to.params.id + '?menu=' + c.to.query.menu)).path, c.path);
    }
    const character = index.get('character:fr:archeveque-besancon');
    assert.deepEqual(index.firstAppearance(character), { path:'/id/work/Q2740921',
        query:{ division:'1', character:'archeveque-besancon', view:'read' } });
});
