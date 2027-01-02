import { lexemeId, senseId } from './lexicon.js';

// Retired single-word wrappers remain resolvable through their original occurrence.
const retiredSpans = { m2: 'w18', m8: 'w95', m17: 'w234', m19: 'w287' };
export function textPath(id) {
    const key = retiredSpans[id] ?? id;
    return '/id/' + (key.startsWith('m') ? 'expression/' : 'occurrence/') + key;
}
const pageSize = 16;

async function read(file) {
    const compressed = file !== 'manifest';
    const response = await fetch('/text-index/' + file + (compressed ? '.json.gz' : '.json'));
    if (!response.ok) throw new Error('Could not load the TEI index.');
    if (!compressed) return response.json();
    // Hosts can also serve the file with Content-Encoding: gzip, decoded by fetch.
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return JSON.parse(new TextDecoder().decode(bytes));
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Response(stream).json();
}

let forms;
export async function attestedForms(id) {
    forms ??= read('forms').catch(error => {
        forms = undefined;
        throw error;
    });
    return (await forms)[id] ?? [];
}

function item(id, label, context, kind) {
    return { id, label, context, path: textPath(id), kind: kind ?? (id.startsWith('m') ? 'expression' : 'occurrence') };
}

function link(other, source, target, predicate, label = predicate) {
    return { other, label, edge: { id: [source, predicate, target].join('|'), source, target, label: predicate } };
}

