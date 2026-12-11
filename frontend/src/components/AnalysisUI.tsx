import { Download, FileText, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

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

export function ViewTitle({ phase, title, icon: Icon, children }: { phase: string; title: string; icon?: LucideIcon; children: ReactNode }) {
  return <header className={Icon ? "view-title view-title--icon" : "view-title"} aria-label={phase}>
    {Icon && <span className="dashboard-icon"><Icon size={25} aria-hidden="true" /></span>}
    <div><h1>{title}</h1><p>{children}</p></div>
  </header>;
}

export function Evidence({ result, method, denominator, limitation, ids, date, model, variables, notebook, script, metric, interpretation }: {
  result: string; method: string; denominator: string; limitation: string; ids?: string; date?: string;
  model?: string; variables?: string; notebook?: string; script?: string; metric?: string; interpretation?: string;
}) {
  return <details className="evidence">
    <summary><FileText size={16} aria-hidden="true" /> ¿En qué se basa este resultado?</summary>
    <dl>
      <dt>Fuente</dt><dd>INE, Censo de Población y Vivienda 2024, La Paz</dd>
      <dt>Artefacto</dt><dd><code>{result}</code></dd>
      <dt>Técnica y proceso</dt><dd>{method}</dd>
      <dt>Unidad y denominador</dt><dd>{denominator}</dd>
      {model && <><dt>Modelo</dt><dd>{model}</dd></>}
      {variables && <><dt>Variables</dt><dd>{variables}</dd></>}
      {notebook && <><dt>Notebook</dt><dd><code>{notebook}</code></dd></>}
      {script && <><dt>Script o endpoint</dt><dd><code>{script}</code></dd></>}
      {metric && <><dt>Métrica</dt><dd>{metric}</dd></>}
      {interpretation && <><dt>Interpretación</dt><dd>{interpretation}</dd></>}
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

export function DataTable({ title, headers, rows, formatted, filename, exportData }: {
  title: string; headers: string[]; rows: CsvCell[][]; formatted?: (row: CsvCell[], column: number) => ReactNode; filename: string;
  exportData?: { headers: string[]; rows: CsvCell[][] };
}) {
  return <section className="analysis-card data-card">
    <div className="card-heading">
      <h2>{title}</h2>
      <button className="button button--subtle" type="button" disabled={!rows.length} onClick={() => exportCsv(filename, exportData?.headers ?? headers, exportData?.rows ?? rows)}>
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
  name: string; color: string; points: ChartPoint[]; kind?: "line" | "dots" | "reference" | "center" | "bars";
  shape?: "circle" | "square";
  dash?: string;
}

export function usePlotWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(660);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry && entry.contentRect.width > 0) setWidth(Math.round(entry.contentRect.width));
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return { ref, width };
}

