import { ASPECT_ORDER } from '../data/closedLexicon';
import { DAMP_LEXICON_WORDS, DAMP_META_MAP } from '../data/dampLexicon';
import { buildRelationalMesh } from './relationalMath';
import { getDefaultAudioMesh } from './audioEngine';
import { AspectType, RelationalMeshModel } from '../types/lexicon';
import {
  AudioSignalOutput,
  BehaviorFacilitationResult,
  DampComponentNode,
  DampConnectiveEdge,
  DampConnectivePath,
  DampExchangeContext,
  DampLeverageTarget,
  DampPriorReference,
  DampProbeResult,
  DampProfileResult,
  DampReferenceType,
  DampRelevanceAssessment,
  DampRelevanceReason,
  EnactedPath,
  IdentityResolutionResult,
  LiveAwarenessCognitionContext,
  NexusMeshId,
  QuestionParseResult,
  SpeechRealizationResult,
  SpeechTokenTag,
  SystemBehaviorPathing,
  SystemEnactmentResult,
} from '../types/system';

let cachedDefaultDampMesh: RelationalMeshModel | null = null;

export function getDefaultDampMesh(): RelationalMeshModel {
  if (!cachedDefaultDampMesh) {
    cachedDefaultDampMesh = buildRelationalMesh(DAMP_LEXICON_WORDS, {
      maxOrder: 4,
      alpha: 0.65,
      activeAspects: new Set<AspectType>(ASPECT_ORDER),
    });
  }
  return cachedDefaultDampMesh;
}

const ANAPHORA_CUES = new Set([
  'it',
  'its',
  'that',
  'this',
  'they',
  'them',
  'their',
  'those',
  'these',
  'such',
  'same',
  'one',
]);

const CONTINUANCE_CUES = new Set([
  'earlier',
  'previous',
  'prior',
  'before',
  'last',
  'again',
  'further',
  'more',
  'also',
  'too',
  'still',
]);

const CAUSAL_FOLLOWUP_CUES = new Set([
  'why',
  'how',
  'because',
  'therefore',
  'then',
  'so',
  'thus',
]);

const CONTRAST_SHIFT_CUES = new Set([
  'instead',
  'rather',
  'contrast',
  'differ',
  'difference',
  'versus',
  'vs',
  'without',
  'not',
  'but',
  'another',
  'other',
]);

const MESH_ACYCLIC_RANK: Record<NexusMeshId, number> = {
  system: 0,
  behaviors: 1,
  relationships: 1.5,
  definitional: 2,
  identity: 3,
  speech: 4,
  damp: 5,
  audio: 6,
};

const MESH_LABEL: Record<NexusMeshId, string> = {
  system: 'System Nexus',
  behaviors: 'Behaviors Calculus',
  relationships: 'Relationships Topology',
  definitional: 'Definitional Substrate',
  identity: 'Identity Layer',
  speech: 'Speech Realizer',
  damp: 'DAMP Profile',
  audio: 'Audio Output',
};

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function emptyAspectWeights(): Record<AspectType, number> {
  return { genus: 0, actant: 0, instrument: 0, modifier: 0, causal: 0, relator: 0 };
}

export interface PriorReferenceResolution {
  referencesResolved: DampPriorReference[];
  resolvedAnchorsFromPrior: string[];
  resolvedAblatedFromPrior: string[];
  modulatedAspectBias: Record<AspectType, number>;
  continuityBoost: number;
}

/**
 * Inspects current inquiry tokens + direct anchors against accumulated DampExchangeContext
 * to resolve anaphoric cues ("it", "that", "earlier", "why", contrastive shifts, etc.)
 * and carry forward relevant prior anchors & aspect bias cleanly.
 */
