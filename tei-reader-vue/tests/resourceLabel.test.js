import test from 'node:test';
import assert from 'node:assert/strict';
import { labelStyle, labelText } from '../src/utils/resourceLabel.js';

test('only works, collections and lexical or textual forms use italics', () => {
    for (const kind of ['work', 'collection', 'lexeme', 'occurrence', 'expression']) {
        assert.equal(labelStyle(kind), 'italic');
    }
    for (const kind of ['person', 'character', 'concept', 'sense', 'chapter', 'class', 'language', 'dataset']) {
        assert.equal(labelStyle(kind), 'normal');
    }
});

test('chapter titles have one pair of spaced guillemets without changing source labels', () => {
    for (const label of ['Titre', '«Titre»', '« Titre »', '«\u00a0Titre\u00a0»']) {
        const node = Object.freeze({ kind: 'chapter', label });
        assert.equal(labelText(node), '«\u00a0Titre\u00a0»');
        assert.equal(labelText({ kind: 'work', label }), label);
    }
    assert.equal(labelText({ kind: 'chapter', label: '' }), '');
});
