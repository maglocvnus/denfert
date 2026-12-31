<script setup>
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { typeNames } from '../services/resourceSearch.js';

const props = defineProps({
    resource: { type: Object, required: true },
    embedded: Boolean
});
const route = useRoute();
const classLocation = computed(() => {
    // The dataset root lists the resource classes.
    const target = props.resource.kind === 'class'
        ? { name: 'home' }
        : { name: 'class', params: { kind: props.resource.kind } };
    if (!props.embedded && route.query.view) target.query = { view: route.query.view };
    return target;
});
</script>

<template>
    <header class="identity" :class="{ embedded }">
        <div>
            <nav v-if="resource.kind !== 'dataset'" aria-label="Resource navigation">
                <RouterLink :to="classLocation" :target="embedded ? '_blank' : undefined"
                    :rel="embedded ? 'noopener' : undefined"
                    :title="embedded ? 'Open class in a new tab' : undefined">{{ typeNames[resource.kind] }}</RouterLink>
                <span aria-hidden="true"> · </span>
                <code>{{ decodeURI(resource.path) }}</code>
            </nav>
            <component :is="embedded ? 'h2' : 'h1'">{{ resource.label }}</component>
            <p v-if="resource.kind === 'dataset'">Explore texts, people, language and concepts.</p>
        </div>
        <slot />
    </header>
</template>

<style scoped>
.identity { display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:14px; padding-bottom:20px; border-bottom:1px solid #cad3d6; margin-bottom:22px; }
.identity > div { min-width:0; max-width:100%; overflow-wrap:anywhere; }
nav,p { color:#506575; }
nav { font:.92rem/1.5 system-ui,sans-serif; }
nav span { margin:0 3px; }
code { font-size:.94em; white-space:normal; }
a { color:#21577b; text-underline-offset:3px; }
h1,h2 { font:normal clamp(2rem,4vw,2.65rem)/1.18 Georgia,serif; margin:6px 0; text-align:left; color:#243c54; }
p { margin:0; }
.embedded { padding:0; border:0; margin:0; }
.embedded nav { font-size:.81rem; }
.embedded h2 { font-size:1.8rem; margin:4px 0 10px; }
</style>
