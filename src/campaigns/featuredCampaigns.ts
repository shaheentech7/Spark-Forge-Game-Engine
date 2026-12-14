import { SPARK_QUEST_THUMBNAIL_SVG } from "./sparkQuest/converter";
import { SKY_REALMS_THUMBNAIL_SVG } from "./skyRealms/converter";
import { IRON_DAWN_THUMBNAIL_SVG } from "./ironDawn/converter";
import { SKY_VANGUARD_THUMBNAIL_SVG } from "./skyVanguard/converter";
import { NEON_DEPTHS_THUMBNAIL_SVG } from "./neonDepths/converter";
import { ECHOES_OF_AETHER_THUMBNAIL_SVG } from "./echoesOfAether/converter";

export type FeaturedCampaignId =
  | "spark_quest"
  | "sky_realms"
  | "iron_dawn"
  | "sky_vanguard"
  | "neon_depths"
  | "echoes_of_aether";

export interface FeaturedCampaignMeta {
  id: FeaturedCampaignId;
  name: string;
  dimension: "2d" | "3d";
  levelCountLabel: string;
  difficulty: string;
  tagline: string;
  description: string;
  thumbnailSvg: string;
}

export const FEATURED_CAMPAIGNS: FeaturedCampaignMeta[] = [
  {
    id: "spark_quest",
    name: "Spark Quest: Crystal Kingdom",
    dimension: "2d",
    levelCountLabel: "50 levels",
    difficulty: "Medium",
    tagline: "World 1 Ready (10 Levels + 2 Bosses)",
    description:
      "Commercial-grade 2D platformer with double jump, wall slide, crystal dash, hidden stars, coin shop, and boss battles.",
    thumbnailSvg: SPARK_QUEST_THUMBNAIL_SVG,
  },
  {
    id: "sky_realms",
    name: "Sky Realms: The Lost Islands",
    dimension: "3d",
    levelCountLabel: "32 levels",
    difficulty: "Medium-Hard",
    tagline: "World 1 Ready (8 Floating Islands + 2 Bosses)",
    description:
      "Third-person 3D sky parkour adventure with gliding wings, moving ferries, switch puzzles, day/night sky, mini compass, and bosses.",
    thumbnailSvg: SKY_REALMS_THUMBNAIL_SVG,
  },
  {
    id: "iron_dawn",
    name: "Iron Dawn: Operation Ember",
    dimension: "2d",
    levelCountLabel: "24 levels",
    difficulty: "Normal-Hard",
    tagline: "6 Missions • 24 Stages • 6 Bosses • 2P Co-op",
    description:
      "Explosive retro run-and-gun shooter with 6 weapons, vehicle rides, hostages, secret caches, armory shop, and 2-player local co-op.",
    thumbnailSvg: IRON_DAWN_THUMBNAIL_SVG,
  },
  {
    id: "sky_vanguard",
    name: "Sky Vanguard: Steel Storm",
    dimension: "2d",
    levelCountLabel: "30 levels",
    difficulty: "Arcade",
    tagline: "5 Zones • 30 Stages • 8 Jets • Daily Challenge",
    description:
      "Vertical arcade shoot-'em-up featuring Lv 1-5 Spread/Laser/Homing/Drone weapons, 8 upgradeable fighter jets, and multi-part Dreadnought bosses.",
    thumbnailSvg: SKY_VANGUARD_THUMBNAIL_SVG,
  },
  {
    id: "neon_depths",
    name: "Neon Depths",
    dimension: "3d",
    levelCountLabel: "24 levels",
    difficulty: "Medium-Hard",
    tagline: "4 Episodes • 24 Bunker Maps • Map Editor",
    description:
      "3D retro sci-fi bunker FPS with 6 weapons, RGB keycard doors, teleporters, 12 enemy classes, minimap, and a built-in Bunker Map Editor.",
    thumbnailSvg: NEON_DEPTHS_THUMBNAIL_SVG,
  },
  {
    id: "echoes_of_aether",
    name: "Echoes of Aether",
    dimension: "3d",
    levelCountLabel: "30 levels",
    difficulty: "Easy-Hard",
    tagline: "5 Worlds • 30 3D Stages • RPG Skills • 5 Bosses",
    description:
      "Full 3D action-adventure RPG with 3-hit sword combos, Aether Bolts, gliding, NPCs, 3-branch skill tree, 3 save slots, Photo Mode, and 5 multi-phase bosses.",
    thumbnailSvg: ECHOES_OF_AETHER_THUMBNAIL_SVG,
  },
];
