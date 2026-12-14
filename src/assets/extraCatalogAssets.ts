import {
  AssetGenre,
  AssetTheme,
  AssetUsedFor,
  MaterialSurfaceKind,
  MusicLoopId,
  ObjectKind,
  ObjectShape,
  SoundPresetId,
} from "../types/game";
import type {
  AssetActionType,
  AssetCategoryId,
  AssetIconGlyph,
  BackdropThemeId,
  HudActionId,
} from "./assetCatalog";

export interface ExtraAssetSpec {
  id: string;
  label: string;
  category: AssetCategoryId;
  subCategory: string;
  legacyCategory: "characters" | "world" | "lights";
  kind: ObjectKind;
  shape: ObjectShape;
  behavior:
    | "none"
    | "player"
    | "enemy_patrol"
    | "enemy_chase"
    | "collectible"
    | "platform"
    | "obstacle"
    | "goal"
    | "mover"
    | "shooter";
  color: string;
  secondaryColor: string;
  dimension: "2d" | "3d" | "both";
  description: string;
  tags: string[];
  iconGlyph: AssetIconGlyph;
  actionType: AssetActionType;
  surfaceKind?: MaterialSurfaceKind;
  usedFor: AssetUsedFor[];
  genres: AssetGenre[];
  themes: AssetTheme[];
  points?: number;
  speed?: number;
  animStyle?: "none" | "bob" | "spin" | "pulse";
  sizeScale?: number;
  musicTrack?: MusicLoopId;
  soundPreset?: SoundPresetId;
  backdropTheme?: BackdropThemeId;
  hudAction?: HudActionId;
}

function legacyFor(cat: AssetCategoryId): "characters" | "world" | "lights" {
  if (cat === "characters_enemies" || cat === "goals_collectibles") return "characters";
  if (cat === "lights_fx") return "lights";
  return "world";
}

function makeItem(
  id: string,
  label: string,
  category: AssetCategoryId,
  subCategory: string,
  kind: ObjectKind,
  shape: ObjectShape,
  behavior: ExtraAssetSpec["behavior"],
  color: string,
  secondaryColor: string,
  description: string,
  tags: string[],
  iconGlyph: AssetIconGlyph,
  opts: Partial<ExtraAssetSpec> = {},
): ExtraAssetSpec {
  return {
    id,
    label,
    category,
    subCategory,
    legacyCategory: legacyFor(category),
    kind,
    shape,
    behavior,
    color,
    secondaryColor,
    dimension: opts.dimension ?? "both",
    description,
    tags,
    iconGlyph,
    actionType: opts.actionType ?? "spawn",
    usedFor:
      opts.usedFor ??
      [
        kind === "player"
          ? "player"
          : kind === "enemy" || kind === "shooter"
            ? "enemy"
            : kind === "coin" || kind === "goal"
              ? "collectible"
              : "environment",
      ],
    genres: opts.genres ?? ["platformer", "rpg", "sandbox"],
    themes: opts.themes ?? ["fantasy"],
    ...opts,
  };
}

// 1. HEROES, CREATURES, NPCS & BOSSES (48)
const EXTRA_CHARACTERS: ExtraAssetSpec[] = [
  ["ex_hero_aether", "Aether Vanguard", "player", "sprite_hero", "player", "#38bdf8", "#facc15", "Sky-cloaked sword & arcane bolt hero", ["hero", "player", "aether", "knight", "rpg"], "knight", "Heroes", ["fantasy", "medieval"], 275, 1],
  ["ex_hero_paladin", "Sunforged Paladin", "player", "sprite_hero", "player", "#f59e0b", "#fef3c7", "Golden heavy shield hero", ["paladin", "knight", "armor", "hero"], "knight", "Heroes", ["medieval", "fantasy"], 245, 1.08],
  ["ex_hero_druid", "Grove Druid", "player", "sprite_hero", "player", "#10b981", "#84cc16", "Nature healer with leaf mantle", ["druid", "nature", "forest", "hero", "magic"], "wizard", "Heroes", ["nature", "fantasy"], 255, 1],
  ["ex_hero_chronomage", "Chrono Scholar", "player", "sprite_hero", "player", "#6366f1", "#22d3ee", "Time-bending astral mage", ["mage", "wizard", "magic", "time"], "wizard", "Heroes", ["fantasy", "scifi"], 260, 1],
  ["ex_hero_valkyrie", "Frost Valkyrie", "player", "sprite_hero", "player", "#bae6fd", "#38bdf8", "Winged glacial guardian hero", ["valkyrie", "snow", "ice", "hero", "knight"], "knight", "Heroes", ["snow", "fantasy"], 270, 1],
  ["ex_hero_nomad", "Dune Nomad", "player", "sprite_hero", "player", "#d97706", "#fde047", "Desert glider cape wanderer", ["desert", "nomad", "sand", "hero"], "ninja", "Heroes", ["desert", "fantasy"], 280, 1],
  ["ex_hero_ember", "Ember Lancer", "player", "sprite_hero", "player", "#ef4444", "#fb923c", "Volcanic spear-wielding hero", ["fire", "lava", "lancer", "hero"], "knight", "Heroes", ["dungeon", "fantasy"], 265, 1],
  ["ex_hero_tinker", "Clockwork Tinker", "player", "sprite_hero", "player", "#b45309", "#22d3ee", "Brass goggles gadget inventor", ["steampunk", "engineer", "hero", "tinker"], "hero", "Heroes", ["medieval", "scifi"], 255, 1],
  ["ex_npc_blacksmith", "Master Blacksmith", "prop", "sprite_hero", "none", "#78350f", "#f97316", "Town forge artisan NPC", ["npc", "craft", "blacksmith", "town"], "npc", "NPCs", ["medieval", "fantasy"], 0, 1.05],
  ["ex_npc_alchemist", "Potion Alchemist", "prop", "sprite_hero", "none", "#7c3aed", "#34d399", "Brews elixirs & mana tonics", ["npc", "alchemy", "magic", "shop"], "wizard", "NPCs", ["fantasy", "medieval"], 0, 1],
  ["ex_npc_elder", "Village Elder", "prop", "sprite_hero", "none", "#cbd5e1", "#eab308", "Quest storyteller elder", ["npc", "quest", "story", "elder"], "npc", "NPCs", ["medieval", "fantasy"], 0, 1],
  ["ex_npc_captain", "Harbor Captain", "prop", "sprite_hero", "none", "#1d4ed8", "#facc15", "Airship & sea dock navigator", ["npc", "captain", "ship", "quest"], "npc", "NPCs", ["medieval", "nature"], 0, 1],
  ["ex_npc_librarian", "Archivist Sage", "prop", "sprite_hero", "none", "#4338ca", "#fde68a", "Keeper of ancient scrolls", ["npc", "library", "lore", "quest"], "wizard", "NPCs", ["medieval", "fantasy"], 0, 1],
  ["ex_npc_astronaut_doc", "Starbase Medic", "prop", "sprite_hero", "none", "#f8fafc", "#22d3ee", "Sci-fi station healer NPC", ["npc", "scifi", "space", "medic"], "npc", "NPCs", ["scifi"], 0, 1],
  ["ex_npc_farmer", "Meadow Farmer", "prop", "sprite_hero", "none", "#ca8a04", "#22c55e", "Cozy countryside crop tender", ["npc", "farm", "cozy", "village"], "npc", "NPCs", ["nature", "medieval"], 0, 1],
  ["ex_npc_miner", "Crystal Miner", "prop", "sprite_hero", "none", "#475569", "#fbbf24", "Lantern-helmet cave explorer NPC", ["npc", "miner", "cave", "gem"], "npc", "NPCs", ["dungeon", "medieval"], 0, 1],
  ["ex_cre_wolf", "Timber Wolf", "enemy", "box", "enemy_chase", "#64748b", "#e2e8f0", "Fast forest pack hunter", ["wolf", "animal", "enemy", "chase", "forest"], "dog", "Creatures", ["nature", "fantasy"], 145, 1.05],
  ["ex_cre_stag", "Golden Stag", "prop", "box", "none", "#b45309", "#fde047", "Peaceful woodland horned stag", ["deer", "stag", "animal", "nature", "forest"], "dog", "Creatures", ["nature", "fantasy"], 0, 1.2],
  ["ex_cre_fox", "Ember Fox", "prop", "box", "none", "#ea580c", "#fef3c7", "Curious forest fox companion", ["fox", "pet", "animal", "cozy", "nature"], "dog", "Creatures", ["nature", "fantasy"], 0, 0.85],
  ["ex_cre_frost_cub", "Glacier Cub", "prop", "box", "none", "#f8fafc", "#93c5fd", "Snowy polar bear cub prop", ["bear", "snow", "animal", "arctic"], "yeti", "Creatures", ["snow", "nature"], 0, 0.9],
  ["ex_cre_spider", "Cavern Spider", "enemy", "sprite_slime", "enemy_chase", "#312e81", "#ef4444", "Dungeon ambush arachnid", ["spider", "dungeon", "cave", "enemy"], "bat", "Monsters", ["dungeon", "fantasy"], 135, 1],
  ["ex_cre_skeleton", "Crypt Skeleton", "enemy", "sprite_hero", "enemy_patrol", "#e2e8f0", "#475569", "Patrolling bone warrior", ["skeleton", "undead", "dungeon", "enemy"], "knight", "Monsters", ["dungeon", "medieval"], 110, 1],
  ["ex_cre_golem", "Mossy Stone Golem", "enemy", "box", "enemy_patrol", "#64748b", "#22c55e", "Heavy boulder guardian", ["golem", "stone", "tank", "enemy", "forest"], "yeti", "Monsters", ["fantasy", "nature"], 70, 1.45],
  ["ex_cre_frost_golem", "Glacial Golem", "enemy", "box", "enemy_chase", "#7dd3fc", "#e0f2fe", "Crystalline ice sentinel", ["golem", "ice", "snow", "enemy"], "yeti", "Monsters", ["snow", "fantasy"], 80, 1.45],
  ["ex_cre_sand_wurm", "Dune Serpent", "enemy", "sprite_slime", "enemy_patrol", "#d97706", "#facc15", "Desert burrowing monster", ["sand", "desert", "worm", "enemy"], "slime", "Monsters", ["desert", "fantasy"], 120, 1.3],
  ["ex_cre_magma_elem", "Magma Elemental", "enemy", "sphere", "enemy_chase", "#dc2626", "#fde047", "Floating molten core foe", ["fire", "lava", "elemental", "enemy"], "slime", "Monsters", ["dungeon", "fantasy"], 115, 1.2],
  ["ex_cre_wind_wisp", "Sky Wisp", "enemy", "sphere", "enemy_patrol", "#67e8f9", "#ffffff", "Floating wind elemental orb", ["wisp", "sky", "flying", "enemy"], "ghost", "Monsters", ["fantasy", "nature"], 125, 0.9],
  ["ex_cre_mimic", "Treasure Mimic", "enemy", "box", "enemy_chase", "#92400e", "#facc15", "Ambush chest monster", ["mimic", "chest", "trap", "dungeon", "enemy"], "chest", "Monsters", ["dungeon", "fantasy"], 115, 1],
  ["ex_cre_archer_orc", "Crag Crossbowman", "shooter", "sprite_hero", "shooter", "#4d7c0f", "#f97316", "Fires bolts from ridge ledges", ["orc", "archer", "shooter", "enemy"], "turret", "Monsters", ["medieval", "fantasy"], 0, 1],
  ["ex_cre_mage_cult", "Void Acolyte", "shooter", "sprite_hero", "shooter", "#6b21a8", "#ec4899", "Casts arcane spheres from afar", ["mage", "warlock", "shooter", "enemy"], "wizard", "Monsters", ["dungeon", "fantasy"], 0, 1],
  ["ex_cre_wyvern", "Canyon Wyvern", "enemy", "sprite_slime", "enemy_chase", "#0f766e", "#facc15", "Winged sky dragon foe", ["dragon", "wyvern", "flying", "enemy"], "bat", "Monsters", ["fantasy", "desert"], 145, 1.35],
  ["ex_cre_phoenix", "Solar Phoenix", "prop", "sphere", "none", "#f97316", "#fef08a", "Radiant mythical firebird", ["phoenix", "bird", "fantasy", "magic"], "owl", "Creatures", ["fantasy"], 0, 1.15],
  ["ex_boss_colossus", "Highland Colossus Boss", "enemy", "box", "enemy_chase", "#64748b", "#38bdf8", "Ancient stone titan guardian", ["boss", "titan", "golem", "colossus"], "yeti", "Bosses", ["fantasy", "medieval"], 85, 1.8],
  ["ex_boss_hydra", "Bramble Hydra Boss", "enemy", "sprite_slime", "enemy_chase", "#15803d", "#a855f7", "Overgrown swamp forest boss", ["boss", "forest", "hydra", "dragon"], "slime", "Bosses", ["nature", "fantasy"], 95, 1.75],
  ["ex_boss_pharaoh", "Obsidian Sphinx Boss", "enemy", "box", "shooter", "#ca8a04", "#22d3ee", "Solar temple laser guardian", ["boss", "desert", "temple", "sphinx"], "turret", "Bosses", ["desert", "fantasy"], 75, 1.75],
  ["ex_boss_frostlord", "Glacial Sovereign Boss", "enemy", "sprite_hero", "enemy_chase", "#0284c7", "#f8fafc", "Crowned frost citadel boss", ["boss", "ice", "snow", "king"], "knight", "Bosses", ["snow", "fantasy"], 95, 1.7],
  ["ex_boss_core", "Ember Aether Core Boss", "shooter", "sphere", "shooter", "#dc2626", "#facc15", "Floating final magma reactor boss", ["boss", "final", "lava", "core"], "fireball", "Bosses", ["dungeon", "fantasy"], 80, 1.9],
  ["ex_bot_harvester", "Crop Harvester Bot", "prop", "box", "none", "#22c55e", "#facc15", "Friendly farm utility droid", ["robot", "bot", "farm", "scifi"], "bot", "Robots", ["scifi", "nature"], 0, 1],
  ["ex_bot_warden", "Cyber Warden", "enemy", "box", "enemy_patrol", "#1e293b", "#f43f5e", "Armored neon corridor patroller", ["robot", "guard", "scifi", "cyber"], "bot", "Robots", ["scifi", "urban"], 115, 1.15],
  ["ex_bot_railgun", "Rail Sentry Pod", "shooter", "cylinder", "shooter", "#0284c7", "#38bdf8", "High-tech plasma tripod turret", ["turret", "laser", "scifi", "shooter"], "turret", "Robots", ["scifi"], 0, 1.05],
  ["ex_cre_turtle", "Mossback Tortoise", "platform", "box", "none", "#3f6212", "#a3e635", "Giant rideable shell platform", ["turtle", "nature", "platform", "animal"], "rock", "Creatures", ["nature", "fantasy"], 0, 1.3],
  ["ex_cre_kraken", "Reef Tentacle", "obstacle", "cylinder", "none", "#7e22ce", "#f472b6", "Undersea hazard tentacle", ["ocean", "underwater", "kraken", "hazard"], "slime", "Monsters", ["nature", "fantasy"], 0, 1.2],
  ["ex_cre_jelly", "Neon Jellyfish", "enemy", "sphere", "enemy_patrol", "#ec4899", "#67e8f9", "Glowing underwater floater", ["jellyfish", "ocean", "underwater", "glow"], "ghost", "Monsters", ["nature", "fantasy"], 85, 0.95],
  ["ex_npc_scribe", "Rune Scribe", "prop", "sprite_hero", "none", "#0ea5e9", "#fde047", "Teaches upgrades & skills", ["npc", "magic", "rune", "upgrade"], "wizard", "NPCs", ["fantasy", "medieval"], 0, 1],
  ["ex_npc_pilot", "Starship Ace NPC", "prop", "sprite_hero", "none", "#ef4444", "#e2e8f0", "Hangar flight mission briefer", ["npc", "pilot", "scifi", "space"], "npc", "NPCs", ["scifi"], 0, 1],
  ["ex_cre_slime_royal", "Azure Jelly Cube", "enemy", "box", "enemy_patrol", "#06b6d4", "#cffafe", "Translucent crystal slime", ["slime", "crystal", "enemy"], "slime", "Monsters", ["fantasy", "dungeon"], 105, 1],
  ["ex_cre_boar", "Tusked Boar", "enemy", "box", "enemy_chase", "#78350f", "#fde68a", "Charging woodland boar", ["boar", "animal", "forest", "enemy"], "dog", "Creatures", ["nature", "medieval"], 150, 1.1],
  ["ex_cre_gargoyle", "Roof Gargoyle", "shooter", "box", "shooter", "#475569", "#f43f5e", "Awakening stone gargoyle", ["gargoyle", "castle", "medieval", "enemy"], "bat", "Monsters", ["medieval", "dungeon"], 0, 1.15],
].map(([id, label, kind, shape, behavior, color, secondaryColor, description, tags, iconGlyph, subCategory, themes, speed, sizeScale]) =>
  makeItem(
    id as string,
    label as string,
    "characters_enemies",
    subCategory as string,
    kind as ObjectKind,
    shape as ObjectShape,
    behavior as ExtraAssetSpec["behavior"],
    color as string,
    secondaryColor as string,
    description as string,
    tags as string[],
    iconGlyph as AssetIconGlyph,
    {
      themes: themes as AssetTheme[],
      speed: speed as number,
      sizeScale: sizeScale as number,
      genres: ["rpg", "action", "platformer"],
    },
  ),
);

