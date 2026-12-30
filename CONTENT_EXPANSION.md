# Editing the atlas

Work on a copy or a branch. Keep the original record until a second reader has compared the new entry with its evidence. All historical content lives in [src/data](src/data). A text editor with JSON syntax highlighting helps catch a missing comma. Use straight double quotes for field names and values. Write numbers without thousands separators. Separate adjacent records with a comma and leave the last record without a trailing comma.

## Start with evidence

1. Open [sources.json](src/data/sources.json). Look for an existing source by publisher, document identifier and title. For a new one, copy the closest complete source object and give it a unique, stable lowercase `id`.
2. Record the exact title and publisher. Include the author and publication year when known. Use `excerpt` for a short exact quotation with location or a precise archival reference identifying a page, article, object or section. Mark quotations explicitly. Never present a paraphrase inside quotation marks.
3. Read the document at its destination. Confirm language, edition, dates, authorship and the relevant passage. A search snippet, working domain or HTTP status is insufficient. Enter a verified address exactly as fetched. For an unreviewed destination use `"url": null` and `"status": "pending_curation"`. Never construct a video ID or a file path. Print works can retain bibliographic information without a web link.
4. If a stable archived capture is available, open it, inspect the content and add its exact `waybackUrl`. It must be a dated Wayback copy of the same original URL. A calendar, login or access challenge is unsuitable.
5. Copy the entire citation object into each relevant record. These are embedded objects, so a catalog edit does not automatically update existing records. Search all data files for the citation ID when making corrections.

| Tier | What belongs here | Where it appears |
| --- | --- | --- |
| 1 | Original text, inscription, testimony, official filing, investigation or statistical record | Evidence |
| 2 | Identified institutional research, translation, audit or statistical series | Evidence |
| 3 | Attributed specialist scholarship or historical atlas | Evidence |
| 4 | Reviewed educator video, commentary or explicitly labeled advocacy channel | Explainers only |

Exclude crowdsourced encyclopedias, anonymous social posts, activist blogs and unverified aggregators. For images, document independent museum provenance and reuse rights. Never import descriptive text from a crowdsourced source. Treat an official filing as evidence of what was submitted. Distinguish its author from the institution hosting it. Count independent lines of evidence where possible. Two URLs reprinting one investigation are still one investigation.

## Add an event

Use [events.json](src/data/events.json) for general entries, [battles.json](src/data/battles.json) for battles and [edicts.json](src/data/edicts.json) for decrees or treaties. Copy a nearby record with the same category. The app merges these lists by year.

- Choose an unused event ID and a short title. Use signed whole years, such as `-586` for 586 BCE and `70` for 70 CE. There is no year zero. An optional end cannot precede the start. Explain approximations and disputed dates in words.
- Match `eraId` to the starting year in [eras.json](src/data/eras.json). Use `antiquity_premodern` through 1880 and `modern` from 1881. Extend the final era when adding later years.
- Choose one category from `geopolitics`, `religion`, `battle`, `edict`, `culture`, `aliyah` and `antisemitism`.
- Enter coordinates in longitude, latitude order. Jerusalem is approximately `[35.23, 31.78]`. Use the place relevant to the record, which may differ from the place a document affected. Give it a readable `region`.
- Keep the summary brief. Use the three longer fields to explain causes and consequences, effects on Jewish communities, and changing perceptions. Give affected groups agency and separate inference, memory and disputed claims from direct observations.
- Include evidence in `citations` and use `explainerMedia` only for Tier 4. An empty media array is valid. Modern entries need two distinct verified Tier 1 or 2 citations even with no commentary. For a battle, explain a tactical decision. For a treaty, distinguish adoption, ratification and implementation.

## Map changes and migrations

A snapshot in [territories.json](src/data/territories.json) replaces the previous set of polities from its year onward. Insert snapshots in ascending order. Copy all polities that continue to exist. Check adjoining areas at the preceding and following dates.

Each polity needs a name, six-digit hex color, religious context, notes and a GeoJSON Polygon. The coordinate list holds rings. Close the outer ring by repeating its first point. Use at least three distinct corners, avoid self-intersections and check the coastline and neighboring boundaries. Use a single outer ring per feature for this renderer. For example, a small illustrative triangle could use `[[[35,32],[35.2,32],[35.1,32.1],[35,32]]]`. Never use this example as a historical boundary. Document the atlas edition, plate, uncertainty and competing readings in the notes. The currently supplied boundaries are editorial sketches awaiting specialist cartographic review.

In [migrations.json](src/data/migrations.json), supply start and end years, origin and destination coordinates, cause, summary and citations. Choose `expulsion`, `flight`, `aliyah` or `voluntary`. Explain mixed motives in the summary. State which population and years the estimate covers. Use null for an unknown total. Routes illustrate corridors, not individual itineraries.

## Research and stories

- [Case studies](src/data/indoctrination_modules.json) distinguish historical origins, documented mechanisms and modern comparisons. Attribute findings, specify editions and avoid imputing belief to an entire group. Require two distinct verified Tier 1 or 2 records.
- [Claim comparisons](src/data/claims_vs_records.json) use `primarySources`, two distinct verified Tier 1 or 2 records, at least one excerpt or archival locator, key metrics and a separate media list. Write the question fairly, including uncertainties in the answer.
- [Trends](src/data/trends.json) use a label followed by one numeric value per named series. State units, reference dates, denominators, exclusions, rounding and methods. The North Africa chart covers three countries with comparable figures. Do not treat missing communities as zero. The UN counts use their publishers’ categories and cannot establish intent by themselves.
- Each [journey](src/data/journeys.json) has a title, description and ordered pairs of event ID and chapter heading. Preview the selected route, place and layers at each step. The maps prioritize the Levant and a wider Diaspora view, with limited coverage beyond those regions.

## Review and publish

Run `npm test` from the project directory. Read the filename and array position in any error, beginning with position zero. Fix the data and repeat. Check [CURATION_QUEUE.md](CURATION_QUEUE.md) for remaining review tasks. Edit the JSON instead of the generated queue.

Run `npm test -- --check-links` when online. Inspect any failure manually and look for a readable archived capture. Keep the original record and flag access issues when an institution temporarily rejects automation. Never substitute an unrelated working URL. A passing audit checks structure and access only. Historical accuracy, independence, interpretation, permissions and translation quality still require human review.

Before release run `npm run lint`, `npm run build` and `npm run test:browser`. Inspect the new record at a phone width and on desktop. Check every link and compare the chronology, map and panel against the cited edition.
