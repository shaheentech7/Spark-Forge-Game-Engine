import { GraphicsQuality } from "../types/game";

export class ObjectPool<T> {
  private readonly pool: T[] = [];
  private readonly factory: () => T;
  private readonly reset: (item: T) => void;
  private readonly maxCapacity: number;

  constructor(factory: () => T, reset: (item: T) => void, maxCapacity = 256) {
    this.factory = factory;
    this.reset = reset;
    this.maxCapacity = maxCapacity;
  }

  acquire(): T {
    if (this.pool.length > 0) {
      const item = this.pool.pop()!;
      this.reset(item);
      return item;
    }
    return this.factory();
  }

  release(item: T): void {
    if (this.pool.length < this.maxCapacity) {
      this.pool.push(item);
    }
  }

  size(): number {
    return this.pool.length;
  }
}

export interface AutoFpsTracker {
  lowFpsAccumMs: number;
  cooldownUntilMs: number;
}

export function createAutoFpsTracker(): AutoFpsTracker {
  return { lowFpsAccumMs: 0, cooldownUntilMs: 0 };
}

/**
 * Pure auto-quality downgrade evaluator.
 * Drops one quality tier if real GPU FPS stays below `thresholdFps` (default 40)
 * continuously for `durationMs` (default 3000ms).
 */
export function evaluateAutoQualityDowngrade(
  tracker: AutoFpsTracker,
  currentQuality: GraphicsQuality,
  measuredFps: number,
  windowElapsedMs: number,
  nowMs: number,
  options?: {
    enabled?: boolean;
    isSoftwareGl?: boolean;
    thresholdFps?: number;
    durationMs?: number;
  },
): GraphicsQuality | null {
  const enabled = options?.enabled !== false;
  if (!enabled || options?.isSoftwareGl || currentQuality === "low") {
    tracker.lowFpsAccumMs = 0;
    return null;
  }
  if (nowMs < tracker.cooldownUntilMs) {
    return null;
  }
  const threshold = options?.thresholdFps ?? 40;
  const requiredMs = options?.durationMs ?? 3000;

  if (measuredFps < threshold) {
    tracker.lowFpsAccumMs += Math.max(0, windowElapsedMs);
    if (tracker.lowFpsAccumMs >= requiredMs) {
      tracker.lowFpsAccumMs = 0;
      tracker.cooldownUntilMs = nowMs + 4000;
      if (currentQuality === "ultra") return "high";
      if (currentQuality === "high") return "medium";
      return "low";
    }
  } else {
    tracker.lowFpsAccumMs = 0;
  }
  return null;
}

export function clampFrameDelta(rawSeconds: number, maxStep = 0.05): number {
  if (!Number.isFinite(rawSeconds) || rawSeconds <= 0) return 0.016;
  return Math.min(rawSeconds, maxStep);
}
