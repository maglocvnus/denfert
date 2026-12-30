<script setup>
defineProps({ href: { type: String, required: true } });
</script>

<template>
    <a :href="href" target="_blank" rel="noopener noreferrer">
        <slot /><span aria-hidden="true">&nbsp;↗</span><span class="new-tab"> (opens in a new tab)</span>
    </a>
</template>

<style scoped>
.new-tab {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
}
</style>
