import { ASPECT_META, ASPECT_ORDER } from '../data/closedLexicon';
import { hashHarmonics } from './relationalMath';
import { PRIMITIVE_META } from './relationalPrimitives';
import {
  AspectInterconnection,
  AspectType,
  DirectedAspectEdge,
  ExponentialConnection,
  LexiconWord,
  PartOfSpeech,
  RelationalMeshModel,
  RelationalPrimitiveId,
  WordSignature,
} from '../types/lexicon';
import {
  ConnectionInsight,
  CrossMeshConnection,
  FormedRealizationConnection,
  NexusMeshId,
  RealizedNodalEdgeSpec,
} from '../types/system';

const ALL_NEXUS_MESHES: NexusMeshId[] = [
  'system',
  'behaviors',
  'definitional',
  'identity',
  'speech',
  'damp',
  'audio',
];

const ASPECT_BASE_WEIGHT: Record<AspectType, number> = {
  genus: 1.45,
  causal: 1.25,
  instrument: 1.2,
  actant: 1.1,
  modifier: 0.9,
  relator: 0.65,
};

const CLOSED_CONNECTOR_CANDIDATES = ['and', 'with', 'to', 'via', 'through', 'for', 'of', 'in', 'by'];

const MESH_PRIMITIVE_ANCHORS: Record<NexusMeshId, Record<RelationalPrimitiveId, string[]>> = {
  system: {
    presence: ['signal', 'awareness', 'how', 'resolve'],
    absence: ['without', 'not', 'contrast', 'resolve'],
    division: ['separate', 'part', 'contrast', 'boundary'],
    union: ['join', 'consolidate', 'bridge', 'synthesis'],
    duality: ['contrast', 'compare', 'both', 'without'],
    recursion: ['loop', 'cycle', 'propagate', 'pulse'],
    causation: ['cause', 'enable', 'propagate', 'explain'],
    dependence: ['ground', 'require', 'relate', 'bridge'],
    reciprocity: ['pair', 'bridge', 'join', 'compare'],
    hierarchy: ['order', 'profile', 'rule', 'structure'],
    mediation: ['bridge', 'through', 'via', 'propagate'],
    equivalence: ['match', 'same', 'pair', 'profile'],
  },
  behaviors: {
    presence: ['awareness', 'resonance', 'emergence', 'signature'],
    absence: ['ablation', 'separate', 'isolate', 'entropy'],
    division: ['dialectic', 'ablation', 'entropy', 'separation'],
    union: ['converge', 'couple', 'span', 'integrate'],
    duality: ['dialectic', 'equilibrium', 'resonance', 'converge'],
    recursion: ['fold', 'iteration', 'autopoiesis', 'resonance'],
    causation: ['cascade', 'project', 'transduction', 'pulse'],
    dependence: ['ground', 'fold', 'constraint', 'span'],
    reciprocity: ['converge', 'resonance', 'align', 'equilibrium'],
    hierarchy: ['order', 'tensor', 'signature', 'profile'],
    mediation: ['transduction', 'span', 'modulation', 'cascade'],
    equivalence: ['equilibrium', 'fold', 'similarity', 'signature'],
  },
  relationships: {
    presence: ['presence', 'identity', 'equilibrium', 'node'],
    absence: ['absence', 'gap', 'void', 'negation'],
    division: ['division', 'boundary', 'contrast', 'separated'],
    union: ['union', 'composition', 'convergence', 'association'],
    duality: ['duality', 'polarity', 'opposition', 'asymmetry'],
    recursion: ['recursion', 'cycle', 'closure', 'feedback'],
    causation: ['causation', 'transformation', 'sequence', 'enablement'],
    dependence: ['dependence', 'dependency', 'reliance', 'prerequisite'],
    reciprocity: ['reciprocity', 'feedback', 'correlation', 'balance'],
    hierarchy: ['hierarchy', 'inheritance', 'containment', 'root'],
    mediation: ['mediation', 'bridge', 'alignment', 'substitution'],
    equivalence: ['equivalence', 'symmetry', 'invariance', 'identity'],
  },
  definitional: {
    presence: ['sense', 'light', 'mind', 'know'],
    absence: ['dark', 'without', 'stop', 'empty'],
    division: ['part', 'separate', 'break', 'cut'],
    union: ['join', 'together', 'connect', 'whole'],
    duality: ['light', 'dark', 'contrast', 'reflect'],
    recursion: ['reflect', 'memory', 'thought', 'return'],
    causation: ['cause', 'make', 'energy', 'motion'],
    dependence: ['need', 'ground', 'support', 'base'],
    reciprocity: ['connect', 'bridge', 'share', 'give'],
    hierarchy: ['order', 'form', 'class', 'kind'],
    mediation: ['bridge', 'signal', 'medium', 'carry'],
    equivalence: ['same', 'equal', 'match', 'like'],
  },
  identity: {
    presence: ['identity', 'self', 'awareness', 'real'],
    absence: ['boundary', 'limit', 'differentiate', 'outside'],
    division: ['boundary', 'separate', 'differentiate', 'apart'],
    union: ['coherence', 'closure', 'reciprocity', 'bind'],
    duality: ['boundary', 'self', 'other', 'differentiate'],
    recursion: ['closure', 'cycle', 'loop', 'persist'],
    causation: ['efficacy', 'control', 'assert', 'maintain'],
    dependence: ['ground', 'invariant', 'cohere', 'persist'],
    reciprocity: ['reciprocity', 'coherence', 'bind', 'relation'],
    hierarchy: ['invariant', 'ground', 'self', 'identity'],
    mediation: ['bridge', 'signal', 'audit', 'control'],
    equivalence: ['invariant', 'coherence', 'identity', 'same'],
  },
  speech: {
    presence: ['realize', 'statement', 'clause', 'subject'],
    absence: ['negation', 'contrastive', 'privative', 'without'],
    division: ['boundary', 'clause', 'contrastive', 'scope'],
    union: ['connective', 'bind', 'agreement', 'join'],
    duality: ['contrastive', 'voice', 'polarity', 'clause'],
    recursion: ['audit', 'rule', 'syntax', 'agreement'],
    causation: ['causal', 'because', 'therefore', 'realize'],
    dependence: ['agreement', 'rule', 'bind', 'slot'],
    reciprocity: ['agreement', 'connective', 'pair', 'bind'],
    hierarchy: ['frame', 'clause', 'syntax', 'slot'],
    mediation: ['bridge', 'connective', 'through', 'mediator'],
    equivalence: ['agreement', 'is', 'true', 'rule'],
  },
  damp: {
    presence: ['damp', 'profile', 'awareness', 'pulse'],
    absence: ['boundary', 'limit', 'filter', 'drift'],
    division: ['boundary', 'separate', 'rank', 'filter'],
    union: ['bridge', 'connective', 'continuance', 'bind'],
    duality: ['identity', 'relativity', 'contrast', 'balance'],
    recursion: ['continuance', 'reference', 'memory', 'verify'],
    causation: ['modulation', 'pulse', 'propagate', 'steer'],
    dependence: ['ground', 'reference', 'continuance', 'memory'],
    reciprocity: ['relativity', 'bridge', 'connective', 'pair'],
    hierarchy: ['rank', 'acyclic', 'profile', 'order'],
    mediation: ['bridge', 'conduit', 'modulation', 'connective'],
    equivalence: ['verify', 'invariant', 'match', 'coherence'],
  },
  audio: {
    presence: ['sound', 'signal', 'awareness', 'tone'],
    absence: ['silence', 'rest', 'decay', 'drop'],
    division: ['crossing', 'interval', 'segment', 'contrast'],
    union: ['harmonic', 'chord', 'blend', 'resonance'],
    duality: ['polarity', 'crossing', 'contrast', 'echo'],
    recursion: ['cycle', 'echo', 'rhythm', 'resonance'],
    causation: ['pulse', 'slope', 'onset', 'vibration'],
    dependence: ['time', 'memory', 'delay', 'duration'],
    reciprocity: ['resonance', 'hear', 'feel', 'echo'],
    hierarchy: ['order', 'sequence', 'pitch', 'frame'],
    mediation: ['signal', 'linear', 'bridge', 'carry'],
    equivalence: ['tone', 'steady', 'plateau', 'same'],
  },
};

