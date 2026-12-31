import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  PlayCircle,
  X,
  Search,
  Lightbulb,
  LibraryBig,
  Share2,
  Check,
  ShieldCheck,
  Route,
  Scale,
} from "lucide-react";
import type { Citation } from "./schema";
import {
  events,
  byId,
  approximate,
  date,
  journeys,
  sources,
  migrations,
  claims,
  studies,
} from "./catalog";
import { artInfo } from "./art";
import Module from "./Module";
import type { HistoricalEvent, MigrationFlow } from "./schema";
import type { Place } from "./Map";

export type View =
  | "search"
  | "library"
  | "saved"
  | "journeys"
  | "module"
  | "trends"
  | "about"
  | "routes"
  | { moduleTab: number; moduleIndex?: number }
  | { event: HistoricalEvent }
  | { flow: MigrationFlow }
  | { place: Place }
  | null;

export type Props = {
  view: NonNullable<View>;
  open: (v: View) => void;
  saved: string[];
  select: (e: HistoricalEvent) => void;
  route: (f: MigrationFlow) => void;
  begin: (i: number) => void;
  onShare: (e: HistoricalEvent) => void;
};

export function References({
  records,
  media = [],
}: {
  records: Citation[];
  media?: Citation[];
}) {
  const [tab, choose] = useState(false);
  const items = (tab ? media : records).filter(
    (c) => c.status === "verified" || c.sourceTier !== 4,
  );
  return (
    <section className="refs">
      <div className="tabs">
        <button aria-pressed={!tab} onClick={() => choose(false)}>
          <LibraryBig />
          Primary Evidence &amp; Archives
        </button>
        <button aria-pressed={tab} onClick={() => choose(true)}>
          <PlayCircle />
          Video Explainers &amp; Analysis
        </button>
      </div>
      {tab && (
        <p className="advice">
          Tier 4 · Commentary and educator channels. These links offer
          interpretation and may express advocacy.
        </p>
      )}
      {!items.length && (
        <p>No reviewed explainer is available for this record yet.</p>
      )}
      {items.map((c) => {
        const inside = (
          <>
            <small>Tier {c.sourceTier}</small>
            <span>
              <strong>{c.title}</strong>
              <em>
                {c.publisher}
                {c.year ? " · " + c.year : ""}
              </em>
            </span>
            {c.url && <ArrowUpRight />}
          </>
        );
        return (
          <div key={c.id} className={"citation tier" + c.sourceTier}>
            {c.url ? (
              <a href={c.url} target="_blank" rel="noopener noreferrer">
                {inside}
              </a>
            ) : (
              <div>{inside}</div>
            )}
            {c.waybackUrl && (
              <a
                className="backup"
                href={c.waybackUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Archived copy <ArrowUpRight />
              </a>
            )}
            {c.excerpt && <blockquote>{c.excerpt}</blockquote>}
          </div>
        );
      })}
    </section>
  );
}

export function Reflect({
  children,
  guidance,
}: {
  children: ReactNode;
  guidance?: string;
}) {
  return (
    <div className="reflection">
      <h4>
        <Lightbulb />
        Test your understanding
      </h4>
      <p>{children}</p>
      {guidance && (
        <details className="guidance">
          <summary>Compare with the primary record</summary>
          <p>{guidance}</p>
        </details>
      )}
    </div>
  );
}

export default function Drawer({
  view,
  open,
  saved,
  select,
  route,
  begin,
  onShare,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pressedOutside = useRef(false);
  const [query, search] = useState("");
  const [category, filter] = useState("All");
  const [topic, pick] = useState("All periods");
  const [tierFilter, setTierFilter] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const d = dialog.current!;
    if (!d.open) d.showModal();
    d.querySelector("input")?.focus();
    return () => {
      if (d.open) d.close();
    };
  }, []);

  const isModule =
    view === "module" ||
    view === "trends" ||
    (typeof view === "object" && "moduleTab" in view);

  const matches = (t: string) =>
    t.toLowerCase().includes(query.toLowerCase().trim());

  const outsideDialog = (e: React.PointerEvent<HTMLDialogElement>) => {
    const d = dialog.current;
    if (!d) return false;
    const r = d.getBoundingClientRect();
    return (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    );
  };

  let title: string, body: ReactNode;

  if (typeof view === "object") {
    if ("moduleTab" in view) {
      title = "What Israel Is Up Against";
      body = (
        <Module initial={view.moduleTab} initialIndex={view.moduleIndex ?? 0} />
      );
    } else if ("event" in view) {
      const e = view.event;
      title = "Event record";
      const sensitive = e.id === "october";
      const info = artInfo(e);
      const verifiedTier12 = e.citations.filter(
        (c) => c.status === "verified" && c.sourceTier <= 2,
      ).length;
      const verifiedTotal = e.citations.filter(
        (c) => c.status === "verified",
      ).length;
      const idx = events.indexOf(e);
      const prevEv = events[(idx - 1 + events.length) % events.length];
      const nextEv = events[(idx + 1) % events.length];

      const claimIdx = e.relatedClaimId
        ? claims.findIndex((c) => c.id === e.relatedClaimId)
        : -1;
      const studyIdx = e.relatedStudyId
        ? studies.findIndex((s) => s.id === e.relatedStudyId)
        : -1;
      const matchingFlow = migrations.find(
        (m) =>
          m.yearStart <= e.yearStart &&
          m.yearEnd >= e.yearStart &&
          (e.category === "aliyah" || m.id.includes(e.id)),
      );

      body = (
        <>
          <div className="art-frame">
            <img src={info.src} alt={info.alt} />
          </div>
          <small className="caption">
            Illustrative period artwork · excluded from archival evidence
          </small>
          <div className="eyebrow">
            {approximate(e)}
            {date(e.yearStart)}
            {e.yearEnd ? " – " + date(e.yearEnd) : ""} <i />
            {e.region}
          </div>
          <div className="title-row">
            <h2>{e.title}</h2>
            <button
              className="share-btn"
              title="Copy direct link to event"
              onClick={() => {
                onShare(e);
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
              }}
            >
              {copied ? <Check size={15} /> : <Share2 size={15} />}
              {copied ? "Copied" : "Share"}
            </button>
          </div>
          <div className="rigor-strip">
            <ShieldCheck size={15} />
            <span>
              {verifiedTotal} verified{" "}
              {verifiedTotal === 1 ? "source" : "sources"}
              {verifiedTier12 > 0
                ? ` (${verifiedTier12} Tier 1–2)`
                : ""}
              {e.primarySourceQuote ? " · Primary quote" : ""}
            </span>
          </div>
          <p>{e.summary}</p>
          {e.primarySourceQuote && (
            <blockquote>“{e.primarySourceQuote}”</blockquote>
          )}
          <h3>Why it mattered</h3>
          <p>{e.significance}</p>
          <h3>Impact on Jewish life</h3>
          <p>{e.impactOnJews}</p>
          <h3>Perspectives</h3>
          <p>{e.worldPerceptionShift}</p>
          {(claimIdx >= 0 || studyIdx >= 0 || matchingFlow) && (
            <div className="cross-links">
              {claimIdx >= 0 && (
                <button
                  className="cross-pill"
                  onClick={() =>
                    open({ moduleTab: 1, moduleIndex: claimIdx })
                  }
                >
                  <Scale size={15} />
                  <span>
                    <small>Claim vs. Primary Record</small>
                    {claims[claimIdx].commonClaim}
                  </span>
                  <ArrowRight size={15} />
                </button>
              )}
              {studyIdx >= 0 && (
                <button
                  className="cross-pill"
                  onClick={() =>
                    open({ moduleTab: 0, moduleIndex: studyIdx })
                  }
                >
                  <BookOpen size={15} />
                  <span>
                    <small>Historical Framework</small>
                    {studies[studyIdx].cultureOrRegime} ·{" "}
                    {studies[studyIdx].coreTrope}
                  </span>
                  <ArrowRight size={15} />
                </button>
              )}
              {matchingFlow && (
                <button
                  className="cross-pill"
                  onClick={() => route(matchingFlow)}
                >
                  <Route size={15} />
                  <span>
                    <small>Show migration corridor</small>
                    {matchingFlow.name}
                  </span>
                  <ArrowRight size={15} />
                </button>
              )}
            </div>
          )}
          {(e.category === "antisemitism" ||
            [
              "lateran",
              "october",
              "vote75",
              "partition",
              "nuremberg",
              "paper",
              "alhambra",
              "six",
            ].includes(e.id)) && (
            <button className="text-link" onClick={() => open("module")}>
              What Israel Is Up Against <ArrowRight />
            </button>
          )}
          <Reflect guidance={e.reflectionGuidance}>
            {sensitive
              ? "How do a survivor’s account and a mission report differ in scope?"
              : e.category === "battle"
                ? "Which decision changed the outcome, and how did it affect the communities nearby?"
                : e.category === "aliyah"
                  ? "Which factors shaped the decision to leave, and which shaped the choice of destination?"
                  : e.category === "edict"
                    ? "Who could enforce this measure, and what evidence would show its effects?"
                    : "Which part of this account can the surviving evidence establish most directly? What remains uncertain?"}
          </Reflect>
          {sensitive && (
            <p className="advice">
              Content notice · External archives may contain graphic accounts of
              violence, including sexual violence. The commission and legal
              project are independent inquiries. Written submissions are their
              authors’ evidence.
            </p>
          )}
          <References records={e.citations} media={e.explainerMedia} />
          <div className="drawer-pager">
            <button onClick={() => select(prevEv)}>
              <ChevronLeft size={16} />
              <span>
                <small>Previous · {date(prevEv.yearStart)}</small>
                {prevEv.title}
              </span>
            </button>
            <button onClick={() => select(nextEv)}>
              <span>
                <small>Next · {date(nextEv.yearStart)}</small>
                {nextEv.title}
              </span>
              <ChevronRight size={16} />
            </button>
          </div>
        </>
      );
    } else if ("flow" in view) {
      const f = view.flow;
      title = "Migration route";
      body = (
        <>
          <div className="eyebrow">
            {date(f.yearStart)} – {date(f.yearEnd)} · {f.cause}
          </div>
          <h2>{f.name}</h2>
          <p>{f.summary}</p>
          {f.estimatedPopulation && (
            <h3>
              About {f.estimatedPopulation.toLocaleString("en-US")} across the
              wave
            </h3>
          )}
          <p>
            Arrows show representative corridors. Population estimates cover the
            broader movement and draw on multiple archives where available.
          </p>
          <button className="cta" onClick={() => route(f)}>
            Show route on map <ArrowRight />
          </button>
          <Reflect guidance={f.reflectionGuidance}>
            Which other destinations might be missing from this single corridor?
          </Reflect>
          <References records={f.citations} />
        </>
      );
    } else {
      const p = view.place;
      title = "Map notes";
      body = (
        <>
          {p.status && <div className="eyebrow">{p.status}</div>}
          <h2>{p.name}</h2>
          <p>{p.notes}</p>
          <h3>Religious &amp; civic context</h3>
          <p>{p.religionDominant}</p>
          <p>
            Atlas polygons are curated historical sketches illustrating selected
            political control, administered areas, or diplomatic proposals. They
            are unsuitable for legal determinations.
          </p>
          <button className="text-link" onClick={() => open("about")}>
            Map method &amp; credits <ArrowRight />
          </button>
        </>
      );
    }
  } else if (view === "journeys") {
    title = "Guided Journeys";
    body = (
      <>
        <h2>Choose a journey</h2>
        <p>
          Scroll on the map or use the chapter stepper to explore curated themes
          across centuries.
        </p>
        {journeys.map((j, i) => {
          const lead = artInfo(byId(j.steps[0][0]));
          return (
            <button
              className="story-tile"
              key={j.title}
              onClick={() => begin(i)}
            >
              <div className="art-frame tile-art">
                <img src={lead.src} alt="" />
              </div>
              <div>
                <div className="eyebrow">
                  <BookOpen />
                  {j.steps.length} chapters
                </div>
                <h3>{j.title}</h3>
                <p>{j.description}</p>
                <span className="text-link">
                  Begin journey <ArrowRight />
                </span>
              </div>
            </button>
          );
        })}
      </>
    );
  } else if (isModule) {
    title = "What Israel Is Up Against";
    body = <Module initial={view === "trends" ? 2 : 0} />;
  } else if (view === "about") {
    title = "About the atlas";
    body = (
      <>
        <h2>The Journey of the Nation of Israel</h2>
        <p>
          Move the timeline to explore 90 primary-sourced records from 1200 BCE
          to the present. Dates before the common era count down to 1 BCE,
          followed by 1 CE. Use the arrow keys to move by year, Space to play or
          pause, and ⌘K / Ctrl+K for unified search.
        </p>
        <h3>Reading the map</h3>
        <p>
          Gold-outlined areas highlight Israelite, Judean, Hasmonean, or modern
          Israeli sovereignty. Diagonal hatching indicates administered or
          non-sovereign military control (1948–present), and dashed outlines
          show unimplemented proposals such as UN Resolution 181 (1947).
        </p>
        <p>
          Nearby battle and edict markers show turning points within 140 years
          on the Antiquity scale and 6 years on the Modern scale. Religious
          centers mark historic hubs from their introduction without implying
          continuous majority. Migration arrows are color-coded by cause
          (Aliyah, Expulsion, Flight, Voluntary).
        </p>
        <button className="text-link" onClick={() => open("routes")}>
          Browse all 18 migration routes <ArrowRight />
        </button>
        <h3>Cartography &amp; illustrations</h3>
        <p>
          Terrain from Mapzen Terrain Tiles via AWS Open Data, including SRTM,
          ETOPO1, and GMTED2010. Coastlines from Natural Earth. Hydrography,
          graticule, and historical outlines rendered locally. Period artworks
          are illustrative museum reconstructions excluded from the archival
          evidence corpus.
        </p>
        <References
          records={sources.filter((s) =>
            ["gil", "hist", "battle", "mfa_arm"].includes(s.id),
          )}
        />
      </>
    );
  } else if (view === "routes") {
    title = "Migration routes";
    body = (
      <>
        <p>
          Select any corridor to view primary demographic sources and render its
          directional arc on the Diaspora map.
        </p>
        {migrations.map((f) => (
          <button
            className="result"
            key={f.id}
            onClick={() => open({ flow: f })}
          >
            <span>
              {f.name}
              <small>
                {date(f.yearStart)}–{date(f.yearEnd)} · {f.cause}
                {f.estimatedPopulation
                  ? ` · ~${f.estimatedPopulation.toLocaleString("en-US")}`
                  : ""}
              </small>
            </span>
            <ChevronRight />
          </button>
        ))}
      </>
    );
  } else if (view === "library") {
    title = "Source library";
    const verifiedCount = sources.filter((s) => s.status === "verified").length;
    const result = sources.filter(
      (s) =>
        (tierFilter === 0 || s.sourceTier === tierFilter) &&
        matches(s.title + " " + s.publisher + " " + (s.excerpt || "")),
    );
    body = (
      <>
        <h2>Sources &amp; method</h2>
        <p>
          Tier 1 covers primary texts, inscriptions, treaties, and testimony.
          Tier 2 covers institutional research and demographic series. Tier 3
          covers specialist scholarship. Tier 4 separates commentary and video
          explainers. ({verifiedCount} of {sources.length} catalog entries carry
          verified online archives.)
        </p>
        <label className="field">
          <Search />
          <input
            placeholder="Search 134 primary &amp; institutional sources"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <div className="tier-pills" role="group" aria-label="Filter by tier">
          {[
            [0, "All"],
            [1, "Tier 1 · Primary"],
            [2, "Tier 2 · Research"],
            [3, "Tier 3 · Scholarship"],
            [4, "Tier 4 · Media"],
          ].map(([t, lbl]) => (
            <button
              key={t}
              aria-pressed={tierFilter === t}
              onClick={() => setTierFilter(t as number)}
            >
              {lbl}
            </button>
          ))}
        </div>
        <References
          records={result.filter((c) => c.sourceTier < 4)}
          media={result.filter((c) => c.sourceTier === 4)}
        />
      </>
    );
  } else {
    title = view === "saved" ? "Saved events" : "Search atlas";
    const eventResults = events.filter(
      (e) =>
        (view !== "saved" || saved.includes(e.id)) &&
        matches(
          [
            e.title,
            e.region,
            e.summary,
            e.category,
            date(e.yearStart),
            e.primarySourceQuote || "",
          ].join(" "),
        ) &&
        (category === "All" || e.category === category) &&
        (topic === "All periods" ||
          (topic === "Modern") === e.yearStart >= 1881),
    );
    const hasQuery = view === "search" && query.trim().length >= 2;
    const claimResults = hasQuery
      ? claims.filter((c) =>
          matches(c.commonClaim + " " + c.category + " " + c.historicalReality),
        )
      : [];
    const studyResults = hasQuery
      ? studies.filter((s) =>
          matches(
            s.cultureOrRegime + " " + s.coreTrope + " " + s.historicalOrigin,
          ),
        )
      : [];
    const flowResults = hasQuery
      ? migrations.filter((f) =>
          matches(f.name + " " + f.cause + " " + f.summary),
        )
      : [];
    const journeyResults = hasQuery
      ? journeys.filter((j) => matches(j.title + " " + j.description))
      : [];

    body = (
      <>
        {view === "search" && (
          <>
            <label className="field">
              <Search />
              <input
                autoFocus
                placeholder="Search events, places, years, claims, routes..."
                value={query}
                onChange={(e) => search(e.target.value)}
              />
            </label>
            <div className="filters">
              <select
                aria-label="Event category"
                value={category}
                onChange={(e) => filter(e.target.value)}
              >
                {["All", ...new Set(events.map((e) => e.category))].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
              <select
                aria-label="Time period"
                value={topic}
                onChange={(e) => pick(e.target.value)}
              >
                {["All periods", "Antiquity", "Modern"].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
              <button onClick={() => open("routes")}>
                Routes <ArrowRight />
              </button>
            </div>
          </>
        )}
        {eventResults.length === 0 &&
        claimResults.length === 0 &&
        studyResults.length === 0 &&
        flowResults.length === 0 &&
        journeyResults.length === 0 ? (
          <p>
            {view === "saved"
              ? "Use the bookmark on an event to save it on this device."
              : "No matching records. Try another place, date, claim, or category."}
          </p>
        ) : (
          <div className="eyebrow">
            {eventResults.length} {eventResults.length === 1 ? "event" : "events"}
          </div>
        )}
        {eventResults.map((e) => (
          <button key={e.id} className="result" onClick={() => select(e)}>
            <span>
              {e.title}
              <small>
                {date(e.yearStart)} · {e.region} · {e.category}
              </small>
            </span>
            <ChevronRight />
          </button>
        ))}
        {claimResults.length > 0 && (
          <>
            <div className="eyebrow search-group">Claims vs. Primary Records</div>
            {claimResults.map((c) => (
              <button
                key={c.id}
                className="result secondary"
                onClick={() =>
                  open({ moduleTab: 1, moduleIndex: claims.indexOf(c) })
                }
              >
                <span>
                  {c.commonClaim}
                  <small>{c.category}</small>
                </span>
                <ChevronRight />
              </button>
            ))}
          </>
        )}
        {studyResults.length > 0 && (
          <>
            <div className="eyebrow search-group">Historical Frameworks</div>
            {studyResults.map((s) => (
              <button
                key={s.id}
                className="result secondary"
                onClick={() =>
                  open({ moduleTab: 0, moduleIndex: studies.indexOf(s) })
                }
              >
                <span>
                  {s.cultureOrRegime} · {s.coreTrope}
                  <small>{s.era}</small>
                </span>
                <ChevronRight />
              </button>
            ))}
          </>
        )}
        {flowResults.length > 0 && (
          <>
            <div className="eyebrow search-group">Migration Corridors</div>
            {flowResults.map((f) => (
              <button
                key={f.id}
                className="result secondary"
                onClick={() => open({ flow: f })}
              >
                <span>
                  {f.name}
                  <small>
                    {date(f.yearStart)}–{date(f.yearEnd)} · {f.cause}
                  </small>
                </span>
                <ChevronRight />
              </button>
            ))}
          </>
        )}
        {journeyResults.length > 0 && (
          <>
            <div className="eyebrow search-group">Guided Journeys</div>
            {journeyResults.map((j) => (
              <button
                key={j.title}
                className="result secondary"
                onClick={() => begin(journeys.indexOf(j))}
              >
                <span>
                  {j.title}
                  <small>{j.steps.length} chapters</small>
                </span>
                <ChevronRight />
              </button>
            ))}
          </>
        )}
      </>
    );
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="drawer-title"
      className={isModule ? "module" : ""}
      onCancel={(e) => {
        e.preventDefault();
        open(null);
      }}
      onPointerDown={(e) => {
        pressedOutside.current = outsideDialog(e);
      }}
      onPointerUp={(e) => {
        if (pressedOutside.current && outsideDialog(e)) open(null);
        pressedOutside.current = false;
      }}
    >
      <section className="sheet">
        <div className="sheet-head">
          <h2 id="drawer-title">{title}</h2>
          <button title="Close" aria-label="Close" onClick={() => open(null)}>
            <X />
          </button>
        </div>
        <div className="sheet-body">{body}</div>
      </section>
    </dialog>
  );
}
