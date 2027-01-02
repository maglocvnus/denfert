import { normalize } from './catalogueView.js';
import { loadResourceIndex, types } from './resources.js';
import { loadTextIndex, textPath } from './textResources.js';

export const typeNames = { ...types, class: 'Resource class', language: 'Language', dataset: 'Dataset' };
const fold = text => normalize(text).replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
const list = value => value == null ? [] : [].concat(value);

function describe(node) {
    const r = node.record ?? {};
    const parent = node.links?.find(l => ['appears in', 'part of', 'Author'].includes(l.label));
    const source = node.book ?? node.work ?? parent?.other;
    const title = source && { kind: source.kind, label: source.label };
    const detail = node.kind === 'persName' || node.kind === 'expression' || node.kind === 'occurrence'
        ? [title, node.id]
        : [title, r.inLanguage, r.pos, r.datePublished, r.birthDate?.slice(0,4)];
    return { label: node.label, kind: node.kind, path: node.path, detail: detail.filter(Boolean) };
}

function entry(node) {
    const record = node.record ?? {};
    const ids = [node.id, record.identifier, record.id, record.legacyId, node.code, ...list(record.sameAs)];
    if (record.slug) ids.push(record.slug, 'token:person:' + record.slug);
    if (node.legacyPath) {
        const legacy = node.legacyPath.slice('/id/'.length).replaceAll('/', ':');
        ids.push(legacy, 'urn:denfert:' + legacy);
    }
    if (node.id.startsWith('wd:')) ids.push(node.id.slice(3));
    if (['character', 'person'].includes(node.kind)) ids.push('token:person:' + record.identifier);
    if (['concept', 'character'].includes(node.kind)) ids.push('urn:denfert:' + node.id);
    const aliases = list(record.alternateName);
    if (node.kind === 'concept') {
        for (const link of node.links) {
            if (link.edge.kind === 'denotation') aliases.push(link.other.record.lemma);
        }
    }
    return {
        result: describe(node), name: fold(node.label),
        aliases: aliases.map(label => ({ label, name: fold(label) })),
        ids: ids.filter(id => typeof id === 'string').map(id => id.toLowerCase())
    };
}

// Resolve known local identities only. Never send a pasted URL to another host.
export function createSearch(index, texts, passages = []) {
    const entries = [...index.all, ...passages].map(entry);
    const paths = new Map(entries.map(e => [e.result.path, e.result]));
    for (const node of index.all) {
        if (node.legacyPath) paths.set(node.legacyPath, paths.get(node.path));
    }
    async function search(input, origin) {
        const raw = input.trim();
        if (!raw) return [];
        let key = raw;
        let suffix = '';
        if (raw.startsWith('/') || /^https?:\/\//i.test(raw)) {
            let url;
            try { url = new URL(raw, origin); } catch { return []; }
            if (url.origin === origin) {
                try {
                    key = url.pathname.split('/').map(part => encodeURIComponent(decodeURIComponent(part))).join('/');
                } catch { return []; }
                suffix = url.search;
                const local = paths.get(key);
                if (local) return [{ ...local, path: local.path + suffix }];
                if (!/^\/id\/(occurrence\/w|(?:expression|mention)\/m)[1-9]\d*$/.test(key)) return [];
                key = key.split('/').at(-1);
            } else if (url.hostname === 'www.wikidata.org' || url.hostname === 'wikidata.org') {
                const wikidata = /^\/(?:entity|wiki)\/(Q\d+)\/?$/i.exec(url.pathname);
                if (wikidata) key = 'wd:' + wikidata[1];
            }
        }
        if (/^[wm][1-9]\d*$/i.test(key)) {
            const path = textPath(key.toLowerCase());
            const resource = await texts.resolve(path);
            return resource ? [{ ...describe(resource), path: resource.path + suffix }] : [];
        }
        const id = key.toLowerCase();
        const exact = entries.filter(e => e.ids.includes(id));
        if (exact.length && /[:/#]|^q\d+$/i.test(key)) {
            return exact.map(e => e.result);
        }
        if (/^(https?:|urn:|\/\/)/.test(id)) return [];
        const q = fold(key);
        if (!q) return [];
        const matches = [];
        for (const e of entries) {
            const alias = e.aliases.find(a => a.name.includes(q));
            const rank = e.name === q ? 0 : e.ids.includes(id) ? 1 :
                e.name.startsWith(q) ? 2 : e.name.includes(q) ? 3 : alias ? 4 :
                (id.includes(':') || id.length >= 3) && e.ids.some(value => value.startsWith(id)) ? 5 : -1;
            if (rank < 0) continue;
            const detail = rank === 4 ? ['Via ' + alias.label] : e.result.detail;
            matches.push({ ...e.result, detail, rank });
        }
        return matches.sort((a,b) => a.rank - b.rank || a.label.localeCompare(b.label, 'fr'));
    }
    return search;
}

let pending;
async function prepare() {
    const index = await loadResourceIndex();
    const texts = await loadTextIndex(index);
    const ranges = [...texts.ranges('expression'), ...texts.ranges('mentions')];
    const passages = await texts.slice(ranges, 0, ranges.reduce((sum, r) => sum + r.count, 0));
    return createSearch(index, texts, [...new Map(passages.map(item => [item.id, item])).values()]);
}

export async function searchResources(input) {
    pending ??= prepare().catch(error => {
        pending = undefined;
        throw error;
    });
    return (await pending)(input, window.location.origin);
}
