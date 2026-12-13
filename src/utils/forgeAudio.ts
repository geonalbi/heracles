import { useSyncExternalStore } from 'react';

export type ForgeSound =
  | 'click'
  | 'ironTap'
  | 'nav'
  | 'rollout'
  | 'dismiss'
  | 'addPlate'
  | 'setComplete'
  | 'prMedal'
  | 'setUncheck'
  | 'remove'
  | 'forgeStart'
  | 'seal'
  | 'hourglassStart'
  | 'hourglassChime'
  | 'error';

const SOUND_STORAGE_KEY = 'heracles_forge_sound';
const SOUND_CHANGE_EVENT = 'heracles-forge-sound-change';

let sharedCtx: AudioContext | null = null;
let sharedNoiseBuffer: AudioBuffer | null = null;
let unlockerInstalled = false;
let chimeAudioEl: HTMLAudioElement | null = null;
let chimeAudioPrimed = false;

function getAudioContextCtor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  return (
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext ||
    null
  );
}

export function isForgeSoundEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(SOUND_STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function setForgeSoundEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SOUND_STORAGE_KEY, enabled ? 'on' : 'off');
  } catch {
    // Ignore storage errors
  }
  window.dispatchEvent(new CustomEvent(SOUND_CHANGE_EVENT));
}

function subscribeSoundPref(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => callback();
  window.addEventListener(SOUND_CHANGE_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(SOUND_CHANGE_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}

export function useForgeSoundEnabled(): boolean {
  return useSyncExternalStore(
    subscribeSoundPref,
    isForgeSoundEnabled,
    () => true,
  );
}

function getSharedAudioContext(): AudioContext | null {
  const Ctor = getAudioContextCtor();
  if (!Ctor) return null;
  if (!sharedCtx || sharedCtx.state === 'closed') {
    sharedCtx = new Ctor();
    sharedNoiseBuffer = null;
  }
  return sharedCtx;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (sharedNoiseBuffer && sharedNoiseBuffer.sampleRate === ctx.sampleRate) {
    return sharedNoiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 0.4);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  sharedNoiseBuffer = buffer;
  return buffer;
}

/**
 * Generates an in-memory 16-bit PCM WAV of the 3-strike Forged Bronze Temple Bell.
 * Used as a rock-solid iOS Safari / Mobile Chrome fallback when Web Audio is
 * suspended after backgrounding during a rest timer.
 */
function buildBronzeBellWavDataUrl(): string | null {
  if (typeof window === 'undefined' || typeof btoa !== 'function') return null;
  try {
    const sampleRate = 22050;
    const durationSec = 1.45;
    const numSamples = Math.floor(sampleRate * durationSec);
    const buffer = new ArrayBuffer(44 + numSamples * 2);
    const view = new DataView(buffer);

    const writeStr = (offset: number, str: string) => {
      for (let i = 0; i < str.length; i += 1) {
        view.setUint8(offset + i, str.charCodeAt(i));
      }
    };

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + numSamples * 2, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, 1, true); // mono
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, numSamples * 2, true);

    const strikes = [
      { start: 0.0, freq: 587.33, amp: 0.34 }, // D5
      { start: 0.21, freq: 880.0, amp: 0.36 }, // A5
      { start: 0.42, freq: 1174.66, amp: 0.4 }, // D6
    ];
    // Realistic bronze temple bell inharmonic partials
    const partials = [
      { ratio: 1.0, weight: 0.56, decay: 3.1 },
      { ratio: 2.0, weight: 0.24, decay: 4.8 },
      { ratio: 2.756, weight: 0.14, decay: 6.4 },
      { ratio: 4.07, weight: 0.07, decay: 9.2 },
    ];

    for (let i = 0; i < numSamples; i += 1) {
      const t = i / sampleRate;
      let sample = 0;
      for (const s of strikes) {
        const dt = t - s.start;
        if (dt < 0) continue;
        const attack = Math.min(1, dt / 0.006);
        for (const p of partials) {
          const env = attack * Math.exp(-dt * p.decay);
          sample +=
            s.amp *
            p.weight *
            env *
            Math.sin(2 * Math.PI * s.freq * p.ratio * dt);
        }
        // Subtle hammer strike click on each bell hit
        if (dt < 0.012) {
          const clickEnv = Math.exp(-dt * 260);
          sample += 0.12 * clickEnv * Math.sin(2 * Math.PI * 3100 * dt);
        }
      }
      const clamped = Math.max(-0.95, Math.min(0.95, sample));
      view.setInt16(44 + i * 2, Math.round(clamped * 32767), true);
    }

    const bytes = new Uint8Array(buffer);
    let binary = '';
    const chunkSize = 0x4000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    return `data:audio/wav;base64,${btoa(binary)}`;
  } catch {
    return null;
  }
}

