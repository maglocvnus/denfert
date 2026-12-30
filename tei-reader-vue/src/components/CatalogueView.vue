<script setup>
import { computed, inject, shallowRef, ref, watch, defineAsyncComponent } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { catalogue, classes, columns, dataset, languageNodes, multilingual, sections, textual } from '../services/catalogueView.js';
import { loadResourceIndex } from '../services/resources.js';
import { loadTextIndex } from '../services/textResources.js';
import ResourceHeading from './ResourceHeading.vue';
import GraphCanvas from './GraphCanvas.vue';

const KnowledgeGraph = defineAsyncComponent(() => import('./KnowledgeGraph.vue'));
const route = useRoute();
const router = useRouter();
const data = shallowRef();
const result = shallowRef();
const error = ref('');
const kind = computed(() => route.params.kind);
const root = computed(() => route.name === 'home' ? dataset :
    route.name === 'language' ? languageNodes.find(l => l.code === route.params.code) :
    classes.find(c => c.key === kind.value));
const currentResource = inject('currentResource');
watch(root, node => { currentResource.value = node; }, { immediate: true });
const graph = computed(() => route.query.view === 'graph');
const homeGraph = computed(() => root.value === dataset && graph.value);
const isText = computed(() => textual.includes(kind.value));
const listing = computed(() => root.value?.kind === 'class');
const groups = computed(() => sections.map(([title, keys]) => ({
    title, items: classes.filter(c => keys.includes(c.key) && (!root.value.code || multilingual.includes(c.key)))
})).filter(group => group.items.length));
const items = computed(() => listing.value ? result.value?.rows.map(row => row[0]) ?? [] : groups.value.flatMap(g => g.items));
const network = computed(() => ({
    nodes: [root.value, ...items.value].map(({ id, kind, label }) => ({
        id, kind, label: textual.includes(kind) ? id + ' · ' + label : label
    })),
    edges: items.value.map(n => ({ id: 'edge-' + n.id, source: root.value.id, target: n.id, label: listing.value ? 'includes' : 'has class' }))
}));
function target(node) {
    return { path: node.path, query: { view: graph.value ? 'graph' : undefined,
        language: node.kind === 'class' ? root.value.code : undefined } };
}
function select(id) {
    const node = items.value.find(n => n.id === id);
    if (node) router.push(target(node));
}
function update(changes, replace = false) {
    const query = { ...route.query, page: undefined, ...changes };
    router[replace ? 'replace' : 'push']({ path: route.path, query });
}
function sort(i) {
    const same = Number(route.query.sort || 0) === i;
    update({ sort: i, order: same && route.query.order !== 'desc' ? 'desc' : 'asc' });
}
const cells = value => Array.isArray(value) ? value : value == null ? [] : [value];
const needsCatalogue = computed(() => !homeGraph.value && !data.value);
watch(needsCatalogue, async (needed) => {
    if (!needed) return;
    error.value = '';
    try {
        const index = await loadResourceIndex();
        data.value = catalogue(index, await loadTextIndex(index));
    } catch (err) { error.value = err.message; }
}, { immediate: true });
watch([data, root, () => route.query], async ([source, current, query], _, onCleanup) => {
    if (homeGraph.value) return;
    document.title = current ? current.label + (current === dataset ? '' : ' · Res Maglocuni') : 'Resource not found';
    result.value = null;
    if (!source || !listing.value) return;
    error.value = '';
    let cancelled = false;
    onCleanup(() => { cancelled = true; });
    try {
        const page = await source.browse(kind.value, query);
        if (!cancelled) result.value = page;
    } catch (err) { if (!cancelled) error.value = err.message; }
}, { immediate: true });
</script>

