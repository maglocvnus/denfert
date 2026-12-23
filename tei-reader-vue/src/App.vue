<script setup>
import { ref, onMounted, computed, watch, nextTick } from 'vue';
import DOMPurify from 'dompurify';
import TeiNode from './components/TeiNode.vue';
import TableOfContents from './components/TableOfContents.vue';
import NovelCatalogue from './components/NovelCatalogue.vue';
import { lookupLemma } from './services/lexicon.js';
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
const lexicalEntry = ref(null);
const lexicalLoading = ref(false);
const lexicalError = ref('');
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
    //await nextTick(); // this line causes an error
    window.scrollTo(0, 0);
}
// Handle selected words
function selectWord(node) {
    selectedNode.value = node;
}
// format html tags in etymologies in lexicon
function formatEtymology(html) {
    if (!html) return '';
    return DOMPurify.sanitize(html, {
        ALLOWED_TAGS: ['i', 'b'],
        ALLOWED_ATTR: []
    });
}
// Extract word information
const wordInfo = computed(() => {
    if (!selectedNode.value) return null;
    const node = selectedNode.value;
    return {
        text: node.textContent.trim(),
        lemma: node.getAttribute('lemma'),
        pos: node.getAttribute('pos'),
        msd: node.getAttribute('msd'),
        senseId: node.getAttribute('ana')?.replace(/^#/, '') || null
    };
});
// select correct lexical sense
const selectedSense = computed(() => {
    if (!lexicalEntry.value || !wordInfo.value?.senseId) {
        return null;
    }
    return lexicalEntry.value.senses?.find(
        sense => sense.id === wordInfo.value.senseId) || null;
});

// Watch the selected word
let lookupVersion = 0;
watch(wordInfo, async (word) => {
    const version = ++lookupVersion;
    lexicalEntry.value = null;
    lexicalError.value = '';
    if (!word?.lemma || !word?.pos) {
        lexicalLoading.value = false;
        return;
    }
    lexicalLoading.value = true;
    try {
        const entry = await lookupLemma(
            word.lemma,
            word.pos
        );
        if (version !== lookupVersion) return;
        lexicalEntry.value = entry;
    } catch (err) {
        if (version !== lookupVersion) return;
        lexicalError.value = err.message;
    } finally {
        if (version === lookupVersion) {
            lexicalLoading.value = false;
        }
    }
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
                        <h2>{{ wordInfo?.lemma || 'word information'}}</h2>
                        <p v-if="!wordInfo">
                            Click a word to inspect its annotations.
                        </p>
                        <template v-else>
                            <!-- <h3>{{ wordInfo.text }}</h3> -->
                            <dl>
                                <!-- <dt>Lemma</dt>
                                <dd>{{ wordInfo.lemma || '—' }}</dd> -->
                                <dt>POS</dt>
                                <dd>{{ wordInfo.pos || '—' }}</dd>
                                <!-- <dt>Word form</dt>
                                <dd>{{ wordInfo.text }}</dd> -->
                                <dt>Morphology</dt>
                                <dd>{{ wordInfo.msd || '—' }}</dd>
                            </dl>
                            <section class="lexical-entry">
                                <!-- <h3>Dictionary</h3> -->
                                <p v-if="lexicalLoading">Loading dictionary entry...</p>
                                <p v-else-if="lexicalError" class="error">{{ lexicalError }}</p>
                                <template v-else-if="lexicalEntry">
                                    <div
                                        v-if="selectedSense" 
                                        class="lexical-sense"
                                    >
                                        <hr/>
                                        <p class="definition">{{ selectedSense.definition }}</p>
                                        <!--
                                        <p class="translations">
                                            {{ selectedSense.translations.join(', ') }}
                                        </p>
                                        -->
                                    </div>
                                    <p v-else-if="wordInfo?.senseId">
                                        Sense {{ wordInfo.senseId }} not found
                                    </p>
                                    <p v-else>
                                        No sense assigned to this word
                                    </p>
                                    <div v-if="lexicalEntry.etymology">
                                        <!-- <h4>Etymology</h4> -->
                                        <hr/>
                                        <p v-html="formatEtymology(lexicalEntry.etymology)"></p>
                                    </div>
                                </template>
                                <p v-else>No dictionary entry available.</p>
                            </section>
                        </template>
                    </aside>
                </div>
            </template>
        </template>
    </main>
</template>




