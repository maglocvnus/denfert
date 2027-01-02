# Res Maglocuni

[Remaining work after stage 5e](docs/remaining-work.md) covers the research prototype, publication checks and deferred work on assertions.

> **Handover for Codex.** This README describes the intended architecture and the implementation developed through an iterative Copilot conversation. It is **not an audit of the current repository**: the actual files have not been inspected. Verify each feature and file against the checkout before modifying code.

## Purpose

A browser-based digital reader for a collection of French novels encoded in **TEI XML**. The aim is to preserve the TEI documents as the authoritative source while providing an attractive reading interface and interactive linguistic and lexical assistance. The longer-term goal is a reusable reader for multiple novels, with navigable chapters, token-level annotations, sentence translations, and a shared French lexicon.

Key design principles:

- Keep original TEI documents intact and independently accessible.
- Reuse one reader interface across multiple novels.
- Distinguish **token-level data** (TEI `w` attributes) from **lemma-level data** (shared lexicon) and **sense selection** (TEI annotation referencing a lexicon sense).
- Preserve the order and mixed content of TEI, including text nodes and nested elements.
- Prefer incremental, targeted changes over replacing entire files.
- Do not silently normalise or alter TEI source text.

## Person types and lexical senses

A lexeme’s `senses` array contains its principal senses. Each sense can contain a recursive `subsenses` array. The project property `urn:denfert:vocab:hasSubsense` represents editorial grouping without asserting historical derivation or a subclass relation between concepts. Within a lexeme every sense has its own stable ID regardless of depth. Moving a sense leaves TEI references intact.

The reader derives membership of the lexeme for every descendant. The lexeme graph shows the parent–child path, and sense pages expose **Has subsense** and **Subsense of**. For example, the chess sense of *archevêque* (`s2`) sits under the ecclesiastical sense (`s1`).

Edit [the person ontology](public/thesaurus/persons.jsonld) directly. Each `owl:Class` has a stable `/id/concept/person/{key}` URI, an English `skos:prefLabel` and an English definition in `skos:definition`. List immediate parents in `rdfs:subClassOf` as objects with an `@id`. Every branch leads to `/id/concept/person/person`, whose parent list is empty. The initial ecclesiastical hierarchy follows the Catholic context of *Albert Savarus*.

