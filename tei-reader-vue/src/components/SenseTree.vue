<script setup>
import ResourceLink from './ResourceLink.vue';
import ResourceLabel from './ResourceLabel.vue';
import { computed } from 'vue';
import { denotedConcept, senseGloss } from '../services/resourceDisplay.js';

const props = defineProps({
    senses: Array,
    destination: Function,
    numbered: Boolean,
    prefix: { type: String, default: '' }
});

const rows = computed(() => props.senses.map(sense => ({
    sense,
    concept: props.numbered && denotedConcept(sense),
    children: sense.links.filter(link => link.label === 'has subsense').map(link => link.other)
})));
</script>

<template>
    <ul>
        <li v-for="({ sense, concept, children }, index) in rows" :key="sense.id">
            <span v-if="numbered" class="number">{{ prefix }}{{ index + 1 }}.</span>
            <ResourceLink :to="destination(sense)">
                <template v-if="numbered">{{ senseGloss(sense) }}</template>
                <ResourceLabel v-else :resource="sense" />
            </ResourceLink>
            <span v-if="concept" class="concept">
                <span aria-hidden="true">→&nbsp;</span><ResourceLink :to="destination(concept)"
                    :aria-label="'Denotes ' + concept.label"><ResourceLabel :resource="concept" /></ResourceLink>
            </span>
            <SenseTree v-if="children.length" :senses="children"
                :numbered="numbered" :prefix="prefix + (index + 1) + '.'"
                :destination="destination" />
        </li>
    </ul>
</template>

<style scoped>
ul { list-style:none; padding:0; margin:0; }
ul ul { margin-left:.4rem; padding-left:1rem; border-left:2px solid #b7ccca; }
.number { margin-right:.5em; color:#506575; font-weight:600; font-variant-numeric:tabular-nums; }
a { color:#21577b; text-underline-offset:3px; }
.concept { margin-left:.45em; color:#506575; }
.concept a { color:#20685f; }
</style>