function getChimeAudioElement(): HTMLAudioElement | null {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
  if (!chimeAudioEl) {
    const dataUrl = buildBronzeBellWavDataUrl();
    if (!dataUrl) return null;
    chimeAudioEl = new Audio(dataUrl);
    chimeAudioEl.preload = 'auto';
    chimeAudioEl.volume = 0.85;
  }
  return chimeAudioEl;
}

/**
 * Unlocks Web Audio on iOS Safari / Android Chrome inside a direct user gesture.
 * Safe to call repeatedly; virtually zero overhead once running.
 */
export function unlockForgeAudio(): void {
  const ctx = getSharedAudioContext();
  if (!ctx) return;

  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }

  try {
    // Play a silent 1-sample buffer to permanently unlock iOS WebKit audio graph
    const buf = ctx.createBuffer(1, 1, ctx.sampleRate);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    src.start(0);
  } catch {
    // Ignore
  }
}

/**
 * Primes both Web Audio and the WAV <audio> fallback inside a user gesture
 * (e.g. pressing Start / Resume on the Recovery Hourglass) so the completion
 * bell rings reliably even 90-180s later on mobile Safari.
 */
export function primeHourglassChime(): void {
  unlockForgeAudio();
  const el = getChimeAudioElement();
  if (!el || chimeAudioPrimed) return;
  chimeAudioPrimed = true;
  try {
    const prevVol = el.volume;
    el.muted = true;
    el.volume = 0;
    const playPromise = el.play();
    if (playPromise && typeof playPromise.then === 'function') {
      void playPromise
        .then(() => {
          el.pause();
          el.currentTime = 0;
          el.muted = false;
          el.volume = prevVol;
        })
        .catch(() => {
          chimeAudioPrimed = false;
          el.muted = false;
          el.volume = prevVol;
        });
    } else {
      el.pause();
      el.currentTime = 0;
      el.muted = false;
      el.volume = prevVol;
    }
  } catch {
    chimeAudioPrimed = false;
  }
}

export function installForgeAudioUnlocker(): void {
  if (typeof window === 'undefined' || unlockerInstalled) return;
  unlockerInstalled = true;

  const onFirstGesture = () => {
    unlockForgeAudio();
    if (sharedCtx && sharedCtx.state === 'running') {
      window.removeEventListener('pointerdown', onFirstGesture, true);
      window.removeEventListener('touchstart', onFirstGesture, true);
      window.removeEventListener('keydown', onFirstGesture, true);
    }
  };

  window.addEventListener('pointerdown', onFirstGesture, {
    capture: true,
    passive: true,
  });
  window.addEventListener('touchstart', onFirstGesture, {
    capture: true,
    passive: true,
  });
  window.addEventListener('keydown', onFirstGesture, {
    capture: true,
    passive: true,
  });
}

function triggerHaptic(pattern: number | number[]): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore haptic errors on unsupported browsers
  }
}

function playFilteredNoise(
  ctx: AudioContext,
  start: number,
  duration: number,
  opts: {
    filterType: BiquadFilterType;
    freqStart: number;
    freqEnd?: number;
    q?: number;
    gainPeak: number;
    attack?: number;
  },
): void {
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = opts.filterType;
  filter.frequency.setValueAtTime(opts.freqStart, start);
  if (opts.freqEnd !== undefined) {
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(40, opts.freqEnd),
      start + duration,
    );
  }
  filter.Q.setValueAtTime(opts.q ?? 2.2, start);

  const gain = ctx.createGain();
  const attack = opts.attack ?? 0.004;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(opts.gainPeak, start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(start);
  src.stop(start + duration + 0.02);
}

