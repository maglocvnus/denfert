<script setup>
import { computed, ref, inject } from 'vue';

const props = defineProps({
    caption: String,
    node: {
        type: Object,
        required: true
    },

    selectedNode: {
        type: Object,
        default: null
    }
});

const emit = defineEmits(['select-resource']);
const TEI_NS = 'http://www.tei-c.org/ns/1.0';
const showTranslation = ref(false);
    
const teiName = computed(() => props.node.localName);

const translation = computed(() => {
    if (teiName.value !== 's') return null;
    const XML_NS = 'http://www.w3.org/XML/1998/namespace';
    const note = Array.from(props.node.children).find(
        child =>
            child.localName === 'note' &&
            child.namespaceURI === TEI_NS &&
            child.getAttributeNS(XML_NS, 'lang') === 'en'
    );
    return note?.textContent.trim() || null;
});

function toggleTranslation(event) {
    event.stopPropagation();
    showTranslation.value = !showTranslation.value;
}

// ignore/hide TEI node elements
const isHiddenNote = computed(() =>
    teiName.value === 'note' && props.node.parentNode?.localName === 's'
);

// Map TEI elements to HTML
const elementMap = {
    body: 'div',
    div: 'section',
    head: 'h2',
    p: 'p',
    ab: 'div',
    s: 'span',
    rs: 'span',
    w: 'span',
    pc: 'span',
    q: 'q',
    quote: 'blockquote',
    hi: 'span',
    lb: 'br',
    pb: 'span',
    milestone: 'span',
    sp: 'div',
    speaker: 'strong',
    l: 'div',
    lg: 'div'
};

const htmlTag = computed(() => {
    if (['hi', 'foreign', 'mentioned'].includes(teiName.value) &&
        props.node.getAttribute('rend') === 'italic') {
        return 'i';
    }
    return elementMap[teiName.value] || 'span';
});

const mode = inject('readingMode');
const match = inject('readerMatch', null);
const { mentions, persons, hoveredAntecedent, focusedAntecedent, activeCharacter } = inject('personReferences');
const group = computed(() => mode.value === 'People'
    ? mentions.value.get(props.node) : null);
const antecedent = computed(() => group.value?.antecedents.get(props.node));
const personEvents = computed(() => group.value ? {
    mouseover(event) {
        event.stopPropagation();
        hoveredAntecedent.value = antecedent.value;
    },
    mouseleave() {
        if (hoveredAntecedent.value === antecedent.value) hoveredAntecedent.value = null;
    },
    focus(event) {
        if (event.target.matches(':focus-visible')) focusedAntecedent.value = antecedent.value;
    },
    blur() {
        if (focusedAntecedent.value === antecedent.value) focusedAntecedent.value = null;
    }
} : {});
const person = computed(() => group.value?.firstDirect === props.node
    ? persons.value?.[group.value.key] ?? {} : null);

const isEvent = computed(() => mode.value === 'Events' && teiName.value === 'w' && isSimplePast(props.node));
const isButton = computed(() => !!group.value || isEvent.value);
const selectable = computed(() => isButton.value || (teiName.value === 'w' && mode.value === 'Reader'));

function isSimplePast(word) {
    if (word.getAttribute('pos') !== 'VERB') return false;
    const features = word.getAttribute('msd')?.split('|') ?? [];
    return features.includes('Tense=Past') &&
        !features.some(feature => feature.startsWith('VerbForm=') && feature !== 'VerbForm=Fin');
}

// Create CSS classes from TEI names
const cssClasses = computed(() => {

    const classes = [`tei-${teiName.value}`];

    if (group.value) {
        if (teiName.value === 'w') classes.push('tei-rs');
        const preview = hoveredAntecedent.value ?? focusedAntecedent.value;
        const selected = group.value.antecedents.get(props.selectedNode);
        if (activeCharacter.value === '/id/character/' + group.value.key) {
            classes.push('character-highlight');
        } else if (preview === antecedent.value || (!activeCharacter.value && selected === antecedent.value)) {
            classes.push('chain-highlight');
        }
        if (props.node.hasAttribute('corresp')) classes.push('indirect-reference');
    }
    if (isEvent.value) {
        classes.push('event-highlight');
    }
    if (teiName.value === 'w' && match?.value?.(props.node)) classes.push('resource-match');
    if (selectable.value) {
        classes.push('clickable');
        if (props.node === props.selectedNode && !activeCharacter.value) {
            classes.push('selected');
        }
    }

    return classes;
});

// ELTeC indents each token on a separate line, including punctuation.
function displayText(node) {
    if (!/^\s*\n\s*$/.test(node.nodeValue)) return node.nodeValue;
    const left = node.previousSibling;
    const right = node.nextSibling;
    if (left?.localName === 'w' && /['’(]$/.test(left.textContent)) return '';
    if (['w', 'pc'].includes(right?.localName) && /^[.,…)\]]/.test(right.textContent)) return '';
    return node.nodeValue;
}

const children = computed(() =>
    Array.from(props.node.childNodes || [])
);

function activateResource(event) {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    handleClick(event);
}

// In People mode, let clicks on words bubble to the innermost person reference.
function handleClick(event) {

    if (!selectable.value) return;

    event.stopPropagation();

    emit('select-resource', props.node);
}
</script>

<template>
    <!-- TEI element -->
    <component
        v-if="node.namespaceURI === TEI_NS && !isHiddenNote"
        :is="htmlTag"
        :id="teiName === 'w' || teiName === 'rs' ? node.getAttribute('xml:id') : undefined"
        :lang="node.getAttribute('xml:lang')"
        :class="cssClasses"
        :data-gender="group ? persons?.[group.key]?.gender : undefined"
        :role="isButton ? 'button' : undefined"
        :tabindex="isButton ? 0 : undefined"
        :aria-pressed="isButton ? node === selectedNode : undefined"
        v-on="isButton ? { keydown: activateResource, ...personEvents } : {}"
        @click="handleClick"
    >
        <span v-if="teiName === 'milestone' && node.getAttribute('rend') === 'asterisk'"
            class="asterism" role="separator">⁂</span>
        <small v-if="caption && teiName === 'head'" class="division-caption">{{ caption }}</small>
        <span v-if="person" class="person-marker" aria-hidden="true" :title="person.name">
            <svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true">
                <circle cx="12" cy="7" r="5" />
                <path d="M2 21c0-5 4-7.5 10-7.5S22 16 22 21a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1Z" />
            </svg>
        </span>
        <template v-for="(child, index) in children" :key="index">
            <template v-if="child.nodeType === 3">{{ displayText(child) }}</template>
            <TeiNode v-else-if="child.nodeType === 1"
                :node="child"
                :caption="child.localName === 'head' ? caption : undefined"
                :selected-node="selectedNode"
                @select-resource="emit('select-resource', $event)"
            />
        </template>
        <template v-if="teiName === 's' && translation">
            <button
                type="button"
                class="translation-toggle"
                :aria-expanded="showTranslation"
                @click="toggleTranslation"
            >
                {{ showTranslation ? 'Hide EN' : 'EN' }}
            </button>
            <span
                v-if="showTranslation"
                class="sentence-translation"
                lang="en"
            >
                {{ translation }}
            </span>
        </template>
    </component>
</template>
