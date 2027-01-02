import eventData from "./data/events.json";
import battles from "./data/battles.json";
import edicts from "./data/edicts.json";
import flowData from "./data/migrations.json";
import studyData from "./data/indoctrination_modules.json";
import claimData from "./data/claims_vs_records.json";
import sourceData from "./data/sources.json";
import type {
  HistoricalEvent,
  Citation,
  MigrationFlow,
  Case,
  Claim,
} from "./schema";

export { default as eras } from "./data/eras.json";
export { default as territories } from "./data/territories.json";
export { default as journeys } from "./data/journeys.json";
export { default as trends } from "./data/trends.json";

export const events = (
  [...eventData, ...battles, ...edicts] as HistoricalEvent[]
).sort((a, b) => a.yearStart - b.yearStart);

export const byId = (id: string) => events.find((x) => x.id === id)!;
export const migrations = flowData as MigrationFlow[];
export const studies = studyData as Case[];
export const claims = claimData as Claim[];
export const sources = sourceData as Citation[];
export const present = new Date().getFullYear();
export const date = (n: number) => Math.abs(n) + (n < 0 ? " BCE" : " CE");
export const approximate = (e: HistoricalEvent) =>
  e.yearStart < -720 ||
  ["mishnah", "talmud", "masada", "spain", "herod"].includes(e.id)
    ? "c. "
    : "";
export const nearest = (
  y: number,
  list: HistoricalEvent[] = events,
): HistoricalEvent | undefined => {
  if (!list.length) return undefined;
  const modern = y >= 1881;
  const scoped = list.filter((e) => (e.yearStart >= 1881) === modern);
  const pool = scoped.length ? scoped : list;
  return pool.findLast((e) => e.yearStart <= y) ?? pool[0];
};

export const layers = [
  "Empires",
  "Religions",
  "Battles",
  "Edicts",
  "Migrations",
] as const;
export type Layers = Record<(typeof layers)[number], boolean>;
export const defaults: Layers = {
  Empires: true,
  Religions: true,
  Battles: true,
  Edicts: true,
  Migrations: true,
};

export const categoryLayer: Record<
  HistoricalEvent["category"],
  (typeof layers)[number]
> = {
  geopolitics: "Empires",
  religion: "Religions",
  culture: "Religions",
  battle: "Battles",
  edict: "Edicts",
  antisemitism: "Edicts",
  aliyah: "Migrations",
};

export const eventMatchesLayers = (
  e: HistoricalEvent,
  activeLayers: Layers,
) => activeLayers[categoryLayer[e.category]];

export const filterEvents = (activeLayers: Layers) =>
  events.filter((e) => eventMatchesLayers(e, activeLayers));

export const specific = (e: HistoricalEvent): Layers => ({
  Empires: true,
  Battles: e.category === "battle",
  Edicts: e.category === "edict" || e.category === "antisemitism",
  Religions: e.category === "religion" || e.category === "culture",
  Migrations:
    e.category === "aliyah" || ["fall", "return", "alhambra"].includes(e.id),
});

export const categoryColors: Record<HistoricalEvent["category"], string> = {
  geopolitics: "#e9c17d",
  religion: "#bc9ee7",
  battle: "#e58879",
  edict: "#82b4e4",
  culture: "#d8b4fe",
  aliyah: "#6fcbb0",
  antisemitism: "#f09d6c",
};

const VALID_ARTS = new Set([
  "temple",
  "highlands",
  "exile",
  "second-temple",
  "roman-siege",
  "academies",
  "andalus",
  "medieval-exile",
  "safed",
  "aliyah",
  "diplomacy",
  "memorial-shoah",
  "statehood",
  "defense",
  "memorial-oct7",
]);

export function artKey(e: HistoricalEvent): string {
  if (e.artKey && VALID_ARTS.has(e.artKey)) return e.artKey;
  if (e.id === "temple" || e.id === "david" || e.id === "split")
    return "temple";
  const y = e.yearStart;
  if (y < -750) return "highlands";
  if (y < -540) return "exile";
  if (y < -50) return "second-temple";
  if (y < 140) return "roman-siege";
  if (y < 640) return "academies";
  if (e.coordinates[0] < 0 && y < 1200) return "andalus";
  if (y < 1520) return "medieval-exile";
  if (y < 1881) return "safed";
  if (e.category === "antisemitism") return "memorial-shoah";
  if (e.category === "edict") return "diplomacy";
  if (e.category === "battle") return "defense";
  if (e.category === "aliyah") return "aliyah";
  return y < 1948 ? "aliyah" : "statehood";
}

export function art(e: HistoricalEvent) {
  return artKey(e);
}

const populationBenchmarks: [number, string, string][] = [
  [1939, "449k", "1939"],
  [1948, "650k", "1948"],
  [1951, "1.40m", "1951"],
  [1960, "1.91m", "1960"],
  [1967, "2.38m", "1967"],
  [1970, "2.58m", "1970"],
  [1980, "3.28m", "1980"],
  [1990, "3.95m", "1990"],
  [2000, "4.96m", "2000"],
  [2010, "5.80m", "2010"],
  [2020, "6.87m", "2020"],
  [2024, "7.1m", "2024"],
  [2025, "7.2m", "2025"],
];

export function populationAt(year: number) {
  let match = populationBenchmarks[0];
  for (const row of populationBenchmarks) {
    if (row[0] <= year) match = row;
  }
  return { count: match[1], label: match[2] };
}
