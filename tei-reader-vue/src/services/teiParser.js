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

export function getContents(body, title) {
    const chapters = [];
    const stacks = new Map();
    function populate(element, stack) {
        const parent = stack.at(-1);
        const counts = new Map();
        stacks.set(parent.path, stack);
        for (const div of element.children) {
            if (div.namespaceURI !== TEI_NS || div.localName !== 'div') continue;
            const kind = levels.get(div.getAttribute('type'));
            if (!kind) continue;
            const count = (counts.get(kind) || 0) + 1;
            counts.set(kind, count);
            const number = div.getAttribute('n') || count;
            const label = heading(div) || String(number);
            const path = parent.path + '/' + (parent.children.length + 1);
            const item = { path, kind, label, children: [] };
            parent.children.push(item);
            populate(div, [...stack, item]);
            if (!item.children.length) {
                stacks.delete(path);
                delete item.children;
                item.index = chapters.length;
                chapters.push({
                    id: div.getAttribute('xml:id') || path.replaceAll('/', '-'),
                    title: [...stack.slice(1).map(node => node.label), label].join(' — '),
                    element: div, path, menu: parent.path
                });
            }
        }
    }
    const root = { label: title, path: 'contents', children: [] };
    populate(body, [root]);
    if (!chapters.length) {
        chapters.push({ id: 'chapter-1', title, element: body, menu: root.path, path: 'contents/1' });
        root.children.push({ label: title, index: 0, path: 'contents/1' });
    }
    return { chapters, stacks };
}
