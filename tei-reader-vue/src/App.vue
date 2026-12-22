<script setup>
import { ref, onMounted, computed, nextTick } from 'vue';
import TeiNode from './components/TeiNode.vue';
import TableOfContents from './components/TableOfContents.vue';
import NovelCatalogue from './components/NovelCatalogue.vue';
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
const novels = ref([]);
const selectedNovel = ref(null);
const catalogueError = ref('');
// Load the catalogue
async function loadCatalogue() {
    try {
        const response = await fetch('/catalogue.json');
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        novels.value = await response.json();
    } catch (err) {
        catalogueError.value = err.message;
    }
}
// Load the TEI document
/* Delete this later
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
*/
/* Load the catalogue */
onMounted(() => {
    loadCatalogue();
});
/* Open a selected novel */
async function openNovel(novel) {
    loading.value = true;
    error.value = '';
    selectedNode.value = null;
    body.value = null;
    chapters.value = [];
    selectedNovel.value = novel;
    try {
        const xml = await loadTEI(novel.file);
        title.value = getTitle(xml);
        body.value = getBody(xml);
        chapters.value = getChapters(xml);
    } catch (err) {
        error.value = err.message;
    } finally {
        loading.value = false;
    }
    await nextTick();
    window.scrollTo(0, 0);
}
/* Return to the catalogue */
function returnToCatalogue() {
    selectedNovel.value = null;
    selectedNode.value = null;
    body.value = null;
    chapters.value = [];
    error.value = '';
    await nextTick();
    window.scrollTo(0, 0);
} 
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
        <template v-if="!selectedNovel">
            <p v-if="catalogueError" class="error">
                Could not load catalogue: {{ catalogueError }}
            </p>
            <NovelCatalogue
                v-else
                :novels="novels"
                @select-novel="openNovel"
            />
        </template>
        <template v-else>
            <p v-if="loading">
                Loading novel...
            </p>
            <p v-else-if="error" class="error">
                {{ error }}
            </p>
            
            <template v-else>
                <button
                    type="button"
                    class="back-button"
                    @click="returnToCatalogue"
                >
                    ← All novels
                </button>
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
        </template>
    </main>
</template>




