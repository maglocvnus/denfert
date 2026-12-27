<script setup>
import { shallowRef, triggerRef, ref, onMounted, computed, watch, nextTick, provide } from 'vue';
import PersonInfoPanel from './components/PersonInfoPanel.vue';
import TabSelector from './components/TabSelector.vue';
import { indexPersonMentions, loadPersons, loadRelationshipTypes } from './services/persons.js';
import TeiNode from './components/TeiNode.vue';
import TableOfContents from './components/TableOfContents.vue';
import NovelCatalogue from './components/NovelCatalogue.vue';
import WordInformationPanel from './components/WordInformationPanel.vue';
import {
    loadTEI,
    getTitle,
    getBody,
    getChapters
} from './services/teiParser.js';
// Application state
const title = ref('');
const novelXml = shallowRef(null);
const reader = ref(null);
const chapterIndex = ref(0);
const chapters = shallowRef([]);
const chapter = computed(() => chapters.value[chapterIndex.value]);
const loading = ref(true);
const error = ref('');
const selectedNode = shallowRef(null);
const novels = ref([]);
const selectedNovel = ref(null);
const catalogueError = ref('');
const mode = ref('Reader');
const peopleMode = computed(() => mode.value === 'People');
const persons = ref(null);
const relationshipTypes = ref(null);
const mentions = computed(() => indexPersonMentions([chapter.value]));
provide('readingMode', mode);
const selectedGroup = shallowRef(null);
const personsError = ref('');
provide('personReferences', {
    mentions, persons, selectedGroup,
    toggle(group) {
        selectedGroup.value = selectedGroup.value === group ? null : group;
    }
});

watch(mode, async () => {
    selectedNode.value = null;
    selectedGroup.value = null;
    if (peopleMode.value && !persons.value) {
        personsError.value = '';
        try {
            const [register, types] = await Promise.all([loadPersons(), loadRelationshipTypes()]);
            relationshipTypes.value = types;
            persons.value = register;
        } catch (err) {
            personsError.value = err.message;
        }
    }
});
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
    novelXml.value = null;
    chapters.value = [];
    chapterIndex.value = 0;
    selectedGroup.value = null;
    selectedNovel.value = novel;
    try {
        const xml = await loadTEI(novel.file);
        title.value = getTitle(xml);
        novelXml.value = xml;
        const body = getBody(novelXml.value);
        const divisions = getChapters(body);
        chapters.value = divisions.length ? divisions : [
            { id: 'chapter-1', title: title.value, element: body }
        ];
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
    mode.value = 'Reader';
    selectedNovel.value = null;
    selectedNode.value = null;
    novelXml.value = null;
    chapters.value = [];
    chapterIndex.value = 0;
    selectedGroup.value = null;
    error.value = '';
    window.scrollTo(0, 0);
}
async function navigateChapter(index) {
    if (!chapters.value[index]) return;
    if (chapterIndex.value !== index) {
        selectedNode.value = null;
        selectedGroup.value = null;
        chapterIndex.value = index;
    }
    await nextTick();
    reader.value?.focus({ preventScroll: true });
    reader.value?.scrollIntoView({ block: 'start' });
}
// Handle selected words
function selectWord(node) {
    // Reselecting the same token also returns from a related entry.
    if (node === selectedNode.value) triggerRef(selectedNode);
    else selectedNode.value = node;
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
                <a href="./" class="back-link" @click.exact.prevent="returnToCatalogue">
                    ← All novels
                </a>
                <h1 class="novel-title">{{ title }}</h1>
                <p v-if="selectedNovel.author || selectedNovel.year" class="novel-byline">
                    {{ selectedNovel.author }}
                    <span v-if="selectedNovel.year">({{ selectedNovel.year }})</span>
                </p>
                <TabSelector v-model="mode" class="reading-modes" :tabs="['Reader', 'People', 'Events']"
                    label="Reading mode" panel-id="reading-panel" prefix="mode" />
                <div id="reading-panel" role="tabpanel" :aria-labelledby="'mode-' + mode" class="reader-layout">
                    <!-- Table of contents -->
                    <TableOfContents :chapters="chapters" :active-index="chapterIndex"
                        @navigate="navigateChapter" />
                    <!-- Novel -->
                    <article id="reader" ref="reader" tabindex="-1" :aria-label="chapter.title">
                        <TeiNode
                            :key="chapter.id"
                            :id="chapter.id"
                            :node="chapter.element"
                            :selected-node="selectedNode"
                            @select-word="selectWord"
                        />
                        <nav v-if="chapters.length > 1" class="chapter-nav" aria-label="Chapter navigation">
                            <button type="button" :disabled="chapterIndex === 0"
                                @click="navigateChapter(chapterIndex - 1)">← Previous</button>
                            <span>{{ chapterIndex + 1 }} / {{ chapters.length }}</span>
                            <button type="button" :disabled="chapterIndex === chapters.length - 1"
                                @click="navigateChapter(chapterIndex + 1)">Next →</button>
                        </nav>
                    </article>
                    <!-- Word information -->
                    <WordInformationPanel v-if="mode === 'Reader'" :word="wordInfo" />
                    <PersonInfoPanel v-else-if="peopleMode"
                        :active="!!selectedGroup"
                        :person-key="selectedGroup?.key"
                        :persons="persons"
                        :relationship-types="relationshipTypes"
                        :loading="!persons && !personsError"
                        :error="personsError"
                        @close="selectedGroup = null"
                    />
                </div>
            </template>
        </template>
    </main>
</template>




