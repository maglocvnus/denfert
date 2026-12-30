<script setup>
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { canonicalUri, historyKey, parseHistory, remember } from '../services/exploration.js';
import { typeNames } from '../services/resourceSearch.js';
import { classes, sections } from '../services/catalogueView.js';

const props = defineProps({ resource: Object, view: String });
const route = useRoute();
const panel = ref('');
const tools = ref();
const manual = ref();
const copied = ref(false);
const recent = ref([]);
const persistent = ref(true);
let timer;
try {
    recent.value = parseHistory(localStorage.getItem(historyKey));
} catch { persistent.value = false; }

function save(entries) {
    recent.value = entries;
    try {
        if (entries.length) localStorage.setItem(historyKey, JSON.stringify(entries));
        else localStorage.removeItem(historyKey);
    } catch { persistent.value = false; }
}
function close(restore = false) {
    if (restore) tools.value?.querySelector('[aria-expanded="true"]')?.focus();
    panel.value = '';
}
function toggle(name) {
    panel.value = panel.value === name ? '' : name;
}
function outside(event) {
    if (!tools.value?.contains(event.target)) close();
}
function sync(event) {
    if (event.key === historyKey) recent.value = parseHistory(event.newValue);
}
onMounted(() => {
    document.addEventListener('pointerdown', outside);
    window.addEventListener('storage', sync);
});
onUnmounted(() => {
    clearTimeout(timer);
    document.removeEventListener('pointerdown', outside);
    window.removeEventListener('storage', sync);
});
watch(() => route.fullPath, () => {
    close();
    copied.value = false;
});
watch([() => props.resource, () => route.fullPath, () => props.view], ([node, fullPath, view]) => {
    if (node && node.path === route.path) save(remember(recent.value, node, fullPath, view));
}, { immediate:true, flush:'post' });

async function copy() {
    close();
    const node = props.resource;
    const uri = canonicalUri(node, window.location.origin);
    try {
        await navigator.clipboard.writeText(uri);
        if (node !== props.resource) return;
        copied.value = true;
        clearTimeout(timer);
        timer = setTimeout(() => { copied.value = false; }, 2000);
    } catch {
        if (node !== props.resource) return;
        panel.value = 'copy';
        await nextTick();
        manual.value?.select();
    }
}
</script>

<template>
    <div ref="tools" class="tools" @keydown.esc.stop="close(true)"
        @focusout="!$event.currentTarget.contains($event.relatedTarget) && close()">
        <button title="Browse resources" aria-label="Browse resources" :aria-expanded="panel === 'browse'" @click="toggle('browse')">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z"/></svg>
            <span>Browse</span>
        </button>
        <nav v-if="panel === 'browse'" class="popover" aria-label="Browse resources">
            <RouterLink to="/" @click="close()">Dataset</RouterLink>
            <section v-for="[title, kinds] in sections" :key="title">
                <h3>{{ title }}</h3>
                <RouterLink v-for="c in classes.filter(item => kinds.includes(item.key))" :key="c.id"
                    :to="{path:c.path, query:{view:view === 'graph' ? 'graph' : undefined}}" @click="close()">{{ c.label }}</RouterLink>
            </section>
            <h3>Explore</h3>
            <RouterLink to="/knowledge-graph" @click="close()">Knowledge Graph</RouterLink>
        </nav>
        <button v-if="resource" :title="copied ? 'URI copied' : 'Copy canonical resource URI'" aria-label="Copy URI"
            :aria-expanded="panel === 'copy'" @click="copy">
            <svg viewBox="0 0 24 24" aria-hidden="true">
                <path v-if="copied" d="m4 12 5 5L20 6"/>
                <path v-else d="M8 8h13v13H8z M4 16H3V3h13v1"/>
            </svg>
            <span>{{ copied ? 'Copied' : 'Copy URI' }}</span>
        </button>
        <span role="status" class="notice">{{ copied ? 'URI copied' : '' }}</span>
        <div v-if="panel === 'copy' && resource" class="popover">
            <label>Copy the selected URI
                <input ref="manual" readonly :value="canonicalUri(resource, window.location.origin)" @click="$event.target.select()">
            </label>
        </div>
        <button title="Exploration history" aria-label="History" :aria-expanded="panel === 'history'" @click="toggle('history')">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4v6h6 M3 10a9 9 0 1 1 2 8 M12 7v5l4 2"/></svg>
            <span>History</span>
        </button>
        <nav v-if="panel === 'history'" class="popover" aria-label="Exploration history">
            <h2>Recently visited</h2>
            <p>{{ persistent ? 'Saved in this browser' : 'Saved for this session' }} · Latest 30 resources</p>
            <button v-if="recent.length" class="clear" @click="save([])">Clear history</button>
            <p v-else>No recent resources.</p>
            <RouterLink v-for="item in recent" :key="item.path" :to="item.fullPath" @click="close()">
                {{ item.label }}
                <small>{{ typeNames[item.kind] }} · {{ item.view }}<template v-if="['occurrence','mention'].includes(item.kind)"> · {{ item.id }}</template></small>
            </RouterLink>
        </nav>
    </div>
</template>

<style scoped>
.tools,button { display:flex; align-items:center; gap:5px; }
.tools { position:relative; color:#243c54; font:.9rem system-ui; }
button { font:inherit; color:inherit; padding:9px 6px; border:0; background:none; border-radius:5px; cursor:pointer; white-space:nowrap; }
svg { width:19px; height:19px; stroke:currentColor; fill:none; stroke-width:1.8; stroke-linejoin:round; stroke-linecap:round; }
button:hover,button[aria-expanded=true],a:hover { background:#dae5ef; }
.popover { position:absolute; top:calc(100% + 10px); right:0; width:min(335px, 92vw); box-sizing:border-box; max-height:calc(100dvh - 80px); overflow:auto; padding:12px; background:#fffefa; border:1px solid #ccd6db; border-radius:9px; box-shadow:0 8px 24px #162f4726; }
h2 { margin:5px 8px; text-align:left; font:1.4rem Georgia; }
p,h3 { margin:6px 8px; font-size:.85rem; color:#536978; }
h3 { padding-top:9px; border-top:1px solid #dedfdc; }
a { display:block; color:#21577b; padding:8px; text-decoration:none; border-radius:5px; overflow-wrap:anywhere; }
a[aria-current=page] { background:#eef3f6; }
small { display:block; color:#536978; margin-top:2px; }
.clear { text-decoration:underline; margin-bottom:5px; }
input { box-sizing:border-box; width:100%; padding:9px; margin-top:8px; }
.notice { position:absolute; width:1px; height:1px; overflow:hidden; }
@media(max-width:1040px){ button span { display:none; } }
@media(max-width:520px){ .tools { gap:0; } button { padding:10px 5px; } }
</style>
