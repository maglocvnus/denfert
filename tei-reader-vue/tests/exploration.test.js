import test from 'node:test';
import assert from 'node:assert/strict';
import { canonicalUri, parseHistory, remember } from '../src/services/exploration.js';

const work = { kind: 'work', path: '/id/work/Q2740921', id: 'wd:Q2740921', label: 'Albert Savarus' };
const nouns = { kind: 'class', path: '/id/class/lexeme', id: 'class:lexeme', label: 'Lexemes' };

test('canonical URI uses only the identity and preserves encoded characters', () => {
    const origin = 'https://example.org';
    assert.equal(canonicalUri(work, origin), origin + work.path);
    assert.equal(canonicalUri({path:'/'}, origin), origin + '/');
    const path = '/id/lexeme/fr/noun/archev%C3%AAque';
    assert.equal(canonicalUri({path}, origin), origin + path);
});

test('recent resources retain the latest full location per identity across reloads', () => {
    const filtered = nouns.path + '?language=fr&pos=NOUN&page=2';
    const reading = work.path + '?view=read&division=2&menu=contents';
    let history = remember([], work, work.path + '?view=graph', 'graph');
    history = remember(history, nouns, filtered, 'table');
    history = remember(history, work, reading, 'read');
    const restored = parseHistory(JSON.stringify(history));
    assert.deepEqual(restored.map(item => item.fullPath), [reading, filtered]);
    assert.equal(restored[0].view, 'read');
});

test('history is bounded and rejects invalid or mismatched locations', () => {
    let history = [];
    for (let i = 1; i <= 35; i++) {
        const path = '/id/occurrence/w' + i;
        history = remember(history, { path, id: 'w' + i, label: 'le', kind: 'occurrence' }, path, 'table');
    }
    assert.equal(history.length, 30);
    assert.equal(history.at(-1).id, 'w6');
    assert.deepEqual(parseHistory('invalid'), []);
    assert.deepEqual(parseHistory(null), []);
    const bad = ['//example.org', 'https://example.org/', '/search', '/id/work/other'];
    assert.deepEqual(parseHistory(JSON.stringify(bad.map(fullPath => ({...history[0], fullPath})))), []);
});
