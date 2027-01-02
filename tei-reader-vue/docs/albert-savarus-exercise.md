# Which archbishop does Balzac mean?

30 December 2026 · Stage 5e working tree based on `624f65f` · [Remaining work](remaining-work.md)

The opening sentence gives the same man two forms of reference. Later, the same title may refer to two different men. The first observation is encoded in the edition. The second needs an editorial decision.

## What the Reader lets us establish

In [chapter 1](../public/fr/bibliography/tei/balzac/albert-savarus-Q2740921/01-mme-de-watteville.xml), the archbishop frequents several salons. The pronoun in *celui qu’il affectionnait* identifies whose preference singles out Mme de Watteville’s salon. A search for the noun alone misses that second piece of evidence.

These links use the local development server. The paths after the host are the portable part.

- [m1 in context](http://127.0.0.1:5173/id/expression/m1?view=read) highlighted the whole title, words w8–w11. [w18 in context](http://127.0.0.1:5173/id/occurrence/w18?view=read) highlighted *il* alone, w18. The pronoun now points to `m1` through `corresp="#m1"`. The [character](http://127.0.0.1:5173/id/character/c1) listed both, and switching to Graph preserved the probable counterpart relationship.
- Clicking [w9](http://127.0.0.1:5173/id/occurrence/w9) in the Reader offered separate paths to the occurrence, expression and sense. The sense led to [archbishop](http://127.0.0.1:5173/id/concept/person/archbishop), then [archbishop of Besançon](http://127.0.0.1:5173/id/concept/person/archbishop-of-besancon). The latter lists both the character and [Rohan-Chabot](http://127.0.0.1:5173/id/person/Q1084611). Holding the same office alone cannot establish literary influence.
- Copy URI from w18 in Read view pasted into search as `http://127.0.0.1:5173/id/occurrence/w18`. Opening that address in a new tab gave the resource for *il*. Include `?view=read` to take a reader straight to the passage. Direct links to the w9 resource and to m1 in Read view also resolved in a new tab. This tested local navigation within one browser profile. Public resolution and a separate installation remain untested.

## A concordance for editorial review

I scanned the novel’s XML recursively, including the embedded narrative, for words printed as *archevêque* or *archevêques* and checked the surrounding text. All seven matched the singular lemma. Only w9 has a selected sense and a surrounding character reference. The generated French index across works lists 45 occurrences for the noun and one for this sense. These counts measure different things. None measures how often the fictional man appears.

| Chapter and word | Context | Editorial reading |
| --- | --- | --- |
| 1 · [w9](http://127.0.0.1:5173/id/occurrence/w9?view=read) | *sous la Restauration* | Explicit title in m1. |
| 3 · [w659](http://127.0.0.1:5173/id/occurrence/w659?view=read) | Mme de Watteville’s intimacy with the archbishop explains the clergy’s presence in her house. | Strong continuity with the salon scene. |
| 10 · [w3909](http://127.0.0.1:5173/id/occurrence/w3909?view=read) | *le cher archevêque* | The mother’s attachment again suggests the same man. |
| 10 · [w4550](http://127.0.0.1:5173/id/occurrence/w4550?view=read) | He reproaches the mother for treating her daughter too harshly. | A remembered exchange, consistent with the family connection. |
| 11 · [w4861](http://127.0.0.1:5173/id/occurrence/w4861?view=read) | Grancey is *l’ami du défunt archevêque*. | The clearest constraint on later identifications. |
| 14 · [w7074](http://127.0.0.1:5173/id/occurrence/w7074?view=read) | *notre bel archevêque* confirmed the speaker. | Recollection is compatible with the earlier man’s death. |
| 30 · [w30754](http://127.0.0.1:5173/id/occurrence/w30754?view=read) | The father recalls the cathedral chapter’s lawsuit and the archbishop’s conscience. | Leave identity open. The officeholder at the time of the suit matters. |

## How far does the historical evidence go?

The [character register](../public/fr/bibliography/characters.jsonld) says *probable* without citing a literary source for the identification. The [biography](../public/prosopography/others.jsonld) gives 1828–1833. The [Catholic-Hierarchy succession list](https://www.catholic-hierarchy.org/diocese/dbesa) dates Rohan-Chabot’s confirmation to 15 December 1828 and his death to 8 February 1833. It dates Mathieu’s confirmation to 30 September 1834. It also lists another predecessor during the Restoration.

Chapter 3 places the action in September 1834 (w699) and reports the chapter’s victory (w955, w1029). The combination of the Restoration setting and *défunt* fits Rohan-Chabot, but leaves other possibilities. The later conversation looks back to the lawsuit. Even the month of the victory does not identify who was involved throughout the case. Neither a date of confirmation nor the order of chapters settles Balzac’s intention. No literary source establishing a model was verified in this exercise.

## Recommended decisions

1. Review the six remaining noun senses independently of the person references. Start with w659 and w4861 for character annotation. Keep w30754 open pending closer study of the suit and a scholarly edition’s notes.
2. Label counts as **annotated mentions** and **occurrences with this sense**. Offer **Copy passage link** alongside Copy URI if researchers need to reproduce the highlight.
3. Seek a cited basis for *probable*. The best case for stage 6 here is recording who proposes the historical identification, on what evidence, and with what reservations. Preserve the independently useful textual links in the meantime.

This exercise covered Albert Savarus only. The cross-work and German comparisons remain separate checks. No editorial changes were applied.
