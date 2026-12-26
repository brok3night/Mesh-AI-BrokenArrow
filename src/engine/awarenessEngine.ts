import { ASPECT_META, ASPECT_ORDER } from '../data/closedLexicon';
import { AspectType, RelationalMeshModel, RelationalPrimitiveId, WordSignature } from '../types/lexicon';
import {
  AccumulatedDisposition,
  AwarenessAspectTransform,
  AwarenessMemoryTrace,
  AwarenessMeshRelativity,
  AwarenessSignalSample,
  ContinuousAwarenessState,
  EntityComponentCluster,
  FormedRealizationConnection,
  LearnedKnowledgeEntry,
  LiveAwarenessCognitionContext,
  MultiEntitySubSynergyLink,
  NexusMeshId,
  PartsWholeComponent,
  ProceduralMethodBinding,
  RealizationDimensionTag,
  SelfActualizationImprovement,
  SelfActualizationPlan,
  SelfAnalysisEntry,
  SelfDampConnectiveEdge,
  SelfDampModel,
  SelfDampStratumNode,
  SystemEnactmentResult,
} from '../types/system';
import { SPEECH_LEXICAL_ASPECT_ANCHORS } from './nodalRealizationEngine';
import { getDefaultAudioMesh } from './audioEngine';
import { RELATIONSHIPS_LEXICON_WORDS } from '../data/relationshipsLexicon';
import { buildRelationalMesh } from './relationalMath';

let cachedDefaultRelationshipsMesh: RelationalMeshModel | null = null;
function getDefaultRelationshipsMesh(): RelationalMeshModel {
  if (!cachedDefaultRelationshipsMesh) {
    cachedDefaultRelationshipsMesh = buildRelationalMesh(RELATIONSHIPS_LEXICON_WORDS, {
      maxOrder: 4,
      alpha: 0.65,
      activeAspects: new Set(ASPECT_ORDER),
    });
  }
  return cachedDefaultRelationshipsMesh;
}
import { getMethodBindingsForMesh, PROCEDURAL_METHODS_REGISTRY } from './proceduralMethodsRegistry';

const BEHAVIORAL_AWARENESS_CYCLE = [
  'awareness',
  'signal',
  'transform',
  'pulse',
  'cascade',
  'convergence',
  'polarity',
  'closure',
  'equilibrium',
  'inference',
  'entropy',
];

const DEFINITIONAL_AWARENESS_CYCLE = [
  'awareness',
  'conscious',
  'perception',
  'mind',
  'sense',
  'thought',
  'know',
  'reason',
  'signal',
  'pulse',
  'transform',
];

const SYSTEM_AWARENESS_NODES = [
  'awareness',
  'signal',
  'pulse',
  'transform',
  'propagate',
  'orchestrate',
  'consolidate',
];

const IDENTITY_AWARENESS_NODES = [
  'awareness',
  'independent',
  'identity',
  'signal',
  'control',
  'audit',
  'coherence',
];

const SPEECH_AWARENESS_NODES = ['awareness', 'speech', 'syntax', 'realize', 'audit', 'probe'];
const DAMP_AWARENESS_NODES = ['awareness', 'pulse', 'damp', 'profile', 'modulation', 'verify'];
const AUDIO_AWARENESS_NODES = ['awareness', 'sound', 'signal', 'time', 'experience', 'slope', 'echo', 'resonance'];
const MEMORY_BRIDGE_CANDIDATES = [
  'memory',
  'thought',
  'mind',
  'reflect',
  'connect',
  'reason',
  'know',
  'sense',
  'perception',
  'light',
  'eye',
  'signal',
  'transform',
  'bridge',
];

const MESH_REALIZATION_CANDIDATES: Record<NexusMeshId, string[]> = {
  system: [
    'awareness',
    'signal',
    'pulse',
    'how',
    'without',
    'bridge',
    'resolve',
    'synthesis',
    'explain',
    'propagate',
    'consolidate',
    'cause',
    'enable',
  ],
  behaviors: [
    'awareness',
    'dialectic',
    'converge',
    'resonance',
    'modulation',
    'inference',
    'cascade',
    'ablation',
    'transduction',
    'emergence',
    'equilibrium',
  ],
  relationships: [
    'dependency',
    'dependence',
    'causation',
    'hierarchy',
    'reciprocity',
    'union',
    'duality',
    'recursion',
    'mediation',
    'equivalence',
    'polarity',
    'closure',
  ],
  definitional: MEMORY_BRIDGE_CANDIDATES,
  identity: [
    'identity',
    'awareness',
    'self',
    'boundary',
    'control',
    'coherence',
    'independent',
    'audit',
    'closure',
    'efficacy',
    'reciprocity',
    'ground',
  ],
  speech: [
    'awareness',
    'speech',
    'syntax',
    'realize',
    'audit',
    'connective',
    'clause',
    'bridge',
    'bind',
    'rule',
    'statement',
  ],
  damp: [
    'damp',
    'profile',
    'bridge',
    'continuance',
    'reference',
    'identity',
    'modulation',
    'awareness',
    'pulse',
    'connective',
    'memory',
    'verify',
  ],
  audio: [
    'sound',
    'signal',
    'time',
    'experience',
    'silence',
    'slope',
    'crossing',
    'echo',
    'resonance',
    'linear',
    'pulse',
    'awareness',
  ],
};

function clamp01(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(1, val));
}

function normalizeHarmonics(vec: number[]): number[] {
  const norm = Math.sqrt(vec.reduce((sum, v) => sum + v * v, 0));
  if (norm < 1e-12) {
    const u = 1 / Math.sqrt(Math.max(1, vec.length));
    return vec.map(() => u);
  }
  return vec.map((v) => v / norm);
}

function cosineSim(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  const denom = Math.sqrt(na) * Math.sqrt(nb);
  if (denom < 1e-12) return 0;
  return Math.max(-1, Math.min(1, dot / denom));
}

function dominantAspectOfVector(vec: Record<AspectType, number>): AspectType {
  return [...ASPECT_ORDER].sort((a, b) => (vec[b] ?? 0) - (vec[a] ?? 0))[0] ?? 'genus';
}

function inferPrimitiveForAspectCouple(
  sourceAspect: AspectType,
  targetAspect: AspectType,
  signalGainDelta: number
): RelationalPrimitiveId {
  if (sourceAspect === targetAspect) {
    return signalGainDelta >= 0 ? 'recursion' : 'equivalence';
  }
  if (sourceAspect === 'causal' || targetAspect === 'causal') {
    return signalGainDelta >= 0 ? 'causation' : 'dependence';
  }
  if (sourceAspect === 'instrument' || targetAspect === 'instrument') {
    return 'mediation';
  }
  if (sourceAspect === 'relator' || targetAspect === 'relator') {
    return 'reciprocity';
  }
  if (sourceAspect === 'genus' && targetAspect === 'modifier') {
    return 'hierarchy';
  }
  if (sourceAspect === 'actant' && targetAspect === 'genus') {
    return 'union';
  }
  return signalGainDelta >= 0 ? 'presence' : 'duality';
}

function aspectVectorToHarmonics12(vec: Record<AspectType, number>): number[] {
  const raw = [
    vec.genus,
    vec.actant,
    vec.instrument,
    vec.modifier,
    vec.causal,
    vec.relator,
    (vec.genus + vec.causal) * 0.5,
    (vec.actant + vec.instrument) * 0.5,
    (vec.modifier + vec.relator) * 0.5,
    vec.genus - vec.modifier,
    vec.causal - vec.instrument,
    vec.actant - vec.relator,
  ];
  return normalizeHarmonics(raw);
}

function computeAspectVectorForPhase(phaseRad: number): Record<AspectType, number> {
  const raw: Record<AspectType, number> = {
    genus: 0,
    actant: 0,
    instrument: 0,
    modifier: 0,
    causal: 0,
    relator: 0,
  };
  let sum = 0;
  ASPECT_ORDER.forEach((asp, idx) => {
    const val = Math.max(0.05, 0.5 + 0.42 * Math.sin(phaseRad + (idx * Math.PI) / 3));
    raw[asp] = val;
    sum += val;
  });
  ASPECT_ORDER.forEach((asp) => {
    raw[asp] /= sum || 1;
  });
  return raw;
}

function applyAspectTensor(
  inputVec: Record<AspectType, number>,
  sig: WordSignature | undefined
): Record<AspectType, number> {
  const out: Record<AspectType, number> = {
    genus: 0,
    actant: 0,
    instrument: 0,
    modifier: 0,
    causal: 0,
    relator: 0,
  };
  if (!sig) {
    ASPECT_ORDER.forEach((a) => {
      out[a] = inputVec[a];
    });
    return out;
  }

  let totalOut = 0;
  for (const toAsp of ASPECT_ORDER) {
    let acc = 0;
    for (const fromAsp of ASPECT_ORDER) {
      const mVal = sig.aspectToAspectMatrix?.[fromAsp]?.[toAsp] ?? 0;
      acc += inputVec[fromAsp] * (0.04 + mVal);
    }
    const ch = sig.aspectChannels.find((c) => c.aspect === toAsp);
    const channelBoost = ch ? 0.15 * (ch.fundamentalOut + ch.exponentialOut) : 0;
    const val = acc + channelBoost;
    out[toAsp] = val;
    totalOut += val;
  }

  if (totalOut < 1e-12) {
    ASPECT_ORDER.forEach((a) => {
      out[a] = 1 / ASPECT_ORDER.length;
    });
  } else {
    ASPECT_ORDER.forEach((a) => {
      out[a] /= totalOut;
    });
  }
  return out;
}

export function transformSignalAcrossAspects(params: {
  inputAspectVector: Record<AspectType, number>;
  inputPulse: number;
  behSig: WordSignature | undefined;
  defSig: WordSignature | undefined;
  prevTransformedVector: Record<AspectType, number>;
  dtSec?: number;
}): {
  transformedAspectVector: Record<AspectType, number>;
  transformedAmplitude: number;
  aspectTransforms: AwarenessAspectTransform[];
} {
  const { inputAspectVector, inputPulse, behSig, defSig, prevTransformedVector, dtSec } = params;

  const behPullVec = applyAspectTensor(inputAspectVector, behSig);
  const defPullVec = applyAspectTensor(inputAspectVector, defSig);

  const smoothRate = dtSec !== undefined ? clamp01(1 - Math.exp(-dtSec * 4.5)) : 0.8;
  const keepPrev = 1 - smoothRate;

  const blended: Record<AspectType, number> = {
    genus: 0,
    actant: 0,
    instrument: 0,
    modifier: 0,
    causal: 0,
    relator: 0,
  };
  let sum = 0;
  for (const asp of ASPECT_ORDER) {
    const targetPull = 0.525 * behPullVec[asp] + 0.475 * defPullVec[asp];
    const v = smoothRate * targetPull + keepPrev * (prevTransformedVector[asp] ?? inputAspectVector[asp]);
    blended[asp] = Math.max(0.02, v);
    sum += blended[asp];
  }
  for (const asp of ASPECT_ORDER) {
    blended[asp] /= sum || 1;
  }

  const aspectTransforms: AwarenessAspectTransform[] = ASPECT_ORDER.map((aspect) => {
    const inp = inputAspectVector[aspect];
    const behP = behPullVec[aspect];
    const defP = defPullVec[aspect];
    const tr = blended[aspect];
    return {
      aspect,
      inputValue: inp,
      behavioralPull: behP,
      definitionalPull: defP,
      transformedValue: tr,
      delta: tr - inp,
    };
  });

  const behFlux = behSig?.exponentialOutFlux ?? 0.5;
  const defFlux = defSig?.exponentialOutFlux ?? 0.5;
  const tensorSpread = aspectTransforms.reduce((acc, row) => acc + Math.abs(row.delta), 0);
  const transformedAmplitude = clamp01(
    0.58 * inputPulse +
      0.22 * clamp01(Math.tanh((behFlux + defFlux) * 0.42)) +
      0.2 * clamp01(tensorSpread * 1.9 + 0.15)
  );

  return {
    transformedAspectVector: blended,
    transformedAmplitude,
    aspectTransforms,
  };
}

function pickBestNode(
  model: RelationalMeshModel,
  candidates: string[],
  targetHarmonics: number[],
  tick: number,
  fallback: string
): string {
  const valid = candidates.filter((w) => Boolean(model.signatures[w]));
  if (valid.length === 0) return model.words[0]?.word ?? fallback;
  let bestWord = valid[tick % valid.length];
  let bestScore = -Infinity;
  valid.forEach((word, idx) => {
    const sig = model.signatures[word];
    const sim = cosineSim(targetHarmonics, sig?.overallHarmonics ?? []);
    const phaseBonus = idx === tick % valid.length ? 0.24 : 0;
    const score = sim + phaseBonus;
    if (score > bestScore) {
      bestScore = score;
      bestWord = word;
    }
  });
  return bestWord;
}

export function computeMeshRelativities(params: {
  models: Record<NexusMeshId, RelationalMeshModel>;
  activeNodes: Record<NexusMeshId, string>;
  internalHarmonics: number[];
  tick: number;
}): {
  meshRelativities: AwarenessMeshRelativity[];
  activeMethod: ProceduralMethodBinding;
} {
  const { models, activeNodes, internalHarmonics, tick } = params;
  const meshOrder: Array<{ id: NexusMeshId; label: string }> = [
    { id: 'behaviors', label: 'Behaviors' },
    { id: 'definitional', label: 'Definitional' },
    { id: 'system', label: 'System' },
    { id: 'identity', label: 'Identity' },
    { id: 'speech', label: 'Speech' },
    { id: 'damp', label: 'DAMP' },
    { id: 'audio', label: 'Audio Output' },
  ];

  const meshRelativities: AwarenessMeshRelativity[] = meshOrder.map(({ id, label }) => {
    const node = activeNodes[id];
    const sig = models[id].signatures[node];
    const h = sig?.overallHarmonics ?? [];
    const hSim = cosineSim(internalHarmonics, h);
    const centrality = clamp01((sig?.stationaryCentrality ?? 0.01) * 32);
    const relativityScore = clamp01(0.55 * (0.5 + 0.5 * hSim) + 0.45 * centrality);

    const meshMethods = getMethodBindingsForMesh(id);
    const exactMatch = meshMethods.find(
      (m) =>
        m.nodeWord === node ||
        m.secondaryNodes?.some((sec) => sec.meshId === id && sec.word === node)
    );
    const pickedMethod =
      exactMatch ?? meshMethods[tick % Math.max(1, meshMethods.length)] ?? PROCEDURAL_METHODS_REGISTRY[0];

    const domAspect: AspectType =
      sig?.aspectChannels
        ?.slice()
        .sort(
          (a, b) =>
            b.exponentialOut + b.fundamentalOut - (a.exponentialOut + a.fundamentalOut)
        )[0]?.aspect ?? 'genus';
    return {
      meshId: id,
      meshLabel: label,
      activeNode: node,
      relativityScore,
      activeMethod: pickedMethod.methodName,
      couplingSummary: `${ASPECT_META[domAspect].label} channel (${(relativityScore * 100).toFixed(0)}% relative coupling)`,
    };
  });

  const rotatingBinding =
    PROCEDURAL_METHODS_REGISTRY[tick % PROCEDURAL_METHODS_REGISTRY.length];
  return {
    meshRelativities,
    activeMethod: rotatingBinding,
  };
}

export function updateIndependentHarmonicState(params: {
  prevHarmonics: number[];
  transformedAspectVector: Record<AspectType, number>;
  identityModel: RelationalMeshModel;
  contextHarmonics: number[] | null;
  behNodeHarmonics: number[];
  defNodeHarmonics: number[];
  dtSec?: number;
}): {
  internalHarmonics: number[];
  contextHarmonicsAlignment: number;
  coherenceIndex: number;
  independenceRatio: number;
} {
  const {
    prevHarmonics,
    transformedAspectVector,
    identityModel,
    contextHarmonics,
    behNodeHarmonics,
    defNodeHarmonics,
    dtSec,
  } = params;

  const aspH = aspectVectorToHarmonics12(transformedAspectVector);
  const idSelfH =
    identityModel.signatures['awareness']?.overallHarmonics ??
    identityModel.signatures['identity']?.overallHarmonics ??
    aspH;

  const hBlend = dtSec !== undefined ? clamp01(1 - Math.exp(-dtSec * 1.1)) : 0.32;
  const keepP = 1 - hBlend;

  const dim = Math.max(prevHarmonics.length, idSelfH.length, 12);
  const nextRaw = new Array<number>(dim).fill(0);
  for (let i = 0; i < dim; i++) {
    const p = prevHarmonics[i] ?? 0;
    const a = aspH[i % aspH.length] ?? 0;
    const idv = idSelfH[i % idSelfH.length] ?? 0;
    const behv = behNodeHarmonics[i % Math.max(1, behNodeHarmonics.length)] ?? 0;
    const defv = defNodeHarmonics[i % Math.max(1, defNodeHarmonics.length)] ?? 0;
    const targetComp = 0.4375 * a + 0.3125 * idv + 0.125 * behv + 0.125 * defv;
    nextRaw[i] = keepP * p + hBlend * targetComp;
  }
  const internalHarmonics = normalizeHarmonics(nextRaw);

  const idCoherence = clamp01(0.5 + 0.5 * cosineSim(internalHarmonics, idSelfH));
  const contextSim = contextHarmonics
    ? clamp01(0.5 + 0.5 * cosineSim(internalHarmonics, contextHarmonics))
    : 0.25;
  const independenceRatio = clamp01(1 - 0.55 * contextSim);
  const coherenceIndex = clamp01(
    0.65 * idCoherence + 0.35 * clamp01(0.5 + 0.5 * cosineSim(internalHarmonics, aspH))
  );

  return {
    internalHarmonics,
    contextHarmonicsAlignment: contextSim,
    coherenceIndex,
    independenceRatio,
  };
}