// 2. MODULAR ARCHITECTURE & PLATFORMS (64)
const EXTRA_ARCHITECTURE: ExtraAssetSpec[] = [
  ["ex_arch_castle_wall", "Castle Stone Wall", "platform", "box", "platform", "#64748b", "#94a3b8", "Solid medieval ashlar wall", ["castle", "wall", "stone", "medieval", "modular"], "platform_stone", "Medieval Architecture", "stone", ["medieval", "dungeon"]],
  ["ex_arch_battlement", "Castle Battlement", "platform", "box", "platform", "#475569", "#cbd5e1", "Crenellated parapet rampart", ["castle", "roof", "medieval", "parapet"], "platform_stone", "Medieval Architecture", "stone", ["medieval"]],
  ["ex_arch_tower_cap", "Wizard Spire Roof", "prop", "cylinder", "none", "#1d4ed8", "#facc15", "Pointed blue slate tower cap", ["tower", "roof", "castle", "wizard"], "house", "Medieval Architecture", "stone", ["medieval", "fantasy"]],
  ["ex_arch_oak_beam", "Oak Timber Beam", "platform", "box", "platform", "#92400e", "#d97706", "Sturdy tavern & bridge timber", ["wood", "plank", "beam", "medieval", "bridge"], "bridge", "Medieval Architecture", "wood", ["medieval", "nature"]],
  ["ex_arch_wood_floor", "Oak Floor Deck", "platform", "box", "platform", "#b45309", "#f59e0b", "Warm hardwood plank deck", ["wood", "floor", "deck", "tavern", "house"], "platform_box", "Medieval Architecture", "wood", ["medieval", "urban"]],
  ["ex_arch_stone_arch", "Gothic Stone Arch", "prop", "bridge", "none", "#64748b", "#cbd5e1", "Carved vaulted doorway arch", ["arch", "door", "castle", "dungeon"], "bridge", "Medieval Architecture", "stone", ["medieval", "dungeon"]],
  ["ex_arch_portcullis", "Iron Gate Portcullis", "obstacle", "fence", "none", "#334155", "#94a3b8", "Heavy castle iron gate bars", ["gate", "castle", "iron", "door", "dungeon"], "fence", "Medieval Architecture", "metal", ["medieval", "dungeon"]],
  ["ex_arch_cobble", "Mossy Cobble Slab", "platform", "box", "platform", "#52525b", "#4ade80", "Weathered ruin floor block", ["ruins", "cobble", "moss", "stone"], "platform_stone", "Dungeon & Ruins", "stone", ["dungeon", "nature"]],
  ["ex_arch_crypt_pillar", "Crypt Fluted Pillar", "platform", "cylinder", "platform", "#475569", "#94a3b8", "Tall carved dungeon column", ["pillar", "column", "dungeon", "ruins"], "platform_stone", "Dungeon & Ruins", "stone", ["dungeon", "medieval"]],
  ["ex_arch_temple_pillar", "Sandstone Temple Pillar", "platform", "cylinder", "platform", "#d97706", "#fde68a", "Sun-bleached desert column", ["desert", "temple", "pillar", "sand"], "platform_sand", "Dungeon & Ruins", "sand", ["desert", "fantasy"]],
  ["ex_arch_temple_step", "Sandstone Step Block", "platform", "box", "platform", "#f59e0b", "#fef3c7", "Carved pyramid terrace block", ["sandstone", "pyramid", "desert", "platform"], "platform_sand", "Dungeon & Ruins", "sand", ["desert"]],
  ["ex_arch_obsid_slab", "Obsidian Tile Slab", "platform", "box", "platform", "#1e1b4b", "#a855f7", "Dark glowing rune stone floor", ["obsidian", "dark", "dungeon", "rune"], "platform_stone", "Dungeon & Ruins", "stone", ["dungeon", "fantasy"]],
  ["ex_arch_lava_bridge", "Basalt Magma Span", "platform", "bridge", "platform", "#292524", "#ef4444", "Scorched stone bridge over magma", ["lava", "bridge", "volcano", "stone"], "bridge", "Dungeon & Ruins", "lava", ["dungeon", "fantasy"]],
  ["ex_arch_scifi_floor", "Alloy Deck Plating", "platform", "box", "platform", "#334155", "#38bdf8", "Modular starship floor panel", ["scifi", "metal", "floor", "space", "panel"], "platform_box", "Sci-Fi Architecture", "metal", ["scifi"]],
  ["ex_arch_scifi_wall", "Bulkhead Hull Wall", "platform", "box", "platform", "#1e293b", "#64748b", "Reinforced titanium corridor wall", ["scifi", "wall", "metal", "corridor", "space"], "platform_box", "Sci-Fi Architecture", "metal", ["scifi"]],
  ["ex_arch_neon_trim", "Cyber Neon Trim Floor", "platform", "box", "platform", "#0f172a", "#22d3ee", "Glowing cyan circuit walkway", ["neon", "cyber", "scifi", "walkway"], "conveyor", "Sci-Fi Architecture", "metal", ["scifi", "urban"]],
  ["ex_arch_holo_bridge", "Holo Light Bridge", "platform", "bridge", "platform", "#06b6d4", "#a5f3fc", "Translucent energy walkway", ["holo", "bridge", "scifi", "energy"], "bridge", "Sci-Fi Architecture", "metal", ["scifi"]],
  ["ex_arch_airlock", "Airlock Blast Door", "platform", "box", "platform", "#475569", "#f97316", "Hazard-striped station hatch", ["airlock", "door", "scifi", "space"], "platform_box", "Sci-Fi Architecture", "metal", ["scifi"]],
  ["ex_arch_forcefield", "Plasma Barrier Gate", "obstacle", "fence", "none", "#ec4899", "#22d3ee", "Glowing security energy shield", ["forcefield", "laser", "scifi", "barrier"], "fence", "Sci-Fi Architecture", "metal", ["scifi"]],
  ["ex_arch_elev_lift", "Starbase Lift Pad", "mover", "box", "mover", "#0ea5e9", "#f8fafc", "Smooth gliding metal elevator", ["elevator", "lift", "mover", "scifi"], "mover", "Sci-Fi Architecture", "metal", ["scifi"]],
  ["ex_arch_ice_bridge", "Crystal Ice Span", "platform", "ice", "platform", "#7dd3fc", "#ffffff", "Slick frozen bridge ledge", ["ice", "snow", "bridge", "frozen"], "platform_ice", "Biomes & Terrain", "snow", ["snow"]],
  ["ex_arch_snow_shelf", "Packed Snow Shelf", "platform", "box", "platform", "#e2e8f0", "#93c5fd", "Soft alpine snow ledge", ["snow", "ledge", "platform", "winter"], "platform_ice", "Biomes & Terrain", "snow", ["snow"]],
  ["ex_arch_leaf_canopy", "Canopy Branch Pad", "platform", "box", "platform", "#15803d", "#86efac", "Bouncy treetop platform", ["forest", "tree", "canopy", "platform"], "platform_grass", "Biomes & Terrain", "grass", ["nature", "fantasy"]],
  ["ex_arch_sky_tile", "Aether Cloud Slab", "platform", "box", "platform", "#f8fafc", "#bae6fd", "Solid sunlit sky island tile", ["cloud", "sky", "island", "platform"], "platform_ice", "Biomes & Terrain", "snow", ["fantasy"]],
  ["ex_arch_stair_stone", "Stone Staircase Block", "platform", "box", "platform", "#94a3b8", "#e2e8f0", "Modular stepped stone block", ["stairs", "stone", "castle", "ramp"], "platform_stone", "Medieval Architecture", "stone", ["medieval", "dungeon"]],
  ["ex_arch_stair_wood", "Wooden Loft Ladder", "platform", "fence", "platform", "#92400e", "#fcd34d", "Climbable timber rung step", ["ladder", "wood", "climb", "platform"], "fence", "Medieval Architecture", "wood", ["medieval", "urban"]],
  ["ex_arch_dock_pier", "Harbor Timber Pier", "platform", "bridge", "platform", "#78350f", "#cbd5e1", "Waterfront wooden walkway dock", ["dock", "pier", "water", "wood"], "bridge", "Medieval Architecture", "wood", ["nature", "medieval"]],
  ["ex_arch_metal_catwalk", "Steel Catwalk Grate", "platform", "bridge", "platform", "#475569", "#f59e0b", "Industrial factory catwalk", ["catwalk", "metal", "factory", "urban"], "bridge", "Sci-Fi Architecture", "metal", ["urban", "scifi"]],
  ["ex_arch_city_asphalt", "Urban Street Slab", "platform", "box", "platform", "#1f2937", "#facc15", "Dashed road pavement tile", ["road", "street", "city", "urban"], "platform_stone", "Urban & Modern", "stone", ["urban"]],
  ["ex_arch_city_sidewalk", "Brick Sidewalk Curb", "platform", "box", "platform", "#9ca3af", "#f3f4f6", "Clean city curb walkway", ["sidewalk", "city", "urban", "platform"], "platform_stone", "Urban & Modern", "stone", ["urban"]],
  ["ex_arch_brick_red", "Classic Red Brick", "platform", "box", "platform", "#b91c1c", "#fca5a5", "Breakable or solid brick block", ["brick", "retro", "platformer", "mario-like"], "breakable", "Retro & Arcade", "stone", ["retro", "urban"]],
  ["ex_arch_question_tile", "Mystery Bonus Block", "platform", "breakable", "platform", "#f59e0b", "#fef08a", "Classic golden surprise block", ["bonus", "retro", "block", "platformer"], "breakable", "Retro & Arcade", "metal", ["retro"]],
  ["ex_arch_moss_wall", "Ancient Vine Wall", "platform", "box", "platform", "#3f6212", "#475569", "Overgrown jungle temple wall", ["jungle", "vine", "temple", "wall"], "platform_grass", "Dungeon & Ruins", "grass", ["nature", "dungeon"]],
  ["ex_arch_crystal_ledge", "Amethyst Cave Ledge", "platform", "crystal", "platform", "#9333ea", "#e9d5ff", "Glowing cavern crystal platform", ["crystal", "cave", "gem", "platform"], "gem", "Dungeon & Ruins", "stone", ["fantasy", "dungeon"]],
  ["ex_arch_bounce_mushroom", "Spring Toadstool Cap", "platform", "spring", "platform", "#ec4899", "#fdf2f8", "Bouncy giant forest mushroom cap", ["mushroom", "bounce", "spring", "forest"], "spring", "Biomes & Terrain", "grass", ["nature", "fantasy"]],
  ["ex_arch_conv_gold", "Turbo Boost Pad", "platform", "conveyor", "platform", "#facc15", "#0ea5e9", "High-speed forward accelerator pad", ["boost", "conveyor", "speed", "pad"], "conveyor", "Sci-Fi Architecture", "metal", ["scifi", "retro"]],
  ["ex_arch_terrain_meadow", "Rolling Meadow Turf", "terrain", "terrain", "none", "#16a34a", "#4ade80", "Broad sculpted grassy hillside", ["meadow", "grass", "terrain", "hills"], "terrain", "Biomes & Terrain", "grass", ["nature"]],
  ["ex_arch_terrain_dunes", "Rolling Desert Dunes", "terrain", "terrain", "none", "#d97706", "#fde68a", "Golden desert sand terrain", ["desert", "sand", "terrain", "dunes"], "terrain", "Biomes & Terrain", "sand", ["desert"]],
  ["ex_arch_terrain_tundra", "Arctic Tundra Ridge", "terrain", "terrain", "none", "#e2e8f0", "#7dd3fc", "Snow-blanketed mountain floor", ["snow", "tundra", "terrain", "winter"], "terrain", "Biomes & Terrain", "snow", ["snow"]],
  ["ex_arch_terrain_volcano", "Charred Caldera Floor", "terrain", "terrain", "none", "#292524", "#dc2626", "Dark basalt volcanic ground", ["volcano", "lava", "basalt", "terrain"], "terrain", "Biomes & Terrain", "lava", ["dungeon"]],
  ["ex_arch_water_lagoon", "Crystal Lagoon Water", "water", "water", "none", "#06b6d4", "#cffafe", "Animated clear tropical water", ["water", "lagoon", "ocean", "waves"], "water", "Biomes & Terrain", "snow", ["nature"]],
  ["ex_arch_water_swamp", "Mystic Marsh Pool", "water", "water", "none", "#3f6212", "#bef264", "Misty enchanted swamp water", ["water", "swamp", "marsh", "forest"], "water", "Biomes & Terrain", "grass", ["nature", "fantasy"]],
  ["ex_arch_mat_grass", "PBR Grass Material Tile", "platform", "box", "platform", "#22c55e", "#15803d", "Procedural normal/AO grass block", ["material", "pbr", "grass", "texture"], "platform_grass", "Materials & Surfaces", "grass", ["nature"]],
  ["ex_arch_mat_stone", "PBR Stone Material Tile", "platform", "box", "platform", "#64748b", "#334155", "Procedural normal/AO stone block", ["material", "pbr", "stone", "texture"], "platform_stone", "Materials & Surfaces", "stone", ["medieval"]],
  ["ex_arch_mat_wood", "PBR Wood Material Tile", "platform", "box", "platform", "#92400e", "#78350f", "Procedural grain timber block", ["material", "pbr", "wood", "texture"], "platform_box", "Materials & Surfaces", "wood", ["medieval"]],
  ["ex_arch_mat_metal", "PBR Brushed Metal Tile", "platform", "box", "platform", "#94a3b8", "#475569", "Procedural brushed steel plate", ["material", "pbr", "metal", "texture"], "platform_box", "Materials & Surfaces", "metal", ["scifi"]],
  ["ex_arch_mat_sand", "PBR rippled Sand Tile", "platform", "box", "platform", "#eab308", "#a16207", "Procedural dune ripple block", ["material", "pbr", "sand", "texture"], "platform_sand", "Materials & Surfaces", "sand", ["desert"]],
  ["ex_arch_mat_snow", "PBR Sparkle Snow Tile", "platform", "box", "platform", "#f1f5f9", "#cbd5e1", "Procedural frosty snow block", ["material", "pbr", "snow", "texture"], "platform_ice", "Materials & Surfaces", "snow", ["snow"]],
  ["ex_arch_mat_lava", "PBR Molten Crust Tile", "obstacle", "lava", "none", "#dc2626", "#facc15", "Procedural glowing lava crust", ["material", "pbr", "lava", "texture"], "platform_lava", "Materials & Surfaces", "lava", ["dungeon"]],
  ["ex_arch_tower_keep", "Castle Keep Tower", "prop", "house", "none", "#64748b", "#1d4ed8", "Tall fortified castle keep", ["castle", "keep", "house", "medieval"], "house", "Medieval Architecture", "stone", ["medieval"]],
  ["ex_arch_inn_cottage", "Timber Village Inn", "prop", "house", "none", "#fef3c7", "#92400e", "Cozy thatched-roof village inn", ["house", "inn", "tavern", "village"], "house", "Medieval Architecture", "wood", ["medieval", "nature"]],
  ["ex_arch_dojo_hall", "Crimson Dojo Hall", "prop", "house", "none", "#b91c1c", "#1e293b", "Curved roof martial arts dojo", ["dojo", "house", "building", "ninja"], "house", "Medieval Architecture", "wood", ["medieval"]],
  ["ex_arch_scifi_dome", "Bio-Dome Habitat", "prop", "house", "none", "#38bdf8", "#e2e8f0", "Glass geodesic colony dome", ["dome", "scifi", "base", "space"], "house", "Sci-Fi Architecture", "metal", ["scifi"]],
  ["ex_arch_city_loft", "Metro Apartment Block", "prop", "house", "none", "#475569", "#facc15", "Lit windows city building", ["city", "building", "urban", "house"], "house", "Urban & Modern", "stone", ["urban"]],
  ["ex_arch_windmill", "Countryside Windmill", "prop", "house", "none", "#f5f5f4", "#b45309", "Spinning grain mill tower", ["windmill", "farm", "medieval", "house"], "house", "Medieval Architecture", "wood", ["medieval", "nature"]],
  ["ex_arch_tent_camp", "Expedition Tent", "prop", "house", "none", "#0ea5e9", "#f8fafc", "Traveler canvas campsite tent", ["tent", "camp", "adventure", "prop"], "house", "Nature & Camp", "wood", ["nature", "desert"]],
  ["ex_arch_pyramid_shrine", "Desert Sun Shrine", "prop", "house", "none", "#d97706", "#facc15", "Ancient stepped sandstone shrine", ["pyramid", "temple", "desert", "shrine"], "house", "Dungeon & Ruins", "sand", ["desert"]],
  ["ex_arch_ice_igloo", "Glacier Igloo Dome", "prop", "house", "none", "#e0f2fe", "#38bdf8", "Cozy snow-block shelter", ["igloo", "snow", "winter", "house"], "house", "Biomes & Terrain", "snow", ["snow"]],
  ["ex_arch_forge_smithy", "Open Forge Smithy", "prop", "house", "none", "#44403c", "#f97316", "Glowing stone blacksmith hearth", ["forge", "smithy", "castle", "fire"], "house", "Medieval Architecture", "stone", ["medieval"]],
  ["ex_arch_drawbridge", "Castle Drawbridge", "mover", "bridge", "mover", "#78350f", "#94a3b8", "Moving wooden castle bridge", ["bridge", "castle", "mover", "medieval"], "bridge", "Medieval Architecture", "wood", ["medieval"]],
  ["ex_arch_sky_gate", "Aether Portal Arch", "goal", "crystal", "goal", "#38bdf8", "#a855f7", "Glowing level exit archway", ["portal", "goal", "gate", "arch"], "portal", "Dungeon & Ruins", "stone", ["fantasy"]],
  ["ex_arch_glass_panel", "Crystal Window Wall", "platform", "ice", "platform", "#bae6fd", "#ffffff", "Sleek clear glass partition", ["glass", "scifi", "window", "urban"], "platform_ice", "Sci-Fi Architecture", "metal", ["scifi", "urban"]],
  ["ex_arch_ramp_sand", "Dune Slope Bridge", "platform", "bridge", "platform", "#fbbf24", "#92400e", "Angled desert stone ramp", ["ramp", "desert", "bridge", "platform"], "platform_sand", "Dungeon & Ruins", "sand", ["desert"]],
  ["ex_arch_rune_obelisk", "Ancient Rune Obelisk", "prop", "cylinder", "none", "#334155", "#22d3ee", "Tall monolith etched with glowing runes", ["obelisk", "rune", "magic", "monument"], "crystal", "Dungeon & Ruins", "stone", ["fantasy", "dungeon"]],
].map(([id, label, kind, shape, behavior, color, secondaryColor, description, tags, iconGlyph, subCategory, surfaceKind, themes]) =>
  makeItem(
    id as string,
    label as string,
    "platforms_terrain",
    subCategory as string,
    kind as ObjectKind,
    shape as ObjectShape,
    behavior as ExtraAssetSpec["behavior"],
    color as string,
    secondaryColor as string,
    description as string,
    tags as string[],
    iconGlyph as AssetIconGlyph,
    {
      surfaceKind: surfaceKind as MaterialSurfaceKind,
      themes: themes as AssetTheme[],
      genres: ["platformer", "rpg", "sandbox"],
    },
  ),
);

