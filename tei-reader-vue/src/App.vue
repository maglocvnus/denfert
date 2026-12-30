<script setup>
import { defineAsyncComponent, shallowRef, triggerRef, ref, computed, watch, nextTick, provide, inject } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { loadBibliography, loadCatalogue } from './services/catalogue.js';
import { authorMenus, bibliographyStacks, branchWorks } from './authors.js';
import { menus } from './navigation.js';
import BrowseGraph from './components/BrowseGraph.vue';
import AuthorLink from './components/AuthorLink.vue';
import ProsopographyPage from './components/ProsopographyPage.vue';
import PersonInfoPanel from './components/PersonInfoPanel.vue';
import TabSelector from './components/TabSelector.vue';
import { indexPersonMentions, loadPersons, loadRelationshipTypes } from './services/persons.js';
import TeiNode from './components/TeiNode.vue';
import SlidingSidebar from './components/SlidingSidebar.vue';
import WordInformationPanel from './components/WordInformationPanel.vue';
import {
    loadTEI,
    partContainer,
    buildContents,
    getBody,
    getContents
} from './services/teiParser.js';
const AuthorGraph = defineAsyncComponent(() => import('./components/AuthorGraph.vue'));
const networkOpen = ref(false);
const graphView = inject('graphView');
const route = useRoute();
const router = useRouter();
const destination = computed(() => route.meta.item);
const bibliography = computed(() => destination.value.path?.endsWith('/texts'));
const language = computed(() => destination.value.language);
provide('language', language);
const authorEntries = shallowRef([]);
const overview = computed(() => destination.value.children && !destination.value.group && !bibliography.value && !route.params.person);
const collapsed = ref(false);
const compact = window.matchMedia('(max-width: 760px)');
const menu = computed(previous => {
    if (destination.value.group === 'authors' ||
        (route.params.person && authorEntries.value.some(entry => entry.path === route.params.person))) {
        const stack = menus.get('entities/authors');
        return [...stack.slice(0, -1), { ...stack.at(-1), children: authorEntries.value }];
    }
    if (destination.value.group || route.params.person) return menus.get('entities');
    if (bibliography.value) {
        const requested = route.query.menu;
        // Keep the title list mounted until the new book's contents are ready.
        if (loading.value && route.params.id && requested == null && previous?.at(-1).path?.startsWith(destination.value.path + '/')) {
            return previous;
        }
        const base = menus.get(destination.value.path);
        const contents = contentsStacks.value.get(requested ?? chapter.value?.menu ?? 'contents');
        if (!contents && selectedNovel.value?.parts && previous && loading.value) return previous;
        if (selectedNovel.value && contents) {
            const parents = stacks.value.get(selectedNovel.value.id) ?? [];
            return [...base, ...parents, ...contents];
        }
        const submenu = stacks.value.get(requested ?? author.value?.path);
        if (submenu) return [...base, ...submenu];
    }
    const path = route.query.menu ?? (destination.value.children
        ? destination.value.path : history.state?.sidebar ?? route.meta.parent);
    return menus.get(path) ?? menus.get(route.meta.parent) ?? menus.get('');
});

function browse(path) {
    if (destination.value.group || route.params.person) return router.push({ name: path || 'home' });
    if (path.endsWith('/texts')) return router.push({ name: path });
    const branch = stacks.value.get(path);
    if (branch) {
        const writer = branch[0];
        return router.push({
            name: destination.value.path + '/entry',
            params: { id: writer.id },
            query: path === writer.path ? {} : { menu: path }
        });
    }
    if (overview.value || (bibliography.value && !selectedNovel.value)) return router.push('/' + path);
    return router.push({ path: route.path, query: { ...route.query, menu: path } });
}

function selectDestination(item) {
    if (item.to) return router.push(item.to);
    if (item.index != null) return navigateChapter(item.index);
    if (item.id) return router.push({ name: destination.value.path + '/entry', params: { id: item.id } });
    router.push({ name: item.path || 'home', state: { sidebar: menu.value.at(-1).path } });
}

