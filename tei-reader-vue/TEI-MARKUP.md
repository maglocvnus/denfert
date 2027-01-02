# TEI word annotation policies

## Current conventions

- When a French word or name is mentioned metalinguistically, retain its lexical part of speech and conventional lemma.
- Each `<w>` contains the word as printed. Use `@lemma` for its dictionary form and `@pos` for its part of speech in context.
- Write morphological features in `@msd` as `Key=Value` pairs separated by `|`. Omit the attribute when no features are recorded. An absent feature does not imply a default value.
- Mark every common noun with `Number=Sing` or `Number=Plur` whenever its number can be determined. The reader takes noun gender from the lexicon. Omit redundant noun gender when revising annotations.
- Keep common nouns within complex names tagged as `NOUN`, even when capitalised. In *la Comté*, keep the lemma `comté` and mark `Number=Sing`. In *la Restauration*, use the lemma `restauration` and retain the historical sense reference in `@ana`.
- Treat lexicalised hyphenated compound nouns as single `<w>` elements. Preserve the hyphen in the lemma and mark number on the whole compound.
- Use separate gender-specific lemmas for common nouns with distinct masculine and feminine forms, such as *héritier/héritière* and *baron/baronne*.
- Use the standard dictionary lemma for alternative masculine singular adjective forms, such as *vieil → vieux*, *bel → beau* and *nouvel → nouveau*.
- Tag ordinal adjectives such as *premier*, *second* and *troisième* as `ADJ` and record gender and number. Retain `NUM` for cardinal numerals.
- When dictionaries list an adjective exclusively in the feminine for the relevant sense, use that feminine headword as the lemma, as in *une ignorance crasse*.
- Tag colour terms as `NOUN` when they name a colour, as in *un blond ardent*. Use `ADJ` for attributive and predicative adjectival uses.
- For adjectives, record both gender and number whenever agreement can be determined, even when the form matches the lemma or the masculine and feminine forms are identical. For example, *féminin* in *le personnage féminin* takes `Number=Sing|Gender=Masc`.
- Reader clickability is separate from grammatical annotation.

## Types, individuals and lexical senses

Within the reader’s internal ontology, use `type:CATEGORY:KEY` for a concept and `token:CATEGORY:KEY` for an individual. Character identifiers are global across all registers. An ontological token is the individual being referred to. A word token is one occurrence of a word in the TEI text.

- Use `<persName>` for proper and descriptive personal names. For other person references use `<w>` or, for multiword expressions, `<rs type="person">`.
- Keep `@ana` as a lexical sense reference. The noun *archevêque* selects `/id/sense/fr/noun/archevêque/s1`. Its [lexical sense](public/fr/lexicon/nouns.jsonld) links to `/id/concept/person/archbishop` through `concept`. Several senses can share a type.
- Link occupational types through `occupationalCategory.@id` on the occupation, including occupations nested in roles. The [historical register](public/prosopography/README.md) and the character registers share the person thesaurus.
- In the [ontology](public/thesaurus/persons.jsonld), link each class to its immediate parents via `rdfs:subClassOf`. For example, `/id/concept/person/archbishop` has parent `/id/concept/person/bishop`. The reader derives children, instances and lexicalisations. Run `npm run lexicon:sync` to validate links.

## Dialogue in narrative prose

- Enclose each continuous conversation in a `<div type="conversation">` with a unique `xml:id`. Include all dialogue paragraphs and any intervening narrative paragraphs that belong to the same exchange. Preserve paragraph boundaries, dialogue turns and sentences. In Chapter 3, [paragraphs 3–18](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L304) form `conversation-3-1`. Paragraph 5 remains a narrative paragraph directly inside the division.
- Preserve source paragraphs and sentence boundaries. In a dialogue paragraph, place the opening dash directly inside `<p>` as `<pc unit="speech" type="opening">–</pc>`, preserving the printed character. Follow it with one `<said direct="true" aloud="true">` containing all the turn’s `<s>` elements. Do not repeat the dash or reopen the turn at each sentence.
- For speech introduced within a narrative sentence, keep the introductory punctuation and the following `<said>` inside that `<s>`. Leave independent narrative paragraphs outside dialogue turns.
- Mark an intervention within a turn with `<seg type="intervention">` at its position in the sentence. Under this project convention, its voice belongs one level above the nearest enclosing `<said>`. In a dialogue turn this is the narrator. In a quotation within that turn it is the speaker doing the quoting.
- Use `subtype="reporting"` for a speech attribution such as *dit naïvement monsieur de Watteville*. Use `subtype="narrative"` for a broader intervention that also describes a character, action or background event. Include the attribution and its accompanying description in the same segment.
- Keep the utterance and its reporting clause in one `<s>`. Leave the preceding comma or sentence-ending punctuation with the spoken words. Mark punctuation ending a spoken sentence with `unit="s"`. Include the intervention’s closing comma or full stop inside its `<seg>`.
- Enclose each embedded direct quotation in a single nested `<said direct="true" aloud="true">`. Keep `<pc unit="speech" type="opening">«</pc>` and `<pc unit="speech" type="closing">»</pc>` outside the nested element and the quoted sentence’s final punctuation inside. If the quoting speaker interrupts, mark the interruption as a segment inside the nested speech and resume the quotation after the segment.
- Preserve word annotations and keep translation notes as direct children of `<s>`. Defer speaker identification and omit `@who`.

## Verb policy

- When a past participle following a linking verb such as *paraître*, *sembler* or *devenir* describes a state or quality, tag it as `ADJ`. Use the masculine singular adjectival lemma and record agreement with the subject.
- In reduced relative clauses, tag past participles that retain verbal meaning (including passive and intransitive uses) as `VERB` and record agreement with the noun they modify even when the auxiliary is absent.
- In compound tenses, annotate each component separately. Record the auxiliary’s own tense and the participle’s own morphology.
- Use `Tense=Past` for the *passé simple*. The reader should display “simple past tense” for finite forms. Past participles also carry `VerbForm=Part`.
- Tag verbal past participles as `VERB`. Record `VerbForm=Part|Tense=Past`. Add number and gender only when the participle agrees with a subject or object. Omit both when there is no agreement, as in *avoir vécu*.
- Tag present participles as `VERB` with `VerbForm=Part|Tense=Pres`. Omit gender and number because present participles are invariable. Tag verbal adjectives as `ADJ` and record their agreement features.
- Mark infinitives explicitly with `msd="VerbForm=Inf"`, including auxiliary infinitives.
- Tag *être* and *avoir* as `VERB` in auxiliary, copular and independent uses. Apply the same morphological conventions as for other verbs.
- For the simple conditional, use `Mood=Cnd` alone, including when it expresses the future viewed from the past.
- For finite subjunctive verbs, record tense and `Mood=Sub`. Omit person and number.
- For finite indicative verbs, record tense alone in `@msd`. Omit person, number and indicative mood.
- For pronominal verbs, use the infinitive without the reflexive pronoun as the lemma and identify the pronominal sense through `@ana`.

## Proper nouns

Preserve conventional capitalisation in the lemma. Omit `@msd` unless there is a specific reason to record inflection. For an unchanged surname such as *les Watteville*, omit number inferred from the article or verb.

## Examples to revisit

- [ ] [*grands parents*, words 83–84](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L246). The source has two words without a hyphen. The translation reads “grandparents”. For now, retain two `<w>` elements. Revisit whether to link them as one lexical unit (*grands-parents*) while preserving the source spelling.

## Chapter 1 review

Review [chapter 1](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml) in document order, one common noun (`NOUN`), proper noun (`PROPN`), verb (`VERB`), or adjective (`ADJ`) at a time. Skip function words. Count only words in scope and check both `@pos` and `@msd`.

**1. Approved unchanged** — [*salons*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L7) in *Un des quelques salons*. Current annotation is `pos="NOUN"` and `msd="Number=Plur"`.

**2. Approved unchanged** — [*produisait*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L10) in *où se produisait l’archevêque*. Current annotation is `pos="VERB"` and `msd="Tense=Imp"`.

**3. Approved unchanged** — [*archevêque*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L12) in *l’archevêque de Besançon*. Current annotation is `pos="NOUN"` and `msd="Number=Sing"`.

**4. Approved unchanged** — [*Besançon*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L14) in *l’archevêque de Besançon*.

**5. Approved unchanged** — [*Restauration*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L17) in *sous la Restauration*. Current annotation is `pos="NOUN"` and `msd="Number=Sing"`.

**6. Approved** — [*affectionnait*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L23) in *celui qu’il affectionnait*. Current annotation is `pos="VERB"` and `msd="Tense=Imp"`. Corrected the sense ID to `affectionner-main` in the XML and lexicon.

**7. Approved unchanged** — [*était*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L24) in *était celui de madame la baronne de Watteville*. Current annotation is `pos="VERB"` and `msd="Tense=Imp"`.

**8. Approved unchanged** — [*madame*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L27) in *madame la baronne de Watteville*. Current annotation is `pos="NOUN"` and `msd="Number=Sing"`.

**9. Approved unchanged** — [*baronne*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L29) in *madame la baronne de Watteville*. Current annotation is `pos="NOUN"` and `msd="Number=Sing"`.

