import { CustomCharacterRecord } from "../types/game";

const DB_NAME = "sparkforge-characters-db";
const DB_VERSION = 1;
const STORE_CHARACTERS = "customCharacters";
const STORE_ASSETS = "importedAssets";

export interface ImportedAssetRecord {
  id: string;
  name: string;
  assetKind: "2d-image" | "3d-model";
  format: "png" | "jpg" | "svg" | "gif" | "glb" | "gltf" | "obj";
  mimeType: string;
  dataUrl?: string;
  arrayBuffer?: ArrayBuffer;
  textContent?: string;
  createdAt: number;
}

const memoryCharacters = new Map<string, CustomCharacterRecord>();
const memoryAssets = new Map<string, ImportedAssetRecord>();
const listeners = new Set<() => void>();

export function subscribeCharacterStore(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

function notifyStoreListeners() {
  for (const cb of listeners) {
    try {
      cb();
    } catch {
      // Ignore subscriber errors
    }
  }
}

function hasIndexedDb(): boolean {
  return typeof window !== "undefined" && typeof window.indexedDB !== "undefined";
}

function openDb(): Promise<IDBDatabase | null> {
  if (!hasIndexedDb()) return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_CHARACTERS)) {
          db.createObjectStore(STORE_CHARACTERS, { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains(STORE_ASSETS)) {
          db.createObjectStore(STORE_ASSETS, { keyPath: "id" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function listCustomCharacters(): Promise<CustomCharacterRecord[]> {
  const db = await openDb();
  if (!db) {
    return Array.from(memoryCharacters.values()).sort((a, b) => b.updatedAt - a.updatedAt);
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_CHARACTERS, "readonly");
      const store = tx.objectStore(STORE_CHARACTERS);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as CustomCharacterRecord[]) || [];
        items.sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
        items.forEach((c) => memoryCharacters.set(c.id, c));
        resolve(items);
      };
      req.onerror = () => resolve(Array.from(memoryCharacters.values()));
    } catch {
      resolve(Array.from(memoryCharacters.values()));
    }
  });
}

export async function saveCustomCharacter(record: CustomCharacterRecord): Promise<CustomCharacterRecord> {
  const stamped: CustomCharacterRecord = {
    ...record,
    updatedAt: Date.now(),
    createdAt: record.createdAt || Date.now(),
  };
  memoryCharacters.set(stamped.id, stamped);
  const db = await openDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_CHARACTERS, "readwrite");
        tx.objectStore(STORE_CHARACTERS).put(stamped);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }
  notifyStoreListeners();
  return stamped;
}

export async function deleteCustomCharacter(id: string): Promise<void> {
  memoryCharacters.delete(id);
  const db = await openDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_CHARACTERS, "readwrite");
        tx.objectStore(STORE_CHARACTERS).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }
  notifyStoreListeners();
}

export async function saveImportedAsset(asset: ImportedAssetRecord): Promise<ImportedAssetRecord> {
  memoryAssets.set(asset.id, asset);
  const db = await openDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_ASSETS, "readwrite");
        tx.objectStore(STORE_ASSETS).put(asset);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }
  notifyStoreListeners();
  return asset;
}

export async function getImportedAsset(id: string): Promise<ImportedAssetRecord | null> {
  const cached = memoryAssets.get(id);
  if (cached) return cached;
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_ASSETS, "readonly");
      const req = tx.objectStore(STORE_ASSETS).get(id);
      req.onsuccess = () => {
        const found = (req.result as ImportedAssetRecord | undefined) ?? null;
        if (found) memoryAssets.set(found.id, found);
        resolve(found);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function listImportedAssets(): Promise<ImportedAssetRecord[]> {
  const db = await openDb();
  if (!db) {
    return Array.from(memoryAssets.values()).sort((a, b) => b.createdAt - a.createdAt);
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_ASSETS, "readonly");
      const req = tx.objectStore(STORE_ASSETS).getAll();
      req.onsuccess = () => {
        const items = (req.result as ImportedAssetRecord[]) || [];
        items.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
        items.forEach((a) => memoryAssets.set(a.id, a));
        resolve(items);
      };
      req.onerror = () => resolve(Array.from(memoryAssets.values()));
    } catch {
      resolve(Array.from(memoryAssets.values()));
    }
  });
}
