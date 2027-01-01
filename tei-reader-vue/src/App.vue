<script setup>
import { shallowRef, ref, computed, watch, nextTick, provide } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { loadCatalogue } from './services/catalogue.js';
import AuthorLink from './components/AuthorLink.vue';
import TabSelector from './components/TabSelector.vue';
import { indexPersonMentions, loadPersons } from './services/persons.js';
import TeiNode from './components/TeiNode.vue';
import SlidingSidebar from './components/SlidingSidebar.vue';
import ReaderExplorer from './components/ReaderExplorer.vue';
import { readerMatcher } from './services/readerHighlights.js';
import {
    loadTEI,
    partContainer,
    buildContents,
    getBody,
    getContents
} from './services/teiParser.js';
const props = defineProps({ readerTarget: Object, focusId: String, division: String, readingLocation: Function });
const route = useRoute();
const router = useRouter();
const language = computed(() => props.readerTarget.language);
provide('language', language);
const collapsed = ref(false);
const compact = window.matchMedia('(max-width: 760px)');

const menu = computed(() => {
    const stacks = contentsStacks.value;
    return stacks.get(route.query.menu) ?? stacks.get(chapter.value?.menu) ?? stacks.get('contents');
});
function browse(path) {
    router.push({ path: route.path, query: { ...route.query, menu: path } });
}