// 3. NATURE, TREES, PLANTS & PROPS / FURNITURE (82)
const EXTRA_PROPS_NATURE: ExtraAssetSpec[] = [
  ["ex_nat_oak", "Ancient Oak Tree", "prop", "tree", "none", "#15803d", "#78350f", "Lush broad-canopy forest oak", ["tree", "oak", "forest", "nature", "wind"], "tree", "Trees & Foliage", "wood", ["nature"]],
  ["ex_nat_sakura", "Cherry Blossom Tree", "prop", "tree", "none", "#f472b6", "#78350f", "Pink spring sakura petals tree", ["tree", "sakura", "cherry", "pink", "nature"], "tree", "Trees & Foliage", "wood", ["nature", "fantasy"]],
  ["ex_nat_autumn_maple", "Autumn Maple Tree", "prop", "tree", "none", "#ea580c", "#78350f", "Golden-amber fall foliage tree", ["tree", "autumn", "orange", "nature"], "tree", "Trees & Foliage", "wood", ["nature"]],
  ["ex_nat_frost_pine", "Snowy Pine Tree", "prop", "tree", "none", "#0ea5e9", "#f8fafc", "Snow-dusted winter evergreen", ["tree", "snow", "pine", "winter"], "tree", "Trees & Foliage", "snow", ["snow", "nature"]],
  ["ex_nat_willow", "Mystic Willow Tree", "prop", "tree", "none", "#14b8a6", "#4c1d95", "Drooping glowing fantasy willow", ["tree", "willow", "fantasy", "magic"], "tree", "Trees & Foliage", "wood", ["fantasy", "nature"]],
  ["ex_nat_dead_tree", "Twisted Crypt Tree", "prop", "tree", "none", "#475569", "#1e293b", "Bare spooky silhouette tree", ["tree", "spooky", "dungeon", "ruins"], "tree", "Trees & Foliage", "wood", ["dungeon"]],
  ["ex_nat_palm_twin", "Oasis Twin Palm", "prop", "tree", "none", "#22c55e", "#b45309", "Tropical curving oasis palm", ["palm", "desert", "beach", "tree"], "palm", "Trees & Foliage", "wood", ["desert", "nature"]],
  ["ex_nat_bamboo", "Bamboo Grove Stalks", "prop", "cylinder", "none", "#84cc16", "#166534", "Tall segmented green bamboo", ["bamboo", "forest", "nature", "plant"], "tree", "Trees & Foliage", "wood", ["nature"]],
  ["ex_nat_cactus", "Saguaro Cactus", "obstacle", "cylinder", "obstacle", "#16a34a", "#bbf7d0", "Prickly desert saguaro hazard", ["cactus", "desert", "hazard", "nature"], "tree", "Trees & Foliage", "grass", ["desert"]],
  ["ex_nat_mushroom_red", "Red Toadstool", "prop", "bush", "none", "#ef4444", "#fef2f2", "Spotted forest fairy mushroom", ["mushroom", "forest", "cozy", "nature"], "flower", "Trees & Foliage", "grass", ["nature", "fantasy"]],
  ["ex_nat_mushroom_glow", "Bioluminescent Shroom", "prop", "bush", "none", "#22d3ee", "#6366f1", "Glowing cavern fungus cluster", ["mushroom", "glow", "cave", "magic"], "flower", "Trees & Foliage", "stone", ["dungeon", "fantasy"]],
  ["ex_nat_fern", "Jungle Fern Clump", "prop", "bush", "none", "#22c55e", "#14532d", "Swaying leafy forest fern", ["fern", "bush", "forest", "nature"], "bush", "Trees & Foliage", "grass", ["nature"]],
  ["ex_nat_sunflower", "Golden Sunflower", "prop", "flower", "none", "#facc15", "#78350f", "Tall sunny meadow blossom", ["flower", "sunflower", "meadow", "cozy"], "flower", "Trees & Foliage", "grass", ["nature"]],
  ["ex_nat_lavender", "Mystic Lavender Patch", "prop", "flower", "none", "#a855f7", "#22c55e", "Fragrant purple herb cluster", ["flower", "lavender", "nature", "cozy"], "flower", "Trees & Foliage", "grass", ["nature", "fantasy"]],
  ["ex_nat_lilypad", "Pond Lily Pad", "platform", "bush", "platform", "#22c55e", "#f472b6", "Floating waterlily stepping pad", ["lily", "pond", "water", "nature"], "bush", "Trees & Foliage", "grass", ["nature"]],
  ["ex_nat_coral_fan", "Reef Coral Fan", "prop", "bush", "none", "#fb7185", "#facc15", "Colorful underwater sea coral", ["coral", "ocean", "underwater", "nature"], "flower", "Trees & Foliage", "stone", ["nature"]],
  ["ex_nat_boulder_moss", "Mossy Granite Boulder", "prop", "rock", "none", "#64748b", "#4ade80", "Rounded lichen-covered rock", ["rock", "boulder", "moss", "nature"], "rock", "Rocks & Crystals", "stone", ["nature"]],
  ["ex_nat_ice_spike_rock", "Glacial Ice Spire", "prop", "crystal", "none", "#7dd3fc", "#ffffff", "Translucent frozen spire formation", ["ice", "crystal", "snow", "rock"], "gem", "Rocks & Crystals", "snow", ["snow"]],
  ["ex_nat_amber_crystal", "Aether Crystal Cluster", "prop", "crystal", "none", "#38bdf8", "#facc15", "Glowing crystal shard cluster", ["crystal", "aether", "gem", "rock"], "gem", "Rocks & Crystals", "stone", ["fantasy"]],
  ["ex_nat_stalagmite", "Cavern Stalagmite", "prop", "rock", "none", "#475569", "#94a3b8", "Jagged cave floor limestone", ["cave", "rock", "dungeon", "stone"], "rock", "Rocks & Crystals", "stone", ["dungeon"]],
  ["ex_nat_basalt_hex", "Basalt Column Cluster", "platform", "cylinder", "platform", "#292524", "#57534e", "Hexagonal volcanic stepping stone", ["basalt", "volcano", "rock", "platform"], "rock", "Rocks & Crystals", "stone", ["dungeon"]],
  ["ex_prop_campfire", "Crackling Campfire", "prop", "fx_fire", "none", "#f97316", "#78350f", "Warm logs & glowing hearth fire", ["campfire", "fire", "camp", "cozy", "light"], "fx_fire", "Village & Camp Props", "wood", ["nature", "medieval"]],
  ["ex_prop_torch_wall", "Iron Wall Torch", "light", "light_point", "none", "#fb923c", "#475569", "Flickering dungeon sconce light", ["torch", "fire", "dungeon", "castle", "light"], "light_point", "Village & Camp Props", "metal", ["dungeon", "medieval"]],
  ["ex_prop_lantern_post", "Town Iron Lamp Post", "light", "light_point", "none", "#fde047", "#1e293b", "Warm glowing village streetlamp", ["lamp", "lantern", "street", "town", "light"], "light_point", "Village & Camp Props", "metal", ["medieval", "urban"]],
  ["ex_prop_signpost", "Wooden Trail Sign", "prop", "box", "none", "#b45309", "#fef3c7", "Pointing crossroads wooden sign", ["sign", "trail", "wood", "quest"], "sign", "Village & Camp Props", "wood", ["nature", "medieval"]],
  ["ex_prop_well", "Cobblestone Town Well", "prop", "cylinder", "none", "#64748b", "#0ea5e9", "Classic stone village water well", ["well", "village", "stone", "water"], "barrel", "Village & Camp Props", "stone", ["medieval"]],
  ["ex_prop_wagon", "Merchant Supply Cart", "prop", "car", "none", "#92400e", "#fef3c7", "Covered wooden trade wagon", ["wagon", "cart", "medieval", "village"], "car", "Village & Camp Props", "wood", ["medieval"]],
  ["ex_prop_anvil", "Blacksmith Anvil", "prop", "box", "none", "#334155", "#94a3b8", "Forged iron weapon-craft anvil", ["anvil", "forge", "blacksmith", "metal"], "sprite_crate", "Village & Camp Props", "metal", ["medieval"]],
  ["ex_prop_cauldron", "Bubbling Alchemy Pot", "prop", "barrel", "none", "#1e293b", "#22c55e", "Simmering iron witch cauldron", ["cauldron", "potion", "magic", "alchemy"], "barrel", "Furniture & Interior", "metal", ["fantasy", "dungeon"]],
  ["ex_prop_oak_table", "Tavern Oak Table", "prop", "box", "none", "#92400e", "#d97706", "Sturdy wooden dining table", ["table", "furniture", "tavern", "wood"], "platform_box", "Furniture & Interior", "wood", ["medieval"]],
  ["ex_prop_oak_chair", "Wooden Stool & Chair", "prop", "box", "none", "#b45309", "#fcd34d", "Carved tavern seat", ["chair", "furniture", "tavern", "wood"], "sprite_crate", "Furniture & Interior", "wood", ["medieval"]],
  ["ex_prop_bookshelf", "Scholar Bookshelf", "prop", "box", "none", "#78350f", "#f87171", "Tall shelf packed with tomes", ["bookshelf", "books", "library", "furniture"], "sprite_crate", "Furniture & Interior", "wood", ["medieval", "fantasy"]],
  ["ex_prop_throne", "Royal Velvet Throne", "prop", "box", "none", "#dc2626", "#facc15", "Ornate gold & crimson king seat", ["throne", "castle", "king", "royal"], "house", "Furniture & Interior", "metal", ["medieval", "fantasy"]],
  ["ex_prop_bedroll", "Cozy Camp Bedroll", "prop", "box", "none", "#0284c7", "#f8fafc", "Rolled wool sleeping mat", ["bed", "camp", "cozy", "prop"], "platform_box", "Furniture & Interior", "wood", ["nature", "medieval"]],
  ["ex_prop_banner_gold", "Golden Sun Banner", "prop", "sprite_flag", "none", "#f59e0b", "#fef08a", "Tall castle courtyard pennant", ["banner", "flag", "castle", "medieval"], "flag", "Village & Camp Props", "wood", ["medieval"]],
  ["ex_prop_banner_blue", "Azure Knight Banner", "prop", "sprite_flag", "none", "#2563eb", "#e2e8f0", "Heraldic fortress wall banner", ["banner", "flag", "knight", "castle"], "flag", "Village & Camp Props", "wood", ["medieval"]],
  ["ex_prop_statue_hero", "Guardian Stone Statue", "prop", "box", "none", "#94a3b8", "#e2e8f0", "Carved ancient hero monument", ["statue", "stone", "monument", "ruins"], "knight", "Village & Camp Props", "stone", ["medieval", "fantasy"]],
  ["ex_prop_fountain", "Marble Plaza Fountain", "prop", "water", "none", "#cbd5e1", "#38bdf8", "Tiered town courtyard fountain", ["fountain", "water", "town", "stone"], "water", "Village & Camp Props", "stone", ["medieval", "urban"]],
  ["ex_prop_windmill_sails", "Spinning Mill Wheel", "prop", "saw", "none", "#b45309", "#fef3c7", "Rotating wooden wind wheel", ["wheel", "mill", "spin", "wood"], "saw", "Village & Camp Props", "wood", ["medieval"]],
  ["ex_prop_hay_bale", "Golden Hay Bale", "prop", "sprite_crate", "none", "#eab308", "#fef08a", "Stacked farm harvest straw bale", ["hay", "farm", "cozy", "prop"], "sprite_crate", "Village & Camp Props", "grass", ["nature", "medieval"]],
  ["ex_prop_mailbox", "Cozy Post Mailbox", "prop", "box", "none", "#2563eb", "#ef4444", "Village & suburban letterbox", ["mailbox", "cozy", "town", "urban"], "sign", "Urban & Street Props", "metal", ["urban", "nature"]],
  ["ex_prop_bench", "Park Iron Bench", "prop", "box", "none", "#78350f", "#334155", "Slatted park garden seat", ["bench", "park", "urban", "prop"], "platform_box", "Urban & Street Props", "wood", ["urban", "nature"]],
  ["ex_prop_vending", "Neon Drink Machine", "prop", "box", "none", "#ef4444", "#38bdf8", "Glowing urban vending machine", ["vending", "neon", "urban", "cyber"], "house", "Urban & Street Props", "metal", ["urban", "scifi"]],
  ["ex_prop_arcade_cab", "Retro Arcade Cabinet", "prop", "box", "none", "#7c3aed", "#22d3ee", "Glowing CRT arcade game unit", ["arcade", "retro", "neon", "game"], "bot", "Urban & Street Props", "metal", ["retro", "urban"]],
  ["ex_prop_holo_table", "Starship Holo-Table", "prop", "cylinder", "none", "#1e293b", "#22d3ee", "Projected 3D star-map console", ["holo", "scifi", "console", "space"], "light_point", "Sci-Fi Props", "metal", ["scifi"]],
  ["ex_prop_cryo_pod", "Cryo Stasis Capsule", "prop", "cylinder", "none", "#0284c7", "#a5f3fc", "Illuminated bio-stasis chamber", ["cryo", "pod", "scifi", "space"], "powerup", "Sci-Fi Props", "metal", ["scifi"]],
  ["ex_prop_cargo_crate", "Titanium Cargo Pod", "platform", "sprite_crate", "platform", "#475569", "#f97316", "Heavy industrial freight box", ["crate", "cargo", "scifi", "box"], "sprite_crate", "Sci-Fi Props", "metal", ["scifi", "urban"]],
  ["ex_prop_barrel_oil", "Steel Fuel Drum", "prop", "barrel", "none", "#0ea5e9", "#e2e8f0", "Ribbed blue metal storage drum", ["barrel", "fuel", "metal", "urban"], "barrel", "Sci-Fi Props", "metal", ["urban", "scifi"]],
  ["ex_prop_radar_dish", "Comms Radar Dish", "prop", "cylinder", "none", "#cbd5e1", "#38bdf8", "Spinning outpost scanner dish", ["radar", "scifi", "dish", "space"], "turret", "Sci-Fi Props", "metal", ["scifi"]],
  ["ex_prop_server_rack", "Quantum Server Tower", "prop", "box", "none", "#0f172a", "#10b981", "Blinking LED mainframe cabinet", ["server", "scifi", "cyber", "tech"], "bot", "Sci-Fi Props", "metal", ["scifi"]],
  ["ex_prop_pottery", "Terracotta Clay Jar", "prop", "barrel", "none", "#c2410c", "#fed7aa", "Ancient painted desert amphora", ["jar", "pot", "desert", "ruins"], "barrel", "Village & Camp Props", "sand", ["desert", "medieval"]],
  ["ex_prop_tombstone", "Mossy Memorial Stone", "prop", "box", "none", "#64748b", "#94a3b8", "Carved graveyard stone marker", ["grave", "spooky", "dungeon", "stone"], "sign", "Dungeon & Ruins", "stone", ["dungeon"]],
  ["ex_prop_chain_post", "Castle Chain Bollard", "prop", "fence", "none", "#334155", "#64748b", "Iron bollard and hanging chain", ["chain", "iron", "castle", "fence"], "fence", "Village & Camp Props", "metal", ["medieval", "dungeon"]],
  ["ex_prop_target_dummy", "Training Straw Dummy", "prop", "box", "none", "#eab308", "#92400e", "Knight courtyard practice target", ["dummy", "training", "knight", "medieval"], "npc", "Village & Camp Props", "wood", ["medieval"]],
  ["ex_prop_weapon_rack", "Knight Weapon Rack", "prop", "fence", "none", "#78350f", "#cbd5e1", "Display rack of shields & blades", ["weapons", "sword", "rack", "medieval"], "fence", "Furniture & Interior", "wood", ["medieval"]],
  ["ex_prop_trophy_pedestal", "Marble Relic Pedestal", "prop", "cylinder", "none", "#e2e8f0", "#facc15", "Carved museum & temple stand", ["pedestal", "relic", "temple", "stone"], "trophy", "Furniture & Interior", "stone", ["fantasy", "desert"]],
  ["ex_prop_brazier", "Standing Fire Brazier", "light", "fx_fire", "none", "#475569", "#f97316", "Iron bowl burning warm embers", ["brazier", "fire", "temple", "light"], "fx_fire", "Village & Camp Props", "metal", ["dungeon", "desert"]],
  ["ex_prop_wheelbarrow", "Garden Wheelbarrow", "prop", "car", "none", "#16a34a", "#78350f", "Wooden farm soil cart", ["farm", "garden", "cozy", "wood"], "car", "Village & Camp Props", "wood", ["nature"]],
  ["ex_prop_scarecrow", "Meadow Scarecrow", "prop", "sprite_hero", "none", "#eab308", "#78350f", "Pumpkin-hat farm field guardian", ["scarecrow", "farm", "autumn", "cozy"], "npc", "Village & Camp Props", "wood", ["nature"]],
  ["ex_prop_beehive", "Wild Honey Hive", "prop", "barrel", "none", "#f59e0b", "#78350f", "Hanging golden woodland beehive", ["bee", "honey", "nature", "forest"], "barrel", "Trees & Foliage", "wood", ["nature"]],
  ["ex_prop_tentacle_arch", "Bramble Vine Arch", "prop", "bridge", "none", "#15803d", "#84cc16", "Overgrown twisted forest archway", ["vine", "arch", "forest", "nature"], "bridge", "Trees & Foliage", "wood", ["nature", "fantasy"]],
  ["ex_prop_totem_wood", "Carved Forest Totem", "prop", "cylinder", "none", "#92400e", "#22d3ee", "Runic wooden spirit totem pole", ["totem", "forest", "magic", "wood"], "barrel", "Village & Camp Props", "wood", ["fantasy", "nature"]],
  ["ex_prop_totem_sun", "Solar Obelisk Statue", "prop", "cylinder", "none", "#d97706", "#facc15", "Gilded desert guardian idol", ["totem", "desert", "sun", "gold"], "trophy", "Village & Camp Props", "sand", ["desert", "fantasy"]],
  ["ex_prop_snowman", "Jolly Frost Snowman", "prop", "sphere", "none", "#ffffff", "#f97316", "Carrot-nosed winter snowman", ["snowman", "snow", "winter", "cozy"], "yeti", "Biomes & Terrain", "snow", ["snow"]],
  ["ex_prop_sled_wood", "Alpine Wooden Sled", "prop", "boat", "none", "#b45309", "#ef4444", "Curved winter snow toboggan", ["sled", "snow", "winter", "wood"], "boat", "Village & Camp Props", "wood", ["snow"]],
  ["ex_prop_anchor", "Harbor Iron Anchor", "prop", "box", "none", "#334155", "#94a3b8", "Heavy coastal ship anchor prop", ["anchor", "sea", "pirate", "port"], "sprite_crate", "Village & Camp Props", "metal", ["medieval", "nature"]],
  ["ex_prop_buoy", "Harbor Marker Buoy", "prop", "cylinder", "none", "#ef4444", "#f8fafc", "Bobbing coastal channel marker", ["buoy", "water", "ocean", "sea"], "barrel", "Village & Camp Props", "metal", ["nature", "urban"]],
  ["ex_prop_compass_rose", "Stone Compass Plaza", "prop", "coin_disc", "none", "#94a3b8", "#f59e0b", "Inlaid marble town square seal", ["compass", "plaza", "stone", "hub"], "star", "Village & Camp Props", "stone", ["medieval", "fantasy"]],
  ["ex_prop_hourglass", "Mystic Sand Hourglass", "prop", "crystal", "none", "#facc15", "#38bdf8", "Gilded desert time monument", ["hourglass", "desert", "time", "magic"], "gem", "Village & Camp Props", "sand", ["desert", "fantasy"]],
  ["ex_prop_crystal_ball", "Oracle Scrying Orb", "prop", "sphere", "none", "#a855f7", "#e0f2fe", "Swirling arcane fortune orb", ["orb", "magic", "wizard", "crystal"], "gem", "Furniture & Interior", "stone", ["fantasy"]],
  ["ex_prop_scroll_desk", "Enchanted Map Desk", "prop", "box", "none", "#78350f", "#fde68a", "Parchment scroll & quill desk", ["desk", "map", "rpg", "furniture"], "platform_box", "Furniture & Interior", "wood", ["medieval", "fantasy"]],
  ["ex_prop_piano", "Grand Parlor Piano", "prop", "box", "none", "#0f172a", "#f8fafc", "Polished ebony parlor piano", ["piano", "music", "furniture", "urban"], "platform_box", "Furniture & Interior", "wood", ["urban"]],
  ["ex_prop_jukebox", "Neon Diner Jukebox", "prop", "box", "none", "#ec4899", "#facc15", "Glowing retro music box", ["jukebox", "retro", "music", "neon"], "music", "Urban & Street Props", "metal", ["retro", "urban"]],
  ["ex_prop_traffic_cone", "Hazard Street Cone", "prop", "cylinder", "none", "#f97316", "#f8fafc", "Reflective orange road cone", ["cone", "street", "racing", "urban"], "spike", "Urban & Street Props", "metal", ["urban"]],
  ["ex_prop_barrier_race", "Racing Checkered Curb", "platform", "fence", "platform", "#ef4444", "#ffffff", "Red-white track safety barrier", ["racing", "track", "curb", "car"], "fence", "Urban & Street Props", "stone", ["urban"]],
  ["ex_prop_billboard", "Neon Hologram Sign", "prop", "box", "none", "#06b6d4", "#f43f5e", "Towering glowing cyber billboard", ["sign", "neon", "cyber", "urban"], "sign", "Urban & Street Props", "metal", ["scifi", "urban"]],
  ["ex_prop_solar_panel", "Solar Array Wing", "prop", "box", "none", "#1e3a8a", "#38bdf8", "Blue photovoltaic station wing", ["solar", "space", "scifi", "energy"], "platform_box", "Sci-Fi Props", "metal", ["scifi"]],
  ["ex_prop_reactor_core", "Fusion Core Pillar", "light", "crystal", "none", "#22d3ee", "#a855f7", "Glowing vertical energy coil", ["reactor", "energy", "scifi", "glow"], "light_point", "Sci-Fi Props", "metal", ["scifi"]],
  ["ex_prop_telescope", "Brass Observatory Scope", "prop", "cylinder", "none", "#eab308", "#475569", "Stargazer brass telescope", ["telescope", "space", "stars", "science"], "turret", "Furniture & Interior", "metal", ["medieval", "scifi"]],
  ["ex_prop_globe", "Celestial Brass Globe", "prop", "sphere", "none", "#38bdf8", "#f59e0b", "Spinning world atlas globe", ["globe", "world", "map", "study"], "sphere", "Furniture & Interior", "metal", ["medieval", "fantasy"]],
  ["ex_prop_mushroom_ring", "Fairy Ring Toadstools", "prop", "flower", "none", "#f43f5e", "#fef3c7", "Enchanted forest mushroom circle", ["mushroom", "fairy", "forest", "magic"], "flower", "Trees & Foliage", "grass", ["fantasy", "nature"]],
  ["ex_prop_bridge_rope", "Swinging Vine Bridge", "platform", "bridge", "platform", "#92400e", "#22c55e", "Suspended canyon rope span", ["bridge", "rope", "jungle", "canyon"], "bridge", "Village & Camp Props", "wood", ["nature", "desert"]],
].map(([id, label, kind, shape, behavior, color, secondaryColor, description, tags, iconGlyph, subCategory, surfaceKind, themes]) =>
  makeItem(
    id as string,
    label as string,
    "props_nature",
    subCategory as string,
    kind as ObjectKind,
    shape as ObjectShape,
    behavior as ExtraAssetSpec["behavior"],
    color as string,
    secondaryColor as string,
    description as string,
    tags as string[],
    iconGlyph as AssetIconGlyph,
    {
      surfaceKind: surfaceKind as MaterialSurfaceKind,
      themes: themes as AssetTheme[],
      genres: ["rpg", "platformer", "sandbox"],
    },
  ),
);

