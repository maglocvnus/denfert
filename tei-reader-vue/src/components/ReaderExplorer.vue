<script setup>
import { computed, inject, provide, ref, shallowRef, watch, onMounted, onUnmounted } from 'vue';
import ResourceDetails from './ResourceDetails.vue';
import TabSelector from './TabSelector.vue';
import { textPath } from '../services/textResources.js';
import { types } from '../services/resources.js';

const props = defineProps({ originId: String });
const emit = defineEmits(['close', 'highlight']);
const width = defineModel('width', { default: 420 });
const { index, texts, textError } = inject('readerResources');
const panel = ref(null);
const body = ref(null);
const resource = shallowRef();
const error = ref('');
const tab = ref('Information');
const highlight = ref(true);
const mobileExpanded = ref(false);
const entries = ref([]);
const cursor = ref(0);
const current = computed(() => entries.value[cursor.value]);
const location = computed(() => ({
    path: current.value.path,
    query: { ...current.value.query, view: tab.value === 'Graph' ? 'graph' : 'table' }
}));

function reset() {
    cursor.value = 0;
    entries.value = [{ path: textPath(props.originId), query: {} }];
}
watch(() => props.originId, reset, { immediate: true });
function navigate(to) {
    const { path = current.value.path, query = {} } = typeof to === 'string' ? { path: to } : to;
    if (path === current.value.path) {
        current.value.query = query;
        return;
    }
    entries.value.splice(cursor.value + 1, Infinity, { path, query });
    cursor.value++;
}
provide('exploreResource', navigate);

watch([() => current.value.path, texts, textError], async ([path, text, unavailable], _, onCleanup) => {
    let active = true;
    onCleanup(() => { active = false; });
    resource.value = undefined;
    error.value = '';
    if (body.value) body.value.scrollTop = 0;
    try {
        const direct = index.value.resolve(path);
        if (!direct && !text && !unavailable) return;
        const result = direct ?? await text?.resolve(path);
        if (!active) return;
        if (!result) error.value = unavailable || 'This resource is missing from the index.';
        else resource.value = result;
    } catch (e) {
        if (active) error.value = e.message;
    }
}, { immediate: true });
watch([resource, highlight], () => emit('highlight', highlight.value ? resource.value : null), { immediate: true });
watch(tab, () => { body.value.scrollTop = 0; });
function escape(event) {
    if (event.key === 'Escape' && !event.defaultPrevented) emit('close');
}
onMounted(() => {
    document.addEventListener('keydown', escape);
    panel.value.focus({ preventScroll: true });
});
onUnmounted(() => document.removeEventListener('keydown', escape));

function resize(value) {
    width.value = Math.max(340, Math.min(780, value));
}
function drag(event) {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        resize(panel.value.getBoundingClientRect().right - event.clientX);
    }
}
</script>

<template>
    <aside ref="panel" class="explorer" :class="{ fullscreen: mobileExpanded }" aria-label="Reader resource browser" tabindex="-1">
        <div class="handle" role="separator" tabindex="0" aria-label="Resize resource browser"
            aria-orientation="vertical" :aria-valuenow="width" aria-valuemin="340" aria-valuemax="780"
            @pointerdown="$event.currentTarget.setPointerCapture($event.pointerId)" @pointermove="drag"
            @keydown.left.prevent="resize(width + 32)" @keydown.right.prevent="resize(width - 32)" />
        <nav aria-label="Resource history">
            <button title="Back" aria-label="Back" :disabled="!cursor" @click="cursor--">←</button>
            <button title="Forward" aria-label="Forward" :disabled="cursor === entries.length - 1" @click="cursor++">→</button>
            <button class="origin" :title="originId.startsWith('m') ? 'Return to selected expression' : 'Return to selected word'" @click="reset">↺ {{ originId }}</button>
            <button class="expand desktop" :title="width > 480 ? 'Restore width' : 'Expand panel'"
                :aria-label="width > 480 ? 'Restore width' : 'Expand panel'" @click="resize(width > 480 ? 420 : 720)">⤢</button>
            <button class="expand mobile" :aria-label="mobileExpanded ? 'Restore height' : 'Expand panel'"
                @click="mobileExpanded = !mobileExpanded">⤢</button>
            <RouterLink :to="location" target="_blank" rel="noopener" title="Open resource in new tab"
                aria-label="Open resource in new tab">↗</RouterLink>
            <button title="Close panel" aria-label="Close panel" @click="emit('close')">×</button>
        </nav>
        <div ref="body" class="body">
            <p v-if="error" role="alert">{{ error }}</p>
            <p v-else-if="!resource" role="status">Loading resource…</p>
            <template v-else>
                <header aria-live="polite">
                    <small>{{ types[resource.kind] }} · {{ resource.id }}</small>
                    <h2>{{ resource.label }}</h2>
                </header>
                <label v-if="['lexeme','sense','concept','mention','occurrence','character','person'].includes(resource.kind)">
                    <input type="checkbox" v-model="highlight" /> Highlight in text
                </label>
                <TabSelector v-model="tab" :tabs="['Information','Graph']" label="Resource view"
                    panel-id="explorer-details" prefix="explore" />
                <section id="explorer-details" role="tabpanel" :aria-labelledby="'explore-' + tab">
                    <ResourceDetails embedded :location="location" :resource="resource" :texts="texts" @navigate="navigate" />
                </section>
            </template>
        </div>
    </aside>
</template>

<style scoped>
.explorer { position:sticky; top:76px; max-height:calc(100dvh - 92px); display:flex; flex-direction:column;
    min-width:0; background:#fff; border:1px solid #d2dade; border-radius:10px; color:#243c54;
    font: .92rem/1.5 system-ui; box-shadow:0 5px 22px #2237440a; outline:none; }
.handle { position:absolute; inset:0 auto 0 -7px; width:14px; cursor:ew-resize; touch-action:none; }
.handle::before { content:''; position:absolute; left:5px; top:45%; height:42px; width:4px; background:#b5c5cd; border-radius:4px; }
nav { display:flex; align-items:center; gap:4px; padding:8px 12px; background:#f1f5f7; border-radius:10px 10px 0 0; }
button, nav a { font:1.22rem system-ui; padding:4px 8px; color:inherit; background:none; border:0; border-radius:5px; text-decoration:none; cursor:pointer; }
button:disabled { opacity:.32; cursor:default; }
button:enabled:hover, nav a:hover { background:#dfe9ef; }
.origin { font-size:.86rem; margin-right:auto; }
.body { padding:18px 20px 24px; overflow:auto; overscroll-behavior:contain; overflow-wrap:anywhere; }
small,label { color:#52697a; font-size:.81rem; }
label { display:flex; align-items:center; gap:5px; margin-bottom:8px; }
h2 { font:normal 1.8rem/1.18 Georgia,serif; margin:4px 0 10px; }
.tabs { justify-content:start; margin-bottom:12px; }
.mobile { display:none; }
@media(max-width:960px) {
    .desktop { display:none; }
    .mobile { display:block; }
    .explorer { position:fixed; box-sizing:border-box; inset:auto 0 0; z-index:20; height:78dvh; box-shadow:0 -4px 36px #14293933; }
    .handle { display:none; }
    .explorer.fullscreen { height:100dvh; max-height:100dvh; }
}
</style>
