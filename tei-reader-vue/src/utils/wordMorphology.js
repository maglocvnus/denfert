import { lookupLemma } from '../services/lexicon.js';

const labels = {
    NOUN: 'noun', ADJ: 'adjective', VERB: 'verb', DET: 'determiner',
    ADP: 'preposition', PRON: 'pronoun', ADV: 'adverb'
};

async function describePart({ lemma, pos }, language) {
    const entry = await lookupLemma(lemma, pos, language);
    const label = pos === 'NOUN' && entry?.gender
        ? entry.gender + ' noun'
        : labels[pos] || 'word';
    return { lemma, pos, label, available: !!entry };
}

export async function describeWordMorphology(entry, language = 'fr') {
    if (!['NOUN', 'ADJ', 'VERB'].includes(entry?.pos)) return null;
    const subject = `This ${labels[entry.pos]}`;
    const { type, base, components } = entry.morphology || {};
    if (type === 'derived' && base) {
        return { phrase: `${subject} is derived from`, parts: [await describePart(base, language)] };
    }
    if (type === 'compound' && components?.length) {
        return {
            phrase: components.length === 1
                ? `${subject} is a compound containing`
                : `${subject} is composed of`,
            parts: await Promise.all(components.map(part => describePart(part, language)))
        };
    }
    return null;
}

export async function describeWordFamily(entry, language = 'fr') {
    const groups = [];
    for (const [field, title] of [['derivatives', 'Derivatives of this word are:'], ['compounds', 'Compounds of this word are:']]) {
        if (!entry?.[field]?.length) continue;
        const words = await Promise.all(entry[field].map(part => describePart(part, language)));
        words.sort((a, b) => a.lemma.localeCompare(b.lemma, language));
        groups.push({ title, words });
    }
    return groups;
}
