export interface SpatialBoxItem {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  scaleX: number;
  scaleY: number;
}

export class SpatialGrid2D<T extends SpatialBoxItem> {
  private readonly cellSize: number;
  private readonly cells = new Map<string, T[]>();

  constructor(cellSize = 160) {
    this.cellSize = Math.max(32, cellSize);
  }

  clear() {
    this.cells.clear();
  }

  insert(item: T) {
    const hw = Math.abs(item.width * item.scaleX) * 0.5;
    const hh = Math.abs(item.height * item.scaleY) * 0.5;
    const minCx = Math.floor((item.x - hw) / this.cellSize);
    const maxCx = Math.floor((item.x + hw) / this.cellSize);
    const minCy = Math.floor((item.y - hh) / this.cellSize);
    const maxCy = Math.floor((item.y + hh) / this.cellSize);

    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cy = minCy; cy <= maxCy; cy++) {
        const key = `${cx},${cy}`;
        let list = this.cells.get(key);
        if (!list) {
          list = [];
          this.cells.set(key, list);
        }
        list.push(item);
      }
    }
  }

  rebuild(items: readonly T[], predicate?: (item: T) => boolean) {
    this.clear();
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (!predicate || predicate(item)) {
        this.insert(item);
      }
    }
  }

  queryBox(x: number, y: number, halfW: number, halfH: number, out: T[] = []): T[] {
    out.length = 0;
    const seen = new Set<T>();
    const minCx = Math.floor((x - halfW) / this.cellSize);
    const maxCx = Math.floor((x + halfW) / this.cellSize);
    const minCy = Math.floor((y - halfH) / this.cellSize);
    const maxCy = Math.floor((y + halfH) / this.cellSize);

    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cy = minCy; cy <= maxCy; cy++) {
        const bucket = this.cells.get(`${cx},${cy}`);
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const item = bucket[i];
          if (!seen.has(item)) {
            seen.add(item);
            out.push(item);
          }
        }
      }
    }
    return out;
  }
}
