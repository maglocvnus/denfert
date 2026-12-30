<script setup>
import { computed, ref, watch } from 'vue';
const props = defineProps({ title: String, parent: String, nodes: Array, active: String });
defineEmits(['up', 'open']);
const size = 7;
const start = ref(0);
const page = computed(() => props.nodes.slice(start.value, start.value + size));
watch([() => props.title, () => props.active, () => props.nodes.length], () => {
    const index = props.active ? props.nodes.findIndex(node => node.path === props.active) : 0;
    start.value = Math.floor(Math.max(0, index) / size) * size;
}, { immediate: true });
</script>

<template>
    <div class="graph-browser">
        <nav class="branches" aria-label="Graph navigation">
            <div class="trunk">
                <button v-if="parent" @click="$emit('up')">↑ {{ parent }}</button>
                <strong>{{ title }}</strong>
            </div>
            <div v-if="nodes.length" class="connector"></div>
            <div v-if="nodes.length" class="leaves">
                <div v-for="(node,i) in page" :key="i" class="branch">
                    <button :class="node.tone" :aria-current="active && node.path === active ? 'page' : undefined"
                        @click="$emit('open',node)">
                        {{ node.name || node.caption || node.label }}
                        <small v-if="node.detail">{{ node.detail }}</small>
                    </button>
                </div>
            </div>
        </nav>
        <div v-if="nodes.length > size" class="pager">
            <button :disabled="!start" @click="start -= size">← Previous</button>
            <span aria-live="polite">{{ start + 1 }}–{{ start + page.length }} of {{ nodes.length }}</span>
            <button :disabled="start + size >= nodes.length" @click="start += size">Next →</button>
        </div>
    </div>
</template>

<style scoped>
.branches { display:flex; align-items:center; justify-content:center; padding:24px 4%; color:#1c3244;
    border:1px solid #d8dad6; border-radius:10px; min-height:220px;
    background:radial-gradient(#dedfdc .75px, transparent 1px) 0 0 / 18px 18px,#fffefa; }
.trunk,.leaves { width:min(44%,220px); }
.trunk { display:flex; flex-direction:column; align-items:center; }
.trunk button { order:-1; }
.trunk:has(button)::before { content:''; height:22px; border-left:2px solid #97a3aa; }
.trunk:has(button)::after { content:""; height:78px; }
strong,button { display:block; width:100%; box-sizing:border-box; padding:12px 6px; min-height:56px; border-radius:10px;
    color:inherit; font:1rem Georgia; overflow-wrap:anywhere; text-align:center; background:#eceeec; border:2px solid #727d82; }
strong,.person { background:#dceaf6; border-color:#426e97; }
strong { border-color:#173954; font-size:1.15rem; }
.work { background:#dceee6; border-color:#36785d; }
.collection { background:#f7ebce; border-color:#a17a2a; }
button { cursor:pointer; }
button:hover,button[aria-current] { outline:2px solid #173954; }
small { display:block; margin-top:4px; font: .8rem system-ui; }
.leaves { position:relative; margin-left:min(5.28%,26.4px); }
.branch::before,.branch::after { content:''; position:absolute; background:#97a3aa; }
.connector { width:min(5.28%,26.4px); height:2px; background:#97a3aa; }
.branch { position:relative; padding:9px 0; }
.branch::before { right:100%; width:12%; top:50%; height:2px; }
.branch::after { right:112%; top:0; height:100%; width:2px; }
.branch:first-child::after { top:50%; height:50%; }
.branch:last-child::after { height:50%; }
.branch:only-child::after { display:none; }
.pager { display:flex; align-items:center; justify-content:center; gap:10px; font:14px system-ui; margin:8px auto; }
.pager button { width:auto; min-height:40px; padding:6px; font:inherit; border:1px solid #d2d9db; }
.pager button:disabled { opacity:.5; cursor:default; }
</style>
