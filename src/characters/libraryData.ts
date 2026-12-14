import {
  BehaviorType,
  Character3DConfig,
  CharacterCategory,
  CharacterCostume,
  CustomCharacterRecord,
  GameDimension,
  ObjectKind,
  SceneObject,
} from "../types/game";
import { uid } from "../templates/presets";

export interface CharacterPreset {
  id: string;
  name: string;
  category: CharacterCategory;
  description: string;
  kind: ObjectKind;
  behavior: BehaviorType;
  color: string;
  accentColor: string;
  costumes: CharacterCostume[];
  character3D: Character3DConfig;
}

export const CHARACTER_CATEGORIES: Array<{ id: CharacterCategory; label: string }> = [
  { id: "heroes", label: "Heroes" },
  { id: "enemies", label: "Enemies" },
  { id: "npcs", label: "NPCs" },
  { id: "animals", label: "Animals" },
  { id: "robots", label: "Robots" },
  { id: "fantasy", label: "Fantasy" },
  { id: "vehicles", label: "Vehicles" },
];

function svgWrap(inner: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">${inner}</svg>`;
}

interface SvgSpec {
  kind: "humanoid" | "slime" | "animal" | "bird" | "robot" | "fantasy" | "ghost" | "vehicle" | "mech";
  primary: string;
  secondary: string;
  eyeColor?: string;
  accessory?: "visor" | "cape" | "crown" | "wizard" | "horns" | "ears" | "wings" | "wheels" | "propeller" | "antenna" | "shield" | "mask" | "halo" | "fins" | "flame";
  action?: boolean;
}

