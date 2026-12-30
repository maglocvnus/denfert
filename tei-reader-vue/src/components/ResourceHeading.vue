<script setup>
import { useRoute } from 'vue-router';
import { typeNames } from '../services/resourceSearch.js';

defineProps({ resource: { type: Object, required: true } });
const route = useRoute();
</script>

<template>
    <header class="identity">
        <div>
            <nav v-if="resource.kind !== 'dataset'" aria-label="Resource navigation">
                <RouterLink :to="{ path: '/', query: { view: route.query.view } }">Dataset</RouterLink>
                <span aria-hidden="true"> / </span>
                <span v-if="resource.kind === 'class'">Resource class</span>
                <RouterLink v-else :to="{ name: 'class', params: {kind:resource.kind}, query: {view:route.query.view} }">
                    {{ typeNames[resource.kind] }}
                </RouterLink>
            </nav>
            <h1>{{ resource.label }}</h1>
            <p v-if="resource.kind === 'dataset'">Explore texts, people, language and concepts.</p>
            <code v-else>{{ decodeURI(resource.path) }}</code>
        </div>
        <slot />
    </header>
</template>

<style scoped>
.identity { display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:14px; padding-bottom:20px; border-bottom:1px solid #cad3d6; margin-bottom:22px; }
.identity > div { min-width:0; overflow-wrap:anywhere; }
nav,p,code { color:#506575; }
nav { font-size:.92rem; }
nav span { margin:0 3px; }
a { color:#21577b; text-underline-offset:3px; }
h1 { font:normal clamp(2rem,4vw,2.65rem) Georgia; margin:6px 0; text-align:left; color:#243c54; }
p { margin:0; }
</style>