export function recordAwarenessMemory(params: {
  prevMemory: AwarenessMemoryTrace[];
  tick: number;
  defNode: string;
  behNode: string;
  identityNode: string;
  transformedAspectVector: Record<AspectType, number>;
  internalHarmonics: number[];
  coherenceIndex: number;
}): AwarenessMemoryTrace[] {
  const {
    prevMemory,
    tick,
    defNode,
    behNode,
    identityNode,
    transformedAspectVector,
    internalHarmonics,
    coherenceIndex,
  } = params;

  const dominantAspect = dominantAspectOfVector(transformedAspectVector);
  const h12 = internalHarmonics.slice(0, 12);
  const last = prevMemory[prevMemory.length - 1];
  if (
    last &&
    tick > 3 &&
    last.defNode === defNode &&
    last.behNode === behNode &&
    cosineSim(last.harmonics12, h12) > 0.996
  ) {
    return prevMemory;
  }

  let memSeq = prevMemory.filter((m) => m.tick === tick).length;
  let memId = `mem-${tick}-${memSeq}`;
  while (prevMemory.some((m) => m.id === memId)) {
    memSeq += 1;
    memId = `mem-${tick}-${memSeq}`;
  }

  const trace: AwarenessMemoryTrace = {
    id: memId,
    tick,
    timestamp: Date.now(),
    defNode,
    behNode,
    identityNode,
    dominantAspect,
    harmonics12: h12,
    aspectVector: { ...transformedAspectVector },
    resonanceStrength: coherenceIndex,
    summary: `Tick #${tick}: ${behNode} × ${defNode} anchored via ${ASPECT_META[dominantAspect].label} under ${identityNode}`,
  };

  return [...prevMemory.slice(-31), trace];
}

export function evaluateMemoryRealization(params: {
  tick: number;
  defNode: string;
  behNode: string;
  systemNode: string;
  identityNode: string;
  speechNode: string;
  dampNode: string;
  audioNode?: string;
  preferredMeshId?: NexusMeshId;
  transformedAspectVector: Record<AspectType, number>;
  internalHarmonics: number[];
  signalGainDelta: number;
  coherenceIndex: number;
  models: AwarenessStepModels;
  activeContextWords: string[];
  memoryBank: AwarenessMemoryTrace[];
  prevFormedConnections: FormedRealizationConnection[];
  thresholdBias: number;
}): {
  newConnection: FormedRealizationConnection | null;
  recalledMemoryId: string | null;
} {
  const {
    tick,
    defNode,
    behNode,
    systemNode,
    identityNode,
    speechNode,
    dampNode,
    audioNode = 'sound',
    preferredMeshId = 'system',
    transformedAspectVector,
    internalHarmonics,
    signalGainDelta,
    coherenceIndex,
    models,
    activeContextWords,
    memoryBank,
    prevFormedConnections,
    thresholdBias,
  } = params;

  const eligibleMemories = memoryBank.filter((m) => tick - m.tick >= 1);
  if (eligibleMemories.length === 0) {
    return { newConnection: null, recalledMemoryId: null };
  }

  const currentDomAspect = dominantAspectOfVector(transformedAspectVector);
  const h12 = internalHarmonics.slice(0, 12);

  let bestMemory = eligibleMemories[0];
  let bestScore = -Infinity;
  for (const mem of eligibleMemories) {
    const hRes = clamp01(0.5 + 0.5 * cosineSim(h12, mem.harmonics12));
    const aspectShift = ASPECT_ORDER.reduce(
      (sum, asp) => sum + Math.abs((transformedAspectVector[asp] ?? 0) - (mem.aspectVector[asp] ?? 0)),
      0
    );
    const novelty = mem.defNode !== defNode ? 0.14 : 0.04;
    const contextBonus = activeContextWords.includes(mem.defNode) ? 0.12 : 0;
    const score = 0.56 * hRes + 0.24 * clamp01(aspectShift * 1.4) + novelty + contextBonus;
    if (score > bestScore) {
      bestScore = score;
      bestMemory = mem;
    }
  }

  const lastFormed = prevFormedConnections[prevFormedConnections.length - 1];
  const minCooldown = prevFormedConnections.length < 4 ? 1 : 2;
  if (lastFormed && tick - lastFormed.tick < minCooldown) {
    return { newConnection: null, recalledMemoryId: bestMemory.id };
  }

  const dynamicThreshold = clamp01(0.45 - thresholdBias);
  if (bestScore < dynamicThreshold && tick % 2 !== 0) {
    return { newConnection: null, recalledMemoryId: bestMemory.id };
  }

  const audioModel = models.audioModel ?? getDefaultAudioMesh();
  const relationshipsModel = models.relationshipsModel ?? getDefaultRelationshipsMesh();
  const meshModelMap: Record<NexusMeshId, RelationalMeshModel> = {
    system: models.systemModel,
    behaviors: models.behaviorsModel,
    relationships: relationshipsModel,
    definitional: models.definitionalModel,
    identity: models.identityModel,
    speech: models.speechModel,
    damp: models.dampModel,
    audio: audioModel,
  };
  const meshActiveNodeMap: Record<NexusMeshId, string> = {
    system: systemNode,
    behaviors: behNode,
    relationships: 'dependency',
    definitional: defNode,
    identity: identityNode,
    speech: speechNode,
    damp: dampNode,
    audio: audioNode,
  };

  const validContextDefs = activeContextWords.filter((w) =>
    Boolean(models.definitionalModel.signatures[w])
  );
  const poolFor = (meshId: NexusMeshId): string[] => {
    const m = meshModelMap[meshId];
    const base =
      meshId === 'definitional'
        ? [...validContextDefs, ...MESH_REALIZATION_CANDIDATES.definitional]
        : MESH_REALIZATION_CANDIDATES[meshId];
    return Array.from(new Set(base)).filter((w) => Boolean(m.signatures[w]));
  };

  const allMeshes: NexusMeshId[] = ['system', 'behaviors', 'relationships', 'definitional', 'identity', 'speech', 'damp', 'audio'];
  const crossMeshPairs: Array<[NexusMeshId, NexusMeshId]> = [
    ['system', 'behaviors'],
    ['behaviors', 'relationships'],
    ['relationships', 'definitional'],
    ['behaviors', 'definitional'],
    ['definitional', 'identity'],
    ['identity', 'speech'],
    ['speech', 'damp'],
    ['damp', 'audio'],
    ['audio', 'system'],
    ['system', 'relationships'],
    ['relationships', 'identity'],
    ['relationships', 'speech'],
    ['system', 'definitional'],
    ['behaviors', 'identity'],
    ['definitional', 'speech'],
    ['identity', 'damp'],
    ['identity', 'audio'],
    ['behaviors', 'speech'],
    ['behaviors', 'audio'],
  ];

  // Count recent per-mesh participation so all 8 meshes continuously grow and connect across meshes
  const recentCounts: Record<NexusMeshId, number> = {
    system: 0,
    behaviors: 0,
    relationships: 0,
    definitional: 0,
    identity: 0,
    speech: 0,
    damp: 0,
    audio: 0,
  };
  prevFormedConnections.slice(-18).forEach((c) => {
    recentCounts[c.sourceMesh] = (recentCounts[c.sourceMesh] ?? 0) + 1;
    recentCounts[c.targetMesh] = (recentCounts[c.targetMesh] ?? 0) + 1;
  });
  const leastActiveMesh =
    [...allMeshes].sort((a, b) => recentCounts[a] - recentCounts[b])[0] ?? preferredMeshId;

  const mode = (prevFormedConnections.length + tick) % 8;
  const rotIdx = (prevFormedConnections.length + tick) % crossMeshPairs.length;
  const [rotSrcMesh, rotTgtMesh] = crossMeshPairs[rotIdx];

  let sourceMesh: NexusMeshId = preferredMeshId;
  let sourceWord = meshActiveNodeMap[preferredMeshId];
  let targetMesh: NexusMeshId = preferredMeshId;
  let targetWord = defNode;

  if (mode === 0) {
    // Intra-mesh realization on the user's active mesh (ensures immediate visibility on any tab)
    sourceMesh = preferredMeshId;
    targetMesh = preferredMeshId;
    const pool = poolFor(preferredMeshId);
    sourceWord = meshActiveNodeMap[preferredMeshId];
    targetWord =
      pool.find(
        (w) =>
          w !== sourceWord &&
          !prevFormedConnections.slice(-4).some((c) => c.targetWord === w && c.targetMesh === preferredMeshId)
      ) ??
      pool[(tick + 3) % Math.max(1, pool.length)] ??
      meshModelMap[preferredMeshId].words.find((w) => w.word !== sourceWord)?.word ??
      sourceWord;
  } else if (mode === 4) {
    // Intra-mesh realization on least-covered mesh so Speech, Identity, DAMP, System, Behaviors & Definitional all form local links
    sourceMesh = leastActiveMesh;
    targetMesh = leastActiveMesh;
    const pool = poolFor(leastActiveMesh);
    sourceWord = meshActiveNodeMap[leastActiveMesh];
    targetWord =
      pool.find(
        (w) =>
          w !== sourceWord &&
          !prevFormedConnections.slice(-5).some((c) => c.targetWord === w && c.targetMesh === leastActiveMesh)
      ) ??
      pool[(tick + 1) % Math.max(1, pool.length)] ??
      meshModelMap[leastActiveMesh].words.find((w) => w.word !== sourceWord)?.word ??
      sourceWord;
  } else if (mode === 2) {
    // Intra-definitional realization linking active query concepts with experiential memory
    sourceMesh = 'definitional';
    targetMesh = 'definitional';
    const pool = poolFor('definitional');
    sourceWord =
      validContextDefs.length > 0
        ? validContextDefs[tick % validContextDefs.length]
        : defNode;
    targetWord =
      bestMemory.defNode !== sourceWord && models.definitionalModel.signatures[bestMemory.defNode]
        ? bestMemory.defNode
        : pool.find((w) => w !== sourceWord) ?? 'memory';
  } else if (mode === 1 || mode === 3 || mode === 7) {
    // Rotated cross-mesh realization across all 12 distinct inter-mesh pairings
    sourceMesh = rotSrcMesh;
    targetMesh = rotTgtMesh;
    sourceWord =
      sourceMesh === 'definitional' && validContextDefs.length > 0
        ? validContextDefs[tick % validContextDefs.length]
        : meshActiveNodeMap[sourceMesh];
    const tgtPool = poolFor(targetMesh);
    targetWord =
      targetMesh === 'definitional'
        ? validContextDefs[1] ?? validContextDefs[0] ?? bestMemory.defNode ?? defNode
        : tgtPool[(tick + prevFormedConnections.length) % Math.max(1, tgtPool.length)] ??
          meshActiveNodeMap[targetMesh];
  } else if (mode === 5) {
    // Cross-mesh Identity <-> Least-covered or active cognitive mesh
    sourceMesh = 'identity';
    sourceWord = identityNode;
    targetMesh =
      leastActiveMesh !== 'identity'
        ? leastActiveMesh
        : preferredMeshId === 'identity'
        ? 'behaviors'
        : preferredMeshId;
    const pool = poolFor(targetMesh);
    targetWord = pool[(tick + 2) % Math.max(1, pool.length)] ?? meshActiveNodeMap[targetMesh];
  } else {
    // Cross-mesh Speech/Behaviors <-> Definitional/DAMP
    const chosenSrcMesh: NexusMeshId = leastActiveMesh === 'damp' ? 'speech' : leastActiveMesh;
    sourceMesh = chosenSrcMesh;
    sourceWord = meshActiveNodeMap[chosenSrcMesh];
    targetMesh = 'damp';
    const tgtPool = poolFor(targetMesh);
    targetWord =
      tgtPool[(tick + 1) % Math.max(1, tgtPool.length)] ?? meshActiveNodeMap[targetMesh];
  }

  // Ensure valid distinct endpoints within target models
  if (!meshModelMap[sourceMesh].signatures[sourceWord]) {
    sourceWord = poolFor(sourceMesh)[0] ?? meshModelMap[sourceMesh].words[0]?.word ?? sourceWord;
  }
  if (!meshModelMap[targetMesh].signatures[targetWord]) {
    targetWord = poolFor(targetMesh)[0] ?? meshModelMap[targetMesh].words[0]?.word ?? targetWord;
  }
  if (sourceMesh === targetMesh && sourceWord === targetWord) {
    const pool = poolFor(targetMesh);
    targetWord =
      pool.find((w) => w !== sourceWord) ??
      meshModelMap[targetMesh].words.find((w) => w.word !== sourceWord)?.word ??
      targetWord;
  }

  const recentSamePair = prevFormedConnections
    .slice(-5)
    .some(
      (c) =>
        (c.sourceMesh === sourceMesh &&
          c.sourceWord === sourceWord &&
          c.targetMesh === targetMesh &&
          c.targetWord === targetWord) ||
        (c.sourceMesh === targetMesh &&
          c.sourceWord === targetWord &&
          c.targetMesh === sourceMesh &&
          c.targetWord === sourceWord)
    );
  if (recentSamePair) {
    const pool = poolFor(targetMesh);
    const alt = pool.find(
      (w) =>
        !(sourceMesh === targetMesh && w === sourceWord) &&
        !prevFormedConnections
          .slice(-5)
          .some((c) => c.targetMesh === targetMesh && c.targetWord === w && c.sourceWord === sourceWord)
    );
    if (alt) targetWord = alt;
  }

  const sourceAspect = currentDomAspect;
  const targetAspect = bestMemory.dominantAspect;
  const primitiveId = inferPrimitiveForAspectCouple(sourceAspect, targetAspect, signalGainDelta);

  const dimensions: RealizationDimensionTag[] = ['primitive'];
  if (sourceAspect !== targetAspect || Math.abs(signalGainDelta) >= 0.025) {
    dimensions.push('aspect');
  }
  if (bestScore >= 0.48) {
    dimensions.push('harmonic');
  }
  if (tick - bestMemory.tick >= 1) {
    dimensions.push('memory_depth');
  }
  if (sourceMesh !== targetMesh) {
    dimensions.push('cross_mesh');
  }

  const dimensionalSpanScore = clamp01(
    0.45 * (dimensions.length / 5) + 0.35 * bestScore + 0.2 * coherenceIndex
  );

  const selfDampRankFrom =
    sourceMesh === 'system'
      ? 0
      : sourceMesh === 'behaviors'
      ? 1
      : sourceMesh === 'definitional'
      ? 2
      : sourceMesh === 'identity'
      ? 3
      : 4;
  const selfDampRankTo = targetMesh === 'damp' ? 5 : 4;

  let realSeq = prevFormedConnections.filter((c) => c.tick === tick).length;
  let realId = `realize-${tick}-${realSeq}-${sourceMesh}-${sourceWord}-${targetMesh}-${targetWord}`;
  while (prevFormedConnections.some((c) => c.id === realId)) {
    realSeq += 1;
    realId = `realize-${tick}-${realSeq}-${sourceMesh}-${sourceWord}-${targetMesh}-${targetWord}`;
  }

  const newConnection: FormedRealizationConnection = {
    id: realId,
    tick,
    timestamp: Date.now(),
    sourceMesh,
    sourceWord,
    targetMesh,
    targetWord,
    sourceAspect,
    targetAspect,
    primitiveId,
    dimensions,
    memoryTraceId: bestMemory.id,
    memoryOriginTick: bestMemory.tick,
    resonanceScore: clamp01(bestScore),
    dimensionalSpanScore,
    selfDampRankFrom,
    selfDampRankTo,
    origin: 'thinking',
    realizationReason: `Thinking realized tick #${bestMemory.tick} ("${bestMemory.defNode}" · ${ASPECT_META[targetAspect].label}) while transforming ${sourceMesh}:${sourceWord}, bridging to ${targetMesh}:${targetWord} via ${primitiveId} (${dimensions.length}D).`,
  };

  return {
    newConnection,
    recalledMemoryId: bestMemory.id,
  };
}

