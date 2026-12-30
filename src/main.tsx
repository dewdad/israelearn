import { createRoot } from "react-dom/client";
import { useState, useEffect, useRef } from "react";
import {
  ArrowRight,
  Bookmark,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Layers3,
  Map as MapIcon,
  Globe2,
  Swords,
  ScrollText,
  Route,
  Landmark,
  Search,
  MapPin,
  Compass,
  LibraryBig,
  Shield,
  Church,
  Info,
  Menu,
  X,
  PanelLeftOpen,
  PanelLeftClose,
  ChevronsDown,
} from "lucide-react";
import "@fontsource-variable/inter";
import "@fontsource-variable/source-serif-4";
import "@fontsource-variable/source-serif-4/wght-italic.css";
import "./style.css";
import {
  events,
  journeys,
  byId,
  nearest,
  defaults,
  layers,
  art,
  specific,
  approximate,
  date,
  present,
  migrations,
} from "./catalog";
import type { HistoricalEvent } from "./schema";
import AtlasMap from "./Map";
import Timeline from "./Timeline";
import Drawer, { type View } from "./Drawer";
const layerIcons = [Shield, Church, Swords, ScrollText, Route];
const layerColors = ["#edc275", "#bc9ee7", "#e18778", "#82b4e4", "#6fcbb0"];
function App() {
  const [event, select] = useState(() => byId("temple"));
  const [year, dateTo] = useState(event.yearStart);
  const [wide, broaden] = useState(false);
  const preferredWide = useRef(false);
  const [filters, filter] = useState(defaults);
  const [reset, recenter] = useState(0);
  const [playing, play] = useState(false);
  const [view, setView] = useState<View>(null);
  const [saved, save] = useState<string[]>(() => {
    try {
      const value = JSON.parse(localStorage.getItem("atlas-saved") || "[]");
      return Array.isArray(value) ? value : [];
    } catch {
      return [];
    }
  });
  const [fold, collapse] = useState(innerWidth < 1000);
  const [hide, minimize] = useState(false);
  const [nav, navOpen] = useState(false);
  const [story, start] = useState<number | null>(null);
  const [chapter, setChapter] = useState(0);
  const scrolling = useRef(0);
  const journey = story === null ? null : journeys[story];
  const marked = saved.includes(event.id);
  function open(v: View) {
    play(false);
    setView(v);
    navOpen(false);
  }
  function jump(e: HistoricalEvent, y = e.yearStart, auto = false) {
    if (!auto) {
      play(false);
      start(null);
      minimize(false);
    }
    select(e);
    dateTo(y);
    setView(null);
    navOpen(false);
    const [lon, lat] = e.coordinates;
    const distant = lon < 32 || lon > 38 || lat < 29 || lat > 35;
    broaden(distant || filters.Migrations || preferredWide.current);
    if (e !== event || !auto) recenter((n) => n + 1);
  }
  function go(y: number, auto = false) {
    jump(nearest(y), y, auto);
  }
  function advance(i: number, n: number) {
    const j = journeys[i];
    if (n >= j.steps.length) {
      start(null);
      open("journeys");
      return;
    }
    if (n < 0) return;
    const e = byId(j.steps[n][0]);
    jump(e);
    filter(specific(e));
    start(i);
    setChapter(n);
    broaden(
      specific(e).Migrations || e.coordinates[0] < 32 || e.coordinates[0] > 38,
    );
  }
  function step(d: number) {
    if (story !== null) {
      advance(story, chapter + d);
      return;
    }
    jump(events[(events.indexOf(event) + d + events.length) % events.length]);
  }
  function toggle() {
    if (story !== null) start(null);
    if (year === present) jump(events[0], -1200, true);
    play(!playing);
  }
  useEffect(() => {
    if (!playing) return;
    const next = events[events.indexOf(event) + 1];
    if (year === present) {
      play(false);
      return;
    }
    const id = setTimeout(
      () => {
        const t = Math.min(present, year + (year < 1881 ? 5 : 1));
        if (next && next.yearStart <= t) jump(next, next.yearStart, true);
        else go(t === 0 ? 1 : t, true);
      },
      year === event.yearStart ? 1100 : year < 1881 ? 70 : 240,
    );
    return () => clearTimeout(id);
  });
  useEffect(() => {
    const listener = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        open(null);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        open("search");
        return;
      }
      if (
        view ||
        e.target instanceof HTMLButtonElement ||
        e.target instanceof HTMLAnchorElement
      )
        return;
      if (e.code === "Space") {
        e.preventDefault();
        toggle();
      }
      if (e.target === document.body) {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          const d = e.key === "ArrowLeft" ? -1 : 1;
          go(Math.max(-1200, Math.min(present, year + d || d)));
        }
      }
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  });
  const currentFlow = migrations.find(
    (f) => f.yearStart <= year && year <= f.yearEnd,
  );
  const activeNav =
    journey || view === "journeys" ? 1 : view === "module" ? 2 : 0;
  return (
    <div className="app">
      <header>
        <button
          className="brand"
          title="The Journey of the Nation of Israel"
          onClick={() => {
            jump(byId("temple"));
            filter(defaults);
            preferredWide.current = false;
            broaden(false);
          }}
        >
          <img src={`${import.meta.env.BASE_URL}star.svg`} alt="" />
          Israel Atlas
        </button>
        <nav className={nav ? "shown" : ""}>
          <button
            className={activeNav === 0 ? "active" : ""}
            onClick={() => {
              start(null);
              open(null);
            }}
          >
            <Compass />
            Explore Atlas
          </button>
          <button
            className={activeNav === 1 ? "active" : ""}
            onClick={() => open("journeys")}
          >
            <BookOpen />
            Guided Journeys
          </button>
          <button
            className={activeNav === 2 ? "active" : ""}
            onClick={() => open("module")}
          >
            <Shield />
            What Israel Is Up Against
          </button>
        </nav>
        <div className="tools">
          <button
            title="Search atlas"
            className="search"
            onClick={() => open("search")}
          >
            <Search />
            <span>Search atlas</span>
            <kbd>⌘ K</kbd>
          </button>
          <button
            title="Saved events"
            aria-label="Saved events"
            onClick={() => open("saved")}
          >
            <Bookmark fill={saved.length ? "currentColor" : "none"} />
          </button>
          <button
            title="Source library"
            aria-label="Source library"
            onClick={() => open("library")}
          >
            <LibraryBig />
          </button>
          <button
            className="mobile-info"
            title="Map notes"
            onClick={() => open("about")}
          >
            <Info />
          </button>
          <button className="hamb" title="Menu" onClick={() => navOpen(!nav)}>
            {nav ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <main
        onWheel={(e) => {
          if (
            journey &&
            !view &&
            Math.abs(e.deltaY) > 15 &&
            Date.now() - scrolling.current > 750
          ) {
            scrolling.current = Date.now();
            step(Math.sign(e.deltaY));
          }
        }}
      >
        <AtlasMap
          year={year}
          event={event}
          wide={wide}
          layers={filters}
          reset={reset}
          story={!!journey}
          inspect={(e) => {
            if (e !== event) jump(e);
            open({ event: e });
          }}
          flow={(f) => open({ flow: f })}
          place={(p) => open({ place: p })}
        />
        <div className="switch maps panel">
          <button
            className={!wide ? "selected" : ""}
            onClick={() => {
              preferredWide.current = false;
              broaden(false);
              recenter((n) => n + 1);
            }}
          >
            <MapIcon />
            West Asia
          </button>
          <button
            className={wide ? "selected" : ""}
            onClick={() => {
              preferredWide.current = true;
              broaden(true);
              recenter((n) => n + 1);
            }}
          >
            <Globe2 />
            Diaspora
          </button>
        </div>
        <section className={"layerbox panel " + (fold ? "fold" : "")}>
          <button
            title="Map layers"
            className="layer-title"
            onClick={() => collapse(!fold)}
            aria-expanded={!fold}
          >
            <Layers3 />
            <span>Map layers</span>
            <ChevronDown size={16} />
          </button>
          {!fold && (
            <div className="layer-rows">
              {layers.map((l, i) => (
                <button
                  key={l}
                  role="switch"
                  aria-checked={filters[l]}
                  onClick={() => {
                    filter({ ...filters, [l]: !filters[l] });
                    if (l === "Migrations")
                      broaden(
                        !filters[l] ||
                          preferredWide.current ||
                          event.coordinates[0] < 32 ||
                          event.coordinates[0] > 38,
                      );
                  }}
                >
                  {(() => {
                    const Icon = layerIcons[i];
                    return <Icon style={{ color: layerColors[i] }} />;
                  })()}
                  {l}
                  <i />
                </button>
              ))}
              {filters.Migrations && (
                <button
                  className="note"
                  onClick={() =>
                    open(currentFlow ? { flow: currentFlow } : "routes")
                  }
                >
                  {currentFlow?.name ?? "No active route · Browse all"}{" "}
                  <ArrowRight size={13} />
                </button>
              )}
              {filters.Religions && (
                <small className="site-key">
                  <span>✡ Jewish</span> <span>✝ Christian</span>{" "}
                  <span>☾ Muslim</span>
                </small>
              )}
            </div>
          )}
        </section>
        <div className="north" aria-hidden="true">
          N
          <svg width="50" height="50" viewBox="0 0 60 60">
            <circle cx="30" cy="30" r="18" fill="none" stroke="currentColor" />
            <path
              d="M30 1 35 26 55 30 35 34 30 59 25 34 5 30 25 26Z"
              fill="currentColor"
            />
            <path
              d="M30 1V30L25 26ZM55 30H30L35 34ZM30 59V30L35 34ZM5 30H30L25 34Z"
              fill="#665945"
            />
          </svg>
        </div>
        {!hide ? (
          <article
            className={"event-card panel " + (journey ? "story" : "")}
            key={event.id}
          >
            <div
              className={"art " + art(event)}
              role="img"
              aria-label="Illustrative reconstruction of the period"
            >
              <button
                className="hide-card"
                title="Collapse event"
                onClick={() => minimize(true)}
              >
                <PanelLeftClose size={17} />
              </button>
              <button
                className={"save " + (marked ? "marked" : "")}
                title={marked ? "Remove bookmark" : "Bookmark event"}
                onClick={() => {
                  const n = marked
                    ? saved.filter((s) => s !== event.id)
                    : [...saved, event.id];
                  save(n);
                  try {
                    localStorage.setItem("atlas-saved", JSON.stringify(n));
                  } catch {
                    /* Session-only bookmarks if storage is unavailable. */
                  }
                }}
              >
                <Bookmark size={18} fill={marked ? "currentColor" : "none"} />
              </button>
            </div>
            <div className="copy">
              <div className="eyebrow">
                {journey ? (
                  <>
                    <BookOpen />
                    Chapter {chapter + 1} of {journey.steps.length}
                  </>
                ) : (
                  <>
                    <Landmark />
                    {approximate(event)}
                    {date(event.yearStart)} <i /> {event.category}
                  </>
                )}
              </div>
              <h1>{event.title}</h1>
              <div className="location">
                <MapPin />
                {event.region}
              </div>
              <p>{event.summary}</p>
              <button className="cta" onClick={() => open({ event })}>
                Explore event
                <ArrowRight />
              </button>
            </div>
            <div className="pager">
              <button
                title="Previous"
                disabled={!!journey && chapter === 0}
                onClick={() => step(-1)}
              >
                <ChevronLeft />
              </button>
              {journey ? (
                <button className="exit" onClick={() => start(null)}>
                  Exit journey <X size={13} />
                </button>
              ) : (
                <button className="eventlist" onClick={() => open("search")}>
                  Event {events.indexOf(event) + 1}{" "}
                  <span>of {events.length}</span>
                </button>
              )}
              <button title="Next" onClick={() => step(1)}>
                <ChevronRight />
              </button>
            </div>
          </article>
        ) : (
          <button
            className="restore panel"
            title="Show event"
            onClick={() => minimize(false)}
          >
            <PanelLeftOpen />
            <span>{event.title}</span>
          </button>
        )}
        {journey && (
          <div className="chapter panel">
            <button title="Exit journey" onClick={() => start(null)}>
              <X />
            </button>
            <b>{journey.steps[chapter][1]}</b>
            <button onClick={() => step(1)}>
              <ChevronsDown size={16} />
              {chapter === journey.steps.length - 1 ? "Finish" : "Next chapter"}
            </button>
          </div>
        )}
        <button className="about" onClick={() => open("about")}>
          <Info size={13} />
          Map notes &amp; credits
        </button>
        {year >= 1939 && (
          <button className="population panel" onClick={() => open("trends")}>
            {year >= 2025
              ? "7.2m · 2025"
              : year >= 2024
                ? "7.1m · 2024"
                : year >= 1970
                  ? "2.58m · 1970"
                  : year >= 1948
                    ? "650k · 1948"
                    : "449k · 1939"}{" "}
            Jews in the land
          </button>
        )}
      </main>
      <Timeline
        year={year}
        go={go}
        playing={playing}
        step={step}
        toggle={toggle}
      />
      {view && (
        <Drawer
          key={typeof view === "string" ? view : Object.keys(view)[0]}
          view={view}
          open={open}
          saved={saved}
          select={(e) => jump(e)}
          route={(f) => {
            go(f.yearStart);
            filter({ ...filters, Migrations: true });
            broaden(true);
          }}
          begin={(i) => advance(i, 0)}
        />
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