export function resolvePriorExchangeReferences(params: {
  rawQuestion: string;
  speechTokens: SpeechTokenTag[];
  directAnchors: string[];
  directAblated: string[];
  targetMesh: RelationalMeshModel;
  priorContext?: DampExchangeContext | null;
}): PriorReferenceResolution {
  const {
    rawQuestion,
    speechTokens,
    directAnchors,
    directAblated,
    targetMesh,
    priorContext,
  } = params;

  const zeroAspect = emptyAspectWeights();
  if (!priorContext || priorContext.turnRecords.length === 0) {
    return {
      referencesResolved: [],
      resolvedAnchorsFromPrior: [],
      resolvedAblatedFromPrior: [],
      modulatedAspectBias: zeroAspect,
      continuityBoost: 0,
    };
  }

  const normTokens = speechTokens.map((t) => t.normal);
  const tokenSet = new Set(normTokens);

  const matchedAnaphora = normTokens.filter((t) => ANAPHORA_CUES.has(t));
  const matchedContinuance = normTokens.filter((t) => CONTINUANCE_CUES.has(t));
  const matchedCausal = normTokens.filter((t) => CAUSAL_FOLLOWUP_CUES.has(t));
  const matchedContrast = normTokens.filter((t) => CONTRAST_SHIFT_CUES.has(t));

  const sharedEntities = directAnchors.filter(
    (a) =>
      priorContext.carriedAnchors.includes(a) ||
      priorContext.carriedIdentityEntity === a ||
      priorContext.carriedHubs.includes(a)
  );

  // Also detect structural adjacency between new direct anchors and carried prior anchors
  const adjacentPriorAnchors: string[] = [];
  if (directAnchors.length > 0) {
    const directSet = new Set(directAnchors);
    for (const edge of targetMesh.edges) {
      if (
        directSet.has(edge.source) &&
        priorContext.carriedAnchors.includes(edge.target) &&
        !adjacentPriorAnchors.includes(edge.target)
      ) {
        adjacentPriorAnchors.push(edge.target);
      } else if (
        directSet.has(edge.target) &&
        priorContext.carriedAnchors.includes(edge.source) &&
        !adjacentPriorAnchors.includes(edge.source)
      ) {
        adjacentPriorAnchors.push(edge.source);
      }
    }
  }

  const referencesResolved: DampPriorReference[] = [];
  const lastRecord = priorContext.turnRecords[priorContext.turnRecords.length - 1];

  // Pick the most relevant prior turn for explicit reference attribution
  const findBestPriorTurn = (cueWords: string[]) => {
    for (let i = priorContext.turnRecords.length - 1; i >= 0; i--) {
      const rec = priorContext.turnRecords[i];
      if (cueWords.some((c) => rec.anchors.includes(c) || rec.identityEntity === c)) {
        return rec;
      }
    }
    return lastRecord;
  };

  if (matchedAnaphora.length > 0) {
    const cue = matchedAnaphora.join(', ');
    referencesResolved.push({
      priorTurnIndex: lastRecord.turnIndex,
      priorQuestion: lastRecord.question,
      referenceType: 'anaphora',
      matchedCue: cue,
      carriedAnchors: lastRecord.anchors.slice(0, 3),
      carriedIdentityEntity: lastRecord.identityEntity,
      carriedStatementSnippet: lastRecord.headline || lastRecord.statement,
      continuityStrength: Number(
        clamp01(0.76 + Math.min(0.18, matchedAnaphora.length * 0.08)).toFixed(3)
      ),
      rationale: `Bound anaphoric cue (${cue}) back to Turn ${
        lastRecord.turnIndex + 1
      } focus "${lastRecord.identityEntity}" (${lastRecord.anchors.join(', ')}).`,
    });
  }

  if (matchedContinuance.length > 0) {
    const cue = matchedContinuance.join(', ');
    const targetRec =
      matchedContinuance.some((c) => c === 'earlier' || c === 'before' || c === 'prior') &&
      priorContext.turnRecords.length >= 2
        ? priorContext.turnRecords[0]
        : lastRecord;
    referencesResolved.push({
      priorTurnIndex: targetRec.turnIndex,
      priorQuestion: targetRec.question,
      referenceType: 'identity_persistence',
      matchedCue: cue,
      carriedAnchors: targetRec.anchors.slice(0, 3),
      carriedIdentityEntity: targetRec.identityEntity,
      carriedStatementSnippet: targetRec.headline || targetRec.statement,
      continuityStrength: 0.82,
      rationale: `Explicit continuance marker (${cue}) recalls Turn ${
        targetRec.turnIndex + 1
      } identity state "${targetRec.identityEntity}" (${(
        targetRec.coherence * 100
      ).toFixed(0)}% coherent).`,
    });
  }

  if (sharedEntities.length > 0 || adjacentPriorAnchors.length > 0) {
    const overlap = Array.from(new Set([...sharedEntities, ...adjacentPriorAnchors]));
    const rec = findBestPriorTurn(overlap);
    referencesResolved.push({
      priorTurnIndex: rec.turnIndex,
      priorQuestion: rec.question,
      referenceType: 'entity_continuity',
      matchedCue: overlap.slice(0, 3).join(', '),
      carriedAnchors: rec.anchors.slice(0, 3),
      carriedIdentityEntity: rec.identityEntity,
      carriedStatementSnippet: rec.headline || rec.statement,
      continuityStrength: Number(
        clamp01(sharedEntities.length > 0 ? 0.88 : 0.72).toFixed(3)
      ),
      rationale:
        sharedEntities.length > 0
          ? `Shared anchor persistence (${sharedEntities.join(
              ', '
            )}) continues identity trajectory from Turn ${rec.turnIndex + 1}.`
          : `New anchor links directly inside Turn ${rec.turnIndex + 1} neighborhood around "${adjacentPriorAnchors[0]}".`,
    });
  }

  if (matchedContrast.length > 0 && (matchedAnaphora.length > 0 || directAnchors.length <= 1)) {
    const cue = matchedContrast.join(', ');
    referencesResolved.push({
      priorTurnIndex: lastRecord.turnIndex,
      priorQuestion: lastRecord.question,
      referenceType: 'contrastive_shift',
      matchedCue: cue,
      carriedAnchors: lastRecord.anchors.slice(0, 3),
      carriedIdentityEntity: lastRecord.identityEntity,
      carriedStatementSnippet: lastRecord.headline || lastRecord.statement,
      continuityStrength: 0.79,
      rationale: `Contrastive operator (${cue}) evaluates boundary shift against Turn ${
        lastRecord.turnIndex + 1
      } anchors (${lastRecord.anchors.join(', ')}).`,
    });
  }

  if (
    matchedCausal.length > 0 &&
    (directAnchors.length <= 1 || matchedAnaphora.length > 0) &&
    !referencesResolved.some((r) => r.referenceType === 'anaphora')
  ) {
    const cue = matchedCausal.join(', ');
    referencesResolved.push({
      priorTurnIndex: lastRecord.turnIndex,
      priorQuestion: lastRecord.question,
      referenceType: 'causal_followup',
      matchedCue: cue,
      carriedAnchors: lastRecord.anchors.slice(0, 3),
      carriedIdentityEntity: lastRecord.identityEntity,
      carriedStatementSnippet: lastRecord.headline || lastRecord.statement,
      continuityStrength: 0.74,
      rationale: `Follow-up causal/mechanism cue (${cue}) inherits unresolved context from Turn ${
        lastRecord.turnIndex + 1
      }.`,
    });
  }

  // Decide which prior anchors should augment current anchors
  const shouldInheritAnchors =
    directAnchors.length === 0 ||
    matchedAnaphora.length > 0 ||
    matchedContinuance.length > 0 ||
    (directAnchors.length === 1 &&
      (matchedContrast.length > 0 || matchedCausal.length > 0));

  const resolvedAnchorsFromPrior: string[] = [];
  if (shouldInheritAnchors) {
    const candidates = [
      priorContext.carriedIdentityEntity,
      ...lastRecord.anchors,
      ...priorContext.carriedAnchors,
    ];
    for (const c of candidates) {
      if (
        c &&
        targetMesh.wordMap[c] &&
        !directAnchors.includes(c) &&
        !resolvedAnchorsFromPrior.includes(c)
      ) {
        resolvedAnchorsFromPrior.push(c);
      }
      if (resolvedAnchorsFromPrior.length >= (directAnchors.length === 0 ? 3 : 2)) break;
    }
  }

  // Inherit privative constraint ("without it" / "without that")
  const resolvedAblatedFromPrior: string[] = [];
  if (
    (tokenSet.has('without') || tokenSet.has('not')) &&
    matchedAnaphora.length > 0 &&
    directAblated.length === 0
  ) {
    for (const ab of priorContext.carriedAblatedWords) {
      if (targetMesh.wordMap[ab]) resolvedAblatedFromPrior.push(ab);
    }
    if (resolvedAblatedFromPrior.length === 0 && lastRecord.anchors.length >= 2) {
      const secondary = lastRecord.anchors.find((a) => a !== lastRecord.identityEntity);
      if (secondary && targetMesh.wordMap[secondary]) {
        resolvedAblatedFromPrior.push(secondary);
      }
    }
  }

  // Modulate aspect bias relative to carried prior aspect distribution & follow-up posture
  const modulatedAspectBias = { ...priorContext.carriedAspectBias };
  if (matchedContrast.length > 0) {
    modulatedAspectBias.modifier = Number(
      clamp01((modulatedAspectBias.modifier ?? 0.16) + 0.14).toFixed(4)
    );
    modulatedAspectBias.relator = Number(
      clamp01((modulatedAspectBias.relator ?? 0.16) + 0.1).toFixed(4)
    );
  }
  if (matchedCausal.length > 0) {
    modulatedAspectBias.causal = Number(
      clamp01((modulatedAspectBias.causal ?? 0.16) + 0.14).toFixed(4)
    );
    modulatedAspectBias.instrument = Number(
      clamp01((modulatedAspectBias.instrument ?? 0.16) + 0.08).toFixed(4)
    );
  }
  const sum = ASPECT_ORDER.reduce((acc, a) => acc + (modulatedAspectBias[a] ?? 0), 0);
  if (sum > 0) {
    ASPECT_ORDER.forEach((a) => {
      modulatedAspectBias[a] = Number(((modulatedAspectBias[a] ?? 0) / sum).toFixed(4));
    });
  }

  const continuityBoost =
    referencesResolved.length > 0
      ? Number(
          Math.max(...referencesResolved.map((r) => r.continuityStrength)).toFixed(3)
        )
      : sharedEntities.length > 0
      ? 0.68
      : 0.25;

  // Deduplicate by referenceType + priorTurnIndex
  const deduped: DampPriorReference[] = [];
  const seenKeys = new Set<string>();
  for (const r of referencesResolved) {
    const k = `${r.priorTurnIndex}:${r.referenceType}`;
    if (!seenKeys.has(k)) {
      seenKeys.add(k);
      deduped.push(r);
    }
  }

  void rawQuestion;
  return {
    referencesResolved: deduped,
    resolvedAnchorsFromPrior,
    resolvedAblatedFromPrior,
    modulatedAspectBias,
    continuityBoost,
  };
}

/**
 * Verifies Kahn topological acyclicity AND strict ascending rank invariants across all DAMP edges.
 */
