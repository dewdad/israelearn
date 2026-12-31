import { useState } from "react";
import {
  BookOpen,
  ChartColumn,
  Columns2,
  Table as TableIcon,
} from "lucide-react";
import { studies, claims, trends } from "./catalog";
import type { Citation } from "./schema";
import { References, Reflect } from "./Drawer";

export default function Module({
  initial,
  initialIndex = 0,
}: {
  initial: number;
  initialIndex?: number;
}) {
  const [tab, swap] = useState(initial);
  const [index, pick] = useState(initialIndex);
  const [matrix, compare] = useState(false);

  const safeIdx =
    tab === 0
      ? Math.min(index, studies.length - 1)
      : tab === 1
        ? Math.min(index, claims.length - 1)
        : Math.min(index, trends.length - 1);

  const c = studies[safeIdx],
    q = claims[safeIdx],
    trend = trends[safeIdx];
  const names = ["Cultural frameworks", "Claim vs. Primary Record", "Trends"];
  const labels =
    tab === 0
      ? studies.map((s) => s.cultureOrRegime)
      : tab === 1
        ? claims.map((cl) => cl.commonClaim)
        : trends.map((t) => t.title);

  return (
    <>
      <h2>Antisemitism &amp; indoctrination</h2>
      <div className="tabs">
        {[BookOpen, Columns2, ChartColumn].map((Icon, i) => (
          <button
            aria-pressed={tab === i}
            key={i}
            onClick={() => {
              swap(i);
              pick(0);
              compare(false);
            }}
          >
            <Icon />
            {names[i]}
          </button>
        ))}
      </div>
      {tab === 0 && (
        <button className="text-link" onClick={() => compare(!matrix)}>
          {matrix ? "Return to explorer" : "Compare all frameworks"}{" "}
          <Columns2 />
        </button>
      )}
      {matrix ? (
        <div className="matrix">
          {studies.map((s, i) => (
            <button
              key={s.id}
              onClick={() => {
                pick(i);
                compare(false);
              }}
            >
              <strong>
                {s.cultureOrRegime}
                <small>{s.era}</small>
              </strong>
              <span>{s.mechanism.replaceAll("_", " ")}</span>
              <span>{s.coreTrope}</span>
            </button>
          ))}
        </div>
      ) : (
        <div className="study">
          <div className="selector">
            {labels.map((l, i) => (
              <button
                key={l}
                aria-pressed={safeIdx === i}
                onClick={() => pick(i)}
              >
                {l}
              </button>
            ))}
          </div>
          <select
            className="choose"
            aria-label={names[tab]}
            value={safeIdx}
            onChange={(e) => pick(+e.target.value)}
          >
            {labels.map((l, i) => (
              <option value={i} key={l}>
                {l}
              </option>
            ))}
          </select>
          <article key={safeIdx + "-" + tab}>
            {tab === 0 ? (
              <>
                <div className="eyebrow">
                  {c.era} · {c.mechanism.replaceAll("_", " ")}
                </div>
                <h2>{c.coreTrope}</h2>
                <p>{c.historicalOrigin}</p>
                <h3>Documented evidence</h3>
                <p>{c.documentedEvidence}</p>
                <h3>Modern echoes</h3>
                <p>{c.modernEcho}</p>
                <Reflect guidance={c.reflectionGuidance}>
                  What would show that a later author borrowed this idea, beyond
                  a resemblance in wording?
                </Reflect>
                <References records={c.citations} media={c.explainerMedia} />
              </>
            ) : tab === 1 ? (
              <>
                <div className="eyebrow">{q.category}</div>
                <h2>{q.commonClaim}</h2>
                <div className="comparison">
                  <div>
                    <h4>Archival record</h4>
                    {q.primarySources
                      .filter((x) => x.excerpt)
                      .map((s) => (
                        <p key={s.id}>
                          “{s.excerpt}”
                          <small>{s.publisher}</small>
                        </p>
                      ))}
                  </div>
                  <div>
                    <h4>Analysis</h4>
                    <p>{q.historicalReality}</p>
                    {q.keyMetrics.map((k) => (
                      <em key={k}>{k}</em>
                    ))}
                  </div>
                </div>
                <Reflect guidance={q.reflectionGuidance}>
                  What does the record resolve, and which questions still
                  require another source?
                </Reflect>
                <References
                  records={q.primarySources}
                  media={q.explainerMedia}
                />
              </>
            ) : (
              <Chart data={trend} />
            )}
          </article>
        </div>
      )}
    </>
  );
}

type TrendData = (typeof trends)[number] & {
  unit?: string;
  highlights?: string[];
};

function Chart({ data }: { data: TrendData }) {
  const [series, show] = useState(-1);
  const [row, hover] = useState(0);
  const [asTable, setTable] = useState(false);

  const safeRow = Math.min(row, data.rows.length - 1);
  const max = Math.max(
    1,
    ...data.rows.flatMap((r) =>
      r
        .slice(1)
        .filter((_, i) => series === -1 || series === i)
        .map(Number),
    ),
  );

  return (
    <>
      <div className="chart-head">
        <h2>{data.title}</h2>
        <button
          className="table-toggle"
          aria-pressed={asTable}
          onClick={() => setTable(!asTable)}
        >
          <TableIcon size={15} />
          {asTable ? "Chart view" : "Data table"}
        </button>
      </div>
      <p>{data.description}</p>
      {data.highlights && data.highlights.length > 0 && (
        <div className="kpi-strip">
          {data.highlights.map((h) => (
            <span key={h} className="kpi-chip">
              {h}
            </span>
          ))}
        </div>
      )}
      {data.unit && <div className="chart-unit">{data.unit}</div>}
      <div className="legend">
        {["All", ...data.series].map((s, i) => (
          <button
            key={s}
            aria-pressed={series === i - 1}
            onClick={() => show(i - 1)}
          >
            <i className={"bar b" + i} />
            {s}
          </button>
        ))}
      </div>
      {asTable ? (
        <div className="table-wrap">
          <table className="data-table">
            <caption>{data.title}</caption>
            <thead>
              <tr>
                <th scope="col">Benchmark</th>
                {data.series.map((s) => (
                  <th scope="col" key={s}>
                    {s}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.rows.map(([label, ...values]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  {values.map((v, i) => (
                    <td key={i}>{v.toLocaleString("en-US")}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="chart">
          {data.rows.map(([label, ...values], j) => (
            <button
              key={label}
              className={j === safeRow ? "chosen" : ""}
              onFocus={() => hover(j)}
              onPointerEnter={() => hover(j)}
              onClick={() => hover(j)}
            >
              <span>{label}</span>
              <div className="bars-col">
                {values.map((v, i) =>
                  series === -1 || series === i ? (
                    <div key={i} className="bar-row">
                      <div className="bar-track">
                        <i
                          className={"bar b" + (i + 1)}
                          style={{
                            width: Math.max(1.5, (+v / max) * 100) + "%",
                          }}
                        />
                      </div>
                      <b>{v.toLocaleString("en-US")}</b>
                    </div>
                  ) : null,
                )}
              </div>
            </button>
          ))}
        </div>
      )}
      <p className="chart-live" aria-live="polite">
        <strong>{data.rows[safeRow][0]}</strong> ·{" "}
        {data.series
          .map(
            (s, i) => s + ": " + data.rows[safeRow][i + 1].toLocaleString("en-US"),
          )
          .join(" · ")}
      </p>
      <References records={data.citations as Citation[]} />
    </>
  );
}
