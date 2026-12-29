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
