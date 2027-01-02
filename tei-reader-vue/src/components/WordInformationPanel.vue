<script setup>
import { inject, computed, ref, watch } from 'vue';
import TabSelector from './TabSelector.vue';
import GrammarPanel from './GrammarPanel.vue';
import MeaningPanel from './MeaningPanel.vue';
import EtymologyPanel from './EtymologyPanel.vue';
import { textPath } from '../services/textResources.js';
import { resourcePath } from '../services/resources.js';
import { lexemeId, senseId, lookupLemma } from '../services/lexicon.js';

const language = inject('language');
const props = defineProps({ word: Object, embedded: Boolean });
const panel = ref(null);
const related = ref(null);
const wordInfo = computed(() => related.value || props.word);
watch(() => props.word, () => { related.value = null; });

const lexicalEntry = ref(null);
const selectedSense = computed(() => lexicalEntry.value?.senses?.find(s => s.id === wordInfo.value?.senseId));
const lexicalLoading = ref(false);
const lexicalError = ref('');
const activeTab = defineModel('activeTab', { type: String, default: 'Grammar' });
const standalone = computed(() => props.embedded || !!related.value);

// Watch the selected word
let lookupVersion = 0;
watch(wordInfo, async (word) => {
    const scroller = props.embedded ? panel.value?.closest('aside') : panel.value;
    scroller?.scrollTo(0, 0);
    const version = ++lookupVersion;
    lexicalEntry.value = null;
    lexicalError.value = '';
    if (!word?.lemma || !word?.pos) {
        lexicalLoading.value = false;
        return;
    }
    lexicalLoading.value = true;
    try {
        const entry = await lookupLemma(word.lemma, word.pos, language.value);
        if (version === lookupVersion) lexicalEntry.value = entry;
    } catch (err) {
        if (version !== lookupVersion) return;
        lexicalError.value = err.message;
    } finally {
        if (version === lookupVersion) {
            lexicalLoading.value = false;
        }
    }
}, { immediate: true });
</script>

<template>
    <component :is="embedded ? 'div' : 'aside'" ref="panel" :id="embedded ? 'word-entry' : 'word-info'">
        <template v-if="!wordInfo">
            <h2>Word information</h2>
            <p>Click a word to inspect its annotations.</p>
        </template>
        <template v-else>
            <a v-if="related" class="return-link" :href="embedded ? '#word-entry' : '#word-info'" @click.prevent="related = null">
                ← Back to <em :lang="language">{{ word.text }}</em>
            </a>
            <h2 :lang="language" aria-live="polite">{{ standalone ? wordInfo.lemma : wordInfo.text }}</h2>
            <nav v-if="lexicalEntry || wordInfo.occurrence" class="resource-links" aria-label="Lexical resources">
                <RouterLink v-if="wordInfo.occurrence" :to="textPath(wordInfo.occurrence)">Explore occurrence</RouterLink>
                <RouterLink v-if="wordInfo.expression" :to="textPath(wordInfo.expression)">Explore expression</RouterLink>
                <RouterLink v-if="lexicalEntry" :to="resourcePath({ kind: 'lexeme', id: lexemeId(language, lexicalEntry) })">Explore lexeme</RouterLink>
                <RouterLink v-if="selectedSense" :to="resourcePath({ kind: 'sense', id: senseId(language, lexicalEntry, selectedSense) })">Explore sense</RouterLink>
            </nav>
            <TabSelector v-model="activeTab" class="word-tabs" :tabs="['Grammar', 'Meaning', 'Etymology']"
                label="Word information" panel-id="word-panel" prefix="word-tab" />
            <section id="word-panel" role="tabpanel" :aria-labelledby="'word-tab-' + activeTab" tabindex="0">
                <GrammarPanel v-if="activeTab === 'Grammar'" :word="wordInfo" :entry="lexicalEntry"
                    :standalone="standalone" @open="related = $event" />
                <p v-if="lexicalLoading" role="status">Loading dictionary entry…</p>
                <p v-else-if="lexicalError" class="error">{{ lexicalError }}</p>
                <MeaningPanel v-else-if="activeTab === 'Meaning'" :word="wordInfo" :entry="lexicalEntry"
                    :standalone="standalone" />
                <EtymologyPanel v-else-if="activeTab === 'Etymology'" :etymology="lexicalEntry?.etymology" />
                <p v-else-if="!lexicalEntry">No dictionary entry available.</p>
            </section>
        </template>
    </component>
</template>

<style scoped>
.resource-links { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 1rem; font: .9rem system-ui; }
.resource-links a { color: #21577b; }
h2 { overflow-wrap: anywhere; }
.word-tabs { margin-bottom: 1rem; }
.word-tabs :deep(button) {
    flex: 1;
    padding-inline: .2rem;
    min-width: 0;
    overflow-wrap: anywhere;
}
#word-panel { line-height: 1.55; }
.return-link {
    display: inline-block;
    margin-bottom: 1rem;
    font-size: .9rem;
    color: #174a7e;
    text-decoration: underline #86a9c8;
    text-underline-offset: .18em;
}
.return-link:hover, .return-link:focus-visible {
    text-decoration-color: currentColor;
}
</style>
