import { ASPECT_ORDER } from '../data/closedLexicon';
import { RELATIONSHIPS_META_MAP } from '../data/relationshipsLexicon';
import { AspectType, PartOfSpeech, RelationalMeshModel, RelationalPrimitiveId } from '../types/lexicon';
import {
  BehaviorToRelationshipEffect,
  CrossMeshBridge,
  RelationshipBehaviorCoupling,
  RelationshipCategory,
  RelationshipEffectMode,
  RelationshipNodeMeta,
  RelationshipProbeResult,
  RelationshipToBehaviorEffect,
} from '../types/system';

export interface AspectBridgeSpec {
  aspect: AspectType;
  label: string;
  relationshipTypes: string[];
  behaviorOperators: string[];
  definitionalRole: string;
  couplingRationale: string;
}

/**
 * Exact 6-aspect channel bridge explicitly connecting the Relationships mesh
 * (what kind of relation holds) to the Behaviors mesh (what operator executes).
 */
export const ASPECT_RELATIONSHIP_BEHAVIOR_BRIDGE: Record<AspectType, AspectBridgeSpec> = {
  genus: {
    aspect: 'genus',
    label: 'Taxonomic Essence',
    relationshipTypes: ['hierarchy', 'inheritance', 'dependence', 'presence', 'identity', 'containment'],
    behaviorOperators: ['ground', 'store', 'hold', 'govern', 'rank', 'fold'],
    definitionalRole: 'Category identity ("is a / kind of") and vertical inheritance grounding',
    couplingRationale:
      'Hierarchy and inheritance relations steer Behaviors toward root grounding, ranking, and taxonomic closure; grounding/folding behaviors reinforce taxonomic presence and identity.',
  },
  actant: {
    aspect: 'actant',
    label: 'Agent-Patient Coupling',
    relationshipTypes: ['reciprocity', 'union', 'association', 'composition', 'enablement', 'cooccurrence'],
    behaviorOperators: ['couple', 'bind', 'enact', 'execute', 'converge', 'meet'],
    definitionalRole: 'Entity participation and mutual action coupling between actors',
    couplingRationale:
      'Union, reciprocity, and association relations enable joint binding and enactment behaviors; executing and coupling behaviors form new cooccurrence and association links.',
  },
  instrument: {
    aspect: 'instrument',
    label: 'Means & Mediation',
    relationshipTypes: ['mediation', 'dependency', 'alignment', 'substitution', 'feedback', 'equivalence'],
    behaviorOperators: ['map', 'modulate', 'tune', 'trace', 'span', 'transduction'],
    definitionalRole: 'Physical or structural conduit transporting causal influence',
    couplingRationale:
      'Mediation and dependency relations gate trace and transduction pathways; mapping and tuning behaviors align and reinforce instrument-channel mediation.',
  },
  modifier: {
    aspect: 'modifier',
    label: 'Quality & Polarity',
    relationshipTypes: ['duality', 'polarity', 'opposition', 'contrast', 'symmetry', 'asymmetry', 'attribution'],
    behaviorOperators: ['compare', 'dialectic', 'reconcile', 'invert', 'reverse', 'qualify'],
    definitionalRole: 'Attributes, intensive states, and polar contrasts qualifying nouns',
    couplingRationale:
      'Polarity, duality, and symmetry relations steer comparison, inversion, and dialectical behaviors; qualifying and reconciling behaviors reshape opposition into balanced equivalence.',
  },
  causal: {
    aspect: 'causal',
    label: 'Generative Causation',
    relationshipTypes: ['causation', 'transformation', 'sequence', 'enablement', 'inhibition', 'feedback', 'consequence'],
    behaviorOperators: ['cascade', 'project', 'cast', 'derive', 'emerge', 'induce', 'amplify'],
    definitionalRole: 'Directed energy, mechanism, and prerequisite-to-outcome propagation',
    couplingRationale:
      'Causation and enablement relations amplify forward cascade and projection behaviors; projecting and inducing behaviors establish or strengthen causal and transformation links.',
  },
  relator: {
    aspect: 'relator',
    label: 'Frame & Boundary',
    relationshipTypes: ['absence', 'division', 'boundary', 'negation', 'recursion', 'closure', 'scope', 'proximity', 'distance'],
    behaviorOperators: ['ablation', 'isolate', 'separate', 'block', 'stop', 'halt', 'return', 'autopoiesis'],
    definitionalRole: 'Containment, separation, privative exclusion, and cyclic closure frames',
    couplingRationale:
      'Absence, boundary, and negation relations gate or inhibit execution via ablation and blocking; isolating and breaking behaviors carve new divisions, gaps, and boundaries.',
  },
};