function buildOriginalCharacterSvg(spec: SvgSpec): string {
  const p = spec.primary;
  const s = spec.secondary;
  const eye = spec.eyeColor || "#f8fafc";
  const act = spec.action ? -4 : 0;

  if (spec.kind === "vehicle") {
    const flame = spec.accessory === "flame" || spec.action
      ? `<polygon points="10,72 24,64 24,80" fill="#f97316"/><polygon points="14,72 22,67 22,77" fill="#fde047"/>`
      : "";
    if (spec.accessory === "propeller") {
      return svgWrap(`
        <ellipse cx="60" cy="66" rx="38" ry="18" fill="${p}" stroke="#0f172a" stroke-width="3"/>
        <ellipse cx="60" cy="54" rx="22" ry="12" fill="${s}" opacity="0.9" stroke="#0f172a" stroke-width="2.5"/>
        <rect x="44" y="22" width="32" height="5" rx="2.5" fill="#cbd5e1" stroke="#0f172a" stroke-width="2"/>
        <rect x="58" y="27" width="4" height="15" fill="#64748b"/>
        <path d="M26 84 L94 84" stroke="#94a3b8" stroke-width="4" stroke-linecap="round"/>
        <circle cx="48" cy="66" r="4" fill="${eye}"/>
        <circle cx="72" cy="66" r="4" fill="${eye}"/>
      `);
    }
    if (spec.accessory === "fins") {
      return svgWrap(`
        ${flame}
        <polygon points="48,22 72,22 86,58 34,58" fill="${s}" stroke="#0f172a" stroke-width="2.5"/>
        <ellipse cx="60" cy="68" rx="40" ry="20" fill="${p}" stroke="#0f172a" stroke-width="3"/>
        <circle cx="60" cy="66" r="11" fill="#e0f2fe" stroke="#0f172a" stroke-width="2.5"/>
        <polygon points="18,62 32,70 18,78" fill="${s}" stroke="#0f172a" stroke-width="2"/>
        <circle cx="42" cy="68" r="3" fill="${eye}"/>
      `);
    }
    return svgWrap(`
      ${flame}
      <rect x="20" y="54" width="80" height="30" rx="10" fill="${p}" stroke="#0f172a" stroke-width="3"/>
      <path d="M34 54 L45 34 L76 34 L88 54 Z" fill="${s}" stroke="#0f172a" stroke-width="3"/>
      <rect x="46" y="38" width="28" height="13" rx="3" fill="#bae6fd" stroke="#0f172a" stroke-width="2"/>
      <circle cx="38" cy="86" r="11" fill="#1e293b" stroke="#0f172a" stroke-width="3"/>
      <circle cx="38" cy="86" r="4" fill="#cbd5e1"/>
      <circle cx="82" cy="86" r="11" fill="#1e293b" stroke="#0f172a" stroke-width="3"/>
      <circle cx="82" cy="86" r="4" fill="#cbd5e1"/>
      <circle cx="94" cy="66" r="4" fill="#fde047"/>
    `);
  }

  if (spec.kind === "slime") {
    const wobble = spec.action ? "scale(1.06 0.92)" : "scale(1 1)";
    const horns = spec.accessory === "horns"
      ? `<polygon points="34,42 26,20 46,35" fill="${s}" stroke="#0f172a" stroke-width="2.5"/><polygon points="86,42 94,20 74,35" fill="${s}" stroke="#0f172a" stroke-width="2.5"/>`
      : "";
    return svgWrap(`
      <g transform="translate(60 72) ${wobble} translate(-60 -72)">
        ${horns}
        <path d="M22 86 C20 50, 38 30, 60 30 C82 30, 100 50, 98 86 C98 96, 22 96, 22 86 Z" fill="${p}" stroke="#0f172a" stroke-width="3"/>
        <ellipse cx="46" cy="46" rx="10" ry="5" fill="#ffffff" opacity="0.35"/>
        <circle cx="46" cy="64" r="6" fill="#0f172a"/>
        <circle cx="74" cy="64" r="6" fill="#0f172a"/>
        <circle cx="44" cy="62" r="2.2" fill="${eye}"/>
        <circle cx="72" cy="62" r="2.2" fill="${eye}"/>
        <path d="${spec.action ? "M50 76 Q60 85 70 76" : "M52 77 Q60 81 68 77"}" fill="none" stroke="#0f172a" stroke-width="3" stroke-linecap="round"/>
      </g>
    `);
  }

  if (spec.kind === "ghost") {
    return svgWrap(`
      <g transform="translate(0 ${act})">
        ${spec.accessory === "crown" ? `<polygon points="40,26 46,12 60,22 74,12 80,26" fill="#facc15" stroke="#0f172a" stroke-width="2.5"/>` : ""}
        <path d="M28 92 L28 52 C28 30, 92 30, 92 52 L92 92 L80 82 L68 92 L60 82 L52 92 L40 82 Z" fill="${p}" stroke="#0f172a" stroke-width="3"/>
        <circle cx="48" cy="56" r="6" fill="#0f172a"/>
        <circle cx="72" cy="56" r="6" fill="#0f172a"/>
        <circle cx="46" cy="54" r="2.5" fill="${s}"/>
        <circle cx="70" cy="54" r="2.5" fill="${s}"/>
        <ellipse cx="60" cy="70" rx="${spec.action ? 7 : 5}" ry="${spec.action ? 9 : 6}" fill="#0f172a"/>
      </g>
    `);
  }

  if (spec.kind === "animal" || spec.kind === "bird") {
    const wings = spec.kind === "bird" || spec.accessory === "wings"
      ? `<ellipse cx="24" cy="${66 + act}" rx="12" ry="8" fill="${s}" stroke="#0f172a" stroke-width="2.5"/><ellipse cx="96" cy="${66 + act}" rx="12" ry="8" fill="${s}" stroke="#0f172a" stroke-width="2.5"/>`
      : "";
    const ears = spec.kind === "animal"
      ? `<polygon points="34,36 28,14 48,28" fill="${p}" stroke="#0f172a" stroke-width="3"/><polygon points="86,36 92,14 72,28" fill="${p}" stroke="#0f172a" stroke-width="3"/>`
      : `<polygon points="54,54 66,54 60,64" fill="#f59e0b" stroke="#0f172a" stroke-width="2"/>`;
    return svgWrap(`
      <g transform="translate(0 ${act})">
        ${wings}
        ${ears}
        <ellipse cx="60" cy="74" rx="26" ry="22" fill="${p}" stroke="#0f172a" stroke-width="3"/>
        <ellipse cx="60" cy="78" rx="14" ry="13" fill="${s}" opacity="0.85"/>
        <circle cx="60" cy="46" r="22" fill="${p}" stroke="#0f172a" stroke-width="3"/>
        <circle cx="51" cy="43" r="4.5" fill="#0f172a"/>
        <circle cx="69" cy="43" r="4.5" fill="#0f172a"/>
        <circle cx="50" cy="41.5" r="1.8" fill="${eye}"/>
        <circle cx="68" cy="41.5" r="1.8" fill="${eye}"/>
        <ellipse cx="60" cy="52" rx="4" ry="2.8" fill="#0f172a"/>
        <rect x="42" y="92" width="12" height="10" rx="4" fill="${s}" stroke="#0f172a" stroke-width="2.5"/>
        <rect x="66" y="92" width="12" height="10" rx="4" fill="${s}" stroke="#0f172a" stroke-width="2.5"/>
      </g>
    `);
  }

  if (spec.kind === "robot" || spec.kind === "mech") {
    const antenna = `<line x1="60" y1="22" x2="60" y2="10" stroke="#94a3b8" stroke-width="3"/><circle cx="60" cy="9" r="4.5" fill="${spec.action ? "#fde047" : s}" stroke="#0f172a" stroke-width="2"/>`;
    const bodyWidth = spec.kind === "mech" ? 48 : 38;
    const bx = 60 - bodyWidth / 2;
    return svgWrap(`
      <g transform="translate(0 ${act})">
        ${antenna}
        <rect x="${bx}" y="54" width="${bodyWidth}" height="34" rx="7" fill="${p}" stroke="#0f172a" stroke-width="3"/>
        <rect x="46" y="62" width="28" height="14" rx="3" fill="${s}" stroke="#0f172a" stroke-width="2"/>
        <rect x="38" y="22" width="44" height="30" rx="7" fill="${p}" stroke="#0f172a" stroke-width="3"/>
        <rect x="43" y="30" width="34" height="12" rx="4" fill="#0f172a"/>
        <circle cx="52" cy="36" r="3.5" fill="${eye}"/>
        <circle cx="68" cy="36" r="3.5" fill="${eye}"/>
        <rect x="${bx - 11}" y="58" width="10" height="24" rx="4" fill="${s}" stroke="#0f172a" stroke-width="2.5"/>
        <rect x="${bx + bodyWidth + 1}" y="58" width="10" height="24" rx="4" fill="${s}" stroke="#0f172a" stroke-width="2.5"/>
        <rect x="44" y="88" width="12" height="14" rx="3" fill="#334155" stroke="#0f172a" stroke-width="2.5"/>
        <rect x="64" y="88" width="12" height="14" rx="3" fill="#334155" stroke="#0f172a" stroke-width="2.5"/>
      </g>
    `);
  }

  // Humanoid & Fantasy character SVG
  const cape = spec.accessory === "cape" || spec.kind === "fantasy"
    ? `<polygon points="36,56 84,56 92,98 28,98" fill="${s}" opacity="0.9" stroke="#0f172a" stroke-width="2.5"/>`
    : "";
  const hat = spec.accessory === "wizard"
    ? `<polygon points="34,30 60,4 86,30" fill="${s}" stroke="#0f172a" stroke-width="2.5"/><ellipse cx="60" cy="30" rx="28" ry="5" fill="${s}" stroke="#0f172a" stroke-width="2"/>`
    : spec.accessory === "crown"
      ? `<polygon points="40,24 46,10 60,19 74,10 80,24" fill="#facc15" stroke="#0f172a" stroke-width="2.5"/>`
      : spec.accessory === "horns"
        ? `<polygon points="38,26 28,8 48,20" fill="${s}" stroke="#0f172a" stroke-width="2"/><polygon points="82,26 92,8 72,20" fill="${s}" stroke="#0f172a" stroke-width="2"/>`
        : spec.accessory === "halo"
          ? `<ellipse cx="60" cy="12" rx="18" ry="5" fill="none" stroke="#fde047" stroke-width="3.5"/>`
          : "";
  const visor = spec.accessory === "visor"
    ? `<rect x="43" y="31" width="34" height="11" rx="4" fill="#0f172a"/><circle cx="52" cy="36.5" r="2.8" fill="${eye}"/><circle cx="68" cy="36.5" r="2.8" fill="${eye}"/>`
    : `<circle cx="52" cy="36" r="3.5" fill="#0f172a"/><circle cx="68" cy="36" r="3.5" fill="#0f172a"/><circle cx="51" cy="34.8" r="1.4" fill="#ffffff"/><circle cx="67" cy="34.8" r="1.4" fill="#ffffff"/><path d="M54 44 Q60 48 66 44" fill="none" stroke="#0f172a" stroke-width="2.2" stroke-linecap="round"/>`;
  const shield = spec.accessory === "shield"
    ? `<path d="M84 56 L102 56 L102 74 C102 82, 93 88, 93 88 C93 88, 84 82, 84 74 Z" fill="#cbd5e1" stroke="#0f172a" stroke-width="2.5"/>`
    : "";

  return svgWrap(`
    <g transform="translate(0 ${act})">
      ${cape}
      <rect x="42" y="54" width="36" height="34" rx="9" fill="${p}" stroke="#0f172a" stroke-width="3"/>
      <rect x="48" y="60" width="24" height="12" rx="4" fill="${s}" opacity="0.9"/>
      <rect x="30" y="56" width="11" height="24" rx="5" fill="${p}" stroke="#0f172a" stroke-width="2.5"/>
      <rect x="79" y="${spec.action ? 46 : 56}" width="11" height="24" rx="5" fill="${p}" stroke="#0f172a" stroke-width="2.5"/>
      <rect x="44" y="86" width="12" height="16" rx="4" fill="#1e293b" stroke="#0f172a" stroke-width="2.5"/>
      <rect x="64" y="86" width="12" height="16" rx="4" fill="#1e293b" stroke="#0f172a" stroke-width="2.5"/>
      <rect x="40" y="20" width="40" height="34" rx="12" fill="${p}" stroke="#0f172a" stroke-width="3"/>
      ${visor}
      ${hat}
      ${shield}
    </g>
  `);
}