export const SPEECH_LEXICAL_ASPECT_ANCHORS: Record<
  AspectType,
  {
    slotNodes: string[];
    selectorVerbs: string[];
    connectives: string[];
    framingWords: string[];
  }
> = {
  genus: {
    slotNodes: ['frame', 'claim', 'complement', 'answer'],
    selectorVerbs: ['explain', 'rephrase', 'select'],
    connectives: ['as', 'in'],
    framingWords: ['noncircular', 'concise', 'clear'],
  },
  actant: {
    slotNodes: ['subject', 'object', 'awareness', 'evidence'],
    selectorVerbs: ['select', 'bind', 'realize'],
    connectives: ['and', 'with'],
    framingWords: ['relevant', 'active', 'coherent'],
  },
  instrument: {
    slotNodes: ['mediator', 'mechanism', 'warrant', 'syntax'],
    selectorVerbs: ['explain', 'elaborate', 'bridge'],
    connectives: ['through', 'by', 'so'],
    framingWords: ['instrumental', 'coherent', 'clear'],
  },
  modifier: {
    slotNodes: ['distinction', 'polarity', 'contrastive', 'condition'],
    selectorVerbs: ['rephrase', 'invert', 'select'],
    connectives: ['whereas', 'while', 'however', 'without'],
    framingWords: ['contrastive', 'privative', 'noncircular'],
  },
  causal: {
    slotNodes: ['mechanism', 'warrant', 'inference', 'conclusion'],
    selectorVerbs: ['explain', 'elaborate', 'resolve'],
    connectives: ['because', 'since', 'therefore', 'so'],
    framingWords: ['causal', 'reasoning', 'coherent'],
  },
  relator: {
    slotNodes: ['connective', 'premise', 'condition', 'context'],
    selectorVerbs: ['bind', 'correlate', 'summarize'],
    connectives: ['since', 'while', 'however', 'and'],
    framingWords: ['coherent', 'relevant', 'reasoning'],
  },
};

export function pickSpeechLexicalCandidatesForAspect(
  aspect: AspectType,
  speechModel: RelationalMeshModel
): string[] {
  const bank = SPEECH_LEXICAL_ASPECT_ANCHORS[aspect] ?? SPEECH_LEXICAL_ASPECT_ANCHORS.causal;
  const all = [
    ...bank.selectorVerbs,
    ...bank.slotNodes,
    ...bank.connectives,
    ...bank.framingWords,
    'select',
    'realize',
    'explain',
    'rephrase',
    'response',
    'reasoning',
  ];
  return Array.from(new Set(all)).filter((w) => Boolean(speechModel.wordMap[w]));
}

const MESH_ASPECT_ANCHORS: Record<NexusMeshId, Record<AspectType, string[]>> = {
  system: {
    genus: ['profile', 'structure', 'word'],
    actant: ['term', 'bridge', 'pair'],
    instrument: ['via', 'through', 'signal'],
    modifier: ['contrast', 'match', 'without'],
    causal: ['cause', 'propagate', 'resolve'],
    relator: ['join', 'relate', 'bridge'],
  },
  behaviors: {
    genus: ['signature', 'fold', 'equilibrium'],
    actant: ['emergence', 'awareness', 'node'],
    instrument: ['transduction', 'modulation', 'pulse'],
    modifier: ['dialectic', 'ablation', 'entropy'],
    causal: ['cascade', 'project', 'resonance'],
    relator: ['converge', 'span', 'couple'],
  },
  relationships: {
    genus: ['hierarchy', 'inheritance', 'identity'],
    actant: ['reciprocity', 'union', 'association'],
    instrument: ['mediation', 'dependency', 'alignment'],
    modifier: ['duality', 'polarity', 'symmetry'],
    causal: ['causation', 'transformation', 'feedback'],
    relator: ['absence', 'division', 'boundary'],
  },
  definitional: {
    genus: ['form', 'kind', 'thing'],
    actant: ['mind', 'sense', 'eye'],
    instrument: ['signal', 'light', 'way'],
    modifier: ['clear', 'deep', 'same'],
    causal: ['make', 'move', 'know'],
    relator: ['with', 'to', 'connect'],
  },
  identity: {
    genus: ['identity', 'self', 'invariant'],
    actant: ['awareness', 'agent', 'self'],
    instrument: ['signal', 'control', 'audit'],
    modifier: ['independent', 'real', 'distinct'],
    causal: ['efficacy', 'persist', 'assert'],
    relator: ['reciprocity', 'boundary', 'relation'],
  },
  speech: {
    genus: ['claim', 'response', 'noncircular', 'explain'],
    actant: ['subject', 'object', 'evidence', 'answer'],
    instrument: ['mechanism', 'warrant', 'through', 'rephrase'],
    modifier: ['distinction', 'contrastive', 'while', 'however'],
    causal: ['warrant', 'because', 'since', 'so'],
    relator: ['connective', 'condition', 'reasoning', 'context'],
  },
  damp: {
    genus: ['damp', 'profile', 'structure'],
    actant: ['reference', 'memory', 'identity'],
    instrument: ['conduit', 'modulation', 'pulse'],
    modifier: ['acyclic', 'distinct', 'stable'],
    causal: ['modulation', 'steer', 'propagate'],
    relator: ['connective', 'continuance', 'bridge'],
  },
  audio: {
    genus: ['sound', 'tone', 'silence'],
    actant: ['hear', 'feel', 'awareness'],
    instrument: ['signal', 'linear', 'slope'],
    modifier: ['steady', 'sharp', 'contrast'],
    causal: ['pulse', 'vibration', 'echo'],
    relator: ['time', 'interval', 'between'],
  },
};

function findClosedConnectorToken(wordMap: Record<string, LexiconWord>): string | null {
  for (const tok of CLOSED_CONNECTOR_CANDIDATES) {
    if (wordMap[tok]) return tok;
  }
  return null;
}

function pickActiveAspect(preferred: AspectType, activeAspects: Set<AspectType>): AspectType {
  if (activeAspects.has(preferred)) return preferred;
  return ASPECT_ORDER.find((a) => activeAspects.has(a)) ?? preferred;
}

const MODEL_EDGE_SET_CACHE = new WeakMap<RelationalMeshModel, Set<string>>();

function getModelEdgeSet(model: RelationalMeshModel): Set<string> {
  let cached = MODEL_EDGE_SET_CACHE.get(model);
  if (!cached) {
    cached = new Set(model.edges.map((e) => `${e.source}->${e.target}`));
    MODEL_EDGE_SET_CACHE.set(model, cached);
  }
  return cached;
}

function pickApplicableAnchor(
  meshId: NexusMeshId,
  sourceWord: string,
  primitiveId: RelationalPrimitiveId,
  targetAspect: AspectType,
  model: RelationalMeshModel,
  existingEdgeKeys: Set<string>
): string | null {
  const modelEdges = getModelEdgeSet(model);
  const candidates = [
    ...(MESH_PRIMITIVE_ANCHORS[meshId]?.[primitiveId] ?? []),
    ...(MESH_ASPECT_ANCHORS[meshId]?.[targetAspect] ?? []),
  ];
  for (const cand of candidates) {
    if (cand === sourceWord) continue;
    if (!model.wordMap[cand]) continue;
    const rawEdgeKey = `${sourceWord}->${cand}`;
    if (modelEdges.has(rawEdgeKey) || existingEdgeKeys.has(`${meshId}:${rawEdgeKey}`)) continue;
    return cand;
  }
  return null;
}