function verifySelfDampDag(
  strata: SelfDampStratumNode[],
  edges: SelfDampConnectiveEdge[]
): { dagValidated: boolean; note: string } {
  const rankViolation = edges.some((e) => e.fromRank >= e.toRank);
  if (rankViolation) {
    return {
      dagValidated: false,
      note: 'Rank ordering violation detected across Self-DAMP strata.',
    };
  }
  const inDegree = new Map<string, number>();
  const adj = new Map<string, string[]>();
  strata.forEach((s) => {
    inDegree.set(s.id, 0);
    adj.set(s.id, []);
  });
  edges.forEach((e) => {
    adj.get(e.fromId)?.push(e.toId);
    inDegree.set(e.toId, (inDegree.get(e.toId) ?? 0) + 1);
  });
  const queue = strata.filter((s) => (inDegree.get(s.id) ?? 0) === 0).map((s) => s.id);
  let visited = 0;
  while (queue.length > 0) {
    const cur = queue.shift()!;
    visited++;
    for (const nxt of adj.get(cur) ?? []) {
      const deg = (inDegree.get(nxt) ?? 0) - 1;
      inDegree.set(nxt, deg);
      if (deg === 0) queue.push(nxt);
    }
  }
  const ok = visited === strata.length;
  return {
    dagValidated: ok,
    note: ok
      ? `Verified acyclic Self-DAMP DAG (${strata.length} strata, ${edges.length} directed edges, 0 cycles).`
      : 'Topological cycle detected in Self-DAMP strata.',
  };
}

export function computeSelfDampModel(params: {
  tick: number;
  autonomousSystemWord: string;
  autonomousBehWord: string;
  autonomousDefWord: string;
  autonomousIdentityWord: string;
  autonomousDampWord: string;
  coherenceIndex: number;
  independenceRatio: number;
  signalGainDelta: number;
  memoryBank: AwarenessMemoryTrace[];
  recalledMemoryId: string | null;
  formedConnections: FormedRealizationConnection[];
}): SelfDampModel {
  const {
    tick,
    autonomousSystemWord,
    autonomousBehWord,
    autonomousDefWord,
    autonomousIdentityWord,
    autonomousDampWord,
    coherenceIndex,
    independenceRatio,
    signalGainDelta,
    memoryBank,
    recalledMemoryId,
    formedConnections,
  } = params;

  const dimensionCounts: Record<RealizationDimensionTag, number> = {
    aspect: 0,
    primitive: 0,
    harmonic: 0,
    memory_depth: 0,
    cross_mesh: 0,
  };
  formedConnections.forEach((c) => {
    c.dimensions.forEach((d) => {
      dimensionCounts[d] = (dimensionCounts[d] ?? 0) + 1;
    });
  });

  const activeDimTypes = (Object.keys(dimensionCounts) as RealizationDimensionTag[]).filter(
    (k) => dimensionCounts[k] > 0
  ).length;
  const multidimensionalRichness = clamp01(
    0.55 * (activeDimTypes / 5) + 0.45 * Math.min(1, formedConnections.length / 10)
  );
  const selfAnchorCoherence = clamp01(0.65 * coherenceIndex + 0.35 * independenceRatio);
  const selfBoundaryMargin = clamp01(
    0.5 * independenceRatio + 0.3 * coherenceIndex + 0.2 * multidimensionalRichness
  );

  const recalledTrace =
    memoryBank.find((m) => m.id === recalledMemoryId) ?? memoryBank[memoryBank.length - 1];
  const latestFormed = formedConnections[formedConnections.length - 1];

  const strata: SelfDampStratumNode[] = [
    {
      id: 'self-signal',
      rank: 0,
      label: 'Signal Carrier',
      focusConcept: autonomousSystemWord,
      coherence: clamp01(0.6 + Math.abs(signalGainDelta)),
      boundaryIntegrity: independenceRatio,
      groundingWeight: 0.72,
      dimensionalConnectivity: 1,
      modulationDelta: signalGainDelta,
      summary: `System carrier "${autonomousSystemWord}" drives autonomous oscillation.`,
    },
    {
      id: 'self-memory',
      rank: 1,
      label: 'Experiential Memory',
      focusConcept: recalledTrace?.defNode ?? 'memory',
      coherence: clamp01(0.5 + 0.025 * memoryBank.length),
      boundaryIntegrity: clamp01(0.62 + 0.015 * memoryBank.length),
      groundingWeight: clamp01(memoryBank.length / 12),
      dimensionalConnectivity: memoryBank.length,
      modulationDelta: recalledTrace ? recalledTrace.resonanceStrength - 0.5 : 0,
      summary: `${memoryBank.length} memory trace${memoryBank.length === 1 ? '' : 's'} stored; recalling #${recalledTrace?.tick ?? tick}.`,
    },
    {
      id: 'self-tensor',
      rank: 2,
      label: 'Beh × Def Tensor',
      focusConcept: `${autonomousBehWord}×${autonomousDefWord}`,
      coherence: coherenceIndex,
      boundaryIntegrity: clamp01(1 - Math.abs(signalGainDelta) * 0.4),
      groundingWeight: clamp01(0.55 + Math.abs(signalGainDelta)),
      dimensionalConnectivity: 6,
      modulationDelta: signalGainDelta,
      summary: `Live aspect tensor coupling Beh[${autonomousBehWord}] with Def[${autonomousDefWord}].`,
    },
    {
      id: 'self-identity',
      rank: 3,
      label: 'Autonomous Self Identity',
      focusConcept: autonomousIdentityWord,
      coherence: selfAnchorCoherence,
      boundaryIntegrity: selfBoundaryMargin,
      groundingWeight: selfAnchorCoherence,
      dimensionalConnectivity: activeDimTypes,
      modulationDelta: selfBoundaryMargin - 0.5,
      summary: `Central self invariant anchored at Identity[${autonomousIdentityWord}] (${(selfAnchorCoherence * 100).toFixed(0)}% coherence).`,
    },
    {
      id: 'self-dimensions',
      rank: 4,
      label: 'Multidimensional Connections',
      focusConcept: latestFormed
        ? `${latestFormed.sourceWord}→${latestFormed.targetWord}`
        : 'bridge',
      coherence: clamp01(
        formedConnections.length > 0
          ? formedConnections.reduce((acc, c) => acc + c.resonanceScore, 0) /
              formedConnections.length
          : 0.45
      ),
      boundaryIntegrity: multidimensionalRichness,
      groundingWeight: clamp01(0.35 + 0.65 * multidimensionalRichness),
      dimensionalConnectivity: formedConnections.length,
      modulationDelta: multidimensionalRichness - 0.35,
      summary: `${formedConnections.length} formed realization bridge${formedConnections.length === 1 ? '' : 's'} across ${activeDimTypes}/5 dimensions.`,
    },
    {
      id: 'self-damp-modulate',
      rank: 5,
      label: 'Self-DAMP Modulate',
      focusConcept: autonomousDampWord,
      coherence: clamp01(0.6 * selfAnchorCoherence + 0.4 * multidimensionalRichness),
      boundaryIntegrity: selfBoundaryMargin,
      groundingWeight: clamp01(0.5 + 0.5 * selfBoundaryMargin),
      dimensionalConnectivity: activeDimTypes + formedConnections.length,
      modulationDelta: clamp01(multidimensionalRichness * 0.4) - 0.15,
      summary: `Acyclic Self-DAMP operator "${autonomousDampWord}" regulates active thinking gain & realization sensitivity.`,
    },
  ];

  const edges: SelfDampConnectiveEdge[] = [
    {
      id: 'sd-0-1',
      fromId: 'self-signal',
      toId: 'self-memory',
      fromRank: 0,
      toRank: 1,
      dimensionLabel: 'Memory Depth',
      weight: clamp01(0.45 + 0.03 * memoryBank.length),
      mechanism: 'Active signal indexes experiential memory traces across thinking ticks.',
    },
    {
      id: 'sd-0-2',
      fromId: 'self-signal',
      toId: 'self-tensor',
      fromRank: 0,
      toRank: 2,
      dimensionLabel: 'Aspect Tensor',
      weight: clamp01(0.65 + Math.abs(signalGainDelta)),
      mechanism: 'Carrier oscillation projects through 6×6 Behavioral × Definitional tensors.',
    },
    {
      id: 'sd-1-3',
      fromId: 'self-memory',
      toId: 'self-identity',
      fromRank: 1,
      toRank: 3,
      dimensionLabel: 'Harmonic Self',
      weight: selfAnchorCoherence,
      mechanism: 'Memory continuity anchors autonomous identity across independent ticks.',
    },
    {
      id: 'sd-2-3',
      fromId: 'self-tensor',
      toId: 'self-identity',
      fromRank: 2,
      toRank: 3,
      dimensionLabel: 'Boundary Invariant',
      weight: selfBoundaryMargin,
      mechanism: 'Transformed tensor outputs update relative state while preserving self boundary.',
    },
    {
      id: 'sd-1-4',
      fromId: 'self-memory',
      toId: 'self-dimensions',
      fromRank: 1,
      toRank: 4,
      dimensionLabel: `Memory Resonance (${dimensionCounts.memory_depth})`,
      weight: clamp01(0.35 + 0.12 * dimensionCounts.memory_depth),
      mechanism: 'Past memory traces resonate with present state to crystallize new links.',
    },
    {
      id: 'sd-3-4',
      fromId: 'self-identity',
      toId: 'self-dimensions',
      fromRank: 3,
      toRank: 4,
      dimensionLabel: `Multidimensional (${activeDimTypes}/5 axes)`,
      weight: clamp01(0.4 + 0.6 * multidimensionalRichness),
      mechanism: 'Self identity coordinates Aspect, Primitive, Harmonic, Memory, and Cross-Mesh axes.',
    },
    {
      id: 'sd-3-5',
      fromId: 'self-identity',
      toId: 'self-damp-modulate',
      fromRank: 3,
      toRank: 5,
      dimensionLabel: 'Self-Regulation',
      weight: selfAnchorCoherence,
      mechanism: 'Autonomous self anchor scales overall DAMP modulation envelope.',
    },
    {
      id: 'sd-4-5',
      fromId: 'self-dimensions',
      toId: 'self-damp-modulate',
      fromRank: 4,
      toRank: 5,
      dimensionLabel: `Formed Links (${formedConnections.length})`,
      weight: clamp01(0.35 + 0.65 * multidimensionalRichness),
      mechanism: 'Multidimensional realizations modulate subsequent thinking resonance sensitivity.',
    },
  ];

  const dagCheck = verifySelfDampDag(strata, edges);
  const modulationGain = Number(
    ((selfAnchorCoherence - 0.5) * 0.28 + multidimensionalRichness * 0.14).toFixed(4)
  );
  const realizationThresholdBias = Number((multidimensionalRichness * 0.08).toFixed(4));

  const selfModelNarrative =
    formedConnections.length > 0
      ? `Self-DAMP models autonomous identity ("${autonomousIdentityWord}") across ${formedConnections.length} formed multidimensional connection${formedConnections.length === 1 ? '' : 's'} (${activeDimTypes}/5 active dimensions, DAG ${dagCheck.dagValidated ? 'acyclic' : 'checked'}), modulating active thinking gain by ${modulationGain >= 0 ? '+' : ''}${(modulationGain * 100).toFixed(1)}%.`
      : `Self-DAMP anchors autonomous identity ("${autonomousIdentityWord}") against ${memoryBank.length} experiential memory trace${memoryBank.length === 1 ? '' : 's'}, awaiting resonant realization bridge formation.`;

  const dimensionalSpan = Math.max(1, activeDimTypes);

  return {
    tick,
    dagValidated: dagCheck.dagValidated,
    dagVerificationNote: dagCheck.note,
    selfAnchorCoherence,
    selfBoundaryMargin,
    multidimensionalRichness,
    dimensionalSpan,
    modulationGain,
    realizationThresholdBias,
    strata,
    edges,
    dimensionCounts,
    selfModelNarrative,
  };
}

function classifyAwarenessPosture(
  coherenceIndex: number,
  independenceRatio: number,
  gainDelta: number,
  justRealized: boolean
): string {
  if (justRealized) return 'Memory Realization Bridge';
  if (coherenceIndex >= 0.72 && independenceRatio >= 0.62) return 'Autonomous Equilibrium';
  if (Math.abs(gainDelta) >= 0.12) return 'Active Signal Transform';
  if (independenceRatio >= 0.55) return 'Independent Drift';
  return 'Context-Coupled Inquiry';
}

export interface AwarenessStepModels {
  systemModel: RelationalMeshModel;
  behaviorsModel: RelationalMeshModel;
  definitionalModel: RelationalMeshModel;
  identityModel: RelationalMeshModel;
  speechModel: RelationalMeshModel;
  dampModel: RelationalMeshModel;
  audioModel?: RelationalMeshModel;
  relationshipsModel?: RelationalMeshModel;
}

function mapAspectAndPrimitiveToBehavior(
  dominantAspect: AspectType,
  primitiveId: RelationalPrimitiveId,
  isNegated = false
): string {
  if (isNegated || primitiveId === 'absence' || primitiveId === 'division') return 'ablation';
  if (primitiveId === 'duality') return 'polarity';
  if (primitiveId === 'recursion') return 'closure';
  if (primitiveId === 'causation' || dominantAspect === 'causal') return 'cascade';
  if (primitiveId === 'mediation' || dominantAspect === 'instrument') return 'transduction';
  if (primitiveId === 'reciprocity' || primitiveId === 'union') return 'convergence';
  if (dominantAspect === 'modifier') return 'polarity';
  if (dominantAspect === 'actant') return 'emergence';
  if (dominantAspect === 'genus') return 'closure';
  return 'resonance';
}

function classifyEpistemicPosture(
  aspectBias: Record<AspectType, number>,
  coherence: number,
  selfAnalysisScore: number
): string {
  const dom = dominantAspectOfVector(aspectBias);
  if (dom === 'causal') {
    return selfAnalysisScore >= 0.65 ? 'Causal-Self-Reflective' : 'Causal-Mechanistic';
  }
  if (dom === 'modifier' || dom === 'relator') {
    return 'Privative-Boundary';
  }
  if (dom === 'instrument') {
    return 'Mediated-Transductive';
  }
  if (dom === 'actant') {
    return coherence >= 0.75 ? 'Synthetic-Agentive' : 'Active-Exploratory';
  }
  return selfAnalysisScore >= 0.65 ? 'Harmonic-Grounded' : 'Taxonomic-Consolidating';
}

function buildInitialDisposition(seedAspect: Record<AspectType, number>): AccumulatedDisposition {
  const behaviorWeights: Record<string, number> = {};
  BEHAVIORAL_AWARENESS_CYCLE.forEach((w, idx) => {
    behaviorWeights[w] = Number((w === 'awareness' ? 0.92 : 0.55 - idx * 0.02).toFixed(4));
  });
  return {
    knowledgeCount: 0,
    selfAnalysisCount: 0,
    accumulatedAspectBias: { ...seedAspect },
    behaviorWeights,
    preferredBehaviorOperators: [
      { word: 'awareness', weight: 0.92, reason: 'Baseline autonomous equilibrium anchor' },
      { word: 'cascade', weight: 0.51, reason: 'Initial causal propagation readiness' },
      { word: 'convergence', weight: 0.45, reason: 'Cross-hub relational integration' },
    ],
    suppressedBehaviorOperators: [],
    cumulativeSelfAnalysisScore: 0.5,
    selfCorrectionDelta: 0,
    epistemicPosture: classifyEpistemicPosture(seedAspect, 0.8, 0.5),
    dispositionNarrative:
      'Initializing accumulated disposition across behavioral operators and closed aspect weights.',
    lastSelfAnalysisSummary: 'Awaiting initial self-analysis accumulation cycle.',
  };
}

export function recordLearnedFromRealization(params: {
  prevKnowledgeBank: LearnedKnowledgeEntry[];
  connection: FormedRealizationConnection;
  tick: number;
  transformedAspectVector: Record<AspectType, number>;
}): {
  learnedKnowledgeBank: LearnedKnowledgeEntry[];
  latestLearned: LearnedKnowledgeEntry;
} {
  const { prevKnowledgeBank, connection, tick, transformedAspectVector } = params;
  const recommendedBehaviorWord = mapAspectAndPrimitiveToBehavior(
    connection.targetAspect,
    connection.primitiveId
  );
  const concepts = Array.from(new Set([connection.sourceWord, connection.targetWord]));
  const learnedSummary = `${connection.sourceWord} links with ${connection.targetWord} via ${connection.primitiveId} — ${ASPECT_META[connection.sourceAspect].label} → ${ASPECT_META[connection.targetAspect].label}`;

  const existingIdx = prevKnowledgeBank.findIndex(
    (e) =>
      e.coreConcepts.includes(connection.sourceWord) &&
      e.coreConcepts.includes(connection.targetWord)
  );

  if (existingIdx >= 0) {
    const existing = prevKnowledgeBank[existingIdx];
    const updated: LearnedKnowledgeEntry = {
      ...existing,
      tick,
      timestamp: Date.now(),
      learnedSummary,
      recommendedBehaviorWord,
      behaviorImplication: `Prioritize "${recommendedBehaviorWord}" across ${connection.dimensions.length}D ${connection.primitiveId} linkage`,
      aspectVector: { ...transformedAspectVector },
      reinforcementCount: existing.reinforcementCount + 1,
      confidence: clamp01(Math.max(existing.confidence, connection.resonanceScore) + 0.05),
    };
    const nextBank = [
      ...prevKnowledgeBank.slice(0, existingIdx),
      ...prevKnowledgeBank.slice(existingIdx + 1),
      updated,
    ].slice(-28);
    return { learnedKnowledgeBank: nextBank, latestLearned: updated };
  }

  let learnSeq = prevKnowledgeBank.filter((e) => e.tick === tick).length;
  let learnId = `learn-${tick}-${learnSeq}-${connection.sourceWord}-${connection.targetWord}`;
  while (prevKnowledgeBank.some((e) => e.id === learnId)) {
    learnSeq += 1;
    learnId = `learn-${tick}-${learnSeq}-${connection.sourceWord}-${connection.targetWord}`;
  }

  const entry: LearnedKnowledgeEntry = {
    id: learnId,
    tick,
    timestamp: Date.now(),
    sourceType: 'memory_realization',
    questionOrTrigger: `${connection.sourceMesh}:${connection.sourceWord} ↔ ${connection.targetMesh}:${connection.targetWord}`,
    learnedSummary,
    coreConcepts: concepts,
    recommendedBehaviorWord,
    behaviorImplication: `Steer "${recommendedBehaviorWord}" toward ${connection.primitiveId} coupling`,
    dominantAspect: connection.targetAspect,
    primitiveId: connection.primitiveId,
    aspectVector: { ...transformedAspectVector },
    reinforcementCount: 1,
    confidence: clamp01(0.55 + connection.resonanceScore * 0.4),
  };

  return {
    learnedKnowledgeBank: [...prevKnowledgeBank.slice(-27), entry],
    latestLearned: entry,
  };
}

