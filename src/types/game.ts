export type GameDimension = "2d" | "3d";
export type Mode2D = "platformer" | "topdown" | "runner";
export type CameraMode = "follow" | "fixed" | "first-person" | "third-person";
export type EditorExperienceMode = "beginner" | "pro";
export type GraphicsQuality = "low" | "medium" | "high" | "ultra";
export type TileLayerId = "background" | "ground" | "foreground";
export type ColorGradePreset = "cinematic" | "vivid" | "moody" | "retro";
export type MaterialSurfaceKind = "grass" | "stone" | "wood" | "metal" | "sand" | "snow" | "lava";

export type ObjectKind =
  | "player"
  | "enemy"
  | "coin"
  | "platform"
  | "obstacle"
  | "goal"
  | "mover"
  | "shooter"
  | "prop"
  | "light"
  | "terrain"
  | "water";

export type ObjectShape =
  | "box"
  | "sphere"
  | "cylinder"
  | "plane"
  | "tree"
  | "rock"
  | "house"
  | "car"
  | "crystal"
  | "terrain"
  | "water"
  | "light_point"
  | "light_spot"
  | "light_sun"
  | "sprite_hero"
  | "sprite_slime"
  | "sprite_gem"
  | "sprite_flag"
  | "sprite_crate"
  | "saw"
  | "fireball"
  | "falling_block"
  | "spring"
  | "conveyor"
  | "breakable"
  | "lava"
  | "ice"
  | "boat"
  | "plane_vehicle"
  | "rocket"
  | "bush"
  | "flower"
  | "barrel"
  | "fence"
  | "bridge"
  | "coin_disc"
  | "key"
  | "heart"
  | "star"
  | "powerup"
  | "checkpoint"
  | "fx_fire"
  | "fx_smoke"
  | "fx_sparkles"
  | "fx_explosion"
  | "fx_rain"
  | "fx_snow";

export type AssetSubKind =
  | "spring"
  | "conveyor_right"
  | "conveyor_left"
  | "breakable"
  | "ice"
  | "lava"
  | "falling"
  | "saw"
  | "fireball"
  | "powerup_speed"
  | "powerup_shield"
  | "powerup_heal"
  | "powerup_jump"
  | "checkpoint"
  | "fx_fire"
  | "fx_smoke"
  | "fx_sparkles"
  | "fx_explosion"
  | "fx_rain"
  | "fx_snow";

export type AssetUsedFor =
  | "player"
  | "enemy"
  | "environment"
  | "collectible"
  | "weapon"
  | "fx"
  | "audio"
  | "ui";

export type AssetGenre =
  | "platformer"
  | "action"
  | "rpg"
  | "racing"
  | "puzzle"
  | "scifi"
  | "sandbox";

export type AssetTheme =
  | "medieval"
  | "fantasy"
  | "scifi"
  | "nature"
  | "desert"
  | "snow"
  | "dungeon"
  | "urban"
  | "retro";

export type MusicLoopId =
  | "none"
  | "forest_adventure"
  | "cyber_arcade"
  | "boss_battle"
  | "space_ambient"
  | "happy_quest"
  | "action_assault"
  | "jungle_ops"
  | "steel_carrier"
  | "volcano_siege"
  | "desert_convoy"
  | "orbit_overdrive"
  | "bunker_pulse"
  | "boss_overload"
  | "aether_highlands"
  | "aether_forest"
  | "aether_desert"
  | "aether_frost"
  | "aether_ember"
  | "ambient_wind"
  | "ambient_ocean"
  | "ambient_tavern"
  | "retro_platformer"
  | "dungeon_stealth";

export type BackdropThemeId =
  | "default"
  | "forest"
  | "desert"
  | "space"
  | "night_city"
  | "snow"
  | "underwater"
  | "sunset"
  | "volcano"
  | "night_sea"
  | "orbit_station"
  | "city_ruins"
  | "bunker_core"
  | "storm_clouds"
  | "arctic_carrier";

export type BehaviorType =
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

export type ParticleStyle = "none" | "sparkles" | "smoke" | "explosion";
export type SoundPresetId =
  | "none"
  | "jump"
  | "coin"
  | "hit"
  | "win"
  | "lose"
  | "shoot"
  | "pistol"
  | "rifle"
  | "shotgun"
  | "rocket"
  | "laser"
  | "flamer"
  | "explosion"
  | "reload"
  | "pickup"
  | "powerup"
  | "boss_roar"
  | "shield"
  | "dash"
  | "melee"
  | "keycard"
  | "door_open";

export interface CustomSoundConfig {
  id: SoundPresetId;
  label: string;
  wave: OscillatorType;
  startFreq: number;
  endFreq: number;
  duration: number;
  volume: number;
}

