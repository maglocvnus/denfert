const languages = [
    { code: 'fr', label: 'French' },
    { code: 'de', label: 'German' }
];
const collections = [
    { path: 'texts', label: 'Corpus' },
    { path: 'words', label: 'Lexicon' }
];

function resource(language, collection) {
    return {
        // The French corpus opens a menu populated from the live catalogue.
        children: language.code === 'fr' && collection.path === 'texts' ? [] : undefined,
        label: collection.label,
        title: language.label + ' ' + collection.label,
        path: language.code + '/' + collection.path
    };
}

export const mainMenu = {
    label: 'Main menu', path: '',
    children: [
        {
            label: 'Languages', path: 'languages',
            children: languages.map(language => ({
                label: language.label, path: language.code,
                children: collections.map(collection => resource(language, collection))
            }))
        },
        { label: 'Thesaurus', title: 'Thesaurus', path: 'ontology' },
        { label: 'Encyclopædia', title: 'Encyclopædia', path: 'entities' }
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
    texts: 'corpus',
    words: 'lexicon',
    ontology: 'thesaurus',
    entities: 'encyclopaedia'
};

export function publicPath(key) {
    return '/' + key.split('/').map(segment => publicSegments[segment] ?? segment).join('/');
}
