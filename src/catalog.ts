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
  e.yearStart < -720 || ["mishnah", "talmud", "masada", "spain"].includes(e.id)
    ? "c. "
    : "";
export const nearest = (y: number) => events.findLast((e) => e.yearStart <= y)!;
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
  Religions: false,
  Battles: true,
  Edicts: false,
  Migrations: false,
};
export const specific = (e: HistoricalEvent): Layers => ({
  ...defaults,
  Battles: e.category === "battle",
  Edicts: e.category === "edict",
  Religions: e.category === "religion" || e.category === "culture",
  Migrations:
    e.category === "aliyah" || ["fall", "return", "alhambra"].includes(e.id),
});
export function art(e: HistoricalEvent) {
  const y = e.yearStart;
  return e.id === "temple" || e.id === "david" || e.id === "split"
    ? "temple"
    : "scene s" +
        (y < -515
          ? 0
          : y < 330
            ? 1
            : e.coordinates[0] < 25 && y < 1948
              ? 3
              : y < 1881
                ? 2
                : y < 1948
                  ? 4
                  : 5);
}
