<script setup>
import { displayFor } from '../services/resourceDisplay.js';
import ResourceLink from './ResourceLink.vue';
import ResourceLabel from './ResourceLabel.vue';
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { typeNames } from '../services/resourceSearch.js';

const props = defineProps({
    resource: { type: Object, required: true },
    embedded: Boolean
});
const route = useRoute();
const display = computed(() => displayFor(props.resource.kind));
const classLocation = computed(() => {
    // The dataset root lists the resource classes.
    const path = display.value.parentPath ?? '/id/class/' + props.resource.kind;
    return { path, query: !props.embedded && route.query.view === 'graph' ? { view: route.query.view } : {} };
});
</script>

<template>
    <header class="identity" :class="{ embedded }">
        <div>
            <nav v-if="display.navigation" aria-label="Resource navigation">
                <ResourceLink :to="classLocation">{{ typeNames[resource.kind] }}</ResourceLink>
                <span aria-hidden="true"> · </span>
                <code>{{ decodeURI(resource.path) }}</code>
            </nav>
            <component :is="embedded ? 'h2' : 'h1'"><ResourceLabel :resource="resource" /></component>
            <p v-if="display.description">{{ display.description }}</p>
        </div>
        <slot />
    </header>
</template>

<style scoped>
.identity { display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px 14px; }
.identity > div { min-width:0; max-width:100%; overflow-wrap:anywhere; }
nav,p { color:#506575; }
nav { font:.92rem/1.5 system-ui,sans-serif; }
nav span { margin:0 3px; }
code { font-size:.94em; white-space:normal; }
a { color:#21577b; text-underline-offset:3px; }
h1,h2 { font:normal clamp(1.65rem,3vw,2.25rem)/1.15 Georgia,serif; margin:2px 0; text-align:left; color:#243c54; }
p { margin:0; }
.embedded { padding:0; border:0; margin:0; }
.embedded nav { font-size:.81rem; }
.embedded h2 { font-size:1.55rem; }
nav + :is(h1,h2) { margin-top:6px; }
</style>
