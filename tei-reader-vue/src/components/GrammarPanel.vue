<script setup>
import { inject, computed, ref, watch } from 'vue';
import AttestedForms from './AttestedForms.vue';
import { lexemeId } from '../services/lexicon.js';
import LexicalLink from './LexicalLink.vue';
import { describeWordMorphology, describeWordFamily } from '../utils/wordMorphology.js';
import { describeWord } from '../utils/wordDescription.js';

const language = inject('language');
const props = defineProps({ word: Object, entry: Object, standalone: Boolean });
defineEmits(['open']);
const morphology = ref(null);
const wordFamily = ref([]);
const error = ref('');

const wordDescription = computed(() => {
    if (!props.standalone) return describeWord(props.word, props.entry);
    const { phrase } = describeWord({ ...props.word, text: props.word.lemma }, props.entry);
    return { text: props.word.lemma, phrase };
});

watch(() => props.entry, async (entry, _, onCleanup) => {
    let active = true;
    onCleanup(() => { active = false; });
    morphology.value = null;
    wordFamily.value = [];
    error.value = '';
    if (!entry) return;
    try {
        const [explanation, family] = await Promise.all([
            describeWordMorphology(entry, language.value),
            describeWordFamily(entry, language.value)
        ]);
        if (!active) return;
        morphology.value = explanation;
        wordFamily.value = family;
    } catch (err) {
        if (active) error.value = err.message;
    }
}, { immediate: true });
</script>

<template>
    <p class="word-description" aria-live="polite">
        <strong :lang="language"><template v-if="standalone">{{ wordDescription.text }}</template><em v-else>{{ wordDescription.text }}</em></strong> is
        {{ wordDescription.phrase }}<template v-if="wordDescription.lemma">{{ ' ' }}<strong :lang="language">{{ wordDescription.lemma }}</strong></template>.
    </p>
    <p v-if="morphology" class="word-morphology">
        {{ morphology.phrase }}<template v-for="(part, i) in morphology.parts" :key="i">
            {{ i === 0 ? ' ' : i === morphology.parts.length - 1 ? ' and ' : ', ' }}the
            {{ part.label }} <LexicalLink :word="part" @open="$emit('open', $event)" />
        </template>.
    </p>
    <section v-for="group in wordFamily" :key="group.title" class="word-family">
        <h3>{{ group.title }}</h3>
        <ul>
            <li v-for="word in group.words" :key="word.lemma + '|' + word.pos">
                <LexicalLink :word="word" @open="$emit('open', $event)" />
                <span> — {{ word.label }}</span>
            </li>
        </ul>
    </section>
    <AttestedForms v-if="entry" :id="lexemeId(language, entry)" :language="language" />
    <p v-if="error" class="error">{{ error }}</p>
</template>
