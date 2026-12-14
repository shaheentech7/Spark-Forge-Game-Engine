import React, { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import {
  Award,
  Compass,
  Edit3,
  Gamepad2,
  KeyRound,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Save,
  Shield,
  Trophy,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from "lucide-react";
import { audioEngine } from "../../engine/audio";
import { NEON_DEPTHS_EPISODES, NEON_DEPTHS_MAPS, getNeonDepthsMap } from "./maps";
import {
  NEON_DEPTHS_ACHIEVEMENTS,
  loadNeonDepthsProgress,
  recordNeonDepthsClear,
  resetNeonDepthsProgress,
  saveCustomNeonDepthsMap,
  setNeonDepthsSettings,
} from "./progressStore";
import {
  NDInput,
  NDWorldState,
  NEON_DEPTHS_WEAPONS,
  createEmptyNDInput,
  createNDWorld,
  stepNDWorld,
} from "./engine3d";
import {
  getNeonEnemyTexture,
  getNeonWallTexture,
  renderReactivePortraitSvg,
} from "./retroHudArt";
import {
  NeonDepthsDifficulty,
  NeonDepthsKeyColor,
  NeonDepthsMapDef,
  NeonDepthsProgress,
  NeonDepthsWeaponId,
} from "./types";

type ScreenMode =
  | "title"
  | "maps"
  | "editor"
  | "achievements"
  | "playing"
  | "paused"
  | "win"
  | "gameover"
  | "victory";

interface NeonDepthsModalProps {
  onClose: () => void;
  onEditCopy: () => void;
}

interface NDHudSnap {
  hp: number;
  armor: number;
  ammo: number;
  weapon: NeonDepthsWeaponId;
  keys: NeonDepthsKeyColor[];
  kills: number;
  totalEnemies: number;
  secrets: number;
  totalSecrets: number;
  elapsed: number;
  recoil: number;
  muzzle: boolean;
  hurtFlash: boolean;
  invuln: boolean;
  banner: string | null;
  pointerLocked: boolean;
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

const WEAPON_KEYS: Record<string, NeonDepthsWeaponId> = {
  Digit1: "pistol",
  Digit2: "shotgun",
  Digit3: "machine_gun",
  Digit4: "plasma_rifle",
  Digit5: "rocket_launcher",
  Digit6: "nova_cannon",
};

const EDITOR_PALETTE: Array<{ code: string; label: string; color: string }> = [
  { code: "#", label: "Wall", color: "#475569" },
  { code: ".", label: "Floor", color: "#1e293b" },
  { code: "S", label: "Spawn", color: "#38bdf8" },
  { code: "E", label: "Exit", color: "#22d3ee" },
  { code: "R", label: "Red Door", color: "#ef4444" },
  { code: "B", label: "Blue Door", color: "#3b82f6" },
  { code: "G", label: "Gold Door", color: "#facc15" },
  { code: "T", label: "Toxic", color: "#22c55e" },
  { code: "Z", label: "Laser", color: "#f43f5e" },
  { code: "P", label: "Teleporter", color: "#a855f7" },
  { code: "ENEMY", label: "Trooper", color: "#dc2626" },
  { code: "BARREL", label: "Barrel", color: "#f97316" },
  { code: "MEDKIT", label: "Medkit", color: "#10b981" },
];

export const NeonDepthsModal: React.FC<NeonDepthsModalProps> = ({ onClose, onEditCopy }) => {
  const [progress, setProgress] = useState<NeonDepthsProgress>(() => loadNeonDepthsProgress());
  const [screen, setScreen] = useState<ScreenMode>("title");
  const [selectedEp, setSelectedEp] = useState<number>(1);
  const [activeMap, setActiveMap] = useState<NeonDepthsMapDef>(() => getNeonDepthsMap(1));
  const [contextLost, setContextLost] = useState(false);
  const [touchUi, setTouchUi] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia?.("(pointer: coarse)").matches || window.innerWidth < 768;
  });

  // In-game Map Editor state
  const [editorBrush, setEditorBrush] = useState<string>("#");
  const [editorMap, setEditorMap] = useState<NeonDepthsMapDef>(() => ({
    ...getNeonDepthsMap(1),
    id: `custom_${Date.now()}`,
    name: "Custom Bunker Sector",
    grid: [...getNeonDepthsMap(1).grid],
    entities: [...getNeonDepthsMap(1).entities],
  }));
  const [editorStatus, setEditorStatus] = useState<string | null>(null);

  const [winStats, setWinStats] = useState<{
    mapName: string;
    kills: number;
    totalEnemies: number;
    secrets: number;
    totalSecrets: number;
    elapsed: number;
  } | null>(null);

  const [hud, setHud] = useState<NDHudSnap>({
    hp: 100,
    armor: 25,
    ammo: 80,
    weapon: "pistol",
    keys: [],
    kills: 0,
    totalEnemies: 0,
    secrets: 0,
    totalSecrets: 0,
    elapsed: 0,
    recoil: 0,
    muzzle: false,
    hurtFlash: false,
    invuln: false,
    banner: null,
    pointerLocked: false,
  });

  const mountRef = useRef<HTMLDivElement | null>(null);
  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const worldRef = useRef<NDWorldState | null>(null);
  const screenRef = useRef<ScreenMode>(screen);
  screenRef.current = screen;
  const progressRef = useRef<NeonDepthsProgress>(progress);
  progressRef.current = progress;

  const keysRef = useRef<Set<string>>(new Set());
  const edgeKeysRef = useRef<Set<string>>(new Set());
  const mouseLookRef = useRef<{ dx: number; dy: number; down: boolean }>({
    dx: 0,
    dy: 0,
    down: false,
  });
  const pendingWeaponRef = useRef<NeonDepthsWeaponId | null>(null);
  const touchCtrlRef = useRef({ fwd: 0, strafe: 0, turn: 0, fire: false });
  const rebuildThreeRef = useRef<((w: NDWorldState) => void) | null>(null);

  const startMap = useCallback((map: NeonDepthsMapDef) => {
    const ep = NEON_DEPTHS_EPISODES[map.episodeIndex - 1] ?? NEON_DEPTHS_EPISODES[0];
    const world = createNDWorld(map, progressRef.current.difficulty);
    worldRef.current = world;
    setActiveMap(map);
    setSelectedEp(map.episodeIndex);
    setContextLost(false);
    setScreen("playing");
    if (!progressRef.current.soundMuted) {
      audioEngine.setMuted(false);
      audioEngine.startMusic(ep.musicTrack as never);
    }
    rebuildThreeRef.current?.(world);
  }, []);

  useEffect(() => {
    return () => {
      audioEngine.stopMusic();
      if (document.pointerLockElement) document.exitPointerLock?.();
    };
  }, []);

  // Keyboard & Mouse Lock Listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screenRef.current !== "playing") {
        if (e.key === "Escape" && screenRef.current === "paused") setScreen("playing");
        return;
      }
      if (e.key === "Escape" || e.key === "p" || e.key === "P") {
        if (document.pointerLockElement) document.exitPointerLock?.();
        setScreen("paused");
        return;
      }
      if (WEAPON_KEYS[e.code]) {
        pendingWeaponRef.current = WEAPON_KEYS[e.code];
      }
      if (!keysRef.current.has(e.code)) {
        edgeKeysRef.current.add(e.code);
      }
      keysRef.current.add(e.code);
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
        e.preventDefault();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };
    const onMouseMove = (e: MouseEvent) => {
      if (screenRef.current !== "playing") return;
      if (document.pointerLockElement) {
        mouseLookRef.current.dx += e.movementX * 0.0024;
        mouseLookRef.current.dy += e.movementY * 0.0018;
      }
    };
    const onMouseUp = () => {
      mouseLookRef.current.down = false;
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };
  }, []);

  const inViewport =
    screen === "playing" || screen === "paused" || screen === "win" || screen === "gameover";

  // Isolated Three.js FPS Viewport & Simulation Loop
  useEffect(() => {
    if (!inViewport) return;
    const container = mountRef.current;
    if (!container) return;

    let disposed = false;
    let rafId = 0;

    const w0 = container.clientWidth || 920;
    const h0 = container.clientHeight || 460;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: "high-performance",
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w0, h0);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);

    const onCanvasMouseDown = () => {
      if (screenRef.current !== "playing") return;
      mouseLookRef.current.down = true;
      if (!document.pointerLockElement && !touchUi) {
        renderer.domElement.requestPointerLock?.();
      }
    };
    renderer.domElement.addEventListener("mousedown", onCanvasMouseDown);

    const threeScene = new THREE.Scene();
    let pmremGen: THREE.PMREMGenerator | null = null;
    let envRT: THREE.WebGLRenderTarget | null = null;
    if (!isSoftwareGl) {
      try {
        pmremGen = new THREE.PMREMGenerator(renderer);
        envRT = pmremGen.fromScene(new RoomEnvironment(), 0.04);
        threeScene.environment = envRT.texture;
        threeScene.environmentIntensity = 0.28;
      } catch {
        // safe fallback
      }
    }

    const camera = new THREE.PerspectiveCamera(72, w0 / h0, 0.15, 110);
    camera.rotation.order = "YXZ";

    // Lighting
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.85);
    threeScene.add(hemi);
    const dirLight = new THREE.DirectionalLight(0xf8fafc, 0.9);
    dirLight.position.set(16, 28, 12);
    threeScene.add(dirLight);
    const playerFlashLight = new THREE.PointLight(0x38bdf8, 1.4, 16);
    threeScene.add(playerFlashLight);

    // Shared geometries & disposables tracker
    const sharedWallGeo = new THREE.BoxGeometry(1, 3.4, 1);
    const sharedDoorGeo = new THREE.BoxGeometry(1, 3.2, 0.35);
    const sharedPickupGeo = new THREE.BoxGeometry(0.6, 0.6, 0.6);
    const sharedBarrelGeo = new THREE.CylinderGeometry(0.45, 0.45, 1.2, 10);
    const sharedProjGeo = new THREE.SphereGeometry(0.18, 8, 8);
    const sharedTileGeo = new THREE.PlaneGeometry(1, 1);

    const worldGroup = new THREE.Group();
    threeScene.add(worldGroup);

    const doorMeshes = new Map<string, THREE.Mesh>();
    const enemySprites = new Map<string, THREE.Sprite>();
    const entityMeshes = new Map<string, THREE.Mesh>();
    const projMeshes: THREE.Mesh[] = [];
    const localMaterials: THREE.Material[] = [];

    const projMatPlayer = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    const projMatEnemy = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
    localMaterials.push(projMatPlayer, projMatEnemy);

    for (let i = 0; i < 64; i++) {
      const m = new THREE.Mesh(sharedProjGeo, projMatPlayer);
      m.visible = false;
      threeScene.add(m);
      projMeshes.push(m);
    }

    const buildLevelMeshes = (world: NDWorldState) => {
      while (worldGroup.children.length > 0) {
        worldGroup.remove(worldGroup.children[0]);
      }
      doorMeshes.clear();
      enemySprites.clear();
      entityMeshes.clear();

      const ep =
        NEON_DEPTHS_EPISODES[world.map.episodeIndex - 1] ?? NEON_DEPTHS_EPISODES[0];
      threeScene.background = new THREE.Color(ep.fogColor);
      threeScene.fog = new THREE.Fog(ep.fogColor, 10, 48);

      const cs = world.map.cellSize;
      const rows = world.map.grid.length;
      const cols = world.map.grid[0]?.length ?? 15;
      const totalW = cols * cs;
      const totalD = rows * cs;

      const floorMat = new THREE.MeshStandardMaterial({
        color: ep.floorColor,
        roughness: 0.85,
        metalness: 0.15,
      });
      const ceilMat = new THREE.MeshStandardMaterial({
        color: ep.ceilingColor,
        roughness: 0.9,
      });
      const wallMat = new THREE.MeshStandardMaterial({
        map: getNeonWallTexture(ep.wallColor, ep.accentColor),
        roughness: 0.6,
        metalness: 0.3,
      });
      const toxicMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
      const laserMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
      const teleMat = new THREE.MeshBasicMaterial({ color: 0xa855f7 });
      const exitMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
      localMaterials.push(floorMat, ceilMat, wallMat, toxicMat, laserMat, teleMat, exitMat);

      const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(totalW, totalD), floorMat);
      floorMesh.rotation.x = -Math.PI / 2;
      floorMesh.position.set(totalW / 2, 0, totalD / 2);
      worldGroup.add(floorMesh);

      const ceilMesh = new THREE.Mesh(new THREE.PlaneGeometry(totalW, totalD), ceilMat);
      ceilMesh.rotation.x = Math.PI / 2;
      ceilMesh.position.set(totalW / 2, 3.4, totalD / 2);
      worldGroup.add(ceilMesh);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const ch = world.map.grid[r][c];
          const wx = (c + 0.5) * cs;
          const wz = (r + 0.5) * cs;
          if (ch === "#") {
            const wall = new THREE.Mesh(sharedWallGeo, wallMat);
            wall.scale.set(cs, 1, cs);
            wall.position.set(wx, 1.7, wz);
            worldGroup.add(wall);
          } else if (ch === "R" || ch === "B" || ch === "G") {
            const dCol = ch === "R" ? 0xef4444 : ch === "B" ? 0x3b82f6 : 0xfacc15;
            const dMat = new THREE.MeshStandardMaterial({
              color: dCol,
              emissive: dCol,
              emissiveIntensity: 0.35,
            });
            localMaterials.push(dMat);
            const door = new THREE.Mesh(sharedDoorGeo, dMat);
            door.scale.set(cs, 1, 1);
            door.position.set(wx, 1.6, wz);
            worldGroup.add(door);
            doorMeshes.set(`door_${c}_${r}`, door);
          } else if (ch === "T" || ch === "Z" || ch === "C" || ch === "P" || ch === "E") {
            const mat =
              ch === "T"
                ? toxicMat
                : ch === "P"
                  ? teleMat
                  : ch === "E"
                    ? exitMat
                    : laserMat;
            const pad = new THREE.Mesh(sharedTileGeo, mat);
            pad.rotation.x = -Math.PI / 2;
            pad.scale.set(cs * 0.85, cs * 0.85, 1);
            pad.position.set(wx, 0.04, wz);
            worldGroup.add(pad);
            if (ch === "E") {
              const beacon = new THREE.Mesh(sharedBarrelGeo, exitMat);
              beacon.position.set(wx, 1.4, wz);
              worldGroup.add(beacon);
            }
          }
        }
      }

      // Enemies (billboard pixel sprites)
      for (const en of world.enemies) {
        const spMat = new THREE.SpriteMaterial({
          map: getNeonEnemyTexture(en.kind),
          transparent: true,
        });
        localMaterials.push(spMat);
        const sprite = new THREE.Sprite(spMat);
        const sz = en.isBoss ? 3.2 : 2.1;
        sprite.scale.set(sz, sz, 1);
        sprite.position.set(en.x, sz * 0.5, en.z);
        worldGroup.add(sprite);
        enemySprites.set(en.id, sprite);
      }

      // Pickups & barrels
      for (const ent of world.entities) {
        const isBarrel = ent.kind === "barrel";
        const col =
          ent.kind === "key_red"
            ? 0xef4444
            : ent.kind === "key_blue"
              ? 0x3b82f6
              : ent.kind === "key_gold"
                ? 0xfacc15
                : ent.kind === "medkit"
                  ? 0x22c55e
                  : ent.kind === "armor"
                    ? 0x38bdf8
                    : ent.kind === "barrel"
                      ? 0xdc2626
                      : 0xf97316;
        const mat = new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 0.25,
        });
        localMaterials.push(mat);
        const mesh = new THREE.Mesh(isBarrel ? sharedBarrelGeo : sharedPickupGeo, mat);
        mesh.position.set(ent.x, isBarrel ? 0.6 : 0.75, ent.z);
        worldGroup.add(mesh);
        entityMeshes.set(ent.id, mesh);
      }
    };

    rebuildThreeRef.current = buildLevelMeshes;
    if (worldRef.current) {
      buildLevelMeshes(worldRef.current);
    }

    const resizeObserver = new ResizeObserver(() => {
      if (disposed || !mountRef.current) return;
      const rw = mountRef.current.clientWidth || 920;
      const rh = mountRef.current.clientHeight || 460;
      camera.aspect = rw / rh;
      camera.updateProjectionMatrix();
      renderer.setSize(rw, rh);
    });
    resizeObserver.observe(container);

    let lastTs = performance.now();
    let hudTimer = 0;

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.04, (now - lastTs) / 1000);
      lastTs = now;

      const world = worldRef.current;
      if (world && screenRef.current === "playing") {
        const k = keysRef.current;
        const e = edgeKeysRef.current;
        const gp = navigator.getGamepads?.()[0];
        const tc = touchCtrlRef.current;

        const inp: NDInput = {
          forward:
            (k.has("KeyW") || k.has("ArrowUp") ? 1 : 0) -
            (k.has("KeyS") || k.has("ArrowDown") ? 1 : 0) +
            tc.fwd -
            (gp && Math.abs(gp.axes[1]) > 0.2 ? gp.axes[1] : 0),
          strafe:
            (k.has("KeyD") ? 1 : 0) -
            (k.has("KeyA") ? 1 : 0) +
            tc.strafe +
            (gp && Math.abs(gp.axes[0]) > 0.2 ? gp.axes[0] : 0),
          turn:
            (k.has("ArrowRight") || k.has("KeyE") ? 1 : 0) -
            (k.has("ArrowLeft") || k.has("KeyQ") ? 1 : 0) +
            tc.turn +
            (gp && Math.abs(gp.axes[2]) > 0.25 ? gp.axes[2] * 1.4 : 0),
          lookDeltaYaw: mouseLookRef.current.dx,
          lookDeltaPitch: mouseLookRef.current.dy,
          sprint: k.has("ShiftLeft") || k.has("ShiftRight"),
          crouch: k.has("KeyC") || k.has("ControlLeft"),
          jumpJustPressed: e.has("Space") || Boolean(gp?.buttons[0]?.pressed),
          shootHeld:
            mouseLookRef.current.down ||
            k.has("KeyF") ||
            k.has("Enter") ||
            tc.fire ||
            Boolean(gp?.buttons[7]?.pressed),
          reloadJustPressed: e.has("KeyR"),
          weaponSelect: pendingWeaponRef.current,
        };
        mouseLookRef.current.dx = 0;
        mouseLookRef.current.dy = 0;
        pendingWeaponRef.current = null;
        e.clear();

        stepNDWorld(world, inp, dt);
        if (!progressRef.current.soundMuted) {
          for (const ev of world.events) audioEngine.playPreset(ev as never);
        }
        world.events.length = 0;

        // Sync Three.js objects
        camera.position.set(world.player.x, world.player.y, world.player.z);
        camera.rotation.y = world.player.yaw;
        camera.rotation.x = world.player.pitch;
        playerFlashLight.position.set(world.player.x, world.player.y, world.player.z);

        for (const door of world.doors) {
          const dm = doorMeshes.get(door.id);
          if (dm) dm.visible = !door.opened;
        }
        for (const en of world.enemies) {
          const sp = enemySprites.get(en.id);
          if (sp) {
            sp.visible = en.alive;
            if (en.alive) {
              const sz = en.isBoss ? 3.2 : 2.1;
              sp.position.set(en.x, sz * 0.5, en.z);
            }
          }
        }
        for (const ent of world.entities) {
          const mesh = entityMeshes.get(ent.id);
          if (mesh) {
            mesh.visible = ent.alive;
            if (ent.alive && ent.kind !== "barrel") {
              mesh.rotation.y += dt * 2.2;
            }
          }
        }
        let pmIdx = 0;
        for (const pr of world.projectiles) {
          if (!pr.active || pmIdx >= projMeshes.length) continue;
          const pm = projMeshes[pmIdx++];
          pm.visible = true;
          pm.material = pr.fromPlayer ? projMatPlayer : projMatEnemy;
          pm.position.set(pr.x, pr.y, pr.z);
        }
        for (let i = pmIdx; i < projMeshes.length; i++) {
          projMeshes[i].visible = false;
        }

        // Draw minimap
        const mm = minimapRef.current?.getContext("2d");
        if (mm) {
          const cs = world.map.cellSize;
          const scale = 6;
          mm.fillStyle = "#020617";
          mm.fillRect(0, 0, 96, 72);
          for (let r = 0; r < world.map.grid.length; r++) {
            for (let c = 0; c < world.map.grid[r].length; c++) {
              const ch = world.map.grid[r][c];
              if (ch === "#") {
                mm.fillStyle = "#475569";
                mm.fillRect(c * scale, r * scale, scale, scale);
              } else if (ch === "E") {
                mm.fillStyle = "#22d3ee";
                mm.fillRect(c * scale, r * scale, scale, scale);
              } else if (ch === "R" || ch === "B" || ch === "G") {
                mm.fillStyle = ch === "R" ? "#ef4444" : ch === "B" ? "#3b82f6" : "#facc15";
                mm.fillRect(c * scale, r * scale, scale, scale);
              }
            }
          }
          for (const en of world.enemies) {
            if (!en.alive) continue;
            mm.fillStyle = "#f43f5e";
            mm.fillRect((en.x / cs) * scale - 1.5, (en.z / cs) * scale - 1.5, 3, 3);
          }
          mm.fillStyle = "#4ade80";
          mm.fillRect((world.player.x / cs) * scale - 2, (world.player.z / cs) * scale - 2, 4, 4);
        }

        hudTimer += dt;
        if (hudTimer >= 0.08 || world.status !== "playing") {
          hudTimer = 0;
          setHud({
            hp: Math.round(world.player.hp),
            armor: Math.round(world.player.armor),
            ammo: world.player.ammo,
            weapon: world.player.weapon,
            keys: [...world.player.keys],
            kills: world.kills,
            totalEnemies: world.totalEnemies,
            secrets: world.secretsFound,
            totalSecrets: world.totalSecrets,
            elapsed: world.elapsed,
            recoil: world.player.recoil,
            muzzle: world.player.muzzleTimer > 0,
            hurtFlash: world.player.hurtFlash > 0,
            invuln: world.player.invulnTimer > 0,
            banner: world.bannerText,
            pointerLocked: Boolean(document.pointerLockElement),
          });
        }

        if (world.status === "won") {
          if (document.pointerLockElement) document.exitPointerLock?.();
          audioEngine.stopMusic();
          const updated = recordNeonDepthsClear(
            progressRef.current,
            world.map.id,
            world.map.globalIndex,
            world.kills,
            world.totalEnemies,
            world.secretsFound,
            world.totalSecrets,
            world.elapsed,
          );
          setProgress(updated);
          setWinStats({
            mapName: world.map.name,
            kills: world.kills,
            totalEnemies: world.totalEnemies,
            secrets: world.secretsFound,
            totalSecrets: world.totalSecrets,
            elapsed: world.elapsed,
          });
          setScreen(world.map.globalIndex >= 24 ? "victory" : "win");
        } else if (world.status === "lost") {
          if (document.pointerLockElement) document.exitPointerLock?.();
          audioEngine.stopMusic();
          setScreen("gameover");
        }
      }

      if (!renderer.getContext().isContextLost()) {
        renderer.render(threeScene, camera);
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      renderer.domElement.removeEventListener("mousedown", onCanvasMouseDown);
      sharedWallGeo.dispose();
      sharedDoorGeo.dispose();
      sharedPickupGeo.dispose();
      sharedBarrelGeo.dispose();
      sharedProjGeo.dispose();
      sharedTileGeo.dispose();
      localMaterials.forEach((m) => m.dispose());
      envRT?.dispose();
      pmremGen?.dispose();
      renderer.dispose();
    };
  }, [inViewport, touchUi]);

  // Editor cell painter
  const paintEditorCell = (row: number, col: number) => {
    if (row === 0 || row === editorMap.grid.length - 1 || col === 0 || col === editorMap.grid[0].length - 1) {
      return; // Keep outer perimeter sealed
    }
    if (editorBrush === "ENEMY" || editorBrush === "BARREL" || editorBrush === "MEDKIT") {
      const kind =
        editorBrush === "ENEMY" ? "enemy" : editorBrush === "BARREL" ? "barrel" : "medkit";
      const nextEntities = editorMap.entities.filter((e) => !(e.col === col && e.row === row));
      nextEntities.push({
        id: `ed_${col}_${row}_${Date.now()}`,
        kind,
        enemyKind: kind === "enemy" ? "trooper" : undefined,
        col,
        row,
      });
      setEditorMap({ ...editorMap, entities: nextEntities });
    } else {
      const nextGrid = editorMap.grid.map((line, rIdx) => {
        if (rIdx !== row) return line;
        return line.slice(0, col) + editorBrush + line.slice(col + 1);
      });
      setEditorMap({ ...editorMap, grid: nextGrid });
    }
  };

  const portraitSvg = renderReactivePortraitSvg(hud.hp, hud.invuln, hud.hurtFlash);
  const portraitDataUrl = `data:image/svg+xml;utf8,${encodeURIComponent(portraitSvg)}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/92 p-2 sm:p-4 backdrop-blur-md">
      <div className="relative flex w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-purple-500/35 bg-slate-950 text-slate-100 shadow-2xl max-h-[95vh]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90 px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-purple-500 to-rose-600 font-black text-white">
              ND
            </span>
            <div>
              <div className="text-sm font-black tracking-wide text-purple-300">
                NEON DEPTHS
              </div>
              <div className="text-[11px] text-slate-400">
                4 Episodes • 24 Bunker Maps • 6 Weapons • Built-In Map Editor
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const nextMuted = !progress.soundMuted;
                setProgress(setNeonDepthsSettings(progress, { soundMuted: nextMuted }));
                audioEngine.setMuted(nextMuted);
                if (nextMuted) audioEngine.stopMusic();
              }}
              className="rounded-lg border border-slate-700 bg-slate-800 p-1.5"
              title="Toggle Sound"
            >
              {progress.soundMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.stopMusic();
                onEditCopy();
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 text-xs font-bold text-cyan-200"
            >
              <Wrench className="h-3.5 w-3.5" /> Edit in SparkForge
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.stopMusic();
                onClose();
              }}
              className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 hover:bg-rose-600/30"
              aria-label="Close Neon Depths"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4">
          {screen === "title" && (
            <div className="mx-auto max-w-4xl space-y-5 py-4">
              <div className="rounded-2xl border border-purple-500/30 bg-gradient-to-br from-slate-900 via-purple-950/40 to-slate-950 p-6">
                <div className="text-xs font-black uppercase tracking-widest text-purple-400">
                  Retro 3D Sci-Fi Bunker FPS
                </div>
                <h2 className="mt-1 text-3xl font-black text-white">NEON DEPTHS</h2>
                <p className="mt-2 max-w-2xl text-sm text-slate-300">
                  Infiltrate 4 subterranean sci-fi episodes across 24 bunker complexes, toxic
                  sewers, alien hives, and orbital reactors. Hunt keycards, unleash 6 weapons,
                  find secret caches, and build your own sectors in the in-game Map Editor.
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-slate-400">Difficulty:</span>
                  {(["easy", "normal", "hard"] as NeonDepthsDifficulty[]).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() =>
                        setProgress(setNeonDepthsSettings(progress, { difficulty: d }))
                      }
                      className={`rounded-lg px-3 py-1 text-xs font-bold uppercase ${
                        progress.difficulty === d
                          ? "bg-purple-500 text-white"
                          : "bg-slate-800 text-slate-300"
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => startMap(getNeonDepthsMap(progress.unlockedMap))}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-500 to-rose-500 px-5 py-2.5 text-sm font-black text-white shadow-lg"
                  >
                    <Play className="h-4 w-4" />
                    {progress.unlockedMap > 1
                      ? `Continue Map ${progress.unlockedMap}`
                      : "Enter Bunker E1M1"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen("maps")}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-bold"
                  >
                    <Compass className="h-4 w-4 text-purple-400" /> Episodes (24 Maps)
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen("editor")}
                    className="inline-flex items-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-4 py-2.5 text-sm font-bold text-cyan-200"
                  >
                    <Edit3 className="h-4 w-4" /> Bunker Map Editor
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen("achievements")}
                    className="inline-flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/15 px-4 py-2.5 text-sm font-bold text-amber-200"
                  >
                    <Trophy className="h-4 w-4" /> Honors ({progress.achievements.length}/
                    {NEON_DEPTHS_ACHIEVEMENTS.length})
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 text-xs text-slate-300">
                <div className="font-black text-purple-300 mb-1">FPS CONTROLS</div>
                <div>
                  Move: WASD • Look: Click 3D View for Mouse Look (or Arrow Left/Right & Q/E to
                  turn) • Fire: Left Click or F • Jump: Space • Sprint: Shift • Crouch: C •
                  Weapons 1–6 • Reload: R
                </div>
              </div>
            </div>
          )}

          {screen === "maps" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-black text-white">4 Episodes — 24 Bunker Maps</h3>
                <button
                  type="button"
                  onClick={() => setScreen("title")}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold"
                >
                  Back
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {NEON_DEPTHS_EPISODES.map((ep) => (
                  <button
                    key={ep.id}
                    type="button"
                    onClick={() => setSelectedEp(ep.episodeIndex)}
                    className={`rounded-xl border p-2.5 text-left ${
                      selectedEp === ep.episodeIndex
                        ? "border-purple-400 bg-purple-500/20"
                        : "border-slate-800 bg-slate-900"
                    }`}
                  >
                    <div className="text-[10px] font-black text-purple-400">
                      EPISODE {ep.episodeIndex}
                    </div>
                    <div className="text-xs font-bold text-white">{ep.name}</div>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {NEON_DEPTHS_MAPS.filter((m) => m.episodeIndex === selectedEp).map((m) => {
                  const unlocked = m.globalIndex <= progress.unlockedMap;
                  const st = progress.statsByMap[m.id];
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col justify-between rounded-xl border p-4 ${
                        unlocked ? "border-slate-700 bg-slate-900" : "border-slate-800/70 bg-slate-900/40 opacity-65"
                      }`}
                    >
                      <div>
                        <div className="flex justify-between text-xs">
                          <span className="font-black text-purple-400">
                            E{m.episodeIndex}M{m.mapInEpisode}
                          </span>
                          {m.isBoss && (
                            <span className="rounded bg-rose-600/30 px-1.5 py-0.5 text-[10px] font-black text-rose-300">
                              BOSS
                            </span>
                          )}
                        </div>
                        <div className="mt-1 text-sm font-black text-white">{m.name}</div>
                        {st && (
                          <div className="mt-2 text-[11px] text-slate-400">
                            Kills {st.killsPct}% • Secrets {st.secretsPct}% • {st.bestTimeSec.toFixed(1)}s
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={!unlocked}
                        onClick={() => startMap(m)}
                        className="mt-3 inline-flex w-full items-center justify-center gap-1 rounded-lg bg-purple-500 py-1.5 text-xs font-black text-white disabled:bg-slate-800 disabled:text-slate-500"
                      >
                        {unlocked ? (
                          <>
                            <Play className="h-3.5 w-3.5" /> Enter Sector
                          </>
                        ) : (
                          <>
                            <Lock className="h-3.5 w-3.5" /> Locked
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>

              {progress.customMaps.length > 0 && (
                <div className="space-y-2 pt-2">
                  <div className="text-xs font-black uppercase text-cyan-300">
                    Your Custom Bunker Maps
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {progress.customMaps.map((cm) => (
                      <div
                        key={cm.id}
                        className="flex items-center justify-between rounded-xl border border-cyan-500/30 bg-slate-900 p-3"
                      >
                        <span className="text-xs font-bold text-white">{cm.name}</span>
                        <button
                          type="button"
                          onClick={() => startMap(cm)}
                          className="rounded-lg bg-cyan-400 px-2.5 py-1 text-xs font-black text-slate-950"
                        >
                          Play
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {screen === "editor" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-lg font-black text-white">Bunker Map Editor</h3>
                  <div className="text-xs text-slate-400">
                    Click grid cells to paint architecture, doors, hazards, enemies & pickups.
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const next = saveCustomNeonDepthsMap(progress, editorMap);
                      setProgress(next);
                      setEditorStatus("Saved custom map!");
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-black text-slate-950"
                  >
                    <Save className="h-3.5 w-3.5" /> Save Map
                  </button>
                  <button
                    type="button"
                    onClick={() => startMap(editorMap)}
                    className="inline-flex items-center gap-1 rounded-lg bg-purple-500 px-3 py-1.5 text-xs font-black text-white"
                  >
                    <Play className="h-3.5 w-3.5" /> Test Play 3D
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen("title")}
                    className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold"
                  >
                    Back
                  </button>
                </div>
              </div>

              {editorStatus && (
                <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-200">
                  {editorStatus}
                </div>
              )}

              <div className="flex flex-wrap gap-1.5">
                {EDITOR_PALETTE.map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => setEditorBrush(item.code)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold ${
                      editorBrush === item.code
                        ? "border-white bg-slate-800 text-white"
                        : "border-slate-800 bg-slate-900 text-slate-300"
                    }`}
                  >
                    <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: item.color }} />
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900 p-3">
                <div className="inline-grid gap-0.5" style={{ gridTemplateColumns: `repeat(${editorMap.grid[0].length}, 28px)` }}>
                  {editorMap.grid.map((rowStr, rIdx) =>
                    rowStr.split("").map((ch, cIdx) => {
                      const ent = editorMap.entities.find(
                        (e) => e.col === cIdx && e.row === rIdx,
                      );
                      const bg =
                        ch === "#"
                          ? "#475569"
                          : ch === "S"
                            ? "#38bdf8"
                            : ch === "E"
                              ? "#22d3ee"
                              : ch === "R"
                                ? "#ef4444"
                                : ch === "B"
                                  ? "#3b82f6"
                                  : ch === "G"
                                    ? "#facc15"
                                    : ch === "T"
                                      ? "#22c55e"
                                      : ch === "Z"
                                        ? "#f43f5e"
                                        : ch === "P"
                                          ? "#a855f7"
                                          : "#0f172a";
                      return (
                        <button
                          key={`${rIdx}_${cIdx}`}
                          type="button"
                          onClick={() => paintEditorCell(rIdx, cIdx)}
                          className="flex h-7 w-7 items-center justify-center rounded-sm border border-slate-800 text-[10px] font-black text-white hover:border-white"
                          style={{ backgroundColor: bg }}
                        >
                          {ent
                            ? ent.kind === "enemy"
                              ? "M"
                              : ent.kind === "barrel"
                                ? "K"
                                : "+"
                            : ch === "."
                              ? ""
                              : ch}
                        </button>
                      );
                    }),
                  )}
                </div>
              </div>
            </div>
          )}

          {screen === "achievements" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-black text-white">Bunker Combat Honors</h3>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setProgress(resetNeonDepthsProgress())}
                    className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-200"
                  >
                    Reset Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen("title")}
                    className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold"
                  >
                    Back
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {NEON_DEPTHS_ACHIEVEMENTS.map((ac) => {
                  const unlocked = progress.achievements.includes(ac.id);
                  return (
                    <div
                      key={ac.id}
                      className={`flex items-center gap-3 rounded-xl border p-3.5 ${
                        unlocked ? "border-amber-500/40 bg-amber-500/10" : "border-slate-800 bg-slate-900/50 opacity-60"
                      }`}
                    >
                      <Award className={`h-6 w-6 ${unlocked ? "text-amber-400" : "text-slate-600"}`} />
                      <div>
                        <div className="text-sm font-black text-white">{ac.title}</div>
                        <div className="text-xs text-slate-400">{ac.description}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {inViewport && (
            <div className="space-y-2">
              {/* Top Quick Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="font-black text-purple-300">{activeMap.name}</div>
                <div className="flex items-center gap-2">
                  <span className="text-slate-400">
                    {hud.pointerLocked
                      ? "Mouse Locked (Esc to pause)"
                      : "Click 3D viewport to look & fire (or Q/E + F)"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setTouchUi((v) => !v)}
                    className="rounded border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] font-bold"
                  >
                    <Gamepad2 className="inline h-3.5 w-3.5 mr-1" /> Touch
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen(screen === "paused" ? "playing" : "paused")}
                    className="rounded border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-bold"
                  >
                    <Pause className="inline h-3.5 w-3.5 mr-1" />
                    {screen === "paused" ? "Resume" : "Pause"}
                  </button>
                </div>
              </div>

              {/* 3D Viewport */}
              <div className="relative h-[440px] w-full overflow-hidden rounded-xl border border-slate-800 bg-black">
                <div ref={mountRef} className="h-full w-full" />

                {/* Unobstructed Center Crosshair */}
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="relative h-5 w-5">
                    <div className="absolute top-1/2 left-0 right-0 h-0.5 -translate-y-1/2 bg-cyan-400/80" />
                    <div className="absolute left-1/2 top-0 bottom-0 w-0.5 -translate-x-1/2 bg-cyan-400/80" />
                  </div>
                </div>

                {/* First-Person Weapon Viewmodel Overlay (bottom-right, clear of crosshair) */}
                <div
                  className="pointer-events-none absolute right-8 bottom-0 transition-transform duration-75"
                  style={{
                    transform: `translateY(${hud.recoil * 14}px)`,
                  }}
                >
                  <div className="relative h-24 w-28 rounded-t-xl border-2 border-slate-600 bg-slate-800 shadow-xl">
                    <div
                      className="mx-auto mt-2 h-8 w-10 rounded"
                      style={{ backgroundColor: NEON_DEPTHS_WEAPONS[hud.weapon].color }}
                    />
                    {hud.muzzle && (
                      <div className="absolute -top-6 left-1/2 h-8 w-8 -translate-x-1/2 rounded-full bg-amber-300/90 blur-[2px]" />
                    )}
                  </div>
                </div>

                {/* Minimap top-right */}
                <canvas
                  ref={minimapRef}
                  width={96}
                  height={72}
                  className="pointer-events-none absolute top-3 right-3 rounded-lg border border-cyan-500/40 bg-slate-950/90"
                />

                {hud.banner && (
                  <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-lg border border-purple-400/50 bg-slate-950/85 px-3 py-1.5 text-xs font-black text-purple-200">
                    {hud.banner}
                  </div>
                )}

                {hud.hurtFlash && (
                  <div className="pointer-events-none absolute inset-0 border-4 border-rose-500/70 bg-rose-600/15" />
                )}

                {contextLost && (
                  <div className="absolute inset-0 flex items-center justify-center bg-slate-950/90 text-xs font-bold text-rose-300">
                    WebGL context paused — close and reopen Neon Depths to restore 3D graphics.
                  </div>
                )}

                {screen === "paused" && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950/80 backdrop-blur-sm">
                    <div className="text-2xl font-black text-white">SECTOR PAUSED</div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setScreen("playing")}
                        className="rounded-xl bg-purple-500 px-4 py-2 text-xs font-black text-white"
                      >
                        Resume
                      </button>
                      <button
                        type="button"
                        onClick={() => startMap(activeMap)}
                        className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-bold"
                      >
                        Restart Sector
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          audioEngine.stopMusic();
                          setScreen("maps");
                        }}
                        className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-bold"
                      >
                        Episode Map
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Retro Doom-Style Bottom HUD Bar */}
              <div className="grid grid-cols-2 items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 sm:grid-cols-6">
                <div className="text-center">
                  <div className="text-[10px] font-black text-slate-400">AMMO</div>
                  <div className="text-xl font-black text-amber-300">
                    {NEON_DEPTHS_WEAPONS[hud.weapon].ammoCost === 0 ? "INF" : hud.ammo}
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-[10px] font-black text-slate-400">HEALTH</div>
                  <div className="text-xl font-black text-rose-400">{hud.hp}%</div>
                </div>
                <div className="flex items-center justify-center">
                  <img
                    src={portraitDataUrl}
                    alt="Marine Status"
                    className="h-12 w-12 rounded-lg border border-slate-700"
                  />
                </div>
                <div className="text-center">
                  <div className="text-[10px] font-black text-slate-400 flex items-center justify-center gap-1">
                    <Shield className="h-3 w-3 text-cyan-400" /> ARMOR
                  </div>
                  <div className="text-xl font-black text-cyan-300">{hud.armor}%</div>
                </div>
                <div className="text-center">
                  <div className="text-[10px] font-black text-slate-400 flex items-center justify-center gap-1">
                    <KeyRound className="h-3 w-3 text-amber-300" /> KEYS
                  </div>
                  <div className="mt-1 flex justify-center gap-1.5">
                    {(["red", "blue", "gold"] as NeonDepthsKeyColor[]).map((kc) => (
                      <span
                        key={kc}
                        className={`h-4 w-4 rounded border ${
                          hud.keys.includes(kc) ? "opacity-100 border-white" : "opacity-25 border-slate-600"
                        }`}
                        style={{
                          backgroundColor:
                            kc === "red" ? "#ef4444" : kc === "blue" ? "#3b82f6" : "#facc15",
                        }}
                      />
                    ))}
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-[10px] font-black text-slate-400">KILLS / SECRETS</div>
                  <div className="text-xs font-black text-emerald-300">
                    {hud.kills}/{hud.totalEnemies} • {hud.secrets}/{hud.totalSecrets}
                  </div>
                </div>
              </div>

              {/* Weapon Bar 1-6 */}
              <div className="flex flex-wrap justify-center gap-1.5">
                {(Object.values(NEON_DEPTHS_WEAPONS)).map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => {
                      pendingWeaponRef.current = w.id;
                    }}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-black ${
                      hud.weapon === w.id
                        ? "border-purple-400 bg-purple-500/30 text-white"
                        : "border-slate-800 bg-slate-900 text-slate-400"
                    }`}
                  >
                    [{w.slot}] {w.label}
                  </button>
                ))}
              </div>

              {touchUi && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900 p-2">
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onPointerDown={() => { touchCtrlRef.current.fwd = 1; }}
                      onPointerUp={() => { touchCtrlRef.current.fwd = 0; }}
                      className="rounded-lg bg-slate-800 px-3 py-2 text-xs font-black"
                    >
                      FWD
                    </button>
                    <button
                      type="button"
                      onPointerDown={() => { touchCtrlRef.current.fwd = -1; }}
                      onPointerUp={() => { touchCtrlRef.current.fwd = 0; }}
                      className="rounded-lg bg-slate-800 px-3 py-2 text-xs font-black"
                    >
                      BACK
                    </button>
                    <button
                      type="button"
                      onPointerDown={() => { touchCtrlRef.current.turn = -1; }}
                      onPointerUp={() => { touchCtrlRef.current.turn = 0; }}
                      className="rounded-lg bg-slate-800 px-3 py-2 text-xs font-black"
                    >
                      TURN L
                    </button>
                    <button
                      type="button"
                      onPointerDown={() => { touchCtrlRef.current.turn = 1; }}
                      onPointerUp={() => { touchCtrlRef.current.turn = 0; }}
                      className="rounded-lg bg-slate-800 px-3 py-2 text-xs font-black"
                    >
                      TURN R
                    </button>
                  </div>
                  <button
                    type="button"
                    onPointerDown={() => { touchCtrlRef.current.fire = true; }}
                    onPointerUp={() => { touchCtrlRef.current.fire = false; }}
                    onPointerLeave={() => { touchCtrlRef.current.fire = false; }}
                    className="rounded-lg bg-rose-600 px-5 py-2 text-xs font-black text-white"
                  >
                    FIRE
                  </button>
                </div>
              )}
            </div>
          )}

          {screen === "win" && winStats && (
            <div className="mx-auto max-w-lg rounded-2xl border border-emerald-500/40 bg-slate-900 p-6 text-center">
              <div className="text-xs font-black uppercase text-emerald-400">SECTOR CLEARED</div>
              <h3 className="mt-1 text-2xl font-black text-white">{winStats.mapName}</h3>
              <div className="mt-4 grid grid-cols-3 gap-2 text-xs text-slate-300">
                <div className="rounded-lg bg-slate-950 p-2">
                  Kills: {winStats.kills}/{winStats.totalEnemies}
                </div>
                <div className="rounded-lg bg-slate-950 p-2">
                  Secrets: {winStats.secrets}/{winStats.totalSecrets}
                </div>
                <div className="rounded-lg bg-slate-950 p-2">
                  Time: {winStats.elapsed.toFixed(1)}s
                </div>
              </div>
              <div className="mt-5 flex justify-center gap-2">
                <button
                  type="button"
                  onClick={() => startMap(getNeonDepthsMap(Math.min(24, activeMap.globalIndex + 1)))}
                  className="rounded-xl bg-purple-500 px-5 py-2 text-xs font-black text-white"
                >
                  Next Sector
                </button>
                <button
                  type="button"
                  onClick={() => setScreen("maps")}
                  className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-bold"
                >
                  Episode Map
                </button>
              </div>
            </div>
          )}

          {screen === "gameover" && (
            <div className="mx-auto max-w-md rounded-2xl border border-rose-500/40 bg-slate-900 p-6 text-center">
              <div className="text-2xl font-black text-rose-400">MARINE FLATLINED</div>
              <p className="mt-2 text-xs text-slate-300">
                Respawn at sector entry and clear the hostile ambush.
              </p>
              <div className="mt-5 flex justify-center gap-2">
                <button
                  type="button"
                  onClick={() => startMap(activeMap)}
                  className="inline-flex items-center gap-1 rounded-xl bg-purple-500 px-4 py-2 text-xs font-black text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Retry Sector
                </button>
                <button
                  type="button"
                  onClick={() => setScreen("maps")}
                  className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-bold"
                >
                  Episode Map
                </button>
              </div>
            </div>
          )}

          {screen === "victory" && (
            <div className="mx-auto max-w-xl rounded-2xl border border-amber-400/50 bg-gradient-to-b from-slate-900 to-purple-950/40 p-6 text-center">
              <Trophy className="mx-auto h-12 w-12 text-amber-400" />
              <h3 className="mt-2 text-2xl font-black text-white">NEON OVERMIND DESTROYED!</h3>
              <p className="mt-2 text-sm text-slate-300">
                You fought through all 4 subterranean episodes and liberated the Orbital Core.
              </p>
              <div className="mt-5 flex justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setScreen("maps")}
                  className="rounded-xl bg-purple-500 px-4 py-2 text-xs font-black text-white"
                >
                  Replay Any Sector
                </button>
                <button
                  type="button"
                  onClick={() => setScreen("editor")}
                  className="rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-4 py-2 text-xs font-bold text-cyan-200"
                >
                  Build Custom Map
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
