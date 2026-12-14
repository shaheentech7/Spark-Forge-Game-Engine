import React, { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import {
  Award,
  ChevronLeft,
  ChevronRight,
  Compass,
  Crown,
  Gem,
  Heart,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Settings,
  ShoppingBag,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from "lucide-react";
import { audioEngine } from "../../engine/audio";
import {
  SKY_REALMS_ALL_32_SLOTS,
  SKY_REALMS_WORLD1_LEVELS,
  SKY_REALMS_WORLDS,
} from "./levels";
import {
  SKY_REALMS_SKINS,
  SKY_REALMS_UPGRADES,
  loadSkyRealmsProgress,
  purchaseSkyRealmsSkin,
  purchaseSkyRealmsUpgrade,
  recordSkyRealmsCompletion,
  resetSkyRealmsProgress,
  saveSkyRealmsProgress,
} from "./progressStore";
import {
  SRInput,
  SRWorldState,
  computeCompassBearing,
  computeSRStars,
  createSRWorld,
  stepSRWorld,
} from "./engine3d";
import { SkyRealmsProgress } from "./types";

type ScreenMode =
  | "title"
  | "world_map"
  | "playing"
  | "paused"
  | "win"
  | "gameover"
  | "victory"
  | "shop"
  | "settings"
  | "credits";

interface SkyRealmsModalProps {
  onClose: () => void;
  onEditCopy: () => void;
}

interface HudSnapshot {
  health: number;
  maxHealth: number;
  lives: number;
  gems: number;
  targetGems: number;
  elapsed: number;
  timeRemaining: number | null;
  hasKey: boolean;
  hasShield: boolean;
  gliding: boolean;
  compassAngleDeg: number;
  compassDist: number;
  compassLabel: string;
  bossName: string | null;
  bossHp: number;
  bossMaxHp: number;
  timeLabel: string;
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

function formatDayTime(tod: number): string {
  const h = Math.floor(tod) % 24;
  if (h >= 5 && h < 8) return "Dawn";
  if (h >= 8 && h < 17) return "Day";
  if (h >= 17 && h < 20) return "Sunset";
  return "Night";
}

export const SkyRealmsModal: React.FC<SkyRealmsModalProps> = ({ onClose, onEditCopy }) => {
  const [progress, setProgress] = useState<SkyRealmsProgress>(() => loadSkyRealmsProgress());
  const [screen, setScreen] = useState<ScreenMode>("title");
  const [selectedWorld, setSelectedWorld] = useState<number>(1);
  const [activeLevelIndex, setActiveLevelIndex] = useState<number>(1);
  const [shopFeedback, setShopFeedback] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [touchControls, setTouchControls] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia?.("(pointer: coarse)").matches || window.innerWidth < 768;
  });

  const [winSummary, setWinSummary] = useState<{
    stars: number;
    gems: number;
    elapsed: number;
    levelName: string;
    isFinalBoss: boolean;
  } | null>(null);

  const [hud, setHud] = useState<HudSnapshot>({
    health: 3,
    maxHealth: 3,
    lives: 3,
    gems: 0,
    targetGems: 0,
    elapsed: 0,
    timeRemaining: null,
    hasKey: false,
    hasShield: false,
    gliding: false,
    compassAngleDeg: 0,
    compassDist: 0,
    compassLabel: "Portal",
    bossName: null,
    bossHp: 0,
    bossMaxHp: 0,
    timeLabel: "Day",
  });

  const mountRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<SRWorldState | null>(null);
  const rebuildSceneRef = useRef<((w: SRWorldState) => void) | null>(null);
  const screenRef = useRef<ScreenMode>(screen);
  screenRef.current = screen;
  const progressRef = useRef<SkyRealmsProgress>(progress);
  progressRef.current = progress;

  const keysHeldRef = useRef<Set<string>>(new Set());
  const jumpJustPressedRef = useRef(false);
  const prevGamepadJumpRef = useRef(false);
  const cameraYawRef = useRef(0);
  const cameraPitchRef = useRef(0.46);
  const touchJoystickRef = useRef({ active: false, dx: 0, dz: 0, jumpHeld: false, sprintHeld: false, orbitDir: 0 });
  const [joystickKnob, setJoystickKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Audio music & mute sync
  useEffect(() => {
    audioEngine.setMuted(progress.muted);
    if (screen === "playing" && !progress.muted) {
      const lvl = SKY_REALMS_WORLD1_LEVELS[activeLevelIndex - 1];
      audioEngine.startMusic(lvl?.isBoss ? "boss_battle" : "happy_quest");
    } else {
      audioEngine.stopMusic();
    }
    return () => audioEngine.stopMusic();
  }, [screen, progress.muted, activeLevelIndex]);

  // Body state indicator
  useEffect(() => {
    const prev = document.body.dataset.state;
    document.body.dataset.state = screen === "playing" ? "playing" : screen;
    return () => {
      if (prev) document.body.dataset.state = prev;
      else delete document.body.dataset.state;
    };
  }, [screen]);

  const startLevel = useCallback((lvlIndex: number) => {
    const clamped = Math.max(1, Math.min(8, lvlIndex));
    const def = SKY_REALMS_WORLD1_LEVELS[clamped - 1];
    const p = progressRef.current;
    const w = createSRWorld(def, p.upgrades);
    worldRef.current = w;
    keysHeldRef.current.clear();
    jumpJustPressedRef.current = false;
    cameraYawRef.current = 0;
    cameraPitchRef.current = 0.45;
    setActiveLevelIndex(clamped);
    setWinSummary(null);
    setContextLost(false);

    const comp = computeCompassBearing(w);
    const boss = w.entities.find((e) => e.type === "boss");
    setHud({
      health: w.health,
      maxHealth: w.maxHealth,
      lives: w.lives,
      gems: 0,
      targetGems: def.targetGems ?? 0,
      elapsed: 0,
      timeRemaining: def.timeLimitSec ?? null,
      hasKey: false,
      hasShield: false,
      gliding: false,
      compassAngleDeg: comp.angleDeg,
      compassDist: comp.distanceMeters,
      compassLabel: comp.label,
      bossName: boss ? (boss.bossKind === "sky_titan" ? "Sky Titan" : "Storm Golem") : null,
      bossHp: boss?.hp ?? 0,
      bossMaxHp: boss?.maxHp ?? 0,
      timeLabel: formatDayTime(w.timeOfDay),
    });

    setScreen("playing");
    rebuildSceneRef.current?.(w);
    (document.activeElement as HTMLElement | null)?.blur?.();
  }, []);

  // Keyboard listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(code)) {
        if (screenRef.current === "playing" || screenRef.current === "title") {
          e.preventDefault();
        }
      }
      if (screenRef.current === "title" && (code === "Enter" || code === "Space")) {
        startLevel(progressRef.current.unlockedLevel || 1);
        return;
      }
      if (code === "Escape" || code === "KeyP") {
        if (screenRef.current === "playing") {
          setScreen("paused");
          return;
        } else if (screenRef.current === "paused") {
          setScreen("playing");
          return;
        }
      }
      if (code === "KeyM") {
        setProgress((prev) => saveSkyRealmsProgress({ ...prev, muted: !prev.muted }));
        return;
      }
      if (!keysHeldRef.current.has(code)) {
        if (code === "Space") {
          jumpJustPressedRef.current = true;
        }
      }
      keysHeldRef.current.add(code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysHeldRef.current.delete(e.code);
    };

    const clearKeys = () => {
      keysHeldRef.current.clear();
      touchJoystickRef.current.active = false;
      touchJoystickRef.current.dx = 0;
      touchJoystickRef.current.dz = 0;
      touchJoystickRef.current.jumpHeld = false;
      touchJoystickRef.current.orbitDir = 0;
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", clearKeys);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", clearKeys);
    };
  }, [startLevel]);

  const inViewport =
    screen === "playing" ||
    screen === "paused" ||
    screen === "win" ||
    screen === "gameover" ||
    screen === "victory";

  // Isolated Three.js WebGL Renderer & World Simulation Effect
  useEffect(() => {
    if (!inViewport) return;
    const container = mountRef.current;
    if (!container) return;

    let disposed = false;
    let frameId = 0;

    const w0 = container.clientWidth || 960;
    const h0 = container.clientHeight || 580;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: "high-performance",
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(w0, h0);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    renderer.domElement.addEventListener("webglcontextlost", handleContextLost);

    const threeScene = new THREE.Scene();
    const bgColor = new THREE.Color("#38bdf8");
    const fogColor = new THREE.Color("#bae6fd");
    threeScene.background = bgColor;
    threeScene.fog = new THREE.Fog(fogColor, 28, 128);

    // Subtle RoomEnvironment reflection (hardware GPU or cheap fallback)
    let pmremGen: THREE.PMREMGenerator | null = null;
    let envRT: THREE.WebGLRenderTarget | null = null;
    if (!isSoftwareGl) {
      try {
        pmremGen = new THREE.PMREMGenerator(renderer);
        envRT = pmremGen.fromScene(new RoomEnvironment(), 0.04);
        threeScene.environment = envRT.texture;
        threeScene.environmentIntensity = 0.25;
      } catch {
        // Safe fallback if PMREM unavailable
      }
    }

    const camera = new THREE.PerspectiveCamera(56, w0 / h0, 0.25, 220);
    camera.position.set(0, 7, 22);

    // Balanced 3-Light Rig
    const ambientLight = new THREE.AmbientLight(0xe0f2fe, 0.22);
    threeScene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0xbae6fd, 0x334155, 0.72);
    threeScene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4dc, 1.32);
    keyLight.position.set(16, 26, 14);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 95;
    keyLight.shadow.camera.left = -28;
    keyLight.shadow.camera.right = 28;
    keyLight.shadow.camera.top = 28;
    keyLight.shadow.camera.bottom = -28;
    keyLight.shadow.bias = -0.0005;
    threeScene.add(keyLight);
    threeScene.add(keyLight.target);

    // Night Starfield Points
    const starPositions = new Float32Array(180 * 3);
    for (let i = 0; i < 180; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.44;
      const r = 135;
      starPositions[i * 3] = Math.cos(theta) * Math.sin(phi) * r;
      starPositions[i * 3 + 1] = Math.cos(phi) * r + 10;
      starPositions[i * 3 + 2] = Math.sin(theta) * Math.sin(phi) * r;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({ color: 0xfef08a, size: 1.4, transparent: true, opacity: 0 });
    const starsMesh = new THREE.Points(starGeo, starMat);
    threeScene.add(starsMesh);

    // Distant fluffy clouds (decoration)
    const cloudGroup = new THREE.Group();
    const cloudGeo = new THREE.SphereGeometry(1, 10, 8);
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0 });
    for (let i = 0; i < 14; i++) {
      const c = new THREE.Group();
      const ang = (Math.PI * 2 * i) / 14;
      const dist = 46 + (i % 3) * 14;
      c.position.set(Math.cos(ang) * dist, 10 + (i % 4) * 5, Math.sin(ang) * dist - 14);
      const puff1 = new THREE.Mesh(cloudGeo, cloudMat);
      puff1.scale.set(4.5, 1.4, 2.4);
      const puff2 = new THREE.Mesh(cloudGeo, cloudMat);
      puff2.position.set(2.4, 0.5, 0.2);
      puff2.scale.set(2.8, 1.2, 1.8);
      c.add(puff1, puff2);
      cloudGroup.add(c);
    }
    threeScene.add(cloudGroup);

    // Shared Geometries & Materials for zero-allocation steady FPS
    const unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
    const sphereGeo = new THREE.SphereGeometry(0.5, 12, 10);
    const octaGeo = new THREE.OctahedronGeometry(0.55, 0);
    const rockBaseGeo = new THREE.CylinderGeometry(0.7, 0.24, 1, 4);
    rockBaseGeo.rotateY(Math.PI / 4);
    const treeConeGeo = new THREE.ConeGeometry(0.85, 1.8, 7);
    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.24, 1.0, 6);
    const portalTorusGeo = new THREE.TorusGeometry(1.3, 0.18, 10, 24);
    const portalInnerGeo = new THREE.CircleGeometry(1.15, 20);
    const bladeGeo = new THREE.BoxGeometry(1, 0.16, 0.34);

    const grassMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.78 });
    const dirtRimMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 });
    const ferryMat = new THREE.MeshStandardMaterial({ color: 0x6366f1, roughness: 0.45, metalness: 0.2 });
    const fallingMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.7 });
    const gemMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xca8a04,
      emissiveIntensity: 0.35,
      roughness: 0.2,
      metalness: 0.5,
    });
    const heartMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0x9f1239,
      emissiveIntensity: 0.35,
      roughness: 0.3,
    });
    const keyMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.45,
      metalness: 0.65,
      roughness: 0.25,
    });
    const doorMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.6, metalness: 0.2 });
    const switchIdleMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0891b2, emissiveIntensity: 0.4 });
    const switchDoneMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.5 });
    const bounceMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.4 });
    const lavaMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.8 });
    const waterMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.78, roughness: 0.2 });
    const treeLeafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.82 });
    const treeTrunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.45, roughness: 0.3 });
    const portalRingMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.6,
    });
    const portalLockedMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 });
    const enemyPatrolMat = new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.45 });
    const enemyChaseMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 });
    const enemyShootMat = new THREE.MeshStandardMaterial({ color: 0xa855f7, roughness: 0.4 });
    const bossGolemMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.35, metalness: 0.3 });
    const bossTitanMat = new THREE.MeshStandardMaterial({ color: 0x7c3aed, roughness: 0.35, metalness: 0.35 });
    const powerSpeedMat = new THREE.MeshStandardMaterial({ color: 0xfb923c, emissive: 0xea580c, emissiveIntensity: 0.45 });
    const powerShieldMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.45 });
    const powerGlideMat = new THREE.MeshStandardMaterial({ color: 0xc084fc, emissive: 0x9333ea, emissiveIntensity: 0.45 });
    const beaconIdleMat = new THREE.MeshStandardMaterial({ color: 0x64748b });
    const beaconActiveMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.7 });
    const projMat = new THREE.MeshStandardMaterial({ color: 0xe879f9, emissive: 0xc084fc, emissiveIntensity: 0.65 });

    const levelGroup = new THREE.Group();
    threeScene.add(levelGroup);

    const entityMeshes = new Map<string, THREE.Object3D>();
    const projectileMeshes: THREE.Mesh[] = [];

    // Pooled particle meshes
    const particlePool: THREE.Mesh[] = [];
    const particleGroup = new THREE.Group();
    const particleMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    for (let i = 0; i < 64; i++) {
      const m = new THREE.Mesh(unitBoxGeo, particleMat);
      m.scale.setScalar(0.24);
      m.visible = false;
      particleGroup.add(m);
      particlePool.push(m);
    }
    threeScene.add(particleGroup);

    // Explorer Hero 3D Rig
    const skin = SKY_REALMS_SKINS.find((s) => s.id === progressRef.current.equippedSkin) ?? SKY_REALMS_SKINS[0];
    const heroGroup = new THREE.Group();
    const heroSuitMat = new THREE.MeshStandardMaterial({ color: skin.suitColor, roughness: 0.45 });
    const heroTrimMat = new THREE.MeshStandardMaterial({ color: skin.trimColor, roughness: 0.4 });
    const heroVisorMat = new THREE.MeshStandardMaterial({ color: skin.visorColor, emissive: 0x38bdf8, emissiveIntensity: 0.25 });

    const heroTorso = new THREE.Mesh(unitBoxGeo, heroSuitMat);
    heroTorso.scale.set(0.75, 0.85, 0.48);
    heroTorso.position.y = 0.75;
    heroTorso.castShadow = !isSoftwareGl;

    const heroHead = new THREE.Mesh(sphereGeo, heroSuitMat);
    heroHead.scale.set(0.65, 0.65, 0.65);
    heroHead.position.y = 1.42;
    heroHead.castShadow = !isSoftwareGl;

    const heroVisor = new THREE.Mesh(unitBoxGeo, heroVisorMat);
    heroVisor.scale.set(0.45, 0.2, 0.16);
    heroVisor.position.set(0, 1.44, 0.28);

    const heroPack = new THREE.Mesh(unitBoxGeo, heroTrimMat);
    heroPack.scale.set(0.5, 0.55, 0.26);
    heroPack.position.set(0, 0.82, -0.32);

    const wingL = new THREE.Mesh(unitBoxGeo, heroTrimMat);
    wingL.scale.set(0.9, 0.08, 0.45);
    wingL.position.set(-0.65, 1.0, -0.22);
    wingL.visible = false;

    const wingR = new THREE.Mesh(unitBoxGeo, heroTrimMat);
    wingR.scale.set(0.9, 0.08, 0.45);
    wingR.position.set(0.65, 1.0, -0.22);
    wingR.visible = false;

    const heroShieldMesh = new THREE.Mesh(
      sphereGeo,
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.55 }),
    );
    heroShieldMesh.scale.setScalar(1.9);
    heroShieldMesh.position.y = 0.9;
    heroShieldMesh.visible = false;

    heroGroup.add(heroTorso, heroHead, heroVisor, heroPack, wingL, wingR, heroShieldMesh);
    threeScene.add(heroGroup);

    const buildLevelMeshes = (world: SRWorldState) => {
      levelGroup.clear();
      entityMeshes.clear();

      // Re-sync hero skin color in case user bought a skin in Shop
      const eq = SKY_REALMS_SKINS.find((s) => s.id === progressRef.current.equippedSkin) ?? SKY_REALMS_SKINS[0];
      heroSuitMat.color.set(eq.suitColor);
      heroTrimMat.color.set(eq.trimColor);
      heroVisorMat.color.set(eq.visorColor);

      for (const ent of world.entities) {
        let obj3d: THREE.Object3D;

        switch (ent.type) {
          case "island": {
            const grp = new THREE.Group();
            const top = new THREE.Mesh(unitBoxGeo, grassMat);
            top.scale.set(ent.w, 0.45, ent.d);
            top.position.y = -0.225;
            top.receiveShadow = !isSoftwareGl;
            const rock = new THREE.Mesh(rockBaseGeo, dirtRimMat);
            rock.scale.set(ent.w * 0.95, Math.max(1.2, ent.h - 0.3), ent.d * 0.95);
            rock.position.y = -0.45 - Math.max(1.2, ent.h - 0.3) * 0.5;
            grp.add(top, rock);
            grp.position.set(ent.x, ent.y, ent.z);
            obj3d = grp;
            break;
          }
          case "moving_platform": {
            const m = new THREE.Mesh(unitBoxGeo, ferryMat);
            m.scale.set(ent.w, ent.h, ent.d);
            m.position.set(ent.x, ent.y - ent.h * 0.5, ent.z);
            m.receiveShadow = !isSoftwareGl;
            obj3d = m;
            break;
          }
          case "falling_tile": {
            const m = new THREE.Mesh(unitBoxGeo, fallingMat);
            m.scale.set(ent.w, ent.h, ent.d);
            m.position.set(ent.x, ent.y - ent.h * 0.5, ent.z);
            m.receiveShadow = !isSoftwareGl;
            obj3d = m;
            break;
          }
          case "ruin_pillar": {
            const m = new THREE.Mesh(unitBoxGeo, stoneMat);
            m.scale.set(ent.w, ent.h, ent.d);
            m.position.set(ent.x, ent.y + ent.h * 0.5, ent.z);
            m.castShadow = !isSoftwareGl;
            m.receiveShadow = !isSoftwareGl;
            obj3d = m;
            break;
          }
          case "door": {
            const m = new THREE.Mesh(unitBoxGeo, doorMat);
            m.scale.set(ent.w, ent.h, ent.d);
            m.position.set(ent.x, ent.y + ent.h * 0.5, ent.z);
            obj3d = m;
            break;
          }
          case "switch": {
            const m = new THREE.Mesh(unitBoxGeo, switchIdleMat);
            m.scale.set(1.6, 0.25, 1.6);
            m.position.set(ent.x, ent.y + 0.125, ent.z);
            obj3d = m;
            break;
          }
          case "key": {
            const m = new THREE.Mesh(octaGeo, keyMat);
            m.scale.set(0.85, 1.2, 0.85);
            m.position.set(ent.x, ent.y + 0.7, ent.z);
            obj3d = m;
            break;
          }
          case "gem": {
            const m = new THREE.Mesh(octaGeo, gemMat);
            m.scale.set(0.75, 1.05, 0.75);
            m.position.set(ent.x, ent.y + 0.5, ent.z);
            obj3d = m;
            break;
          }
          case "heart": {
            const m = new THREE.Mesh(sphereGeo, heartMat);
            m.scale.setScalar(0.85);
            m.position.set(ent.x, ent.y + 0.5, ent.z);
            obj3d = m;
            break;
          }
          case "powerup_speed":
          case "powerup_shield":
          case "powerup_glide": {
            const mat =
              ent.type === "powerup_shield"
                ? powerShieldMat
                : ent.type === "powerup_speed"
                  ? powerSpeedMat
                  : powerGlideMat;
            const m = new THREE.Mesh(unitBoxGeo, mat);
            m.scale.set(0.8, 0.8, 0.8);
            m.position.set(ent.x, ent.y + 0.6, ent.z);
            obj3d = m;
            break;
          }
          case "bounce_pad": {
            const m = new THREE.Mesh(unitBoxGeo, bounceMat);
            m.scale.set(ent.w, 0.35, ent.d);
            m.position.set(ent.x, ent.y + 0.18, ent.z);
            obj3d = m;
            break;
          }
          case "lava": {
            const m = new THREE.Mesh(unitBoxGeo, lavaMat);
            m.scale.set(ent.w, 0.25, ent.d);
            m.position.set(ent.x, ent.y + 0.08, ent.z);
            obj3d = m;
            break;
          }
          case "water": {
            const m = new THREE.Mesh(unitBoxGeo, waterMat);
            m.scale.set(ent.w, 0.2, ent.d);
            m.position.set(ent.x, ent.y + 0.05, ent.z);
            obj3d = m;
            break;
          }
          case "rotating_blade": {
            const grp = new THREE.Group();
            const b1 = new THREE.Mesh(bladeGeo, bladeMat);
            b1.scale.set(ent.w, 1, 1);
            const b2 = new THREE.Mesh(bladeGeo, bladeMat);
            b2.scale.set(ent.w, 1, 1);
            b2.rotation.y = Math.PI * 0.5;
            grp.add(b1, b2);
            grp.position.set(ent.x, ent.y + 0.45, ent.z);
            obj3d = grp;
            break;
          }
          case "checkpoint": {
            const grp = new THREE.Group();
            const pole = new THREE.Mesh(trunkGeo, stoneMat);
            pole.scale.set(0.7, 2.0, 0.7);
            pole.position.y = 1.0;
            const orb = new THREE.Mesh(octaGeo, beaconIdleMat);
            orb.scale.setScalar(0.6);
            orb.position.y = 2.3;
            grp.add(pole, orb);
            grp.position.set(ent.x, ent.y, ent.z);
            obj3d = grp;
            break;
          }
          case "portal": {
            const grp = new THREE.Group();
            const ring = new THREE.Mesh(portalTorusGeo, portalRingMat);
            ring.position.y = 1.55;
            const inner = new THREE.Mesh(portalInnerGeo, waterMat);
            inner.position.y = 1.55;
            grp.add(ring, inner);
            grp.position.set(ent.x, ent.y, ent.z);
            obj3d = grp;
            break;
          }
          case "tree": {
            const grp = new THREE.Group();
            const trunk = new THREE.Mesh(trunkGeo, treeTrunkMat);
            trunk.position.y = 0.5;
            const c1 = new THREE.Mesh(treeConeGeo, treeLeafMat);
            c1.position.y = 1.5;
            const c2 = new THREE.Mesh(treeConeGeo, treeLeafMat);
            c2.scale.setScalar(0.75);
            c2.position.y = 2.35;
            grp.add(trunk, c1, c2);
            grp.position.set(ent.x, ent.y, ent.z);
            obj3d = grp;
            break;
          }
          case "rock": {
            const m = new THREE.Mesh(octaGeo, dirtRimMat);
            m.scale.set(1.2, 0.85, 1.2);
            m.position.set(ent.x, ent.y + 0.4, ent.z);
            obj3d = m;
            break;
          }
          case "enemy_patrol":
          case "enemy_chaser":
          case "enemy_shooter": {
            const mat =
              ent.type === "enemy_chaser"
                ? enemyChaseMat
                : ent.type === "enemy_shooter"
                  ? enemyShootMat
                  : enemyPatrolMat;
            const grp = new THREE.Group();
            const body = new THREE.Mesh(ent.type === "enemy_shooter" ? trunkGeo : sphereGeo, mat);
            body.scale.set(1.2, 1.2, 1.2);
            body.position.y = 0.65;
            grp.add(body);
            grp.position.set(ent.x, ent.y, ent.z);
            obj3d = grp;
            break;
          }
          case "boss": {
            const isTitan = ent.bossKind === "sky_titan";
            const grp = new THREE.Group();
            const body = new THREE.Mesh(unitBoxGeo, isTitan ? bossTitanMat : bossGolemMat);
            body.scale.set(2.4, 2.5, 2.2);
            body.position.y = 1.35;
            const head = new THREE.Mesh(unitBoxGeo, heroTrimMat);
            head.scale.set(1.3, 1.0, 1.2);
            head.position.y = 3.0;
            const crown = new THREE.Mesh(octaGeo, gemMat);
            crown.scale.set(0.9, 0.9, 0.9);
            crown.position.y = 3.85;
            grp.add(body, head, crown);
            grp.position.set(ent.x, ent.y, ent.z);
            obj3d = grp;
            break;
          }
          default: {
            const m = new THREE.Mesh(unitBoxGeo, stoneMat);
            m.position.set(ent.x, ent.y, ent.z);
            obj3d = m;
          }
        }
        levelGroup.add(obj3d);
        entityMeshes.set(ent.id, obj3d);
      }
    };

    rebuildSceneRef.current = buildLevelMeshes;
    if (worldRef.current) {
      buildLevelMeshes(worldRef.current);
    }

    // Mouse / Touch drag to orbit camera smoothly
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
      cameraYawRef.current -= dx * 0.0065;
      cameraPitchRef.current = Math.max(0.18, Math.min(1.05, cameraPitchRef.current + dy * 0.005));
    };
    const onPointerUp = () => {
      dragging = false;
    };
    const domEl = renderer.domElement;
    domEl.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    const ro = new ResizeObserver(() => {
      if (disposed) return;
      const nw = container.clientWidth || 960;
      const nh = container.clientHeight || 580;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    ro.observe(container);

    const camTarget = new THREE.Vector3();
    let lastTime = performance.now();
    let hudTimer = 0;
    const daySky = new THREE.Color("#38bdf8");
    const sunsetSky = new THREE.Color("#fb923c");
    const nightSky = new THREE.Color("#0b1120");
    const dayFog = new THREE.Color("#bae6fd");
    const sunsetFog = new THREE.Color("#fdba74");
    const nightFog = new THREE.Color("#1e293b");

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 65);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const world = worldRef.current;
      if (world && screenRef.current === "playing") {
        const keys = keysHeldRef.current;

        // Orbit with Q / E or touch button
        if (keys.has("KeyQ")) cameraYawRef.current += rawDt * 2.1;
        if (keys.has("KeyE")) cameraYawRef.current -= rawDt * 2.1;
        if (touchJoystickRef.current.orbitDir !== 0) {
          cameraYawRef.current += touchJoystickRef.current.orbitDir * rawDt * 2.1;
        }

        // Gamepad API
        let gpX = 0;
        let gpZ = 0;
        let gpJump = false;
        let gpSprint = false;
        const gp = (navigator.getGamepads?.() ?? [])[0];
        if (gp) {
          if (Math.abs(gp.axes[0] ?? 0) > 0.25) gpX = gp.axes[0];
          if (Math.abs(gp.axes[1] ?? 0) > 0.25) gpZ = gp.axes[1];
          if (Math.abs(gp.axes[2] ?? 0) > 0.28) cameraYawRef.current -= gp.axes[2] * rawDt * 2.4;
          gpJump = Boolean(gp.buttons[0]?.pressed);
          gpSprint = Boolean(gp.buttons[2]?.pressed || gp.buttons[5]?.pressed);
          if (gpJump && !prevGamepadJumpRef.current) jumpJustPressedRef.current = true;
          prevGamepadJumpRef.current = gpJump;
        }

        const keyX =
          (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0) -
          (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0);
        const keyZ =
          (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0) -
          (keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0);

        const moveX = Math.max(-1, Math.min(1, keyX + touchJoystickRef.current.dx + gpX));
        const moveZ = Math.max(-1, Math.min(1, keyZ + touchJoystickRef.current.dz + gpZ));

        const input: SRInput = {
          moveX,
          moveZ,
          cameraYaw: cameraYawRef.current,
          sprintHeld:
            keys.has("ShiftLeft") ||
            keys.has("ShiftRight") ||
            touchJoystickRef.current.sprintHeld ||
            gpSprint,
          jumpHeld: keys.has("Space") || touchJoystickRef.current.jumpHeld || gpJump,
          jumpJustPressed: jumpJustPressedRef.current,
        };
        jumpJustPressedRef.current = false;

        stepSRWorld(world, input, rawDt, progressRef.current.upgrades);

        // SFX
        for (const ev of world.events) {
          if (ev === "jump" || ev === "bounce") audioEngine.playPreset("jump");
          else if (ev === "gem" || ev === "powerup" || ev === "unlock" || ev === "checkpoint") {
            audioEngine.playPreset("coin");
          } else if (ev === "hit" || ev === "hurt" || ev === "boss_hit") audioEngine.playPreset("hit");
          else if (ev === "win") audioEngine.playPreset("win");
          else if (ev === "lose") audioEngine.playPreset("lose");
        }

        if (world.status === "won") {
          const stars = computeSRStars(world);
          const nextProg = recordSkyRealmsCompletion(
            progressRef.current,
            world.level.id,
            world.level.levelIndex,
            stars,
            world.gemsCollected,
            world.elapsed,
          );
          setProgress(nextProg);
          const isFinalBoss = world.level.levelIndex === 8;
          setWinSummary({
            stars,
            gems: world.gemsCollected,
            elapsed: world.elapsed,
            levelName: world.level.name,
            isFinalBoss,
          });
          setScreen(isFinalBoss ? "victory" : "win");
        } else if (world.status === "lost") {
          setScreen("gameover");
        }

        // Throttle React HUD updates (~10Hz)
        hudTimer += rawDt;
        if (hudTimer >= 0.1) {
          hudTimer = 0;
          const comp = computeCompassBearing(world);
          const boss = world.entities.find((e) => e.type === "boss" && e.alive);
          const relAngle = comp.angleDeg - (cameraYawRef.current * 180) / Math.PI;
          setHud({
            health: world.health,
            maxHealth: world.maxHealth,
            lives: world.lives,
            gems: world.gemsCollected,
            targetGems: world.level.targetGems ?? 0,
            elapsed: Math.floor(world.elapsed),
            timeRemaining: world.level.timeLimitSec
              ? Math.max(0, Math.ceil(world.level.timeLimitSec - world.elapsed))
              : null,
            hasKey: world.keysHeld.length > 0,
            hasShield: world.player.hasShield,
            gliding: world.player.gliding,
            compassAngleDeg: relAngle,
            compassDist: comp.distanceMeters,
            compassLabel: comp.label,
            bossName: boss ? (boss.bossKind === "sky_titan" ? "Sky Titan" : "Storm Golem") : null,
            bossHp: boss?.hp ?? 0,
            bossMaxHp: boss?.maxHp ?? 0,
            timeLabel: formatDayTime(world.timeOfDay),
          });
        }
      }

      // Sync Three.js transforms from current world state
      if (world) {
        const animTime = now * 0.001;
        const p = world.player;
        heroGroup.position.set(p.x, p.y, p.z);
        heroGroup.rotation.y = p.facingYaw;
        const blink = p.invulnTimer > 0 && Math.floor(animTime * 16) % 2 === 0;
        heroGroup.visible = !blink;
        wingL.visible = p.gliding;
        wingR.visible = p.gliding;
        heroShieldMesh.visible = p.hasShield;

        // Day / Night cycle lighting interpolation
        const tod = world.timeOfDay;
        let nightMix = 0;
        let sunsetMix = 0;
        if (tod >= 19 || tod < 5) nightMix = 1;
        else if (tod >= 16.5 && tod < 19) sunsetMix = (tod - 16.5) / 2.5;
        else if (tod >= 5 && tod < 7.5) sunsetMix = 1 - (tod - 5) / 2.5;

        bgColor.copy(daySky).lerp(sunsetSky, sunsetMix).lerp(nightSky, nightMix);
        fogColor.copy(dayFog).lerp(sunsetFog, sunsetMix).lerp(nightFog, nightMix);
        threeScene.background = bgColor;
        if (threeScene.fog instanceof THREE.Fog) {
          threeScene.fog.color.copy(fogColor);
        }
        starMat.opacity = nightMix * 0.9;
        keyLight.intensity = 1.32 - nightMix * 0.72;
        hemiLight.intensity = 0.72 - nightMix * 0.28;
        const sunAng = ((tod - 6) / 12) * Math.PI;
        keyLight.position.set(p.x + Math.cos(sunAng) * 24, 14 + Math.abs(Math.sin(sunAng)) * 18, p.z + 12);
        keyLight.target.position.set(p.x, p.y, p.z);

        // Update entity meshes
        const bossAlive = world.entities.some((e) => e.alive && e.type === "boss");
        const portalReady = !bossAlive && world.gemsCollected >= (world.level.targetGems ?? 0);

        for (const ent of world.entities) {
          const obj3d = entityMeshes.get(ent.id);
          if (!obj3d) continue;
          obj3d.visible = ent.alive;
          if (!ent.alive) continue;

          if (ent.type === "moving_platform") {
            obj3d.position.set(ent.x, ent.y - ent.h * 0.5, ent.z);
          } else if (ent.type === "falling_tile") {
            const jx = ent.fallState === "shaking" ? Math.sin(animTime * 40) * 0.1 : 0;
            obj3d.position.set(ent.x + jx, ent.y - ent.h * 0.5, ent.z);
          } else if (ent.type === "rotating_blade") {
            obj3d.rotation.y = ent.rotY;
          } else if (ent.type === "gem" || ent.type === "key" || ent.type === "heart" || ent.type.startsWith("powerup_")) {
            obj3d.position.y = ent.y + 0.55 + Math.sin(animTime * 3 + ent.originX) * 0.18;
            obj3d.rotation.y = animTime * 2.2;
          } else if (ent.type === "switch") {
            (obj3d as THREE.Mesh).material = ent.activated ? switchDoneMat : switchIdleMat;
          } else if (ent.type === "checkpoint") {
            const grp = obj3d as THREE.Group;
            const orb = grp.children[1] as THREE.Mesh | undefined;
            if (orb) {
              orb.material = ent.activated ? beaconActiveMat : beaconIdleMat;
              orb.rotation.y = animTime * 2;
            }
          } else if (ent.type === "portal") {
            const grp = obj3d as THREE.Group;
            const ring = grp.children[0] as THREE.Mesh | undefined;
            if (ring) {
              ring.material = portalReady ? portalRingMat : portalLockedMat;
            }
            grp.rotation.y = animTime * 0.7;
          } else if (ent.type === "enemy_patrol" || ent.type === "enemy_chaser" || ent.type === "enemy_shooter") {
            obj3d.position.set(ent.x, ent.y, ent.z);
          } else if (ent.type === "boss") {
            obj3d.position.set(ent.x, ent.y, ent.z);
            obj3d.rotation.y = ent.rotY;
          }
        }

        // Sync projectiles
        while (projectileMeshes.length < world.projectiles.length) {
          const m = new THREE.Mesh(sphereGeo, projMat);
          threeScene.add(m);
          projectileMeshes.push(m);
        }
        for (let i = 0; i < projectileMeshes.length; i++) {
          const pm = projectileMeshes[i];
          const pr = world.projectiles[i];
          if (pr) {
            pm.visible = true;
            pm.position.set(pr.x, pr.y, pr.z);
            pm.scale.setScalar(pr.r * 2);
          } else {
            pm.visible = false;
          }
        }

        // Sync pooled particles
        for (let i = 0; i < particlePool.length; i++) {
          const pm = particlePool[i];
          const pt = world.particles[i];
          if (pt && pt.active) {
            pm.visible = true;
            pm.position.set(pt.x, pt.y, pt.z);
            pm.scale.setScalar(0.24 * Math.max(0.2, pt.life / pt.maxLife));
          } else {
            pm.visible = false;
          }
        }

        // Smooth Third-Person Orbit Camera follow
        const desiredTargetX = p.x;
        const desiredTargetY = p.y + 1.35;
        const desiredTargetZ = p.z;
        const smooth = 1 - Math.exp(-12 * rawDt);
        camTarget.x += (desiredTargetX - camTarget.x) * smooth;
        camTarget.y += (desiredTargetY - camTarget.y) * smooth;
        camTarget.z += (desiredTargetZ - camTarget.z) * smooth;

        const dist = 10.5;
        const pitch = cameraPitchRef.current;
        const yaw = cameraYawRef.current;
        const shake = world.shakeTrauma * world.shakeTrauma * 0.45;
        const sx = shake > 0.02 ? (Math.random() - 0.5) * shake : 0;
        const sy = shake > 0.02 ? (Math.random() - 0.5) * shake : 0;

        camera.position.set(
          camTarget.x + Math.sin(yaw) * Math.cos(pitch) * dist + sx,
          camTarget.y + Math.sin(pitch) * dist + sy,
          camTarget.z + Math.cos(yaw) * Math.cos(pitch) * dist,
        );
        camera.lookAt(camTarget);
      }

      renderer.render(threeScene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      domEl.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("webglcontextlost", handleContextLost);
      rebuildSceneRef.current = null;

      starGeo.dispose();
      starMat.dispose();
      cloudGeo.dispose();
      cloudMat.dispose();
      unitBoxGeo.dispose();
      sphereGeo.dispose();
      octaGeo.dispose();
      rockBaseGeo.dispose();
      treeConeGeo.dispose();
      trunkGeo.dispose();
      portalTorusGeo.dispose();
      portalInnerGeo.dispose();
      bladeGeo.dispose();

      grassMat.dispose();
      dirtRimMat.dispose();
      stoneMat.dispose();
      ferryMat.dispose();
      fallingMat.dispose();
      gemMat.dispose();
      heartMat.dispose();
      keyMat.dispose();
      doorMat.dispose();
      switchIdleMat.dispose();
      switchDoneMat.dispose();
      bounceMat.dispose();
      lavaMat.dispose();
      waterMat.dispose();
      treeLeafMat.dispose();
      treeTrunkMat.dispose();
      bladeMat.dispose();
      portalRingMat.dispose();
      portalLockedMat.dispose();
      enemyPatrolMat.dispose();
      enemyChaseMat.dispose();
      enemyShootMat.dispose();
      bossGolemMat.dispose();
      bossTitanMat.dispose();
      powerSpeedMat.dispose();
      powerShieldMat.dispose();
      powerGlideMat.dispose();
      beaconIdleMat.dispose();
      beaconActiveMat.dispose();
      projMat.dispose();
      particleMat.dispose();
      heroSuitMat.dispose();
      heroTrimMat.dispose();
      heroVisorMat.dispose();

      envRT?.dispose();
      pmremGen?.dispose();
      renderer.dispose();
    };
  }, [inViewport]);

  const totalStars = Object.values(progress.starsByLevel).reduce((a, b) => a + b, 0);
  const currentLevelDef = SKY_REALMS_WORLD1_LEVELS[activeLevelIndex - 1] ?? SKY_REALMS_WORLD1_LEVELS[0];

  return (
    <div
      data-testid="sky-realms-modal"
      className="fixed inset-0 z-50 bg-[#050d1c] text-slate-100 flex flex-col select-none overflow-hidden"
    >
      {/* TITLE SCREEN */}
      {screen === "title" && (
        <div className="relative flex-1 flex flex-col items-center justify-center p-6 bg-gradient-to-b from-[#071a38] via-[#0b345c] to-[#0f5156]">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Sky Realms"
            className="absolute top-5 right-5 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900/80 border border-slate-700 text-xs font-semibold hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
            Exit to Studio
          </button>

          <div className="max-w-xl w-full text-center space-y-6">
            <svg viewBox="0 0 260 95" className="w-64 h-24 mx-auto drop-shadow-xl">
              <polygon points="80,62 180,62 162,88 98,88" fill="#475569" />
              <ellipse cx="130" cy="62" rx="52" ry="12" fill="#22c55e" />
              <ellipse cx="130" cy="36" rx="14" ry="22" fill="none" stroke="#10b981" strokeWidth="4" />
              <polygon points="62,48 56,56 62,64 68,56" fill="#facc15" />
              <polygon points="198,48 192,56 198,64 204,56" fill="#facc15" />
            </svg>

            <div>
              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white">
                Sky Realms: The Lost Islands
              </h1>
              <p className="text-sky-200 mt-2 text-sm sm:text-base">
                4 Worlds · 32 Floating Islands · World 1 Floating Meadow (8 Levels + 2 Bosses) Ready Now
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-amber-200 tabular-nums">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Gem className="w-4 h-4 text-amber-400" />
                {progress.gems} Gems
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                {totalStars} / 24 World 1 Stars
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                data-start="true"
                data-testid="sr-play-btn"
                onClick={() => startLevel(progress.unlockedLevel || 1)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-amber-500 text-slate-950 font-display font-bold text-base hover:bg-amber-400 shadow-lg"
              >
                <Play className="w-5 h-5 fill-slate-950" />
                Play Island {progress.unlockedLevel}
              </button>
              <button
                type="button"
                data-testid="sr-map-btn"
                onClick={() => setScreen("world_map")}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-slate-900/85 border border-slate-700 font-semibold text-sm hover:border-sky-400"
              >
                <Compass className="w-4 h-4 text-emerald-400" />
                Island Map (32 Levels)
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                data-testid="sr-shop-btn"
                onClick={() => {
                  setShopFeedback(null);
                  setScreen("shop");
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900/80 border border-slate-700 text-xs font-semibold hover:border-amber-400"
              >
                <ShoppingBag className="w-4 h-4 text-amber-400" />
                Aether Shop
              </button>
              <button
                type="button"
                onClick={() => setScreen("settings")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900/80 border border-slate-700 text-xs font-semibold hover:border-sky-400"
              >
                <Settings className="w-4 h-4 text-sky-400" />
                Settings
              </button>
              <button
                type="button"
                onClick={() => setScreen("credits")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900/80 border border-slate-700 text-xs font-semibold hover:border-emerald-400"
              >
                <Award className="w-4 h-4 text-emerald-400" />
                Credits
              </button>
              <button
                type="button"
                onClick={onEditCopy}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-sky-500/20 border border-sky-400/50 text-sky-200 text-xs font-semibold hover:bg-sky-500/30"
              >
                <Wrench className="w-4 h-4" />
                Edit Copy in SparkForge
              </button>
            </div>

            <p className="text-xs text-sky-200/80">
              WASD Move · Mouse Drag or Q/E Orbit · Space Jump/Double-Jump · Hold Space Glide · Shift Sprint
            </p>
          </div>
        </div>
      )}

      {/* 4-WORLD ISLAND MAP (32 LEVELS) */}
      {screen === "world_map" && (
        <div className="flex-1 flex flex-col max-w-5xl w-full mx-auto p-5 overflow-y-auto">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-800">
            <button
              type="button"
              onClick={() => setScreen("title")}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold hover:bg-slate-800"
            >
              <ChevronLeft className="w-4 h-4" />
              Title
            </button>
            <h2 className="font-display text-xl font-bold">Sky Realms Atlas · 32 Islands</h2>
            <button
              type="button"
              onClick={() => {
                setShopFeedback(null);
                setScreen("shop");
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold"
            >
              <Gem className="w-4 h-4" />
              {progress.gems} · Shop
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 my-4">
            {SKY_REALMS_WORLDS.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => setSelectedWorld(w.worldIndex)}
                className={`p-3 rounded-xl border text-left transition-colors ${
                  selectedWorld === w.worldIndex
                    ? "bg-slate-800 border-amber-400 text-white"
                    : "bg-slate-900/75 border-slate-800 text-slate-300 hover:border-slate-600"
                }`}
              >
                <div className="text-[11px] font-semibold text-slate-400">
                  World {w.worldIndex} · 8 Islands
                </div>
                <div className="font-display font-bold text-sm mt-0.5 truncate">{w.name}</div>
                <div className="text-[11px] mt-1" style={{ color: w.implemented ? "#34d399" : "#94a3b8" }}>
                  {w.implemented ? "Playable Now" : "Coming Soon"}
                </div>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-1">
            {SKY_REALMS_ALL_32_SLOTS.filter((s) => s.worldIndex === selectedWorld).map((slot) => {
              const unlocked = slot.implemented && slot.levelIndex <= progress.unlockedLevel;
              const stars = progress.starsByLevel[slot.id] ?? 0;
              const bestTime = progress.bestTimeByLevel[slot.id];
              return (
                <button
                  key={slot.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => unlocked && startLevel(slot.levelIndex)}
                  className={`p-4 rounded-xl border text-left flex flex-col justify-between gap-3 transition-colors ${
                    unlocked
                      ? "bg-slate-900 border-slate-700 hover:border-amber-400"
                      : "bg-slate-950/75 border-slate-800/80 opacity-60 cursor-not-allowed"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="font-mono">
                        W{slot.worldIndex}-{slot.levelIndex} · {slot.archetype.replace("_", " ")}
                      </span>
                      {slot.isBoss ? (
                        <Crown className="w-4 h-4 text-rose-400" />
                      ) : !unlocked ? (
                        <Lock className="w-3.5 h-3.5" />
                      ) : null}
                    </div>
                    <div className="font-display font-bold text-sm text-white mt-1 leading-snug">
                      {slot.name}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs">
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3].map((n) => (
                        <Star
                          key={n}
                          className={`w-3.5 h-3.5 ${
                            n <= stars ? "text-yellow-400 fill-yellow-400" : "text-slate-700"
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-[11px] text-slate-400 tabular-nums">
                      {bestTime !== undefined ? `${bestTime}s` : slot.implemented ? (unlocked ? "Ready" : "Locked") : "Soon"}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* SHOP */}
      {screen === "shop" && (
        <div className="flex-1 flex flex-col max-w-4xl w-full mx-auto p-6 overflow-y-auto space-y-5">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <button
              type="button"
              onClick={() => setScreen(worldRef.current ? "paused" : "world_map")}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold"
            >
              <ChevronLeft className="w-4 h-4" />
              Back
            </button>
            <h2 className="font-display text-xl font-bold flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-amber-400" />
              Aether Gear Shop
            </h2>
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 border border-amber-500/40 text-amber-300 font-bold text-sm tabular-nums">
              <Gem className="w-4 h-4 text-amber-400" />
              {progress.gems}
            </div>
          </div>

          {shopFeedback && (
            <div className="px-4 py-2.5 rounded-lg bg-sky-500/15 border border-sky-500/40 text-sky-200 text-xs font-semibold">
              {shopFeedback}
            </div>
          )}

          <div>
            <h3 className="font-display font-semibold text-sm text-slate-300 mb-3">Explorer Suits</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {SKY_REALMS_SKINS.map((skin) => {
                const owned = progress.ownedSkins.includes(skin.id);
                const equipped = progress.equippedSkin === skin.id;
                return (
                  <div
                    key={skin.id}
                    className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                      equipped ? "bg-slate-800 border-amber-400" : "bg-slate-900 border-slate-800"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="w-10 h-10 rounded-lg border-2 border-slate-950 shrink-0"
                        style={{ backgroundColor: skin.suitColor, boxShadow: `inset -6px 0 0 ${skin.trimColor}` }}
                      />
                      <div>
                        <div className="font-display font-bold text-sm">{skin.name}</div>
                        <div className="text-xs text-slate-400">
                          {owned ? (equipped ? "Equipped" : "Owned") : `${skin.cost} Gems`}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const res = purchaseSkyRealmsSkin(progress, skin.id);
                        setProgress(res.progress);
                        setShopFeedback(res.message);
                      }}
                      className={`w-full py-2 rounded-lg text-xs font-bold ${
                        equipped
                          ? "bg-emerald-500 text-slate-950"
                          : owned
                            ? "bg-slate-700 hover:bg-slate-600 text-white"
                            : "bg-amber-500 hover:bg-amber-400 text-slate-950"
                      }`}
                    >
                      {equipped ? "Equipped" : owned ? "Equip" : `Buy (${skin.cost})`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <h3 className="font-display font-semibold text-sm text-slate-300 mb-3">Flight &amp; Gear Upgrades</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {SKY_REALMS_UPGRADES.map((up) => {
                const owned = progress.upgrades[up.id];
                return (
                  <div
                    key={up.id}
                    className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                      owned ? "bg-emerald-950/30 border-emerald-500/40" : "bg-slate-900 border-slate-800"
                    }`}
                  >
                    <div>
                      <div className="font-display font-bold text-sm">{up.name}</div>
                      <p className="text-xs text-slate-400 mt-1">{up.description}</p>
                    </div>
                    <button
                      type="button"
                      disabled={owned}
                      onClick={() => {
                        const res = purchaseSkyRealmsUpgrade(progress, up.id);
                        setProgress(res.progress);
                        setShopFeedback(res.message);
                      }}
                      className={`w-full py-2 rounded-lg text-xs font-bold ${
                        owned ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500 hover:bg-amber-400 text-slate-950"
                      }`}
                    >
                      {owned ? "Unlocked" : `Unlock (${up.cost} Gems)`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SETTINGS */}
      {screen === "settings" && (
        <div className="flex-1 flex flex-col items-center justify-center p-6">
          <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Sky Realms Settings</h2>
              <button
                type="button"
                onClick={() => setScreen(worldRef.current ? "paused" : "title")}
                className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs font-semibold"
              >
                Done
              </button>
            </div>

            <label className="flex items-center justify-between p-3 rounded-xl bg-slate-950 border border-slate-800 text-sm">
              <span>Mute Sound &amp; Music</span>
              <input
                type="checkbox"
                checked={progress.muted}
                onChange={() => setProgress((prev) => saveSkyRealmsProgress({ ...prev, muted: !prev.muted }))}
                className="w-4 h-4 accent-amber-500"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-xl bg-slate-950 border border-slate-800 text-sm">
              <span>On-Screen Touch Joystick</span>
              <input
                type="checkbox"
                checked={touchControls}
                onChange={(e) => setTouchControls(e.target.checked)}
                className="w-4 h-4 accent-amber-500"
              />
            </label>

            <div className="pt-2 border-t border-slate-800 space-y-2">
              {!confirmReset ? (
                <button
                  type="button"
                  data-testid="sr-reset-progress-btn"
                  onClick={() => setConfirmReset(true)}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl border border-rose-500/40 text-rose-300 text-xs font-semibold hover:bg-rose-500/10"
                >
                  <Trash2 className="w-4 h-4" />
                  Reset Campaign Progress
                </button>
              ) : (
                <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/50 space-y-2 text-xs">
                  <p className="text-rose-200">Reset unlocked islands, stars, gems, and upgrades?</p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setProgress(resetSkyRealmsProgress());
                        setConfirmReset(false);
                      }}
                      className="flex-1 py-1.5 rounded-lg bg-rose-500 text-white font-bold"
                    >
                      Yes, Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="flex-1 py-1.5 rounded-lg bg-slate-800 text-slate-200 font-semibold"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* CREDITS */}
      {screen === "credits" && (
        <div className="flex-1 flex flex-col items-center justify-center p-6">
          <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center space-y-4">
            <Sparkles className="w-8 h-8 text-sky-400 mx-auto" />
            <h2 className="font-display text-xl font-bold">Sky Realms: The Lost Islands</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Built with Three.js procedural floating islands, dynamic day/night skies, Web Audio music, and full 3D scene editing inside SparkForge.
            </p>
            <p className="text-xs text-slate-400">
              World 1 (Floating Meadow Islands, 8 Levels + 2 Bosses) complete. Worlds 2–4 planned for upcoming updates.
            </p>
            <button
              type="button"
              onClick={() => setScreen("title")}
              className="px-5 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold text-sm"
            >
              Back to Title
            </button>
          </div>
        </div>
      )}

      {/* 3D WEBGL VIEWPORT + WORLD-MATCHED HUD */}
      {inViewport && (
        <div className="relative flex-1 flex items-center justify-center bg-[#040a16] overflow-hidden">
          <div
            ref={mountRef}
            data-testid="sr-game-canvas-wrap"
            className="w-full h-full cursor-grab active:cursor-grabbing"
          />

          {contextLost && (
            <div className="fixed inset-0 z-30 bg-slate-950/90 flex items-center justify-center p-4">
              <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 max-w-sm text-center space-y-3">
                <h3 className="font-display font-bold text-lg">3D Graphics Context Paused</h3>
                <p className="text-xs text-slate-300">Restart the level to restore the WebGL 3D view.</p>
                <button
                  type="button"
                  onClick={() => startLevel(activeLevelIndex)}
                  className="px-5 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-bold text-sm"
                >
                  Restore 3D View
                </button>
              </div>
            </div>
          )}

          {/* Compact Corner HUD + Center Mini Compass (zero backdrop-filter over WebGL) */}
          <div className="fixed inset-0 pointer-events-none p-3 sm:p-5 flex flex-col justify-between">
            <div className="flex items-start justify-between gap-2">
              {/* Top-left Health, Lives, Status */}
              <div className="pointer-events-auto bg-[#081224]/92 border border-slate-700/80 rounded-xl px-3.5 py-2 shadow-lg">
                <div className="text-[11px] font-semibold text-sky-300">
                  W1-{activeLevelIndex} · {currentLevelDef.name}
                </div>
                <div className="flex items-center gap-1.5 mt-1">
                  {Array.from({ length: hud.maxHealth }, (_, i) => (
                    <Heart
                      key={i}
                      className={`w-4 h-4 ${i < hud.health ? "text-rose-500 fill-rose-500" : "text-slate-700"}`}
                    />
                  ))}
                  <span className="text-xs font-bold text-slate-200 ml-1 tabular-nums">×{hud.lives}</span>
                  {hud.hasKey && <span className="text-[11px] font-bold text-amber-300 ml-1">KEY</span>}
                  {hud.hasShield && <span className="text-[11px] font-bold text-sky-300 ml-1">SHIELD</span>}
                  {hud.gliding && <span className="text-[11px] font-bold text-emerald-300 ml-1">GLIDE</span>}
                </div>
              </div>

              {/* Top-center Mini Compass + Optional Boss/Race Bar */}
              <div className="flex flex-col items-center gap-2">
                <div
                  data-testid="sr-mini-compass"
                  className="bg-[#081224]/92 border border-slate-700/80 rounded-xl px-3 py-1.5 flex items-center gap-2.5 shadow-lg"
                >
                  <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0">
                    <circle cx="18" cy="18" r="15" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.8" />
                    <g transform={`rotate(${hud.compassAngleDeg} 18 18)`}>
                      <polygon points="18,4 22,18 18,15 14,18" fill="#facc15" />
                      <polygon points="18,32 21,18 18,21 15,18" fill="#64748b" />
                    </g>
                  </svg>
                  <div className="text-left leading-tight">
                    <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                      {hud.compassLabel} · {hud.timeLabel}
                    </div>
                    <div className="text-xs font-bold text-amber-300 tabular-nums">
                      {hud.compassDist}m ahead
                    </div>
                  </div>
                </div>

                {hud.bossName && hud.bossHp > 0 && (
                  <div className="bg-[#1b0c2e]/95 border border-purple-500/60 rounded-xl px-4 py-1.5 min-w-[210px] sm:min-w-[270px] shadow-lg">
                    <div className="text-xs font-display font-bold text-purple-200 flex items-center justify-between">
                      <span>{hud.bossName}</span>
                      <span className="tabular-nums">
                        {hud.bossHp}/{hud.bossMaxHp}
                      </span>
                    </div>
                    <div className="h-2 bg-slate-900 rounded-full overflow-hidden mt-1 border border-purple-900">
                      <div
                        className="h-full bg-gradient-to-r from-rose-500 to-fuchsia-400"
                        style={{ width: `${Math.max(0, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100)}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Top-right Gems, Timer, Mute, Pause */}
              <div className="pointer-events-auto bg-[#081224]/92 border border-slate-700/80 rounded-xl px-3 py-2 flex items-center gap-2.5 shadow-lg">
                <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-300 tabular-nums">
                  <Gem className="w-4 h-4 text-amber-400" />
                  {hud.targetGems > 0 ? `${hud.gems}/${hud.targetGems}` : hud.gems}
                </span>
                <span
                  className={`text-xs font-mono font-bold tabular-nums ${
                    hud.timeRemaining !== null && hud.timeRemaining <= 12 ? "text-rose-400" : "text-slate-200"
                  }`}
                >
                  {hud.timeRemaining !== null ? `${hud.timeRemaining}s left` : `${hud.elapsed}s`}
                </span>
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Toggle Mute"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setProgress((prev) => saveSkyRealmsProgress({ ...prev, muted: !prev.muted }));
                  }}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                >
                  {progress.muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Pause Game"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setScreen("paused");
                  }}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                >
                  <Pause className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Bottom Row: Mobile Virtual Joystick + Tutorial Hint + Jump/Glide/Orbit Buttons */}
            <div className="flex items-end justify-between gap-3">
              {touchControls ? (
                <div
                  className="pointer-events-auto relative w-28 h-28 rounded-full bg-slate-900/85 border-2 border-slate-600 flex items-center justify-center touch-none"
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    touchJoystickRef.current.active = true;
                  }}
                  onPointerMove={(e) => {
                    if (!touchJoystickRef.current.active) return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    const cx = rect.left + rect.width / 2;
                    const cy = rect.top + rect.height / 2;
                    const maxR = 36;
                    const dx = Math.max(-maxR, Math.min(maxR, e.clientX - cx));
                    const dy = Math.max(-maxR, Math.min(maxR, e.clientY - cy));
                    touchJoystickRef.current.dx = dx / maxR;
                    touchJoystickRef.current.dz = dy / maxR;
                    setJoystickKnob({ x: dx, y: dy });
                  }}
                  onPointerUp={() => {
                    touchJoystickRef.current.active = false;
                    touchJoystickRef.current.dx = 0;
                    touchJoystickRef.current.dz = 0;
                    setJoystickKnob({ x: 0, y: 0 });
                  }}
                  onPointerCancel={() => {
                    touchJoystickRef.current.active = false;
                    touchJoystickRef.current.dx = 0;
                    touchJoystickRef.current.dz = 0;
                    setJoystickKnob({ x: 0, y: 0 });
                  }}
                >
                  <div
                    className="w-11 h-11 rounded-full bg-amber-500 shadow-lg"
                    style={{ transform: `translate(${joystickKnob.x}px, ${joystickKnob.y}px)` }}
                  />
                </div>
              ) : (
                <div />
              )}

              {currentLevelDef.tutorialHint && hud.elapsed < 12 && screen === "playing" && (
                <div className="bg-[#081224]/92 border border-sky-500/40 rounded-xl px-4 py-2 text-xs text-sky-100 text-center max-w-md shadow-lg">
                  {currentLevelDef.tutorialHint}
                </div>
              )}

              {touchControls ? (
                <div className="pointer-events-auto flex flex-col items-end gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label="Orbit Left"
                      onPointerDown={() => { touchJoystickRef.current.orbitDir = 1; }}
                      onPointerUp={() => { touchJoystickRef.current.orbitDir = 0; }}
                      onPointerLeave={() => { touchJoystickRef.current.orbitDir = 0; }}
                      className="w-10 h-10 rounded-xl bg-slate-900/85 border border-slate-600 flex items-center justify-center"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Orbit Right"
                      onPointerDown={() => { touchJoystickRef.current.orbitDir = -1; }}
                      onPointerUp={() => { touchJoystickRef.current.orbitDir = 0; }}
                      onPointerLeave={() => { touchJoystickRef.current.orbitDir = 0; }}
                      className="w-10 h-10 rounded-xl bg-slate-900/85 border border-slate-600 flex items-center justify-center"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onPointerDown={() => { touchJoystickRef.current.sprintHeld = true; }}
                      onPointerUp={() => { touchJoystickRef.current.sprintHeld = false; }}
                      onPointerLeave={() => { touchJoystickRef.current.sprintHeld = false; }}
                      className="px-3.5 h-12 rounded-2xl bg-sky-500/90 text-slate-950 font-bold text-xs"
                    >
                      SPRINT
                    </button>
                    <button
                      type="button"
                      aria-label="Jump and Glide"
                      onPointerDown={() => {
                        jumpJustPressedRef.current = true;
                        touchJoystickRef.current.jumpHeld = true;
                      }}
                      onPointerUp={() => { touchJoystickRef.current.jumpHeld = false; }}
                      onPointerLeave={() => { touchJoystickRef.current.jumpHeld = false; }}
                      className="w-16 h-16 rounded-2xl bg-amber-500 text-slate-950 font-bold text-xs shadow-lg"
                    >
                      JUMP
                    </button>
                  </div>
                </div>
              ) : (
                <div />
              )}
            </div>
          </div>

          {/* PAUSE OVERLAY */}
          {screen === "paused" && (
            <div className="fixed inset-0 z-20 bg-slate-950/80 flex items-center justify-center p-4">
              <div className="bg-[#101a2e] border border-slate-700 rounded-2xl p-6 max-w-sm w-full text-center space-y-4 shadow-2xl">
                <h3 className="font-display text-xl font-bold">Game Paused</h3>
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => setScreen("playing")}
                    className="w-full py-2.5 rounded-xl bg-amber-500 text-slate-950 font-bold text-sm"
                  >
                    Resume
                  </button>
                  <button
                    type="button"
                    onClick={() => startLevel(activeLevelIndex)}
                    className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 font-semibold text-sm"
                  >
                    Restart Island
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShopFeedback(null);
                      setScreen("shop");
                    }}
                    className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 font-semibold text-sm"
                  >
                    Open Shop ({progress.gems} Gems)
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen("world_map")}
                    className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 font-semibold text-sm"
                  >
                    Island Map
                  </button>
                  <button
                    type="button"
                    onClick={onEditCopy}
                    className="w-full py-2.5 rounded-xl bg-sky-500/20 border border-sky-400/50 text-sky-200 font-semibold text-sm"
                  >
                    Edit Copy in SparkForge
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full py-2 rounded-xl border border-slate-700 text-slate-300 text-xs font-semibold"
                  >
                    Exit to Home
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* LEVEL WIN SCREEN */}
          {screen === "win" && winSummary && (
            <div className="fixed inset-0 z-20 bg-slate-950/80 flex items-center justify-center p-4">
              <div className="bg-[#101a2e] border border-emerald-500/50 rounded-2xl p-6 max-w-md w-full text-center space-y-5 shadow-2xl">
                <div>
                  <div className="text-xs font-semibold text-emerald-400">ISLAND COMPLETE</div>
                  <h3 className="font-display text-2xl font-bold mt-1">{winSummary.levelName}</h3>
                </div>

                <div className="flex items-center justify-center gap-3">
                  {[1, 2, 3].map((n) => (
                    <Star
                      key={n}
                      className={`w-10 h-10 ${
                        n <= winSummary.stars ? "text-yellow-400 fill-yellow-400" : "text-slate-700"
                      }`}
                    />
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs bg-slate-900 border border-slate-800 rounded-xl p-3 tabular-nums">
                  <div>
                    <div className="text-slate-400">Time</div>
                    <div className="font-bold text-sm text-white mt-0.5">{winSummary.elapsed.toFixed(1)}s</div>
                  </div>
                  <div>
                    <div className="text-slate-400">Gems Earned</div>
                    <div className="font-bold text-sm text-amber-400 mt-0.5">+{winSummary.gems}</div>
                  </div>
                  <div>
                    <div className="text-slate-400">Total Gems</div>
                    <div className="font-bold text-sm text-emerald-400 mt-0.5">{progress.gems}</div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <button
                    type="button"
                    data-start="true"
                    onClick={() => startLevel(Math.min(8, activeLevelIndex + 1))}
                    className="flex-1 py-3 rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm hover:bg-emerald-400"
                  >
                    Next Island
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShopFeedback(null);
                      setScreen("shop");
                    }}
                    className="px-4 py-3 rounded-xl bg-amber-500 text-slate-950 font-bold text-sm"
                  >
                    Shop
                  </button>
                  <button
                    type="button"
                    onClick={() => startLevel(activeLevelIndex)}
                    className="px-4 py-3 rounded-xl bg-slate-800 font-semibold text-sm"
                  >
                    Replay
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* GAME OVER */}
          {screen === "gameover" && (
            <div className="fixed inset-0 z-20 bg-slate-950/80 flex items-center justify-center p-4">
              <div className="bg-[#101a2e] border border-rose-500/50 rounded-2xl p-6 max-w-sm w-full text-center space-y-4 shadow-2xl">
                <h3 className="font-display text-2xl font-bold text-rose-400">Lost in the Sky!</h3>
                <p className="text-xs text-slate-300">
                  Tip: Hold Space in mid-air to Glide across wide sky gaps, or visit the Aether Shop for Tempest Wings!
                </p>
                <div className="flex flex-col gap-2.5">
                  <button
                    type="button"
                    data-start="true"
                    onClick={() => startLevel(activeLevelIndex)}
                    className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-amber-500 text-slate-950 font-bold text-sm"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Retry Island
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShopFeedback(null);
                      setScreen("shop");
                    }}
                    className="w-full py-2.5 rounded-xl bg-slate-800 font-semibold text-sm"
                  >
                    Aether Shop
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen("world_map")}
                    className="w-full py-2.5 rounded-xl border border-slate-700 text-xs font-semibold"
                  >
                    Island Map
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* WORLD 1 VICTORY CELEBRATION */}
          {screen === "victory" && winSummary && (
            <div className="fixed inset-0 z-20 bg-slate-950/85 flex items-center justify-center p-4">
              <div className="bg-[#101a2e] border border-amber-400 rounded-2xl p-7 max-w-md w-full text-center space-y-5 shadow-2xl">
                <Trophy className="w-12 h-12 text-amber-400 mx-auto" />
                <div>
                  <div className="text-xs font-bold text-amber-400">WORLD 1 COMPLETE!</div>
                  <h3 className="font-display text-2xl font-bold mt-1">Sky Titan Vanquished!</h3>
                  <p className="text-xs text-slate-300 mt-1.5">
                    Floating Meadow Islands are liberated! Master all 3-star speedruns or remix this 3D world in the SparkForge Editor.
                  </p>
                </div>
                <div className="flex items-center justify-center gap-3">
                  {[1, 2, 3].map((n) => (
                    <Star
                      key={n}
                      className={`w-9 h-9 ${
                        n <= winSummary.stars ? "text-yellow-400 fill-yellow-400" : "text-slate-700"
                      }`}
                    />
                  ))}
                </div>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <button
                    type="button"
                    onClick={() => setScreen("world_map")}
                    className="flex-1 py-3 rounded-xl bg-amber-500 text-slate-950 font-bold text-sm"
                  >
                    Island Map
                  </button>
                  <button
                    type="button"
                    onClick={onEditCopy}
                    className="flex-1 py-3 rounded-xl bg-sky-500 text-slate-950 font-bold text-sm"
                  >
                    Edit Copy in Studio
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