// Application state
const title = ref('');
const partBodies = new Map();
const reader = ref(null);
const contentsStacks = shallowRef(new Map());
const chapterIndex = computed(() => {
    const division = route.query.division;
    if (typeof division !== 'string' || !/^[1-9]\d*$/.test(division)) return -1;
    const index = Number(division) - 1;
    return chapters.value[index] ? index : -1;
});
const chapters = shallowRef([]);
const chapter = computed(() => {
    const current = chapters.value[chapterIndex.value];
    return current?.element ? current : null;
});
const loading = ref(true);
const error = ref('');
const selectedNode = shallowRef(null);
const novels = ref([]);
const graph = shallowRef([]);
const authors = computed(() => authorMenus(novels.value, language.value, graph.value));
const stacks = computed(() => bibliographyStacks(authors.value));
const author = computed(() => authors.value.find(item => item.id === route.params.id));
const branch = computed(() => menu.value.at(-1));
const graphNodes = computed(() => {
    const current = branch.value;
    const choices = current.path.endsWith('/texts') ? authors.value : current.children;
    return choices.map(item => ({
        ...item,
        tone: item.name ? 'person' : item.children ? 'collection' : item.id ? 'work' : '',
        detail: item.kind ? item.label : novels.value.find(book => book.id === item.id)?.year
    }));
});
const authorWorks = computed(() => branchWorks(branch.value, novels.value));
function openNode(item) {
    if (item.children) browse(item.path);
    else selectDestination(item);
}
function upNode() {
    const parent = menu.value.at(-2);
    if (menus.has(parent.path)) router.push({ name: parent.path || 'home' });
    else browse(parent.path);
}
const selectedNovel = ref(null);
const catalogueError = ref('');
const mode = ref('Reader');
const peopleMode = computed(() => mode.value === 'People');
const persons = ref(null);
const relationshipTypes = ref(null);
const mentions = computed(() => indexPersonMentions(chapter.value ? [chapter.value] : []));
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
let catalogueLanguage;
watch(() => route.path, async (_, previous, onCleanup) => {
    let cancelled = false;
    onCleanup(() => { cancelled = true; });
    resetReader();
    networkOpen.value = false;
    const id = route.params.id;
    if (!id) collapsed.value = compact.matches && !destination.value.children;
    document.title = (destination.value.title || destination.value.label) + ' · Res Maglocuni';
    if (previous && !overview.value) {
        nextTick(() => document.querySelector('main').focus({ preventScroll: true }));
    }
    catalogueError.value = '';
    if (!bibliography.value || catalogueLanguage !== language.value) {
        novels.value = [];
        graph.value = [];
    }
    catalogueLanguage = language.value;
    if (!bibliography.value) return;
    loading.value = true;
    try {
        const [books, data] = await Promise.all([loadCatalogue(language.value), loadBibliography(language.value)]);
        if (cancelled) return;
        graph.value = data['@graph'];
        novels.value = books;
        if (!id) return;
        if (author.value) {
            collapsed.value = false;
            document.title = author.value.name + ' · Res Maglocuni';
            return;
        }
        const novel = novels.value.find(entry => entry.id === id);
        if (!novel) throw new Error('Author or novel not found.');
        collapsed.value = false;
        document.title = novel.title + ' · Res Maglocuni';
        title.value = novel.title;
        let contents;
        if (novel.parts) {
            contents = volumeContents(novel);
        } else {
            const xml = await loadTEI('/' + language.value + '/bibliography/' + novel.file);
            if (cancelled) return;
            contents = getContents(getBody(xml), novel.title);
        }
        selectedNovel.value = novel;
        chapters.value = contents.chapters;
        contentsStacks.value = contents.stacks;
    } catch (err) {
        if (cancelled) return;
        if (id) error.value = err.message;
        else catalogueError.value = err.message;
    } finally {
        if (!cancelled) loading.value = false;
    }
}, { immediate: true });

function volumeContents(novel) {
    return buildContents(novel.title, novel.parts.map(part => ({ part })), partBodies);
}

