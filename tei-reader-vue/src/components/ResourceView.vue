<script setup>
import { computed, defineAsyncComponent, inject, provide, watch, watchEffect, onMounted, ref, shallowRef } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { loadTextIndex } from '../services/textResources.js';
import ResourceHeading from './ResourceHeading.vue';
import ExternalLink from './ExternalLink.vue';
import App from '../App.vue';
import EtymologyPanel from './EtymologyPanel.vue';
import GraphCanvas from './GraphCanvas.vue';
import { canRead, readerDivision, loadResourceIndex, neighbourhood, types } from '../services/resources.js';

const route = useRoute();
const router = useRouter();
const AuthorGraph = defineAsyncComponent(() => import('./AuthorGraph.vue'));
const index = shallowRef();
const error = ref('');
const texts = shallowRef();
const resource = shallowRef();
provide('personPath', key => index.value?.individuals.find(n => n.kind === 'person' && n.record.identifier === key)?.path);
const author = computed(() => resource.value?.kind === 'person' &&
    resource.value.links.some(link => link.edge.kind === 'author'));
const authorities = computed(() => {
    const node = resource.value;
    const links = [];
    if (node.id.startsWith('wd:')) {
        const id = node.id.slice(3);
        links.push({ url: 'https://www.wikidata.org/wiki/' + id, label: 'Wikidata · ' + id });
    }
    for (const url of [].concat(node.record?.sameAs ?? [])) {
        if (typeof url !== 'string' || !/^https?:\/\//.test(url)) continue;
        const host = new URL(url).hostname;
        links.push({ url, label: ({ 'viaf.org': 'VIAF', 'catalogue.bnf.fr': 'BnF' })[host] ?? host });
    }
    return links;
});
const page = shallowRef();
const groups = computed(() => resource.value && texts.value ? texts.value.lists(resource.value) : {});
const listing = computed(() => route.query.list || (groups.value.m ? 'm' : ''));
const textError = ref('');
onMounted(async () => {
    try {
        index.value = await loadResourceIndex();
        texts.value = await loadTextIndex(index.value);
    } catch (err) {
        if (index.value) {
            loading.value = false;
            textError.value = 'TEI index unavailable. Run npm run tei:index.';
        }
        else error.value = err.message;
    }
});
const loading = ref(true);
watch([index, texts, () => route.path], async ([base, text, path], _, onCleanup) => {
    if (!base) return;
    let cancelled = false;
    onCleanup(() => { cancelled = true; });
    error.value = '';
    const direct = base.resolve(path);
    if (direct || !text) {
        resource.value = direct;
        loading.value = !direct && !text && !textError.value;
        return;
    }
    loading.value = true;
    try {
        const result = await text.resolve(path);
        if (!cancelled) resource.value = result;
    } catch (err) {
        if (!cancelled) error.value = err.message;
    } finally {
        if (!cancelled) loading.value = false;
    }
});
watch([groups, listing, () => route.query.page], async ([available, kind, number], _, onCleanup) => {
    page.value = null;
    if (!Object.hasOwn(available, kind)) return;
    let cancelled = false;
    onCleanup(() => { cancelled = true; });
    try {
        const result = await texts.value.page(resource.value, kind, number);
        if (!cancelled) page.value = result;
    } catch (err) {
        if (!cancelled) textError.value = err.message;
    }
});
function listLocation(list, page) {
    return { path: route.path, query: { ...route.query, list, page, type: undefined, relation: undefined } };
}
const current = inject('currentResource');
watchEffect(() => {
    current.value = loading.value || error.value ? undefined : resource.value;
    if (resource.value) document.title = resource.value.label + ' · Res Maglocuni';
});

const reading = computed(() => !loading.value && !error.value && canRead(resource.value) && route.query.view === 'read');
function readingLocation(division, menu) {
    return index.value.readingLocation(resource.value, division, menu, route.query);
}
const networkOpen = ref(false);
const graph = computed(() => route.query.view === 'graph');
const allLinks = computed(() => [...resource.value.links, ...(page.value?.links ?? [])]);
const links = computed(() => allLinks.value.filter(({ other, label }) =>
    (!route.query.type || other.kind === route.query.type) &&
    (!route.query.relation || label === route.query.relation)));
const network = computed(() => neighbourhood(resource.value, links.value));
const kinds = computed(() => [...new Set(allLinks.value.map(link => link.other.kind))]);
const relations = computed(() => [...new Set(allLinks.value.map(link => link.label))]);
function destination(node) {
    return { path: node.path, query: { view: graph.value ? 'graph' : 'table' } };
}
function select(id) {
    const other = links.value.find(link => link.other.id === id)?.other;
    if (other) router.push(destination(other));
}
function filter(key, value) {
    router.push({ query: { ...route.query, [key]: value || undefined } });
}
</script>

<template>
    <App v-if="reading" :reader-target="resource.to" :division="readerDivision(resource, route.query)"
        :reading-location="readingLocation" :focus-id="resource.work ? resource.id : undefined" />
    <main v-else class="resource">
        <p v-if="textError" role="alert">{{ textError }}</p>
        <p v-if="error" role="alert">Could not load resources. {{ error }}</p>
        <p v-else-if="loading" role="status">Loading resources…</p>
        <h1 v-else-if="!resource">Resource not found</h1>
        <template v-else>
            <ResourceHeading :resource="resource">
                <RouterLink v-if="resource.kind === 'character' && index.firstAppearance(resource)"
                    :to="index.firstAppearance(resource)">First appearance in reader →</RouterLink>
            </ResourceHeading>
            <section v-if="resource.context" class="excerpt">
                <p>… {{ resource.context }} …</p>
                <a :href="resource.sourceUrl">TEI source · {{ resource.id }}</a>
            </section>
            <dl v-if="!graph">
                <div><dt>Source ID</dt><dd>{{ resource.id }}</dd></div>
                <div v-for="(field,i) in resource.properties" :key="i">
                    <dt>{{ field.label }}</dt><dd>{{ field.text }}</dd>
                </div>
                <div v-if="authorities.length">
                    <dt>Identifiers</dt>
                    <dd v-for="link in authorities" :key="link.url"><ExternalLink :href="link.url">{{ link.label }}</ExternalLink></dd>
                </div>
                <div v-if="resource.record?.etymology">
                    <dt>Etymology</dt>
                    <dd><EtymologyPanel :etymology="resource.record.etymology" /></dd>
                </div>
            </dl>
            <nav v-if="groups.m || groups.w" class="concordance" aria-label="Textual references">
                <RouterLink v-for="(group,key) in groups" :key="key" :to="listLocation(key)"
                    :aria-current="listing === key ? 'true' : undefined">
                    {{ key === 'm' ? 'Mentions' : 'Word occurrences' }} ({{ group[1].toLocaleString() }})
                </RouterLink>
                <RouterLink v-if="listing && listing !== 'none'" :to="listLocation('none')">Hide references</RouterLink>
                <template v-if="page && page.pages > 1">
                    <RouterLink v-if="page.number > 1" :to="listLocation(listing,page.number-1)">← Previous</RouterLink>
                    <label>Page <input type="number" min="1" :max="page.pages" :value="page.number"
                        @change="router.push(listLocation(listing, $event.target.value))"> of {{ page.pages }}</label>
                    <RouterLink v-if="page.number < page.pages" :to="listLocation(listing,page.number+1)">Next →</RouterLink>
                </template>
            </nav>
            <div class="filters">
                <h2>Relationships ({{ links.length }})</h2>
                <select aria-label="Resource type" :value="route.query.type || ''" @change="filter('type', $event.target.value)">
                    <option value="">All types</option>
                    <option v-for="kind in kinds" :key="kind" :value="kind">{{ types[kind] }}</option>
                </select>
                <select aria-label="Relationship" :value="route.query.relation || ''" @change="filter('relation', $event.target.value)">
                    <option value="">All relationships</option>
                    <option v-for="label in relations" :key="label">{{ label }}</option>
                </select>
                <RouterLink v-if="route.query.type || route.query.relation" :to="destination(resource)">Clear filters</RouterLink>
            </div>
            <div v-if="graph" class="network">
                <GraphCanvas resource :graph="network" :selected-id="resource.id" @select="select" />
            </div>
            <details v-if="graph && author" :key="resource.id" @toggle="networkOpen = $event.target.open">
                <summary>Explore the full author network</summary>
                <AuthorGraph v-if="networkOpen" :author="{id:resource.record.identifier, name:resource.label}" />
            </details>
            <p v-if="!links.length">No relationships {{ resource.links.length ? 'match these filters' : 'recorded' }}.</p>
            <table v-else>
                <thead><tr><th>Relationship</th><th>Resource</th><th>Type</th></tr></thead>
                <tbody>
                    <tr v-for="{ edge, other, label } in links" :key="edge.id">
                        <td>{{ label }}<small v-if="edge.note">{{ edge.note }}</small></td>
                        <td><RouterLink :to="destination(other)">{{ other.label }}</RouterLink>
                            <small v-if="other.citation">{{ other.citation }} · {{ other.id }}</small>
                            <small v-if="other.context">… {{ other.context }} …</small>
                        </td>
                        <td>{{ types[other.kind] }}
                            <small v-if="other.kind === 'lexeme' || other.kind === 'sense'">{{ other.record.inLanguage }} · {{ other.record.pos }}</small>
                        </td>
                    </tr>
                </tbody>
            </table>
        </template>
    </main>
</template>

<style scoped>
.resource { max-width: 1040px; padding: 24px clamp(12px,4vw,48px); color: #243c54; font: .94rem/1.5 system-ui; overflow-wrap: anywhere; }
summary { cursor:pointer; padding:12px 0; color:#21577b; }
.excerpt { padding: 12px 18px; border-left: 3px solid #a57523; background: #fffefa; }
.excerpt p { font: 1.2rem/1.5 Georgia; margin: 0 0 8px; }
.concordance { display: flex; gap: 14px; flex-wrap: wrap; align-items: center; margin-top: 18px; }
.concordance input { width: 5em; padding: 6px; font: inherit; color: inherit; }
.concordance [aria-current] { font-weight: 600; }
dl, .filters { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
h1, h2 { text-align: left; margin: 0 auto 0 0; font: 2.2rem Georgia, serif; }
h2 { font-size: 1.4rem; }
a { color: #21577b; text-underline-offset: 3px; }
small, code, dt { display: block; color: #52697a; }
dt, small { font-size: .82rem; }
dl { gap: 14px 36px; border-block: 1px solid #d8dad6; padding: 16px 0; }
dd { margin: 0; }
.filters { margin: 24px 0 14px; }
select { max-width: 100%; padding: 8px; font: inherit; color: inherit; border: 1px solid #ccd4da; border-radius: 6px; background: #fffefa; }
.network { display: flex; height: 60dvh; min-height: 320px; margin-bottom: 16px; }
table { width: 100%; text-align: left; border-collapse: collapse; background: #fffefa; }
th, td { padding: clamp(6px,1.4vw,14px); border-bottom: 1px solid #dedfdc; }
th { background: #e6edf2; }
td:first-child::first-letter { text-transform: uppercase; }
tr:hover { background: #eef3f6; }
</style>