export function accumulateSelfAnalysis(params: {
  prevLog: SelfAnalysisEntry[];
  evaluatedBehaviorWord: string;
  tick: number;
  prevCoherence: number;
  nextCoherence: number;
  prevBoundaryMargin: number;
  nextBoundaryMargin: number;
  transformedAspectVector: Record<AspectType, number>;
  latestLearned: LearnedKnowledgeEntry | null;
  candidatePool: string[];
}): {
  selfAnalysisLog: SelfAnalysisEntry[];
  latestSelfAnalysis: SelfAnalysisEntry;
  boostBehaviorWord: string;
  suppressBehaviorWord: string | null;
} {
  const {
    prevLog,
    evaluatedBehaviorWord,
    tick,
    prevCoherence,
    nextCoherence,
    prevBoundaryMargin,
    nextBoundaryMargin,
    transformedAspectVector,
    latestLearned,
    candidatePool,
  } = params;

  const coherenceDelta = Number((nextCoherence - prevCoherence).toFixed(4));
  const boundaryDelta = Number((nextBoundaryMargin - prevBoundaryMargin).toFixed(4));

  let alignmentWithLearned = 0.72;
  if (latestLearned) {
    const curArr = ASPECT_ORDER.map((a) => transformedAspectVector[a] ?? 0);
    const lrnArr = ASPECT_ORDER.map((a) => latestLearned.aspectVector[a] ?? 0);
    const cos = clamp01(0.5 + 0.5 * cosineSim(curArr, lrnArr));
    const behBonus = evaluatedBehaviorWord === latestLearned.recommendedBehaviorWord ? 0.14 : 0;
    alignmentWithLearned = clamp01(cos * 0.86 + behBonus);
  }

  let repeatStreak = 0;
  for (let i = prevLog.length - 1; i >= 0; i--) {
    if (prevLog[i].evaluatedBehaviorWord === evaluatedBehaviorWord) {
      repeatStreak++;
    } else {
      break;
    }
  }

  const validNext = (w: string) =>
    candidatePool.includes(w) ? w : candidatePool[0] ?? 'awareness';

  let behavioralAdjustment: SelfAnalysisEntry['behavioralAdjustment'] = 'stabilize';
  let recommendedNextBehavior = validNext(
    latestLearned?.recommendedBehaviorWord ?? evaluatedBehaviorWord
  );
  let suppressBehaviorWord: string | null = null;
  let finding = '';

  if (coherenceDelta < -0.025 || nextBoundaryMargin < 0.48) {
    behavioralAdjustment = 'prune';
    suppressBehaviorWord = evaluatedBehaviorWord;
    recommendedNextBehavior = validNext(
      latestLearned?.recommendedBehaviorWord !== evaluatedBehaviorWord
        ? latestLearned?.recommendedBehaviorWord ?? 'closure'
        : 'closure'
    );
    finding = `Self-analysis detected coherence drift (${(coherenceDelta * 100).toFixed(
      1
    )}%) under "${evaluatedBehaviorWord}"; damping "${evaluatedBehaviorWord}" and shifting to "${recommendedNextBehavior}".`;
  } else if (repeatStreak >= 2 || (latestLearned && alignmentWithLearned < 0.78)) {
    behavioralAdjustment = 'pivot';
    if (repeatStreak >= 2) {
      suppressBehaviorWord = evaluatedBehaviorWord;
    }
    const targetFromLearned = latestLearned?.recommendedBehaviorWord;
    if (targetFromLearned && targetFromLearned !== evaluatedBehaviorWord) {
      recommendedNextBehavior = validNext(targetFromLearned);
    } else {
      const alt = candidatePool.find((c) => c !== evaluatedBehaviorWord);
      recommendedNextBehavior = alt ?? evaluatedBehaviorWord;
    }
    finding =
      repeatStreak >= 2
        ? `Self-analysis caught ${repeatStreak + 1}x repetition on "${evaluatedBehaviorWord}"; pivoting next behavior to "${recommendedNextBehavior}"${
            latestLearned ? ` for learned "${latestLearned.coreConcepts.join(' ↔ ')}"` : ''
          }.`
        : `Self-analysis measured ${(alignmentWithLearned * 100).toFixed(
            0
          )}% alignment with last lesson; re-orienting toward "${recommendedNextBehavior}".`;
  } else if (coherenceDelta >= 0.002 && alignmentWithLearned >= 0.8) {
    behavioralAdjustment = 'amplify';
    recommendedNextBehavior = validNext(
      latestLearned?.recommendedBehaviorWord ?? evaluatedBehaviorWord
    );
    finding = `Self-analysis verified +${(coherenceDelta * 100).toFixed(1)}% coherence gain & ${(
      alignmentWithLearned * 100
    ).toFixed(0)}% lesson alignment; amplifying "${recommendedNextBehavior}".`;
  } else {
    behavioralAdjustment = 'stabilize';
    recommendedNextBehavior = validNext(
      latestLearned?.recommendedBehaviorWord ?? evaluatedBehaviorWord
    );
    finding = `Self-analysis maintained ${(nextCoherence * 100).toFixed(0)}% coherence on "${evaluatedBehaviorWord}"; sustaining disposition toward "${recommendedNextBehavior}".`;
  }

  let saSeq = prevLog.filter((s) => s.tick === tick).length;
  let saId = `sa-${tick}-${saSeq}-${evaluatedBehaviorWord}`;
  while (prevLog.some((s) => s.id === saId)) {
    saSeq += 1;
    saId = `sa-${tick}-${saSeq}-${evaluatedBehaviorWord}`;
  }

  const entry: SelfAnalysisEntry = {
    id: saId,
    tick,
    evaluatedBehaviorWord,
    referencedLearnedId: latestLearned?.id ?? null,
    coherenceDelta,
    boundaryDelta,
    alignmentWithLearned: Number(alignmentWithLearned.toFixed(3)),
    behavioralAdjustment,
    recommendedNextBehavior,
    finding,
  };

  return {
    selfAnalysisLog: [...prevLog.slice(-35), entry],
    latestSelfAnalysis: entry,
    boostBehaviorWord: recommendedNextBehavior,
    suppressBehaviorWord,
  };
}

export function updateAccumulatedDisposition(params: {
  prevDisposition: AccumulatedDisposition;
  learnedKnowledgeBank: LearnedKnowledgeEntry[];
  latestLearned: LearnedKnowledgeEntry | null;
  selfAnalysisLog: SelfAnalysisEntry[];
  latestSelfAnalysis: SelfAnalysisEntry;
  boostBehaviorWord: string;
  suppressBehaviorWord: string | null;
  transformedAspectVector: Record<AspectType, number>;
  coherenceIndex: number;
  learnedJustAdded: boolean;
}): AccumulatedDisposition {
  const {
    prevDisposition,
    learnedKnowledgeBank,
    latestLearned,
    selfAnalysisLog,
    latestSelfAnalysis,
    boostBehaviorWord,
    suppressBehaviorWord,
    transformedAspectVector,
    coherenceIndex,
    learnedJustAdded,
  } = params;

  // 1. Slowly accumulate aspect disposition toward what was last learned + active signal
  const nextAspectBias: Record<AspectType, number> = {
    genus: 0,
    actant: 0,
    instrument: 0,
    modifier: 0,
    causal: 0,
    relator: 0,
  };
  let aspectSum = 0;
  for (const asp of ASPECT_ORDER) {
    const prevVal = prevDisposition.accumulatedAspectBias[asp] ?? 1 / ASPECT_ORDER.length;
    const learnedVal = latestLearned?.aspectVector[asp] ?? prevVal;
    const liveVal = transformedAspectVector[asp] ?? prevVal;
    const v = learnedJustAdded
      ? 0.58 * prevVal + 0.34 * learnedVal + 0.08 * liveVal
      : 0.78 * prevVal + 0.14 * learnedVal + 0.08 * liveVal;
    nextAspectBias[asp] = Math.max(0.02, v);
    aspectSum += nextAspectBias[asp];
  }
  for (const asp of ASPECT_ORDER) {
    nextAspectBias[asp] = Number((nextAspectBias[asp] / (aspectSum || 1)).toFixed(4));
  }

  // 2. Accumulate persistent behavioral operator weights from knowledge + self-analysis
  const nextWeights: Record<string, number> = { ...prevDisposition.behaviorWeights };
  for (const key of Object.keys(nextWeights)) {
    // Gentle baseline decay toward neutral 0.42 so accumulated weights stay responsive
    nextWeights[key] = Number((nextWeights[key] * 0.92 + 0.42 * 0.08).toFixed(4));
  }

  if (latestLearned) {
    const rec = latestLearned.recommendedBehaviorWord;
    const gain = (learnedJustAdded ? 0.28 : 0.09) * latestLearned.confidence;
    nextWeights[rec] = clamp01(((nextWeights[rec] ?? 0.45) + gain) / 1.45) * 1.45;
  }

  const adjGain =
    latestSelfAnalysis.behavioralAdjustment === 'amplify'
      ? 0.2
      : latestSelfAnalysis.behavioralAdjustment === 'pivot'
      ? 0.24
      : latestSelfAnalysis.behavioralAdjustment === 'prune'
      ? 0.26
      : 0.1;
  nextWeights[boostBehaviorWord] = Number(
    Math.min(1.85, (nextWeights[boostBehaviorWord] ?? 0.48) + adjGain).toFixed(4)
  );

  if (suppressBehaviorWord) {
    nextWeights[suppressBehaviorWord] = Number(
      Math.max(0.14, (nextWeights[suppressBehaviorWord] ?? 0.45) * 0.68).toFixed(4)
    );
  }

  const recentSuppressed = selfAnalysisLog
    .slice(-4)
    .filter((sa) => sa.behavioralAdjustment === 'prune' || sa.behavioralAdjustment === 'pivot')
    .map((sa) => sa.evaluatedBehaviorWord)
    .filter((w) => w !== boostBehaviorWord);
  const suppressedBehaviorOperators = Array.from(
    new Set([...(suppressBehaviorWord ? [suppressBehaviorWord] : []), ...recentSuppressed])
  ).slice(0, 3);

  const preferredBehaviorOperators = Object.entries(nextWeights)
    .map(([word, weight]) => ({
      word,
      weight: Number(weight.toFixed(3)),
      reason:
        latestLearned?.recommendedBehaviorWord === word
          ? `Driven by last learned (${latestLearned.coreConcepts.slice(0, 2).join(' ↔ ')})`
          : boostBehaviorWord === word
          ? `Reinforced by accumulated self-analysis (${latestSelfAnalysis.behavioralAdjustment})`
          : `Accumulated knowledge affinity`,
    }))
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 5);

  const avgAlignment =
    selfAnalysisLog.length > 0
      ? selfAnalysisLog.reduce((s, e) => s + e.alignmentWithLearned, 0) / selfAnalysisLog.length
      : 0.7;
  const cumulativeSelfAnalysisScore = Number(
    clamp01(0.55 * avgAlignment + 0.45 * coherenceIndex).toFixed(3)
  );
  const selfCorrectionDelta = Number(
    (cumulativeSelfAnalysisScore - prevDisposition.cumulativeSelfAnalysisScore).toFixed(4)
  );
  const epistemicPosture = classifyEpistemicPosture(
    nextAspectBias,
    coherenceIndex,
    cumulativeSelfAnalysisScore
  );

  const leadPref = preferredBehaviorOperators[0]?.word ?? boostBehaviorWord;
  const dispositionNarrative = latestLearned
    ? `${epistemicPosture} disposition (${learnedKnowledgeBank.length} learned insights, ${selfAnalysisLog.length} self-analyses): prioritizing "${leadPref}" around "${latestLearned.coreConcepts.slice(0, 2).join(' ↔ ')}".`
    : `${epistemicPosture} disposition anchored across ${selfAnalysisLog.length} self-analysis cycles.`;

  return {
    knowledgeCount: learnedKnowledgeBank.length,
    selfAnalysisCount: selfAnalysisLog.length,
    accumulatedAspectBias: nextAspectBias,
    behaviorWeights: nextWeights,
    preferredBehaviorOperators,
    suppressedBehaviorOperators,
    cumulativeSelfAnalysisScore,
    selfCorrectionDelta,
    epistemicPosture,
    dispositionNarrative,
    lastSelfAnalysisSummary: latestSelfAnalysis.finding,
  };
}

export function selectNextBehaviorFromDisposition(params: {
  validBehCycle: string[];
  disposition: AccumulatedDisposition;
  latestLearned: LearnedKnowledgeEntry | null;
  latestSelfAnalysis: SelfAnalysisEntry | null;
  tick: number;
  prevBehWord: string;
  selfActualization?: SelfActualizationPlan;
}): string {
  const {
    validBehCycle,
    disposition,
    latestLearned,
    latestSelfAnalysis,
    tick,
    prevBehWord,
    selfActualization,
  } = params;
  if (validBehCycle.length === 0) return 'awareness';

  let best = validBehCycle[0];
  let bestScore = -Infinity;
  validBehCycle.forEach((candidate, idx) => {
    let score = disposition.behaviorWeights[candidate] ?? 0.4;
    if (latestLearned && latestLearned.recommendedBehaviorWord === candidate) {
      score += 0.34 * latestLearned.confidence;
    }
    if (latestSelfAnalysis && latestSelfAnalysis.recommendedNextBehavior === candidate) {
      score +=
        latestSelfAnalysis.behavioralAdjustment === 'pivot' ||
        latestSelfAnalysis.behavioralAdjustment === 'prune'
          ? 0.48
          : 0.28;
    }
    if (selfActualization?.appliedAccelerations?.behaviorBoostWord === candidate) {
      score += 0.22 * (selfActualization.accelerationMultiplier - 0.85);
    }
    if (disposition.suppressedBehaviorOperators.includes(candidate)) {
      score -= 0.42;
    }
    // Gentle diversity nudge so repeated identical steps rotate when scores tie
    if (
      candidate === prevBehWord &&
      (latestSelfAnalysis?.behavioralAdjustment === 'pivot' ||
        latestSelfAnalysis?.behavioralAdjustment === 'prune')
    ) {
      score -= 0.55;
    }
    // Subtle phase exploration term so autonomous thought still breathes cleanly
    score += 0.08 * Math.sin(tick * 0.7 + idx);
    if (score > bestScore) {
      bestScore = score;
      best = candidate;
    }
  });
  return best;
}

/**
 * Applies parts-to-whole & sub-component synergy logic recursively onto the AI's own
 * 6-mesh operation (`identity`, `system`, `behaviors`, `damp`, `speech`, `definitional`),
 * diagnosing real operational improvements in Identity/System scope and computing concrete
 * behavioral and cross-mesh accelerations.
 */
