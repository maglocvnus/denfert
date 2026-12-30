<script setup>
import ExternalLink from './ExternalLink.vue';
import { computed, inject, shallowRef, watch } from 'vue';
import { loadPersons } from '../services/persons.js';
import { worksBy } from '../authors.js';
import { loadCatalogue } from '../services/catalogue.js';
import { loadRegister } from '../services/prosopography.js';

import BrowseGraph from './BrowseGraph.vue';
const graphView = inject('graphView');
const props = defineProps({ identifier: String, group: String });
const emit = defineEmits(['authors']);
function biography(entry) {
    return { name: 'biography', params: { person: entry.identifier } };
}
const group = shallowRef(null);
const label = computed(() => group.value === 'authors' ? 'Authors' : 'Others');
const parent = computed(() => {
    return props.identifier && group.value
        ? { name: 'entities/' + group.value, label: label.value }
        : { name: 'entities', label: 'Prosopography' };
});
const people = shallowRef(null);
const failed = shallowRef(false);
const person = computed(() => people.value?.find(p => p.identifier === props.identifier));
const catalogue = shallowRef([]);
const register = shallowRef(null);
const registerFailed = shallowRef(false);
const counterparts = computed(() => {
    const links = register.value?.[props.identifier]?.inverseRelationships?.historicalCounterpartOf ?? [];
    return links.flatMap(link => {
        const key = link.ref.slice('token:person:'.length);
        const character = register.value[key];
        const appearance = character?.firstAppearance;
        const book = catalogue.value.find(item => item.id === appearance?.book);
        if (!book) return [];
        return [{
            key, name: character.name, certainty: link.certainty, title: book.title,
            to: { name: 'fr/texts/entry', params: { id: book.id },
                query: { division: String(appearance.division), character: key } }
        }];
    });
});
const catalogueFailed = shallowRef(false);
const works = computed(() => person.value
    ? worksBy(catalogue.value, { id: person.value.identifier }).sort((a, b) => a.year - b.year)
    : []);
const nodes = computed(() => person.value ? [
    ...works.value.map(book => ({ label: book.title, detail: book.year, tone: 'work',
        to: { name: 'fr/texts/entry', params: { id: book.id } } })),
    ...counterparts.value.map(link => ({ ...link, detail: link.title }))
] : people.value.map(entry => ({
    name: entry.name, tone: 'person', to: biography(entry)
})));
const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });

function lifeEvent(date, place) {
    const text = date?.length === 10 ? dateFormat.format(new Date(date)) : date;
    return [text, place?.name].filter(Boolean).join(', ');
}

function occupation(item) {
    const dates = [item.startDate, item.endDate].filter(Boolean).join('–');
    return (item.hasOccupation ?? item).name + (dates ? ' (' + dates + ')' : '');
}

const authorities = computed(() => {
    const record = person.value;
    const links = [];
    if (record['@id'].startsWith('wd:')) {
        const id = record['@id'].slice(3);
        links.push({ url: 'https://www.wikidata.org/wiki/' + id, label: 'Wikidata · ' + id });
    }
    for (const url of record.sameAs ?? []) {
        const host = new URL(url).hostname;
        links.push({ url, label: ({ 'viaf.org': 'VIAF', 'catalogue.bnf.fr': 'BnF' })[host] ?? host });
    }
    return links;
});

watch(() => [props.group, props.identifier], async ([selected, id], _, onCleanup) => {
    let cancelled = false;
    onCleanup(() => { cancelled = true; });
    failed.value = false;
    people.value = null;
    group.value = selected;
    try {
        // Existing biography URLs contain only the person's identifier.
        const keys = selected ? [selected] : ['authors', 'others'];
        const lists = await Promise.all(keys.map(loadRegister));
        if (cancelled) return;
        const index = id ? lists.findIndex(list => list.some(p => p.identifier === id)) : 0;
        group.value = keys[index];
        people.value = lists[index] ?? [];
        if (group.value === 'authors') {
            emit('authors', people.value.map(entry => ({
                label: entry.name, path: entry.identifier, to: biography(entry)
            })));
        }
    } catch {
        if (!cancelled) failed.value = true;
    }
}, { immediate: true });

watch(person, async value => {
    if (!value) return;
    document.title = value.name + ' · Res Maglocuni';
    if (!register.value) {
        registerFailed.value = false;
        loadPersons().then(data => { register.value = data; }).catch(() => { registerFailed.value = true; });
    }
    catalogueFailed.value = false;
    try {
        catalogue.value = await loadCatalogue('fr');
    } catch {
        catalogueFailed.value = true;
    }
}, { flush: 'post' });
</script>

