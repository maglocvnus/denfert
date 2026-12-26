<script setup>
import { shallowRef, ref, onMounted, computed, watch, nextTick, provide } from 'vue';
import PersonInfoPanel from './components/PersonInfoPanel.vue';
import ReadingModeSelector from './components/ReadingModeSelector.vue';
import { indexPersonMentions, loadPersons } from './services/persons.js';
import DOMPurify from 'dompurify';
import TeiNode from './components/TeiNode.vue';
import TableOfContents from './components/TableOfContents.vue';
import NovelCatalogue from './components/NovelCatalogue.vue';
import { describeWordMorphology, describeWordFamily } from './utils/wordMorphology.js';
import { describeWord } from './utils/wordDescription.js';
import { lookupLemma } from './services/lexicon.js';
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
const selectedNode = ref(null);
const tocCollapsed = ref(false);
const novels = ref([]);
const selectedNovel = ref(null);
const catalogueError = ref('');
const lexicalEntry = ref(null);
const morphology = ref(null);
const wordFamily = ref([]);
const lexicalLoading = ref(false);
const lexicalError = ref('');
const mode = ref('Reader');
const peopleMode = computed(() => mode.value === 'People');
const persons = ref(null);
const mentions = computed(() => indexPersonMentions([chapter.value]));
provide('readingMode', mode);
const selectedGroup = shallowRef(null);
const personsError = ref('');
const selectedPerson = computed(() => persons.value?.[selectedGroup.value?.key]);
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
            persons.value = await loadPersons();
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
    tocCollapsed.value = false;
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
    tocCollapsed.value = false;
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
const wordDescription = computed(() =>
    wordInfo.value ? describeWord(wordInfo.value, lexicalEntry.value) : null
);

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
    morphology.value = null;
    wordFamily.value = [];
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
        const [explanation, family] = await Promise.all([
            describeWordMorphology(entry),
            describeWordFamily(entry)
        ]);
        if (version !== lookupVersion) return;
        lexicalEntry.value = entry;
        morphology.value = explanation;
        wordFamily.value = family;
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
                <h1 class="novel-title">{{ title }}</h1>
                <ReadingModeSelector v-model="mode" />
                <div id="reading-panel" role="tabpanel" :aria-labelledby="'mode-' + mode" class="reader-layout" :class="{ 'toc-collapsed': tocCollapsed }" >
                    <!-- Table of contents -->
                    <TableOfContents :chapters="chapters" :active-index="chapterIndex"
                        @navigate="navigateChapter" @toggle="tocCollapsed = $event" />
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
                    <aside v-if="mode === 'Reader'" id="word-info">
                        <template v-if="!wordDescription">
                            <h2>Word information</h2>
                            <p>Click a word to inspect its annotations.</p>
                        </template>
                        <template v-else>
                            <p class="word-description">
                                <strong lang="fr"><em>{{ wordDescription.text }}</em></strong> is
                                {{ wordDescription.phrase }}<template v-if="wordDescription.lemma">{{ ' ' }}<strong lang="fr">{{ wordDescription.lemma }}</strong></template>.
                            </p>
                            <p v-if="morphology" class="word-morphology">
                                {{ morphology.phrase }}<template v-for="(part, i) in morphology.parts" :key="i">
                                    {{ i === 0 ? ' ' : i === morphology.parts.length - 1 ? ' and ' : ', ' }}the
                                    {{ part.label }} <strong lang="fr">{{ part.lemma }}</strong>
                                </template>.
                            </p>
                            <section v-for="group in wordFamily" :key="group.title" class="word-family">
                                <h3>{{ group.title }}</h3>
                                <ul>
                                    <li v-for="word in group.words" :key="word.lemma + '|' + word.label">
                                        <strong lang="fr">{{ word.lemma }}</strong>
                                        <span> — {{ word.label }}</span>
                                    </li>
                                </ul>
                            </section>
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
                    <PersonInfoPanel v-else-if="peopleMode"
                        :active="!!selectedGroup"
                        :person="selectedPerson"
                        :loading="!persons && !personsError"
                        :error="personsError"
                        @close="selectedGroup = null"
                    />
                </div>
            </template>
        </template>
    </main>
</template>