// Keep the large concordances outside the resident knowledge graph.
export function textIndex(index, manifest) {
    const { groups, sources, size } = manifest;

    const cache = new Map();
    async function lookup(id) {
        const number = Math.floor(Number(id.slice(1)) / size);
        if (!Number.isSafeInteger(number)) return;
        const file = id[0] + number;
        if (!manifest.shards.includes(file)) return;
        if (!cache.has(file)) {
            if (cache.size >= 4) cache.delete(cache.keys().next().value);
            cache.set(file, read(file).catch(error => {
                cache.delete(file);
                throw error;
            }));
        }
        return (await cache.get(file))[id];
    }

    // Keep the original edge direction when browsing from its target.
    function incoming(ids, target, predicate, label) {
        return Promise.all(ids.map(async id => {
            const source = await lookup(id);
            return link(item(id, source.label, source.context, source.kind), id, target, predicate, label);
        }));
    }

    async function resolve(path) {
        const match = /^\/id\/(?:(?:expression|mention)\/(m[1-9]\d*)|occurrence\/(w[1-9]\d*))$/.exec(path);
        if (!match) {
            const resource = index.resolve(path);
            const ids = manifest.directRefs?.[resource?.path];
            if (!ids?.length) return resource;
            const refs = await incoming(ids, resource.id, 'refers to', 'Is referred to by');
            return { ...resource, links: [...resource.links, ...refs] };
        }
        const id = retiredSpans[match[1]] ?? match[1] ?? match[2];
        const record = await lookup(id);
        if (!record) return;
        const [lang, workId, ownerId, file] = sources[record.source];
        const work = index.get(workId);
        const owner = index.get(ownerId);
        // The index also resolves indirect mentions for character lists and counts.
        const directRef = record.antecedent ? undefined : record.ref;
        const properties = [];
        for (const [label, text] of Object.entries({
            Language: lang, Lemma: record.lemma, 'Part of speech': record.pos,
            Features: record.msd, Sense: record.sense, Type: record.category,
            Use: record.kind === 'persName' ? (directRef ? 'Referential' : 'Non-referential') : undefined,
            Role: record.ref ? 'Mention' : undefined,
            Reference: directRef
        })) {
            if (text) properties.push({ label, text });
        }
        const links = [];
        function connect(other, predicate) {
            if (other) links.push(link(other, id, other.id, predicate));
        }
        connect(owner, 'occurs in');
        if (owner !== work) connect(work, 'occurs in');
        if (directRef) connect(index.resolve(directRef), 'refers to');
        if (record.antecedent) {
            const antecedent = await lookup(record.antecedent);
            connect(item(record.antecedent, antecedent.label, undefined, antecedent.kind), 'has antecedent');
        }
        if (record.anaphors) {
            links.push(...await incoming(record.anaphors, id, 'has antecedent', 'Is antecedent of'));
        }
        if (record.words) {
            const words = await Promise.all(record.words.map(lookup));
            words.forEach((word, i) => connect(item(record.words[i], word.label), 'contains'));
        } else {
            connect(index.get(lexemeId(lang, record)), 'has lemma');
            if (record.sense) connect(index.get(senseId(lang, record, { id: record.sense })), 'has sense');
            if (record.expression) {
                const expression = await lookup(record.expression);
                links.push(link(item(record.expression, expression.label, undefined, expression.kind), record.expression, id, 'contains', expression.kind === 'persName' ? 'Part of name' : 'Part of expression'));
            }
        }
        const to = record.division ? { ...work.to, query: { division: String(record.division) } } : undefined;
        return { ...item(id, record.label, record.context, record.kind), properties, record, links, to, work,
            sourceUrl: '/' + file + '#' + id };
    }

    function lists(resource) {
        const key = ['character','person'].includes(resource.kind)
            ? resource.path : resource.id;
        return groups[key] ?? {};
    }

    function citationTitle(id) {
        const { kind, label } = index.get(id);
        return { kind, label };
    }

    async function page(resource, kind, requested) {
        const [group, count] = lists(resource)[kind];
        const pages = Math.ceil(count / pageSize);
        const number = Math.min(pages, Math.max(1, Math.trunc(Number(requested)) || 1));
        const start = (number - 1) * pageSize;
        const rows = await read('g' + group + '-' + Math.floor(start / size));
        const predicate = { lexeme: 'has lemma', sense: 'has sense', person: 'refers to', character: 'refers to' };
        const links = rows.slice(start % size, start % size + pageSize).map(([id, label, context, source, division, textKind]) => {
            const [, work, owner] = sources[source];
            const other = item(id, label, context, textKind);
            other.citation = [citationTitle(work), owner !== work && citationTitle(owner),
                division && 'Division ' + division, id].filter(Boolean);
            return link(other, id, resource.id, predicate[resource.kind] ?? 'occurs in',
                { n: 'Has name', m: 'Has mention', e: 'Has expression', w: 'Has occurrence' }[kind]);
        });
        return { links, pages, number, count };
    }
    // Walk each top-level book once. Its nested chapters have overlapping lists.
    const books = new Map(sources.map(([lang, id]) => [id, { lang, id, label: index.get(id).label }]));
    function ranges(kind, language, work) {
        const prefix = { persName: 'n', expression: 'e', occurrence: 'w', mentions: 'm' }[kind];
        return [...books.values()].filter(b => (!language || b.lang === language) &&
            (!work || b.id === work) && groups[b.id]?.[prefix])
            .map(b => ({ ...b, group: groups[b.id][prefix][0], count: groups[b.id][prefix][1] }));
    }
    async function slice(ranges, start, limit) {
        const rows = [];
        for (const { group, count } of ranges) {
            if (start >= count) {
                start -= count;
                continue;
            }
            while (start < count && rows.length < limit) {
                const chunk = await read('g' + group + '-' + Math.floor(start / size));
                const part = chunk.slice(start % size, start % size + limit - rows.length);
                if (!part.length) throw new Error('Incomplete TEI index');
                rows.push(...part);
                start += part.length;
            }
            if (rows.length === limit) break;
            start = 0;
        }
        return Promise.all(rows.map(async ([id, label, context, source]) => {
            const [lang, work] = sources[source];
            const record = await lookup(id);
            return { ...item(id, label, context, record.kind), record, lang, book: index.get(work), referent: record.ref ? index.resolve(record.ref) : undefined };
        }));
    }
    return { resolve, lists, page, ranges, slice };
}

export async function loadTextIndex(index) {
    return textIndex(index, await read('manifest'));
}