export function XYPlot({ series, xTicks, yTicks, xLabel, yLabel, xUnit = "", yUnit = "", title }: {
  series: ChartSeries[]; xTicks: number[]; yTicks: number[]; xLabel: string; yLabel: string;
  xUnit?: string; yUnit?: string; title: string;
}) {
  const { ref, width } = usePlotWidth();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const small = width < 470;
  const left = small ? 49 : 64, right = width - (small ? 19 : 31), top = 15;
  const bottom = small ? 202 : width > 850 ? 319 : 245;
  const yLabelPosition = (top + bottom) / 2;
  const font = small ? 12 : 15;
  const legendColumns = width >= 640 ? 3 : width >= 350 ? 2 : 1;
  const height = bottom + 72 + Math.ceil(series.length / legendColumns) * 23;
  const scale = (ticks: number[], from: number, to: number) => {
    const minimum = ticks[0] ?? 0;
    const interval = (ticks.at(-1) ?? minimum + 1) - minimum || 1;
    return (value: number) => from + (to - from) * (value - minimum) / interval;
  };
  const x = scale(xTicks, left, right), y = scale(yTicks, bottom, top);
  const tick = (value: number, suffix: string) => value.toLocaleString("es-BO", { maximumFractionDigits: 2 }) + suffix;
  const plotted = series.flatMap(({ name, color, points, kind = "line", shape }) =>
    kind === "reference" ? [] : points.map((point) => ({
      ...point, name, color, kind, shape, showMarker: kind !== "bars" && (kind !== "line" || points.length < 20),
    })));
  const active = activeIndex === null ? undefined : plotted[activeIndex];
  const describe = (point: NonNullable<typeof active>) => point.label ?? (point.name + " · " + tick(point.x, xUnit) + " / " + tick(point.y, yUnit));

  return <div ref={ref} className="chart-canvas">
    <svg data-graphic="xy" viewBox={"0 0 " + width + " " + height} role="img" aria-label={title}
      onPointerMove={(event) => {
        const box = event.currentTarget.getBoundingClientRect();
        const px = (event.clientX - box.left) * width / box.width;
        const py = (event.clientY - box.top) * height / box.height;
        if (px < left || px > right || py < top || py > bottom) return;
        let closest = 15 ** 2;
        let index = -1;
        plotted.forEach((point, i) => {
          const distance = (x(point.x) - px) ** 2 + (y(point.y) - py) ** 2;
          if (distance < closest) { closest = distance; index = i; }
        });
        if (index >= 0) setActiveIndex(index);
      }}>
      <title>{title}</title>
      {yTicks.map((value) => <g key={value}>
        <line x1={left} x2={right} y1={y(value)} y2={y(value)} stroke="#d6e0dc" />
        <text x={left - 7} y={y(value) + 4} textAnchor="end" fill="#49616a" fontSize={font}>{tick(value, yUnit)}</text>
      </g>)}
      {xTicks.map((value, index) => <g key={value}>
        {(!small || xTicks.length < 8 || index % 2 === 0 || index === xTicks.length - 1) && <>
          <line y1={top} y2={bottom} x1={x(value)} x2={x(value)} stroke="#e2e9e6" />
          <text x={x(value)} y={bottom + 20} textAnchor="middle" fill="#49616a" fontSize={font}>{tick(value, xUnit)}</text>
        </>}
      </g>)}
      <path d={"M" + left + " " + top + " V" + bottom + " H" + right} stroke="#536972" fill="none" />
      {series.map(({ name, color, points, kind = "line", dash }) => (kind === "line" || kind === "reference") &&
        <polyline key={name} points={points.map((point) => x(point.x) + "," + y(point.y)).join(" ")}
          fill="none" stroke={color} strokeWidth={kind === "reference" ? 2 : 3}
          strokeDasharray={kind === "reference" ? "6 5" : dash} />)}
      {series.filter((item) => item.kind === "bars").map((item) =>
        item.points.map((point, index) => {
          const step = pointsSpacing(item.points, index);
          const bar = Math.max(1, x(point.x + step / 2) - x(point.x - step / 2) - 3);
          return <rect key={index} x={x(point.x) - bar / 2} y={y(point.y)} width={bar} height={bottom - y(point.y)}
            fill={item.color} onPointerEnter={() => setActiveIndex(index)} onClick={() => setActiveIndex(index)}><title>{point.label}</title></rect>;
        }))}
      {active && <>
        <line data-inspection="true" x1={x(active.x)} x2={x(active.x)} y1={top} y2={bottom} stroke="#8b9d96" strokeDasharray="3 3" />
        <line data-inspection="true" x1={left} x2={right} y1={y(active.y)} y2={y(active.y)} stroke="#8b9d96" strokeDasharray="3 3" />
      </>}
      {plotted.map((point, index) => {
        if (!point.showMarker && index !== activeIndex) return null;
        const cx = x(point.x), cy = y(point.y);
        const radius = index === activeIndex ? 6 : 4.5;
        return <g key={index} data-inspection={point.showMarker ? undefined : true} onPointerEnter={() => setActiveIndex(index)} onClick={() => setActiveIndex(index)}>
          {point.kind === "center" ? <path d={"M" + cx + " " + (cy - 8) + " l8 8 -8 8 -8 -8z"} fill="white" stroke={point.color} strokeWidth={3} />
            : point.shape === "square" ? <rect x={cx - radius} y={cy - radius} width={radius * 2} height={radius * 2} fill={point.color} stroke="white" />
              : <circle cx={cx} cy={cy} r={radius} fill={point.color} fillOpacity={.86} stroke="white" />}
          <circle data-inspection="true" cx={cx} cy={cy} r={11} fill="transparent"><title>{describe(point)}</title></circle>
        </g>;
      })}
      <text x={(left + right) / 2} y={bottom + 44} textAnchor="middle" fill="#172a31" fontSize={font} fontWeight="680">{xLabel}</text>
      <text transform={"translate(13 " + yLabelPosition + ") rotate(-90)"} textAnchor="middle" fill="#172a31" fontSize={font} fontWeight="680">{yLabel}</text>
      {series.map((item, index) => <g key={item.name}
        transform={"translate(" + (left + index % legendColumns * ((width - left) / legendColumns)) + " " +
          (bottom + 65 + Math.floor(index / legendColumns) * 23) + ")"}>
        {item.kind === "center" ? <path d="M7 -6 l6 6 -6 6 -6 -6z" fill="white" stroke={item.color} strokeWidth="2" />
          : item.shape === "square" ? <rect x="4" y="-4" width="8" height="8" fill={item.color} />
            : <path d="M0 0h15" stroke={item.color} strokeWidth="3" strokeDasharray={item.kind === "reference" ? "4 4" : item.dash} />}
        <text x="21" y="5" fill="#364d55" fontSize={font}>{item.name}</text>
      </g>)}
    </svg>
    {plotted.length > 0 && <div className="plot-readout" role="group" tabIndex={0}
      aria-label="Consultar datos del gráfico. Usa las flechas para cambiar de punto."
      onKeyDown={(event) => {
        const key = event.key;
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(key)) return;
        event.preventDefault();
        setActiveIndex((previous) => key === "Home" ? 0 : key === "End" ? plotted.length - 1 :
          ((previous ?? (key === "ArrowLeft" ? 0 : -1)) + (key === "ArrowLeft" ? -1 : 1) + plotted.length) % plotted.length);
      }}>
      <span aria-live="polite">{active ? describe(active) : "Selecciona un punto o usa las flechas para consultar el valor."}</span>
    </div>}
  </div>;
}