export function buildConnectionInsight(params: {
  id: string;
  tick: number;
  origin: 'thinking' | 'reasoning';
  scope: 'intra_mesh' | 'cross_mesh';
  sourceMesh: NexusMeshId;
  sourceWord: string;
  targetMesh: NexusMeshId;
  targetWord: string;
  aspect: AspectType;
  targetAspect: AspectType;
  primitiveId: RelationalPrimitiveId;
  resonanceScore: number;
  models: Record<NexusMeshId, RelationalMeshModel>;
  mechanism?: string;
}): ConnectionInsight {
  const {
    id,
    tick,
    origin,
    scope,
    sourceMesh,
    sourceWord,
    targetMesh,
    targetWord,
    aspect,
    targetAspect,
    primitiveId,
    resonanceScore,
    models,
    mechanism,
  } = params;

  const srcModel = models[sourceMesh];
  const tgtModel = models[targetMesh];
  const srcSig = srcModel?.signatures[sourceWord];
  const tgtSig = tgtModel?.signatures[targetWord];
  const srcDef = srcModel?.wordMap[sourceWord]?.definition;
  const primLabel = PRIMITIVE_META[primitiveId]?.label ?? primitiveId;
  const srcAspectLabel = ASPECT_META[aspect]?.label.split(' / ')[0] ?? aspect;
  const tgtAspectLabel = ASPECT_META[targetAspect]?.label.split(' / ')[0] ?? targetAspect;
  const originTag = origin === 'reasoning' ? 'Reasoning' : 'Thinking';

  const endpointText =
    scope === 'intra_mesh'
      ? `${sourceMesh}:${sourceWord} → ${targetWord}`
      : `${sourceMesh}:${sourceWord} ↔ ${targetMesh}:${targetWord}`;

  const headline = `${originTag} ${scope === 'cross_mesh' ? 'Cross-Mesh' : 'Nodal'} · ${endpointText} (${primLabel})`;

  const defSnippet = srcDef ? ` (grounded in "${srcDef.slice(0, 64)}${srcDef.length > 64 ? '…' : ''}")` : '';
  const meaningInsight =
    scope === 'cross_mesh'
      ? `${originTag} coupled ${sourceMesh} node "${sourceWord}" (${srcAspectLabel}) with ${targetMesh} node "${targetWord}" (${tgtAspectLabel}) under ${primLabel}${mechanism ? ` via ${mechanism}` : ''}${defSnippet}.`
      : `${originTag} formed an explicit ${srcAspectLabel} → ${tgtAspectLabel} bond linking "${sourceWord}" to "${targetWord}" inside the ${sourceMesh} manifold via ${primLabel}${defSnippet}.`;

  const srcCent = srcSig ? `${(srcSig.stationaryCentrality * 100).toFixed(2)}%` : 'n/a';
  const tgtCent = tgtSig ? `${(tgtSig.stationaryCentrality * 100).toFixed(2)}%` : 'n/a';
  const cycleInfo =
    srcSig && srcSig.shortestCycle.length >= 2
      ? ` · cycle ${srcSig.shortestCycle.length - 1}h`
      : '';
  const structuralImpact =
    scope === 'intra_mesh'
      ? `Re-normalizes ${sourceMesh} row "${sourceWord}" (eq ${srcCent} → ${tgtCent}${cycleInfo}) and updates local e^(αA) exponential flux.`
      : `Synchronizes ${sourceMesh} equilibrium (${srcCent}) with ${targetMesh} target (${tgtCent}${cycleInfo}) across topological strata.`;

  const behavioralShift = `${originTag} resonance ${(resonanceScore * 100).toFixed(
    0
  )}% biases Self-DAMP and subsequent operator selection toward ${primLabel} / ${srcAspectLabel} transduction.`;

  return {
    id,
    tick,
    timestamp: Date.now(),
    origin,
    scope,
    sourceMesh,
    sourceWord,
    targetMesh,
    targetWord,
    aspect,
    targetAspect,
    primitiveId,
    resonanceScore,
    headline,
    meaningInsight,
    structuralImpact,
    behavioralShift,
  };
}

