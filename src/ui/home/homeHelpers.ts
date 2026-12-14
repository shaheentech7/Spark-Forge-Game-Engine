import { useEffect, useRef, useState } from "react";
import { GameDimension, SparkProject } from "../../types/game";
import {
  GAME_TEMPLATES,
  createBlank2DProject,
  createBlank3DProject,
  uid,
} from "../../templates/presets";

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return reduced;
}

export function useScrollReveal<T extends HTMLElement = HTMLDivElement>(threshold = 0.02) {
  const ref = useRef<T | null>(null);
  const [revealed, setRevealed] = useState<boolean>(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || revealed) return;

    const checkPosition = () => {
      const rect = el.getBoundingClientRect();
      if (rect.top <= window.innerHeight + 120) {
        setRevealed(true);
        return true;
      }
      return false;
    };

    if (checkPosition()) return;

    let obs: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      obs = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            setRevealed(true);
            obs?.disconnect();
          }
        },
        { threshold, rootMargin: "120px 0px 120px 0px" },
      );
      obs.observe(el);
    } else {
      setRevealed(true);
    }

    const onScroll = () => {
      if (checkPosition()) {
        window.removeEventListener("scroll", onScroll);
        obs?.disconnect();
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      obs?.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [revealed, threshold]);

  return { ref, revealed };
}