watch([selectedNovel, () => route.query.menu, chapterIndex], async ([novel, menuPath, index], _, onCleanup) => {
    if (!novel?.parts) return;
    const match = typeof menuPath === 'string' && /^contents\/(\d+)(?:\/|$)/.exec(menuPath);
    const menuPart = match && novel.parts[Number(match[1]) - 1];
    const files = [...new Set([menuPart?.file, chapters.value[index]?.file])]
        .filter(file => file && !partBodies.has(file));
    error.value = '';
    loading.value = files.length > 0;
    if (!files.length) return;
    let cancelled = false;
    onCleanup(() => { cancelled = true; });
    try {
        const bodies = await Promise.all(files.map(async file =>
            partContainer(await loadTEI('/' + language.value + '/bibliography/' + file))));
        if (cancelled) return;
        files.forEach((file, i) => partBodies.set(file, bodies[i]));
        const contents = volumeContents(novel);
        chapters.value = contents.chapters;
        contentsStacks.value = contents.stacks;
        loading.value = false;
        await nextTick();
        if (cancelled) return;
        reader.value?.focus({ preventScroll: true });
        reader.value?.scrollIntoView({ block: 'start' });
    } catch (err) {
        if (!cancelled) error.value = err.message;
    } finally {
        if (!cancelled) loading.value = false;
    }
});

function resetReader() {
    mode.value = 'Reader';
    selectedNovel.value = null;
    selectedNode.value = null;
    partBodies.clear();
    chapters.value = [];
    contentsStacks.value = new Map();
    selectedGroup.value = null;
    error.value = '';

}
watch(chapterIndex, index => {
    selectedNode.value = null;
    selectedGroup.value = null;
    if (index === -1) {
        if (!bibliography.value) return;
        mode.value = 'Reader';
        collapsed.value = false;
        window.scrollTo(0, 0);
        return;
    }
    nextTick(() => reader.value?.scrollIntoView({ block: 'start' }));
});

// A biography link targets the same group as the first visible person marker.
watch([chapter, () => route.query.character, persons], async ([current, key, register]) => {
    if (!current || !key) return;
    const group = Array.from(mentions.value.values()).find(item => item.key === key);
    if (!group) return;
    if (compact.matches) collapsed.value = true;
    mode.value = 'People';
    if (!register?.[key]) return;
    await nextTick();
    if (current !== chapter.value || key !== route.query.character || !peopleMode.value) return;
    selectedGroup.value = group;
    await nextTick();
    reader.value?.querySelector('.person-marker[aria-pressed="true"]')?.scrollIntoView({ block: 'center' });
}, { flush: 'post' });

