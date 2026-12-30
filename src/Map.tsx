import { geoMercator } from "d3-geo";
import {
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
  useMemo,
  memo,
} from "react";
import {
  Cross,
  Landmark,
  Star,
  Moon,
  ScrollText,
  Swords,
  Plus,
  Minus,
  LocateFixed,
  MoveUpRight,
} from "lucide-react";
import { events, territories, migrations } from "./catalog";
import type { Layers } from "./catalog";
import type { HistoricalEvent, MigrationFlow } from "./schema";
type Polity = (typeof territories)[number]["polities"][number];
export type Place = { name: string; notes: string; religionDominant: string };
type Props = {
  year: number;
  event: HistoricalEvent;
  wide: boolean;
  layers: Layers;
  reset: number;
  inspect: (e: HistoricalEvent) => void;
  flow: (f: MigrationFlow) => void;
  place: (p: Place) => void;
  story: boolean;
};
const mercator = geoMercator()
  .scale(180 / Math.PI)
  .translate([0, 0]);
const project = (p: number[]) => mercator(p as [number, number])!;
const cities: [string, number, number, number, number, string][] = [
  ["Damascus", 36.3, 33.51, -1200, 2026, "r"],
  ["Tyre", 35.2, 33.27, -1200, 2026, "l"],
  ["Sidon", 35.37, 33.56, -1200, 2026, "l"],
  ["Megiddo", 35.18, 32.58, -1200, -500, "l"],
  ["Joppa", 34.75, 32.05, -1200, 135, "l"],
  ["Gaza", 34.46, 31.5, -1200, 2026, "l"],
  ["Beersheba", 34.79, 31.25, -1200, 2026, "l"],
  ["Hebron", 35.1, 31.53, -1200, 2026, "l"],
  ["Rabbah", 35.93, 31.96, -1200, -332, "r"],
  ["Samaria", 35.19, 32.28, -880, 100, "l"],
  ["Jericho", 35.45, 31.87, -1200, 2026, "r"],
  ["Jerusalem", 35.23, 31.78, -1200, 2026, "r"],
  ["Petra", 35.44, 30.33, -400, 600, "r"],
  ["Caesarea", 34.9, 32.5, -20, 1200, "l"],
  ["Tiberias", 35.53, 32.79, 20, 2026, "r"],
  ["Acre", 35.07, 32.93, -700, 1890, "l"],
  ["Amman", 35.93, 31.96, 700, 2026, "r"],
  ["Tel Aviv", 34.78, 32.08, 1909, 2026, "l"],
  ["Haifa", 34.99, 32.82, 1500, 2026, "l"],
  ["Beirut", 35.5, 33.9, 100, 2026, "l"],
  ["Cairo", 31.24, 30.04, 969, 2026, "l"],
  ["Alexandria", 29.91, 31.2, -331, 2026, "l"],
  ["Babylon", 44.42, 32.54, -1200, 100, "r"],
  ["Rome", 12.49, 41.9, -700, 2026, "l"],
  ["Athens", 23.73, 37.98, -1200, 2026, "r"],
  ["Baghdad", 44.37, 33.32, 762, 2026, "r"],
  ["London", -0.12, 51.5, 70, 2026, "l"],
  ["Paris", 2.35, 48.86, 300, 2026, "l"],
  ["Kyiv", 30.5, 50.45, 900, 2026, "r"],
  ["Istanbul", 28.98, 41, 1453, 2026, "r"],
  ["Berlin", 13.4, 52.52, 1400, 2026, "r"],
  ["Cordoba", -4.78, 37.88, 700, 2026, "l"],
  ["Addis Ababa", 38.75, 9, 1890, 2026, "r"],
];
const positions: Record<string, [number, number, number?]> = {
  "Kingdom of Israel": [35.35, 32.88],
  Judah: [35, 31.17],
  Israel: [35.28, 32.93],
  Aram: [36.73, 33.73],
  Edom: [35.54, 30.45],
  Philistia: [34.61, 31.73, -48],
  Moab: [35.84, 31.25],
  Ammon: [36.12, 32.19],
  Phoenicia: [35.63, 33.56, -60],
  Assyria: [36.9, 33.7],
  Sinai: [33.25, 30.15],
  "West Bank": [35.29, 32.26],
  "Gaza Strip": [34.04, 31.29],
  "Golan Heights": [36.23, 33.07],
};
const sites: [number, number, string, number, string][] = [
  [35.23, 31.78, "Jewish", -960, "temple"],
  [35.28, 32.75, "Jewish", 180, "mishnah"],
  [44.43, 32.25, "Jewish", 400, "talmud"],
  [35.49, 32.97, "Jewish", 1500, "safed"],
  [-4.78, 37.88, "Jewish", 900, "spain"],
  [35.21, 31.7, "Christian", 330, "byz"],
  [36.16, 36.21, "Christian", 50, "byz"],
  [12.49, 41.9, "Christian", 100, "byz"],
  [35.24, 31.78, "Muslim", 638, "umar"],
  [36.3, 33.51, "Muslim", 636, "yarmouk"],
  [39.83, 21.42, "Muslim", 630, "umar"],
  [31.24, 30.04, "Muslim", 970, "umar"],
];
const river = [
  [35.62, 33.23],
  [35.59, 33.16],
  [35.61, 33.07],
  [35.6, 32.9],
  [35.56, 32.7],
  [35.57, 32.62],
  [35.53, 32.51],
  [35.57, 32.4],
  [35.55, 32.33],
  [35.59, 32.26],
  [35.55, 32.18],
  [35.56, 32.12],
  [35.52, 32.02],
  [35.54, 31.96],
  [35.55, 31.83],
  [35.54, 31.76],
];
const Relief = memo(function Relief({
  z,
  x,
  y,
  w,
  h,
}: {
  z: number;
  x: number;
  y: number;
  w: number;
  h: number;
}) {
  const span = 360 / 2 ** z;
  return (
    <image
      href={`${import.meta.env.BASE_URL}relief${z}.webp`}
      x={x * span - 180}
      y={y * span - 180}
      width={w * span}
      height={h * span}
      preserveAspectRatio="none"
      mask={z === 9 ? "url(#blend)" : undefined}
    />
  );
});
function ring(p: Polity) {
  return p.geoJsonPolygon.coordinates[0]
    .map((v) => project(v).join(","))
    .join(" ");
}
const regions = territories.map((t) => ({
  ...t,
  polities: t.polities.map((p) => ({ ...p, points: ring(p) })),
}));
export default function AtlasMap({
  year,
  event,
  wide,
  layers,
  reset,
  inspect,
  flow,
  place,
  story,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [{ w, h }, size] = useState({ w: 1280, h: 650 });
  useLayoutEffect(() => {
    const obs = new ResizeObserver(([e]) =>
      size({ w: e.contentRect.width, h: e.contentRect.height }),
    );
    obs.observe(ref.current!);
    return () => obs.disconnect();
  }, []);
  const [camera, set] = useState({ x: 0, y: 0, z: 1 });
  const [dragging, drag] = useState(false);
  const [list, show] = useState<HistoricalEvent[]>([]);
  const start = useRef([0, 0, 0, 0]);
  const mobile = w < 760;
  const [lon, lat] = event.coordinates;
  const local = lon >= 32 && lon <= 38 && lat >= 29 && lat <= 35;
  const world = wide;
  const scale = world
    ? Math.min(w / (mobile ? 62 : 96), h / 64)
    : Math.max(w / 11.2, h / 6.55);
  const zoom = scale * camera.z;
  const focus = world
    ? lon < -35
      ? [lon, lat]
      : [
          mobile
            ? Math.max(11, Math.min(lon, 32))
            : story
              ? Math.max(14, Math.min(28, lon))
              : 24,
          lat < 20 ? 24 : lat > 48 ? 42 : 36,
        ]
    : story && local && event.id !== "temple"
      ? [lon, lat]
      : [35.23, 32.06];
  const [cx, cy] = project(focus);
  const ox =
    w * (mobile ? 0.49 : w < 1000 ? 0.59 : 0.555) - cx * zoom + camera.x;
  const oy = h * (mobile ? 0.42 : 0.5) - cy * zoom + camera.y;
  const pos = (p: number[]) => {
    const [x, y] = project(p);
    return { left: x * zoom + ox, top: y * zoom + oy };
  };
  useEffect(() => {
    set({ x: 0, y: 0, z: 1 });
    show([]);
  }, [reset, world, wide]);
  function change(f: number, x = w / 2, y = h / 2) {
    set((c) => {
      const z = Math.max(world ? 0.7 : 0.44, Math.min(world ? 28 : 5, c.z * f));
      return {
        z,
        x:
          (c.x + w * (mobile ? 0.49 : w < 1000 ? 0.59 : 0.555) - x) *
            (z / c.z - 1) +
          c.x,
        y: (c.y + h * (mobile ? 0.42 : 0.5) - y) * (z / c.z - 1) + c.y,
      };
    });
  }
  const snap = regions.findLast((t) => t.year <= year)!;
  const active = migrations.filter(
    (f) => f.yearStart <= year && f.yearEnd >= year,
  );
  const nearby = useMemo(
    () =>
      events.filter(
        (e) =>
          e.id !== event.id &&
          ((layers.Battles && e.category === "battle") ||
            (layers.Edicts && e.category === "edict")) &&
          Math.abs(year - e.yearStart) < (year < 1881 ? 140 : 6),
      ),
    [year, event, layers],
  );
  const groups: { left: number; top: number; items: HistoricalEvent[] }[] = [];
  const main = pos(event.coordinates);
  for (const e of nearby) {
    const p = pos(e.coordinates);
    const g = groups.find(
      (g) => Math.hypot(g.left - p.left, g.top - p.top) < 33,
    );
    if (g) g.items.push(e);
    else groups.push({ ...p, items: [e] });
  }
  const reserved = [
    [w * 0.53, 42, 240, 56],
    [main.left + 44, main.top, 192, 48],
    ...groups.map((g) => [g.left, g.top, 35, 35]),
  ];
  function vacant(x: number, y: number, width: number, height: number) {
    if (
      reserved.some(
        ([a, b, c, d]) =>
          Math.abs(a - x) < (width + c) / 2 &&
          Math.abs(b - y) < (height + d) / 2,
      )
    )
      return false;
    reserved.push([x, y, width, height]);
    return true;
  }
  const transform = "translate(" + ox + "px," + oy + "px) scale(" + zoom + ")";
  const goto = (e: HistoricalEvent) => {
    show([]);
    inspect(e);
  };
  return (
    <div
      className={"map " + (dragging ? "dragging" : "")}
      ref={ref}
      role="region"
      aria-label="Interactive historical map"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.target !== ref.current) return;
        const delta: Record<string, number[]> = {
          ArrowLeft: [55, 0],
          ArrowRight: [-55, 0],
          ArrowUp: [0, 55],
          ArrowDown: [0, -55],
        };
        const d = delta[e.key];
        if (d) {
          e.preventDefault();
          set((c) => ({ ...c, x: c.x + d[0], y: c.y + d[1] }));
        }
      }}
      onPointerDown={(e) => {
        if ((e.target as Element).closest("button,.cluster")) return;
        start.current = [e.clientX, e.clientY, camera.x, camera.y];
        drag(true);
        show([]);
      }}
      onPointerMove={(e) => {
        if (!dragging) return;
        const [x, y, a, b] = start.current;
        if (Math.hypot(e.clientX - x, e.clientY - y) > 4) {
          e.currentTarget.setPointerCapture(e.pointerId);
          set({ ...camera, x: a + e.clientX - x, y: b + e.clientY - y });
        }
      }}
      onPointerUp={() => drag(false)}
      onPointerCancel={() => drag(false)}
      onPointerLeave={() => drag(false)}
      onWheel={(e) => {
        if (!story) {
          const rect = ref.current!.getBoundingClientRect();
          change(
            Math.exp(-e.deltaY * 0.0014),
            e.clientX - rect.left,
            e.clientY - rect.top,
          );
        }
      }}
    >
      <svg className="geography" width={w} height={h} aria-hidden="true">
        <defs>
          <linearGradient id="edge">
            <stop stopColor="black" />
            <stop offset=".085" stopColor="white" />
            <stop offset=".94" stopColor="white" />
            <stop offset="1" stopColor="black" />
          </linearGradient>
          <mask id="blend" maskContentUnits="objectBoundingBox">
            <rect width="1" height="1" fill="url(#edge)" />
          </mask>
          <marker
            id="arrow"
            markerWidth="6"
            markerHeight="6"
            refX="5"
            refY="3"
            orient="auto"
          >
            <path d="M0 0L6 3L0 6Z" fill="#ffce79" />
          </marker>
        </defs>
        <g className="terrain" style={{ transform }}>
          <Relief z={5} x={3} y={7} w={21} h={11} />
          <Relief z={9} x={299} y={201} w={14} h={14} />
          <polyline
            points={river.map((p) => project(p).join(",")).join(" ")}
            fill="none"
            stroke="#65a3b0"
            strokeWidth="1.6"
            vectorEffect="non-scaling-stroke"
          />
          {layers.Empires && (
            <g key={snap.year} className="polygons">
              {snap.polities.map((p, i) => (
                <polygon
                  key={p.name}
                  onClick={() => place(p)}
                  points={p.points}
                  fill={p.color}
                  fillOpacity={i === 0 ? 0.37 : 0.24}
                  stroke={i === 0 ? "#f8cc74" : p.color}
                  strokeWidth={i === 0 ? 1.9 : 1}
                  vectorEffect="non-scaling-stroke"
                  strokeLinejoin="round"
                  strokeOpacity={i === 0 ? 1 : 0.86}
                >
                  <title>
                    {p.name} · {p.notes}
                  </title>
                </polygon>
              ))}
            </g>
          )}
        </g>
        {layers.Migrations &&
          active.map((f) => {
            const a = pos(f.originCoords),
              b = pos(f.destinationCoords);
            const d =
              "M" +
              a.left +
              " " +
              a.top +
              " Q" +
              (a.left + b.left) / 2 +
              " " +
              (Math.min(a.top, b.top) -
                Math.hypot(a.left - b.left, a.top - b.top) * 0.3) +
              " " +
              b.left +
              " " +
              b.top;
            return (
              <g key={f.id} className="route" onClick={() => flow(f)}>
                <path d={d} stroke="transparent" strokeWidth={20} fill="none" />
                <path
                  d={d}
                  stroke="#ffce79"
                  markerEnd="url(#arrow)"
                  strokeWidth="2.6"
                  strokeDasharray="7 5"
                  fill="none"
                />
              </g>
            );
          })}
      </svg>
      <div className="vignette" />
      {zoom > 52 ? (
        <>
          <span
            className="label sea"
            style={pos([w < 1140 ? 33.6 : 33.29, 32.64])}
          >
            Mediterranean
            <br />
            Sea
          </span>
          <span className="label dead" style={pos([35.48, 31.38])}>
            Dead Sea
          </span>
          <span className="label desert" style={pos([33.54, 30.45])}>
            Sinai
          </span>
          <span className="label desert east" style={pos([37.94, 31])}>
            Arabian
            <br />
            Desert
          </span>
        </>
      ) : (
        <>
          <span className="label desert" style={pos([15, 51])}>
            Europe
          </span>
          <span className="label desert" style={pos([8, 22])}>
            North Africa
          </span>
          <span className="label sea" style={pos([17, 35])}>
            Mediterranean Sea
          </span>
        </>
      )}
      {layers.Empires &&
        snap.polities.map((p, i) => {
          const [x, y, angle] = positions[p.name] ?? [36.9, 33.56, 0];
          const point = pos([x, y]);
          if ((p.name === "Phoenicia" && h < 655) || zoom < 55) return null;
          const kingdom = p.name === "Kingdom of Israel";
          if (
            zoom >= 55 &&
            !vacant(
              point.left,
              point.top,
              kingdom ? 130 : p.name.length * 10,
              kingdom ? 45 : 24,
            )
          )
            return null;
          return (
            <button
              key={p.name}
              className={"label polity " + (kingdom ? "kingdom" : "")}
              style={{
                ...point,
                color:
                  i === 0
                    ? "#ffe19c"
                    : "color-mix(in srgb, " + p.color + " 70%,white)",
                rotate: angle + "deg",
              }}
              onClick={() => place(p)}
            >
              {kingdom ? (
                <>
                  Kingdom
                  <br />
                  of Israel
                </>
              ) : (
                p.name
              )}
            </button>
          );
        })}
      {cities.map(([n, x, y, from, to, side]) => {
        const p = pos([x, y]),
          len = n.length * 7 + 14;
        if (
          year < from ||
          year > to ||
          !vacant(
            p.left + ((side === "l" ? -1 : 1) * len) / 2,
            p.top,
            len + 6,
            22,
          )
        )
          return null;
        return (
          <span className={"city " + side} key={n} style={p}>
            <i />
            {n}
          </span>
        );
      })}
      {layers.Religions &&
        sites
          .filter((s) => s[3] <= year)
          .map(([x, y, t, , id], idx) => {
            const Icon =
              t === "Jewish" ? Star : t === "Christian" ? Cross : Moon;
            const p = pos([x, y]);
            const offset =
              Math.hypot(main.left - p.left, main.top - p.top) < 42;
            const dx = offset ? (t === "Christian" ? -27 : -43) : 0,
              dy = offset
                ? t === "Christian"
                  ? 36
                  : t === "Muslim"
                    ? -35
                    : 0
                : 0;
            return (
              <button
                key={idx}
                className={"marker " + t}
                style={{ left: p.left + dx, top: p.top + dy }}
                title={
                  t + " center · " + events.find((e) => e.id === id)?.title
                }
                onClick={() => goto(events.find((e) => e.id === id)!)}
              >
                <Icon size={15} />
              </button>
            );
          })}
      {groups.map(({ left, top, items }) => (
        <button
          key={items[0].id}
          style={{
            left,
            top:
              Math.hypot(main.left - left, main.top - top) < 42
                ? top - 46
                : top,
          }}
          className={"marker " + items[0].category}
          title={items.map((e) => e.title).join(" · ")}
          onClick={() => (items.length === 1 ? goto(items[0]) : show(items))}
        >
          {items.length > 1 ? (
            items.length
          ) : items[0].category === "battle" ? (
            <Swords size={16} />
          ) : (
            <ScrollText size={16} />
          )}
        </button>
      ))}
      {layers.Migrations &&
        active.map((f) => (
          <button
            className="marker flow"
            key={f.id}
            style={pos(f.originCoords)}
            title={f.name}
            onClick={() => flow(f)}
          >
            <MoveUpRight size={17} />
          </button>
        ))}
      {(wide || local) && (
        <button
          className="pin"
          style={main}
          title={event.title}
          onClick={() => goto(event)}
        >
          <b>
            {event.category === "battle" ? (
              <Swords />
            ) : event.category === "edict" ? (
              <ScrollText />
            ) : (
              <Landmark />
            )}
          </b>
          <span>{event.region}</span>
        </button>
      )}
      {list.length > 0 && (
        <div className="cluster panel">
          {list.map((e) => (
            <button key={e.id} onClick={() => goto(e)}>
              {e.title}
            </button>
          ))}
          <button onClick={() => show([])}>Close</button>
        </div>
      )}
      <div className="zoom panel">
        <button title="Zoom in" onClick={() => change(1.35)}>
          <Plus />
        </button>
        <button title="Zoom out" onClick={() => change(1 / 1.35)}>
          <Minus />
        </button>
        <button title="Recenter map" onClick={() => set({ x: 0, y: 0, z: 1 })}>
          <LocateFixed />
        </button>
      </div>
      <div className="scale">
        {zoom > 70 ? "50" : zoom > 25 ? "100" : "500"} km
        <div
          style={{
            width: ((zoom > 70 ? 50 : zoom > 25 ? 100 : 500) * zoom) / 94,
          }}
        />
      </div>
    </div>
  );
}
