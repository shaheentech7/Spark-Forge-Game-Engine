export type PaintTool =
  | "select"
  | "brush"
  | "eraser"
  | "fill"
  | "text"
  | "line"
  | "circle"
  | "rect";

export interface PaintElementBase {
  id: string;
  groupId?: string;
  fillColor: string;
  outlineColor: string;
  outlineWidth: number;
}

export interface PaintPathElement extends PaintElementBase {
  type: "path";
  points: Array<{ x: number; y: number }>;
}

export interface PaintLineElement extends PaintElementBase {
  type: "line";
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface PaintRectElement extends PaintElementBase {
  type: "rect";
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PaintCircleElement extends PaintElementBase {
  type: "circle";
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

export interface PaintTextElement extends PaintElementBase {
  type: "text";
  x: number;
  y: number;
  text: string;
  fontSize: number;
}

export interface PaintRasterElement extends PaintElementBase {
  type: "raster";
  x: number;
  y: number;
  width: number;
  height: number;
  dataUrl: string;
}

export type PaintElement =
  | PaintPathElement
  | PaintLineElement
  | PaintRectElement
  | PaintCircleElement
  | PaintTextElement
  | PaintRasterElement;

export interface PaintDocument {
  width: number;
  height: number;
  elements: PaintElement[];
}

export interface PaintHistoryState {
  present: PaintDocument;
  past: PaintDocument[];
  future: PaintDocument[];
}

export const PAINT_CANVAS_SIZE = 240;

export function createEmptyPaintDocument(): PaintDocument {
  return {
    width: PAINT_CANVAS_SIZE,
    height: PAINT_CANVAS_SIZE,
    elements: [],
  };
}

export function createPaintHistory(initial?: PaintDocument): PaintHistoryState {
  return {
    present: initial ? cloneDoc(initial) : createEmptyPaintDocument(),
    past: [],
    future: [],
  };
}

export function cloneDoc(doc: PaintDocument): PaintDocument {
  return {
    width: doc.width,
    height: doc.height,
    elements: doc.elements.map((el) =>
      el.type === "path" ? { ...el, points: el.points.map((p) => ({ ...p })) } : { ...el },
    ),
  };
}

export function commitPaintDoc(history: PaintHistoryState, nextDoc: PaintDocument): PaintHistoryState {
  return {
    present: cloneDoc(nextDoc),
    past: [...history.past.slice(-39), cloneDoc(history.present)],
    future: [],
  };
}

export function undoPaintHistory(history: PaintHistoryState): PaintHistoryState {
  if (history.past.length === 0) return history;
  const prev = history.past[history.past.length - 1];
  return {
    present: cloneDoc(prev),
    past: history.past.slice(0, -1),
    future: [cloneDoc(history.present), ...history.future],
  };
}

export function redoPaintHistory(history: PaintHistoryState): PaintHistoryState {
  if (history.future.length === 0) return history;
  const next = history.future[0];
  return {
    present: cloneDoc(next),
    past: [...history.past, cloneDoc(history.present)],
    future: history.future.slice(1),
  };
}

export function getElementBounds(el: PaintElement): { x: number; y: number; width: number; height: number } {
  switch (el.type) {
    case "rect":
    case "raster":
      return { x: el.x, y: el.y, width: el.width, height: el.height };
    case "circle":
      return { x: el.cx - el.rx, y: el.cy - el.ry, width: el.rx * 2, height: el.ry * 2 };
    case "line": {
      const minX = Math.min(el.x1, el.x2);
      const minY = Math.min(el.y1, el.y2);
      return {
        x: minX,
        y: minY,
        width: Math.max(4, Math.abs(el.x2 - el.x1)),
        height: Math.max(4, Math.abs(el.y2 - el.y1)),
      };
    }
    case "text": {
      const w = Math.max(20, el.text.length * el.fontSize * 0.6);
      return { x: el.x, y: el.y - el.fontSize * 0.85, width: w, height: el.fontSize * 1.1 };
    }
    case "path": {
      if (el.points.length === 0) return { x: 0, y: 0, width: 0, height: 0 };
      let minX = el.points[0].x;
      let minY = el.points[0].y;
      let maxX = minX;
      let maxY = minY;
      for (const pt of el.points) {
        if (pt.x < minX) minX = pt.x;
        if (pt.y < minY) minY = pt.y;
        if (pt.x > maxX) maxX = pt.x;
        if (pt.y > maxY) maxY = pt.y;
      }
      return {
        x: minX,
        y: minY,
        width: Math.max(4, maxX - minX),
        height: Math.max(4, maxY - minY),
      };
    }
  }
}

export function hitTestPaintElement(elements: PaintElement[], px: number, py: number): PaintElement | null {
  for (let i = elements.length - 1; i >= 0; i--) {
    const el = elements[i];
    const b = getElementBounds(el);
    const pad = Math.max(6, el.outlineWidth);
    if (
      px >= b.x - pad &&
      px <= b.x + b.width + pad &&
      py >= b.y - pad &&
      py <= b.y + b.height + pad
    ) {
      return el;
    }
  }
  return null;
}

export function expandSelectionWithGroups(elements: PaintElement[], selectedIds: string[]): string[] {
  const idSet = new Set(selectedIds);
  const groupIds = new Set<string>();
  for (const el of elements) {
    if (idSet.has(el.id) && el.groupId) groupIds.add(el.groupId);
  }
  if (groupIds.size === 0) return Array.from(idSet);
  for (const el of elements) {
    if (el.groupId && groupIds.has(el.groupId)) idSet.add(el.id);
  }
  return Array.from(idSet);
}

export function translateElements(doc: PaintDocument, ids: string[], dx: number, dy: number): PaintDocument {
  const set = new Set(ids);
  return {
    ...doc,
    elements: doc.elements.map((el) => {
      if (!set.has(el.id)) return el;
      switch (el.type) {
        case "rect":
        case "raster":
        case "text":
          return { ...el, x: el.x + dx, y: el.y + dy };
        case "circle":
          return { ...el, cx: el.cx + dx, cy: el.cy + dy };
        case "line":
          return { ...el, x1: el.x1 + dx, y1: el.y1 + dy, x2: el.x2 + dx, y2: el.y2 + dy };
        case "path":
          return { ...el, points: el.points.map((p) => ({ x: p.x + dx, y: p.y + dy })) };
      }
    }),
  };
}

export function deletePaintElements(doc: PaintDocument, ids: string[]): PaintDocument {
  const set = new Set(ids);
  return {
    ...doc,
    elements: doc.elements.filter((el) => !set.has(el.id)),
  };
}

export function groupPaintElements(doc: PaintDocument, ids: string[], groupId: string): PaintDocument {
  if (ids.length < 2) return doc;
  const set = new Set(ids);
  return {
    ...doc,
    elements: doc.elements.map((el) => (set.has(el.id) ? { ...el, groupId } : el)),
  };
}

export function ungroupPaintElements(doc: PaintDocument, ids: string[]): PaintDocument {
  const set = new Set(ids);
  return {
    ...doc,
    elements: doc.elements.map((el) => {
      if (!set.has(el.id)) return el;
      const copy = { ...el };
      delete copy.groupId;
      return copy;
    }),
  };
}

export function movePaintLayer(
  doc: PaintDocument,
  ids: string[],
  dir: "forward" | "backward" | "front" | "back",
): PaintDocument {
  if (ids.length === 0) return doc;
  const set = new Set(ids);
  const arr = [...doc.elements];
  if (dir === "front") {
    const rest = arr.filter((e) => !set.has(e.id));
    const moved = arr.filter((e) => set.has(e.id));
    return { ...doc, elements: [...rest, ...moved] };
  }
  if (dir === "back") {
    const moved = arr.filter((e) => set.has(e.id));
    const rest = arr.filter((e) => !set.has(e.id));
    return { ...doc, elements: [...moved, ...rest] };
  }
  if (dir === "forward") {
    for (let i = arr.length - 2; i >= 0; i--) {
      if (set.has(arr[i].id) && !set.has(arr[i + 1].id)) {
        const tmp = arr[i];
        arr[i] = arr[i + 1];
        arr[i + 1] = tmp;
      }
    }
    return { ...doc, elements: arr };
  }
  for (let i = 1; i < arr.length; i++) {
    if (set.has(arr[i].id) && !set.has(arr[i - 1].id)) {
      const tmp = arr[i];
      arr[i] = arr[i - 1];
      arr[i - 1] = tmp;
    }
  }
  return { ...doc, elements: arr };
}

export function flipPaintElements(
  doc: PaintDocument,
  ids: string[],
  axis: "horizontal" | "vertical",
): PaintDocument {
  const targetIds = ids.length > 0 ? ids : doc.elements.map((e) => e.id);
  const set = new Set(targetIds);
  const targets = doc.elements.filter((e) => set.has(e.id));
  if (targets.length === 0) return doc;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const el of targets) {
    const b = getElementBounds(el);
    minX = Math.min(minX, b.x);
    minY = Math.min(minY, b.y);
    maxX = Math.max(maxX, b.x + b.width);
    maxY = Math.max(maxY, b.y + b.height);
  }
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;

  return {
    ...doc,
    elements: doc.elements.map((el) => {
      if (!set.has(el.id)) return el;
      if (axis === "horizontal") {
        switch (el.type) {
          case "rect":
          case "raster":
            return { ...el, x: 2 * cx - (el.x + el.width) };
          case "circle":
            return { ...el, cx: 2 * cx - el.cx };
          case "line":
            return { ...el, x1: 2 * cx - el.x1, x2: 2 * cx - el.x2 };
          case "text":
            return { ...el, x: 2 * cx - el.x };
          case "path":
            return { ...el, points: el.points.map((p) => ({ x: 2 * cx - p.x, y: p.y })) };
        }
      } else {
        switch (el.type) {
          case "rect":
          case "raster":
            return { ...el, y: 2 * cy - (el.y + el.height) };
          case "circle":
            return { ...el, cy: 2 * cy - el.cy };
          case "line":
            return { ...el, y1: 2 * cy - el.y1, y2: 2 * cy - el.y2 };
          case "text":
            return { ...el, y: 2 * cy - el.y };
          case "path":
            return { ...el, points: el.points.map((p) => ({ x: p.x, y: 2 * cy - p.y })) };
        }
      }
    }),
  };
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function elementToSvgTag(el: PaintElement): string {
  const stroke = el.outlineWidth > 0 ? el.outlineColor : "none";
  const sw = el.outlineWidth;
  switch (el.type) {
    case "rect":
      return `<rect x="${el.x.toFixed(1)}" y="${el.y.toFixed(1)}" width="${el.width.toFixed(1)}" height="${el.height.toFixed(1)}" rx="4" fill="${escapeXml(el.fillColor)}" stroke="${escapeXml(stroke)}" stroke-width="${sw}" />`;
    case "circle":
      return `<ellipse cx="${el.cx.toFixed(1)}" cy="${el.cy.toFixed(1)}" rx="${Math.max(1, el.rx).toFixed(1)}" ry="${Math.max(1, el.ry).toFixed(1)}" fill="${escapeXml(el.fillColor)}" stroke="${escapeXml(stroke)}" stroke-width="${sw}" />`;
    case "line":
      return `<line x1="${el.x1.toFixed(1)}" y1="${el.y1.toFixed(1)}" x2="${el.x2.toFixed(1)}" y2="${el.y2.toFixed(1)}" stroke="${escapeXml(el.outlineColor || el.fillColor)}" stroke-width="${Math.max(2, sw)}" stroke-linecap="round" />`;
    case "text":
      return `<text x="${el.x.toFixed(1)}" y="${el.y.toFixed(1)}" fill="${escapeXml(el.fillColor)}" stroke="${escapeXml(stroke)}" stroke-width="${Math.min(2, sw * 0.4)}" font-family="Plus Jakarta Sans, sans-serif" font-weight="700" font-size="${el.fontSize}">${escapeXml(el.text)}</text>`;
    case "raster":
      return `<image href="${escapeXml(el.dataUrl)}" x="${el.x.toFixed(1)}" y="${el.y.toFixed(1)}" width="${el.width.toFixed(1)}" height="${el.height.toFixed(1)}" preserveAspectRatio="none" />`;
    case "path": {
      if (el.points.length === 0) return "";
      if (el.points.length === 1) {
        const pt = el.points[0];
        return `<circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${Math.max(1.5, sw / 2).toFixed(1)}" fill="${escapeXml(el.fillColor)}" />`;
      }
      const d = el.points
        .map((p, idx) => `${idx === 0 ? "M" : "L"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
        .join(" ");
      return `<path d="${d}" fill="none" stroke="${escapeXml(el.fillColor)}" stroke-width="${Math.max(2, sw)}" stroke-linecap="round" stroke-linejoin="round" />`;
    }
  }
}

export function paintDocumentToSvgMarkup(doc: PaintDocument): string {
  const tags: string[] = [];
  let activeGroup: string | undefined;
  for (const el of doc.elements) {
    if (el.groupId !== activeGroup) {
      if (activeGroup) tags.push("</g>");
      if (el.groupId) tags.push(`<g data-group="${escapeXml(el.groupId)}">`);
      activeGroup = el.groupId;
    }
    tags.push(elementToSvgTag(el));
  }
  if (activeGroup) tags.push("</g>");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${doc.width} ${doc.height}" width="${doc.width}" height="${doc.height}">${tags.join("")}</svg>`;
}

/**
 * Performs an RGBA flood fill on a canvas ImageData buffer at (startX, startY),
 * returning a standalone PNG data URL containing only the newly filled region so it stacks cleanly as a raster layer.
 */
export function computeFloodFillOverlayDataUrl(
  sourceCanvas: HTMLCanvasElement,
  startX: number,
  startY: number,
  fillHex: string,
  tolerance = 36,
): string | null {
  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  const sx = Math.floor(startX);
  const sy = Math.floor(startY);
  if (sx < 0 || sy < 0 || sx >= w || sy >= h) return null;

  const ctx = sourceCanvas.getContext("2d");
  if (!ctx) return null;
  const img = ctx.getImageData(0, 0, w, h);
  const data = img.data;

  const hex = fillHex.replace("#", "");
  const fullHex = hex.length === 3 ? hex.split("").map((c) => c + c).join("") : hex;
  const fr = parseInt(fullHex.slice(0, 2), 16) || 0;
  const fg = parseInt(fullHex.slice(2, 4), 16) || 0;
  const fb = parseInt(fullHex.slice(4, 6), 16) || 0;

  const startIdx = (sy * w + sx) * 4;
  const sr = data[startIdx];
  const sg = data[startIdx + 1];
  const sb = data[startIdx + 2];
  const sa = data[startIdx + 3];

  if (sa > 240 && Math.abs(sr - fr) < 4 && Math.abs(sg - fg) < 4 && Math.abs(sb - fb) < 4) {
    return null;
  }

  const outCanvas = document.createElement("canvas");
  outCanvas.width = w;
  outCanvas.height = h;
  const outCtx = outCanvas.getContext("2d");
  if (!outCtx) return null;
  const outImg = outCtx.createImageData(w, h);
  const outData = outImg.data;

  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;
  queue[tail++] = sy * w + sx;
  visited[sy * w + sx] = 1;

  const matches = (pixelPos: number) => {
    const i = pixelPos * 4;
    if (sa < 20) {
      return data[i + 3] < 40;
    }
    return (
      Math.abs(data[i] - sr) <= tolerance &&
      Math.abs(data[i + 1] - sg) <= tolerance &&
      Math.abs(data[i + 2] - sb) <= tolerance &&
      Math.abs(data[i + 3] - sa) <= tolerance
    );
  };

  while (head < tail) {
    const pos = queue[head++];
    const x = pos % w;
    const y = (pos - x) / w;
    const i = pos * 4;
    outData[i] = fr;
    outData[i + 1] = fg;
    outData[i + 2] = fb;
    outData[i + 3] = 255;

    if (x > 0) {
      const left = pos - 1;
      if (!visited[left] && matches(left)) {
        visited[left] = 1;
        queue[tail++] = left;
      }
    }
    if (x < w - 1) {
      const right = pos + 1;
      if (!visited[right] && matches(right)) {
        visited[right] = 1;
        queue[tail++] = right;
      }
    }
    if (y > 0) {
      const up = pos - w;
      if (!visited[up] && matches(up)) {
        visited[up] = 1;
        queue[tail++] = up;
      }
    }
    if (y < h - 1) {
      const down = pos + w;
      if (!visited[down] && matches(down)) {
        visited[down] = 1;
        queue[tail++] = down;
      }
    }
  }

  outCtx.putImageData(outImg, 0, 0);
  return outCanvas.toDataURL("image/png");
}
