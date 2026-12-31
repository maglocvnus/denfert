<script setup>
import ResourceLabel from './ResourceLabel.vue';
import ResourceDetailLine from './ResourceDetailLine.vue';
import { computed, ref, shallowRef, watch } from 'vue';
import { useRoute } from 'vue-router';
import { searchResources, typeNames } from '../services/resourceSearch.js';

const route = useRoute();
const query = computed(() => String(route.query.q ?? '').trim());
const results = shallowRef([]);
const status = ref('');
const kinds = computed(() => [...new Set(results.value.map(item => item.kind))]);
const visible = computed(() => results.value.filter(item => !route.query.kind || item.kind === route.query.kind));
watch(query, async (q, _, onCleanup) => {
    document.title = 'Search · Res Maglocuni';
    results.value = [];
    status.value = q ? 'Searching…' : 'Enter a resource name or URI in the search box.';
    if (!q) return;
    let cancelled = false;
    onCleanup(() => { cancelled = true; });
    try {
        const matches = await searchResources(q);
        if (cancelled) return;
        results.value = matches;
        status.value = matches.length ? '' : 'No matching resources.';
    } catch {
        if (!cancelled) status.value = 'Could not load the search index.';
    }
}, { immediate: true });
</script>

<template>
    <main class="results">
        <h1>Search results</h1>
        <p v-if="status" role="status">{{ status }}</p>
        <template v-else>
            <header>
                <span>{{ visible.length }} {{ visible.length === 1 ? 'match' : 'matches' }} for “{{ query }}”</span>
                <select aria-label="Resource type" :value="route.query.kind || ''"
                    @change="$router.push({ name: 'search', query: {q: query, kind: $event.target.value || undefined} })">
                    <option value="">All resource types</option>
                    <option v-for="kind in kinds" :key="kind" :value="kind">{{ typeNames[kind] }}</option>
                </select>
            </header>
            <RouterLink v-for="item in visible" :key="item.path" :to="item.path">
                <span><ResourceLabel :resource="item" /><ResourceDetailLine v-if="item.detail.length" :parts="item.detail" /></span>
                <small>{{ typeNames[item.kind] }}</small>
            </RouterLink>
        </template>
    </main>
</template>

<style scoped>
.results { max-width:860px; padding:clamp(14px,4vw,42px); font:1rem system-ui; color:#243c54; overflow-wrap:anywhere; }
h1 { text-align:left; font:2.2rem Georgia; margin:0 0 18px; }
header,a { display:flex; justify-content:space-between; align-items:center; gap:14px; padding:14px; }
header { background:#e6edf2; flex-wrap:wrap; }
select { font:inherit; padding:6px; color:inherit; }
a { background:#fffefa; border-bottom:1px solid #dedfdc; color:#21577b; text-decoration:none; }
a:hover { background:#eef3f6; }
small { display:block; color:#536978; }
</style>
