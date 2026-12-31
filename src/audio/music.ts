/* ------------------------------------------------------------------ *
 *  WILDKIN — adaptive procedural score (Web Audio API, no audio files)
 *  A quiet layered score whose tempo, chords, bass, arpeggio and
 *  percussion follow the current screen. Scenes crossfade smoothly.
 * ------------------------------------------------------------------ */

import type { BattleKind, RunPhase } from '../game/types';
import { disconnectAudioNodes, getSharedAudioContext, getSharedNoiseBuffer } from './sound';

export type MusicScene = 'title' | 'explore' | 'battle' | 'boss' | 'calm';

export interface MusicSceneInput {
  view: 'title' | 'game';
  hasRun: boolean;
  phase?: RunPhase | null;
  battleKind?: BattleKind | null;
}

/** Pick the music scene from the current app and run state. Pure helper. */
export function selectMusicScene(input: MusicSceneInput): MusicScene {
  if (input.view !== 'game' || !input.hasRun) return 'title';
  const phase = input.phase ?? 'map';
  if (phase === 'battle') return input.battleKind === 'boss' ? 'boss' : 'battle';
  if (phase === 'victory' || phase === 'won' || phase === 'lost') return 'calm';
  return 'explore';
}

export interface MusicSyncState {
  /** Music toggle from settings. */
  enabled: boolean;
  /** Music volume from settings (0–1), separate from sound effects. */
  volume: number;
  /** Global mute. */
  muted: boolean;
}

/** Effective music volume (0–1). Pure helper. */
export function effectiveMusicVolume(state: MusicSyncState): number {
  if (!state.enabled || state.muted) return 0;
  if (!Number.isFinite(state.volume)) return 0;
  return Math.max(0, Math.min(1, state.volume));
}

export interface MusicSceneConfig {
  label: string;
  bpm: number;
  /** Root note as a MIDI number. */
  rootMidi: number;
  /** Chords as semitone offsets from rootMidi, one chord per bar. */
  chords: number[][];
  /** 16 steps per bar; semitone offset from rootMidi, or null for a rest. */
  bassPattern: Array<number | null>;
  /** 16 steps per bar; semitone offset from rootMidi (already an octave up). */
  arpPattern: Array<number | null>;
  /** 16th-note step indices inside a bar. */
  kickPattern: number[];
  snarePattern: number[];
  hatPattern: number[];
  padWave: OscillatorType;
  arpWave: OscillatorType;
  bassWave: OscillatorType;
  padGain: number;
  arpGain: number;
  bassGain: number;
  drumGain: number;
  /** Layer loudness multiplier (0–1). */
  level: number;
}

const _ = null;

