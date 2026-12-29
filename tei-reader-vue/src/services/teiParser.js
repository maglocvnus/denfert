const TEI_NS = "http://www.tei-c.org/ns/1.0";

// Fetch the TEI XML and parse it into an XML DOM
export async function loadTEI(url) {
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(
            `Failed to load TEI: ${response.status}`
        );
    }
    const xmlText = await response.text();
    const parser = new DOMParser();
    const xml = parser.parseFromString(
        xmlText,
        "application/xml"
    );
    // Check for XML parsing errors
    if (xml.querySelector("parsererror")) {
        throw new Error("Invalid TEI XML");
    }
    return xml;
}

// Extract the document’s title
export function getTitle(xml) {
    const titles = xml.getElementsByTagNameNS(
        TEI_NS,
        "title"
    );
    return titles.length
        ? titles[0].textContent.trim()
        : "Untitled novel";
}

export function partContainer(xml) {
    const root = xml.documentElement;
    // A fragment's document already contains the single top-level div.
    if (root.namespaceURI === TEI_NS && root.localName === 'div') return xml;
    return getBody(xml);
}

// Returns the XML body element
export function getBody(xml) {
    const bodies = xml.getElementsByTagNameNS(
        'http://www.tei-c.org/ns/1.0',
        'body'
    );
    if (!bodies.length) {
        throw new Error('No TEI body found');
    }
    return bodies[0];
}

function heading(div) {
    const head = [...div.children].find(el =>
        el.localName === 'head' && el.namespaceURI === TEI_NS
    );
    return head?.textContent.trim().replace(/\s+/g, ' ').replace(/(['’]) /g, '$1') || '';
}

// ELTeC uses group for parts. Other divs, e.g. conversations, stay in the text.
const levels = new Map([
    ['group', 'Part'], ['part', 'Part'], ['chapter', 'Chapter'], ['section', 'Section']
]);

function readerCaption(nodes) {
    return nodes.filter(({ number, label }, index) => {
        if (!number) return false;
        if (index < nodes.length - 1) return true;
        const start = label.replace(/^(part|partie|chapter|chapitre|section)\s+/i, '');
        return !start.startsWith(number) || !/^(?:$|[\s.:)–—-])/.test(start.slice(number.length));
    }).map(node => node.caption).join(' · ');
}

export function getContents(body, title) {
    return buildContents(title, [{ body }]);
}

// Reserve the same global division numbers before and after a part loads.
export function buildContents(title, sources, bodies = new Map()) {
    const chapters = [];
    const stacks = new Map();
    function populate(element, stack) {
        const parent = stack.at(-1);
        stacks.set(parent.path, stack);
        for (const div of element.children) {
            if (div.namespaceURI !== TEI_NS || div.localName !== 'div') continue;
            const kind = levels.get(div.getAttribute('type'));
            if (!kind) continue;
            const number = div.getAttribute('n');
            const caption = number ? kind + ' ' + number : kind;
            const head = heading(div);
            let label = head;
            if (!head && !number && kind === 'Section') {
                const paragraph = [...div.children].find(child => child.localName === 'p');
                const opening = paragraph?.textContent.trim().replace(/\s+/g, ' ')
                    .replace(/(['’]) /g, '$1').replace(/ ([,.])/g, '$1');
                if (opening) {
                    const excerpt = opening.split(' ').slice(0, 6).join(' ').replace(/ de$/, '');
                    label = excerpt.replace(/^(.{16,}?),.*$/, '$1').replace(/[.,;:!?]+$/, '') + '…';
                }
            }
            const path = parent.path + '/' + (parent.children.length + 1);
            const item = { path, kind, number, caption, label, children: [] };
            parent.children.push(item);
            populate(div, [...stack, item]);
            if (!item.children.length) {
                stacks.delete(path);
                delete item.children;
                item.index = chapters.length;
                const hierarchy = [...stack.slice(1), item];
                chapters.push({
                    caption: readerCaption(hierarchy),
                    hasHeading: Boolean(head),
                    id: div.getAttribute('xml:id') || path.replaceAll('/', '-'),
                    title: hierarchy.map(node => node.label || node.caption).join(' — '),
                    element: div, path, menu: parent.path
                });
            }
        }
    }
    const root = { label: title, path: 'contents', children: [] };
    function append({ part, body = bodies.get(part?.file) }, stack) {
        const parent = stack.at(-1);
        const start = chapters.length;
        if (body) {
            populate(body, stack);
            if (part && chapters.length - start !== part.divisions) {
                throw new Error('Incorrect division count for ' + part.title);
            }
            return;
        }
        const path = parent.path + '/' + (parent.children.length + 1);
        const kind = part.kind ?? 'Part';
        const item = { path, kind, number: part.n, caption: kind + ' ' + part.n, label: part.title };
        parent.children.push(item);
        if (part.parts) {
            item.children = [];
            const nested = [...stack, item];
            stacks.set(path, nested);
            for (const child of part.parts) {
                append({ part: child }, nested);
            }
            return;
        }
        if (part.divisions === 1) item.index = start;
        else item.children = [];

        for (let i = 0; i < part.divisions; i++) {
            chapters.push({ menu: part.divisions === 1 ? parent.path : path, file: part.file });
        }
    }
    for (const source of sources) append(source, [root]);
    stacks.set(root.path, [root]);
    if (!chapters.length) {
        chapters.push({ id: 'chapter-1', title, element: sources[0].body, menu: root.path, path: 'contents/1' });
        root.children.push({ label: title, index: 0, path: 'contents/1' });
    }
    return { chapters, stacks };
}
