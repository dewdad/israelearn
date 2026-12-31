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
import { events, territories, migrations, date } from "./catalog";
import type { Layers } from "./catalog";
import type { HistoricalEvent, MigrationFlow } from "./schema";

type Polity = (typeof territories)[number]["polities"][number] & {
  status?: "sovereign" | "administered" | "proposed" | "empire";
  labelCoords?: [number, number];
  labelAngle?: number;
};

export type Place = {
  name: string;
  notes: string;
  religionDominant: string;
  status?: string;
};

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

type Callout = {
  left: number;
  top: number;
  eyebrow: string;
  title: string;
  subtitle?: string;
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
  ["Salonika", 22.94, 40.64, 1492, 2026, "l"],
  ["Addis Ababa", 38.75, 9, 1890, 2026, "r"],
];

// Sites: [lon, lat, type, startYear, eventId, label]
const sites: [number, number, string, number, string, string][] = [
  [35.23, 31.78, "Jewish", -960, "temple", "Jerusalem · Temple"],
  [34.74, 31.88, "Jewish", 70, "yavneh", "Yavneh Academy"],
  [35.28, 32.75, "Jewish", 180, "mishnah", "Sepphoris · Mishnah"],
  [44.43, 32.25, "Jewish", 400, "talmud", "Sura Academy"],
  [35.49, 32.97, "Jewish", 1500, "safed", "Safed · Shulchan Arukh"],
  [-4.78, 37.88, "Jewish", 900, "spain", "Córdoba"],
  [12.33, 45.45, "Jewish", 1516, "venice", "Venice Ghetto"],
  [23.83, 53.68, "Jewish", 1791, "pale", "Pale of Settlement"],
  [35.21, 31.7, "Christian", 330, "byz", "Church of the Holy Sepulchre"],
  [36.16, 36.21, "Christian", 50, "byz", "Antioch"],
  [12.49, 41.9, "Christian", 100, "byz", "Rome"],
  [35.24, 31.78, "Muslim", 638, "umar", "Jerusalem · Haram al-Sharif"],
  [36.3, 33.51, "Muslim", 636, "yarmouk", "Damascus"],
  [39.83, 21.42, "Muslim", 630, "umar", "Mecca"],
  [31.24, 30.04, "Muslim", 970, "umar", "Cairo"],
];

// Accurate Levantine hydrography
const kinneret = [
  [35.56, 32.89],
  [35.62, 32.89],
  [35.64, 32.83],
  [35.62, 32.74],
  [35.57, 32.71],
  [35.53, 32.79],
  [35.54, 32.85],
  [35.56, 32.89],
];

const deadSea = [
  [35.50, 31.77],
  [35.57, 31.74],
  [35.58, 31.54],
  [35.53, 31.38],
  [35.46, 31.31],
  [35.48, 31.22],
  [35.43, 31.02],
  [35.36, 31.04],
  [35.37, 31.26],
  [35.40, 31.42],
  [35.42, 31.60],
  [35.47, 31.74],
  [35.50, 31.77],
];

const jordanRiver = [
  [35.62, 33.23],
  [35.61, 33.07],
  [35.60, 32.92],
  [35.57, 32.71],
  [35.57, 32.58],
  [35.54, 32.45],
  [35.57, 32.35],
  [35.56, 32.24],
  [35.55, 32.12],
  [35.52, 32.00],
  [35.55, 31.86],
  [35.53, 31.77],
];

const yarmoukRiver = [
  [35.98, 32.72],
  [35.80, 32.71],
  [35.66, 32.68],
  [35.57, 32.64],
];

const litaniRiver = [
  [35.85, 33.54],
  [35.62, 33.36],
  [35.42, 33.32],
  [35.24, 33.34],
];

const suezCanal = [
  [32.31, 31.26],
  [32.33, 30.86],
  [32.30, 30.60],
  [32.36, 30.35],
  [32.56, 29.96],
];

const causeColor: Record<MigrationFlow["cause"], string> = {
  aliyah: "#f0c474",
  expulsion: "#e58879",
  flight: "#82b4e4",
  voluntary: "#6fcbb0",
};

