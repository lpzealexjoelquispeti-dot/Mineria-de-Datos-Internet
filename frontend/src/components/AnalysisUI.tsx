import { Download, FileText } from "lucide-react";
import { useRef, type ReactNode } from "react";

import { exportChart, exportCsv, type CsvCell } from "../utils/export";
import { formatDate } from "../utils/format";
import { EmptyState, ErrorState, LoadingState } from "./States";

export const decimal = (value: number, digits = 2) =>
  value.toLocaleString("es-BO", { minimumFractionDigits: digits, maximumFractionDigits: digits });
export const percentage = (value: number, digits = 2) => decimal(value, digits) + " %";

export function AwaitData<T>({ resource, children }: {
  resource: { data?: T; error?: string; reload: () => void }; children: (value: T) => ReactNode;
}) {
  if (resource.error) return <ErrorState message={resource.error} onRetry={resource.reload} />;
  return resource.data ? <>{children(resource.data)}</> : <LoadingState />;
}

export function ViewTitle({ phase, title, children }: { phase: string; title: string; children: ReactNode }) {
  return <header className="view-title">
    <div className="eyebrow">{phase}</div>
    <h1>{title}</h1>
    <p>{children}</p>
  </header>;
}

export function Evidence({ result, method, denominator, limitation, ids, date }: {
  result: string; method: string; denominator: string; limitation: string; ids?: string; date?: string;
}) {
  return <details className="evidence">
    <summary><FileText size={16} aria-hidden="true" /> Fuente y metodología</summary>
    <dl>
      <dt>Fuente</dt><dd>INE, Censo de Población y Vivienda 2024, La Paz</dd>
      <dt>Artefacto</dt><dd><code>{result}</code></dd>
      <dt>Técnica y proceso</dt><dd>{method}</dd>
      <dt>Unidad y denominador</dt><dd>{denominator}</dd>
      {date && <><dt>Generación</dt><dd>{formatDate(date)}</dd></>}
      <dt>Alcance</dt><dd>{limitation}</dd>
      {ids && <><dt>Matriz de 48 resultados</dt><dd>{ids.split(" · ").map((id, index) => <span key={id}>
        {index > 0 && " · "}<a href={"#metodologia?hallazgo=" + encodeURIComponent(id.replace(/\*$/, ""))}>{id}</a>
      </span>)}</dd></>}
    </dl>
  </details>;
}

export function ChartTools({ children, title, source, filename, legend }: {
  children?: ReactNode; title: string; source: string; filename: string; legend?: string[];
}) {
  const chart = useRef<HTMLDivElement>(null);
  return <div ref={chart} className="chart-tools">
    {children}
    <button className="button button--subtle chart-download" type="button" onClick={() => {
      const svg = chart.current?.querySelector("svg[data-graphic], svg.recharts-surface");
      if (svg instanceof SVGSVGElement) exportChart(svg, filename, title, source, legend);
    }}><Download size={16} aria-hidden="true" /> Descargar SVG<span className="sr-only"> — {title}</span></button>
  </div>;
}

export function DataTable({ title, headers, rows, formatted, filename }: {
  title: string; headers: string[]; rows: CsvCell[][]; formatted?: (row: CsvCell[], column: number) => ReactNode; filename: string;
}) {
  return <section className="analysis-card data-card">
    <div className="card-heading">
      <h2>{title}</h2>
      <button className="button button--subtle" type="button" disabled={!rows.length} onClick={() => exportCsv(filename, headers, rows)}>
        <Download size={16} aria-hidden="true" /> Exportar CSV<span className="sr-only"> — {title}</span>
      </button>
    </div>
    {!rows.length ? <EmptyState /> : <div className="data-table" role="region" aria-label={title} tabIndex={0}>
      <table>
        <thead><tr>{headers.map((name) => <th scope="col" key={name}>{name}</th>)}</tr></thead>
        <tbody>{rows.map((row, index) => <tr key={String(row[0]) + ":" + index}>{row.map((value, column) => {
          const content = formatted ? formatted(row, column) : value ?? "No disponible";
          return column === 0 ? <th scope="row" key={column}>{content}</th> : <td key={column}>{content}</td>;
        })}</tr>)}</tbody>
      </table>
    </div>}
  </section>;
}

export interface ChartPoint { x: number; y: number; label?: string }
export interface ChartSeries {
  name: string; color: string; points: ChartPoint[]; kind?: "line" | "dots" | "reference" | "center";
}

