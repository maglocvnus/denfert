<script setup>
import { computed } from 'vue';
import DOMPurify from 'dompurify';

const props = defineProps({ etymology: String });
const formatted = computed(() => DOMPurify.sanitize(props.etymology || '', {
    ALLOWED_TAGS: ['i', 'b'],
    ALLOWED_ATTR: []
}));
</script>

<template>
    <p v-if="etymology" v-html="formatted"></p>
    <p v-else>No etymology is available for this word.</p>
</template>