function playTone(
  ctx: AudioContext,
  start: number,
  duration: number,
  opts: {
    type: OscillatorType;
    freqStart: number;
    freqEnd?: number;
    gainPeak: number;
    attack?: number;
    lowpassHz?: number;
  },
): void {
  const osc = ctx.createOscillator();
  osc.type = opts.type;
  osc.frequency.setValueAtTime(opts.freqStart, start);
  if (opts.freqEnd !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(20, opts.freqEnd),
      start + duration,
    );
  }

  const gain = ctx.createGain();
  const attack = opts.attack ?? 0.004;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(opts.gainPeak, start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  if (opts.lowpassHz) {
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(opts.lowpassHz, start);
    osc.connect(lp);
    lp.connect(gain);
  } else {
    osc.connect(gain);
  }

  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

function playMetallicBellStrike(
  ctx: AudioContext,
  start: number,
  baseFreq: number,
  volume: number,
  decaySec: number,
): void {
  const partials = [
    { ratio: 1.0, weight: 0.55, decay: decaySec },
    { ratio: 2.0, weight: 0.25, decay: decaySec * 0.68 },
    { ratio: 2.756, weight: 0.14, decay: decaySec * 0.5 },
    { ratio: 4.07, weight: 0.07, decay: decaySec * 0.34 },
  ];
  for (const p of partials) {
    playTone(ctx, start, p.decay, {
      type: 'sine',
      freqStart: baseFreq * p.ratio,
      gainPeak: volume * p.weight,
      attack: 0.005,
    });
  }
  playFilteredNoise(ctx, start, 0.018, {
    filterType: 'bandpass',
    freqStart: 3200,
    q: 3.0,
    gainPeak: volume * 0.18,
    attack: 0.002,
  });
}

function synthesizeSound(ctx: AudioContext, sound: ForgeSound): void {
  const now = ctx.currentTime + 0.004;

  switch (sound) {
    case 'click': {
      // Cold iron detent switch
      playFilteredNoise(ctx, now, 0.016, {
        filterType: 'bandpass',
        freqStart: 3400,
        q: 3.5,
        gainPeak: 0.05,
        attack: 0.002,
      });
      playTone(ctx, now, 0.036, {
        type: 'triangle',
        freqStart: 1520,
        freqEnd: 980,
        gainPeak: 0.055,
        attack: 0.002,
      });
      break;
    }

    case 'ironTap': {
      // Cast-iron primary button strike
      playTone(ctx, now, 0.045, {
        type: 'sine',
        freqStart: 230,
        freqEnd: 112,
        gainPeak: 0.11,
        attack: 0.002,
      });
      playTone(ctx, now, 0.058, {
        type: 'triangle',
        freqStart: 1680,
        freqEnd: 1220,
        gainPeak: 0.055,
        attack: 0.002,
      });
      playFilteredNoise(ctx, now, 0.016, {
        filterType: 'bandpass',
        freqStart: 2900,
        q: 3.2,
        gainPeak: 0.055,
        attack: 0.002,
      });
      break;
    }

    case 'nav': {
      // Marble tablet & bronze latch shift
      playTone(ctx, now, 0.06, {
        type: 'sine',
        freqStart: 175,
        freqEnd: 96,
        gainPeak: 0.11,
        attack: 0.003,
      });
      playTone(ctx, now, 0.048, {
        type: 'triangle',
        freqStart: 660,
        freqEnd: 520,
        gainPeak: 0.042,
        attack: 0.003,
      });
      break;
    }

    case 'rollout': {
      // Smooth bronze scabbard / bellows glide
      playFilteredNoise(ctx, now, 0.075, {
        filterType: 'bandpass',
        freqStart: 680,
        freqEnd: 2200,
        q: 2.0,
        gainPeak: 0.045,
        attack: 0.01,
      });
      playTone(ctx, now + 0.015, 0.055, {
        type: 'sine',
        freqStart: 940,
        freqEnd: 1280,
        gainPeak: 0.04,
        attack: 0.006,
      });
      break;
    }

    case 'dismiss': {
      // Subtle iron latch close
      playTone(ctx, now, 0.048, {
        type: 'triangle',
        freqStart: 880,
        freqEnd: 420,
        gainPeak: 0.045,
        attack: 0.002,
      });
      playTone(ctx, now, 0.045, {
        type: 'sine',
        freqStart: 190,
        freqEnd: 115,
        gainPeak: 0.075,
        attack: 0.002,
      });
      break;
    }

    case 'addPlate': {
      // Dual-contact cast-iron barbell plate clink
      const hits = [0, 0.036];
      hits.forEach((offset, idx) => {
        const amp = idx === 0 ? 0.085 : 0.055;
        playFilteredNoise(ctx, now + offset, 0.014, {
          filterType: 'bandpass',
          freqStart: 4100,
          q: 3.8,
          gainPeak: amp * 0.7,
          attack: 0.001,
        });
        playTone(ctx, now + offset, 0.12, {
          type: 'sine',
          freqStart: 790 * (idx === 0 ? 1 : 1.06),
          gainPeak: amp * 0.65,
          attack: 0.002,
        });
        playTone(ctx, now + offset, 0.095, {
          type: 'sine',
          freqStart: 1540 * (idx === 0 ? 1 : 1.04),
          gainPeak: amp * 0.45,
          attack: 0.002,
        });
        playTone(ctx, now + offset, 0.075, {
          type: 'sine',
          freqStart: 2560,
          gainPeak: amp * 0.28,
          attack: 0.002,
        });
      });
      triggerHaptic(14);
      break;
    }

    case 'setComplete': {
      // Signature blacksmith anvil hammer strike
      playTone(ctx, now, 0.1, {
        type: 'sine',
        freqStart: 160,
        freqEnd: 62,
        gainPeak: 0.22,
        attack: 0.002,
      });
      playFilteredNoise(ctx, now, 0.02, {
        filterType: 'bandpass',
        freqStart: 3000,
        q: 2.6,
        gainPeak: 0.14,
        attack: 0.002,
      });
      // Tempered steel anvil ring partials
      const partials = [
        { freq: 1174.66, amp: 0.11, dur: 0.32 },
        { freq: 1795, amp: 0.075, dur: 0.25 },
        { freq: 2690, amp: 0.048, dur: 0.19 },
        { freq: 3890, amp: 0.028, dur: 0.13 },
      ];
      for (const p of partials) {
        playTone(ctx, now, p.dur, {
          type: 'sine',
          freqStart: p.freq,
          gainPeak: p.amp,
          attack: 0.003,
        });
      }
      triggerHaptic(26);
      break;
    }

    case 'prMedal': {
      // Triumphant blacksmith anvil strike + gleaming golden Olympic arpeggio
      playTone(ctx, now, 0.12, {
        type: 'sine',
        freqStart: 150,
        freqEnd: 58,
        gainPeak: 0.24,
        attack: 0.002,
      });
      playFilteredNoise(ctx, now, 0.022, {
        filterType: 'bandpass',
        freqStart: 3100,
        q: 2.5,
        gainPeak: 0.15,
        attack: 0.002,
      });
      // Ascending golden bronze bell strikes (A5 -> C#6 -> E6 -> A6)
      playMetallicBellStrike(ctx, now + 0.015, 880.0, 0.16, 0.42);
      playMetallicBellStrike(ctx, now + 0.095, 1108.73, 0.17, 0.46);
      playMetallicBellStrike(ctx, now + 0.175, 1318.51, 0.18, 0.56);
      playMetallicBellStrike(ctx, now + 0.265, 1760.0, 0.2, 0.72);
      triggerHaptic([32, 35, 65]);
      break;
    }

    case 'setUncheck': {
      // Muted iron unlatch
      playTone(ctx, now, 0.06, {
        type: 'triangle',
        freqStart: 340,
        freqEnd: 165,
        gainPeak: 0.08,
        attack: 0.003,
      });
      playFilteredNoise(ctx, now, 0.022, {
        filterType: 'bandpass',
        freqStart: 1200,
        q: 2.0,
        gainPeak: 0.035,
        attack: 0.002,
      });
      break;
    }

    case 'remove': {
      // Scrap iron drop / hollow clatter
      playTone(ctx, now, 0.12, {
        type: 'triangle',
        freqStart: 220,
        freqEnd: 82,
        gainPeak: 0.11,
        attack: 0.003,
      });
      playTone(ctx, now + 0.022, 0.095, {
        type: 'sine',
        freqStart: 420,
        freqEnd: 230,
        gainPeak: 0.055,
        attack: 0.003,
      });
      playFilteredNoise(ctx, now, 0.065, {
        filterType: 'bandpass',
        freqStart: 950,
        freqEnd: 460,
        q: 2.5,
        gainPeak: 0.05,
        attack: 0.003,
      });
      break;
    }

    case 'forgeStart': {
      // Bellows ignition + bronze fifth + anvil spark
      playFilteredNoise(ctx, now, 0.24, {
        filterType: 'bandpass',
        freqStart: 260,
        freqEnd: 1050,
        q: 1.4,
        gainPeak: 0.065,
        attack: 0.035,
      });
      playTone(ctx, now + 0.02, 0.42, {
        type: 'triangle',
        freqStart: 146.83, // D3
        gainPeak: 0.14,
        attack: 0.025,
        lowpassHz: 700,
      });
      playTone(ctx, now + 0.04, 0.38, {
        type: 'triangle',
        freqStart: 220.0, // A3
        gainPeak: 0.1,
        attack: 0.025,
        lowpassHz: 900,
      });
      playMetallicBellStrike(ctx, now + 0.05, 587.33, 0.14, 0.38);
      triggerHaptic([30, 30, 50]);
      break;
    }

    case 'seal': {
      // Heavy bronze & wax seal stamp + Olympic harmonic shimmer
      playTone(ctx, now, 0.14, {
        type: 'sine',
        freqStart: 115,
        freqEnd: 46,
        gainPeak: 0.24,
        attack: 0.003,
      });
      playFilteredNoise(ctx, now, 0.028, {
        filterType: 'bandpass',
        freqStart: 2200,
        freqEnd: 900,
        q: 2.2,
        gainPeak: 0.11,
        attack: 0.002,
      });
      // Ceremonial bronze chord blooming right after the stamp lands
      const chord = [
        { freq: 440.0, amp: 0.095, dur: 0.65 }, // A4
        { freq: 554.37, amp: 0.075, dur: 0.6 }, // C#5
        { freq: 659.25, amp: 0.085, dur: 0.62 }, // E5
        { freq: 880.0, amp: 0.065, dur: 0.55 }, // A5
        { freq: 1318.5, amp: 0.038, dur: 0.45 }, // E6 shimmer
      ];
      for (const n of chord) {
        playTone(ctx, now + 0.072, n.dur, {
          type: 'sine',
          freqStart: n.freq,
          gainPeak: n.amp,
          attack: 0.012,
        });
      }
      triggerHaptic([45, 40, 85]);
      break;
    }

    case 'hourglassStart': {
      // Granular sand flip + brass pin tick
      playFilteredNoise(ctx, now, 0.11, {
        filterType: 'highpass',
        freqStart: 2800,
        freqEnd: 1700,
        q: 1.1,
        gainPeak: 0.04,
        attack: 0.012,
      });
      playTone(ctx, now + 0.01, 0.1, {
        type: 'sine',
        freqStart: 987.77, // B5
        gainPeak: 0.085,
        attack: 0.003,
      });
      playTone(ctx, now + 0.01, 0.07, {
        type: 'sine',
        freqStart: 1975.53,
        gainPeak: 0.035,
        attack: 0.003,
      });
      triggerHaptic(16);
      break;
    }

    case 'hourglassChime': {
      // Triple Forged Bronze Temple Bell (D5 -> A5 -> D6)
      playMetallicBellStrike(ctx, now, 587.33, 0.24, 0.72);
      playMetallicBellStrike(ctx, now + 0.21, 880.0, 0.26, 0.78);
      playMetallicBellStrike(ctx, now + 0.42, 1174.66, 0.28, 1.05);
      triggerHaptic([180, 90, 180, 90, 260]);
      break;
    }

    case 'error': {
      // Cracked iron double-clunk
      playTone(ctx, now, 0.09, {
        type: 'triangle',
        freqStart: 190,
        freqEnd: 140,
        gainPeak: 0.11,
        attack: 0.003,
      });
      playTone(ctx, now + 0.075, 0.11, {
        type: 'triangle',
        freqStart: 155,
        freqEnd: 112,
        gainPeak: 0.1,
        attack: 0.003,
      });
      triggerHaptic([30, 30, 30]);
      break;
    }
  }
}

export function playForgeSound(
  sound: ForgeSound,
  options?: { force?: boolean },
): void {
  if (!options?.force && !isForgeSoundEnabled()) {
    return;
  }

  const ctx = getSharedAudioContext();

  // For hourglassChime (often fired asynchronously from a timer interval),
  // if Web Audio is suspended (e.g. iOS Safari backgrounded), play the pre-primed WAV fallback!
  if (sound === 'hourglassChime') {
    if (ctx && ctx.state === 'running') {
      try {
        synthesizeSound(ctx, sound);
        return;
      } catch {
        // Fall through to WAV fallback
      }
    }

    // Attempt WAV fallback AND try resuming Web Audio for next time
    const el = getChimeAudioElement();
    if (el) {
      try {
        el.muted = false;
        el.volume = 0.85;
        el.currentTime = 0;
        const p = el.play();
        if (p && typeof p.catch === 'function') {
          void p.catch(() => {
            if (ctx) {
              void ctx
                .resume()
                .then(() => synthesizeSound(ctx, sound))
                .catch(() => {});
            }
          });
        }
        triggerHaptic([180, 90, 180, 90, 260]);
        return;
      } catch {
        // Fall through to Web Audio resume
      }
    }
  }

  if (!ctx) return;

  if (ctx.state === 'suspended') {
    void ctx
      .resume()
      .then(() => {
        try {
          synthesizeSound(ctx, sound);
        } catch {
          // Ignore synthesis error
        }
      })
      .catch(() => {});
    return;
  }

  try {
    synthesizeSound(ctx, sound);
  } catch {
    // Ignore Web Audio errors gracefully
  }
}
