import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  SkipBack,
  SkipForward,
  Play,
  Pause,
  Check,
  CalendarDays,
} from "lucide-react";
import { date, eras, present, nearest, categoryColors } from "./catalog";
import type { HistoricalEvent } from "./schema";

type Props = {
  year: number;
  events: HistoricalEvent[];
  go: (y: number) => void;
  step: (d: number) => void;
  playing: boolean;
  toggle: () => void;
  speed: number;
  onSpeed: (s: number) => void;
};

const eraTints = [
  "#e9c17d22",
  "#d5a45c22",
  "#9db97922",
  "#b581ae22",
  "#6fa79d22",
  "#ae8bca22",
  "#65ae9922",
  "#9c8ac122",
  "#be866822",
];

export default function Timeline({
  year,
  events: visibleEvents,
  go,
  step,
  playing,
  toggle,
  speed,
  onSpeed,
}: Props) {
  const [menu, open] = useState(false);
  const [hoverX, setHoverX] = useState<{ pct: number; year: number } | null>(
    null,
  );
  const ref = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menu) return;
    function close(e: PointerEvent) {
      if (!ref.current?.contains(e.target as Node)) open(false);
    }
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") open(false);
    };
    document.addEventListener("keydown", escape);
    document.addEventListener("pointerdown", close);
    return () => {
      document.removeEventListener("keydown", escape);
      document.removeEventListener("pointerdown", close);
    };
  }, [menu]);

  const modern = year >= 1881;
  const min = modern ? 1881 : -1200,
    max = modern ? present : 1880;
  const ordinal = (n: number) => (n < 0 ? n + 1 : n);
  const span = ordinal(max) - ordinal(min);
  const percentNum = (n: number) =>
    Math.max(0, Math.min(100, ((ordinal(n) - ordinal(min)) / span) * 100));
  const percent = (n: number) => percentNum(n) + "%";

  const ticks = modern
    ? [1881, 1900, 1920, 1940, 1960, 1980, 2000, present]
    : [-1200, -800, -400, 1, 400, 800, 1200, 1600, 1880];
  const jumps = eras.filter((e) => e.yearStart >= 1881 === modern);
  const era = eras.findLast((e) => e.yearStart <= year)!;
  const val = percent(year);
  const inRange = visibleEvents.filter(
    (e) => e.yearStart >= min && e.yearStart <= max,
  );
  const hoveredEra = hoverX
    ? eras.findLast((e) => e.yearStart <= hoverX.year)
    : null;
  const hoveredEvent = hoverX ? nearest(hoverX.year, inRange) : undefined;
  const hasEvents = visibleEvents.length > 0;

  return (
    <footer>
      <div className="readout" ref={ref}>
        <button
          onClick={() => open(!menu)}
          aria-expanded={menu}
          title="Jump to era"
        >
          <strong>
            {Math.abs(year)} <small>{year < 0 ? "BCE" : "CE"}</small>
          </strong>
          <span>
            {era.title}
            <ChevronDown size={14} />
          </span>
        </button>
        {menu && (
          <div className="era-menu panel">
            <h4>
              <CalendarDays /> Jump to era
            </h4>
            {jumps.map((e) => (
              <button
                key={e.id}
                onClick={() => {
                  go(e.yearStart);
                  open(false);
                }}
              >
                {e.title}
                {era === e ? (
                  <Check size={16} />
                ) : (
                  <small>{date(e.yearStart)}</small>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="timeline">
        <div className="transport">
          <button
            title="Previous event"
            aria-label="Previous event"
            disabled={!hasEvents}
            onClick={() => step(-1)}
          >
            <SkipBack />
          </button>
          <button
            className="play"
            title={playing ? "Pause" : "Play timeline"}
            aria-label={playing ? "Pause" : "Play timeline"}
            disabled={!hasEvents}
            onClick={toggle}
          >
            {playing ? <Pause /> : <Play />}
          </button>
          <button
            title="Next event"
            aria-label="Next event"
            disabled={!hasEvents}
            onClick={() => step(1)}
          >
            <SkipForward />
          </button>
          <button
            className="speed"
            title="Change playback speed"
            aria-label={`Playback speed ${speed}x`}
            onClick={() => onSpeed(speed === 1 ? 2 : speed === 2 ? 0.5 : 1)}
          >
            {speed}×
          </button>
        </div>
        <div
          className="track"
          ref={trackRef}
          onPointerMove={(e) => {
            const rect = trackRef.current?.getBoundingClientRect();
            if (!rect || rect.width <= 0) return;
            const ratio = Math.max(
              0,
              Math.min(1, (e.clientX - rect.left) / rect.width),
            );
            const raw = Math.round(ordinal(min) + ratio * span);
            const y = raw <= 0 ? raw - 1 : raw;
            setHoverX({ pct: ratio * 100, year: y });
          }}
          onPointerLeave={() => setHoverX(null)}
        >
          <div className="era-bands" aria-hidden="true">
            {jumps.map((e, idx) => {
              const start = percentNum(Math.max(min, e.yearStart));
              const end = percentNum(Math.min(max, e.yearEnd ?? max));
              return (
                <span
                  key={e.id}
                  style={{
                    left: start + "%",
                    width: Math.max(0.5, end - start) + "%",
                    background: eraTints[idx % eraTints.length],
                  }}
                />
              );
            })}
          </div>
          <div className="ticks" />
          <div className="progress" style={{ width: val }} />
          {inRange.map((e) => (
            <i
              key={e.id}
              style={{
                left: percent(e.yearStart),
                background: categoryColors[e.category],
              }}
            />
          ))}
          <div className="thumb" style={{ left: val }} />
          {hoverX && (
            <div
              className="track-preview panel"
              style={{ left: Math.max(8, Math.min(92, hoverX.pct)) + "%" }}
              aria-hidden="true"
            >
              <small>
                {date(hoverX.year)} · {hoveredEra?.title}
              </small>
              <strong>
                {hoveredEvent
                  ? hoveredEvent.title
                  : !hasEvents
                    ? "No events match active layers"
                    : `No matching events in ${modern ? "Modern" : "Antiquity"}`}
              </strong>
            </div>
          )}
          <input
            aria-label="Year"
            type="range"
            min={ordinal(min)}
            max={max}
            value={ordinal(year)}
            aria-valuetext={date(year)}
            onChange={(e) => {
              const y = +e.target.value;
              go(y <= 0 ? y - 1 : y);
            }}
          />
          {ticks.map((t) => (
            <button
              className="tick"
              key={t}
              style={{ left: percent(t) }}
              onClick={() => go(t)}
            >
              {modern ? t : date(t)}
            </button>
          ))}
        </div>
        <div className="switch times">
          <button
            className={!modern ? "selected" : ""}
            onClick={() => {
              if (modern) go(-960);
            }}
          >
            Antiquity
          </button>
          <button
            className={modern ? "selected" : ""}
            onClick={() => {
              if (!modern) go(1881);
            }}
          >
            Modern
          </button>
        </div>
      </div>
    </footer>
  );
}