export function XYPlot({ series, xTicks, yTicks, xLabel, yLabel, xUnit = "", yUnit = "", title }: {
  series: ChartSeries[]; xTicks: number[]; yTicks: number[]; xLabel: string; yLabel: string;
  xUnit?: string; yUnit?: string; title: string;
}) {
  const left = 78, right = 630, top = 20, bottom = 230;
  const scale = (ticks: number[], from: number, to: number) => {
    const minimum = ticks[0] ?? 0;
    const interval = (ticks.at(-1) ?? minimum + 1) - minimum || 1;
    return (value: number) => from + (to - from) * (value - minimum) / interval;
  };
  const x = scale(xTicks, left, right), y = scale(yTicks, bottom, top);
  const tick = (value: number, suffix: string) => value.toLocaleString("es-BO", { maximumFractionDigits: 2 }) + suffix;
  return <div className="plot-scroll" tabIndex={0}>
    <svg data-graphic="xy" viewBox="0 0 660 345" role="img" aria-label={title}>
      <title>{title}</title>
      <rect x={left} y={top} width={right - left} height={bottom - top} fill="#f4f8fb" />
      {yTicks.map((value) => <g key={value}>
        <line x1={left} x2={right} y1={y(value)} y2={y(value)} stroke="#d3dfe9" />
        <text x={left - 10} y={y(value) + 5} textAnchor="end" fill="#364d64" fontSize="15">{tick(value, yUnit)}</text>
      </g>)}
      {xTicks.map((value) => <g key={value}>
        <line y1={top} y2={bottom} x1={x(value)} x2={x(value)} stroke="#d3dfe9" />
        <text x={x(value)} y={bottom + 23} textAnchor="middle" fill="#364d64" fontSize="15">{tick(value, xUnit)}</text>
      </g>)}
      <path d={"M" + left + " " + top + " V" + bottom + " H" + right} stroke="#657991" fill="none" />
      {series.map(({ name, color, points, kind = "line" }) => <g key={name}>
        {(kind === "line" || kind === "reference") && <polyline
          points={points.map((point) => x(point.x) + "," + y(point.y)).join(" ")}
          fill="none" stroke={color} strokeWidth={kind === "reference" ? 2 : 3}
          strokeDasharray={kind === "reference" ? "6 6" : undefined}
        />}
        {(kind === "dots" || (kind === "line" && points.length < 20)) && points.map((point, i) => <circle
          key={i} cx={x(point.x)} cy={y(point.y)} r={kind === "dots" ? 4 : 4.5} fill={color} fillOpacity={0.83}
          stroke="white" strokeWidth={1} tabIndex={points.length <= 20 ? 0 : undefined}
        ><title>{point.label ?? (name + " · " + tick(point.x, xUnit) + " / " + tick(point.y, yUnit))}</title></circle>)}
        {kind === "center" && points.map((point, i) => <g key={i} tabIndex={0}>
          <path d={"M" + x(point.x) + " " + (y(point.y) - 9) + " l9 9 -9 9 -9 -9z"} fill="white" stroke={color} strokeWidth={3} />
          <title>{point.label ?? name}</title>
        </g>)}
      </g>)}
      <text x={(left + right) / 2} y={bottom + 52} textAnchor="middle" fill="#152e46" fontSize="15" fontWeight="700">{xLabel}</text>
      <text transform={"translate(18 " + (top + bottom) / 2 + ") rotate(-90)"} textAnchor="middle" fill="#152e46" fontSize="15" fontWeight="700">{yLabel}</text>
      {series.map((item, index) => <g key={item.name} transform={"translate(" + (left + index % 3 * 185) + " " + (304 + Math.floor(index / 3) * 23) + ")"}>
        <path d="M0 0h18" stroke={item.color} strokeWidth="4" strokeDasharray={item.kind === "reference" ? "4 4" : undefined} />
        <text x={25} y={5} fill="#364d64" fontSize="14">{item.name}</text>
      </g>)}
    </svg>
  </div>;
}

export function BarRows({ items, label, unit = "%", maximum = 100 }: {
  items: Array<{ label: string; value: number; color: string }>; label: string; unit?: string; maximum?: number;
}) {
  const offset = 195, length = 390;
  return <div className="plot-scroll" tabIndex={0}>
    <svg data-graphic="bar" viewBox={"0 0 680 " + (items.length * 33 + 51)} role="img" aria-label={label}>
      <title>{label}</title>
      {[0, 0.25, 0.5, 0.75, 1].map((tick) => <g key={tick}>
        <line x1={offset + tick * length} x2={offset + tick * length} y1={14} y2={items.length * 33 + 13} stroke="#d3dfe9" />
        <text x={offset + tick * length} y={items.length * 33 + 37} textAnchor="middle" fill="#364d64" fontSize="14">{Number((maximum * tick).toFixed(1))}{unit}</text>
      </g>)}
      {items.map((item, index) => <g key={item.label} transform={"translate(0 " + (index * 33 + 13) + ")"}>
        <text x={offset - 10} y={20} textAnchor="end" fill="#263d54" fontSize="14">{item.label.length > 25 ? item.label.slice(0, 24) + "…" : item.label}</text>
        <rect x={offset} y={3} width={Math.max(0, item.value / maximum * length)} height={23} rx={4} fill={item.color} />
        <text x={offset + length + 10} y={20} fill="#172c44" fontSize="14" fontWeight="700">{decimal(item.value)} {unit}</text>
        <title>{item.label} · {decimal(item.value)} {unit}</title>
      </g>)}
    </svg>
  </div>;
}
