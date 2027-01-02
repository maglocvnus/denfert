<script setup>
import { displayFor } from '../services/resourceDisplay.js';
import { computed, ref, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { canRead } from '../services/resources.js';
import ResourceHeading from './ResourceHeading.vue';
import TabSelector from './TabSelector.vue';

const props = defineProps({
    resource: { type: Object, required: true },
    texts: Object,
    embedded: Boolean
});
const localView = defineModel({ type: String });
const route = useRoute();
const router = useRouter();
const prefix = computed(() => props.embedded ? 'explore' : 'resource');
const groups = computed(() => {
    if (props.embedded && !displayFor(props.resource.kind).embeddedReferences) return {};
    return props.texts?.lists(props.resource) ?? {};
});
const tabs = computed(() => {
    const names = ['Table', 'Graph'];
    if (groups.value.w || groups.value.e || groups.value.m || groups.value.n) names.push('References');
    if (!props.embedded && canRead(props.resource)) names.push('Text');
    return names;
});

// The heading can wrap as the viewport changes. Only the main browser
// determines the offset of the reader, its contents sidebar and the explorer.
const header = ref(null);
const height = ref(0);
let observer;
onMounted(() => {
    if (props.embedded) return;
    const measure = () => { height.value = header.value.offsetHeight; };
    measure();
    observer = new ResizeObserver(measure);
    observer.observe(header.value);
});
onUnmounted(() => observer?.disconnect());

// Keep the existing reader URL for bookmarks and exploration history.
const active = computed({
    get() {
        const view = props.embedded ? localView.value : route.query.view;
        if (view === 'references' && tabs.value.includes('References')) return 'References';
        if (view === 'read' && tabs.value.includes('Text')) return 'Text';
        return view === 'graph' ? 'Graph' : 'Table';
    },
    set(label) {
        const view = label === 'Text' ? 'read' : label.toLowerCase();
        if (props.embedded) {
            localView.value = view;
            return;
        }
        const query = { ...route.query, view };
        if (route.name === 'home' && view === 'table') delete query.entity;
        router.push({ query });
    }
});
</script>

<template>
    <div ref="header" class="view-header" :class="{ embedded }">
        <ResourceHeading :resource="resource" :embedded="embedded" :aria-live="embedded ? 'polite' : undefined">
            <slot name="action" />
        </ResourceHeading>
        <TabSelector v-model="active" class="switcher"
            :tabs="tabs" :label="embedded ? 'Embedded resource view' : 'Resource view'"
            :panel-id="prefix + '-details'" :prefix="prefix" />
    </div>
    <div :id="prefix + '-details'" role="tabpanel" :aria-labelledby="prefix + '-' + active"
        :style="embedded ? null : { '--view-offset': 'calc(var(--bar-height) + ' + height + 'px)' }">
        <slot v-if="active === 'References'" name="references" :groups="groups" />
        <slot v-else />
    </div>
</template>

<style scoped>
.view-header {
    position: sticky;
    top: var(--bar-height);
    z-index: 5;
    padding: 10px var(--switcher-inset, 0) 0;
    margin-bottom: var(--switcher-gap, 14px);
    border-bottom: 1px solid #cbd4d9;
    background: #f8f7f4;
    color: #243c54;
    font: .94rem/1.4 system-ui, sans-serif;
}
.identity { max-height: 30dvh; overflow: auto; }
.switcher { height: 38px; justify-content: flex-start; gap: clamp(8px, 4vw, 25px); }
.embedded { top: 0; padding: 8px 0 0; margin-bottom: 10px; background: white; }
.embedded .switcher { gap: 18px; height: 35px; }
.embedded .identity { max-height: 20dvh; }
.switcher :deep(button) { padding: 0 4px; border-bottom: none; color: #516575; }
.switcher :deep(button:hover) { background: #ebeff0; }
.switcher :deep(button[aria-selected=true]) {
    color: #193e5c;
    border-color: #245676;
    box-shadow: inset 0 -2px #245676;
    font-weight: 600;
}
</style>
