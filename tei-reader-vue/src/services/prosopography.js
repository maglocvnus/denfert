const alphabet = new Intl.Collator('fr', { sensitivity: 'base' });

function surname(person) {
    return (person.familyName || person.name).replace(/^(de |d['’])/i, '');
}

export function historicalPeople(register) {
    return register['@graph'].filter(person => person['@type'] === 'Person')
        .sort((a, b) => alphabet.compare(surname(a), surname(b)) || alphabet.compare(a.name, b.name));
}

export async function loadProsopography() {
    const response = await fetch('/prosopography/persons.jsonld');
    if (!response.ok) throw new Error('Could not load the prosopography.');
    return historicalPeople(await response.json());
}