/** Four distinct moods. Patterns are 16 sixteenth-note steps per bar. */
export const MUSIC_SCENE_CONFIGS: Record<MusicScene, MusicSceneConfig> = {
  title: {
    label: 'Verdant Spire',
    bpm: 72,
    rootMidi: 50,
    chords: [
      [0, 7, 12, 15],
      [-4, 3, 7, 12],
      [-7, 0, 5, 12],
      [-5, 2, 7, 11],
    ],
    bassPattern: [-12, _, _, _, _, _, _, _, -17, _, _, _, _, _, _, _],
    arpPattern: [12, _, _, _, 15, _, _, _, 19, _, _, _, 15, _, _, _],
    kickPattern: [],
    snarePattern: [],
    hatPattern: [],
    padWave: 'triangle',
    arpWave: 'sine',
    bassWave: 'sine',
    padGain: 0.16,
    arpGain: 0.09,
    bassGain: 0.11,
    drumGain: 0,
    level: 0.9,
  },
  explore: {
    label: 'Trailward Steps',
    bpm: 92,
    rootMidi: 55,
    chords: [
      [0, 4, 7, 12],
      [-3, 0, 4, 7],
      [-7, -3, 0, 4],
      [-5, -1, 2, 7],
    ],
    bassPattern: [-12, _, _, _, _, _, _, _, -15, _, _, _, _, _, _, _],
    arpPattern: [12, _, 19, _, 16, _, 14, _, 12, _, 19, _, 21, _, 19, _],
    kickPattern: [],
    snarePattern: [],
    hatPattern: [2, 6, 10, 14],
    padWave: 'triangle',
    arpWave: 'triangle',
    bassWave: 'sine',
    padGain: 0.11,
    arpGain: 0.085,
    bassGain: 0.12,
    drumGain: 0.35,
    level: 0.85,
  },
  battle: {
    label: 'Wild Encounter',
    bpm: 124,
    rootMidi: 45,
    chords: [
      [0, 3, 7, 12],
      [-2, 2, 5, 10],
      [-4, 0, 3, 8],
      [-5, -1, 2, 7],
    ],
    bassPattern: [-12, _, -12, _, -12, _, -12, _, -15, _, -15, _, -12, _, -12, _],
    arpPattern: [12, 15, 19, 15, 12, 15, 17, 15, 10, 14, 17, 14, 12, 15, 19, 24],
    kickPattern: [0, 4, 8, 12],
    snarePattern: [4, 12],
    hatPattern: [0, 2, 4, 6, 8, 10, 12, 14],
    padWave: 'sawtooth',
    arpWave: 'triangle',
    bassWave: 'triangle',
    padGain: 0.075,
    arpGain: 0.075,
    bassGain: 0.14,
    drumGain: 0.75,
    level: 0.85,
  },
  boss: {
    label: 'Grove Warden',
    bpm: 142,
    rootMidi: 50,
    chords: [
      [0, 3, 7, 12],
      [-4, 0, 3, 7],
      [-7, -3, 0, 3],
      [-5, -1, 2, 7],
    ],
    bassPattern: [-12, _, -12, _, -12, _, -12, -12, -17, _, -17, _, -17, _, -15, -15],
    arpPattern: [12, 15, 19, 24, 22, 19, 15, 12, 10, 14, 17, 22, 21, 17, 14, 10],
    kickPattern: [0, 3, 6, 8, 11, 14],
    snarePattern: [4, 12],
    hatPattern: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
    padWave: 'sawtooth',
    arpWave: 'triangle',
    bassWave: 'sawtooth',
    padGain: 0.09,
    arpGain: 0.07,
    bassGain: 0.16,
    drumGain: 0.95,
    level: 0.95,
  },
  calm: {
    label: 'Quiet Hearth',
    bpm: 66,
    rootMidi: 53,
    chords: [
      [0, 4, 7, 12],
      [-3, 0, 4, 7],
      [-7, -3, 0, 5],
      [-5, -1, 2, 7],
    ],
    bassPattern: [-12, _, _, _, _, _, _, _, -8, _, _, _, _, _, _, _],
    arpPattern: [12, _, _, 19, _, _, 16, _, _, 14, _, _, 12, _, _, _],
    kickPattern: [],
    snarePattern: [],
    hatPattern: [],
    padWave: 'sine',
    arpWave: 'sine',
    bassWave: 'sine',
    padGain: 0.15,
    arpGain: 0.07,
    bassGain: 0.09,
    drumGain: 0,
    level: 0.85,
  },
};

/* -------------------------- Web Audio engine -------------------------- */

const MUSIC_MASTER = 0.3;
const FADE_IN = 1.4;
const FADE_OUT = 1.6;
const LOOKAHEAD_SECONDS = 0.28;
const SCHEDULER_MS = 70;
const STEPS_PER_BAR = 16;

interface Layer {
  scene: MusicScene;
  config: MusicSceneConfig;
  gain: GainNode;
  delay: DelayNode;
  feedback: GainNode;
  running: boolean;
  timer: ReturnType<typeof setInterval> | null;
  step: number;
  bar: number;
  nextStepTime: number;
}

