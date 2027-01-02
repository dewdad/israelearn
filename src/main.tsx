import { createRoot } from "react-dom/client";
import { useState, useEffect, useRef, useMemo } from "react";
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
  Share2,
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
  categoryLayer,
  eventMatchesLayers,
  filterEvents,
  specific,
  approximate,
  date,
  present,
  migrations,
  populationAt,
  type Layers,
} from "./catalog";
import { artInfo } from "./art";
import type { HistoricalEvent } from "./schema";
import AtlasMap from "./Map";
import Timeline from "./Timeline";
import Drawer, { type View } from "./Drawer";

const layerIcons = [Shield, Church, Swords, ScrollText, Route];
const layerColors = ["#edc275", "#bc9ee7", "#e18778", "#82b4e4", "#6fcbb0"];

const isMigrationEvent = (e: HistoricalEvent) =>
  e.category === "aliyah" || ["fall", "return", "alhambra"].includes(e.id);

const isDistant = (e: HistoricalEvent) => {
  const [lon, lat] = e.coordinates;
  return lon < 32 || lon > 38 || lat < 29 || lat > 35;
};

function initialFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const jParam = params.get("journey");
  const jIdx = jParam !== null ? Number(jParam) : NaN;
  if (!Number.isNaN(jIdx) && journeys[jIdx]) {
    const sParam = Number(params.get("step") || 0);
    const stepIdx = Math.max(
      0,
      Math.min(journeys[jIdx].steps.length - 1, Number.isNaN(sParam) ? 0 : sParam),
    );
    const ev = byId(journeys[jIdx].steps[stepIdx][0]);
    return {
      event: ev,
      year: ev.yearStart,
      wide:
        params.get("map") === "diaspora" ||
        specific(ev).Migrations ||
        ev.coordinates[0] < 32 ||
        ev.coordinates[0] > 38,
      story: jIdx,
      chapter: stepIdx,
      filters: specific(ev),
      view: null as View,
    };
  }
  const evId = params.get("event");
  const evMatch = evId ? events.find((x) => x.id === evId) : undefined;
  const yrParam = params.get("year");
  const yrNum = yrParam !== null ? Number(yrParam) : NaN;
  const validYr =
    !Number.isNaN(yrNum) && yrNum !== 0 && yrNum >= -1200 && yrNum <= present
      ? yrNum
      : null;

  const ev =
    evMatch ??
    (validYr !== null ? nearest(validYr) : undefined) ??
    byId("temple");
  const yr = validYr ?? ev.yearStart;
  const distant = isDistant(ev);

  const viewParam = params.get("view");
  const validViews = [
    "search",
    "library",
    "saved",
    "journeys",
    "module",
    "trends",
    "about",
    "routes",
  ];
  const initialView: View =
    viewParam && validViews.includes(viewParam) ? (viewParam as View) : null;

  return {
    event: ev,
    year: yr,
    wide: params.get("map") === "diaspora" || distant,
    story: null as number | null,
    chapter: 0,
    filters: defaults,
    view: initialView,
  };
}