export function getTemplateThumbnailSvg(
  id: string,
  title: string,
  accent: string,
  dimension: GameDimension,
): string {
  const cleanTitle = title.replace(/[<>&"']/g, "");
  const dimTag = dimension.toUpperCase();
  const secondary =
    id === "platformer"
      ? "#22d3ee"
      : id === "runner"
        ? "#ff9f1c"
        : id === "topdown"
          ? "#10b981"
          : id === "maze"
            ? "#a855f7"
            : id === "shooter"
              ? "#ff4d8d"
              : id === "puzzle"
                ? "#ec4899"
                : id === "obby3d"
                  ? "#38bdf8"
                  : "#facc15";

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 200" width="360" height="200">
    <defs>
      <linearGradient id="bg_${id}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#070b14"/>
        <stop offset="55%" stop-color="#111936"/>
        <stop offset="100%" stop-color="${accent}" stop-opacity="0.34"/>
      </linearGradient>
      <linearGradient id="plat_${id}" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="${accent}"/>
        <stop offset="100%" stop-color="${secondary}"/>
      </linearGradient>
    </defs>
    <rect width="360" height="200" fill="url(#bg_${id})"/>
    <g opacity="0.16" stroke="${secondary}" stroke-width="1">
      <line x1="0" y1="140" x2="360" y2="140"/>
      <line x1="0" y1="168" x2="360" y2="168"/>
      <line x1="60" y1="115" x2="15" y2="200"/>
      <line x1="140" y1="115" x2="120" y2="200"/>
      <line x1="220" y1="115" x2="240" y2="200"/>
      <line x1="300" y1="115" x2="345" y2="200"/>
    </g>
    <circle cx="290" cy="48" r="24" fill="${secondary}" fill-opacity="0.22"/>
    <circle cx="290" cy="48" r="14" fill="${accent}" fill-opacity="0.45"/>
    <circle cx="58" cy="42" r="2.2" fill="#fff" opacity="0.8"/>
    <circle cx="112" cy="28" r="1.8" fill="#22d3ee" opacity="0.9"/>
    <circle cx="195" cy="52" r="2.4" fill="#ff9f1c" opacity="0.85"/>
    <rect x="44" y="138" width="94" height="14" rx="5" fill="url(#plat_${id})"/>
    <rect x="164" y="108" width="84" height="14" rx="5" fill="url(#plat_${id})" opacity="0.9"/>
    <rect x="256" y="82" width="68" height="14" rx="5" fill="#10b981"/>
    ${
      dimension === "3d"
        ? `<polygon points="90,88 112,100 90,112 68,100" fill="${secondary}" opacity="0.92"/>
           <polygon points="68,100 90,112 90,134 68,122" fill="${accent}" opacity="0.85"/>
           <polygon points="112,100 90,112 90,134 112,122" fill="#0f172a" opacity="0.72"/>`
        : `<rect x="74" y="102" width="28" height="32" rx="7" fill="${secondary}"/>
           <circle cx="84" cy="114" r="3" fill="#070b14"/>
           <circle cx="94" cy="114" r="3" fill="#070b14"/>`
    }
    <circle cx="195" cy="86" r="10" fill="#facc15"/>
    <circle cx="222" cy="86" r="10" fill="#facc15" opacity="0.8"/>
    <rect x="284" y="46" width="5" height="36" rx="2" fill="#e2e8f0"/>
    <polygon points="289,46 314,55 289,64" fill="#10b981"/>
    <rect x="16" y="16" width="38" height="20" rx="5" fill="#070b14" fill-opacity="0.78" stroke="${secondary}" stroke-width="1"/>
    <text x="35" y="30" text-anchor="middle" fill="#e2e8f0" font-size="10" font-family="monospace" font-weight="bold">${dimTag}</text>
    <text x="18" y="184" fill="#ffffff" font-size="14" font-family="sans-serif" font-weight="700" opacity="0.95">${cleanTitle}</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/**
 * Pure static-safe preset generator so "Make a game from my idea" works offline and on static
 * sites without making any client-side Gemini API calls or bundling API keys.
 */
export function createPresetGameFromIdea(idea: string, dimension: GameDimension): SparkProject {
  const lower = idea.toLowerCase();
  const titleSeed = idea
    .trim()
    .replace(/[^a-zA-Z0-9\s-]/g, "")
    .split(/\s+/)
    .slice(0, 4)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
  const title = titleSeed || (dimension === "3d" ? "Forged 3D Adventure" : "Forged Arcade Quest");

  if (dimension === "3d" || lower.includes("3d") || lower.includes("parkour") || lower.includes("jungle")) {
    const base =
      lower.includes("story") || lower.includes("village") || lower.includes("quest")
        ? GAME_TEMPLATES.find((t) => t.id === "story")?.create() ?? createBlank3DProject(title)
        : GAME_TEMPLATES.find((t) => t.id === "obby3d")?.create() ?? createBlank3DProject(title);

    base.id = uid("proj");
    base.title = title;
    base.description = `Forged starter 3D world inspired by: "${idea.trim()}"`;
    if (lower.includes("jungle") || lower.includes("forest")) {
      base.scenes[0].skyColor = "#38bdf8";
      base.scenes[0].backgroundColor = "#062c22";
      base.scenes[0].objects = base.scenes[0].objects.map((o) =>
        o.kind === "platform" ? { ...o, color: "#15803d" } : o,
      );
    } else if (lower.includes("space") || lower.includes("robot")) {
      base.scenes[0].skyColor = "#0f172a";
      base.scenes[0].backgroundColor = "#040714";
      base.scenes[0].objects = base.scenes[0].objects.map((o) =>
        o.kind === "player" ? { ...o, color: "#22d3ee" } : o.kind === "coin" ? { ...o, color: "#a855f7" } : o,
      );
    }
    base.updatedAt = Date.now();
    return base;
  }

  let templateId = "platformer";
  if (lower.includes("maze") || lower.includes("ghost") || lower.includes("dungeon")) {
    templateId = "maze";
  } else if (lower.includes("space") || lower.includes("shoot") || lower.includes("laser") || lower.includes("blast")) {
    templateId = lower.includes("crystal") && !lower.includes("shoot") ? "platformer" : "shooter";
  } else if (lower.includes("run") || lower.includes("dash") || lower.includes("speed")) {
    templateId = "runner";
  } else if (lower.includes("puzzle") || lower.includes("switch")) {
    templateId = "puzzle";
  } else if (lower.includes("adventure") || lower.includes("topdown")) {
    templateId = "topdown";
  }

  const base = GAME_TEMPLATES.find((t) => t.id === templateId)?.create() ?? createBlank2DProject(title);
  base.id = uid("proj");
  base.title = title;
  base.description = `Forged starter 2D game inspired by: "${idea.trim()}"`;

  if (lower.includes("space") || lower.includes("robot") || lower.includes("crystal")) {
    base.scenes[0].backgroundColor = "#060919";
    base.scenes[0].objects = base.scenes[0].objects.map((o) => {
      if (o.kind === "player") return { ...o, name: "Astro Bot", color: "#22d3ee" };
      if (o.kind === "coin") return { ...o, name: "Energy Crystal", color: "#a855f7" };
      if (o.kind === "platform") return { ...o, color: "#1e293b" };
      return o;
    });
  } else if (lower.includes("ghost") || lower.includes("maze")) {
    base.scenes[0].backgroundColor = "#120c22";
    base.scenes[0].objects = base.scenes[0].objects.map((o) => {
      if (o.kind === "enemy") return { ...o, name: "Phantom Ghost", color: "#ff4d8d" };
      return o;
    });
  }

  base.updatedAt = Date.now();
  return base;
}

export interface CommunityShowcaseMeta {
  id: string;
  title: string;
  creator: string;
  dimension: GameDimension;
  genre: string;
  plays: number;
  likes: number;
  accent: string;
  badge?: "HOT" | "NEW";
}

export const COMMUNITY_SHOWCASE_GAMES: CommunityShowcaseMeta[] = [
  {
    id: "platformer",
    title: "Sky Hopper",
    creator: "NovaDev",
    dimension: "2d",
    genre: "Platformer",
    plays: 4820,
    likes: 940,
    accent: "#22d3ee",
    badge: "HOT",
  },
  {
    id: "obby3d",
    title: "Summit Trials",
    creator: "VoxelKira",
    dimension: "3d",
    genre: "3D Parkour",
    plays: 3615,
    likes: 785,
    accent: "#ff9f1c",
    badge: "NEW",
  },
  {
    id: "shooter",
    title: "Star Blaster",
    creator: "OrbitFox",
    dimension: "2d",
    genre: "Space Shooter",
    plays: 2940,
    likes: 612,
    accent: "#ff4d8d",
  },
  {
    id: "runner",
    title: "Neon Dash",
    creator: "PixelRift",
    dimension: "2d",
    genre: "Runner",
    plays: 2510,
    likes: 534,
    accent: "#ff9f1c",
  },
  {
    id: "story",
    title: "Lantern Hollow",
    creator: "LoreCraft",
    dimension: "3d",
    genre: "3D Adventure",
    plays: 1890,
    likes: 478,
    accent: "#a855f7",
    badge: "NEW",
  },
  {
    id: "maze",
    title: "Clockwork Maze",
    creator: "GearByte",
    dimension: "2d",
    genre: "Maze Escape",
    plays: 1640,
    likes: 392,
    accent: "#a855f7",
  },
];
