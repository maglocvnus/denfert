<script setup>
import { computed } from 'vue';

const props = defineProps({
    active: Boolean,
    person: Object,
    loading: Boolean,
    error: String
});
defineEmits(['close']);
const identity = computed(() => props.person?.identification);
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
        <div v-else :key="person.name">
            <h2 lang="fr">{{ person.name }}</h2>
            <p v-if="person.type" class="kind">{{ person.type }} person</p>
            <template v-if="person.alternativeNames?.length">
                <h3>Also known as</h3>
                <ul lang="fr">
                    <li v-for="name in person.alternativeNames" :key="name">{{ name }}</li>
                </ul>
            </template>
            <template v-if="identity">
                <h3>{{ identity.certainty }} identification</h3>
                <p lang="fr">{{ identity.name }}</p>
                <p v-if="identity.birth || identity.death">{{ identity.birth || '?' }}–{{ identity.death || '?' }}</p>
                <p v-if="identity.note" class="note">{{ identity.note }}</p>
            </template>
        </div>
    </aside>
</template>

<style scoped>
aside { line-height: 1.55; box-sizing: border-box; }
button {
    float: right;
    cursor: pointer;
    border: none;
    background: transparent;
    font-size: 1.35rem;
    color: #555;
}
h2 { font: bold 1.45rem/1.25 Georgia, serif; margin-bottom: .4rem; }
h3 { font-size: 1rem; margin: 1.3rem 0 .3rem; }
.kind { color: #666; font-style: italic; }
.kind::first-letter, h3::first-letter { text-transform: uppercase; }
ul { padding-left: 1.2rem; }
p, ul { margin: .25rem 0; }
.note { margin-top: 1rem; }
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