// 4. VEHICLES & MOUNTS (20)
const EXTRA_VEHICLES: ExtraAssetSpec[] = [
  ["ex_veh_rally", "Turbo Rally Racer", "player", "car", "player", "#ef4444", "#f8fafc", "Fast controllable street rally car", ["car", "racing", "rally", "vehicle"], "car", "Cars & Rovers", "metal", ["urban"], 320, 1],
  ["ex_veh_buggy", "Desert Dune Buggy", "player", "car", "player", "#eab308", "#1e293b", "Off-road sand jumper buggy", ["buggy", "desert", "car", "racing"], "car", "Cars & Rovers", "metal", ["desert"], 300, 1],
  ["ex_veh_rover", "Lunar Moon Rover", "player", "car", "player", "#e2e8f0", "#38bdf8", "Six-wheel space exploration rover", ["rover", "space", "scifi", "car"], "car", "Cars & Rovers", "metal", ["scifi"], 250, 1.05],
  ["ex_veh_hoverbike", "Cyber Hoverbike", "player", "car", "player", "#22d3ee", "#a855f7", "Sleek floating neon speeder bike", ["hoverbike", "cyber", "scifi", "fast"], "car", "Cars & Rovers", "metal", ["scifi", "urban"], 340, 0.9],
  ["ex_veh_armored_jeep", "Outpost Recon Jeep", "prop", "car", "none", "#3f6212", "#facc15", "Sturdy green exploration jeep", ["jeep", "vehicle", "car", "prop"], "car", "Cars & Rovers", "metal", ["nature", "urban"], 0, 1.1],
  ["ex_veh_snowmobile", "Arctic Snowmobile", "player", "car", "player", "#38bdf8", "#f8fafc", "High-traction ice trail cruiser", ["snow", "sled", "winter", "vehicle"], "car", "Cars & Rovers", "metal", ["snow"], 290, 0.95],
  ["ex_veh_sailboat", "Coastal Sailboat", "player", "boat", "player", "#f8fafc", "#92400e", "Graceful wooden wind sailboat", ["boat", "sail", "ocean", "water"], "boat", "Boats & Airships", "wood", ["nature", "medieval"], 220, 1.15],
  ["ex_veh_galleon", "Sky Pirate Galleon", "prop", "boat", "none", "#78350f", "#facc15", "Grand three-mast treasure ship", ["ship", "pirate", "boat", "medieval"], "boat", "Boats & Airships", "wood", ["medieval", "fantasy"], 0, 1.6],
  ["ex_veh_kayak", "River Explorer Kayak", "player", "boat", "player", "#f97316", "#fde047", "Nimble rapid-stream kayak", ["kayak", "boat", "water", "nature"], "boat", "Boats & Airships", "metal", ["nature"], 250, 0.85],
  ["ex_veh_sub", "Deep Sea Submarine", "player", "boat", "player", "#facc15", "#0ea5e9", "Glass-dome ocean explorer sub", ["submarine", "underwater", "ocean", "vehicle"], "boat", "Boats & Airships", "metal", ["scifi", "nature"], 235, 1.1],
  ["ex_veh_starfighter", "Aether Starfighter", "player", "plane_vehicle", "player", "#38bdf8", "#f43f5e", "Twin-wing space combat jet", ["spaceship", "jet", "scifi", "plane"], "plane", "Aircraft & Rockets", "metal", ["scifi"], 330, 1],
  ["ex_veh_biplane", "Cloudhopper Biplane", "player", "plane_vehicle", "player", "#dc2626", "#fef08a", "Classic propeller sky explorer", ["plane", "biplane", "fly", "sky"], "plane", "Aircraft & Rockets", "metal", ["retro", "nature"], 290, 1],
  ["ex_veh_zeppelin", "Aether Sky Zeppelin", "mover", "plane_vehicle", "mover", "#d97706", "#f8fafc", "Floating passenger airship platform", ["airship", "zeppelin", "sky", "mover"], "plane", "Boats & Airships", "wood", ["fantasy", "medieval"], 95, 1.5],
  ["ex_veh_glider", "Sunwing Hang Glider", "player", "plane_vehicle", "player", "#f59e0b", "#22d3ee", "Light soaring cliff glider", ["glider", "fly", "sky", "vehicle"], "plane", "Aircraft & Rockets", "metal", ["fantasy", "nature"], 275, 0.9],
  ["ex_veh_rocket_mk2", "Aether Booster Rocket", "player", "rocket", "player", "#f8fafc", "#ef4444", "Twin-stage orbital launch rocket", ["rocket", "space", "launch", "ship"], "rocket", "Aircraft & Rockets", "metal", ["scifi"], 340, 1.1],
  ["ex_veh_ufo", "Saucer Star Cruiser", "player", "plane_vehicle", "player", "#a855f7", "#34d399", "Hovering anti-gravity saucer", ["ufo", "alien", "space", "vehicle"], "plane", "Aircraft & Rockets", "metal", ["scifi"], 300, 1.05],
  ["ex_veh_carriage", "Royal Carriage", "prop", "car", "none", "#1d4ed8", "#facc15", "Ornate gilded horse carriage", ["carriage", "royal", "medieval", "vehicle"], "car", "Cars & Rovers", "wood", ["medieval", "fantasy"], 0, 1.2],
  ["ex_veh_minecart", "Dungeon Iron Minecart", "mover", "car", "mover", "#475569", "#facc15", "Rolling underground ore cart", ["minecart", "dungeon", "rail", "mover"], "car", "Cars & Rovers", "metal", ["dungeon", "medieval"], 140, 0.95],
  ["ex_veh_moto_neon", "Neon Lightcycle", "player", "car", "player", "#ec4899", "#22d3ee", "Glowing arcade cyber cycle", ["cycle", "racing", "neon", "cyber"], "car", "Cars & Rovers", "metal", ["scifi", "retro"], 350, 0.9],
  ["ex_veh_shuttle", "Cargo Lander Shuttle", "prop", "rocket", "none", "#cbd5e1", "#f97316", "Heavy vertical drop-ship", ["shuttle", "space", "scifi", "prop"], "rocket", "Aircraft & Rockets", "metal", ["scifi"], 0, 1.35],
].map(([id, label, kind, shape, behavior, color, secondaryColor, description, tags, iconGlyph, subCategory, surfaceKind, themes, speed, sizeScale]) =>
  makeItem(
    id as string,
    label as string,
    "vehicles",
    subCategory as string,
    kind as ObjectKind,
    shape as ObjectShape,
    behavior as ExtraAssetSpec["behavior"],
    color as string,
    secondaryColor as string,
    description as string,
    tags as string[],
    iconGlyph as AssetIconGlyph,
    {
      surfaceKind: surfaceKind as MaterialSurfaceKind,
      themes: themes as AssetTheme[],
      genres: ["racing", "action", "scifi"],
      speed: speed as number,
      sizeScale: sizeScale as number,
    },
  ),
);

