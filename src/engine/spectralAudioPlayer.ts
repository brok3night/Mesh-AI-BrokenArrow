import { AudioSignalOutput } from '../types/system';

interface ActivePlaybackHandle {
  ctx: AudioContext;
  rafId: number;
  stop: () => void;
}

let sharedAudioCtx: AudioContext | null = null;
let currentPlayback: ActivePlaybackHandle | null = null;
let playbackTokenCounter = 0;

function getOrCreateAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

export function isSpectralAudioSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(
    window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  );
}

export function stopSpectralAudioResponse(): void {
  playbackTokenCounter += 1;
  if (currentPlayback) {
    currentPlayback.stop();
    currentPlayback = null;
  }
}

/**
 * Converts a linear visual signal relationship on the Audio Output Mesh into an audible
 * representational spectral audio response using the native browser Web Audio API:
 * - Custom PeriodicWave built directly from the exact Fourier harmonic coefficients (a_n, b_n)
 *   extracted from the piecewise-linear visual curve y(t).
 * - Amplitude & lowpass spectral envelope modulated linearly across each vertex t_i in points,
 *   tracking normalized linear signal magnitude and leaky experiential retention E(t).
 * - Optional detuned overtone voice proportional to zero-crossing polarity flips / inharmonicity.
 */
export async function playSpectralAudioResponse(
  signalOutput: AudioSignalOutput,
  callbacks?: {
    onProgress?: (t: number) => void;
    onEnded?: () => void;
  }
): Promise<boolean> {
  stopSpectralAudioResponse();
  const myToken = playbackTokenCounter;

  const ctx = getOrCreateAudioContext();
  if (!ctx) {
    callbacks?.onEnded?.();
    return false;
  }

  if (ctx.state === 'suspended') {
    try {
      await ctx.resume();
    } catch {
      callbacks?.onEnded?.();
      return false;
    }
  }

  if (myToken !== playbackTokenCounter) {
    return false;
  }

  const { spectralResponse, points, metrics } = signalOutput;
  const duration = Math.max(1.2, Math.min(3.6, spectralResponse.durationSeconds));
  const now = ctx.currentTime + 0.025;
  const endTime = now + duration;

  // Build PeriodicWave directly from the exact Fourier coefficients of the piecewise-linear curve
  const harmonicsCount = spectralResponse.bins.length;
  const real = new Float32Array(harmonicsCount + 1);
  const imag = new Float32Array(harmonicsCount + 1);
  real[0] = 0;
  imag[0] = 0;

  let totalEnergy = 0;
  for (let i = 0; i < harmonicsCount; i++) {
    const bin = spectralResponse.bins[i];
    // Weight lower harmonics softly while preserving exact Fourier balance from linear geometry
    const damping = 1 / (1 + 0.08 * i);
    real[i + 1] = bin.cosineCoeff * damping;
    imag[i + 1] = bin.sineCoeff * damping;
    totalEnergy += real[i + 1] * real[i + 1] + imag[i + 1] * imag[i + 1];
  }
  if (totalEnergy < 1e-6) {
    imag[1] = 1;
  }

  const periodicWave = ctx.createPeriodicWave(real, imag, { disableNormalization: false });

  const masterGain = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.Q.setValueAtTime(1.4 + spectralResponse.vibrationalDrive * 2.4, now);

  // Subtle spatial-temporal echo delay scaled by experiential retention
  const delayNode = ctx.createDelay(0.6);
  const delayFeedback = ctx.createGain();
  const delayTime = Math.max(0.06, Math.min(0.28, 0.08 + metrics.experientialRetention * 0.16));
  delayNode.delayTime.setValueAtTime(delayTime, now);
  delayFeedback.gain.setValueAtTime(
    Math.min(0.32, 0.08 + metrics.experientialRetention * 0.22),
    now
  );

  // Primary spectral harmonic oscillator driven by the piecewise-linear Fourier wave
  const primaryOsc = ctx.createOscillator();
  primaryOsc.setPeriodicWave(periodicWave);
  primaryOsc.frequency.setValueAtTime(spectralResponse.fundamentalHz, now);

  // Secondary spectral overtone carrier when zero-crossings / polarity spread are non-zero
  const secondaryOsc = ctx.createOscillator();
  secondaryOsc.type = 'sine';
  const secondaryRatio = 2 + spectralResponse.inharmonicitySpread * 0.35;
  secondaryOsc.frequency.setValueAtTime(spectralResponse.fundamentalHz * secondaryRatio, now);
  const secondaryGain = ctx.createGain();
  secondaryGain.gain.setValueAtTime(0.06 + spectralResponse.harmonicRichness * 0.14, now);

  // Piecewise-linear amplitude & pitch contour across normalized vertices
  const basePeakGain = 0.24;
  const firstPt = points[0];
  const initialAmp = firstPt
    ? (0.28 + 0.72 * Math.abs(firstPt.amplitude)) * (0.5 + 0.5 * firstPt.experience)
    : 0.4;
  masterGain.gain.setValueAtTime(0.0001, now);
  masterGain.gain.linearRampToValueAtTime(basePeakGain * initialAmp, now + 0.035);

  const baseCentroid = Math.max(320, Math.min(4200, spectralResponse.spectralCentroidHz));
  filter.frequency.setValueAtTime(baseCentroid, now);

  for (let i = 0; i < points.length; i++) {
    const pt = points[i];
    const tSec = now + Math.max(0.04, Math.min(duration - 0.09, pt.t * duration));
    const ampWeight = (0.24 + 0.76 * Math.abs(pt.amplitude)) * (0.45 + 0.55 * pt.experience);
    const signedShift = 1 + pt.amplitude * 0.14;
    const cutoff = Math.max(
      280,
      Math.min(5200, baseCentroid * (0.65 + 0.7 * Math.abs(pt.amplitude) + 0.25 * pt.experience))
    );

    masterGain.gain.linearRampToValueAtTime(basePeakGain * ampWeight, tSec);
    primaryOsc.frequency.linearRampToValueAtTime(spectralResponse.fundamentalHz * signedShift, tSec);
    secondaryOsc.frequency.linearRampToValueAtTime(
      spectralResponse.fundamentalHz * secondaryRatio * signedShift,
      tSec
    );
    filter.frequency.linearRampToValueAtTime(cutoff, tSec);
  }

  // Smooth release fade to prevent clicks
  masterGain.gain.linearRampToValueAtTime(0.0001, endTime);

  primaryOsc.connect(filter);
  secondaryOsc.connect(secondaryGain);
  secondaryGain.connect(filter);
  filter.connect(masterGain);

  // Dry + subtle feedback echo path
  masterGain.connect(ctx.destination);
  masterGain.connect(delayNode);
  delayNode.connect(delayFeedback);
  delayFeedback.connect(delayNode);
  delayNode.connect(ctx.destination);

  let stopped = false;
  let rafId = 0;

  const cleanupNodes = () => {
    if (stopped) return;
    stopped = true;
    if (rafId) window.cancelAnimationFrame(rafId);
    try {
      primaryOsc.stop();
      secondaryOsc.stop();
    } catch {
      // ignore if already stopped
    }
    try {
      primaryOsc.disconnect();
      secondaryOsc.disconnect();
      secondaryGain.disconnect();
      filter.disconnect();
      delayNode.disconnect();
      delayFeedback.disconnect();
      masterGain.disconnect();
    } catch {
      // ignore disconnect errors
    }
    if (currentPlayback?.ctx === ctx && currentPlayback.rafId === rafId) {
      currentPlayback = null;
    }
    callbacks?.onEnded?.();
  };

  primaryOsc.start(now);
  secondaryOsc.start(now);
  primaryOsc.stop(endTime + 0.03);
  secondaryOsc.stop(endTime + 0.03);

  const startMs = performance.now();
  const durationMs = duration * 1000;

  const tick = () => {
    if (stopped) return;
    const elapsed = performance.now() - startMs;
    const tNorm = Math.max(0, Math.min(1, elapsed / durationMs));
    callbacks?.onProgress?.(tNorm);
    if (elapsed >= durationMs + 40) {
      cleanupNodes();
      return;
    }
    rafId = window.requestAnimationFrame(tick);
    if (currentPlayback) currentPlayback.rafId = rafId;
  };

  rafId = window.requestAnimationFrame(tick);
  currentPlayback = {
    ctx,
    rafId,
    stop: cleanupNodes,
  };

  return true;
}
