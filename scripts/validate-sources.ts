import { checkText, checkLinks } from "./verify.ts";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { z } from "zod";
import * as s from "../src/schema.ts";
const schemas: Record<string, z.ZodType> = {
  events: s.HistoricalEvent,
  battles: s.HistoricalEvent,
  edicts: s.HistoricalEvent,
  migrations: s.MigrationFlow,
  eras: s.Era,
  territories: s.TerritorialSnapshot,
  indoctrination_modules: s.IndoctrinationCaseStudy,
  claims_vs_records: s.ClaimVsRecord,
  sources: s.Citation,
  trends: s.Trend,
  journeys: s.Journey,
};
const files = readdirSync("src/data").filter((f) => f.endsWith(".json"));
const queue = new Map<string, Set<string>>(),
  links = new Map<string, string | undefined>();
function walk(v: unknown, owner: string) {
  if (typeof v === "string") checkText(v, owner);
  if (!v || typeof v !== "object") return;
  if ("sourceTier" in v) {
    const c = s.Citation.parse(v);
    if (c.url) links.set(c.url, c.waybackUrl);
    else {
      const key = "T" + c.sourceTier + " · " + c.publisher + " — " + c.title;
      if (!queue.has(key)) queue.set(key, new Set());
      queue.get(key)!.add(owner);
    }
  }
  for (const value of Object.values(v)) walk(value, owner);
}
const ids = new Set<string>(),
  eras = z
    .array(s.Era)
    .parse(JSON.parse(readFileSync("src/data/eras.json", "utf8")));
for (const name of Object.keys(schemas))
  if (!files.includes(name + ".json")) throw Error("Missing " + name);
for (const file of files) {
  const name = file.slice(0, -5);
  if (!schemas[name]) throw Error("Register schema for " + file);
  const rows = JSON.parse(readFileSync("src/data/" + file, "utf8"));
  const result = z.array(schemas[name]).nonempty().safeParse(rows);
  if (!result.success) throw Error(file + " " + z.prettifyError(result.error));
  for (const row of rows) {
    const key = ["events", "edicts", "battles"].includes(name)
      ? row.id
      : name + "-" + (row.id ?? row.year ?? row.title);
    walk(row, name + "/" + (row.id ?? row.year ?? row.title));
    if (ids.has(key)) throw Error("Duplicate " + key);
    ids.add(key);
    if (
      row.eraId &&
      !eras.some(
        (e) =>
          e.id === row.eraId &&
          e.yearStart <= row.yearStart &&
          row.yearStart <= (e.yearEnd ?? Infinity),
      )
    )
      throw Error("Wrong era " + key);
  }
  console.log(file, rows.length);
}
for (const { steps } of z
  .array(s.Journey)
  .parse(JSON.parse(readFileSync("src/data/journeys.json", "utf8"))))
  for (const [id] of steps)
    if (!ids.has(id)) throw Error("Unknown chapter " + id);
writeFileSync(
  "CURATION_QUEUE.md",
  "# Curation queue\n\nReview each edition and replace the pending URL and status in all listed records.\n\n" +
    Array.from(
      queue,
      ([k, v]) => "- [ ] " + k + "  \n  " + Array.from(v).join(", "),
    ).join("\n") +
    "\n",
);
if (process.argv.includes("--check-links")) await checkLinks(links);
