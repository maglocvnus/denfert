import { lookupLemma } from '../services/lexicon.js';

const labels = {
    NOUN: 'noun', ADJ: 'adjective', VERB: 'verb', DET: 'determiner',
    ADP: 'preposition', PRON: 'pronoun', ADV: 'adverb', PREFIX: 'prefix', SUFFIX: 'suffix'
};

async function describePart({ lemma, pos }, language) {
    const entry = await lookupLemma(lemma, pos, language);
    const label = pos === 'NOUN' && entry?.gender
        ? entry.gender + ' noun'
        : labels[pos] || 'word';
    return { lemma, pos, label, available: !!entry };
}

export async function describeWordMorphology(entry, language = 'fr') {
    if (!entry?.components?.length) return null;
    return {
        phrase: 'Components of this ' + (labels[entry.pos] || 'word') + ' include',
        parts: await Promise.all(entry.components.map(part => describePart(part, language)))
    };
}

export async function describeWordFamily(entry, language = 'fr') {
    if (!entry?.componentOf?.length) return [];
    const words = await Promise.all(entry.componentOf.map(part => describePart(part, language)));
    words.sort((a, b) => a.lemma.localeCompare(b.lemma, language));
    return [{ title: 'Component of', words }];
}
