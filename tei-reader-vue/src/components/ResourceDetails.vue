<script setup>
import ResourceLabel from './ResourceLabel.vue';
import ResourceDetailLine from './ResourceDetailLine.vue';
import { computed, ref, shallowRef, watch, defineAsyncComponent, toRefs } from 'vue';
import { neighbourhood, types } from '../services/resources.js';
import ExternalLink from './ExternalLink.vue';
import ResourceLink from './ResourceLink.vue';
import AttestedForms from './AttestedForms.vue';
import EtymologyPanel from './EtymologyPanel.vue';
import GraphCanvas from './GraphCanvas.vue';

const props = defineProps({
    resource: { type: Object, required: true },
    texts: Object,
    location: { type: Object, required: true },
    embedded: Boolean
});
const { resource, texts, location: route } = toRefs(props);
const emit = defineEmits(['navigate']);
const textError = ref('');
const AuthorGraph = defineAsyncComponent(() => import('./AuthorGraph.vue'));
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
const listing = computed(() => route.value.query.list || (groups.value.m ? 'm' : ''));
watch([groups, listing, () => route.value.query.page], async ([available, kind, number], _, onCleanup) => {
    textError.value = '';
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
}, { immediate: true });
function listLocation(list, page) {
    return { path: route.value.path, query: { ...route.value.query, list, page, type: undefined, relation: undefined } };
}
const networkOpen = ref(false);
const graph = computed(() => route.value.query.view === 'graph');
const allLinks = computed(() => [...resource.value.links, ...(page.value?.links ?? [])]);
const links = computed(() => allLinks.value.filter(({ other, label }) =>
    (!route.value.query.type || other.kind === route.value.query.type) &&
    (!route.value.query.relation || label === route.value.query.relation)));
// Linked values are already navigable in the panel. Retain raw TEI fields
// when an entry or a sense is missing from the lexicon.
const properties = computed(() => {
    const { properties, links, kind } = resource.value;
    if (!props.embedded) return properties;
    const linked = new Set(links.map(link => link.label));
    return properties.filter(({ label }) => {
        if (label === 'Lemma') return kind !== 'lexeme' && !linked.has('has lemma');
        if (label === 'Sense') return !linked.has('has sense');
        if (label === 'Reference') return !linked.has('refers to');
        return true;
    });
});
const grouped = computed(() => {
    const result = new Map();
    for (const link of links.value) {
        if (!result.has(link.label)) result.set(link.label, []);
        result.get(link.label).push(link);
    }
    if (result.has('occurs in')) {
        const citations = result.get('occurs in');
        result.delete('occurs in');
        result.set('occurs in', citations);
    }
    return result;
});
const graphPage = ref(0);
watch(links, () => { graphPage.value = 0; });
const network = computed(() => neighbourhood(resource.value, props.embedded
    ? links.value.slice(graphPage.value * 6, graphPage.value * 6 + 6) : links.value));
const kinds = computed(() => [...new Set(allLinks.value.map(link => link.other.kind))]);
const relations = computed(() => [...new Set(allLinks.value.map(link => link.label))]);
function destination(node) {
    return { path: node.path, query: { view: graph.value ? 'graph' : 'table' } };
}
function select(id) {
    const other = links.value.find(link => link.other.id === id)?.other;
    if (other) emit('navigate', destination(other));
}
function filter(key, value) {
    emit('navigate', { query: { ...route.value.query, [key]: value || undefined } });
}

</script>

