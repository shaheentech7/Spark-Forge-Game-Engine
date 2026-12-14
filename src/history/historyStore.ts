import { ProjectSnapshot, SparkProject } from "../types/game";

const HISTORY_STORAGE_KEY = "sparkforge_history_v1";
export const MAX_PROJECT_SNAPSHOTS = 30;

function readAllSnapshotsMap(): Record<string, ProjectSnapshot[]> {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, ProjectSnapshot[]>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeAllSnapshotsMap(map: Record<string, ProjectSnapshot[]>): void {
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // If localStorage quota is full, trim older snapshots across projects and retry once
    try {
      const trimmed: Record<string, ProjectSnapshot[]> = {};
      for (const [pid, snaps] of Object.entries(map)) {
        trimmed[pid] = snaps.slice(0, 10);
      }
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // ignore
    }
  }
}

export function cloneProjectSafely(project: SparkProject): SparkProject {
  return JSON.parse(JSON.stringify(project)) as SparkProject;
}

export function appendSnapshotToList(
  existing: ProjectSnapshot[],
  project: SparkProject,
  label: string,
  now = Date.now(),
  maxCount = MAX_PROJECT_SNAPSHOTS,
): ProjectSnapshot[] {
  const snapshot: ProjectSnapshot = {
    id: `snap_${now.toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    projectId: project.id,
    label: label.trim() || "Snapshot",
    createdAt: now,
    project: cloneProjectSafely(project),
  };
  return [snapshot, ...existing].slice(0, maxCount);
}

export function loadProjectSnapshots(projectId: string): ProjectSnapshot[] {
  const map = readAllSnapshotsMap();
  const list = map[projectId];
  return Array.isArray(list) ? list : [];
}

export function saveProjectSnapshot(
  project: SparkProject,
  label: string,
  now = Date.now(),
): ProjectSnapshot[] {
  const map = readAllSnapshotsMap();
  const current = Array.isArray(map[project.id]) ? map[project.id] : [];
  const next = appendSnapshotToList(current, project, label, now, MAX_PROJECT_SNAPSHOTS);
  map[project.id] = next;
  writeAllSnapshotsMap(map);
  return next;
}

export function clearProjectSnapshots(projectId: string): void {
  const map = readAllSnapshotsMap();
  delete map[projectId];
  writeAllSnapshotsMap(map);
}
