import { createRouter, createWebHistory } from 'vue-router';
import { destinations, publicPath } from './navigation.js';
import App from './App.vue';

const routes = [];
for (const [key, meta] of destinations) {
    const path = publicPath(key);
    const component = key === 'knowledge-graph' ? () => import('./components/KnowledgeGraph.vue') : App;
    routes.push({ path, name: key || 'home', component, meta });
    if (key === 'entities') {
        routes.push({ path: path + '/:person', name: 'biography', component: App, meta });
    }
    if (key.endsWith('/texts')) {
        const name = key + '/entry';
        const legacy = '/' + meta.item.language + '/corpus';
        routes.push({ path: legacy, redirect: { name: key } });
        routes.push({ path: legacy + '/:id', redirect: { name } });
        routes.push({ path: path + '/:id', name, component: App, meta });
        routes.push({ path: '/' + key + '/:id', redirect: { name } });
    }
    if (path !== '/' + key) {
        routes.push({ path: '/' + key, redirect: path });
    }
}
routes.push(
    { path: '/languages', redirect: '/' },
    { path: '/texts', redirect: '/' },
    { path: '/words', redirect: '/' }
);
routes.push({
    path: '/:pathMatch(.*)*', component: App,
    meta: { item: { title: 'Page not found' }, parent: '' }
});

export default createRouter({
    history: createWebHistory(),
    routes,
    scrollBehavior(to, from, saved) {
        if (from.matched.length && to.path === from.path) return false;
        return saved || { top: 0 };
    }
});