// Application state
const title = ref('');
const partBodies = new Map();
const reader = ref(null);
const contentsStacks = shallowRef(new Map());
const chapterIndex = computed(() => {
    const division = props.division ?? route.query.division;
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
const selectedNovel = ref(null);
const mode = ref('Reader');
const peopleMode = computed(() => mode.value === 'People');
const persons = ref(null);
const mentions = computed(() => indexPersonMentions(chapter.value ? [chapter.value] : []));
provide('readingMode', mode);
const hoveredAntecedent = shallowRef(null);
const focusedAntecedent = shallowRef(null);
watch([chapter, mode], () => {
    hoveredAntecedent.value = focusedAntecedent.value = null;
});
const exploration = shallowRef(null);
const activeCharacter = computed(() => peopleMode.value && exploration.value?.kind === 'character'
    ? exploration.value.path : null);
provide('personReferences', { mentions, persons, hoveredAntecedent, focusedAntecedent, activeCharacter });

// Initial loading (including an asynchronously fetched part) leaves the
// resource heading visible. Only a change of division requests a chapter scroll.
const pendingDivision = ref(null);
watch(() => props.division, division => { pendingDivision.value = division; });

watch(mode, async () => {
    selectedNode.value = null;
    if (peopleMode.value && !persons.value) persons.value = await loadPersons();
});
watch([language, () => props.readerTarget.params.id], async ([code, id], _, onCleanup) => {
    let cancelled = false;
    onCleanup(() => { cancelled = true; });
    resetReader();
    loading.value = true;
    try {
        const books = await loadCatalogue(code);
        if (cancelled) return;
        const novel = books.find(entry => entry.id === id);
        if (!novel) throw new Error('Work not found.');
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
        error.value = err.message;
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
    } catch (err) {
        if (!cancelled) error.value = err.message;
    } finally {
        if (!cancelled) loading.value = false;
    }
});

function resetReader() {
    pendingDivision.value = null;
    mode.value = 'Reader';
    selectedNovel.value = null;
    selectedNode.value = null;
    partBodies.clear();
    chapters.value = [];
    contentsStacks.value = new Map();
    error.value = '';
}
watch(chapterIndex, index => {
    selectedNode.value = null;
    if (index === -1) {
        mode.value = 'Reader';
        collapsed.value = false;
        window.scrollTo(0, 0);
        return;
    }
});

watch([reader, pendingDivision, chapter], ([article, division, current], _, onCleanup) => {
    if (!article || !current || !division || division !== props.division) return;
    // Wait for the new chapter's DOM and the router's scroll restoration.
    const frame = requestAnimationFrame(() => {
        pendingDivision.value = null;
        if (props.focusId || route.query.character) return;
        article.focus({ preventScroll: true });
        article.scrollIntoView({ block: 'start' });
    });
    onCleanup(() => cancelAnimationFrame(frame));
}, { flush: 'post' });

// A biography link opens the first direct reference when available.
watch([chapter, () => route.query.character], async ([current, key]) => {
    if (!current || !key) return;
    const groups = Array.from(mentions.value.values());
    let group = groups.find(item => item.key === key);
    if (!group) {
        const register = await loadPersons();
        if (current !== chapter.value || key !== route.query.character) return;
        group = groups.find(item => register[item.key]?.slug === key);
    }
    if (!group) return;
    if (compact.matches) collapsed.value = true;
    mode.value = 'People';
    await nextTick();
    if (current !== chapter.value || key !== route.query.character || !peopleMode.value) return;
    selectResource(group.firstDirect ?? group.first);
    await nextTick();
    reader.value?.querySelector('.tei-rs.selected')?.scrollIntoView({ block: 'center' });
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
    const division = String(index + 1);
    // Selecting the current chapter again does not change the route.
    if (division === props.division) pendingDivision.value = division;
    await router.push(props.readingLocation(division, target.menu));
}
// Deep links go straight to the passage, without a chapter scroll first.
watch([reader, () => props.focusId, chapter], ([article, id, current], _, onCleanup) => {
    if (!article || !id || !current) return;
    const frame = requestAnimationFrame(() => {
        const target = document.getElementById(id);
        if (!target || !article.contains(target)) return;
        target.classList.add('text-target');
        target.scrollIntoView({ block: 'center' });
    });
    onCleanup(() => {
        cancelAnimationFrame(frame);
        document.getElementById(id)?.classList.remove('text-target');
    });
}, { flush: 'post' });

const explorerWidth = ref(420);
const selection = ref(0);
provide('readerMatch', computed(() => activeCharacter.value ? null : readerMatcher(exploration.value, language.value, mentions.value)));
function selectResource(node) {
    if (peopleMode.value) reader.value?.querySelector('.text-target')?.classList.remove('text-target');
    selection.value++;
    selectedNode.value = node;
}
function closeExplorer() {
    const origin = document.getElementById(selectedNode.value?.getAttribute('xml:id'));
    selectedNode.value = null;
    (origin?.hasAttribute('tabindex') ? origin : reader.value)?.focus({ preventScroll: true });
    // Restoring keyboard focus on dismissal should not immediately reopen the preview.
    focusedAntecedent.value = hoveredAntecedent.value = null;
}
// Preserve the text's vertical position when a column opens, closes or resizes.
watch([selectedNode, explorerWidth], ([node], [previous]) => {
    if (node !== previous) exploration.value = null;
    const token = document.getElementById((node || previous)?.getAttribute('xml:id'));
    if (!token || !reader.value?.contains(token)) return;
    const top = token.getBoundingClientRect().top;
    const toolbarBottom = document.querySelector('#resource-Text')?.getBoundingClientRect().bottom ?? 0;
    if (top < toolbarBottom || top > window.innerHeight) return;
    nextTick(() => {
        if (!token.isConnected) return;
        const target = node && window.matchMedia('(max-width:960px)').matches ? toolbarBottom + 16 : top;
        window.scrollBy(0, token.getBoundingClientRect().top - target);
    });
});
</script>

<template>
    <div class="workspace" :class="{ collapsed, 'graph-view': !menu }">
        <SlidingSidebar v-if="menu" :stack="menu" @browse="browse" :division="chapter?.path"
            :collapsed="collapsed" @toggle="collapsed = !collapsed" @select="navigateChapter($event.index)" />
        <main tabindex="-1">
            <p v-if="loading">Loading text…</p>
            <p v-else-if="error" class="error">
                {{ error }}
            </p>
            <section v-else-if="!chapter" class="welcome title-page">
                <p v-if="selectedNovel.author"><AuthorLink :author="selectedNovel.author" /></p>
                <h1>{{ title }}</h1>
                <p v-if="selectedNovel.year">{{ selectedNovel.year }}</p>
                <p class="reading-hint">Choose a chapter or section from the table of contents to begin reading.</p>
                <button v-if="collapsed" @click="collapsed = false">Show contents</button>
            </section>
            <template v-else>
                <TabSelector v-model="mode" class="reading-modes" :tabs="['Reader', 'People', 'Events']"
                    label="Reading mode" panel-id="reading-panel" prefix="mode" />
                <div id="reading-panel" role="tabpanel" :aria-labelledby="'mode-' + mode" class="reader-layout"
                    :class="{ exploring: !!selectedNode }"
                    :style="{ '--explorer-width': explorerWidth + 'px' }">
                    <!-- Novel -->
                    <article id="reader" ref="reader" tabindex="-1" :aria-label="chapter.title">
                        <h2 v-if="chapter.caption && !chapter.hasHeading" class="tei-head">{{ chapter.caption }}</h2>
                        <TeiNode
                            :caption="chapter.hasHeading ? chapter.caption : undefined"
                            :key="chapter.id"
                            :id="chapter.id"
                            :node="chapter.element"
                            :selected-node="selectedNode"
                            @select-resource="selectResource"
                        />
                        <nav v-if="chapters.length > 1" class="chapter-nav" aria-label="Chapter navigation">
                            <button type="button" :disabled="chapterIndex === 0"
                                @click="navigateChapter(chapterIndex - 1)">← Previous</button>
                            <span>{{ chapterIndex + 1 }} / {{ chapters.length }}</span>
                            <button type="button" :disabled="chapterIndex === chapters.length - 1"
                                @click="navigateChapter(chapterIndex + 1)">Next →</button>
                        </nav>
                    </article>
                    <ReaderExplorer v-if="selectedNode" :key="selection"
                        v-model:width="explorerWidth" :origin-id="selectedNode.getAttribute('xml:id')"
                        @highlight="exploration = $event" @close="closeExplorer" />
                </div>
            </template>
        </main>
    </div>
</template>