export interface PBRMaterialConfig {
  metalness: number; // 0..1
  roughness: number; // 0..1
  emissive: string;
  emissiveIntensity: number; // 0..3
  clearcoat?: number; // 0..1
}

export interface LightObjectConfig {
  lightType: "point" | "spot" | "directional";
  intensity: number;
  distance: number;
  angle: number; // degrees for spot
}

export type CharacterCategory =
  | "heroes"
  | "enemies"
  | "npcs"
  | "animals"
  | "robots"
  | "fantasy"
  | "vehicles";

export type CharacterHeadShape = "cube" | "sphere" | "capsule" | "robot" | "horned";
export type CharacterHatType = "none" | "cap" | "crown" | "wizard" | "helmet";
export type CharacterGlassesType = "none" | "shades" | "round" | "visor";
export type Character3DArchetype =
  | "humanoid"
  | "slime"
  | "quadruped"
  | "bird"
  | "robot"
  | "vehicle"
  | "dragon"
  | "ghost"
  | "mech";

export interface CharacterCostume {
  id: string;
  name: string;
  kind: "svg" | "image";
  svgMarkup?: string;
  dataUrl?: string;
  paintDocJson?: string;
}

export interface Character3DConfig {
  archetype?: Character3DArchetype;
  bodyColor: string;
  accentColor?: string;
  headShape: CharacterHeadShape;
  size: number;
  hat: CharacterHatType;
  glasses: CharacterGlassesType;
  cape: boolean;
  capeColor?: string;
  importedAssetId?: string;
  importedFormat?: "glb" | "gltf" | "obj";
}

export interface CustomCharacterRecord {
  id: string;
  name: string;
  category: CharacterCategory | "custom";
  kind: ObjectKind;
  behavior: BehaviorType;
  color: string;
  costumes: CharacterCostume[];
  character3D: Character3DConfig;
  imported2dAssetId?: string;
  imported3dAssetId?: string;
  createdAt: number;
  updatedAt: number;
}

export interface SceneObject {
  id: string;
  name: string;
  kind: ObjectKind;
  shape: ObjectShape;
  subKind?: AssetSubKind;
  tags?: string[];
  x: number;
  y: number;
  z: number;
  width: number;
  height: number;
  depth: number;
  rotation: number; // degrees
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  color: string;
  behavior: BehaviorType;
  controlledByPlayer?: boolean;
  speed: number;
  jumpForce: number;
  hp: number;
  points: number;
  patrolRange: number;
  shootInterval: number;
  particleEffect: ParticleStyle;
  animStyle: "none" | "bob" | "spin" | "pulse";
  visible?: boolean;
  castShadow?: boolean;
  material?: PBRMaterialConfig;
  light?: LightObjectConfig;
  characterId?: string;
  costumes?: CharacterCostume[];
  activeCostumeIndex?: number;
  character3D?: Character3DConfig;
  actionSpriteId?: string;
  weaponId?: string;
  bossPhases?: number;
  surfaceKind?: MaterialSurfaceKind;
}

export type WhenTrigger =
  | "key_space"
  | "key_e"
  | "touch_coin"
  | "touch_enemy"
  | "touch_goal"
  | "touch_obstacle"
  | "health_zero"
  | "timer_zero"
  | "score_target"
  | "every_2s";

export type ThenAction =
  | "jump"
  | "add_score_remove"
  | "take_damage"
  | "heal"
  | "win_game"
  | "game_over"
  | "next_scene"
  | "play_sound"
  | "spawn_particles"
  | "show_dialogue"
  | "shoot"
  | "switch_costume";

export interface WhenThenRule {
  id: string;
  enabled: boolean;
  when: WhenTrigger;
  targetValue?: number;
  then: ThenAction;
  param?: string;
  sound: SoundPresetId;
  particles: ParticleStyle;
}

export interface DialogueNode {
  id: string;
  speaker: string;
  text: string;
  trigger: "on_start" | "on_goal" | "on_interact";
}

export interface TileCell {
  col: number;
  row: number;
  color: string;
  solid: boolean;
  layer?: TileLayerId;
}

export interface PostProcessingConfig {
  bloom: boolean;
  bloomStrength: number;
  ao: boolean;
  ssao?: boolean;
  dof?: boolean;
  colorGrading: boolean;
  colorGradePreset?: ColorGradePreset;
  vignette: boolean;
  fxaa?: boolean;
  volumetricRays?: boolean;
  outlines?: boolean;
}