let context: AudioContext | null = null;
let master: GainNode | null = null;
let wantedScene: MusicScene = 'title';
let wantPlaying = false;
let musicVolume = 0;
let currentLayer: Layer | null = null;
let hooksInstalled = false;
let disconnectTimers: Array<ReturnType<typeof setTimeout>> = [];

function midiToFreq(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

function isHidden(): boolean {
  return typeof document !== 'undefined' && document.hidden;
}

/** Use the shared AudioContext, with a separate gain bus for the score. */
function ensureAudio(): AudioContext | null {
  if (context && master) return context;
  const shared = getSharedAudioContext();
  if (!shared) return null;
  context = shared;
  if (!master) {
    try {
      const bus = shared.createGain();
      bus.gain.value = 0;
      bus.connect(shared.destination);
      master = bus;
    } catch {
      context = null;
      return null;
    }
  }
  installHooks();
  return context;
}

function installHooks(): void {
  if (hooksInstalled || typeof window === 'undefined') return;
  hooksInstalled = true;
  const resume = () => {
    if (!context || context.state === 'running') return;
    void context
      .resume()
      .then(() => {
        if (wantPlaying && !isHidden()) ensureLayer();
      })
      .catch(() => undefined);
  };
  window.addEventListener('pointerdown', resume, { passive: true });
  window.addEventListener('touchstart', resume, { passive: true });
  window.addEventListener('keydown', resume);
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        stopLayer(0.25);
        return;
      }
      if (!wantPlaying || !context) return;
      if (context.state === 'suspended') {
        void context.resume().catch(() => undefined);
      }
      if (context.state === 'running') ensureLayer();
    });
  }
}

function applyMasterGain(): void {
  if (!context || !master) return;
  const now = context.currentTime;
  const target = MUSIC_MASTER * musicVolume;
  try {
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(target, now, 0.18);
  } catch {
    master.gain.value = target;
  }
}

/* ----------------------------- Scheduling ----------------------------- */

function schedulePad(
  ctx: AudioContext,
  output: AudioNode,
  frequencies: number[],
  start: number,
  duration: number,
  wave: OscillatorType,
  totalPeak: number,
): void {
  if (frequencies.length === 0) return;
  const peak = Math.max(0.002, totalPeak / frequencies.length);
  const end = start + duration;
  const attack = Math.min(1.2, duration * 0.3);
  const releaseStart = Math.max(start + attack, end - Math.min(1.4, duration * 0.35));
  for (const freq of frequencies) {
    try {
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      oscA.type = wave;
      oscB.type = wave;
      oscA.frequency.value = freq;
      oscB.frequency.value = freq;
      oscA.detune.value = -5;
      oscB.detune.value = 5;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 950;
      filter.Q.value = 0.4;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(peak, start + attack);
      gain.gain.setValueAtTime(peak, releaseStart);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);

      oscA.connect(filter);
      oscB.connect(filter);
      filter.connect(gain);
      gain.connect(output);

      oscA.start(start);
      oscB.start(start);
      oscA.stop(end + 0.05);
      oscB.stop(end + 0.05);
      oscA.onended = () => disconnectAudioNodes([oscA, oscB, filter, gain]);
    } catch {
      /* Audio failures must never break gameplay. */
    }
  }
}

function schedulePluck(
  ctx: AudioContext,
  output: AudioNode,
  frequency: number,
  start: number,
  duration: number,
  wave: OscillatorType,
  peak: number,
  filterFreq: number,
  delaySend?: AudioNode,
): void {
  try {
    const osc = ctx.createOscillator();
    osc.type = wave;
    osc.frequency.setValueAtTime(Math.max(20, frequency), start);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, start);
    filter.Q.value = 0.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(Math.max(0.0002, peak), start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + Math.max(0.05, duration));

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(output);
    if (delaySend) gain.connect(delaySend);

    osc.start(start);
    osc.stop(start + Math.max(0.05, duration) + 0.04);
    osc.onended = () => disconnectAudioNodes([osc, filter, gain]);
  } catch {
    /* ignore */
  }
}

