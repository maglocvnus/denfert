<script setup>
import { inject } from 'vue';
defineProps({ to: { type: [String, Object], required: true } });
const explore = inject('exploreResource', null);
</script>

<template>
    <RouterLink v-if="!explore" :to="to"><slot /></RouterLink>
    <a v-else :href="$router.resolve(to).href" @click.exact.prevent="explore(to)"><slot /></a>
</template>
