<script setup>
import { inject } from 'vue';

defineProps({ author: { type: Object, required: true } });
const personPath = inject('personPath');
</script>

<template>
    <RouterLink v-if="personPath(author.id)" :to="personPath(author.id)"
        :title="'Biography of ' + author.name">{{ author.name }}</RouterLink>
    <template v-else>{{ author.name }}</template>
</template>

<style scoped>
a { color: #174a7e; text-decoration-thickness: 1px; text-underline-offset: .18em; }
a:hover { text-decoration-thickness: 2px; }
</style>
