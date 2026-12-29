// CoSE positions disconnected components independently. Redistribute those
// positions across the viewport, allowing room for each multi-line label.
export function spreadLabels(points, aspect) {
    const count = points.length;
    const columns = Math.max(1, Math.round(Math.sqrt(count * aspect / 1.65)));
    const positions = points.map(() => ({}));
    for (const [axis, span] of [['x', (columns - 1) * 225], ['y', (Math.ceil(count / columns) - 1) * 126]]) {
        const order = points.map((_, i) => i).sort((a, b) => points[a][axis] - points[b][axis]);
        order.forEach((index, rank) => positions[index][axis] = span * rank / Math.max(1, count - 1));
    }
    for (let pass = 0; pass < 90; pass++) {
        let moved = false;
        for (let i = 0; i < count; i++) {
            const a = positions[i];
            for (let j = 0; j < i; j++) {
                const b = positions[j];
                const dx = 188 - Math.abs(a.x - b.x);
                const dy = 100 - Math.abs(a.y - b.y);
                if (dx <= 0 || dy <= 0) continue;
                const axis = dx / 188 < dy / 100 ? 'x' : 'y';
                const shift = (axis === 'x' ? dx : dy) * (a[axis] < b[axis] ? -.51 : .51);
                a[axis] += shift;
                b[axis] -= shift;
                moved = true;
            }
        }
        if (!moved) break;
    }
    return positions;
}

// Rank by the longest path from the author. A collection shared by several
// branches must sit beyond its deepest child, even if some paths are shorter.
export function authorPositions({ nodes, edges }, authorId, narrow = false) {
    const byId = new Map(nodes.map(node => [node.id, node]));
    const parents = new Map(nodes.map(node => [node.id, []]));
    for (const { source, target, kind } of edges) {
        if (kind === 'family') continue;
        if (kind === 'appearance' || (kind === 'part' && byId.get(target).kind === 'work')) {
            parents.get(source).push(target);
        } else {
            parents.get(target).push(source);
        }
    }
    const ranks = new Map([[authorId, 0]]);
    function rank(id) {
        if (!ranks.has(id)) {
            ranks.set(id, 1);
            ranks.set(id, 1 + Math.max(0, ...parents.get(id).map(rank)));
        }
        return ranks.get(id);
    }
    const rows = [];
    for (const node of nodes) (rows[rank(node.id)] ??= []).push(node);
    const positions = new Map();
    rows.forEach((row, level) => {
        const desired = row.map(node => {
            const xs = parents.get(node.id).map(id => positions.get(id)?.x ?? 0);
            const x = xs.length ? xs.reduce((a, b) => a + b) / xs.length : 0;
            return { node, x };
        }).sort((a, b) => a.x - b.x);
        const gap = narrow ? 175 : 224;
        let last = -Infinity;
        const xs = desired.map(({ x }) => {
            last = Math.max(last + gap, x);
            return last;
        });
        const shift = xs.reduce((sum, x, i) => sum + x - desired[i].x, 0) / xs.length;
        desired.forEach(({ node }, i) => {
            positions.set(node.id, { x: xs[i] - shift, y: level * 116 });
        });
    });
    // On phones, short, wide hierarchies read better from left to right.
    if (narrow && rows.some(row => row.length > rows.length)) {
        for (const [id, { x, y }] of positions) {
            positions.set(id, { x: y * 1.6, y: x * .65 });
        }
    }
    return positions;
}