<template>
    <section class="register">
        <BrowseGraph v-if="people" v-show="graphView" :title="person?.name || (identifier ? 'Prosopography' : label)"
            :parent="parent.label" :nodes="nodes"
            @up="$router.push({ name: parent.name })" @open="$router.push($event.to)" />
        <h1 v-if="!identifier && !graphView">{{ label }}</h1>
        <p v-if="failed" role="alert">Could not load the historical register. Please reload the page.</p>
        <p v-else-if="!people" role="status">Loading historical records…</p>
        <template v-else-if="!identifier && !graphView">
            <template v-if="group === 'authors'">
                <p>This section brings together the writers whose works are included in the Res Maglocuni corpus.</p>
                <p>Select an author’s name from the menu or the alphabetical list below to read their biography and explore their works in the corpus.</p>
            </template>
            <template v-else>
                <p>This section brings together historical people mentioned in Res Maglocuni’s texts or associated with fictional characters.</p>
                <p>Select a name from the alphabetical list below to read the person’s biography and explore their connections to the texts. Use the menu to switch to Authors.</p>
            </template>
            <ul>
                <li v-for="entry in people" :key="entry.identifier">
                    <RouterLink :to="biography(entry)">
                        <span>{{ entry.name }}</span>
                        <small>{{ entry.birthDate?.slice(0, 4) }}–{{ entry.deathDate?.slice(0, 4) }}</small>
                    </RouterLink>
                </li>
            </ul>
            <p v-if="!people.length">No historical records yet.</p>
        </template>
        <article v-else-if="person">
            <h1>{{ person.name }}</h1>
            <dl>
                <dt>Born</dt><dd>{{ lifeEvent(person.birthDate, person.birthPlace) }}</dd>
                <dt>Died</dt><dd>{{ lifeEvent(person.deathDate, person.deathPlace) }}</dd>
                <template v-if="person.alternateName">
                    <dt>Also known as</dt><dd>{{ person.alternateName }}</dd>
                </template>
                <template v-if="person.nationality">
                    <dt>Nationality</dt><dd>{{ person.nationality.name }}</dd>
                </template>
                <dt>Gender</dt><dd>{{ person.gender }}</dd>
                <dt>Occupations</dt>
                <dd>
                    <div v-for="item in person.hasOccupation" :key="occupation(item)">
                        <span lang="en">{{ occupation(item) }}</span>
                    </div>
                </dd>
                <dt>Identifiers</dt>
                <dd><ExternalLink v-for="link in authorities" :key="link.url" :href="link.url">{{ link.label }}</ExternalLink></dd>
            </dl>
            <p v-if="catalogueFailed" role="alert">Could not load the French catalogue.</p>
            <p v-if="registerFailed" role="alert">Could not load character relationships.</p>
            <section v-if="counterparts.length">
                <h2>Fictional counterparts</h2>
                <ul>
                    <li v-for="link in counterparts" :key="link.key">
                        <RouterLink :to="link.to">
                            <span lang="fr">{{ link.name }} · <em>{{ link.title }}</em></span>
                            <small>{{ link.certainty }}</small>
                        </RouterLink>
                    </li>
                </ul>
            </section>
            <section v-if="works.length">
                <h2>Works in the French catalogue</h2>
                <ul>
                    <li v-for="work in works" :key="work.id">
                        <RouterLink :to="{ name: 'fr/texts/entry', params: { id: work.id } }">
                            <span lang="fr"><em>{{ work.title }}</em></span>
                            <small>{{ work.year }}</small>
                        </RouterLink>
                    </li>
                </ul>
            </section>
        </article>
        <h1 v-else-if="identifier">Person not found</h1>
    </section>
</template>

<style scoped>
.register { max-width: 44rem; margin: clamp(1rem, 8vh, 6rem) auto; line-height: 1.55; }
h1 { color: #243c54; text-align: left; margin: .6em 0 .25em; line-height: 1.2; font-size: clamp(1.65rem, 4vw, 2.3rem); }
h2 { color: #243c54; font-size: 1.35rem; margin-top: 2rem; }
a { color: #174a7e; text-underline-offset: .2em; }
small, dt { color: #526477; font: .95rem/1.5 system-ui, sans-serif; }
ul { list-style: none; padding: 0; }
li, dl { border-top: 1px solid #cccfcf; }
li:last-child { border-bottom: 1px solid #cccfcf; }
li a { display: flex; align-items: baseline; justify-content: space-between; gap: 1rem; padding: 1rem 0; text-decoration: none; font-size: 1.2rem; }
li a:hover span, li a:focus-visible span { text-decoration: underline; }
small { white-space: nowrap; font-variant-numeric: tabular-nums; }
dl { margin-top: 1.6rem; padding-top: 1.4rem; display: grid; grid-template-columns: 9rem 1fr; gap: 1rem; align-items: baseline; }
dd { margin: 0; font-size: 1.08rem; }
dd a { display: inline-block; margin-right: 1rem; }
div a { margin-left: .5rem; font-size: .95rem; }
@media (max-width: 560px) {
    dl, li a { display: block; }
    small { display: block; }
    dd { margin-bottom: 1rem; }
}
</style>
