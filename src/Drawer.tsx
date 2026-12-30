import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  BookOpen,
  PlayCircle,
  X,
  Search,
  Lightbulb,
  LibraryBig,
} from "lucide-react";
import type { Citation } from "./schema";
import {
  events,
  art,
  byId,
  approximate,
  date,
  journeys,
  sources,
  migrations,
} from "./catalog";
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
export function Reflect({ children }: { children: ReactNode }) {
  return (
    <div className="reflection">
      <h4>
        <Lightbulb />
        Test your understanding
      </h4>
      {children}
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
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, search] = useState("");
  const [category, filter] = useState("All");
  const [topic, pick] = useState("All periods");
  useEffect(() => {
    const d = dialog.current!;
    d.showModal();
    d.querySelector("input")?.focus();
    return () => d.close();
  }, []);
  const module = view === "module" || view === "trends";
  const matches = (t: string) =>
    t.toLowerCase().includes(query.toLowerCase().trim());
  let title: string, body: ReactNode;
  if (typeof view === "object") {
    if ("event" in view) {
      const e = view.event;
      title = "Event record";
      const sensitive = e.id === "october";
      body = (
        <>
          <div
            className={"art " + art(e)}
            aria-label="Illustration of the period"
            role="img"
          />
          <small className="caption">
            Illustration of the period · artistic reconstruction
          </small>
          <div className="eyebrow">
            {approximate(e)}
            {date(e.yearStart)}
            {e.yearEnd ? " – " + date(e.yearEnd) : ""} <i />
            {e.region}
          </div>
          <h2>{e.title}</h2>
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
          <Reflect>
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
            Arrows show representative endpoints. The estimate covers the
            movement as a whole.
          </p>
          <button className="cta" onClick={() => route(f)}>
            Show route <ArrowRight />
          </button>
          <Reflect>
            Which other destinations might be missing from this route?
          </Reflect>
          <References records={f.citations} />
        </>
      );
    } else {
      const p = view.place;
      title = "Map notes";
      body = (
        <>
          <h2>{p.name}</h2>
          <p>{p.notes}</p>
          <h3>Religious context</h3>
          <p>{p.religionDominant}</p>
          <p>
            Atlas polygons are interpretive sketches. They omit local enclaves
            and are unsuitable for measuring territory or deciding legal status.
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
          Scroll on the map or use the arrows to advance through each chapter.
        </p>
        {journeys.map((j, i) => (
          <button className="story-tile" key={j.title} onClick={() => begin(i)}>
            <div className={"art " + art(byId(j.steps[0][0]))} />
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
        ))}
      </>
    );
  } else if (module) {
    title = "What Israel Is Up Against";
    body = <Module initial={view === "trends" ? 2 : 0} />;
  } else if (view === "about") {
    title = "About the atlas";
    body = (
      <>
        <h2>The Journey of the Nation of Israel</h2>
        <p>
          Move the timeline to see the most recent featured event. Dates before
          the common era count down to 1 BCE, followed by 1 CE. Use the arrow
          keys to move by year and Space to play or pause.
        </p>
        <h3>Reading the map</h3>
        <p>
          Colored areas sketch selected centers of power. Boundaries are
          generalized editorial reconstructions based on the historical works
          listed below. They are especially uncertain for the united monarchy. A
          snapshot remains until the next change, and modern outlines omit many
          local distinctions.
        </p>
        <p>
          Battle and edict markers show nearby turning points within 140 years
          on the earlier scale and six years on the modern scale. The large
          marker is the featured event. Religious sites indicate selected
          centers from their introduction, without implying continuous activity
          or a local majority. Arrows show selected active migrations.
        </p>
        <button className="text-link" onClick={() => open("routes")}>
          Browse migration routes <ArrowRight />
        </button>
        <h3>Cartography &amp; illustrations</h3>
        <p>
          Terrain from Mapzen Terrain Tiles via AWS Open Data, including SRTM,
          ETOPO1 and GMTED2010. Coastlines from Natural Earth. Relief and labels
          rendered locally. Base geography reflects modern terrain. AI-generated
          period illustrations are interpretive and are excluded from the
          evidence.
        </p>
        <References
          records={sources.filter((s) =>
            ["gil", "hist", "battle"].includes(s.id),
          )}
        />
      </>
    );
  } else if (view === "routes") {
    title = "Migration routes";
    body = (
      <>
        {migrations.map((f) => (
          <button
            className="result"
            key={f.id}
            onClick={() => open({ flow: f })}
          >
            <span>
              {f.name}
              <small>
                {date(f.yearStart)} · {f.cause}
              </small>
            </span>
            <ChevronRight />
          </button>
        ))}
      </>
    );
  } else if (view === "library") {
    title = "Source library";
    const result = sources.filter((s) => matches(s.title + " " + s.publisher));
    body = (
      <>
        <h2>Sources &amp; method</h2>
        <p>
          Tier 1 includes documents, testimony, objects and official records.
          Tier 2 includes institutional research and statistical collections.
          Tier 3 includes historical scholarship. Check each author’s scope,
          edition and perspective. Print references appear without links.
        </p>
        <label className="field">
          <Search />
          <input
            placeholder="Search sources"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <References
          records={result.filter((c) => c.sourceTier < 4)}
          media={result.filter((c) => c.sourceTier === 4)}
        />
      </>
    );
  } else {
    title = view === "saved" ? "Saved events" : "Search atlas";
    const result = events.filter(
      (e) =>
        (view !== "saved" || saved.includes(e.id)) &&
        matches(
          [e.title, e.region, e.summary, e.category, date(e.yearStart)].join(
            " ",
          ),
        ) &&
        (category === "All" || e.category === category) &&
        (topic === "All periods" ||
          (topic === "Modern") === e.yearStart >= 1881),
    );
    body = (
      <>
        {view === "search" && (
          <>
            <label className="field">
              <Search />
              <input
                autoFocus
                placeholder="Search events, places or years"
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
        {result.length === 0 ? (
          <p>
            {view === "saved"
              ? "Use the bookmark on an event to save it on this device."
              : "No matching events. Try another place, date or category."}
          </p>
        ) : (
          <div className="eyebrow">{result.length} events</div>
        )}
        {result.map((e) => (
          <button key={e.id} className="result" onClick={() => select(e)}>
            <span>
              {e.title}
              <small>
                {date(e.yearStart)} · {e.region}
              </small>
            </span>
            <ChevronRight />
          </button>
        ))}
      </>
    );
  }
  return (
    <dialog
      ref={dialog}
      className={module ? "module" : ""}
      onCancel={() => open(null)}
      onClick={(e) => {
        if (e.target === dialog.current) open(null);
      }}
    >
      <section className="sheet">
        <div className="sheet-head">
          {title}
          <button title="Close" onClick={() => open(null)}>
            <X />
          </button>
        </div>
        <div className="sheet-body">{body}</div>
      </section>
    </dialog>
  );
}
