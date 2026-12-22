<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue';

const props = defineProps({
    chapters: {
        type: Array,
        required: true
    }
});

const collapsed = ref(false);
const activeChapter = ref(null);
const emit = defineEmits(['toggle']);

let observer = null;

function toggle() {
    collapsed.value = !collapsed.value;
    emit('toggle', collapsed.value);
}

function navigate(id) {
    document.getElementById(id)?.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
    });

    activeChapter.value = id;
}

onMounted(async () => {

    await nextTick();

    observer = new IntersectionObserver(
        entries => {

            entries.forEach(entry => {

                if (!entry.isIntersecting) return;

                activeChapter.value = entry.target.id;

            });

        },
        {
            rootMargin: '-10% 0px -70% 0px',
            threshold: 0
        }
    );

    props.chapters.forEach(chapter => {
        const element = document.getElementById(chapter.id);

        if (element) {
            observer.observe(element);
        }
    });
});

onUnmounted(() => {
    observer?.disconnect();
});
</script>

<template>
    <nav
        id="toc"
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
                v-for="chapter in chapters"
                :key="chapter.id"
            >
                <a
                    :href="`#${chapter.id}`"
                    :class="{
                        active: activeChapter === chapter.id
                    }"
                    :aria-current="
                        activeChapter === chapter.id
                            ? 'location'
                            : undefined
                    "
                    @click.prevent="navigate(chapter.id)"
                >
                    {{ chapter.title }}
                </a>
            </li>
        </ol>
    </nav>
</template>