**10. Approved unchanged** — [*Watteville*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L31) in *madame la baronne de Watteville*. Current annotation is `pos="PROPN"` with no `@msd`.

**11. Approved unchanged** — [*mot*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L41) in *Un mot sur cette dame*. Current annotation is `pos="NOUN"` and `msd="Number=Sing"`.

**12. Approved unchanged** — [*dame*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L44) in *Un mot sur cette dame*. Current annotation is `pos="NOUN"` and `msd="Number=Sing"`.

**13. Approved unchanged** — [*personnage*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L47) in *le personnage féminin*. Current annotation is `pos="NOUN"` and `msd="Number=Sing"`.

**14. Approved unchanged** — [*féminin*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L48) in *le personnage féminin*. Current annotation is `pos="ADJ"` and `msd="Number=Sing|Gender=Masc"`.

**15. Approved unchanged** — [*considérable*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L51) in *le personnage féminin le plus considérable*. Current annotation is `pos="ADJ"` and `msd="Number=Sing|Gender=Masc"`.

**16. Approved unchanged** — [*Besançon*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L54) in *peut-être de Besançon*. Current annotation is `pos="PROPN"` with no `@msd`.

**17. Approved and updated** — [*Monsieur*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L64) in *Monsieur de Watteville*. Kept `pos="NOUN"` and added `msd="Number=Sing"`.

**18. Approved unchanged** — [*Watteville*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L66) in *Monsieur de Watteville*. Current annotation is `pos="PROPN"` with no `@msd`.

**19. Approved and updated** — [*petit-neveu*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L68) in *petit-neveu du fameux Watteville*. Added `msd="Number=Sing"`.

**20. Approved and updated** — [*fameux*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L72) in *du fameux Watteville*. Added `msd="Number=Sing|Gender=Masc"`.

**21. Approved unchanged** — [*Watteville*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L71) in *du fameux Watteville*. Current annotation is `pos="PROPN"` with no `@msd`.

**22. Approved and updated** — [*heureux*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L75) in *le plus heureux*. Added `msd="Number=Sing|Gender=Masc"`.

**23. Approved and updated** — [*illustre*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L79) in *le plus illustre*. Added `msd="Number=Sing|Gender=Masc"`.

**24. Approved and updated** — [*meurtriers*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L81) in *des meurtriers et des renégats*. Added `msd="Number=Plur"`.

**25. Approved and updated** — [*renégats*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L84) in *des meurtriers et des renégats*. Added `msd="Number=Plur"`.

**26. Approved and updated** — [*aventures*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L87) in *dont les aventures extraordinaires*. Added `msd="Number=Plur"`.

**27. Approved and updated** — [*extraordinaires*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L88) in *les aventures extraordinaires*. Added `msd="Number=Plur|Gender=Fem"`.

**28. Approved unchanged** — [*sont*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L89) in *les aventures extraordinaires sont beaucoup trop historiques*. Current annotation is `pos="VERB"` and `msd="Tense=Pres"`.

**29. Approved and updated** — [*historiques*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L92) in *sont beaucoup trop historiques*. Added `msd="Number=Plur|Gender=Fem"`.

**30. Approved and updated** — [*être*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L94) in *pour être racontées*. Added `msd="VerbForm=Inf"`.

**31. Approved and updated** — [*racontées*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L95) in *pour être racontées*. Added `msd="VerbForm=Part|Tense=Past|Number=Plur|Gender=Fem"`.

**32. Approved unchanged** — [*était*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L97) in *était aussi tranquille*. Current annotation is `pos="VERB"` and `msd="Tense=Imp"`.

**33. Approved and updated** — [*tranquille*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L99) in *était aussi tranquille*. Added `msd="Number=Sing|Gender=Masc"`.

**34. Approved and updated** — [*grand-oncle*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L104) in *son grand-oncle fut turbulent*. Added `msd="Number=Sing"`.

**35. Approved unchanged** — [*fut*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L103) in *son grand-oncle fut turbulent*. Current annotation is `pos="VERB"` and `msd="Tense=Past"`.

**36. Approved and updated** — [*turbulent*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L104) in *son grand-oncle fut turbulent*. Added `msd="Number=Sing|Gender=Masc"`.

**37. Approved and updated** — [*avoir*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L116) in *Après avoir vécu*. Added `msd="VerbForm=Inf"`.

**38. Corrected and updated** — [*vécu*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L117) in *Après avoir vécu*. Added `msd="VerbForm=Part|Tense=Past"` without number or gender because there is no agreement.

**39. Corrected and updated** — [*Comté*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L120) in *dans la Comté*. Kept `pos="NOUN"` and `lemma="comté"` and added `msd="Number=Sing"`.

**40. Approved and updated** — [*cloporte*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L123) in *comme un cloporte*. Added `msd="Number=Sing"`.

**41. Approved and updated** — [*fente*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L126) in *la fente d’une boiserie*. Added `msd="Number=Sing"`.

**42. Approved and updated** — [*boiserie*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L129) in *la fente d’une boiserie*. Added `msd="Number=Sing"`.

**43. Approved unchanged** — [*avait*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L132) in *il avait épousé*. Current annotation is `pos="VERB"` and `msd="Tense=Imp"`.

**44. Approved and updated** — [*épousé*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L133) in *il avait épousé l’héritière*. Added `msd="VerbForm=Part|Tense=Past"` without agreement.

**45. Approved and updated** — [*héritière*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L135) in *l’héritière de la célèbre famille*. Set `lemma="héritière"` and `msd="Number=Sing"`.

**46. Approved and updated** — [*célèbre*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L138) in *la célèbre famille*. Added `msd="Number=Sing|Gender=Fem"`.

**47. Approved and updated** — [*famille*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L139) in *la célèbre famille*. Added `msd="Number=Sing"`.

**48. Approved and updated** — [*Rupt*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L141) in *la célèbre famille de Rupt*. Set `pos="PROPN"` and `lemma="Rupt"` with no `@msd`.

**49. Approved and updated** — [*Mademoiselle*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L149) in *Mademoiselle de Rupt*. Set `lemma="mademoiselle"` and `msd="Number=Sing"`.

**50. Approved and updated** — [*Rupt*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L151) in *Mademoiselle de Rupt*. Set `pos="PROPN"` and `lemma="Rupt"` with no `@msd`.

**51. Approved unchanged** — [*réunit*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L152) in *Mademoiselle de Rupt réunit vingt mille francs*. The narrative context supports keeping `msd="Tense=Past"`.

**52. Approved and updated** — [*francs*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L155) in *vingt mille francs*. Added `msd="Number=Plur"`.

**53. Approved and updated** — [*rentes*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L157) in *vingt mille francs de rentes en terre*. Added `msd="Number=Plur"`.

**54. Approved and updated** — [*terre*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L159) in *rentes en terre*. Added `msd="Number=Sing"`.

**55. Approved and updated** — [*francs*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L163) in *aux dix mille francs*. Added `msd="Number=Plur"`.

**56. Approved and updated** — [*rentes*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L165) in *dix mille francs de rentes en biens-fonds*. Added `msd="Number=Plur"`.

**57. Approved and updated** — [*biens-fonds*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L167) in *en biens-fonds*. Set `lemma="bien-fonds"` and `msd="Number=Plur"`.

**58. Approved and updated** — [*baron*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L169) in *du baron de Watteville*. Added `msd="Number=Sing"`.

**59. Approved unchanged** — [*Watteville*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L171) in *du baron de Watteville*. Current annotation is `pos="PROPN"` with no `@msd`.

**60. Approved and updated** — [*écusson*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L180) in *L’écusson du gentilhomme suisse*. Added `msd="Number=Sing"`.

**61. Approved and updated** — [*gentilhomme*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L182) in *du gentilhomme suisse*. Added `msd="Number=Sing"`.

**62. Approved and updated** — [*suisse*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L183) in *du gentilhomme suisse*. Added `msd="Number=Sing|Gender=Masc"`.

**63. Approved unchanged** — [*Watteville*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L186) in *les Watteville sont de Suisse*. Current annotation is `pos="PROPN"` with no `@msd`.

**64. Approved unchanged** — [*sont*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L187) in *les Watteville sont de Suisse*. Current annotation is `pos="VERB"` and `msd="Tense=Pres"`.

**65. Approved unchanged** — [*Suisse*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L189) in *les Watteville sont de Suisse*. The country name follows *de* without a definite article. Keep `pos="PROPN"` and `lemma="Suisse"` with no `@msd`.

**66. Approved unchanged** — [*fut*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L191) in *fut mis en abîme*. Current annotation is `pos="VERB"` and `msd="Tense=Past"`.

**67. Approved and updated** — [*mis*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L192) in *fut mis en abîme*. Added `msd="VerbForm=Part|Tense=Past|Number=Sing|Gender=Masc"` in agreement with *l’écusson*.

**68. Approved and updated** — [*abîme*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L194) in *mis en abîme*. Added `msd="Number=Sing"`.

**69. Approved and updated** — [*vieil*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L197) in *le vieil écusson*. Added `msd="Number=Sing|Gender=Masc"`.

**70. Approved and updated** — [*écusson*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L198) in *sur le vieil écusson*. Added `msd="Number=Sing"`.