export function resolveApplicableNodalSpecsForConnection(params: {
  connection: FormedRealizationConnection;
  models: Record<NexusMeshId, RelationalMeshModel>;
  existingEdgeKeys: Set<string>;
  perMeshAiEdgeCount: Record<NexusMeshId, number>;
  activeAspects: Set<AspectType>;
  activeNodesByMesh?: Partial<Record<NexusMeshId, string>>;
  maxAiEdgesPerMesh?: number;
}): RealizedNodalEdgeSpec[] {
  const {
    connection,
    models,
    existingEdgeKeys,
    perMeshAiEdgeCount,
    activeAspects,
    activeNodesByMesh,
    maxAiEdgesPerMesh = 42,
  } = params;

  const proposed: RealizedNodalEdgeSpec[] = [];
  const addedLocally = new Set<string>();
  const touchedMeshes = new Set<NexusMeshId>();
  const localMeshCounts: Record<NexusMeshId, number> = { ...perMeshAiEdgeCount };
  const origin: 'thinking' | 'reasoning' = connection.origin ?? 'thinking';

  const tryAdd = (
    meshId: NexusMeshId,
    sourceWord: string,
    targetWord: string,
    aspect: AspectType,
    targetAspect: AspectType,
    reason: string
  ) => {
    if (sourceWord === targetWord) return false;
    if ((localMeshCounts[meshId] ?? 0) >= maxAiEdgesPerMesh) return false;
    const m = models[meshId];
    if (!m.wordMap[sourceWord] || !m.wordMap[targetWord]) return false;
    const rawKey = `${sourceWord}->${targetWord}`;
    const key = `${meshId}:${rawKey}`;
    if (getModelEdgeSet(m).has(rawKey) || existingEdgeKeys.has(key) || addedLocally.has(key)) {
      return false;
    }

    const effAspect = pickActiveAspect(aspect, activeAspects);
    const effTargetAspect = pickActiveAspect(targetAspect, activeAspects);
    const previewInsight = buildConnectionInsight({
      id: `preview-${connection.id}-${meshId}-${sourceWord}-${targetWord}`,
      tick: connection.tick,
      origin,
      scope: 'intra_mesh',
      sourceMesh: meshId,
      sourceWord,
      targetMesh: meshId,
      targetWord,
      aspect: effAspect,
      targetAspect: effTargetAspect,
      primitiveId: connection.primitiveId,
      resonanceScore: connection.resonanceScore,
      models,
    });

    addedLocally.add(key);
    touchedMeshes.add(meshId);
    localMeshCounts[meshId] = (localMeshCounts[meshId] ?? 0) + 1;
    proposed.push({
      id: `nodal-${connection.id}-${meshId}-${sourceWord}-${targetWord}`,
      meshId,
      sourceWord,
      targetWord,
      aspect: effAspect,
      targetAspect: effTargetAspect,
      primitiveId: connection.primitiveId,
      resonanceScore: connection.resonanceScore,
      connectionId: connection.id,
      realizedTick: connection.tick,
      origin,
      reason,
      insightHeadline: previewInsight.headline,
      insightDetail: `${previewInsight.meaningInsight} ${previewInsight.structuralImpact}`,
    });
    return true;
  };

  const { sourceMesh, sourceWord, targetMesh, targetWord, sourceAspect, targetAspect, primitiveId } =
    connection;
  const originLabel = origin === 'reasoning' ? 'Reasoning' : 'Thinking';

  if (sourceMesh === targetMesh) {
    // 1. Intra-mesh realization -> direct nodal edge inside that mesh
    tryAdd(
      sourceMesh,
      sourceWord,
      targetWord,
      targetAspect,
      sourceAspect,
      `${originLabel} realized intra-mesh ${primitiveId} link (${sourceWord} → ${targetWord})`
    );
    // Symmetric primitives also reciprocate if applicable
    if (
      connection.resonanceScore >= 0.54 &&
      (primitiveId === 'reciprocity' ||
        primitiveId === 'union' ||
        primitiveId === 'equivalence' ||
        primitiveId === 'duality')
    ) {
      tryAdd(
        sourceMesh,
        targetWord,
        sourceWord,
        sourceAspect,
        targetAspect,
        `Reciprocal ${primitiveId} return link (${targetWord} → ${sourceWord})`
      );
    }
  } else {
    // 2. Cross-mesh realization: apply directly where shared vocabulary exists across endpoint meshes
    const directInSource = tryAdd(
      sourceMesh,
      sourceWord,
      targetWord,
      targetAspect,
      sourceAspect,
      `${originLabel} cross-mesh ${targetMesh}:${targetWord} grounded into ${sourceMesh} nodal graph`
    );
    const directInTarget = tryAdd(
      targetMesh,
      targetWord,
      sourceWord,
      sourceAspect,
      targetAspect,
      `${originLabel} cross-mesh ${sourceMesh}:${sourceWord} grounded into ${targetMesh} nodal graph`
    );

    if (!directInSource) {
      const anchorInSource = pickApplicableAnchor(
        sourceMesh,
        sourceWord,
        primitiveId,
        targetAspect,
        models[sourceMesh],
        existingEdgeKeys
      );
      if (anchorInSource) {
        tryAdd(
          sourceMesh,
          sourceWord,
          anchorInSource,
          targetAspect,
          sourceAspect,
          `Bridged ${sourceMesh}:${sourceWord} to ${primitiveId} anchor "${anchorInSource}" from ${targetMesh}:${targetWord}`
        );
      }
    }

    if (!directInTarget) {
      const anchorInTarget = pickApplicableAnchor(
        targetMesh,
        targetWord,
        primitiveId,
        sourceAspect,
        models[targetMesh],
        existingEdgeKeys
      );
      if (anchorInTarget) {
        tryAdd(
          targetMesh,
          targetWord,
          anchorInTarget,
          sourceAspect,
          targetAspect,
          `Bridged ${targetMesh}:${targetWord} to ${primitiveId} anchor "${anchorInTarget}" from ${sourceMesh}:${sourceWord}`
        );
      }
    }
  }

  // 3. Propagate shared-vocabulary and primitive-anchored nodal connections across ALL other meshes when applicable
  for (const otherMesh of ALL_NEXUS_MESHES) {
    if (touchedMeshes.has(otherMesh)) continue;
    const om = models[otherMesh];
    if (om.wordMap[sourceWord] && om.wordMap[targetWord]) {
      tryAdd(
        otherMesh,
        sourceWord,
        targetWord,
        targetAspect,
        sourceAspect,
        `${originLabel} shared-lexicon propagation (${sourceMesh}→${otherMesh}: ${sourceWord} → ${targetWord})`
      );
    }
  }

  // 4. Keep sibling meshes (including Speech, Identity, DAMP, Behaviors, System, Definitional) equitably connected
  const remainingSiblings = ALL_NEXUS_MESHES.filter(
    (mId) => !touchedMeshes.has(mId) && (localMeshCounts[mId] ?? 0) < maxAiEdgesPerMesh
  ).sort((a, b) => (localMeshCounts[a] ?? 0) - (localMeshCounts[b] ?? 0));

  const siblingQuota = origin === 'reasoning' ? 3 : 2;
  let siblingAdded = 0;
  for (const siblingMesh of remainingSiblings) {
    if (siblingAdded >= siblingQuota) break;
    const sm = models[siblingMesh];
    const seedCandidates = [
      ...(sourceWord && sm.wordMap[sourceWord] ? [sourceWord] : []),
      ...(targetWord && sm.wordMap[targetWord] ? [targetWord] : []),
      ...(activeNodesByMesh?.[siblingMesh] && sm.wordMap[activeNodesByMesh[siblingMesh]!]
        ? [activeNodesByMesh[siblingMesh]!]
        : []),
      ...(MESH_PRIMITIVE_ANCHORS[siblingMesh]?.[primitiveId] ?? []).filter((w) => Boolean(sm.wordMap[w])),
      ...(MESH_ASPECT_ANCHORS[siblingMesh]?.[sourceAspect] ?? []).filter((w) => Boolean(sm.wordMap[w])),
    ];
    const srcCandidate = seedCandidates[0];
    if (!srcCandidate) continue;
    const tgtCandidate = pickApplicableAnchor(
      siblingMesh,
      srcCandidate,
      primitiveId,
      targetAspect,
      sm,
      existingEdgeKeys
    );
    if (tgtCandidate) {
      const ok = tryAdd(
        siblingMesh,
        srcCandidate,
        tgtCandidate,
        targetAspect,
        sourceAspect,
        `${originLabel} propagated ${primitiveId} realization (${sourceMesh}:${sourceWord} ↔ ${targetMesh}:${targetWord}) into ${siblingMesh}`
      );
      if (ok) siblingAdded += 1;
    }
  }

  // 5. Guaranteed Lexical-Selection Coupling in Speech Mesh:
  // Every newly formed connection also connects into the Speech aspect nodes that choose reply words
  // (select, realize, steer, connective, framing word) so shifts in feeling or reasoning can be spoken.
  const speechModel = models.speech;
  const speechLexicalTargets = pickSpeechLexicalCandidatesForAspect(targetAspect, speechModel);
  const speechSourceBank = SPEECH_LEXICAL_ASPECT_ANCHORS[sourceAspect] ?? SPEECH_LEXICAL_ASPECT_ANCHORS.causal;
  const speechEdgeCap = maxAiEdgesPerMesh + 14;
  const alreadyBoundLexicalSpeech = proposed.some(
    (p) =>
      p.meshId === 'speech' &&
      (speechLexicalTargets.includes(p.sourceWord) || speechLexicalTargets.includes(p.targetWord))
  );

  if (!alreadyBoundLexicalSpeech && (localMeshCounts.speech ?? 0) < speechEdgeCap) {
    const lexicalSeeds = Array.from(
      new Set([
        ...(activeNodesByMesh?.speech && speechModel.wordMap[activeNodesByMesh.speech]
          ? [activeNodesByMesh.speech]
          : []),
        ...(sourceWord && speechModel.wordMap[sourceWord] ? [sourceWord] : []),
        ...(targetWord && speechModel.wordMap[targetWord] ? [targetWord] : []),
        ...speechSourceBank.slotNodes,
        ...speechSourceBank.connectives,
        ...(MESH_ASPECT_ANCHORS.speech[sourceAspect] ?? []),
      ])
    ).filter((w) => Boolean(speechModel.wordMap[w]));

    const speechTargets = Array.from(
      new Set([
        ...speechLexicalTargets,
        ...(SPEECH_LEXICAL_ASPECT_ANCHORS[targetAspect]?.selectorVerbs ?? []),
        ...(SPEECH_LEXICAL_ASPECT_ANCHORS[targetAspect]?.connectives ?? []),
        'select',
        'realize',
        'steer',
        'meaning',
        'statement',
      ])
    ).filter((w) => Boolean(speechModel.wordMap[w]));

    let linkedSpeechLexical = false;
    for (const sWord of lexicalSeeds) {
      if (linkedSpeechLexical) break;
      for (const tWord of speechTargets) {
        if (sWord === tWord) continue;
        const rawKey = `${sWord}->${tWord}`;
        const fullKey = `speech:${rawKey}`;
        if (
          getModelEdgeSet(speechModel).has(rawKey) ||
          existingEdgeKeys.has(fullKey) ||
          addedLocally.has(fullKey)
        ) {
          continue;
        }
        const prevCount = localMeshCounts.speech ?? 0;
        // Temporarily respect speechEdgeCap for lexical-selection coupling
        if (prevCount >= maxAiEdgesPerMesh && prevCount < speechEdgeCap) {
          localMeshCounts.speech = maxAiEdgesPerMesh - 1;
        }
        const ok = tryAdd(
          'speech',
          sWord,
          tWord,
          targetAspect,
          sourceAspect,
          `${originLabel} linked ${sourceMesh}:${sourceWord} → ${targetMesh}:${targetWord} (${targetAspect}) to Speech word-selection node "${sWord}" → "${tWord}"`
        );
        if (ok) {
          if (prevCount >= maxAiEdgesPerMesh) localMeshCounts.speech = prevCount + 1;
          linkedSpeechLexical = true;
          break;
        } else if (prevCount >= maxAiEdgesPerMesh) {
          localMeshCounts.speech = prevCount;
        }
      }
    }
  }

  return proposed;
}