export interface GameScene {
  id: string;
  name: string;
  objects: SceneObject[];
  tiles: TileCell[];
  rules: WhenThenRule[];
  dialogues: DialogueNode[];
  customScript: string;
  backgroundColor: string;
  skyColor: string;
  backdropTheme?: BackdropThemeId;
  fogEnabled: boolean;
  fogColor: string;
  fogDensity: number;
  lightingPreset: "daylight" | "sunset" | "moonlight" | "cloudy" | "studio";
  timeOfDay?: number; // 0..24
  ambientIntensity?: number;
  sunIntensity?: number;
  skyBrightness?: number;
  exposure?: number;
  shadowSoftness?: number;
  pixelArt2D?: boolean;
  parallaxEnabled?: boolean;
  lighting2DEnabled?: boolean;
  postProcessing?: PostProcessingConfig;
  worldWidth?: number;
  worldHeight?: number;
}

export interface HudConfig {
  showScore: boolean;
  showHealth: boolean;
  showTimer: boolean;
  showLives: boolean;
  startHealth: number;
  startLives: number;
  timerSeconds: number;
  targetScore: number;
}

export interface SparkProject {
  id: string;
  title: string;
  description: string;
  icon: string;
  dimension: GameDimension;
  mode2d: Mode2D;
  cameraMode: CameraMode;
  cameraShake: boolean;
  resolution: { width: number; height: number };
  gravity: number;
  safetyFloor?: boolean;
  mobileControls: boolean;
  musicTrack?: MusicLoopId;
  hud: HudConfig;
  scenes: GameScene[];
  activeSceneId: string;
  soundOverrides: Partial<Record<SoundPresetId, CustomSoundConfig>>;
  updatedAt: number;
}

export type LanguageCode = "en" | "hi" | "ur" | "bn" | "ta" | "es" | "ar";
export type FeedbackType = "bug" | "idea" | "other";

export interface ProjectSnapshot {
  id: string;
  projectId: string;
  label: string;
  createdAt: number;
  project: SparkProject;
}

export interface EditorSettings {
  theme: "dark" | "light";
  editorMode: EditorExperienceMode;
  qualityPreset: GraphicsQuality;
  aiEnabled: boolean;
  hintsEnabled: boolean;
  language: LanguageCode;
  colorBlindSafe: boolean;
  textScale: "normal" | "large" | "xlarge";
  snapToGrid: boolean;
  gridSize: number;
  soundMuted: boolean;
  musicEnabled: boolean;
  gameJamMode: boolean;
  gameJamMinutes: number;
  gameJamEndsAt: number | null;
  resolutionScale?: number;
  particlesEnabled?: boolean;
  fpsCap?: 30 | 60 | 120;
  shadowsEnabled?: boolean;
  autoDowngradeFps?: boolean;
}

export interface ConsoleEntry {
  id: string;
  time: string;
  level: "info" | "warn" | "error" | "tip";
  text: string;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  unlockedAt: number | null;
}

export interface TutorialProgressState {
  completedIds: string[];
  walkthroughStep: number;
}

export interface UserProfileData {
  uid: string;
  displayName: string;
  email: string;
  photoUrl?: string;
  completedTutorialIds: string[];
  walkthroughStep: number;
  achievementsUnlocked: string[];
  createdAt?: number;
  updatedAt?: number;
}

export type PlayPhase = "title" | "playing" | "paused" | "victory" | "gameover";

export interface RuntimeActor extends SceneObject {
  vx: number;
  vy: number;
  vz: number;
  originX: number;
  originY: number;
  originZ: number;
  grounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  facingX: number;
  facingZ: number;
  shootTimer: number;
  hitFlashTimer: number;
  squashX: number;
  squashY: number;
  alive: boolean;
  patrolDir: number;
}

export interface RuntimeProjectile {
  id: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  fromPlayer: boolean;
  color: string;
  ttl: number;
}

export interface RuntimeParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface FloatingPopup {
  id: string;
  x: number;
  y: number;
  z: number;
  text: string;
  color: string;
  life: number;
}

export interface RuntimeEvent {
  type: "sound" | "dialogue" | "error";
  sound?: SoundPresetId;
  dialogue?: DialogueNode;
  message?: string;
}

export interface RuntimeState {
  phase: PlayPhase;
  sceneIndex: number;
  sceneId: string;
  actors: RuntimeActor[];
  projectiles: RuntimeProjectile[];
  particles: RuntimeParticle[];
  popups: FloatingPopup[];
  score: number;
  bestScore: number;
  health: number;
  maxHealth: number;
  lives: number;
  timeRemaining: number;
  elapsed: number;
  every2sAccum: number;
  damageCooldown: number;
  shakeTrauma: number;
  hitstopTimer: number;
  activeDialogue: DialogueNode | null;
  shownDialogueIds: string[];
  events: RuntimeEvent[];
  scriptError: string | null;
  statusMessage: string;
  cameraX?: number;
  cameraY?: number;
  worldWidth?: number;
  worldHeight?: number;
}

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jumpHeld: boolean;
  jumpJustPressed: boolean;
  actionJustPressed: boolean;
  yawDelta?: number;
}
