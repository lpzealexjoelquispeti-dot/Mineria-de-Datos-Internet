import { useResource } from "../hooks/useResource";
import { api } from "../services/api";
import type { TreeNode } from "../types/api";
import { formatNumber } from "../utils/format";
import { AwaitData, decimal } from "./AnalysisUI";

export function TreeLevels() {
  const tree = useResource(api.nivelesClasificacion);
  return <AwaitData resource={tree}>{(node) => <ul className="tree-levels"><Branch node={node} /></ul>}</AwaitData>;
}

function Branch({ node, direction }: { node: TreeNode; direction?: string }) {
  const title = node.variable && node.umbral !== null
    ? node.variable.replace(/^categoricas__|^numericas__/, "") + " ≤ " + decimal(node.umbral, 3)
    : "Hoja";
  const label = <><strong>{title}</strong><span>{formatNumber(node.casos_train)} viviendas de entrenamiento · mayoría {node.clase_mayoritaria ? "con Internet" : "sin Internet"}</span></>;
  return <li>
    {direction && <div className="tree-direction">{direction}</div>}
    {node.hijos.length ? <details open={node.nivel === 0}>
      <summary>{label}</summary>
      <ul>{node.hijos.map((child, i) => <Branch key={child.id} node={child} direction={i === 0 ? "La condición se cumple" : "La condición no se cumple"} />)}</ul>
    </details> : <div className="tree-leaf">{label}{node.truncado && <small>La rama continúa en el árbol completo.</small>}</div>}
  </li>;
}
