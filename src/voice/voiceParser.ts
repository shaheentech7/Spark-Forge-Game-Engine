export type VoiceTargetKind = "player" | "coin" | "enemy" | "tree" | "rock" | "light" | "platform" | "goal";

export type VoiceDirection = "left" | "right" | "up" | "down";

export type ParsedVoiceCommand =
  | { type: "add"; target: VoiceTargetKind; label: string }
  | { type: "delete"; target?: VoiceTargetKind; label: string }
  | { type: "duplicate"; target?: VoiceTargetKind; label: string }
  | { type: "scale"; factor: number; label: string }
  | { type: "color"; colorHex: string; colorName: string; label: string }
  | { type: "move"; direction: VoiceDirection; label: string }
  | { type: "play"; label: string }
  | { type: "stop"; label: string }
  | { type: "undo"; label: string }
  | { type: "save"; label: string };

const COLOR_KEYWORDS: Array<{ words: string[]; hex: string; name: string }> = [
  { words: ["red", "lal", "लाल"], hex: "#ef4444", name: "Red" },
  { words: ["blue", "neela", "nila", "नीला"], hex: "#38bdf8", name: "Blue" },
  { words: ["green", "hara", "हरा"], hex: "#10b981", name: "Green" },
  { words: ["yellow", "peela", "pila", "पीला", "gold"], hex: "#facc15", name: "Yellow" },
  { words: ["purple", "baingani", "बैंगनी", "violet"], hex: "#a855f7", name: "Purple" },
  { words: ["orange", "narangi", "नारंगी"], hex: "#f97316", name: "Orange" },
  { words: ["pink", "gulabi", "गुलाबी"], hex: "#ec4899", name: "Pink" },
  { words: ["white", "safed", "सफेद", "सफ़ेद"], hex: "#f8fafc", name: "White" },
  { words: ["black", "kala", "काला"], hex: "#1e293b", name: "Black" },
];

const TARGET_KEYWORDS: Array<{ kind: VoiceTargetKind; words: string[]; label: string }> = [
  { kind: "player", words: ["player", "hero", "character", "खिलाड़ी", "हीरो", "khiladi"], label: "Player" },
  { kind: "coin", words: ["coin", "coins", "gem", "सिक्का", "सिक्के", "sikka"], label: "Coin" },
  { kind: "enemy", words: ["enemy", "slime", "monster", "दुश्मन", "dushman"], label: "Enemy" },
  { kind: "tree", words: ["tree", "trees", "पेड़", "ped"], label: "Tree" },
  { kind: "rock", words: ["rock", "boulder", "stone", "पत्थर", "patthar"], label: "Rock" },
  { kind: "light", words: ["light", "lamp", "रोशनी", "बत्ती", "roshni"], label: "Light" },
  { kind: "platform", words: ["platform", "block", "floor", "ब्लॉक", "प्लेटफ़ॉर्म"], label: "Platform" },
  { kind: "goal", words: ["goal", "flag", "झंडा", "लक्ष्य", "lakshya"], label: "Goal Flag" },
];

export const VOICE_TARGET_TO_PALETTE: Record<VoiceTargetKind, { palette2d: string; palette3d: string }> = {
  player: { palette2d: "hero", palette3d: "hero" },
  coin: { palette2d: "coin", palette3d: "coin" },
  enemy: { palette2d: "slime", palette3d: "slime" },
  tree: { palette2d: "tree", palette3d: "tree" },
  rock: { palette2d: "rock", palette3d: "rock" },
  light: { palette2d: "point_light", palette3d: "point_light" },
  platform: { palette2d: "platform", palette3d: "platform" },
  goal: { palette2d: "goal", palette3d: "goal" },
};

export const SUPPORTED_VOICE_EXAMPLES = [
  { en: "Add coin / Add player / Add enemy / Add tree / Add rock / Add light", hi: "सिक्का जोड़ो / खिलाड़ी जोड़ो / दुश्मन जोड़ो / पेड़ जोड़ो" },
  { en: "Delete / Duplicate", hi: "हटाओ / कॉपी करो" },
  { en: "Bigger / Smaller", hi: "बड़ा करो / छोटा करो" },
  { en: "Change color red / blue / green / yellow", hi: "रंग लाल / नीला / हरा / पीला करो" },
  { en: "Move left / right / up / down", hi: "बाएँ / दाएँ / ऊपर / नीचे ले जाओ" },
  { en: "Play / Stop / Undo / Save", hi: "चलाओ / रोको / वापस / सेव करो" },
];

