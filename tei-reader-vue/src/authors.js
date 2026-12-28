function slug(name) {
    return name.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
}

export function catalogueAuthors(novels) {
    const names = [...new Set(novels.map(book => book.author?.trim()).filter(Boolean))];
    const authors = names.map(title => {
        const surname = title.split(/\s+/).at(-1);
        return { title, surname, key: slug(surname) };
    });
    authors.sort((a, b) => a.surname.localeCompare(b.surname, 'fr')
        || a.title.localeCompare(b.title, 'fr'));

    // Author links share the same URL namespace as existing novel IDs.
    const used = new Set(novels.map(book => book.id));
    return authors.map(({ title, surname, key }) => {
        const shared = authors.some(other => other.key === key && other.title !== title);
        const label = shared ? title : surname;
        const base = (shared || used.has(key) ? slug(title) : key) || 'author';
        let id = base;
        for (let n = 2; used.has(id); n++) id = base + '-' + n;
        used.add(id);
        return { title, label, id, path: 'fr/texts/' + id };
    });
}

export function worksBy(novels, author) {
    return author ? novels.filter(book => book.author?.trim() === author.title) : novels;
}
