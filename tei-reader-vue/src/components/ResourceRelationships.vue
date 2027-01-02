<script setup>
import { computed, reactive, watch } from 'vue';
import { relationshipGroups } from '../services/resourceDisplay.js';
import SenseTree from './SenseTree.vue';
import ResourceLabel from './ResourceLabel.vue';
import ResourceLink from './ResourceLink.vue';

const props = defineProps({
    display: { type: Object, required: true },
    links: { type: Array, required: true },
    destination: { type: Function, required: true },
    numbered: Boolean,
    embedded: Boolean
});
const limit = computed(() => props.embedded ? 3 : 5);
const expanded = reactive(new Set());
watch(() => props.links, () => expanded.clear());
function toggle(label) {
    if (expanded.has(label)) expanded.delete(label);
    else expanded.add(label);
}

const senseRoots = computed(() => {
    const senses = props.links.filter(l => l.label === 'has sense').map(l => l.other);
    const roots = senses.filter(s => !s.record?.parentId);
    return roots.length && (props.numbered || roots.length < senses.length) ? roots : null;
});

const grouped = computed(() => relationshipGroups(props.links));
</script>

<template>
    <table class="related" :class="{ embedded }" aria-label="Relationships">
        <thead v-if="!embedded"><tr><th scope="col">Relationship</th><th scope="col">Resources</th></tr></thead>
        <tbody>
            <tr v-for="[label, items] in grouped" :key="label">
                <th scope="row">{{ display.relationshipLabels[label] ?? label }}</th>
                <td v-if="label === 'has sense' && senseRoots">
                    <SenseTree :numbered="numbered" :senses="senseRoots" :destination="destination" />
                </td>
                <td v-else>
                    <template v-for="({ other, edge }, i) in expanded.has(label) ? items : items.slice(0, limit)" :key="edge.id">
                        <template v-if="i">, </template>
                        <ResourceLink :to="destination(other)"><ResourceLabel :resource="other" /></ResourceLink>
                        <small v-if="edge.note"> ({{ edge.note }})</small>
                    </template>
                    <button v-if="items.length > limit" type="button" :aria-expanded="expanded.has(label)" @click="toggle(label)">
                        {{ expanded.has(label) ? 'Show less' : 'Show all (' + items.length.toLocaleString() + ')' }}
                    </button>
                </td>
            </tr>
        </tbody>
    </table>
</template>

<style scoped>
table { width:100%; text-align:left; border-collapse:collapse; background:#fffefa; }
th, td { padding:10px 14px; vertical-align:top; }
thead { background:#e6edf2; }
tr { border-bottom:1px solid #dedfdc; }
tbody tr:hover { background:#eef3f6; }
tbody th { width:22%; font-weight:500; }
tbody th::first-letter { text-transform:uppercase; }
td { line-height:1.7; }
a, button { color:#21577b; text-underline-offset:3px; }
small { color:#52697a; }
button { margin-left:8px; padding:2px 4px; background:none; border:0; font:600 .85rem system-ui; cursor:pointer; white-space:nowrap; }
button:hover { text-decoration:underline; }
.embedded { background:transparent; }
.embedded :is(tbody,tr,th,td) { display:block; }
.embedded th { width:auto; padding:10px 0 2px; font-size:.8rem; font-weight:600; color:#506575; }
.embedded td { padding:0 0 10px; }
@media (max-width:540px) {
    th, td { padding:8px 6px; }
}
</style>
