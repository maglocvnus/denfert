<script setup>
import ExplorationTools from './components/ExplorationTools.vue';
import { canRead } from './services/resources.js';
import ResourceSearch from './components/ResourceSearch.vue';
import { computed, provide, shallowRef } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();
const managedView = computed(() => route.name === 'resource' || route.meta.catalogue);
const resolved = shallowRef();
provide('currentResource', resolved);
const current = computed(() => managedView.value && resolved.value?.path === route.path ? resolved.value : undefined);
const activeView = computed(() => {
    if (route.query.view === 'references') return 'references';
    if (route.query.view === 'read' && canRead(current.value)) return 'read';
    return route.query.view === 'graph' ? 'graph' : 'table';
});
</script>

<template>
    <header class="global-bar">
        <RouterLink to="/" class="home" title="Home" aria-label="Res Maglocuni home"><span>Res Maglocuni</span><b>RM</b></RouterLink>
        <ResourceSearch />
        <ExplorationTools :resource="current" :view="activeView" />
    </header>
    <RouterView />
</template>

<style scoped>
.global-bar { display:flex; align-items:center; }
.global-bar { gap:clamp(4px,2vw,24px); position:sticky; top:0; z-index:10; height:var(--bar-height); box-sizing:border-box; padding:0 clamp(8px,3vw,28px); justify-content:space-between; background:#f0efe9; border-bottom:1px solid #dcdcd5; }
.home b { display:none; }
.home { white-space:nowrap; font:1.65rem Georgia; color:#243c54; text-decoration:none; }
@media(max-width:600px){
    .home b { display:inline; }
    .home span { display:none; }
}
@media(max-width:480px){
    .global-bar { gap:2px; padding:0 5px; }
    .home { font-size:clamp(1.05rem,5vw,1.3rem); }
}
</style>
