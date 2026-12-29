const alphabet = new Intl.Collator('fr', { sensitivity: 'base' });

export function surname(person) {
    return (person.familyName || person.name).replace(/^(de |d['’])/i, '');
}

export function historicalPeople(register) {
    return register['@graph'].filter(person => person['@type'] === 'Person')
        .sort((a, b) => alphabet.compare(surname(a), surname(b)) || alphabet.compare(a.name, b.name));
}

async function fetchProsopography() {
    const response = await fetch('/prosopography/prosopography.jsonld');
    if (!response.ok) throw new Error('Could not load the prosopography.');
    return historicalPeople(await response.json());
}

let register;
export function loadProsopography() {
    register ??= fetchProsopography().catch(error => {
        register = undefined;
        throw error;
    });
    return register;
}