// 5. COLLECTIBLES, GOALS & TRAPS/HAZARDS (44)
const EXTRA_PICKUPS_AND_TRAPS: ExtraAssetSpec[] = [
  ["ex_col_aether_shard", "Aether Relic Shard", "goals_collectibles", "coin", "crystal", "collectible", "#38bdf8", "#fef08a", "+10 radiant relic shard", ["relic", "aether", "shard", "crystal", "collectible"], "gem", "Relics & Gems", 10],
  ["ex_col_sapphire", "Ocean Sapphire Gem", "goals_collectibles", "coin", "crystal", "collectible", "#2563eb", "#93c5fd", "+5 deep blue gem pickup", ["gem", "sapphire", "blue", "collectible"], "gem", "Relics & Gems", 5],
  ["ex_col_emerald", "Forest Emerald Gem", "goals_collectibles", "coin", "crystal", "collectible", "#10b981", "#a7f3d0", "+5 enchanted forest jewel", ["gem", "emerald", "green", "collectible"], "gem", "Relics & Gems", 5],
  ["ex_col_amethyst", "Void Amethyst Gem", "goals_collectibles", "coin", "crystal", "collectible", "#a855f7", "#f5d0fe", "+8 rare purple crystal", ["gem", "amethyst", "purple", "collectible"], "gem", "Relics & Gems", 8],
  ["ex_col_mana_orb", "Arcane Mana Orb", "goals_collectibles", "coin", "sphere", "collectible", "#06b6d4", "#e0f2fe", "Glowing blue spell energy orb", ["mana", "orb", "magic", "powerup"], "powerup", "Potions & Powerups", 3],
  ["ex_col_potion_red", "Ruby Health Flask", "goals_collectibles", "coin", "heart", "collectible", "#ef4444", "#fecaca", "Restores vitality & adds score", ["potion", "health", "heal", "rpg"], "heart", "Potions & Powerups", 2],
  ["ex_col_potion_gold", "Stamina Elixir", "goals_collectibles", "coin", "powerup", "collectible", "#f59e0b", "#fef08a", "Golden speed & jump boost tonic", ["potion", "stamina", "boost", "rpg"], "powerup", "Potions & Powerups", 4],
  ["ex_col_gold_ingot", "Royal Gold Bullion", "goals_collectibles", "coin", "box", "collectible", "#facc15", "#fef9c3", "+15 treasure vault gold bar", ["gold", "treasure", "bar", "collectible"], "coin", "Coins & Treasures", 15],
  ["ex_col_silver_key", "Dungeon Silver Key", "goals_collectibles", "coin", "key", "collectible", "#cbd5e1", "#f8fafc", "Unlocks crypt & castle gates", ["key", "silver", "door", "dungeon"], "key", "Keys & Goals", 5],
  ["ex_col_skeleton_key", "Ruby Master Key", "goals_collectibles", "coin", "key", "collectible", "#e11d48", "#facc15", "Opens final boss chamber doors", ["key", "boss", "ruby", "dungeon"], "key", "Keys & Goals", 10],
  ["ex_col_sun_medallion", "Solar Crest Medal", "goals_collectibles", "coin", "star", "collectible", "#f59e0b", "#fef08a", "+10 ancient desert medallion", ["medal", "sun", "desert", "collectible"], "star", "Relics & Gems", 10],
  ["ex_col_star_platinum", "Mastery Star", "goals_collectibles", "coin", "star", "collectible", "#e2e8f0", "#38bdf8", "Rare challenge completion star", ["star", "bonus", "challenge", "collectible"], "star", "Coins & Treasures", 12],
  ["ex_col_scroll", "Lore Rune Scroll", "goals_collectibles", "coin", "sprite_gem", "collectible", "#fde68a", "#92400e", "Unlocks story wisdom & +5 score", ["scroll", "story", "lore", "rpg"], "gem", "Relics & Gems", 5],
  ["ex_col_cup_gold", "Champion Chalice", "goals_collectibles", "goal", "coin_disc", "goal", "#facc15", "#f97316", "Trophy goal that finishes the stage", ["trophy", "goal", "win", "cup"], "trophy", "Keys & Goals", 25],
  ["ex_col_beacon_goal", "Aether Warp Beacon", "goals_collectibles", "goal", "crystal", "goal", "#22d3ee", "#a855f7", "Radiant teleporter level exit", ["beacon", "portal", "goal", "win"], "portal", "Keys & Goals", 20],
  ["ex_col_checkpoint_rune", "Rune Stone Waypoint", "goals_collectibles", "coin", "checkpoint", "collectible", "#38bdf8", "#0f172a", "Glowing respawn stone marker", ["checkpoint", "save", "waypoint", "rune"], "checkpoint", "Keys & Goals", 2],
  ["ex_col_apple_cozy", "Crisp Orchard Apple", "goals_collectibles", "coin", "sphere", "collectible", "#ef4444", "#22c55e", "Sweet health fruit collectible", ["apple", "food", "cozy", "pickup"], "heart", "Potions & Powerups", 1],
  ["ex_col_acorn", "Golden Forest Acorn", "goals_collectibles", "coin", "coin_disc", "collectible", "#d97706", "#78350f", "Woodland squirrel treasure", ["acorn", "forest", "cozy", "collectible"], "coin", "Coins & Treasures", 2],
  ["ex_col_battery", "Fusion Energy Cell", "goals_collectibles", "coin", "powerup", "collectible", "#22c55e", "#22d3ee", "Recharges sci-fi shields & score", ["battery", "cell", "scifi", "powerup"], "powerup", "Potions & Powerups", 5],
  ["ex_col_data_disc", "Holo Data Drive", "goals_collectibles", "coin", "coin_disc", "collectible", "#38bdf8", "#6366f1", "Secret cyber mission log drive", ["data", "disc", "scifi", "collectible"], "coin", "Coins & Treasures", 8],
  ["ex_haz_floor_spikes", "Steel Floor Spikes", "hazards_traps", "obstacle", "falling_block", "obstacle", "#94a3b8", "#ef4444", "Sharp metallic dungeon floor spikes", ["spikes", "trap", "hazard", "dungeon"], "spike", "Spikes & Blades", 0],
  ["ex_haz_lava_geyser", "Magma Lava Pool", "hazards_traps", "obstacle", "lava", "obstacle", "#dc2626", "#facc15", "Bubbling lethal molten magma", ["lava", "fire", "hazard", "volcano"], "platform_lava", "Fire & Elemental Traps", 0],
  ["ex_haz_saw_twin", "Spinning Iron Sawblade", "hazards_traps", "obstacle", "saw", "obstacle", "#cbd5e1", "#dc2626", "High-RPM rotating floor saw", ["saw", "blade", "hazard", "trap"], "saw", "Spikes & Blades", 0],
  ["ex_haz_laser_beam", "Crimson Laser Tripwire", "hazards_traps", "obstacle", "fence", "obstacle", "#ef4444", "#fda4af", "Security corridor laser hazard", ["laser", "trap", "scifi", "hazard"], "fence", "Sci-Fi Traps", 0],
  ["ex_haz_acid_pool", "Toxic Acid Vat", "hazards_traps", "obstacle", "lava", "obstacle", "#84cc16", "#d9f99d", "Corrosive green chemical pool", ["acid", "toxic", "poison", "hazard"], "platform_lava", "Fire & Elemental Traps", 0],
  ["ex_haz_icicle_drop", "Falling Glacier Icicle", "hazards_traps", "obstacle", "falling_block", "obstacle", "#bae6fd", "#ffffff", "Drops when players pass below", ["icicle", "ice", "falling", "trap"], "falling_block", "Spikes & Blades", 0],
  ["ex_haz_thorn_bramble", "Poison Bramble Patch", "hazards_traps", "obstacle", "bush", "obstacle", "#3f6212", "#a855f7", "Barbed forest thorn thicket", ["thorns", "bramble", "forest", "hazard"], "bush", "Nature Hazards", 0],
  ["ex_haz_plasma_mine", "Floating Plasma Mine", "hazards_traps", "obstacle", "sphere", "obstacle", "#0f172a", "#ef4444", "Spiked orbital proximity mine", ["mine", "space", "scifi", "hazard"], "fx_explosion", "Sci-Fi Traps", 0],
  ["ex_haz_pendulum", "Swinging Pendulum Axe", "hazards_traps", "mover", "saw", "mover", "#64748b", "#ef4444", "Sweeping castle corridor blade", ["axe", "pendulum", "castle", "trap"], "saw", "Spikes & Blades", 0],
  ["ex_haz_fire_jet", "Flame Vent Jet", "hazards_traps", "obstacle", "fireball", "obstacle", "#f97316", "#fde047", "Erupting temple flame nozzle", ["fire", "flame", "trap", "dungeon"], "fireball", "Fire & Elemental Traps", 0],
  ["ex_haz_frost_rune", "Frost Slow Rune Trap", "hazards_traps", "obstacle", "ice", "obstacle", "#38bdf8", "#e0f2fe", "Icy rune pad that chills feet", ["frost", "rune", "ice", "trap"], "platform_ice", "Fire & Elemental Traps", 0],
  ["ex_haz_boulder_trap", "Rolling Temple Boulder", "hazards_traps", "mover", "rock", "mover", "#78716c", "#d6d3d1", "Heavy rolling cavern stone hazard", ["boulder", "rock", "trap", "temple"], "rock", "Spikes & Blades", 0],
].map(([id, label, category, kind, shape, behavior, color, secondaryColor, description, tags, iconGlyph, subCategory, points]) =>
  makeItem(
    id as string,
    label as string,
    category as AssetCategoryId,
    subCategory as string,
    kind as ObjectKind,
    shape as ObjectShape,
    behavior as ExtraAssetSpec["behavior"],
    color as string,
    secondaryColor as string,
    description as string,
    tags as string[],
    iconGlyph as AssetIconGlyph,
    {
      points: points as number,
      animStyle: category === "goals_collectibles" ? "bob" : shape === "saw" ? "spin" : "none",
      themes: ["fantasy", "dungeon", "retro"],
      genres: ["platformer", "action", "rpg"],
    },
  ),
);

