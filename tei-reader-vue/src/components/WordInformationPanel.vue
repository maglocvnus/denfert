<script setup>
import { computed, ref, watch } from 'vue';
import LexicalLink from './LexicalLink.vue';
import PersonConcept from './PersonConcept.vue';
import DOMPurify from 'dompurify';
import { describeWordMorphology, describeWordFamily } from '../utils/wordMorphology.js';
import { describeWord } from '../utils/wordDescription.js';
import { lookupLemma } from '../services/lexicon.js';

const props = defineProps({ word: Object, embedded: Boolean });
const panel = ref(null);
const related = ref(null);
const wordInfo = computed(() => related.value || props.word);
watch(() => props.word, () => { related.value = null; });

const lexicalEntry = ref(null);
const morphology = ref(null);
const wordFamily = ref([]);
const lexicalLoading = ref(false);
const lexicalError = ref('');

const wordDescription = computed(() => {
    const word = wordInfo.value;
    if (!word) return null;
    if (!related.value) return describeWord(word, lexicalEntry.value);
    const { phrase } = describeWord({ ...word, text: word.lemma }, lexicalEntry.value);
    return { text: word.lemma, phrase };
});

const senses = computed(() => {
    const all = lexicalEntry.value?.senses || [];
    if (related.value && !related.value.senseId) return all;
    return all.filter(sense => sense.id === wordInfo.value?.senseId);
});

const personConcepts = computed(() => {
    const references = senses.value.map(sense => sense.concept)
        .filter(ref => ref?.startsWith('type:person:'));
    return [...new Set(references)];
});

const conceptIntroduction = computed(() => {
    if (!props.embedded && !related.value) {
        return 'In this context, the word denotes the following concept:';
    }
    return personConcepts.value.length === 1
        ? 'The word denotes the following concept:'
        : 'The word denotes the following concepts:';
});

// format html tags in etymologies in lexicon
function formatEtymology(html) {
    if (!html) return '';
    return DOMPurify.sanitize(html, {
        ALLOWED_TAGS: ['i', 'b'],
        ALLOWED_ATTR: []
    });
}
// Watch the selected word
let lookupVersion = 0;
watch(wordInfo, async (word) => {
    const scroller = props.embedded ? panel.value?.closest('aside') : panel.value;
    scroller?.scrollTo(0, 0);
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
}, { immediate: true });
</script>

<template>
    <component :is="embedded ? 'div' : 'aside'" ref="panel" :id="embedded ? 'word-entry' : 'word-info'">
        <template v-if="!wordDescription">
            <h2>Word information</h2>
            <p>Click a word to inspect its annotations.</p>
        </template>
        <template v-else>
            <a v-if="related" class="return-link" :href="embedded ? '#word-entry' : '#word-info'" @click.prevent="related = null">
                ← Back to <em lang="fr">{{ word.text }}</em>
            </a>
            <p class="word-description" aria-live="polite">
                <strong lang="fr"><template v-if="related">{{ wordDescription.text }}</template><em v-else>{{ wordDescription.text }}</em></strong> is
                {{ wordDescription.phrase }}<template v-if="wordDescription.lemma">{{ ' ' }}<strong lang="fr">{{ wordDescription.lemma }}</strong></template>.
            </p>
            <p v-if="morphology" class="word-morphology">
                {{ morphology.phrase }}<template v-for="(part, i) in morphology.parts" :key="i">
                    {{ i === 0 ? ' ' : i === morphology.parts.length - 1 ? ' and ' : ', ' }}the
                    {{ part.label }} <LexicalLink :word="part" @open="related = $event" />
                </template>.
            </p>
            <section v-for="group in wordFamily" :key="group.title" class="word-family">
                <h3>{{ group.title }}</h3>
                <ul>
                    <li v-for="word in group.words" :key="word.lemma + '|' + word.pos">
                        <LexicalLink :word="word" @open="related = $event" />
                        <span> — {{ word.label }}</span>
                    </li>
                </ul>
            </section>
            <section class="lexical-entry">
                <!-- <h3>Dictionary</h3> -->
                <p v-if="lexicalLoading">Loading dictionary entry...</p>
                <p v-else-if="lexicalError" class="error">{{ lexicalError }}</p>
                <template v-else-if="lexicalEntry">
                    <div v-if="personConcepts.length" class="lexical-sense">
                        <hr/>
                        <p>{{ conceptIntroduction }}</p>
                        <PersonConcept v-for="concept in personConcepts" :key="concept"
                            :concept="concept" :lemma="wordInfo.lemma" :pos="wordInfo.pos"
                            @open="related = $event" />
                    </div>
                    <p v-if="!related && !senses.length">
                        {{ wordInfo.senseId ? 'Sense ' + wordInfo.senseId + ' not found' : 'No sense assigned to this word' }}
                    </p>
                    <template v-if="lexicalEntry.etymology">
                        <hr/>
                        <details>
                            <summary>Etymology</summary>
                            <p v-html="formatEtymology(lexicalEntry.etymology)"></p>
                        </details>
                    </template>
                </template>
                <p v-else>No dictionary entry available.</p>
            </section>
        </template>
    </component>
</template>

<style scoped>
summary {
    cursor: pointer;
    color: #174a7e;
    padding: .4rem 0;
}
summary:hover, summary:focus-visible {
    text-decoration: underline;
    text-underline-offset: .18em;
}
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