<template>
    <div class="details" :class="{ embedded }">
        <p v-if="textError" role="alert">{{ textError }}</p>
        <section v-if="resource.context && (!embedded || !graph)" class="excerpt">
            <p>… {{ resource.context }} …</p>
            <a :href="resource.sourceUrl" target="_blank" rel="noopener">TEI source · {{ resource.id }}</a>
        </section>
        <dl v-if="!graph">
            <div v-if="!embedded"><dt>Source ID</dt><dd>{{ resource.id }}</dd></div>
            <div v-for="(field,i) in properties" :key="i">
                <dt>{{ field.label }}</dt>
                <dd>
                    <ResourceLabel v-if="field.label === 'Lemma'" :resource="{ kind: 'lexeme', label: field.text }" />
                    <template v-else>{{ field.text }}</template>
                </dd>
            </div>
            <div v-if="authorities.length">
                <dt>Identifiers</dt>
                <dd v-for="link in authorities" :key="link.url"><ExternalLink :href="link.url">{{ link.label }}</ExternalLink></dd>
            </div>
            <div v-if="resource.record?.etymology" class="etymology">
                <dt>Etymology</dt>
                <dd><EtymologyPanel :etymology="resource.record.etymology" /></dd>
            </div>
        </dl>
        <AttestedForms v-if="!graph && resource.kind === 'lexeme'" :id="resource.id"
            :language="resource.record.inLanguage" />
        <nav v-if="groups.m || groups.w" class="concordance" aria-label="Textual references">
            <ResourceLink v-for="(group,key) in groups" :key="key" :to="listLocation(key)"
                :aria-current="listing === key ? 'true' : undefined">
                {{ key === 'm' ? 'Mentions' : 'Word occurrences' }} ({{ group[1].toLocaleString() }})
            </ResourceLink>
            <ResourceLink v-if="listing && listing !== 'none'" :to="listLocation('none')">Hide references</ResourceLink>
            <template v-if="page && page.pages > 1">
                <ResourceLink v-if="page.number > 1" :to="listLocation(listing,page.number-1)">← Previous</ResourceLink>
                <label>Page <input type="number" min="1" :max="page.pages" :value="page.number"
                    @change="emit('navigate', listLocation(listing, $event.target.value))"> of {{ page.pages }}</label>
                <ResourceLink v-if="page.number < page.pages" :to="listLocation(listing,page.number+1)">Next →</ResourceLink>
            </template>
        </nav>
        <div class="filters" v-if="!embedded || links.length > 6 || route.query.type || route.query.relation">
            <h2>Relationships ({{ links.length }})</h2>
            <select aria-label="Resource type" :value="route.query.type || ''" @change="filter('type', $event.target.value)">
                <option value="">All types</option>
                <option v-for="kind in kinds" :key="kind" :value="kind">{{ types[kind] }}</option>
            </select>
            <select aria-label="Relationship" :value="route.query.relation || ''" @change="filter('relation', $event.target.value)">
                <option value="">All relationships</option>
                <option v-for="label in relations" :key="label">{{ label }}</option>
            </select>
            <ResourceLink v-if="route.query.type || route.query.relation" :to="destination(resource)">Clear filters</ResourceLink>
        </div>
        <nav v-if="embedded && graph && links.length > 6" class="graph-pages" aria-label="Graph neighbours">
            <button :disabled="!graphPage" @click="graphPage--">← Previous</button>
            {{ graphPage + 1 }} / {{ Math.ceil(links.length / 6) }}
            <button :disabled="(graphPage + 1) * 6 >= links.length" @click="graphPage++">Next →</button>
        </nav>
        <div v-if="graph" class="network">
            <GraphCanvas resource :compact="embedded" :graph="network" :selected-id="resource.id" @select="select" />
        </div>
        <details v-if="!embedded && graph && author" :key="resource.id" @toggle="networkOpen = $event.target.open">
            <summary>Explore the full author network</summary>
            <AuthorGraph v-if="networkOpen" :author="{id:resource.record.identifier, name:resource.label}" />
        </details>
        <p v-if="!links.length">No relationships {{ resource.links.length ? 'match these filters' : 'recorded' }}.</p>
        <template v-else>
            <div v-if="embedded" class="related">
                <section v-for="[label, items] in grouped" :key="label">
                    <h3>{{ label }}</h3>
                    <ResourceLink v-for="{other, edge} in items" :key="edge.id" :to="destination(other)">
                        <span><ResourceLabel :resource="other" /> <small>{{ types[other.kind] }}</small></span>
                        <small v-if="edge.note">{{ edge.note }}</small>
                        <ResourceDetailLine v-if="other.citation" :parts="other.citation" />
                        <small v-if="other.context">… {{ other.context }} …</small>
                    </ResourceLink>
                </section>
            </div>
            <table v-else>
                <thead><tr><th>Relationship</th><th>Resource</th><th>Type</th></tr></thead>
                <tbody>
                    <tr v-for="{ edge, other, label } in links" :key="edge.id">
                        <td>{{ label }}<small v-if="edge.note">{{ edge.note }}</small></td>
                        <td><ResourceLink :to="destination(other)"><ResourceLabel :resource="other" /></ResourceLink>
                            <ResourceDetailLine v-if="other.citation" :parts="other.citation" />
                            <small v-if="other.context">… {{ other.context }} …</small>
                        </td>
                        <td>{{ types[other.kind] }}
                            <small v-if="other.kind === 'lexeme' || other.kind === 'sense'">{{ other.record.inLanguage }} · {{ other.record.pos }}</small>
                        </td>
                    </tr>
                </tbody>
            </table>
        </template>
    </div>
</template>

<style scoped>
.details { color: #243c54; font: .94rem/1.5 system-ui; overflow-wrap: anywhere; }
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
dl { gap: 14px 36px; border-bottom: 1px solid #d8dad6; padding: 16px 0; }
dd { margin: 0; }
.filters { margin: 24px 0 14px; }
select { max-width: 100%; padding: 8px; font: inherit; color: inherit; border: 1px solid #ccd4da; border-radius: 6px; background: #fffefa; }
.network { display: flex; height: 60dvh; min-height: 320px; margin-bottom: 16px; }
table { width: 100%; text-align: left; border-collapse: collapse; background: #fffefa; }
th, td { padding: clamp(6px,1.4vw,14px); border-bottom: 1px solid #dedfdc; }
th { background: #e6edf2; }
td:first-child::first-letter { text-transform: uppercase; }
tr:hover { background: #eef3f6; }

.graph-pages { display:flex; align-items:center; justify-content:space-between; margin:8px 0; }
.embedded { font-size: .9rem; }
.embedded .excerpt { padding: 10px 14px; }
.embedded .excerpt p { font-size: 1.05rem; }
.embedded dl { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; align-items:start; }
.embedded .etymology { grid-column:1/-1; }
.embedded .network { height: clamp(330px,48dvh,600px); }
.embedded .filters { gap:6px; margin:14px 0; }
.embedded .filters h2 { width:100%; font-size:1rem; }
.embedded select { padding:5px; max-width:100%; }
.related h3 { font-size:.78rem; font-weight:600; color:#506575; margin:16px 0 3px; }
.related h3::first-letter { text-transform:uppercase; }
.related a { display:block; padding:8px 22px 8px 0; position:relative; text-decoration:none; border-bottom:1px solid #e3e8ea; }
.related a::after { content:'›'; position:absolute; right:5px; top:4px; font-size:1.25rem; }
.related a:hover { background:#eef4f7; }
.related span small { display:inline; margin-left:.45em; }
</style>