function makeCostumes(spec: SvgSpec): CharacterCostume[] {
  return [
    {
      id: "costume1",
      name: "costume1",
      kind: "svg",
      svgMarkup: buildOriginalCharacterSvg({ ...spec, action: false }),
    },
    {
      id: "costume2",
      name: "costume2",
      kind: "svg",
      svgMarkup: buildOriginalCharacterSvg({ ...spec, action: true }),
    },
  ];
}

export const CHARACTER_LIBRARY: CharacterPreset[] = [
  // HEROES (5)
  {
    id: "hero_nova_ranger",
    name: "Nova Ranger",
    category: "heroes",
    description: "Agile starlight explorer",
    kind: "player",
    behavior: "player",
    color: "#38bdf8",
    accentColor: "#f59e0b",
    costumes: makeCostumes({ kind: "humanoid", primary: "#38bdf8", secondary: "#f59e0b", accessory: "visor" }),
    character3D: { archetype: "humanoid", bodyColor: "#38bdf8", accentColor: "#f59e0b", headShape: "cube", size: 1, hat: "helmet", glasses: "visor", cape: true, capeColor: "#f59e0b" },
  },
  {
    id: "hero_aegis_knight",
    name: "Aegis Knight",
    category: "heroes",
    description: "Armored shield defender",
    kind: "player",
    behavior: "player",
    color: "#60a5fa",
    accentColor: "#eab308",
    costumes: makeCostumes({ kind: "humanoid", primary: "#60a5fa", secondary: "#eab308", accessory: "shield" }),
    character3D: { archetype: "humanoid", bodyColor: "#60a5fa", accentColor: "#eab308", headShape: "cube", size: 1.05, hat: "helmet", glasses: "none", cape: true, capeColor: "#dc2626" },
  },
  {
    id: "hero_shadow_ninja",
    name: "Shadow Strider",
    category: "heroes",
    description: "Swift rooftop acrobat",
    kind: "player",
    behavior: "player",
    color: "#475569",
    accentColor: "#f43f5e",
    costumes: makeCostumes({ kind: "humanoid", primary: "#475569", secondary: "#f43f5e", accessory: "visor", eyeColor: "#38bdf8" }),
    character3D: { archetype: "humanoid", bodyColor: "#475569", accentColor: "#f43f5e", headShape: "sphere", size: 0.95, hat: "none", glasses: "visor", cape: true, capeColor: "#f43f5e" },
  },
  {
    id: "hero_solar_scout",
    name: "Solar Scout",
    category: "heroes",
    description: "Jet-pack adventure pilot",
    kind: "player",
    behavior: "player",
    color: "#f97316",
    accentColor: "#fde047",
    costumes: makeCostumes({ kind: "humanoid", primary: "#f97316", secondary: "#fde047", accessory: "cape" }),
    character3D: { archetype: "humanoid", bodyColor: "#f97316", accentColor: "#fde047", headShape: "capsule", size: 1, hat: "cap", glasses: "shades", cape: false },
  },
  {
    id: "hero_frost_paladin",
    name: "Frost Paladin",
    category: "heroes",
    description: "Radiant glacier champion",
    kind: "player",
    behavior: "player",
    color: "#22d3ee",
    accentColor: "#e2e8f0",
    costumes: makeCostumes({ kind: "humanoid", primary: "#22d3ee", secondary: "#e2e8f0", accessory: "crown" }),
    character3D: { archetype: "humanoid", bodyColor: "#22d3ee", accentColor: "#e2e8f0", headShape: "cube", size: 1.08, hat: "crown", glasses: "none", cape: true, capeColor: "#0284c7" },
  },

  // ENEMIES (5)
  {
    id: "enemy_crimson_slime",
    name: "Crimson Slime",
    category: "enemies",
    description: "Bouncy patrolling ooze",
    kind: "enemy",
    behavior: "enemy_patrol",
    color: "#ef4444",
    accentColor: "#fca5a5",
    costumes: makeCostumes({ kind: "slime", primary: "#ef4444", secondary: "#fca5a5" }),
    character3D: { archetype: "slime", bodyColor: "#ef4444", accentColor: "#fca5a5", headShape: "sphere", size: 1, hat: "none", glasses: "none", cape: false },
  },
  {
    id: "enemy_thorn_imp",
    name: "Thorn Imp",
    category: "enemies",
    description: "Horned cave ambushers",
    kind: "enemy",
    behavior: "enemy_chase",
    color: "#be123c",
    accentColor: "#fbbf24",
    costumes: makeCostumes({ kind: "slime", primary: "#be123c", secondary: "#fbbf24", accessory: "horns", eyeColor: "#fde047" }),
    character3D: { archetype: "humanoid", bodyColor: "#be123c", accentColor: "#fbbf24", headShape: "horned", size: 0.92, hat: "none", glasses: "none", cape: false },
  },
  {
    id: "enemy_gloom_phantom",
    name: "Gloom Phantom",
    category: "enemies",
    description: "Drifting spectral chaser",
    kind: "enemy",
    behavior: "enemy_chase",
    color: "#7c3aed",
    accentColor: "#c4b5fd",
    costumes: makeCostumes({ kind: "ghost", primary: "#7c3aed", secondary: "#c4b5fd" }),
    character3D: { archetype: "ghost", bodyColor: "#7c3aed", accentColor: "#c4b5fd", headShape: "sphere", size: 1, hat: "none", glasses: "none", cape: false },
  },
  {
    id: "enemy_void_raider",
    name: "Void Raider",
    category: "enemies",
    description: "Armored patrolling guard",
    kind: "enemy",
    behavior: "enemy_patrol",
    color: "#991b1b",
    accentColor: "#f97316",
    costumes: makeCostumes({ kind: "humanoid", primary: "#991b1b", secondary: "#f97316", accessory: "visor", eyeColor: "#fde047" }),
    character3D: { archetype: "humanoid", bodyColor: "#991b1b", accentColor: "#f97316", headShape: "horned", size: 1.05, hat: "helmet", glasses: "visor", cape: true, capeColor: "#450a0a" },
  },
  {
    id: "enemy_toxic_blob",
    name: "Toxic Hopper",
    category: "enemies",
    description: "Neon acid slime menace",
    kind: "enemy",
    behavior: "enemy_patrol",
    color: "#84cc16",
    accentColor: "#bef264",
    costumes: makeCostumes({ kind: "slime", primary: "#84cc16", secondary: "#bef264", eyeColor: "#fef08a" }),
    character3D: { archetype: "slime", bodyColor: "#84cc16", accentColor: "#bef264", headShape: "sphere", size: 1.1, hat: "none", glasses: "none", cape: false },
  },

  // NPCS (5)
  {
    id: "npc_village_elder",
    name: "Village Sage",
    category: "npcs",
    description: "Friendly quest mentor",
    kind: "prop",
    behavior: "none",
    color: "#14b8a6",
    accentColor: "#fef3c7",
    costumes: makeCostumes({ kind: "humanoid", primary: "#14b8a6", secondary: "#fef3c7", accessory: "cape" }),
    character3D: { archetype: "humanoid", bodyColor: "#14b8a6", accentColor: "#fef3c7", headShape: "sphere", size: 1, hat: "wizard", glasses: "round", cape: true, capeColor: "#0f766e" },
  },
  {
    id: "npc_merchant",
    name: "Bazaar Trader",
    category: "npcs",
    description: "Traveler with rare goods",
    kind: "prop",
    behavior: "none",
    color: "#d97706",
    accentColor: "#fde68a",
    costumes: makeCostumes({ kind: "humanoid", primary: "#d97706", secondary: "#fde68a", accessory: "crown" }),
    character3D: { archetype: "humanoid", bodyColor: "#d97706", accentColor: "#fde68a", headShape: "capsule", size: 1, hat: "cap", glasses: "round", cape: false },
  },
  {
    id: "npc_camp_chef",
    name: "Campfire Chef",
    category: "npcs",
    description: "Hearty stew maker",
    kind: "prop",
    behavior: "none",
    color: "#fb7185",
    accentColor: "#ffffff",
    costumes: makeCostumes({ kind: "humanoid", primary: "#fb7185", secondary: "#ffffff" }),
    character3D: { archetype: "humanoid", bodyColor: "#fb7185", accentColor: "#ffffff", headShape: "sphere", size: 1.04, hat: "cap", glasses: "none", cape: false },
  },
  {
    id: "npc_archivist",
    name: "Star Archivist",
    category: "npcs",
    description: "Keeper of ancient maps",
    kind: "prop",
    behavior: "none",
    color: "#6366f1",
    accentColor: "#c7d2fe",
    costumes: makeCostumes({ kind: "humanoid", primary: "#6366f1", secondary: "#c7d2fe", accessory: "halo" }),
    character3D: { archetype: "humanoid", bodyColor: "#6366f1", accentColor: "#c7d2fe", headShape: "capsule", size: 0.98, hat: "none", glasses: "round", cape: true, capeColor: "#4338ca" },
  },
  {
    id: "npc_royal_monarch",
    name: "Crown Regent",
    category: "npcs",
    description: "Ruler of the citadel",
    kind: "prop",
    behavior: "none",
    color: "#9333ea",
    accentColor: "#facc15",
    costumes: makeCostumes({ kind: "humanoid", primary: "#9333ea", secondary: "#facc15", accessory: "crown" }),
    character3D: { archetype: "humanoid", bodyColor: "#9333ea", accentColor: "#facc15", headShape: "cube", size: 1.06, hat: "crown", glasses: "none", cape: true, capeColor: "#7e22ce" },
  },

  // ANIMALS (5)
  {
    id: "animal_ember_fox",
    name: "Ember Fox",
    category: "animals",
    description: "Quick woodland companion",
    kind: "prop",
    behavior: "none",
    color: "#ea580c",
    accentColor: "#fef3c7",
    costumes: makeCostumes({ kind: "animal", primary: "#ea580c", secondary: "#fef3c7" }),
    character3D: { archetype: "quadruped", bodyColor: "#ea580c", accentColor: "#fef3c7", headShape: "cube", size: 0.9, hat: "none", glasses: "none", cape: false },
  },
  {
    id: "animal_moss_frog",
    name: "Moss Hopper",
    category: "animals",
    description: "Springy pond amphibian",
    kind: "prop",
    behavior: "none",
    color: "#22c55e",
    accentColor: "#bbf7d0",
    costumes: makeCostumes({ kind: "animal", primary: "#22c55e", secondary: "#bbf7d0" }),
    character3D: { archetype: "quadruped", bodyColor: "#22c55e", accentColor: "#bbf7d0", headShape: "sphere", size: 0.85, hat: "none", glasses: "none", cape: false },
  },
  {
    id: "animal_sky_owl",
    name: "Sky Owl",
    category: "animals",
    description: "Watchful winged guide",
    kind: "prop",
    behavior: "none",
    color: "#a16207",
    accentColor: "#fde68a",
    costumes: makeCostumes({ kind: "bird", primary: "#a16207", secondary: "#fde68a" }),
    character3D: { archetype: "bird", bodyColor: "#a16207", accentColor: "#fde68a", headShape: "sphere", size: 0.85, hat: "none", glasses: "round", cape: false },
  },
  {
    id: "animal_timber_wolf",
    name: "Timber Wolf",
    category: "animals",
    description: "Loyal pack runner",
    kind: "enemy",
    behavior: "enemy_chase",
    color: "#64748b",
    accentColor: "#e2e8f0",
    costumes: makeCostumes({ kind: "animal", primary: "#64748b", secondary: "#e2e8f0", eyeColor: "#fde047" }),
    character3D: { archetype: "quadruped", bodyColor: "#64748b", accentColor: "#e2e8f0", headShape: "cube", size: 1.05, hat: "none", glasses: "none", cape: false },
  },
  {
    id: "animal_snow_penguin",
    name: "Glacier Penguin",
    category: "animals",
    description: "Cheerful ice slider",
    kind: "prop",
    behavior: "none",
    color: "#1e293b",
    accentColor: "#f8fafc",
    costumes: makeCostumes({ kind: "bird", primary: "#1e293b", secondary: "#f8fafc" }),
    character3D: { archetype: "bird", bodyColor: "#1e293b", accentColor: "#f8fafc", headShape: "capsule", size: 0.9, hat: "cap", glasses: "none", cape: false },
  },

  // ROBOTS (5)
  {
    id: "robot_spark_bot",
    name: "Spark Drone",
    category: "robots",
    description: "Helpful workshop droid",
    kind: "prop",
    behavior: "none",
    color: "#0ea5e9",
    accentColor: "#38bdf8",
    costumes: makeCostumes({ kind: "robot", primary: "#0ea5e9", secondary: "#bae6fd", eyeColor: "#38bdf8" }),
    character3D: { archetype: "robot", bodyColor: "#0ea5e9", accentColor: "#bae6fd", headShape: "robot", size: 0.95, hat: "none", glasses: "visor", cape: false },
  },
  {
    id: "robot_titan_mech",
    name: "Titan Mech",
    category: "robots",
    description: "Heavy armored walker",
    kind: "enemy",
    behavior: "enemy_patrol",
    color: "#f59e0b",
    accentColor: "#475569",
    costumes: makeCostumes({ kind: "mech", primary: "#f59e0b", secondary: "#475569", eyeColor: "#ef4444" }),
    character3D: { archetype: "mech", bodyColor: "#f59e0b", accentColor: "#475569", headShape: "robot", size: 1.25, hat: "none", glasses: "visor", cape: false },
  },
  {
    id: "robot_volt_sentry",
    name: "Volt Sentry",
    category: "robots",
    description: "Laser patrol unit",
    kind: "shooter",
    behavior: "shooter",
    color: "#6366f1",
    accentColor: "#f43f5e",
    costumes: makeCostumes({ kind: "robot", primary: "#6366f1", secondary: "#f43f5e", eyeColor: "#fb7185" }),
    character3D: { archetype: "robot", bodyColor: "#6366f1", accentColor: "#f43f5e", headShape: "robot", size: 1, hat: "helmet", glasses: "visor", cape: false },
  },
  {
    id: "robot_cargo_unit",
    name: "Cargo Hauler",
    category: "robots",
    description: "Sturdy industrial bot",
    kind: "mover",
    behavior: "mover",
    color: "#eab308",
    accentColor: "#1e293b",
    costumes: makeCostumes({ kind: "mech", primary: "#eab308", secondary: "#1e293b", eyeColor: "#22d3ee" }),
    character3D: { archetype: "mech", bodyColor: "#eab308", accentColor: "#1e293b", headShape: "cube", size: 1.1, hat: "none", glasses: "visor", cape: false },
  },
  {
    id: "robot_byte_buddy",
    name: "Byte Buddy",
    category: "robots",
    description: "Compact pocket assistant",
    kind: "player",
    behavior: "player",
    color: "#10b981",
    accentColor: "#d1fae5",
    costumes: makeCostumes({ kind: "robot", primary: "#10b981", secondary: "#d1fae5", eyeColor: "#fde047" }),
    character3D: { archetype: "robot", bodyColor: "#10b981", accentColor: "#d1fae5", headShape: "robot", size: 0.9, hat: "none", glasses: "round", cape: false },
  },

  // FANTASY (5)
  {
    id: "fantasy_arcane_mage",
    name: "Arcane Mage",
    category: "fantasy",
    description: "Star-hatted spellcaster",
    kind: "player",
    behavior: "player",
    color: "#6d28d9",
    accentColor: "#f59e0b",
    costumes: makeCostumes({ kind: "humanoid", primary: "#6d28d9", secondary: "#f59e0b", accessory: "wizard" }),
    character3D: { archetype: "humanoid", bodyColor: "#6d28d9", accentColor: "#f59e0b", headShape: "sphere", size: 1, hat: "wizard", glasses: "none", cape: true, capeColor: "#4c1d95" },
  },
  {
    id: "fantasy_cinder_drake",
    name: "Cinder Drake",
    category: "fantasy",
    description: "Winged ember dragon",
    kind: "enemy",
    behavior: "enemy_chase",
    color: "#dc2626",
    accentColor: "#f59e0b",
    costumes: makeCostumes({ kind: "animal", primary: "#dc2626", secondary: "#f59e0b", accessory: "wings", eyeColor: "#fde047" }),
    character3D: { archetype: "dragon", bodyColor: "#dc2626", accentColor: "#f59e0b", headShape: "horned", size: 1.15, hat: "none", glasses: "none", cape: false },
  },
  {
    id: "fantasy_grove_elf",
    name: "Grove Ranger",
    category: "fantasy",
    description: "Forest pathfinder",
    kind: "player",
    behavior: "player",
    color: "#16a34a",
    accentColor: "#fde047",
    costumes: makeCostumes({ kind: "humanoid", primary: "#16a34a", secondary: "#854d0e", accessory: "cape" }),
    character3D: { archetype: "humanoid", bodyColor: "#16a34a", accentColor: "#854d0e", headShape: "capsule", size: 0.96, hat: "cap", glasses: "none", cape: true, capeColor: "#15803d" },
  },
  {
    id: "fantasy_stone_golem",
    name: "Rune Golem",
    category: "fantasy",
    description: "Ancient mossy guardian",
    kind: "enemy",
    behavior: "enemy_patrol",
    color: "#57534e",
    accentColor: "#38bdf8",
    costumes: makeCostumes({ kind: "mech", primary: "#57534e", secondary: "#38bdf8", eyeColor: "#38bdf8" }),
    character3D: { archetype: "mech", bodyColor: "#57534e", accentColor: "#38bdf8", headShape: "cube", size: 1.3, hat: "none", glasses: "none", cape: false },
  },
  {
    id: "fantasy_luma_sprite",
    name: "Luma Sprite",
    category: "fantasy",
    description: "Glowing lantern spirit",
    kind: "prop",
    behavior: "none",
    color: "#ec4899",
    accentColor: "#fbcfe8",
    costumes: makeCostumes({ kind: "ghost", primary: "#ec4899", secondary: "#fef08a" }),
    character3D: { archetype: "ghost", bodyColor: "#ec4899", accentColor: "#fef08a", headShape: "sphere", size: 0.85, hat: "crown", glasses: "none", cape: false },
  },

  // VEHICLES (5)
  {
    id: "vehicle_turbo_racer",
    name: "Turbo Racer",
    category: "vehicles",
    description: "High-speed track coupe",
    kind: "player",
    behavior: "player",
    color: "#ef4444",
    accentColor: "#f8fafc",
    costumes: makeCostumes({ kind: "vehicle", primary: "#ef4444", secondary: "#f8fafc", accessory: "flame" }),
    character3D: { archetype: "vehicle", bodyColor: "#ef4444", accentColor: "#f8fafc", headShape: "cube", size: 1, hat: "none", glasses: "none", cape: false },
  },
  {
    id: "vehicle_lunar_rover",
    name: "Lunar Rover",
    category: "vehicles",
    description: "All-terrain expedition rig",
    kind: "player",
    behavior: "player",
    color: "#f59e0b",
    accentColor: "#334155",
    costumes: makeCostumes({ kind: "vehicle", primary: "#f59e0b", secondary: "#334155" }),
    character3D: { archetype: "vehicle", bodyColor: "#f59e0b", accentColor: "#334155", headShape: "cube", size: 1.1, hat: "none", glasses: "visor", cape: false },
  },
  {
    id: "vehicle_star_shuttle",
    name: "Star Shuttle",
    category: "vehicles",
    description: "Sleek orbital cruiser",
    kind: "player",
    behavior: "player",
    color: "#3b82f6",
    accentColor: "#93c5fd",
    costumes: makeCostumes({ kind: "vehicle", primary: "#3b82f6", secondary: "#93c5fd", accessory: "fins" }),
    character3D: { archetype: "vehicle", bodyColor: "#3b82f6", accentColor: "#93c5fd", headShape: "capsule", size: 1.15, hat: "none", glasses: "none", cape: false },
  },
  {
    id: "vehicle_sky_glider",
    name: "Sky Chopper",
    category: "vehicles",
    description: "Spinning rotor flyer",
    kind: "mover",
    behavior: "mover",
    color: "#10b981",
    accentColor: "#d1fae5",
    costumes: makeCostumes({ kind: "vehicle", primary: "#10b981", secondary: "#d1fae5", accessory: "propeller" }),
    character3D: { archetype: "vehicle", bodyColor: "#10b981", accentColor: "#d1fae5", headShape: "sphere", size: 1.05, hat: "none", glasses: "none", cape: false },
  },
  {
    id: "vehicle_deep_sub",
    name: "Ocean Nautilus",
    category: "vehicles",
    description: "Deep-sea exploration pod",
    kind: "prop",
    behavior: "none",
    color: "#06b6d4",
    accentColor: "#fde047",
    costumes: makeCostumes({ kind: "vehicle", primary: "#06b6d4", secondary: "#fde047", accessory: "fins" }),
    character3D: { archetype: "vehicle", bodyColor: "#06b6d4", accentColor: "#fde047", headShape: "sphere", size: 1.05, hat: "none", glasses: "none", cape: false },
  },
];

