<script setup>
const mode = defineModel({ required: true });
const props = defineProps({
    tabs: { type: Array, required: true },
    label: { type: String, required: true },
    panelId: { type: String, required: true },
    prefix: { type: String, required: true }
});

function navigate(event, index) {
    const count = props.tabs.length;
    const targets = {
        ArrowLeft: (index + count - 1) % count,
        ArrowRight: (index + 1) % count,
        Home: 0,
        End: count - 1
    };
    if (!Object.hasOwn(targets, event.key)) return;
    event.preventDefault();
    const target = targets[event.key];
    mode.value = props.tabs[target];
    event.currentTarget.parentElement.children[target].focus();
}
</script>

<template>
    <div class="tabs" role="tablist" :aria-label="label">
        <button v-for="(name, index) in tabs" :key="name"
            type="button" role="tab" :id="prefix + '-' + name"
            :aria-controls="panelId" :aria-selected="mode === name"
            :tabindex="mode === name ? 0 : -1"
            @keydown="navigate($event, index)" @click="mode = name">
            {{ name }}
        </button>
    </div>
</template>

<style scoped>
.tabs {
    display: flex;
    justify-content: center;
}
button {
    background: transparent;
    color: #65615b;
    border: none;
    border-bottom: 1px solid #cecac2;
    padding: .65rem min(4vw, 1.6rem);
    font: 500 .95rem system-ui, sans-serif;
    cursor: pointer;
}
button:hover { background: #eeeae3; }
button[aria-selected="true"] {
    color: #242424;
    box-shadow: inset 0 -2px #242424;
    border-color: #242424;
}
</style>
