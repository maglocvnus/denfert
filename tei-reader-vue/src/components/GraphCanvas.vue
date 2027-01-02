<script setup>
import { displayFor } from '../services/resourceDisplay.js';
import { labelStyle, labelText } from '../utils/resourceLabel.js';
import ResourceLabel from './ResourceLabel.vue';
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue';
import { resourcePath } from '../services/resources.js';
import cytoscape from 'cytoscape';
import { spreadLabels, authorPositions } from '../services/graphLayout.js';

const props = defineProps({
    graph: { type: Object, required: true },
    selectedId: String,
    authorId: String,
    resource: Boolean,
    compact: Boolean,
    loading: Boolean,
    error: String
});
const emit = defineEmits(['select', 'reset']);
const canvas = ref(null);
const labels = ref(false);
const visible = computed(() => props.graph);
const selected = computed(() => visible.value.nodes.find(n => n.id === props.selectedId));
const links = computed(() => {
    const id = selected.value?.id;
    return visible.value.edges.filter(e => e.source === id || e.target === id).map(e => {
        const other = e.source === id ? e.target : e.source;
        return { ...e, other: visible.value.nodes.find(n => n.id === other) };
    });
});
let cy, observer, narrow;
// Expanding the reader can move the canvas without resizing it. Refresh
// Cytoscape's cached bounds before it hit-tests a mouse or touch event.
function refreshBounds() {
    cy?.resize();
}
function select(id) {
    if (id && selected.value?.id === id) highlight();
    emit('select', id);
}
// Keep the full title in search and details, with at most three lines on the canvas.
const measure = document.createElement('canvas').getContext('2d');
function caption(node) {
    measure.font = labelStyle(node.kind) + ' 16px Georgia';
    const lines = [''];
    for (const word of labelText(node).split(/[ \n]+|(?<=-)/)) {
        const current = lines.at(-1);
        const next = current + (current && !current.endsWith('-') ? ' ' : '') + word;
        if (measure.measureText(next).width <= 137) lines[lines.length - 1] = next;
        else if (lines.length < 3) lines.push(word);
        else {
            lines[2] = current.replace(/.{1,3}$/, displayFor(node.kind).truncation);
            break;
        }
    }
    return lines.join('\n');
}
// Cytoscape uses a single font per label. Draw the textual ID separately
// so identical occurrences remain distinguishable without italicising IDs.
function identifierBadge(id) {
    const canvas = document.createElement('canvas');
    canvas.width = 300;
    canvas.height = 36;
    const ctx = canvas.getContext('2d');
    ctx.font = '24px system-ui';
    ctx.fillStyle = '#364e5e';
    ctx.textAlign = 'center';
    ctx.fillText(id, 150, 28);
    return canvas.toDataURL();
}
const styles = [
    { selector: 'node', style: {
        shape: 'round-rectangle', width: 150, height: 58,
        label: 'data(caption)', 'font-style': 'data(fontStyle)', 'text-wrap': 'wrap', 'text-max-width': 148,
        'text-valign': 'center', 'font-family': 'Georgia', 'font-size': 16, color: '#1c3244',
        'border-width': 1.6, 'background-color': 'data(fill)', 'border-color': 'data(stroke)'
    } },
    { selector: 'node[badge]', style: {
        height: 76, 'text-margin-y': 9, 'background-image': 'data(badge)',
        'background-width': 150, 'background-height': 18, 'background-position-y': '0%'
    } },
    { selector: 'edge', style: {
        width: 1.8, 'line-color': '#97a3aa', 'curve-style': 'bezier',
        'target-arrow-shape': 'triangle', 'target-arrow-color': '#97a3aa', 'arrow-scale': 1.1,
        'font-family': 'system-ui', 'font-size': 13, color: '#364e5e',
        'text-background-color': '#f8f7f4', 'text-background-opacity': 1, 'text-background-padding': 3,
        'text-wrap': 'wrap', 'text-max-width': 110
    } },
    { selector: 'edge[kind = "correspondence"]', style: { 'line-style': 'dashed' } },
    { selector: 'edge[label = "has subsense"]', style: { label: 'data(label)' } },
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
            if (!props.resource) cy.elements().difference(node.closedNeighborhood()).addClass('dim');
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
    if (props.resource && displayFor(selected.value?.kind).senseTree &&
        visible.value.edges.some(edge => edge.label === 'has subsense')) {
        cy.layout({
            name: 'breadthfirst', roots: [props.selectedId], directed: false,
            animate: false, spacingFactor: 1.15, avoidOverlap: true
        }).run();
        highlight();
        fit();
        return;
    }
    if (props.compact) {
        const others = cy.nodes().filter(node => node.id() !== props.selectedId);
        cy.getElementById(props.selectedId).position({ x: 0, y: 0 });
        const rows = Math.ceil(others.length / 2);
        others.forEach((node, i) => {
            const row = Math.floor(i / 2);
            const single = row * 2 === others.length - 1;
            node.position({
                x: single ? 0 : (i % 2 ? 88 : -88),
                y: row < Math.ceil(rows / 2) ? -100 * (Math.ceil(rows / 2) - row) : (row + 1 - Math.ceil(rows / 2)) * 100
            });
        });
        highlight();
        fit();
        return;
    }
    if (props.resource) {
        cy.layout({
            name: 'concentric', animate: false, minNodeSpacing: 30,
            concentric: node => node.id() === props.selectedId ? 1 : 0,
            levelWidth: () => 1
        }).run();
        highlight();
        fit();
        return;
    }
    if (props.authorId) {
        narrow = cy.width() < 550;
        const positions = authorPositions(visible.value, props.authorId, narrow);
        cy.nodes().positions(node => positions.get(node.id()));
        highlight();
        return;
    }
    // Large dictionaries contain many isolated entries. Avoid a force layout for these.
    if (cy.nodes().length > 250) {
        cy.layout({ name: 'grid', animate: false, spacingFactor: 1.3 }).run();
        highlight();
        return;
    }
    cy.layout({ name: 'cose', randomize: true, animate: false, padding: 26,
        componentSpacing: 75, nodeRepulsion: () => 18000, idealEdgeLength: () => 110 }).run();
    const nodes = cy.nodes();
    const positions = spreadLabels(nodes.map(n => n.position()), cy.width() / cy.height());
    nodes.positions((node, index) => positions[index]);
    highlight();
}
const tooltip = ref(null);
function hideDefinition() {
    tooltip.value = null;
}
function showDefinition({ target }) {
    const node = target.data();
    if (node.kind !== 'concept' || !node.record?.definition) return hideDefinition();
    const { x, y } = target.renderedPosition();
    const above = y > cy.height() / 2;
    const offset = target.renderedHeight() / 2 + 8;
    tooltip.value = {
        text: node.record.definition,
        style: {
            left: 'clamp(var(--half), ' + x + 'px, 100% - var(--half))',
            top: (above ? y - offset : y + offset) + 'px',
            transform: above ? 'translate(-50%, -100%)' : 'translateX(-50%)'
        }
    };
}
let pendingLayout = true;
let pendingSelection = false;
function render() {
    hideDefinition();
    if (!cy || !canvas.value?.clientWidth) {
        pendingLayout = true;
        return;
    }
    pendingLayout = false;
    pendingSelection = false;
    cy.elements().remove();
    const { nodes, edges } = visible.value;
    cy.add([
        ...nodes.map(n => ({ data: {
            ...n, caption: caption(n), fontStyle: labelStyle(n.kind),
            badge: ['persName', 'expression', 'occurrence'].includes(n.kind) ? identifierBadge(n.id) : undefined,
            fill: displayFor(n.kind).colors[0], stroke: displayFor(n.kind).colors[1]
        } })),
        ...edges.map(data => ({ data }))
    ]);
    layout();
}
function zoom(factor) {
    if (!cy) return;
    cy.zoom({ level: cy.zoom() * factor, renderedPosition: { x: cy.width()/2, y: cy.height()/2 } });
}
watch(visible, render);
watch(selected, () => {
    if (props.resource) return; // Changing focus also replaces the neighbourhood.
    if (canvas.value?.clientWidth) highlight();
    else pendingSelection = true;
});
watch(labels, () => cy?.edges().toggleClass('labelled', labels.value));
onMounted(() => {
    cy = cytoscape({ container: canvas.value, style: styles, minZoom: .04, maxZoom: 3,
        autounselectify: true, boxSelectionEnabled: false });
    cy.on('mouseover', 'node', () => { canvas.value.style.cursor = 'pointer'; });
    cy.on('mouseout', 'node', () => { canvas.value.style.cursor = ''; });
    cy.on('mouseover', 'node', showDefinition);
    cy.on('mouseout grab pan zoom tapstart', hideDefinition);
    cy.on('tap', 'node', event => select(event.target.id()));
    cy.on('tap', event => { if (event.target === cy) select(); });
    observer = new ResizeObserver(() => {
        hideDefinition();
        // A hidden canvas has no usable geometry. Keep its pan and zoom until visible.
        if (!canvas.value?.clientWidth) return;
        cy.resize();
        if (pendingLayout) return render();
        if (pendingSelection) {
            pendingSelection = false;
            highlight();
        }
        if (props.compact) fit();
        if (props.authorId && narrow !== (cy.width() < 550)) layout();
    });
    observer.observe(canvas.value);
    render();
});
onBeforeUnmount(() => {
    observer?.disconnect();
    cy?.destroy();
});
</script>

