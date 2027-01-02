// Presentation only. Keep canonical labels and links intact for search and navigation.
const defaults = {
    fontStyle: 'normal',
    formatLabel: label => label,
    truncation: '…',
    colors: ['#eceeec', '#727d82'],
    navigation: true,
    embeddedReferences: true,
    readable: false,
    firstAppearance: false,
    authorNetwork: false,
    attestedForms: false,
    senseTree: false,
    omitFields: [],
    omitProperties: [],
    propertyOrder: [],
    relationshipOrder: [],
    relationshipLabels: {},
    hideRelationships: []
};

function chapterTitle(label) {
    if (!label) return label;
    const title = label.replace(/^«\s*(.*?)\s*»$/s, '$1');
    return `«\u00a0${title}\u00a0»`;
}

const italic = { fontStyle: 'italic' };
const textExpression = { ...italic, readable: true };
const overrides = {
    dataset: {
        navigation: false, description: 'Explore texts, people, language and concepts.',
        colors: ['#f7ebce', '#a17a2a']
    },
    class: { parentPath: '/', colors: ['#dceaf6', '#426e97'] },
    language: { colors: ['#d9efef', '#277377'] },
    person: {
        graphTitle: 'Historical person', colors: ['#dceaf6', '#426e97'],
        omitFields: ['identifier'], authorNetwork: true
    },
    character: { graphTitle: 'Character', colors: ['#eee3f5', '#885999'], firstAppearance: true },
    collection: { ...italic, graphTitle: 'Collection', colors: ['#f7ebce', '#a17a2a'] },
    work: {
        ...italic, graphTitle: 'Work', colors: ['#dceee6', '#36785d'],
        omitFields: ['identifier'], readable: true, embeddedReferences: false
    },
    chapter: {
        graphTitle: 'Chapter or section', formatLabel: chapterTitle, truncation: '…\u00a0»',
        readable: true, embeddedReferences: false
    },
    concept: { graphTitle: 'Concept', colors: ['#e1e6ff', '#5864a4'] },
    lexeme: {
        ...italic, graphTitle: 'Lexeme', colors: ['#fae1da', '#a85738'],
        omitProperties: ['Lemma'], attestedForms: true, senseTree: true
    },
    sense: { graphTitle: 'Lexical sense', colors: ['#d9efef', '#277377'] },
    persName: { ...textExpression, colors: ['#e0eef8', '#446d91'] },
    expression: { ...textExpression, colors: ['#f4e3f0', '#8c4477'] },
    occurrence: { ...textExpression, colors: ['#fff0cf', '#a57523'] }
};

const profiles = new Map(Object.entries(overrides).map(([kind, rules]) =>
    [kind, { ...defaults, ...rules }]));

export function displayFor(kind) {
    return profiles.get(kind) ?? defaults;
}

// Unlisted items retain their source order after any explicitly ordered items.
function ordered(items, order) {
    if (!order.length) return items;
    const rank = ({ label }) => order.includes(label) ? order.indexOf(label) : order.length;
    return items.slice().sort((a, b) => rank(a) - rank(b));
}

// Keep raw TEI values when the corresponding link is missing.
const linkedFields = new Map([['Lemma', 'has lemma'], ['Sense', 'has sense'], ['Reference', 'refers to']]);
export function displayProperties(resource) {
    const { kind, links } = resource;
    let properties = resource.properties;
    // Derive the field only for the current view, without changing the indexed sense.
    if (kind === 'sense') {
        const text = senseDefinition(resource);
        if (text) {
            const next = properties.findIndex(field =>
                ['Gloss', 'Usage note', 'Lemma', 'Part of speech'].includes(field.label));
            properties = properties.toSpliced(next < 0 ? properties.length : next, 0, { label: 'Definition', text });
        }
    }
    const rules = displayFor(kind);
    const linked = new Set(links.map(link => link.label));
    return ordered(properties.filter(({ label }) => !rules.omitProperties.includes(label) &&
        !(linkedFields.has(label) && linked.has(linkedFields.get(label)))), rules.propertyOrder);
}

export function displayLinks({ kind, links }) {
    const rules = displayFor(kind);
    return ordered(links.filter(link => !rules.hideRelationships.includes(link.label)), rules.relationshipOrder);
}

export function relationshipGroups(links) {
    const result = new Map();
    for (const link of links) {
        if (!result.has(link.label)) result.set(link.label, []);
        result.get(link.label).push(link);
    }
    if (result.has('occurs in')) {
        const citations = result.get('occurs in');
        result.delete('occurs in');
        result.set('occurs in', citations);
    }
    const parts = result.get('Has part');
    if (parts?.every(({ other }) => other.record?.position != null)) {
        parts.sort((a, b) => a.other.record.position - b.other.record.position);
    }
    return result;
}

export function denotedConcept(sense) {
    return sense.links.find(link => link.label === 'denotes')?.other;
}

export function senseDefinition(sense) {
    return denotedConcept(sense)?.record?.definition;
}

export function senseGloss(sense) {
    return sense.record?.gloss ?? senseDefinition(sense) ?? denotedConcept(sense)?.label
        ?? sense.record?.id ?? sense.label;
}

// Keep graph nodes lightweight and leave definitions attached to their concepts.
export function graphNode({ id, kind, label, record }) {
    const node = { id, kind, label };
    if (kind === 'concept') node.record = record;
    return node;
}