function pointsSpacing(points: ChartPoint[], index: number) {
  const point = points[index]!;
  const next = points[index + 1];
  return next ? next.x - point.x : point.x - (points[index - 1]?.x ?? point.x - 1);
}

export function BarRows({ items, label, unit = "%", maximum = 100 }: {
  items: Array<{ label: string; value: number; color: string }>; label: string; unit?: string; maximum?: number;
}) {
  const { ref, width } = usePlotWidth();
  const small = width < 465;
  const left = small ? 14 : Math.min(182, width * .25);
  const top = small ? 15 : 12, step = small ? 48 : 34;
  const right = width - (small ? 59 : 83);
  const length = right - left;
  const axis = top + items.length * step + 3;
  return <div className="chart-canvas" ref={ref}>
    <svg data-graphic="bar" viewBox={"0 0 " + width + " " + (axis + 28)} role="img" aria-label={label}>
      <title>{label}</title>
      {[0, 0.25, 0.5, 0.75, 1].map((tick) => <g key={tick}>
        <line x1={left + tick * length} x2={left + tick * length} y1={small ? axis - 4 : 8} y2={axis + 3} stroke="#c9d5d0" />
        <text x={left + tick * length} y={axis + 20} textAnchor="middle" fill="#49616a" fontSize={small ? 12 : 14}>{Number((maximum * tick).toFixed(1))}{unit}</text>
      </g>)}
      {items.map((item, index) => {
        const name = !small && item.label.length > 25 ? item.label.slice(0, 24) + "…" : item.label;
        return <g key={item.label} transform={"translate(0 " + (index * step + top) + ")"} tabIndex={0}
          aria-label={item.label + " " + decimal(item.value) + " " + unit}>
          <text x={small ? left : left - 9} y={small ? 7 : 18} textAnchor={small ? "start" : "end"} fill="#263e45" fontSize={small ? 13 : 15}>{name}</text>
          <rect x={left} y={small ? 14 : 2} width={Math.max(0, item.value / maximum * length)} height={small ? 17 : 22} rx="2" fill={item.color} />
          <text x={right + 7} y={small ? 28 : 18} fill="#172a31" fontSize={small ? 12 : 14} fontWeight="700">{decimal(item.value)} {unit}</text>
          <title>{item.label} · {decimal(item.value)} {unit}</title>
        </g>;
      })}
    </svg>
  </div>;
}
