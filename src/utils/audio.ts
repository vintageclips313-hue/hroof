import { SkinId } from '../types/game';

export type SfxKind = 'off' | 'on' | 'reveal' | 'gather' | 'region' | 'done' | 'ui' | 'undo' | 'lock';

let ctx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let masterComp: DynamicsCompressorNode | null = null;
let reverbSend: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;

function createRoomImpulse(audioCtx: AudioContext): AudioBuffer {
  const duration = 0.28;
  const length = Math.floor(audioCtx.sampleRate * duration);
  const impulse = audioCtx.createBuffer(2, length, audioCtx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const env = Math.pow(1 - i / length, 2.7);
      const sample = (Math.random() * 2 - 1) * env;
      lp = lp * 0.62 + sample * 0.38;
      data[i] = lp * 0.45;
    }
  }
  return impulse;
}

function ensureAudio(volume: number) {
  if (!ctx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AudioCtx();
    masterComp = ctx.createDynamicsCompressor();
    masterComp.threshold.value = -16;
    masterComp.ratio.value = 4;

    const warmth = ctx.createBiquadFilter();
    warmth.type = 'lowpass';
    warmth.frequency.value = 4600;

    masterGain = ctx.createGain();
    masterGain.gain.value = (volume / 100) * 0.95;

    masterGain.connect(warmth);
    warmth.connect(masterComp);
    masterComp.connect(ctx.destination);

    // Subtle wooden-room ambience send
    try {
      const convolver = ctx.createConvolver();
      convolver.buffer = createRoomImpulse(ctx);
      reverbSend = ctx.createGain();
      reverbSend.gain.value = 0.16;
      reverbSend.connect(convolver);
      convolver.connect(masterGain);
    } catch {
      reverbSend = null;
    }
  }
  if (ctx.state === 'suspended') {
    void ctx.resume();
  }
  if (!noiseBuf) {
    const len = Math.floor(ctx.sampleRate * 0.65);
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.18) * 1.4;
    }
  }
}

export function updateMasterVolume(volume: number) {
  if (masterGain && ctx) {
    masterGain.gain.setTargetAtTime((volume / 100) * 0.95, ctx.currentTime, 0.02);
  }
}

function jitter(amount = 0.04): number {
  return 1 + (Math.random() * 2 - 1) * amount;
}

function connectWithRoom(node: AudioNode, sendRoom = true) {
  if (!masterGain) return;
  node.connect(masterGain);
  if (sendRoom && reverbSend) {
    node.connect(reverbSend);
  }
}

function noiseHit(
  delay: number,
  dur: number,
  type: BiquadFilterType,
  f1: number,
  f2: number,
  q: number,
  vol: number,
  sendRoom = true
) {
  if (!ctx || !noiseBuf || !masterGain) return;
  const t = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(f1, t);
  if (f2 !== f1) f.frequency.exponentialRampToValueAtTime(Math.max(50, f2), t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + Math.min(0.004, dur * 0.25));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f);
  f.connect(g);
  connectWithRoom(g, sendRoom);
  src.start(t);
  src.stop(t + dur + 0.02);
}

function modalWood(delay: number, f: number, dur: number, vol: number, ratio = 2.42) {
  if (!ctx || !masterGain) return;
  const t = ctx.currentTime + delay;
  [1, ratio].forEach((mult, idx) => {
    if (!ctx || !masterGain) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(f * mult, t);
    const v = idx === 0 ? vol : vol * 0.28;
    const d = idx === 0 ? dur : dur * 0.45;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g);
    connectWithRoom(g, true);
    o.start(t);
    o.stop(t + d + 0.02);
  });
}

function kalimbaNote(delay: number, f: number, dur: number, vol: number) {
  if (!ctx || !masterGain) return;
  const t = ctx.currentTime + delay;
  const o1 = ctx.createOscillator();
  const o2 = ctx.createOscillator();
  const g = ctx.createGain();
  o1.type = 'sine';
  o1.frequency.setValueAtTime(f, t);
  o2.type = 'triangle';
  o2.frequency.setValueAtTime(f * 2, t);
  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(0.16, t);
  g2.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o1.connect(g);
  o2.connect(g2);
  g2.connect(g);
  connectWithRoom(g, true);
  o1.start(t);
  o2.start(t);
  o1.stop(t + dur + 0.02);
  o2.stop(t + 0.08);
}