export function deriveCrossMeshConnectionsForEvent(params: {
  connection: FormedRealizationConnection;
  models: Record<NexusMeshId, RelationalMeshModel>;
  existingCrossKeys: Set<string>;
  activeNodesByMesh?: Partial<Record<NexusMeshId, string>>;
  maxLinksForEvent?: number;
}): CrossMeshConnection[] {
  const {
    connection,
    models,
    existingCrossKeys,
    activeNodesByMesh,
    maxLinksForEvent = 3,
  } = params;

  const origin: 'thinking' | 'reasoning' = connection.origin ?? 'thinking';
  const result: CrossMeshConnection[] = [];
  const addedLocally = new Set<string>();

  const tryCross = (
    srcMesh: NexusMeshId,
    srcWord: string,
    tgtMesh: NexusMeshId,
    tgtWord: string,
    sAspect: AspectType,
    tAspect: AspectType,
    mechanism: string
  ) => {
    if (result.length >= maxLinksForEvent) return false;
    if (srcMesh === tgtMesh) return false;
    const sm = models[srcMesh];
    const tm = models[tgtMesh];
    if (!sm?.wordMap[srcWord] || !tm?.wordMap[tgtWord]) return false;

    const fwd = `${srcMesh}:${srcWord}->${tgtMesh}:${tgtWord}`;
    const rev = `${tgtMesh}:${tgtWord}->${srcMesh}:${srcWord}`;
    if (existingCrossKeys.has(fwd) || existingCrossKeys.has(rev) || addedLocally.has(fwd)) {
      return false;
    }
    addedLocally.add(fwd);
    addedLocally.add(rev);

    const id = `xmesh-${connection.id}-${srcMesh}-${srcWord}-${tgtMesh}-${tgtWord}`;
    const insight = buildConnectionInsight({
      id: `ins-${id}`,
      tick: connection.tick,
      origin,
      scope: 'cross_mesh',
      sourceMesh: srcMesh,
      sourceWord: srcWord,
      targetMesh: tgtMesh,
      targetWord: tgtWord,
      aspect: sAspect,
      targetAspect: tAspect,
      primitiveId: connection.primitiveId,
      resonanceScore: connection.resonanceScore,
      models,
      mechanism,
    });

    result.push({
      id,
      tick: connection.tick,
      timestamp: Date.now(),
      origin,
      sourceMesh: srcMesh,
      sourceWord: srcWord,
      targetMesh: tgtMesh,
      targetWord: tgtWord,
      sourceAspect: sAspect,
      targetAspect: tAspect,
      primitiveId: connection.primitiveId,
      resonanceScore: connection.resonanceScore,
      relationMechanism: mechanism,
      insightHeadline: insight.headline,
      insightDetail: `${insight.meaningInsight} ${insight.structuralImpact}`,
    });
    return true;
  };

  // 1. Primary cross-mesh link if connection endpoints span two distinct meshes
  if (connection.sourceMesh !== connection.targetMesh) {
    tryCross(
      connection.sourceMesh,
      connection.sourceWord,
      connection.targetMesh,
      connection.targetWord,
      connection.sourceAspect,
      connection.targetAspect,
      `${origin === 'reasoning' ? 'Reasoning' : 'Thinking'} ${connection.dimensions.length}D Bridge`
    );
  }

  // 2. Shared-concept & active-node cross-mesh bridges linking applicable distinct meshes
  const candidateAnchors = [connection.sourceWord, connection.targetWord];
  for (const tok of candidateAnchors) {
    const meshesContainingTok = ALL_NEXUS_MESHES.filter((mId) => Boolean(models[mId].wordMap[tok]));
    if (meshesContainingTok.length >= 2) {
      for (let i = 0; i < meshesContainingTok.length - 1; i++) {
        if (result.length >= maxLinksForEvent) break;
        const mA = meshesContainingTok[i];
        const mB = meshesContainingTok[(i + 1 + (connection.tick % meshesContainingTok.length)) % meshesContainingTok.length];
        if (mA !== mB) {
          tryCross(
            mA,
            tok,
            mB,
            tok,
            connection.sourceAspect,
            connection.targetAspect,
            `Shared Token Resonance ("${tok}")`
          );
        }
      }
    }
  }

  // 3. Synchronize two distinct complementary meshes via active awareness nodes or primitive anchors
  const ringOrder: Array<[NexusMeshId, NexusMeshId]> = [
    ['system', 'behaviors'],
    ['behaviors', 'definitional'],
    ['definitional', 'identity'],
    ['identity', 'speech'],
    ['speech', 'damp'],
    ['damp', 'audio'],
    ['audio', 'system'],
  ];
  for (let i = 0; i < ringOrder.length && result.length < maxLinksForEvent; i++) {
    const [mA, mB] = ringOrder[(i + connection.tick) % ringOrder.length];
    const nodeA =
      (activeNodesByMesh?.[mA] && models[mA].wordMap[activeNodesByMesh[mA]!]
        ? activeNodesByMesh[mA]!
        : MESH_PRIMITIVE_ANCHORS[mA]?.[connection.primitiveId]?.[0]) ??
      models[mA].words[0]?.word;
    const nodeB =
      (activeNodesByMesh?.[mB] && models[mB].wordMap[activeNodesByMesh[mB]!]
        ? activeNodesByMesh[mB]!
        : MESH_PRIMITIVE_ANCHORS[mB]?.[connection.primitiveId]?.[0]) ??
      models[mB].words[0]?.word;
    if (nodeA && nodeB) {
      tryCross(
        mA,
        nodeA,
        mB,
        nodeB,
        connection.sourceAspect,
        connection.targetAspect,
        `${PRIMITIVE_META[connection.primitiveId]?.label ?? connection.primitiveId} Cross-Mesh Coupling`
      );
    }
  }

  // 4. Guarantee every realization also establishes a Cross-Mesh link into Speech word-selection aspects
  const hasSpeechBridge = result.some(
    (cm) => cm.sourceMesh === 'speech' || cm.targetMesh === 'speech'
  );
  if (!hasSpeechBridge) {
    const speechModel = models.speech;
    const srcMesh = connection.sourceMesh === 'speech' ? connection.targetMesh : connection.sourceMesh;
    const srcWord =
      connection.sourceMesh === 'speech'
        ? models[srcMesh]?.wordMap[connection.targetWord]
          ? connection.targetWord
          : models[srcMesh]?.words[0]?.word
        : connection.sourceWord;
    const speechCandidates = pickSpeechLexicalCandidatesForAspect(
      connection.targetAspect,
      speechModel
    );
    if (srcMesh !== 'speech' && srcWord && models[srcMesh]?.wordMap[srcWord]) {
      for (const spWord of speechCandidates) {
        const fwd = `${srcMesh}:${srcWord}->speech:${spWord}`;
        const rev = `speech:${spWord}->${srcMesh}:${srcWord}`;
        if (!existingCrossKeys.has(fwd) && !existingCrossKeys.has(rev) && !addedLocally.has(fwd)) {
          // Temporarily allow +1 slot for the guaranteed lexical-selection Speech bridge
          const prevCap = result.length;
          if (prevCap >= maxLinksForEvent) {
            const id = `xmesh-${connection.id}-${srcMesh}-${srcWord}-speech-${spWord}`;
            const mechanism = `Lexical-Selection Aspect Bridge (${connection.targetAspect} → "${spWord}")`;
            const insight = buildConnectionInsight({
              id: `ins-${id}`,
              tick: connection.tick,
              origin,
              scope: 'cross_mesh',
              sourceMesh: srcMesh,
              sourceWord: srcWord,
              targetMesh: 'speech',
              targetWord: spWord,
              aspect: connection.sourceAspect,
              targetAspect: connection.targetAspect,
              primitiveId: connection.primitiveId,
              resonanceScore: connection.resonanceScore,
              models,
              mechanism,
            });
            addedLocally.add(fwd);
            addedLocally.add(rev);
            result.push({
              id,
              tick: connection.tick,
              timestamp: Date.now(),
              origin,
              sourceMesh: srcMesh,
              sourceWord: srcWord,
              targetMesh: 'speech',
              targetWord: spWord,
              sourceAspect: connection.sourceAspect,
              targetAspect: connection.targetAspect,
              primitiveId: connection.primitiveId,
              resonanceScore: connection.resonanceScore,
              relationMechanism: mechanism,
              insightHeadline: insight.headline,
              insightDetail: `${insight.meaningInsight} ${insight.structuralImpact}`,
            });
          } else {
            tryCross(
              srcMesh,
              srcWord,
              'speech',
              spWord,
              connection.sourceAspect,
              connection.targetAspect,
              `Lexical-Selection Aspect Bridge (${connection.targetAspect} → "${spWord}")`
            );
          }
          break;
        }
      }
    }
  }

  return result;
}

