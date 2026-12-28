export function catalogueAuthors(novels) {
    const authors = new Map();
    for (const { author } of novels) {
        if (author) authors.set(author.id, author);
    }
    return [...authors.values()].sort((a, b) => a.label.localeCompare(b.label));
}

export function worksBy(novels, author) {
    return author ? novels.filter(book => book.author?.id === author.id) : novels;
}
