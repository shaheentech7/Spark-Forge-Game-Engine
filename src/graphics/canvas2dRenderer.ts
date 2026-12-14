import {
  GameScene,
  GraphicsQuality,
  RuntimeActor,
  SceneObject,
  TileCell,
  TileLayerId,
} from "../types/game";
import { computeAutoTileNeighbors } from "./autotile";
import { computeTimeOfDayAtmosphere } from "./terrain";
import { svgMarkupToDataUrl } from "../characters/CharacterThumbnail";

const costumeImageCache = new Map<string, HTMLImageElement>();

function getOrLoadCostumeImage(src: string, onLoaded?: () => void): HTMLImageElement | null {
  if (typeof Image === "undefined") return null;
  let img = costumeImageCache.get(src);
  if (!img) {
    img = new Image();
    img.onload = () => {
      onLoaded?.();
    };
    img.src = src;
    costumeImageCache.set(src, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

export function drawParallaxBackdrop2D(
  ctx: CanvasRenderingContext2D,
  scene: GameScene,
  width: number,
  height: number,
  cameraOffsetX: number,
  quality: GraphicsQuality,
  elapsedSec = 0,
) {
  const tod = scene.timeOfDay ?? 13.5;
  const atm = computeTimeOfDayAtmosphere(tod);
  const theme = scene.backdropTheme ?? "default";
  const bgBase = scene.backgroundColor || "#0f172a";

  const themeStops: Record<string, [string, string]> = {
    forest: ["#1e3a5f", "#14532d"],
    desert: ["#9a3412", "#451a03"],
    space: ["#030712", "#1e1b4b"],
    night_city: ["#090d1f", "#1e1b4b"],
    snow: ["#334155", "#0f172a"],
    underwater: ["#083344", "#0c4a6e"],
    sunset: ["#7c2d12", "#1e1b4b"],
    volcano: ["#27100b", "#450a0a"],
    night_sea: ["#040b1a", "#0f294a"],
    orbit_station: ["#030712", "#1e1b4b"],
    city_ruins: ["#1f2937", "#334155"],
    bunker_core: ["#0b0f17", "#1f2937"],
    storm_clouds: ["#1e293b", "#334155"],
    arctic_carrier: ["#0c2d48", "#1e3a5f"],
  };

  // Sky / backdrop gradient
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  if (theme !== "default" && themeStops[theme]) {
    grad.addColorStop(0, themeStops[theme][0]);
    grad.addColorStop(1, themeStops[theme][1]);
  } else if (scene.parallaxEnabled !== false) {
    grad.addColorStop(0, bgBase);
    grad.addColorStop(1, atm.isNight ? "#090d1f" : "#1e293b");
  } else {
    grad.addColorStop(0, bgBase);
    grad.addColorStop(1, bgBase);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  if (scene.parallaxEnabled === false || quality === "low") return;

  ctx.save();
  // Sky Layer (0.2x parallax, seamless modulo wrapping)
  if (theme === "space" || theme === "night_city" || atm.isNight || bgBase.startsWith("#0") || bgBase.startsWith("#1")) {
    ctx.fillStyle = theme === "volcano" ? "rgba(251, 146, 60, 0.55)" : "rgba(248, 250, 252, 0.45)";
    const count = theme === "space" ? 44 : 26;
    for (let i = 0; i < count; i++) {
      const sx = (((i * 97 - cameraOffsetX * 0.2) % width) + width) % width;
      const sy = (i * 53) % (height * 0.62);
      ctx.fillRect(sx, sy, (i % 2) + 1.5, (i % 2) + 1.5);
    }
  }

  if (theme !== "space" && theme !== "underwater" && theme !== "volcano") {
    // Distant sun/moon + soft light shafts + drifting clouds at 0.15x-0.25x parallax
    const skySpan = width + 240;
    const sunX = (((width * 0.82 - cameraOffsetX * 0.18) % skySpan) + skySpan) % skySpan - 120;
    ctx.fillStyle = atm.isNight ? "rgba(226, 232, 240, 0.24)" : "rgba(253, 224, 71, 0.32)";
    ctx.beginPath();
    ctx.arc(sunX, height * 0.18, 32, 0, Math.PI * 2);
    ctx.fill();

    // Subtle atmospheric light shafts in high/ultra
    if ((quality === "high" || quality === "ultra") && !atm.isNight) {
      ctx.fillStyle = "rgba(254, 249, 195, 0.06)";
      for (let r = -1; r <= 1; r++) {
        ctx.beginPath();
        ctx.moveTo(sunX + r * 24, height * 0.18);
        ctx.lineTo(sunX + r * 110 - 90, height);
        ctx.lineTo(sunX + r * 110 - 20, height);
        ctx.closePath();
        ctx.fill();
      }
    }

    const drift = elapsedSec * 12;
    ctx.fillStyle = atm.isNight ? "rgba(148, 163, 184, 0.1)" : "rgba(255, 255, 255, 0.17)";
    for (let i = 0; i < 6; i++) {
      const cx = (((i * 210 - cameraOffsetX * 0.2 + drift) % skySpan) + skySpan) % skySpan - 120;
      const cy = height * 0.12 + (i % 3) * 34;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 52, 16, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - 24, cy + 5, 28, 11, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 26, cy + 4, 30, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (theme === "space") {
    const skySpan = width + 260;
    const px = (((width * 0.78 - cameraOffsetX * 0.2) % skySpan) + skySpan) % skySpan - 130;
    ctx.fillStyle = "rgba(168, 85, 247, 0.25)";
    ctx.beginPath();
    ctx.arc(px, height * 0.24, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(216, 180, 254, 0.35)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(px, height * 0.24, 58, 12, -0.25, 0, Math.PI * 2);
    ctx.stroke();
  } else if (theme === "underwater") {
    const skySpan = width + 220;
    ctx.fillStyle = "rgba(103, 232, 249, 0.08)";
    for (let i = 0; i < 5; i++) {
      const rx = (((i * 220 - cameraOffsetX * 0.2) % skySpan) + skySpan) % skySpan - 110;
      ctx.beginPath();
      ctx.moveTo(rx, 0);
      ctx.lineTo(rx + 46, 0);
      ctx.lineTo(rx + 120, height);
      ctx.lineTo(rx + 30, height);
      ctx.closePath();
      ctx.fill();
    }
  }

  if (theme === "night_city") {
    // Far skyline (0.4x parallax, seamless)
    const stepFar = 64;
    const shiftFar = ((cameraOffsetX * 0.4) % stepFar + stepFar) % stepFar;
    const baseIdxFar = Math.floor((cameraOffsetX * 0.4) / stepFar);
    ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
    for (let i = -1; i * stepFar <= width + stepFar * 2; i++) {
      const x = i * stepFar - shiftFar;
      const bIdx = Math.abs(baseIdxFar + i);
      const bh = 95 + ((bIdx * 43) % 85);
      ctx.fillRect(x, height - bh, 52, bh);
    }

    // Near skyline (0.7x parallax, seamless)
    const stepNear = 54;
    const shiftNear = ((cameraOffsetX * 0.7) % stepNear + stepNear) % stepNear;
    const baseIdxNear = Math.floor((cameraOffsetX * 0.7) / stepNear);
    for (let i = -1; i * stepNear <= width + stepNear * 2; i++) {
      const x = i * stepNear - shiftNear;
      const bIdx = Math.abs(baseIdxNear + i);
      const bh = 65 + ((bIdx * 37) % 75);
      ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
      ctx.fillRect(x, height - bh, 46, bh);
      ctx.fillStyle = "rgba(250, 204, 21, 0.35)";
      for (let wy = height - bh + 12; wy < height - 22; wy += 16) {
        ctx.fillRect(x + 8, wy, 7, 7);
        ctx.fillRect(x + 26, wy, 7, 7);
      }
    }
  } else {
    // Far hills / ridge (0.4x parallax, periodic and infinite)
    ctx.fillStyle =
      theme === "desert"
        ? "rgba(180, 83, 9, 0.42)"
        : theme === "snow"
          ? "rgba(226, 232, 240, 0.25)"
          : theme === "volcano"
            ? "rgba(69, 10, 10, 0.62)"
            : theme === "space"
              ? "rgba(49, 46, 129, 0.45)"
              : "rgba(30, 41, 59, 0.5)";
    ctx.beginPath();
    ctx.moveTo(-40, height);
    for (let x = -40; x <= width + 80; x += 36) {
      const worldX = x + cameraOffsetX * 0.4;
      const hOffset = Math.sin(worldX * 0.0085) * 38 + Math.cos(worldX * 0.019) * 18;
      ctx.lineTo(x, height * 0.62 - hOffset);
    }
    ctx.lineTo(width + 80, height);
    ctx.closePath();
    ctx.fill();

    // Near hills (0.7x parallax, periodic and infinite)
    ctx.fillStyle =
      theme === "forest"
        ? "rgba(21, 128, 61, 0.42)"
        : theme === "desert"
          ? "rgba(217, 119, 6, 0.36)"
          : theme === "snow"
            ? "rgba(148, 163, 184, 0.28)"
            : theme === "volcano"
              ? "rgba(127, 29, 29, 0.55)"
              : "rgba(51, 65, 85, 0.42)";
    ctx.beginPath();
    ctx.moveTo(-40, height);
    for (let x = -40; x <= width + 80; x += 32) {
      const worldX = x + cameraOffsetX * 0.7;
      const hOffset = Math.cos(worldX * 0.014) * 26 + Math.sin(worldX * 0.033) * 13;
      ctx.lineTo(x, height * 0.78 - hOffset);
    }
    ctx.lineTo(width + 80, height);
    ctx.closePath();
    ctx.fill();
    // Mid treeline / foreground silhouette layer (0.85x parallax) for 5th parallax depth plane
    const treeStep = 88;
    const shiftMid = ((cameraOffsetX * 0.85) % treeStep + treeStep) % treeStep;
    const baseMidIdx = Math.floor((cameraOffsetX * 0.85) / treeStep);
    ctx.fillStyle =
      theme === "desert"
        ? "rgba(146, 64, 14, 0.24)"
        : theme === "snow"
          ? "rgba(203, 213, 225, 0.2)"
          : theme === "volcano"
            ? "rgba(69, 10, 10, 0.35)"
            : "rgba(15, 23, 42, 0.28)";
    for (let i = -1; i * treeStep <= width + treeStep * 2; i++) {
      const tx = i * treeStep - shiftMid;
      const tid = Math.abs(baseMidIdx + i);
      const th = 28 + (tid % 4) * 14;
      ctx.beginPath();
      ctx.moveTo(tx, height);
      ctx.lineTo(tx + 22, height - th);
      ctx.lineTo(tx + 44, height);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Animated horizon shimmer / drifting atmospheric leaves or embers (Layer 6)
  if (quality === "high" || quality === "ultra") {
    const moteColor =
      theme === "volcano"
        ? "rgba(251, 146, 60, 0.45)"
        : theme === "snow"
          ? "rgba(241, 245, 249, 0.5)"
          : "rgba(187, 247, 208, 0.34)";
    ctx.fillStyle = moteColor;
    for (let i = 0; i < 14; i++) {
      const mx = (((i * 93 + elapsedSec * (18 + (i % 4) * 6) - cameraOffsetX * 0.9) % width) + width) % width;
      const my = (((i * 61 + elapsedSec * (theme === "volcano" ? -14 : 16) + Math.sin(elapsedSec * 2 + i) * 10) % height) + height) % height;
      ctx.beginPath();
      ctx.arc(mx, my, i % 2 === 0 ? 2.2 : 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

const tileCacheMap = new WeakMap<
  TileCell[],
  Record<string, { canvas: HTMLCanvasElement; width: number; height: number; autoTile: boolean }>
>();

export function drawTileLayer2D(
  ctx: CanvasRenderingContext2D,
  tiles: TileCell[],
  layer: TileLayerId,
  tileSize = 40,
  autoTile = true,
  viewBounds?: { camX: number; viewWidth: number },
) {
  const layerTiles = tiles.filter((t) => (t.layer ?? "ground") === layer);
  if (layerTiles.length === 0) return;

  // Offscreen cache for static tile layers (when running in browser DOM)
  if (typeof document !== "undefined" && tiles.length > 16) {
    let maxCol = 0;
    let maxRow = 0;
    for (const t of layerTiles) {
      if (t.col > maxCol) maxCol = t.col;
      if (t.row > maxRow) maxRow = t.row;
    }
    const cacheW = Math.min(8192, (maxCol + 2) * tileSize);
    const cacheH = Math.min(2048, (maxRow + 2) * tileSize);
    if (cacheW > 0 && cacheH > 0 && (maxCol + 2) * tileSize <= 8192) {
      let layerMap = tileCacheMap.get(tiles);
      if (!layerMap) {
        layerMap = {};
        tileCacheMap.set(tiles, layerMap);
      }
      const cacheKey = `${layer}:${layerTiles.length}:${autoTile}`;
      let entry = layerMap[cacheKey];
      if (!entry || entry.width !== cacheW || entry.height !== cacheH) {
        const off = document.createElement("canvas");
        off.width = cacheW;
        off.height = cacheH;
        const octx = off.getContext("2d");
        if (octx) {
          drawTilesDirect(octx, tiles, layerTiles, layer, tileSize, autoTile);
          entry = { canvas: off, width: cacheW, height: cacheH, autoTile };
          layerMap[cacheKey] = entry;
        }
      }
      if (entry) {
        const sx = Math.max(0, Math.floor(viewBounds ? viewBounds.camX - tileSize : 0));
        const sw = Math.min(entry.width - sx, (viewBounds ? viewBounds.viewWidth + tileSize * 2 : entry.width));
        if (sw > 0) {
          ctx.drawImage(entry.canvas, sx, 0, sw, entry.height, sx, 0, sw, entry.height);
          return;
        }
      }
    }
  }

  const minX = viewBounds ? viewBounds.camX - tileSize * 2 : -Infinity;
  const maxX = viewBounds ? viewBounds.camX + viewBounds.viewWidth + tileSize * 2 : Infinity;
  drawTilesDirect(ctx, tiles, layerTiles, layer, tileSize, autoTile, minX, maxX);
}

function drawTilesDirect(
  ctx: CanvasRenderingContext2D,
  allTiles: TileCell[],
  layerTiles: TileCell[],
  layer: TileLayerId,
  tileSize: number,
  autoTile: boolean,
  minX = -Infinity,
  maxX = Infinity,
) {
  ctx.save();
  if (layer === "background") ctx.globalAlpha = 0.45;
  if (layer === "foreground") ctx.globalAlpha = 0.85;

  for (const tile of layerTiles) {
    const x = tile.col * tileSize;
    if (x < minX || x > maxX) continue;
    const y = tile.row * tileSize;
    const nb = autoTile
      ? computeAutoTileNeighbors(allTiles, tile.col, tile.row, layer)
      : { top: true, right: true, bottom: true, left: true, mask: 15 };

    ctx.fillStyle = tile.color;
    const rTL = !nb.top && !nb.left ? 7 : 0;
    const rTR = !nb.top && !nb.right ? 7 : 0;
    const rBR = !nb.bottom && !nb.right ? 7 : 0;
    const rBL = !nb.bottom && !nb.left ? 7 : 0;

    ctx.beginPath();
    ctx.roundRect(x, y, tileSize, tileSize, [rTL, rTR, rBR, rBL]);
    ctx.fill();

    if (autoTile && !nb.top) {
      ctx.fillStyle = "rgba(255,255,255,0.24)";
      ctx.fillRect(x + (rTL ? 3 : 0), y, tileSize - (rTL ? 3 : 0) - (rTR ? 3 : 0), 5);
    }
    if (autoTile && !nb.bottom) {
      ctx.fillStyle = "rgba(15,23,42,0.34)";
      ctx.fillRect(x + (rBL ? 3 : 0), y + tileSize - 5, tileSize - (rBL ? 3 : 0) - (rBR ? 3 : 0), 5);
    }
    ctx.strokeStyle = "rgba(15,23,42,0.35)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, tileSize - 1, tileSize - 1);
  }
  ctx.restore();
}

export function drawActor2D(
  ctx: CanvasRenderingContext2D,
  obj: SceneObject | RuntimeActor,
  elapsed: number,
  colorBlindSafe: boolean,
  isPlaying: boolean,
  onImageReady?: () => void,
) {
  if (obj.visible === false) return;
  const runtime = obj as Partial<RuntimeActor>;
  if (runtime.alive === false) return;

  if (obj.kind === "light" && isPlaying) return;

  const w = obj.width * obj.scaleX;
  const h = obj.height * obj.scaleY;
  const sx = runtime.squashX ?? 1;
  const sy = runtime.squashY ?? 1;
  const bob = obj.animStyle === "bob" ? Math.sin(elapsed * 4 + obj.x * 0.05) * 4 : 0;

  ctx.save();
  ctx.translate(obj.x, obj.y + bob);
  ctx.rotate((obj.rotation * Math.PI) / 180);
  ctx.scale(sx, sy);

  const fill = (runtime.hitFlashTimer ?? 0) > 0 ? "#ffffff" : obj.color;
  ctx.fillStyle = fill;
  ctx.strokeStyle = "rgba(15,23,42,0.75)";
  ctx.lineWidth = 2;

  // Render active custom costume (SVG or imported 2D image) if present
  if (obj.costumes && obj.costumes.length > 0) {
    const idx = Math.max(0, Math.min(obj.activeCostumeIndex ?? 0, obj.costumes.length - 1));
    const cos = obj.costumes[idx];
    const src =
      cos?.kind === "image" && cos.dataUrl
        ? cos.dataUrl
        : cos?.svgMarkup
          ? svgMarkupToDataUrl(cos.svgMarkup)
          : null;
    if (src) {
      const img = getOrLoadCostumeImage(src, onImageReady);
      if (img) {
        ctx.save();
        if ((runtime.facingX ?? 1) < 0) {
          ctx.scale(-1, 1);
        }
        ctx.drawImage(img, -w / 2, -h / 2, w, h);
        if ((runtime.hitFlashTimer ?? 0) > 0) {
          ctx.globalAlpha = 0.55;
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(-w / 2, -h / 2, w, h);
        }
        ctx.restore();
        if (colorBlindSafe) {
          ctx.fillStyle = "#ffffff";
          ctx.font = "bold 10px sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          const tag = obj.kind === "player" ? "P" : obj.kind === "enemy" || obj.kind === "shooter" ? "!" : "";
          if (tag) ctx.fillText(tag, 0, h * 0.25);
        }
        ctx.restore();
        return;
      }
    }
  }

  switch (obj.shape) {
    case "light_point":
    case "light_spot":
    case "light_sun": {
      ctx.fillStyle = obj.color;
      ctx.beginPath();
      ctx.arc(0, 0, obj.shape === "light_sun" ? 14 : 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      break;
    }
    case "sprite_hero": {
      const moving = Math.abs(runtime.vx ?? 0) > 12 || Math.abs(runtime.vy ?? 0) > 12;
      const walkSwing = moving ? Math.sin(elapsed * 14) * 3.5 : 0;
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(-w * 0.28, h * 0.32 + walkSwing * 0.5, w * 0.2, h * 0.2);
      ctx.fillRect(w * 0.08, h * 0.32 - walkSwing * 0.5, w * 0.2, h * 0.2);
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h * 0.86, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      ctx.fillRect(-w * 0.38, -h * 0.44, w * 0.76, 4);
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.roundRect(-w * 0.34, -h * 0.28, w * 0.68, h * 0.26, 4);
      ctx.fill();
      ctx.fillStyle = "#f8fafc";
      const dir = (runtime.facingX ?? 1) >= 0 ? 2 : -2;
      ctx.beginPath();
      ctx.arc(-w * 0.12 + dir, -h * 0.15, 2.5, 0, Math.PI * 2);
      ctx.arc(w * 0.14 + dir, -h * 0.15, 2.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "sprite_slime": {
      ctx.beginPath();
      ctx.arc(0, h * 0.1, w * 0.48, Math.PI, 0);
      ctx.lineTo(w * 0.48, h * 0.48);
      ctx.lineTo(-w * 0.48, h * 0.48);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(-w * 0.16, 0, 3.5, 0, Math.PI * 2);
      ctx.arc(w * 0.16, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(-w * 0.16, 0, 1.6, 0, Math.PI * 2);
      ctx.arc(w * 0.16, 0, 1.6, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "sprite_gem":
    case "crystal": {
      ctx.beginPath();
      ctx.moveTo(0, -h / 2);
      ctx.lineTo(w / 2, 0);
      ctx.lineTo(0, h / 2);
      ctx.lineTo(-w / 2, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.4)";
      ctx.beginPath();
      ctx.moveTo(0, -h / 2);
      ctx.lineTo(w * 0.25, 0);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case "coin_disc": {
      const r = Math.min(w, h) / 2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.65)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.66, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.fillRect(-2, -r * 0.42, 4, r * 0.84);
      break;
    }
    case "key": {
      ctx.strokeStyle = fill;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(-w * 0.24, 0, Math.min(w, h) * 0.26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = fill;
      ctx.fillRect(-w * 0.02, -2.5, w * 0.48, 5);
      ctx.fillRect(w * 0.2, 2.5, 4, 6);
      ctx.fillRect(w * 0.36, 2.5, 4, 8);
      break;
    }
    case "heart": {
      const r = Math.min(w, h) * 0.48;
      ctx.beginPath();
      ctx.moveTo(0, r * 0.85);
      ctx.bezierCurveTo(-r * 1.1, r * 0.2, -r * 1.05, -r * 0.75, 0, -r * 0.3);
      ctx.bezierCurveTo(r * 1.05, -r * 0.75, r * 1.1, r * 0.2, 0, r * 0.85);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case "star": {
      const outer = Math.min(w, h) * 0.5;
      const inner = outer * 0.44;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const ang = (Math.PI / 5) * i - Math.PI / 2;
        const rad = i % 2 === 0 ? outer : inner;
        if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case "powerup": {
      const r = Math.min(w, h) / 2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fef9c3";
      ctx.beginPath();
      ctx.moveTo(2, -r * 0.65);
      ctx.lineTo(-r * 0.35, 1);
      ctx.lineTo(1, 1);
      ctx.lineTo(-2, r * 0.65);
      ctx.lineTo(r * 0.35, -1);
      ctx.lineTo(-1, -1);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case "sprite_flag":
    case "checkpoint": {
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(-3, -h / 2, 5, h);
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(2, -h / 2 + 2);
      ctx.lineTo(w * 0.55, -h / 2 + 12);
      ctx.lineTo(2, -h / 2 + 24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case "sprite_crate": {
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.strokeRect(-w / 2, -h / 2, w, h);
      ctx.strokeStyle = "rgba(255,255,255,0.28)";
      ctx.beginPath();
      ctx.moveTo(-w / 2 + 4, -h / 2 + 4);
      ctx.lineTo(w / 2 - 4, h / 2 - 4);
      ctx.moveTo(w / 2 - 4, -h / 2 + 4);
      ctx.lineTo(-w / 2 + 4, h / 2 - 4);
      ctx.stroke();
      break;
    }
    case "breakable":
    case "falling_block": {
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, 4);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = obj.shape === "falling_block" ? "#facc15" : "rgba(255,255,255,0.5)";
      ctx.beginPath();
      ctx.moveTo(-w * 0.12, -h * 0.42);
      ctx.lineTo(w * 0.14, 0);
      ctx.lineTo(-w * 0.08, h * 0.42);
      ctx.stroke();
      break;
    }
    case "spring": {
      ctx.fillStyle = "#475569";
      ctx.fillRect(-w * 0.42, h * 0.2, w * 0.84, h * 0.28);
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-w * 0.28, h * 0.2);
      ctx.lineTo(w * 0.28, 0);
      ctx.lineTo(-w * 0.28, -h * 0.22);
      ctx.stroke();
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.roundRect(-w * 0.48, -h * 0.48, w * 0.96, h * 0.34, 4);
      ctx.fill();
      break;
    }
    case "conveyor": {
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, h / 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#f59e0b";
      const dir = obj.subKind === "conveyor_left" ? -1 : 1;
      for (let x = -w * 0.3; x <= w * 0.3; x += w * 0.25) {
        ctx.beginPath();
        ctx.moveTo(x - 4 * dir, -5);
        ctx.lineTo(x + 5 * dir, 0);
        ctx.lineTo(x - 4 * dir, 5);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case "lava": {
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, 4);
      ctx.fill();
      ctx.fillStyle = "#fde047";
      for (let x = -w * 0.35; x <= w * 0.35; x += 26) {
        const waveY = -h * 0.28 + Math.sin(elapsed * 4 + x * 0.2) * 3;
        ctx.beginPath();
        ctx.arc(x, waveY, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case "ice": {
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, 5);
      ctx.fill();
      ctx.strokeStyle = "#e0f2fe";
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-w * 0.3, -h * 0.25);
      ctx.lineTo(-w * 0.1, h * 0.2);
      ctx.moveTo(w * 0.1, -h * 0.25);
      ctx.lineTo(w * 0.28, h * 0.15);
      ctx.stroke();
      break;
    }
    case "saw": {
      const teeth = 10;
      const rOuter = Math.min(w, h) * 0.52;
      const rInner = rOuter * 0.7;
      ctx.beginPath();
      for (let i = 0; i < teeth * 2; i++) {
        const ang = (Math.PI / teeth) * i;
        const rad = i % 2 === 0 ? rOuter : rInner;
        if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.arc(0, 0, rOuter * 0.24, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "fireball": {
      const r = Math.min(w, h) * 0.48;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "tree": {
      ctx.fillStyle = "#78350f";
      ctx.fillRect(-w * 0.14, h * 0.1, w * 0.28, h * 0.4);
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(0, -h * 0.52);
      ctx.lineTo(w * 0.5, h * 0.18);
      ctx.lineTo(-w * 0.5, h * 0.18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case "bush": {
      ctx.beginPath();
      ctx.arc(-w * 0.22, h * 0.1, w * 0.26, 0, Math.PI * 2);
      ctx.arc(w * 0.22, h * 0.1, w * 0.26, 0, Math.PI * 2);
      ctx.arc(0, -h * 0.08, w * 0.3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "flower": {
      ctx.strokeStyle = "#16a34a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, h * 0.46);
      ctx.stroke();
      ctx.fillStyle = fill;
      for (let i = 0; i < 5; i++) {
        const a = (Math.PI * 2 * i) / 5;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * w * 0.22, -h * 0.15 + Math.sin(a) * h * 0.18, w * 0.16, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(0, -h * 0.15, w * 0.15, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "rock": {
      ctx.beginPath();
      ctx.moveTo(-w * 0.46, h * 0.42);
      ctx.lineTo(-w * 0.32, -h * 0.28);
      ctx.lineTo(0, -h * 0.46);
      ctx.lineTo(w * 0.42, -h * 0.18);
      ctx.lineTo(w * 0.48, h * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case "house": {
      ctx.fillRect(-w * 0.42, -h * 0.08, w * 0.84, h * 0.56);
      ctx.strokeRect(-w * 0.42, -h * 0.08, w * 0.84, h * 0.56);
      ctx.fillStyle = "#b91c1c";
      ctx.beginPath();
      ctx.moveTo(-w * 0.52, -h * 0.06);
      ctx.lineTo(0, -h * 0.5);
      ctx.lineTo(w * 0.52, -h * 0.06);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#78350f";
      ctx.fillRect(-w * 0.12, h * 0.16, w * 0.24, h * 0.32);
      break;
    }
    case "barrel": {
      ctx.beginPath();
      ctx.ellipse(0, 0, w * 0.42, h * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-w * 0.38, -h * 0.18);
      ctx.lineTo(w * 0.38, -h * 0.18);
      ctx.moveTo(-w * 0.38, h * 0.18);
      ctx.lineTo(w * 0.38, h * 0.18);
      ctx.stroke();
      break;
    }
    case "fence": {
      ctx.fillRect(-w * 0.42, -h * 0.45, w * 0.14, h * 0.9);
      ctx.fillRect(w * 0.28, -h * 0.45, w * 0.14, h * 0.9);
      ctx.fillRect(-w * 0.5, -h * 0.2, w, h * 0.16);
      ctx.fillRect(-w * 0.5, h * 0.1, w, h * 0.16);
      break;
    }
    case "bridge": {
      ctx.fillRect(-w / 2, -h * 0.1, w, h * 0.35);
      ctx.strokeRect(-w / 2, -h * 0.1, w, h * 0.35);
      ctx.fillStyle = "#78350f";
      ctx.fillRect(-w * 0.45, -h * 0.48, 5, h * 0.42);
      ctx.fillRect(0, -h * 0.48, 5, h * 0.42);
      ctx.fillRect(w * 0.42, -h * 0.48, 5, h * 0.42);
      ctx.fillRect(-w * 0.46, -h * 0.48, w * 0.92, 4);
      break;
    }
    case "car": {
      ctx.beginPath();
      ctx.roundRect(-w * 0.48, -h * 0.1, w * 0.96, h * 0.44, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#bae6fd";
      ctx.beginPath();
      ctx.roundRect(-w * 0.28, -h * 0.42, w * 0.56, h * 0.34, 4);
      ctx.fill();
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(-w * 0.28, h * 0.34, h * 0.18, 0, Math.PI * 2);
      ctx.arc(w * 0.28, h * 0.34, h * 0.18, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "boat": {
      ctx.beginPath();
      ctx.moveTo(-w * 0.48, 0);
      ctx.lineTo(w * 0.48, 0);
      ctx.lineTo(w * 0.32, h * 0.42);
      ctx.lineTo(-w * 0.32, h * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#f8fafc";
      ctx.beginPath();
      ctx.moveTo(-2, -h * 0.46);
      ctx.lineTo(w * 0.26, -2);
      ctx.lineTo(-2, -2);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case "plane_vehicle": {
      ctx.beginPath();
      ctx.ellipse(0, 0, w * 0.48, h * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#e2e8f0";
      ctx.beginPath();
      ctx.moveTo(-w * 0.1, -h * 0.12);
      ctx.lineTo(w * 0.12, -h * 0.46);
      ctx.lineTo(w * 0.24, -h * 0.46);
      ctx.lineTo(w * 0.08, -h * 0.12);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case "rocket": {
      ctx.beginPath();
      ctx.moveTo(0, -h * 0.52);
      ctx.quadraticCurveTo(w * 0.4, -h * 0.1, w * 0.26, h * 0.38);
      ctx.lineTo(-w * 0.26, h * 0.38);
      ctx.quadraticCurveTo(-w * 0.4, -h * 0.1, 0, -h * 0.52);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.moveTo(-w * 0.26, h * 0.22);
      ctx.lineTo(-w * 0.48, h * 0.46);
      ctx.lineTo(-w * 0.2, h * 0.38);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(w * 0.26, h * 0.22);
      ctx.lineTo(w * 0.48, h * 0.46);
      ctx.lineTo(w * 0.2, h * 0.38);
      ctx.fill();
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(0, -h * 0.08, w * 0.14, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "fx_fire": {
      const flicker = Math.sin(elapsed * 12 + obj.x) * 3;
      ctx.beginPath();
      ctx.moveTo(0, -h * 0.5 + flicker);
      ctx.quadraticCurveTo(w * 0.48, -h * 0.1, w * 0.3, h * 0.46);
      ctx.lineTo(-w * 0.3, h * 0.46);
      ctx.quadraticCurveTo(-w * 0.48, -h * 0.1, 0, -h * 0.5 + flicker);
      ctx.fill();
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(0, h * 0.18, w * 0.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "fx_smoke": {
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.arc(-w * 0.18, h * 0.1, w * 0.26, 0, Math.PI * 2);
      ctx.arc(w * 0.18, h * 0.08, w * 0.26, 0, Math.PI * 2);
      ctx.arc(0, -h * 0.14 + Math.sin(elapsed * 3) * 2, w * 0.3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "fx_sparkles": {
      const scPulse = 0.85 + Math.sin(elapsed * 6 + obj.x) * 0.2;
      ctx.scale(scPulse, scPulse);
      ctx.beginPath();
      ctx.moveTo(0, -h * 0.48);
      ctx.lineTo(w * 0.14, -h * 0.14);
      ctx.lineTo(w * 0.48, 0);
      ctx.lineTo(w * 0.14, h * 0.14);
      ctx.lineTo(0, h * 0.48);
      ctx.lineTo(-w * 0.14, h * 0.14);
      ctx.lineTo(-w * 0.48, 0);
      ctx.lineTo(-w * 0.14, -h * 0.14);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case "fx_explosion": {
      const outer = Math.min(w, h) * (0.46 + Math.sin(elapsed * 8) * 0.06);
      const inner = outer * 0.45;
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (Math.PI / 8) * i;
        const r = i % 2 === 0 ? outer : inner;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(0, 0, inner * 0.7, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "fx_rain": {
      ctx.strokeStyle = fill;
      ctx.lineWidth = 2.5;
      for (let i = -2; i <= 2; i++) {
        const dropY = ((elapsed * 90 + i * 19) % h) - h / 2;
        ctx.beginPath();
        ctx.moveTo(i * (w * 0.18), dropY);
        ctx.lineTo(i * (w * 0.18) - 4, dropY + 11);
        ctx.stroke();
      }
      break;
    }
    case "fx_snow": {
      ctx.fillStyle = fill;
      for (let i = -2; i <= 2; i++) {
        const flakeY = ((elapsed * 32 + (i + 3) * 14) % h) - h / 2;
        const flakeX = i * (w * 0.18) + Math.sin(elapsed * 2 + i) * 4;
        ctx.beginPath();
        ctx.arc(flakeX, flakeY, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case "sphere": {
      ctx.beginPath();
      ctx.arc(0, 0, Math.min(w, h) / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    default: {
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, 4);
      ctx.fill();
      ctx.stroke();
      break;
    }
  }

  if (colorBlindSafe) {
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 10px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const tag =
      obj.kind === "player"
        ? "P"
        : obj.kind === "enemy" || obj.kind === "shooter"
          ? "!"
          : obj.kind === "coin"
            ? "+"
            : obj.kind === "goal"
              ? "★"
              : "";
    if (tag) ctx.fillText(tag, 0, h * 0.25);
  }

  ctx.restore();
}

export function draw2DGlowPass(
  ctx: CanvasRenderingContext2D,
  actors: Array<SceneObject | RuntimeActor>,
  projectiles: Array<{ x: number; y: number; color: string }>,
  quality: GraphicsQuality,
  options?: { scene?: GameScene; camX?: number; viewWidth?: number; viewHeight?: number },
) {
  if (quality === "low") return;
  const sc = options?.scene;
  const isDarkTheme =
    sc?.backdropTheme === "space" ||
    sc?.backdropTheme === "night_city" ||
    sc?.backdropTheme === "volcano" ||
    sc?.backdropTheme === "underwater" ||
    sc?.lightingPreset === "moonlight";

  ctx.save();
  if (isDarkTheme && options?.viewWidth && options?.viewHeight) {
    ctx.fillStyle = "rgba(4, 8, 22, 0.22)";
    ctx.fillRect(options.camX ?? 0, 0, options.viewWidth, options.viewHeight);
  }

  ctx.globalCompositeOperation = "lighter";

  for (const a of actors) {
    if (a.visible === false) continue;
    if ((a as Partial<RuntimeActor>).alive === false) continue;
    const isGlowTarget =
      a.kind === "light" ||
      a.kind === "coin" ||
      a.kind === "goal" ||
      a.kind === "player" ||
      a.shape === "lava" ||
      a.shape === "fireball" ||
      a.shape === "fx_fire" ||
      a.shape === "fx_sparkles" ||
      a.shape === "fx_explosion" ||
      (a.material?.emissiveIntensity ?? 0) > 0.35;
    if (!isGlowTarget) continue;

    const radius =
      a.kind === "light"
        ? 125
        : a.shape === "fx_fire" || a.shape === "fx_explosion" || a.shape === "lava"
          ? 70
          : a.kind === "player"
            ? 52
            : 40;
    const alpha = a.kind === "light" ? 0.36 : 0.22;
    const grad = ctx.createRadialGradient(a.x, a.y, 2, a.x, a.y, radius);
    grad.addColorStop(0, `${a.color}66`);
    grad.addColorStop(0.5, `${a.color}22`);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = alpha * 2.2;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(a.x, a.y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const p of projectiles) {
    const grad = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, 24);
    grad.addColorStop(0, `${p.color}88`);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 24, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function draw2DVignettePostPass(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  quality: GraphicsQuality,
) {
  if (quality === "low") return;
  ctx.save();
  const r = Math.max(width, height) * 0.72;
  const grad = ctx.createRadialGradient(width / 2, height / 2, r * 0.52, width / 2, height / 2, r);
  grad.addColorStop(0, "rgba(0,0,0,0)");
  grad.addColorStop(1, "rgba(2,6,23,0.36)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}