function verifyDampDag(edges: DampConnectiveEdge[]): {
  dagValidated: boolean;
  dagVerificationNote: string;
} {
  const meshes: NexusMeshId[] = [
    'system',
    'behaviors',
    'relationships',
    'definitional',
    'identity',
    'speech',
    'damp',
    'audio',
  ];
  const inDegree: Record<NexusMeshId, number> = {
    system: 0,
    behaviors: 0,
    relationships: 0,
    definitional: 0,
    identity: 0,
    speech: 0,
    damp: 0,
    audio: 0,
  };
  const adj: Record<NexusMeshId, NexusMeshId[]> = {
    system: [],
    behaviors: [],
    relationships: [],
    definitional: [],
    identity: [],
    speech: [],
    damp: [],
    audio: [],
  };

  let strictRankValid = true;
  for (const edge of edges) {
    if (
      edge.acyclicOrderFrom >= edge.acyclicOrderTo ||
      MESH_ACYCLIC_RANK[edge.fromMesh] >= MESH_ACYCLIC_RANK[edge.toMesh]
    ) {
      strictRankValid = false;
    }
    adj[edge.fromMesh].push(edge.toMesh);
    inDegree[edge.toMesh] += 1;
  }

  const queue: NexusMeshId[] = meshes.filter((m) => inDegree[m] === 0);
  const visited: NexusMeshId[] = [];
  while (queue.length > 0) {
    const curr = queue.shift()!;
    visited.push(curr);
    for (const next of adj[curr]) {
      inDegree[next] -= 1;
      if (inDegree[next] === 0) queue.push(next);
    }
  }

  const dagValidated = strictRankValid && visited.length === meshes.length;
  const dagVerificationNote = dagValidated
    ? `Strict DAG verified (${visited.join(' → ')}): ${edges.length} forward edges, 0 cycles.`
    : `DAG warning: rank ordering or topological check detected back-edge.`;

  return { dagValidated, dagVerificationNote };
}

/**
 * Computes the complete Direct Accyclical Modulate Profile (DAMP) across all 6 mesh components
 * in terms of their relativity to the central Identity layer, plus multi-turn context continuance.
 */
