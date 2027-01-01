import { mkdirSync, readFileSync, renameSync, rmdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { languages } from '../src/navigation.js';

const project = fileURLToPath(new URL('../', import.meta.url));
const read = file => JSON.parse(readFileSync(file, 'utf8'));
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function characterState(root = project) {
    const counter = join(root, 'scripts/character-counter.json');
    const { nextCharacterId } = read(counter);
    if (!Number.isSafeInteger(nextCharacterId) || nextCharacterId < 1) throw Error('Invalid character counter');
    const registers = new Map();
    const ids = new Set();
    const aliases = new Map();
    for (const { code } of languages) {
        const file = join(root, 'public', code, 'bibliography/characters.jsonld');
        const doc = read(file);
        registers.set(code, { file, doc });
        for (const { identifier: id, '@id': uri, slug } of doc['@graph']) {
            if (!/^c[1-9]\d*$/.test(id) || uri !== '/id/character/' + id || ids.has(id))
                throw Error('Invalid or duplicate character ID: ' + id);
            if (Number(id.slice(1)) >= nextCharacterId) throw Error('Character counter behind ' + id);
            if (!slug || !slugPattern.test(slug) || /^c\d+$/.test(slug) || aliases.has(slug))
                throw Error('Invalid or duplicate character alias: ' + slug);
            aliases.set(slug, uri);
            ids.add(id);
        }
    }
    return { counter, nextCharacterId, registers, aliases };
}

function save(file, data) {
    const temp = file + '.' + process.pid + '.tmp';
    writeFileSync(temp, JSON.stringify(data, null, 2) + '\n');
    renameSync(temp, file);
}

export function addCharacter({ name, lang = 'fr', slug }, root = project) {
    name = name?.trim();
    if (!name) throw Error('Supply --name "Character name"');
    const explicitSlug = slug !== undefined;
    slug ??= name.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
        .replace(/œ/g, 'oe').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (!slugPattern.test(slug) || /^c\d+$/.test(slug)) throw Error('Supply a descriptive --slug in lowercase ASCII');
    const lock = join(root, 'scripts/character-counter.lock');
    mkdirSync(lock);
    try {
        const { counter, nextCharacterId, registers, aliases } = characterState(root);
        if (!registers.has(lang)) throw Error('Unknown register: ' + lang);
        if (aliases.has(slug)) throw Error('Alias already registered at ' + aliases.get(slug) + '. Use --slug for a distinct character.');
        const { file, doc } = registers.get(lang);
        if (!explicitSlug && [...registers.values()].some(r => r.doc['@graph'].some(c => c.name === name)))
            throw Error('Name already registered. Use --slug for a distinct character.');
        const identifier = 'c' + nextCharacterId;
        const uri = '/id/character/' + identifier;
        doc['@graph'].push({ '@id': uri, '@type': 'Person', identifier, name, slug });
        // Reserve first so an interrupted write can leave a gap but never reissue an ID.
        save(counter, { nextCharacterId: nextCharacterId + 1 });
        save(file, doc);
        return uri;
    } finally {
        rmdirSync(lock);
    }
}