function scheduleKick(ctx: AudioContext, output: AudioNode, start: number, peak: number): void {
  try {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, start);
    osc.frequency.exponentialRampToValueAtTime(42, start + 0.13);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, peak), start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);

    osc.connect(gain);
    gain.connect(output);
    osc.start(start);
    osc.stop(start + 0.25);
    osc.onended = () => disconnectAudioNodes([osc, gain]);
  } catch {
    /* ignore */
  }
}

function scheduleNoise(
  ctx: AudioContext,
  output: AudioNode,
  start: number,
  filterType: BiquadFilterType,
  frequency: number,
  duration: number,
  peak: number,
): void {
  const buffer = getSharedNoiseBuffer(ctx);
  if (!buffer) return;
  try {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = frequency;
    filter.Q.value = 0.8;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(Math.max(0.0005, peak), start + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + Math.max(0.02, duration));

    source.connect(filter);
    filter.connect(gain);
    gain.connect(output);
    source.start(start, 0.05, duration + 0.04);
    source.onended = () => disconnectAudioNodes([source, filter, gain]);
  } catch {
    /* ignore */
  }
}

function scheduleStep(layer: Layer, step: number, time: number): void {
  const ctx = context;
  if (!ctx) return;
  const { config } = layer;
  const beat = 60 / config.bpm;
  const stepDuration = beat / 4;

  if (step === 0) {
    const chord = config.chords[layer.bar % config.chords.length] ?? config.chords[0];
    if (chord?.length) {
      const freq = chord.map((offset) => midiToFreq(config.rootMidi + offset));
      schedulePad(ctx, layer.gain, freq, time, beat * 4 * 0.98, config.padWave, config.padGain);
    }
  }

  const bass = config.bassPattern[step];
  if (bass !== null && bass !== undefined) {
    schedulePluck(
      ctx,
      layer.gain,
      midiToFreq(config.rootMidi + bass),
      time,
      stepDuration * 1.75,
      config.bassWave,
      config.bassGain,
      520,
    );
  }

  const arp = config.arpPattern[step];
  if (arp !== null && arp !== undefined) {
    schedulePluck(
      ctx,
      layer.gain,
      midiToFreq(config.rootMidi + arp),
      time,
      Math.min(0.5, stepDuration * 2.2),
      config.arpWave,
      config.arpGain,
      2400,
      layer.delay,
    );
  }

  if (config.kickPattern.includes(step)) {
    scheduleKick(ctx, layer.gain, time, config.drumGain * 0.9);
  }
  if (config.snarePattern.includes(step)) {
    scheduleNoise(ctx, layer.gain, time, 'bandpass', 1800, 0.09, config.drumGain * 0.35);
  }
  if (config.hatPattern.includes(step)) {
    scheduleNoise(ctx, layer.gain, time, 'highpass', 6500, 0.035, config.drumGain * 0.16);
  }
}

function tick(layer: Layer): void {
  const ctx = context;
  if (!ctx || !layer.running) return;
  const now = ctx.currentTime;
  if (layer.nextStepTime < now - 0.5) layer.nextStepTime = now + 0.05;
  const stepDuration = 60 / layer.config.bpm / 4;
  const horizon = now + LOOKAHEAD_SECONDS;
  let guard = 0;
  while (layer.nextStepTime < horizon && guard < 12) {
    scheduleStep(layer, layer.step, layer.nextStepTime);
    layer.nextStepTime += stepDuration;
    layer.step += 1;
    if (layer.step >= STEPS_PER_BAR) {
      layer.step = 0;
      layer.bar += 1;
    }
    guard += 1;
  }
}

/* ------------------------------ Layers ------------------------------- */

function disconnectLayer(layer: Layer): void {
  disconnectAudioNodes([layer.feedback, layer.delay, layer.gain]);
}

