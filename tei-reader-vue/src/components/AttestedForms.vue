<script setup>
import { shallowRef, watch } from 'vue';
import ResourceLabel from './ResourceLabel.vue';
import ResourceLink from './ResourceLink.vue';
import { attestedForms, textPath } from '../services/textResources.js';

const props = defineProps({ id: String, language: String });
const rows = shallowRef([]);
const failed = shallowRef(false);
watch(() => props.id, async (id, _, onCleanup) => {
    let active = true;
    onCleanup(() => { active = false; });
    rows.value = [];
    failed.value = false;
    try {
        const result = await attestedForms(id);
        if (active) rows.value = result;
    } catch {
        if (active) failed.value = true;
    }
}, { immediate: true });
</script>

<template>
    <details v-if="rows.length" :key="id">
        <summary>Attested forms ({{ rows.length }})</summary>
        <table>
            <thead><tr><th>Form</th><th>TEI features</th><th>Count</th></tr></thead>
            <tbody>
                <tr v-for="row in rows" :key="row.first">
                    <td><ResourceLink :to="textPath(row.first)" :lang="language"><ResourceLabel :resource="{ kind: 'occurrence', label: row.form }" /></ResourceLink></td>
                    <td>{{ row.msd || '—' }}</td><td>{{ row.count.toLocaleString() }}</td>
                </tr>
            </tbody>
        </table>
    </details>
    <p v-else-if="failed">Attested forms unavailable.</p>
</template>

<style scoped>
details { margin-block: 1rem; }
summary { cursor: pointer; font-weight: 600; }
table { width: 100%; font-size: .9em; overflow-wrap: anywhere; }
th, td { text-align: left; padding: .3em; }
th:last-child, td:last-child { text-align: right; }
</style>
