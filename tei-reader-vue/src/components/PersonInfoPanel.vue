<script setup>
import { computed, inject, nextTick, ref, watch } from 'vue';
import { relatedPeople } from '../services/persons.js';
import PersonDetails from './PersonDetails.vue';
import PersonConcept from './PersonConcept.vue';
import WordInformationPanel from './WordInformationPanel.vue';

const props = defineProps({
    active: Boolean,
    persons: Object,
    relationshipTypes: Object,
    personKey: String,
    loading: Boolean,
    error: String
});
defineEmits(['close']);
const personPath = inject('personPath');
// Browsing the register leaves the chapter's selected mention unchanged.
const trail = ref([]);
const currentKey = computed(() => trail.value.at(-1) ?? props.personKey);
const person = computed(() => props.persons?.[currentKey.value]);
const previous = computed(() => props.persons?.[trail.value.at(-2) ?? props.personKey]);
const heading = ref(null);
const panel = ref(null);
const family = computed(() => relatedPeople(person.value, props.persons, props.relationshipTypes, 'family'));
const counterparts = computed(() =>
    relatedPeople(person.value, props.persons, props.relationshipTypes, 'correspondence')
);

async function showPerson(key) {
    const index = trail.value.indexOf(key);
    if (key === props.personKey) trail.value = [];
    else if (index >= 0) trail.value.length = index + 1;
    else trail.value.push(key);
    await nextTick();
    panel.value.scrollTop = 0;
    heading.value.focus({ preventScroll: true });
}

const word = ref(null);
const wordTab = ref('Grammar');
const backButton = ref(null);
let opener;
watch(() => props.personKey, () => {
    trail.value = [];
    if (panel.value) panel.value.scrollTop = 0;
    word.value = null;
    opener = null;
});

async function openWord(entry, button) {
    opener = button;
    word.value = entry;
    await nextTick();
    backButton.value?.focus();
}

async function returnToPerson() {
    word.value = null;
    await nextTick();
    opener?.focus();
}
</script>

<template>
    <aside ref="panel" id="person-info" :class="{ active }" aria-live="polite" aria-label="Person information">
        <button v-if="active" class="close" type="button" aria-label="Clear person selection"
            @click="$emit('close')">×</button>
        <p v-if="error" class="error">{{ error }}</p>
        <template v-else-if="!active">
            <h2>People</h2>
            <p>Select a person icon to see the person’s details and highlight their mentions in this chapter.</p>
        </template>
        <p v-else-if="loading">Loading person information…</p>
        <p v-else-if="!person">No information is available for this person.</p>
        <div v-else v-show="!word" :key="currentKey">
            <button v-if="trail.length" class="back" type="button"
                @click="showPerson(trail.at(-2) ?? personKey)">
                ← Back to <span lang="fr">{{ previous.name }}</span>
            </button>
            <h2 ref="heading" tabindex="-1" lang="fr">{{ person.name }}</h2>
            <PersonDetails :person="person" />
            <section v-if="family.length">
                <h3>Family</h3>
                <p v-for="relative in family" :key="relative.kind + ':' + relative.key">
                    {{ relative.label }}:
                    <button type="button" class="relative" lang="fr"
                        @click="showPerson(relative.key)">{{ relative.name }}</button>
                </p>
            </section>
            <section v-if="counterparts.length">
                <h3>{{ person.type === 'fictional' ? 'Historical counterparts' : 'Fictional counterparts' }}</h3>
                <p v-for="link in counterparts" :key="link.key">
                    <RouterLink v-if="persons[link.key].type === 'historical'" class="counterpart" lang="fr"
                        :to="personPath(link.key)">{{ link.name }}</RouterLink>
                    <button v-else type="button" class="counterpart" lang="fr"
                        @click="showPerson(link.key)">{{ link.name }}</button>
                    ({{ link.certainty }})
                    <button v-if="persons[link.key].type === 'historical'" type="button" class="counterpart preview"
                        @click="showPerson(link.key)">View in panel</button>
                    <span v-if="link.note" class="note">{{ link.note }}</span>
                </p>
            </section>
            <PersonConcept v-for="concept in person.instanceOf" :key="concept"
                :concept="concept" :person-key="currentKey" @open="openWord" />
        </div>
        <template v-if="word && person">
            <button ref="backButton" class="back" type="button" @click="returnToPerson">
                ← Back to <span lang="fr">{{ person.name }}</span>
            </button>
            <WordInformationPanel embedded :word="word" v-model:active-tab="wordTab" />
        </template>
    </aside>
</template>

<style scoped>
aside { line-height: 1.55; box-sizing: border-box; }
.close {
    float: right;
    cursor: pointer;
    border: none;
    background: transparent;
    font-size: 1.35rem;
    color: #555;
}
.relative, .counterpart, .back {
    background: none;
    border: none;
    color: #174a7e;
    cursor: pointer;
    font: inherit;
    text-align: left;
    text-decoration: underline #86a9c8;
    text-underline-offset: .18em;
    padding: 0;
}
.back { margin-bottom: 1rem; }
.preview { margin-left: .5em; font-size: .9em; }
.note { display: block; margin-top: .7rem; }
.relative:hover, .counterpart:hover, .back:hover { text-decoration-color: currentColor; }
h3 { font-size: 1rem; margin: 1.3rem 0 .3rem; }
h2 { font: bold 1.45rem/1.25 Georgia, serif; margin-bottom: .4rem; }
p { margin: .25rem 0; }
@media (max-width: 1100px) {
    #person-info { display: none; }
    #person-info.active {
        display: block;
        top: auto;
        bottom: 0;
        z-index: 2;
        max-height: 35vh;
        padding: 1rem;
        box-shadow: 0 -4px 18px #0001;
    }
}
</style>