// 6. LIGHTS, WEATHER FX, AUDIO LOOPS, BACKDROPS & HUD PRESETS (34)
const EXTRA_FX_AUDIO_WORLD: ExtraAssetSpec[] = [
  makeItem("ex_fx_sun_warm", "Warm Noon Directional Sun", "lights_fx", "Studio & Sky Lights", "light", "light_sun", "none", "#fef08a", "#f59e0b", "Crisp golden sunlight shadow caster", ["light", "sun", "shadows", "daylight"], "light_sun", { usedFor: ["fx"], themes: ["nature"] }),
  makeItem("ex_fx_moon_cool", "Moonlight Cool Rim Light", "lights_fx", "Studio & Sky Lights", "light", "light_sun", "none", "#93c5fd", "#1e3a8a", "Silvery blue nocturnal directional light", ["light", "moon", "night", "shadows"], "light_sun", { usedFor: ["fx"], themes: ["dungeon"] }),
  makeItem("ex_fx_spot_amber", "Stage Amber Spotlight", "lights_fx", "Studio & Sky Lights", "light", "light_spot", "none", "#fbbf24", "#78350f", "Dramatic theater spotlight cone", ["light", "spot", "stage", "cinema"], "light_spot", { usedFor: ["fx"], themes: ["urban"] }),
  makeItem("ex_fx_spot_cyan", "Cyber Cyan Spotlight", "lights_fx", "Studio & Sky Lights", "light", "light_spot", "none", "#22d3ee", "#0f172a", "Focused neon security beam light", ["light", "spot", "cyber", "neon"], "light_spot", { usedFor: ["fx"], themes: ["scifi"] }),
  makeItem("ex_fx_fireflies", "Forest Firefly Swarm", "lights_fx", "Weather & Particles", "prop", "fx_sparkles", "none", "#bef264", "#22c55e", "Floating glowing woodland motes", ["fireflies", "particles", "forest", "glow"], "fx_sparkles", { usedFor: ["fx"], animStyle: "bob", themes: ["nature", "fantasy"] }),
  makeItem("ex_fx_blizzard", "Heavy Blizzard Snowfall", "lights_fx", "Weather & Particles", "prop", "fx_snow", "none", "#e0f2fe", "#ffffff", "Swirling alpine snowstorm particles", ["snow", "blizzard", "weather", "particles"], "fx_snow", { usedFor: ["fx"], themes: ["snow"] }),
  makeItem("ex_fx_storm_rain", "Thunderstorm Downpour", "lights_fx", "Weather & Particles", "prop", "fx_rain", "none", "#38bdf8", "#475569", "Slanted moody storm rain streaks", ["rain", "storm", "weather", "particles"], "fx_rain", { usedFor: ["fx"], themes: ["urban", "nature"] }),
  makeItem("ex_fx_ember_ash", "Volcanic Ember Drift", "lights_fx", "Weather & Particles", "prop", "fx_fire", "none", "#f97316", "#ef4444", "Rising glowing volcanic ash sparks", ["embers", "lava", "particles", "volcano"], "fx_fire", { usedFor: ["fx"], themes: ["dungeon"] }),
  makeItem("ex_fx_heal_aura", "Healing Sparkle Ring", "lights_fx", "Combat & Magic FX", "prop", "fx_sparkles", "none", "#34d399", "#fef08a", "Gentle emerald restoration shimmer", ["heal", "magic", "fx", "sparkles"], "fx_sparkles", { usedFor: ["fx"], themes: ["fantasy"] }),
  makeItem("ex_fx_shield_dome", "Arcane Ward Shimmer", "lights_fx", "Combat & Magic FX", "prop", "fx_sparkles", "none", "#60a5fa", "#a855f7", "Protective magic glow field", ["shield", "magic", "fx", "aura"], "fx_sparkles", { usedFor: ["fx"], themes: ["fantasy", "scifi"] }),
  makeItem("ex_fx_dust_sand", "Desert Wind Dust", "lights_fx", "Weather & Particles", "prop", "fx_smoke", "none", "#fcd34d", "#b45309", "Warm drifting canyon sand haze", ["dust", "sand", "desert", "weather"], "fx_smoke", { usedFor: ["fx"], themes: ["desert"] }),
  makeItem("ex_fx_void_mist", "Dungeon Ground Mist", "lights_fx", "Weather & Particles", "prop", "fx_smoke", "none", "#6366f1", "#cbd5e1", "Low-lying spooky crypt fog emitter", ["mist", "fog", "dungeon", "particles"], "fx_smoke", { usedFor: ["fx"], themes: ["dungeon"] }),

  // 10 New Web Audio Loops
  makeItem("ex_mus_aether_highlands", "Sunlit Highlands Loop", "sounds_music", "World & RPG Loops", "prop", "box", "none", "#38bdf8", "#facc15", "Uplifting sunlit adventure theme (Web Audio)", ["music", "loop", "aether", "rpg", "adventure"], "music", { actionType: "music", musicTrack: "aether_highlands", usedFor: ["audio"], genres: ["rpg", "platformer"], themes: ["fantasy", "nature"] }),
  makeItem("ex_mus_aether_forest", "Whispering Forest Loop", "sounds_music", "World & RPG Loops", "prop", "box", "none", "#10b981", "#bef264", "Mystical flute-like emerald forest melody", ["music", "loop", "forest", "ambient", "rpg"], "music", { actionType: "music", musicTrack: "aether_forest", usedFor: ["audio"], genres: ["rpg", "platformer"], themes: ["nature", "fantasy"] }),
  makeItem("ex_mus_aether_desert", "Sandstorm Temples Loop", "sounds_music", "World & RPG Loops", "prop", "box", "none", "#d97706", "#fde047", "Ancient rhythmic desert ruin theme", ["music", "loop", "desert", "temple", "rpg"], "music", { actionType: "music", musicTrack: "aether_desert", usedFor: ["audio"], genres: ["rpg", "action"], themes: ["desert"] }),
  makeItem("ex_mus_aether_frost", "Frostbound Citadel Loop", "sounds_music", "World & RPG Loops", "prop", "box", "none", "#7dd3fc", "#f8fafc", "Crystalline icy chime castle loop", ["music", "loop", "snow", "ice", "castle"], "music", { actionType: "music", musicTrack: "aether_frost", usedFor: ["audio"], genres: ["rpg", "puzzle"], themes: ["snow", "fantasy"] }),
  makeItem("ex_mus_aether_ember", "Ember Core Boss Loop", "sounds_music", "World & RPG Loops", "prop", "box", "none", "#dc2626", "#facc15", "High-stakes volcanic final showdown loop", ["music", "loop", "boss", "lava", "action"], "music", { actionType: "music", musicTrack: "aether_ember", usedFor: ["audio"], genres: ["action", "rpg"], themes: ["dungeon"] }),
  makeItem("ex_mus_ambient_wind", "Mountain Breeze Ambient", "sounds_music", "Ambient Soundscapes", "prop", "box", "none", "#93c5fd", "#e2e8f0", "Gentle airy highland breeze synthscape", ["music", "ambient", "wind", "calm", "nature"], "music", { actionType: "music", musicTrack: "ambient_wind", usedFor: ["audio"], genres: ["sandbox", "puzzle"], themes: ["nature"] }),
  makeItem("ex_mus_ambient_ocean", "Ocean Waves Ambient", "sounds_music", "Ambient Soundscapes", "prop", "box", "none", "#06b6d4", "#cffafe", "Soothing rolling tide synth loop", ["music", "ambient", "ocean", "water", "calm"], "music", { actionType: "music", musicTrack: "ambient_ocean", usedFor: ["audio"], genres: ["sandbox", "rpg"], themes: ["nature"] }),
  makeItem("ex_mus_ambient_tavern", "Cozy Tavern Lute Loop", "sounds_music", "World & RPG Loops", "prop", "box", "none", "#b45309", "#fde68a", "Warm medieval village inn harp melody", ["music", "loop", "tavern", "medieval", "cozy"], "music", { actionType: "music", musicTrack: "ambient_tavern", usedFor: ["audio"], genres: ["rpg", "sandbox"], themes: ["medieval"] }),
  makeItem("ex_mus_retro_plat", "Retro 8-Bit Hop Loop", "sounds_music", "Arcade Loops", "prop", "box", "none", "#a855f7", "#22d3ee", "Bouncy classic square-wave platformer tune", ["music", "loop", "retro", "8bit", "platformer"], "music", { actionType: "music", musicTrack: "retro_platformer", usedFor: ["audio"], genres: ["platformer"], themes: ["retro"] }),
  makeItem("ex_mus_dungeon_stealth", "Dungeon Crypts Loop", "sounds_music", "World & RPG Loops", "prop", "box", "none", "#475569", "#a855f7", "Atmospheric dark castle stealth groove", ["music", "loop", "dungeon", "stealth", "rpg"], "music", { actionType: "music", musicTrack: "dungeon_stealth", usedFor: ["audio"], genres: ["rpg", "puzzle"], themes: ["dungeon"] }),

  // Additional SFX Shortcuts
  makeItem("ex_sfx_melee_sword", "Steel Sword Slash SFX", "sounds_music", "Sound Effects", "prop", "box", "none", "#cbd5e1", "#f8fafc", "Crisp blade swing sound effect", ["sfx", "sword", "slash", "audio"], "sfx", { actionType: "sound", soundPreset: "melee", usedFor: ["audio"], themes: ["medieval"] }),
  makeItem("ex_sfx_powerup_aether", "Relic Unlocked Fanfare SFX", "sounds_music", "Sound Effects", "prop", "box", "none", "#38bdf8", "#facc15", "Radiant crystal chime surge", ["sfx", "powerup", "relic", "chime"], "sfx", { actionType: "sound", soundPreset: "powerup", usedFor: ["audio"], themes: ["fantasy"] }),
  makeItem("ex_sfx_dash_dodge", "Dodge Roll Swoosh SFX", "sounds_music", "Sound Effects", "prop", "box", "none", "#22d3ee", "#e2e8f0", "Quick air dodge dash sound", ["sfx", "dash", "dodge", "audio"], "sfx", { actionType: "sound", soundPreset: "dash", usedFor: ["audio"], themes: ["retro"] }),
  makeItem("ex_sfx_shield_parry", "Shield Block Clang SFX", "sounds_music", "Sound Effects", "prop", "box", "none", "#3b82f6", "#f8fafc", "Resonant shield parry chime", ["sfx", "shield", "block", "audio"], "sfx", { actionType: "sound", soundPreset: "shield", usedFor: ["audio"], themes: ["medieval"] }),

  // Additional Backdrops / Skyboxes
  makeItem("ex_bg_highlands", "Aether Sunlit Highlands Sky", "backgrounds_skyboxes", "Adventure Skyboxes", "prop", "box", "none", "#0284c7", "#fef08a", "Bright floating-island azure skybox", ["skybox", "backdrop", "highlands", "daylight"], "bg_forest", { actionType: "backdrop", backdropTheme: "forest", usedFor: ["environment"], themes: ["fantasy", "nature"] }),
  makeItem("ex_bg_mystic_forest", "Enchanted Misty Canopy", "backgrounds_skyboxes", "Adventure Skyboxes", "prop", "box", "none", "#065f46", "#6ee7b7", "Emerald forest fog & sunbeams", ["skybox", "backdrop", "forest", "emerald"], "bg_forest", { actionType: "backdrop", backdropTheme: "forest", usedFor: ["environment"], themes: ["nature", "fantasy"] }),
  makeItem("ex_bg_sandstorm", "Golden Sandstorm Horizon", "backgrounds_skyboxes", "Adventure Skyboxes", "prop", "box", "none", "#b45309", "#fde68a", "Warm amber canyon dust haze sky", ["skybox", "backdrop", "desert", "canyon"], "bg_desert", { actionType: "backdrop", backdropTheme: "desert", usedFor: ["environment"], themes: ["desert"] }),
  makeItem("ex_bg_frost_citadel", "Frozen Citadel Aurora", "backgrounds_skyboxes", "Adventure Skyboxes", "prop", "box", "none", "#0c4a6e", "#a5f3fc", "Glacial northern lights skybox", ["skybox", "backdrop", "snow", "aurora"], "bg_snow", { actionType: "backdrop", backdropTheme: "snow", usedFor: ["environment"], themes: ["snow"] }),
  makeItem("ex_bg_ember_core", "Volcanic Caldera Glow", "backgrounds_skyboxes", "Adventure Skyboxes", "prop", "box", "none", "#450a0a", "#f97316", "Glowing magma horizon & dark ash sky", ["skybox", "backdrop", "volcano", "lava"], "bg_volcano", { actionType: "backdrop", backdropTheme: "volcano", usedFor: ["environment"], themes: ["dungeon"] }),
  makeItem("ex_bg_cyber_grid", "Cyber Neon Skyline", "backgrounds_skyboxes", "Sci-Fi Skyboxes", "prop", "box", "none", "#090d1f", "#22d3ee", "Futuristic neon metropolis horizon", ["skybox", "backdrop", "cyber", "scifi"], "bg_night_city", { actionType: "backdrop", backdropTheme: "night_city", usedFor: ["environment"], themes: ["scifi", "urban"] }),

  // Additional UI/HUD Presets
  makeItem("ex_hud_rpg_party", "RPG Adventure Full HUD", "ui_hud", "RPG & Adventure HUD", "prop", "box", "none", "#f59e0b", "#38bdf8", "Enables Hearts, Score, Lives & Timer", ["hud", "ui", "rpg", "full"], "hud_health", { actionType: "hud", hudAction: "enable_full_hud", usedFor: ["ui"], genres: ["rpg", "platformer"] }),
  makeItem("ex_hud_speedrun", "Speedrun Timer HUD", "ui_hud", "Arcade & Speedrun HUD", "prop", "box", "none", "#22d3ee", "#f8fafc", "Highlights stage countdown clock", ["hud", "ui", "timer", "speedrun"], "hud_timer", { actionType: "hud", hudAction: "boss_timer", usedFor: ["ui"], genres: ["platformer", "racing"] }),
];

