import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  BookmarkPlus,
  Check,
  Circle as CircleIcon,
  ClipboardPaste,
  Copy,
  Eraser,
  FlipHorizontal2,
  FlipVertical2,
  Group,
  Minus,
  MousePointer2,
  PaintBucket,
  Paintbrush,
  Plus,
  Redo2,
  Square,
  Trash2,
  Type as TypeIcon,
  Undo2,
  Ungroup,
  X,
} from "lucide-react";
import {
  Character3DConfig,
  CharacterCostume,
  CustomCharacterRecord,
} from "../types/game";
import { uid } from "../templates/presets";
import {
  cloneDoc,
  commitPaintDoc,
  computeFloodFillOverlayDataUrl,
  createEmptyPaintDocument,
  createPaintHistory,
  deletePaintElements,
  expandSelectionWithGroups,
  flipPaintElements,
  getElementBounds,
  groupPaintElements,
  hitTestPaintElement,
  movePaintLayer,
  PAINT_CANVAS_SIZE,
  PaintDocument,
  PaintElement,
  PaintHistoryState,
  paintDocumentToSvgMarkup,
  PaintTool,
  redoPaintHistory,
  translateElements,
  undoPaintHistory,
  ungroupPaintElements,
} from "./paintModel";
import { CharacterThumbnail, svgMarkupToDataUrl } from "./CharacterThumbnail";

export interface CharacterEditorTarget {
  mode: "new" | "scene-object" | "my-character";
  objectId?: string;
  characterId?: string;
  name: string;
  color: string;
  costumes: CharacterCostume[];
  activeCostumeIndex: number;
  character3D?: Character3DConfig;
}

interface CharacterEditorModalProps {
  target: CharacterEditorTarget;
  onClose: () => void;
  onApplyToObject?: (
    objectId: string,
    name: string,
    costumes: CharacterCostume[],
    activeCostumeIndex: number,
  ) => void;
  onSaveToMyCharacters: (record: CustomCharacterRecord) => Promise<void> | void;
  onAddNewToScene?: (record: CustomCharacterRecord) => void;
}

function docFromCostume(costume: CharacterCostume | undefined): PaintDocument {
  if (!costume) return createEmptyPaintDocument();
  if (costume.paintDocJson) {
    try {
      const parsed = JSON.parse(costume.paintDocJson) as PaintDocument;
      if (parsed && Array.isArray(parsed.elements)) return parsed;
    } catch {
      // Fallback below
    }
  }
  const doc = createEmptyPaintDocument();
  if (costume.kind === "image" && costume.dataUrl) {
    doc.elements.push({
      id: uid("el"),
      type: "raster",
      x: 16,
      y: 16,
      width: PAINT_CANVAS_SIZE - 32,
      height: PAINT_CANVAS_SIZE - 32,
      dataUrl: costume.dataUrl,
      fillColor: "#ffffff",
      outlineColor: "#0f172a",
      outlineWidth: 0,
    });
  } else if (costume.svgMarkup) {
    doc.elements.push({
      id: uid("el"),
      type: "raster",
      x: 12,
      y: 12,
      width: PAINT_CANVAS_SIZE - 24,
      height: PAINT_CANVAS_SIZE - 24,
      dataUrl: svgMarkupToDataUrl(costume.svgMarkup),
      fillColor: "#ffffff",
      outlineColor: "#0f172a",
      outlineWidth: 0,
    });
  }
  return doc;
}

const QUICK_PALETTE = [
  "#f59e0b", "#ef4444", "#38bdf8", "#10b981", "#8b5cf6",
  "#ec4899", "#facc15", "#ffffff", "#64748b", "#0f172a",
];

