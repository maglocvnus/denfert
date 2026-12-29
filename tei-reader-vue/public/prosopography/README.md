# Denfert prosopography

Denfert keeps one biographical record for each historical person it identifies, including authors. A person can write a work, appear in a historical source and serve as the probable model for a literary character. Those connections all lead to the same biography.

The distinction between a person and a character matters. Balzac's *L'archevêque de Besançon* is a fictional character. Louis-François-Auguste de Rohan-Chabot held that office. The suggestion that Balzac modelled the character on him is a separate editorial judgement, currently marked **probable**.

## Where to edit

| File | What belongs here |
| --- | --- |
| [prosopography.jsonld](prosopography.jsonld) | Historical biographies for the Prosopography index and individual pages. This is the shared register across works and languages. |
| [French characters](../fr/bibliography/characters.jsonld) and [German characters](../de/bibliography/characters.jsonld) | Fictional people, family relationships, first appearances and editorial links to historical people. |
| [French catalogue](../fr/bibliography/bibliography.jsonld) | Works, publication years and authorship. The biography page derives each author's list of works from these entries. |
| [Person thesaurus](../thesaurus/persons.json) | Definitions and hierarchies of concepts such as archbishop and archbishop of Besançon. |
| [Relationship vocabulary](../thesaurus/relationships.json) | Relationship types and the names of their inverses. |

The People panel and the thesaurus build combine each language’s characters with the shared historical records in memory. Keep local `identifier` values unique across these files because the existing TEI references use a shared `token:person:` namespace. The reader resolves character links within their own language and historical links by Wikidata ID.

## Describing a historical person

Use one shared JSON-LD `@context` and put each [Schema.org Person](https://schema.org/Person) in the top-level `@graph`. This keeps the file readable as ordinary JSON while giving the properties standard meanings. The reader uses the compact field names directly, so changes to the context or nesting need corresponding application tests.

### Identity

Rohan-Chabot illustrates three distinct uses of identifiers.

| Field | Example | Purpose |
| --- | --- | --- |
| `@id` | `wd:Q1084611` | The verified Wikidata identity of the historical person. |
| `identifier` | `rohan-chabot` | Stable local key for the biography URL, catalogue and reader. |
| `sameAs` | `https://viaf.org/viaf/204869180` | An additional authority record for the same individual. Supply VIAF and BnF links as an array when available. |

Reuse the exact local key wherever the person occurs. For example, `token:person:rohan-chabot` in the reader resolves to `/prosopography/rohan-chabot`. For writers, the work’s `author` matches the biography’s Wikidata `@id`. The reader uses the biography’s `identifier` for local links. This keeps links stable across spelling changes and avoids matching people by name.

### Names, dates, places and evidence

- Give the preferred full name in `name`. Record `givenName`, `familyName` and `alternateName` where appropriate. Preserve particles in the name. The index sorts *de Balzac* under B and *de Watteville* under W.
- Use `birthDate` and `deathDate` with ISO 8601 dates. Preserve the precision of the evidence. Never invent a month or day to complete a year.
- Use named `Place` objects for `birthPlace` and `deathPlace`, and a `Country` for `nationality` where supported. Add verified Wikidata IDs when available. A place name alone is preferable to an uncertain identification.
- Use `source` for documentary evidence. The context maps it to [Dublin Core source](https://www.dublincore.org/specifications/dublin-core/dcmi-terms/#source). A person-level source supports the biography. A source on a role supports that particular tenure.

Wikidata identifies the person, but its claims can conflict. For Jean Gérard Joseph de Watteville, the [Historical Dictionary of Switzerland](https://hls-dhs-dss.ch/fr/articles/045774/2013-05-16/) supports Milan as his birthplace and 4 January 1702 as his death date. The biography links to that source so the choice can be checked.

### Occupations and dated offices

Use an array for [hasOccupation](https://schema.org/hasOccupation). A general occupation such as novelist can be an `Occupation` directly. For a dated appointment, use a [Role](https://schema.org/Role) as in this excerpt from Rohan-Chabot's record.

```json
{
  "hasOccupation": [
    {
      "@type": "Role",
      "startDate": "1828",
      "endDate": "1833",
      "hasOccupation": {
        "@type": "Occupation",
        "name": "Archevêque de Besançon",
        "occupationalCategory": {
          "@type": "CategoryCode",
          "@id": "type:person:archbishop-of-besancon"
        }
      },
      "source": "https://pop.culture.gouv.fr/notice/palissy/PM25000364"
    }
  ]
}
```

The outer `hasOccupation` connects the person to his tenure. The inner one identifies the office. This lets successive holders share the same office while keeping their dates and sources distinct.

Use [`occupationalCategory`](https://schema.org/occupationalCategory) to link an occupation to the person thesaurus. Give the category the Schema.org type [`CategoryCode`](https://schema.org/CategoryCode) and reuse its Denfert identifier as `@id`. This keeps the classification separate from the French display name and lets other languages refer to the same concept. The reader and sync script derive direct classifications from this field, including occupations nested in a dated role.

## Linking a character to a biography

Edit the fictional entry in its language’s `characters.jsonld`. For example, these fields belong to `archeveque-besancon`.

```json
{
  "denfert:firstAppearance": {
    "denfert:book": "FRA00501_Balzac",
    "denfert:division": 1
  },
  "denfert:historicalCounterpart": [
    {
      "denfert:person": { "@id": "wd:Q1084611" },
      "denfert:certainty": "probable"
    }
  ]
}
```

Use the catalogue book ID and the reader's one-based division number. Check that the TEI division contains a visible person mention with the character's exact `corresp` reference. Record qualifications on the relationship and use `denfert:note` for the reasoning when needed.

The People panel links to the biography. The biography uses the generated inverse relationship and the character's first appearance to open *Albert Savarus* in People mode with the character selected. This navigation currently looks up books in the French catalogue.

## Alternatives considered and set aside

- **Separate author biographies or lists of works maintained by hand.** Authorship belongs in the catalogue. Deriving the list keeps it current and limits it to works available in Denfert.
- **A single identity for a character and a historical counterpart.** Even a strong resemblance is an interpretation. Using `sameAs` would erase that uncertainty and conflate the character's fictional relationships with the person's biography.
- **A full factoid model for every biographical detail.** The [Factoid Prosopography Ontology](https://www.kcl.ac.uk/factoid-prosopography/ontology) is useful for competing assertions and detailed evidence. Separate assertion, reference, date and citation records made even a short biography cumbersome to edit. We chose direct properties, dated roles and source links. Revisit factoids if we need to publish competing accounts side by side.
- **Live authority lookups or a graph database.** Local JSON-LD supplies the data needed for reading and browsing without a remote service. Authority links let readers consult external records when desired.

## Checking an edit

Run these commands from the project root.

1. After changing relationships or classifications, run `npm run lexicon:sync`. It validates relationships and regenerates thesaurus links. The reader derives inverse relationships in memory. Edit the forward relationships only.
2. Run `node --test tests/*.test.js` and `npm run build`.
3. Check the biography in the alphabetical index. For an author, follow a title and return via the byline. For a historical counterpart, follow the character link, verify the selected mention and follow the historical name back.
