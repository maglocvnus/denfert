<script setup>
import { ref, watch } from 'vue';

const props = defineProps({
    chapters: { type: Array, required: true },
    activeIndex: { type: Number, required: true }
});
const emit = defineEmits(['navigate']);
const open = ref(false);
const contents = ref(null);
const trigger = ref(null);
const list = ref(null);

function close() {
    open.value = false;
    trigger.value.focus({ preventScroll: true });
}

function navigate(index) {
    open.value = false;
    emit('navigate', index);
}

function dismissOutside(event) {
    if (!contents.value.contains(event.target)) open.value = false;
}

watch(open, (visible, _, onCleanup) => {
    if (!visible) return;
    function fitDrawer() {
        const top = contents.value.getBoundingClientRect().top;
        contents.value.style.setProperty('--toc-top', `${top}px`);
    }

    fitDrawer();
    window.addEventListener('resize', fitDrawer);
    window.addEventListener('scroll', fitDrawer);
    document.addEventListener('pointerdown', dismissOutside);
    document.addEventListener('focusin', dismissOutside);
    onCleanup(() => {
        window.removeEventListener('resize', fitDrawer);
        window.removeEventListener('scroll', fitDrawer);
        document.removeEventListener('pointerdown', dismissOutside);
        document.removeEventListener('focusin', dismissOutside);
    });

    // Scroll only the chapter list, preserving the reader's position.
    const current = list.value.querySelector('[aria-current]');
    if (current) {
        list.value.scrollTop = current.offsetTop - (list.value.clientHeight - current.offsetHeight) / 2;
        current.focus({ preventScroll: true });
    }
}, { flush: 'post' });
</script>

<template>
    <nav id="toc" ref="contents" aria-label="Table of contents" @keydown.esc="close">
        <button ref="trigger" type="button" :tabindex="open ? -1 : 0" title="Contents"
            aria-label="Contents" aria-controls="toc-drawer" :aria-expanded="open"
            @click="open = !open">
            <svg width="26" height="18" viewBox="0 0 26 18" fill="none" stroke="currentColor"
                stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M2 4h.2M2 9h.2M2 14h.2M6 4h9M6 9h9M6 14h9M20 5l4 4-4 4" />
            </svg>
        </button>
        <div id="toc-drawer" :inert="!open">
            <div class="toc-header">
                <h2>Contents</h2>
                <button type="button" aria-label="Close contents" @click="close">‹</button>
            </div>
            <ol ref="list">
                <li
                    v-for="(chapter, index) in chapters"
                    :key="chapter.id"
                >
                    <a
                        :href="`#${chapter.id}`"
                        :class="{
                            active: activeIndex === index
                        }"
                        :aria-current="
                            activeIndex === index
                                ? 'location'
                                : undefined
                        "
                        @click.prevent="navigate(index)"
                    >
                        {{ chapter.title }}
                    </a>
                </li>
            </ol>
        </div>
    </nav>
</template>