// Generate structured color/biome/tier variations programmatically for clean modularity -> +90 more distinct assets (Total +290+)
const EXTRA_VARIATIONS: ExtraAssetSpec[] = (() => {
  const out: ExtraAssetSpec[] = [];
  const biomes: Array<{
    key: string;
    label: string;
    color: string;
    sec: string;
    surface: MaterialSurfaceKind;
    theme: AssetTheme;
  }> = [
    { key: "oak", label: "Oak Timber", color: "#92400e", sec: "#d97706", surface: "wood", theme: "medieval" },
    { key: "birch", label: "Birch Palewood", color: "#d6d3d1", sec: "#78716c", surface: "wood", theme: "nature" },
    { key: "obsidian", label: "Obsidian Rune", color: "#1e1b4b", sec: "#a855f7", surface: "stone", theme: "dungeon" },
    { key: "marble", label: "Ivory Marble", color: "#f1f5f9", sec: "#cbd5e1", surface: "stone", theme: "medieval" },
    { key: "sand", label: "Desert Sandstone", color: "#d97706", sec: "#fde68a", surface: "sand", theme: "desert" },
    { key: "frost", label: "Glacial Quartz", color: "#7dd3fc", sec: "#f8fafc", surface: "snow", theme: "snow" },
    { key: "titanium", label: "Alloy Titanium", color: "#475569", sec: "#38bdf8", surface: "metal", theme: "scifi" },
    { key: "cobalt", label: "Cobalt Armor", color: "#1d4ed8", sec: "#60a5fa", surface: "metal", theme: "scifi" },
    { key: "crimson", label: "Crimson Basalt", color: "#7f1d1d", sec: "#f97316", surface: "lava", theme: "dungeon" },
    { key: "emerald", label: "Emerald Moss", color: "#15803d", sec: "#86efac", surface: "grass", theme: "nature" },
  ];

  const pieces: Array<{
    slug: string;
    label: string;
    kind: ObjectKind;
    shape: ObjectShape;
    behavior: ExtraAssetSpec["behavior"];
    icon: AssetIconGlyph;
    subCat: string;
    cat: AssetCategoryId;
    desc: string;
  }> = [
    { slug: "block", label: "Floor Tile", kind: "platform", shape: "box", behavior: "platform", icon: "platform_stone", subCat: "Modular Building Blocks", cat: "platforms_terrain", desc: "Modular interlocking ground tile" },
    { slug: "pillar", label: "Column Pillar", kind: "platform", shape: "cylinder", behavior: "platform", icon: "platform_stone", subCat: "Modular Building Blocks", cat: "platforms_terrain", desc: "Load-bearing architectural column" },
    { slug: "bridge", label: "Walkway Bridge", kind: "platform", shape: "bridge", behavior: "platform", icon: "bridge", subCat: "Bridges & Ramps", cat: "platforms_terrain", desc: "Elevated spanning bridge deck" },
    { slug: "mover", label: "Floating Lift", kind: "mover", shape: "box", behavior: "mover", icon: "mover", subCat: "Moving Platforms", cat: "platforms_terrain", desc: "Gliding automated ferry platform" },
    { slug: "crate", label: "Supply Crate", kind: "platform", shape: "sprite_crate", behavior: "platform", icon: "crate", subCat: "Crates & Containers", cat: "props_nature", desc: "Stackable storage supply crate" },
    { slug: "fence", label: "Rail Barrier", kind: "prop", shape: "fence", behavior: "none", icon: "fence", subCat: "Fences & Railings", cat: "props_nature", desc: "Protective railing border section" },
    { slug: "lantern", label: "Beacon Light", kind: "light", shape: "light_point", behavior: "none", icon: "light_point", subCat: "Themed Lights", cat: "lights_fx", desc: "Warm atmospheric point light beacon" },
    { slug: "gem", label: "Relic Token", kind: "coin", shape: "crystal", behavior: "collectible", icon: "gem", subCat: "Relics & Gems", cat: "goals_collectibles", desc: "Collectible biome treasure shard" },
    { slug: "sentry", label: "Biome Sentry", kind: "enemy", shape: "sprite_slime", behavior: "enemy_patrol", icon: "slime", subCat: "Themed Guardians", cat: "characters_enemies", desc: "Patrolling biome guardian creature" },
  ];

  for (const b of biomes) {
    for (const p of pieces) {
      out.push(
        makeItem(
          `ex_var_${b.key}_${p.slug}`,
          `${b.label} ${p.label}`,
          p.cat,
          p.subCat,
          p.kind,
          p.shape,
          p.behavior,
          b.color,
          b.sec,
          `${p.desc} (${b.label} set)`,
          [b.key, p.slug, b.theme, b.surface, "modular"],
          p.icon,
          {
            surfaceKind: b.surface,
            themes: [b.theme],
            points: p.kind === "coin" ? 5 : 1,
            animStyle: p.kind === "coin" ? "bob" : "none",
          },
        ),
      );
    }
  }
  return out;
})();

export const EXTRA_CATALOG_ASSETS: ExtraAssetSpec[] = [
  ...EXTRA_CHARACTERS,
  ...EXTRA_ARCHITECTURE,
  ...EXTRA_PROPS_NATURE,
  ...EXTRA_VEHICLES,
  ...EXTRA_PICKUPS_AND_TRAPS,
  ...EXTRA_FX_AUDIO_WORLD,
  ...EXTRA_VARIATIONS,
];
