<script setup>
import { computed } from 'vue';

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

const htmlTag = computed(() =>
    elementMap[teiName.value] || 'span'
);

// Create CSS classes from TEI names
const cssClasses = computed(() => {

    const classes = [`tei-${teiName.value}`];

    if (
        teiName.value === 'w' &&
        props.node === props.selectedNode
    ) {
        classes.push('selected');
    }

    return classes;
});

// Child nodes, including text nodes
const children = computed(() =>
    Array.from(props.node.childNodes || [])
);

// Handle word selection
function handleClick(event) {

    if (teiName.value !== 'w') return;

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
    </component>
</template>
