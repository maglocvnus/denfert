<script setup>
import { computed } from 'vue';

const props = defineProps({ person: { type: Object, required: true } });
const identity = computed(() => props.person.identification);
</script>

<template>
    <div>
        <p v-if="person.type" class="kind">{{ person.type === 'fictional' ? 'Fictional character' : 'Historical person' }}</p>
        <p v-if="person.birth || person.death">{{ person.birth || '?' }}–{{ person.death || '?' }}</p>
        <template v-if="person.alternativeNames?.length">
            <h3>Also known as</h3>
            <ul lang="fr">
                <li v-for="name in person.alternativeNames" :key="name">{{ name }}</li>
            </ul>
        </template>
        <template v-if="identity">
            <h3>{{ identity.certainty }} identification</h3>
            <p lang="fr">{{ identity.name }}</p>
            <p v-if="identity.birth || identity.death">{{ identity.birth || '?' }}–{{ identity.death || '?' }}</p>
            <p v-if="identity.note" class="note">{{ identity.note }}</p>
        </template>
    </div>
</template>

<style scoped>
h3 { font-size: 1rem; margin: 1.3rem 0 .3rem; }
.kind { color: #666; font-style: italic; }
.kind::first-letter, h3::first-letter { text-transform: uppercase; }
ul { padding-left: 1.2rem; }
p, ul { margin: .25rem 0; }
.note { margin-top: 1rem; }
</style>
