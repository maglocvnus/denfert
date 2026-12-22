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

// Find the chapter divisions (Is this still needed?)
export function getChapters(xml) {
    const divisions = [
        ...xml.getElementsByTagNameNS(
            TEI_NS,
            "div"
        )
    ];
    return divisions
        .filter(div => div.getAttribute("type") === "chapter")
        .map((div, index) => {
            const heading = [...div.children]
                .find(el =>
                    el.localName === "head" &&
                    el.namespaceURI === TEI_NS
                );
            return {
                id: `chapter-${index + 1}`,
                title: heading
                    ? heading.textContent.trim()
                    : `Chapter ${index + 1}`,
                element: div
            };
        });
}
