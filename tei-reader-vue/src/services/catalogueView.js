import { senseDefinition } from './resourceDisplay.js';
import { lexemeId } from './lexicon.js';
import { languages } from '../navigation.js';
import { entities } from './knowledgeGraph.js';

export const sections = [
    ['Texts', ['collection', 'work', 'chapter']],
    ['People', ['person', 'character']],
    ['Language', ['lexeme', 'sense', 'occurrence', 'persName', 'expression']],
    ['Knowledge organisation', ['concept', 'language']]
];
export const names = { ...entities, language: 'Languages', occurrence: 'Word occurrences', persName: 'Names', expression: 'Expressions' };
export const dataset = { kind: 'dataset', label: 'Res Maglocuni', id: 'dataset', path: '/' };
export const classes = sections.flatMap(([, kinds]) => kinds.map(kind => ({
    id: 'class:' + kind, kind: 'class', key: kind, label: names[kind], path: '/id/class/' + kind
})));
export const languageNodes = languages.map(({ code, label }) => ({
    id: 'language:' + code, kind: 'language', code, label, path: '/id/language/' + code
}));
const roots = new Map([dataset, ...classes, ...languageNodes].map(node => [node.path, node]));
export const catalogueRoot = path => roots.get(path);

export const multilingual = ['work', 'chapter', 'lexeme', 'sense', 'persName', 'expression', 'occurrence'];
export const textual = ['persName', 'expression', 'occurrence'];
export const columns = {
    work: ['Title', 'Author', 'Language', 'Published'],
    collection: ['Collection', 'Author', 'Part of'],
    chapter: ['Title', 'Work', 'Position'],
    character: ['Name', 'Appears in', 'Classification'],
    person: ['Name', 'Born', 'Died', 'Classification'],
    concept: ['Concept', 'Definition', 'Broader concept'],
    lexeme: ['Lemma', 'Language', 'Part of speech', 'Senses'],
    sense: ['Sense', 'Lexeme', 'Definition', 'Concept'],
    language: ['Language', 'Code', 'Works', 'Lexemes'],
    occurrence: ['Form', 'Lemma', 'Work', 'Context'],
    persName: ['Name', 'Referent', 'Work', 'Context'],
    expression: ['Expression', 'Referent', 'Work', 'Context']
};
export const normalize = value => String(value).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const collator = new Intl.Collator('fr', { numeric: true, sensitivity: 'base' });
export const pageSize = 12;

export function catalogue(index, texts) {
    const byKind = new Map(classes.map(c => [c.key, index.all.filter(n => n.kind === c.key)]));
    byKind.set('language', languageNodes);
    const related = (n, label) => n.links.filter(l => l.label === label).map(l => l.other);
    function workOf(n) {
        while (n?.kind === 'chapter') n = related(n, 'part of')[0];
        return n;
    }
    const lang = n => workOf(n)?.record?.inLanguage;
    function count(kind, language) {
        if (textual.includes(kind)) return texts.ranges(kind, language).reduce((sum, b) => sum + b.count, 0);
        return byKind.get(kind).filter(n => !language || lang(n) === language).length;
    }
    const parts = kind => [...new Set(byKind.get(kind).map(n => n.record.pos))].sort();
    function row(n, kind = n.kind) {
        const r = n.record;
        const language = languageNodes.find(l => l.code === lang(n));
        const links = label => related(n, label);
        switch (kind) {
            case 'work': return [n, links('Author'), language, r.datePublished];
            case 'collection': return [n, links('Author'), links('part of')];
            case 'chapter': return [n, workOf(n), r.position];
            case 'person': return [n, r.birthDate, r.deathDate, links('instance of')];
            case 'character': return [n, links('appears in'), links('instance of')];
            case 'concept': return [n, r.definition, links('broader concept')];
            case 'lexeme': return [n, language, r.pos, links('has sense').length];
            case 'sense': return [n, links('Sense of'), senseDefinition(n), links('denotes')];
            case 'language': return [n, n.code, count('work', n.code), count('lexeme', n.code)];
            case 'persName':
            case 'expression': return [n, n.referent, n.book, n.context];
            case 'occurrence': return [n, index.get(lexemeId(n.lang, r)) ?? r.lemma, n.book, n.context];
        }
    }
    async function browse(kind, query) {
        const { language, pos, work, q, group } = query;
        const reverse = query.order === 'desc';
        let rows, ranges, total;
        if (textual.includes(kind)) {
            ranges = texts.ranges(kind, language, work);
            total = ranges.reduce((sum, b) => sum + b.count, 0);
        } else {
            const value = cell => [cell].flat().map(v => v?.label ?? v ?? '').join(' ');
            const sort = Number(query.sort) || 0;
            rows = byKind.get(kind).filter(n => {
                if (kind === 'person' && group) {
                    const author = n.links.some(link => link.edge.kind === 'author');
                    if ((group === 'authors') !== author) return false;
                }
                return (!language || language === lang(n)) &&
                (!pos || pos === n.record?.pos);
            }).map(n => row(n))
                .filter(cells => !q || cells.some(cell => normalize(value(cell)).includes(normalize(q))));
            rows.sort((a, b) => {
                const left = value(a[sort]);
                const right = value(b[sort]);
                if (!left || !right) return Number(!left) - Number(!right);
                return reverse ? collator.compare(right, left) : collator.compare(left, right);
            });
            total = rows.length;
        }
        const pages = Math.max(1, Math.ceil(total / pageSize));
        const page = Math.min(pages, Math.max(1, Math.trunc(Number(query.page)) || 1));
        const offset = (page - 1) * pageSize;
        const length = Math.min(pageSize, total - offset);
        const start = ranges && reverse ? total - offset - length : offset;
        const result = ranges ? (await texts.slice(ranges, start, length)).map(n => row(n, kind)) : rows.slice(start, start + length);
        return { total, page, pages, rows: ranges && reverse ? result.reverse() : result };
    }
    return { count, browse, parts, ranges: texts.ranges };
}
