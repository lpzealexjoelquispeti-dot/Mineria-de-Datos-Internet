function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export type CsvCell = string | number | null;

export function exportCsv(filename: string, headers: string[], rows: CsvCell[][]) {
  const escape = (value: CsvCell) => {
    const raw = value === null ? "" : String(value);
    const safe = typeof value === "string" && /^[\s]*[=+@-]/.test(raw) ? "'" + raw : raw;
    return '"' + safe.replaceAll('"', '""') + '"';
  };
  const csv = [headers, ...rows].map((row) => row.map(escape).join(",")).join("\r\n");
  download(new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }), filename + ".csv");
}

export function exportChart(element: SVGSVGElement, filename: string, title: string, source: string, legend: string[] = []) {
  const viewBox = element.viewBox.baseVal;
  const width = viewBox.width || element.width.baseVal.value;
  const height = viewBox.height || element.height.baseVal.value;
  const exportWidth = Math.max(width, 670);
  const ns = "http://www.w3.org/2000/svg";
  const file = document.createElementNS(ns, "svg");
  file.setAttribute("xmlns", ns);
  file.setAttribute("width", String(exportWidth));
  file.setAttribute("height", String(height + 100 + legend.length * 21));
  const background = document.createElementNS(ns, "rect");
  background.setAttribute("width", "100%");
  background.setAttribute("height", "100%");
  background.setAttribute("fill", "#fff");
  file.append(background);
  const label = (value: string, y: number, size: number, weight = "400") => {
    const text = document.createElementNS(ns, "text");
    text.setAttribute("x", "12");
    text.setAttribute("y", String(y));
    text.setAttribute("font-family", "Arial, sans-serif");
    text.setAttribute("font-size", String(size));
    text.setAttribute("font-weight", weight);
    text.setAttribute("fill", "#10263e");
    text.textContent = value;
    file.append(text);
  };
  label(title, 30, 16, "700");
  const graphic = element.cloneNode(true) as SVGSVGElement;
  graphic.setAttribute("y", "48");
  graphic.setAttribute("width", String(width));
  graphic.setAttribute("height", String(height));
  graphic.setAttribute("font-family", "Arial, sans-serif");
  graphic.querySelectorAll("[tabindex]").forEach((item) => item.removeAttribute("tabindex"));
  graphic.querySelectorAll("[data-inspection]").forEach((item) => item.remove());
  graphic.querySelectorAll(".recharts-label-list text").forEach((item) => item.setAttribute("font-size", "13"));
  file.append(graphic);
  legend.forEach((item, index) => label(item, height + 69 + index * 21, 14));
  label("Fuente: " + source, height + 74 + legend.length * 21, 13);
  download(new Blob([new XMLSerializer().serializeToString(file)], { type: "image/svg+xml;charset=utf-8" }), filename + ".svg");
}