export interface PosBridgeSpec {
  pos: PartOfSpeech;
  label: string;
  relationshipTypes: string[];
  behaviorOperators: string[];
  primaryAspects: AspectType[];
  crossMeshRole: string;
}

/**
 * Relative understanding bridge mapping Parts of Speech across Relationships,
 * Behaviors, and the remaining closed meshes.
 */
export const POS_TO_RELATIONSHIP_BEHAVIOR_MAP: Record<PartOfSpeech, PosBridgeSpec> = {
  noun: {
    pos: 'noun',
    label: 'Entity / Noun',
    relationshipTypes: ['presence', 'hierarchy', 'composition', 'inheritance', 'containment', 'identity', 'dependence'],
    behaviorOperators: ['ground', 'store', 'hold', 'bind', 'rank', 'measure'],
    primaryAspects: ['genus', 'actant'],
    crossMeshRole: 'Anchors definitional entities, identity invariants, and static relation endpoints.',
  },
  verb: {
    pos: 'verb',
    label: 'Process / Verb',
    relationshipTypes: ['causation', 'transformation', 'enablement', 'inhibition', 'feedback', 'reciprocity', 'sequence'],
    behaviorOperators: ['cascade', 'enact', 'execute', 'project', 'derive', 'emerge', 'transduction'],
    primaryAspects: ['causal', 'actant', 'instrument'],
    crossMeshRole: 'Drives executable behaviors, speech predicates, and audio onset/slope transitions.',
  },
  adjective: {
    pos: 'adjective',
    label: 'Quality / Adjective',
    relationshipTypes: ['attribution', 'polarity', 'duality', 'symmetry', 'asymmetry', 'contrast', 'equivalence'],
    behaviorOperators: ['compare', 'qualify', 'dialectic', 'reconcile', 'align', 'score'],
    primaryAspects: ['modifier'],
    crossMeshRole: 'Qualifies nodes with graded posture, polar contrast, and comparative speech frames.',
  },
  relator: {
    pos: 'relator',
    label: 'Frame / Relator',
    relationshipTypes: ['absence', 'division', 'boundary', 'negation', 'mediation', 'recursion', 'closure', 'proximity', 'distance'],
    behaviorOperators: ['ablation', 'isolate', 'separate', 'block', 'halt', 'trace', 'fold', 'span'],
    primaryAspects: ['relator', 'instrument'],
    crossMeshRole: 'Governs system conditionals (if/without/not), DAMP DAG edges, and cycle closure.',
  },
};

const PRIMITIVE_TO_RELATIONSHIP_MAP: Record<RelationalPrimitiveId, string[]> = {
  presence: ['presence', 'identity', 'equilibrium'],
  absence: ['absence', 'gap', 'void', 'negation'],
  division: ['division', 'boundary', 'contrast'],
  union: ['union', 'composition', 'convergence', 'association'],
  duality: ['duality', 'polarity', 'opposition', 'asymmetry'],
  recursion: ['recursion', 'cycle', 'closure', 'feedback'],
  causation: ['causation', 'transformation', 'sequence', 'enablement'],
  dependence: ['dependence', 'dependency', 'reliance', 'prerequisite'],
  reciprocity: ['reciprocity', 'feedback', 'correlation', 'balance'],
  hierarchy: ['hierarchy', 'inheritance', 'containment'],
  mediation: ['mediation', 'bridge', 'alignment', 'substitution'],
  equivalence: ['equivalence', 'symmetry', 'invariance', 'identity'],
};