<template>
    <div class="sheet">
        <div ref="canvas" class="canvas" role="img"
            @pointerleave="hideDefinition" @pointerenter="refreshBounds" @pointerdown.capture="refreshBounds"
            :aria-label="resource ? 'Resource network. Follow links in the relationships table below.' : authorId ? 'Author network. Use Select entity to explore by keyboard.' : 'Interactive network. Use Find an entity in Filters to explore by keyboard.'"></div>
        <div v-if="tooltip" class="definition" role="tooltip" :style="tooltip.style">{{ tooltip.text }}</div>
        <div v-if="error || loading || !visible.nodes.length" class="message">
            {{ error || (loading ? 'Loading graph…' : 'No entities visible.') }}
            <button v-if="!loading && !error" @click="emit('reset')">Reset filters</button>
        </div>
        <div class="toolbar">
            <button :aria-pressed="labels" @click="labels = !labels">Show labels</button>
            <button aria-label="Zoom out" @click="zoom(.8)">−</button>
            <button aria-label="Zoom in" @click="zoom(1.25)">+</button>
            <button @click="fit">Fit</button>
            <button v-if="!resource" @click="layout">{{ authorId ? 'Reset layout' : 'Rearrange' }}</button>
        </div>
    </div>
    <section v-if="selected && !resource" aria-label="Selected entity">
        <div class="detail">
            <div>
                <small>{{ displayFor(selected.kind).graphTitle }}</small>
                <h2><ResourceLabel :resource="selected" /></h2>
            </div>
            <RouterLink v-if="authorId" :to="{path: resourcePath(selected), query:{view:'graph'}}">Explore resource</RouterLink>
            <button aria-label="Clear selection" @click="select()">×</button>
        </div>
        <div class="links">
            <button v-for="link in links" :key="link.id" @click="select(link.other.id)" :title="link.note">
                <template v-if="link.source === selected.id">{{ link.label }} → <b><ResourceLabel :resource="link.other" /></b></template>
                <template v-else><b><ResourceLabel :resource="link.other" /></b> → {{ link.label }}</template>
            </button>
            <small v-if="!links.length">No visible relationships</small>
        </div>
    </section>
    <p v-else-if="!resource">Select an entity to explore its relationships. Drag nodes to move them or the background to pan.</p>
</template>

<style scoped>
.detail, .toolbar, .links { display: flex; align-items: center; gap: 8px; }
.detail { justify-content: space-between; }
h2 { margin: 0; font: 1.4rem Georgia, serif; text-align: left; }
small, p { color: #556979; font-size: .85rem; margin: 0; }
.sheet { position: relative; flex: 1; min-height: 260px; border: 1px solid #d8dad6; border-radius: 10px; overflow: hidden;
    background: radial-gradient(#dedfdc .75px, transparent 1px) 0 0 / 18px 18px, #fffefa; }
.definition {
    --half: min(155px, 50% - 8px);
    position: absolute; z-index: 4; pointer-events: none;
    width: calc(2 * var(--half) - 12px); box-sizing: border-box;
    background: #20384c; color: white; border-radius: 7px; padding: 9px 12px;
    box-shadow: 0 3px 10px #18324a30; font: .875rem/1.4 system-ui; text-align: left;
}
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
    .toolbar { gap: 4px; font-size: .8rem; }
    button { padding: 8px 6px; }
    .detail { flex-wrap: wrap; font-size: .8rem; }
    h2 { font-size: 1.08rem; }
}
</style>