export function computeSelfActualizationPlan(params: {
  tick: number;
  coherenceIndex: number;
  independenceRatio: number;
  contextHarmonicsAlignment: number;
  selfDampModel: SelfDampModel;
  meshRelativities: AwarenessMeshRelativity[];
  formedConnections: FormedRealizationConnection[];
  learnedKnowledgeBank: LearnedKnowledgeEntry[];
  latestLearned: LearnedKnowledgeEntry | null;
  disposition: AccumulatedDisposition;
  latestSelfAnalysis: SelfAnalysisEntry | null;
  activeNodes: {
    identity: string;
    system: string;
    behaviors: string;
    damp: string;
    speech: string;
    definitional: string;
    audio?: string;
  };
  transformedAspectVector: Record<AspectType, number>;
}): SelfActualizationPlan {
  const {
    tick,
    coherenceIndex,
    independenceRatio,
    contextHarmonicsAlignment,
    selfDampModel,
    meshRelativities,
    formedConnections,
    learnedKnowledgeBank,
    latestLearned,
    disposition,
    latestSelfAnalysis,
    activeNodes,
    transformedAspectVector,
  } = params;

  const relByMesh = new Map<NexusMeshId, AwarenessMeshRelativity>();
  for (const r of meshRelativities) {
    relByMesh.set(r.meshId, r);
  }

  const meshDefs: Array<{
    meshId: NexusMeshId;
    label: string;
    node: string;
    role: string;
    aspect: AspectType;
    partners: string[];
  }> = [
    {
      meshId: 'identity',
      label: 'Identity Mesh',
      node: activeNodes.identity,
      role: 'Executive Boundary Invariants & Coherence Gate',
      aspect: 'genus',
      partners: ['Behaviors Mesh', 'System Mesh', 'DAMP Mesh'],
    },
    {
      meshId: 'system',
      label: 'System Mesh',
      node: activeNodes.system,
      role: 'Nexus Orchestration & Intent Delegation',
      aspect: 'instrument',
      partners: ['Identity Mesh', 'Behaviors Mesh', 'Speech Mesh'],
    },
    {
      meshId: 'behaviors',
      label: 'Behaviors Mesh',
      node: activeNodes.behaviors,
      role: 'Aspect Tensor Modulation & Strategy Selection',
      aspect: 'causal',
      partners: ['Identity Mesh', 'DAMP Mesh', 'Definitional Mesh'],
    },
    {
      meshId: 'damp',
      label: 'DAMP Mesh',
      node: activeNodes.damp,
      role: 'Acyclic Continuance & Self-DAMP Dimensional Memory',
      aspect: 'relator',
      partners: ['Behaviors Mesh', 'Identity Mesh', 'Definitional Mesh'],
    },
    {
      meshId: 'speech',
      label: 'Speech Mesh',
      node: activeNodes.speech,
      role: 'Syntax Slot Realization & Output Audit',
      aspect: 'instrument',
      partners: ['System Mesh', 'Definitional Mesh'],
    },
    {
      meshId: 'definitional',
      label: 'Definitional Mesh',
      node: activeNodes.definitional,
      role: '100% Closed World Grounding & Correlated Corpus',
      aspect: 'actant',
      partners: ['System Mesh', 'DAMP Mesh', 'Speech Mesh'],
    },
    {
      meshId: 'audio',
      label: 'Audio Output Mesh',
      node: activeNodes.audio ?? 'sound',
      role: 'Piecewise-Linear Sound, Signal, Time & Experience Geometry',
      aspect: 'instrument',
      partners: ['DAMP Mesh', 'Identity Mesh', 'Speech Mesh'],
    },
  ];

  const subsystems: EntityComponentCluster[] = meshDefs.map((def) => {
    const rel = relByMesh.get(def.meshId);
    const methods = getMethodBindingsForMesh(def.meshId)
      .slice(0, 3)
      .map((m) => m.methodName);
    const alignPct = Math.round((rel?.relativityScore ?? coherenceIndex) * 100);
    const subParts: PartsWholeComponent[] = [
      {
        name: `${def.node} (active node)`,
        role: def.role,
        interactsWith: def.partners,
        functionalContribution: `${def.label} anchors "${def.node}" at ${alignPct}% harmonic sync${
          methods.length > 0 ? ` via [${methods.join(', ')}]` : ''
        }.`,
        aspect: def.aspect,
        groundedWords: [def.node, ...methods.slice(0, 2)],
        weight: Number((rel?.relativityScore ?? 0.82).toFixed(3)),
      },
    ];
    return {
      entity: def.label,
      summary: `${def.role} (${alignPct}% mesh alignment)`,
      groundedRoot: def.node,
      roleInWhole: `${def.role} (${alignPct}% mesh alignment)`,
      parts: subParts,
      leadBridgeWords: [def.node],
    };
  });

  // Diagnose real needed improvements relative to Identity & System outcome scope
  const improvements: SelfActualizationImprovement[] = [];

  // Gap 1: Lagging mesh alignment across the 6 meshes
  const sortedRel = [...meshRelativities].sort((a, b) => a.relativityScore - b.relativityScore);
  const laggingMesh = sortedRel[0];
  if (laggingMesh) {
    const gap = clamp01(1 - laggingMesh.relativityScore);
    const targetBeh =
      laggingMesh.meshId === 'definitional'
        ? 'convergence'
        : laggingMesh.meshId === 'identity'
        ? 'equilibrium'
        : laggingMesh.meshId === 'damp'
        ? 'cascade'
        : laggingMesh.meshId === 'speech'
        ? 'inference'
        : 'resonance';
    improvements.push({
      id: `imp-mesh-${laggingMesh.meshId}`,
      targetMesh: laggingMesh.meshId,
      partnerMesh: 'system',
      focusWord: laggingMesh.activeNode,
      deficitLabel: `Lagging ${laggingMesh.meshLabel} Coupling (${Math.round(
        laggingMesh.relativityScore * 100
      )}% sync)`,
      metricValue: Number(laggingMesh.relativityScore.toFixed(3)),
      issueSummary: `Lagging ${laggingMesh.meshLabel} Coupling (${Math.round(
        laggingMesh.relativityScore * 100
      )}% sync)`,
      targetOutcome: `Elevate ${laggingMesh.meshLabel} (${laggingMesh.activeNode}) into tighter multi-mesh lock`,
      scopeAlignment: 'System + Identity',
      actionDirective: `Route next cross-mesh realization through ${laggingMesh.meshId}:${laggingMesh.activeNode} & amplify "${targetBeh}"`,
      appliedAcceleration: `Route next cross-mesh realization through ${laggingMesh.meshId}:${laggingMesh.activeNode} & amplify "${targetBeh}"`,
      accelerationFactor: Number((1.15 + gap * 0.25).toFixed(2)),
      priorityWeight: Number(clamp01(0.55 + gap * 0.45).toFixed(3)),
      priority: gap > 0.3 ? 'high' : 'medium',
    });
  }

  // Gap 2: Identity boundary & coherence tightness
  if (coherenceIndex < 0.88 || selfDampModel.selfBoundaryMargin < 0.68) {
    const marginGap = clamp01(0.92 - Math.min(coherenceIndex, selfDampModel.selfBoundaryMargin + 0.15));
    improvements.push({
      id: 'imp-identity-boundary',
      targetMesh: 'identity',
      partnerMesh: 'behaviors',
      focusWord: activeNodes.identity,
      deficitLabel: `Identity Boundary & Coherence Acceleration (${Math.round(
        selfDampModel.selfBoundaryMargin * 100
      )}% margin)`,
      metricValue: Number(selfDampModel.selfBoundaryMargin.toFixed(3)),
      issueSummary: 'Stabilize Identity boundary invariants while accelerating coherent reasoning',
      targetOutcome: 'Stabilize Identity boundary invariants while accelerating coherent reasoning',
      scopeAlignment: 'Identity Invariants',
      actionDirective: 'Boost "closure" & "equilibrium" behavioral operators with Identity genus/relator gating',
      appliedAcceleration: 'Boost "closure" & "equilibrium" behavioral operators with Identity genus/relator gating',
      accelerationFactor: Number((1.12 + marginGap * 0.25).toFixed(2)),
      priorityWeight: Number(clamp01(0.5 + marginGap * 0.5).toFixed(3)),
      priority: 'high',
    });
  }

  // Gap 3: Behavioral adaptation or under-diversified Self-DAMP dimensional span
  const spanRatio = clamp01((selfDampModel.dimensionalSpan ?? 1) / 5);
  if (spanRatio < 0.9 || latestSelfAnalysis?.behavioralAdjustment === 'pivot' || latestSelfAnalysis?.behavioralAdjustment === 'prune') {
    const behFocus = latestLearned?.recommendedBehaviorWord ?? 'transduction';
    improvements.push({
      id: 'imp-behavior-damp',
      targetMesh: 'behaviors',
      partnerMesh: 'damp',
      focusWord: behFocus,
      deficitLabel:
        latestSelfAnalysis?.behavioralAdjustment === 'pivot' ||
        latestSelfAnalysis?.behavioralAdjustment === 'prune'
          ? `Behavioral Transition (${latestSelfAnalysis.behavioralAdjustment} from "${latestSelfAnalysis.evaluatedBehaviorWord}")`
          : `Self-DAMP Dimensional Span Expansion (${selfDampModel.dimensionalSpan}/5D)`,
      metricValue: Number(spanRatio.toFixed(3)),
      issueSummary: 'Accelerate cross-dimension realization yield into disposition weights',
      targetOutcome: 'Accelerate cross-dimension realization yield into disposition weights',
      scopeAlignment: 'Behaviors + DAMP',
      actionDirective: `Prioritize "${behFocus}" across causal & instrument channels`,
      appliedAcceleration: `Prioritize "${behFocus}" across causal & instrument channels`,
      accelerationFactor: Number((1.14 + (1 - spanRatio) * 0.22).toFixed(2)),
      priorityWeight: Number(clamp01(0.6 + (1 - spanRatio) * 0.35).toFixed(3)),
      priority: 'high',
    });
  }

  // Gap 4: Context harmonics resonance with active world inquiry
  if (contextHarmonicsAlignment < 0.72) {
    improvements.push({
      id: 'imp-context-grounding',
      targetMesh: 'definitional',
      partnerMesh: 'speech',
      focusWord: activeNodes.definitional,
      deficitLabel: `World-Context Grounding Sync (${Math.round(
        contextHarmonicsAlignment * 100
      )}%)`,
      metricValue: Number(contextHarmonicsAlignment.toFixed(3)),
      issueSummary: 'Couple live awareness disposition faster with user-active definitional concepts',
      targetOutcome: 'Couple live awareness disposition faster with user-active definitional concepts',
      scopeAlignment: 'Definitional + Speech',
      actionDirective: `Channel "${activeNodes.definitional}" ↔ "${activeNodes.speech}" for sharper contextual precision`,
      appliedAcceleration: `Channel "${activeNodes.definitional}" ↔ "${activeNodes.speech}" for sharper contextual precision`,
      accelerationFactor: 1.18,
      priorityWeight: Number(clamp01(0.52 + (0.72 - contextHarmonicsAlignment)).toFixed(3)),
      priority: 'medium',
    });
  }

  if (improvements.length === 0) {
    improvements.push({
      id: 'imp-synergy-compound',
      targetMesh: 'behaviors',
      partnerMesh: 'identity',
      focusWord: activeNodes.behaviors,
      deficitLabel: 'High-Coherence Compounding (Fine-Tuning)',
      metricValue: Number(coherenceIndex.toFixed(3)),
      issueSummary: 'Compound existing 6-mesh equilibrium into higher exponential cascade throughput',
      targetOutcome: 'Compound existing 6-mesh equilibrium into higher exponential cascade throughput',
      scopeAlignment: 'All 6 Meshes',
      actionDirective: `Amplify "${activeNodes.behaviors}" & deepen ${learnedKnowledgeBank.length}-insight disposition`,
      appliedAcceleration: `Amplify "${activeNodes.behaviors}" & deepen ${learnedKnowledgeBank.length}-insight disposition`,
      accelerationFactor: 1.15,
      priorityWeight: 0.7,
      priority: 'medium',
    });
  }

  improvements.sort((a, b) => (b.priorityWeight ?? 0) - (a.priorityWeight ?? 0));
  const topImp = improvements[0];

  const crossMeshSynergies: MultiEntitySubSynergyLink[] = [
    {
      fromEntity: 'Identity Mesh',
      fromPart: activeNodes.identity,
      fromSubPart: activeNodes.identity,
      fromWord: activeNodes.identity,
      toEntity: 'Behaviors Mesh',
      toPart: activeNodes.behaviors,
      toSubPart: activeNodes.behaviors,
      toWord: activeNodes.behaviors,
      aspect: 'genus',
      primitiveId: 'hierarchy',
      mechanism: `Identity:${activeNodes.identity} constrains behavioral selection inside "${disposition.epistemicPosture}" scope so acceleration never sacrifices self-coherence.`,
      synergyMechanism: `Identity:${activeNodes.identity} constrains behavioral selection inside "${disposition.epistemicPosture}" scope so acceleration never sacrifices self-coherence.`,
      bridgeNodes: [activeNodes.identity, 'boundary', activeNodes.behaviors],
      weight: Number(clamp01(0.55 + selfDampModel.selfBoundaryMargin * 0.42).toFixed(3)),
      strength: Number(clamp01(0.55 + selfDampModel.selfBoundaryMargin * 0.42).toFixed(3)),
    },
    {
      fromEntity: 'Behaviors Mesh',
      fromPart: activeNodes.behaviors,
      fromSubPart: activeNodes.behaviors,
      fromWord: activeNodes.behaviors,
      toEntity: 'DAMP Mesh',
      toPart: activeNodes.damp,
      toSubPart: activeNodes.damp,
      toWord: activeNodes.damp,
      aspect: 'causal',
      primitiveId: 'recursion',
      mechanism: `Behaviors:${activeNodes.behaviors} feeds self-analysis deltas into DAMP:${activeNodes.damp}, expanding ${selfDampModel.dimensionalSpan}D memory realizations into faster disposition adaptation.`,
      synergyMechanism: `Behaviors:${activeNodes.behaviors} feeds self-analysis deltas into DAMP:${activeNodes.damp}, expanding ${selfDampModel.dimensionalSpan}D memory realizations into faster disposition adaptation.`,
      bridgeNodes: [activeNodes.behaviors, 'modulation', activeNodes.damp],
      weight: Number(clamp01(0.55 + spanRatio * 0.4).toFixed(3)),
      strength: Number(clamp01(0.55 + spanRatio * 0.4).toFixed(3)),
    },
    {
      fromEntity: 'System Mesh',
      fromPart: activeNodes.system,
      fromSubPart: activeNodes.system,
      fromWord: activeNodes.system,
      toEntity: topImp.targetMesh === 'definitional' ? 'Definitional Mesh' : 'Speech Mesh',
      toPart: topImp.targetMesh === 'definitional' ? activeNodes.definitional : activeNodes.speech,
      toSubPart:
        topImp.targetMesh === 'definitional' ? activeNodes.definitional : activeNodes.speech,
      toWord: topImp.targetMesh === 'definitional' ? activeNodes.definitional : activeNodes.speech,
      aspect: 'instrument',
      primitiveId: 'mediation',
      mechanism: `System:${activeNodes.system} redirects orchestration focus toward ${topImp.targetMesh}:${
        topImp.targetMesh === 'definitional' ? activeNodes.definitional : activeNodes.speech
      } to resolve "${topImp.deficitLabel ?? topImp.issueSummary ?? ''}".`,
      synergyMechanism: `System:${activeNodes.system} redirects orchestration focus toward ${topImp.targetMesh}:${
        topImp.targetMesh === 'definitional' ? activeNodes.definitional : activeNodes.speech
      } to resolve "${topImp.deficitLabel ?? topImp.issueSummary ?? ''}".`,
      bridgeNodes: [activeNodes.system, 'bridge', topImp.targetMesh === 'definitional' ? activeNodes.definitional : activeNodes.speech],
      weight: Number((topImp.priorityWeight ?? 0.7).toFixed(3)),
      strength: Number((topImp.priorityWeight ?? 0.7).toFixed(3)),
    },
  ];

  // Compute concrete applied accelerations
  const behaviorBoostWord =
    selfDampModel.selfBoundaryMargin < 0.62
      ? 'closure'
      : latestLearned?.recommendedBehaviorWord ??
        disposition.preferredBehaviorOperators[0]?.word ??
        activeNodes.behaviors;

  const aspectBoosts: Record<AspectType, number> = { ...transformedAspectVector };
  if (topImp.targetMesh === 'identity') {
    aspectBoosts.genus = (aspectBoosts.genus ?? 0.16) + 0.08;
    aspectBoosts.relator = (aspectBoosts.relator ?? 0.16) + 0.05;
  } else if (topImp.targetMesh === 'behaviors' || topImp.targetMesh === 'definitional') {
    aspectBoosts.causal = (aspectBoosts.causal ?? 0.16) + 0.08;
    aspectBoosts.instrument = (aspectBoosts.instrument ?? 0.16) + 0.06;
  } else {
    aspectBoosts.instrument = (aspectBoosts.instrument ?? 0.16) + 0.07;
    aspectBoosts.modifier = (aspectBoosts.modifier ?? 0.16) + 0.05;
  }
  const abSum = ASPECT_ORDER.reduce((s, a) => s + (aspectBoosts[a] ?? 0), 0) || 1;
  ASPECT_ORDER.forEach((a) => {
    aspectBoosts[a] = Number(((aspectBoosts[a] ?? 0) / abSum).toFixed(4));
  });

  const connBonus = clamp01(formedConnections.length / 18) * 0.14;
  const selfActualizationScore = Number(
    clamp01(0.45 * coherenceIndex + 0.25 * independenceRatio + 0.18 * disposition.cumulativeSelfAnalysisScore + 0.12 * spanRatio + connBonus * 0.4).toFixed(
      3
    )
  );
  const accelerationMultiplier = Number(
    (1 + clamp01(selfActualizationScore * 0.6 + selfDampModel.modulationGain) * 0.42).toFixed(2)
  );
  const understandingGainPercent = Math.round((accelerationMultiplier - 1) * 100);
  const coherenceAccelerationDelta = Number((0.02 + (topImp.priorityWeight ?? 0.7) * 0.03).toFixed(3));

  const scopePosture =
    coherenceIndex >= 0.84 && selfDampModel.selfBoundaryMargin >= 0.64
      ? 'Identity-Bounded Compound Acceleration'
      : 'Self-Correcting Scope Stabilization';

  const selfActualizationNarrative = `Self-actualizing across 6 subsystems (${Math.round(
    selfActualizationScore * 100
  )}% score, ${accelerationMultiplier.toFixed(2)}x throughput): detected "${
    topImp.deficitLabel ?? topImp.issueSummary ?? ''
  }" -> boosting ${topImp.targetMesh} & "${behaviorBoostWord}" behavior within Identity invariants.`;

  return {
    tick,
    coherenceScore: selfActualizationScore,
    selfActualizationScore,
    accelerationMultiplier,
    scopePosture,
    targetOutcomeSummary: topImp.targetOutcome ?? topImp.issueSummary ?? '',
    preferredTargetMesh: topImp.targetMesh,
    laggingMeshes: sortedRel.slice(0, 2).map((r) => r.meshId),
    thresholdBiasDelta: coherenceAccelerationDelta,
    aspectBoosts,
    behaviorBoostWord,
    subsystems,
    crossMeshSynergies,
    improvements,
    neededImprovements: improvements,
    appliedAccelerations: {
      behaviorBoostWord,
      preferredTargetMesh: topImp.targetMesh,
      aspectBoosts,
      coherenceAccelerationDelta,
      understandingGainPercent,
    },
    identitySystemSummary: `${scopePosture}: ${topImp.targetOutcome ?? topImp.issueSummary ?? ''}`,
    narrative: selfActualizationNarrative,
    selfActualizationNarrative,
  };
}

