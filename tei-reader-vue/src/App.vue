<script setup>
import { shallowRef, triggerRef, ref, computed, watch, nextTick, provide } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { loadCatalogue } from './services/catalogue.js';
import { catalogueAuthors, worksBy } from './authors.js';
import { menus } from './navigation.js';
import PersonInfoPanel from './components/PersonInfoPanel.vue';
import TabSelector from './components/TabSelector.vue';
import { indexPersonMentions, loadPersons, loadRelationshipTypes } from './services/persons.js';
import TeiNode from './components/TeiNode.vue';
import TableOfContents from './components/TableOfContents.vue';
import SlidingSidebar from './components/SlidingSidebar.vue';
import NovelCatalogue from './components/NovelCatalogue.vue';
import WordInformationPanel from './components/WordInformationPanel.vue';
import {
    loadTEI,
    getTitle,
    getBody,
    getChapters
} from './services/teiParser.js';
const route = useRoute();
const router = useRouter();
const destination = computed(() => route.meta.item);
const corpus = computed(() => destination.value.path?.endsWith('/texts'));
const language = computed(() => destination.value.language);
provide('language', language);
const overview = computed(() => destination.value.children && !corpus.value);
const collapsed = ref(false);
const compact = window.matchMedia('(max-width: 760px)');
const menu = computed(() => {
    const path = route.query.menu ?? (destination.value.children
        ? destination.value.path : history.state?.sidebar ?? route.meta.parent);
    return menus.get(path) ?? menus.get(route.meta.parent) ?? menus.get('');
});

function browse(path) {
    if (path.endsWith('/texts')) return router.push({ name: path });
    if (overview.value || (corpus.value && !route.params.id)) return router.push('/' + path);
    return router.push({ path: route.path, query: { ...route.query, menu: path } });
}

function selectDestination(item) {
    if (item.id) return router.push({ name: destination.value.path + '/entry', params: { id: item.id } });
    router.push({ name: item.path || 'home', state: { sidebar: menu.value.at(-1).path } });
}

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
const authors = computed(() => catalogueAuthors(novels.value));
const author = computed(() => authors.value.find(item => item.id === route.params.id));
const visibleNovels = computed(() => worksBy(novels.value, author.value));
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
watch(() => route.path, async (_, previous, onCleanup) => {
    let cancelled = false;
    onCleanup(() => { cancelled = true; });
    resetReader();
    const id = route.params.id;
    if (!id) collapsed.value = compact.matches && !destination.value.children;
    document.title = (destination.value.title || destination.value.label) + ' · Denfert';
    if (previous && !overview.value) {
        nextTick(() => document.querySelector('main').focus({ preventScroll: true }));
    }
    catalogueError.value = '';
    novels.value = [];
    if (!corpus.value) return;
    loading.value = true;
    try {
        const books = await loadCatalogue(language.value);
        if (cancelled) return;
        novels.value = books;
        if (!id) return;
        if (author.value) {
            collapsed.value = false;
            document.title = author.value.name + ' · Denfert';
            return;
        }
        const novel = novels.value.find(entry => entry.id === id);
        if (!novel) throw new Error('Author or novel not found.');
        collapsed.value = true;
        selectedNovel.value = novel;
        document.title = novel.title + ' · Denfert';
        const xml = await loadTEI('/' + language.value + '/corpus/' + novel.file);
        if (cancelled) return;
        title.value = novel.title || getTitle(xml);
        novelXml.value = xml;
        const body = getBody(novelXml.value);
        const divisions = getChapters(body);
        chapters.value = divisions.length ? divisions : [
            { id: 'chapter-1', title: title.value, element: body }
        ];
    } catch (err) {
        if (cancelled) return;
        if (id) error.value = err.message;
        else catalogueError.value = err.message;
    } finally {
        if (!cancelled) loading.value = false;
    }
}, { immediate: true });

function resetReader() {
    mode.value = 'Reader';
    selectedNovel.value = null;
    selectedNode.value = null;
    novelXml.value = null;
    chapters.value = [];
    chapterIndex.value = 0;
    selectedGroup.value = null;
    error.value = '';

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
    <div class="workspace" :class="{ collapsed }">
    <SlidingSidebar :stack="menu" @browse="browse" :authors="authors" :active="author?.id ?? destination.path" :collapsed="collapsed"
        @toggle="collapsed = !collapsed" @select="selectDestination" />
    <main tabindex="-1">
        <section v-if="overview" class="welcome">
            <h1>{{ destination.path ? destination.label : 'Explore Denfert' }}</h1>
            <p v-if="!destination.path">Choose a language to browse its Corpus and Lexicon, or explore the Thesaurus and Encyclopædia.</p>
            <p v-else>Choose from {{ destination.children.map(item => item.label).join(', ') }} in the menu.</p>
            <button v-if="collapsed" @click="collapsed = false">Open navigation</button>
        </section>
        <section v-else-if="!corpus" class="welcome">
            <h1>{{ destination.title }}</h1>
            <RouterLink v-if="!destination.path" to="/">Return home</RouterLink>
            <p v-else>This section is not yet available.</p>
        </section>
        <template v-else-if="!route.params.id || author">
            <p v-if="catalogueError" class="error">
                Could not load catalogue: {{ catalogueError }}
            </p>
            <p v-else-if="loading">Loading catalogue…</p>
            <NovelCatalogue
                :corpus="destination.path"
                v-else
                :novels="visibleNovels"
                :heading="author?.name ?? destination.title"
                :sidebar="menu.at(-1).path"
            />
        </template>
        <template v-else>
            <RouterLink class="back-link" :to="{ name: destination.path, state: { sidebar: menu.at(-1).path } }">← All novels</RouterLink>
            <p v-if="loading">
                Loading novel...
            </p>
            <p v-else-if="error" class="error">
                {{ error }}
            </p>
            
            <template v-else>
                <h1 class="novel-title">{{ title }}</h1>
                <p v-if="selectedNovel.author || selectedNovel.year" class="novel-byline">
                    {{ selectedNovel.author?.name }}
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
    </div>
</template>