Create a character with `npm run character:add -- --name "Albert Savarus"`. See [character allocation](TEI-MARKUP.md#allocating-a-character-identifier) for register selection, aliases and the shared counter.

The [chess ontology](public/thesaurus/chess.jsonld) defines `/id/concept/chess/archbishop` as a subclass of `/id/concept/chess/fairy-piece`, which is a subclass of `/id/concept/chess/piece`. The archbishop is also a subclass of `/id/concept/chess/non-pawn-piece`, alongside the bishop, rook, knight, king and queen. The French noun *archevêque* denotes this chess piece in sense `s2`. The person and chess hierarchies use separate namespaces.

Every chess concept has French and German noun senses. German *Schachfigur* and *Figur* (s1) include pawns. *Figur* (s2) excludes them. The multiword noun *pièce féerique* uses `MultiWordExpression` and encodes the space as `%20` in its URI. Homonyms can take a numeric suffix without changing the written form. Masculine *tour* keeps `/id/lexeme/fr/noun/tour`, while feminine *tour* (rook) uses `/id/lexeme/fr/noun/tour-2`. For the rook, use `lemma="tour"` with `ana="/id/sense/fr/noun/tour-2/s1"`.

Put the optional `concept` reference on the relevant lexical sense. In Chapter 1, `ana="/id/sense/fr/noun/archevêque/s1"` selects a sense of *archevêque* in [the noun lexicon](public/fr/lexicon/nouns.jsonld). That sense points to `/id/concept/person/archbishop` (internally `type:person:archbishop`), a subtype of `type:person:bishop`. Other senses can share this concept. Keep the separate `ref="/id/character/c1"` reference for the individual in [the French character register](public/fr/bibliography/characters.jsonld).

The reader derives immediate subclasses from `rdfs:subClassOf`, lexicalisations from sense references across all configured languages, and direct instances from occupation classifications in the historical and fictional registers. These reverse links exist only in memory.

## Maintaining lexical links

List immediate component URIs in `components` (Decomp subterms). This includes base words and explicitly analysed affixes. The reader generates “Component of” links across files. RDF subterms are unordered. Omit unknown components and leave word formation unclassified.

Run `npm run lexicon:sync` to validate the lexicons, person ontology and their links offline. This check is read-only. Run `npm run tei:index` to refresh occurrence lists and attested forms. Both commands run before development and production builds.

## History and development

1. **Initial prototype:** TEI XML styled directly in the browser using CSS. CSS hover effects highlighted POS-tagged words and showed annotations.
2. **XSLT phase:** A browser-side `reader.xsl` transformed TEI to HTML. Vanilla JavaScript handled word selection and morphology; CSS Grid placed the novel between a table of contents and word-information panel. Chapter navigation, a collapsible TOC, current-chapter highlighting, and a manual multi-novel catalogue were explored.
3. **Migration decision:** Refactor to **Vue 3 + Vite** because the interface was gaining shared state and components. Browser-side XSLT is no longer part of the intended Vue rendering pipeline. Keep the earlier project as a reference until parity is confirmed.
4. **Vue phase:** Code was developed for TEI loading, a recursive renderer, word selection, chapter navigation, a catalogue, a four-file lexical resource, sense-specific display, and sentence-translation toggles. These were supplied incrementally and have **not been independently verified in the user's checkout**.

## Technology stack

- **Vue 3**, Composition API (`<script setup>`), JavaScript, single-file components (`.vue`).
- **Vite** for development server and frontend build; Node.js and npm for tooling.
- **TEI P5 XML** as source documents, parsed in the browser using `fetch()` and `DOMParser`.
- **CSS / CSS Grid** for reader typography, sidebars, responsive layout, and highlighting.
- **JSON** for the catalogue and four lexical datasets, served as static assets.
- **DOMPurify** was proposed for safely rendering limited HTML in etymology strings; check whether it is installed.
- **IntersectionObserver** for tracking the chapter currently in view.
- No Vue Router, Pinia, database, backend API, authentication, or editing persistence is required for the current prototype.

Development on macOS typically uses:

```bash
npm install
npm run dev
```

Open the local URL Vite prints (often `http://localhost:5173/`). `Control-C` stops the server. `npm run build` should be used to check production compilation.

## Expected project layout

The following is the *intended* structure, not a verified inventory:

```text
tei-reader-vue/
├── index.html
├── package.json
├── vite.config.js
├── public/
│   ├── fr/
│   │   ├── lexicon/
│   │   └── bibliography/
│   │       ├── bibliography.jsonld
│   │       └── tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml
│   ├── de/                         # same layout, initially empty
│   ├── thesaurus/
│   └── prosopography/
└── src/
    ├── main.js
    ├── App.vue
    ├── style.css
    ├── components/
    │   ├── TeiNode.vue
    │   └── SlidingSidebar.vue
    └── services/
        ├── teiParser.js
        └── lexicon.js
```

`public/` files are served at root URLs: `public/fr/bibliography/tei/balzac/example.xml` becomes `/fr/bibliography/tei/balzac/example.xml`; `public/fr/lexicon/verbs.jsonld` becomes `/fr/lexicon/verbs.jsonld`.

## Architecture and data flow

```text
bibliography.jsonld + authors.jsonld + others.jsonld → catalogue.js → SlidingSidebar.vue → App.vue (selected novel)
                                          │
                                          ▼
                             fetch TEI → DOMParser
                                          │
                             teiParser.js (title, body, chapters)
                                          │
                  ┌───────────────────────┼──────────────────────┐
                  ▼                       ▼                      ▼
        SlidingSidebar.vue         TeiNode.vue          Word-info sidebar
        chapter navigation          recursive TEI         in App.vue
        current chapter             rendering                  ▲
                                          │                      │
                                    word click ────────────────┤
                                                                 │
                       lemma + POS → lexicon.js → JSON-LD index ──┤
                       TEI @ana → sense ID → matching sense ──────┘
```

### Main responsibilities

- **`src/services/teiParser.js`**: `loadTEI(url)` fetches XML and checks parsing; `getTitle(xml)`, `getBody(xml)`, `getContents(body, title)` extract relevant TEI nodes and metadata using namespace-aware methods (`http://www.tei-c.org/ns/1.0`).
- **`src/components/TeiNode.vue`**: recursive component receives an XML DOM node, renders text nodes and maps TEI elements to HTML. Emits `select-word` on a `w` click; applies selected-word class; hides English translation notes from ordinary rendering; provides per-sentence translation toggles (proposed implementation).
- **`src/components/SlidingSidebar.vue`** displays the author, novel and TEI contents menus.
- **`src/App.vue`**: owns selected novel, parsed body, chapters, selected XML word, and lexical lookup state; switches between catalogue and reader; renders the word-information sidebar.
- **`src/services/lexicon.js`**: indexes the JSON-LD graphs by language, part of speech and lemma.

## TEI conventions currently discussed

A typical annotated sentence:

```xml
<s>
  <w lemma="il" pos="PRON">Il</w>
  <w lemma="affectionner" pos="VERB"
     msd="Mood=Ind|Tense=Imp|Person=3|Number=Sing"
     ana="/id/sense/fr/verb/affectionner/s1">affectionnait</w>
  <w lemma="cela" pos="PRON">cela</w>
  <pc>.</pc>
  <note xml:lang="en">He was fond of it.</note>
</s>
```

- `w/@lemma`: dictionary headword.
- `w/@pos`: UPOS part of speech, e.g. `VERB`, `NOUN`, `ADJ`, `PRON`, `DET`.
- `w/@msd`: morphological features in pipe-delimited `Key=Value` form; the earlier interface included a human-readable parser, but confirm whether it was migrated to Vue.
- `w/@ana` selects a sense with its full lexical URI. The index validates the language, part of speech, lemma and local sense identifier together.
- `s/note[@xml:lang='en']`: English sentence translation. The normal renderer should suppress this note and instead offer an individual **EN / Hide EN** toggle. The note is expected as a direct child of `s` in the proposed implementation.
- Use nested TEI `<div>` elements with `type="part"`, `type="chapter"` and `type="section"`. Levels may be omitted. ELTeC `group` is treated as a part. Each menu entry shows its type followed by the explicit `n` value, if present. The direct `<head>` supplies the title. Previous and Next follow the innermost divisions in document order.

**Important:** The sample translation and morphology above are demonstration data, not assertions about any particular novel or UD analysis.

## Shared lexical database

Each language has five JSON-LD graphs under `public/{language}/lexicon/` for nouns, adjectives, verbs, other words and affixes. They use the [shared context](public/contexts/lexicon.jsonld). See the [French nouns](public/fr/lexicon/nouns.jsonld) for a complete example.

- Keep the canonical spelling and language in `canonicalForm.writtenRep`. Use the TEI tag in lowercase in `/id/lexeme/{lang}/{tag}/{lemma}` and the corresponding LexInfo alias in `pos`. Prefix and suffix entries use their class in place of a POS.
- Allocate `s1`, `s2`, … separately within each lexeme under `/id/sense/{lang}/{tag}/{lemma}/`. Allocate above the highest number ever used for that lexeme. Never renumber or reuse IDs, even when reordering senses. Migrated entries retain `legacyId` for old URLs and search. Link an optional concept via `/id/concept/person/{key}`. Other lexicalisations and definitions come from that concept.
- Record inherent noun gender and optional HTML etymology. The forms table groups TEI tokens by exact written form and features, including unannotated spellings. Each row links to its first occurrence. It only covers attested forms.
- The original files are archived under `archive/pre-jsonld/` outside the web root. To reproduce the initial conversion, run `python3 scripts/migrate-lexicon.py <empty-directory>`. This is a one-time migration, separate from normal builds.

### Exploring resources while reading

Click a word to inspect its occurrence in the reader. Information and Graph share the full browser’s resource data and relationships. Following a link or graph node keeps the reading route unchanged. The panel has its own Back, Forward and return-to-word controls. Selecting a word starts a new exploration. The arrow pointing outwards opens the current resource in another tab.

Names and other expressions share `/id/expression/`. The Expressions catalogue includes Names. Mentions lists words and expressions that refer to an individual, directly or through an antecedent.

In Names mode, select an underlined name by clicking or pressing Enter or Space. The panel shows the name and its words. Referential names also have a “Refers to” link. Open it to highlight all names linked to that character in the chapter. The icon marks each character’s first linked name. Press Escape to close the panel.

In Events mode, click a highlighted simple-past verb or activate it with Enter or Space to explore its word occurrence.

The gold selection marks the original word or expression. Green highlights automatically follow the current resource in this division. Closing the panel clears both highlights. Drag the divider or use its arrow keys to resize. On small screens the panel slides over the text. Close it with × or Escape.

## Reader UI and styling

The sliding sidebar contains the table of contents. Open a novel to browse its parts, chapters and sections. The novel URL opens a title page. Selecting a chapter or section opens the reader. The URL records the sidebar level in `menu` and the selected reading position in `division` (starting at 1). Moving between menus leaves the open text in place. The annotation panel moves below the reader on narrower screens.

Sentence translations: each `TeiNode` instance representing `s` can hold `showTranslation = ref(false)` and find its direct English `note`. An **EN** button reveals the translation and **Hide EN** conceals it. The underlying note remains hidden from the ordinary recursive rendering. **Potential layout issue:** block-styled translations nested inside inline sentence spans may disrupt paragraph flow; revisit after verifying actual output.

## Work developed so far: verification status

The following have been designed or supplied as code in conversation, but **must be checked in the repository**:

- [ ] Vue/Vite project boots and builds.
- [ ] TEI XML loads with namespace-aware parsing and useful errors.
- [ ] Recursive renderer preserves element hierarchy and text nodes.
- [ ] Clickable words update the selected-word information panel.
- [ ] English `note` inside `s` is suppressed in the normal text.
- [ ] Chapter IDs, links, collapsible TOC, and active-chapter tracking work.
- [ ] Catalogue loads multiple TEI files and supports returning to catalogue.
- [ ] Four lexical JSON files load lazily and map POS correctly.
- [ ] Async lexical lookup is protected against stale responses.
- [ ] TEI `@ana` selects one correct sense and handles missing IDs.
- [ ] Etymology HTML is sanitised and formatted correctly.
- [ ] Sentence-level translation buttons work independently.
- [ ] Responsive layout works at narrow widths.

**Do not mark these complete solely because implementation snippets exist in this README.** Inspect the actual code and run tests.

## Known limitations and outstanding work

### Near term / correctness

1. **Inspect and reconcile the checkout** against this README. Earlier instructions were incremental; there may be missing imports, duplicated state, or unimplemented snippets.
2. **TEI whitespace and French punctuation:** intentionally deferred by the user. The current recursive renderer preserves XML text nodes but does not reconstruct omitted spaces between adjacent `w` elements or handle `@join` consistently. Do not silently add spaces until TEI spacing conventions are examined.
3. **TEI element coverage:** the current element-to-HTML map is preliminary. `lb`, `pb`, `milestone`, nested divisions, `hi`, quotations, dialogue, notes, and mixed content need correct semantic rendering. Unknown elements currently default to spans, which may be inappropriate.
4. **Translation layout:** make per-sentence translations accessible and visually stable without breaking inline flow. Consider a dedicated sentence component if needed.
5. **Chapter tracking:** a simple `IntersectionObserver` with a narrow observation band may be unreliable for very short or overlapping chapters. Ensure observers reconnect when novels change and disconnect on unmount.
6. **Chapter IDs:** ensure generated IDs do not collide with existing `xml:id` values; consider stable IDs for deep links.
7. **Lexicon schema:** validate files, POS keys, unique sense IDs, `@ana` references, missing fields, and UTF-8 content. Establish attribution/provenance for dictionary content before publishing.
8. **Security:** confirm DOMPurify is installed and used for all HTML-bearing lexical fields. Avoid raw `v-html` with untrusted JSON.
9. **Performance:** test large novels; a recursive Vue component for every XML node may become expensive. Consider document-level transformations or chapter-level lazy rendering if necessary.
10. **Tests:** add parser, lookup, rendering, sense selection, and navigation tests, plus a build check.

### Later features (not committed to implementation)

- Automatic generation of `bibliography.jsonld` from TEI headers via Python.
- More complete UD feature descriptions and POS-specific lexical fields.
- Search within and across novels, including lemma/POS/feature search.
- Reader settings, reading-position persistence, and highlighting controls.
- Show/hide all sentence translations.
- A browser-based lexical editor with persistent saving. Static JSON is currently **read-only in the browser**; saving edits would need a backend or a deliberate export/commit workflow. SQLite/FastAPI were discussed only as possible future options.
- More sophisticated sense references and editorial provenance.

## Suggested first actions for Codex

1. Inspect `package.json`, `src/App.vue`, `src/components/`, `src/services/`, `public/fr/bibliography/bibliography.jsonld`, and `public/fr/lexicon/`; compare actual implementation with this README.
2. Run `npm install` if necessary, `npm run dev`, and `npm run build`; inspect console and network errors. Do not assume the example novels are present.
3. Trace a single real TEI `w` click from `TeiNode.vue` through selected-word state, lexical lookup, `@ana` sense selection, and panel rendering.
4. Test an English `s/note[@xml:lang='en']` toggle and verify the original note does not also appear.
5. Test selecting different novels and chapters, especially stale lexical requests and TOC observer lifecycle.
6. Make **small, targeted changes**, preserving the user's working reader and TEI files. Ask before changing data conventions or undertaking broad refactors.

## Working conventions for future development

- The user develops on a **Mac** and works with **VS Code**, Terminal, Node/npm and Python.
- The user prefers **specific code edits** (file, insertion point, exact snippet), rather than wholesale file replacement.
- The user explicitly chose to **defer spacing fixes** and initially **defer comprehensive TEI rendering** while adding application features.
- The project was originally directly viewable TEI + CSS, then TEI + XSLT; the current chosen architecture is Vue + browser XML parsing. Retain the TEI originals.
- No production deployment, authentication, user data store, or licence/provenance model has yet been specified.

---

*This handover records the intended system and decisions made during development. The source code in the repository is the final authority for what is actually implemented.*


## Adding a work

French and German use `public/<language>/bibliography/bibliography.jsonld`,
where `<language>` is `fr` or `de`. Add a
`CreativeWork` with a name, publication date and an `author` matching the
Wikidata `@id` in `public/prosopography/authors.jsonld`. The person's
`identifier` supplies the local author URL. Use `isPartOf` to link a work or collection
to its immediate parent `Collection`. The sidebar starts with authors and
follows the generated `hasPart` links through collections with readable
works by that author. Standalone works appear directly under the author.
Within a collection, use `position` for explicit ordering. The reader
handles subdivisions of a book through its table of contents.

Give the readable work a stable `identifier` for its reader URL, distinct
from author IDs. Set `url` on the work to its TEI path relative to the
bibliography, for example `tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml`.
For a multipart book such as *Du côté de chez Swann*, keep the reader
identifier on the parent and put each `url` on the corresponding part.
Each part links to the work with `isPartOf` and supplies `position`,
`denfert:partNumber` and `denfert:divisionCount`.

An empty bibliography keeps its language-specific context and an empty `@graph` array.

## Chapter files in Albert Savarus

The [French bibliography](public/fr/bibliography/bibliography.jsonld) lists
43 chapters. Keep the reader identifier on the novel and omit its URL.
Each `Chapter` links to the novel through `isPartOf`. Use `position` for
the chapter number, `name` for the heading (omit it for untitled chapters),
and `url` for the TEI fragment containing a single chapter div.

Chapter 20 contains 18 sections. Both levels use `Chapter` in the bibliography.
Each section links to Chapter 20 with `isPartOf` and has its own `position`,
`name` and `url`. Chapter 20 has no URL. The reader counts its sections
automatically and loads each TEI fragment on demand. The sections occupy
reading positions 20–37 of 60. Keep their order stable for bookmarks.

The [novel master](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/master.xml)
contains the TEI header, preliminary text and endnotes. It uses XInclude
for all 43 chapters. The [Chapter 20 master](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/20-l-ambitieux-par-amour/master.xml)
contains the chapter heading and includes 18 TEI section divs. Keep both
sets of includes in bibliography order. Res Maglocuni reads the
bibliography directly. To assemble the TEI from the project root, run

```sh
xmllint --nonet --xinclude public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/master.xml > albert-savarus.xml
```

## Knowledge Graph

Choose **Graph** on the home page or visit `/?view=graph`.
**Table** returns to the dataset catalogue.
Search the register or select a node to see its relationships and open the
corresponding Res Maglocuni record. Copy the URL to share a selection, for example
`/?view=graph&entity=wd:Q2740921` for *Albert Savarus*. The URL records
the selected entity. Filters and manually adjusted positions are local to the view.

The sidebar controls entity and relationship visibility. Authorship links to
collections are hidden by default. Select **Include collections** under
**Authorship** to show them without changing the bibliography. Chapters and sections
are hidden initially. Searching for a hidden entity enables its category.
Dashed links indicate historical correspondences. Select an endpoint to read
the recorded certainty. **Show labels** displays the relationship labels on
the graph, **Fit** frames all visible nodes and **Rearrange** runs the layout again.

The graph route loads Cytoscape.js on demand. `src/services/knowledgeGraph.js`
combines the prosopography with each language's bibliography and characters in
memory. Wikidata IDs are shared across languages. Local fragment IDs and
character IDs are scoped by language. Only authored relationships are drawn,
so generated inverses do not duplicate edges. Chapter links follow the same
reading order and division counts as the reader. The graph does not fetch TEI
files or query Wikidata.

### Author graphs

Select an author in a language's Bibliography to see their works and the
collections containing them. The sidebar keeps its usual bibliographical
hierarchy. The graph also shows named component works such as *Combray*.
Chapters and sections remain in the reader. Enable **Characters** and then
**Historical counterparts** to explore the people connected to the works.

Select a node or use **Select entity** to inspect its links. **Open Knowledge
Graph** opens the global view with the author selected. Both pages use
`GraphCanvas.vue`. The author layout ranks nodes by their distance along
the hierarchy, excluding kinship edges from the ranking.

## Resource display

Edit the overrides in `src/services/resourceDisplay.js` to customise a resource
class in the full reader and embedded explorer. Each `kind` inherits the shared
defaults. Array and object overrides replace the corresponding default.

- `omitFields` uses record keys during indexing. `omitProperties` and
  `propertyOrder` use displayed property names in the table.
- `hideRelationships` and `relationshipOrder` use the original relationship
  labels and affect the links supplied to both views. `relationshipLabels`
  changes the wording in the table and filter while preserving URL values.
- `formatLabel` and `fontStyle` control resource labels. `colors` gives the
  graph fill and border. `senseTree` enables the lexeme graph hierarchy.
- `readable` and `embeddedReferences` control tab eligibility. Availability
  still depends on the resource's reading target and reference lists.

Lexeme tables number senses by their position in the sense tree. The gloss
links to the sense. An arrow leads to a separate link to the denoted concept
when available. The gloss defaults to the denoted concept’s English `skos:definition`. Use a sense
`gloss` only when the lexical use needs different wording, and `usageNote` for
additional linguistic details. An optional `shortLabel` keeps graph and search
labels compact. For incomplete entries the table falls back to the concept
label or the local sense ID.

## Browser navigation

Res Maglocuni uses Vue Router with HTML5 history. When serving the production build,
serve static files first and rewrite other page requests to `/index.html`
without redirecting. This lets a fresh request for a novel such as
`/fr/bibliography/FRA00501_Balzac` load the app. The `/thesaurus` and `/prosopography`
page routes share names with data directories, so serve their JSON files
directly and send the page routes to the app.

Use **Table** and **Graph** below the resource heading to change views. The main browser also offers **Text** for readable works, chapters, word occurrences and expressions. Existing `?view=read` links open **Text**. **References** loads paginated word occurrences, expressions, names or mentions on demand for resources with indexed references. The embedded browser also offers **References** except on works and chapters.

Select **Res Maglocuni** to return to the home catalogue and open a class such as `/id/class/work`.
Language pages live at `/id/language/fr` and `/id/language/de`. Search,
History and Copy URI share the resource browser. Legacy `/knowledge-graph` links open the home graph and retain the selected entity. The left sidebar holds the table of contents and the right panel explores resources.

Legacy URLs are resolved by `src/services/legacyRoutes.js`. Language-specific
bibliographies and lexicons open filtered classes. Author and biography
identifiers open person resources. For example,
`/fr/corpus/FRA00501_Balzac?division=2` opens
`/id/work/Q2740921?division=2&view=read`. The reader preserves contents menus
and character targets. Legacy author collection menus open the collection
resource. Unknown identifiers display a missing-resource page.