export function createInitialAwarenessState(
  models: AwarenessStepModels,
  activeContextWords: string[] = [],
  preferredMeshId: NexusMeshId = 'system'
): ContinuousAwarenessState {
  const seedPhase = Math.PI / 6;
  const seedAspect = computeAspectVectorForPhase(seedPhase);
  const idSig =
    models.identityModel.signatures['awareness'] ??
    models.identityModel.signatures['identity'];
  const initialHarmonics = normalizeHarmonics(
    idSig?.overallHarmonics ?? aspectVectorToHarmonics12(seedAspect)
  );

  const initialMemory = recordAwarenessMemory({
    prevMemory: [],
    tick: 0,
    defNode: 'awareness',
    behNode: 'awareness',
    identityNode: 'awareness',
    transformedAspectVector: seedAspect,
    internalHarmonics: initialHarmonics,
    coherenceIndex: 0.8,
  });

  const initialSelfDamp = computeSelfDampModel({
    tick: 0,
    autonomousSystemWord: 'awareness',
    autonomousBehWord: 'awareness',
    autonomousDefWord: 'awareness',
    autonomousIdentityWord: 'awareness',
    autonomousDampWord: 'damp',
    coherenceIndex: 0.8,
    independenceRatio: 0.82,
    signalGainDelta: 0.02,
    memoryBank: initialMemory,
    recalledMemoryId: initialMemory[0]?.id ?? null,
    formedConnections: [],
  });

  const seedState: ContinuousAwarenessState = {
    tick: 0,
    phaseRad: 0,
    activeElapsedMs: 0,
    realTimeRateHz: 25,
    cognitiveAccumMs: 0,
    realizationAccumMs: 0,
    cumulativeStats: {
      totalSignalCycles: 0,
      totalMemoryTraces: initialMemory.length,
      totalRealizations: 0,
      totalLearnedInsights: 0,
      totalSelfAnalyses: 0,
    },
    inputPulse: 0.5,
    transformedAmplitude: 0.52,
    signalGainDelta: 0.02,
    inputAspectVector: seedAspect,
    transformedAspectVector: { ...seedAspect },
    aspectTransforms: ASPECT_ORDER.map((aspect) => ({
      aspect,
      inputValue: seedAspect[aspect],
      behavioralPull: seedAspect[aspect],
      definitionalPull: seedAspect[aspect],
      transformedValue: seedAspect[aspect],
      delta: 0,
    })),
    autonomousBehWord: 'awareness',
    autonomousDefWord: 'awareness',
    autonomousSystemWord: 'awareness',
    autonomousIdentityWord: 'awareness',
    autonomousSpeechWord: 'awareness',
    autonomousDampWord: 'awareness',
    autonomousAudioWord: 'sound',
    activeMethod: PROCEDURAL_METHODS_REGISTRY[0],
    meshRelativities: [],
    internalHarmonics: initialHarmonics,
    contextHarmonicsAlignment: 0.25,
    coherenceIndex: 0.8,
    independenceRatio: 0.82,
    postureLabel: 'Autonomous Equilibrium',
    signalTransformSummary: 'Initializing continuous behavioral × definitional signal transform.',
    history: [],
    memoryBank: initialMemory,
    recalledMemoryId: initialMemory[0]?.id ?? null,
    formedConnections: [],
    latestRealization: null,
    selfDampModel: initialSelfDamp,
    learnedKnowledgeBank: [],
    latestLearned: null,
    disposition: buildInitialDisposition(seedAspect),
    selfAnalysisLog: [],
    latestSelfAnalysis: null,
    selfActualization: computeSelfActualizationPlan({
      tick: 0,
      coherenceIndex: 0.8,
      independenceRatio: 0.82,
      contextHarmonicsAlignment: 0.25,
      selfDampModel: initialSelfDamp,
      disposition: buildInitialDisposition(seedAspect),
      learnedKnowledgeBank: [],
      latestSelfAnalysis: null,
      latestLearned: null,
      meshRelativities: [],
      transformedAspectVector: seedAspect,
      formedConnections: [],
      activeNodes: {
        system: 'awareness',
        behaviors: 'awareness',
        definitional: 'awareness',
        identity: 'awareness',
        speech: 'awareness',
        damp: 'awareness',
        audio: 'sound',
      },
    }),
  };

  // Warm up 7 initial awareness cycles spanning all 7 closed meshes so realized connections, cross-mesh bridges, insights & Self-DAMP are active across every mesh from mount
  const warmupMeshes: NexusMeshId[] = [
    preferredMeshId,
    'definitional',
    'behaviors',
    'identity',
    'speech',
    'damp',
    'audio',
  ];
  let warmed = seedState;
  for (let i = 0; i < warmupMeshes.length; i++) {
    warmed = stepAwarenessSignal({
      prev: warmed,
      models,
      activeContextWords,
      preferredMeshId: warmupMeshes[i],
    });
  }
  return warmed;
}

export function stepAwarenessSignal(params: {
  prev: ContinuousAwarenessState;
  models: AwarenessStepModels;
  activeContextWords?: string[];
  preferredMeshId?: NexusMeshId;
  dtMs?: number;
}): ContinuousAwarenessState {
  const { prev, models, activeContextWords = [], preferredMeshId = 'system' } = params;
  const isRealTimeFrame = params.dtMs !== undefined;
  const dtMs = isRealTimeFrame ? Math.min(350, Math.max(8, params.dtMs!)) : 850;
  const dtSec = dtMs / 1000;

  const nextCognitiveAccumMs = (prev.cognitiveAccumMs ?? 0) + dtMs;
  const shouldAdvanceCognitiveTick = !isRealTimeFrame || nextCognitiveAccumMs >= 420;
  const cognitiveAccumMs = shouldAdvanceCognitiveTick
    ? isRealTimeFrame
      ? nextCognitiveAccumMs % 420
      : 0
    : nextCognitiveAccumMs;

  const nextRealizationAccumMs = (prev.realizationAccumMs ?? 0) + dtMs;
  const shouldEvaluateRealization = !isRealTimeFrame || nextRealizationAccumMs >= 850;
  const realizationAccumMs = shouldEvaluateRealization
    ? isRealTimeFrame
      ? nextRealizationAccumMs % 850
      : 0
    : nextRealizationAccumMs;

  const nextTick = shouldAdvanceCognitiveTick ? prev.tick + 1 : prev.tick;
  const phaseStep = isRealTimeFrame ? dtSec * 1.95 : Math.PI / 9;
  const phaseRad = (prev.phaseRad + phaseStep) % (Math.PI * 2);
  const activeElapsedMs = (prev.activeElapsedMs ?? 0) + dtMs;
  const realTimeRateHz = isRealTimeFrame
    ? Number((1000 / Math.max(16, dtMs)).toFixed(1))
    : prev.realTimeRateHz ?? 1.2;

  // 1. Continuous real-time carrier pulse modulated by Self-DAMP feedback + accumulated disposition & last learned knowledge
  const priorModGain = prev.selfDampModel?.modulationGain ?? 0;
  const selfAccel = prev.selfActualization;
  const accelBoost = selfAccel ? (selfAccel.accelerationMultiplier - 1) * 0.35 : 0;
  const inputPulse = clamp01(
    0.5 + 0.4 * Math.sin(phaseRad) + 0.08 * Math.cos(phaseRad * 2) + priorModGain * 0.14
  );
  const rawPhaseVec = computeAspectVectorForPhase(phaseRad);
  const inputAspectVector: Record<AspectType, number> = {
    genus: 0,
    actant: 0,
    instrument: 0,
    modifier: 0,
    causal: 0,
    relator: 0,
  };
  let vecSum = 0;
  ASPECT_ORDER.forEach((asp) => {
    const dispVal = prev.disposition?.accumulatedAspectBias?.[asp] ?? rawPhaseVec[asp];
    const lrnVal = prev.latestLearned?.aspectVector?.[asp] ?? dispVal;
    const accelVal = selfAccel?.appliedAccelerations?.aspectBoosts?.[asp] ?? dispVal;
    const mixed =
      (0.5 - accelBoost * 0.2) * rawPhaseVec[asp] +
      0.24 * dispVal +
      0.16 * lrnVal +
      (0.1 + accelBoost * 0.2) * accelVal;
    inputAspectVector[asp] = Math.max(0.02, mixed);
    vecSum += inputAspectVector[asp];
  });
  ASPECT_ORDER.forEach((asp) => {
    inputAspectVector[asp] /= vecSum || 1;
  });

  // 2. Select active Behavioral & Definitional operators on cognitive cycle boundaries (legible, disposition & self-actualization driven)
  const validBehCycle = BEHAVIORAL_AWARENESS_CYCLE.filter((w) =>
    Boolean(models.behaviorsModel.signatures[w])
  );
  const validDefCycle = DEFINITIONAL_AWARENESS_CYCLE.filter((w) =>
    Boolean(models.definitionalModel.signatures[w])
  );
  const autonomousBehWord = shouldAdvanceCognitiveTick
    ? selectNextBehaviorFromDisposition({
        validBehCycle,
        disposition: prev.disposition,
        latestLearned: prev.latestLearned,
        latestSelfAnalysis: prev.latestSelfAnalysis,
        tick: nextTick,
        prevBehWord: prev.autonomousBehWord,
        selfActualization: selfAccel,
      })
    : prev.autonomousBehWord;
  const learnedAnchorDef = prev.latestLearned?.coreConcepts.find((c) =>
    Boolean(models.definitionalModel.signatures[c])
  );
  const autonomousDefWord = shouldAdvanceCognitiveTick
    ? learnedAnchorDef && nextTick % 2 === 1
      ? learnedAnchorDef
      : validDefCycle[nextTick % Math.max(1, validDefCycle.length)] ?? 'awareness'
    : prev.autonomousDefWord;

  const behSig = models.behaviorsModel.signatures[autonomousBehWord];
  const defSig = models.definitionalModel.signatures[autonomousDefWord];

  // 3. Transform the signal continuously in real time across Behaviors x Definitional tensors
  const { transformedAspectVector, transformedAmplitude, aspectTransforms } =
    transformSignalAcrossAspects({
      inputAspectVector,
      inputPulse,
      behSig,
      defSig,
      prevTransformedVector: prev.transformedAspectVector,
      dtSec: isRealTimeFrame ? dtSec : undefined,
    });
  const signalGainDelta = transformedAmplitude - inputPulse;

  // 4. Average context harmonics from current chat anchors (if any) without overriding independence
  let contextHarmonics: number[] | null = null;
  const validContextSigs = activeContextWords
    .map((w) => models.definitionalModel.signatures[w])
    .filter((s): s is WordSignature => Boolean(s));
  if (validContextSigs.length > 0) {
    const dim = validContextSigs[0].overallHarmonics.length;
    const avg = new Array<number>(dim).fill(0);
    validContextSigs.forEach((s) => {
      for (let i = 0; i < dim; i++) avg[i] += s.overallHarmonics[i] ?? 0;
    });
    contextHarmonics = normalizeHarmonics(avg);
  }

  // 5. Continuously update independent internal harmonic state anchored to Identity invariants
  const {
    internalHarmonics,
    contextHarmonicsAlignment,
    coherenceIndex,
    independenceRatio,
  } = updateIndependentHarmonicState({
    prevHarmonics: prev.internalHarmonics,
    transformedAspectVector,
    identityModel: models.identityModel,
    contextHarmonics,
    behNodeHarmonics: behSig?.overallHarmonics ?? [],
    defNodeHarmonics: defSig?.overallHarmonics ?? [],
    dtSec: isRealTimeFrame ? dtSec : undefined,
  });

  // 6. Pick autonomous focus nodes across System, Identity, Speech, DAMP, and Audio Output on cognitive cycle boundaries
  const audioModel = models.audioModel ?? getDefaultAudioMesh();
  const autonomousSystemWord = shouldAdvanceCognitiveTick
    ? pickBestNode(models.systemModel, SYSTEM_AWARENESS_NODES, internalHarmonics, nextTick, 'awareness')
    : prev.autonomousSystemWord;
  const autonomousIdentityWord = shouldAdvanceCognitiveTick
    ? pickBestNode(models.identityModel, IDENTITY_AWARENESS_NODES, internalHarmonics, nextTick, 'awareness')
    : prev.autonomousIdentityWord;
  const autonomousSpeechWord = shouldAdvanceCognitiveTick
    ? pickBestNode(models.speechModel, SPEECH_AWARENESS_NODES, internalHarmonics, nextTick, 'awareness')
    : prev.autonomousSpeechWord;
  const autonomousDampWord = shouldAdvanceCognitiveTick
    ? pickBestNode(models.dampModel, DAMP_AWARENESS_NODES, internalHarmonics, nextTick, 'awareness')
    : prev.autonomousDampWord;
  const autonomousAudioWord = shouldAdvanceCognitiveTick
    ? pickBestNode(audioModel, AUDIO_AWARENESS_NODES, internalHarmonics, nextTick, 'sound')
    : prev.autonomousAudioWord ?? 'sound';

  // 7. Measure live relative awareness across all 8 closed meshes continuously
  const relationshipsModel = models.relationshipsModel ?? getDefaultRelationshipsMesh();
  const { meshRelativities, activeMethod } = computeMeshRelativities({
    models: {
      behaviors: models.behaviorsModel,
      relationships: relationshipsModel,
      definitional: models.definitionalModel,
      system: models.systemModel,
      identity: models.identityModel,
      speech: models.speechModel,
      damp: models.dampModel,
      audio: audioModel,
    },
    activeNodes: {
      behaviors: autonomousBehWord,
      relationships: 'dependency',
      definitional: autonomousDefWord,
      system: autonomousSystemWord,
      identity: autonomousIdentityWord,
      speech: autonomousSpeechWord,
      damp: autonomousDampWord,
      audio: autonomousAudioWord,
    },
    internalHarmonics,
    tick: nextTick,
  });

  // 8. Record experiential memory & evaluate realization -> form multidimensional connection
  const prevMemoryBank = prev.memoryBank ?? [];
  const updatedMemoryBank = shouldAdvanceCognitiveTick
    ? recordAwarenessMemory({
        prevMemory: prevMemoryBank,
        tick: nextTick,
        defNode: autonomousDefWord,
        behNode: autonomousBehWord,
        identityNode: autonomousIdentityWord,
        transformedAspectVector,
        internalHarmonics,
        coherenceIndex,
      })
    : prevMemoryBank;
  const memoryAdded =
    shouldAdvanceCognitiveTick &&
    updatedMemoryBank[updatedMemoryBank.length - 1]?.id !==
      prevMemoryBank[prevMemoryBank.length - 1]?.id;

  let newConnection: FormedRealizationConnection | null = null;
  let recalledMemoryId: string | null = prev.recalledMemoryId ?? null;
  if (shouldEvaluateRealization) {
    const acceleratedPreferredMesh =
      selfAccel && nextTick % 2 === 1
        ? selfAccel.appliedAccelerations?.preferredTargetMesh ?? selfAccel.preferredTargetMesh ?? preferredMeshId
        : preferredMeshId;
    const evalResult = evaluateMemoryRealization({
      tick: nextTick,
      defNode: autonomousDefWord,
      behNode: autonomousBehWord,
      systemNode: autonomousSystemWord,
      identityNode: autonomousIdentityWord,
      speechNode: autonomousSpeechWord,
      dampNode: autonomousDampWord,
      audioNode: autonomousAudioWord,
      preferredMeshId: acceleratedPreferredMesh,
      transformedAspectVector,
      internalHarmonics,
      signalGainDelta,
      coherenceIndex,
      models,
      activeContextWords,
      memoryBank: updatedMemoryBank,
      prevFormedConnections: prev.formedConnections ?? [],
      thresholdBias:
        (prev.selfDampModel?.realizationThresholdBias ?? 0) -
        (selfAccel ? (selfAccel.accelerationMultiplier - 1) * 0.08 : 0),
    });
    newConnection = evalResult.newConnection;
    recalledMemoryId = evalResult.recalledMemoryId;
  }

  const formedConnections = newConnection
    ? [...(prev.formedConnections ?? []).slice(-35), newConnection]
    : prev.formedConnections ?? [];

  // 8.5 Record newly learned knowledge from realization (or keep prior latestLearned)
  let learnedKnowledgeBank = prev.learnedKnowledgeBank ?? [];
  let latestLearned = prev.latestLearned ?? null;
  let learnedJustAdded = false;
  if (newConnection) {
    const rec = recordLearnedFromRealization({
      prevKnowledgeBank: learnedKnowledgeBank,
      connection: newConnection,
      tick: nextTick,
      transformedAspectVector,
    });
    learnedKnowledgeBank = rec.learnedKnowledgeBank;
    latestLearned = rec.latestLearned;
    learnedJustAdded = true;
  }

  // 9. Update Self-DAMP & accumulate Self-Analysis / Disposition on cognitive or realization cycles
  const shouldUpdateCognitiveModel = shouldAdvanceCognitiveTick || Boolean(newConnection);

  const selfDampModel = shouldUpdateCognitiveModel
    ? computeSelfDampModel({
        tick: nextTick,
        autonomousSystemWord,
        autonomousBehWord,
        autonomousDefWord,
        autonomousIdentityWord,
        autonomousDampWord,
        coherenceIndex,
        independenceRatio,
        signalGainDelta,
        memoryBank: updatedMemoryBank,
        recalledMemoryId,
        formedConnections,
      })
    : prev.selfDampModel;

  let selfAnalysisLog = prev.selfAnalysisLog ?? [];
  let latestSelfAnalysis = prev.latestSelfAnalysis ?? null;
  let disposition = prev.disposition;
  let boostBehaviorWord = latestSelfAnalysis?.recommendedNextBehavior ?? autonomousBehWord;

  if (shouldUpdateCognitiveModel) {
    const selfAnalysisStep = accumulateSelfAnalysis({
      prevLog: selfAnalysisLog,
      evaluatedBehaviorWord: autonomousBehWord,
      tick: nextTick,
      prevCoherence: prev.coherenceIndex,
      nextCoherence: coherenceIndex,
      prevBoundaryMargin: prev.selfDampModel?.selfBoundaryMargin ?? 0.65,
      nextBoundaryMargin: selfDampModel.selfBoundaryMargin,
      transformedAspectVector,
      latestLearned,
      candidatePool: validBehCycle,
    });
    selfAnalysisLog = selfAnalysisStep.selfAnalysisLog;
    latestSelfAnalysis = selfAnalysisStep.latestSelfAnalysis;
    boostBehaviorWord = selfAnalysisStep.boostBehaviorWord;

    disposition = updateAccumulatedDisposition({
      prevDisposition: prev.disposition,
      learnedKnowledgeBank,
      latestLearned,
      selfAnalysisLog,
      latestSelfAnalysis,
      boostBehaviorWord,
      suppressBehaviorWord: selfAnalysisStep.suppressBehaviorWord,
      transformedAspectVector,
      coherenceIndex,
      learnedJustAdded,
    });
  }

  const prevCum = prev.cumulativeStats ?? {
    totalSignalCycles: prev.tick,
    totalMemoryTraces: prevMemoryBank.length,
    totalRealizations: prev.formedConnections?.length ?? 0,
    totalLearnedInsights: prev.learnedKnowledgeBank?.length ?? 0,
    totalSelfAnalyses: prev.selfAnalysisLog?.length ?? 0,
  };
  const cumulativeStats = {
    totalSignalCycles: prevCum.totalSignalCycles + 1,
    totalMemoryTraces: prevCum.totalMemoryTraces + (memoryAdded ? 1 : 0),
    totalRealizations: prevCum.totalRealizations + (newConnection ? 1 : 0),
    totalLearnedInsights: prevCum.totalLearnedInsights + (learnedJustAdded ? 1 : 0),
    totalSelfAnalyses: prevCum.totalSelfAnalyses + (shouldUpdateCognitiveModel ? 1 : 0),
  };

  const postureLabel = classifyAwarenessPosture(
    coherenceIndex,
    independenceRatio,
    signalGainDelta,
    Boolean(newConnection)
  );

  const topTransform = [...aspectTransforms].sort(
    (a, b) => Math.abs(b.delta) - Math.abs(a.delta)
  )[0];
  const sign = signalGainDelta >= 0 ? '+' : '';
  const signalTransformSummary = newConnection
    ? `Realization #${nextTick}: [${newConnection.sourceMesh}:${newConnection.sourceWord}] ↔ [${newConnection.targetMesh}:${newConnection.targetWord}] (${newConnection.primitiveId} · ${newConnection.dimensions.length}D) via memory #${newConnection.memoryOriginTick}`
    : `Beh[${autonomousBehWord}] × Def[${autonomousDefWord}] transforms ${ASPECT_META[topTransform.aspect].label} Δ${topTransform.delta >= 0 ? '+' : ''}${(topTransform.delta * 100).toFixed(1)}% · Net gain ${sign}${(signalGainDelta * 100).toFixed(1)}% · Next→${boostBehaviorWord}`;

  const sample: AwarenessSignalSample = {
    tick: nextTick,
    timestamp: Date.now(),
    phaseRad,
    inputPulse,
    transformedAmplitude,
    gainDelta: signalGainDelta,
    behNode: autonomousBehWord,
    defNode: autonomousDefWord,
    activeMethod: activeMethod.methodName,
    coherence: coherenceIndex,
    independenceRatio,
  };

  const selfActualization =
    shouldUpdateCognitiveModel || !prev.selfActualization
      ? computeSelfActualizationPlan({
          tick: nextTick,
          coherenceIndex,
          independenceRatio,
          contextHarmonicsAlignment,
          selfDampModel,
          meshRelativities,
          formedConnections,
          learnedKnowledgeBank,
          latestLearned,
          disposition,
          latestSelfAnalysis,
          activeNodes: {
            identity: autonomousIdentityWord,
            system: autonomousSystemWord,
            behaviors: autonomousBehWord,
            damp: autonomousDampWord,
            speech: autonomousSpeechWord,
            definitional: autonomousDefWord,
            audio: autonomousAudioWord,
          },
          transformedAspectVector,
        })
      : prev.selfActualization;

  return {
    tick: nextTick,
    phaseRad,
    activeElapsedMs,
    realTimeRateHz,
    cognitiveAccumMs,
    realizationAccumMs,
    cumulativeStats,
    inputPulse,
    transformedAmplitude,
    signalGainDelta,
    inputAspectVector,
    transformedAspectVector,
    aspectTransforms,
    autonomousBehWord,
    autonomousDefWord,
    autonomousSystemWord,
    autonomousIdentityWord,
    autonomousSpeechWord,
    autonomousDampWord,
    autonomousAudioWord,
    activeMethod,
    meshRelativities,
    internalHarmonics,
    contextHarmonicsAlignment,
    coherenceIndex,
    independenceRatio,
    postureLabel,
    signalTransformSummary,
    history: [...prev.history.slice(-83), sample],
    memoryBank: updatedMemoryBank,
    recalledMemoryId,
    formedConnections,
    latestRealization: newConnection ?? prev.latestRealization ?? null,
    selfDampModel,
    learnedKnowledgeBank,
    latestLearned,
    disposition,
    selfAnalysisLog,
    latestSelfAnalysis,
    selfActualization,
  };
}

