<script setup>
import { ref, computed, shallowRef, onMounted, onBeforeUnmount, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import cytoscape from 'cytoscape';
import { spreadLabels } from '../services/graphLayout.js';
import SlidingSidebar from './SlidingSidebar.vue';
import KnowledgeGraphControls from './KnowledgeGraphControls.vue';
import { mainMenu, destinations } from '../navigation.js';
import { loadKnowledgeGraph, filterGraph, entities, relations } from '../services/knowledgeGraph.js';

const route = useRoute();
const router = useRouter();
const menu = [mainMenu, { ...destinations.get('knowledge-graph').item, children: [] }];
const compact = window.matchMedia('(max-width: 760px)');
const collapsed = ref(compact.matches);
const canvas = ref(null);
const graph = shallowRef({ nodes: [], edges: [] });
const defaults = Object.keys(entities).filter(k => k !== 'chapter');
const kinds = ref([...defaults]);
const relationships = ref(Object.keys(relations));
const includeCollections = ref(false);
const visible = computed(() =>
    filterGraph(graph.value, kinds.value, relationships.value, includeCollections.value));
const labels = ref(false);
const error = ref('');
const loading = ref(true);
const selected = computed(() => visible.value.nodes.find(n => n.id === route.query.entity));
const links = computed(() => {
    const id = selected.value?.id;
    return visible.value.edges.filter(e => e.source === id || e.target === id).map(e => {
        const other = e.source === id ? e.target : e.source;
        return { ...e, other: visible.value.nodes.find(n => n.id === other) };
    });
});
let cy, observer;
function select(id) {
    if (compact.matches) {
        collapsed.value = true;
        window.scrollTo(0, 0);
    }
    if (id && selected.value?.id === id) highlight();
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
watch(kinds, () => {
    if (route.query.entity && !selected.value) router.replace({ query: {} });
});

const singular = {
    person: 'Historical person', character: 'Character', collection: 'Collection',
    work: 'Work', chapter: 'Chapter or section'
};

// Keep the full title in search and details, with at most three lines on the canvas.
const measure = document.createElement('canvas').getContext('2d');
measure.font = '16px Georgia';
function caption(label) {
    const lines = [''];
    for (const word of label.split(/\s+|(?<=-)/)) {
        const current = lines.at(-1);
        const next = current + (current && !current.endsWith('-') ? ' ' : '') + word;
        if (measure.measureText(next).width <= 137) lines[lines.length - 1] = next;
        else if (lines.length < 3) lines.push(word);
        else {
            lines[2] = current.replace(/.{1,2}$/, '…');
            break;
        }
    }
    return lines.join('\n');
}
const colors = {
    person: ['#dceaf6', '#426e97'], character: ['#eee3f5', '#885999'],
    work: ['#dceee6', '#36785d'], collection: ['#f7ebce', '#a17a2a'],
    chapter: ['#eceeec', '#727d82']
};
const styles = [
    { selector: 'node', style: {
        shape: 'round-rectangle', width: 150, height: 58,
        label: 'data(caption)', 'text-wrap': 'wrap', 'text-max-width': 148,
        'text-valign': 'center', 'font-family': 'Georgia', 'font-size': 16, color: '#1c3244',
        'border-width': 1.6, 'background-color': 'data(fill)', 'border-color': 'data(stroke)'
    } },
    { selector: 'edge', style: {
        width: 1.8, 'line-color': '#97a3aa', 'curve-style': 'bezier',
        'target-arrow-shape': 'triangle', 'target-arrow-color': '#97a3aa', 'arrow-scale': 1.1,
        'font-family': 'system-ui', 'font-size': 13, color: '#364e5e',
        'text-background-color': '#f8f7f4', 'text-background-opacity': 1, 'text-background-padding': 3,
        'text-wrap': 'wrap', 'text-max-width': 110
    } },
    { selector: 'edge[kind = "correspondence"]', style: { 'line-style': 'dashed' } },
    { selector: 'edge.labelled', style: { label: 'data(label)' } },
    { selector: '.dim', style: { opacity: 0.17 } },
    { selector: 'node.focus', style: { 'border-width': 4, 'border-color': '#173954' } },
    { selector: 'edge.focus', style: { width: 2.6, 'line-color': '#43627a', 'target-arrow-color': '#43627a' } }
];
function highlight() {
    if (!cy) return;
    const node = selected.value && cy.getElementById(selected.value.id);
    cy.batch(() => {
        cy.elements().removeClass('dim focus');
        cy.edges().toggleClass('labelled', labels.value);
        if (node?.length) {
            cy.elements().difference(node.closedNeighborhood()).addClass('dim');
            node.addClass('focus');
            node.connectedEdges().addClass('focus');
        }
    });
    if (node?.length) {
        cy.fit(node.closedNeighborhood(), 28);
        if (cy.zoom() > 1.2 || cy.zoom() < .75) {
            cy.zoom(Math.max(.75, Math.min(1.2, cy.zoom())));
            cy.center(node);
        }
    } else fit();
}
function fit() {
    if (!cy?.nodes().length) return;
    cy.fit(cy.nodes(), 20);
    if (cy.zoom() > 1.2) {
        cy.zoom(1.2);
        cy.center();
    }
}
function layout() {
    if (!cy?.nodes().length) return;
    cy.layout({ name: 'cose', randomize: true, animate: false, padding: 26,
        componentSpacing: 75, nodeRepulsion: () => 18000, idealEdgeLength: () => 110 }).run();
    const nodes = cy.nodes();
    const positions = spreadLabels(nodes.map(n => n.position()), cy.width() / cy.height());
    nodes.positions((node, index) => positions[index]);
    highlight();
}
function render() {
    if (!cy) return;
    cy.elements().remove();
    const { nodes, edges } = visible.value;
    cy.add([
        ...nodes.map(n => ({ data: { ...n, caption: caption(n.label), fill: colors[n.kind][0], stroke: colors[n.kind][1] } })),
        ...edges.map(data => ({ data }))
    ]);
    layout();
}
function zoom(factor) {
    if (!cy) return;
    cy.zoom({ level: cy.zoom() * factor, renderedPosition: { x: cy.width()/2, y: cy.height()/2 } });
}
watch(visible, render);
watch(selected, highlight);
watch(labels, () => cy?.edges().toggleClass('labelled', labels.value));
onMounted(async () => {
    document.title = 'Knowledge Graph · Denfert';
    try {
        const data = await loadKnowledgeGraph();
        if (!canvas.value) return;
        cy = cytoscape({ container: canvas.value, style: styles, minZoom: .04, maxZoom: 3,
            autounselectify: true, boxSelectionEnabled: false });
        cy.on('mouseover', 'node', () => { canvas.value.style.cursor = 'pointer'; });
        cy.on('mouseout', 'node', () => { canvas.value.style.cursor = ''; });
        cy.on('tap', 'node', event => select(event.target.id()));
        cy.on('tap', event => { if (event.target === cy) select(); });
        observer = new ResizeObserver(() => {
            cy.resize();
            if (selected.value) highlight();
            else fit();
        });
        observer.observe(canvas.value);
        graph.value = data;
    } catch (err) {
        error.value = err.message;
    } finally {
        loading.value = false;
    }
});
onBeforeUnmount(() => {
    observer?.disconnect();
    cy?.destroy();
});
</script>

<template>
    <div class="workspace network" :class="{ collapsed }" @keydown.esc="select()">
        <SlidingSidebar :stack="menu" :collapsed="collapsed" @toggle="collapsed = !collapsed"
            @browse="router.push('/')" @select="router.push('/')">
            <KnowledgeGraphControls :nodes="graph.nodes" v-model:kinds="kinds" v-model:relationships="relationships"
                v-model:include-collections="includeCollections" @reset="reset" @select="select"/>
        </SlidingSidebar>
        <main>
            <header>
                <div>
                    <h1>Knowledge Graph</h1>
                    <small aria-live="polite">{{ visible.nodes.length }} entities · {{ visible.edges.length }} relationships</small>
                </div>
                <button @click="collapsed = !collapsed" :aria-expanded="!collapsed">Filters</button>
            </header>
            <div class="sheet">
                <div ref="canvas" class="canvas" role="img" aria-label="Interactive network. Use Find an entity in Filters to explore by keyboard."></div>
                <div v-if="error || loading || !visible.nodes.length" class="message">
                    {{ error || (loading ? 'Loading graph…' : 'No entities visible.') }}
                    <button v-if="!loading && !error" @click="reset">Reset filters</button>
                </div>
                <div class="toolbar">
                    <button :aria-pressed="labels" @click="labels = !labels">Show labels</button>
                    <button aria-label="Zoom out" @click="zoom(.8)">−</button>
                    <button aria-label="Zoom in" @click="zoom(1.25)">+</button>
                    <button @click="fit">Fit</button>
                    <button @click="layout">Rearrange</button>
                </div>
            </div>
            <section v-if="selected" aria-label="Selected entity">
                <div class="detail">
                    <div>
                        <small>{{ singular[selected.kind] }}</small>
                        <h2>{{ selected.label }}</h2>
                    </div>
                    <RouterLink v-if="selected.to" :to="selected.to">
                        {{ selected.kind === 'person' ? 'Biography' : selected.kind === 'collection' ? 'Bibliography' : 'Open in reader' }} ↗
                    </RouterLink>
                    <button aria-label="Clear selection" @click="select()">×</button>
                </div>
                <div class="links">
                    <button v-for="link in links" :key="link.id" @click="select(link.other.id)" :title="link.note">
                        <template v-if="link.source === selected.id">{{ link.label }} → <b>{{ link.other.label }}</b></template>
                        <template v-else><b>{{ link.other.label }}</b> → {{ link.label }}</template>
                    </button>
                    <small v-if="!links.length">No visible relationships</small>
                </div>
            </section>
            <p v-else>Select an entity to explore its relationships. Drag nodes to move them or the background to pan.</p>
        </main>
    </div>
</template>

<style scoped>
.network { color: #243c54; }
.network :deep(.person) { --tone: #426e97; }
.network :deep(.character) { --tone: #885999; }
.network :deep(.collection) { --tone: #a17a2a; }
.network :deep(.work) { --tone: #36785d; }
.network :deep(.chapter) { --tone: #727d82; }
.network main { display: flex; flex-direction: column; gap: 14px; height: 100dvh; min-height: 550px; max-width: none; font: .92rem system-ui, sans-serif; }
header, .detail, .toolbar, .links { display: flex; align-items: center; gap: 8px; }
header, .detail { justify-content: space-between; }
h1,h2 { margin: 0; font: 2rem Georgia, serif; text-align: left; }
h2 { font-size: 1.4rem; }
small, p { color: #556979; font-size: .85rem; margin: 0; }
.sheet { position: relative; flex: 1; min-height: 260px; border: 1px solid #d8dad6; border-radius: 10px; overflow: hidden;
    background: radial-gradient(#dedfdc .75px, transparent 1px) 0 0 / 18px 18px, #fffefa; }
.canvas { position: absolute; inset: 0 0 52px; }
.toolbar { position: absolute; bottom: 10px; right: 10px; }
button, a { font: inherit; color: inherit; cursor: pointer; }
button { border: 1px solid #d2d9db; background: #fffefa; padding: 7px 11px; border-radius: 6px; }
button:hover, button[aria-pressed=true] { background: #e0ebf1; }
.message { position: absolute; inset: 40% 0 auto; text-align: center; }
.detail div { flex: 1; }
.detail button { font-size: 1.3rem; padding: 2px 9px; }
.links { margin-top: 10px; flex-wrap: wrap; max-height: 16dvh; overflow: auto; font-size: .83rem; }
.links button { text-align: left; }
@media (max-width: 760px) {
    .network main { height: calc(100dvh - 78px); padding: 12px; gap: 10px; }
    h1 { font-size: 1.55rem; }
    .toolbar { gap: 4px; font-size: .8rem; }
    button { padding: 8px 6px; }
    .detail { flex-wrap: wrap; font-size: .8rem; }
    h2 { font-size: 1.08rem; }
}
</style>
