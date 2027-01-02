import test from 'node:test';
import assert from 'node:assert/strict';
import { displayFor, displayProperties, displayLinks, relationshipGroups } from '../src/services/resourceDisplay.js';

test('resource classes inherit defaults and opt into specialised views', () => {
    const kinds = ['dataset', 'class', 'language', 'person', 'character', 'collection', 'work',
        'chapter', 'concept', 'lexeme', 'sense', 'persName', 'expression', 'occurrence', 'unknown'];
    const enabled = flag => kinds.filter(kind => displayFor(kind)[flag]);
    assert.deepEqual(enabled('readable'), ['work', 'chapter', 'persName', 'expression', 'occurrence']);
    assert.deepEqual(kinds.filter(k => !displayFor(k).embeddedReferences), ['work', 'chapter']);
    assert.deepEqual(enabled('attestedForms'), ['lexeme']);
    assert.deepEqual(enabled('senseTree'), ['lexeme']);
    assert.deepEqual(enabled('authorNetwork'), ['person']);
    assert.deepEqual(enabled('firstAppearance'), ['character']);
    assert.deepEqual(kinds.filter(k => displayFor(k).omitFields.includes('identifier')), ['person', 'work']);
});

test('raw TEI properties remain visible until a link replaces them', () => {
    const properties = ['Lemma', 'Sense', 'Reference', 'Gender'].map(label => ({ label }));
    const fields = (kind, ...labels) => displayProperties({
        kind, properties, links: labels.map(label => ({ label }))
    }).map(field => field.label);
    assert.deepEqual(fields('occurrence'), ['Lemma', 'Sense', 'Reference', 'Gender']);
    assert.deepEqual(fields('occurrence', 'has lemma', 'has sense', 'refers to'), ['Gender']);
    assert.deepEqual(fields('lexeme'), ['Sense', 'Reference', 'Gender']);
});

test('table grouping puts citations last and sorts parts without reordering graph links', () => {
    const part = position => ({ label: 'Has part', other: { record: { position } } });
    const links = [{ label: 'occurs in' }, part(2), { label: 'Author' }, part(1)];
    const visible = displayLinks({ kind: 'work', links });
    const groups = relationshipGroups(visible);
    assert.deepEqual([...groups.keys()], ['Has part', 'Author', 'occurs in']);
    assert.deepEqual(groups.get('Has part'), [part(1), part(2)]);
    assert.deepEqual(visible, links);
    assert.deepEqual(links[1], part(2));
});