export function computeDampModulateProfile(params: {
  parse: QuestionParseResult;
  targetMesh: RelationalMeshModel;
  sysModel: RelationalMeshModel;
  behaviorsMesh: RelationalMeshModel;
  identityMesh: RelationalMeshModel;
  speechMesh: RelationalMeshModel;
  dampMesh?: RelationalMeshModel;
  audioMesh?: RelationalMeshModel;
  audioOutput?: AudioSignalOutput;
  enactedPaths: EnactedPath[];
  sharedHubs: Array<{ word: string; pos: string; combinedWeight: number }>;
  behaviorsFacilitation: BehaviorFacilitationResult;
  systemBehaviorPathings: SystemBehaviorPathing[];
  identityResolution: IdentityResolutionResult;
  speechRealization?: SpeechRealizationResult;
  headlineOverride?: string;
  priorContext?: DampExchangeContext | null;
  priorReferences?: DampPriorReference[];
  carriedAnchorsUsed?: string[];
  focusedDampOverride?: string;
  liveAwareness?: LiveAwarenessCognitionContext | null;
}): DampProfileResult {
  const {
    parse,
    targetMesh,
    enactedPaths,
    sharedHubs,
    behaviorsFacilitation,
    systemBehaviorPathings,
    identityResolution,
    speechRealization,
    audioOutput,
    headlineOverride,
    priorContext,
    priorReferences = [],
    carriedAnchorsUsed = [],
    focusedDampOverride,
    liveAwareness,
  } = params;

  const dampMesh = params.dampMesh ?? getDefaultDampMesh();
  const audioMesh = params.audioMesh ?? getDefaultAudioMesh();
  const turnIndex = priorContext ? priorContext.turnIndex + 1 : 0;

  // Extract the 5 Identity requirement scores as the invariant relativity coordinate basis
  const reqScore = (id: IdentityResolutionResult['requirementsAudit'][number]['id']) =>
    identityResolution.requirementsAudit.find((r) => r.id === id)?.score ??
    identityResolution.overallCoherence;

  const idClosure = reqScore('self_closure');
  const idBoundary = reqScore('boundary_distinction');
  const idGrounding = reqScore('foundational_grounding');
  const idReciprocity = reqScore('relational_reciprocity');
  const idEfficacy = reqScore('constitutive_efficacy');
  const idCoherence = identityResolution.overallCoherence;

  const priorCoherence = priorContext?.carriedIdentityCoherence ?? idCoherence;
  const coherenceDelta = Number((idCoherence - priorCoherence).toFixed(3));
  const continuityScore = priorContext
    ? priorReferences.length > 0
      ? Number(
          clamp01(
            0.35 * 1 +
              0.65 * Math.max(...priorReferences.map((r) => r.continuityStrength))
          ).toFixed(3)
        )
      : Number(
          clamp01(
            0.32 +
              (identityResolution.primaryEntity === priorContext.carriedIdentityEntity
                ? 0.42
                : 0.1)
          ).toFixed(3)
        )
    : 0;

  // Component focus nodes
  const topPathing = systemBehaviorPathings[0];
  const sysFocus =
    topPathing?.systemNodes[0] ?? parse.directSystemTriggers[0]?.word ?? 'how';
  const behFocus =
    topPathing?.targetBehaviorWord ??
    behaviorsFacilitation.activatedBehaviors[0]?.word ??
    'cascade';
  const defFocus =
    identityResolution.primaryEntity ||
    parse.anchoredDefinitionalWords[0] ||
    'thing';
  const idFocus =
    identityResolution.behaviorsControlPlan?.focusIdentityWord ?? 'identity';
  const speechFocus = speechRealization?.clauseFrame || parse.intent || 'syntax';
  const dampFocus =
    focusedDampOverride && dampMesh.wordMap[focusedDampOverride]
      ? focusedDampOverride
      : priorReferences.some((r) => r.referenceType === 'anaphora')
      ? 'resolve'
      : priorContext
      ? 'continuance'
      : 'relativity';

  // Build component relativities relative to the central Identity layer
  const sysTriggerStrength =
    parse.directSystemTriggers[0]?.strength ?? 0.72;
  const sysCoherence = clamp01(0.55 * idCoherence + 0.45 * sysTriggerStrength);
  const sysBoundary = clamp01(
    parse.isNegated || parse.hasComparison
      ? 0.55 * idBoundary + 0.35
      : 0.7 * idBoundary + 0.2
  );
  const sysGrounding = clamp01(
    0.55 * idGrounding + Math.min(0.4, parse.anchoredDefinitionalWords.length * 0.12)
  );
  const sysEfficacy = clamp01(
    0.5 * idEfficacy + 0.5 * (topPathing?.pathWeight ?? 0.68)
  );
  const sysRelScore = Number(
    (
      0.32 * sysCoherence +
      0.22 * sysBoundary +
      0.24 * sysGrounding +
      0.22 * sysEfficacy
    ).toFixed(3)
  );

  const behAbility = identityResolution.behaviorsAbilityGrant?.overallAbilityScore ?? 0.72;
  const behControlGain = identityResolution.behaviorsControlPlan?.controlGain ?? 0.55;
  const behCoherence = clamp01(0.5 * idCoherence + 0.5 * behAbility);
  const behBoundary = clamp01(0.65 * idBoundary + 0.25 * (1 - Math.abs(behControlGain - 0.5)));
  const behGrounding = clamp01(0.6 * idGrounding + 0.4 * idReciprocity);
  const behEfficacy = clamp01(0.45 * idEfficacy + 0.55 * behAbility);
  const behRelScore = Number(
    (
      0.3 * behCoherence +
      0.2 * behBoundary +
      0.22 * behGrounding +
      0.28 * behEfficacy
    ).toFixed(3)
  );

  const topEnactedScore = enactedPaths[0]?.steeredScore ?? 0.68;
  const defCoherence = clamp01(0.55 * idClosure + 0.45 * topEnactedScore);
  const defBoundary = clamp01(idBoundary);
  const defGrounding = clamp01(0.65 * idGrounding + Math.min(0.3, sharedHubs.length * 0.08));
  const defEfficacy = clamp01(0.5 * idReciprocity + 0.5 * topEnactedScore);
  const defRelScore = Number(
    (
      0.3 * defCoherence +
      0.24 * defBoundary +
      0.28 * defGrounding +
      0.18 * defEfficacy
    ).toFixed(3)
  );

  const idRelScore = Number(idCoherence.toFixed(3));

  const auditFactor = speechRealization
    ? speechRealization.grammarAudit.passed
      ? 0.92
      : 0.62
    : 0.85;
  const hasMediatorSlot = Boolean(
    speechRealization ? speechRealization.slots.mediator : enactedPaths[0]?.nodes.length && enactedPaths[0].nodes.length >= 3
  );
  const spCoherence = clamp01(0.55 * idCoherence + 0.45 * auditFactor);
  const spBoundary = clamp01(0.65 * idBoundary + 0.25 * auditFactor);
  const spGrounding = clamp01(0.6 * idGrounding + (hasMediatorSlot ? 0.28 : 0.16));
  const spEfficacy = clamp01(0.45 * idEfficacy + 0.55 * auditFactor);
  const spRelScore = Number(
    (
      0.32 * spCoherence +
      0.2 * spBoundary +
      0.22 * spGrounding +
      0.26 * spEfficacy
    ).toFixed(3)
  );

  const dampCoherence = clamp01(0.65 * idCoherence + 0.35 * (priorContext ? continuityScore : 0.85));
  const dampBoundary = clamp01(0.75 * idBoundary + 0.2);
  const dampGrounding = clamp01(0.7 * idGrounding + (carriedAnchorsUsed.length > 0 ? 0.25 : 0.18));
  const dampEfficacy = clamp01(0.55 * idEfficacy + 0.45 * (priorContext ? continuityScore : 0.8));
  const dampRelScore = Number(
    (
      0.34 * dampCoherence +
      0.2 * dampBoundary +
      0.24 * dampGrounding +
      0.22 * dampEfficacy
    ).toFixed(3)
  );

  const componentRelativities: DampComponentNode[] = [
    {
      meshId: 'system',
      meshLabel: MESH_LABEL.system,
      focusNode: sysFocus,
      acyclicOrder: MESH_ACYCLIC_RANK.system,
      identityRelativityScore: sysRelScore,
      coherenceAlignment: Number(sysCoherence.toFixed(3)),
      boundaryDelta: Number((sysBoundary - idBoundary).toFixed(3)),
      groundingPull: Number(sysGrounding.toFixed(3)),
      efficacyGain: Number(sysEfficacy.toFixed(3)),
      modulationDelta: Number((coherenceDelta * 0.45 + (priorContext ? continuityScore * 0.12 : 0)).toFixed(3)),
      dominantDampNode: 'system',
      relativitySummary: `Rank 0 origin (${parse.intentLabel}) aligns ${(sysCoherence * 100).toFixed(0)}% with Identity closure and initiates forward DAG pathing.`,
    },
    {
      meshId: 'behaviors',
      meshLabel: MESH_LABEL.behaviors,
      focusNode: behFocus,
      acyclicOrder: MESH_ACYCLIC_RANK.behaviors,
      identityRelativityScore: behRelScore,
      coherenceAlignment: Number(behCoherence.toFixed(3)),
      boundaryDelta: Number((behBoundary - idBoundary).toFixed(3)),
      groundingPull: Number(behGrounding.toFixed(3)),
      efficacyGain: Number(behEfficacy.toFixed(3)),
      modulationDelta: Number((behControlGain * 0.22 + coherenceDelta * 0.3).toFixed(3)),
      dominantDampNode: 'modulate',
      relativitySummary: `Rank 1 operator layer grants ${(behAbility * 100).toFixed(0)}% readiness toward Identity invariants under ${(behControlGain * 100).toFixed(0)}% control gain.`,
    },
    {
      meshId: 'definitional',
      meshLabel: MESH_LABEL.definitional,
      focusNode: defFocus,
      acyclicOrder: MESH_ACYCLIC_RANK.definitional,
      identityRelativityScore: defRelScore,
      coherenceAlignment: Number(defCoherence.toFixed(3)),
      boundaryDelta: Number((defBoundary - idBoundary).toFixed(3)),
      groundingPull: Number(defGrounding.toFixed(3)),
      efficacyGain: Number(defEfficacy.toFixed(3)),
      modulationDelta: Number((carriedAnchorsUsed.length * 0.08 + coherenceDelta * 0.2).toFixed(3)),
      dominantDampNode: 'meaning',
      relativitySummary: `Rank 2 target ground supplies anchor "${defFocus}" and ${sharedHubs.length} shared hubs directly into Identity verification.`,
    },
    {
      meshId: 'identity',
      meshLabel: MESH_LABEL.identity,
      focusNode: idFocus,
      acyclicOrder: MESH_ACYCLIC_RANK.identity,
      identityRelativityScore: idRelScore,
      coherenceAlignment: Number(idCoherence.toFixed(3)),
      boundaryDelta: 0,
      groundingPull: Number(idGrounding.toFixed(3)),
      efficacyGain: Number(idEfficacy.toFixed(3)),
      modulationDelta: coherenceDelta,
      dominantDampNode: 'identity',
      relativitySummary: `Rank 3 invariant relativity anchor (${identityResolution.objectiveVerdictLabel}): ${(idCoherence * 100).toFixed(0)}% coherent reference origin for all components.`,
    },
    {
      meshId: 'speech',
      meshLabel: MESH_LABEL.speech,
      focusNode: speechFocus,
      acyclicOrder: MESH_ACYCLIC_RANK.speech,
      identityRelativityScore: spRelScore,
      coherenceAlignment: Number(spCoherence.toFixed(3)),
      boundaryDelta: Number((spBoundary - idBoundary).toFixed(3)),
      groundingPull: Number(spGrounding.toFixed(3)),
      efficacyGain: Number(spEfficacy.toFixed(3)),
      modulationDelta: Number(
        ((speechRealization?.grammarAudit.passed ?? true) ? 0.14 : -0.1).toFixed(3)
      ),
      dominantDampNode: 'speech',
      relativitySummary: speechRealization
        ? `Rank 4 syntactic output carries "${identityResolution.primaryEntity}" stance via ${speechRealization.clauseFrame} (${speechRealization.grammarAudit.passed ? 'audit pass' : 'review'}).`
        : `Rank 4 syntactic frame prepared around "${identityResolution.primaryEntity}" posture.`,
    },
    {
      meshId: 'damp',
      meshLabel: MESH_LABEL.damp,
      focusNode: dampFocus,
      acyclicOrder: MESH_ACYCLIC_RANK.damp,
      identityRelativityScore: dampRelScore,
      coherenceAlignment: Number(dampCoherence.toFixed(3)),
      boundaryDelta: Number((dampBoundary - idBoundary).toFixed(3)),
      groundingPull: Number(dampGrounding.toFixed(3)),
      efficacyGain: Number(dampEfficacy.toFixed(3)),
      modulationDelta: Number((priorContext ? continuityScore * 0.28 : 0.15).toFixed(3)),
      dominantDampNode: dampFocus,
      relativitySummary: priorContext
        ? `Rank 5 terminal profile preserves ${(continuityScore * 100).toFixed(0)}% thread continuity across ${priorContext.turnRecords.length} prior exchange(s) relative to "${identityResolution.primaryEntity}"${
            liveAwareness
              ? ` (Self-DAMP ${liveAwareness.selfDampModel.dimensionalSpan}D, +${(
                  liveAwareness.selfDampModel.modulationGain * 100
                ).toFixed(0)}% gain)`
              : ''
          }.`
        : `Rank 5 terminal profile initializes exchange context ledger around "${identityResolution.primaryEntity}" without cycles${
            liveAwareness
              ? ` with ${liveAwareness.selfDampModel.dimensionalSpan}D Self-DAMP (${liveAwareness.formedConnections.length} links)`
              : ''
          }.`,
    },
    (() => {
      const audioFocus =
        audioOutput?.focusedAudioWord && audioMesh.wordMap[audioOutput.focusedAudioWord]
          ? audioOutput.focusedAudioWord
          : liveAwareness?.autonomousAudioWord && audioMesh.wordMap[liveAwareness.autonomousAudioWord]
          ? liveAwareness.autonomousAudioWord
          : audioMesh.wordMap['sound']
          ? 'sound'
          : audioMesh.words[0]?.word ?? 'signal';
      const peakAmp = audioOutput
        ? Math.max(0.1, ...audioOutput.points.map((p) => Math.abs(p.amplitude)))
        : 0.64;
      const audCoherence = clamp01(
        0.52 * idCoherence + 0.48 * (audioOutput ? audioOutput.metrics.experientialRetention : 0.72)
      );
      const audBoundary = clamp01(0.65 * idBoundary + 0.25);
      const audGrounding = clamp01(
        0.5 * idGrounding + Math.min(0.45, (audioOutput?.metrics.linearClarityIndex ?? 0.85) * 0.45)
      );
      const audEfficacy = clamp01(
        0.5 * idEfficacy +
          0.5 * (audioOutput ? Math.min(1, audioOutput.metrics.meanSlopeMagnitude * 0.35 + 0.45) : 0.7)
      );
      const audRelScore = Number(
        (0.3 * audCoherence + 0.22 * audBoundary + 0.24 * audGrounding + 0.24 * audEfficacy).toFixed(3)
      );
      return {
        meshId: 'audio' as const,
        meshLabel: MESH_LABEL.audio,
        focusNode: audioFocus,
        acyclicOrder: MESH_ACYCLIC_RANK.audio,
        identityRelativityScore: audRelScore,
        coherenceAlignment: Number(audCoherence.toFixed(3)),
        boundaryDelta: Number((audBoundary - idBoundary).toFixed(3)),
        groundingPull: Number(audGrounding.toFixed(3)),
        efficacyGain: Number(audEfficacy.toFixed(3)),
        modulationDelta: Number((audioOutput ? peakAmp * 0.22 : 0.14).toFixed(3)),
        dominantDampNode: 'signal',
        relativitySummary: `Rank 6 linear audio output projects "${audioFocus}" as piecewise-linear geometry across time & experience relative to "${identityResolution.primaryEntity}".`,
      };
    })(),
  ];

  const compScoreMap: Record<NexusMeshId, number> = {
    system: sysRelScore,
    behaviors: behRelScore,
    relationships: (behRelScore + defRelScore) / 2,
    definitional: defRelScore,
    identity: idRelScore,
    speech: spRelScore,
    damp: dampRelScore,
    audio: componentRelativities.find((c) => c.meshId === 'audio')?.identityRelativityScore ?? dampRelScore,
  };
  const audioFocusNode = componentRelativities.find((c) => c.meshId === 'audio')?.focusNode ?? 'sound';

  // Strictly ascending DAG connective edges (acyclicOrderFrom < acyclicOrderTo)
  const edges: DampConnectiveEdge[] = [
    {
      fromMesh: 'system',
      toMesh: 'behaviors',
      acyclicOrderFrom: 0,
      acyclicOrderTo: 1,
      fromNode: sysFocus,
      toNode: behFocus,
      dampOperatorWord: 'initiate',
      identityRelativityWeight: Number(((compScoreMap.system + compScoreMap.behaviors) / 2).toFixed(3)),
      modulationEffect: 'Delegates intent bias into operational signature gate',
      mechanism: `System[${sysFocus}] → Behaviors[${behFocus}] recruits ${topPathing?.storedSignatureName ?? 'signature calculus'} toward Identity readiness`,
    },
    {
      fromMesh: 'behaviors',
      toMesh: 'definitional',
      acyclicOrderFrom: 1,
      acyclicOrderTo: 2,
      fromNode: behFocus,
      toNode: defFocus,
      dampOperatorWord: 'modulate',
      identityRelativityWeight: Number(((compScoreMap.behaviors + compScoreMap.definitional) / 2).toFixed(3)),
      modulationEffect: 'Modulates aspect traversal relative to identity boundary',
      mechanism: `Behaviors[${behFocus}] modulates target traversal on "${defFocus}" via DAMP aspect gates`,
    },
    {
      fromMesh: 'definitional',
      toMesh: 'identity',
      acyclicOrderFrom: 2,
      acyclicOrderTo: 3,
      fromNode: defFocus,
      toNode: idFocus,
      dampOperatorWord: 'align',
      identityRelativityWeight: Number(((compScoreMap.definitional + compScoreMap.identity) / 2).toFixed(3)),
      modulationEffect: 'Grounds semantic closure & separation onto Identity invariants',
      mechanism: `Definitional[${defFocus}] grounds ${identityResolution.requirementsAudit.filter((r) => r.satisfied).length}/5 invariants in Identity[${idFocus}]`,
    },
    {
      fromMesh: 'identity',
      toMesh: 'speech',
      acyclicOrderFrom: 3,
      acyclicOrderTo: 4,
      fromNode: idFocus,
      toNode: speechFocus,
      dampOperatorWord: 'express',
      identityRelativityWeight: Number(((compScoreMap.identity + compScoreMap.speech) / 2).toFixed(3)),
      modulationEffect: 'Projects first-person identity posture into audited clause form',
      mechanism: `Identity[${idFocus}] (${(idCoherence * 100).toFixed(0)}%) drives Speech[${speechFocus}] realization`,
    },
    {
      fromMesh: 'speech',
      toMesh: 'damp',
      acyclicOrderFrom: 4,
      acyclicOrderTo: 5,
      fromNode: speechFocus,
      toNode: dampFocus,
      dampOperatorWord: 'carry',
      identityRelativityWeight: Number(((compScoreMap.speech + compScoreMap.damp) / 2).toFixed(3)),
      modulationEffect: 'Commits realized phrasing & resolved anchors into forward thread memory',
      mechanism: `Speech[${speechFocus}] emits Turn ${turnIndex + 1} state into DAMP[${dampFocus}] continuance ledger`,
    },
    // Forward Identity-Relative Skip Conduits (strictly rank-ascending, zero cycles)
    {
      fromMesh: 'system',
      toMesh: 'identity',
      acyclicOrderFrom: 0,
      acyclicOrderTo: 3,
      fromNode: sysFocus,
      toNode: idFocus,
      dampOperatorWord: 'relativity',
      identityRelativityWeight: Number(((compScoreMap.system + compScoreMap.identity) / 2).toFixed(3)),
      modulationEffect: 'Benchmarks inquiry posture directly against Identity invariants',
      mechanism: `Direct inquiry-to-identity relativity conduit (${(sysRelScore * 100).toFixed(0)}% alignment)`,
    },
    {
      fromMesh: 'behaviors',
      toMesh: 'identity',
      acyclicOrderFrom: 1,
      acyclicOrderTo: 3,
      fromNode: behFocus,
      toNode: idFocus,
      dampOperatorWord: 'efficacy',
      identityRelativityWeight: Number(((compScoreMap.behaviors + compScoreMap.identity) / 2).toFixed(3)),
      modulationEffect: 'Supplies Behaviors ability readiness to Identity audit',
      mechanism: `Behaviors readiness ${(behAbility * 100).toFixed(0)}% coupled forward into Identity[${idFocus}]`,
    },
    {
      fromMesh: 'definitional',
      toMesh: 'damp',
      acyclicOrderFrom: 2,
      acyclicOrderTo: 5,
      fromNode: defFocus,
      toNode: 'anchor',
      dampOperatorWord: 'anchor',
      identityRelativityWeight: Number(((compScoreMap.definitional + compScoreMap.damp) / 2).toFixed(3)),
      modulationEffect: 'Persists grounded definitional anchors for downstream reference',
      mechanism: `Carries anchors [${parse.anchoredDefinitionalWords.slice(0, 3).join(', ')}] forward into Turn ${turnIndex + 2} context`,
    },
    {
      fromMesh: 'identity',
      toMesh: 'damp',
      acyclicOrderFrom: 3,
      acyclicOrderTo: 5,
      fromNode: idFocus,
      toNode: 'continuance',
      dampOperatorWord: 'preserve',
      identityRelativityWeight: Number(((compScoreMap.identity + compScoreMap.damp) / 2).toFixed(3)),
      modulationEffect: 'Locks primary identity entity & coherence delta across dialogue turns',
      mechanism: `Preserves "${identityResolution.primaryEntity}" (${(idCoherence * 100).toFixed(0)}% coherent) in DAMP thread memory`,
    },
    {
      fromMesh: 'damp',
      toMesh: 'audio',
      acyclicOrderFrom: 5,
      acyclicOrderTo: 6,
      fromNode: dampFocus,
      toNode: audioFocusNode,
      dampOperatorWord: 'project',
      identityRelativityWeight: Number(((compScoreMap.damp + compScoreMap.audio) / 2).toFixed(3)),
      modulationEffect: 'Projects DAMP temporal continuance into purely linear sound-time-experience geometry',
      mechanism: `DAMP[${dampFocus}] emits piecewise-linear time-experience trace into Audio Output[${audioFocusNode}]`,
    },
    {
      fromMesh: 'identity',
      toMesh: 'audio',
      acyclicOrderFrom: 3,
      acyclicOrderTo: 6,
      fromNode: idFocus,
      toNode: audioFocusNode,
      dampOperatorWord: 'experience',
      identityRelativityWeight: Number(((compScoreMap.identity + compScoreMap.audio) / 2).toFixed(3)),
      modulationEffect: 'Binds experiential audio perception envelope relative to Identity invariants',
      mechanism: `Identity[${idFocus}] grounds Audio Output[${audioFocusNode}] experiential integration`,
    },
  ];

  const { dagValidated, dagVerificationNote } = verifyDampDag(edges);

  const spineWeight = Number(
    (
      edges
        .filter((e) => e.acyclicOrderTo - e.acyclicOrderFrom === 1)
        .slice(0, 6)
        .reduce((acc, e) => acc + e.identityRelativityWeight, 0) / 6
    ).toFixed(3)
  );

  const idConduitWeight = Number(
    (
      (compScoreMap.system + compScoreMap.identity + compScoreMap.speech + compScoreMap.damp + compScoreMap.audio) /
      5
    ).toFixed(3)
  );

  const continuanceWeight = Number(
    (
      (compScoreMap.definitional + compScoreMap.identity + compScoreMap.damp) /
      3
    ).toFixed(3)
  );

  const connectivePaths: DampConnectivePath[] = [
    {
      id: 'damp-full-dag-spine',
      label: 'Full 7-Mesh Acyclic Connective Spine',
      meshSequence: ['system', 'behaviors', 'definitional', 'identity', 'speech', 'damp', 'audio'],
      nodes: [sysFocus, behFocus, defFocus, idFocus, speechFocus, dampFocus, audioFocusNode],
      dampNodes: ['initiate', 'modulate', 'align', 'express', 'carry', 'project'],
      totalWeight: spineWeight,
      identityAnchor: identityResolution.primaryEntity,
      pathSummary: `Unidirectional rank-ascending connective flow from System[${sysFocus}] through Identity[${idFocus}] and DAMP[${dampFocus}] to Audio[${audioFocusNode}] (${(spineWeight * 100).toFixed(0)}% identity relativity).`,
    },
    {
      id: 'damp-identity-relativity-axis',
      label: 'Identity-Centered Relativity Conduit',
      meshSequence: ['system', 'identity', 'speech', 'damp'],
      nodes: [sysFocus, idFocus, speechFocus, 'continuance'],
      dampNodes: ['relativity', 'identity', 'express', 'preserve'],
      totalWeight: idConduitWeight,
      identityAnchor: identityResolution.primaryEntity,
      pathSummary: `Measures query posture and speech realization directly relative to "${identityResolution.primaryEntity}" invariants (${(idCoherence * 100).toFixed(0)}% coherent).`,
    },
    {
      id: 'damp-continuance-thread',
      label: 'Exchange Context Continuance Thread',
      meshSequence: ['definitional', 'identity', 'damp'],
      nodes: [defFocus, idFocus, dampFocus],
      dampNodes: [
        priorReferences.length > 0 ? 'resolve' : 'anchor',
        'identity',
        'continuance',
      ],
      totalWeight: continuanceWeight,
      identityAnchor: identityResolution.primaryEntity,
      pathSummary:
        priorReferences.length > 0
          ? `Carries ${priorReferences.length} prior exchange reference(s) onto "${defFocus}" with "${identityResolution.primaryEntity}" continuity (${(continuityScore * 100).toFixed(0)}%).`
          : `Seeds initial anchor memory for "${parse.anchoredDefinitionalWords.slice(0, 3).join(', ')}" around "${identityResolution.primaryEntity}".`,
    },
  ];

  // Propagate activations inside closed DAMP Mesh via e^(alpha A)
  const dampIdxMap: Record<string, number> = {};
  dampMesh.words.forEach((w, idx) => {
    dampIdxMap[w.word] = idx;
  });
  const seedWeights = new Array(dampMesh.words.length).fill(0);
  const addDampSeed = (w: string, weight: number) => {
    const idx = dampIdxMap[w];
    if (idx !== undefined) seedWeights[idx] = Math.max(seedWeights[idx], weight);
  };

  addDampSeed('damp', 0.96);
  addDampSeed('acyclic', 0.9);
  addDampSeed('pathing', 0.88);
  addDampSeed('relativity', 0.94);
  addDampSeed('identity', 0.95);
  addDampSeed('modulate', 0.86);
  addDampSeed('connective', 0.84);
  addDampSeed(dampFocus, 0.98);
  if (priorContext) {
    addDampSeed('continuance', 0.94);
    addDampSeed('context', 0.9);
    addDampSeed('memory', 0.85);
    addDampSeed('prior', 0.82);
  }
  if (priorReferences.length > 0) {
    addDampSeed('reference', 0.92);
    addDampSeed('resolve', 0.9);
    addDampSeed('anaphoric', 0.84);
    addDampSeed('echo', 0.8);
  }
  if (parse.isNegated || parse.hasComparison) {
    addDampSeed('boundary', 0.86);
    addDampSeed('contrast', 0.72);
    addDampSeed('delta', 0.82);
  }
  if (liveAwareness) {
    const modGain = Math.max(0, liveAwareness.selfDampModel.modulationGain);
    addDampSeed('awareness', 0.65 + modGain * 0.75);
    addDampSeed('memory', 0.6 + modGain * 0.75);
    addDampSeed('pulse', 0.55 + modGain * 0.65);
    addDampSeed('bridge', 0.6 + modGain * 0.7);
    addDampSeed(liveAwareness.autonomousDampWord, 0.62 + modGain * 0.7);
    for (const conn of liveAwareness.formedConnections.slice(-6)) {
      if (conn.sourceMesh === 'damp') addDampSeed(conn.sourceWord, 0.72 * conn.resonanceScore);
      if (conn.targetMesh === 'damp') addDampSeed(conn.targetWord, 0.72 * conn.resonanceScore);
    }
  }

  const propagated = [...seedWeights];
  for (let i = 0; i < dampMesh.words.length; i++) {
    if (seedWeights[i] === 0) continue;
    const row = dampMesh.exponentialMatrix[i];
    if (!row) continue;
    for (let j = 0; j < dampMesh.words.length; j++) {
      propagated[j] += seedWeights[i] * row[j] * 0.78;
    }
  }
  const maxProp = Math.max(1e-6, ...propagated);
  const activatedDampNodes = dampMesh.words
    .map((w, idx) => {
      const meta = DAMP_META_MAP[w.word];
      return {
        word: w.word,
        category: meta?.category ?? 'acyclic_conduit',
        activation: Number((propagated[idx] / maxProp).toFixed(3)),
        role: meta?.role ?? w.definition,
        acyclicRank: meta?.acyclicRank ?? 2,
      };
    })
    .filter((item) => item.activation >= 0.25)
    .sort((a, b) => b.activation - a.activation)
    .slice(0, 12);

  // Build modulated aspect weights combining current behavioral steering, DAMP continuity, and Self-DAMP
  const modulatedAspectWeights = { ...parse.aspectWeights };
  const awarenessBlend =
    liveAwareness && liveAwareness.formedConnections.length > 0
      ? Math.min(0.14, 0.04 + liveAwareness.selfDampModel.modulationGain * 0.25)
      : 0;
  if (priorContext || awarenessBlend > 0) {
    let wSum = 0;
    for (const asp of ASPECT_ORDER) {
      let val = priorContext
        ? 0.72 * (parse.aspectWeights[asp] ?? 0) +
          0.28 * (priorContext.carriedAspectBias[asp] ?? 0)
        : (parse.aspectWeights[asp] ?? 0);
      if (awarenessBlend > 0 && liveAwareness) {
        val =
          (1 - awarenessBlend) * val +
          awarenessBlend * (liveAwareness.transformedAspectVector[asp] ?? val);
      }
      modulatedAspectWeights[asp] = val;
      wSum += val;
    }
    if (wSum > 0) {
      for (const asp of ASPECT_ORDER) {
        modulatedAspectWeights[asp] = Number((modulatedAspectWeights[asp] / wSum).toFixed(4));
      }
    }
  }

  // Construct nextExchangeContext for turn t+1
  const mergedAnchors = Array.from(
    new Set([
      ...parse.anchoredDefinitionalWords,
      ...carriedAnchorsUsed,
      ...(priorContext?.carriedAnchors ?? []),
    ])
  )
    .filter((w) => Boolean(targetMesh.wordMap[w]))
    .slice(0, 8);

  const mergedHubs = Array.from(
    new Set([
      ...sharedHubs.slice(0, 4).map((h) => h.word),
      ...(priorContext?.carriedHubs ?? []),
    ])
  ).slice(0, 6);

  const mergedAblated = Array.from(
    new Set([
      ...parse.ablatedDefinitionalWords,
      ...(priorReferences.some((r) => r.referenceType === 'anaphora')
        ? priorContext?.carriedAblatedWords ?? []
        : []),
    ])
  ).slice(0, 4);

  const realizedText = speechRealization?.statement ?? parse.rawQuestion;
  const currentHeadline = headlineOverride || `${identityResolution.primaryEntity}: ${realizedText}`;
  const currentRecord = {
    turnIndex,
    question: parse.rawQuestion,
    anchors: parse.anchoredDefinitionalWords.slice(0, 4),
    ablatedWords: parse.ablatedDefinitionalWords.slice(0, 3),
    identityEntity: identityResolution.primaryEntity,
    coherence: idCoherence,
    headline: currentHeadline,
    statement: realizedText,
    dampFocusWord: dampFocus,
  };

  const turnRecords = [...(priorContext?.turnRecords ?? []), currentRecord].slice(-10);
  const cumulativeContinuityChain = turnRecords.map(
    (rec) =>
      `T${rec.turnIndex + 1}[${rec.identityEntity}·${(rec.coherence * 100).toFixed(0)}%]`
  );

  // Assess when DAMP connective algorithmic profile is deemed relevant to leverage in outputs
  const reasons: DampRelevanceReason[] = [];
  let rawRelScore = 0;

  if (priorReferences.length > 0) {
    reasons.push('prior_reference');
    rawRelScore += 0.48;
  }
  if (priorContext && continuityScore >= 0.45) {
    reasons.push('thread_continuance');
    rawRelScore += 0.24;
  }
  if (priorContext && Math.abs(coherenceDelta) >= 0.04) {
    reasons.push('coherence_shift');
    rawRelScore += 0.22;
  }
  const maxBoundaryDelta = Math.max(
    0,
    ...componentRelativities.map((c) => Math.abs(c.boundaryDelta))
  );
  if (
    parse.ablatedDefinitionalWords.length > 0 ||
    parse.intent === 'contrast' ||
    Math.abs(behControlGain - 0.5) >= 0.14 ||
    (maxBoundaryDelta >= 0.08 && parse.anchoredDefinitionalWords.length >= 2)
  ) {
    reasons.push('boundary_modulation');
    rawRelScore += 0.26;
  }
  const meanCompRelativity =
    componentRelativities.reduce((acc, c) => acc + c.identityRelativityScore, 0) /
    Math.max(1, componentRelativities.length);
  if (
    parse.anchoredDefinitionalWords.length >= 2 &&
    (enactedPaths.length >= 2 || systemBehaviorPathings.length >= 2) &&
    (meanCompRelativity >= 0.51 ||
      parse.ablatedDefinitionalWords.length > 0 ||
      parse.intent === 'contrast')
  ) {
    reasons.push('identity_relativity_bridge');
    rawRelScore += 0.25;
  }

  const relevanceScore = Number(clamp01(rawRelScore).toFixed(3));
  const isRelevant = reasons.length > 0 && relevanceScore >= 0.46;

  const recommendedConnective: DampRelevanceAssessment['recommendedConnective'] =
    priorReferences.some((r) => r.referenceType === 'contrastive_shift') ||
    coherenceDelta <= -0.05 ||
    parse.intent === 'contrast'
      ? 'whereas'
      : parse.ablatedDefinitionalWords.length > 0 ||
        priorReferences.some((r) => r.referenceType === 'causal_followup') ||
        parse.intent === 'causal'
      ? 'because'
      : enactedPaths.length > 0 || parse.intent === 'means'
      ? 'through'
      : 'as';

  const topRelEdge = [...edges].sort(
    (a, b) => b.identityRelativityWeight - a.identityRelativityWeight
  )[0];
  const dominantBridge: DampRelevanceAssessment['dominantBridge'] = {
    fromMesh: topRelEdge?.fromMesh ?? 'definitional',
    toMesh: topRelEdge?.toMesh ?? 'identity',
    fromNode: topRelEdge?.fromNode ?? defFocus,
    toNode: topRelEdge?.toNode ?? idFocus,
    dampOperator: topRelEdge?.dampOperatorWord ?? 'align',
    weight: topRelEdge?.identityRelativityWeight ?? idRelScore,
  };

  const appliedToOutputs: DampLeverageTarget[] = [];
  if (isRelevant) {
    if (
      reasons.some((r) =>
        ['prior_reference', 'thread_continuance', 'boundary_modulation', 'identity_relativity_bridge'].includes(r)
      )
    ) {
      appliedToOutputs.push('inference');
    }
    if (
      reasons.some((r) =>
        ['prior_reference', 'boundary_modulation', 'identity_relativity_bridge'].includes(r)
      )
    ) {
      appliedToOutputs.push('speech');
    }
    if (
      reasons.some((r) =>
        ['prior_reference', 'thread_continuance', 'coherence_shift', 'boundary_modulation'].includes(r)
      )
    ) {
      appliedToOutputs.push('statement');
    }
    appliedToOutputs.push('meaning');
  }

  const reasonLabels: Record<DampRelevanceReason, string> = {
    prior_reference: 'prior-turn reference binding',
    thread_continuance: 'thread continuity',
    coherence_shift: `Δcoherence (${coherenceDelta >= 0 ? '+' : ''}${(coherenceDelta * 100).toFixed(0)}%)`,
    boundary_modulation: 'boundary modulation',
    identity_relativity_bridge: 'cross-mesh Identity relativity bridge',
  };

  const reasonSummary = isRelevant
    ? `Triggered by ${reasons.map((r) => reasonLabels[r]).join(', ')} (${(
        relevanceScore * 100
      ).toFixed(0)}% relevance).`
    : `Standby (${(relevanceScore * 100).toFixed(0)}% relevance): isolated single-turn baseline without prior context cues or cross-mesh boundary tension.`;

  const leveragedDirective = isRelevant
    ? priorContext && priorReferences.length > 0
      ? `Bridges Turn ${priorReferences[0].priorTurnIndex + 1} ("${
          priorReferences[0].carriedIdentityEntity
        }") into "${identityResolution.primaryEntity}" via ${dominantBridge.fromMesh}[${
          dominantBridge.fromNode
        }] —(${dominantBridge.dampOperator})→ ${dominantBridge.toMesh}[${
          dominantBridge.toNode
        }] (${(dominantBridge.weight * 100).toFixed(0)}% id-rel)`
      : `Steers multi-rank ${dominantBridge.fromMesh}[${dominantBridge.fromNode}] —(${
          dominantBridge.dampOperator
        })→ ${dominantBridge.toMesh}[${dominantBridge.toNode}] (${(
          dominantBridge.weight * 100
        ).toFixed(0)}% id-rel) relative to "${identityResolution.primaryEntity}"`
    : 'No cross-turn continuance or boundary modulation required for this standalone query.';

  const relevance: DampRelevanceAssessment = {
    isRelevant,
    relevanceScore,
    reasons,
    coherenceDeltaVsPrior: coherenceDelta,
    recommendedConnective,
    dominantBridge,
    appliedToOutputs,
    leveragedDirective,
    reasonSummary,
  };

  const nextExchangeContext: DampExchangeContext = {
    turnIndex,
    priorQuestions: turnRecords.map((r) => r.question),
    carriedAnchors: mergedAnchors,
    carriedAblatedWords: mergedAblated,
    carriedHubs: mergedHubs,
    carriedIdentityEntity: identityResolution.primaryEntity,
    carriedIdentityCoherence: idCoherence,
    carriedVerdictLabel: identityResolution.objectiveVerdictLabel,
    carriedAspectBias: modulatedAspectWeights,
    carriedDampFocusWords: Array.from(
      new Set([dampFocus, ...(priorContext?.carriedDampFocusWords ?? [])])
    ).slice(0, 6),
    carriedConclusions: [
      realizedText,
      ...(priorContext?.carriedConclusions ?? []),
    ].slice(0, 4),
    lastHeadline: currentHeadline,
    lastStatement: realizedText,
    cumulativeContinuityChain,
    turnRecords,
  };

  const continuitySummary = priorContext
    ? priorReferences.length > 0
      ? `Resolved ${priorReferences.length} prior-turn reference(s) (${priorReferences
          .map((r) => r.referenceType)
          .join(', ')}) linking back to "${priorContext.carriedIdentityEntity}" while keeping the 6-mesh DAG strictly acyclic.`
      : `Maintains thread context across ${turnRecords.length} turns (Δcoherence ${
          coherenceDelta >= 0 ? '+' : ''
        }${(coherenceDelta * 100).toFixed(0)}%) centered on Identity "${identityResolution.primaryEntity}".`
    : `Turn 1 baseline established: anchors [${mergedAnchors.join(
        ', '
      )}] registered under Identity "${identityResolution.primaryEntity}" (${(
        idCoherence * 100
      ).toFixed(0)}% coherent) for subsequent exchange continuance.`;

  const highlightedDampWords = Array.from(
    new Set([
      dampFocus,
      'damp',
      'identity',
      'relativity',
      'pathing',
      'acyclic',
      ...(priorContext ? ['continuance', 'context', 'memory'] : []),
      ...(priorReferences.length > 0 ? ['reference', 'resolve'] : []),
      ...activatedDampNodes.slice(0, 6).map((n) => n.word),
    ])
  ).filter((w) => Boolean(dampMesh.wordMap[w]));

  return {
    turnIndex,
    focusedDampWord: dampFocus,
    dagValidated,
    dagVerificationNote,
    relevance,
    componentRelativities,
    connectivePaths,
    edges,
    activatedDampNodes,
    contextContinuance: {
      continuityScore,
      carriedTurnCount: priorContext ? priorContext.turnRecords.length : 0,
      referencesResolved: priorReferences,
      modulatedAspectWeights,
      continuitySummary,
      cumulativeThread: cumulativeContinuityChain,
    },
    highlightedDampWords,
    nextExchangeContext,
  };
}