const INHIBIT_BEHAVIOR_REL_WORDS = new Set(['absence', 'negation', 'opposition', 'inhibition', 'void', 'gap']);
const STEER_BEHAVIOR_REL_WORDS = new Set(['duality', 'polarity', 'division', 'contrast', 'asymmetry', 'boundary', 'distance']);
const GATE_BEHAVIOR_REL_WORDS = new Set(['dependence', 'dependency', 'reliance', 'condition', 'threshold', 'prerequisite', 'scope']);

const WEAKEN_REL_BEHAVIOR_WORDS = new Set(['ablation', 'break', 'collapse', 'fail', 'halt', 'stop', 'block', 'separate', 'isolate', 'decomposition']);
const INVERT_REL_BEHAVIOR_WORDS = new Set(['invert', 'reverse', 'dialectic']);
const FORM_REL_BEHAVIOR_WORDS = new Set(['couple', 'bind', 'integrate', 'induce', 'derive', 'emerge', 'project', 'cast', 'map', 'converge']);

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function relToBehMode(relWord: string): RelationshipToBehaviorEffect['effectMode'] {
  if (INHIBIT_BEHAVIOR_REL_WORDS.has(relWord)) return 'inhibits';
  if (GATE_BEHAVIOR_REL_WORDS.has(relWord)) return 'gates';
  if (STEER_BEHAVIOR_REL_WORDS.has(relWord)) return 'steers';
  return 'amplifies';
}

function behToRelMode(behWord: string): RelationshipEffectMode {
  if (INVERT_REL_BEHAVIOR_WORDS.has(behWord)) return 'inverts';
  if (WEAKEN_REL_BEHAVIOR_WORDS.has(behWord)) return 'weakens';
  if (FORM_REL_BEHAVIOR_WORDS.has(behWord)) return 'forms';
  if (behWord === 'govern' || behWord === 'test' || behWord === 'evaluate') return 'gates';
  return 'strengthens';
}

function pickSharedAspect(relMeta: RelationshipNodeMeta, behaviorAspect: AspectType | null): AspectType {
  if (behaviorAspect && relMeta.connectedAspects.includes(behaviorAspect)) return behaviorAspect;
  return relMeta.connectedAspects[0] ?? 'relator';
}

export interface BidirectionalCouplingParams {
  relationshipsMesh: RelationalMeshModel;
  behaviorsMesh: RelationalMeshModel;
  targetMesh?: RelationalMeshModel;
  focusRelationshipWords?: string[];
  activeBehaviorWeights?: Record<string, number>;
  aspectWeights?: Record<AspectType, number>;
  posWeights?: Record<PartOfSpeech, number>;
  activePrimitives?: RelationalPrimitiveId[];
  hasAblation?: boolean;
  hasOpposition?: boolean;
  anchorLabel?: string;
}

/**
 * Executes an iterative bidirectional feedback loop between the Relationships
 * mesh and the Behaviors mesh:
 *   - Relationships affect Behaviors: R_t -> B_{t+1} (amplify / inhibit / steer / gate)
 *   - Behaviors affect Relationships: B_t -> R_{t+1} (strengthen / weaken / invert / form / gate)
 */