export function generateConnectionBatchWithInsights(params: {
  connection: FormedRealizationConnection;
  models: Record<NexusMeshId, RelationalMeshModel>;
  existingEdgeKeys: Set<string>;
  existingCrossKeys: Set<string>;
  perMeshAiEdgeCount: Record<NexusMeshId, number>;
  activeAspects: Set<AspectType>;
  activeNodesByMesh?: Partial<Record<NexusMeshId, string>>;
  maxAiEdgesPerMesh?: number;
}): {
  nodalSpecs: RealizedNodalEdgeSpec[];
  crossMeshConnections: CrossMeshConnection[];
  insights: ConnectionInsight[];
} {
  const nodalSpecs = resolveApplicableNodalSpecsForConnection({
    connection: params.connection,
    models: params.models,
    existingEdgeKeys: params.existingEdgeKeys,
    perMeshAiEdgeCount: params.perMeshAiEdgeCount,
    activeAspects: params.activeAspects,
    activeNodesByMesh: params.activeNodesByMesh,
    maxAiEdgesPerMesh: params.maxAiEdgesPerMesh,
  });

  const crossMeshConnections = deriveCrossMeshConnectionsForEvent({
    connection: params.connection,
    models: params.models,
    existingCrossKeys: params.existingCrossKeys,
    activeNodesByMesh: params.activeNodesByMesh,
    maxLinksForEvent: params.connection.origin === 'reasoning' ? 3 : 2,
  });

  const insights: ConnectionInsight[] = [
    ...nodalSpecs.map((spec) =>
      buildConnectionInsight({
        id: `insight-${spec.id}`,
        tick: spec.realizedTick,
        origin: spec.origin ?? params.connection.origin ?? 'thinking',
        scope: 'intra_mesh',
        sourceMesh: spec.meshId,
        sourceWord: spec.sourceWord,
        targetMesh: spec.meshId,
        targetWord: spec.targetWord,
        aspect: spec.aspect,
        targetAspect: spec.targetAspect,
        primitiveId: spec.primitiveId,
        resonanceScore: spec.resonanceScore,
        models: params.models,
      })
    ),
    ...crossMeshConnections.map((cm) =>
      buildConnectionInsight({
        id: `insight-${cm.id}`,
        tick: cm.tick,
        origin: cm.origin,
        scope: 'cross_mesh',
        sourceMesh: cm.sourceMesh,
        sourceWord: cm.sourceWord,
        targetMesh: cm.targetMesh,
        targetWord: cm.targetWord,
        aspect: cm.sourceAspect,
        targetAspect: cm.targetAspect,
        primitiveId: cm.primitiveId,
        resonanceScore: cm.resonanceScore,
        models: params.models,
        mechanism: cm.relationMechanism,
      })
    ),
  ];

  return { nodalSpecs, crossMeshConnections, insights };
}

function normalizeVec(vec: number[]): number[] {
  const norm = Math.sqrt(vec.reduce((sum, v) => sum + v * v, 0));
  if (norm < 1e-12) return vec.map(() => 0);
  return vec.map((v) => v / norm);
}

function computeSignatureCode(pos: PartOfSpeech, harmonics: number[]): string {
  return hashHarmonics(pos, harmonics);
}

