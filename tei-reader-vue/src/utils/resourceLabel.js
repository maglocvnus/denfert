// Keep source labels untouched for search, sorting, URLs and TEI rendering.
const italic = new Set(['work', 'collection', 'lexeme', 'occurrence', 'persName', 'expression']);

export function labelStyle(kind) {
    return italic.has(kind) ? 'italic' : 'normal';
}

export function labelText({ kind, label }) {
    if (kind !== 'chapter' || !label) return label;
    const title = label.replace(/^«\s*(.*?)\s*»$/s, '$1');
    return `«\u00a0${title}\u00a0»`;
}
