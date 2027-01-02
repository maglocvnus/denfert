<script setup>
import ResourceLink from './ResourceLink.vue';
import ResourceLabel from './ResourceLabel.vue';

defineProps({ senses: Array, destination: Function });
</script>

<template>
    <ul>
        <li v-for="sense in senses" :key="sense.id">
            <ResourceLink :to="destination(sense)"><ResourceLabel :resource="sense" /></ResourceLink>
            <SenseTree v-if="sense.links.some(l => l.label === 'has subsense')"
                :senses="sense.links.filter(l => l.label === 'has subsense').map(l => l.other)"
                :destination="destination" />
        </li>
    </ul>
</template>

<style scoped>
ul { list-style:none; padding:0; margin:0; }
ul ul { margin-left:.4rem; padding-left:1rem; border-left:2px solid #b7ccca; }
a { color:#21577b; text-underline-offset:3px; }
</style>
