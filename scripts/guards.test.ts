import test from "node:test";
import assert from "node:assert/strict";
import {
  HistoricalEvent,
  MigrationFlow,
  IndoctrinationCaseStudy,
  ClaimVsRecord,
  TerritorialSnapshot,
  Citation,
} from "../src/schema.ts";
import { checkText } from "./verify.ts";
import {
  events,
  claims,
  studies,
  migrations,
  territories,
  sources,
} from "../src/catalog.ts";
const modern = events.find((e) => e.yearStart === 1967)!;
const one = [modern.citations[0]];
const commentary = sources.find((c) => c.sourceTier === 4)!;
test("blocklist applies to text and encoded archive addresses", () => {
  for (const value of [
    "see WIKIPEDIA.ORG",
    "fandom.com",
    "Wikidata.org",
    "rationalwiki.org",
    "https%3A%2F%2Fexample.wiki.com",
    "%2577ikipedia.org",
  ])
    assert.throws(() => checkText(value, "fixture"));
});
test("modern events and cases need two different reviewed records", () => {
  for (const citations of [one, [...one, ...one], [...one, commentary]]) {
    assert.equal(
      HistoricalEvent.safeParse({ ...modern, citations }).success,
      false,
    );
    assert.equal(
      IndoctrinationCaseStudy.safeParse({ ...studies[0], citations }).success,
      false,
    );
  }
  assert.equal(
    HistoricalEvent.safeParse({
      ...modern,
      datasetScope: "antiquity_premodern",
    }).success,
    false,
  );
});
test("claims need archival detail and separate commentary", () => {
  const c = claims[0];
  for (const primarySources of [
    [...c.primarySources, commentary],
    c.primarySources.map((s) => ({ ...s, excerpt: undefined })),
  ])
    assert.equal(
      ClaimVsRecord.safeParse({ ...c, primarySources }).success,
      false,
    );
  assert.equal(
    ClaimVsRecord.safeParse({ ...c, explainerMedia: one }).success,
    false,
  );
});
test("reject invalid time, location and polygon rings", () => {
  assert.equal(
    HistoricalEvent.safeParse({ ...modern, yearStart: 0 }).success,
    false,
  );
  assert.equal(
    HistoricalEvent.safeParse({ ...modern, yearEnd: 1966 }).success,
    false,
  );
  assert.equal(
    HistoricalEvent.safeParse({ ...modern, coordinates: [0, -91] }).success,
    false,
  );
  assert.equal(
    MigrationFlow.safeParse({ ...migrations[0], originCoords: [181, 45] })
      .success,
    false,
  );
  const snap = structuredClone(territories[0]);
  snap.polities[0].geoJsonPolygon.coordinates[0].pop();
  assert.equal(TerritorialSnapshot.safeParse(snap).success, false);
});
test("validate URLs, curation state and archive target", () => {
  const c = sources.find((s) => s.waybackUrl)!;
  for (const url of [null, "invalid", "javascript:alert(1)", "https://invalid"])
    assert.equal(Citation.safeParse({ ...one[0], url }).success, false);
  assert.equal(
    Citation.safeParse({ ...c, status: "pending_curation" }).success,
    false,
  );
  assert.equal(Citation.safeParse({ ...c, url: one[0].url }).success, false);
});
test("every event has verified evidence, rich quotes, and unique snapshot polities", () => {
  for (const e of events) {
    const verified = e.citations.filter((c) => c.status === "verified");
    assert.ok(verified.length >= 1, `No verified citations on ${e.id}`);
  }
  const quoted = events.filter((e) => e.primarySourceQuote?.trim()).length;
  assert.ok(quoted >= 35, `Expected >= 35 primary quotes, got ${quoted}`);
  for (const snap of territories) {
    const names = snap.polities.map((p) => p.name);
    assert.equal(
      new Set(names).size,
      names.length,
      `Duplicate polity in snapshot ${snap.year}`,
    );
  }
});
