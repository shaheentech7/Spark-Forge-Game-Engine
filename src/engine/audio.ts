import { CustomSoundConfig, MusicLoopId, SoundPresetId } from "../types/game";

export const DEFAULT_SOUND_PRESETS: Record<Exclude<SoundPresetId, "none">, CustomSoundConfig> = {
  jump: {
    id: "jump",
    label: "Jump",
    wave: "sine",
    startFreq: 240,
    endFreq: 560,
    duration: 0.16,
    volume: 0.22,
  },
  coin: {
    id: "coin",
    label: "Coin",
    wave: "triangle",
    startFreq: 660,
    endFreq: 1120,
    duration: 0.18,
    volume: 0.22,
  },
  hit: {
    id: "hit",
    label: "Hit",
    wave: "sawtooth",
    startFreq: 190,
    endFreq: 75,
    duration: 0.18,
    volume: 0.24,
  },
  win: {
    id: "win",
    label: "Win",
    wave: "triangle",
    startFreq: 440,
    endFreq: 880,
    duration: 0.45,
    volume: 0.24,
  },
  lose: {
    id: "lose",
    label: "Lose",
    wave: "sawtooth",
    startFreq: 320,
    endFreq: 110,
    duration: 0.42,
    volume: 0.22,
  },
  shoot: {
    id: "shoot",
    label: "Shoot",
    wave: "square",
    startFreq: 520,
    endFreq: 180,
    duration: 0.11,
    volume: 0.16,
  },
  pistol: {
    id: "pistol",
    label: "Pistol Shot",
    wave: "square",
    startFreq: 680,
    endFreq: 160,
    duration: 0.09,
    volume: 0.18,
  },
  rifle: {
    id: "rifle",
    label: "Assault Rifle",
    wave: "sawtooth",
    startFreq: 520,
    endFreq: 130,
    duration: 0.08,
    volume: 0.16,
  },
  shotgun: {
    id: "shotgun",
    label: "Shotgun Blast",
    wave: "sawtooth",
    startFreq: 280,
    endFreq: 55,
    duration: 0.19,
    volume: 0.24,
  },
  rocket: {
    id: "rocket",
    label: "Rocket Launch",
    wave: "sawtooth",
    startFreq: 210,
    endFreq: 95,
    duration: 0.24,
    volume: 0.22,
  },
  laser: {
    id: "laser",
    label: "Plasma Laser",
    wave: "sine",
    startFreq: 1180,
    endFreq: 240,
    duration: 0.14,
    volume: 0.17,
  },
  flamer: {
    id: "flamer",
    label: "Flamethrower",
    wave: "sawtooth",
    startFreq: 150,
    endFreq: 85,
    duration: 0.14,
    volume: 0.15,
  },
  explosion: {
    id: "explosion",
    label: "Explosion Boom",
    wave: "sawtooth",
    startFreq: 140,
    endFreq: 38,
    duration: 0.34,
    volume: 0.28,
  },
  reload: {
    id: "reload",
    label: "Weapon Reload",
    wave: "triangle",
    startFreq: 420,
    endFreq: 780,
    duration: 0.12,
    volume: 0.16,
  },
  pickup: {
    id: "pickup",
    label: "Ammo / Crate Pickup",
    wave: "triangle",
    startFreq: 520,
    endFreq: 940,
    duration: 0.14,
    volume: 0.2,
  },
  powerup: {
    id: "powerup",
    label: "Power-Up Surge",
    wave: "square",
    startFreq: 440,
    endFreq: 1320,
    duration: 0.28,
    volume: 0.2,
  },
  boss_roar: {
    id: "boss_roar",
    label: "Boss Mech Roar",
    wave: "sawtooth",
    startFreq: 165,
    endFreq: 52,
    duration: 0.52,
    volume: 0.26,
  },
  shield: {
    id: "shield",
    label: "Energy Shield",
    wave: "sine",
    startFreq: 380,
    endFreq: 860,
    duration: 0.22,
    volume: 0.18,
  },
  dash: {
    id: "dash",
    label: "Dodge Roll / Dash",
    wave: "triangle",
    startFreq: 320,
    endFreq: 680,
    duration: 0.11,
    volume: 0.16,
  },
  melee: {
    id: "melee",
    label: "Knife Slash",
    wave: "triangle",
    startFreq: 740,
    endFreq: 210,
    duration: 0.09,
    volume: 0.18,
  },
  keycard: {
    id: "keycard",
    label: "Keycard Chime",
    wave: "sine",
    startFreq: 784,
    endFreq: 1568,
    duration: 0.22,
    volume: 0.2,
  },
  door_open: {
    id: "door_open",
    label: "Blast Door Open",
    wave: "sawtooth",
    startFreq: 130,
    endFreq: 220,
    duration: 0.25,
    volume: 0.18,
  },
};

