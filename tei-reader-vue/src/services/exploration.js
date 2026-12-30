export const historyKey = 'res-maglocuni.recent.v1';
const limit = 30;

export function canonicalUri(resource, origin) {
    return new URL(resource.path, origin).href;
}

export function remember(entries, resource, fullPath, view) {
    const { path, label, kind, id } = resource;
    const entry = { path, label, kind, id, fullPath, view };
    return [entry, ...entries.filter(item => item.path !== path)].slice(0, limit);
}

export function parseHistory(raw) {
    try {
        const list = JSON.parse(raw);
        if (!Array.isArray(list)) return [];
        return list.filter(item => item &&
            ['path', 'label', 'kind', 'id', 'fullPath', 'view'].every(key => typeof item[key] === 'string') &&
            (item.path === '/' || /^\/id\/[^?#\\]+$/.test(item.path)) &&
            item.fullPath.split(/[?#]/)[0] === item.path
        ).slice(0, limit);
    } catch {
        return [];
    }
}