async function navigateChapter(index) {
    let target = chapters.value[index];
    if (!target) return;
    // Previous can enter an unopened part at its last nested section.
    if (target.file && target.menu !== 'contents') {
        const from = route.fullPath;
        try {
            const body = partContainer(await loadTEI('/' + language.value + '/bibliography/' + target.file));
            if (route.fullPath !== from) return;
            partBodies.set(target.file, body);
            const contents = volumeContents(selectedNovel.value);
            contentsStacks.value = contents.stacks;
            chapters.value = contents.chapters;
            target = chapters.value[index];
        } catch (err) {
            if (route.fullPath === from) error.value = err.message;
            return;
        }
    }
    if (compact.matches) collapsed.value = true;
    await router.push({ path: route.path, query: {
        ...route.query, character: undefined, division: String(index + 1), menu: target.menu
    } });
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
    <div class="workspace" :class="{ collapsed, 'graph-view': graphView, 'author-view': !!author }">
    <SlidingSidebar v-show="!graphView" :stack="menu" @browse="browse" :authors="authors" :active="route.params.id ?? route.params.person ?? destination.path" :division="chapter?.path" :collapsed="collapsed"
        @toggle="collapsed = !collapsed" @select="selectDestination" />
    <main tabindex="-1">
        <BrowseGraph v-if="overview || bibliography" v-show="graphView"
            :title="branch.name || [branch.caption, branch.label].filter(Boolean).join(' · ')" :parent="menu.at(-2)?.label || menu.at(-2)?.caption"
            :nodes="graphNodes" :active="chapter?.path" @up="upNode" @open="openNode" />
        <section v-if="overview" v-show="!graphView" class="welcome">
            <h1>{{ destination.path ? destination.label : 'Explore Res Maglocuni' }}</h1>
            <p v-if="!destination.path">Choose French or German to browse the Bibliography and Lexicon, or explore the Thesaurus and Prosopography.</p>
            <div v-else-if="destination.path === 'entities'" class="register-intro">
                <p>The Prosopography is a biographical register of the historical people associated with the texts in Res Maglocuni.</p>
                <p>Use the menu to explore two categories:</p>
                <ul>
                    <li><strong>Authors</strong> — writers whose works are included in the corpus.</li>
                    <li><strong>Others</strong> — historical individuals mentioned in the texts or associated with fictional characters.</li>
                </ul>
                <p>Select a person's name to view their biography, including their dates, occupations, literary works and connections to the texts in which they appear.</p>
            </div>
            <p v-else>Choose from {{ destination.children.map(item => item.label).join(', ') }} in the menu.</p>
            <button v-if="collapsed && !graphView" @click="collapsed = false">Open navigation</button>
        </section>
        <ProsopographyPage v-else-if="destination.group || route.params.person" :group="destination.group"
            :identifier="route.params.person" @authors="authorEntries = $event" />
        <section v-else-if="!bibliography" class="welcome">
            <BrowseGraph v-if="graphView && destination.path" :title="destination.title"
                :parent="branch.label" :nodes="[]" @up="$router.push({ name: branch.path || 'home' })" />
            <h1>{{ destination.title }}</h1>
            <RouterLink v-if="!destination.path" to="/">Return home</RouterLink>
            <p v-else>This section is not yet available.</p>
        </section>
        <template v-else-if="!route.params.id || author">
            <p v-if="catalogueError" class="error">
                Could not load catalogue: {{ catalogueError }}
            </p>
            <p v-else-if="loading">Loading catalogue…</p>
            <section v-else-if="author" class="author-record">
                <template v-if="!graphView">
                    <h1><AuthorLink :author="author" /></h1>
                    <h2>{{ branch.path === author.path ? 'Works' : branch.label }}</h2>
                    <table class="records">
                        <thead><tr><th>Title</th><th>Year</th></tr></thead>
                        <tbody><tr v-for="book in authorWorks" :key="book.id">
                            <td><RouterLink :to="{ name: destination.path + '/entry', params: { id: book.id } }">
                                <em>{{ book.title }}</em>
                            </RouterLink></td>
                            <td>{{ book.year }}</td>
                        </tr></tbody>
                    </table>
                </template>
                <details v-show="graphView" :key="author.path" @toggle="networkOpen ||= $event.target.open">
                    <summary>Explore the full author network</summary>
                    <AuthorGraph v-if="networkOpen" :author="author" :collection="branch.path !== author.path ? branch.label : undefined" />
                </details>
            </section>
            <section v-else-if="!graphView || !authors.length" class="welcome">
                <h1>{{ destination.title }}</h1>
                <p v-if="!authors.length">No works are available yet.</p>
                <p v-else>Choose an author from the menu to explore their works.</p>
                <div v-if="language === 'fr' && !author && authors.length">
                    <h2>Author biographies</h2>
                    <div v-for="writer in authors" :key="writer.id"><AuthorLink :author="writer" /></div>
                </div>
                <button v-if="collapsed && !graphView" @click="collapsed = false">Open navigation</button>
            </section>
        </template>
        <template v-else>
            <p v-if="loading">
                Loading novel...
            </p>
            <p v-else-if="error" class="error">
                {{ error }}
            </p>
            <section v-else-if="!chapter" class="welcome title-page">
                <p v-if="selectedNovel.author"><AuthorLink :author="selectedNovel.author" /></p>
                <h1>{{ title }}</h1>
                <p v-if="selectedNovel.year">{{ selectedNovel.year }}</p>
                <p class="reading-hint">Choose a chapter or section {{ graphView ? 'in the graph' : 'from the table of contents' }} to begin reading.</p>
                <button v-if="collapsed && !graphView" @click="collapsed = false">Show contents</button>
            </section>
            <template v-else>
                <h1 class="novel-title">{{ title }}</h1>
                <p v-if="selectedNovel.author || selectedNovel.year" class="novel-byline">
                    <AuthorLink v-if="selectedNovel.author" :author="selectedNovel.author" />
                    <span v-if="selectedNovel.year">({{ selectedNovel.year }})</span>
                </p>
                <TabSelector v-model="mode" class="reading-modes" :tabs="['Reader', 'People', 'Events']"
                    label="Reading mode" panel-id="reading-panel" prefix="mode" />
                <div id="reading-panel" role="tabpanel" :aria-labelledby="'mode-' + mode" class="reader-layout">
                    <!-- Novel -->
                    <article id="reader" ref="reader" tabindex="-1" :aria-label="chapter.title">
                        <h2 v-if="chapter.caption && !chapter.hasHeading" class="tei-head">{{ chapter.caption }}</h2>
                        <TeiNode
                            :caption="chapter.hasHeading ? chapter.caption : undefined"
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