function polyCentroid(ring: number[][]): [number, number] {
  let area = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const [x0, y0] = ring[i];
    const [x1, y1] = ring[i + 1];
    const a = x0 * y1 - x1 * y0;
    area += a;
    cx += (x0 + x1) * a;
    cy += (y0 + y1) * a;
  }
  if (Math.abs(area) < 1e-6) {
    const xs = ring.map((c) => c[0]);
    const ys = ring.map((c) => c[1]);
    return [
      xs.reduce((a, b) => a + b, 0) / xs.length,
      ys.reduce((a, b) => a + b, 0) / ys.length,
    ];
  }
  const f = 1 / (3 * area);
  return [cx * f, cy * f];
}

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

function ringPoints(coords: number[][]) {
  return coords.map((v) => project(v).join(",")).join(" ");
}

const regions = territories.map((t) => ({
  ...t,
  polities: t.polities.map((p) => {
    const typed = p as Polity;
    const coords = typed.geoJsonPolygon.coordinates[0];
    return {
      ...typed,
      points: ringPoints(coords),
      center: typed.labelCoords ?? polyCentroid(coords),
    };
  }),
}));

const kinneretPts = ringPoints(kinneret);
const deadSeaPts = ringPoints(deadSea);
const jordanPts = ringPoints(jordanRiver);
const yarmoukPts = ringPoints(yarmoukRiver);
const litaniPts = ringPoints(litaniRiver);
const suezPts = ringPoints(suezCanal);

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
  const [callout, setCallout] = useState<Callout | null>(null);
  const pointers = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchDist = useRef<number | null>(null);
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
    setCallout(null);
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
  const hasSinaiPolity =
    layers.Empires && snap.polities.some((p) => p.name === "Sinai");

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
      (gr) => Math.hypot(gr.left - p.left, gr.top - p.top) < 33,
    );
    if (g) g.items.push(e);
    else groups.push({ ...p, items: [e] });
  }

  // Reserve UI & sea/desert bounding boxes first to prevent overlaps
  const reserved: [number, number, number, number][] = [
    [w * 0.53, 42, 240, 56],
    [main.left + 44, main.top, 200, 52],
    ...groups.map(
      (g) => [g.left, g.top, 36, 36] as [number, number, number, number],
    ),
  ];

  const seaLabels: {
    text: string[];
    cls: string;
    coords: [number, number];
    box: [number, number];
  }[] =
    zoom > 52
      ? [
          {
            text: ["Mediterranean", "Sea"],
            cls: "label sea",
            coords: [w < 1140 ? 33.6 : 33.29, 32.64],
            box: [185, 65],
          },
          {
            text: ["Dead Sea"],
            cls: "label dead",
            coords: [35.48, 31.38],
            box: [28, 70],
          },
          ...(!hasSinaiPolity
            ? [
                {
                  text: ["Sinai"],
                  cls: "label desert",
                  coords: [33.54, 30.45] as [number, number],
                  box: [110, 32] as [number, number],
                },
              ]
            : []),
          {
            text: ["Arabian", "Desert"],
            cls: "label desert east",
            coords: [37.94, 31],
            box: [140, 62],
          },
        ]
      : [
          {
            text: ["Europe"],
            cls: "label desert",
            coords: [15, 51],
            box: [140, 34],
          },
          {
            text: ["North Africa"],
            cls: "label desert",
            coords: [8, 22],
            box: [190, 34],
          },
          {
            text: ["Mediterranean Sea"],
            cls: "label sea",
            coords: [17, 35.8],
            box: [230, 44],
          },
        ];

  for (const s of seaLabels) {
    const p = pos(s.coords);
    reserved.push([p.left, p.top, s.box[0], s.box[1]]);
  }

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

  const graticuleLines = useMemo(() => {
    const step = world ? 10 : 2;
    const lonStart = world ? -80 : 26;
    const lonEnd = world ? 60 : 46;
    const latStart = world ? 0 : 26;
    const latEnd = world ? 60 : 38;
    const lines: { d: string; key: string }[] = [];
    for (let x = lonStart; x <= lonEnd; x += step) {
      const a = project([x, latStart]);
      const b = project([x, latEnd]);
      lines.push({ key: `lon-${x}`, d: `M${a[0]} ${a[1]}L${b[0]} ${b[1]}` });
    }
    for (let y = latStart; y <= latEnd; y += step) {
      const a = project([lonStart, y]);
      const b = project([lonEnd, y]);
      lines.push({ key: `lat-${y}`, d: `M${a[0]} ${a[1]}L${b[0]} ${b[1]}` });
    }
    return lines;
  }, [world]);

  // Latitude-accurate dynamic scale bar
  const kmPerDegLon = 111.32 * Math.cos((focus[1] * Math.PI) / 180);
  const pxPerKm = zoom / kmPerDegLon;
  const scaleOptions = [25, 50, 100, 250, 500, 1000];
  const scaleKm =
    scaleOptions.find(
      (k) => k * pxPerKm >= 58 && k * pxPerKm <= 145,
    ) ?? (pxPerKm > 1.2 ? 25 : 1000);
  const scaleWidth = Math.max(44, Math.min(160, Math.round(scaleKm * pxPerKm)));

  const transform = "translate(" + ox + "px," + oy + "px) scale(" + zoom + ")";
  const goto = (e: HistoricalEvent) => {
    show([]);
    setCallout(null);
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
        if (e.key === "Escape") {
          setCallout(null);
          show([]);
        }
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
      onDoubleClick={(e) => {
        if ((e.target as Element).closest("button,.cluster,.legend-pill"))
          return;
        const rect = ref.current!.getBoundingClientRect();
        change(1.5, e.clientX - rect.left, e.clientY - rect.top);
      }}
      onPointerDown={(e) => {
        if ((e.target as Element).closest("button,.cluster,.legend-pill"))
          return;
        pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pointers.current.size === 2) {
          const pts = [...pointers.current.values()];
          pinchDist.current = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          drag(false);
          return;
        }
        start.current = [e.clientX, e.clientY, camera.x, camera.y];
        drag(true);
        show([]);
        setCallout(null);
      }}
      onPointerMove={(e) => {
        if (pointers.current.has(e.pointerId)) {
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        }
        if (pointers.current.size === 2 && pinchDist.current) {
          const pts = [...pointers.current.values()];
          const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          if (dist > 10) {
            const rect = ref.current!.getBoundingClientRect();
            const midX = (pts[0].x + pts[1].x) / 2 - rect.left;
            const midY = (pts[0].y + pts[1].y) / 2 - rect.top;
            change(dist / pinchDist.current, midX, midY);
            pinchDist.current = dist;
          }
          return;
        }
        if (!dragging) return;
        const [x, y, a, b] = start.current;
        if (Math.hypot(e.clientX - x, e.clientY - y) > 4) {
          e.currentTarget.setPointerCapture(e.pointerId);
          set({ ...camera, x: a + e.clientX - x, y: b + e.clientY - y });
        }
      }}
      onPointerUp={(e) => {
        pointers.current.delete(e.pointerId);
        pinchDist.current = null;
        drag(false);
      }}
      onPointerCancel={(e) => {
        pointers.current.delete(e.pointerId);
        pinchDist.current = null;
        drag(false);
      }}
      onPointerLeave={() => {
        pointers.current.clear();
        pinchDist.current = null;
        drag(false);
      }}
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
          <pattern
            id="hatch-admin"
            width="6"
            height="6"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="6"
              stroke="#ffffff"
              strokeOpacity="0.24"
              strokeWidth="1.6"
            />
          </pattern>
          {(Object.entries(causeColor) as [MigrationFlow["cause"], string][]).map(
            ([cause, color]) => (
              <marker
                key={cause}
                id={`arrow-${cause}`}
                markerWidth="6"
                markerHeight="6"
                refX="5"
                refY="3"
                orient="auto"
              >
                <path d="M0 0L6 3L0 6Z" fill={color} />
              </marker>
            ),
          )}
        </defs>
        <g className="terrain" style={{ transform }}>
          <Relief z={5} x={3} y={7} w={21} h={11} />
          <Relief z={9} x={299} y={201} w={14} h={14} />
          <g className="graticule">
            {graticuleLines.map((l) => (
              <path
                key={l.key}
                d={l.d}
                fill="none"
                stroke="#8bb0c9"
                strokeOpacity="0.09"
                strokeWidth="0.7"
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </g>
          {/* Hydrography: rivers, lakes, and Suez Canal */}
          <g className="hydro">
            <polyline
              points={litaniPts}
              fill="none"
              stroke="#5b97a8"
              strokeOpacity="0.7"
              strokeWidth="1.15"
              vectorEffect="non-scaling-stroke"
            />
            <polyline
              points={yarmoukPts}
              fill="none"
              stroke="#5b97a8"
              strokeOpacity="0.75"
              strokeWidth="1.2"
              vectorEffect="non-scaling-stroke"
            />
            <polyline
              points={jordanPts}
              fill="none"
              stroke="#65a3b0"
              strokeWidth="1.7"
              vectorEffect="non-scaling-stroke"
            />
            {year >= 1869 && (
              <polyline
                points={suezPts}
                fill="none"
                stroke="#6cb3c4"
                strokeDasharray="4 2"
                strokeWidth="1.4"
                vectorEffect="non-scaling-stroke"
              />
            )}
            <polygon
              points={kinneretPts}
              fill="#1b435c"
              stroke="#65a3b0"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
            <polygon
              points={deadSeaPts}
              fill="#193d54"
              stroke="#65a3b0"
              strokeWidth="1.1"
              vectorEffect="non-scaling-stroke"
            />
          </g>
          {layers.Empires && (
            <g key={snap.year} className="polygons">
              {snap.polities.map((p, i) => {
                const isAdm = p.status === "administered";
                const isProp = p.status === "proposed";
                const isSov = p.status === "sovereign" || (!p.status && i === 0);
                return (
                  <g key={p.name}>
                    <polygon
                      onClick={() => place(p)}
                      points={p.points}
                      fill={p.color}
                      fillOpacity={isProp ? 0.2 : isAdm ? 0.24 : isSov ? 0.36 : 0.24}
                      stroke={isSov ? "#f8cc74" : p.color}
                      strokeWidth={isSov ? 1.9 : isProp ? 1.6 : 1.1}
                      strokeDasharray={isProp ? "6 4" : undefined}
                      vectorEffect="non-scaling-stroke"
                      strokeLinejoin="round"
                      strokeOpacity={isSov ? 1 : 0.88}
                    >
                      <title>
                        {p.name} · {p.notes}
                      </title>
                    </polygon>
                    {isAdm && (
                      <polygon
                        points={p.points}
                        fill="url(#hatch-admin)"
                        pointerEvents="none"
                      />
                    )}
                  </g>
                );
              })}
            </g>
          )}
        </g>
        {layers.Migrations &&
          active.map((f, idx) => {
            const a = pos(f.originCoords);
            const b = pos(f.destinationCoords);
            const dist = Math.hypot(a.left - b.left, a.top - b.top);
            let mx: number, my: number;
            if (dist < 85) {
              // Short corridor (e.g. Granada -> Fez): bow laterally clear of the event pin
              mx = (a.left + b.left) / 2 - 44;
              my = (a.top + b.top) / 2 + 12;
            } else {
              const bow = Math.max(28, dist * 0.28) * (idx % 2 === 0 ? 1 : 1.24);
              mx = (a.left + b.left) / 2;
              my = Math.min(a.top, b.top) - bow;
            }
            const d = `M${a.left} ${a.top} Q${mx} ${my} ${b.left} ${b.top}`;
            const stroke = causeColor[f.cause];
            return (
              <g
                key={f.id}
                className="route"
                onClick={() => flow(f)}
                onPointerEnter={() =>
                  setCallout({
                    left: mx,
                    top: Math.max(70, my),
                    eyebrow: `${date(f.yearStart)}–${date(f.yearEnd)} · ${f.cause}`,
                    title: f.name,
                    subtitle: f.estimatedPopulation
                      ? `~${f.estimatedPopulation.toLocaleString("en-US")} people`
                      : "Migration corridor",
                  })
                }
                onPointerLeave={() => setCallout(null)}
              >
                <path d={d} stroke="transparent" strokeWidth={22} fill="none" />
                <path
                  d={d}
                  stroke={stroke}
                  strokeOpacity="0.22"
                  strokeWidth="6"
                  fill="none"
                />
                <path
                  d={d}
                  stroke={stroke}
                  markerEnd={`url(#arrow-${f.cause})`}
                  strokeWidth="2.5"
                  strokeDasharray="7 5"
                  fill="none"
                />
              </g>
            );
          })}
      </svg>
      <div className="vignette" />
      {seaLabels.map((s, i) => (
        <span key={i} className={s.cls} style={pos(s.coords)}>
          {s.text.map((line, k) => (
            <span key={k}>
              {k > 0 && <br />}
              {line}
            </span>
          ))}
        </span>
      ))}
      {layers.Empires &&
        snap.polities.map((p, i) => {
          const point = pos(p.center);
          if ((p.name === "Phoenicia" && h < 655) || zoom < 55) return null;
          const kingdom = p.name === "Kingdom of Israel";
          const isSov = p.status === "sovereign" || (!p.status && i === 0);
          if (
            zoom >= 55 &&
            !vacant(
              point.left,
              point.top,
              kingdom ? 130 : p.name.length * 9 + 12,
              kingdom ? 45 : 22,
            )
          )
            return null;
          return (
            <button
              key={p.name}
              className={"label polity " + (kingdom ? "kingdom" : "")}
              style={{
                ...point,
                color: isSov
                  ? "#ffe19c"
                  : `color-mix(in srgb, ${p.color} 72%, white)`,
                rotate:
                  p.labelAngle !== undefined ? `${p.labelAngle}deg` : undefined,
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
          len = n.length * 7 + (world ? 22 : 14);
        if (
          year < from ||
          year > to ||
          !vacant(
            p.left + ((side === "l" ? -1 : 1) * len) / 2,
            p.top,
            len + (world ? 16 : 6),
            world ? 26 : 22,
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
          .filter((s) => s[3] <= year && (world || (s[0] >= 32 && s[0] <= 38)))
          .map(([x, y, t, , id, label], idx) => {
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
            const target = events.find((e) => e.id === id);
            if (!target) return null;
            return (
              <button
                key={idx}
                className={"marker " + t}
                style={{ left: p.left + dx, top: p.top + dy }}
                title={`${t} center · ${label}`}
                aria-label={`${t} center: ${label}`}
                onPointerEnter={() =>
                  setCallout({
                    left: p.left + dx,
                    top: p.top + dy,
                    eyebrow: `${t} center`,
                    title: label,
                    subtitle: target.title,
                  })
                }
                onPointerLeave={() => setCallout(null)}
                onFocus={() =>
                  setCallout({
                    left: p.left + dx,
                    top: p.top + dy,
                    eyebrow: `${t} center`,
                    title: label,
                    subtitle: target.title,
                  })
                }
                onBlur={() => setCallout(null)}
                onClick={() => goto(target)}
              >
                <Icon size={15} />
              </button>
            );
          })}
      {groups.map(({ left, top, items }) => {
        const py =
          Math.hypot(main.left - left, main.top - top) < 42 ? top - 46 : top;
        const single = items.length === 1;
        return (
          <button
            key={items[0].id}
            style={{ left, top: py }}
            className={"marker " + items[0].category}
            title={items.map((e) => e.title).join(" · ")}
            aria-label={
              single
                ? `${items[0].title} (${date(items[0].yearStart)})`
                : `${items.length} nearby events`
            }
            onPointerEnter={() =>
              setCallout({
                left,
                top: py,
                eyebrow: single
                  ? `${date(items[0].yearStart)} · ${items[0].category}`
                  : `${items.length} nearby events`,
                title: single ? items[0].title : items[0].region,
                subtitle: single
                  ? items[0].region
                  : items.map((x) => x.title).slice(0, 3).join(" · "),
              })
            }
            onPointerLeave={() => setCallout(null)}
            onFocus={() =>
              setCallout({
                left,
                top: py,
                eyebrow: single
                  ? `${date(items[0].yearStart)} · ${items[0].category}`
                  : `${items.length} nearby events`,
                title: single ? items[0].title : items[0].region,
                subtitle: single ? items[0].region : undefined,
              })
            }
            onBlur={() => setCallout(null)}
            onClick={() => (single ? goto(items[0]) : show(items))}
          >
            {!single ? (
              items.length
            ) : items[0].category === "battle" ? (
              <Swords size={16} />
            ) : (
              <ScrollText size={16} />
            )}
          </button>
        );
      })}
      {layers.Migrations &&
        active.map((f) => {
          const p = pos(f.originCoords);
          // Nudge migration origin marker clear if sitting right under active event pin
          const nearMain = Math.hypot(main.left - p.left, main.top - p.top) < 38;
          const mx = nearMain ? p.left - 34 : p.left;
          const my = nearMain ? p.top - 26 : p.top;
          return (
            <button
              className="marker flow"
              key={f.id}
              style={{ left: mx, top: my, color: causeColor[f.cause] }}
              title={f.name}
              aria-label={`Migration route: ${f.name}`}
              onPointerEnter={() =>
                setCallout({
                  left: mx,
                  top: my,
                  eyebrow: `${date(f.yearStart)}–${date(f.yearEnd)} · ${f.cause}`,
                  title: f.name,
                  subtitle: f.estimatedPopulation
                    ? `~${f.estimatedPopulation.toLocaleString("en-US")} people`
                    : "Click for route notes",
                })
              }
              onPointerLeave={() => setCallout(null)}
              onClick={() => flow(f)}
            >
              <MoveUpRight size={17} />
            </button>
          );
        })}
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
      {callout && (
        <div
          className="map-callout panel"
          style={{
            left: Math.min(w - 130, Math.max(130, callout.left)),
            top: Math.max(78, callout.top - 28),
          }}
          aria-hidden="true"
        >
          <small>{callout.eyebrow}</small>
          <strong>{callout.title}</strong>
          {callout.subtitle && <span>{callout.subtitle}</span>}
        </div>
      )}
      {list.length > 0 && (
        <div className="cluster panel">
          {list.map((e) => (
            <button key={e.id} onClick={() => goto(e)}>
              <span>{e.title}</span>
              <small>{date(e.yearStart)}</small>
            </button>
          ))}
          <button onClick={() => show([])}>Close</button>
        </div>
      )}
      {layers.Empires && !mobile && (
        <div className="legend-pill panel" aria-label="Active territories">
          {snap.polities.slice(0, 5).map((p) => (
            <button key={p.name} onClick={() => place(p)}>
              <i
                className={
                  p.status === "administered"
                    ? "swatch admin"
                    : p.status === "proposed"
                      ? "swatch prop"
                      : "swatch"
                }
                style={{ backgroundColor: p.color, borderColor: p.color }}
              />
              <span>{p.name}</span>
            </button>
          ))}
        </div>
      )}
      <div className="zoom panel">
        <button title="Zoom in" aria-label="Zoom in" onClick={() => change(1.35)}>
          <Plus />
        </button>
        <button
          title="Zoom out"
          aria-label="Zoom out"
          onClick={() => change(1 / 1.35)}
        >
          <Minus />
        </button>
        <button
          title="Recenter map"
          aria-label="Recenter map"
          onClick={() => set({ x: 0, y: 0, z: 1 })}
        >
          <LocateFixed />
        </button>
      </div>
      <div className="scale">
        {scaleKm} km
        <div style={{ width: scaleWidth }} />
      </div>
    </div>
  );
}
