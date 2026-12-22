<script setup>
import { ref, onMounted } from 'vue';
import {
    loadTEI,
    getTitle,
    getChapters
} from './services/teiParser.js';

const title = ref('');
const chapters = ref([]);
const loading = ref(true);
const error = ref('');

onMounted(async () => {

    try {
        const xml = await loadTEI('/tei/FRA00501_Balzac.xml');

        title.value = getTitle(xml);
        chapters.value = getChapters(xml);

    } catch (err) {
        error.value = err.message;

    } finally {
        loading.value = false;
    }

});

function getParagraphs(chapter) {

    const paragraphs = [
        ...chapter.element.getElementsByTagNameNS(
            'http://www.tei-c.org/ns/1.0',
            'p'
        )
    ];

    return paragraphs.map(p => p.textContent.trim());
}
</script>

<template>
    <main>
        <p v-if="loading">Loading novel...</p>

        <p v-else-if="error" class="error">
            {{ error }}
        </p>

        <template v-else>
            <h1>{{ title }}</h1>

            <section
                v-for="chapter in chapters"
                :key="chapter.id"
                class="chapter"
            >
                <h2>{{ chapter.title }}</h2>

                <p
                    v-for="(paragraph, index) in getParagraphs(chapter)"
                    :key="index"
                >
                    {{ paragraph }}
                </p>
            </section>
        </template>
    </main>
</template>
