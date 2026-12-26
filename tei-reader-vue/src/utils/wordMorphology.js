import { lookupLemma } from '../services/lexicon.js';

const labels = { NOUN: 'noun', ADJ: 'adjective', VERB: 'verb', DET: 'determiner' };

async function describePart({ lemma, pos }) {
    if (pos === 'NOUN') {
        const noun = await lookupLemma(lemma, pos);
        return { lemma, label: noun?.gender ? noun.gender + ' noun' : 'noun' };
    }
    return { lemma, label: labels[pos] || 'word' };
}

export async function describeWordMorphology(entry) {
    if (!['NOUN', 'ADJ', 'VERB'].includes(entry?.pos)) return null;
    const subject = `This ${labels[entry.pos]}`;
    const { type, base, components } = entry.morphology || {};
    if (type === 'derived' && base) {
        return { phrase: `${subject} is derived from`, parts: [await describePart(base)] };
    }
    if (type === 'compound' && components?.length) {
        return {
            phrase: components.length === 1
                ? `${subject} is a compound containing`
                : `${subject} is composed of`,
            parts: await Promise.all(components.map(describePart))
        };
    }
    return null;
}

export async function describeWordFamily(entry) {
    const groups = [];
    for (const [field, title] of [['derivatives', 'Derivatives'], ['compounds', 'Compounds']]) {
        if (!entry?.[field]?.length) continue;
        const words = await Promise.all(entry[field].map(describePart));
        words.sort((a, b) => a.lemma.localeCompare(b.lemma, 'fr'));
        groups.push({ title, words });
    }
    return groups;
}
