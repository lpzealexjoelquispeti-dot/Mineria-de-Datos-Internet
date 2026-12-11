import { useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { ArrowRight, MapPin } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from "recharts";

import { useResource } from "../hooks/useResource";
import type { FilaTerritorial, Indicadores, Nivel } from "../types/inteligencia";
import { formatNumber } from "../utils/format";
import { AwaitData, decimal, percentage } from "./AnalysisUI";

export const numero = (v: number | null | undefined) => v == null ? "—" : formatNumber(v);
export const tasa = (v: number | null | undefined) => v == null ? "—" : percentage(v);
export const puntos = (v: number | null | undefined) => v == null ? "—" : decimal(v) + " pp";

export function mediana(valores: (number | null | undefined)[]) {
  const v = valores.filter((x): x is number => x != null).sort((a, b) => a - b);
  const medio = Math.floor(v.length / 2);
  return v.length === 0 ? null : ((v[medio - (v.length % 2 === 0 ? 1 : 0)] ?? 0) + (v[medio] ?? 0)) / 2;
}

export function RankedRows({ filas, medir, label, seleccionado, elegir }: {
  filas: FilaTerritorial[]; medir: (f: FilaTerritorial) => number | null | undefined; label: (v: number | null | undefined) => string;
  seleccionado: string; elegir: (codigo: string) => void;
}) {
  const lista = useRef<HTMLOListElement>(null);
  const anteriores = useRef(new Map<string, number>());
  const principales = filas.slice(0, 8);
  useLayoutEffect(() => {
    const reducir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const posiciones = new Map<string, number>();
    lista.current?.querySelectorAll<HTMLLIElement>("li[data-codigo]").forEach((nodo) => {
      const codigo = nodo.dataset.codigo ?? "";
      const y = nodo.offsetTop;
      posiciones.set(codigo, y);
      const anterior = anteriores.current.get(codigo);
      if (!reducir && anterior !== undefined && anterior !== y) {
        nodo.getAnimations().forEach((a) => a.cancel());
        nodo.animate([{ transform: `translateY(${anterior - y}px)` }, { transform: "translateY(0)" }], { duration: 230, easing: "ease-out" });
      }
    });
    anteriores.current = posiciones;
  });
  const maximo = Math.max(1, ...principales.map((f) => Math.abs(medir(f) ?? 0)));
  return <ol ref={lista} className="intel-ranking">
    {principales.map((fila, i) => <li data-codigo={fila.codigo} key={fila.codigo}>
      <button type="button" aria-pressed={fila.codigo === seleccionado} onClick={() => elegir(fila.codigo)}>
        <span className="rank-pos">{i + 1}</span><span className="rank-name">{fila.nombre}<small>{fila.provincia}</small></span>
        <span className="rank-meter" aria-hidden="true"><i style={{ width: `${Math.abs(medir(fila) ?? 0) / maximo * 100}%` }} /></span>
        <strong>{label(medir(fila))}</strong><ArrowRight size={16} aria-hidden="true" />
      </button>
    </li>)}
  </ol>;
}

type Mapa = { ancho: number; alto: number; formas: Record<string, string> };
const cargarMapa = async () => {
  const r = await fetch("/mapas/la-paz-municipios.json");
  if (!r.ok) throw new Error("No se pudo leer la cartografía local.");
  return await r.json() as Mapa;
};

export function MapaMunicipal({ filas, nivel, elegido, titulo, medir, etiqueta, seleccionar }: {
  filas: FilaTerritorial[]; nivel: Nivel; elegido: string; titulo: string;
  medir: (fila: FilaTerritorial) => number | null | undefined;
  etiqueta: (n: number | null | undefined) => string; seleccionar: (c: string) => void;
}) {
  const recurso = useResource(cargarMapa);
  const tabla = new Map(filas.map((f) => [f.codigo, f]));
  const valores = filas.map(medir).filter((n): n is number => n != null);
  const minimo = Math.min(0, ...valores), maximo = Math.max(0, ...valores);
  const [bajo, alto] = [minimo, maximo];
  return <AwaitData resource={recurso}>{(mapa) => <>
    <div className="intel-map-content">
      <svg className="intel-map" viewBox={`0 0 ${mapa.ancho} ${mapa.alto}`} role="group" aria-label={`Mapa referencial. ${titulo}`}>
        {Object.entries(mapa.formas).map(([codigo, camino]) => {
          const fila = tabla.get(nivel === "provincia" ? codigo.slice(0, 3) : codigo);
          const activa = fila?.codigo === elegido;
          const valor = fila && medir(fila);
          const mezcla = valor == null ? 0 : Math.round(24 + 76 * ((valor - bajo) / (alto - bajo || 1)));
          const color = valor == null ? "var(--map-empty)" : `color-mix(in srgb,var(--chart-primary) ${mezcla}%,var(--panel-tint))`;
          const interactivo = fila && (nivel === "municipio" || codigo === Object.keys(mapa.formas).find((c) => c.startsWith(fila.codigo)));
          return <path key={codigo} d={camino} fillRule="evenodd" fill={color} data-selected={activa || undefined}
            aria-label={interactivo ? `${fila.nombre}: ${etiqueta(valor)}` : undefined} role={interactivo ? "button" : undefined}
            aria-pressed={interactivo ? activa : undefined} tabIndex={interactivo ? 0 : undefined}
            onClick={fila ? () => seleccionar(fila.codigo) : undefined} onKeyDown={interactivo ? (e) => {
              if (e.key === "Enter" || e.key === " ") { e.preventDefault(); seleccionar(fila.codigo); }
            } : undefined}>
            {fila && <title>{fila.nombre} · {etiqueta(valor)}</title>}
          </path>;
        })}
      </svg>
      <div className="map-legend"><strong>{titulo}</strong><i /><span>{etiqueta(bajo)}</span><span>{etiqueta(alto)}</span></div>
      <p className="map-note"><MapPin size={17} aria-hidden="true" /> Límites referenciales del Atlas SDSN Bolivia y GeoBolivia armonizados con el INE. <a href="https://github.com/lab-tecnosocial/municipios-bolivia-2024">Lab TecnoSocial</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></p>
    </div>
  </>}</AwaitData>;
}

const tooltipStyle = { background: "var(--paper)", color: "var(--ink)", borderColor: "var(--line)", borderRadius: 10 };
const eje = { fill: "var(--muted)", fontSize: 12 };
const unidades = (n: number) => `${n} %`;
const motionPreference = () => window.matchMedia("(prefers-reduced-motion: reduce)");
const subscribeMotion = (listener: () => void) => {
  const media = motionPreference();
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
};
const animationEnabled = () => !motionPreference().matches;

export function DispersionEquipos({ filas, onSelect }: { filas: FilaTerritorial[]; onSelect: (s: string) => void }) {
  const animar = useSyncExternalStore(subscribeMotion, animationEnabled);
  const x = mediana(filas.map((f) => f.indicadores.pct_equipado));
  const y = mediana(filas.map((f) => f.indicadores.pct_algun));
  const datos = filas.flatMap((f) => f.indicadores.pct_equipado == null || f.indicadores.pct_algun == null ? [] : [{
    nombre: f.nombre, codigo: f.codigo, cluster: f.cluster?.perfil ?? 0,
    x: f.indicadores.pct_equipado, y: f.indicadores.pct_algun, z: f.indicadores.algun_no ?? 0,
  }]);
  return <>
    <div className="intel-chart" role="region" aria-label="Dispersión de equipamiento y acceso; los valores también están en la tabla">
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={{ top: 14, right: 14, bottom: 21, left: 4 }}>
          <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 5" />
          <XAxis type="number" dataKey="x" name="Con dispositivo" domain={[0,100]} unit=" %" tick={eje} label={{ value: "Equipamiento en universo TIC (%)", position: "insideBottom", offset: -10, fill: "var(--muted)" }} />
          <YAxis type="number" dataKey="y" name="Con Internet" domain={[0,100]} unit=" %" tick={eje} width={55} />
          <ZAxis dataKey="z" range={[60, 620]} name="Viviendas sin Internet" />
          {x != null && <ReferenceLine x={x} stroke="var(--muted)" strokeDasharray="5 4" />}
          {y != null && <ReferenceLine y={y} stroke="var(--muted)" strokeDasharray="5 4" />}
          <Tooltip cursor={{strokeDasharray:"3 3"}} content={({ active, payload }) => {
            const punto = payload?.[0]?.payload as (typeof datos)[number] | undefined;
            return active && punto ? <div className="intel-tooltip"><strong>{punto.nombre}</strong><span>Con equipo {tasa(punto.x)}</span><span>Con acceso {tasa(punto.y)}</span><span>Sin Internet {numero(punto.z)}</span></div> : null;
          }} />
          {[0,1,2].map((grupo) => {
            const serie = datos.filter((d) => d.cluster === grupo);
            return serie.length ? <Scatter key={grupo} name={grupo ? `Perfil ${grupo}` : "Territorio"}
              data={serie} fill={grupo === 2 ? "var(--chart-alt)" : "var(--chart-primary)"}
              onClick={(p) => onSelect(p.payload.codigo)} isAnimationActive={animar} animationDuration={250} /> : null;
          })}
        </ScatterChart>
      </ResponsiveContainer>
    </div>
    <p className="insight-line">Vertical: viviendas TIC con Internet. Horizontal: viviendas TIC con algún dispositivo. Cada punto representa un territorio. El tamaño indica cuántas viviendas declararon no tener Internet y el color indica el perfil municipal.</p>
    <p className="insight-line">Las líneas son las medianas de los territorios visibles: {tasa(x)} de equipamiento y {tasa(y)} de acceso. En el cuadrante inferior derecho coinciden más equipamiento y menos acceso que las medianas.</p>
  </>;
}

export function ModalidadesAgrupadas({ areas }: { areas: FilaTerritorial["areas"] }) {
  const animar = useSyncExternalStore(subscribeMotion, animationEnabled);
  const datos = Object.entries(areas).map(([area, d]) => ({ area: area === "rural" ? "Rural" : "Urbana",
    Acceso: d.pct_algun, Fijo: d.pct_fijo, Móvil: d.pct_movil }));
  return <div className="intel-chart intel-chart--compact" role="region" aria-label="Porcentaje de acceso por área y modalidad">
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={datos} margin={{ top: 12, bottom: 4 }}>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" /><XAxis dataKey="area" tick={eje} />
        <YAxis domain={[0,100]} tick={eje} width={52} tickFormatter={unidades} />
        <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: "var(--ink)" }} formatter={(value: number) => tasa(value)} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="Acceso" fill="var(--chart-primary)" radius={[4, 4, 0, 0]} isAnimationActive={animar} animationDuration={240} />
        <Bar dataKey="Fijo" fill="var(--chart-urban)" radius={[4, 4, 0, 0]} isAnimationActive={animar} animationDuration={240} />
        <Bar dataKey="Móvil" fill="var(--chart-alt)" radius={[4, 4, 0, 0]} isAnimationActive={animar} animationDuration={240} />
      </BarChart>
    </ResponsiveContainer>
  </div>;
}

