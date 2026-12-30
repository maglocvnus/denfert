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

// Stop at readable works. Their subdivisions belong to the reader's contents menu.
export function authorMenus(novels, language, graph = []) {
    const nodes = new Map(graph.map(node => [node['@id'], node]));
    const collections = graph.filter(node => node['@type'] === 'Collection');
    const isRoot = node => ![].concat(node?.isPartOf ?? []).some(id =>
        nodes.get(id)?.['@type'] === 'Collection');
    const roots = collections.filter(isRoot);

    return catalogueAuthors(novels).map(author => {
        const books = worksBy(novels, author);
        const path = language + '/texts/' + author.id;
        const byWork = new Map();
        const leaf = book => ({ id: book.id, label: book.title });
        for (const book of books) {
            if (!byWork.has(book.workId)) byWork.set(book.workId, []);
            byWork.get(book.workId).push(leaf(book));
        }

        function branch(node, parent, ancestors = []) {
            const id = node['@id'];
            if (ancestors.includes(id)) throw new Error('Circular collection: ' + id);
            const path = parent + '/' + id;
            const children = (node.hasPart ?? []).flatMap(childId => {
                const child = nodes.get(childId);
                return child?.['@type'] === 'Collection'
                    ? branch(child, path, [...ancestors, id])
                    : byWork.get(childId) ?? [];
            });
            return children.length ? [{ path, label: node.name, children }] : [];
        }

        const children = [
            ...roots.flatMap(root => branch(root, path)),
            ...books.filter(book => isRoot(nodes.get(book.workId))).map(leaf)
        ].sort((a, b) => a.label.localeCompare(b.label, language));
        return { ...author, path, children };
    });
}

// Direct reader URLs need the same ancestors as books reached through the sidebar.
export function bibliographyStacks(authors) {
    const stacks = new Map();
    function visit(item, parents) {
        if (!item.children) {
            if (!stacks.has(item.id)) stacks.set(item.id, parents);
            return;
        }
        const stack = [...parents, item];
        stacks.set(item.path, stack);
        item.children.forEach(child => visit(child, stack));
    }
    authors.forEach(author => visit(author, []));
    return stacks;
}

// Use the same branches as graph navigation, including nested collections.
export function branchWorks(branch, catalogue) {
    const books = new Map(catalogue.map(book => [book.id, book]));
    const result = new Set();
    function visit(item) {
        if (item.children) item.children.forEach(visit);
        else if (books.has(item.id)) result.add(books.get(item.id));
    }
    visit(branch);
    return [...result];
}
