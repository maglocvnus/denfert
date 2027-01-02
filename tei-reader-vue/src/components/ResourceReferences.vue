<script setup>
import { computed, ref, shallowRef, watch } from 'vue';
import ResourceLink from './ResourceLink.vue';
import ResourceDetailLine from './ResourceDetailLine.vue';

const props = defineProps({
    resource: Object, groups: Object, texts: Object, location: Object
});
const emit = defineEmits(['navigate']);
const names = { w: 'Word occurrences', n: 'Names', e: 'Expressions', m: 'Mentions' };
const available = computed(() => Object.keys(names).filter(key => props.groups[key]));
const listing = computed(() => available.value.includes(props.location.query.list)
    ? props.location.query.list : available.value[0]);
const page = shallowRef();
const error = ref('');
watch([() => props.resource, listing, () => props.location.query.page], async ([resource, kind, number], _, onCleanup) => {
    let cancelled = false;
    onCleanup(() => { cancelled = true; });
    error.value = '';
    page.value = null;
    try {
        const result = await props.texts.page(resource, kind, number);
        if (!cancelled) page.value = result;
    } catch (err) {
        if (!cancelled) error.value = err.message;
    }
}, { immediate: true });
function destination(list, number) {
    return { path: props.resource.path, query: { ...props.location.query, list, page: number } };
}
</script>

<template>
    <section aria-label="Textual references">
        <nav aria-label="Reference type">
            <template v-for="key in available" :key="key">
                <strong v-if="listing === key">{{ names[key] }} ({{ groups[key][1].toLocaleString() }})</strong>
                <ResourceLink v-else :to="destination(key)">{{ names[key] }} ({{ groups[key][1].toLocaleString() }})</ResourceLink>
            </template>
        </nav>
        <p v-if="error" role="alert">{{ error }}</p>
        <p v-else-if="!page" role="status">Loading references…</p>
        <template v-else>
            <nav v-if="page.pages > 1" aria-label="Reference pages">
                <ResourceLink v-if="page.number > 1" :to="destination(listing, page.number - 1)">← Previous</ResourceLink>
                <label>Page <input type="number" min="1" :max="page.pages" :value="page.number"
                    @change="emit('navigate', destination(listing, $event.target.value))"> of {{ page.pages.toLocaleString() }}</label>
                <ResourceLink v-if="page.number < page.pages" :to="destination(listing, page.number + 1)">Next →</ResourceLink>
            </nav>
            <ol>
                <li v-for="{ other } in page.links" :key="other.id">
                    <ResourceLink :to="other.path">{{ other.label }}</ResourceLink>
                    <ResourceDetailLine :parts="other.citation" />
                    <p v-if="other.context">… {{ other.context }} …</p>
                </li>
            </ol>
        </template>
    </section>
</template>

<style scoped>
nav { display:flex; flex-wrap:wrap; gap:8px 16px; align-items:center; margin:12px 0; }
input { width:5em; padding:4px; font:inherit; color:inherit; }
a { color:#21577b; text-underline-offset:3px; }
ol { list-style:none; padding:0; }
li { padding:12px 0; border-top:1px solid #d8dad6; }
li a { font-weight:600; margin-right:10px; }
small { color:#52697a; }
p { font:1.1rem/1.45 Georgia,serif; margin:4px 0 0; }
</style>