export function extractDampContextFromEnactment(
  enactment: SystemEnactmentResult,
  prevContext: DampExchangeContext | null = null
): DampExchangeContext | null {
  return enactment.dampProfile?.nextExchangeContext ?? prevContext;
}

export function probeDampNode(
  focusedDampWord: string,
  probeInput: string,
  targetMesh: RelationalMeshModel,
  dampMesh: RelationalMeshModel,
  sysModel: RelationalMeshModel,
  behaviorsMesh: RelationalMeshModel,
  identityMesh: RelationalMeshModel,
  speechMesh: RelationalMeshModel,
  enactFn: (
    question: string,
    target: RelationalMeshModel,
    sys: RelationalMeshModel,
    beh: RelationalMeshModel,
    priorContext?: DampExchangeContext | null
  ) => SystemEnactmentResult,
  activeExchangeContext?: DampExchangeContext | null
): DampProbeResult {
  const dampNeighbor = dampMesh.edges
    .filter((e) => e.source === focusedDampWord && e.target !== focusedDampWord)
    .sort((a, b) => b.normalizedWeight - a.normalizedWeight)[0]?.target;
  const effectiveInput =
    probeInput.trim() ||
    activeExchangeContext?.priorQuestions[activeExchangeContext.priorQuestions.length - 1] ||
    (dampNeighbor
      ? `How does ${focusedDampWord} relate to ${dampNeighbor}?`
      : `What is ${focusedDampWord}?`);

  const enactment = enactFn(
    effectiveInput,
    targetMesh,
    sysModel,
    behaviorsMesh,
    activeExchangeContext ?? null
  );

  // If the user explicitly clicked a DAMP node in the Mesh view, ensure profile focuses it
  const profile: DampProfileResult =
    enactment.dampProfile ??
    computeDampModulateProfile({
      parse: enactment.parse,
      targetMesh,
      sysModel,
      behaviorsMesh,
      identityMesh,
      speechMesh,
      dampMesh,
      enactedPaths: enactment.enactedPaths,
      sharedHubs: enactment.sharedHubs,
      behaviorsFacilitation: enactment.behaviorsFacilitation!,
      systemBehaviorPathings: enactment.systemBehaviorPathings ?? [],
      identityResolution: enactment.identityResolution!,
      speechRealization: enactment.speechRealization!,
      priorContext: activeExchangeContext,
      focusedDampOverride: focusedDampWord,
    });

  const highlightedDampWords = Array.from(
    new Set([focusedDampWord, ...profile.highlightedDampWords])
  ).filter((w) => Boolean(dampMesh.wordMap[w]));

  const hSet = new Set(highlightedDampWords);
  const highlightedEdges = dampMesh.edges
    .filter((e) => hSet.has(e.source) && hSet.has(e.target))
    .slice(0, 26)
    .map((e) => `${e.source}->${e.target}`);

  return {
    probeInput: effectiveInput,
    focusedDampWord,
    profile: {
      ...profile,
      focusedDampWord: dampMesh.wordMap[focusedDampWord]
        ? focusedDampWord
        : profile.focusedDampWord,
    },
    enactment,
    highlightedDampWords,
    highlightedEdges,
  };
}
