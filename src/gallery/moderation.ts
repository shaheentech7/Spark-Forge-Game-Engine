import { SparkProject } from "../types/game";

const BLOCKED_WORDS = [
  "fuck",
  "shit",
  "bitch",
  "asshole",
  "bastard",
  "dick",
  "cunt",
  "slut",
  "whore",
  "nigger",
  "faggot",
  "retard",
];

const BLOCKED_REGEX = new RegExp(`\\b(${BLOCKED_WORDS.join("|")})\\b`, "gi");

export const MAX_COMMUNITY_PROJECT_BYTES = 250_000;
export const MAX_COMMUNITY_TAGS = 8;

export function containsBlockedLanguage(text: string): boolean {
  if (!text) return false;
  BLOCKED_REGEX.lastIndex = 0;
  return BLOCKED_REGEX.test(text);
}

export function filterProfanity(text: string): string {
  if (!text) return "";
  BLOCKED_REGEX.lastIndex = 0;
  return text.replace(BLOCKED_REGEX, (match) => "*".repeat(match.length));
}

export function isSafeMediaUrl(url: string | undefined): boolean {
  if (!url) return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("https://")) return true;
  if (
    trimmed.startsWith("data:image/png;base64,") ||
    trimmed.startsWith("data:image/jpeg;base64,") ||
    trimmed.startsWith("data:image/webp;base64,") ||
    trimmed.startsWith("data:image/svg+xml")
  ) {
    return true;
  }
  return false;
}

export function sanitizeTags(rawTags: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of rawTags) {
    const clean = raw
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\- ]+/g, "")
      .replace(/\s+/g, "-")
      .slice(0, 24);
    if (clean.length >= 2 && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
      if (out.length >= MAX_COMMUNITY_TAGS) break;
    }
  }
  return out;
}

export function generateProjectThumbnailSvg(project: SparkProject): string {
  const scene = project.scenes[0];
  const bg = scene?.skyColor || scene?.backgroundColor || "#0f172a";
  const accent = project.dimension === "3d" ? "#a855f7" : "#22d3ee";
  const rects = (scene?.objects ?? [])
    .slice(0, 18)
    .map((o) => {
      const is3D = project.dimension === "3d";
      const cx = is3D ? Math.round(o.x * 10 + 160) : Math.round(o.x * 0.4);
      const cy = is3D ? Math.round(o.z * 7 + 90) : Math.round(o.y * 0.36);
      const w = Math.max(8, Math.round(is3D ? o.width * 9 : o.width * 0.36));
      const h = Math.max(8, Math.round(is3D ? o.depth * 9 : o.height * 0.36));
      const fill = /^#[0-9a-fA-F]{3,8}$/.test(o.color) ? o.color : accent;
      return `<rect x="${cx - Math.round(w / 2)}" y="${cy - Math.round(h / 2)}" width="${w}" height="${h}" rx="2" fill="${fill}" opacity="0.9"/>`;
    })
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><rect width="320" height="180" fill="${bg}"/>${rects}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function validateAndPackCommunityProject(
  project: SparkProject,
  meta: {
    title: string;
    description: string;
    tags: string[];
    genre: string;
    thumbnail?: string;
  },
):
  | {
      ok: true;
      title: string;
      description: string;
      tags: string[];
      genre: string;
      thumbnail: string;
      projectJson: string;
      byteSize: number;
    }
  | { ok: false; error: string } {
  const title = filterProfanity(meta.title.trim()).slice(0, 100);
  if (title.length < 2) {
    return { ok: false, error: "Title must be at least 2 characters." };
  }
  const description = filterProfanity(meta.description.trim()).slice(0, 500);
  const tags = sanitizeTags(meta.tags);
  const genre = (meta.genre.trim() || project.mode2d || "arcade").slice(0, 32);

  if (!isSafeMediaUrl(meta.thumbnail)) {
    return { ok: false, error: "Thumbnail must be a valid HTTPS or image data URI." };
  }
  const thumbnail = (meta.thumbnail && meta.thumbnail.length <= 60_000
    ? meta.thumbnail
    : generateProjectThumbnailSvg(project)
  ).slice(0, 62_000);

  // Strip undefined fields & cap scenes cleanly to ensure compact JSON
  const compact: SparkProject = JSON.parse(
    JSON.stringify({
      ...project,
      title,
      description,
    }),
  ) as SparkProject;

  let projectJson = JSON.stringify(compact);
  if (new Blob([projectJson]).size > MAX_COMMUNITY_PROJECT_BYTES) {
    // Strip embedded large costume SVG payloads if needed to meet 250KB budget
    const stripped: SparkProject = {
      ...compact,
      scenes: compact.scenes.map((sc) => ({
        ...sc,
        objects: sc.objects.map((o) =>
          o.costumes && o.costumes.length > 2
            ? { ...o, costumes: o.costumes.slice(0, 2) }
            : o,
        ),
      })),
    };
    projectJson = JSON.stringify(stripped);
  }

  const byteSize = new Blob([projectJson]).size;
  if (byteSize > MAX_COMMUNITY_PROJECT_BYTES) {
    return {
      ok: false,
      error: `Project exceeds 250 KB share limit (${Math.round(byteSize / 1024)} KB). Remove extra scenes or custom sprites before publishing.`,
    };
  }

  return {
    ok: true,
    title,
    description,
    tags,
    genre,
    thumbnail,
    projectJson,
    byteSize,
  };
}

export class CooldownTracker {
  private lastActionByKey = new Map<string, number>();

  canRun(key: string, cooldownMs: number, now = Date.now()): { ok: boolean; remainingMs: number } {
    const prev = this.lastActionByKey.get(key);
    if (prev !== undefined) {
      const elapsed = now - prev;
      if (elapsed < cooldownMs) {
        return { ok: false, remainingMs: cooldownMs - elapsed };
      }
    }
    this.lastActionByKey.set(key, now);
    return { ok: true, remainingMs: 0 };
  }
}
