const languages = [
    { code: 'fr', label: 'French' },
    { code: 'de', label: 'German' }
];
const collections = ['Texts', 'Words'];

function resource(language, collection, label) {
    return {
        label,
        title: language.label + ' ' + collection.toLowerCase(),
        path: language.code + '/' + collection.toLowerCase()
    };
}

export const mainMenu = {
    label: 'Main menu', path: '',
    children: [
        {
            label: 'Languages', path: 'languages',
            children: languages.map(language => ({
                label: language.label, path: language.code,
                children: collections.map(name => resource(language, name, name))
            }))
        },
        ...collections.map(name => ({
            label: name, path: name.toLowerCase(),
            children: languages.map(language => resource(language, name, language.label))
        })),
        { label: 'Ontology', title: 'Ontology', path: 'ontology' },
        { label: 'Entities', title: 'Entities', path: 'entities' }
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