export function applyRealizedNodalEdgesToModel(
  baseModel: RelationalMeshModel,
  specs: RealizedNodalEdgeSpec[],
  options: {
    maxOrder: number;
    alpha: number;
    activeAspects: Set<AspectType>;
  }
): RelationalMeshModel {
  if (specs.length === 0) return baseModel;

  const { maxOrder, alpha, activeAspects } = options;
  const n = baseModel.words.length;
  const wordIndex: Record<string, number> = {};
  baseModel.words.forEach((w, idx) => {
    wordIndex[w.word] = idx;
  });

  // Quick pre-check: will any spec actually modify this model?
  const existingEdgeSet = new Set(baseModel.edges.map((e) => `${e.source}->${e.target}`));
  const applicable = specs.filter(
    (s) =>
      s.sourceWord !== s.targetWord &&
      Boolean(baseModel.wordMap[s.sourceWord]) &&
      Boolean(baseModel.wordMap[s.targetWord]) &&
      activeAspects.has(s.aspect) &&
      !existingEdgeSet.has(`${s.sourceWord}->${s.targetWord}`)
  );
  if (applicable.length === 0) return baseModel;

  // Clone mutable top-level structures cleanly
  const words: LexiconWord[] = [...baseModel.words];
  const wordMap: Record<string, LexiconWord> = { ...baseModel.wordMap };
  const edges: DirectedAspectEdge[] = [...baseModel.edges];
  const signatures: Record<string, WordSignature> = { ...baseModel.signatures };
  const exponentialMatrix: number[][] = [...baseModel.exponentialMatrix];
  const orderMatrices: number[][][] = baseModel.orderMatrices.map((mat, kIdx) =>
    kIdx === 0 ? [...mat] : mat
  );
  const connections: ExponentialConnection[] = [...baseModel.connections];
  const aspectInterconnections: AspectInterconnection[] = [...baseModel.aspectInterconnections];
  let totalTokens = baseModel.closure.totalTokens;
  let resolvedTokens = baseModel.closure.resolvedTokens;

  const connectorTok = findClosedConnectorToken(wordMap);
  const clonedRowSet = new Set<number>();

  // Build quick sparse lookup of orderMatrices[0] (raw A) for fast 2-hop/3-hop row expansion
  const rawMat = orderMatrices[0];
  const sparseRows: Array<Array<{ j: number; w: number }>> = new Array(n);
  const getSparseRow = (r: number): Array<{ j: number; w: number }> => {
    if (sparseRows[r]) return sparseRows[r];
    const row = rawMat?.[r];
    const list: Array<{ j: number; w: number }> = [];
    if (row) {
      for (let j = 0; j < n; j++) {
        if (row[j] > 0) list.push({ j, w: row[j] });
      }
    }
    sparseRows[r] = list;
    return list;
  };

  // Pre-index outgoing edge indices, connection indices, and aspect interconnection indices once for touched sources only
  const touchedSources = new Set(applicable.map((s) => s.sourceWord));
  const outEdgesBySource = new Map<string, number[]>();
  for (let eIdx = 0; eIdx < edges.length; eIdx++) {
    const src = edges[eIdx].source;
    if (!touchedSources.has(src)) continue;
    let bucket = outEdgesBySource.get(src);
    if (!bucket) {
      bucket = [];
      outEdgesBySource.set(src, bucket);
    }
    bucket.push(eIdx);
  }
  const connIndexByKey = new Map<string, number>();
  for (let i = 0; i < connections.length; i++) {
    if (touchedSources.has(connections[i].source)) {
      connIndexByKey.set(`${connections[i].source}->${connections[i].target}`, i);
    }
  }
  const aspIndexByKey = new Map<string, number>();
  for (let i = 0; i < aspectInterconnections.length; i++) {
    const a = aspectInterconnections[i];
    if (touchedSources.has(a.sourceWord)) {
      aspIndexByKey.set(`${a.sourceWord}:${a.sourceAspect}->${a.targetWord}:${a.targetAspect}`, i);
    }
  }

  for (const spec of applicable) {
    const edgeKey = `${spec.sourceWord}->${spec.targetWord}`;
    if (existingEdgeSet.has(edgeKey)) continue;
    existingEdgeSet.add(edgeKey);

    const srcIdx = wordIndex[spec.sourceWord];
    const tgtIdx = wordIndex[spec.targetWord];
    if (srcIdx === undefined || tgtIdx === undefined) continue;

    const srcWord = wordMap[spec.sourceWord];
    const tgtWord = wordMap[spec.targetWord];

    // 1. Update closed definition & explicitAspects on source node
    const escapedTarget = spec.targetWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const tokenRegex = new RegExp(`\\b${escapedTarget}\\b`, 'i');
    let nextDef = srcWord.definition;
    if (!tokenRegex.test(nextDef)) {
      const cleanDef = nextDef.trim().replace(/[.;]+$/, '');
      const escapedConn = connectorTok ? connectorTok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : '';
      if (connectorTok && !new RegExp(`\\b${escapedConn}\\b`, 'i').test(cleanDef.split(/\s+/).slice(-1)[0] ?? '')) {
        nextDef = `${cleanDef} ${connectorTok} ${spec.targetWord}`;
        totalTokens += 2;
        resolvedTokens += 2;
      } else {
        nextDef = `${cleanDef} ${spec.targetWord}`;
        totalTokens += 1;
        resolvedTokens += 1;
      }
    }
    const updatedSrcWord: LexiconWord = {
      ...srcWord,
      definition: nextDef,
      explicitAspects: {
        ...(srcWord.explicitAspects ?? {}),
        [spec.targetWord]: spec.aspect,
      },
    };
    words[srcIdx] = updatedSrcWord;
    wordMap[spec.sourceWord] = updatedSrcWord;

    // 2. Push new AI-realized DirectedAspectEdge and re-normalize outgoing row weights
    const rawWeight = ASPECT_BASE_WEIGHT[spec.aspect] * (0.95 + 0.3 * spec.resonanceScore);
    const newEdge: DirectedAspectEdge = {
      id: edgeKey,
      source: spec.sourceWord,
      target: spec.targetWord,
      sourcePos: updatedSrcWord.pos,
      targetPos: tgtWord.pos,
      aspect: spec.aspect,
      weight: rawWeight,
      normalizedWeight: 0,
      isAiRealized: true,
      realizationConnectionId: spec.connectionId,
      realizedPrimitiveId: spec.primitiveId,
      realizedTick: spec.realizedTick,
      realizedOrigin: spec.origin ?? 'thinking',
      realizedReason: spec.reason,
      insightHeadline: spec.insightHeadline,
      insightDetail: spec.insightDetail,
    };
    const newEdgeIdx = edges.length;
    edges.push(newEdge);
    let srcEdgeIndices = outEdgesBySource.get(spec.sourceWord);
    if (!srcEdgeIndices) {
      srcEdgeIndices = [];
      outEdgesBySource.set(spec.sourceWord, srcEdgeIndices);
    }
    srcEdgeIndices.push(newEdgeIdx);

    // Re-normalize outgoing edges for srcWord in O(outDegree)
    let outWeightSum = 0;
    for (let k = 0; k < srcEdgeIndices.length; k++) {
      outWeightSum += edges[srcEdgeIndices[k]].weight;
    }
    const updatedRowA = new Array<number>(n).fill(0);
    for (let k = 0; k < srcEdgeIndices.length; k++) {
      const eIdx = srcEdgeIndices[k];
      const edge = edges[eIdx];
      const normW = outWeightSum > 0 ? edge.weight / outWeightSum : 0;
      if (edge.normalizedWeight !== normW) {
        edges[eIdx] = { ...edge, normalizedWeight: normW };
      }
      const j = wordIndex[edge.target];
      if (j !== undefined) updatedRowA[j] = normW;
    }

    if (rawMat) {
      rawMat[srcIdx] = updatedRowA;
      sparseRows[srcIdx] = [];
      for (let j = 0; j < n; j++) {
        if (updatedRowA[j] > 0) sparseRows[srcIdx].push({ j, w: updatedRowA[j] });
      }
    }

    // 3. Recompute exponentialMatrix row srcIdx via fast sparse walk propagation up to min(maxOrder, 4)
    const expDepth = Math.min(maxOrder, 4);
    const expRow = new Array<number>(n).fill(0);
    let currSparse = getSparseRow(srcIdx);
    let factorial = 1;
    for (let k = 1; k <= expDepth; k++) {
      factorial *= k;
      const coeff = Math.pow(alpha, k) / factorial;
      if (k === 1) {
        for (const e of currSparse) expRow[e.j] += coeff * e.w;
      } else {
        const nextRowMap = new Map<number, number>();
        for (const e1 of currSparse) {
          const hopEdges = getSparseRow(e1.j);
          for (const e2 of hopEdges) {
            nextRowMap.set(e2.j, (nextRowMap.get(e2.j) ?? 0) + e1.w * e2.w);
          }
        }
        const nextSparse: Array<{ j: number; w: number }> = [];
        nextRowMap.forEach((w, j) => {
          expRow[j] += coeff * w;
          if (w > 1e-6) nextSparse.push({ j, w });
        });
        currSparse = nextSparse;
      }
    }
    if (!clonedRowSet.has(srcIdx)) clonedRowSet.add(srcIdx);
    exponentialMatrix[srcIdx] = expRow;

    const fundW = updatedRowA[tgtIdx] ?? 0;
    const expW = Math.max(expRow[tgtIdx] ?? 0, fundW * alpha);

    // 4. Update source & target WordSignatures
    const prevSrcSig = signatures[spec.sourceWord];
    const prevTgtSig = signatures[spec.targetWord];
    if (prevSrcSig && prevTgtSig) {
      const nextFundPosOut: Record<PartOfSpeech, number> = { noun: 0, verb: 0, adjective: 0, relator: 0 };
      const nextFundAspectOut: Record<AspectType, number> = {
        genus: 0,
        actant: 0,
        instrument: 0,
        modifier: 0,
        causal: 0,
        relator: 0,
      };
      for (let k = 0; k < srcEdgeIndices.length; k++) {
        const e = edges[srcEdgeIndices[k]];
        nextFundPosOut[e.targetPos] += e.normalizedWeight;
        nextFundAspectOut[e.aspect] += e.normalizedWeight;
      }

      const nextExpPosOut: Record<PartOfSpeech, number> = { noun: 0, verb: 0, adjective: 0, relator: 0 };
      let nextExpOutFlux = 0;
      for (let j = 0; j < n; j++) {
        const v = expRow[j];
        if (v > 0) {
          nextExpPosOut[words[j].pos] += v;
          nextExpOutFlux += v;
        }
      }

      const nextAspectChannels = prevSrcSig.aspectChannels.map((ch) => {
        if (ch.aspect !== spec.aspect) return ch;
        const nextTargets = [
          ...ch.topTargets.filter((t) => !(t.targetWord === spec.targetWord && t.targetAspect === spec.targetAspect)),
          {
            targetWord: spec.targetWord,
            targetAspect: spec.targetAspect,
            targetPos: tgtWord.pos,
            exponentialWeight: expW,
            fundamentalWeight: fundW,
          },
        ]
          .sort((a, b) => b.exponentialWeight - a.exponentialWeight)
          .slice(0, 8);
        return {
          ...ch,
          fundamentalOut: nextFundAspectOut[spec.aspect],
          exponentialOut: ch.exponentialOut + expW * 0.5,
          topTargets: nextTargets,
        };
      });

      const nextReliant = [
        ...prevSrcSig.reliantPrimitives.filter((r) => r.word !== spec.targetWord),
        {
          word: spec.targetWord,
          pos: tgtWord.pos,
          totalWeight: expW * (1 + prevTgtSig.stationaryCentrality * 4),
          fundamentalWeight: fundW * alpha,
          exponentialWeight: Math.max(0, expW - fundW * alpha),
          dominantAspect: spec.aspect,
          shortestHops: 1,
        },
      ]
        .sort((a, b) => b.totalWeight - a.totalWeight)
        .slice(0, 12);

      // Update harmonics smoothly to reflect new nodal coupling
      const blendedOverall = normalizeVec(
        prevSrcSig.overallHarmonics.map(
          (v, idx) => 0.91 * v + 0.09 * (prevTgtSig.overallHarmonics[idx] ?? 0)
        )
      );

      // Check if target already returns directly or via its shortest cycle
      let nextShortestCycle = prevSrcSig.shortestCycle;
      if (existingEdgeSet.has(`${spec.targetWord}->${spec.sourceWord}`)) {
        nextShortestCycle = [spec.sourceWord, spec.targetWord, spec.sourceWord];
      }

      signatures[spec.sourceWord] = {
        ...prevSrcSig,
        fundamentalPosOut: nextFundPosOut,
        fundamentalAspectOut: nextFundAspectOut,
        exponentialPosOut: nextExpPosOut,
        aspectChannels: nextAspectChannels,
        exponentialOutFlux: nextExpOutFlux,
        reliantPrimitives: nextReliant,
        overallHarmonics: blendedOverall,
        signatureCode: computeSignatureCode(updatedSrcWord.pos, blendedOverall),
        shortestCycle: nextShortestCycle,
      };

      const nextDependent = [
        ...prevTgtSig.dependentWords.filter((d) => d.word !== spec.sourceWord),
        {
          word: spec.sourceWord,
          pos: updatedSrcWord.pos,
          totalWeight: expW,
          fundamentalWeight: fundW * alpha,
          exponentialWeight: Math.max(0, expW - fundW * alpha),
          dominantAspect: spec.aspect,
          shortestHops: 1,
        },
      ]
        .sort((a, b) => b.totalWeight - a.totalWeight)
        .slice(0, 12);

      signatures[spec.targetWord] = {
        ...prevTgtSig,
        exponentialInReliance: prevTgtSig.exponentialInReliance + expW,
        dependentWords: nextDependent,
      };
    }

    // 5. Update ExponentialConnection & AspectInterconnection lists in O(1)
    const existingConnIdx = connIndexByKey.get(edgeKey);
    const updatedConn: ExponentialConnection = {
      source: spec.sourceWord,
      target: spec.targetWord,
      sourcePos: updatedSrcWord.pos,
      targetPos: tgtWord.pos,
      fundamentalWeight: fundW,
      exponentialWeight: expW,
      orderWeights: [
        fundW,
        ...(existingConnIdx !== undefined ? connections[existingConnIdx].orderWeights.slice(1) : []),
      ],
      dominantAspect: spec.aspect,
    };
    if (existingConnIdx !== undefined) {
      connections[existingConnIdx] = updatedConn;
    } else {
      connIndexByKey.set(edgeKey, connections.length);
      connections.push(updatedConn);
    }

    const aspKey = `${spec.sourceWord}:${spec.aspect}->${spec.targetWord}:${spec.targetAspect}`;
    const existingAspIdx = aspIndexByKey.get(aspKey);
    const updatedAsp: AspectInterconnection = {
      sourceWord: spec.sourceWord,
      sourceAspect: spec.aspect,
      targetWord: spec.targetWord,
      targetAspect: spec.targetAspect,
      sourcePos: updatedSrcWord.pos,
      targetPos: tgtWord.pos,
      fundamentalWeight: fundW * 0.5,
      exponentialWeight: Math.max(expW * 0.5, 0.012),
    };
    if (existingAspIdx !== undefined) {
      aspectInterconnections[existingAspIdx] = updatedAsp;
    } else {
      aspIndexByKey.set(aspKey, aspectInterconnections.length);
      aspectInterconnections.push(updatedAsp);
    }
  }

  return {
    ...baseModel,
    words,
    wordMap,
    edges,
    signatures,
    connections,
    aspectInterconnections,
    exponentialMatrix,
    orderMatrices,
    global: {
      ...baseModel.global,
      totalAspectInterconnections: aspectInterconnections.length,
    },
    closure: {
      ...baseModel.closure,
      totalTokens,
      resolvedTokens,
      closurePercent: totalTokens > 0 ? (resolvedTokens / totalTokens) * 100 : 100,
    },
  };
}

