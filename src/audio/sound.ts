/* ------------------------------------------------------------------ *
 *  WILDKIN — synthesized retro sound effects (Web Audio API)
 *  No audio files. Every sound is built from oscillators and noise.
 * ------------------------------------------------------------------ */

export type SfxName =
  | 'click'
  | 'select'
  | 'card'
  | 'draw'
  | 'hit'
  | 'super'
  | 'weak'
  | 'block'
  | 'burn'
  | 'buff'
  | 'debuff'
  | 'heal'
  | 'capture'
  | 'switch'
  | 'victory'
  | 'defeat'
  | 'gold'
  | 'shuffle'
  | 'error'
  | 'relic';

const MUTE_KEY = 'wildkin.muted';
const MASTER_VOLUME = 0.22;
const NOISE_SECONDS = 1.2;
const THROTTLE_MS = 25;

type AudioContextCtor = new () => AudioContext;
type AudioWindow = Window & { AudioContext?: AudioContextCtor; webkitAudioContext?: AudioContextCtor };

function readMuted(): boolean {
  try {
    return window.localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
let muted = readMuted();
let volume = 0.75;
let lastPlayedAt: Partial<Record<SfxName, number>> = {};

function getAudioContextCtor(): AudioContextCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as AudioWindow;
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

function ensureContext(): AudioContext | null {
  if (ctx) return ctx;
  const Ctor = getAudioContextCtor();
  if (!Ctor) return null;
  try {
    const created = new Ctor();
    const bus = created.createGain();
    bus.gain.value = MASTER_VOLUME * volume;
    bus.connect(created.destination);
    ctx = created;
    master = bus;
    return ctx;
  } catch {
    return null;
  }
}

/** Shared AudioContext for sound effects and the adaptive music score. */
export function getSharedAudioContext(): AudioContext | null {
  return ensureContext();
}

/** Shared noise buffer so the score and sound effects do not allocate duplicates. */
export function getSharedNoiseBuffer(c: AudioContext): AudioBuffer | null {
  if (noiseBuffer) return noiseBuffer;
  try {
    const length = Math.floor(c.sampleRate * NOISE_SECONDS);
    const buffer = c.createBuffer(1, length, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    noiseBuffer = buffer;
    return buffer;
  } catch {
    return null;
  }
}

export function disconnectAudioNodes(nodes: AudioNode[]): void {
  for (const node of nodes) {
    try {
      node.disconnect();
    } catch {
      /* already disconnected */
    }
  }
}

/* ----------------------------- Tone helper ----------------------------- */

interface ToneOptions {
  type?: OscillatorType;
  freq: number;
  endFreq?: number;
  /** Offset in seconds from the shared start time. */
  delay?: number;
  duration: number;
  gain?: number;
  attack?: number;
  filterType?: BiquadFilterType;
  filterFreq?: number;
  filterEndFreq?: number;
}

function tone(c: AudioContext, baseTime: number, o: ToneOptions): void {
  const bus = master ?? c.destination;
  const type = o.type ?? 'sine';
  const delay = o.delay ?? 0;
  const duration = Math.max(0.02, o.duration);
  const peak = Math.max(0.0002, o.gain ?? 0.12);
  const attack = Math.max(0.003, Math.min(o.attack ?? 0.008, duration * 0.45));
  const t0 = baseTime + delay;
  const t1 = t0 + duration;

  try {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, o.freq), t0);
    if (o.endFreq !== undefined && o.endFreq > 0) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.endFreq), t1);
    }

    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(peak, t0 + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t1);

    let filter: BiquadFilterNode | null = null;
    if (o.filterType !== undefined) {
      filter = c.createBiquadFilter();
      filter.type = o.filterType;
      filter.frequency.setValueAtTime(Math.max(40, o.filterFreq ?? 1200), t0);
      if (o.filterEndFreq !== undefined) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(40, o.filterEndFreq), t1);
      }
      filter.Q.value = 0.8;
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }
    gain.connect(bus);

    osc.onended = () => disconnectAudioNodes(filter ? [osc, filter, gain] : [osc, gain]);
    osc.start(t0);
    osc.stop(t1 + 0.03);
  } catch {
    /* Audio failures must never break gameplay. */
  }
}