**71. Approved and updated** — [*Rupt*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L201) in *des de Rupt*. Set `pos="PROPN"` and `lemma="Rupt"` with no `@msd`.

**72. Approved and updated** — [*mariage*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L210) in *Ce mariage, décidé depuis 1802*. Added `msd="Number=Sing"`.

**73. Approved and updated** — [*décidé*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L212) in *Ce mariage, décidé depuis 1802*. Added `msd="VerbForm=Part|Tense=Past|Number=Sing|Gender=Masc"` in agreement with *mariage*.

**74. Approved unchanged** — [*fit*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L217) in *se fit en 1815*. Current annotation is `pos="VERB"` and `msd="Tense=Past"`.

**75. Approved and updated** — [*seconde*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L223) in *la seconde restauration*. Set `pos="ADJ"` and `msd="Number=Sing|Gender=Fem"` for this ordinal adjective.

**76. Approved and updated** — [*restauration*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L224) in *la seconde restauration*. Added `msd="Number=Sing"`.

**77. Approved and updated** — [*ans*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L232) in *Trois ans après la naissance*. Added `msd="Number=Plur"`.

**78. Approved and updated** — [*naissance*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L235) in *après la naissance d’une fille*. Added `msd="Number=Sing"`.

**79. Approved and updated** — [*fille*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L238) in *la naissance d’une fille*. Added `msd="Number=Sing"`.

**80. Approved unchanged** — [*fut*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L240) in *qui fut nommée*. Current annotation is `pos="VERB"` and `msd="Tense=Past"`.

**81. Approved and updated** — [*nommée*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L241) in *une fille qui fut nommée*. Added `msd="VerbForm=Part|Tense=Past|Number=Sing|Gender=Fem"` in agreement with *fille*.

**82. Approved and updated** — [*Philomène*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L242) in *qui fut nommée Philomène*. Set `lemma="Philomène"`.

**83. Approved and updated** — [*grands*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L246) in *tous les grands parents*. Added `msd="Number=Plur|Gender=Masc"` with the existing word division.

**84. Approved and updated** — [*parents*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L247) in *tous les grands parents*. Set `lemma="parent"` and `msd="Number=Plur"` under the current word division.

**85. Approved and updated** — [*madame*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L249) in *de madame de Watteville*. Added `msd="Number=Sing"`.

**86. Approved unchanged** — [*Watteville*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L251) in *madame de Watteville*. Current annotation is `pos="PROPN"` with no `@msd`.

**87. Approved unchanged** — [*étaient*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L252) in *étaient morts*. Current annotation is `pos="VERB"` and `msd="Tense=Imp"`.

**88. Approved and updated** — [*morts*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L253) in *étaient morts*. Adjectival reading (“were dead”). Set `pos="ADJ"`, `lemma="mort"` and `msd="Number=Plur|Gender=Masc"`.

**89. Approved and updated** — [*successions*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L256) in *leurs successions liquidées*. Added `msd="Number=Plur"`.

**90. Approved and updated** — [*liquidées*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L257) in *leurs successions liquidées*. Kept the verbal participle and added `msd="VerbForm=Part|Tense=Past|Number=Plur|Gender=Fem"`.

**91. Approved unchanged** — [*vendit*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L266) in *On vendit alors la maison*. Current annotation is `pos="VERB"` and `msd="Tense=Past"`.

**92. Approved and updated** — [*maison*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L269) in *la maison de monsieur de Watteville*. Added `msd="Number=Sing"`.

**93. Approved and updated** — [*monsieur*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L271) in *monsieur de Watteville*. Added `msd="Number=Sing"`.

**94. Approved unchanged** — [*Watteville*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L273) in *monsieur de Watteville*. Current annotation is `pos="PROPN"` with no `@msd`.

**95. Approved and updated** — [*établir*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L276) in *pour s’établir rue de la Préfecture*. Added `msd="VerbForm=Inf"`.

**96. Approved and updated** — [*rue*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L277) in *rue de la Préfecture*. Added `msd="Number=Sing"`.

**97. Approved and updated** — [*Préfecture*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L280) in *rue de la Préfecture*. Added `msd="Number=Sing"`.

**98. Approved and updated** — [*bel*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L284) in *le bel hôtel*. Added `msd="Number=Sing|Gender=Masc"`.

**99. Approved and updated** — [*hôtel*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L285) in *le bel hôtel*. Added `msd="Number=Sing"`.

**100. Approved and updated** — [*Rupt*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L287) in *le bel hôtel de Rupt*. Set `pos="PROPN"` and `lemma="Rupt"` with no `@msd`.

**101. Approved and updated** — [*vaste*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L290) in *le vaste jardin*. Added `msd="Number=Sing|Gender=Masc"`.

**102. Approved and updated** — [*jardin*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L291) in *le vaste jardin*. Added `msd="Number=Sing"`.

**103. Approved unchanged** — [*étend*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L293) in *le vaste jardin s’étend*. Current annotation is `pos="VERB"` and `msd="Tense=Pres"`.

**104. Approved and updated** — [*rue*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L296) in *vers la rue*. Added `msd="Number=Sing"`.

**105. Approved and updated** — [*Perron*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L298) in *la rue du Perron*. Added `msd="Number=Sing"`.

**106. Approved and updated** — [*Madame*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L307) in *Madame Watteville*. Set `pos="NOUN"`, `lemma="madame"` and `msd="Number=Sing"`.

**107. Approved unchanged** — [*Watteville*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L308) in *Madame Watteville*. Current annotation is `pos="PROPN"` with no `@msd`.

**108. Approved and updated** — [*jeune*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L310) in *jeune fille dévote*. Added `msd="Number=Sing|Gender=Fem"`.

**109. Approved and updated** — [*fille*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L311) in *jeune fille dévote*. Added `msd="Number=Sing"`.

**110. Approved and updated** — [*dévote*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L312) in *jeune fille dévote*. Added `msd="Number=Sing|Gender=Fem"`.

**111. Approved unchanged** — [*fut*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L314) in *fut encore plus*. Current annotation is `pos="VERB"` and `msd="Tense=Past"`.

**112. Approved and updated** — [*dévote*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L317) in *fut encore plus dévote*. Added `msd="Number=Sing|Gender=Fem"`.

**113. Approved and updated** — [*mariage*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L320) in *après son mariage*. Added `msd="Number=Sing"`.

**114. Approved unchanged** — [*est*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L328) in *Elle est une des reines*. Current annotation is `pos="VERB"` and `msd="Tense=Pres"`.

**115. Approved and updated** — [*reines*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L331) in *une des reines*. Added `msd="Number=Plur"`.

**116. Approved and updated** — [*sainte*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L334) in *la sainte confrérie*. Added `msd="Number=Sing|Gender=Fem"`.

**117. Approved and updated** — [*confrérie*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L335) in *la sainte confrérie*. Added `msd="Number=Sing"`.

**118. Approved unchanged** — [*donne*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L337) in *la sainte confrérie qui donne*. Current annotation is `pos="VERB"` and `msd="Tense=Pres"`.

**119. Approved and updated** — [*haute*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L340) in *la haute société*. Added `msd="Number=Sing|Gender=Fem"`.

**120. Approved and updated** — [*société*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L341) in *la haute société*. Added `msd="Number=Sing"`.

**121. Approved unchanged** — [*Besançon*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L343) in *la haute société de Besançon*. Current annotation is `pos="PROPN"` with no `@msd`.

**122. Approved and updated** — [*air*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L345) in *un air sombre*. Added `msd="Number=Sing"`.

**123. Approved and updated** — [*sombre*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L346) in *un air sombre*. Added `msd="Number=Sing|Gender=Masc"`.

**124. Approved and updated** — [*façons*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L349) in *des façons prudes*. Added `msd="Number=Plur"`.

**125. Approved and updated** — [*prudes*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L350) in *des façons prudes*. Added `msd="Number=Plur|Gender=Fem"`.

**126. Approved and updated** — [*harmonie*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L352) in *en harmonie avec*. Added `msd="Number=Sing"`.

**127. Approved and updated** — [*caractère*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L355) in *avec le caractère*. Added `msd="Number=Sing"`.

**128. Approved and updated** — [*ville*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L358) in *de cette ville*. Added `msd="Number=Sing"`.

The active chapter text ends at *ville*. A [possible footnote](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L365) is inside an XML comment (lines 490–553) and remains unreviewed.

## Chapter 1 sentence and punctuation review

Review the 11 active French sentences individually. Leave the commented-out footnote aside.

Use a separate `<pc>` for each punctuation mark. Choose `@unit` by function.

- `s` marks the end of a sentence.
- `clause` separates clauses.
- `phrase` separates phrases within a clause or sentence.

Encode an ellipsis as a single `<pc>`, preserving its printed form. Use `unit="s" type="ellipsis"` when it marks the suspension or termination of a sentence.

When an opening ellipsis marks the resumption of interrupted speech, encode it as a single `<pc unit="speech" type="resumption">` inside `<said>`, preserving its printed form.

Independent verbless sentences receive their own `<s>`. Use `unit="phrase"` for commas introducing appositive noun phrases.

Classify punctuation by the unit it delimits, even when that unit contains subordinate clauses. Use the same classification for opening and closing commas around an apposition.

