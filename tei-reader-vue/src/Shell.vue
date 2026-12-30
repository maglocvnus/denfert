<script setup>
import ExplorationTools from './components/ExplorationTools.vue';
import { canRead } from './services/resources.js';
import ResourceSearch from './components/ResourceSearch.vue';
import { computed, provide, shallowRef } from 'vue';
import { useRoute, useRouter } from 'vue-router';

const route = useRoute();
const router = useRouter();
const managedView = computed(() => route.name === 'resource' || route.meta.catalogue);
const resolved = shallowRef();
provide('currentResource', resolved);
const current = computed(() => managedView.value && resolved.value?.path === route.path ? resolved.value : undefined);
const views = computed(() => canRead(current.value)
    ? ['table', 'graph', 'read'] : ['table', 'graph']);
const activeView = computed(() => views.value.includes(route.query.view) ? route.query.view : 'table');

function switchView(view) {
    const query = { ...route.query, view };
    if (route.name === 'home' && view === 'table') delete query.entity;
    return router.push({ query });
}
</script>

<template>
    <header class="global-bar">
        <RouterLink to="/" class="home" title="Home" aria-label="Res Maglocuni home"><span>Res Maglocuni</span><b>RM</b></RouterLink>
        <ResourceSearch />
        <div v-if="managedView" class="modes" role="group" aria-label="Browsing view">
            <button v-for="view in views" :key="view" :aria-pressed="activeView === view"
                @click="switchView(view)">{{ { table: 'Table', graph: 'Graph', read: 'Read' }[view] }}<span v-if="view !== 'read'"> view</span></button>
        </div>
        <ExplorationTools :resource="current" :view="activeView" />
    </header>
    <RouterView />
</template>

<style scoped>
.global-bar,.modes { display:flex; align-items:center; }
.global-bar { gap:clamp(4px,2vw,24px); position:sticky; top:0; z-index:10; height:60px; padding:0 clamp(8px,3vw,28px); justify-content:space-between; background:#f0efe9; border-bottom:1px solid #dcdcd5; }
.home b { display:none; }
.home { white-space:nowrap; font:1.65rem Georgia; color:#243c54; text-decoration:none; }
.modes,button { border:1px solid #d2d9db; border-radius:7px; background:#fffefa; }
button { color:#243c54; cursor:pointer; padding:10px; font: .9rem system-ui; }
.modes button { border:none; }
button:hover { background:#e5e7e5; }
.modes [aria-pressed=true] { background:#dae5ef; color:#123f6b; font-weight:600; }
@media(max-width:600px){
    .home b { display:inline; }
    .home span,.modes span { display:none; }
}
@media(max-width:480px){
    .modes { flex-shrink: 0; }
    .global-bar { gap:2px; padding:0 5px; }
    .home { font-size:clamp(1.05rem,5vw,1.3rem); }
    .modes button { padding:11px 6px; font-size:.8rem; }
}
@media(max-width:350px){ .modes button { padding-inline:3px; } }
</style>
