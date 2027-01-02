import { textPath } from './services/textResources.js';
import { resourceRoute, loadResourceIndex } from './services/resources.js';
import { createRouter, createWebHistory } from 'vue-router';
import { legacyRoutes, legacyEntry } from './services/legacyRoutes.js';
import NotFound from './components/NotFound.vue';

const catalogue = () => import('./components/CatalogueView.vue');
const routes = [
    { path: '/', name: 'home', component: catalogue, meta: { catalogue: true } },
    { path: '/id/mention/:id(m[1-9][0-9]*)', redirect: to => textPath(to.params.id) },
    { path: '/id/class/mention', redirect: '/id/class/expression' },
    { path: '/id/class/:kind', name: 'class', component: catalogue, meta: { catalogue: true } },
    { path: '/id/language/:code', name: 'language', component: catalogue, meta: { catalogue: true } },
    { path: '/search', name: 'search', component: () => import('./components/SearchResults.vue') },
    { path: resourceRoute, name: 'resource', component: () => import('./components/ResourceView.vue') },
    ...legacyRoutes(NotFound),
    { path: '/:pathMatch(.*)*', component: NotFound }
];

const router = createRouter({
    history: createWebHistory(),
    routes,
    scrollBehavior(to, from, saved) {
        if ((to.meta.catalogue || to.name === 'resource') && to.query.view !== from.query.view) return { top: 0 };
        if (from.matched.length && to.path === from.path) return false;
        return saved || { top: 0 };
    }
});

router.beforeEach(async to => {
    if (!to.meta.legacy) return;
    const destination = legacyEntry(await loadResourceIndex(), to);
    if (destination) return { ...destination, replace: true };
});

export default router;
