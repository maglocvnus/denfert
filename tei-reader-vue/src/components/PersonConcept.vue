<script setup>
import { inject, ref, shallowRef, watch } from 'vue';
import { resourcePath } from '../services/resources.js';
import PersonDetails from './PersonDetails.vue';
import { describePersonType, loadPersonOntology } from '../services/personOntology.js';

const language = inject('language');
const props = defineProps({ concept: String, lemma: String, pos: String, personKey: String });
defineEmits(['open']);
const selected = ref(props.concept);
const details = shallowRef(null);
const error = ref('');

watch(() => props.concept, value => { selected.value = value; });
watch(selected, async (reference, _, onCleanup) => {
    let active = true;
    onCleanup(() => { active = false; });
    error.value = '';
    try {
        const ontology = await loadPersonOntology();
        if (active) details.value = describePersonType(ontology, reference, props.personKey);
    } catch (err) {
        if (active) error.value = err.message;
    }
}, { immediate: true });
</script>

<template>
    <section class="concept" aria-label="Person type">
        <button v-if="selected !== concept" class="reset" type="button" @click="selected = concept">
            ← Back to the original concept
        </button>
        <p v-if="error" role="alert">{{ error }}</p>
        <template v-else-if="details">
            <h3 :class="{ 'person-heading': personKey }" aria-live="polite">{{ details.label }}</h3>
            <p>{{ details.definition }}</p>
            <RouterLink :to="resourcePath({ kind: 'concept', id: details.ref })">Explore concept</RouterLink>
            <dl>
                <template v-if="personKey">
                    <dt>Classification</dt>
                    <dd v-for="(path, index) in details.paths" :key="index">
                        <template v-for="(type, i) in path" :key="type.ref">
                            <span v-if="i" class="separator"> › </span>
                            <strong v-if="type.ref === selected">{{ type.label }}</strong>
                            <button v-else type="button" @click="selected = type.ref">{{ type.label }}</button>
                        </template>
                    </dd>
                </template>
                <template v-else-if="details.parents.length">
                    <dt class="type-list inline-label">Supertypes:</dt>
                    <dd>
                        <ul>
                            <li v-for="parent in details.parents" :key="parent.ref">
                                <button type="button" @click="selected = parent.ref">{{ parent.label }}</button>
                            </li>
                        </ul>
                    </dd>
                </template>
                <template v-if="details.children.length">
                    <dt :class="{ 'type-list inline-label': !personKey }">{{ personKey ? 'Subtypes' : 'Subtypes:' }}</dt>
                    <dd>
                        <ul :class="{ 'plain-list': personKey }">
                            <li v-for="child in details.children" :key="child.ref">
                                <button type="button" @click="selected = child.ref">{{ child.label }}</button>
                            </li>
                        </ul>
                    </dd>
                </template>
                <template v-if="personKey && details.lexicalisations.length">
                    <dt>Lexicalisations</dt>
                    <dd v-for="link in details.lexicalisations" :key="link.lang + ':' + link.sense">
                        <button v-if="link.lang === language && (link.lemma !== lemma || link.pos !== pos)"
                            type="button" :lang="language"
                            @click="$emit('open', { ...link, text: link.lemma, senseId: link.sense }, $event.currentTarget)"
                        >{{ link.lemma }}</button>
                        <span v-else :lang="link.lang">{{ link.lemma }}</span>
                        <span class="language"> ({{ link.lang }})</span>
                    </dd>
                </template>
                <template v-if="details.instances.length">
                    <dt :class="{ 'type-list': !personKey }">{{ personKey ? 'Other individuals' : 'Individuals:' }}</dt>
                    <dd v-for="{ ref, person } in details.instances" :key="ref">
                        <details v-if="person">
                            <summary :lang="language">{{ person.name }}</summary>
                            <PersonDetails :person="person" />
                        </details>
                        <span v-else>{{ ref }}</span>
                    </dd>
                </template>
            </dl>
        </template>
        <p v-else>Loading concept…</p>
    </section>
</template>

<style scoped>
.concept {
    border-left: 3px solid #8caecc;
    background: #f3f6fa;
    padding: .9rem 1rem;
    margin: 1rem 0;
    line-height: 1.5;
    overflow-wrap: anywhere;
}
h3 { margin: 0; font-size: inherit; font-weight: bold; }
.person-heading { font-size: 1.1rem; }
.person-heading::first-letter { text-transform: uppercase; }
p { margin: .25rem 0 0; }
dl, dd { margin: 0; }
dt { margin-top: .65rem; font-size: .82rem; font-weight: 600; color: #47596c; }
.type-list { font: inherit; color: inherit; }
.inline-label, .inline-label + dd, .inline-label + dd ul, .inline-label + dd li {
    display: inline;
    margin: 0;
    padding: 0;
}
.inline-label::before { content: ""; display: block; height: .65rem; }
.inline-label::after { content: " "; }
.inline-label + dd li:not(:last-child)::after { content: ", "; }
.plain-list { list-style: none; margin: 0; padding: 0; }
summary, button {
    background: none;
    border: none;
    padding: 0;
    font: inherit;
    color: #174a7e;
    cursor: pointer;
    text-decoration: underline #86a9c8;
    text-underline-offset: .18em;
}
summary:hover, summary:focus-visible, button:hover, button:focus-visible { text-decoration-color: currentColor; }
details[open] summary { font-weight: 600; }
details[open] > div { margin-top: .35rem; padding: .5rem .75rem; background: white; }
.reset { font-size: .88rem; margin-bottom: .6rem; }
.separator, .language { color: #596b7d; }
</style>
