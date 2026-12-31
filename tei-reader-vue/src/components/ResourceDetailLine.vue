<script setup>
import ResourceLabel from './ResourceLabel.vue';

defineProps({ parts: { type: Array, required: true } });
</script>

<template>
    <small>
        <template v-for="(part, i) in parts" :key="i">
            <template v-if="i"> · </template>
            <ResourceLabel v-if="part.kind" :resource="part" />
            <template v-else>{{ part }}</template>
        </template>
    </small>
</template>