<template>
    <KnowledgeGraph v-if="homeGraph" />
    <main v-else class="catalogue">
        <h1 v-if="!root">Resource not found</h1>
        <template v-else>
            <ResourceHeading :resource="root" />
            <p v-if="error" role="alert">{{ error }}</p>
            <p v-else-if="!data">Loading dataset…</p>
            <template v-else>
                <div v-if="listing" class="controls">
                    <input v-if="!isText" type="search" aria-label="Filter rows" placeholder="Filter rows…"
                        :value="route.query.q" @input="update({ q: $event.target.value || undefined }, true)">
                    <select v-if="kind === 'person'" aria-label="Register" :value="route.query.group || ''"
                        @change="update({group: $event.target.value || undefined})">
                        <option value="">All historical people</option>
                        <option value="authors">Authors</option>
                        <option value="others">Others</option>
                    </select>
                    <select v-if="multilingual.includes(kind)" aria-label="Language" :value="route.query.language || ''"
                        @change="update({language: $event.target.value || undefined, work: undefined})">
                        <option value="">All languages</option>
                        <option v-for="l in languageNodes" :key="l.code" :value="l.code">{{ l.label }}</option>
                    </select>
                    <select v-if="['lexeme','sense'].includes(kind)" aria-label="Part of speech" :value="route.query.pos || ''"
                        @change="update({pos: $event.target.value || undefined})">
                        <option value="">All parts of speech</option>
                        <option v-for="pos in data.parts(kind)" :key="pos">{{ pos }}</option>
                    </select>
                    <template v-if="isText">
                        <select aria-label="Work" :value="route.query.work || ''" @change="update({work: $event.target.value || undefined})">
                            <option value="">All works</option>
                            <option v-for="b in data.ranges(kind, route.query.language)" :key="b.id" :value="b.id">{{ b.label }}</option>
                        </select>
                        <button @click="sort(0)">Text order {{ route.query.order === 'desc' ? '↓' : '↑' }}</button>
                    </template>
                    <RouterLink :to="target(root)">Reset</RouterLink>
                    <span v-if="result" role="status">{{ result.total.toLocaleString() }} {{ result.total === 1 ? 'result' : 'results' }}</span>
                </div>
                <p v-if="listing && !result">Loading records…</p>
                <p v-else-if="listing && !result.total">No resources match these filters.</p>
                <template v-else>
                    <div v-if="graph" class="network">
                        <GraphCanvas resource :graph="network" :selected-id="root.id" @select="select" />
                    </div>
                    <div v-if="!listing" class="sections">
                        <section v-for="group in groups" :key="group.title">
                            <h2>{{ group.title }}</h2>
                            <RouterLink v-for="c in group.items" :key="c.id" :to="target(c)">
                                {{ c.label }} <strong>{{ data.count(c.key, root.code).toLocaleString() }}</strong>
                            </RouterLink>
                        </section>
                    </div>
                    <template v-else>
                        <nav v-if="result.pages > 1" aria-label="Pages">
                            <button :disabled="result.page === 1" @click="update({page:result.page-1})">← Previous</button>
                            <label>Page <input type="number" min="1" :max="result.pages" :value="result.page"
                                @change="update({page:$event.target.value})"> of {{ result.pages.toLocaleString() }}</label>
                            <button :disabled="result.page === result.pages" @click="update({page:result.page+1})">Next →</button>
                        </nav>
                        <div class="scroll">
                            <table>
                                <thead><tr>
                                    <th v-for="(title,i) in columns[kind]" :key="title"
                                        :aria-sort="!isText && Number(route.query.sort || 0) === i ? (route.query.order === 'desc' ? 'descending' : 'ascending') : undefined">
                                        <template v-if="isText">{{ title }}</template>
                                        <button v-else @click="sort(i)">{{ title }}</button>
                                    </th>
                                </tr></thead>
                                <tbody><tr v-for="row in result.rows" :key="row[0].id">
                                    <td v-for="(cell,i) in row" :key="i">
                                        <span v-if="!cells(cell).length">—</span>
                                        <template v-for="(value,j) in cells(cell)" :key="j">
                                            <span v-if="j">, </span>
                                            <RouterLink v-if="value.path" :to="target(value)">{{ value.label }}</RouterLink>
                                            <template v-else>{{ value }}</template>
                                        </template>
                                        <small v-if="isText && !i">{{ row[0].id }}</small>
                                    </td>
                                </tr></tbody>
                            </table>
                        </div>
                    </template>
                </template>
            </template>
        </template>
    </main>
</template>

<style scoped>
.catalogue { max-width:1080px; padding:clamp(16px,4vw,48px); color:#243c54; font: .96rem/1.5 system-ui; }
nav,.controls,.sections a { display:flex; flex-wrap:wrap; align-items:center; gap:12px; }
.sections a { justify-content:space-between; }
h1,h2 { text-align:left; font:normal clamp(2rem,5vw,3.2rem) Georgia; margin:0; }
h2 { font-size:1.55rem; padding:16px 20px; background:#e6edf2; }
p { margin:6px 0 0; color:#506575; }
a { color:#21577b; text-underline-offset:3px; }
.sections { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:20px; align-items:start; }
section,table { background:#fffefa; border:1px solid #d9deda; }
section { border-radius:9px; overflow:hidden; }
.sections a { padding:12px 20px; border-top:1px solid #e3e5e2; text-decoration:none; }
strong { font-weight:500; font-variant-numeric:tabular-nums; }
.sections a:hover,tr:hover { background:#edf3f6; }
.controls,.network,nav { margin-bottom:16px; }
nav:not([aria-label]) { margin:0; }
.controls span { margin-left:auto; }
.network { height:56dvh; min-height:320px; display:flex; }
button,select,input { color:inherit; font:inherit; max-width:100%; padding:7px 10px; border-radius:5px; border:1px solid #c9d2d7; background:#fffefa; }
input[type=number] { width:5em; }
button,select { cursor:pointer; }
button:disabled { opacity:.55; cursor:default; }
.scroll { overflow:auto; }
table { width:100%; text-align:left; border-collapse:collapse; }
td,th { padding:12px; border-bottom:1px solid #dedfdc; }
th { background:#e6edf2; white-space:nowrap; }
th button { background:none; border:0; padding:0; font-weight:600; }
[aria-sort=ascending] button::after { content:' ↑'; }
[aria-sort=descending] button::after { content:' ↓'; }
small { display:block; color:#556979; }
@media(max-width:680px){ .sections { grid-template-columns:1fr; } }
</style>