export function computeBidirectionalRelationshipBehaviorCoupling(
  params: BidirectionalCouplingParams
): RelationshipBehaviorCoupling {
  const {
    relationshipsMesh,
    behaviorsMesh,
    focusRelationshipWords = [],
    activeBehaviorWeights = {},
    aspectWeights,
    posWeights,
    activePrimitives = [],
    hasAblation = false,
    hasOpposition = false,
    anchorLabel,
  } = params;

  const normAspect: Record<AspectType, number> = {
    genus: aspectWeights?.genus ?? 1 / 6,
    actant: aspectWeights?.actant ?? 1 / 6,
    instrument: aspectWeights?.instrument ?? 1 / 6,
    modifier: aspectWeights?.modifier ?? 1 / 6,
    causal: aspectWeights?.causal ?? 1 / 6,
    relator: aspectWeights?.relator ?? 1 / 6,
  };
  const aspSum = ASPECT_ORDER.reduce((s, a) => s + Math.max(0, normAspect[a]), 0) || 1;
  ASPECT_ORDER.forEach((a) => {
    normAspect[a] = Math.max(0, normAspect[a]) / aspSum;
  });

  const normPos: Record<PartOfSpeech, number> = {
    noun: posWeights?.noun ?? 0.34,
    verb: posWeights?.verb ?? 0.28,
    adjective: posWeights?.adjective ?? 0.2,
    relator: posWeights?.relator ?? 0.18,
  };
  const posSum = Object.values(normPos).reduce((s, v) => s + Math.max(0, v), 0) || 1;
  (Object.keys(normPos) as PartOfSpeech[]).forEach((p) => {
    normPos[p] = Math.max(0, normPos[p]) / posSum;
  });

  // 1. Seed initial relationship activations R_0
  const r0: Record<string, number> = {};
  const addRelSeed = (word: string, amount: number) => {
    if (!RELATIONSHIPS_META_MAP[word]) return;
    r0[word] = clamp((r0[word] ?? 0) + amount, 0, 1.2);
  };

  for (const w of focusRelationshipWords) addRelSeed(w, 0.72);
  for (const prim of activePrimitives) {
    (PRIMITIVE_TO_RELATIONSHIP_MAP[prim] ?? []).forEach((w, idx) =>
      addRelSeed(w, idx === 0 ? 0.42 : 0.24)
    );
  }
  for (const asp of ASPECT_ORDER) {
    const aw = normAspect[asp];
    ASPECT_RELATIONSHIP_BEHAVIOR_BRIDGE[asp].relationshipTypes.forEach((w, idx) => {
      addRelSeed(w, aw * (idx < 2 ? 0.48 : 0.22));
    });
  }
  (Object.keys(normPos) as PartOfSpeech[]).forEach((p) => {
    POS_TO_RELATIONSHIP_BEHAVIOR_MAP[p].relationshipTypes.forEach((w, idx) => {
      addRelSeed(w, normPos[p] * (idx < 2 ? 0.28 : 0.12));
    });
  });

  if (hasAblation) {
    addRelSeed('absence', 0.55);
    addRelSeed('dependency', 0.48);
    addRelSeed('boundary', 0.36);
    addRelSeed('inhibition', 0.32);
  }
  if (hasOpposition) {
    addRelSeed('polarity', 0.52);
    addRelSeed('opposition', 0.46);
    addRelSeed('duality', 0.38);
    addRelSeed('contrast', 0.32);
  }

  // Always retain canonical type nodes when nothing focused
  if (Object.keys(r0).length === 0) {
    ['dependence', 'causation', 'hierarchy', 'reciprocity', 'union', 'duality'].forEach((w) =>
      addRelSeed(w, 0.35)
    );
  }

  // 2. Seed initial behavior activations B_0
  const b0: Record<string, number> = {};
  const addBehSeed = (word: string, amount: number) => {
    if (!behaviorsMesh.wordMap[word]) return;
    b0[word] = clamp((b0[word] ?? 0) + amount, 0, 1.2);
  };
  for (const [w, val] of Object.entries(activeBehaviorWeights)) {
    addBehSeed(w, val);
  }
  for (const asp of ASPECT_ORDER) {
    const aw = normAspect[asp];
    ASPECT_RELATIONSHIP_BEHAVIOR_BRIDGE[asp].behaviorOperators.forEach((w, idx) => {
      addBehSeed(w, aw * (idx < 2 ? 0.44 : 0.18));
    });
  }
  if (hasAblation) {
    addBehSeed('ablation', 0.58);
    addBehSeed('isolate', 0.38);
    addBehSeed('block', 0.34);
  }
  if (hasOpposition) {
    addBehSeed('invert', 0.48);
    addBehSeed('dialectic', 0.42);
    addBehSeed('compare', 0.34);
  }

  // Select top active candidate nodes for the coupled iteration
  const candidateRels = Object.entries(r0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 14)
    .map(([w]) => w);

  const behCandidatesSet = new Set<string>(
    Object.entries(b0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 16)
      .map(([w]) => w)
  );
  for (const r of candidateRels) {
    const meta = RELATIONSHIPS_META_MAP[r];
    if (!meta) continue;
    meta.affectsBehaviors.forEach((b) => {
      if (behaviorsMesh.wordMap[b]) behCandidatesSet.add(b);
    });
    meta.affectedByBehaviors.forEach((b) => {
      if (behaviorsMesh.wordMap[b]) behCandidatesSet.add(b);
    });
  }
  const candidateBehs = Array.from(behCandidatesSet);

  // 3. Coupled iterative feedback dynamics (Relationships <-> Behaviors)
  const rState: Record<string, number> = {};
  const bState: Record<string, number> = {};
  candidateRels.forEach((r) => (rState[r] = r0[r] ?? 0));
  candidateBehs.forEach((b) => (bState[b] = b0[b] ?? 0));

  const iterations = 6;
  const alpha = 0.22; // Relationships -> Behaviors gain
  const beta = 0.18;  // Behaviors -> Relationships gain
  const damping = 0.72;
  const shiftHistory: number[] = [];

  for (let step = 0; step < iterations; step++) {
    const rDelta: Record<string, number> = {};
    const bDelta: Record<string, number> = {};
    candidateRels.forEach((r) => (rDelta[r] = 0));
    candidateBehs.forEach((b) => (bDelta[b] = 0));

    // Relationships affect Behaviors
    for (const r of candidateRels) {
      const meta = RELATIONSHIPS_META_MAP[r];
      if (!meta) continue;
      const mode = relToBehMode(r);
      const sign = mode === 'inhibits' ? -0.45 : mode === 'gates' ? 0.55 : mode === 'steers' ? 0.72 : 1.0;
      const rAct = rState[r] ?? 0;
      const fanOut = Math.max(1, meta.affectsBehaviors.length);
      for (const b of meta.affectsBehaviors) {
        if (bDelta[b] === undefined) continue;
        bDelta[b] += (alpha * rAct * sign) / Math.sqrt(fanOut);
      }
    }

    // Behaviors affect Relationships
    for (const r of candidateRels) {
      const meta = RELATIONSHIPS_META_MAP[r];
      if (!meta) continue;
      const fanIn = Math.max(1, meta.affectedByBehaviors.length);
      for (const b of meta.affectedByBehaviors) {
        if (bState[b] === undefined) continue;
        const mode = behToRelMode(b);
        const sign =
          mode === 'weakens'
            ? r === 'absence' || r === 'division' || r === 'boundary' || r === 'gap' || r === 'inhibition'
              ? 0.85
              : -0.58
            : mode === 'inverts'
            ? r === 'polarity' || r === 'duality' || r === 'opposition' || r === 'negation'
              ? 0.78
              : -0.35
            : mode === 'forms'
            ? 0.92
            : mode === 'gates'
            ? 0.48
            : 0.74;
        rDelta[r] += (beta * (bState[b] ?? 0) * sign) / Math.sqrt(fanIn);
      }
    }

    let stepShift = 0;
    for (const b of candidateBehs) {
      const target = clamp((b0[b] ?? 0) + bDelta[b], 0, 1.35);
      const next = bState[b] * (1 - damping) + target * damping;
      stepShift += next - bState[b];
      bState[b] = next;
    }
    for (const r of candidateRels) {
      const target = clamp((r0[r] ?? 0) + rDelta[r], 0, 1.35);
      const next = rState[r] * (1 - damping) + target * damping;
      stepShift += next - rState[r];
      rState[r] = next;
    }
    shiftHistory.push(stepShift);
  }

  // Classify loop stability from actual shift trajectory
  const absShifts = shiftHistory.map((v) => Math.abs(v));
  const signChanges = shiftHistory.slice(1).filter((v, i) => v * shiftHistory[i] < -1e-6).length;
  const netShift = Number((shiftHistory.reduce((s, v) => s + v, 0)).toFixed(4));
  const lastAbs = absShifts[absShifts.length - 1] ?? 0;
  const firstAbs = absShifts[0] ?? 0;
  let stability: RelationshipBehaviorCoupling['feedbackLoop']['stability'] = 'homeostatic';
  if (signChanges >= 2) stability = 'oscillatory';
  else if (netShift > 0.35 && lastAbs >= firstAbs * 0.12) stability = 'reinforcing';
  else if (netShift < -0.15) stability = 'damping';
  else stability = 'homeostatic';

  // 4. Build explicit directional effect records
  const rEffects: RelationshipToBehaviorEffect[] = [];
  const bEffects: BehaviorToRelationshipEffect[] = [];
  const ctxTag = anchorLabel ? ` for "${anchorLabel}"` : '';

  for (const r of candidateRels) {
    const meta = RELATIONSHIPS_META_MAP[r];
    if (!meta) continue;
    const mode = relToBehMode(r);
    const rEq = rState[r] ?? 0;
    const relAspect = meta.connectedAspects[0] ?? 'relator';
    for (const b of meta.affectsBehaviors.slice(0, 3)) {
      if (!behaviorsMesh.wordMap[b]) continue;
      const sign = mode === 'inhibits' ? -1 : 1;
      const delta = Number((sign * clamp(rEq * 0.38, 0.04, 0.65)).toFixed(3));
      const asp = pickSharedAspect(meta, null);
      rEffects.push({
        relationshipWord: r,
        behaviorWord: b,
        aspect: asp,
        delta,
        effectMode: mode,
        rationale: `${r} (${meta.directionality}) ${mode} "${b}" across ${asp}${ctxTag}.`,
      });
    }
    for (const b of meta.affectedByBehaviors.slice(0, 3)) {
      if (!behaviorsMesh.wordMap[b]) continue;
      const modeB = behToRelMode(b);
      const bEq = bState[b] ?? 0;
      const weakensPos =
        modeB === 'weakens' &&
        !['absence', 'division', 'boundary', 'gap', 'inhibition', 'negation'].includes(r);
      const sign = weakensPos ? -1 : modeB === 'inverts' && !['polarity', 'duality', 'opposition', 'negation'].includes(r) ? -1 : 1;
      const delta = Number((sign * clamp(bEq * 0.34, 0.04, 0.6)).toFixed(3));
      bEffects.push({
        behaviorWord: b,
        relationshipWord: r,
        aspect: relAspect,
        delta,
        effectMode: modeB,
        rationale: `"${b}" ${modeB} ${r} (${meta.category.replace('_', ' ')}) via ${relAspect}${ctxTag}.`,
      });
    }
  }

  rEffects.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
  bEffects.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));

  const activeRelationships = candidateRels
    .map((word) => {
      const meta = RELATIONSHIPS_META_MAP[word];
      return {
        word,
        category: (meta?.category ?? 'relationship_type') as RelationshipCategory,
        activation: Number((r0[word] ?? 0).toFixed(3)),
        equilibriumWeight: Number((rState[word] ?? 0).toFixed(3)),
        directionality: meta?.directionality ?? 'undirected',
      };
    })
    .sort((a, b) => b.equilibriumWeight - a.equilibriumWeight);

  // 5. Connected aspects summary across both meshes
  const connectedAspectsSummary = ASPECT_ORDER.map((aspect) => {
    const spec = ASPECT_RELATIONSHIP_BEHAVIOR_BRIDGE[aspect];
    const relStrength =
      spec.relationshipTypes.reduce((s, w) => s + (rState[w] ?? 0), 0) /
      Math.max(1, spec.relationshipTypes.length);
    const behStrength =
      spec.behaviorOperators.reduce((s, w) => s + (bState[w] ?? 0), 0) /
      Math.max(1, spec.behaviorOperators.length);
    return {
      aspect,
      relationshipStrength: Number(clamp(relStrength * 1.15 + normAspect[aspect] * 0.55, 0, 1).toFixed(3)),
      behaviorStrength: Number(clamp(behStrength * 1.15 + normAspect[aspect] * 0.55, 0, 1).toFixed(3)),
      coupledRelationships: spec.relationshipTypes.filter((w) => RELATIONSHIPS_META_MAP[w]).slice(0, 4),
      coupledBehaviors: spec.behaviorOperators.filter((w) => behaviorsMesh.wordMap[w]).slice(0, 4),
    };
  });

  // 6. POS interface summary
  const posInterfaceSummary = (['noun', 'verb', 'adjective', 'relator'] as PartOfSpeech[]).map((pos) => {
    const spec = POS_TO_RELATIONSHIP_BEHAVIOR_MAP[pos];
    return {
      pos,
      relationshipTypes: spec.relationshipTypes.filter((w) => RELATIONSHIPS_META_MAP[w]).slice(0, 4),
      behaviorOperators: spec.behaviorOperators.filter((w) => behaviorsMesh.wordMap[w]).slice(0, 4),
      weight: Number(normPos[pos].toFixed(3)),
    };
  });

  // 7. Cross-mesh bridges linking Relationships to all 7 sibling meshes
  const leadRel = activeRelationships[0]?.word ?? 'dependence';
  const leadMeta = RELATIONSHIPS_META_MAP[leadRel];
  const leadBeh = rEffects[0]?.behaviorWord ?? 'cascade';
  const crossMeshBridges: CrossMeshBridge[] = [
    {
      fromMesh: 'relationships',
      fromNode: leadRel,
      toMesh: 'behaviors',
      toNode: leadBeh,
      mechanism: `Bidirectional aspect coupling (${rEffects[0]?.aspect ?? 'causal'}): ${leadRel} ${rEffects[0]?.effectMode ?? 'steers'} ${leadBeh}`,
      weight: Number(clamp(activeRelationships[0]?.equilibriumWeight ?? 0.5, 0.25, 0.98).toFixed(3)),
    },
    {
      fromMesh: 'behaviors',
      fromNode: bEffects[0]?.behaviorWord ?? leadBeh,
      toMesh: 'relationships',
      toNode: bEffects[0]?.relationshipWord ?? leadRel,
      mechanism: `Reverse feedback: ${bEffects[0]?.behaviorWord ?? leadBeh} ${bEffects[0]?.effectMode ?? 'strengthens'} ${bEffects[0]?.relationshipWord ?? leadRel}`,
      weight: Number(clamp(Math.abs(bEffects[0]?.delta ?? 0.35) + 0.3, 0.25, 0.98).toFixed(3)),
    },
  ];

  const siblingMeshes: Array<Exclude<CrossMeshBridge['toMesh'], 'relationships' | 'behaviors'>> = [
    'system',
    'definitional',
    'identity',
    'speech',
    'damp',
    'audio',
  ];
  for (const targetMesh of siblingMeshes) {
    const linked = leadMeta?.crossMeshLinks[targetMesh]?.[0];
    if (!linked) continue;
    crossMeshBridges.push({
      fromMesh: 'relationships',
      fromNode: leadRel,
      toMesh: targetMesh,
      toNode: linked,
      mechanism: `POS/aspect projection (${leadMeta.connectedAspects.slice(0, 2).join(' + ')} → ${targetMesh})`,
      weight: Number(clamp((activeRelationships[0]?.equilibriumWeight ?? 0.45) * 0.85, 0.2, 0.95).toFixed(3)),
    });
  }

  const topR = rEffects[0];
  const topB = bEffects[0];
  const summary =
    topR && topB
      ? `${iterations}-step ${stability} feedback (net Δ ${netShift >= 0 ? '+' : ''}${netShift.toFixed(2)}): ${topR.relationshipWord} ${topR.effectMode} "${topR.behaviorWord}", while "${topB.behaviorWord}" ${topB.effectMode} ${topB.relationshipWord}.`
      : `${iterations}-step ${stability} feedback converged across ${activeRelationships.length} relationship types.`;

  return {
    activeRelationships: activeRelationships.slice(0, 10),
    relationshipsAffectBehavior: rEffects.slice(0, 10),
    behaviorAffectsRelationships: bEffects.slice(0, 10),
    connectedAspectsSummary,
    posInterfaceSummary,
    feedbackLoop: {
      iterations,
      stability,
      netShift,
      summary,
    },
    crossMeshBridges,
  };
}

