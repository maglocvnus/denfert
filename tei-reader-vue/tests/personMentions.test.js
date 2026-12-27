import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { indexPersonMentions } from '../src/services/persons.js';

test('People mode resolves individual references to local keys and groups repeated mentions', async () => {
    const persons = JSON.parse(await readFile(new URL('../public/entities/persons.json', import.meta.url)));
    const key = 'archeveque-besancon';
    const words = [
        'token:person:' + key, 'token:person:' + key, 'type:person:' + key,
        'token:place:' + key, 'token:person:', null
    ].map(ref => ({
        getAttribute: name => name === 'corresp' ? ref : null,
        closest: () => null
    }));
    const element = { getElementsByTagNameNS: () => words };
    const mentions = indexPersonMentions([{ element }]);
    const group = mentions.get(words[0]);
    assert.equal(group.key, key);
    assert.ok(Object.hasOwn(persons, group.key));
    assert.equal(group.first, words[0]);
    assert.equal(mentions.get(words[1]), group);
    for (const word of words.slice(2)) assert.ok(!mentions.has(word));
});