Treat introductory infinitival constructions expressing time, cause or other circumstances as clauses for punctuation purposes. Keep an elision apostrophe in the preceding `<w>` and encode the following word separately.

Encode space-separated parts of compound numerals as individual `<w>` elements. Keep lexical hyphens inside the word token. Treat contractions such as *au*, *aux*, *du* and *des* as single orthographic tokens.

Treat the demonstrative pronoun *celui-ci* as a single token. Preserve the hyphen in both the printed form and the lemma: `<w pos="PRON" lemma="celui-ci">celui-ci</w>`.

When a grammatical hyphen joins separate words, encode it as `<pc type="hyphen" join="both">-</pc>` between the two `<w>` elements. This applies to subject–verb inversion (*avez-vous*) and a demonstrative particle following a noun (*ce nom-là*). Keep the hyphen out of both word forms and lemmas.

When subject–verb inversion inserts a euphonic *t*, as in *cria-t-on*, encode the verb and pronoun as separate words, each hyphen as `<pc type="hyphen" join="both">-</pc>` and the intervening letter as `<c type="euphonic">t</c>`. Leave no spaces between these elements.

Keep parenthetical clauses within the enclosing `<s>`. Mark both surrounding commas with `unit="clause"`. Preserve source punctuation independently of the translation.

Use `unit="clause"` for commas delimiting reduced participial clauses and `unit="phrase"` for those delimiting supplementary prepositional phrases without a verbal predicate.

Annotate only punctuation present in the source. Do not insert punctuation tokens solely to mark syntactic boundaries.

**Sentence 1. Approved and updated** — [Un des quelques salons … de Watteville.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L3) Retained one sentence and the final full stop with `unit="s"`. Changed the comma after *Restauration* to `unit="phrase"` because it introduces a reformulation of the subject.

**Sentence 2. Approved and updated** — [Un mot sur cette dame … de Besançon.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L39) Retained one sentence and the final full stop. Set `unit="phrase"` for the comma introducing the appositive noun phrase.

**Sentence 3. Approved and updated** — [Monsieur de Watteville … fut turbulent.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L63) Set `unit="phrase"` for all three commas marking nested appositions.

**Sentence 4. Approved unchanged** — [Après avoir vécu … de Rupt.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L114) Retained `unit="clause"` after *boiserie* to mark the end of the introductory infinitival clause.

**Sentence 5. Approved unchanged** — [Mademoiselle de Rupt … du baron de Watteville.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L148) Retained one sentence, the internal hyphen in *biens-fonds* and the final full stop with `unit="s"`.

**Sentence 6. Approved unchanged** — [L’écusson du gentilhomme suisse … des de Rupt.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L178) Retained one sentence and both `unit="clause"` commas enclosing *les Watteville sont de Suisse*.

**Sentence 7. Approved and updated** — [Ce mariage … après la seconde restauration.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L208) Retained both clause-level commas around *décidé depuis 1802*. Set `unit="phrase"` after *1815*.

**Sentence 8. Approved and updated** — [Trois ans après … leurs successions liquidées.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L230) Set `unit="phrase"` after *Philomène* to mark the end of the introductory temporal phrase containing a relative clause.

**Sentence 9. Approved and updated** — [On vendit alors … la rue du Perron.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L264) Set `unit="phrase"` after *Préfecture* to introduce a more precise location.

**Sentence 10. Approved and updated** — [Madame Watteville … après son mariage.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L306) Set `unit="phrase"` for both commas enclosing *jeune fille dévote*.

**Sentence 11. Approved unchanged** — [Elle est … de cette ville.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L326) Retained one sentence and the final full stop with `unit="s"`.

## Chapter 2 sentence and punctuation review

- When a colon and dash introduce direct speech, encode them separately as `<pc unit="clause" type="speech-introduction">:</pc>` and `<pc unit="speech" type="opening">—</pc>`.
- Keep independent clauses joined by a source comma within one `<s>` and mark the comma with `unit="clause"`.
- Mark sentence-final exclamation marks and question marks with `unit="s"`.
- Use `<w>` for French words and established borrowings. Use `<foreign>` for foreign expressions used in prose and `<mentioned>` for foreign expressions discussed as words. Put `xml:lang` (e.g. `la` for Latin) and any `rend="italic"` directly on these elements. Omit nested word tokens and grammatical annotations.
- Preserve source italics by wrapping the italicised tokens in `<hi rend="italic">`. Keep punctuation outside the wrapper unless it is also italicised in the source.
- Use `unit="phrase" type="list"` for commas separating items in a non-clausal enumeration.
- Keep clauses separated by a semicolon within one sentence and mark the semicolon with `unit="clause"`.
- When a colon introduces an explanation or elaboration consisting of one or more clauses, keep the passage in one sentence and mark the colon with `unit="clause"`.
- An internal exclamation mark separating clauses takes `unit="clause"`.
- Commas alone do not warrant a `<seg>`. Mark changes of voice in dialogue according to the intervention policy above.
- Only wrap expressions enclosed in literal round parentheses in `<seg type="parenthetical">`. Encode each parenthesis as a separate `<pc unit="parenthetical">` inside the segment, with `pre="true"` for opening and `pre="false"` for closing.

**Sentence 1. Approved and updated** — [Monsieur le baron … cette roche.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L434) Retained one sentence and changed the commas after the first *Watteville*, *sec* and *esprit* to `unit="phrase"`.

**Sentence 2. Approved and updated** — [Rupt vient évidemment de *rupes*.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L53) Retained four French word tokens, the Latin citation *rupes* and the sentence-final full stop.

**Sentence 3. Approved unchanged** — [Les savants observateurs … des de Rupt.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L64) Retained the sentence boundary, word tokens and final full stop. The translation names Rosalie where the French has Philomène.

**Sentence 4. Approved unchanged** — [Monsieur de Watteville … il tournait !](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L99) Retained one sentence, the clause-level comma and the sentence-final exclamation mark.

**Sentence 5. Approved and updated** — [Comme complément … des collections.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L121) Set `unit="phrase"` for the comma after *existence*.

**Sentence 6. Approved and updated** — [Pour les médecins … les petites choses.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L141) Set `unit="phrase"` after *folie* and retained `unit="clause"` after *mentale*.

**Sentence 7. Approved and updated** — [Le baron de Watteville … de Besançon.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L180) Set `unit="phrase" type="list"` after *coquillages*. The English translation omits *les insectes*.

**Sentence 8. Approved and updated** — [Quelques contradicteurs … la bonne chère.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L205) Retained one sentence. Marked the exclamation after *âme* as clause-level. Both comma-delimited phrases use `unit="phrase" type="parenthetical"` without a segment wrapper. Separated the colon and opening dash before direct speech.

## Chapter 2 word review

Check `@pos`, `@lemma` and `@msd` for common nouns, proper nouns, verbs and adjectives in document order. Skip function words. The heading has no `<w>` tokens.

**1. Approved and updated** — [*Monsieur*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L436) in *Monsieur le baron de Watteville*. Added `msd="Number=Sing"`.

**2. Approved and updated** — [*baron*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L438) in *Monsieur le baron de Watteville*. Added `msd="Number=Sing"`.

**3. Approved unchanged** — [*Watteville*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L440) in *Monsieur le baron de Watteville*. Current annotation is `pos="PROPN"`, `lemma="Watteville"` with no `@msd`.

**4. Approved and updated** — [*homme*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L442) in *homme sec, maigre et sans esprit*. Added `msd="Number=Sing"`.

**5. Approved and updated** — [*sec*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L443) in *homme sec, maigre et sans esprit*. Added `msd="Number=Sing|Gender=Masc"`.

**6. Approved and updated** — [*maigre*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L445) in *homme sec, maigre et sans esprit*. Added `msd="Number=Sing|Gender=Masc"`.

**7. Approved and updated** — [*esprit*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L448) in *sans esprit*. Added `msd="Number=Sing"`.

**8. Approved unchanged** — [*paraissait*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L450) in *paraissait usé*. Current annotation is `pos="VERB"`, `lemma="paraître"` and `msd="Tense=Imp"`.

**9. Approved and updated** — [*usé*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L451) in *paraissait usé*. Set `pos="ADJ"`, `lemma="usé"` and `msd="Number=Sing|Gender=Masc"`.

**10. Approved unchanged** — [*pût*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L456) in *sans qu’on pût savoir*. Current annotation is `pos="VERB"`, `lemma="pouvoir"` and `msd="Tense=Imp|Mood=Sub"`.

**11. Approved and updated** — [*savoir*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L457) in *sans qu’on pût savoir à quoi*. Added `msd="VerbForm=Inf"`.

**12. Approved unchanged** — [*jouissait*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L463) in *car il jouissait d’une ignorance crasse*. Current annotation is `pos="VERB"`, `lemma="jouir"` and `msd="Tense=Imp"`.

**13. Approved and updated** — [*ignorance*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L466) in *d’une ignorance crasse*. Added `msd="Number=Sing"`.

