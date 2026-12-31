<script setup>
import { labelStyle, labelText } from '../utils/resourceLabel.js';
import { computed, onMounted, ref, shallowRef, watch } from 'vue';
import { authorGraph, loadKnowledgeGraph } from '../services/knowledgeGraph.js';
import { loadProsopography } from '../services/prosopography.js';
import AuthorLink from './AuthorLink.vue';
import GraphCanvas from './GraphCanvas.vue';

const props = defineProps({ author: Object, collection: String, collapsed: Boolean });
defineEmits(['open']);
const data = shallowRef(null);
const person = shallowRef(null);
const error = ref('');
const options = ref({ collections: true, works: true, characters: false, counterparts: false });
const selectedId = ref('');
const authorId = computed(() => person.value?.['@id']);
const dates = computed(() => [person.value?.birthDate, person.value?.deathDate]
    .map(date => date?.slice(0, 4)).filter(Boolean).join('–'));
const available = computed(() => data.value && authorGraph(data.value, authorId.value, {
    characters: true, counterparts: true
}));
const hasCharacters = computed(() => available.value?.nodes.some(node => node.kind === 'character'));
const hasCollections = computed(() => available.value?.nodes.some(node => node.kind === 'collection'));
const hasCounterparts = computed(() => available.value?.edges.some(edge => edge.kind === 'correspondence'));
const visible = computed(() => data.value && authorGraph(data.value, authorId.value, options.value));
watch(visible, graph => {
    if (!graph.nodes.some(node => node.id === selectedId.value)) selectedId.value = '';
});
watch(() => props.collection, () => selectedId.value = '');
onMounted(async () => {
    try {
        const [people, graph] = await Promise.all([loadProsopography(), loadKnowledgeGraph()]);
        person.value = people.find(p => p.identifier === props.author.id);
        data.value = graph;
        options.value.collections = hasCollections.value;
    } catch (err) {
        error.value = err.message;
    }
});
</script>

<template>
    <section class="author-graph" @keydown.esc="selectedId = ''">
        <header>
            <div>
                <h1><AuthorLink :author="author" /></h1>
                <span v-if="dates">{{ dates }}</span>
            </div>
            <button v-if="collapsed" @click="$emit('open')">Open navigation</button>
            <RouterLink v-if="authorId" :to="{ name: 'home', query: { view: 'graph', entity: authorId } }">
                Open Knowledge Graph
            </RouterLink>
        </header>
        <h2 v-if="collection">{{ collection }}</h2>
        <p v-if="error" role="alert">Could not load the graph. {{ error }} Choose a title from the menu.</p>
        <p v-else-if="!visible">Loading graph…</p>
        <template v-else>
            <div class="filters" role="group" aria-label="Author graph filters">
                <label><input type="checkbox" v-model="options.collections" :disabled="!hasCollections">Collections</label>
                <label><input type="checkbox" v-model="options.works">Works</label>
                <label><input type="checkbox" v-model="options.characters" :disabled="!options.works || !hasCharacters">Characters</label>
                <label><input type="checkbox" v-model="options.counterparts"
                    :disabled="!options.works || !options.characters || !hasCounterparts">Historical counterparts</label>
                <select :style="{ fontStyle: labelStyle(visible.nodes.find(n => n.id === selectedId)?.kind) }" aria-label="Select entity" v-model="selectedId">
                    <option value="">Select entity…</option>
                    <option v-for="node in visible.nodes" :key="node.id" :value="node.id" :style="{ fontStyle: labelStyle(node.kind) }">{{ labelText(node) }}</option>
                </select>
            </div>
            <GraphCanvas :graph="visible" :author-id="authorId" :selected-id="selectedId"
                @select="selectedId = $event || ''" />
        </template>
    </section>
</template>

<style scoped>
.author-graph { display: flex; flex-direction: column; gap: 12px; height: calc(100dvh - 60px);
    min-height: 600px; color: #243c54; font: .92rem system-ui, sans-serif; }
header, .filters, label { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
header { justify-content: space-between; }
h1, h2 { margin: 0; text-align: left; font: 2rem Georgia, serif; }
h2 { font-size: 1.2rem; }
span { color: #556979; }
a { color: #174a7e; text-underline-offset: 3px; }
.filters { gap: 8px 16px; }
label { gap: 6px; cursor: pointer; }
input { margin: 0; accent-color: #315774; width: 15px; height: 15px; }
label:has(:disabled) { color: #70777b; cursor: default; }
select, button { font: inherit; color: inherit; border: 1px solid #d2d9db; background: #fffefa; padding: 7px; border-radius: 6px; }
select { max-width: 165px; margin-left: auto; }
@media (max-width: 760px) {
    .author-graph { height: auto; min-height: 85dvh; font-size: .84rem; }
    h1 { font-size: 1.55rem; }
    select { margin-left: 0; }
}
</style>
