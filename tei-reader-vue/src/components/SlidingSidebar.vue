<script setup>
import { computed, ref, watch } from 'vue';
import { mainMenu } from '../navigation.js';

const props = defineProps({ stack: Array, authors: Array, active: String, collapsed: Boolean });
const emit = defineEmits(['select', 'toggle', 'browse']);

const current = computed(() => props.stack.at(-1));
const choices = computed(() => current.value.path.endsWith('/texts') ? props.authors : current.value.children);
const parent = computed(() => props.stack.at(-2));
const direction = ref('forward');
const panel = ref(null);

watch(() => props.stack, (next, previous) => {
    direction.value = next.length < previous.length ? 'backward' : 'forward';
});
watch(current, (item, previous) => {
    if (!panel.value) return;
    const index = item.children.indexOf(previous);
    const target = index < 0 ? panel.value.querySelector('.back')
        : panel.value.querySelectorAll('.choice')[index];
    target?.focus({ preventScroll: true });
}, { flush: 'post' });
</script>

<template>
    <nav aria-label="Explore" :class="{ collapsed }">
        <header>
            <button v-if="!collapsed" class="brand" aria-label="Denfert home" @click="emit('select', mainMenu)">Denfert</button>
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
                <section ref="panel" :key="current.label">
                    <button v-if="parent" class="back" @click="emit('browse', parent.path)">
                        <span aria-hidden="true">‹</span> {{ parent.label }}
                    </button>
                    <h2>{{ current.label }}</h2>
                    <button v-for="item in choices" :key="item.id ?? item.path" class="choice"
                        :aria-current="!item.children && active === (item.id ?? item.path) ? 'page' : undefined"
                        @click="item.children ? emit('browse', item.path) : emit('select', item)">
                        {{ item.label }} <span v-if="item.children" aria-hidden="true">›</span>
                    </button>
                </section>
            </Transition>
        </div>
    </nav>
</template>

<style scoped>
nav {
    position: sticky;
    top: 0;
    height: 100dvh;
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
.brand { font: 1.65rem Georgia, serif; }
.collapsed header { padding: 1rem 4px; }
.viewport { position: relative; overflow: hidden; height: calc(100% - 78px); }
section { position: absolute; inset: 0; overflow-y: auto; padding: 1rem; }
h2 { margin: 1.25rem 12px .75rem; font-size: .75rem; text-transform: uppercase; letter-spacing: .12em; }
.choice { width: 100%; }
.back { gap: 10px; font-size: .88rem; }
span { font: 1.5rem Georgia, serif; }
[aria-current] { background: #dae5ef; color: #123f6b; font-weight: 600; }
@media (prefers-reduced-motion: no-preference) {
    section { transition: transform 230ms ease-in-out; }
    .forward-enter-from, .backward-leave-to { transform: translateX(100%); }
    .forward-leave-to, .backward-enter-from { transform: translateX(-100%); }
}
</style>
