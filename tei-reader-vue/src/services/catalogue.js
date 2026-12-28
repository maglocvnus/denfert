const catalogues = new Map();

export function loadCatalogue(language) {
    if (!catalogues.has(language)) {
        const request = fetch('/' + language + '/corpus/catalogue.json').then(async response => {
            if (!response.ok) throw new Error('HTTP ' + response.status);
            const books = await response.json();
            const ids = new Set(books.map(book => book.id));
            for (const { author } of books) {
                if (author && (!author.id || !author.name || !author.label || ids.has(author.id))) {
                    throw new Error('Invalid or conflicting author ID: ' + author.id);
                }
            }
            return books;
        }).catch(error => {
            catalogues.delete(language);
            throw error;
        });
        catalogues.set(language, request);
    }
    return catalogues.get(language);
}
