import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { addCharacter, characterState } from '../scripts/character-ids.js';

test('character IDs span languages, survive deletion and reject collisions', t => {
    const root = mkdtempSync(join(tmpdir(), 'characters-'));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    mkdirSync(join(root, 'scripts'));
    writeFileSync(join(root, 'scripts/character-counter.json'), '{"nextCharacterId":6}');
    const file = lang => join(root, 'public', lang, 'bibliography/characters.jsonld');
    for (const lang of ['de', 'fr']) {
        mkdirSync(join(root, 'public', lang, 'bibliography'), { recursive: true });
        writeFileSync(file(lang), '{"@graph":[]}');
    }
    assert.equal(addCharacter({ name: 'Émile' }, root), '/id/character/c6');
    const french = JSON.parse(readFileSync(file('fr')));
    assert.equal(french['@graph'][0].slug, 'emile');
    assert.throws(() => addCharacter({ name: 'Emile', lang: 'de' }, root), /already registered/);
    writeFileSync(file('fr'), '{"@graph":[]}');
    assert.equal(addCharacter({ name: 'Hans', lang: 'de' }, root), '/id/character/c7');
    writeFileSync(file('fr'), readFileSync(file('de')));
    assert.throws(() => characterState(root), /duplicate character ID/);
});
