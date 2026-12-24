const partsOfSpeech = { NOUN: 'common noun', ADJ: 'adjective', VERB: 'verb' };
const numbers = { Sing: 'singular', Plur: 'plural' };
const genders = { Masc: 'masculine', Fem: 'feminine' };
const tenses = { Imp: 'imperfect', Pres: 'present', Past: 'past', Fut: 'future' };
const moods = { Cnd: 'conditional', Sub: 'subjunctive' };

function describeFeatures(pos, msd) {
    const features = Object.fromEntries(
        (msd || '').split('|').map(pair => pair.trim().split('='))
    );
    const number = numbers[features.Number];
    switch (pos) {
        case 'NOUN':
            return number;
        case 'ADJ':
            return [genders[features.Gender], number].filter(Boolean).join(' ');
        case 'VERB': {
            const tense = tenses[features.Tense];
            const mood = moods[features.Mood];
            if (mood) return [tense, mood].filter(Boolean).join(' ');
            return tense && `${tense} tense`;
        }
    }
}

function withArticle(phrase) {
    return `${/^[aeiou]/i.test(phrase) ? 'an' : 'a'} ${phrase}`;
}

export function describeWord({ pos, msd }) {
    const part = partsOfSpeech[pos] || 'word';
    const features = describeFeatures(pos, msd);
    return withArticle(features ? `${features} ${part}` : part);
}