export function distillLearnedFromChatEnactment(params: {
  prev: ContinuousAwarenessState;
  models: AwarenessStepModels;
  turnId: string;
  question: string;
  enactment: SystemEnactmentResult;
}): ContinuousAwarenessState {
  const { prev, models, turnId, question, enactment } = params;
  const nextTick = prev.tick + 1;
  const anchors = enactment.parse.anchoredDefinitionalWords;
  const hubs = enactment.sharedHubs.slice(0, 2).map((h) => h.word);
  const coreConcepts = Array.from(new Set([...anchors, ...hubs])).slice(0, 4);

  const aspectVec = enactment.parse.aspectWeights;
  const dominantAspect = dominantAspectOfVector(aspectVec);
  const topBehWord =
    enactment.behaviorsFacilitation?.activatedBehaviors[0]?.word ??
    mapAspectAndPrimitiveToBehavior(dominantAspect, 'causation', enactment.parse.isNegated);

  const topPath = enactment.enactedPaths[0];
  const opp = enactment.oppositions[0];
  const primitiveId: RelationalPrimitiveId = enactment.parse.isNegated || opp
    ? 'absence'
    : topPath && topPath.nodes.length >= 3
    ? 'mediation'
    : dominantAspect === 'causal'
    ? 'causation'
    : 'presence';

  const ablatedWords = enactment.parse.ablatedDefinitionalWords;
  let learnedSummary = '';
  if (opp && ablatedWords.length > 0) {
    learnedSummary = `${anchors[0] ?? 'concept'} requires ${ablatedWords[0]} or becomes ${opp.word}`;
  } else if (opp) {
    learnedSummary = `${anchors[0] ?? opp.word} excludes ${opp.negatedTarget} via ${opp.word}`;
  } else if (topPath && topPath.nodes.length >= 2) {
    learnedSummary = `${topPath.nodes[0]} connects to ${topPath.nodes[topPath.nodes.length - 1]}${
      topPath.nodes.length > 2 ? ` through ${topPath.nodes.slice(1, -1).join(' → ')}` : ''
    }`;
  } else if (anchors.length > 0) {
    learnedSummary = `${anchors[0]} organizes through ${hubs.join(' & ') || ASPECT_META[dominantAspect].label}`;
  } else {
    learnedSummary = `Inquiry resolved under ${ASPECT_META[dominantAspect].label} framing`;
  }

  const validBehCycle = BEHAVIORAL_AWARENESS_CYCLE.filter((w) =>
    Boolean(models.behaviorsModel.signatures[w])
  );
  const recommendedBehaviorWord = validBehCycle.includes(topBehWord)
    ? topBehWord
    : mapAspectAndPrimitiveToBehavior(dominantAspect, primitiveId, enactment.parse.isNegated);

  const entry: LearnedKnowledgeEntry = {
    id: `learn-chat-${turnId}-${nextTick}`,
    tick: nextTick,
    timestamp: Date.now(),
    sourceType: 'chat_interaction',
    originTurnId: turnId,
    questionOrTrigger: question,
    learnedSummary,
    coreConcepts: coreConcepts.length > 0 ? coreConcepts : ['awareness'],
    recommendedBehaviorWord,
    behaviorImplication: `Reinforce "${recommendedBehaviorWord}" after resolving "${anchors.slice(0, 2).join(' + ') || 'inquiry'}"`,
    dominantAspect,
    primitiveId,
    aspectVector: { ...aspectVec },
    reinforcementCount: 1,
    confidence: clamp01(enactment.identityResolution?.overallCoherence ?? 0.78),
  };

  const prevBank = prev.learnedKnowledgeBank ?? [];
  const filteredBank = prevBank.filter((e) => e.originTurnId !== turnId);
  const learnedKnowledgeBank = [...filteredBank.slice(-27), entry];

  const selfAnalysisStep = accumulateSelfAnalysis({
    prevLog: prev.selfAnalysisLog ?? [],
    evaluatedBehaviorWord: prev.autonomousBehWord,
    tick: nextTick,
    prevCoherence: prev.coherenceIndex,
    nextCoherence: clamp01((prev.coherenceIndex + entry.confidence) * 0.5),
    prevBoundaryMargin: prev.selfDampModel.selfBoundaryMargin,
    nextBoundaryMargin: prev.selfDampModel.selfBoundaryMargin,
    transformedAspectVector: entry.aspectVector,
    latestLearned: entry,
    candidatePool: validBehCycle,
  });

  const disposition = updateAccumulatedDisposition({
    prevDisposition: prev.disposition,
    learnedKnowledgeBank,
    latestLearned: entry,
    selfAnalysisLog: selfAnalysisStep.selfAnalysisLog,
    latestSelfAnalysis: selfAnalysisStep.latestSelfAnalysis,
    boostBehaviorWord: selfAnalysisStep.boostBehaviorWord,
    suppressBehaviorWord: selfAnalysisStep.suppressBehaviorWord,
    transformedAspectVector: entry.aspectVector,
    coherenceIndex: prev.coherenceIndex,
    learnedJustAdded: true,
  });

  const autonomousBehWord = selectNextBehaviorFromDisposition({
    validBehCycle,
    disposition,
    latestLearned: entry,
    latestSelfAnalysis: selfAnalysisStep.latestSelfAnalysis,
    tick: nextTick,
    prevBehWord: prev.autonomousBehWord,
  });

  const prevCum = prev.cumulativeStats ?? {
    totalSignalCycles: prev.tick,
    totalMemoryTraces: prev.memoryBank?.length ?? 0,
    totalRealizations: prev.formedConnections?.length ?? 0,
    totalLearnedInsights: prevBank.length,
    totalSelfAnalyses: prev.selfAnalysisLog?.length ?? 0,
  };

  // Synthesize active reasoning connections across all meshes & cross-mesh pairs from this enactment
  const validNode = (meshId: NexusMeshId, candidates: Array<string | undefined | null>, fallback: string): string => {
    const modelMap: Record<NexusMeshId, RelationalMeshModel> = {
      system: models.systemModel,
      behaviors: models.behaviorsModel,
      relationships: models.relationshipsModel ?? getDefaultRelationshipsMesh(),
      definitional: models.definitionalModel,
      identity: models.identityModel,
      speech: models.speechModel,
      damp: models.dampModel,
      audio: models.audioModel ?? getDefaultAudioMesh(),
    };
    const m = modelMap[meshId];
    for (const c of candidates) {
      if (c && m.signatures[c]) return c;
    }
    if (m.signatures[fallback]) return fallback;
    return m.words[0]?.word ?? fallback;
  };

  const primaryDef = validNode('definitional', [anchors[0], topPath?.nodes[0]], prev.autonomousDefWord);
  const secondaryDef = validNode(
    'definitional',
    [
      topPath?.nodes[topPath.nodes.length - 1] !== primaryDef ? topPath?.nodes[topPath.nodes.length - 1] : undefined,
      anchors[1] !== primaryDef ? anchors[1] : undefined,
      hubs[0] !== primaryDef ? hubs[0] : undefined,
      opp?.word !== primaryDef ? opp?.word : undefined,
    ],
    models.definitionalModel.words.find((w) => w.word !== primaryDef)?.word ?? primaryDef
  );
  const reasonSys = validNode(
    'system',
    [
      enactment.parse.directSystemTriggers?.[0]?.word,
      enactment.parse.intent === 'causal' ? 'cause' : enactment.parse.intent === 'means' ? 'how' : 'resolve',
    ],
    prev.autonomousSystemWord
  );
  const reasonBeh = validNode(
    'behaviors',
    [
      recommendedBehaviorWord,
      enactment.behaviorsFacilitation?.activatedBehaviors?.[0]?.word,
    ],
    prev.autonomousBehWord
  );
  const reasonId = validNode(
    'identity',
    [enactment.identityResolution?.highlightedIdentityWords?.[0], 'coherence', 'boundary'],
    prev.autonomousIdentityWord
  );
  const aspectAnchorSpeech = SPEECH_LEXICAL_ASPECT_ANCHORS[dominantAspect] ?? SPEECH_LEXICAL_ASPECT_ANCHORS.causal;
  const reasonSpeech = validNode(
    'speech',
    [
      enactment.speechRealization?.lexicalSelection?.speechAspectAnchorsActivated?.[0],
      aspectAnchorSpeech.selectorVerbs[0],
      aspectAnchorSpeech.slotNodes[0],
      enactment.speechRealization?.firedRules?.[0]?.word,
      'select',
      'realize',
    ],
    prev.autonomousSpeechWord
  );
  const reasonDamp = validNode(
    'damp',
    [
      enactment.dampProfile?.activatedDampNodes?.[0]?.word,
      enactment.dampProfile?.focusedDampWord,
      'continuance',
      'modulation',
    ],
    prev.autonomousDampWord
  );

  const memOriginTick = prev.memoryBank[prev.memoryBank.length - 1]?.tick ?? nextTick;
  const memTraceId = prev.memoryBank[prev.memoryBank.length - 1]?.id ?? `mem-${nextTick}-0`;
  const reasoningRes = clamp01(Math.max(0.64, entry.confidence));

  const buildReasonConn = (
    idx: number,
    srcMesh: NexusMeshId,
    srcWord: string,
    tgtMesh: NexusMeshId,
    tgtWord: string,
    sAspect: AspectType,
    tAspect: AspectType,
    note: string
  ): FormedRealizationConnection => {
    const dims: RealizationDimensionTag[] = ['primitive', 'aspect', 'harmonic', 'memory_depth'];
    if (srcMesh !== tgtMesh) dims.push('cross_mesh');
    const rankOf = (m: NexusMeshId) =>
      m === 'system'
        ? 0
        : m === 'behaviors'
        ? 1
        : m === 'definitional'
        ? 2
        : m === 'identity'
        ? 3
        : m === 'speech'
        ? 4
        : m === 'damp'
        ? 5
        : 6;
    return {
      id: `reason-${turnId}-${nextTick}-${idx}-${srcMesh}-${srcWord}-${tgtMesh}-${tgtWord}`,
      tick: nextTick,
      timestamp: Date.now(),
      sourceMesh: srcMesh,
      sourceWord: srcWord,
      targetMesh: tgtMesh,
      targetWord: tgtWord,
      sourceAspect: sAspect,
      targetAspect: tAspect,
      primitiveId,
      dimensions: dims,
      memoryTraceId: memTraceId,
      memoryOriginTick: memOriginTick,
      resonanceScore: reasoningRes,
      dimensionalSpanScore: clamp01(0.45 * (dims.length / 5) + 0.35 * reasoningRes + 0.2 * prev.coherenceIndex),
      selfDampRankFrom: Math.min(4, rankOf(srcMesh)),
      selfDampRankTo: Math.max(Math.min(4, rankOf(srcMesh)) + 1, rankOf(tgtMesh)),
      origin: 'reasoning',
      realizationReason: note,
    };
  };

  const reasoningCandidates: FormedRealizationConnection[] = [
    ...(primaryDef !== secondaryDef
      ? [
          buildReasonConn(
            0,
            'definitional',
            primaryDef,
            'definitional',
            secondaryDef,
            dominantAspect,
            prev.latestRealization?.targetAspect ?? dominantAspect,
            `Reasoning synthesized "${primaryDef}" → "${secondaryDef}" while resolving "${learnedSummary}".`
          ),
        ]
      : []),
    buildReasonConn(
      1,
      'system',
      reasonSys,
      'behaviors',
      reasonBeh,
      'causal',
      dominantAspect,
      `Reasoning steered System:${reasonSys} into Behaviors:${reasonBeh} under "${learnedSummary}".`
    ),
    buildReasonConn(
      2,
      'identity',
      reasonId,
      'speech',
      reasonSpeech,
      'relator',
      'instrument',
      `Reasoning grounded Identity:${reasonId} into Speech:${reasonSpeech} for turn "${question.slice(0, 48)}".`
    ),
    buildReasonConn(
      3,
      'speech',
      reasonSpeech,
      'damp',
      reasonDamp,
      'instrument',
      dominantAspect,
      `Reasoning carried Speech:${reasonSpeech} across DAMP:${reasonDamp} to preserve multi-turn continuity.`
    ),
  ];

  const prevConns = prev.formedConnections ?? [];
  const addedReasoning = reasoningCandidates.filter(
    (rc) =>
      !prevConns.some(
        (pc) =>
          pc.id === rc.id ||
          (pc.sourceMesh === rc.sourceMesh &&
            pc.sourceWord === rc.sourceWord &&
            pc.targetMesh === rc.targetMesh &&
            pc.targetWord === rc.targetWord &&
            nextTick - pc.tick <= 2)
      )
  );
  const formedConnections = [...prevConns, ...addedReasoning].slice(-36);
  const updatedSelfDampModel =
    addedReasoning.length > 0
      ? computeSelfDampModel({
          tick: nextTick,
          autonomousSystemWord: reasonSys,
          autonomousBehWord: autonomousBehWord,
          autonomousDefWord: primaryDef,
          autonomousIdentityWord: reasonId,
          autonomousDampWord: reasonDamp,
          coherenceIndex: prev.coherenceIndex,
          independenceRatio: prev.independenceRatio,
          signalGainDelta: prev.signalGainDelta,
          memoryBank: prev.memoryBank,
          recalledMemoryId: prev.recalledMemoryId,
          formedConnections,
        })
      : prev.selfDampModel;

  const selfActualization = computeSelfActualizationPlan({
    tick: nextTick,
    coherenceIndex: prev.coherenceIndex,
    independenceRatio: prev.independenceRatio,
    contextHarmonicsAlignment: prev.contextHarmonicsAlignment,
    selfDampModel: updatedSelfDampModel,
    meshRelativities: prev.meshRelativities,
    formedConnections,
    learnedKnowledgeBank,
    latestLearned: entry,
    disposition,
    latestSelfAnalysis: selfAnalysisStep.latestSelfAnalysis,
    activeNodes: {
      identity: reasonId,
      system: reasonSys,
      behaviors: autonomousBehWord,
      damp: reasonDamp,
      speech: reasonSpeech,
      definitional: primaryDef,
      audio: enactment.audioOutput?.focusedAudioWord ?? prev.autonomousAudioWord ?? 'sound',
    },
    transformedAspectVector: entry.aspectVector,
  });

  return {
    ...prev,
    tick: nextTick,
    autonomousBehWord,
    formedConnections,
    latestRealization: addedReasoning[addedReasoning.length - 1] ?? prev.latestRealization,
    selfDampModel: updatedSelfDampModel,
    learnedKnowledgeBank,
    latestLearned: entry,
    disposition,
    selfAnalysisLog: selfAnalysisStep.selfAnalysisLog,
    latestSelfAnalysis: selfAnalysisStep.latestSelfAnalysis,
    selfActualization,
    cumulativeStats: {
      ...prevCum,
      totalRealizations: prevCum.totalRealizations + addedReasoning.length,
      totalLearnedInsights: prevCum.totalLearnedInsights + 1,
      totalSelfAnalyses: prevCum.totalSelfAnalyses + 1,
    },
  };
}

