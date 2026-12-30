<script setup>
import { inject, ref, computed, shallowRef, onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { resourcePath } from '../services/resources.js';
import GraphCanvas from './GraphCanvas.vue';
import SlidingSidebar from './SlidingSidebar.vue';
import KnowledgeGraphControls from './KnowledgeGraphControls.vue';
import { loadKnowledgeGraph, filterGraph, entities, relations } from '../services/knowledgeGraph.js';

const graphView = inject('graphView');
const route = useRoute();
const router = useRouter();
const menu = [{ label: 'Knowledge Graph', path: 'knowledge-graph', children: [] }];
const compact = window.matchMedia('(max-width: 760px)');
const collapsed = ref(compact.matches);
const graph = shallowRef({ nodes: [], edges: [] });
const defaults = Object.keys(entities).filter(k => !['chapter', 'lexeme', 'sense'].includes(k));
const kinds = ref([...defaults]);
const relationships = ref(Object.keys(relations));
const includeCollections = ref(false);
const visible = computed(() =>
    filterGraph(graph.value, kinds.value, relationships.value, includeCollections.value));
const error = ref('');
const loading = ref(true);
const selected = computed(() => visible.value.nodes.find(n => n.id === route.query.entity));
function select(id) {
    if (compact.matches) {
        collapsed.value = true;
        window.scrollTo(0, 0);
    }
    router.push({ query: id ? { entity: id } : {} });
}
function reset() {
    kinds.value = [...defaults];
    relationships.value = Object.keys(relations);
    includeCollections.value = false;
}
function reveal() {
    const node = graph.value.nodes.find(n => n.id === route.query.entity);
    if (node && !kinds.value.includes(node.kind)) kinds.value = [...kinds.value, node.kind];
}
watch([graph, () => route.query.entity], reveal, { immediate: true });
const list = ref(null);
watch([graphView, selected], () => {
    if (graphView.value || !selected.value) return;
    const row = list.value?.querySelector('[aria-selected=true]');
    if (!row) return;
    const bounds = list.value.getBoundingClientRect();
    const target = row.getBoundingClientRect();
    if (target.top < bounds.top || target.bottom > bounds.bottom) {
        list.value.scrollTop += target.top - bounds.top;
    }
}, { flush: 'post' });
watch(kinds, () => {
    if (route.query.entity && !selected.value) router.replace({ query: {} });
});

onMounted(async () => {
    document.title = 'Knowledge Graph · Res Maglocuni';
    try {
        graph.value = await loadKnowledgeGraph();
    } catch (err) {
        error.value = err.message;
    } finally {
        loading.value = false;
    }
});
</script>

<template>
    <div class="workspace network" :class="{ collapsed }" @keydown.esc="select()">
        <SlidingSidebar title="Filters" :stack="menu" :collapsed="collapsed" @toggle="collapsed = !collapsed">
            <KnowledgeGraphControls :nodes="graph.nodes" v-model:kinds="kinds" v-model:relationships="relationships"
                v-model:include-collections="includeCollections" @reset="reset" @select="select"/>
        </SlidingSidebar>
        <main>
            <header>
                <div>
                    <h1>Knowledge Graph</h1>
                    <small aria-live="polite">{{ visible.nodes.length }} entities · {{ visible.edges.length }} relationships</small>
                </div>
                <RouterLink v-if="selected" :to="{ path: resourcePath(selected), query: { view: graphView ? 'graph' : 'table' } }">Explore resource</RouterLink>
                <button @click="collapsed = !collapsed" :aria-expanded="!collapsed">Filters</button>
            </header>
            <div v-show="!graphView" ref="list" class="entity-list">
                <p v-if="error || loading || !visible.nodes.length">{{ error || (loading ? 'Loading…' : 'No entities visible.') }}</p>
                <table v-else class="records">
                    <thead><tr><th>Entity</th><th>Category</th></tr></thead>
                    <tbody><tr v-for="node in visible.nodes" :key="node.id" :aria-selected="selected?.id === node.id">
                        <td><button @click="select(node.id)">{{ node.label }}</button></td>
                        <td>{{ entities[node.kind] }}
                            <small v-if="node.record?.pos">{{ node.record.inLanguage }} · {{ node.record.pos }}</small>
                        </td>
                    </tr></tbody>
                </table>
            </div>
            <GraphCanvas :table="!graphView" :graph="visible" :selected-id="selected?.id" :loading="loading" :error="error"
                @reset="reset" @select="select" />
        </main>
    </div>
</template>

<style scoped>
.entity-list { overflow:auto; flex:1; }
.entity-list [aria-selected=true] { background:#dae5ef; }
.entity-list button { text-align:left; }
.network { color: #243c54; }
.network :deep(.person) { --tone: #426e97; }
.network :deep(.character) { --tone: #885999; }
.network :deep(.collection) { --tone: #a17a2a; }
.network :deep(.work) { --tone: #36785d; }
.network :deep(.concept) { --tone: #5864a4; }
.network :deep(.lexeme) { --tone: #a85738; }
.network :deep(.sense) { --tone: #277377; }
.network :deep(.chapter) { --tone: #727d82; }
.network main { display: flex; flex-direction: column; gap: 14px; height: calc(100dvh - 61px); min-height: 550px; max-width: none; font: .92rem system-ui, sans-serif; }
header { display: flex; align-items: center; justify-content: space-between; }
h1 { margin: 0; font: 2rem Georgia, serif; text-align: left; }
small { color: #556979; font-size: .85rem; }
button { font: inherit; color: inherit; cursor: pointer; border: 1px solid #d2d9db; background: #fffefa; padding: 7px 11px; border-radius: 6px; }
button:hover { background: #e0ebf1; }
@media (max-width: 760px) {
    .network main { height: calc(100dvh - 78px); padding: 12px; gap: 10px; }
    h1 { font-size: 1.55rem; }
}
</style>
