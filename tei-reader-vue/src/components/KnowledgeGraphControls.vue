<script setup>
import ResourceLabel from './ResourceLabel.vue';
import { ref, computed } from 'vue';
import { entities, relations } from '../services/knowledgeGraph.js';

const props = defineProps({ nodes: Array });
const emit = defineEmits(['select', 'reset']);
const kinds = defineModel('kinds');
const relationships = defineModel('relationships');
const includeCollections = defineModel('includeCollections');
const search = ref('');
const open = ref(false);
const normalize = value => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
const results = computed(() => props.nodes.filter(node =>
    normalize(node.label).includes(normalize(search.value.trim())))
    .sort((a, b) => a.label.localeCompare(b.label)));
function choose(node) {
    if (!node) return;
    search.value = '';
    open.value = false;
    emit('select', node.id);
}
</script>

<template>
    <div class="controls">
        <div @focusout="!$event.currentTarget.contains($event.relatedTarget) && (open = false)"
            @keydown.esc="open = false">
            <input v-model="search" type="search" placeholder="Find an entity…" aria-label="Find an entity"
                @focus="open = true" @input="open = true" @keydown.enter.prevent="choose(results[0])">
            <div v-if="open" class="results">
                <button v-for="node in results" :key="node.id" @click="choose(node)">
                    <i :class="node.kind"></i><ResourceLabel :resource="node" />
                    <small v-if="node.record?.pos">{{ node.record.inLanguage }} · {{ node.record.pos }}</small>
                </button>
                <small v-if="!results.length">No matching entities</small>
            </div>
        </div>
        <fieldset>
            <legend>Entities</legend>
            <label v-for="(name, kind) in entities" :key="kind">
                <input type="checkbox" v-model="kinds" :value="kind">
                <i :class="kind"></i>{{ name }}
            </label>
        </fieldset>
        <fieldset>
            <legend>Relationships</legend>
            <template v-for="(name, kind) in relations" :key="kind">
                <label>
                    <input type="checkbox" v-model="relationships" :value="kind">{{ name }}
                </label>
                <label v-if="kind === 'author'" class="nested">
                    <input type="checkbox" v-model="includeCollections"
                        :disabled="!relationships.includes('author')">Include collections
                </label>
            </template>
        </fieldset>
        <button class="reset" @click="search = ''; emit('reset')">Reset filters</button>
    </div>
</template>

<style scoped>
.controls { padding: 0 6px; font-size: .9rem; }
fieldset { padding: 0; margin: 1.4rem 0 0; border: 0; }
legend { font-weight: 600; margin-bottom: .4rem; }
label, button { display: flex; align-items: center; gap: 8px; min-height: 33px; cursor: pointer; }
.nested { margin-left: 23px; font-size: .85rem; }
.nested:has(:disabled), input:disabled { cursor: default; color: #70777b; }
input { margin: 0; accent-color: #315774; cursor: pointer; }
input[type=search] { width: 100%; padding: 10px; border: 1px solid #c8ccc8; background: #fffefa; border-radius: 6px; font: inherit; cursor: text; }
input[type=checkbox] { width: 15px; height: 15px; }
button { font: inherit; text-align: left; color: inherit; background: transparent; border: 0; }
.results { max-height: 190px; overflow: auto; background: white; border-radius: 5px; padding: 4px; }
.results button { width: 100%; padding: 5px; }
button:hover { background: #e2e5e4; }
.reset { margin-top: 1rem; text-decoration: underline; text-underline-offset: 3px; }
i { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; background: var(--tone); }
</style>