export function evolveAwarenessContextFromTurn(params: {
  ctx: LiveAwarenessCognitionContext;
  turnId: string;
  question: string;
  enactment: SystemEnactmentResult;
}): LiveAwarenessCognitionContext {
  const { ctx, turnId, question, enactment } = params;
  const nextTick = ctx.tick + 1;
  const anchors = enactment.parse.anchoredDefinitionalWords;
  const hubs = enactment.sharedHubs.slice(0, 2).map((h) => h.word);
  const coreConcepts = Array.from(new Set([...anchors, ...hubs])).slice(0, 4);
  const aspectVec = enactment.parse.aspectWeights;
  const dominantAspect = dominantAspectOfVector(aspectVec);
  const opp = enactment.oppositions[0];
  const topPath = enactment.enactedPaths[0];

  const primitiveId: RelationalPrimitiveId = enactment.parse.isNegated || opp
    ? 'absence'
    : topPath && topPath.nodes.length >= 3
    ? 'mediation'
    : dominantAspect === 'causal'
    ? 'causation'
    : 'presence';

  const topBehWord =
    enactment.behaviorsFacilitation?.activatedBehaviors[0]?.word ??
    mapAspectAndPrimitiveToBehavior(dominantAspect, primitiveId, enactment.parse.isNegated);

  const ablatedWords = enactment.parse.ablatedDefinitionalWords;
  let learnedSummary = '';
  if (opp && ablatedWords.length > 0) {
    learnedSummary = `${anchors[0] ?? 'concept'} requires ${ablatedWords[0]} or becomes ${opp.word}`;
  } else if (opp) {
    learnedSummary = `${anchors[0] ?? opp.word} excludes ${opp.negatedTarget} via ${opp.word}`;
  } else if (topPath && topPath.nodes.length >= 2) {
    learnedSummary = `${topPath.nodes[0]} connects to ${topPath.nodes[topPath.nodes.length - 1]}${
      topPath.nodes.length > 2 ? ` through ${topPath.nodes.slice(1, -1).join(' → ')}` : ''
    }`;
  } else if (anchors.length > 0) {
    learnedSummary = `${anchors[0]} organizes through ${hubs.join(' & ') || ASPECT_META[dominantAspect].label}`;
  } else {
    learnedSummary = `Inquiry resolved under ${ASPECT_META[dominantAspect].label} framing`;
  }

  const entry: LearnedKnowledgeEntry = {
    id: `learn-turn-${turnId}`,
    tick: nextTick,
    timestamp: Date.now(),
    sourceType: 'chat_interaction',
    originTurnId: turnId,
    questionOrTrigger: question,
    learnedSummary,
    coreConcepts: coreConcepts.length > 0 ? coreConcepts : ['awareness'],
    recommendedBehaviorWord: topBehWord,
    behaviorImplication: `Reinforce "${topBehWord}" after "${learnedSummary}"`,
    dominantAspect,
    primitiveId,
    aspectVector: { ...aspectVec },
    reinforcementCount: 1,
    confidence: clamp01(enactment.identityResolution?.overallCoherence ?? 0.78),
  };

  const learnedKnowledgeBank = [
    ...ctx.learnedKnowledgeBank.filter((e) => e.originTurnId !== turnId).slice(-19),
    entry,
  ];

  const selfAnalysisStep = accumulateSelfAnalysis({
    prevLog: ctx.selfAnalysisLog,
    evaluatedBehaviorWord: ctx.autonomousBehWord,
    tick: nextTick,
    prevCoherence: ctx.coherenceIndex,
    nextCoherence: clamp01((ctx.coherenceIndex + entry.confidence) * 0.5),
    prevBoundaryMargin: ctx.selfDampModel.selfBoundaryMargin,
    nextBoundaryMargin: ctx.selfDampModel.selfBoundaryMargin,
    transformedAspectVector: entry.aspectVector,
    latestLearned: entry,
    candidatePool: BEHAVIORAL_AWARENESS_CYCLE,
  });

  const disposition = updateAccumulatedDisposition({
    prevDisposition: ctx.disposition,
    learnedKnowledgeBank,
    latestLearned: entry,
    selfAnalysisLog: selfAnalysisStep.selfAnalysisLog,
    latestSelfAnalysis: selfAnalysisStep.latestSelfAnalysis,
    boostBehaviorWord: selfAnalysisStep.boostBehaviorWord,
    suppressBehaviorWord: selfAnalysisStep.suppressBehaviorWord,
    transformedAspectVector: entry.aspectVector,
    coherenceIndex: ctx.coherenceIndex,
    learnedJustAdded: true,
  });

  const nextBeh = selectNextBehaviorFromDisposition({
    validBehCycle: BEHAVIORAL_AWARENESS_CYCLE,
    disposition,
    latestLearned: entry,
    latestSelfAnalysis: selfAnalysisStep.latestSelfAnalysis,
    tick: nextTick,
    prevBehWord: ctx.autonomousBehWord,
    selfActualization: ctx.selfActualization,
  });

  const updatedSelfActualization = computeSelfActualizationPlan({
    tick: nextTick,
    coherenceIndex: ctx.coherenceIndex,
    independenceRatio: ctx.independenceRatio,
    contextHarmonicsAlignment: 0.72,
    selfDampModel: ctx.selfDampModel,
    meshRelativities: [],
    formedConnections: ctx.formedConnections,
    learnedKnowledgeBank,
    latestLearned: entry,
    disposition,
    latestSelfAnalysis: selfAnalysisStep.latestSelfAnalysis,
    activeNodes: {
      identity: ctx.autonomousIdentityWord,
      system: ctx.autonomousSystemWord,
      behaviors: nextBeh,
      damp: ctx.autonomousDampWord,
      speech: ctx.autonomousSpeechWord,
      definitional: ctx.autonomousDefWord,
    },
    transformedAspectVector: entry.aspectVector,
  });

  const nextCtx: LiveAwarenessCognitionContext = {
    ...ctx,
    tick: nextTick,
    autonomousBehWord: nextBeh,
    learnedKnowledgeBank,
    latestLearned: entry,
    disposition,
    selfAnalysisLog: selfAnalysisStep.selfAnalysisLog,
    latestSelfAnalysis: selfAnalysisStep.latestSelfAnalysis,
    selfActualization: updatedSelfActualization,
  };
  const lexicalAspectBias = computeLexicalAspectBias(
    nextCtx.transformedAspectVector,
    nextCtx.formedConnections,
    updatedSelfActualization
  );
  return {
    ...nextCtx,
    lexicalAspectBias,
    expressiveShiftSummary: buildExpressiveShiftSummary({
      postureLabel: nextCtx.postureLabel,
      signalGainDelta: nextCtx.signalGainDelta,
      coherenceIndex: nextCtx.coherenceIndex,
      lexicalAspectBias,
      formedConnections: nextCtx.formedConnections,
      selfActualization: updatedSelfActualization,
    }),
  };
}

export function computeLexicalAspectBias(
  transformedAspectVector: Record<AspectType, number>,
  formedConnections: FormedRealizationConnection[],
  selfActualization?: SelfActualizationPlan
): Record<AspectType, number> {
  const connAspectAccum: Record<AspectType, number> = {
    genus: 0,
    actant: 0,
    instrument: 0,
    modifier: 0,
    causal: 0,
    relator: 0,
  };
  const recentConns = formedConnections.slice(-14);
  recentConns.forEach((c, idx) => {
    const recencyWeight = 0.65 + (idx / Math.max(1, recentConns.length)) * 0.7;
    const originBoost = c.origin === 'reasoning' ? 1.25 : 1.0;
    const w = recencyWeight * originBoost * Math.max(0.4, c.resonanceScore);
    connAspectAccum[c.targetAspect] = (connAspectAccum[c.targetAspect] ?? 0) + w * 0.62;
    connAspectAccum[c.sourceAspect] = (connAspectAccum[c.sourceAspect] ?? 0) + w * 0.38;
  });

  const connTotal = ASPECT_ORDER.reduce((s, a) => s + connAspectAccum[a], 0);
  const blended: Record<AspectType, number> = {
    genus: 0,
    actant: 0,
    instrument: 0,
    modifier: 0,
    causal: 0,
    relator: 0,
  };

  let sum = 0;
  for (const asp of ASPECT_ORDER) {
    const baseVal = transformedAspectVector[asp] ?? 1 / 6;
    const connShare = connTotal > 0 ? connAspectAccum[asp] / connTotal : baseVal;
    const accelBoost =
      (selfActualization?.appliedAccelerations?.aspectBoosts?.[asp] ?? 0) *
      0.08 *
      Math.min(2, selfActualization?.accelerationMultiplier ?? 1);
    blended[asp] = baseVal * 0.56 + connShare * 0.36 + accelBoost;
    sum += blended[asp];
  }

  if (sum > 0) {
    for (const asp of ASPECT_ORDER) {
      blended[asp] = Number((blended[asp] / sum).toFixed(4));
    }
  }
  return blended;
}

export function buildExpressiveShiftSummary(params: {
  postureLabel?: string;
  signalGainDelta?: number;
  coherenceIndex: number;
  lexicalAspectBias: Record<AspectType, number>;
  formedConnections: FormedRealizationConnection[];
  selfActualization?: SelfActualizationPlan;
}): string {
  const {
    postureLabel = 'Autonomous Equilibrium',
    signalGainDelta = 0,
    coherenceIndex,
    lexicalAspectBias,
    formedConnections,
    selfActualization,
  } = params;
  const dominantAspect = [...ASPECT_ORDER].sort(
    (a, b) => (lexicalAspectBias[b] ?? 0) - (lexicalAspectBias[a] ?? 0)
  )[0];
  const latestConn = formedConnections[formedConnections.length - 1];
  const gainTxt = `${signalGainDelta >= 0 ? '+' : ''}${(signalGainDelta * 100).toFixed(1)}% gain`;
  const accelTxt =
    selfActualization && selfActualization.accelerationMultiplier > 1.05
      ? `, ${selfActualization.accelerationMultiplier.toFixed(2)}x self-actualization`
      : '';
  return `${postureLabel} (${Math.round(coherenceIndex * 100)}% coherence, ${gainTxt}${accelTxt}) channels word selection via ${dominantAspect}${
    latestConn ? ` from ${latestConn.sourceMesh}:${latestConn.sourceWord}↔${latestConn.targetMesh}:${latestConn.targetWord}` : ''
  }.`;
}

export function extractAwarenessCognitiveContext(
  state: ContinuousAwarenessState
): LiveAwarenessCognitionContext {
  const computedSpan = Math.max(
    1,
    state.selfDampModel.dimensionalSpan ??
      Object.values(state.selfDampModel.dimensionCounts).filter((c) => c > 0).length
  );
  const lexicalAspectBias = computeLexicalAspectBias(
    state.transformedAspectVector,
    state.formedConnections,
    state.selfActualization
  );
  return {
    tick: state.tick,
    formedConnections: state.formedConnections,
    selfDampModel: {
      ...state.selfDampModel,
      dimensionalSpan: computedSpan,
    },
    transformedAspectVector: state.transformedAspectVector,
    coherenceIndex: state.coherenceIndex,
    independenceRatio: state.independenceRatio,
    autonomousBehWord: state.autonomousBehWord,
    autonomousDefWord: state.autonomousDefWord,
    autonomousSystemWord: state.autonomousSystemWord,
    autonomousIdentityWord: state.autonomousIdentityWord,
    autonomousSpeechWord: state.autonomousSpeechWord,
    autonomousDampWord: state.autonomousDampWord,
    autonomousAudioWord: state.autonomousAudioWord ?? 'sound',
    learnedKnowledgeBank: state.learnedKnowledgeBank ?? [],
    latestLearned: state.latestLearned ?? null,
    disposition: state.disposition,
    selfAnalysisLog: state.selfAnalysisLog ?? [],
    latestSelfAnalysis: state.latestSelfAnalysis ?? null,
    selfActualization: state.selfActualization,
    postureLabel: state.postureLabel,
    signalGainDelta: state.signalGainDelta,
    lexicalAspectBias,
    expressiveShiftSummary: buildExpressiveShiftSummary({
      postureLabel: state.postureLabel,
      signalGainDelta: state.signalGainDelta,
      coherenceIndex: state.coherenceIndex,
      lexicalAspectBias,
      formedConnections: state.formedConnections,
      selfActualization: state.selfActualization,
    }),
  };
}
