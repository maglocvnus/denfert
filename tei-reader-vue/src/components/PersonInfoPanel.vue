<script setup>
import { nextTick, ref, watch } from 'vue';
import PersonDetails from './PersonDetails.vue';
import PersonConcept from './PersonConcept.vue';
import WordInformationPanel from './WordInformationPanel.vue';

const props = defineProps({
    active: Boolean,
    person: Object,
    personKey: String,
    loading: Boolean,
    error: String
});
defineEmits(['close']);
const word = ref(null);
const wordTab = ref('Grammar');
const backButton = ref(null);
let opener;
watch(() => props.personKey, () => {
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
    <aside id="person-info" :class="{ active }" aria-live="polite" aria-label="Person information">
        <button v-if="active" type="button" aria-label="Clear person selection"
            @click="$emit('close')">×</button>
        <p v-if="error" class="error">{{ error }}</p>
        <template v-else-if="!active">
            <h2>People</h2>
            <p>Select a person icon to see the person’s details and highlight their mentions in this chapter.</p>
        </template>
        <p v-else-if="loading">Loading person information…</p>
        <p v-else-if="!person">No information is available for this person.</p>
        <div v-else v-show="!word" :key="personKey">
            <h2 lang="fr">{{ person.name }}</h2>
            <PersonDetails :person="person" />
            <PersonConcept v-for="concept in person.instanceOf" :key="concept"
                :concept="concept" :person-key="personKey" @open="openWord" />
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
button:not(.back) {
    float: right;
    cursor: pointer;
    border: none;
    background: transparent;
    font-size: 1.35rem;
    color: #555;
}
.back {
    background: none;
    border: none;
    color: #174a7e;
    cursor: pointer;
    font: inherit;
    text-align: left;
    text-decoration: underline #86a9c8;
    text-underline-offset: .18em;
    padding: 0;
    margin-bottom: 1rem;
}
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