function App() {
  const init = useRef(initialFromUrl()).current;
  const [event, select] = useState<HistoricalEvent>(init.event);
  const [year, dateTo] = useState<number>(init.year);
  const [wide, broaden] = useState<boolean>(init.wide);
  const preferredWide = useRef(init.wide);
  const [filters, filter] = useState(init.filters);
  const savedFilters = useRef<Layers | null>(null);
  const [reset, recenter] = useState(0);
  const [playing, play] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [view, setView] = useState<View>(init.view);
  const [toast, setToast] = useState<string | null>(null);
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
  const [story, start] = useState<number | null>(init.story);
  const [chapter, setChapter] = useState(init.chapter);
  const scrolling = useRef(0);
  const journey = story === null ? null : journeys[story];
  const visibleEvents = useMemo(() => filterEvents(filters), [filters]);
  const timelineEvents = journey ? events : visibleEvents;
  const marked = saved.includes(event.id);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2400);
  }

  function shareEvent(e: HistoricalEvent) {
    const url = new URL(window.location.href);
    url.search = `?event=${encodeURIComponent(e.id)}`;
    navigator.clipboard?.writeText(url.toString()).catch(() => {});
    notify(`Link copied for ${e.title}`);
  }

  useEffect(() => {
    document.title = `${event.title} (${date(event.yearStart)}) — Israel Atlas`;
  }, [event]);

  useEffect(() => {
    const url = new URL(window.location.href);
    const params = new URLSearchParams();
    if (story !== null) {
      params.set("journey", String(story));
      params.set("step", String(chapter));
    } else if (event.id !== "temple" || year !== -960) {
      params.set("event", event.id);
      if (year !== event.yearStart) params.set("year", String(year));
    }
    if (wide) params.set("map", "diaspora");
    if (typeof view === "string") params.set("view", view);
    const nextSearch = params.toString() ? `?${params.toString()}` : "";
    if (url.search !== nextSearch) {
      url.search = nextSearch;
      window.history.replaceState(null, "", url.toString());
    }
  }, [event, year, wide, story, chapter, view]);

  function open(v: View) {
    play(false);
    setView(v);
    navOpen(false);
  }

  function exitJourney(nextView: View = null) {
    start(null);
    filter(savedFilters.current ?? defaults);
    savedFilters.current = null;
    if (nextView !== null) open(nextView);
  }

  function jump(
    e: HistoricalEvent,
    y = e.yearStart,
    auto = false,
    activeFilters: Layers = filters,
  ) {
    if (!auto) {
      play(false);
      if (story !== null) {
        start(null);
        savedFilters.current = null;
      }
      minimize(false);
    }
    select(e);
    dateTo(y);
    setView(null);
    navOpen(false);
    broaden(
      isDistant(e) ||
        (activeFilters.Migrations && isMigrationEvent(e)) ||
        preferredWide.current,
    );
    if (e !== event || !auto) recenter((n) => n + 1);
  }

  function pickEvent(e: HistoricalEvent) {
    const baseFilters =
      story !== null ? (savedFilters.current ?? defaults) : filters;
    const requiredLayer = categoryLayer[e.category];
    const nextFilters = baseFilters[requiredLayer]
      ? baseFilters
      : { ...baseFilters, [requiredLayer]: true };
    if (story !== null) {
      start(null);
      savedFilters.current = null;
    }
    if (nextFilters !== filters) filter(nextFilters);
    jump(e, e.yearStart, false, nextFilters);
  }

  function toggleLayer(l: (typeof layers)[number]) {
    const nextFilters = { ...filters, [l]: !filters[l] };
    filter(nextFilters);
    const nextVisible = filterEvents(nextFilters);
    let target = event;
    let targetYear = year;
    if (story === null) {
      if (!nextVisible.length) {
        play(false);
      } else if (!eventMatchesLayers(event, nextFilters)) {
        const match = nearest(year, nextVisible);
        if (match) {
          target = match;
          targetYear = match.yearStart;
          play(false);
          select(match);
          dateTo(match.yearStart);
          recenter((n) => n + 1);
        }
      }
    }
    if (l === "Migrations") {
      const hasFlowAtTarget = migrations.some(
        (f) => f.yearStart <= targetYear && targetYear <= f.yearEnd,
      );
      broaden(
        (nextFilters.Migrations &&
          (hasFlowAtTarget || isMigrationEvent(target))) ||
          preferredWide.current ||
          isDistant(target),
      );
    } else if (target !== event) {
      broaden(
        isDistant(target) ||
          (nextFilters.Migrations && isMigrationEvent(target)) ||
          preferredWide.current,
      );
    }
  }

  function go(y: number, auto = false) {
    const list = journey ? events : visibleEvents;
    const match = nearest(y, list);
    if (!match) {
      if (!auto) {
        play(false);
        minimize(false);
      }
      dateTo(y);
      setView(null);
      navOpen(false);
      return;
    }
    jump(match, y, auto);
  }

  function advance(i: number, n: number) {
    const j = journeys[i];
    if (n >= j.steps.length) {
      exitJourney("journeys");
      return;
    }
    if (n < 0) return;
    if (story === null && savedFilters.current === null) {
      savedFilters.current = filters;
    }
    const e = byId(j.steps[n][0]);
    const nextLayers = specific(e);
    play(false);
    minimize(false);
    select(e);
    dateTo(e.yearStart);
    setView(null);
    navOpen(false);
    filter(nextLayers);
    start(i);
    setChapter(n);
    broaden(
      nextLayers.Migrations || e.coordinates[0] < 32 || e.coordinates[0] > 38,
    );
    recenter((k) => k + 1);
  }

  function step(d: number) {
    if (story !== null) {
      advance(story, chapter + d);
      return;
    }
    if (!visibleEvents.length) return;
    const idx = visibleEvents.indexOf(event);
    if (idx === -1) {
      const match = nearest(year, visibleEvents);
      if (match) jump(match);
      return;
    }
    jump(visibleEvents[(idx + d + visibleEvents.length) % visibleEvents.length]);
  }

  function toggle() {
    let list = timelineEvents;
    if (story !== null) {
      const restored = savedFilters.current ?? defaults;
      exitJourney();
      list = filterEvents(restored);
    }
    if (!list.length) return;
    if (year === present) jump(list[0], list[0].yearStart, true);
    play(!playing);
  }

  useEffect(() => {
    if (!playing) return;
    if (!timelineEvents.length) {
      play(false);
      return;
    }
    const idx = timelineEvents.indexOf(event);
    const next =
      idx >= 0
        ? timelineEvents[idx + 1]
        : timelineEvents.find((e) => e.yearStart > year);
    if (year === present) {
      play(false);
      return;
    }
    const baseDelay =
      year === event.yearStart ? 1100 : year < 1881 ? 70 : 240;
    const id = setTimeout(() => {
      const t = Math.min(present, year + (year < 1881 ? 5 : 1));
      if (next && next.yearStart <= t) jump(next, next.yearStart, true);
      else go(t === 0 ? 1 : t, true);
    }, Math.round(baseDelay / speed));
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
    journey || view === "journeys"
      ? 1
      : view === "module" ||
          view === "trends" ||
          (typeof view === "object" && view !== null && "moduleTab" in view)
        ? 2
        : 0;
  const info = artInfo(event);
  const pop = populationAt(year);
  const stepItem = journey?.steps[chapter];

  return (
    <div className="app">
      <a href="#atlas-main" className="skip-link visually-hidden">
        Skip to interactive map
      </a>
      <header>
        <button
          className="brand"
          title="The Journey of the Nation of Israel"
          onClick={() => {
            savedFilters.current = null;
            filter(defaults);
            preferredWide.current = false;
            jump(byId("temple"), -960, false, defaults);
            broaden(false);
          }}
        >
          <img src={`${import.meta.env.BASE_URL}star.svg`} alt="" />
          Israel Atlas
        </button>
        <nav aria-label="Primary" className={nav ? "shown" : ""}>
          <button
            className={activeNav === 0 ? "active" : ""}
            onClick={() => {
              if (story !== null) exitJourney();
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
            aria-label="Map notes"
            onClick={() => open("about")}
          >
            <Info />
          </button>
          <button
            className="hamb"
            title="Menu"
            aria-label="Menu"
            aria-expanded={nav}
            onClick={() => navOpen(!nav)}
          >
            {nav ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <main
        id="atlas-main"
        tabIndex={-1}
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
            if (e !== event) pickEvent(e);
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
                  onClick={() => toggleLayer(l)}
                >
                  {(() => {
                    const Icon = layerIcons[i];
                    return <Icon style={{ color: layerColors[i] }} />;
                  })()}
                  {l}
                  <i />
                </button>
              ))}
              {!journey && visibleEvents.length < events.length && (
                <button className="note" onClick={() => filter(defaults)}>
                  Showing {visibleEvents.length} of {events.length} events ·
                  Show all
                </button>
              )}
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
            <div className="art">
              <img src={info.src} alt={info.alt} />
              <button
                className="hide-card"
                title="Collapse event"
                aria-label="Collapse event"
                onClick={() => minimize(true)}
              >
                <PanelLeftClose size={17} />
              </button>
              <button
                className="share-card"
                title="Copy link to event"
                aria-label="Copy link to event"
                onClick={() => shareEvent(event)}
              >
                <Share2 size={16} />
              </button>
              <button
                className={"save " + (marked ? "marked" : "")}
                title={marked ? "Remove bookmark" : "Bookmark event"}
                aria-label={marked ? "Remove bookmark" : "Bookmark event"}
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
                aria-label="Previous"
                disabled={
                  story !== null ? chapter === 0 : visibleEvents.length === 0
                }
                onClick={() => step(-1)}
              >
                <ChevronLeft />
              </button>
              {journey ? (
                <button className="exit" onClick={() => exitJourney()}>
                  Exit journey <X size={13} />
                </button>
              ) : (
                <button className="eventlist" onClick={() => open("search")}>
                  {visibleEvents.length === 0 ? (
                    <>
                      0 matching <span>of {events.length}</span>
                    </>
                  ) : (
                    <>
                      Event{" "}
                      {visibleEvents.indexOf(event) >= 0
                        ? visibleEvents.indexOf(event) + 1
                        : "–"}{" "}
                      <span>
                        of {visibleEvents.length}
                        {visibleEvents.length < events.length
                          ? " filtered"
                          : ""}
                      </span>
                    </>
                  )}
                </button>
              )}
              <button
                title="Next"
                aria-label="Next"
                disabled={story === null && visibleEvents.length === 0}
                onClick={() => step(1)}
              >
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
        {journey && stepItem && (
          <div className="chapter panel">
            <div className="chapter-top">
              <button
                title="Exit journey"
                aria-label="Exit journey"
                onClick={() => exitJourney()}
              >
                <X size={16} />
              </button>
              <div className="chapter-dots" role="group" aria-label="Chapters">
                {journey.steps.map((s, idx) => (
                  <button
                    key={s[0]}
                    className={idx === chapter ? "active" : ""}
                    title={`Chapter ${idx + 1}: ${s[1]}`}
                    aria-label={`Chapter ${idx + 1}: ${s[1]}`}
                    aria-current={idx === chapter ? "step" : undefined}
                    onClick={() => advance(story!, idx)}
                  />
                ))}
              </div>
              <b>{stepItem[1]}</b>
              <button className="chapter-next" onClick={() => step(1)}>
                <ChevronsDown size={16} />
                {chapter === journey.steps.length - 1
                  ? "Finish"
                  : "Next chapter"}
              </button>
            </div>
            {stepItem[2] && <p className="chapter-note">{stepItem[2]}</p>}
          </div>
        )}
        <button className="about" onClick={() => open("about")}>
          <Info size={13} />
          Map notes &amp; credits
        </button>
        {year >= 1939 && (
          <button className="population panel" onClick={() => open("trends")}>
            {pop.count} ({pop.label}) · Jews in the land
          </button>
        )}
        {toast && (
          <div className="toast panel" role="status" aria-live="polite">
            {toast}
          </div>
        )}
      </main>
      <Timeline
        year={year}
        events={timelineEvents}
        go={go}
        playing={playing}
        step={step}
        toggle={toggle}
        speed={speed}
        onSpeed={setSpeed}
      />
      {view && (
        <Drawer
          key={
            typeof view === "string"
              ? view
              : "moduleTab" in view
                ? `mod-${view.moduleTab}-${view.moduleIndex ?? 0}`
                : Object.keys(view)[0]
          }
          view={view}
          open={open}
          saved={saved}
          select={(e) => pickEvent(e)}
          route={(f) => {
            const nextFilters = { ...filters, Migrations: true };
            filter(nextFilters);
            const match = nearest(f.yearStart, filterEvents(nextFilters));
            if (match) jump(match, f.yearStart, false, nextFilters);
            else dateTo(f.yearStart);
            broaden(true);
          }}
          begin={(i) => advance(i, 0)}
          onShare={shareEvent}
        />
      )}
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