/** Fade out a layer, cancel its scheduler and disconnect it after the fade. */
function releaseLayer(layer: Layer, fade: number): void {
  const seconds = Math.max(0.05, fade);
  layer.running = false;
  if (layer.timer !== null) {
    clearInterval(layer.timer);
    layer.timer = null;
  }
  if (!context) {
    disconnectLayer(layer);
    return;
  }
  const now = context.currentTime;
  try {
    const gain = layer.gain.gain;
    gain.cancelScheduledValues(now);
    if (typeof gain.cancelAndHoldAtTime === 'function') {
      gain.cancelAndHoldAtTime(now);
    } else {
      gain.setValueAtTime(Math.max(0.0001, gain.value), now);
    }
    gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  } catch {
    /* ignore */
  }
  const timer = setTimeout(() => {
    disconnectLayer(layer);
    disconnectTimers = disconnectTimers.filter((item) => item !== timer);
  }, seconds * 1000 + 140);
  disconnectTimers.push(timer);
}

function fadeOutLayer(layer: Layer): void {
  releaseLayer(layer, FADE_OUT);
}

function stopLayer(fade: number): void {
  const layer = currentLayer;
  currentLayer = null;
  if (layer) releaseLayer(layer, fade);
}

function ensureLayer(): void {
  if (!wantPlaying || !context || !master) return;
  if (isHidden() || context.state !== 'running') return;
  if (currentLayer?.scene === wantedScene && currentLayer.running) return;

  if (currentLayer) {
    fadeOutLayer(currentLayer);
    currentLayer = null;
  }

  const config = MUSIC_SCENE_CONFIGS[wantedScene];
  const ctx = context;
  const layerGain = ctx.createGain();
  layerGain.gain.value = 0.0001;
  layerGain.connect(master);

  const delay = ctx.createDelay(1);
  delay.delayTime.value = Math.max(0.16, Math.min(0.42, (60 / config.bpm) * 0.75));
  const feedback = ctx.createGain();
  feedback.gain.value = 0.26;
  delay.connect(feedback);
  feedback.connect(delay);
  delay.connect(layerGain);

  const layer: Layer = {
    scene: wantedScene,
    config,
    gain: layerGain,
    delay,
    feedback,
    running: true,
    timer: null,
    step: 0,
    bar: 0,
    nextStepTime: ctx.currentTime + 0.08,
  };
  const now = ctx.currentTime;
  try {
    layerGain.gain.setValueAtTime(0.0001, now);
    layerGain.gain.linearRampToValueAtTime(config.level, now + FADE_IN);
  } catch {
    layerGain.gain.value = config.level;
  }
  currentLayer = layer;
  tick(layer);
  layer.timer = setInterval(() => tick(layer), SCHEDULER_MS);
}

/* ------------------------------ Public API ----------------------------- */

export const music: {
  setScene(scene: MusicScene): void;
  sync(state: MusicSyncState): void;
  stop(): void;
  currentScene(): MusicScene;
  isPlaying(): boolean;
} = {
  setScene(scene: MusicScene): void {
    if (scene === wantedScene) return;
    wantedScene = scene;
    ensureLayer();
  },

  sync(state: MusicSyncState): void {
    musicVolume = effectiveMusicVolume(state);
    wantPlaying = musicVolume > 0;

    if (!wantPlaying) {
      if (context && master) {
        const now = context.currentTime;
        try {
          master.gain.cancelScheduledValues(now);
          master.gain.setTargetAtTime(0, now, 0.12);
        } catch {
          master.gain.value = 0;
        }
      }
      stopLayer(0.35);
      return;
    }

    const ctx = ensureAudio();
    if (!ctx) return;
    applyMasterGain();
    if (isHidden()) {
      stopLayer(0.2);
      return;
    }
    if (ctx.state === 'running') ensureLayer();
  },

  stop(): void {
    wantPlaying = false;
    musicVolume = 0;
    stopLayer(0.2);
  },

  currentScene(): MusicScene {
    return wantedScene;
  },

  isPlaying(): boolean {
    return Boolean(currentLayer?.running);
  },
};

export default music;