/* ----------------------------- Noise helper ---------------------------- */

interface NoiseOptions {
  delay?: number;
  duration: number;
  gain?: number;
  attack?: number;
  filterType?: BiquadFilterType;
  fromFreq?: number;
  toFreq?: number;
  q?: number;
}

function noise(c: AudioContext, baseTime: number, o: NoiseOptions): void {
  const bus = master ?? c.destination;
  const delay = o.delay ?? 0;
  const duration = Math.max(0.015, o.duration);
  const peak = Math.max(0.0002, o.gain ?? 0.1);
  const attack = Math.max(0.003, Math.min(o.attack ?? 0.006, duration * 0.45));
  const t0 = baseTime + delay;
  const t1 = t0 + duration;

  try {
    const buffer = getSharedNoiseBuffer(c);
    if (!buffer) return;
    const source = c.createBufferSource();
    source.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = o.filterType ?? 'bandpass';
    const from = Math.max(40, o.fromFreq ?? 1200);
    filter.frequency.setValueAtTime(from, t0);
    if (o.toFreq !== undefined) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, o.toFreq), t1);
    }
    filter.Q.value = o.q ?? 1;

    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(peak, t0 + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t1);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(bus);

    source.onended = () => disconnectAudioNodes([source, filter, gain]);
    source.start(t0, Math.random() * 0.4, duration + 0.06);
  } catch {
    /* Audio failures must never break gameplay. */
  }
}

/* --------------------------- Sound recipes ---------------------------- */

