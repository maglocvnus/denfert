<script setup>
import { ref, onMounted, computed } from 'vue';
import TeiNode from './components/TeiNode.vue';
import TableOfContents from './components/TableOfContents.vue';
import {
    loadTEI,
    getTitle,
    getBody,
    getChapters
} from './services/teiParser.js';
// Application state
const title = ref('');
const body = ref(null);
const loading = ref(true);
const error = ref('');
const selectedNode = ref(null);
const chapters = ref([]);
const tocCollapsed = ref(false);
// Load the TEI document
onMounted(async () => {
    try {
        const xml = await loadTEI('/tei/FRA00501_Balzac.xml');
        title.value = getTitle(xml);
        body.value = getBody(xml);
        chapters.value = getChapters(xml);
    } catch (err) {
        error.value = err.message;
    } finally {
        loading.value = false;
    }
});
// Handle selected words
function selectWord(node) {
    selectedNode.value = node;
}
// Extract word information
const wordInfo = computed(() => {
    if (!selectedNode.value) return null;
    const node = selectedNode.value;
    return {
        text: node.textContent.trim(),
        lemma: node.getAttribute('lemma'),
        pos: node.getAttribute('pos'),
        msd: node.getAttribute('msd')
    };
});
</script>

<template>
    <main>
        <p v-if="loading">
            Loading novel...
        </p>
        <p v-else-if="error" class="error">
            {{ error }}
        </p>
        <template v-else>
            <h1>{{ title }}</h1>
            <div class="reader-layout" :class="{ 'toc-collapsed': tocCollapsed }" >
                <!-- Table of contents -->
                <TableOfContents :chapters="chapters" @toggle="tocCollapsed = $event" />
                <!-- Novel -->
                <article id="reader">
                    <TeiNode
                        :node="body"
                        :selected-node="selectedNode"
                        @select-word="selectWord"
                    />
                </article>
                <!-- Word information -->
                <aside id="word-info">
                    <h2>Word information</h2>
                    <p v-if="!wordInfo">
                        Click a word to inspect its annotations.
                    </p>
                    <template v-else>
                        <h3>{{ wordInfo.text }}</h3>
                        <dl>
                            <dt>Lemma</dt>
                            <dd>{{ wordInfo.lemma || '—' }}</dd>
                            <dt>POS</dt>
                            <dd>{{ wordInfo.pos || '—' }}</dd>
                            <dt>Morphology</dt>
                            <dd>{{ wordInfo.msd || '—' }}</dd>
                        </dl>
                    </template>
                </aside>
            </div>
        </template>
    </main>
</template>




