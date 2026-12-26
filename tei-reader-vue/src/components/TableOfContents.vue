<script setup>
import { ref, watch } from 'vue';

const props = defineProps({
    chapters: { type: Array, required: true },
    activeIndex: { type: Number, required: true }
});
const collapsed = ref(false);
const contents = ref(null);
const emit = defineEmits(['toggle', 'navigate']);

function toggle() {
    collapsed.value = !collapsed.value;
    emit('toggle', collapsed.value);
}

// Keep the current link visible without scrolling the reading pane.
watch([() => props.activeIndex, collapsed], () => {
    const list = contents.value;
    const link = list.querySelector('[aria-current]');
    if (!link) return;
    const bounds = list.getBoundingClientRect();
    const item = link.getBoundingClientRect();
    if (item.bottom > bounds.bottom) list.scrollTop += item.bottom - bounds.bottom;
    if (item.top < bounds.top) list.scrollTop -= bounds.top - item.top;
}, { flush: 'post' });
</script>

<template>
    <nav
        id="toc" ref="contents"
        :class="{ collapsed }"
        aria-label="Table of contents"
    >
        <div class="toc-header">

            <h2 v-if="!collapsed">Contents</h2>

            <button
                type="button"
                @click="toggle"
                :aria-expanded="!collapsed"
            >
                {{ collapsed ? '☰' : 'Hide' }}
            </button>

        </div>

        <ol v-if="!collapsed">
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
                    @click.prevent="$emit('navigate', index)"
                >
                    {{ chapter.title }}
                </a>
            </li>
        </ol>
    </nav>
</template>
