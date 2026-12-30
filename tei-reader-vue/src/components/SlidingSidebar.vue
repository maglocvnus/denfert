<script setup>
import { computed, ref, watch } from 'vue';


const props = defineProps({ stack: Array, authors: Array, active: String, division: String, collapsed: Boolean });
const emit = defineEmits(['select', 'toggle', 'browse']);

const current = computed(() => props.stack.at(-1));
const titleMenu = computed(() => current.value.path.includes('/texts/'));
const choices = computed(() => {
    const { path, children } = current.value;
    if (path === '') return children.filter(item => item.path !== 'knowledge-graph');
    return path.endsWith('/texts') ? props.authors : children;
});
const parent = computed(() => props.stack.at(-2));
const direction = ref('forward');
const panel = ref(null);

watch(() => props.stack, (next, previous) => {
    direction.value = next.length < previous.length ? 'backward' : 'forward';
});
watch(current, (item, previous) => {
    if (!panel.value) return;
    const index = choices.value.findIndex(choice => choice.path === previous.path ||
        (previous.path === 'contents' && choice.id === props.active));
    const target = index < 0 ? panel.value.querySelector('.back')
        : panel.value.querySelectorAll('.choice')[index];
    target?.focus({ preventScroll: true });
}, { flush: 'post' });
</script>

<template>
    <nav aria-label="Explore" :class="{ collapsed }">
        <header>
            <span v-if="!collapsed" class="brand">Navigation</span>
            <button class="toggle" :aria-expanded="!collapsed"
                :aria-label="collapsed ? 'Open navigation' : 'Collapse navigation'"
                @click="emit('toggle')">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                    <rect x="2" y="4" width="20" height="16" rx="2"/>
                    <path d="M9 4v16"/>
                </svg>
            </button>
        </header>
        <div v-if="!collapsed" class="viewport">
            <Transition :name="direction" @before-leave="el => el.inert = true">
                <section ref="panel" :key="current.path">
                    <button v-if="parent" class="back" @click="emit('browse', parent.path)">
                        <span aria-hidden="true">‹</span> {{ parent.label || parent.caption }}
                    </button>
                    <h2>
                        <template v-if="current.kind">{{ current.kind }}<span v-if="current.number" class="number">&nbsp;{{ current.number }}</span>{{ current.label ? ' · ' : '' }}</template>
                        {{ current.label }}
                    </h2>
                    <button v-for="item in choices" :key="item.id ?? item.path" class="choice"
                        :aria-current="item.index != null ? (division === item.path ? 'location' : undefined)
                            : active === (item.id ?? item.path) ? 'page' : undefined"
                        :class="{ ancestor: item.kind && division?.startsWith(item.path + '/') }"
                        @click="item.children ? emit('browse', item.path) : emit('select', item)">
                        <em v-if="titleMenu">{{ item.label }}</em>
                        <span v-else-if="item.kind" class="division">
                            <small>{{ item.kind }}<span v-if="item.number" class="number">&nbsp;{{ item.number }}</span></small>{{ item.label }}
                        </span>
                        <template v-else>{{ item.label }}</template>
                        <span v-if="item.children || titleMenu" aria-hidden="true">›</span>
                    </button>
                    <slot />
                </section>
            </Transition>
        </div>
    </nav>
</template>

<style scoped>
nav {
    position: sticky;
    top: 61px;
    height: calc(100dvh - 61px);
    background: #f0efe9;
    border-right: 1px solid #dcdcd5;
    color: #243c54;
    font: 1rem system-ui, sans-serif;
}
header, button { display: flex; align-items: center; justify-content: space-between; }
header { padding: 1rem; border-bottom: 1px solid #dcdcd5; }
button {
    background: transparent;
    border: 0;
    border-radius: 6px;
    padding: 0 12px;
    min-height: 44px;
    color: inherit;
    font: inherit;
    cursor: pointer;
}
button:hover { background: #e5e7e5; }
button:focus-visible { outline: 2px solid #174a7e; outline-offset: -2px; }
.brand { font: 1rem system-ui, sans-serif; }
.collapsed header { padding: 1rem 4px; }
.viewport { position: relative; overflow: hidden; height: calc(100% - 78px); }
section { position: absolute; inset: 0; overflow-y: auto; padding: 1rem; }
h2 { margin: 1.25rem 12px .75rem; font-size: .75rem; text-transform: uppercase; letter-spacing: .12em; }
.choice { width: 100%; text-align: left; }
.choice em { font-family: Georgia, serif; overflow-wrap: anywhere; padding: 6px 0; }
.back { text-align: left; overflow-wrap: anywhere; gap: 10px; font-size: .88rem; }
span[aria-hidden] { font: 1.5rem Georgia, serif; }
.division { padding: 8px 0; overflow-wrap: anywhere; }
.number { text-transform: none; }
.division small { display: block; font-size: .68rem; letter-spacing: .09em; text-transform: uppercase; }
.ancestor, [aria-current] { background: #dae5ef; color: #123f6b; font-weight: 600; }
@media (prefers-reduced-motion: no-preference) {
    section { transition: transform 230ms ease-in-out; }
    .forward-enter-from, .backward-leave-to { transform: translateX(100%); }
    .forward-leave-to, .backward-enter-from { transform: translateX(-100%); }
}
</style>
