<script setup>
import { computed, shallowRef } from 'vue';
import { loadPersonOntology } from '../services/personOntology.js';
import PersonConcept from './PersonConcept.vue';

const props = defineProps({ word: Object, entry: Object, standalone: Boolean });

const senses = computed(() => {
    const all = props.entry?.senses || [];
    if (props.standalone && !props.word.senseId) return all;
    return all.filter(sense => sense.id === props.word.senseId);
});

const classes = shallowRef();
const error = shallowRef('');
loadPersonOntology().then(ontology => { classes.value = ontology.classes; })
    .catch(err => { error.value = err.message; });

// PersonConcept already renders the shared definition for people.
const meanings = computed(() => senses.value.map(sense => ({
    id: sense.id,
    text: sense.gloss ?? (sense.concept?.startsWith('type:person:')
        ? null : classes.value?.get(sense.concept)?.definition),
    note: sense.usageNote
})).filter(item => item.text || item.note));

const personConcepts = computed(() => {
    const references = senses.value.map(sense => sense.concept)
        .filter(ref => ref?.startsWith('type:person:'));
    return [...new Set(references)];
});

const conceptIntroduction = computed(() => {
    if (!props.standalone) {
        return 'In this context, the concept denoted is:';
    }
    return personConcepts.value.length === 1
        ? 'The concept denoted is:'
        : 'The concepts denoted are:';
});
</script>

<template>
    <p v-if="!standalone && !word.senseId">No sense has been assigned to this occurrence.</p>
    <p v-else-if="!entry">No dictionary entry available.</p>
    <p v-else-if="!senses.length && word.senseId">Sense {{ word.senseId }} not found.</p>
    <p v-else-if="!senses.length">No senses are listed for this word.</p>
    <p v-else-if="error" role="alert">{{ error }}</p>
    <p v-else-if="!classes">Loading meanings…</p>
    <p v-else-if="!personConcepts.length && !meanings.length">
        {{ senses.length === 1 ? 'No ontological concept has been linked to this sense.'
            : 'No ontological concepts have been linked to these senses.' }}
    </p>
    <template v-else>
        <p v-for="meaning in meanings" :key="meaning.id">
            {{ meaning.text }}<template v-if="meaning.text && meaning.note">. </template>{{ meaning.note }}
        </p>
        <p v-if="personConcepts.length">{{ conceptIntroduction }}</p>
        <PersonConcept v-for="concept in personConcepts" :key="concept"
            :concept="concept" :lemma="word.lemma" :pos="word.pos" />
    </template>
</template>
