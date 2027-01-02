import { displayFor } from '../services/resourceDisplay.js';

export function labelStyle(kind) {
    return displayFor(kind).fontStyle;
}

export function labelText({ kind, label }) {
    return displayFor(kind).formatLabel(label);
}
