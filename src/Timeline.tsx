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
import { date, eras, present, events } from "./catalog";
type Props = {
  year: number;
  go: (y: number) => void;
  step: (d: number) => void;
  playing: boolean;
  toggle: () => void;
};
export default function Timeline({ year, go, step, playing, toggle }: Props) {
  const [menu, open] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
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
  const percent = (n: number) =>
    ((ordinal(n) - ordinal(min)) / (ordinal(max) - ordinal(min))) * 100 + "%";
  const ticks = modern
    ? [1881, 1900, 1920, 1940, 1960, 1980, 2000, present]
    : [-1200, -800, -400, 1, 400, 800, 1200, 1600, 1880];
  const jumps = eras.filter((e) => e.yearStart >= 1881 === modern);
  const era = eras.findLast((e) => e.yearStart <= year)!;
  const val = percent(year);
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
          <button title="Previous event" onClick={() => step(-1)}>
            <SkipBack />
          </button>
          <button
            className="play"
            title={playing ? "Pause" : "Play timeline"}
            onClick={toggle}
          >
            {playing ? <Pause /> : <Play />}
          </button>
          <button title="Next event" onClick={() => step(1)}>
            <SkipForward />
          </button>
        </div>
        <div className="track">
          <div className="ticks" />
          <div className="progress" style={{ width: val }} />
          {events
            .filter((e) => e.yearStart >= min && e.yearStart <= max)
            .map((e) => (
              <i key={e.id} style={{ left: percent(e.yearStart) }} />
            ))}
          <div className="thumb" style={{ left: val }} />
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
