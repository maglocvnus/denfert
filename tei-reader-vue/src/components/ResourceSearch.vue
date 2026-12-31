<script setup>
import ResourceLabel from './ResourceLabel.vue';
import ResourceDetailLine from './ResourceDetailLine.vue';
import { computed, nextTick, ref, shallowRef, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { searchResources, typeNames } from '../services/resourceSearch.js';

const router = useRouter();
const route = useRoute();
const input = ref();
const query = ref('');
const focused = ref(false);
const expanded = ref(false);
const active = ref(-1);
const results = shallowRef([]);
const pending = ref(false);
const error = ref(false);
const open = computed(() => focused.value && !!query.value.trim());
const choices = computed(() => results.value.slice(0, 8));
const all = computed(() => ({ name: 'search', query: { q: query.value.trim() } }));
let request;
watch(query, value => {
    active.value = -1;
    results.value = [];
    error.value = false;
    pending.value = !!value.trim();
    request = undefined;
    if (!pending.value) return;
    const current = searchResources(value);
    request = current;
    current.then(matches => {
        if (current === request) results.value = matches;
    }).catch(() => {
        if (current === request) error.value = true;
    }).finally(() => {
        if (current === request) pending.value = false;
    });
}, { flush: 'sync' });

function close() {
    focused.value = expanded.value = false;
    active.value = -1;
    input.value?.blur();
}
watch(() => route.fullPath, () => {
    close();
    query.value = route.name === 'search' ? String(route.query.q ?? '') : '';
}, { immediate: true });
async function move(delta) {
    if (!choices.value.length) return;
    active.value = active.value < 0 ? (delta > 0 ? 0 : choices.value.length - 1)
        : (active.value + delta + choices.value.length) % choices.value.length;
    await nextTick();
    document.getElementById('suggestion-' + active.value)?.scrollIntoView({ block: 'nearest' });
}
async function submit(event) {
    if (event.isComposing || !open.value || !request) return;
    const current = request;
    const matches = await current.catch(() => []);
    if (current !== request || !open.value || !matches.length) return;
    const choice = matches[active.value] ?? (matches.length === 1 ? matches[0] : null);
    close();
    router.push(choice?.path ?? all.value);
}
</script>

<template>
    <div class="search" role="search" :class="{ expanded }"
        @focusout="!$event.currentTarget.contains($event.relatedTarget) && close()" @keydown.esc.stop="close">
        <button class="launch" aria-label="Search resources" @click="expanded = true; nextTick(() => input.focus())">
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>
            </svg>
        </button>
        <div class="box">
            <input ref="input" v-model="query" role="combobox" type="search" autocomplete="off"
                placeholder="Search resources or paste a URI…" aria-label="Search resources"
                aria-autocomplete="list" aria-controls="resource-options" :aria-expanded="open"
                :aria-activedescendant="active >= 0 ? 'suggestion-' + active : undefined"
                @focus="focused = true" @keydown.down.prevent="move(1)" @keydown.up.prevent="move(-1)"
                @keydown.enter.prevent="submit">
            <button class="dismiss" aria-label="Close search" @click="close">×</button>
        </div>
        <div v-if="open" class="popup">
            <p role="status" v-if="pending || error || !results.length">
                {{ pending ? 'Searching…' : error ? 'Could not load the search index.' : 'No matching resources.' }}
            </p>
            <div id="resource-options" role="listbox" aria-label="Resource suggestions">
                <RouterLink v-for="(item,i) in choices" :key="item.path" :id="'suggestion-' + i"
                    :to="item.path" role="option" :aria-selected="active === i" tabindex="-1"
                    @mousedown.prevent @click="close">
                    <span><ResourceLabel :resource="item" /><ResourceDetailLine v-if="item.detail.length" :parts="item.detail" /></span>
                    <small>{{ typeNames[item.kind] }}</small>
                </RouterLink>
            </div>
            <RouterLink v-if="results.length > 1" class="all" :to="all" @mousedown.prevent @click="close">
                Show all {{ results.length }} results →
            </RouterLink>
        </div>
    </div>
</template>

<style scoped>
.search { position:relative; flex:1; max-width:490px; min-width:0; font: .94rem system-ui; color:#243c54; }
.box { display:flex; }
input { box-sizing:border-box; width:100%; min-width:0; background:#fffefa; border:1px solid #bccbd2; border-radius:7px; padding:10px 12px; font:inherit; color:inherit; }
input:focus { outline:2px solid #426e97; }
.popup { position:absolute; top:calc(100% + 6px); width:100%; max-height:70dvh; overflow:auto; border-radius:8px; box-shadow:0 6px 24px #162f4730; background:#fffefa; border:1px solid #d2d9db; }
a,p { margin:0; display:flex; align-items:center; justify-content:space-between; gap:12px; padding:11px 14px; color:inherit; text-decoration:none; overflow-wrap:anywhere; }
small { display:block; color:#536978; }
a > small { flex:none; }
a:hover,[aria-selected=true] { background:#e6edf2; }
.all { position:sticky; bottom:0; background:#f0efe9; color:#21577b; }
button { display:none; background:transparent; border:none; color:inherit; font-size:1.6rem; cursor:pointer; }
@media(max-width:740px){
    .search { flex:0; min-width:34px; }
    .launch,.expanded .dismiss { display:block; }
    .box,.expanded .launch { display:none; }
    .expanded { position:absolute; inset:0; z-index:1; background:#f0efe9; max-width:none; padding:10px; }
    .expanded .box { display:flex; }
    .popup { left:2%; width:96%; top:54px; }
}
</style>
