<script setup>
import { computed, ref } from 'vue';

const props = defineProps({
    node: {
        type: Object,
        required: true
    },

    selectedNode: {
        type: Object,
        default: null
    }
});

const emit = defineEmits(['select-word']);
const TEI_NS = 'http://www.tei-c.org/ns/1.0';
const showTranslation = ref(false);
    
// Identify text nodes
const isText = computed(() =>
    props.node.nodeType === 3
);

// Identify XML elements
const isElement = computed(() =>
    props.node.nodeType === 1
);

// Get the TEI element name
const teiName = computed(() => {
    if (!isElement.value) return '';
    return props.node.localName;
});

// Assign the correct HTML ID to each chapter
const chapterId = computed(() => {
    if (
        teiName.value !== 'div' ||
        props.node.getAttribute('type') !== 'chapter'
    ) {
        return null;
    }
    const XML_NS = 'http://www.w3.org/XML/1998/namespace';
    const xmlId = props.node.getAttributeNS(XML_NS, 'id');
    if (xmlId) return xmlId;
    const chapters = [
        ...props.node.ownerDocument.getElementsByTagNameNS(
            TEI_NS,
            'div'
        )
    ].filter(div =>
        div.getAttribute('type') === 'chapter'
    );
    return `chapter-${chapters.indexOf(props.node) + 1}`;
});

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

const isClickableWord = computed(() => {
    if (teiName.value !== 'w') return false;
    const pos = props.node.getAttribute('pos');
    if (pos === 'VERB') {
        const lemma = props.node.getAttribute('lemma')?.toLowerCase();
        return lemma !== 'être' && lemma !== 'avoir';
    }
    return pos === 'NOUN' || pos === 'ADJ';
});

// Create CSS classes from TEI names
const cssClasses = computed(() => {

    const classes = [`tei-${teiName.value}`];

    if (isClickableWord.value) {
        classes.push('clickable');
        if (props.node === props.selectedNode) {
            classes.push('selected');
        }
    }

    return classes;
});

// Child nodes, including text nodes
const children = computed(() =>
    Array.from(props.node.childNodes || [])
);

// Handle word selection
function handleClick(event) {

    if (!isClickableWord.value) return;

    event.stopPropagation();

    emit('select-word', props.node);
}
</script>

<template>
    <!-- Text node -->
    <template v-if="isText">
        {{ node.nodeValue }}
    </template>

    <!-- TEI element -->
    <component
        v-else-if="isElement && node.namespaceURI === TEI_NS && !isHiddenNote"
        :is="htmlTag"
        :id="chapterId"
        :lang="node.getAttribute('xml:lang')"
        :class="cssClasses"
        @click="handleClick"
    >
        <TeiNode
            v-for="(child, index) in children"
            :key="index"
            :node="child"
            :selected-node="selectedNode"
            @select-word="emit('select-word', $event)"
        />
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