function containsAny(text: string, words: string[]): boolean {
  return words.some((w) => text.includes(w));
}

function findTarget(text: string): { kind: VoiceTargetKind; label: string } | null {
  for (const t of TARGET_KEYWORDS) {
    if (containsAny(text, t.words)) {
      return { kind: t.kind, label: t.label };
    }
  }
  return null;
}

export function parseVoiceCommand(rawTranscript: string): ParsedVoiceCommand | null {
  const text = rawTranscript.trim().toLowerCase();
  if (!text) return null;

  // Transport & Editor global commands
  if (containsAny(text, ["play game", "start game", "चलाओ", "खेलो", "chalo", "khelo"]) || text === "play") {
    return { type: "play", label: "Play Game" };
  }
  if (containsAny(text, ["stop game", "रोको", "रुको", "band karo", "roko"]) || text === "stop") {
    return { type: "stop", label: "Stop Game" };
  }
  if (containsAny(text, ["undo", "पूर्ववत", "वापस करो", "wapas"])) {
    return { type: "undo", label: "Undo Last Edit" };
  }
  if (containsAny(text, ["save", "सेव", "सुरक्षित", "bachao"])) {
    return { type: "save", label: "Save Project" };
  }

  // Scale
  if (containsAny(text, ["bigger", "larger", "scale up", "grow", "बड़ा", "बड़ा", "bada"])) {
    return { type: "scale", factor: 1.25, label: "Make Selected Object Bigger" };
  }
  if (containsAny(text, ["smaller", "shrink", "scale down", "छोटा", "chota", "chhota"])) {
    return { type: "scale", factor: 0.8, label: "Make Selected Object Smaller" };
  }

  // Color
  if (containsAny(text, ["color", "colour", "रंग", "rang"]) || COLOR_KEYWORDS.some((c) => containsAny(text, c.words))) {
    for (const c of COLOR_KEYWORDS) {
      if (containsAny(text, c.words)) {
        return {
          type: "color",
          colorHex: c.hex,
          colorName: c.name,
          label: `Change Color to ${c.name}`,
        };
      }
    }
  }

  // Move directions
  if (containsAny(text, ["move", "shift", "le jao", "ले जाओ", "खिसकाओ", "left", "right", "up", "down", "बाएँ", "बाएं", "दाएँ", "दाएं", "ऊपर", "नीचे", "baaye", "daaye", "upar", "niche"])) {
    if (containsAny(text, ["left", "बाएँ", "बाएं", "baaye"])) {
      return { type: "move", direction: "left", label: "Move Left" };
    }
    if (containsAny(text, ["right", "दाएँ", "दाएं", "daaye"])) {
      return { type: "move", direction: "right", label: "Move Right" };
    }
    if (containsAny(text, ["up", "ऊपर", "upar"])) {
      return { type: "move", direction: "up", label: "Move Up" };
    }
    if (containsAny(text, ["down", "नीचे", "niche", "neeche"])) {
      return { type: "move", direction: "down", label: "Move Down" };
    }
  }

  const target = findTarget(text);

  // Delete
  if (containsAny(text, ["delete", "remove", "हटाओ", "मिटाओ", "hatao", "mitao"])) {
    return {
      type: "delete",
      target: target?.kind,
      label: target ? `Delete ${target.label}` : "Delete Selected Object",
    };
  }

  // Duplicate
  if (containsAny(text, ["duplicate", "copy", "clone", "कॉपी", "दूसरा बनाओ", "copy karo"])) {
    return {
      type: "duplicate",
      target: target?.kind,
      label: target ? `Duplicate ${target.label}` : "Duplicate Selected Object",
    };
  }

  // Add
  if (containsAny(text, ["add", "create", "place", "new", "जोड़ो", "बनाओ", "रखो", "jodo", "banao"]) && target) {
    return {
      type: "add",
      target: target.kind,
      label: `Add ${target.label}`,
    };
  }

  // Fallback exact "play" / "stop" substring match
  if (/\bplay\b/.test(text)) return { type: "play", label: "Play Game" };
  if (/\bstop\b/.test(text)) return { type: "stop", label: "Stop Game" };

  return null;
}
