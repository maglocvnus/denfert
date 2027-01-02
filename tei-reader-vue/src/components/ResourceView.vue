<script setup>
import { displayFor } from '../services/resourceDisplay.js';
import { computed, inject, provide, watch, watchEffect, onMounted, ref, shallowRef } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { loadTextIndex } from '../services/textResources.js';
import ViewSwitcher from './ViewSwitcher.vue';
import ResourceReferences from './ResourceReferences.vue';
import ResourceDetails from './ResourceDetails.vue';
import App from '../App.vue';
import { canRead, readerDivision, loadResourceIndex } from '../services/resources.js';

const route = useRoute();
const router = useRouter();
const index = shallowRef();
const error = ref('');
const texts = shallowRef();
const resource = shallowRef();
provide('personPath', key => index.value?.individuals.find(n => n.kind === 'person' && n.record.identifier === key)?.path);
const textError = ref('');
provide('readerResources', { index, texts, textError });
onMounted(async () => {
    try {
        index.value = await loadResourceIndex();
        texts.value = await loadTextIndex(index.value);
    } catch (err) {
        if (index.value) {
            loading.value = false;
            textError.value = 'TEI index unavailable. Run npm run tei:index.';
        }
        else error.value = err.message;
    }
});
const loading = ref(true);
watch([index, texts, () => route.path], async ([base, text, path], _, onCleanup) => {
    if (!base) return;
    let cancelled = false;
    onCleanup(() => { cancelled = true; });
    error.value = '';
    const direct = base.resolve(path);
    if (!text || (direct && !['character', 'person'].includes(direct.kind))) {
        resource.value = direct;
        loading.value = !direct && !text && !textError.value;
        return;
    }
    loading.value = true;
    try {
        const result = await text.resolve(path);
        if (!cancelled) resource.value = result;
    } catch (err) {
        if (!cancelled) error.value = err.message;
    } finally {
        if (!cancelled) loading.value = false;
    }
});
const current = inject('currentResource');
watchEffect(() => {
    current.value = loading.value || error.value ? undefined : resource.value;
    if (resource.value) document.title = resource.value.label + ' · Res Maglocuni';
});

const reading = computed(() => !loading.value && !error.value && canRead(resource.value) && route.query.view === 'read');
function readingLocation(division, menu) {
    return index.value.readingLocation(resource.value, division, menu, route.query);
}
</script>

<template>
    <div class="resource" :class="{ reading }">
        <p v-if="textError" role="alert">{{ textError }}</p>
        <p v-if="error" role="alert">Could not load resources. {{ error }}</p>
        <p v-else-if="loading" role="status">Loading resources…</p>
        <h1 v-else-if="!resource">Resource not found</h1>
        <template v-else>
            <ViewSwitcher :resource="resource" :texts="texts">
                <template #references="{ groups }">
                    <ResourceReferences :resource="resource" :groups="groups" :texts="texts" :location="route" @navigate="router.push($event)" />
                </template>
                <template #action>
                    <RouterLink v-if="displayFor(resource.kind).firstAppearance && index.firstAppearance(resource)"
                        :to="index.firstAppearance(resource)">First appearance in reader →</RouterLink>
                </template>
                <App v-if="reading" :reader-target="resource.to" :division="readerDivision(resource, route.query)"
                    :reading-location="readingLocation" :focus-id="resource.work ? resource.id : undefined" />
                <main v-else>
                    <ResourceDetails :resource="resource" :location="route" @navigate="router.push($event)" />
                </main>
            </ViewSwitcher>
        </template>
    </div>
</template>

<style scoped>
.resource { max-width:1040px; margin:auto; padding:0 clamp(12px,4vw,48px) 24px; }
.resource > p, .resource:not(.reading) {
    color:#243c54; font:.94rem/1.5 system-ui; overflow-wrap:anywhere;
}
.reading {
    --switcher-inset: max(clamp(12px,4vw,48px), (100vw - 1040px) / 2);
    --switcher-gap: 0px;
    max-width:none;
    padding:0;
}
h1 { text-align:left; font:2.2rem Georgia, serif; }
</style>
