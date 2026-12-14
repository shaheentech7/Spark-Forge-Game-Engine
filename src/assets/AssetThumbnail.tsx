import React from "react";
import { ExpandedAssetItem } from "./assetCatalog";
import { renderActionSpriteSvg } from "./actionPackSprites";

interface AssetThumbnailProps {
  item: Pick<
    ExpandedAssetItem,
    "id" | "label" | "iconGlyph" | "color" | "secondaryColor" | "actionArchetype"
  >;
  size?: number;
}

export const AssetThumbnail: React.FC<AssetThumbnailProps> = ({ item, size = 40 }) => {
  const c = item.color || "#38bdf8";
  const s = item.secondaryColor || "#f8fafc";

  if (item.actionArchetype) {
    const svg = renderActionSpriteSvg(item.actionArchetype, c, s, "idle");
    const src = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
    return (
      <div
        style={{ width: size, height: size }}
        className="shrink-0 rounded-lg bg-slate-900/90 border border-slate-700/70 p-1 flex items-center justify-center overflow-hidden"
      >
        <img
          src={src}
          alt={item.label}
          width={size - 8}
          height={size - 8}
          loading="lazy"
          style={{ imageRendering: "pixelated" }}
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  const renderGlyph = () => {
    switch (item.iconGlyph) {
      case "hero":
      case "knight":
      case "wizard":
      case "ninja":
      case "npc":
        return (
          <g>
            {/* Cape/Shoulders */}
            <path d="M18 32 L14 54 L50 54 L46 32 Z" fill={s} opacity="0.85" />
            {/* Torso */}
            <rect x="20" y="30" width="24" height="22" rx="6" fill={c} stroke="#0f172a" strokeWidth="2" />
            {/* Head */}
            <rect x="19" y="12" width="26" height="21" rx="7" fill={c} stroke="#0f172a" strokeWidth="2" />
            {item.iconGlyph === "wizard" && (
              <path d="M16 14 L32 2 L48 14 Z" fill={s} stroke="#0f172a" strokeWidth="1.5" />
            )}
            {item.iconGlyph === "knight" && (
              <path d="M24 10 L28 4 L32 9 L36 4 L40 10 Z" fill={s} stroke="#0f172a" strokeWidth="1.5" />
            )}
            {/* Visor / Eyes */}
            <rect x="23" y="18" width="18" height="8" rx="3" fill="#0f172a" />
            <circle cx="28" cy="22" r="2" fill={item.iconGlyph === "ninja" ? s : "#f8fafc"} />
            <circle cx="36" cy="22" r="2" fill={item.iconGlyph === "ninja" ? s : "#f8fafc"} />
          </g>
        );

      case "slime":
        return (
          <g>
            <path
              d="M12 48 C12 24 22 16 32 16 C42 16 52 24 52 48 Z"
              fill={c}
              stroke="#0f172a"
              strokeWidth="2.5"
            />
            <ellipse cx="26" cy="24" rx="5" ry="2.5" fill={s} opacity="0.45" />
            <circle cx="25" cy="34" r="4" fill="#fff" />
            <circle cx="39" cy="34" r="4" fill="#fff" />
            <circle cx="26" cy="34" r="2" fill="#0f172a" />
            <circle cx="40" cy="34" r="2" fill="#0f172a" />
          </g>
        );

      case "bot":
        return (
          <g>
            <line x1="32" y1="8" x2="32" y2="16" stroke={s} strokeWidth="3" />
            <circle cx="32" cy="7" r="3.5" fill={s} />
            <rect x="16" y="16" width="32" height="30" rx="6" fill={c} stroke="#0f172a" strokeWidth="2.2" />
            <rect x="21" y="23" width="22" height="10" rx="3" fill="#0f172a" />
            <circle cx="27" cy="28" r="2.5" fill={s} />
            <circle cx="37" cy="28" r="2.5" fill={s} />
            <rect x="22" y="48" width="7" height="7" rx="2" fill={s} />
            <rect x="35" y="48" width="7" height="7" rx="2" fill={s} />
          </g>
        );

      case "bat":
        return (
          <g>
            <path d="M6 26 Q18 14 26 28 L32 22 L38 28 Q46 14 58 26 Q48 38 40 36 L32 45 L24 36 Q16 38 6 26 Z" fill={c} stroke="#0f172a" strokeWidth="2" />
            <circle cx="28" cy="29" r="2.2" fill={s} />
            <circle cx="36" cy="29" r="2.2" fill={s} />
          </g>
        );

      case "yeti":
        return (
          <g>
            <rect x="14" y="14" width="36" height="38" rx="10" fill={c} stroke="#0f172a" strokeWidth="2" />
            <path d="M22 14 L26 8 L32 14 L38 8 L42 14" fill={s} />
            <rect x="20" y="24" width="24" height="10" rx="4" fill="#334155" />
            <circle cx="26" cy="29" r="2.5" fill={s} />
            <circle cx="38" cy="29" r="2.5" fill={s} />
          </g>
        );

      case "ghost":
        return (
          <g>
            <path d="M16 50 L16 28 C16 15 48 15 48 28 L48 50 L41 44 L32 51 L23 44 Z" fill={c} stroke={s} strokeWidth="2" />
            <circle cx="26" cy="28" r="3" fill="#0f172a" />
            <circle cx="38" cy="28" r="3" fill="#0f172a" />
          </g>
        );

      case "owl":
        return (
          <g>
            <ellipse cx="32" cy="34" rx="16" ry="18" fill={c} stroke="#0f172a" strokeWidth="2" />
            <circle cx="25" cy="27" r="5" fill={s} />
            <circle cx="39" cy="27" r="5" fill={s} />
            <circle cx="25" cy="27" r="2.2" fill="#0f172a" />
            <circle cx="39" cy="27" r="2.2" fill="#0f172a" />
            <polygon points="32,30 29,36 35,36" fill="#f59e0b" />
          </g>
        );

      case "dog":
        return (
          <g>
            <rect x="16" y="28" width="28" height="16" rx="5" fill={c} stroke="#0f172a" strokeWidth="2" />
            <rect x="34" y="16" width="16" height="16" rx="5" fill={c} stroke="#0f172a" strokeWidth="2" />
            <rect x="18" y="44" width="5" height="8" rx="2" fill={s} />
            <rect x="36" y="44" width="5" height="8" rx="2" fill={s} />
            <circle cx="44" cy="22" r="2" fill="#0f172a" />
          </g>
        );

      case "turret":
        return (
          <g>
            <rect x="14" y="44" width="36" height="10" rx="3" fill="#334155" />
            <rect x="20" y="22" width="24" height="24" rx="5" fill={c} stroke="#0f172a" strokeWidth="2" />
            <rect x="34" y="26" width="20" height="8" rx="2" fill={s} stroke="#0f172a" strokeWidth="1.5" />
          </g>
        );

      case "coin":
        return (
          <g>
            <circle cx="32" cy="32" r="20" fill={c} stroke="#0f172a" strokeWidth="2.5" />
            <circle cx="32" cy="32" r="14" fill="none" stroke={s} strokeWidth="2" opacity="0.85" />
            <rect x="30" y="23" width="4" height="18" rx="2" fill={s} />
          </g>
        );

      case "gem":
        return (
          <g>
            <polygon points="32,8 52,26 32,56 12,26" fill={c} stroke="#0f172a" strokeWidth="2" />
            <polygon points="32,8 42,26 32,40 22,26" fill={s} opacity="0.45" />
          </g>
        );

      case "key":
        return (
          <g>
            <circle cx="22" cy="26" r="11" fill="none" stroke={c} strokeWidth="5" />
            <circle cx="22" cy="26" r="11" fill="none" stroke={s} strokeWidth="1.5" />
            <rect x="31" y="24" width="22" height="5" rx="2" fill={c} />
            <rect x="42" y="29" width="4" height="8" rx="1" fill={c} />
            <rect x="49" y="29" width="4" height="10" rx="1" fill={c} />
          </g>
        );

      case "heart":
        return (
          <g>
            <path
              d="M32 52 C16 40 10 31 10 22 C10 14 16 10 23 10 C28 10 31 13 32 16 C33 13 36 10 41 10 C48 10 54 14 54 22 C54 31 48 40 32 52 Z"
              fill={c}
              stroke="#0f172a"
              strokeWidth="2"
            />
            <ellipse cx="22" cy="20" rx="4" ry="2.2" transform="rotate(-30 22 20)" fill={s} opacity="0.7" />
          </g>
        );

      case "star":
        return (
          <g>
            <polygon
              points="32,8 39,23 55,25 43,36 46,53 32,45 18,53 21,36 9,25 25,23"
              fill={c}
              stroke="#0f172a"
              strokeWidth="2"
            />
            <polygon points="32,14 36,24 46,25 38,32 40,42 32,37" fill={s} opacity="0.38" />
          </g>
        );

      case "powerup":
        return (
          <g>
            <circle cx="32" cy="32" r="19" fill={c} stroke="#0f172a" strokeWidth="2" />
            <polygon points="34,16 23,34 31,34 29,48 41,30 33,30" fill={s} />
          </g>
        );

      case "checkpoint":
      case "flag":
        return (
          <g>
            <rect x="16" y="10" width="5" height="44" rx="2" fill={s} stroke="#0f172a" strokeWidth="1.5" />
            <polygon points="21,12 50,21 21,32" fill={c} stroke="#0f172a" strokeWidth="1.5" />
            <rect x="11" y="50" width="16" height="5" rx="2" fill="#475569" />
          </g>
        );

      case "trophy":
        return (
          <g>
            <path d="M20 14 H44 V28 C44 36 38 40 32 40 C26 40 20 36 20 28 Z" fill={c} stroke="#0f172a" strokeWidth="2" />
            <rect x="29" y="40" width="6" height="8" fill={c} />
            <rect x="22" y="48" width="20" height="6" rx="2" fill={s} />
          </g>
        );

      case "portal":
        return (
          <g>
            <ellipse cx="32" cy="32" rx="16" ry="22" fill="none" stroke={c} strokeWidth="6" />
            <ellipse cx="32" cy="32" rx="9" ry="15" fill={s} opacity="0.7" />
          </g>
        );

      case "crown":
        return (
          <polygon points="12,46 14,20 25,30 32,14 39,30 50,20 52,46" fill={c} stroke="#0f172a" strokeWidth="2" />
        );

      case "platform_grass":
      case "platform_stone":
      case "platform_sand":
      case "platform_box":
        return (
          <g>
            <rect x="8" y="22" width="48" height="24" rx="4" fill={c} stroke="#0f172a" strokeWidth="2" />
            <rect x="8" y="22" width="48" height="7" rx="3" fill={s} opacity="0.85" />
          </g>
        );

      case "platform_ice":
        return (
          <g>
            <rect x="8" y="22" width="48" height="22" rx="5" fill={c} stroke="#0284c7" strokeWidth="2" />
            <line x1="16" y1="27" x2="28" y2="38" stroke={s} strokeWidth="2.5" strokeLinecap="round" />
            <line x1="36" y1="26" x2="46" y2="36" stroke={s} strokeWidth="2.5" strokeLinecap="round" />
          </g>
        );

      case "platform_lava":
        return (
          <g>
            <rect x="8" y="26" width="48" height="22" rx="4" fill={c} />
            <path d="M8 28 Q16 18 24 28 T40 28 T56 28" fill="none" stroke={s} strokeWidth="3.5" />
            <circle cx="22" cy="39" r="3" fill={s} />
            <circle cx="42" cy="36" r="2.5" fill={s} />
          </g>
        );

      case "mover":
        return (
          <g>
            <rect x="10" y="24" width="44" height="14" rx="4" fill={c} stroke="#0f172a" strokeWidth="2" />
            <polygon points="10,46 18,41 18,51" fill={s} />
            <polygon points="54,46 46,41 46,51" fill={s} />
            <line x1="18" y1="46" x2="46" y2="46" stroke={s} strokeWidth="2" strokeDasharray="3 3" />
          </g>
        );

      case "breakable":
        return (
          <g>
            <rect x="14" y="16" width="36" height="32" rx="3" fill={c} stroke="#0f172a" strokeWidth="2" />
            <polyline points="28,16 34,27 27,36 33,48" fill="none" stroke={s} strokeWidth="2.5" />
          </g>
        );

      case "spring":
        return (
          <g>
            <rect x="12" y="16" width="40" height="9" rx="3" fill={c} stroke="#0f172a" strokeWidth="2" />
            <polyline points="18,25 46,32 18,39 46,46" fill="none" stroke={s} strokeWidth="4" strokeLinejoin="round" />
            <rect x="14" y="46" width="36" height="6" rx="2" fill="#475569" />
          </g>
        );

      case "conveyor":
        return (
          <g>
            <rect x="8" y="24" width="48" height="16" rx="8" fill={c} stroke="#0f172a" strokeWidth="2" />
            <circle cx="18" cy="32" r="4" fill={s} />
            <circle cx="32" cy="32" r="4" fill={s} />
            <circle cx="46" cy="32" r="4" fill={s} />
          </g>
        );

      case "terrain":
        return (
          <g>
            <path d="M6 48 L22 20 L34 34 L46 16 L58 48 Z" fill={c} stroke="#0f172a" strokeWidth="2" />
            <path d="M6 48 L18 40 L44 42 L58 48 Z" fill={s} opacity="0.65" />
          </g>
        );

      case "water":
        return (
          <g>
            <rect x="8" y="22" width="48" height="26" rx="5" fill={c} />
            <path d="M10 30 Q18 24 26 30 T42 30 T54 30" fill="none" stroke={s} strokeWidth="2.8" />
            <path d="M10 40 Q18 34 26 40 T42 40 T54 40" fill="none" stroke={s} strokeWidth="2.2" opacity="0.7" />
          </g>
        );

      case "tree":
        return (
          <g>
            <rect x="28" y="40" width="8" height="14" fill={s} />
            <polygon points="32,8 50,32 14,32" fill={c} stroke="#0f172a" strokeWidth="1.5" />
            <polygon points="32,20 52,44 12,44" fill={c} stroke="#0f172a" strokeWidth="1.5" />
          </g>
        );

      case "palm":
        return (
          <g>
            <path d="M30 54 Q26 36 33 22" fill="none" stroke={s} strokeWidth="6" strokeLinecap="round" />
            <path d="M33 22 Q16 14 12 24" fill="none" stroke={c} strokeWidth="5" strokeLinecap="round" />
            <path d="M33 22 Q50 14 54 24" fill="none" stroke={c} strokeWidth="5" strokeLinecap="round" />
            <path d="M33 22 Q24 6 14 12" fill="none" stroke={c} strokeWidth="4" strokeLinecap="round" />
            <path d="M33 22 Q42 6 52 12" fill="none" stroke={c} strokeWidth="4" strokeLinecap="round" />
          </g>
        );

      case "bush":
        return (
          <g>
            <circle cx="22" cy="38" r="11" fill={c} />
            <circle cx="42" cy="38" r="11" fill={c} />
            <circle cx="32" cy="29" r="13" fill={c} />
            <circle cx="25" cy="34" r="2.5" fill={s} />
            <circle cx="37" cy="31" r="2.5" fill={s} />
          </g>
        );

      case "flower":
        return (
          <g>
            <line x1="32" y1="30" x2="32" y2="54" stroke="#16a34a" strokeWidth="4" />
            <circle cx="32" cy="16" r="7" fill={c} />
            <circle cx="42" cy="25" r="7" fill={c} />
            <circle cx="22" cy="25" r="7" fill={c} />
            <circle cx="27" cy="34" r="6" fill={c} />
            <circle cx="37" cy="34" r="6" fill={c} />
            <circle cx="32" cy="26" r="6" fill={s} />
          </g>
        );

      case "rock":
        return (
          <g>
            <polygon points="12,48 16,24 32,14 48,22 52,48" fill={c} stroke="#0f172a" strokeWidth="2" />
            <polygon points="22,22 32,14 42,21" fill={s} opacity="0.7" />
          </g>
        );

      case "crate":
      case "chest":
        return (
          <g>
            <rect x="14" y="16" width="36" height="34" rx="4" fill={c} stroke="#0f172a" strokeWidth="2" />
            <line x1="16" y1="18" x2="48" y2="48" stroke={s} strokeWidth="3" />
            <line x1="48" y1="18" x2="16" y2="48" stroke={s} strokeWidth="3" />
          </g>
        );

      case "barrel":
        return (
          <g>
            <ellipse cx="32" cy="32" rx="15" ry="20" fill={c} stroke="#0f172a" strokeWidth="2" />
            <line x1="18" y1="24" x2="46" y2="24" stroke={s} strokeWidth="4" />
            <line x1="18" y1="40" x2="46" y2="40" stroke={s} strokeWidth="4" />
          </g>
        );

      case "fence":
      case "sign":
        return (
          <g>
            <rect x="14" y="14" width="7" height="38" rx="2" fill={c} stroke="#0f172a" strokeWidth="1.5" />
            <rect x="43" y="14" width="7" height="38" rx="2" fill={c} stroke="#0f172a" strokeWidth="1.5" />
            <rect x="10" y="22" width="44" height="6" rx="2" fill={s} />
            <rect x="10" y="36" width="44" height="6" rx="2" fill={s} />
          </g>
        );

      case "house":
        return (
          <g>
            <rect x="15" y="28" width="34" height="24" fill={c} stroke="#0f172a" strokeWidth="2" />
            <polygon points="10,30 32,10 54,30" fill={s} stroke="#0f172a" strokeWidth="2" />
            <rect x="27" y="36" width="10" height="16" fill="#78350f" />
          </g>
        );

      case "bridge":
        return (
          <g>
            <path d="M8 38 Q32 24 56 38 L56 44 Q32 32 8 44 Z" fill={c} stroke="#0f172a" strokeWidth="1.5" />
            <line x1="14" y1="24" x2="14" y2="38" stroke={s} strokeWidth="3" />
            <line x1="32" y1="20" x2="32" y2="32" stroke={s} strokeWidth="3" />
            <line x1="50" y1="24" x2="50" y2="38" stroke={s} strokeWidth="3" />
            <path d="M12 24 Q32 16 52 24" fill="none" stroke={s} strokeWidth="2.5" />
          </g>
        );

      case "sphere":
        return (
          <g>
            <circle cx="32" cy="32" r="18" fill={c} stroke="#0f172a" strokeWidth="2" />
            <ellipse cx="25" cy="24" rx="5" ry="3" transform="rotate(-30 25 24)" fill={s} opacity="0.65" />
          </g>
        );

      case "spike":
        return (
          <g>
            <polygon points="12,50 22,18 32,50" fill={c} stroke="#0f172a" strokeWidth="1.5" />
            <polygon points="24,50 34,12 44,50" fill={c} stroke="#0f172a" strokeWidth="1.5" />
            <polygon points="36,50 45,20 54,50" fill={s} stroke="#0f172a" strokeWidth="1.5" />
          </g>
        );

      case "saw":
        return (
          <g>
            <polygon
              points="32,8 37,16 46,12 46,21 56,22 50,30 56,38 46,41 47,50 38,47 32,56 26,47 17,50 18,41 8,38 14,30 8,22 18,21 18,12 27,16"
              fill={c}
              stroke="#0f172a"
              strokeWidth="1.8"
            />
            <circle cx="32" cy="32" r="7" fill={s} stroke="#0f172a" strokeWidth="2" />
          </g>
        );

      case "fireball":
        return (
          <g>
            <path d="M32 8 C46 18 52 32 46 46 C40 54 24 54 18 46 C12 32 18 18 32 8 Z" fill={c} />
            <circle cx="32" cy="37" r="10" fill={s} />
          </g>
        );

      case "falling_block":
        return (
          <g>
            <rect x="14" y="12" width="36" height="28" rx="4" fill={c} stroke="#0f172a" strokeWidth="2" />
            <polygon points="32,56 22,44 42,44" fill={s} />
          </g>
        );

      case "car":
        return (
          <g>
            <rect x="10" y="28" width="44" height="14" rx="5" fill={c} stroke="#0f172a" strokeWidth="2" />
            <path d="M18 28 L23 18 H41 L46 28 Z" fill={s} stroke="#0f172a" strokeWidth="1.5" />
            <circle cx="20" cy="44" r="6" fill="#0f172a" stroke="#cbd5e1" strokeWidth="2" />
            <circle cx="44" cy="44" r="6" fill="#0f172a" stroke="#cbd5e1" strokeWidth="2" />
          </g>
        );

      case "boat":
        return (
          <g>
            <polygon points="10,34 54,34 46,48 18,48" fill={c} stroke="#0f172a" strokeWidth="2" />
            <polygon points="32,12 46,32 32,32" fill={s} />
            <rect x="29" y="12" width="3" height="22" fill="#475569" />
          </g>
        );

      case "plane":
        return (
          <g>
            <ellipse cx="32" cy="32" rx="22" ry="7" fill={c} stroke="#0f172a" strokeWidth="1.5" />
            <polygon points="24,28 36,12 42,12 34,28" fill={s} />
            <polygon points="24,36 36,52 42,52 34,36" fill={s} />
          </g>
        );

      case "rocket":
        return (
          <g>
            <path d="M32 8 C42 20 42 38 38 46 H26 C22 38 22 20 32 8 Z" fill={c} stroke="#0f172a" strokeWidth="2" />
            <polygon points="24,36 14,48 26,46" fill={s} />
            <polygon points="40,36 50,48 38,46" fill={s} />
            <circle cx="32" cy="26" r="4" fill="#38bdf8" />
          </g>
        );

      case "light_point":
      case "light_sun":
        return (
          <g>
            <circle cx="32" cy="32" r="18" fill={c} opacity="0.25" />
            <circle cx="32" cy="32" r="10" fill={c} stroke={s} strokeWidth="2" />
            <line x1="32" y1="8" x2="32" y2="16" stroke={c} strokeWidth="2.5" strokeLinecap="round" />
            <line x1="32" y1="48" x2="32" y2="56" stroke={c} strokeWidth="2.5" strokeLinecap="round" />
            <line x1="8" y1="32" x2="16" y2="32" stroke={c} strokeWidth="2.5" strokeLinecap="round" />
            <line x1="48" y1="32" x2="56" y2="32" stroke={c} strokeWidth="2.5" strokeLinecap="round" />
          </g>
        );

      case "light_spot":
        return (
          <g>
            <polygon points="32,18 12,52 52,52" fill={c} opacity="0.32" />
            <circle cx="32" cy="16" r="7" fill={c} stroke={s} strokeWidth="2" />
          </g>
        );

      case "fx_fire":
        return (
          <g>
            <path d="M32 8 C46 22 48 40 38 52 H26 C16 40 18 22 32 8 Z" fill={c} />
            <path d="M32 22 C40 31 40 44 32 52 C24 44 24 31 32 22 Z" fill={s} />
          </g>
        );

      case "fx_smoke":
        return (
          <g>
            <circle cx="24" cy="38" r="10" fill={c} />
            <circle cx="39" cy="36" r="11" fill={c} />
            <circle cx="31" cy="24" r="12" fill={s} opacity="0.85" />
          </g>
        );

      case "fx_sparkles":
        return (
          <g>
            <polygon points="32,8 35,23 50,26 35,29 32,44 29,29 14,26 29,23" fill={c} />
            <polygon points="48,38 50,44 56,46 50,48 48,54 46,48 40,46 46,44" fill={s} />
          </g>
        );

      case "fx_explosion":
        return (
          <g>
            <polygon points="32,6 38,20 54,14 44,28 56,36 42,40 46,54 32,44 18,54 22,40 8,36 20,28 10,14 26,20" fill={c} />
            <circle cx="32" cy="32" r="9" fill={s} />
          </g>
        );

      case "fx_rain":
        return (
          <g>
            <line x1="20" y1="14" x2="14" y2="30" stroke={c} strokeWidth="3" strokeLinecap="round" />
            <line x1="34" y1="12" x2="28" y2="28" stroke={s} strokeWidth="3" strokeLinecap="round" />
            <line x1="48" y1="16" x2="42" y2="32" stroke={c} strokeWidth="3" strokeLinecap="round" />
            <line x1="24" y1="36" x2="18" y2="52" stroke={s} strokeWidth="3" strokeLinecap="round" />
            <line x1="40" y1="34" x2="34" y2="50" stroke={c} strokeWidth="3" strokeLinecap="round" />
          </g>
        );

      case "fx_snow":
        return (
          <g>
            <line x1="32" y1="10" x2="32" y2="54" stroke={c} strokeWidth="3" />
            <line x1="10" y1="32" x2="54" y2="32" stroke={c} strokeWidth="3" />
            <line x1="16" y1="16" x2="48" y2="48" stroke={s} strokeWidth="2.5" />
            <line x1="48" y1="16" x2="16" y2="48" stroke={s} strokeWidth="2.5" />
          </g>
        );

      case "hud_health":
      case "hud_score":
      case "hud_timer":
      case "hud_button":
        return (
          <g>
            <rect x="8" y="16" width="48" height="32" rx="6" fill="#0f172a" stroke={c} strokeWidth="2.5" />
            <rect x="14" y="26" width="28" height="10" rx="4" fill={c} />
            <circle cx="48" cy="31" r="4" fill={s} />
          </g>
        );

      case "hud_joystick":
        return (
          <g>
            <circle cx="32" cy="36" r="18" fill="#1e293b" stroke={c} strokeWidth="2.5" />
            <circle cx="32" cy="28" r="9" fill={c} stroke={s} strokeWidth="2" />
          </g>
        );

      case "sfx":
        return (
          <g>
            <polygon points="14,26 24,26 36,14 36,50 24,38 14,38" fill={c} />
            <path d="M43 22 Q50 32 43 42" fill="none" stroke={s} strokeWidth="3" strokeLinecap="round" />
            <path d="M49 16 Q58 32 49 48" fill="none" stroke={c} strokeWidth="2.5" strokeLinecap="round" />
          </g>
        );

      case "music":
        return (
          <g>
            <path d="M24 44 V18 L48 12 V38" fill="none" stroke={c} strokeWidth="4" strokeLinejoin="round" />
            <circle cx="19" cy="44" r="6" fill={c} />
            <circle cx="43" cy="38" r="6" fill={s} />
          </g>
        );

      case "bg_forest":
      case "bg_desert":
      case "bg_space":
      case "bg_night_city":
      case "bg_snow":
      case "bg_underwater":
      case "bg_sunset":
      case "bg_volcano":
        return (
          <g>
            <rect x="6" y="8" width="52" height="48" rx="8" fill={c} />
            <circle cx="44" cy="20" r="6" fill={s} opacity="0.9" />
            {item.iconGlyph === "bg_night_city" ? (
              <path d="M8 56 V32 H18 V24 H28 V36 H38 V20 H48 V34 H56 V56 Z" fill="#0f172a" />
            ) : item.iconGlyph === "bg_space" ? (
              <g>
                <circle cx="18" cy="18" r="2" fill="#f8fafc" />
                <circle cx="28" cy="32" r="1.5" fill="#f8fafc" />
                <ellipse cx="44" cy="20" rx="11" ry="3" transform="rotate(-18 44 20)" fill="none" stroke="#f8fafc" strokeWidth="1.5" />
              </g>
            ) : (
              <path d="M6 52 L22 30 L34 40 L46 28 L58 52 Z" fill={s} opacity="0.55" />
            )}
          </g>
        );

      default:
        return <rect x="14" y="14" width="36" height="36" rx="6" fill={c} />;
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-label={item.label}
      className="shrink-0 rounded-lg bg-slate-900/80 border border-slate-700/60"
    >
      {renderGlyph()}
    </svg>
  );
};