export function applyRealizedNodalEdgesAcrossMeshes(
  models: Record<NexusMeshId, RelationalMeshModel>,
  specs: RealizedNodalEdgeSpec[],
  options: {
    maxOrder: number;
    alpha: number;
    activeAspects: Set<AspectType>;
  }
): Record<NexusMeshId, RelationalMeshModel> {
  if (specs.length === 0) return models;

  const grouped: Record<NexusMeshId, RealizedNodalEdgeSpec[]> = {
    system: [],
    behaviors: [],
    relationships: [],
    definitional: [],
    identity: [],
    speech: [],
    damp: [],
    audio: [],
  };
  specs.forEach((s) => {
    grouped[s.meshId]?.push(s);
  });

  return {
    system: applyRealizedNodalEdgesToModel(models.system, grouped.system, options),
    behaviors: applyRealizedNodalEdgesToModel(models.behaviors, grouped.behaviors, options),
    relationships: applyRealizedNodalEdgesToModel(models.relationships, grouped.relationships, options),
    definitional: applyRealizedNodalEdgesToModel(models.definitional, grouped.definitional, options),
    identity: applyRealizedNodalEdgesToModel(models.identity, grouped.identity, options),
    speech: applyRealizedNodalEdgesToModel(models.speech, grouped.speech, options),
    damp: applyRealizedNodalEdgesToModel(models.damp, grouped.damp, options),
    audio: applyRealizedNodalEdgesToModel(models.audio, grouped.audio, options),
  };
}
