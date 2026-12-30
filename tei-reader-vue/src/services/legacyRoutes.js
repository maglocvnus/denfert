import { languages } from '../navigation.js';

const lists = {
    browse: '/', languages: '/id/class/language', texts: '/id/class/work', words: '/id/class/lexeme',
    ontology: '/id/class/concept', thesaurus: '/id/class/concept',
    entities: '/id/class/person', prosopography: '/id/class/person'
};

// Resolve register identifiers from the loaded records. Never guess a Wikidata ID.
export function legacyEntry(index, { params, query, hash }) {
    const { code, id } = params;
    const person = index.individuals.find(n => n.kind === 'person' && n.record.identifier === id);
    const { menu, ...rest } = query;
    if (!code) return person && { path: person.path, query: rest, hash };
    const matches = node => node.to?.language === code && node.to.params.id === id;
    const work = index.all.find(n => n.kind === 'work' && matches(n) && !n.to.query.division);
    if (work) {
        const contents = typeof menu === 'string' && /^contents(\/\d+)*$/.test(menu) ? menu : undefined;
        const view = rest.view ?? (rest.division || rest.character || contents ? 'read' : 'table');
        return { path: work.path, query: { ...rest, view, menu: contents }, hash };
    }
    const collection = menu && index.all.find(n => n.kind === 'collection' && matches(n) && n.to.query.menu === menu);
    if (collection) return { path: collection.path, query: rest, hash };
    if (person?.links.some(l => l.edge.kind === 'author' && l.other.record.inLanguage === code)) {
        return { path: person.path, query: rest, hash };
    }
}

export function legacyRoutes(fallback) {
    const routes = [];
    function redirect(path, destination, filters = {}) {
        routes.push({ path, redirect: to => {
            const { menu, ...query } = to.query;
            return { path: destination, query: { ...query, ...filters }, hash: to.hash };
        } });
    }
    redirect('/knowledge-graph', '/', { view: 'graph' });
    for (const [path, destination] of Object.entries(lists)) redirect('/' + path, destination);
    for (const path of ['/entities', '/prosopography']) {
        for (const group of ['authors','others']) redirect(path + '/' + group, lists.entities, { group });
        routes.push({ path: path + '/:id', component: fallback, meta: { legacy: true } });
    }
    for (const { code } of languages) {
        redirect('/' + code, '/id/language/' + code);
        for (const segment of ['words','lexicon']) redirect('/' + code + '/' + segment, lists.words, { language: code });
        for (const segment of ['texts','bibliography','corpus']) {
            redirect('/' + code + '/' + segment, lists.texts, { language: code });
        }
    }
    routes.push({
        path: '/:code(' + languages.map(l => l.code).join('|') + ')/:section(texts|bibliography|corpus)/:id',
        component: fallback, meta: { legacy: true }
    });
    return routes;
}