const equipos = [
  ["sin_ambos", "Celular y computadora", "var(--chart-alt)"], ["sin_solo_celular", "Solo celular confirmado", "var(--chart-primary)"],
  ["sin_solo_computadora", "Solo computadora confirmada", "var(--chart-urban)"], ["sin_ninguno", "Ninguno confirmado", "var(--chart-rural)"],
  ["sin_uno_otro_indeterminado", "Un Sí y otro indeterminado", "var(--chart-soft)"], ["sin_sin_si_indeterminado", "Sin Sí y con indeterminación", "var(--muted)"],
] as const;

export function EquiposApilados({ datos }: { datos: Indicadores }) {
  const base = datos.algun_no ?? 0;
  const grupo = equipos.map(([key, label, color]) => ({ label, color, n: datos[key] ?? 0 }));
  return <>
    <div className="intel-stack" aria-hidden="true">{grupo.map(({ label, color, n }) =>
      <i key={label} title={`${label} · ${numero(n)}`} style={{ width: `${base ? n * 100 / base : 0}%`, background: color }} />)}</div>
    <ul className="intel-legend">{grupo.map(({ label, color, n }) => <li key={label}><i style={{ background: color }} /><span>{label}</span><strong>{numero(n)}</strong></li>)}</ul>
  </>;
}
