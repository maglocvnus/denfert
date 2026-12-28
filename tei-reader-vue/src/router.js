import { createRouter, createWebHistory } from 'vue-router';
import { destinations } from './navigation.js';
import App from './App.vue';

const routes = Array.from(destinations, ([path, meta]) => ({
    path: '/' + path, component: App, meta
}));
routes.push({
    path: '/fr/texts/:id', name: 'novel', component: App,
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
