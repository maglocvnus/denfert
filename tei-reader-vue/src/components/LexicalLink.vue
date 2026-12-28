<script setup>
import { inject } from 'vue';
const language = inject('language');
defineProps({ word: { type: Object, required: true } });
defineEmits(['open']);
</script>

<template>
    <button v-if="word.available" type="button" :lang="language"
        @click="$emit('open', word)">{{ word.lemma }}</button>
    <strong v-else :lang="language">{{ word.lemma }}</strong>
</template>

<style scoped>
button {
    padding: 0;
    border: none;
    background: transparent;
    font: inherit;
    font-weight: bold;
    color: inherit;
    cursor: pointer;
    text-decoration: underline #86a9c8;
    text-underline-offset: .18em;
}
button:hover, button:focus-visible {
    color: #174a7e;
    text-decoration-color: currentColor;
    text-decoration-thickness: 2px;
}
</style>
