import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdtemp, mkdir, copyFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { catalogue as createCatalogue } from '../src/services/catalogueView.js';
import { loadResourceIndex, canRead } from '../src/services/resources.js';
import { attestedForms, loadTextIndex, textPath } from '../src/services/textResources.js';

test('TEI IDs persist through insertions, with paged reverse links and reader targets', async t => {
    const dir = await mkdtemp(join(tmpdir(), 'tei-index-'));
    t.after(() => rm(dir, { recursive: true, force: true }));
    const original = file => new URL('../' + file, import.meta.url);
    const script = join(dir, 'scripts/tei-index.py');
    const base = join(dir, 'public/fr/bibliography');
    await mkdir(base, { recursive: true });
    await mkdir(join(dir, 'scripts'));
    await mkdir(join(dir, 'public/fr/lexicon'));
    await copyFile(original('scripts/tei-index.py'), script);
    await copyFile(original('public/fr/lexicon/nouns.jsonld'), join(dir, 'public/fr/lexicon/nouns.jsonld'));
    const catalogue = JSON.parse(await readFile(original('public/fr/bibliography/bibliography.jsonld')));
    const book = catalogue['@graph'].find(node => node['@id'] === 'wd:Q2740921');
    const chapter = catalogue['@graph'].find(node => node['@id'] === '#albert-savarus-chapitre-01');
    await writeFile(join(base, 'bibliography.jsonld'), JSON.stringify({
        '@graph': [book, { ...chapter, url: 'chapter.xml' }]
    }));
    const file = join(base, 'chapter.xml');
    const xml = await readFile(original('public/fr/bibliography/' + chapter.url), 'utf8');
    // Preserve existing antecedent IDs and the gaps left by retired wrappers.
    await writeFile(join(dir, 'scripts/tei-counters.json'), '{"w":0,"m":20}');
    await writeFile(file, xml.replace(/ xml:id="w\d+"/g, ''));
    const assign = () => execFileSync('python3', [script, '--assign']);
    assign();
    assert.equal(await readFile(file, 'utf8'), xml);
    const edited = xml.replace('<s>', '<s><w pos="DET" lemma="un">Un</w>');
    await writeFile(file, edited);
    assign();
    const updated = await readFile(file, 'utf8');
    assert.ok(updated.includes('<w xml:id="w9" pos="NOUN" lemma="archevêque"'));
    assign();
    assert.equal(await readFile(file, 'utf8'), updated);

    t.mock.method(globalThis, 'fetch', async path => new Response(await readFile(
        path.startsWith('/text-index/') ? join(dir, 'public', path) : original('public' + path))));
    const index = await loadResourceIndex();
    const texts = await loadTextIndex(index);
    const data = createCatalogue(index, texts);
    const total = data.count('occurrence', 'fr');
    assert.equal(total, texts.lists(index.get(book['@id'])).w[1]);
    assert.equal(data.count('occurrence', 'de'), 0);
    const last = await data.browse('occurrence', { page: '999999' });
    const reversed = await data.browse('occurrence', { work: book['@id'], order: 'desc' });
    assert.equal(last.rows.at(-1)[0].id, reversed.rows[0][0].id);
    const mentions = await data.browse('mention', {});
    assert.equal(mentions.rows[0][1].id, 'character:c1');
    assert.deepEqual(mentions.rows.slice(0, 3).map(row => row[0].id), ['w6', 'm1', 'w18']);
    assert.equal(mentions.rows[1][1].id, 'character:c1');
    const word = await texts.resolve(textPath('w9'));
    const mention = await texts.resolve(textPath('m1'));
    assert.equal(word.label, 'archevêque');
    const forms = await attestedForms('lexeme:fr:noun:archevêque');
    assert.ok(forms.some(row => row.form === 'archevêque' && row.first === 'w9' && row.msd === 'Number=Sing'));
    assert.equal(forms.reduce((sum, row) => sum + row.count, 0),
        texts.lists(index.get('lexeme:fr:noun:archevêque')).w[1]);
    assert.equal(mention.label, "l'archevêque de Besançon");
    assert.equal(word.to.query.division, '1');
    assert.ok(canRead(mention));
    assert.equal(mention.links.filter(link => link.label === 'contains').length, 4);
    for (const kind of ['lexeme', 'sense', 'mention', 'chapter', 'work']) {
        assert.ok(word.links.some(link => link.other.kind === kind), kind);
    }
    const character = mention.links.find(link => link.label === 'refers to').other;
    assert.equal(character.id, 'character:c1');
    for (const id of ['w6', 'w18']) {
        const occurrence = await texts.resolve(textPath(id));
        assert.equal(occurrence.links.find(l => l.label === 'has antecedent').other.id, 'm1');
        assert.ok(!occurrence.links.some(l => l.label === 'refers to'));
        assert.ok(!occurrence.properties.some(p => p.label === 'Reference'));
        assert.equal(occurrence.record.ref, character.path);
    }
    assert.equal((await texts.resolve('/id/mention/m2')).path, textPath('w18'));
    const references = await texts.page(character, 'm', 1);
    assert.equal(references.count, 3);
    assert.deepEqual(references.links.map(l => l.other.id), ['w6', 'm1', 'w18']);
    const demonstrative = await texts.resolve(textPath('m4'));
    assert.deepEqual(demonstrative.record.words, ['w31', 'w32']);
    assert.equal(demonstrative.links.find(l => l.label === 'has antecedent').other.id, 'm3');
    assert.ok(!demonstrative.links.some(l => l.label === 'refers to'));
    const baronne = await texts.page(index.get('character:c2'), 'm', 1);
    assert.equal(baronne.count, 8);
    const apposition = await texts.resolve(textPath('m20'));
    assert.deepEqual(apposition.record.words, Array.from({ length: 9 }, (_, i) => 'w' + (33 + i)));
    assert.equal(apposition.links.find(l => l.label === 'has antecedent').other.id, 'm4');
    assert.ok(!apposition.links.some(l => l.label === 'refers to'));
    assert.ok(baronne.links.some(l => l.other.id === 'm20'));
    assert.ok(baronne.links.some(l => l.other.id === 'm4'));
    const second = await texts.page(index.get(book['@id']), 'w', 2);
    assert.equal(second.links[0].other.id, 'w16');
    assert.equal(await texts.resolve('/id/mention/w9'), undefined);
    assert.equal(await texts.resolve('/id/occurrence/w9999999'), undefined);
    await writeFile(file, updated.replace('lemma="il" corresp="#m1"', 'lemma="il" ' + 'ref="/id/character/c1"'));
    assign();
    const direct = await (await loadTextIndex(index)).resolve(textPath('w18'));
    assert.equal(direct.links.find(l => l.label === 'refers to').other, character);
    assert.ok(!direct.links.some(l => l.label === 'has antecedent'));
    for (const target of ['w18', 'm999']) {
        await writeFile(file, updated.replace('lemma="il" corresp="#m1"', 'lemma="il" ' + 'corresp="#' + target + '"'));
        assert.throws(() => execFileSync('python3', [script], { stdio: 'pipe' }), /Invalid or cyclic antecedent/);
    }
});
