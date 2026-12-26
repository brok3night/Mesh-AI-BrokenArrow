import { ASPECT_META, ASPECT_ORDER } from '../data/closedLexicon';
import { AUDIO_LEXICON_WORDS, AUDIO_META_MAP } from '../data/audioLexicon';
import { buildRelationalMesh } from './relationalMath';
import { AspectType, RelationalMeshModel } from '../types/lexicon';
import {
  AudioCategory,
  AudioProbeResult,
  AudioSignalOutput,
  AudioWordMeta,
  DampExchangeContext,
  DampProfileResult,
  EnactedPath,
  IdentityResolutionResult,
  LinearSignalPoint,
  LinearSignalSegment,
  LiveAwarenessCognitionContext,
  QuestionParseResult,
  RepresentationalSpectralAudio,
  SpectralHarmonicBin,
  SpeechRealizationResult,
  SystemEnactmentResult,
  VibrationalCouplingAssessment,
} from '../types/system';

const CORE_VIBRATIONAL_TERMS: Record<string, number> = {
  vibrate: 0.42,
  vibration: 0.44,
  vibrations: 0.44,
  vibrational: 0.44,
  oscillate: 0.4,
  oscillation: 0.4,
  wave: 0.36,
  waves: 0.36,
  waveform: 0.38,
  resonance: 0.42,
  resonant: 0.38,
  resonate: 0.4,
  frequency: 0.36,
  frequencies: 0.36,
  harmonic: 0.38,
  harmonics: 0.38,
  harmony: 0.34,
  sound: 0.38,
  sounds: 0.38,
  tone: 0.34,
  tones: 0.34,
  acoustic: 0.38,
  audible: 0.36,
  pitch: 0.32,
  timbre: 0.34,
  amplitude: 0.32,
  phase: 0.28,
  pulse: 0.3,
  pulses: 0.3,
  echo: 0.34,
  reverb: 0.34,
  rhythm: 0.32,
  beat: 0.28,
  interference: 0.3,
  diffraction: 0.28,
  superposition: 0.28,
  modulation: 0.3,
  modulate: 0.28,
  tremor: 0.34,
  hum: 0.34,
  ring: 0.26,
  chord: 0.34,
  ear: 0.32,
  hear: 0.34,
  hearing: 0.34,
  music: 0.34,
  ripple: 0.3,
  spectrum: 0.3,
  spectral: 0.32,
  silence: 0.3,
  medium: 0.2,
  cyclic: 0.22,
};

/**
 * Evaluates whether comprehension across query tokens, anchored definitional concepts,
 * 1-hop definitions, and traversed reasoning paths touches vibrational aspects
 * (oscillation, waves, resonance, frequency, sound, pulses, harmonics).
 */
