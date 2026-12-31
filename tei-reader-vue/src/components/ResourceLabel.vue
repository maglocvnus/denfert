<script setup>
import { labelStyle, labelText } from '../utils/resourceLabel.js';

defineProps({ resource: { type: Object, required: true } });
</script>

<template>
    <span class="resource-label" :style="{ fontStyle: labelStyle(resource.kind) }">{{ labelText(resource) }}</span>
</template>
