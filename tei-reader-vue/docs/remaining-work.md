# Res Maglocuni — remaining work after stage 5e

**Status at the end of stage 5e** · Research prototype in use · Stage 6 on hold

The application is ready for a period of research use and evaluation. The most useful next step is to follow a small set of questions through the text and the graph, recording where the software, the annotations or the available evidence fall short. First-class assertions can wait until those observations clarify what researchers need to cite.

## What we can rely on today

The resource browser resolves URIs, searches across resource types and provides Table and Graph views. Works and chapters also offer a Reader. The system links bibliography, people, characters, concepts, lexicons, senses, referring expressions and individual word occurrences. Copy URI, exploration history and redirects from older links support returning to a resource.

The stage 5e production build succeeded and 103 automated tests passed. Browser checks covered representative legacy links, including a nested division, a character target, an author network and a collection. These checks leave corpus-wide accuracy, accessibility, performance at scale and production hosting unverified.

The build indexed **69 TEI sources, 928,705 word occurrences and 19 referring expressions**. Sources are indexing units and may be chapters. The 19 expressions count marked-up references, not distinct people. A search that finds no referring expressions cannot establish that a character is absent. This limitation matters immediately for literary research.

## First research exercise

Use [chapter 1 of Albert Savarus](../public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml) as a repeatable case. Compare with a second work and a German resource to expose assumptions specific to the French example.

| Question | What to try | Evidence to record |
| --- | --- | --- |
| Who is mentioned here? | Locate *l’archevêque de Besançon* at `m1`, follow the character link and locate `m2`. | Can a reader return to the exact occurrence and distinguish the two mentions? |
| What does the word mean here? | Follow `w9` (*archevêque*) to its assigned sense and the concept of archbishop. | Record any missing link or confusion between the word, office and individual. |
| What supports the proposed historical identification? | Inspect the character’s historical counterpart and compare the recorded certainty with the passage. | Separate what the text says from what an editor infers. Record any missing source. |
| Can another researcher repeat the journey? | Copy each resource URI, reopen it in a fresh browser session and compare with the original. | Record which identifiers resolve and which view or reading context must be supplied separately. |

For each finding, record the URI, source file and XML ID where applicable, expected and observed behaviour, and a proposed correction. Classify it as a software defect, missing data, disputed interpretation or new feature. Keep an unanswered research question even when every link works.

## Priority 1 — consolidate the prototype

These are proposed checks and completion criteria. An unchecked item does not imply a confirmed defect.

- [ ] **Measure editorial coverage.** Produce a per-work inventory of available TEI divisions, indexed words, linked lemmas, assigned senses, marked references and unresolved targets. Distinguish unavailable texts, unannotated passages and broken links. Manually review a sample against the text to catch omissions that validation cannot detect.
- [ ] **Check identifiers and links.** Validate existing checks against duplicate IDs, dangling `@corresp` links, invalid `@ana` targets, missing concepts and inconsistent chapter membership. Add tests for gaps. Rebuild after a sample edit in a working copy and confirm existing URIs still identify the same passages.
- [ ] **Review the Reader against the TEI.** Compare punctuation, spacing, mixed content, quotations, dialogue, emphasis, line and page breaks, nested divisions, notes and translations. Keep examples of each supported construct and document any intentional simplifications.
- [ ] **Protect navigation.** Automate the research journeys above, plus Back/Forward, changing chapters quickly, switching views, unknown IDs and legacy bookmarks. Check that a previous chapter’s selection or lexical result never appears against the new text.
- [ ] **Update the handover.** Reconcile the older README sections on menus, author graphs and pending development with the resource interface. Document how to add a work, annotate it, regenerate indexes and verify its links.

**Suggested milestone.** Call this version 1.0 of the research prototype once the sample journeys are repeatable, broken links in the sample are resolved, and known coverage gaps are visible to researchers. No release has been designated by this report.

## Priority 2 — before wider publication

| Area | Work remaining | Completion check |
| --- | --- | --- |
| Persistent citation | Choose a long-lived public origin, identifier steward and policy for corrected, merged or retired resources. Distinguish a resource URI from a link to a particular view. | Published sample URIs survive a redeployment and an editorial revision. |
| Hosting | Serve static data and compressed indexes correctly. Apply the [router fallback](../README.md#browser-navigation) to page requests, including paths shared with data directories. | Direct requests and refreshes work on the target host. Missing data files never return the application HTML as successful data. |
| Accessibility and mobile use | Check keyboard navigation, focus, screen-reader labels, zoom, contrast, touch targets and alternatives to graph interaction. | Complete the sample journeys with a keyboard and on a narrow screen. Essential graph relationships are also accessible in the table. |
| Performance | Measure cold startup, autocomplete, chapter opening, frequent-word results and dense graph rendering on representative devices. Repeat with a larger corpus. | Record timings and memory use, agree acceptable limits and retain a comparison baseline. |
| Rights and reproducibility | Record editions, contributors, dictionary sources, attribution and permissions for each dataset. Document build versions, backups and restore steps. | A second maintainer can rebuild the release and identify which material may be distributed. |

## Continuing scholarly work

Expand the corpus and enrich person, place, event and concept records as research needs dictate. Follow the [annotation conventions](../TEI-MARKUP.md). Prioritise a fully reviewed chapter before scaling up. Track which passages have been checked, who reviewed them and which readings remain uncertain. A generated lexicon entry still requires editorial review.

## Stage 6 — decision deferred

The graph already represents relationships. The proposed extension would let a researcher cite a particular claim, inspect its evidence and distinguish competing interpretations. For example, `m1` identifies a fictional character. That annotation supports an appearance in the chapter. Identifying the character with Rohan-Chabot requires independent justification.

Revisit this proposal when the research log contains concrete examples where citing the two endpoints or a passage is insufficient.

1. **6a — Model.** Decide what receives a stable identifier. Consider the proposition, a particular source or scholar asserting it, and the evidence separately. Decide how to handle repeated claims, inverses, corrections and disagreement.
2. **6b — Resources.** Pilot assertion pages for one work. Decide which relationships qualify and how users find them without overwhelming ordinary search.
3. **6c — Evidence.** Link multiple supporting or conflicting passages to exact TEI locations and verify the return journey.
4. **6d — Interface.** Make claims inspectable from table rows and graph edges. Test whether an expanded graph helps readers understand the evidence.
5. **6e — Provenance.** Record attribution, source edition, method, certainty and reasoning. Test two interpretations of the same passage without losing either.

An assertion editor, collaborative accounts, revision workflows, RDF export, SPARQL and advanced research queries remain separate options. No database migration or choice between triples and quads is required for the consolidation work.

## How to refresh this report

Run `node --test tests/*.test.js` and `npm run build`. Record the revision, test results, index counts and any failed research journeys. Both development and production builds run lexicon synchronisation and regenerate the text index. Review source changes before committing. The separate `npm run tei:assign` command writes identifiers into source TEI and should only be used deliberately when assigning missing IDs.

Keep the stage 5e figures above as a baseline. Add dated findings below with a link to the relevant issue, test or editorial decision.

| Date and revision | Resource or task | Finding and next action | Status |
| --- | --- | --- | --- |
| 2026-12-30 · 624f65f + working changes | [Albert Savarus exercise](albert-savarus-exercise.md) | Two marked mentions and seven noun occurrences. Review six unassigned senses and the identity in chapter 30. | Editorial review open |