export const CharacterEditorModal: React.FC<CharacterEditorModalProps> = ({
  target,
  onClose,
  onApplyToObject,
  onSaveToMyCharacters,
  onAddNewToScene,
}) => {
  const [name, setName] = useState(target.name || "New Hero");
  const [costumes, setCostumes] = useState<CharacterCostume[]>(() =>
    target.costumes.length > 0
      ? target.costumes.map((c) => ({ ...c }))
      : [{ id: "costume1", name: "costume1", kind: "svg", svgMarkup: paintDocumentToSvgMarkup(createEmptyPaintDocument()) }],
  );
  const [activeIdx, setActiveIdx] = useState(
    Math.max(0, Math.min(target.activeCostumeIndex || 0, Math.max(0, target.costumes.length - 1))),
  );

  const [history, setHistory] = useState<PaintHistoryState>(() =>
    createPaintHistory(docFromCostume(target.costumes[target.activeCostumeIndex || 0])),
  );
  const [tool, setTool] = useState<PaintTool>("brush");
  const [fillColor, setFillColor] = useState(target.color || "#38bdf8");
  const [outlineColor, setOutlineColor] = useState("#0f172a");
  const [outlineWidth, setOutlineWidth] = useState(4);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [clipboard, setClipboard] = useState<PaintElement[]>([]);
  const [draftElement, setDraftElement] = useState<PaintElement | null>(null);
  const [pendingTextPos, setPendingTextPos] = useState<{ x: number; y: number } | null>(null);
  const [pendingTextValue, setPendingTextValue] = useState("POW!");
  const [savedNotice, setSavedNotice] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const dragStateRef = useRef<{
    mode: "draw" | "move" | null;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    draft: PaintElement | null;
    beforeMoveDoc: PaintDocument | null;
  }>({
    mode: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    draft: null,
    beforeMoveDoc: null,
  });

  // Sync the active costume entry whenever history.present changes
  const syncDocIntoCostume = useCallback(
    (doc: PaintDocument, idxToUpdate: number) => {
      const svgMarkup = paintDocumentToSvgMarkup(doc);
      const paintDocJson = JSON.stringify(doc);
      setCostumes((prev) =>
        prev.map((c, i) =>
          i === idxToUpdate
            ? { ...c, kind: "svg", svgMarkup, paintDocJson, dataUrl: undefined }
            : c,
        ),
      );
    },
    [],
  );

  const applyDocCommit = useCallback(
    (nextDoc: PaintDocument) => {
      setHistory((h) => commitPaintDoc(h, nextDoc));
      syncDocIntoCostume(nextDoc, activeIdx);
    },
    [activeIdx, syncDocIntoCostume],
  );

  const switchCostumeTab = (nextIdx: number) => {
    if (nextIdx === activeIdx || nextIdx < 0 || nextIdx >= costumes.length) return;
    // Persist current doc before switching
    syncDocIntoCostume(history.present, activeIdx);
    const nextDoc = docFromCostume(costumes[nextIdx]);
    setActiveIdx(nextIdx);
    setHistory(createPaintHistory(nextDoc));
    setSelectedIds([]);
    setDraftElement(null);
    setPendingTextPos(null);
  };

  const addNewCostume = () => {
    syncDocIntoCostume(history.present, activeIdx);
    const nextNum = costumes.length + 1;
    const baseName = `costume${nextNum}`;
    // Clone current costume as starting pose so animation tweaks are super easy
    const clonedDoc = cloneDoc(history.present);
    const newCostume: CharacterCostume = {
      id: baseName,
      name: baseName,
      kind: "svg",
      svgMarkup: paintDocumentToSvgMarkup(clonedDoc),
      paintDocJson: JSON.stringify(clonedDoc),
    };
    const nextList = [...costumes, newCostume];
    setCostumes(nextList);
    setActiveIdx(nextList.length - 1);
    setHistory(createPaintHistory(clonedDoc));
    setSelectedIds([]);
  };

  const deleteCostumeTab = (idx: number) => {
    if (costumes.length <= 1) return;
    const nextList = costumes.filter((_, i) => i !== idx);
    const nextIdx = Math.max(0, Math.min(idx, nextList.length - 1));
    setCostumes(nextList);
    setActiveIdx(nextIdx);
    setHistory(createPaintHistory(docFromCostume(nextList[nextIdx])));
    setSelectedIds([]);
  };

  // Draw elements onto the interactive preview/paint canvas
  const drawDocumentToCanvas = useCallback(
    (ctx: CanvasRenderingContext2D, doc: PaintDocument, draft: PaintElement | null, sel: string[], showBoxes: boolean) => {
      ctx.clearRect(0, 0, PAINT_CANVAS_SIZE, PAINT_CANVAS_SIZE);

      const renderList = draft ? [...doc.elements, draft] : doc.elements;
      for (const el of renderList) {
        ctx.save();
        switch (el.type) {
          case "rect": {
            ctx.fillStyle = el.fillColor;
            ctx.beginPath();
            ctx.roundRect(el.x, el.y, el.width, el.height, 4);
            ctx.fill();
            if (el.outlineWidth > 0) {
              ctx.strokeStyle = el.outlineColor;
              ctx.lineWidth = el.outlineWidth;
              ctx.stroke();
            }
            break;
          }
          case "circle": {
            ctx.fillStyle = el.fillColor;
            ctx.beginPath();
            ctx.ellipse(el.cx, el.cy, Math.max(1, el.rx), Math.max(1, el.ry), 0, 0, Math.PI * 2);
            ctx.fill();
            if (el.outlineWidth > 0) {
              ctx.strokeStyle = el.outlineColor;
              ctx.lineWidth = el.outlineWidth;
              ctx.stroke();
            }
            break;
          }
          case "line": {
            ctx.strokeStyle = el.outlineColor || el.fillColor;
            ctx.lineWidth = Math.max(2, el.outlineWidth);
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(el.x1, el.y1);
            ctx.lineTo(el.x2, el.y2);
            ctx.stroke();
            break;
          }
          case "text": {
            ctx.font = `700 ${el.fontSize}px "Plus Jakarta Sans", sans-serif`;
            ctx.fillStyle = el.fillColor;
            ctx.fillText(el.text, el.x, el.y);
            if (el.outlineWidth > 0) {
              ctx.strokeStyle = el.outlineColor;
              ctx.lineWidth = Math.min(2, el.outlineWidth * 0.4);
              ctx.strokeText(el.text, el.x, el.y);
            }
            break;
          }
          case "path": {
            if (el.points.length > 0) {
              ctx.strokeStyle = el.fillColor;
              ctx.fillStyle = el.fillColor;
              ctx.lineWidth = Math.max(2, el.outlineWidth);
              ctx.lineCap = "round";
              ctx.lineJoin = "round";
              if (el.points.length === 1) {
                ctx.beginPath();
                ctx.arc(el.points[0].x, el.points[0].y, Math.max(1.5, el.outlineWidth / 2), 0, Math.PI * 2);
                ctx.fill();
              } else {
                ctx.beginPath();
                ctx.moveTo(el.points[0].x, el.points[0].y);
                for (let i = 1; i < el.points.length; i++) {
                  ctx.lineTo(el.points[i].x, el.points[i].y);
                }
                ctx.stroke();
              }
            }
            break;
          }
          case "raster": {
            let img = imageCacheRef.current.get(el.dataUrl);
            if (!img) {
              img = new Image();
              img.src = el.dataUrl;
              img.onload = () => {
                const c = canvasRef.current;
                if (c) {
                  const c2 = c.getContext("2d");
                  if (c2) drawDocumentToCanvas(c2, history.present, draftElement, selectedIds, true);
                }
              };
              imageCacheRef.current.set(el.dataUrl, img);
            }
            if (img.complete && img.naturalWidth > 0) {
              ctx.drawImage(img, el.x, el.y, el.width, el.height);
            }
            break;
          }
        }
        ctx.restore();
      }

      if (showBoxes && sel.length > 0) {
        ctx.save();
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 3]);
        for (const el of doc.elements) {
          if (!sel.includes(el.id)) continue;
          const b = getElementBounds(el);
          ctx.strokeRect(b.x - 3, b.y - 3, b.width + 6, b.height + 6);
        }
        ctx.restore();
      }
    },
    [draftElement, history.present, selectedIds],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawDocumentToCanvas(ctx, history.present, draftElement, selectedIds, true);
  }, [history.present, draftElement, selectedIds, drawDocumentToCanvas]);

  const clientToCanvas = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(PAINT_CANVAS_SIZE, ((clientX - rect.left) / rect.width) * PAINT_CANVAS_SIZE)),
      y: Math.max(0, Math.min(PAINT_CANVAS_SIZE, ((clientY - rect.top) / rect.height) * PAINT_CANVAS_SIZE)),
    };
  };

  const eraseElementsAtPoint = useCallback(
    (px: number, py: number) => {
      const hit = hitTestPaintElement(history.present.elements, px, py);
      if (hit && hit.type !== "raster") {
        const nextDoc = deletePaintElements(history.present, [hit.id]);
        applyDocCommit(nextDoc);
        return;
      }
      // Also support pixel-level erasing on raster layers or whole canvas via composite mask!
      if (hit && hit.type === "raster") {
        const img = imageCacheRef.current.get(hit.dataUrl);
        if (img && img.complete) {
          const tmp = document.createElement("canvas");
          tmp.width = PAINT_CANVAS_SIZE;
          tmp.height = PAINT_CANVAS_SIZE;
          const tctx = tmp.getContext("2d");
          if (tctx) {
            tctx.drawImage(img, hit.x, hit.y, hit.width, hit.height);
            tctx.globalCompositeOperation = "destination-out";
            tctx.beginPath();
            tctx.arc(px, py, Math.max(8, outlineWidth * 2), 0, Math.PI * 2);
            tctx.fill();
            const nextUrl = tmp.toDataURL("image/png");
            const nextDoc: PaintDocument = {
              ...history.present,
              elements: history.present.elements.map((e) =>
                e.id === hit.id && e.type === "raster"
                  ? { ...e, x: 0, y: 0, width: PAINT_CANVAS_SIZE, height: PAINT_CANVAS_SIZE, dataUrl: nextUrl }
                  : e,
              ),
            };
            applyDocCommit(nextDoc);
          }
        }
      }
    },
    [applyDocCommit, history.present, outlineWidth],
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pos = clientToCanvas(e.clientX, e.clientY);

    if (tool === "text") {
      setPendingTextPos(pos);
      return;
    }

    if (tool === "fill") {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      // Render clean without selection boxes before flood filling
      drawDocumentToCanvas(ctx, history.present, null, [], false);
      const dataUrl = computeFloodFillOverlayDataUrl(canvas, pos.x, pos.y, fillColor);
      drawDocumentToCanvas(ctx, history.present, null, selectedIds, true);
      if (dataUrl) {
        const nextDoc: PaintDocument = {
          ...history.present,
          elements: [
            ...history.present.elements,
            {
              id: uid("fill"),
              type: "raster",
              x: 0,
              y: 0,
              width: PAINT_CANVAS_SIZE,
              height: PAINT_CANVAS_SIZE,
              dataUrl,
              fillColor,
              outlineColor,
              outlineWidth: 0,
            },
          ],
        };
        applyDocCommit(nextDoc);
      }
      return;
    }

    if (tool === "eraser") {
      dragStateRef.current = {
        mode: "draw",
        startX: pos.x,
        startY: pos.y,
        lastX: pos.x,
        lastY: pos.y,
        draft: null,
        beforeMoveDoc: null,
      };
      eraseElementsAtPoint(pos.x, pos.y);
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    if (tool === "select") {
      const hit = hitTestPaintElement(history.present.elements, pos.x, pos.y);
      if (hit) {
        const nextSel = e.shiftKey
          ? selectedIds.includes(hit.id)
            ? selectedIds.filter((id) => id !== hit.id)
            : [...selectedIds, hit.id]
          : selectedIds.includes(hit.id)
            ? selectedIds
            : [hit.id];
        const expanded = expandSelectionWithGroups(history.present.elements, nextSel);
        setSelectedIds(expanded);
        dragStateRef.current = {
          mode: "move",
          startX: pos.x,
          startY: pos.y,
          lastX: pos.x,
          lastY: pos.y,
          draft: null,
          beforeMoveDoc: cloneDoc(history.present),
        };
        e.currentTarget.setPointerCapture(e.pointerId);
      } else {
        setSelectedIds([]);
      }
      return;
    }

    let draft: PaintElement | null = null;
    if (tool === "brush") {
      draft = {
        id: uid("stroke"),
        type: "path",
        points: [{ x: pos.x, y: pos.y }],
        fillColor,
        outlineColor,
        outlineWidth: Math.max(2, outlineWidth),
      };
    } else if (tool === "line") {
      draft = {
        id: uid("line"),
        type: "line",
        x1: pos.x,
        y1: pos.y,
        x2: pos.x,
        y2: pos.y,
        fillColor,
        outlineColor: outlineColor || fillColor,
        outlineWidth: Math.max(2, outlineWidth),
      };
    } else if (tool === "rect") {
      draft = {
        id: uid("rect"),
        type: "rect",
        x: pos.x,
        y: pos.y,
        width: 2,
        height: 2,
        fillColor,
        outlineColor,
        outlineWidth,
      };
    } else if (tool === "circle") {
      draft = {
        id: uid("circle"),
        type: "circle",
        cx: pos.x,
        cy: pos.y,
        rx: 2,
        ry: 2,
        fillColor,
        outlineColor,
        outlineWidth,
      };
    }

    if (draft) {
      dragStateRef.current = {
        mode: "draw",
        startX: pos.x,
        startY: pos.y,
        lastX: pos.x,
        lastY: pos.y,
        draft,
        beforeMoveDoc: null,
      };
      setDraftElement(draft);
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = dragStateRef.current;
    if (!d.mode) return;
    const pos = clientToCanvas(e.clientX, e.clientY);

    if (d.mode === "move") {
      const dx = pos.x - d.lastX;
      const dy = pos.y - d.lastY;
      d.lastX = pos.x;
      d.lastY = pos.y;
      setHistory((h) => ({
        ...h,
        present: translateElements(h.present, selectedIds, dx, dy),
      }));
      return;
    }

    if (tool === "eraser") {
      eraseElementsAtPoint(pos.x, pos.y);
      return;
    }

    if (!d.draft) return;
    let nextDraft: PaintElement = d.draft;
    if (d.draft.type === "path") {
      nextDraft = { ...d.draft, points: [...d.draft.points, { x: pos.x, y: pos.y }] };
    } else if (d.draft.type === "line") {
      nextDraft = { ...d.draft, x2: pos.x, y2: pos.y };
    } else if (d.draft.type === "rect") {
      nextDraft = {
        ...d.draft,
        x: Math.min(d.startX, pos.x),
        y: Math.min(d.startY, pos.y),
        width: Math.max(4, Math.abs(pos.x - d.startX)),
        height: Math.max(4, Math.abs(pos.y - d.startY)),
      };
    } else if (d.draft.type === "circle") {
      nextDraft = {
        ...d.draft,
        cx: (d.startX + pos.x) / 2,
        cy: (d.startY + pos.y) / 2,
        rx: Math.max(3, Math.abs(pos.x - d.startX) / 2),
        ry: Math.max(3, Math.abs(pos.y - d.startY) / 2),
      };
    }
    d.draft = nextDraft;
    setDraftElement(nextDraft);
  };

  const handlePointerUp = () => {
    const d = dragStateRef.current;
    if (!d.mode) return;

    if (d.mode === "move" && d.beforeMoveDoc) {
      const movedDoc = cloneDoc(history.present);
      setHistory((h) => ({
        present: movedDoc,
        past: [...h.past.slice(-39), d.beforeMoveDoc!],
        future: [],
      }));
      syncDocIntoCostume(movedDoc, activeIdx);
    } else if (d.mode === "draw" && d.draft) {
      const nextDoc: PaintDocument = {
        ...history.present,
        elements: [...history.present.elements, d.draft],
      };
      applyDocCommit(nextDoc);
      if (tool !== "brush") setSelectedIds([d.draft.id]);
    }

    dragStateRef.current = {
      mode: null,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      draft: null,
      beforeMoveDoc: null,
    };
    setDraftElement(null);
  };

  const commitTextElement = () => {
    if (!pendingTextPos || !pendingTextValue.trim()) {
      setPendingTextPos(null);
      return;
    }
    const textEl: PaintElement = {
      id: uid("txt"),
      type: "text",
      x: pendingTextPos.x,
      y: pendingTextPos.y,
      text: pendingTextValue.trim(),
      fontSize: Math.max(18, outlineWidth * 3 + 12),
      fillColor,
      outlineColor,
      outlineWidth,
    };
    const nextDoc: PaintDocument = {
      ...history.present,
      elements: [...history.present.elements, textEl],
    };
    applyDocCommit(nextDoc);
    setSelectedIds([textEl.id]);
    setPendingTextPos(null);
  };

  const handleUndo = () => {
    const next = undoPaintHistory(history);
    setHistory(next);
    syncDocIntoCostume(next.present, activeIdx);
    setSelectedIds([]);
  };

  const handleRedo = () => {
    const next = redoPaintHistory(history);
    setHistory(next);
    syncDocIntoCostume(next.present, activeIdx);
    setSelectedIds([]);
  };

  const handleCopy = () => {
    if (selectedIds.length === 0) return;
    const set = new Set(selectedIds);
    setClipboard(
      history.present.elements
        .filter((e) => set.has(e.id))
        .map((e) => (e.type === "path" ? { ...e, points: e.points.map((p) => ({ ...p })) } : { ...e })),
    );
  };

  const handlePaste = () => {
    if (clipboard.length === 0) return;
    const pasted = clipboard.map((e) => ({
      ...e,
      id: uid("el"),
      ...(e.type === "rect" || e.type === "raster" || e.type === "text"
        ? { x: e.x + 14, y: e.y + 14 }
        : e.type === "circle"
          ? { cx: e.cx + 14, cy: e.cy + 14 }
          : e.type === "line"
            ? { x1: e.x1 + 14, y1: e.y1 + 14, x2: e.x2 + 14, y2: e.y2 + 14 }
            : { points: e.points.map((p) => ({ x: p.x + 14, y: p.y + 14 })) }),
    })) as PaintElement[];
    const nextDoc: PaintDocument = {
      ...history.present,
      elements: [...history.present.elements, ...pasted],
    };
    applyDocCommit(nextDoc);
    setSelectedIds(pasted.map((p) => p.id));
  };

  const handleDeleteSelected = () => {
    if (selectedIds.length === 0) return;
    applyDocCommit(deletePaintElements(history.present, selectedIds));
    setSelectedIds([]);
  };

  const handleGroup = () => {
    if (selectedIds.length < 2) return;
    applyDocCommit(groupPaintElements(history.present, selectedIds, uid("grp")));
  };

  const handleUngroup = () => {
    if (selectedIds.length === 0) return;
    applyDocCommit(ungroupPaintElements(history.present, selectedIds));
  };

  const handleMoveLayer = (dir: "forward" | "backward" | "front" | "back") => {
    if (selectedIds.length === 0) return;
    applyDocCommit(movePaintLayer(history.present, selectedIds, dir));
  };

  const handleFlip = (axis: "horizontal" | "vertical") => {
    applyDocCommit(flipPaintElements(history.present, selectedIds, axis));
  };

  const buildCurrentCostumesList = (): CharacterCostume[] => {
    const svgMarkup = paintDocumentToSvgMarkup(history.present);
    const paintDocJson = JSON.stringify(history.present);
    return costumes.map((c, i) =>
      i === activeIdx ? { ...c, kind: "svg", svgMarkup, paintDocJson, dataUrl: undefined } : c,
    );
  };

  const buildCustomRecord = (): CustomCharacterRecord => {
    const finalCostumes = buildCurrentCostumesList();
    return {
      id: target.characterId?.startsWith("custom_") ? target.characterId : uid("custom_char"),
      name: name.trim() || "Custom Hero",
      category: "custom",
      kind: "player",
      behavior: "player",
      color: fillColor,
      costumes: finalCostumes,
      character3D: target.character3D ?? {
        archetype: "humanoid",
        bodyColor: fillColor,
        accentColor: "#f59e0b",
        headShape: "cube",
        size: 1,
        hat: "none",
        glasses: "none",
        cape: false,
      },
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
  };

  const handleSaveMyCharacters = async () => {
    const rec = buildCustomRecord();
    await onSaveToMyCharacters(rec);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleDoneApply = () => {
    const finalCostumes = buildCurrentCostumesList();
    if (target.objectId && onApplyToObject) {
      onApplyToObject(target.objectId, name.trim() || target.name, finalCostumes, activeIdx);
    } else if (onAddNewToScene) {
      const rec = buildCustomRecord();
      onAddNewToScene(rec);
    }
    onClose();
  };

  const hasGroupInSelection = useMemo(
    () => history.present.elements.some((e) => selectedIds.includes(e.id) && Boolean(e.groupId)),
    [history.present.elements, selectedIds],
  );

  const toolsList: Array<{ id: PaintTool; label: string; icon: React.ReactNode }> = [
    { id: "select", label: "Select", icon: <MousePointer2 className="w-4 h-4" /> },
    { id: "brush", label: "Brush", icon: <Paintbrush className="w-4 h-4" /> },
    { id: "eraser", label: "Eraser", icon: <Eraser className="w-4 h-4" /> },
    { id: "fill", label: "Fill Bucket", icon: <PaintBucket className="w-4 h-4" /> },
    { id: "text", label: "Text", icon: <TypeIcon className="w-4 h-4" /> },
    { id: "line", label: "Line", icon: <Minus className="w-4 h-4 -rotate-45" /> },
    { id: "circle", label: "Circle", icon: <CircleIcon className="w-4 h-4" /> },
    { id: "rect", label: "Rectangle", icon: <Square className="w-4 h-4" /> },
  ];

  return (
    <div
      data-testid="character-editor-modal"
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
    >
      <div className="bg-[#111621] border border-slate-700 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[94vh] flex flex-col overflow-hidden text-slate-100">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-4 py-3 border-b border-slate-800 bg-[#0d121b]">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap min-w-0">
              <span className="text-sm font-display font-bold text-amber-400">
                Costume / Character Editor
              </span>
              <input
                type="text"
                data-testid="character-editor-name-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                aria-label="Character Name"
                placeholder="Character Name"
                className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-white w-40 sm:w-44 focus:outline-none focus:border-amber-500"
              />
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Character Editor"
              className="sm:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              data-testid="save-to-my-characters-btn"
              onClick={handleSaveMyCharacters}
              title="Save this character and its costumes to My Characters library"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-500/60 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25 text-xs font-semibold"
            >
              {savedNotice ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
              {savedNotice ? "Saved to My Characters!" : "Save to My Characters"}
            </button>
            <button
              type="button"
              data-testid="character-editor-apply-btn"
              onClick={handleDoneApply}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400 text-xs font-bold"
            >
              <Check className="w-3.5 h-3.5" />
              {target.objectId ? "Apply to Object" : "Add to Scene"}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Character Editor"
              className="hidden sm:inline-flex p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center gap-1.5 px-4 py-2 border-b border-slate-800 bg-slate-900/50 text-xs">
          <button
            type="button"
            onClick={handleUndo}
            disabled={history.past.length === 0}
            title="Undo"
            data-testid="paint-undo-btn"
            className="p-1.5 rounded-md border border-slate-700 hover:bg-slate-800 disabled:opacity-35"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={history.future.length === 0}
            title="Redo"
            data-testid="paint-redo-btn"
            className="p-1.5 rounded-md border border-slate-700 hover:bg-slate-800 disabled:opacity-35"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>

          <span className="h-4 w-px bg-slate-700 mx-0.5" />

          <button
            type="button"
            onClick={handleCopy}
            disabled={selectedIds.length === 0}
            title="Copy selected"
            data-testid="paint-copy-btn"
            className="p-1.5 rounded-md border border-slate-700 hover:bg-slate-800 disabled:opacity-35"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handlePaste}
            disabled={clipboard.length === 0}
            title="Paste"
            data-testid="paint-paste-btn"
            className="p-1.5 rounded-md border border-slate-700 hover:bg-slate-800 disabled:opacity-35"
          >
            <ClipboardPaste className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleDeleteSelected}
            disabled={selectedIds.length === 0}
            title="Delete selected"
            data-testid="paint-delete-btn"
            className="p-1.5 rounded-md border border-slate-700 text-rose-400 hover:bg-rose-500/15 disabled:opacity-35"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>

          <span className="h-4 w-px bg-slate-700 mx-0.5" />

          <button
            type="button"
            onClick={handleGroup}
            disabled={selectedIds.length < 2}
            title="Group selected elements"
            data-testid="paint-group-btn"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-700 hover:bg-slate-800 disabled:opacity-35"
          >
            <Group className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Group</span>
          </button>
          <button
            type="button"
            onClick={handleUngroup}
            disabled={!hasGroupInSelection}
            title="Ungroup selected elements"
            data-testid="paint-ungroup-btn"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-700 hover:bg-slate-800 disabled:opacity-35"
          >
            <Ungroup className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Ungroup</span>
          </button>

          <span className="h-4 w-px bg-slate-700 mx-0.5" />

          <button
            type="button"
            onClick={() => handleMoveLayer("forward")}
            disabled={selectedIds.length === 0}
            title="Bring Forward"
            data-testid="paint-forward-btn"
            className="p-1.5 rounded-md border border-slate-700 hover:bg-slate-800 disabled:opacity-35"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => handleMoveLayer("backward")}
            disabled={selectedIds.length === 0}
            title="Send Backward"
            data-testid="paint-backward-btn"
            className="p-1.5 rounded-md border border-slate-700 hover:bg-slate-800 disabled:opacity-35"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => handleMoveLayer("front")}
            disabled={selectedIds.length === 0}
            title="Bring to Front"
            data-testid="paint-front-btn"
            className="p-1.5 rounded-md border border-slate-700 hover:bg-slate-800 disabled:opacity-35"
          >
            <ArrowUpToLine className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => handleMoveLayer("back")}
            disabled={selectedIds.length === 0}
            title="Send to Back"
            data-testid="paint-back-btn"
            className="p-1.5 rounded-md border border-slate-700 hover:bg-slate-800 disabled:opacity-35"
          >
            <ArrowDownToLine className="w-3.5 h-3.5" />
          </button>

          <span className="h-4 w-px bg-slate-700 mx-0.5" />

          <button
            type="button"
            onClick={() => handleFlip("horizontal")}
            title="Flip Horizontal"
            data-testid="paint-flip-h-btn"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-700 hover:bg-slate-800"
          >
            <FlipHorizontal2 className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Flip H</span>
          </button>
          <button
            type="button"
            onClick={() => handleFlip("vertical")}
            title="Flip Vertical"
            data-testid="paint-flip-v-btn"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-700 hover:bg-slate-800"
          >
            <FlipVertical2 className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Flip V</span>
          </button>

          <button
            type="button"
            onClick={() => applyDocCommit(createEmptyPaintDocument())}
            title="Clear canvas"
            className="ml-auto px-2.5 py-1 rounded-md border border-slate-700 text-slate-300 hover:bg-slate-800"
          >
            Clear
          </button>
        </div>

        {/* Main Workspace */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-[200px_1fr_210px] gap-3 p-3 sm:p-4">
          {/* Left: Costumes Strip */}
          <div className="space-y-2 border-b md:border-b-0 md:border-r border-slate-800 pb-3 md:pb-0 md:pr-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Costumes ({costumes.length})
              </span>
              <button
                type="button"
                data-testid="add-costume-btn"
                onClick={addNewCostume}
                title="Add another costume pose (costume2, costume3...)"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-amber-500 text-slate-950 text-[11px] font-bold hover:bg-amber-400"
              >
                <Plus className="w-3 h-3" />
                Add
              </button>
            </div>
            <div className="flex md:flex-col gap-2 overflow-x-auto md:overflow-y-auto max-h-72 pb-1">
              {costumes.map((cos, idx) => (
                <div
                  key={cos.id + idx}
                  onClick={() => switchCostumeTab(idx)}
                  data-testid={`costume-tab-${idx}`}
                  className={`flex items-center gap-2 p-2 rounded-xl border cursor-pointer shrink-0 transition-colors ${
                    idx === activeIdx
                      ? "bg-amber-500/15 border-amber-500 text-amber-300"
                      : "bg-slate-900/70 border-slate-800 hover:border-slate-600"
                  }`}
                >
                  <CharacterThumbnail costume={cos} name={cos.name} size={38} />
                  <div className="min-w-0 flex-1">
                    <input
                      type="text"
                      value={cos.name}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => {
                        const v = e.target.value;
                        setCostumes((prev) => prev.map((x, i) => (i === idx ? { ...x, name: v } : x)));
                      }}
                      aria-label={`Costume ${idx + 1} name`}
                      className="w-full bg-transparent text-xs font-semibold focus:outline-none focus:bg-slate-800 rounded px-1"
                    />
                    <div className="text-[10px] text-slate-400 px-1">Pose #{idx + 1}</div>
                  </div>
                  {costumes.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteCostumeTab(idx);
                      }}
                      title="Remove costume"
                      className="p-1 text-slate-400 hover:text-rose-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Center: Transparent Checkerboard Paint Canvas */}
          <div className="flex flex-col items-center justify-center gap-3">
            {/* Tool Picker Bar */}
            <div className="flex flex-wrap items-center justify-center gap-1 bg-slate-900/90 p-1.5 rounded-xl border border-slate-800">
              {toolsList.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`paint-tool-${item.id}`}
                  onClick={() => setTool(item.id)}
                  title={item.label}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    tool === item.id
                      ? "bg-amber-500 text-slate-950"
                      : "text-slate-300 hover:bg-slate-800"
                  }`}
                >
                  {item.icon}
                  <span className="hidden sm:inline">{item.label}</span>
                </button>
              ))}
            </div>

            {/* Checkerboard Canvas */}
            <div
              className="relative rounded-xl border-2 border-slate-700 shadow-inner overflow-hidden"
              style={{
                width: "min(320px, 76vw)",
                height: "min(320px, 76vw)",
                backgroundImage:
                  "linear-gradient(45deg, #1e293b 25%, transparent 25%), linear-gradient(-45deg, #1e293b 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1e293b 75%), linear-gradient(-45deg, transparent 75%, #1e293b 75%)",
                backgroundSize: "16px 16px",
                backgroundPosition: "0 0, 0 8px, 8px -8px, -8px 0px",
                backgroundColor: "#0f172a",
              }}
            >
              <canvas
                ref={canvasRef}
                data-testid="paint-editor-canvas"
                width={PAINT_CANVAS_SIZE}
                height={PAINT_CANVAS_SIZE}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                className="w-full h-full touch-none cursor-crosshair block"
              />
              {pendingTextPos && (
                <div className="absolute inset-x-3 bottom-3 bg-slate-950/95 border border-amber-500 rounded-xl p-2.5 flex items-center gap-2 shadow-xl">
                  <input
                    type="text"
                    value={pendingTextValue}
                    onChange={(e) => setPendingTextValue(e.target.value)}
                    placeholder="Enter text..."
                    className="flex-1 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-xs text-white"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={commitTextElement}
                    className="px-2.5 py-1 rounded bg-amber-500 text-slate-950 font-bold text-xs"
                  >
                    Place
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingTextPos(null)}
                    className="px-2 py-1 rounded border border-slate-700 text-xs"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
            <p className="text-[11px] text-slate-400 text-center">
              Transparent checkerboard canvas · Switch between costumes or add a second pose for animation!
            </p>
          </div>

          {/* Right: Color & Thickness Controls */}
          <div className="space-y-4 border-t md:border-t-0 md:border-l border-slate-800 pt-3 md:pt-0 md:pl-3 text-xs">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between font-semibold text-slate-300">
                <span>Fill Color</span>
                <input
                  type="color"
                  aria-label="Fill Color Picker"
                  data-testid="paint-fill-color"
                  value={fillColor}
                  onChange={(e) => setFillColor(e.target.value)}
                  className="w-7 h-6 rounded cursor-pointer bg-transparent"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_PALETTE.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setFillColor(c)}
                    className={`w-5 h-5 rounded border ${
                      fillColor === c ? "ring-2 ring-amber-400 border-white" : "border-slate-700"
                    }`}
                    style={{ backgroundColor: c }}
                    aria-label={`Fill ${c}`}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between font-semibold text-slate-300">
                <span>Outline Color</span>
                <input
                  type="color"
                  aria-label="Outline Color Picker"
                  data-testid="paint-outline-color"
                  value={outlineColor}
                  onChange={(e) => setOutlineColor(e.target.value)}
                  className="w-7 h-6 rounded cursor-pointer bg-transparent"
                />
              </div>
            </div>

            <label className="block space-y-1">
              <div className="flex justify-between font-semibold text-slate-300">
                <span>Outline / Brush Size</span>
                <span className="tabular-nums text-amber-400">{outlineWidth}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={16}
                step={1}
                aria-label="Outline Thickness"
                value={outlineWidth}
                onChange={(e) => setOutlineWidth(Number(e.target.value))}
                className="w-full accent-amber-500"
              />
            </label>

            <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1 text-[11px] text-slate-400">
              <div className="font-semibold text-slate-200">Quick Tips</div>
              <p>Use Select to drag shapes, Shift-click to select multiple, then Group or Flip.</p>
              <p>Use Fill Bucket to color enclosed shapes.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
