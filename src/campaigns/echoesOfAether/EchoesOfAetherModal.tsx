import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import {
  Award,
  Camera,
  ChevronLeft,
  ChevronRight,
  Compass,
  Crown,
  Flame,
  Heart,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Settings,
  ShoppingBag,
  Sparkles,
  Star,
  Sword,
  Trash2,
  Trophy,
  Volume2,
  VolumeX,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import { audioEngine } from "../../engine/audio";
import { getPbrTextureSet } from "../../graphics/pbrTextures";
import { createEnvironmentIBL, createPostPipeline3D } from "../../graphics/postProcessing3d";
import { PooledParticles3D } from "../../graphics/particles3d";
import { AETHER_ENEMY_CATALOG, AETHER_WORLDS, ECHOES_OF_AETHER_LEVELS } from "./levels";
import {
  AETHER_ACHIEVEMENTS,
  AETHER_SHOP_ITEMS,
  AETHER_SKILLS,
  getActiveSlot,
  loadAetherSaves,
  purchaseAetherShopItem,
  recordAetherLevelCompletion,
  resetActiveAetherSlot,
  saveAetherSaves,
  setSlotDifficulty,
  switchAetherSlot,
  unlockAetherSkill,
  xpNeededForLevel,
} from "./progressStore";
import {
  EAWorldState,
  computeCompassAndMinimap,
  computeEAStars,
  createEAWorld,
  stepEAWorld,
} from "./engine3d";
import { AetherDifficulty, AetherSaveContainer } from "./types";

type ScreenMode =
  | "title"
  | "world_map"
  | "playing"
  | "paused"
  | "win"
  | "gameover"
  | "victory"
  | "skills"
  | "shop"
  | "settings"
  | "credits";

interface EchoesOfAetherModalProps {
  onClose: () => void;
  onEditCopy: () => void;
}

interface HudState {
  health: number;
  maxHealth: number;
  mana: number;
  maxMana: number;
  coins: number;
  xpEarned: number;
  relics: number;
  totalRelics: number;
  elapsed: number;
  gliding: boolean;
  compassDeg: number;
  compassDist: number;
  compassLabel: string;
  markers: Array<{ x: number; z: number; kind: "portal" | "boss" | "relic" | "enemy" }>;
  bossName: string | null;
  bossHp: number;
  bossMaxHp: number;
  bossPhase: 1 | 2 | 3;
  dialogue: { speaker: string; lines: string[]; index: number } | null;
}

const isSoftwareGl = (() => {
  if (typeof document === "undefined") return false;
  try {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2") || c.getContext("webgl");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
})();

export const EchoesOfAetherModal: React.FC<EchoesOfAetherModalProps> = ({
  onClose,
  onEditCopy,
}) => {
  const [saveContainer, setSaveContainer] = useState<AetherSaveContainer>(() => loadAetherSaves());
  const activeSlot = useMemo(() => getActiveSlot(saveContainer), [saveContainer]);

  const [screen, setScreen] = useState<ScreenMode>("title");
  const [selectedWorldIndex, setSelectedWorldIndex] = useState<number>(1);
  const [activeGlobalIndex, setActiveGlobalIndex] = useState<number>(1);
  const [photoMode, setPhotoMode] = useState(false);
  const [hideHudInPhoto, setHideHudInPhoto] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [bossBanner, setBossBanner] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [winSummary, setWinSummary] = useState<{
    stars: number;
    relics: number;
    coins: number;
    xp: number;
    elapsed: number;
    levelName: string;
    isFinalBoss: boolean;
  } | null>(null);

  const [touchControls] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia?.("(pointer: coarse)").matches || window.innerWidth < 768;
  });

  const [hud, setHud] = useState<HudState>({
    health: 5,
    maxHealth: 5,
    mana: 100,
    maxMana: 100,
    coins: 0,
    xpEarned: 0,
    relics: 0,
    totalRelics: 3,
    elapsed: 0,
    gliding: false,
    compassDeg: 0,
    compassDist: 0,
    compassLabel: "Portal",
    markers: [],
    bossName: null,
    bossHp: 0,
    bossMaxHp: 0,
    bossPhase: 1,
    dialogue: null,
  });

  const mountRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const worldRef = useRef<EAWorldState | null>(null);
  const rebuildMeshesRef = useRef<((w: EAWorldState) => void) | null>(null);
  const screenRef = useRef<ScreenMode>(screen);
  screenRef.current = screen;
  const photoModeRef = useRef<boolean>(photoMode);
  photoModeRef.current = photoMode;
  const saveRef = useRef<AetherSaveContainer>(saveContainer);
  saveRef.current = saveContainer;

  const keysHeldRef = useRef<Set<string>>(new Set());
  const pendingRef = useRef({
    jump: false,
    attack: false,
    bolt: false,
    dodge: false,
    interact: false,
  });
  const cameraYawRef = useRef(0);
  const cameraPitchRef = useRef(0.42);
  const flythroughTimerRef = useRef(0);
  const touchJoystickRef = useRef({
    active: false,
    dx: 0,
    dz: 0,
    jumpHeld: false,
    sprintHeld: false,
  });
  const [joystickKnob, setJoystickKnob] = useState({ x: 0, y: 0 });

  // World-themed Web Audio music playback
  useEffect(() => {
    audioEngine.setMuted(saveContainer.muted);
    if (screen === "playing" && !saveContainer.muted) {
      const lvl = ECHOES_OF_AETHER_LEVELS[activeGlobalIndex - 1];
      const worldMeta = AETHER_WORLDS.find((w) => w.index === lvl?.worldIndex) ?? AETHER_WORLDS[0];
      audioEngine.startMusic(lvl?.isBoss ? "boss_battle" : worldMeta.musicTrack);
    } else {
      audioEngine.stopMusic();
    }
    return () => audioEngine.stopMusic();
  }, [screen, saveContainer.muted, activeGlobalIndex]);

  const startLevel = useCallback((globalIdx: number) => {
    const clamped = Math.max(1, Math.min(30, globalIdx));
    const lvlDef = ECHOES_OF_AETHER_LEVELS[clamped - 1];
    const slot = getActiveSlot(saveRef.current);
    const w = createEAWorld(lvlDef, slot);
    worldRef.current = w;
    keysHeldRef.current.clear();
    pendingRef.current = { jump: false, attack: false, bolt: false, dodge: false, interact: false };
    cameraYawRef.current = 0;
    cameraPitchRef.current = 0.42;
    flythroughTimerRef.current = lvlDef.isBoss ? 1.8 : 0;
    setActiveGlobalIndex(clamped);
    setSelectedWorldIndex(lvlDef.worldIndex);
    setPhotoMode(false);
    setHideHudInPhoto(false);
    setWinSummary(null);
    if (lvlDef.isBoss) {
      const wm = AETHER_WORLDS.find((x) => x.index === lvlDef.worldIndex);
      setBossBanner(`${wm?.bossName ?? "Guardian"} Awakens!`);
      window.setTimeout(() => setBossBanner(null), 2400);
    } else {
      setBossBanner(null);
    }

    const comp = computeCompassAndMinimap(w);
    const boss = w.entities.find((e) => e.type === "boss");
    const wm = AETHER_WORLDS.find((x) => x.index === lvlDef.worldIndex);
    setHud({
      health: w.health,
      maxHealth: w.maxHealth,
      mana: w.mana,
      maxMana: w.maxMana,
      coins: 0,
      xpEarned: 0,
      relics: 0,
      totalRelics: w.totalRelics,
      elapsed: 0,
      gliding: false,
      compassDeg: comp.angleDeg,
      compassDist: comp.distanceMeters,
      compassLabel: comp.label,
      markers: comp.markers,
      bossName: boss ? wm?.bossName ?? "Guardian" : null,
      bossHp: boss?.hp ?? 0,
      bossMaxHp: boss?.maxHp ?? 0,
      bossPhase: 1,
      dialogue: null,
    });

    setScreen("playing");
    rebuildMeshesRef.current?.(w);
    (document.activeElement as HTMLElement | null)?.blur?.();
  }, []);

  // Keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(code)) {
        if (screenRef.current === "playing" || screenRef.current === "title") {
          e.preventDefault();
        }
      }
      if (code === "Escape" || code === "KeyP") {
        if (photoModeRef.current) {
          setPhotoMode(false);
          setHideHudInPhoto(false);
          return;
        }
        if (screenRef.current === "playing") {
          setScreen("paused");
          return;
        }
        if (screenRef.current === "paused") {
          setScreen("playing");
          return;
        }
      }
      if (screenRef.current === "playing" && code === "KeyC") {
        setPhotoMode((p) => !p);
        return;
      }
      if (!keysHeldRef.current.has(code)) {
        if (code === "Space") pendingRef.current.jump = true;
        if (code === "KeyJ") pendingRef.current.attack = true;
        if (code === "KeyK") pendingRef.current.bolt = true;
        if (code === "KeyQ") pendingRef.current.dodge = true;
        if (code === "KeyE") pendingRef.current.interact = true;
      }
      keysHeldRef.current.add(code);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysHeldRef.current.delete(e.code);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  // Three.js Renderer + Scene Loop
  useEffect(() => {
    const host = mountRef.current;
    if (!host) return;
    const width = Math.max(320, host.clientWidth || 960);
    const height = Math.max(240, host.clientHeight || 540);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      preserveDrawingBuffer: true,
      powerPreference: isSoftwareGl ? "low-power" : "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    if (!isSoftwareGl) {
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    host.innerHTML = "";
    host.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const threeScene = new THREE.Scene();
    threeScene.background = new THREE.Color("#38bdf8");
    threeScene.fog = new THREE.FogExp2("#bae6fd", 0.009);

    const camera = new THREE.PerspectiveCamera(58, width / height, 0.2, 260);
    camera.position.set(0, 6, 12);

    const disposeIBL = createEnvironmentIBL(renderer, threeScene, isSoftwareGl);
    const post = createPostPipeline3D(renderer, threeScene, camera, width, height, isSoftwareGl);
    if (post) {
      post.configure(
        {
          bloom: true,
          bloomStrength: 0.36,
          ao: false,
          ssao: false,
          dof: false,
          vignette: true,
          volumetricRays: true,
          fxaa: true,
          outlines: false,
          colorGrading: true,
          colorGradePreset: "vivid",
        },
        isSoftwareGl ? "low" : "high",
      );
    }

    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 0.78);
    threeScene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfffbeb, 1.45);
    sun.position.set(22, 34, 18);
    if (!isSoftwareGl) {
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.camera.left = -28;
      sun.shadow.camera.right = 28;
      sun.shadow.camera.top = 28;
      sun.shadow.camera.bottom = -28;
    }
    threeScene.add(sun);
    threeScene.add(sun.target);

    // Pooled 3D particle system
    const particles = new PooledParticles3D(140, 56);
    threeScene.add(particles.mesh);
    threeScene.add(particles.ambientMesh);

    // Sky Stars & Sun Orb
    const sunOrb = new THREE.Mesh(
      new THREE.SphereGeometry(2.8, 14, 14),
      new THREE.MeshBasicMaterial({ color: 0xfef08a }),
    );
    threeScene.add(sunOrb);

    const starPositions = new Float32Array(120 * 3);
    for (let i = 0; i < 120; i++) {
      const a = Math.random() * Math.PI * 2;
      const elev = 0.25 + Math.random() * 0.9;
      const r = 95;
      starPositions[i * 3] = Math.cos(a) * Math.cos(elev) * r;
      starPositions[i * 3 + 1] = Math.sin(elev) * r;
      starPositions[i * 3 + 2] = Math.sin(a) * Math.cos(elev) * r;
    }
    const starsGeo = new THREE.BufferGeometry();
    starsGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    const starsMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.7, transparent: true, opacity: 0 });
    const starPoints = new THREE.Points(starsGeo, starsMat);
    threeScene.add(starPoints);

    // Shared geometries
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const sphereGeo = new THREE.SphereGeometry(0.5, 16, 12);
    const cylGeo = new THREE.CylinderGeometry(0.45, 0.45, 1, 12);
    const coneGeo = new THREE.ConeGeometry(0.65, 1.3, 10);
    const octaGeo = new THREE.OctahedronGeometry(0.55, 0);
    const torusGeo = new THREE.TorusGeometry(0.95, 0.14, 10, 22);

    // Hero Beveled 3D Knight Rig
    const heroGroup = new THREE.Group();
    const heroBodyMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.35, metalness: 0.25 });
    const heroTrimMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.5 });
    const heroVisorMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.5 });

    const torso = new THREE.Mesh(boxGeo, heroBodyMat);
    torso.scale.set(0.72, 0.85, 0.46);
    torso.position.y = 0.85;
    torso.castShadow = !isSoftwareGl;

    const head = new THREE.Mesh(sphereGeo, heroBodyMat);
    head.scale.set(0.65, 0.65, 0.65);
    head.position.y = 1.5;
    head.castShadow = !isSoftwareGl;

    const visor = new THREE.Mesh(boxGeo, heroVisorMat);
    visor.scale.set(0.44, 0.16, 0.15);
    visor.position.set(0, 1.52, 0.28);

    const swordPivot = new THREE.Group();
    swordPivot.position.set(0.52, 0.9, 0.15);
    const swordBlade = new THREE.Mesh(boxGeo, heroTrimMat);
    swordBlade.scale.set(0.11, 0.95, 0.16);
    swordBlade.position.set(0, 0.48, 0.22);
    swordBlade.rotation.x = Math.PI * 0.28;
    swordPivot.add(swordBlade);

    const wingL = new THREE.Mesh(boxGeo, heroTrimMat);
    wingL.scale.set(0.95, 0.08, 0.44);
    wingL.position.set(-0.68, 1.08, -0.25);
    wingL.visible = false;

    const wingR = new THREE.Mesh(boxGeo, heroTrimMat);
    wingR.scale.set(0.95, 0.08, 0.44);
    wingR.position.set(0.68, 1.08, -0.25);
    wingR.visible = false;

    heroGroup.add(torso, head, visor, swordPivot, wingL, wingR);
    threeScene.add(heroGroup);

    const levelGroup = new THREE.Group();
    threeScene.add(levelGroup);
    const entityMeshMap = new Map<string, THREE.Object3D>();
    const projectileMeshes: THREE.Mesh[] = [];
    const projMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const eProjMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });

    const pbrMats = new Map<string, THREE.MeshStandardMaterial>();
    const getSurfaceMat = (colorHex: string, kind: "grass" | "stone" | "wood" | "metal" | "sand" | "snow" | "lava") => {
      const k = `${kind}_${colorHex}`;
      const found = pbrMats.get(k);
      if (found) return found;
      const pbr = getPbrTextureSet(kind);
      const mat = new THREE.MeshStandardMaterial({
        color: colorHex,
        normalMap: pbr.normalMap,
        roughnessMap: pbr.roughnessMap,
        aoMap: pbr.aoMap,
        roughness: kind === "metal" ? 0.35 : 0.8,
        metalness: kind === "metal" ? 0.55 : 0.08,
      });
      pbrMats.set(k, mat);
      return mat;
    };

    const rebuildMeshes = (world: EAWorldState) => {
      levelGroup.clear();
      entityMeshMap.clear();

      const worldMeta = AETHER_WORLDS.find((w) => w.index === world.level.worldIndex) ?? AETHER_WORLDS[0];
      threeScene.background = new THREE.Color(world.level.skyColor);
      threeScene.fog = new THREE.FogExp2(world.level.fogColor, 0.0085);

      const skin = AETHER_SHOP_ITEMS.find((i) => i.id === getActiveSlot(saveRef.current).equippedSkin);
      if (skin?.primaryColor) heroBodyMat.color.set(skin.primaryColor);
      if (skin?.accentColor) heroTrimMat.color.set(skin.accentColor);

      for (const ent of world.entities) {
        let obj: THREE.Object3D;
        if (ent.type === "platform") {
          const grp = new THREE.Group();
          const topMat = getSurfaceMat(ent.color || worldMeta.topColor, worldMeta.surfaceKind);
          const rockMat = getSurfaceMat(worldMeta.rockColor, "stone");
          const top = new THREE.Mesh(boxGeo, topMat);
          top.scale.set(ent.w, 0.5, ent.d);
          top.position.y = -0.25;
          top.receiveShadow = !isSoftwareGl;
          const under = new THREE.Mesh(boxGeo, rockMat);
          under.scale.set(ent.w * 0.92, Math.max(0.8, ent.h - 0.5), ent.d * 0.92);
          under.position.y = -0.5 - Math.max(0.8, ent.h - 0.5) * 0.5;
          grp.add(top, under);
          grp.position.set(ent.x, ent.y, ent.z);
          obj = grp;
        } else if (ent.type === "moving_platform" || ent.type === "crumbling_tile") {
          const mat = getSurfaceMat(
            ent.type === "moving_platform" ? "#6366f1" : "#cbd5e1",
            ent.type === "moving_platform" ? "metal" : "stone",
          );
          const m = new THREE.Mesh(boxGeo, mat);
          m.scale.set(ent.w, ent.h, ent.d);
          m.position.set(ent.x, ent.y - ent.h * 0.5, ent.z);
          m.receiveShadow = !isSoftwareGl;
          obj = m;
        } else if (ent.type === "gate" || ent.type === "pillar") {
          const mat = getSurfaceMat(ent.type === "gate" ? "#d97706" : worldMeta.rockColor, "stone");
          const m = new THREE.Mesh(boxGeo, mat);
          m.scale.set(ent.w, ent.h, ent.d);
          m.position.set(ent.x, ent.y + ent.h * 0.5, ent.z);
          m.castShadow = !isSoftwareGl;
          obj = m;
        } else if (ent.type === "portal") {
          const grp = new THREE.Group();
          const ring = new THREE.Mesh(
            torusGeo,
            new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.7 }),
          );
          ring.scale.set(1.25, 1.5, 1);
          ring.position.y = 1.55;
          grp.add(ring);
          grp.position.set(ent.x, ent.y, ent.z);
          obj = grp;
        } else if (ent.type === "coin" || ent.type === "relic" || ent.type === "key") {
          const m = new THREE.Mesh(
            ent.type === "coin" ? cylGeo : octaGeo,
            new THREE.MeshStandardMaterial({
              color: ent.type === "relic" ? 0x38bdf8 : 0xfacc15,
              emissive: ent.type === "relic" ? 0x0284c7 : 0xca8a04,
              emissiveIntensity: 0.45,
              metalness: 0.5,
              roughness: 0.25,
            }),
          );
          m.scale.set(0.8, ent.type === "coin" ? 0.22 : 1.05, 0.8);
          if (ent.type === "coin") m.rotation.x = Math.PI * 0.5;
          m.position.set(ent.x, ent.y + 0.65, ent.z);
          obj = m;
        } else if (ent.type === "heart" || ent.type === "mana_orb") {
          const m = new THREE.Mesh(
            sphereGeo,
            new THREE.MeshStandardMaterial({
              color: ent.type === "heart" ? 0xf43f5e : 0x60a5fa,
              emissive: ent.type === "heart" ? 0xbe123c : 0x2563eb,
              emissiveIntensity: 0.5,
            }),
          );
          m.scale.setScalar(0.85);
          m.position.set(ent.x, ent.y + 0.6, ent.z);
          obj = m;
        } else if (ent.type === "bounce_pad" || ent.type === "switch" || ent.type === "ice_pad" || ent.type === "conveyor_pad" || ent.type === "lava" || ent.type === "water" || ent.type === "spikes") {
          const colorMap: Record<string, number> = {
            bounce_pad: 0xf59e0b,
            switch: 0x22d3ee,
            ice_pad: 0xbae6fd,
            conveyor_pad: 0x64748b,
            lava: 0xea580c,
            water: 0x0ea5e9,
            spikes: 0xdc2626,
          };
          const m = new THREE.Mesh(
            boxGeo,
            new THREE.MeshStandardMaterial({
              color: colorMap[ent.type] ?? 0x94a3b8,
              emissive: ent.type === "lava" || ent.type === "bounce_pad" ? colorMap[ent.type] : 0x000000,
              emissiveIntensity: ent.type === "lava" ? 0.75 : 0.35,
              transparent: ent.type === "water",
              opacity: ent.type === "water" ? 0.78 : 1,
            }),
          );
          m.scale.set(ent.w, 0.28, ent.d);
          m.position.set(ent.x, ent.y + 0.14, ent.z);
          obj = m;
        } else if (ent.type === "checkpoint" || ent.type === "shrine" || ent.type === "lantern") {
          const grp = new THREE.Group();
          const base = new THREE.Mesh(cylGeo, getSurfaceMat("#64748b", "stone"));
          base.scale.set(0.6, 1.4, 0.6);
          base.position.y = 0.7;
          const orb = new THREE.Mesh(
            octaGeo,
            new THREE.MeshStandardMaterial({
              color: ent.type === "shrine" ? 0x10b981 : ent.type === "lantern" ? 0xfef08a : 0x38bdf8,
              emissive: ent.type === "shrine" ? 0x059669 : 0x0284c7,
              emissiveIntensity: 0.7,
            }),
          );
          orb.scale.setScalar(0.65);
          orb.position.y = 1.75;
          grp.add(base, orb);
          grp.position.set(ent.x, ent.y, ent.z);
          obj = grp;
        } else if (ent.type === "tree") {
          const grp = new THREE.Group();
          const trunk = new THREE.Mesh(cylGeo, getSurfaceMat("#78350f", "wood"));
          trunk.scale.set(0.45, 1.4, 0.45);
          trunk.position.y = 0.7;
          const crown = new THREE.Mesh(coneGeo, getSurfaceMat(worldMeta.topColor, "grass"));
          crown.scale.set(1.3, 1.8, 1.3);
          crown.position.y = 2.0;
          crown.castShadow = !isSoftwareGl;
          grp.add(trunk, crown);
          grp.position.set(ent.x, ent.y, ent.z);
          obj = grp;
        } else if (ent.type === "npc") {
          const grp = new THREE.Group();
          const body = new THREE.Mesh(cylGeo, new THREE.MeshStandardMaterial({ color: 0xa855f7 }));
          body.scale.set(0.7, 1.0, 0.7);
          body.position.y = 0.65;
          const nhead = new THREE.Mesh(sphereGeo, new THREE.MeshStandardMaterial({ color: 0xfde68a }));
          nhead.scale.setScalar(0.55);
          nhead.position.y = 1.4;
          grp.add(body, nhead);
          grp.position.set(ent.x, ent.y, ent.z);
          obj = grp;
        } else if (ent.type === "enemy" || ent.type === "boss") {
          const isBoss = ent.type === "boss";
          const cat = AETHER_ENEMY_CATALOG.find((c) => c.kind === ent.enemyKind);
          const col = isBoss ? worldMeta.themeColor : cat?.color ?? "#ec4899";
          const grp = new THREE.Group();
          const eBody = new THREE.Mesh(
            boxGeo,
            new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, metalness: isBoss ? 0.35 : 0.1 }),
          );
          eBody.scale.set(ent.w * 0.75, ent.h * 0.72, ent.d * 0.75);
          eBody.position.y = ent.h * 0.42;
          eBody.castShadow = !isSoftwareGl;
          const eyes = new THREE.Mesh(boxGeo, new THREE.MeshBasicMaterial({ color: 0xfef08a }));
          eyes.scale.set(ent.w * 0.45, ent.h * 0.16, 0.16);
          eyes.position.set(0, ent.h * 0.58, ent.d * 0.36);
          grp.add(eBody, eyes);
          grp.position.set(ent.x, ent.y, ent.z);
          obj = grp;
        } else {
          const m = new THREE.Mesh(boxGeo, getSurfaceMat(worldMeta.rockColor, "stone"));
          m.scale.set(0.8, 0.8, 0.8);
          m.position.set(ent.x, ent.y + 0.4, ent.z);
          obj = m;
        }
        levelGroup.add(obj);
        entityMeshMap.set(ent.id, obj);
      }
    };
    rebuildMeshesRef.current = rebuildMeshes;

    // Mouse-drag orbit camera (works during play AND free Photo Mode)
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      cameraYawRef.current -= dx * 0.008;
      cameraPitchRef.current = Math.max(0.14, Math.min(1.15, cameraPitchRef.current + dy * 0.006));
    };
    const onPointerUp = () => {
      dragging = false;
    };
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    const onResize = () => {
      const w = Math.max(320, host.clientWidth || 960);
      const h = Math.max(240, host.clientHeight || 540);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      post?.resize(w, h);
    };
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(onResize) : null;
    ro?.observe(host);

    let raf = 0;
    let lastTime = performance.now();
    let hudSyncAccum = 0;
    const raycaster = new THREE.Raycaster();
    const camDirVec = new THREE.Vector3();
    const camTargetVec = new THREE.Vector3();

    const loop = (now: number) => {
      raf = window.requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const world = worldRef.current;
      if (!world) return;

      // Poll Gamepad
      const gp = navigator.getGamepads?.()?.[0];
      let gpX = 0;
      let gpZ = 0;
      if (gp) {
        if (Math.abs(gp.axes[0] ?? 0) > 0.2) gpX = gp.axes[0];
        if (Math.abs(gp.axes[1] ?? 0) > 0.2) gpZ = gp.axes[1];
        if (Math.abs(gp.axes[2] ?? 0) > 0.2) cameraYawRef.current -= gp.axes[2] * 2.2 * dt;
      }

      if (screenRef.current === "playing" && !photoModeRef.current) {
        const keys = keysHeldRef.current;
        const j = touchJoystickRef.current;
        let moveX = (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0) - (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0) + j.dx + gpX;
        let moveZ = (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0) - (keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0) + j.dz + gpZ;
        moveX = Math.max(-1, Math.min(1, moveX));
        moveZ = Math.max(-1, Math.min(1, moveZ));

        const jumpPressed = pendingRef.current.jump;
        const attackPressed = pendingRef.current.attack;
        const boltPressed = pendingRef.current.bolt;
        const dodgePressed = pendingRef.current.dodge;
        const interactPressed = pendingRef.current.interact;
        pendingRef.current = { jump: false, attack: false, bolt: false, dodge: false, interact: false };

        stepEAWorld(
          world,
          {
            moveX,
            moveZ,
            cameraYaw: cameraYawRef.current,
            sprintHeld: keys.has("ShiftLeft") || keys.has("ShiftRight") || j.sprintHeld,
            jumpHeld: keys.has("Space") || j.jumpHeld,
            jumpJustPressed: jumpPressed,
            attackJustPressed: attackPressed,
            boltJustPressed: boltPressed,
            dodgeJustPressed: dodgePressed,
            interactJustPressed: interactPressed,
          },
          dt,
        );

        // Drain world events into audio, particles, boss banners
        while (world.events.length > 0) {
          const ev = world.events.shift()!;
          if (ev.type === "sound") audioEngine.playPreset(ev.id);
          else if (ev.type === "burst") particles.spawnBurst(ev.x, ev.y, ev.z, ev.color, ev.count ?? 8);
          else if (ev.type === "boss_phase") {
            setBossBanner(`${ev.bossName} enters Phase ${ev.phase}!`);
            window.setTimeout(() => setBossBanner(null), 2200);
          }
        }

        if (world.status === "won") {
          const stars = computeEAStars(world);
          const nextSaves = recordAetherLevelCompletion(
            saveRef.current,
            world.level.id,
            world.level.globalIndex,
            stars,
            world.relics,
            world.coins,
            world.xpEarned + 40,
            world.elapsed,
          );
          setSaveContainer(nextSaves);
          setWinSummary({
            stars,
            relics: world.relics,
            coins: world.coins,
            xp: world.xpEarned + 40,
            elapsed: world.elapsed,
            levelName: world.level.name,
            isFinalBoss: world.level.globalIndex === 30,
          });
          setScreen(world.level.globalIndex === 30 ? "victory" : "win");
        } else if (world.status === "lost") {
          setScreen("gameover");
        }
      }

      // Sync Hero & World Meshes
      const p = world.player;
      heroGroup.position.set(p.x, p.y, p.z);
      heroGroup.rotation.y = p.yaw;
      wingL.visible = p.gliding;
      wingR.visible = p.gliding;
      swordPivot.rotation.x = p.attackTimer > 0 ? -Math.sin((p.attackTimer / 0.26) * Math.PI) * 1.45 : 0;
      heroGroup.visible = p.invulnTimer <= 0 || Math.floor(world.elapsed * 16) % 2 === 0;

      for (const ent of world.entities) {
        const obj = entityMeshMap.get(ent.id);
        if (!obj) continue;
        obj.visible = ent.alive;
        if (!ent.alive) continue;
        if (ent.type === "moving_platform") {
          obj.position.set(ent.x, ent.y - ent.h * 0.5, ent.z);
        } else if (ent.type === "coin" || ent.type === "relic" || ent.type === "key") {
          obj.position.set(ent.x, ent.y + 0.65 + Math.sin(world.elapsed * 3.2 + ent.phase) * 0.16, ent.z);
          obj.rotation.y = world.elapsed * 2.1;
        } else if (ent.type === "enemy" || ent.type === "boss") {
          obj.position.set(ent.x, ent.y, ent.z);
          obj.rotation.y = Math.atan2(p.x - ent.x, p.z - ent.z);
        } else if (ent.type === "portal") {
          obj.rotation.y = world.elapsed * 1.4;
        }
      }

      // Sync Projectile Meshes
      while (projectileMeshes.length < world.projectiles.length) {
        const m = new THREE.Mesh(sphereGeo, projMat);
        m.scale.setScalar(0.45);
        threeScene.add(m);
        projectileMeshes.push(m);
      }
      projectileMeshes.forEach((m, idx) => {
        const pr = world.projectiles[idx];
        if (!pr) {
          m.visible = false;
          return;
        }
        m.visible = true;
        m.material = pr.fromPlayer ? projMat : eProjMat;
        m.position.set(pr.x, pr.y, pr.z);
      });

      // Sky & Day-Night update
      const sunAngle = ((world.timeOfDay - 6) / 24) * Math.PI * 2;
      sunOrb.position.set(Math.cos(sunAngle) * 70, Math.sin(sunAngle) * 70, -40);
      const isNight = Math.sin(sunAngle) < 0.05;
      starsMat.opacity = isNight ? 0.85 : 0.0;
      sun.position.set(p.x + 18, p.y + 30, p.z + 16);
      sun.target.position.set(p.x, p.y, p.z);

      particles.update(dt, world.elapsed, p.x, p.z, !isSoftwareGl);

      // Camera: Boss Flythrough or Third-Person w/ occlusion pull-in
      if (flythroughTimerRef.current > 0) {
        flythroughTimerRef.current = Math.max(0, flythroughTimerRef.current - dt);
        const angle = (1 - flythroughTimerRef.current / 1.8) * Math.PI;
        camera.position.set(Math.sin(angle) * 14, 7.5, Math.cos(angle) * 14 - 4);
        camera.lookAt(0, 1.8, -4.5);
      } else {
        const distDesired = photoModeRef.current ? 11.5 : 8.6;
        const yaw = cameraYawRef.current;
        const pitch = cameraPitchRef.current;
        camTargetVec.set(p.x, p.y + 1.45, p.z);
        const offsetX = Math.sin(yaw) * Math.cos(pitch) * distDesired;
        const offsetY = Math.sin(pitch) * distDesired;
        const offsetZ = Math.cos(yaw) * Math.cos(pitch) * distDesired;

        // Occlusion pull-in raycast against static platforms/gates
        camDirVec.set(offsetX, offsetY, offsetZ).normalize();
        raycaster.set(camTargetVec, camDirVec);
        raycaster.far = distDesired;
        const hits = raycaster.intersectObjects(levelGroup.children, true);
        const finalDist = hits.length > 0 && hits[0].distance > 2.2 ? hits[0].distance - 0.5 : distDesired;

        camera.position.lerp(
          new THREE.Vector3(
            camTargetVec.x + camDirVec.x * finalDist,
            camTargetVec.y + camDirVec.y * finalDist,
            camTargetVec.z + camDirVec.z * finalDist,
          ),
          0.22,
        );
        camera.lookAt(camTargetVec);
      }

      if (post) post.composer.render();
      else renderer.render(threeScene, camera);

      hudSyncAccum += dt;
      if (hudSyncAccum >= 0.1) {
        hudSyncAccum = 0;
        const comp = computeCompassAndMinimap(world);
        const boss = world.entities.find((e) => e.type === "boss" && e.alive);
        const wm = AETHER_WORLDS.find((x) => x.index === world.level.worldIndex);
        setHud({
          health: world.health,
          maxHealth: world.maxHealth,
          mana: Math.round(world.mana),
          maxMana: world.maxMana,
          coins: world.coins,
          xpEarned: world.xpEarned,
          relics: world.relics,
          totalRelics: world.totalRelics,
          elapsed: world.elapsed,
          gliding: p.gliding,
          compassDeg: comp.angleDeg,
          compassDist: comp.distanceMeters,
          compassLabel: comp.label,
          markers: comp.markers,
          bossName: boss ? wm?.bossName ?? "Guardian" : null,
          bossHp: boss?.hp ?? 0,
          bossMaxHp: boss?.maxHp ?? 0,
          bossPhase: boss?.bossPhase ?? 1,
          dialogue: world.activeDialogue ? { ...world.activeDialogue } : null,
        });
      }
    };

    raf = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(raf);
      ro?.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      disposeIBL();
      post?.dispose();
      renderer.dispose();
    };
  }, []);

  const handleCapturePhoto = () => {
    const canvas = rendererRef.current?.domElement;
    if (!canvas) return;
    try {
      const url = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = url;
      a.download = `echoes-of-aether-photo-${Date.now()}.png`;
      a.click();
      setFeedback("Snapshot downloaded!");
      window.setTimeout(() => setFeedback(null), 2200);
    } catch {
      setFeedback("Screenshot unavailable in this browser context.");
    }
  };

  const selectedWorldMeta = AETHER_WORLDS.find((w) => w.index === selectedWorldIndex) ?? AETHER_WORLDS[0];
  const worldLevels = ECHOES_OF_AETHER_LEVELS.filter((l) => l.worldIndex === selectedWorldIndex);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#050811] text-slate-100 flex flex-col select-none"
      data-testid="echoes-of-aether-modal"
    >
      {/* Top Bar (hidden only when Photo Mode Hide-HUD is active) */}
      {!(photoMode && hideHudInPhoto) && (
        <header className="flex items-center justify-between px-4 py-2.5 bg-slate-950/90 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-violet-600 flex items-center justify-center font-bold text-slate-950">
              EA
            </div>
            <div>
              <div className="font-display font-bold text-sm tracking-wide flex items-center gap-2">
                <span>Echoes of Aether</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-semibold">
                  Lv.{activeSlot.heroLevel} · {activeSlot.difficulty.toUpperCase()}
                </span>
              </div>
              <div className="text-[11px] text-slate-400">
                5 Worlds · 30 3D Stages · Coins: {activeSlot.coins} · Relics: {activeSlot.totalRelics}/90
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setScreen("world_map")}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold"
            >
              World Map
            </button>
            <button
              type="button"
              onClick={() => setScreen("skills")}
              className="px-2.5 py-1.5 rounded-lg bg-violet-600/30 border border-violet-500/40 hover:bg-violet-600/50 text-xs font-semibold flex items-center gap-1"
            >
              <Zap className="w-3.5 h-3.5 text-violet-300" />
              Skills ({activeSlot.skillPoints})
            </button>
            <button
              type="button"
              onClick={() => setScreen("shop")}
              className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 border border-amber-500/40 hover:bg-amber-500/35 text-xs font-semibold flex items-center gap-1"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-amber-300" />
              Shop
            </button>
            <button
              type="button"
              onClick={() => {
                const next = saveAetherSaves({ ...saveContainer, muted: !saveContainer.muted });
                setSaveContainer(next);
              }}
              aria-label="Toggle Sound"
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700"
            >
              {saveContainer.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setScreen("settings")}
              aria-label="Settings"
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700"
            >
              <Settings className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onEditCopy}
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 text-xs font-semibold"
            >
              <Wrench className="w-3.5 h-3.5" />
              Edit in Studio
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Echoes of Aether"
              className="p-1.5 rounded-lg bg-rose-500/20 text-rose-300 hover:bg-rose-500/35"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>
      )}

      {/* Main Content Stage */}
      <div className="relative flex-1 overflow-hidden">
        {/* Persistent Three.js Canvas Mount */}
        <div ref={mountRef} className="w-full h-full" />

        {/* Playing HUD Overlay */}
        {screen === "playing" && !(photoMode && hideHudInPhoto) && (
          <div className="pointer-events-none fixed inset-x-0 top-14 bottom-0 flex flex-col justify-between p-4">
            <div className="flex items-start justify-between gap-4">
              {/* Left: Hearts, Mana, XP & Relics */}
              <div className="bg-slate-950/75 backdrop-blur-md border border-white/10 rounded-xl px-3.5 py-2.5 space-y-1.5 min-w-[210px]">
                <div className="flex items-center gap-1">
                  {Array.from({ length: hud.maxHealth }).map((_, idx) => (
                    <Heart
                      key={idx}
                      className={`w-4 h-4 ${idx < hud.health ? "text-rose-500 fill-rose-500" : "text-slate-600"}`}
                    />
                  ))}
                  <span className="ml-2 text-xs font-semibold text-amber-300">🪙 {hud.coins}</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 to-blue-500 transition-all"
                    style={{ width: `${Math.round((hud.mana / Math.max(1, hud.maxMana)) * 100)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-300">
                  <span>Relics {hud.relics}/{hud.totalRelics}</span>
                  <span>XP +{hud.xpEarned}</span>
                </div>
              </div>

              {/* Center: Boss Health Bar & Phase */}
              {hud.bossName && (
                <div className="bg-slate-950/85 backdrop-blur-md border border-orange-500/40 rounded-xl px-4 py-2 min-w-[260px] text-center">
                  <div className="text-xs font-bold text-orange-300 flex items-center justify-center gap-1.5">
                    <Flame className="w-3.5 h-3.5 text-orange-400" />
                    {hud.bossName} · Phase {hud.bossPhase}/3
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-slate-800 mt-1 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-red-500 to-amber-400 transition-all"
                      style={{ width: `${Math.round((hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100)}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Right: Compass + Minimap + Pause / Photo Mode buttons */}
              <div className="flex items-start gap-2 pointer-events-auto">
                <div className="bg-slate-950/75 backdrop-blur-md border border-white/10 rounded-xl p-2 flex items-center gap-2.5">
                  <div className="relative w-14 h-14 rounded-full bg-slate-900 border border-cyan-500/35 overflow-hidden">
                    <div className="absolute left-1/2 top-1/2 w-1.5 h-1.5 -ml-[3px] -mt-[3px] rounded-full bg-white" />
                    {hud.markers.slice(0, 12).map((mk, i) => {
                      const cx = Math.max(-22, Math.min(22, mk.x));
                      const cz = Math.max(-22, Math.min(22, mk.z));
                      const col =
                        mk.kind === "portal"
                          ? "bg-emerald-400"
                          : mk.kind === "boss"
                            ? "bg-orange-400"
                            : mk.kind === "relic"
                              ? "bg-cyan-400"
                              : "bg-rose-400";
                      return (
                        <div
                          key={i}
                          className={`absolute w-1.5 h-1.5 rounded-full ${col}`}
                          style={{ left: `${28 + cx}px`, top: `${28 + cz}px` }}
                        />
                      );
                    })}
                  </div>
                  <div className="text-[11px]">
                    <div className="flex items-center gap-1 text-cyan-300 font-semibold">
                      <Compass className="w-3.5 h-3.5" />
                      {hud.compassLabel}
                    </div>
                    <div className="text-slate-300">{hud.compassDist}m</div>
                    <div className="text-slate-400">{hud.elapsed.toFixed(1)}s</div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setPhotoMode((p) => !p)}
                  title="Photo Mode (Key C)"
                  data-testid="ea-photo-mode-btn"
                  className={`p-2 rounded-xl border ${
                    photoMode
                      ? "bg-cyan-500 text-slate-950 border-cyan-300"
                      : "bg-slate-950/80 text-slate-200 border-white/15 hover:bg-slate-800"
                  }`}
                >
                  <Camera className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setScreen("paused")}
                  aria-label="Pause Game"
                  className="p-2 rounded-xl bg-slate-950/80 border border-white/15 hover:bg-slate-800"
                >
                  <Pause className="w-4 h-4" />
                </button>
              </div>
            </div>

            {bossBanner && (
              <div className="mx-auto px-5 py-2 rounded-full bg-orange-500/90 text-slate-950 font-display font-bold text-sm shadow-xl">
                {bossBanner}
              </div>
            )}

            {/* NPC Dialogue Box */}
            {hud.dialogue && (
              <div className="pointer-events-auto mx-auto max-w-xl w-full bg-slate-950/90 border border-cyan-400/50 rounded-2xl p-4 shadow-2xl">
                <div className="text-xs font-bold text-cyan-300 mb-1">{hud.dialogue.speaker}</div>
                <p className="text-sm text-slate-100">{hud.dialogue.lines[hud.dialogue.index]}</p>
                <div className="flex justify-end mt-2">
                  <button
                    type="button"
                    onClick={() => {
                      pendingRef.current.interact = true;
                    }}
                    className="px-3 py-1 rounded-lg bg-cyan-500 text-slate-950 text-xs font-bold"
                  >
                    Continue (E)
                  </button>
                </div>
              </div>
            )}

            {/* Bottom Controls Hint or Touch Controls */}
            {touchControls ? (
              <div className="pointer-events-auto flex items-end justify-between">
                <div
                  className="w-24 h-24 rounded-full bg-slate-900/65 border border-white/20 relative touch-none"
                  onPointerDown={(e) => {
                    touchJoystickRef.current.active = true;
                    (e.target as HTMLElement).setPointerCapture(e.pointerId);
                  }}
                  onPointerMove={(e) => {
                    if (!touchJoystickRef.current.active) return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    const dx = Math.max(-1, Math.min(1, (e.clientX - (rect.left + rect.width / 2)) / 36));
                    const dz = Math.max(-1, Math.min(1, (e.clientY - (rect.top + rect.height / 2)) / 36));
                    touchJoystickRef.current.dx = dx;
                    touchJoystickRef.current.dz = dz;
                    setJoystickKnob({ x: dx * 28, y: dz * 28 });
                  }}
                  onPointerUp={() => {
                    touchJoystickRef.current.active = false;
                    touchJoystickRef.current.dx = 0;
                    touchJoystickRef.current.dz = 0;
                    setJoystickKnob({ x: 0, y: 0 });
                  }}
                >
                  <div
                    className="w-9 h-9 rounded-full bg-cyan-400/80 absolute left-1/2 top-1/2 -ml-4.5 -mt-4.5"
                    style={{ transform: `translate(${joystickKnob.x}px, ${joystickKnob.y}px)` }}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onPointerDown={() => (pendingRef.current.attack = true)}
                    className="w-12 h-12 rounded-full bg-amber-500/85 text-slate-950 font-bold text-xs"
                  >
                    Sword
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => (pendingRef.current.bolt = true)}
                    className="w-12 h-12 rounded-full bg-violet-500/85 text-white font-bold text-xs"
                  >
                    Bolt
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => {
                      pendingRef.current.jump = true;
                      touchJoystickRef.current.jumpHeld = true;
                    }}
                    onPointerUp={() => (touchJoystickRef.current.jumpHeld = false)}
                    className="w-14 h-14 rounded-full bg-cyan-500/90 text-slate-950 font-bold text-xs"
                  >
                    Jump
                  </button>
                </div>
              </div>
            ) : !photoMode ? (
              <div className="mx-auto px-3 py-1 rounded-full bg-slate-950/70 border border-white/10 text-[11px] text-slate-300">
                WASD Move · Space Jump/Double-Jump/Glide · J Sword Combo · K Aether Bolt · Q Dodge · E Talk · C Photo Mode
              </div>
            ) : null}
          </div>
        )}

        {/* Photo Mode Floating Toolbar */}
        {screen === "playing" && photoMode && (
          <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-slate-950/90 border border-cyan-400/50 rounded-2xl px-4 py-2 shadow-2xl">
            <Camera className="w-4 h-4 text-cyan-400" />
            <span className="text-xs font-semibold text-cyan-200">Photo Mode (Drag view to frame)</span>
            <button
              type="button"
              onClick={() => setHideHudInPhoto((h) => !h)}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold"
            >
              {hideHudInPhoto ? "Show HUD" : "Hide HUD"}
            </button>
            <button
              type="button"
              onClick={handleCapturePhoto}
              className="px-2.5 py-1 rounded-lg bg-cyan-500 text-slate-950 text-xs font-bold"
            >
              Snap PNG
            </button>
            <button
              type="button"
              onClick={() => {
                setPhotoMode(false);
                setHideHudInPhoto(false);
              }}
              className="px-2.5 py-1 rounded-lg bg-rose-500/30 text-rose-200 text-xs font-semibold"
            >
              Resume
            </button>
          </div>
        )}

        {/* TITLE SCREEN */}
        {screen === "title" && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-6">
            <div className="max-w-2xl w-full bg-slate-900/90 border border-cyan-500/35 rounded-3xl p-7 text-center space-y-5 shadow-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                SparkForge Flagship 3D Action-Adventure RPG
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold bg-gradient-to-r from-cyan-300 via-sky-200 to-violet-400 bg-clip-text text-transparent">
                Echoes of Aether
              </h1>
              <p className="text-sm text-slate-300 max-w-lg mx-auto">
                Journey across 5 floating & volcanic worlds, master 30 3D stages, unlock Blade, Mobility & Aether skills, and vanquish 5 multi-phase Guardians.
              </p>

              {/* Save Slot Selector */}
              <div className="grid grid-cols-3 gap-2 text-left">
                {(["slot_1", "slot_2", "slot_3"] as const).map((sid, i) => {
                  const s = saveContainer.slots[sid];
                  const active = saveContainer.activeSlotId === sid;
                  return (
                    <button
                      key={sid}
                      type="button"
                      onClick={() => setSaveContainer(switchAetherSlot(saveContainer, sid))}
                      className={`p-2.5 rounded-xl border text-xs transition-all ${
                        active
                          ? "bg-cyan-500/20 border-cyan-400 text-white"
                          : "bg-slate-800/70 border-slate-700 text-slate-300 hover:border-slate-500"
                      }`}
                    >
                      <div className="font-bold">Save Slot {i + 1}</div>
                      <div className="text-[11px] text-slate-400">
                        Lv.{s.heroLevel} · Stage {s.unlockedGlobalLevel}/30
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => startLevel(activeSlot.unlockedGlobalLevel)}
                  data-testid="ea-play-btn"
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 text-slate-950 font-bold text-sm flex items-center gap-2 shadow-lg hover:brightness-110"
                >
                  <Play className="w-4 h-4 fill-slate-950" />
                  {activeSlot.unlockedGlobalLevel > 1 ? `Continue (Stage ${activeSlot.unlockedGlobalLevel})` : "Begin Adventure"}
                </button>
                <button
                  type="button"
                  onClick={() => setScreen("world_map")}
                  className="px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 font-semibold text-sm"
                >
                  World Map (30 Stages)
                </button>
                <button
                  type="button"
                  onClick={() => setScreen("credits")}
                  className="px-4 py-3 rounded-xl border border-slate-700 hover:bg-slate-800 text-sm font-semibold"
                >
                  Credits
                </button>
              </div>
            </div>
          </div>
        )}

        {/* WORLD MAP (5 Worlds x 6 Stages = 30 Playable Levels) */}
        {screen === "world_map" && (
          <div className="absolute inset-0 bg-slate-950/92 backdrop-blur-md overflow-y-auto p-5">
            <div className="max-w-5xl mx-auto space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-2xl font-bold">World Atlas — 5 Realms, 30 Stages</h2>
                  <p className="text-xs text-slate-400">
                    Stage 6 of every realm features a 3-Phase Guardian Boss Arena.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setScreen("title")}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold flex items-center gap-1"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Back
                </button>
              </div>

              {/* World Island Tabs */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {AETHER_WORLDS.map((w) => {
                  const selected = w.index === selectedWorldIndex;
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => setSelectedWorldIndex(w.index)}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        selected
                          ? "bg-slate-800 border-cyan-400 shadow-lg"
                          : "bg-slate-900/70 border-slate-800 hover:border-slate-600"
                      }`}
                    >
                      <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: w.themeColor }}>
                        World {w.index}
                      </div>
                      <div className="font-display font-bold text-sm mt-0.5">{w.name}</div>
                      <div className="text-[11px] text-slate-400 truncate">Boss: {w.bossName}</div>
                    </button>
                  );
                })}
              </div>

              {/* 6 Stages in Selected World */}
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-display font-bold text-lg" style={{ color: selectedWorldMeta.themeColor }}>
                      {selectedWorldMeta.name}
                    </h3>
                    <p className="text-xs text-slate-400">{selectedWorldMeta.subtitle}</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {worldLevels.map((lvl) => {
                    const unlocked = lvl.globalIndex <= activeSlot.unlockedGlobalLevel;
                    const stars = activeSlot.starsByLevel[lvl.id] ?? 0;
                    const relics = activeSlot.relicsByLevel[lvl.id] ?? 0;
                    return (
                      <div
                        key={lvl.id}
                        className={`p-3.5 rounded-xl border flex flex-col justify-between gap-2 ${
                          unlocked
                            ? "bg-slate-800/70 border-slate-700"
                            : "bg-slate-900/40 border-slate-800/60 opacity-70"
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-cyan-300">
                              Stage {lvl.globalIndex}/30 {lvl.isBoss ? "· BOSS" : lvl.isMiniBoss ? "· MINI-BOSS" : ""}
                            </span>
                            <div className="flex items-center gap-0.5">
                              {[1, 2, 3].map((s) => (
                                <Star
                                  key={s}
                                  className={`w-3.5 h-3.5 ${s <= stars ? "text-amber-400 fill-amber-400" : "text-slate-600"}`}
                                />
                              ))}
                            </div>
                          </div>
                          <div className="font-display font-bold text-sm mt-1">{lvl.name}</div>
                          <div className="text-[11px] text-slate-400">Relics: {relics}/3</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => unlocked && startLevel(lvl.globalIndex)}
                          disabled={!unlocked}
                          className={`w-full py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1 ${
                            unlocked
                              ? "bg-cyan-500 text-slate-950 hover:bg-cyan-400"
                              : "bg-slate-800 text-slate-500 cursor-not-allowed"
                          }`}
                        >
                          {unlocked ? <Play className="w-3.5 h-3.5 fill-slate-950" /> : <Lock className="w-3.5 h-3.5" />}
                          {unlocked ? "Play Stage" : "Locked"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SKILL TREE */}
        {screen === "skills" && (
          <div className="absolute inset-0 bg-slate-950/92 backdrop-blur-md overflow-y-auto p-6">
            <div className="max-w-4xl mx-auto space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-2xl font-bold flex items-center gap-2">
                    <Sword className="w-5 h-5 text-violet-400" />
                    Hero Skill Tree (Lv.{activeSlot.heroLevel})
                  </h2>
                  <p className="text-xs text-slate-400">
                    XP: {activeSlot.xp}/{xpNeededForLevel(activeSlot.heroLevel)} · Available Skill Points: {activeSlot.skillPoints}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setScreen(worldRef.current ? "paused" : "title")}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold"
                >
                  Close
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {(["blade", "mobility", "aether"] as const).map((branch) => (
                  <div key={branch} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
                    <div className="text-sm font-bold uppercase tracking-wider text-cyan-300">
                      {branch} Mastery
                    </div>
                    {AETHER_SKILLS.filter((s) => s.branch === branch).map((sk) => {
                      const owned = activeSlot.unlockedSkills.includes(sk.id);
                      return (
                        <div
                          key={sk.id}
                          className={`p-3 rounded-xl border ${
                            owned ? "bg-violet-500/20 border-violet-400" : "bg-slate-800/70 border-slate-700"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-xs">
                              Tier {sk.tier}: {sk.name}
                            </span>
                            <span className="text-[10px] text-amber-300">{sk.costPoints} SP</span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-1">{sk.description}</p>
                          <button
                            type="button"
                            disabled={owned}
                            onClick={() => {
                              const res = unlockAetherSkill(saveContainer, sk.id);
                              setSaveContainer(res.container);
                              setFeedback(res.ok ? `Unlocked ${sk.name}!` : res.reason ?? "Cannot unlock");
                            }}
                            className={`mt-2 w-full py-1 rounded-lg text-[11px] font-bold ${
                              owned ? "bg-emerald-500/25 text-emerald-300" : "bg-violet-500 text-white hover:bg-violet-400"
                            }`}
                          >
                            {owned ? "Unlocked" : "Unlock Skill"}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SHOP & GEAR */}
        {screen === "shop" && (
          <div className="absolute inset-0 bg-slate-950/92 backdrop-blur-md overflow-y-auto p-6">
            <div className="max-w-4xl mx-auto space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-2xl font-bold">Aether Armory & Skins</h2>
                  <p className="text-xs text-amber-300 font-semibold">Coins: {activeSlot.coins}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setScreen(worldRef.current ? "paused" : "title")}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold"
                >
                  Close
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {AETHER_SHOP_ITEMS.map((item) => {
                  const owned = activeSlot.ownedItems.includes(item.id);
                  const equipped = activeSlot.equippedSkin === item.id;
                  return (
                    <div key={item.id} className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] uppercase font-bold text-cyan-400">{item.kind}</span>
                        <span className="text-xs font-bold text-amber-300">{item.costCoins} 🪙</span>
                      </div>
                      <div className="font-bold text-sm">{item.name}</div>
                      <p className="text-[11px] text-slate-400">{item.description}</p>
                      <button
                        type="button"
                        onClick={() => {
                          const res = purchaseAetherShopItem(saveContainer, item.id);
                          setSaveContainer(res.container);
                          setFeedback(res.ok ? `${item.name} updated!` : res.reason ?? "Cannot buy");
                        }}
                        className={`w-full py-1.5 rounded-lg text-xs font-bold ${
                          equipped
                            ? "bg-emerald-500/25 text-emerald-300"
                            : owned
                              ? "bg-cyan-500/25 text-cyan-200"
                              : "bg-amber-500 text-slate-950"
                        }`}
                      >
                        {equipped ? "Equipped" : owned ? (item.kind === "skin" ? "Equip Skin" : "Owned") : "Purchase"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* SETTINGS & ACHIEVEMENTS */}
        {screen === "settings" && (
          <div className="absolute inset-0 bg-slate-950/92 backdrop-blur-md overflow-y-auto p-6">
            <div className="max-w-xl mx-auto bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold">Adventure Settings</h2>
                <button
                  type="button"
                  onClick={() => setScreen(worldRef.current ? "paused" : "title")}
                  className="px-3 py-1 rounded-lg bg-slate-800 text-xs font-semibold"
                >
                  Close
                </button>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-400">Difficulty Mode</div>
                <div className="grid grid-cols-3 gap-2">
                  {(["easy", "normal", "hard"] as AetherDifficulty[]).map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => setSaveContainer(setSlotDifficulty(saveContainer, diff))}
                      className={`py-2 rounded-xl text-xs font-bold uppercase ${
                        activeSlot.difficulty === diff
                          ? "bg-cyan-500 text-slate-950"
                          : "bg-slate-800 text-slate-300"
                      }`}
                    >
                      {diff}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-400">Achievements</div>
                <div className="space-y-1.5">
                  {AETHER_ACHIEVEMENTS.map((a) => {
                    const unlocked = activeSlot.achievements.includes(a.id);
                    return (
                      <div
                        key={a.id}
                        className={`p-2 rounded-lg border text-xs flex items-center justify-between ${
                          unlocked ? "bg-emerald-500/15 border-emerald-500/40" : "bg-slate-800/50 border-slate-800 opacity-60"
                        }`}
                      >
                        <div>
                          <div className="font-bold">{a.title}</div>
                          <div className="text-[11px] text-slate-400">{a.description}</div>
                        </div>
                        <Award className={`w-4 h-4 ${unlocked ? "text-amber-400" : "text-slate-600"}`} />
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="inline-flex items-center gap-1.5 text-xs text-rose-400 font-semibold"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Reset Active Save Slot
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-rose-300">Reset this slot?</span>
                    <button
                      type="button"
                      onClick={() => {
                        setSaveContainer(resetActiveAetherSlot(saveContainer));
                        setConfirmReset(false);
                        setFeedback("Save slot reset.");
                      }}
                      className="px-2.5 py-1 rounded bg-rose-600 text-white text-xs font-bold"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="px-2.5 py-1 rounded bg-slate-800 text-xs"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* PAUSED / WIN / GAMEOVER / VICTORY / CREDITS */}
        {screen === "paused" && (
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-6">
            <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 max-w-sm w-full text-center space-y-3">
              <h2 className="font-display text-xl font-bold">Game Paused</h2>
              <button
                type="button"
                onClick={() => setScreen("playing")}
                className="w-full py-2.5 rounded-xl bg-cyan-500 text-slate-950 font-bold text-sm"
              >
                Resume
              </button>
              <button
                type="button"
                onClick={() => startLevel(activeGlobalIndex)}
                className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-semibold flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-4 h-4" />
                Restart Stage
              </button>
              <button
                type="button"
                onClick={() => setScreen("world_map")}
                className="w-full py-2 rounded-xl border border-slate-700 text-sm font-semibold"
              >
                World Map
              </button>
            </div>
          </div>
        )}

        {(screen === "win" || screen === "victory") && winSummary && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-6">
            <div className="bg-slate-900 border border-cyan-500/40 rounded-3xl p-7 max-w-md w-full text-center space-y-4">
              <Trophy className="w-12 h-12 text-amber-400 mx-auto" />
              <h2 className="font-display text-2xl font-extrabold">
                {screen === "victory" ? "Aether Restored!" : "Stage Cleared!"}
              </h2>
              <div className="text-sm text-slate-300">{winSummary.levelName}</div>
              <div className="flex justify-center gap-2">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    className={`w-7 h-7 ${s <= winSummary.stars ? "text-amber-400 fill-amber-400" : "text-slate-700"}`}
                  />
                ))}
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs bg-slate-800/70 rounded-xl p-3">
                <div>Relics: {winSummary.relics}/3</div>
                <div>Coins: +{winSummary.coins}</div>
                <div>XP: +{winSummary.xp}</div>
              </div>
              <div className="flex gap-2 justify-center pt-1">
                {activeGlobalIndex < 30 && (
                  <button
                    type="button"
                    onClick={() => startLevel(activeGlobalIndex + 1)}
                    className="px-5 py-2.5 rounded-xl bg-cyan-500 text-slate-950 font-bold text-sm flex items-center gap-1"
                  >
                    Next Stage <ChevronRight className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setScreen("world_map")}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 text-sm font-semibold"
                >
                  World Map
                </button>
              </div>
            </div>
          </div>
        )}

        {screen === "gameover" && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-6">
            <div className="bg-slate-900 border border-rose-500/40 rounded-3xl p-6 max-w-sm w-full text-center space-y-4">
              <h2 className="font-display text-2xl font-extrabold text-rose-400">Fallen in Aether</h2>
              <p className="text-xs text-slate-300">Strengthen your skills or retry the stage!</p>
              <div className="flex gap-2 justify-center">
                <button
                  type="button"
                  onClick={() => startLevel(activeGlobalIndex)}
                  className="px-5 py-2.5 rounded-xl bg-rose-500 text-white font-bold text-sm"
                >
                  Retry Stage
                </button>
                <button
                  type="button"
                  onClick={() => setScreen("world_map")}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 text-sm font-semibold"
                >
                  World Map
                </button>
              </div>
            </div>
          </div>
        )}

        {screen === "credits" && (
          <div className="absolute inset-0 bg-slate-950/92 backdrop-blur-md flex items-center justify-center p-6">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-7 max-w-md w-full text-center space-y-4">
              <Crown className="w-10 h-10 text-amber-400 mx-auto" />
              <h2 className="font-display text-2xl font-bold">Echoes of Aether</h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                100% original 3D world design, procedural PBR textures, dynamic Three.js lighting & post-processing, and synthesized Web Audio soundtrack crafted inside SparkForge.
              </p>
              <button
                type="button"
                onClick={() => setScreen("title")}
                className="px-5 py-2 rounded-xl bg-cyan-500 text-slate-950 font-bold text-sm"
              >
                Back to Title
              </button>
            </div>
          </div>
        )}

        {feedback && (
          <div className="fixed bottom-16 right-6 z-30 bg-slate-900 border border-cyan-500/40 px-4 py-2 rounded-xl text-xs font-semibold text-cyan-200 shadow-xl">
            {feedback}
          </div>
        )}
      </div>
    </div>
  );
};
