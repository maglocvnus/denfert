const alphabet = new Intl.Collator('fr', { sensitivity: 'base' });

export function surname(person) {
    return (person.familyName || person.name).replace(/^(de |d['’])/i, '');
}

export function historicalPeople(...registers) {
    return registers.flatMap(register => register['@graph']).filter(person => person['@type'] === 'Person')
        .sort((a, b) => alphabet.compare(surname(a), surname(b)) || alphabet.compare(a.name, b.name));
}

const registers = new Map();

export function loadRegister(group) {
    if (!registers.has(group)) {
        const request = fetch('/prosopography/' + group + '.jsonld').then(async response => {
            if (!response.ok) throw new Error('Could not load ' + group + '.jsonld');
            return historicalPeople(await response.json());
        }).catch(error => {
            registers.delete(group);
            throw error;
        });
        registers.set(group, request);
    }
    return registers.get(group);
}

export async function loadProsopography() {
    const groups = await Promise.all(['authors', 'others'].map(loadRegister));
    return historicalPeople({ '@graph': groups.flat() });
}