export function assessVibrationalComprehension(params: {
  parse: QuestionParseResult;
  targetMesh: RelationalMeshModel;
  enactedPaths: EnactedPath[];
}): VibrationalCouplingAssessment {
  const { parse, targetMesh, enactedPaths } = params;
  const matched = new Map<string, number>();

  for (const tok of parse.normalizedTokens) {
    const w = CORE_VIBRATIONAL_TERMS[tok];
    if (w) {
      matched.set(tok, Math.max(matched.get(tok) ?? 0, w));
    }
  }

  for (const anchor of parse.anchoredDefinitionalWords) {
    const directW = CORE_VIBRATIONAL_TERMS[anchor];
    if (directW) {
      matched.set(anchor, Math.max(matched.get(anchor) ?? 0, directW + 0.08));
    }
    const defText = targetMesh.wordMap[anchor]?.definition ?? '';
    const defToks = defText.toLowerCase().split(/[^a-z]+/);
    for (const dt of defToks) {
      const defW = CORE_VIBRATIONAL_TERMS[dt];
      if (defW && defW >= 0.28) {
        matched.set(dt, Math.max(matched.get(dt) ?? 0, defW * 0.52));
      }
    }
  }

  for (const path of enactedPaths.slice(0, 4)) {
    for (const node of path.nodes) {
      const pathW = CORE_VIBRATIONAL_TERMS[node];
      if (pathW && pathW >= 0.26) {
        matched.set(node, Math.max(matched.get(node) ?? 0, pathW * 0.68));
      }
    }
  }

  const rankedTerms = Array.from(matched.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const totalScore = rankedTerms.reduce((acc, [, s]) => acc + s, 0);
  const directHits = rankedTerms.filter(([t, s]) => s >= 0.26 && (parse.normalizedTokens.includes(t) || parse.anchoredDefinitionalWords.includes(t))).length;
  const vibrationalStrength = Number(clamp01(totalScore * 0.72).toFixed(3));
  const isVibrationallyConnected = directHits >= 1 || vibrationalStrength >= 0.28;

  const matchedVibrationalTerms = rankedTerms.slice(0, 8).map(([t]) => t);
  const dominantTerm = matchedVibrationalTerms[0] ?? 'wave';
  const dominantOscillationMode =
    matched.has('resonance') || matched.has('resonant') || matched.has('harmony')
      ? 'Resonant Harmonic Mode'
      : matched.has('interference') || matched.has('phase') || matched.has('superposition')
      ? 'Phase Interference Oscillatory Mode'
      : matched.has('echo') || matched.has('pulse') || matched.has('rhythm')
      ? 'Periodic Temporal Pulse Mode'
      : isVibrationallyConnected
      ? 'Vibrational Wave Propagation Mode'
      : 'Non-Vibrational Structural Reference';

  const connectionDirective = isVibrationallyConnected
    ? `Comprehension couples directly to vibrational aspects [${matchedVibrationalTerms.slice(0, 4).join(', ')}] under ${dominantOscillationMode}, linking the Audio Output mesh and converting its linear waveform geometry into representational spectral audio.`
    : `Inquiry "${parse.rawQuestion}" does not primarily target vibrational phenomena (${dominantTerm} background trace only); Audio Output remains available on demand.`;

  return {
    isVibrationallyConnected,
    vibrationalStrength,
    matchedVibrationalTerms,
    dominantOscillationMode,
    connectionDirective,
  };
}

/**
 * Converts a continuous piecewise-linear visual waveform y(t) (t in [0, 1]) into a deterministic
 * discrete Fourier harmonic spectrum (a_n, b_n, M_n, phase_n) across harmonics n = 1..16
 * and computes fundamental pitch, spectral centroid, richness, and inharmonicity for audible playback.
 */
export function computeSpectralConversionFromLinearSignal(params: {
  points: LinearSignalPoint[];
  dominantAspect: AspectType;
  metrics: AudioSignalOutput['metrics'];
  vibrationalConnection: VibrationalCouplingAssessment;
  audioMesh: RelationalMeshModel;
  focusedAudioWord: string;
}): RepresentationalSpectralAudio {
  const { points, dominantAspect, metrics, vibrationalConnection, audioMesh, focusedAudioWord } = params;

  const evaluatePiecewiseLinear = (t: number): number => {
    if (points.length === 0) return 0;
    if (t <= points[0].t) return points[0].amplitude;
    for (let i = 0; i < points.length - 1; i++) {
      const p1 = points[i];
      const p2 = points[i + 1];
      if (t <= p2.t || i === points.length - 2) {
        const span = Math.max(1e-5, p2.t - p1.t);
        const u = clamp01((t - p1.t) / span);
        return p1.amplitude + u * (p2.amplitude - p1.amplitude);
      }
    }
    return points[points.length - 1].amplitude;
  };

  const sampleCount = 256;
  const samples = new Array<number>(sampleCount);
  for (let j = 0; j < sampleCount; j++) {
    samples[j] = evaluatePiecewiseLinear(j / sampleCount);
  }

  // Aspect-rooted fundamental frequency register [138 Hz .. 318 Hz]
  const aspectPitchAnchor: Record<AspectType, number> = {
    genus: 164.81, // E3 - ontological ground
    causal: 220.0, // A3 - kinetic drive
    actant: 196.0, // G3 - active agent
    instrument: 246.94, // B3 - transductive medium
    modifier: 174.61, // F3 - qualitative modulation
    relator: 207.65, // G#3 - topological bridge
  };

  const focusSig = audioMesh.signatures[focusedAudioWord];
  const harmonicLift = focusSig ? Math.min(48, focusSig.exponentialOutFlux * 16) : 12;
  const slopeLift = Math.min(44, metrics.meanSlopeMagnitude * 11);
  const timeShift = (metrics.timeCoupling - 0.5) * 32;
  const fundamentalHz = Number(
    clamp(
      (aspectPitchAnchor[dominantAspect] ?? 196) + harmonicLift + slopeLift + timeShift,
      128,
      340
    ).toFixed(2)
  );

  const inharmonicitySpread = Number(
    clamp01(metrics.polarityCrossings * 0.14 + (1 - metrics.linearClarityIndex) * 0.35).toFixed(3)
  );

  const harmonicCount = 16;
  const rawBins: Array<{
    harmonic: number;
    frequencyHz: number;
    a: number;
    b: number;
    rawMag: number;
    phaseRad: number;
  }> = [];

  let maxMag = 1e-6;
  for (let n = 1; n <= harmonicCount; n++) {
    let a = 0;
    let b = 0;
    for (let j = 0; j < sampleCount; j++) {
      const y = samples[j];
      const angle = 2 * Math.PI * n * (j / sampleCount);
      a += y * Math.cos(angle);
      b += y * Math.sin(angle);
    }
    a = (2 / sampleCount) * a;
    b = (2 / sampleCount) * b;

    // Slight resonant boost on fundamental & harmonics emphasized by vibrational energy
    if (n === 1) {
      b += (b >= 0 ? 1 : -1) * Math.max(0.08, 0.22 * (1 - metrics.silenceRatio));
    }

    const rawMag = Math.sqrt(a * a + b * b);
    if (rawMag > maxMag) maxMag = rawMag;
    const stretchFactor = 1 + inharmonicitySpread * 0.015 * (n - 1);
    rawBins.push({
      harmonic: n,
      frequencyHz: Number((fundamentalHz * n * stretchFactor).toFixed(1)),
      a,
      b,
      rawMag,
      phaseRad: Number(Math.atan2(b, a).toFixed(3)),
    });
  }

  let weightedFreqSum = 0;
  let magSum = 0;
  let highOrderSum = 0;
  const bins: SpectralHarmonicBin[] = rawBins.map((rb) => {
    const magnitude = Number(clamp01(rb.rawMag / maxMag).toFixed(4));
    weightedFreqSum += rb.frequencyHz * magnitude;
    magSum += magnitude;
    if (rb.harmonic >= 3) highOrderSum += magnitude;
    return {
      harmonic: rb.harmonic,
      frequencyHz: rb.frequencyHz,
      cosineCoeff: Number((rb.a / maxMag).toFixed(4)),
      sineCoeff: Number((rb.b / maxMag).toFixed(4)),
      magnitude,
      phaseRad: rb.phaseRad,
    };
  });

  const spectralCentroidHz = Number(
    (magSum > 0 ? weightedFreqSum / magSum : fundamentalHz).toFixed(1)
  );
  const harmonicRichness = Number(clamp01(highOrderSum / Math.max(1e-4, magSum)).toFixed(3));
  const durationSeconds = Number(
    clamp(1.6 + points.length * 0.08 + metrics.timeCoupling * 0.5, 1.5, 3.0).toFixed(2)
  );

  // Downsampled 128-point representation of the exact linear curve for compact charts
  const waveformSamples: number[] = [];
  for (let i = 0; i < 128; i++) {
    waveformSamples.push(Number(evaluatePiecewiseLinear(i / 127).toFixed(4)));
  }

  const vibrationalDrive = Number(
    clamp01(
      Math.max(
        vibrationalConnection.vibrationalStrength,
        0.35 * metrics.timeCoupling + 0.35 * harmonicRichness + 0.3 * (1 - metrics.silenceRatio)
      )
    ).toFixed(3)
  );

  const spectralSummary = `Fourier decomposition of the ${points.length}-vertex linear signal across ${harmonicCount} partials yields fundamental f₀=${fundamentalHz.toFixed(
    1
  )} Hz, spectral centroid ${spectralCentroidHz.toFixed(0)} Hz, and ${Math.round(
    harmonicRichness * 100
  )}% upper-harmonic richness over ${durationSeconds.toFixed(2)}s playback.`;

  return {
    fundamentalHz,
    spectralCentroidHz,
    durationSeconds,
    harmonicRichness,
    inharmonicitySpread,
    vibrationalDrive,
    bins,
    waveformSamples,
    spectralSummary,
  };
}

let cachedDefaultAudioMesh: RelationalMeshModel | null = null;

export function getDefaultAudioMesh(): RelationalMeshModel {
  if (!cachedDefaultAudioMesh) {
    cachedDefaultAudioMesh = buildRelationalMesh(AUDIO_LEXICON_WORDS, {
      maxOrder: 4,
      alpha: 0.65,
      activeAspects: new Set<AspectType>(ASPECT_ORDER),
    });
  }
  return cachedDefaultAudioMesh;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function clamp01(val: number): number {
  return clamp(val, 0, 1);
}

function harmonicDot(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  const denom = Math.sqrt(magA) * Math.sqrt(magB);
  return denom > 0 ? dot / denom : 0;
}

/**
 * Evaluates closed-mesh relational couplings between SOUND, SIGNAL, TIME, and EXPERIENCE
 * without external audio libraries or synthesis. Computes activated Audio nodes via e^(alpha A)
 * harmonic alignment, query tokens, aspect weights, identity coherence, and speech cadence.
 */
export function evaluateSoundTimeExperience(params: {
  parse: QuestionParseResult;
  targetMesh: RelationalMeshModel;
  audioMesh: RelationalMeshModel;
  enactedPaths: EnactedPath[];
  identityResolution?: IdentityResolutionResult;
  speechRealization?: SpeechRealizationResult;
  dampProfile?: DampProfileResult;
  liveAwareness?: LiveAwarenessCognitionContext | null;
  focusedAudioOverride?: string;
}): {
  focusedAudioWord: string;
  activatedAudioNodes: AudioSignalOutput['activatedAudioNodes'];
  interconnectedAudioPaths: AudioSignalOutput['interconnectedAudioPaths'];
  timeCoupling: number;
  experienceCoupling: number;
  dominantAspect: AspectType;
  polarityContrast: number;
} {
  const {
    parse,
    targetMesh,
    audioMesh,
    enactedPaths,
    identityResolution,
    speechRealization,
    dampProfile,
    liveAwareness,
    focusedAudioOverride,
  } = params;

  const queryTokens = new Set(parse.normalizedTokens);
  const vibAssessment = assessVibrationalComprehension({
    parse,
    targetMesh,
    enactedPaths,
  });
  const matchedVibSet = new Set(vibAssessment.matchedVibrationalTerms);

  const dominantAspect = [...ASPECT_ORDER].sort(
    (a, b) => (parse.aspectWeights[b] ?? 0) - (parse.aspectWeights[a] ?? 0)
  )[0];

  const primaryAnchor = parse.anchoredDefinitionalWords[0];
  const anchorHarmonics = primaryAnchor
    ? targetMesh.signatures[primaryAnchor]?.overallHarmonics ?? []
    : [];

  const scored: Array<{
    word: string;
    category: AudioCategory;
    activation: number;
    meta: AudioWordMeta;
  }> = [];

  for (const w of audioMesh.words) {
    const meta = AUDIO_META_MAP[w.word];
    if (!meta) continue;
    const sig = audioMesh.signatures[w.word];

    let score = 0.16;
    if (queryTokens.has(w.word)) score += 0.34;
    if (focusedAudioOverride === w.word) score += 0.42;
    if (vibAssessment.isVibrationallyConnected && matchedVibSet.has(w.word)) {
      score += 0.32;
    }

    // Aspect alignment between query steering and this Audio node's functional aspect focus
    const aspectWeight = parse.aspectWeights[meta.aspectFocus] ?? 1 / 6;
    score += aspectWeight * 0.65;

    // Harmonic resonance against live target mesh anchor or awareness state
    if (sig && anchorHarmonics.length > 0) {
      const sim = (harmonicDot(sig.overallHarmonics, anchorHarmonics) + 1) * 0.5;
      score += sim * 0.22;
    }

    // Intent & structural condition boosts
    if (parse.isNegated && (meta.linearBehavior === 'zero_crossing' || w.word === 'invert' || w.word === 'contrast' || w.word === 'silence' || w.word === 'without')) {
      score += 0.24;
    }
    if (parse.hasComparison && (w.word === 'contrast' || w.word === 'phase' || w.word === 'crossing' || w.word === 'difference')) {
      score += 0.2;
    }
    if ((parse.intent === 'causal' || parse.intent === 'means') && (meta.linearBehavior === 'rising_ramp' || w.word === 'slope' || w.word === 'signal' || w.word === 'sequence')) {
      score += 0.16;
    }
    if (dampProfile && dampProfile.contextContinuance.carriedTurnCount > 0 && (w.word === 'echo' || w.word === 'memory' || w.word === 'delay' || w.word === 'before' || w.word === 'after')) {
      score += 0.18;
    }
    if (liveAwareness && liveAwareness.autonomousAudioWord === w.word) {
      score += 0.14;
    }

    // Exponential coupling boost from e^(alpha A) reliance
    if (sig && sig.reliantPrimitives.length > 0) {
      score += Math.min(0.15, sig.exponentialOutFlux * 0.05);
    }

    scored.push({
      word: w.word,
      category: meta.category,
      activation: Number(clamp01(score).toFixed(4)),
      meta,
    });
  }

  scored.sort((a, b) => b.activation - a.activation || a.word.localeCompare(b.word));

  // Propagate activation across direct Audio Mesh edges to honor closed-graph resonance
  const propagatedMap = new Map<string, number>();
  for (const item of scored) propagatedMap.set(item.word, item.activation);

  for (const edge of audioMesh.edges) {
    const srcAct = propagatedMap.get(edge.source) ?? 0;
    if (srcAct > 0.35) {
      const prevTgt = propagatedMap.get(edge.target) ?? 0;
      const boost = srcAct * edge.weight * 0.14;
      propagatedMap.set(edge.target, clamp01(prevTgt + boost));
    }
  }

  const activatedAudioNodes = scored
    .map((s) => ({
      word: s.word,
      category: s.category,
      activation: Number((propagatedMap.get(s.word) ?? s.activation).toFixed(3)),
      linearBehavior: s.meta.linearBehavior,
      role: s.meta.role,
    }))
    .sort((a, b) => b.activation - a.activation)
    .slice(0, 14);

  const focusedAudioWord =
    focusedAudioOverride && audioMesh.wordMap[focusedAudioOverride]
      ? focusedAudioOverride
      : activatedAudioNodes[0]?.word ?? 'sound';

  // Build interconnected paths inside Audio Mesh linking top activated concepts
  const focusWords = Array.from(
    new Set([focusedAudioWord, ...activatedAudioNodes.slice(0, 6).map((a) => a.word)])
  ).filter((w) => Boolean(audioMesh.wordMap[w]));

  const interconnectedAudioPaths: AudioSignalOutput['interconnectedAudioPaths'] = [];
  const edgeLookup = new Map<string, Array<{ target: string; weight: number }>>();
  for (const e of audioMesh.edges) {
    let arr = edgeLookup.get(e.source);
    if (!arr) {
      arr = [];
      edgeLookup.set(e.source, arr);
    }
    arr.push({ target: e.target, weight: e.weight });
  }

  for (let i = 1; i < Math.min(focusWords.length, 5); i++) {
    const start = focusedAudioWord;
    const goal = focusWords[i];
    if (start === goal) continue;

    // Unbounded BFS (cycle-safe via visited set) to locate full-depth Audio relational paths
    const queue: Array<{ node: string; path: string[]; weight: number }> = [
      { node: start, path: [start], weight: 1 },
    ];
    const visited = new Set<string>([start]);
    let found: { nodes: string[]; weight: number } | null = null;

    while (queue.length > 0 && !found) {
      const curr = queue.shift()!;
      const neighbors = (edgeLookup.get(curr.node) ?? [])
        .slice()
        .sort((a, b) => b.weight - a.weight);
      for (const nb of neighbors) {
        if (nb.target === goal) {
          found = {
            nodes: [...curr.path, nb.target],
            weight: Number((curr.weight * nb.weight).toFixed(3)),
          };
          break;
        }
        if (!visited.has(nb.target)) {
          visited.add(nb.target);
          queue.push({
            node: nb.target,
            path: [...curr.path, nb.target],
            weight: curr.weight * nb.weight,
          });
        }
      }
    }

    if (found) {
      interconnectedAudioPaths.push({
        from: start,
        to: goal,
        nodes: found.nodes,
        weight: found.weight,
      });
    }
  }

  // Time coupling: driven by temporal nodes + path step richness + cadence complexity
  const timeNodes = activatedAudioNodes.filter((n) => n.category === 'temporal_continuum');
  const expNodes = activatedAudioNodes.filter((n) => n.category === 'experiential_reception');
  const rawTimeMean =
    timeNodes.length > 0
      ? timeNodes.reduce((s, n) => s + n.activation, 0) / timeNodes.length
      : 0.45;
  const rawExpMean =
    expNodes.length > 0
      ? expNodes.reduce((s, n) => s + n.activation, 0) / expNodes.length
      : 0.5;

  const pathSpanBoost = Math.min(0.24, ((enactedPaths && enactedPaths[0]?.nodes.length) ?? 2) * 0.05);
  const continuityBoost = dampProfile
    ? dampProfile.contextContinuance.continuityScore * 0.18
    : 0.08;
  const identityBoost = (identityResolution?.overallCoherence ?? 0.72) * 0.2;
  const speechRhythmBoost = speechRealization
    ? Math.min(0.14, speechRealization.firedRules.length * 0.025)
    : 0.06;

  const timeCoupling = Number(
    clamp01(rawTimeMean * 0.62 + pathSpanBoost + speechRhythmBoost + 0.14).toFixed(3)
  );
  const experienceCoupling = Number(
    clamp01(rawExpMean * 0.58 + identityBoost + continuityBoost + 0.12).toFixed(3)
  );

  const polarityContrast = clamp01(
    (parse.isNegated ? 0.35 : 0.08) +
      (parse.hasComparison ? 0.25 : 0.04) +
      Math.min(0.25, parse.ablatedDefinitionalWords.length * 0.12) +
      (AUDIO_META_MAP[focusedAudioWord]?.linearBehavior === 'zero_crossing' ? 0.28 : 0)
  );

  return {
    focusedAudioWord,
    activatedAudioNodes,
    interconnectedAudioPaths,
    timeCoupling,
    experienceCoupling,
    dominantAspect,
    polarityContrast,
  };
}

/**
 * Constructs a pure piecewise-linear vector signal over normalized time t in [0, 1].
 * Every segment has an explicit constant slope dy/dt, zero-crossing detection,
 * and a parallel linear experiential integration curve E(t).
 * Strictly geometric AI representation: zero audio libraries or synthesis.
 */
export function buildLinearSignalSegments(params: {
  focusedAudioWord: string;
  parse: QuestionParseResult;
  audioMesh: RelationalMeshModel;
  targetMesh: RelationalMeshModel;
  activatedAudioNodes: AudioSignalOutput['activatedAudioNodes'];
  timeCoupling: number;
  experienceCoupling: number;
  polarityContrast: number;
  identityResolution?: IdentityResolutionResult;
  speechRealization?: SpeechRealizationResult;
  dampProfile?: DampProfileResult;
  liveAwareness?: LiveAwarenessCognitionContext | null;
}): {
  points: LinearSignalPoint[];
  segments: LinearSignalSegment[];
  dominantLinearMode: string;
  metrics: AudioSignalOutput['metrics'];
} {
  const {
    focusedAudioWord,
    parse,
    audioMesh,
    activatedAudioNodes,
    timeCoupling,
    experienceCoupling,
    polarityContrast,
    identityResolution,
    speechRealization,
    dampProfile,
    liveAwareness,
  } = params;

  const focusMeta = AUDIO_META_MAP[focusedAudioWord] ?? AUDIO_META_MAP['sound'];
  const focusSig = audioMesh.signatures[focusedAudioWord];
  const harmonics = focusSig?.overallHarmonics ?? [];

  const coherence = identityResolution?.overallCoherence ?? liveAwareness?.coherenceIndex ?? 0.74;
  const isNegated = parse.isNegated || parse.ablatedDefinitionalWords.length > 0;
  const hasEchoReturn =
    focusedAudioWord === 'echo' ||
    focusedAudioWord === 'memory' ||
    focusedAudioWord === 'return' ||
    (dampProfile?.contextContinuance.referencesResolved.length ?? 0) > 0;

  const anchors = parse.anchoredDefinitionalWords;
  const slotWords: Array<{ slot: string; anchor: string | null }> = speechRealization
    ? [
        { slot: 'onset', anchor: anchors[0] ?? null },
        { slot: 'subject', anchor: speechRealization.slots.subject || anchors[0] || null },
        { slot: 'verb', anchor: speechRealization.slots.verb || null },
        {
          slot: 'mediator',
          anchor: speechRealization.slots.mediator || anchors[1] || null,
        },
        {
          slot: 'object',
          anchor: speechRealization.slots.object || anchors[anchors.length - 1] || null,
        },
        { slot: 'constraint', anchor: speechRealization.slots.constraint || null },
        { slot: 'cadence', anchor: anchors[0] ?? null },
        { slot: 'release', anchor: null },
      ]
    : [
        { slot: 'onset', anchor: anchors[0] ?? null },
        { slot: 'rise', anchor: anchors[0] ?? null },
        { slot: 'peak', anchor: anchors[1] ?? anchors[0] ?? null },
        { slot: 'contrast', anchor: parse.ablatedDefinitionalWords[0] ?? null },
        { slot: 'sustain', anchor: anchors[1] ?? null },
        { slot: 'echo', anchor: anchors[0] ?? null },
        { slot: 'decay', anchor: null },
        { slot: 'release', anchor: null },
      ];

  // Build 9 ordered linear vertices across t = [0.00 ... 1.00]
  // Spacing reflects temporal tension: denser early if onset-focused, spaced if rhythmic/echo
  const rawSteps = [0.0, 0.11, 0.24, 0.39, 0.54, 0.69, 0.81, 0.91, 1.0];
  const shiftBias = (timeCoupling - 0.5) * 0.04;
  const tCoords = rawSteps.map((t, idx) => {
    if (idx === 0) return 0;
    if (idx === rawSteps.length - 1) return 1;
    const harmonicJitter = harmonics[idx % Math.max(1, harmonics.length)] ?? 0;
    return Number(
      clamp(t + shiftBias + (harmonicJitter - 0.5) * 0.025, t - 0.035, t + 0.035).toFixed(3)
    );
  });
  // Ensure strict monotonic t_0 < t_1 < ... < t_8
  for (let i = 1; i < tCoords.length; i++) {
    if (tCoords[i] <= tCoords[i - 1] + 0.03) {
      tCoords[i] = Number(Math.min(0.99, tCoords[i - 1] + 0.04).toFixed(3));
    }
  }
  tCoords[tCoords.length - 1] = 1;

  // Derive deterministic signed amplitudes at each vertex based on linearBehavior & cognitive state
  const h = (idx: number): number => {
    if (harmonics.length === 0) return 0.5;
    return clamp01(harmonics[idx % harmonics.length]);
  };

  let rawAmps: number[];
  const scale = clamp(0.55 + coherence * 0.38, 0.45, 0.96);

  switch (focusMeta.linearBehavior) {
    case 'zero_crossing':
      rawAmps = [
        0.0,
        0.62 * scale,
        -0.58 * scale,
        0.78 * scale,
        -0.72 * scale,
        0.48 * scale,
        -0.36 * scale,
        0.18 * scale,
        0.0,
      ];
      break;
    case 'plateau_hold':
      rawAmps = [
        0.0,
        0.54 * scale,
        0.68 * scale,
        0.68 * scale,
        0.66 * scale,
        0.66 * scale,
        0.62 * scale,
        0.28 * scale,
        0.0,
      ];
      break;
    case 'rising_ramp':
      rawAmps = [
        0.0,
        0.16 * scale,
        0.34 * scale,
        0.52 * scale,
        0.71 * scale,
        0.88 * scale,
        0.92 * scale,
        0.42 * scale,
        0.0,
      ];
      break;
    case 'falling_ramp':
      rawAmps = [
        0.0,
        0.88 * scale,
        0.72 * scale,
        0.54 * scale,
        0.36 * scale,
        0.18 * scale,
        0.04 * scale,
        -0.16 * scale,
        0.0,
      ];
      break;
    case 'envelope_decay':
      rawAmps = [
        0.0,
        0.92 * scale,
        0.64 * scale,
        0.52 * scale,
        0.38 * scale,
        0.44 * scale * (hasEchoReturn ? 1.15 : 0.75),
        0.24 * scale,
        0.1 * scale,
        0.0,
      ];
      break;
    case 'peak_vertex':
      rawAmps = [
        0.0,
        0.28 * scale,
        0.95 * scale,
        0.42 * scale,
        -0.28 * scale * (isNegated ? 1.4 : 0.7),
        0.64 * scale,
        0.32 * scale,
        0.12 * scale,
        0.0,
      ];
      break;
    case 'composite_trace':
    default:
      rawAmps = [
        0.0,
        (0.45 + h(0) * 0.42) * scale,
        (0.68 + h(1) * 0.26) * scale,
        (isNegated ? -0.52 - h(2) * 0.25 : 0.34 + h(2) * 0.35) * scale,
        (0.62 + h(3) * 0.3) * scale,
        (hasEchoReturn ? 0.56 : 0.4 + h(4) * 0.28) * scale,
        (parse.hasComparison ? -0.34 : 0.28 + h(5) * 0.24) * scale,
        0.14 * scale,
        0.0,
      ];
      break;
  }

  // Silence or negation sculpts explicit zero/inverted notches
  if (focusedAudioWord === 'silence' || focusedAudioWord === 'silent' || focusedAudioWord === 'rest' || focusedAudioWord === 'stillness') {
    rawAmps = [0, 0.08, 0.04, 0, 0, 0, -0.04, 0, 0];
  } else if (isNegated && focusMeta.linearBehavior !== 'zero_crossing') {
    // Invert the constraint region to reflect privative / "without" structural polarity
    rawAmps[4] = -Math.abs(rawAmps[4]) * 0.85;
    rawAmps[5] = Math.abs(rawAmps[5]) * 0.58;
  }

  // Modulate subtle harmonic signature offsets while keeping clean piecewise geometry
  const amps = rawAmps.map((val, idx) => {
    if (idx === 0 || idx === rawAmps.length - 1) return 0;
    const aspectKey = ASPECT_ORDER[idx % ASPECT_ORDER.length];
    const aspPull = ((parse.aspectWeights[aspectKey] ?? 1 / 6) - 1 / 6) * 0.55;
    const harmonicPull = (h(idx) - 0.5) * 0.14;
    return Number(clamp(val + aspPull + harmonicPull, -0.98, 0.98).toFixed(3));
  });

  // Assign Audio Mesh nodes & aspects to each vertex
  const cycleNodes = activatedAudioNodes.slice(0, 8).map((n) => n.word);
  while (cycleNodes.length < 9) {
    cycleNodes.push(focusedAudioWord);
  }

  // Build points + running experiential retention E(t)
  const points: LinearSignalPoint[] = [];
  let runningExp = 0;

  for (let i = 0; i < tCoords.length; i++) {
    const dt = i === 0 ? 0 : tCoords[i] - tCoords[i - 1];
    const absAmp = Math.abs(amps[i]);
    if (i > 0) {
      // Linear leaky experiential integration: remembers previous energy while absorbing present amplitude
      const decay = Math.max(0.45, 0.86 - dt * (1.2 - experienceCoupling * 0.65));
      runningExp = clamp01(runningExp * decay + absAmp * (0.42 + experienceCoupling * 0.35));
    } else {
      runningExp = 0.08;
    }

    const nodeWord = i === 0 ? 'onset' : i === tCoords.length - 1 ? 'silence' : cycleNodes[(i - 1) % cycleNodes.length];
    const resolvedNode = audioMesh.wordMap[nodeWord] ? nodeWord : focusedAudioWord;
    const nodeMeta = AUDIO_META_MAP[resolvedNode] ?? focusMeta;
    const slotInfo = slotWords[Math.min(i, slotWords.length - 1)];

    points.push({
      index: i,
      t: tCoords[i],
      amplitude: amps[i],
      experience: Number(runningExp.toFixed(3)),
      audioNode: resolvedNode,
      definitionalAnchor: slotInfo.anchor,
      aspect: nodeMeta.aspectFocus,
      label: slotInfo.slot,
      isZeroCrossing:
        i > 0 &&
        ((amps[i - 1] > 0.02 && amps[i] < -0.02) ||
          (amps[i - 1] < -0.02 && amps[i] > 0.02)),
    });
  }

  // Build explicit linear segments connecting vertex i -> i + 1
  const segments: LinearSignalSegment[] = [];
  let slopeSum = 0;
  let polarityCrossings = 0;
  let nearSilentSegments = 0;

  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const dt = Math.max(0.01, p1.t - p0.t);
    const dy = p1.amplitude - p0.amplitude;
    const slope = Number((dy / dt).toFixed(3));
    const crossesZero =
      (p0.amplitude > 0.02 && p1.amplitude < -0.02) ||
      (p0.amplitude < -0.02 && p1.amplitude > 0.02);

    if (crossesZero) polarityCrossings++;
    slopeSum += Math.abs(slope);
    if (Math.abs(p0.amplitude) < 0.06 && Math.abs(p1.amplitude) < 0.06) {
      nearSilentSegments++;
    }

    const direction: LinearSignalSegment['direction'] = crossesZero
      ? 'invert'
      : Math.abs(slope) < 0.22
      ? 'hold'
      : slope > 0
      ? 'rise'
      : 'fall';

    const segNode = p1.audioNode;
    const anchorPart = p1.definitionalAnchor ? ` anchoring "${p1.definitionalAnchor}"` : '';
    const directionPhrase =
      direction === 'invert'
        ? `Polarity inversion crossing (m=${slope >= 0 ? '+' : ''}${slope.toFixed(2)})`
        : direction === 'rise'
        ? `Rising linear slope (m=+${slope.toFixed(2)})`
        : direction === 'fall'
        ? `Falling cadence slope (m=${slope.toFixed(2)})`
        : `Steady experiential plateau (m=${slope >= 0 ? '+' : ''}${slope.toFixed(2)})`;

    segments.push({
      index: i,
      tStart: p0.t,
      tEnd: p1.t,
      yStart: p0.amplitude,
      yEnd: p1.amplitude,
      slope,
      expStart: p0.experience,
      expEnd: p1.experience,
      direction,
      crossesZero,
      audioNode: segNode,
      definitionalAnchor: p1.definitionalAnchor,
      aspect: p1.aspect,
      linearPrinciple: `${directionPhrase} via [${segNode}]${anchorPart} over t=[${p0.t.toFixed(
        2
      )}, ${p1.t.toFixed(2)}]; E(t)→${Math.round(p1.experience * 100)}%.`,
    });
  }

  const meanSlopeMagnitude = Number((slopeSum / Math.max(1, segments.length)).toFixed(3));
  const silenceRatio = Number((nearSilentSegments / Math.max(1, segments.length)).toFixed(3));
  const experientialRetention = Number(
    (
      points.reduce((acc, p) => acc + p.experience, 0) / Math.max(1, points.length)
    ).toFixed(3)
  );

  // Linear Clarity: high coherence + balanced dynamic range without chaotic noise
  const linearClarityIndex = Number(
    clamp01(
      coherence * 0.45 +
        (1 - silenceRatio * 0.5) * 0.25 +
        clamp01(meanSlopeMagnitude / 4.5) * 0.15 +
        experienceCoupling * 0.15
    ).toFixed(3)
  );

  let dominantLinearMode = 'Piecewise Harmonic Signal Trace';
  if (silenceRatio >= 0.45) {
    dominantLinearMode = 'Quiet Baseline Silence Field';
  } else if (polarityCrossings >= 2 || polarityContrast >= 0.45) {
    dominantLinearMode = 'Polarity-Inverting Contrastive Ramp';
  } else if (focusMeta.linearBehavior === 'plateau_hold') {
    dominantLinearMode = 'Sustained Experiential Plateau';
  } else if (focusMeta.linearBehavior === 'envelope_decay') {
    dominantLinearMode = 'Attenuating Echo & Memory Decay';
  } else if (focusMeta.linearBehavior === 'rising_ramp') {
    dominantLinearMode = 'Ascent-to-Emphasis Linear Ramp';
  } else if (focusMeta.linearBehavior === 'peak_vertex') {
    dominantLinearMode = 'Impulsive Vertex Salience Pulse';
  }

  return {
    points,
    segments,
    dominantLinearMode,
    metrics: {
      timeCoupling,
      experienceCoupling,
      linearClarityIndex,
      meanSlopeMagnitude,
      polarityCrossings,
      experientialRetention,
      silenceRatio,
    },
  };
}

/**
 * Full AI Linear Audio Output calculation combining sound/signal ontology, time ordering,
 * experiential integration, and piecewise-linear graphic geometry.
 */
export function computeAudioSignalOutput(params: {
  parse: QuestionParseResult;
  targetMesh: RelationalMeshModel;
  audioMesh: RelationalMeshModel;
  enactedPaths: EnactedPath[];
  identityResolution?: IdentityResolutionResult;
  speechRealization?: SpeechRealizationResult;
  dampProfile?: DampProfileResult;
  liveAwareness?: LiveAwarenessCognitionContext | null;
  focusedAudioOverride?: string;
}): AudioSignalOutput {
  const evalRes = evaluateSoundTimeExperience(params);
  const segRes = buildLinearSignalSegments({
    focusedAudioWord: evalRes.focusedAudioWord,
    parse: params.parse,
    audioMesh: params.audioMesh,
    targetMesh: params.targetMesh,
    activatedAudioNodes: evalRes.activatedAudioNodes,
    timeCoupling: evalRes.timeCoupling,
    experienceCoupling: evalRes.experienceCoupling,
    polarityContrast: evalRes.polarityContrast,
    identityResolution: params.identityResolution,
    speechRealization: params.speechRealization,
    dampProfile: params.dampProfile,
    liveAwareness: params.liveAwareness,
  });

  const focusMeta = AUDIO_META_MAP[evalRes.focusedAudioWord] ?? AUDIO_META_MAP['sound'];
  const peakSeg = [...segRes.segments].sort(
    (a, b) => Math.abs(b.slope) - Math.abs(a.slope)
  )[0];
  const anchors = params.parse.anchoredDefinitionalWords;
  const anchorSummary = anchors.length > 0 ? anchors.slice(0, 3).join(' → ') : evalRes.focusedAudioWord;

  const vibrationalConnection = assessVibrationalComprehension({
    parse: params.parse,
    targetMesh: params.targetMesh,
    enactedPaths: params.enactedPaths,
  });

  const spectralResponse = computeSpectralConversionFromLinearSignal({
    points: segRes.points,
    dominantAspect: evalRes.dominantAspect,
    metrics: segRes.metrics,
    vibrationalConnection,
    audioMesh: params.audioMesh,
    focusedAudioWord: evalRes.focusedAudioWord,
  });

  const aiUnderstandingStatement = `Linear AI Signal ("${segRes.dominantLinearMode}") models [${anchorSummary}] as ${segRes.segments.length} connected straight segments across normalized time t∈[0,1]: ${
    peakSeg
      ? `peak transition m=${peakSeg.slope >= 0 ? '+' : ''}${peakSeg.slope.toFixed(2)} at [${peakSeg.audioNode}]`
      : 'steady equilibrium'
  }, ${segRes.metrics.polarityCrossings} polarity zero-crossing(s), and ${Math.round(
    segRes.metrics.experientialRetention * 100
  )}% retained experiential envelope E(t)—converted via 16-partial Fourier analysis to ${spectralResponse.fundamentalHz.toFixed(
    0
  )} Hz (centroid ${spectralResponse.spectralCentroidHz.toFixed(0)} Hz) representational spectral audio.`;

  const timeExperienceNarrative = `Relative to Time (${Math.round(
    evalRes.timeCoupling * 100
  )}% coupling): ${focusMeta.timePrinciple} Relative to Experience (${Math.round(
    evalRes.experienceCoupling * 100
  )}% coupling): ${focusMeta.experiencePrinciple}`;

  const highlightedAudioWords = Array.from(
    new Set([
      evalRes.focusedAudioWord,
      ...evalRes.activatedAudioNodes.slice(0, 8).map((n) => n.word),
      ...segRes.segments.map((s) => s.audioNode),
    ])
  ).filter((w) => Boolean(params.audioMesh.wordMap[w]));

  const highlightedDefinitionalWords = Array.from(
    new Set([
      ...anchors,
      ...segRes.segments
        .map((s) => s.definitionalAnchor)
        .filter((w): w is string => Boolean(w && params.targetMesh.wordMap[w])),
    ])
  );

  return {
    focusedAudioWord: evalRes.focusedAudioWord,
    queryOrSubject: params.parse.rawQuestion,
    dominantLinearMode: segRes.dominantLinearMode,
    aiUnderstandingStatement,
    timeExperienceNarrative,
    temporalSpanLabel: `${segRes.segments.length} linear segments · Δt=[0.00→1.00] · ${ASPECT_META[evalRes.dominantAspect].label}`,
    metrics: segRes.metrics,
    points: segRes.points,
    segments: segRes.segments,
    activatedAudioNodes: evalRes.activatedAudioNodes,
    interconnectedAudioPaths: evalRes.interconnectedAudioPaths,
    highlightedAudioWords,
    highlightedDefinitionalWords,
    vibrationalConnection,
    spectralResponse,
  };
}

/**
 * Interactive Probe for the Audio Output Mesh View.
 * Computes the AI's linear graphic signal for a focused Audio node (plus optional comparison node)
 * bound to a natural inquiry or concept probe.
 */
export function probeAudioNode(
  focusedAudioWord: string,
  probeInput: string,
  targetMesh: RelationalMeshModel,
  audioMesh: RelationalMeshModel,
  sysModel: RelationalMeshModel,
  behaviorsMesh: RelationalMeshModel,
  enactFn: (
    question: string,
    target: RelationalMeshModel,
    sys: RelationalMeshModel,
    beh: RelationalMeshModel,
    priorContext?: DampExchangeContext | null
  ) => SystemEnactmentResult,
  compareAudioWord?: string | null,
  activeExchangeContext?: DampExchangeContext | null
): AudioProbeResult {
  const audioNeighbor =
    compareAudioWord && compareAudioWord !== focusedAudioWord
      ? compareAudioWord
      : audioMesh.edges
          .filter((e) => e.source === focusedAudioWord && e.target !== focusedAudioWord)
          .sort((a, b) => b.normalizedWeight - a.normalizedWeight)[0]?.target;
  const effectiveInput =
    probeInput.trim() ||
    activeExchangeContext?.priorQuestions[activeExchangeContext.priorQuestions.length - 1] ||
    (audioNeighbor
      ? `How does ${focusedAudioWord} relate to ${audioNeighbor}?`
      : `What is ${focusedAudioWord}?`);

  const enactment = enactFn(
    effectiveInput,
    targetMesh,
    sysModel,
    behaviorsMesh,
    activeExchangeContext ?? null
  );

  const signalOutput = computeAudioSignalOutput({
    parse: enactment.parse,
    targetMesh,
    audioMesh,
    enactedPaths: enactment.enactedPaths,
    identityResolution: enactment.identityResolution,
    speechRealization: enactment.speechRealization,
    dampProfile: enactment.dampProfile,
    focusedAudioOverride: audioMesh.wordMap[focusedAudioWord] ? focusedAudioWord : undefined,
  });

  const compareSignalOutput =
    compareAudioWord &&
    compareAudioWord !== focusedAudioWord &&
    audioMesh.wordMap[compareAudioWord]
      ? computeAudioSignalOutput({
          parse: enactment.parse,
          targetMesh,
          audioMesh,
          enactedPaths: enactment.enactedPaths,
          identityResolution: enactment.identityResolution,
          speechRealization: enactment.speechRealization,
          dampProfile: enactment.dampProfile,
          focusedAudioOverride: compareAudioWord,
        })
      : null;

  const highlightedAudioWords = Array.from(
    new Set([focusedAudioWord, ...signalOutput.highlightedAudioWords])
  ).filter((w) => Boolean(audioMesh.wordMap[w]));

  const hSet = new Set(highlightedAudioWords);
  const highlightedEdges = audioMesh.edges
    .filter((e) => hSet.has(e.source) && hSet.has(e.target))
    .slice(0, 26)
    .map((e) => `${e.source}->${e.target}`);

  return {
    probeInput: effectiveInput,
    focusedAudioWord: audioMesh.wordMap[focusedAudioWord]
      ? focusedAudioWord
      : signalOutput.focusedAudioWord,
    compareAudioWord: compareAudioWord && audioMesh.wordMap[compareAudioWord] ? compareAudioWord : null,
    signalOutput,
    compareSignalOutput,
    enactment,
    highlightedAudioWords,
    highlightedDefinitionalWords: signalOutput.highlightedDefinitionalWords,
    highlightedEdges,
  };
}
