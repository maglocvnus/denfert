<script setup>
const mode = defineModel({ required: true });
const modes = ['Reader', 'People', 'Events'];

function navigate(event, index) {
    const count = modes.length;
    const targets = {
        ArrowLeft: (index + count - 1) % count,
        ArrowRight: (index + 1) % count,
        Home: 0,
        End: count - 1
    };
    if (!Object.hasOwn(targets, event.key)) return;
    event.preventDefault();
    const target = targets[event.key];
    mode.value = modes[target];
    event.currentTarget.parentElement.children[target].focus();
}
</script>

<template>
    <div class="reading-modes" role="tablist" aria-label="Reading mode">
        <button v-for="(name, index) in modes" :key="name"
            type="button" role="tab" :id="'mode-' + name"
            aria-controls="reading-panel" :aria-selected="mode === name"
            :tabindex="mode === name ? 0 : -1"
            @keydown="navigate($event, index)" @click="mode = name">
            {{ name }}
        </button>
    </div>
</template>

<style scoped>
.reading-modes {
    display: flex;
    justify-content: center;
    margin: 0 auto 2rem;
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