/**
 * Probes any node in the Relationships mesh, dynamically deriving a live probe
 * string from the focused node and its strongest neighbor when probeInput is empty.
 */
export function probeRelationshipsNode(
  relationshipWord: string,
  probeInput: string,
  relationshipsMesh: RelationalMeshModel,
  behaviorsMesh: RelationalMeshModel,
  targetMesh?: RelationalMeshModel
): RelationshipProbeResult {
  const safeWord = RELATIONSHIPS_META_MAP[relationshipWord]
    ? relationshipWord
    : relationshipsMesh.words[0]?.word ?? 'dependency';
  const meta = RELATIONSHIPS_META_MAP[safeWord];

  const directNeighbors = relationshipsMesh.edges
    .filter((e) => e.source === safeWord && e.target !== safeWord)
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 8)
    .map((e) => ({ word: e.target, weight: Number(e.weight.toFixed(3)), aspect: e.aspect }));

  const trimmed = probeInput.trim();
  const effectiveProbe =
    trimmed.length > 0
      ? trimmed
      : directNeighbors[0]
      ? `${safeWord} ${directNeighbors[0].aspect} ${directNeighbors[0].word}`
      : `${safeWord} ${meta.connectedAspects[0] ?? 'relator'}`;

  // Tokenize effectiveProbe to activate any matching relationship or behavior nodes
  const probeTokens = effectiveProbe
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  const focusRelWords = new Set<string>([safeWord]);
  const activeBehWeights: Record<string, number> = {};
  for (const tok of probeTokens) {
    if (RELATIONSHIPS_META_MAP[tok]) focusRelWords.add(tok);
    if (behaviorsMesh.wordMap[tok]) activeBehWeights[tok] = 0.72;
  }

  // Bias aspects toward the focused node's connectedAspects
  const aspectWeights: Record<AspectType, number> = {
    genus: 0.1,
    actant: 0.1,
    instrument: 0.1,
    modifier: 0.1,
    causal: 0.1,
    relator: 0.1,
  };
  meta.connectedAspects.forEach((asp, idx) => {
    aspectWeights[asp] += idx === 0 ? 0.55 : 0.28;
  });

  const posWeights: Record<PartOfSpeech, number> = {
    noun: 0.2,
    verb: 0.2,
    adjective: 0.2,
    relator: 0.2,
  };
  meta.connectedPos.forEach((p, idx) => {
    posWeights[p] += idx === 0 ? 0.5 : 0.25;
  });

  const coupling = computeBidirectionalRelationshipBehaviorCoupling({
    relationshipsMesh,
    behaviorsMesh,
    targetMesh,
    focusRelationshipWords: Array.from(focusRelWords),
    activeBehaviorWeights: activeBehWeights,
    aspectWeights,
    posWeights,
    activePrimitives: meta.primitives,
    hasAblation: meta.primitives.includes('absence') || probeTokens.includes('without'),
    hasOpposition:
      meta.primitives.includes('duality') ||
      probeTokens.includes('not') ||
      probeTokens.includes('opposite'),
    anchorLabel: safeWord,
  });

  const highlightedRelationshipWords = Array.from(
    new Set([
      safeWord,
      ...directNeighbors.slice(0, 5).map((n) => n.word),
      ...coupling.activeRelationships.slice(0, 6).map((r) => r.word),
    ])
  ).filter((w) => relationshipsMesh.wordMap[w]);

  const highlightedBehaviorWords = Array.from(
    new Set([
      ...meta.affectsBehaviors,
      ...meta.affectedByBehaviors,
      ...coupling.relationshipsAffectBehavior.slice(0, 4).map((e) => e.behaviorWord),
      ...coupling.behaviorAffectsRelationships.slice(0, 4).map((e) => e.behaviorWord),
    ])
  ).filter((w) => behaviorsMesh.wordMap[w]);

  const summary = `"${safeWord}" (${meta.directionality}, ${meta.transitive ? 'transitive' : 'non-transitive'}) connects [${meta.connectedAspects.join(', ')}] and POS [${meta.connectedPos.join(', ')}]. ${coupling.feedbackLoop.summary}`;

  return {
    probeInput: effectiveProbe,
    focusedRelationshipWord: safeWord,
    meta,
    coupling,
    highlightedRelationshipWords,
    highlightedBehaviorWords,
    highlightedAspectChannels: meta.connectedAspects,
    directNeighbors,
    summary,
  };
}