export function createSceneObjectFromCharacter(
  source: CharacterPreset | CustomCharacterRecord,
  dimension: GameDimension,
  x?: number,
  y?: number,
  z?: number,
): SceneObject {
  const isVehicle = source.character3D?.archetype === "vehicle";
  const is3D = dimension === "3d";
  const defaultX = x ?? (is3D ? 0 : 200);
  const defaultY = y ?? (is3D ? 0 : 280);
  const defaultZ = z ?? 0;

  return {
    id: uid("char"),
    name: source.name,
    kind: source.kind,
    shape: isVehicle ? "car" : source.kind === "enemy" && source.character3D?.archetype === "slime" ? "sprite_slime" : "sprite_hero",
    x: defaultX,
    y: defaultY,
    z: defaultZ,
    width: is3D ? (isVehicle ? 1.8 : 1.2) : isVehicle ? 64 : 46,
    height: is3D ? (isVehicle ? 1.1 : 1.65) : isVehicle ? 44 : 46,
    depth: is3D ? (isVehicle ? 2.8 : 1.1) : 46,
    rotation: 0,
    scaleX: 1,
    scaleY: 1,
    scaleZ: 1,
    color: source.color,
    behavior: source.behavior,
    controlledByPlayer: source.behavior === "player",
    speed: source.behavior === "none" ? 0 : is3D ? (source.behavior === "player" ? 7.5 : 2.8) : source.behavior === "player" ? 240 : 95,
    jumpForce: is3D ? 9.5 : 480,
    hp: source.kind === "enemy" ? 2 : 3,
    points: source.kind === "enemy" ? 2 : 0,
    patrolRange: is3D ? 4.5 : 90,
    shootInterval: source.behavior === "shooter" ? 2.0 : 0,
    particleEffect: "none",
    animStyle: "none",
    visible: true,
    castShadow: true,
    characterId: source.id,
    costumes: source.costumes.map((c) => ({ ...c })),
    activeCostumeIndex: 0,
    character3D: { ...source.character3D },
  };
}