export function playSfx(
  kind: SfxKind,
  options: { soundOn: boolean; volume: number; skin: SkinId; comboProgress?: number }
) {
  if (!options.soundOn || options.volume <= 0) return;
  try {
    ensureAudio(options.volume);
    const { skin, comboProgress = 0 } = options;
    const orgPitch = jitter(0.04);
    const orgVol = jitter(0.06);
    const progressLift = 1 + Math.min(0.18, Math.max(0, comboProgress) * 0.16);

    if (kind === 'off') {
      const pitch = orgPitch * progressLift;
      if (skin === 'wood' || skin === 'royal') {
        noiseHit(0, 0.022, 'bandpass', 1200 * pitch, 750 * pitch, 2.2, 0.34 * orgVol);
        modalWood(0, 310 * pitch, 0.055, 0.24 * orgVol, 2.38);
        modalWood(0.012, 420 * pitch, 0.045, 0.14 * orgVol, 2.1);
      } else if (skin === 'neon') {
        noiseHit(0, 0.025, 'bandpass', 2200 * pitch, 1100 * pitch, 1.8, 0.22 * orgVol);
        modalWood(0, 580 * pitch, 0.08, 0.16 * orgVol, 1.98);
      } else {
        noiseHit(0, 0.022, 'bandpass', 1750 * pitch, 950 * pitch, 2.4, 0.28 * orgVol);
        modalWood(0, 440 * pitch, 0.06, 0.2 * orgVol, 2.52);
      }
      noiseHit(0.16, 0.28, 'lowpass', 640 * pitch, 210, 0.9, 0.08, false);
    } else if (kind === 'reveal') {
      noiseHit(0, 0.02, 'bandpass', 1450 * orgPitch, 2100 * orgPitch, 2.0, 0.2 * orgVol);
      modalWood(0, 360 * orgPitch, 0.05, 0.16 * orgVol, 2.1);
      kalimbaNote(0.035, 659.25 * orgPitch, 0.26, 0.14);
      kalimbaNote(0.075, 880 * orgPitch, 0.32, 0.11);
    } else if (kind === 'on') {
      noiseHit(0, 0.018, 'bandpass', 1100 * orgPitch, 620 * orgPitch, 2.4, 0.24 * orgVol);
      modalWood(0, 260 * orgPitch, 0.04, 0.15 * orgVol, 2.3);
      noiseHit(0.028, 0.022, 'bandpass', 720 * orgPitch, 360 * orgPitch, 2.0, 0.32 * orgVol);
      modalWood(0.028, 175 * orgPitch, 0.065, 0.25 * orgVol, 2.1);
    } else if (kind === 'undo') {
      noiseHit(0, 0.016, 'bandpass', 980 * orgPitch, 680 * orgPitch, 2.0, 0.18 * orgVol);
      modalWood(0, 392 * orgPitch, 0.045, 0.14 * orgVol, 1.9);
      modalWood(0.038, 311.13 * orgPitch, 0.055, 0.16 * orgVol, 2.0);
    } else if (kind === 'ui') {
      noiseHit(0, 0.012, 'bandpass', 1900 * orgPitch, 1300 * orgPitch, 2.8, 0.14 * orgVol, false);
      modalWood(0, 520 * orgPitch, 0.032, 0.1 * orgVol, 2.0);
    } else if (kind === 'lock') {
      modalWood(0, 440 * orgPitch, 0.045, 0.13, 1.5);
      modalWood(0.045, 660 * orgPitch, 0.06, 0.15, 1.5);
    } else if (kind === 'gather') {
      noiseHit(0, 0.22, 'bandpass', 950, 1450, 1.4, 0.18);
      modalWood(0.08, 280 * orgPitch, 0.05, 0.14, 2.2);
      modalWood(0.16, 340 * orgPitch, 0.055, 0.18, 2.2);
      modalWood(0.23, 210 * orgPitch, 0.07, 0.22, 2.1);
    } else if (kind === 'region') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, k) => {
        kalimbaNote(k * 0.07, f, 0.45, 0.14);
      });
    } else if (kind === 'done') {
      [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98].forEach((f, k) => {
        kalimbaNote(k * 0.08, f, 0.65, 0.15);
      });
    }
  } catch {
    // Ignore audio context restriction errors
  }
}

export function triggerBuzz(pattern: number | number[], enabled: boolean) {
  if (!enabled) return;
  try {
    if (navigator.vibrate) navigator.vibrate(pattern);
  } catch {
    // Ignore unsupported vibration API
  }
}
