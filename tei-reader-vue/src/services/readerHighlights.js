import { lexemeId, senseId } from './lexicon.js';

// Match only annotations in the displayed division. Never infer an unassigned sense.
export function readerMatcher(resource, language, mentions) {
    if (!resource) return null;
    const { kind, id, record, links } = resource;
    if (kind === 'occurrence' || kind === 'expression' || kind === 'persName') return node =>
        node.getAttribute('xml:id') === id || node.closest('rs, persName')?.getAttribute('xml:id') === id;
    if (kind === 'character' || kind === 'person') return node => {
        const span = node.closest('rs, persName');
        const group = mentions?.get(node) ?? mentions?.get(span);
        if (group) return '/id/character/' + group.key === resource.path;
        return (node.getAttribute('ref') ?? span?.getAttribute('ref')) === resource.path;
    };
    if (!['concept', 'sense', 'lexeme'].includes(kind)) return null;
    const targets = new Set([id]);
    if (kind === 'concept' || (kind === 'lexeme' && ['PREFIX', 'SUFFIX', 'AFFIX'].includes(record.pos))) {
        const relation = kind === 'concept' ? 'Lexicalised by' : 'Component of';
        for (const link of links) if (link.label === relation) targets.add(link.other.id);
    }
    return node => {
        const word = { lemma: node.getAttribute('lemma'), pos: node.getAttribute('pos') };
        if (!word.lemma || !word.pos) return false;
        if (kind === 'lexeme') return targets.has(lexemeId(language, word));
        const sense = node.getAttribute('ana')?.replace(/^#/, '');
        return !!sense && targets.has(senseId(language, word, { id: sense }));
    };
}