function playSound(c: AudioContext, name: SfxName): void {
  const t = c.currentTime + 0.008;

  switch (name) {
    case 'click':
      tone(c, t, { type: 'square', freq: 920, endFreq: 620, duration: 0.05, gain: 0.1 });
      break;

    case 'select':
      tone(c, t, { type: 'triangle', freq: 520, duration: 0.07, gain: 0.12 });
      tone(c, t, { type: 'triangle', freq: 780, delay: 0.055, duration: 0.09, gain: 0.1 });
      break;

    case 'card':
      noise(c, t, { filterType: 'bandpass', fromFreq: 1600, toFreq: 420, duration: 0.12, gain: 0.14, q: 0.8 });
      tone(c, t, { type: 'triangle', freq: 430, endFreq: 560, delay: 0.015, duration: 0.1, gain: 0.08 });
      break;

    case 'draw':
      noise(c, t, { filterType: 'highpass', fromFreq: 900, toFreq: 2800, duration: 0.085, gain: 0.08, q: 0.7 });
      tone(c, t, { type: 'sine', freq: 480, endFreq: 900, duration: 0.07, gain: 0.05 });
      break;

    case 'shuffle':
      for (let i = 0; i < 5; i += 1) {
        noise(c, t, {
          filterType: 'bandpass',
          fromFreq: 1700 + i * 160,
          toFreq: 1300 + i * 120,
          delay: i * 0.042,
          duration: 0.03,
          gain: 0.07,
          q: 1.2,
        });
      }
      break;

    case 'hit':
      tone(c, t, { type: 'sine', freq: 155, endFreq: 55, duration: 0.17, gain: 0.4 });
      noise(c, t, { filterType: 'lowpass', fromFreq: 1200, toFreq: 240, duration: 0.09, gain: 0.18, q: 0.8 });
      tone(c, t, { type: 'square', freq: 210, endFreq: 90, duration: 0.05, gain: 0.06 });
      break;

    case 'super': {
      const notes = [660, 880, 1320, 1760];
      notes.forEach((freq, i) => {
        tone(c, t, {
          type: i === 3 ? 'sine' : 'triangle',
          freq,
          delay: i * 0.055,
          duration: i === 3 ? 0.26 : 0.13,
          gain: i === 3 ? 0.11 : 0.14,
        });
        tone(c, t, { type: 'sine', freq: freq * 2, delay: i * 0.055, duration: 0.09, gain: 0.035 });
      });
      tone(c, t, { type: 'sine', freq: 135, endFreq: 48, delay: 0.12, duration: 0.22, gain: 0.28 });
      noise(c, t, { filterType: 'bandpass', fromFreq: 2600, toFreq: 900, delay: 0.12, duration: 0.1, gain: 0.09 });
      break;
    }

    case 'weak':
      tone(c, t, { type: 'sine', freq: 135, endFreq: 62, duration: 0.14, gain: 0.24 });
      tone(c, t, { type: 'triangle', freq: 330, endFreq: 150, delay: 0.035, duration: 0.16, gain: 0.08 });
      noise(c, t, { filterType: 'lowpass', fromFreq: 500, toFreq: 180, duration: 0.08, gain: 0.09 });
      break;

    case 'block':
      tone(c, t, { type: 'square', freq: 540, endFreq: 430, duration: 0.06, gain: 0.09 });
      tone(c, t, { type: 'triangle', freq: 1060, endFreq: 880, duration: 0.11, gain: 0.11 });
      tone(c, t, { type: 'sine', freq: 1640, duration: 0.13, gain: 0.06, delay: 0.01 });
      noise(c, t, { filterType: 'highpass', fromFreq: 2400, duration: 0.055, gain: 0.08 });
      break;

    case 'burn':
      noise(c, t, { filterType: 'bandpass', fromFreq: 2800, toFreq: 800, duration: 0.34, gain: 0.11, q: 0.7 });
      tone(c, t, { type: 'sawtooth', freq: 190, endFreq: 85, duration: 0.26, gain: 0.05, filterType: 'lowpass', filterFreq: 700 });
      for (let i = 0; i < 4; i += 1) {
        noise(c, t, {
          filterType: 'highpass',
          fromFreq: 2200,
          delay: 0.04 + i * 0.075,
          duration: 0.025,
          gain: 0.06,
        });
      }
      break;

    case 'buff': {
      const notes = [392, 493.88, 587.33];
      notes.forEach((freq, i) => {
        tone(c, t, {
          type: 'triangle',
          freq,
          delay: i * 0.065,
          duration: i === 2 ? 0.24 : 0.15,
          gain: 0.11,
        });
        tone(c, t, { type: 'sine', freq: freq * 2, delay: i * 0.065, duration: 0.12, gain: 0.035 });
      });
      break;
    }

    case 'debuff':
      tone(c, t, {
        type: 'sawtooth',
        freq: 420,
        endFreq: 170,
        duration: 0.3,
        gain: 0.09,
        filterType: 'lowpass',
        filterFreq: 900,
        filterEndFreq: 450,
      });
      tone(c, t, { type: 'triangle', freq: 330, endFreq: 130, delay: 0.12, duration: 0.26, gain: 0.08 });
      break;

    case 'heal': {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        tone(c, t, {
          type: 'sine',
          freq,
          delay: i * 0.065,
          duration: i === 3 ? 0.34 : 0.2,
          gain: 0.11,
        });
        tone(c, t, { type: 'triangle', freq: freq * 2, delay: i * 0.065, duration: 0.14, gain: 0.025 });
      });
      break;
    }

    case 'capture': {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
      notes.forEach((freq, i) => {
        tone(c, t, {
          type: 'triangle',
          freq,
          delay: i * 0.075,
          duration: i === 4 ? 0.42 : 0.2,
          gain: 0.13,
        });
        tone(c, t, { type: 'sine', freq: freq * 2, delay: i * 0.075, duration: 0.16, gain: 0.04 });
      });
      tone(c, t, { type: 'sine', freq: 1567.98, delay: 0.38, duration: 0.38, gain: 0.07 });
      tone(c, t, { type: 'sine', freq: 2093, delay: 0.45, duration: 0.3, gain: 0.045 });
      noise(c, t, { filterType: 'highpass', fromFreq: 4200, delay: 0.34, duration: 0.32, gain: 0.04 });
      break;
    }

    case 'switch':
      noise(c, t, { filterType: 'bandpass', fromFreq: 600, toFreq: 2100, duration: 0.1, gain: 0.1, q: 0.9 });
      tone(c, t, { type: 'triangle', freq: 440, endFreq: 880, delay: 0.1, duration: 0.11, gain: 0.1 });
      noise(c, t, { filterType: 'bandpass', fromFreq: 2100, toFreq: 700, delay: 0.17, duration: 0.09, gain: 0.07, q: 0.9 });
      break;

    case 'victory': {
      const fanfare = [523.25, 659.25, 783.99, 1046.5];
      fanfare.forEach((freq, i) => {
        tone(c, t, {
          type: 'triangle',
          freq,
          delay: i * 0.1,
          duration: i === 3 ? 0.46 : 0.18,
          gain: 0.13,
        });
      });
      [523.25, 659.25, 783.99, 1046.5].forEach((freq) => {
        tone(c, t, { type: 'sine', freq, delay: 0.31, duration: 0.44, gain: 0.055 });
      });
      noise(c, t, { filterType: 'highpass', fromFreq: 5200, delay: 0.31, duration: 0.4, gain: 0.035 });
      break;
    }

    case 'defeat': {
      const notes = [440, 392, 349.23, 261.63];
      notes.forEach((freq, i) => {
        tone(c, t, {
          type: 'triangle',
          freq,
          delay: i * 0.13,
          duration: i === 3 ? 0.42 : 0.2,
          gain: 0.11,
          filterType: 'lowpass',
          filterFreq: 1100,
        });
      });
      tone(c, t, { type: 'sine', freq: 130.81, delay: 0.4, duration: 0.42, gain: 0.1 });
      break;
    }

    case 'gold':
      tone(c, t, { type: 'sine', freq: 1318.51, duration: 0.085, gain: 0.11 });
      tone(c, t, { type: 'sine', freq: 1760, delay: 0.075, duration: 0.16, gain: 0.11 });
      tone(c, t, { type: 'triangle', freq: 2637, delay: 0.08, duration: 0.12, gain: 0.04 });
      break;

    case 'error':
      tone(c, t, { type: 'square', freq: 150, endFreq: 120, duration: 0.09, gain: 0.1, filterType: 'lowpass', filterFreq: 650 });
      tone(c, t, { type: 'square', freq: 145, endFreq: 110, delay: 0.12, duration: 0.12, gain: 0.1, filterType: 'lowpass', filterFreq: 600 });
      break;

    case 'relic': {
      const notes = [783.99, 987.77, 1174.66, 1567.98];
      notes.forEach((freq, i) => {
        tone(c, t, { type: 'sine', freq, delay: i * 0.06, duration: 0.38, gain: 0.085 });
        tone(c, t, { type: 'triangle', freq: freq * 1.5, delay: i * 0.06, duration: 0.24, gain: 0.03 });
      });
      noise(c, t, { filterType: 'highpass', fromFreq: 5000, delay: 0.16, duration: 0.42, gain: 0.04 });
      break;
    }
  }
}

