import { z } from "zod";
const str = z.string().trim().min(1);
const year = z
  .number()
  .int()
  .min(-1200)
  .max(new Date().getFullYear())
  .refine((n) => n !== 0, "No year zero");
const end = { yearStart: year, yearEnd: year.optional() };
const order = (x: { yearStart: number; yearEnd?: number }) =>
  x.yearEnd === undefined || x.yearEnd >= x.yearStart;
const point = z.tuple([
  z.number().min(-180).max(180),
  z.number().min(-90).max(90),
]);
const web = z
  .url({ protocol: /^https?$/ })
  .refine(
    (x) =>
      URL.canParse(x) && new URL(x).hostname.includes(".") && !/\s/.test(x),
  );
export const Citation = z
  .strictObject({
    id: str,
    title: str,
    publisher: str,
    author: str.optional(),
    year: year.optional(),
    sourceTier: z.union([
      z.literal(1),
      z.literal(2),
      z.literal(3),
      z.literal(4),
    ]),
    url: web.nullable(),
    waybackUrl: web
      .refine(
        (u) => URL.canParse(u) && new URL(u).hostname === "web.archive.org",
      )
      .optional(),
    status: z.enum(["verified", "pending_curation"]),
    excerpt: str.optional(),
  })
  .refine(
    (c) => (c.status === "verified") === (c.url !== null),
    "Link and status disagree",
  )
  .refine(
    (c) =>
      !c.waybackUrl ||
      (c.url &&
        /^https:\/\/web\.archive\.org\/web\/\d{14}\//.test(c.waybackUrl) &&
        c.waybackUrl.split("/").slice(5).join("/") === c.url),
    "Archive must point to a dated copy of this URL",
  );
export type Citation = z.infer<typeof Citation>;
const evidence = z
  .array(
    Citation.refine(
      (c) => c.sourceTier < 4,
      "Tier 4 belongs in explainerMedia",
    ),
  )
  .nonempty();
const media = z.array(Citation.refine((c) => c.sourceTier === 4));
const backed = (cs: Citation[]) =>
  new Set(
    cs
      .filter((c) => c.sourceTier <= 2 && c.status === "verified")
      .map((c) => c.url || c.title),
  ).size >= 2;
const records = { citations: evidence, explainerMedia: media };
export const scope = z.enum(["antiquity_premodern", "modern"]);
export const Era = z
  .strictObject({ id: str, title: str, ...end })
  .refine(order);
export const HistoricalEvent = z
  .strictObject({
    id: str,
    title: str,
    ...end,
    eraId: str,
    datasetScope: scope,
    category: z.enum([
      "geopolitics",
      "religion",
      "battle",
      "edict",
      "culture",
      "aliyah",
      "antisemitism",
    ]),
    coordinates: point,
    region: str,
    summary: str,
    significance: str,
    impactOnJews: str,
    worldPerceptionShift: str,
    primarySourceQuote: str.optional(),
    artKey: str.optional(),
    reflectionGuidance: str.optional(),
    relatedClaimId: str.optional(),
    relatedStudyId: str.optional(),
    ...records,
  })
  .refine(order, "Reversed dates")
  .refine(
    (e) =>
      e.datasetScope ===
      (e.yearStart >= 1881 ? "modern" : "antiquity_premodern"),
    "Incorrect scale",
  )
  .refine(
    (e) => e.yearStart < 1881 || backed(e.citations),
    "Modern entries require two distinct Tier 1–2 records",
  );
export type HistoricalEvent = z.infer<typeof HistoricalEvent>;
export const TerritorialSnapshot = z.strictObject({
  year,
  polities: z
    .array(
      z.strictObject({
        name: str,
        geoJsonPolygon: z.strictObject({
          type: z.literal("Polygon"),
          coordinates: z
            .array(
              z
                .array(point)
                .min(4)
                .refine(
                  (r) => String(r[0]) === String(r.at(-1)),
                  "Unclosed polygon",
                ),
            )
            .nonempty(),
        }),
        color: z.string().regex(/^#[a-f\d]{6}$/i),
        religionDominant: str,
        notes: str,
        status: z
          .enum(["sovereign", "administered", "proposed", "empire"])
          .optional(),
        labelCoords: point.optional(),
        labelAngle: z.number().min(-90).max(90).optional(),
      }),
    )
    .nonempty(),
});
export const MigrationFlow = z
  .strictObject({
    id: str,
    name: str,
    ...end,
    yearEnd: year,
    originCoords: point,
    destinationCoords: point,
    estimatedPopulation: z.number().int().positive().nullable(),
    cause: z.enum(["expulsion", "aliyah", "flight", "voluntary"]),
    summary: str,
    reflectionGuidance: str.optional(),
    citations: evidence,
  })
  .refine(order)
  .refine((f) => f.yearStart < 1881 || backed(f.citations));
export type MigrationFlow = z.infer<typeof MigrationFlow>;
export const IndoctrinationCaseStudy = z
  .strictObject({
    id: str,
    cultureOrRegime: str,
    era: str,
    mechanism: z.enum([
      "religious_text",
      "legal_edict",
      "state_media",
      "school_curriculum",
      "conspiracy_propaganda",
      "digital_narrative",
    ]),
    coreTrope: str,
    historicalOrigin: str,
    documentedEvidence: str,
    modernEcho: str,
    reflectionGuidance: str.optional(),
    ...records,
  })
  .refine((c) => backed(c.citations), "Two Tier 1–2 records required");
export type Case = z.infer<typeof IndoctrinationCaseStudy>;
export const ClaimVsRecord = z.strictObject({
  id: str,
  commonClaim: str,
  category: str,
  historicalReality: str,
  primarySources: evidence.refine(
    (cs) => cs.some((c) => c.excerpt && c.sourceTier <= 2) && backed(cs),
    "Missing archival excerpt or second record",
  ),
  keyMetrics: z.array(str).nonempty(),
  reflectionGuidance: str.optional(),
  explainerMedia: media,
});
export type Claim = z.infer<typeof ClaimVsRecord>;
export const Trend = z
  .strictObject({
    id: str,
    title: str,
    description: str,
    unit: str.optional(),
    highlights: z.array(str).optional(),
    series: z.array(str).nonempty(),
    rows: z.array(z.tuple([str], z.number().nonnegative())).nonempty(),
    citations: evidence.refine(backed),
  })
  .refine((x) => x.rows.every((r) => r.length === x.series.length + 1));
export const Journey = z.strictObject({
  title: str,
  description: str,
  steps: z
    .array(z.union([z.tuple([str, str]), z.tuple([str, str, str])]))
    .min(2),
});