export interface MusicLoopPattern {
  id: Exclude<MusicLoopId, "none">;
  label: string;
  intervalMs: number;
  leadWave: OscillatorType;
  bassWave: OscillatorType;
  leadVolume: number;
  bassVolume: number;
  noteLengthSec: number;
  leadNotes: number[];
  bassNotes: number[];
}

export const MUSIC_LOOP_PATTERNS: Record<Exclude<MusicLoopId, "none">, MusicLoopPattern> = {
  forest_adventure: {
    id: "forest_adventure",
    label: "Forest Adventure Loop",
    intervalMs: 360,
    leadWave: "triangle",
    bassWave: "sine",
    leadVolume: 0.05,
    bassVolume: 0.04,
    noteLengthSec: 0.3,
    leadNotes: [329.63, 392.0, 440.0, 523.25, 440.0, 392.0, 329.63, 293.66],
    bassNotes: [164.81, 0, 196.0, 0, 146.83, 0, 130.81, 0],
  },
  cyber_arcade: {
    id: "cyber_arcade",
    label: "Cyber Arcade Loop",
    intervalMs: 185,
    leadWave: "square",
    bassWave: "sawtooth",
    leadVolume: 0.036,
    bassVolume: 0.03,
    noteLengthSec: 0.15,
    leadNotes: [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.0, 698.46],
    bassNotes: [130.81, 130.81, 164.81, 164.81, 146.83, 146.83, 196.0, 174.61],
  },
  boss_battle: {
    id: "boss_battle",
    label: "Boss Battle Loop",
    intervalMs: 195,
    leadWave: "sawtooth",
    bassWave: "square",
    leadVolume: 0.04,
    bassVolume: 0.038,
    noteLengthSec: 0.16,
    leadNotes: [220.0, 261.63, 311.13, 329.63, 293.66, 261.63, 246.94, 196.0],
    bassNotes: [110.0, 110.0, 130.81, 110.0, 146.83, 130.81, 123.47, 98.0],
  },
  space_ambient: {
    id: "space_ambient",
    label: "Space Ambient Loop",
    intervalMs: 560,
    leadWave: "sine",
    bassWave: "triangle",
    leadVolume: 0.048,
    bassVolume: 0.034,
    noteLengthSec: 0.5,
    leadNotes: [392.0, 493.88, 587.33, 739.99, 587.33, 493.88, 440.0, 329.63],
    bassNotes: [130.81, 0, 146.83, 0, 164.81, 0, 110.0, 0],
  },
  happy_quest: {
    id: "happy_quest",
    label: "Happy Quest Loop",
    intervalMs: 280,
    leadWave: "triangle",
    bassWave: "triangle",
    leadVolume: 0.052,
    bassVolume: 0.036,
    noteLengthSec: 0.24,
    leadNotes: [261.63, 329.63, 392.0, 523.25, 392.0, 440.0, 392.0, 349.23],
    bassNotes: [130.81, 196.0, 164.81, 196.0, 174.61, 130.81, 146.83, 196.0],
  },
  action_assault: {
    id: "action_assault",
    label: "Action Assault Loop",
    intervalMs: 145,
    leadWave: "square",
    bassWave: "sawtooth",
    leadVolume: 0.036,
    bassVolume: 0.034,
    noteLengthSec: 0.12,
    leadNotes: [329.63, 392.0, 440.0, 493.88, 523.25, 493.88, 440.0, 392.0, 329.63, 293.66, 329.63, 440.0],
    bassNotes: [82.41, 82.41, 164.81, 82.41, 98.0, 98.0, 110.0, 98.0, 82.41, 82.41, 123.47, 110.0],
  },
  jungle_ops: {
    id: "jungle_ops",
    label: "Jungle Ops Loop",
    intervalMs: 155,
    leadWave: "sawtooth",
    bassWave: "square",
    leadVolume: 0.034,
    bassVolume: 0.032,
    noteLengthSec: 0.13,
    leadNotes: [293.66, 349.23, 440.0, 392.0, 349.23, 329.63, 293.66, 440.0, 523.25, 493.88, 440.0, 392.0],
    bassNotes: [73.42, 146.83, 73.42, 110.0, 87.31, 174.61, 82.41, 164.81, 73.42, 146.83, 98.0, 110.0],
  },
  steel_carrier: {
    id: "steel_carrier",
    label: "Steel Carrier Loop",
    intervalMs: 140,
    leadWave: "square",
    bassWave: "triangle",
    leadVolume: 0.038,
    bassVolume: 0.036,
    noteLengthSec: 0.11,
    leadNotes: [440.0, 523.25, 659.25, 587.33, 523.25, 493.88, 440.0, 392.0, 440.0, 659.25, 783.99, 659.25],
    bassNotes: [110.0, 110.0, 130.81, 110.0, 146.83, 146.83, 164.81, 146.83, 110.0, 110.0, 196.0, 164.81],
  },
  volcano_siege: {
    id: "volcano_siege",
    label: "Volcano Siege Loop",
    intervalMs: 150,
    leadWave: "sawtooth",
    bassWave: "sawtooth",
    leadVolume: 0.035,
    bassVolume: 0.032,
    noteLengthSec: 0.125,
    leadNotes: [246.94, 293.66, 369.99, 329.63, 293.66, 261.63, 246.94, 220.0, 246.94, 329.63, 392.0, 369.99],
    bassNotes: [61.74, 123.47, 61.74, 123.47, 73.42, 146.83, 65.41, 130.81, 61.74, 123.47, 82.41, 73.42],
  },
  desert_convoy: {
    id: "desert_convoy",
    label: "Desert Convoy Loop",
    intervalMs: 160,
    leadWave: "triangle",
    bassWave: "square",
    leadVolume: 0.045,
    bassVolume: 0.028,
    noteLengthSec: 0.135,
    leadNotes: [349.23, 440.0, 466.16, 554.37, 466.16, 440.0, 349.23, 329.63, 349.23, 554.37, 523.25, 440.0],
    bassNotes: [87.31, 87.31, 130.81, 87.31, 116.54, 116.54, 138.59, 130.81, 87.31, 87.31, 110.0, 98.0],
  },
  orbit_overdrive: {
    id: "orbit_overdrive",
    label: "Orbit Overdrive Loop",
    intervalMs: 132,
    leadWave: "square",
    bassWave: "sawtooth",
    leadVolume: 0.034,
    bassVolume: 0.03,
    noteLengthSec: 0.11,
    leadNotes: [523.25, 659.25, 783.99, 1046.5, 783.99, 659.25, 587.33, 698.46, 880.0, 783.99, 659.25, 587.33],
    bassNotes: [130.81, 261.63, 130.81, 261.63, 146.83, 293.66, 164.81, 329.63, 196.0, 174.61, 164.81, 146.83],
  },
  bunker_pulse: {
    id: "bunker_pulse",
    label: "Bunker Pulse Loop",
    intervalMs: 165,
    leadWave: "sawtooth",
    bassWave: "square",
    leadVolume: 0.032,
    bassVolume: 0.034,
    noteLengthSec: 0.14,
    leadNotes: [220.0, 0, 261.63, 246.94, 220.0, 0, 329.63, 293.66, 220.0, 261.63, 293.66, 196.0],
    bassNotes: [55.0, 110.0, 55.0, 110.0, 65.41, 130.81, 61.74, 123.47, 55.0, 110.0, 73.42, 65.41],
  },
  boss_overload: {
    id: "boss_overload",
    label: "Boss Overload Loop",
    intervalMs: 125,
    leadWave: "sawtooth",
    bassWave: "square",
    leadVolume: 0.038,
    bassVolume: 0.038,
    noteLengthSec: 0.1,
    leadNotes: [293.66, 349.23, 415.3, 440.0, 523.25, 493.88, 415.3, 349.23, 329.63, 392.0, 466.16, 440.0],
    bassNotes: [73.42, 73.42, 146.83, 73.42, 103.83, 103.83, 110.0, 98.0, 82.41, 82.41, 116.54, 110.0],
  },
  aether_highlands: {
    id: "aether_highlands",
    label: "Sunlit Highlands Theme",
    intervalMs: 320,
    leadWave: "triangle",
    bassWave: "sine",
    leadVolume: 0.05,
    bassVolume: 0.038,
    noteLengthSec: 0.28,
    leadNotes: [392.0, 440.0, 493.88, 587.33, 659.25, 587.33, 493.88, 440.0],
    bassNotes: [196.0, 0, 146.83, 0, 164.81, 0, 146.83, 0],
  },
  aether_forest: {
    id: "aether_forest",
    label: "Whispering Forest Theme",
    intervalMs: 380,
    leadWave: "sine",
    bassWave: "triangle",
    leadVolume: 0.048,
    bassVolume: 0.034,
    noteLengthSec: 0.34,
    leadNotes: [329.63, 392.0, 493.88, 523.25, 493.88, 392.0, 349.23, 329.63],
    bassNotes: [164.81, 0, 130.81, 0, 146.83, 0, 110.0, 0],
  },
  aether_desert: {
    id: "aether_desert",
    label: "Sandstorm Temples Theme",
    intervalMs: 260,
    leadWave: "triangle",
    bassWave: "sawtooth",
    leadVolume: 0.044,
    bassVolume: 0.026,
    noteLengthSec: 0.22,
    leadNotes: [293.66, 311.13, 392.0, 440.0, 466.16, 440.0, 392.0, 311.13],
    bassNotes: [146.83, 146.83, 110.0, 146.83, 116.54, 146.83, 130.81, 110.0],
  },
  aether_frost: {
    id: "aether_frost",
    label: "Frostbound Citadel Theme",
    intervalMs: 420,
    leadWave: "sine",
    bassWave: "sine",
    leadVolume: 0.046,
    bassVolume: 0.032,
    noteLengthSec: 0.38,
    leadNotes: [523.25, 659.25, 783.99, 659.25, 587.33, 523.25, 493.88, 440.0],
    bassNotes: [130.81, 0, 196.0, 0, 146.83, 0, 164.81, 0],
  },
  aether_ember: {
    id: "aether_ember",
    label: "Ember Core Theme",
    intervalMs: 185,
    leadWave: "sawtooth",
    bassWave: "square",
    leadVolume: 0.036,
    bassVolume: 0.034,
    noteLengthSec: 0.15,
    leadNotes: [220.0, 261.63, 329.63, 349.23, 392.0, 349.23, 329.63, 246.94],
    bassNotes: [110.0, 110.0, 130.81, 110.0, 98.0, 110.0, 123.47, 82.41],
  },
  ambient_wind: {
    id: "ambient_wind",
    label: "Mountain Breeze Ambient",
    intervalMs: 640,
    leadWave: "sine",
    bassWave: "sine",
    leadVolume: 0.032,
    bassVolume: 0.025,
    noteLengthSec: 0.58,
    leadNotes: [293.66, 329.63, 440.0, 392.0, 329.63, 293.66],
    bassNotes: [146.83, 0, 110.0, 0, 130.81, 0],
  },
  ambient_ocean: {
    id: "ambient_ocean",
    label: "Ocean Waves Ambient",
    intervalMs: 600,
    leadWave: "sine",
    bassWave: "triangle",
    leadVolume: 0.036,
    bassVolume: 0.028,
    noteLengthSec: 0.54,
    leadNotes: [261.63, 329.63, 392.0, 493.88, 392.0, 329.63],
    bassNotes: [130.81, 0, 164.81, 0, 146.83, 0],
  },
  ambient_tavern: {
    id: "ambient_tavern",
    label: "Cozy Tavern Lute Loop",
    intervalMs: 290,
    leadWave: "triangle",
    bassWave: "triangle",
    leadVolume: 0.048,
    bassVolume: 0.034,
    noteLengthSec: 0.24,
    leadNotes: [293.66, 349.23, 440.0, 392.0, 349.23, 329.63, 293.66, 261.63],
    bassNotes: [146.83, 220.0, 174.61, 220.0, 146.83, 196.0, 130.81, 146.83],
  },
  retro_platformer: {
    id: "retro_platformer",
    label: "Retro 8-Bit Hop Loop",
    intervalMs: 210,
    leadWave: "square",
    bassWave: "triangle",
    leadVolume: 0.036,
    bassVolume: 0.034,
    noteLengthSec: 0.17,
    leadNotes: [392.0, 523.25, 659.25, 587.33, 523.25, 440.0, 493.88, 523.25],
    bassNotes: [130.81, 196.0, 130.81, 196.0, 146.83, 220.0, 196.0, 130.81],
  },
  dungeon_stealth: {
    id: "dungeon_stealth",
    label: "Dungeon Crypts Loop",
    intervalMs: 390,
    leadWave: "triangle",
    bassWave: "sine",
    leadVolume: 0.042,
    bassVolume: 0.035,
    noteLengthSec: 0.34,
    leadNotes: [220.0, 233.08, 293.66, 261.63, 220.0, 196.0, 174.61, 164.81],
    bassNotes: [110.0, 0, 87.31, 0, 98.0, 0, 82.41, 0],
  },
};

class SparkAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicTimer: number | null = null;
  private previewStopTimer: number | null = null;
  private musicStep = 0;
  private activeLoopId: MusicLoopId = "happy_quest";

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopMusic();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public playUiHover() {
    if (this.muted || typeof window === "undefined") return;
    try {
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== "running") return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.045);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.032, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.06);
    } catch {
      // Ignore audio gesture lock errors on hover
    }
  }

  public playUiClick() {
    if (this.muted || typeof window === "undefined") return;
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(480, now);
      osc.frequency.exponentialRampToValueAtTime(840, now + 0.065);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.06, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.085);
    } catch {
      // Ignore audio errors
    }
  }

  public playPreset(
    id: SoundPresetId,
    overrides?: Partial<Record<SoundPresetId, CustomSoundConfig>>,
    pitchJitter = 0.06,
  ) {
    if (this.muted || id === "none") return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const cfg = overrides?.[id] ?? DEFAULT_SOUND_PRESETS[id];
    if (!cfg) return;

    const now = ctx.currentTime;
    const jitter = 1 + (Math.random() * 2 - 1) * pitchJitter;

    if (id === "win") {
      const notes = [cfg.startFreq, cfg.startFreq * 1.25, cfg.startFreq * 1.5, cfg.endFreq];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = cfg.wave;
        osc.frequency.setValueAtTime(freq, now + idx * 0.085);
        gain.gain.setValueAtTime(0.001, now + idx * 0.085);
        gain.gain.exponentialRampToValueAtTime(cfg.volume, now + idx * 0.085 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.085 + 0.16);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.085);
        osc.stop(now + idx * 0.085 + 0.17);
      });
      return;
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = cfg.wave;
    osc.frequency.setValueAtTime(Math.max(40, cfg.startFreq * jitter), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, cfg.endFreq * jitter), now + cfg.duration);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(cfg.volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + cfg.duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + cfg.duration + 0.02);
  }

  public playCustom(cfg: CustomSoundConfig) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = cfg.wave;
    osc.frequency.setValueAtTime(Math.max(40, cfg.startFreq), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, cfg.endFreq), now + cfg.duration);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(cfg.volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + cfg.duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + cfg.duration + 0.02);
  }

  private playMusicStep(pattern: MusicLoopPattern) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const stepIdx = this.musicStep++;

    const leadFreq = pattern.leadNotes[stepIdx % pattern.leadNotes.length];
    if (leadFreq > 0) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = pattern.leadWave;
      osc.frequency.setValueAtTime(leadFreq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(pattern.leadVolume, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + pattern.noteLengthSec);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + pattern.noteLengthSec + 0.02);
    }

    const bassFreq = pattern.bassNotes[stepIdx % pattern.bassNotes.length];
    if (bassFreq > 0) {
      const bOsc = ctx.createOscillator();
      const bGain = ctx.createGain();
      bOsc.type = pattern.bassWave;
      bOsc.frequency.setValueAtTime(bassFreq, now);
      bGain.gain.setValueAtTime(0.001, now);
      bGain.gain.exponentialRampToValueAtTime(pattern.bassVolume, now + 0.015);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + pattern.noteLengthSec * 0.9);
      bOsc.connect(bGain);
      bGain.connect(ctx.destination);
      bOsc.start(now);
      bOsc.stop(now + pattern.noteLengthSec);
    }
  }

  public startMusic(loopId: MusicLoopId = "happy_quest") {
    this.stopMusic();
    if (this.muted || typeof window === "undefined" || loopId === "none") return;
    const pattern = MUSIC_LOOP_PATTERNS[loopId] ?? MUSIC_LOOP_PATTERNS.happy_quest;
    this.activeLoopId = pattern.id;
    this.musicStep = 0;
    this.playMusicStep(pattern);
    this.musicTimer = window.setInterval(() => {
      this.playMusicStep(pattern);
    }, pattern.intervalMs);
  }

  public previewMusicLoop(loopId: MusicLoopId, durationMs = 2600) {
    if (loopId === "none") {
      this.stopMusic();
      return;
    }
    this.startMusic(loopId);
    if (typeof window !== "undefined") {
      this.previewStopTimer = window.setTimeout(() => {
        this.stopMusic();
      }, durationMs);
    }
  }

  public getActiveLoopId(): MusicLoopId {
    return this.activeLoopId;
  }

  public stopMusic() {
    if (typeof window !== "undefined") {
      if (this.musicTimer !== null) {
        window.clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
      if (this.previewStopTimer !== null) {
        window.clearTimeout(this.previewStopTimer);
        this.previewStopTimer = null;
      }
    }
  }
}

export const audioEngine = new SparkAudioEngine();
