export const languages = [
    { code: 'fr', label: 'French' },
    { code: 'de', label: 'German' }
];
const collections = [
    { path: 'texts', label: 'Bibliography' },
    { path: 'words', label: 'Lexicon' }
];

function resource(language, collection) {
    return {
        language: language.code,
        children: collection.path === 'texts' ? [] : undefined,
        label: collection.label,
        title: language.label + ' ' + collection.label,
        path: language.code + '/' + collection.path
    };
}

export const mainMenu = {
    label: 'Main menu', path: '',
    children: [
        ...languages.map(language => ({
            label: language.label, path: language.code,
            children: collections.map(collection => resource(language, collection))
        })),
        { label: 'Thesaurus', title: 'Thesaurus', path: 'ontology' },
        {
            label: 'Prosopography', title: 'Prosopography', path: 'entities',
            children: [
                { label: 'Authors', title: 'Authors', path: 'entities/authors', group: 'authors', children: [] },
                { label: 'Others', title: 'Others', path: 'entities/others', group: 'others' }
            ]
        },
        { label: 'Knowledge Graph', title: 'Knowledge Graph', path: 'knowledge-graph' }
    ]
};

// Language-first paths provide the default sidebar for a direct link.
export const destinations = new Map();
export const menus = new Map();
function indexMenu(item, ancestors = []) {
    if (!destinations.has(item.path)) {
        destinations.set(item.path, { item, parent: ancestors.at(-1)?.path });
    }
    if (item.children) {
        const stack = [...ancestors, item];
        menus.set(item.path, stack);
        item.children.forEach(child => indexMenu(child, stack));
    }
}
indexMenu(mainMenu);

const publicSegments = {
    texts: 'bibliography',
    words: 'lexicon',
    ontology: 'thesaurus',
    entities: 'prosopography'
};

export function publicPath(key) {
    return '/' + key.split('/').map(segment => publicSegments[segment] ?? segment).join('/');
}