/* ------------------------------ Public API ----------------------------- */

export const sfx: {
  play(name: SfxName): void;
  setMuted(muted: boolean): void;
  isMuted(): boolean;
  setVolume(volume: number): void;
  getVolume(): number;
  unlock(): Promise<void> | void;
} = {
  play(name: SfxName): void {
    if (muted) return;
    const now = Date.now();
    if (now - (lastPlayedAt[name] ?? 0) < THROTTLE_MS) return;
    lastPlayedAt[name] = now;

    const c = ensureContext();
    if (!c) return;
    if (c.state === 'suspended') {
      void c.resume().catch(() => undefined);
    }
    playSound(c, name);
  },

  setMuted(nextMuted: boolean): void {
    muted = nextMuted;
    try {
      window.localStorage.setItem(MUTE_KEY, nextMuted ? '1' : '0');
    } catch {
      /* storage unavailable */
    }
  },

  isMuted(): boolean {
    return muted;
  },

  setVolume(nextVolume: number): void {
    volume = Number.isFinite(nextVolume) ? Math.max(0, Math.min(1, nextVolume)) : 0.75;
    if (master) master.gain.value = MASTER_VOLUME * volume;
  },

  getVolume(): number {
    return volume;
  },

  unlock(): Promise<void> | void {
    const c = ensureContext();
    if (!c) return;
    if (c.state === 'suspended') {
      return c.resume().catch(() => undefined);
    }
  },
};
