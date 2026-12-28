import { createRouter, createWebHistory } from 'vue-router';
import { destinations, publicPath } from './navigation.js';
import App from './App.vue';

const routes = [];
for (const [key, meta] of destinations) {
    const path = publicPath(key);
    routes.push({ path, name: key || 'home', component: App, meta });
    if (path !== '/' + key) {
        routes.push({ path: '/' + key, redirect: path });
    }
}
routes.push(
    { path: '/texts', redirect: '/languages' },
    { path: '/words', redirect: '/languages' }
);
routes.push({
    path: '/fr/texts/:id', redirect: { name: 'corpus-entry' }
}, {
    path: publicPath('fr/texts') + '/:id', name: 'corpus-entry', component: App,
    meta: destinations.get('fr/texts')
}, {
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