**14. Approved and updated** — [*crasse*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L467) in *une ignorance crasse*. Retained the [dictionary headword *crasse*](https://www.dictionnaire-academie.fr/article/A9C4820) and added `msd="Number=Sing|Gender=Fem"`.

**15. Approved and updated** — [*femme*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L5) in *comme sa femme était*. Added `msd="Number=Sing"`.

**16. Approved unchanged** — [*était*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L6) in *sa femme était d’un blond ardent*. Current annotation is `pos="VERB"`, `lemma="être"` and `msd="Tense=Imp"`.

**17. Approved and updated** — [*blond*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L9) in *d’un blond ardent*. Set `pos="NOUN"` and `msd="Number=Sing"` with lemma `blond`.

**18. Approved and updated** — [*ardent*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L10) in *d’un blond ardent*. Set `pos="ADJ"` and `msd="Number=Sing|Gender=Masc"` with lemma `ardent`.

**19. Approved and updated** — [*nature*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L14) in *d’une nature sèche*. Added `msd="Number=Sing"`.

**20. Approved and updated** — [*sèche*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L15) in *d’une nature sèche*. Set `lemma="sec"` and `msd="Number=Sing|Gender=Fem"`.

**21. Approved and updated** — [*devenue*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L16) in *une nature sèche devenue proverbiale*. Added `msd="VerbForm=Part|Tense=Past|Number=Sing|Gender=Fem"` in agreement with *nature*.

**22. Approved and updated** — [*proverbiale*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L17) in *une nature sèche devenue proverbiale*. Added `msd="Number=Sing|Gender=Fem"`.

**23. Approved and updated** — [*dit*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L21) in *on dit encore*. Changed from `Tense=Past` to `Tense=Pres` for the narrator’s comment on current usage.

**24. Approved and updated** — [*pointue*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L23) in *pointue comme madame Watteville*. Added `msd="Number=Sing|Gender=Fem"`.

**25. Approved and updated** — [*madame*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L25) in *comme madame Watteville*. Added `msd="Number=Sing"`.

**26. Approved and updated** — [*Watteville*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L26) in *madame Watteville*. Set the lemma to `Watteville`.

**27. Approved and updated** — [*plaisants*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L31) in *quelques plaisants de la magistrature*. Added `msd="Number=Plur"`.

**28. Approved and updated** — [*magistrature*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L34) in *quelques plaisants de la magistrature*. Added `msd="Number=Sing"`.

**29. Approved unchanged** — [*prétendaient*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L35) in *quelques plaisants de la magistrature prétendaient*. Current annotation is `pos="VERB"`, `lemma="prétendre"` and `msd="Tense=Imp"`.

**30. Approved and updated** — [*baron*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L38) in *que le baron s’était usé*. Added `msd="Number=Sing"`.

**31. Approved unchanged** — [*était*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L40) in *le baron s’était usé*. Current annotation is `pos="VERB"`, `lemma="être"` and `msd="Tense=Imp"`.

**32. Approved and updated** — [*usé*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L41) in *le baron s’était usé*. Added `msd="VerbForm=Part|Tense=Past|Number=Sing|Gender=Masc"` in agreement with *le baron*.

**33. Approved and updated** — [*roche*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L44) in *contre cette roche*. Added `msd="Number=Sing"`.

**34. Approved and updated** — [*Rupt*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L55) in *Rupt vient évidemment de rupes*. Set `pos="PROPN"` and `lemma="Rupt"` with no `@msd`.

**35. Approved unchanged** — [*vient*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L56) in *Rupt vient évidemment de rupes*. Current annotation is `pos="VERB"`, `lemma="venir"` and `msd="Tense=Pres"`.

**36. Approved and updated** — [*rupes*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L59) is a Latin citation encoded as `<mentioned xml:lang="la" rend="italic">rupes</mentioned>`.

**37. Approved and updated** — [*savants*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L67) in *Les savants observateurs*. Added `msd="Number=Plur|Gender=Masc"`.

**38. Approved and updated** — [*observateurs*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L68) in *Les savants observateurs*. Added `msd="Number=Plur"`.

**39. Approved and updated** — [*nature*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L71) in *la nature sociale*. Added `msd="Number=Sing"`.

**40. Approved and updated** — [*sociale*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L72) in *la nature sociale*. Added `msd="Number=Sing|Gender=Fem"`.

**41. Approved unchanged** — [*manqueront*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L74) in *ne manqueront pas de remarquer*. Current annotation is `pos="VERB"`, `lemma="manquer"` and `msd="Tense=Fut"`.

**42. Approved and updated** — [*remarquer*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L77) in *ne manqueront pas de remarquer*. Added `msd="VerbForm=Inf"`.

**43. Approved unchanged** — [*Philomène*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L79) in *que Philomène fut*. Current annotation is `pos="PROPN"`, `lemma="Philomène"` with no `@msd`.

**44. Approved unchanged** — [*fut*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L80) in *Philomène fut l’unique fruit*. Current annotation is `pos="VERB"`, `lemma="être"` and `msd="Tense=Past"`.

**45. Approved and updated** — [*unique*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L82) in *l’unique fruit*. Added `msd="Number=Sing|Gender=Masc"`.

**46. Approved and updated** — [*fruit*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L83) in *l’unique fruit du mariage*. Added `msd="Number=Sing"`.

**47. Approved and updated** — [*mariage*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L85) in *l’unique fruit du mariage*. Added `msd="Number=Sing"`.

**48. Approved unchanged** — [*Watteville*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L87) in *du mariage des Watteville*. Keep `pos="PROPN"`, `lemma="Watteville"` and omit inferred number.

**49. Approved and updated** — [*Rupt*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L91) in *des de Rupt*. Set `pos="PROPN"` and `lemma="Rupt"` with no `@msd`.

### Words 50 onwards

| No. | Word | POS | Lemma | Morphology | Review |
|---|---|---|---|---|---|
| 50 | [*Monsieur*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L101) | NOUN | monsieur | Number=Sing | Updated |
| 51 | [*Watteville*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L103) | PROPN | Watteville | — | Updated |
| 52 | [*passait*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L104) | VERB | passer | Tense=Imp | Unchanged |
| 53 | [*vie*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L106) | NOUN | vie | Number=Sing | Updated |
| 54 | [*riche*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L109) | ADJ | riche | Number=Sing&#124;Gender=Masc | Updated |
| 55 | [*atelier*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L110) | NOUN | atelier | Number=Sing | Updated |
| 56 | [*tourneur*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L112) | NOUN | tourneur | Number=Sing | Updated |
| 57 | [*tournait*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L115) | VERB | tourner | Tense=Imp | Unchanged |
| 58 | [*complément*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L124) | NOUN | complément | Number=Sing | Updated |
| 59 | [*existence*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L127) | NOUN | existence | Number=Sing | Updated |
| 60 | [*était*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L131) | VERB | être | Tense=Imp | Unchanged |
| 61 | [*donné*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L132) | VERB | donner | VerbForm=Part&#124;Tense=Past | Updated |
| 62 | [*fantaisie*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L134) | NOUN | fantaisie | Number=Sing | Updated |
| 63 | [*collections*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L136) | NOUN | collection | Number=Plur | Updated |
| 64 | [*médecins*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L145) | NOUN | médecin | Number=Plur | Updated |
| 65 | [*philosophes*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L146) | ADJ | philosophe | Number=Plur&#124;Gender=Masc | Updated |
| 66 | [*adonnés*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L147) | VERB | adonner | VerbForm=Part&#124;Tense=Past&#124;Number=Plur&#124;Gender=Masc | Updated |
| 67 | [*étude*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L150) | NOUN | étude | Number=Sing | Updated |
| 68 | [*folie*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L153) | NOUN | folie | Number=Sing | Updated |
| 69 | [*tendance*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L156) | NOUN | tendance | Number=Sing | Updated |
| 70 | [*collectionner*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L158) | VERB | collectionner | VerbForm=Inf | Updated |
| 71 | [*est*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L159) | VERB | être | Tense=Pres | Unchanged |
| 72 | [*premier*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L161) | ADJ | premier | Number=Sing&#124;Gender=Masc | Updated |
| 73 | [*degré*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L162) | NOUN | degré | Number=Sing | Updated |
| 74 | [*aliénation*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L164) | NOUN | aliénation | Number=Sing | Updated |
| 75 | [*mentale*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L165) | ADJ | mental | Number=Sing&#124;Gender=Fem | Updated |
| 76 | [*porte*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L170) | VERB | porter | Tense=Pres | Unchanged |
| 77 | [*petites*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L173) | ADJ | petit | Number=Plur&#124;Gender=Fem | Updated |
| 78 | [*choses*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L174) | NOUN | chose | Number=Plur | Updated |
| 79 | [*baron*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L183) | NOUN | baron | Number=Sing | Updated |
| 80 | [*Watteville*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L185) | PROPN | Watteville | — | Unchanged |
| 81 | [*amassait*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L186) | VERB | amasser | Tense=Imp | Unchanged |
| 82 | [*coquillages*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L188) | NOUN | coquillage | Number=Plur | Updated |
| 83 | [*insectes*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L191) | NOUN | insecte | Number=Plur | Updated |
| 84 | [*fragments*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L194) | NOUN | fragment | Number=Plur | Updated |
| 85 | [*géologiques*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L195) | ADJ | géologique | Number=Plur&#124;Gender=Masc | Updated |
| 86 | [*territoire*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L197) | NOUN | territoire | Number=Sing | Updated |
| 87 | [*Besançon*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L199) | PROPN | Besançon | — | Unchanged |
| 88 | [*contradicteurs*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L208) | NOUN | contradicteur | Number=Plur | Updated |
| 89 | [*femmes*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L211) | NOUN | femme | Number=Plur | Updated |
| 90 | [*disaient*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L214) | VERB | dire | Tense=Imp | Unchanged |
| 91 | [*monsieur*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L216) | NOUN | monsieur | Number=Sing | Updated |
| 92 | [*Watteville*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L218) | PROPN | Watteville | — | Unchanged |
| 93 | [*a*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L223) | VERB | avoir | Tense=Pres | Unchanged |
| 94 | [*belle*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L225) | ADJ | beau | Number=Sing&#124;Gender=Fem | Updated |
| 95 | [*âme*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L226) | NOUN | âme | Number=Sing | Updated |
| 96 | [*a*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L229) | VERB | avoir | Tense=Pres | Unchanged |
| 97 | [*vu*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L230) | VERB | voir | VerbForm=Part&#124;Tense=Past | Updated |
| 98 | [*début*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L234) | NOUN | début | Number=Sing | Updated |
| 99 | [*mariage*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L237) | NOUN | mariage | Number=Sing | Updated |
| 100 | [*emporterait*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L243) | VERB | emporter | Mood=Cnd | Unchanged |
| 101 | [*femme*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L247) | NOUN | femme | Number=Sing | Updated |
| 102 | [*est*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L251) | VERB | être | Tense=Pres | Unchanged |
| 103 | [*jeté*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L253) | VERB | jeter | VerbForm=Part&#124;Tense=Past&#124;Number=Sing&#124;Gender=Masc | Updated |
| 104 | [*occupation*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L256) | NOUN | occupation | Number=Sing | Updated |
| 105 | [*mécanique*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L257) | ADJ | mécanique | Number=Sing&#124;Gender=Fem | Updated |
| 106 | [*bonne*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L261) | ADJ | bon | Number=Sing&#124;Gender=Fem | Updated |
| 107 | [*chère*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L262) | NOUN | chère | Number=Sing | Updated |

### Chapter 2 review notes

- In *médecins philosophes adonnés à l’étude*, read *adonnés* as a verbal past participle of *adonner* agreeing with *médecins* (masculine plural).
- In *il s’était donné la fantaisie*, the reflexive pronoun is indirect and the direct object follows. In *il a vu … qu’il …*, the complement also follows. Neither participle takes agreement features.
- In *il s’est alors jeté*, the reflexive pronoun is direct. The participle takes masculine singular agreement.
- In *médecins philosophes*, the translation “Philosophical doctors” supports reading *philosophes* as an adjective modifying *médecins*.
- In *la bonne chère*, *chère* is the noun meaning food or fare. *Bonne* agrees with it.

## Chapter 1 review of references to people

Review the French narrative one expression at a time. Exclude chapter headings. Mark individuals, including those mentioned inside group descriptions or appositions. Skip groups and appositional descriptions themselves. Exclude predicative noun phrases that attribute a property, status or role to an already identified individual.

### Allocating a character identifier

Search all registers by name, alternate name and slug before creating a character. Reuse the same URI across works and translations when the fictional individual is the same. The register language only determines where the record is stored.

Run `npm run character:add -- --name "Albert Savarus"` for a new character. The command defaults to the French register. Use `--lang de` to store a German record and `--slug albert-savarus-balzac` to disambiguate a name. The command prints the new URI. Add the appropriate work, first appearance and other evidence to the generated record.

Commit the updated register and `scripts/character-counter.json` together. Never renumber, recycle IDs or lower the counter. Coordinate allocations across separate checkouts. Preserve the descriptive `slug` as a searchable alias. Use only the canonical URI in TEI and JSON-LD relationships.

### Names and referring expressions

In the Chapter 1 trial, wrap each personal name in `<persName>`, including single words. Use the same stable `m` ID sequence as other spans. Keep all lexical annotations on the words. The Names index includes every such span. The referring expression index includes a name only when it has a canonical character `@ref`.

In *une fille qui fut nommée Philomène*, *une fille* refers to c4. The name being given is non-referential, so use `<persName xml:id="m21"><w xml:id="w174" pos="PROPN" lemma="Philomène">Philomène</w></persName>`. Reserve an absent `@ref` for this use. Defer unresolved identities for review. Treat titles used as designations such as *l’archevêque de Besançon* as names. Keep incidental descriptions, kinship phrases and pronouns outside Names.

### Other referring expressions

Use the smallest element that represents the complete expression. For one word, put the link directly on its existing `<w>`. For multiple words, put it on a single `<rs type="person">` around the span. Preserve grammatical attributes and lexical `@ana` links on the words.

- For direct identification use the canonical `@id` from the [register](public/fr/bibliography/characters.jsonld) as `@ref`.
- Use `@corresp` for an anaphoric expression with a known textual antecedent. Point to the antecedent’s `xml:id` in the same chapter with a local fragment such as `#m1` or `#w18`. Choose the antecedent the expression depends on, even when another person is mentioned closer to it. A chain must end at a direct reference. Use only one of these attributes per expression.
- For a multiword anaphor, place `@corresp` on the complete `<rs>`. In *cette dame*, the demonstrative retrieves *madame la baronne de Watteville* in the preceding sentence. Encode `<rs xml:id="m4" type="person" corresp="#m3">` around `w31` and `w32`. Leave both words’ lexical annotations intact. Sharing a character alone does not establish anaphoric dependence.
- A single word outside a name keeps its occurrence URI, including when listed among a character’s mentions. Do not allocate a separate mention ID. The index records the immediate antecedent and resolves the character for navigation, highlighting and counts.
- In the browser’s Table and Graph views, display **Refers to** only for an explicit `@ref`. On the character, show **Is referred to by** only for these explicit references. For `@corresp`, display **Has antecedent** and omit the inferred character link and raw Reference field. On the target, show **Is antecedent of** for each immediate source of a `@corresp` pointer. Both views use the same graph edge directed towards the antecedent. Character mention lists include both direct and indirect references. For example, `w6` and `w18` link to `m1`, and all three count as mentions of `c1`.

- In Names mode, select an underlined name by clicking or pressing Enter or Space. The panel shows the name and its words. Referential names also have a “Refers to” link. Open it to highlight all names linked to that character in the chapter. The icon marks each character’s first linked name. Press Escape to close the panel.


- Include honorifics, determiners, titles, modifiers and identifying complements, as in *madame la baronne de Watteville* and *l’héritière de la célèbre famille de Rupt*. Keep contracted tokens intact, as in *du baron de Watteville*.
- Keep punctuation and appositions outside the preceding span. When an apposition itself identifies the same individual, mark it separately and point `@corresp` to the expression it immediately restates. Assess each case individually. In *Monsieur de Watteville, petit-neveu du fameux Watteville*, mark *Monsieur de Watteville* and *du fameux Watteville* separately.
- Mark an indefinite description only when it introduces a specific individual. In *une fille qui fut nommée Philomène*, mark *une fille* alone. The naming clause supplies the name.
- Include the possessive determiner in *son grand-oncle* and link the whole phrase to the great-uncle. Do not separately mark the possessor.
- Link personal pronouns with identifiable individual antecedents. Skip relative pronouns.
- Give every reflexive pronoun a `@corresp` on its `<w>`, including elided forms and reflexives integral to lexicalised pronominal verbs. Point to the expression identifying its subject, even when the subject follows the verb. In *se produisait l’archevêque de Besançon*, `w6` points forward to `m1`. Preserve the pronominal sense on the verb.
- Nest independently referring expressions when one contains another. In *la fille de la baronne de Watteville*, the outer `<rs>` identifies the daughter and the inner `<rs>` encloses *la baronne de Watteville*.
- Defer crossing or discontinuous references for individual review. Do not force them into nested spans or duplicate tokens.

```xml
<w xml:id="w6" pos="PRON" lemma="se" msd="Person=3|PronType=Prs|Reflex=Yes" corresp="#m1">se</w>
<w xml:id="w7" pos="VERB" lemma="produire" msd="Tense=Imp" ana="/id/sense/fr/verb/produire/s1">produisait</w>
<persName xml:id="m1" ref="/id/character/c1">
  <w pos="DET" lemma="le">l'</w>
  <w pos="NOUN" lemma="archevêque" msd="Number=Sing" ana="/id/sense/fr/noun/archevêque/s1">archevêque</w>
  <w pos="ADP" lemma="de">de</w>
  <w pos="PROPN" lemma="Besançon">Besançon</w>
</persName>
<!-- Later in the same sentence -->
<w xml:id="w18" pos="PRON" lemma="il" corresp="#m1">il</w>
```

The other pronouns already reviewed are `w95 → m5` (the baron), `w234 → m16` (the baronne) and `w287 → m18` (the baron). Former mention URLs for `m2`, `m8`, `m17` and `m19` resolve to their respective occurrences.

### Register and review decisions

- For titled fictional characters, use the fullest conventional form of address attested in the text as the default `name`. Examples include *Monsieur le baron de Watteville* and *Madame la baronne de Watteville*.
- Reuse the same key across changes of name, title or marital status. Record alternative names in the `alternateName` array in `characters.jsonld`.
- Assign a stable key even if the personal name is unknown. Keep conjectural historical identifications separate from the key.
- Give a fictional character and a corresponding historical individual separate, stable person keys. Use the narrative designation for the character. Point each textual mention of the character to the fictional entry, even if the historical counterpart is known. Record biographical dates on the historical entry alone. Assign each entry its own occupational categories.

#### Historical and fictional counterparts

- Use the `correspondence` category in the [relationship ontology](public/thesaurus/relationships.json). Read the predicate from the entry to its target. The fictional archbishop **is the fictional counterpart of** Rohan-Chabot.
- Use `denfert:historicalCounterpart` on the character. Each entry names a historical Wikidata ID in `denfert:person.@id` and records `denfert:certainty` and optionally `denfert:note`. See [the example](public/prosopography/README.md#linking-a-character-to-a-biography).
- The reader generates the historical inverse in memory, preserving certainty and notes.
- For *Le fameux Watteville*, link `c5` to `jean-de-watteville` with probable certainty. Keep the chronological difficulty in the correspondence note and the narrative kinship in the family category.

#### Family relationships

- Record kinship and marriage between person entities in [the register](public/fr/bibliography/characters.jsonld). Use the fictional characters for relationships stated in the novel. Do not transfer kinship to historical counterparts. Keep `@ref` for mentions of people and `@ana` for lexical senses.
- Use `children` and `spouse` arrays of character IDs. For example, the baron has `"children": ["/id/character/c4"]`. Record each relationship in one direction only.
- For more distant kinship, use a `relatedTo` role naming the target’s relationship to the source. For example, the baron links to `/id/character/c5` with `roleName` set to `great-uncle`.
- Each family relationship type defines a label, category, inverse and display labels for the relative. An inverse may depend on the target’s gender. For example, `greatNephewOf` generates `greatUncleOf` on the male target. In the character register, `parentOf` points to a child and `childOf` points to a parent.
- Run `npm run lexicon:sync` to validate the forward relationships. The reader generates direct inverses without inferring additional kinship.

#### Reviewed person mentions

**1. Approved and updated** — [*l’archevêque de Besançon*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L12) links to `c1`. This is the fictional character in *Albert Savarus*. Louis-François-Auguste de Rohan-Chabot (`rohan-chabot`) is a probable historical counterpart given the [succession dates](https://catholic-hierarchy.org/diocese/dbesa.html) and the later references to the [late archbishop](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/11-entre-mere-et-fille.xml#L55) and [Philomène’s confirmation](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/14-l-etincelle-sur-la-poudre.xml#L104).

**2. Approved and updated** — [*il*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L23) in *et celui qu’il affectionnait* reuses `c1`.

**3. Approved and updated** — [*madame la baronne de Watteville*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L28) links to `c2`.

**4. Approved and updated** — [*cette dame*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L49) points to `m3` through `corresp="#m3"` and resolves to `c2`. Corrected *cette* to `DET`.

**5. Annotated** — [*le personnage féminin le plus considérable peut-être de Besançon*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L54) is a definite description in apposition to *cette dame*. The separate expression `m20` spans `w33` through `w41` and points to `m4`, which in turn points to `m3`. The comma and full stop remain outside the span.

**6. Approved and updated** — [*Monsieur de Watteville*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L67) links to `c3`.

**7. Skipped** — [*petit-neveu du fameux Watteville*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L71) is an apposition.

**8. Approved and updated** — [*du fameux Watteville*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L72) links to the fictional `c5`. The correspondence with the historical `jean-de-watteville` is probable despite the chronological difficulty with the stated kinship. See [Jean Gérard Joseph de Watteville](https://hls-dhs-dss.ch/fr/articles/045774/2013-05-16/).

**9. Skipped** — [*le plus heureux et le plus illustre des meurtriers et des renégats*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L76) is an apposition.

**10. Skipped** — [*dont*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L88) is a relative pronoun.

**11. Approved and updated** — [*son grand-oncle*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L104) reuses `c5`.

**12. Approved and updated** — [*il*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L134) in *il avait épousé* reuses `c3`.

**13. Approved and updated** — [*l’héritière de la célèbre famille de Rupt*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L137) reuses `c2`. The family receives no separate annotation because the review covers individuals only.

**14. Approved and updated** — [*Mademoiselle de Rupt*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L152) reuses `c2`. Her maiden name is recorded in `characters.jsonld`.

**15. Approved and updated** — [*du baron de Watteville*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L173) reuses `c3`. *Baron de Watteville* is recorded in `alternateName`.

**16. Approved and updated** — [*du gentilhomme suisse*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L186) reuses `c3`.

**17. Approved and updated** — [*une fille*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L242) introduces `c4`.

**18. Name only** — [*Philomène*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L247) in *qui fut nommée Philomène*. Leave this occurrence without `@ref`.

**19. Approved and updated** — [*madame de Watteville*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L254) reuses `c2`. The grandparents are a group, so only the embedded name is marked. Added *Madame de Watteville* to `alternateName`.

**20. Approved and updated** — [*monsieur de Watteville*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L276) in *la maison de monsieur de Watteville*. Linked the full name to `c3`.

**21. Approved and updated** — [*Madame Watteville*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L312). Linked the full name to `c2` and added *Madame Watteville* to `alternateName`.

**22. Approved and updated** — [*Elle*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L332) in *Elle est une des reines* refers to `c2`.

**23. Skipped** — [*une des reines de la sainte confrérie*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L334). This predicate describes the baroness’s social role.

## Chapter 2 review of references to people

**1. Approved and updated** — [*Monsieur le baron de Watteville*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L440). Linked the full name to `c3` and used the full title as the default name. *Monsieur de Watteville* is recorded in `alternateName`.

**2. Approved and updated** — [*il*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml#L466) in *car il jouissait* refers to `c3`.

**3. Pending** — [*sa femme*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L8). Proposed link on the full expression to `c2`.

## Chapter 3 sentence and punctuation review

**Sentence 1. Approved and updated** — [L’hôtel de Rupt … confondues en 1815.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/02-le-baron.xml#L277) Retained one sentence and both clause-level commas. Encoded *1815* as a cardinal numeral and separated the final full stop with `unit="s"`.

**Sentence 2. Approved unchanged** — [Il y brillait … de mode.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L2) Retained one sentence, all 13 word tokens and the final full stop with `unit="s"`.

**Sentence 3. Approved and updated** — [Les lustres … les vieux domestiques.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L18) Set `unit="phrase" type="list"` on the four commas separating items and `unit="phrase"` alone on the comma before the resumptive pronoun *tout*.

**Sentence 4. Approved and updated** — [Quoique servie … la chère y était exquise.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L62) Set `unit="phrase"` after *famille* and retained `unit="clause"` after *Saxe* to close the introductory concessive clause.

**Sentence 5. Approved unchanged** — [Les vins choisis … célébrité départementale.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L95) Retained one sentence and both pairs of clause-level commas around the relative clause and the infinitival clause of purpose within it.

**Sentence 6. Approved unchanged** — [La fortune de madame … aucun héritage.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L137) Retained one sentence, the clause-level comma before *car*, both clause-level commas around the relative clause and separate tokens for *dix mille*.

**Sentence 7. Approved unchanged** — [Il est inutile … la table.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L181) Retained one sentence, the internal hyphen in *très-intime* and the final full stop with `unit="s"`.

**Sentence 8. Approved and updated** — [Dans un dîner … qu’on annonça.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L229) Set `unit="phrase"` after *croisées* to mark the end of the temporal phrase containing the relative clause introduced by *où*.

**Sentence 9 (paragraph 3). Approved and updated** — [Eh bien ! le procès ? lui cria-t-on.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L308) Set `unit="clause"` on the internal exclamation mark after *bien*. Retained `unit="s"` on both the question mark ending the utterance and the full stop after the reporting clause. Corrected the lemma of *cria* to *crier* and separated both hyphens and the euphonic *t* from the word tokens.

**Sentence 10 (paragraph 4). Approved and updated** — [Gagné ! répondit le vicaire-général.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L330) Encoded the exclamation mark as `<pc unit="s">!</pc>` and retained the reporting clause in the same sentence.

**Sentence 11 (paragraph 4). Approved and updated** — [L’arrêt de la Cour … vous savez pourquoi...](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L343) Retained both clause-level commas and encoded the suspension as `<pc unit="s" type="ellipsis">...</pc>`.

**Sentence 12 (paragraph 5). Approved and updated** — [Ceci était une allusion … depuis 1830.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L366) Encoded *1830* as a cardinal numeral, separated the final full stop with `unit="s"` and marked the note as an English translation.

**Sentence 13 (paragraph 5). Approved unchanged** — [Les légitimistes … leur démission.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L385) Retained the sentence boundary, word tokens and final full stop with `unit="s"`.

**Sentence 14 (paragraph 6). Approved and updated** — [L’arrêt vient … de première instance.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L403) Marked the opening ellipsis inside `<said>` as the resumption of the speech interrupted after paragraph 4. Retained the clause-level comma after *points* and the final full stop.

**Sentence 15 (paragraph 7). Approved unchanged** — [Tout le monde vous croyait perdus.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L437) Retained one sentence, the opening dash before `<s>` and the final full stop inside `<said>`.

**Sentence 16 (paragraph 8). Approved unchanged** — [Et nous l’étions sans moi.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L454) Retained one sentence, the opening dash before `<s>` and the final full stop inside `<said>`.

**Sentence 17 (paragraph 8). Approved and updated** — [J’ai dit … un homme extraordinaire...](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L466) Set `unit="phrase"` on the commas enclosing *au moment de la bataille* and introducing *un homme extraordinaire*. Encoded the final ellipsis as `<pc unit="s" type="ellipsis">...</pc>`.

**Sentence 18 (paragraph 9). Approved and updated** — [A Besançon ? dit naïvement monsieur de Watteville.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L518) Encoded the question mark inside `<said>` as `<pc unit="s">?</pc>` and retained the reporting clause in the same sentence.

**Sentence 19 (paragraph 10). Approved unchanged** — [A Besançon, répondit l’abbé de Grancey.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L539) Retained the clause-level comma inside `<said>` and the final full stop after the reporting clause.

**Sentence 20 (paragraph 11). Approved and updated** — [Ah ! oui, Savaron … nommé de Soulas.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L560) Encoded the exclamation mark after *Ah* as `<pc unit="clause">!</pc>` and set `unit="phrase"` on the comma after *oui*. Retained the clause-level comma before the reporting clause.

**Sentence 21 (paragraph 12). Approved and updated** — [Il a passé … depuis vingt jours.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L594) Set `unit="phrase" type="list"` on the comma separating *les liasses* and *les dossiers*.

**Sentence 22 (paragraph 12). Approved and updated** — [Enfin, monsieur Savaron … à Paris.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L652) Set `unit="phrase"` on the comma after the introductory adverb *Enfin*.

**Sentence 23 (paragraph 12). Approved and updated** — [Ce jeune homme … au dire des Conseillers.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L678) Set `unit="phrase"` on the comma introducing the supplementary prepositional phrase *au dire des Conseillers*.

**Sentence 24 (paragraph 12). Approved and updated** — [Ainsi, le Chapitre … notre hôtel de ville.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L695) Set `unit="phrase"` on the comma after *Ainsi* and encoded the explanatory colon after *vainqueur* as `<pc unit="clause">:</pc>`.

**Sentence 25 (paragraph 12). Approved and updated** — [Nos adversaires … les archevêchés...](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L736) Encoded both guillemets and the final ellipsis as punctuation. Kept the quotation in one nested `<said>` and marked *a dit notre avocat* as a reporting intervention attributed to the outer voice.

**Sentence 26 (paragraph 12). Approved unchanged** — [Le président … faire faire silence.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L772) Retained both occurrences of *faire* as separate tokens and the final full stop inside `<said>`.

**Sentence 27 (paragraph 12). Approved unchanged** — [Tous les Bisontins ont applaudi.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L788) Retained one sentence, all five word tokens and the final full stop inside `<said>`.

**Sentence 28 (paragraph 12). Approved unchanged** — [Ainsi la propriété … de Besançon.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L799) Preserved the source’s omission of a comma after *Ainsi* and retained the final full stop inside `<said>`.

**Sentence 29 (paragraph 12). Approved unchanged** — [Monsieur Savaron … au sortir du palais.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L823) Retained one sentence, the unpunctuated *d’ailleurs* and the final full stop inside `<said>`.

**Sentence 30 (paragraph 12). Approved and updated** — [En acceptant … sur son triomphe.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L846) Combined *celui-ci* into one pronoun. Encoded the introductory colon, both guillemets and the exclamation mark as punctuation. Nested the quoted words and exclamation mark in an inner `<said>`, leaving the guillemets in the outer speech.

**Sentence 31 (paragraph 13). Approved and updated** — [Où donc avez-vous … de Watteville.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L885) Separated the inversion hyphen in *avez-vous* and marked the question mark inside `<said>` with `unit="s"`.

**Sentence 32 (paragraph 13). Approved and updated** — [Je n’ai jamais … ce nom-là.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L904) Encoded the hyphen between *nom* and *là* as a separate punctuation token with `join="both"`.

**Sentence 33 (paragraph 14). Approved unchanged** — [Mais vous pouvez … le vicaire-général.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L923) Retained the lexical hyphen in *vicaire-général* and the clause-level comma before the reporting clause.

**Sentence 34 (paragraph 14). Approved unchanged** — [Monsieur Savaron … avec le vôtre.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L943) Retained both independent clauses in one sentence and the clause-level comma after *Perron*.

**Sentence 35 (paragraph 15). Approved unchanged** — [Il n’est pas de la Comté … monsieur de Watteville.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L972) Retained the clause-level comma inside `<said>` and the final full stop after the reporting clause.

**Sentence 36 (paragraph 16). Approved unchanged** — [Il est si peu … madame de Chavoncourt.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L997) Retained both clause-level commas, one introducing the clause of consequence and the other preceding the reporting clause.

**Sentence 37 (paragraph 17). Approved and updated** — [Mais qu’est-il ? … salle à manger.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L1032) Separated *est-il* into the present tense of *être*, an inversion hyphen and the pronoun *il*. Encoded the question mark inside `<said>` with `unit="s"`.

**Sentence 38 (paragraph 17). Approved and updated** — [S’il est étranger … à Besançon ?](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L1064) Applied the same tokenisation to *est-il* and marked the final question mark with `unit="s"`. Retained the clause-level comma after *étranger*.

**Sentence 39 (paragraph 17). Approved unchanged** — [C’est une idée … pour un avocat.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L1084) Retained one sentence, the elision in *C’est* and the final full stop inside `<said>`.

**Sentence 40 (paragraph 18). Approved and updated** — [Bien singulière ! … de cette histoire.](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L1104) Encoded the exclamation mark inside `<said>` as `<pc unit="s">!</pc>` and retained the reporting clause in the same sentence.

## Chapter 3 POS and lemma review

**Paragraphs 1–2. Approved and updated** — Corrected 17 tokens in sentences 1–8. Restored proper-name capitalisation and tagged *Rupt* as a proper noun. Corrected *cristaux*, *les lampasses*, the article before *tapis*, *vieux domestiques*, *environ*, *aucun*, *quelle noce* and *mois*. Preserved the printed form *lampasses* with the noun lemma `lampas`.

**Approved and updated** — Treat [*très-intime*](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L191) as a single compound adjective. Preserve the full hyphenated lemma `très-intime` and record feminine singular agreement with *liaison*.

**Pending** — Retained the existing `CCONJ` convention for *Quoique* and *que* pending a project-wide decision.

**Paragraph 2. Approved unchanged on recheck** — [Sentence 8](public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/03-l-histoire-commence.xml#L229) retains all 57 POS and lemma annotations following the corrections above.

## Chapter 3 morphology review

**Paragraphs 1–2. Nouns and adjectives approved** — Added number to 61 common nouns (43 singular and 18 plural) and number and gender to 15 adjectives. Retained the existing feminine singular agreement on *très-intime*.

**Paragraphs 1–2. Verbs approved** — Added morphology to nine past participles, four infinitives, *sais* and *valant*. In *s’était fait son propre sommelier*, *fait* agrees with the preceding direct object *s’* (masculine singular). The present participle *valant* is invariable.

## Persistent word and expression identifiers

Every catalogued TEI `w`, `rs` and `persName` gets a corpus-wide `xml:id`. For example,
`/id/occurrence/w9` identifies *archevêque* and `/id/expression/m1` identifies
*l'archevêque de Besançon*. Append `?view=read` to focus the passage in the reader.
The numeric suffix is an allocated identifier, independent of position.

Both `<rs>` and `<persName>` use `/id/expression/m…`. The Expressions catalogue includes both, and the Names catalogue selects only `<persName>`. The Name class describes the name as it occurs in the text. A Mention is a role of a word or expression with an explicit reference or a resolved antecedent. It has no separate identifier. Legacy `/id/mention/` links redirect to the shared namespace.

In Chapter 1, *une fille* (`m13`) is an Expression with the Mention role and *Philomène* (`m21`) is a Name without that role. The Name *l’archevêque de Besançon* (`m1`) and the word *se* (`w6`) both have the Mention role.

- Preserve the ID when moving or correcting an existing element. Omit it on newly inserted
  elements, including copies. Never recycle a deleted ID.
- Run `npm run tei:assign` after inserting words or expressions. It adds missing IDs and
  refreshes the index. Commit the changed XML and `scripts/tei-counters.json` together.
  On parallel branches, check for collisions before merging.
- `npm run tei:index` validates IDs and rebuilds the generated files in
  `public/text-index/` using Python 3 and its standard library. It runs before
  `npm run dev` and `npm run build`. Rerun after edits during development and reload.
  Serve the generated directory alongside the other public assets. Its JSON chunks
  are gzip compressed and the browser reads them on demand.
- The index follows the bibliography and reader division order. It includes front matter
  in the master file for split works. An occurrence outside a reader division has a
  TEI source link and a context excerpt. Excerpts reconstruct spacing from nearby
  words and punctuation. The XML is authoritative.
- A lemma link requires an existing lexical entry with matching language, lemma and
  part of speech. A sense link additionally requires an explicit matching `ana`.
  Referring expressions use `ref` or resolve through `corresp`. No sense is inferred.
