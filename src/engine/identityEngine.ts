import { ASPECT_ORDER } from '../data/closedLexicon';
import {
  IDENTITY_LEXICON_WORDS,
  IDENTITY_META_MAP,
} from '../data/identityLexicon';
import { RELATIONSHIPS_LEXICON_WORDS } from '../data/relationshipsLexicon';
import { buildRelationalMesh } from './relationalMath';
import { PRIMITIVE_META } from './relationalPrimitives';
import {
  computeBehaviorsAbilityForIdentity,
  getDefaultBehaviorsMesh,
} from './behaviorsEngine';
import {
  AspectType,
  PartOfSpeech,
  RelationalMeshModel,
  RelationalPrimitiveId,
} from '../types/lexicon';
import {
  BehaviorFacilitationResult,
  BehaviorsToIdentityAbilityGrant,
  EnactedPath,
  IdentityBehaviorControlDirective,
  IdentityControlMode,
  IdentityEntityStatus,
  IdentityProbeResult,
  IdentityRealityTruth,
  IdentityRequirementAudit,
  IdentityRequirementId,
  IdentityResolutionResult,
  IdentityToBehaviorsControlPlan,
  QuestionParseResult,
  StructuralInferenceReport,
  SystemEnactmentResult,
} from '../types/system';

let cachedDefaultIdentityMesh: RelationalMeshModel | null = null;

export function getDefaultIdentityMesh(): RelationalMeshModel {
  if (!cachedDefaultIdentityMesh) {
    cachedDefaultIdentityMesh = buildRelationalMesh(IDENTITY_LEXICON_WORDS, {
      maxOrder: 4,
      alpha: 0.65,
      activeAspects: new Set(ASPECT_ORDER),
    });
  }
  return cachedDefaultIdentityMesh;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  const denom = Math.sqrt(magA) * Math.sqrt(magB);
  return denom > 1e-9 ? clamp01(dot / denom) : 0;
}

function findIdentityPath(
  identityMesh: RelationalMeshModel,
  from: string,
  to: string
): { from: string; to: string; nodes: string[]; weight: number } | null {
  if (from === to || !identityMesh.wordMap[from] || !identityMesh.wordMap[to]) return null;
  const dist: Record<string, number> = { [from]: 0 };
  const prev: Record<string, string | null> = { [from]: null };
  const visited = new Set<string>();
  const queue: string[] = [from];

  while (queue.length > 0) {
    queue.sort((a, b) => (dist[a] ?? Infinity) - (dist[b] ?? Infinity));
    const curr = queue.shift()!;
    if (curr === to) break;
    if (visited.has(curr)) continue;
    visited.add(curr);

    const out = identityMesh.edges.filter((e) => e.source === curr);
    for (const edge of out) {
      const stepCost = 1 / Math.max(0.08, edge.normalizedWeight);
      const next = (dist[curr] ?? Infinity) + stepCost;
      if (next < (dist[edge.target] ?? Infinity)) {
        dist[edge.target] = next;
        prev[edge.target] = curr;
        queue.push(edge.target);
      }
    }
  }

  if (dist[to] === undefined || !prev[to]) return null;
  const nodes: string[] = [];
  let cursor: string | null = to;
  while (cursor) {
    nodes.unshift(cursor);
    cursor = prev[cursor] ?? null;
  }
  if (nodes.length < 2) return null;
  return {
    from,
    to,
    nodes,
    weight: Number((1 / Math.max(0.25, dist[to])).toFixed(3)),
  };
}

function getDiagonalPersistence(targetMesh: RelationalMeshModel, word: string): number {
  const idx = targetMesh.words.findIndex((w) => w.word === word);
  if (idx < 0) return 0;
  const diag = targetMesh.exponentialMatrix[idx]?.[idx] ?? 0;
  return clamp01(diag * 6.5);
}

function buildEntityIdentityStatus(
  word: string,
  targetMesh: RelationalMeshModel,
  oppositionsCount: number,
  ablationBroken: boolean
): IdentityEntityStatus | null {
  const wObj = targetMesh.wordMap[word];
  const sig = targetMesh.signatures[word];
  if (!wObj || !sig) return null;

  const diagPersistence = getDiagonalPersistence(targetMesh, word);
  const cycleLen = sig.shortestCycle ? Math.max(2, sig.shortestCycle.length - 1) : null;
  const cycleScore = cycleLen ? clamp01(2.2 / cycleLen) : 0.15;
  const selfPersistence = Number((cycleScore * 0.65 + diagPersistence * 0.35).toFixed(3));

  const separationMargin = Number(sig.overallSeparation.toFixed(3));
  const sepScore = clamp01(sig.overallSeparation * 3.8 + (oppositionsCount > 0 ? 0.18 : 0));

  const presenceScore = sig.primitiveExpansion.primitives.presence.score;
  const depScore = sig.primitiveExpansion.primitives.dependence.score;
  const centralityNorm = clamp01(sig.stationaryCentrality * targetMesh.words.length * 0.45);
  const groundingCentrality = Number(
    (centralityNorm * 0.4 + presenceScore * 0.35 + depScore * 0.25).toFixed(3)
  );

  const causalFlux = clamp01(sig.exponentialOutFlux * 0.85);
  const rawCoherence =
    selfPersistence * 0.24 +
    sepScore * 0.22 +
    groundingCentrality * 0.24 +
    causalFlux * 0.18 +
    (ablationBroken ? 0.02 : 0.12);
  const identityCoherence = Number(
    clamp01(ablationBroken ? Math.min(rawCoherence, 0.58) : rawCoherence).toFixed(3)
  );

  const domPrim: RelationalPrimitiveId = sig.primitiveExpansion.rankedPrimitives[0] ?? 'presence';
  const topRoots = sig.reliantPrimitives.slice(0, 2).map((r) => r.word);
  const loopText =
    sig.shortestCycle && sig.shortestCycle.length >= 2
      ? `returning through ${sig.shortestCycle.join(' → ')}`
      : 'anchored across my neighborhood';

  const subjectiveClaim = ablationBroken
    ? `As "${word}" (${sig.primitiveExpansion.relationalArchetype}), my structure holds roots in ${
        topRoots.length > 0 ? topRoots.map((r) => `"${r}"`).join(' and ') : 'core primitives'
      }, yet I confess fracture without my removed constitutive medium.`
    : `As "${word}" (${sig.primitiveExpansion.relationalArchetype}), I stand grounded in ${
        topRoots.length > 0 ? topRoots.map((r) => `"${r}"`).join(' and ') : 'closed primitives'
      }, ${loopText}, and remain distinct beside "${sig.nearestNeighborOverall}" (d=${sig.overallSeparation.toFixed(
        3
      )}).`;

  return {
    word,
    pos: wObj.pos,
    signatureCode: sig.signatureCode,
    identityCoherence,
    selfPersistence,
    shortestCycleLength: cycleLen,
    separationMargin,
    groundingCentrality,
    dominantPrimitive: domPrim,
    archetype: sig.primitiveExpansion.relationalArchetype,
    subjectiveClaim,
  };
}

export function computeIdentityControlForBehaviors(params: {
  objectiveVerdict: IdentityResolutionResult['objectiveVerdict'];
  overallCoherence: number;
  primaryEntity: string;
  secondaryEntity: string | null;
  requirementsAudit: IdentityRequirementAudit[];
  oppositions: Array<{ word: string; negatedTarget: string; context: string }>;
  ablationImpacts: Array<{ source: string; missing: string; aspect: AspectType }>;
  behaviorsMesh: RelationalMeshModel;
  behaviorsAbilityGrant: BehaviorsToIdentityAbilityGrant;
}): IdentityToBehaviorsControlPlan {
  const {
    objectiveVerdict,
    overallCoherence,
    primaryEntity,
    secondaryEntity,
    requirementsAudit,
    oppositions,
    ablationImpacts,
    behaviorsMesh,
    behaviorsAbilityGrant,
  } = params;

  const rankedReqs = [...requirementsAudit].sort((a, b) => a.score - b.score);
  const weakestReq = rankedReqs[0] ?? requirementsAudit[0];
  const strongestReq = rankedReqs[rankedReqs.length - 1] ?? requirementsAudit[0];
  const abilityByReq = new Map(
    behaviorsAbilityGrant.requirementAbilities.map((ra) => [ra.requirementId, ra])
  );
  const weakAbility = weakestReq ? abilityByReq.get(weakestReq.id) : undefined;

  const hasAblation = ablationImpacts.length > 0;
  const hasPolarity = oppositions.length > 0;
  const reciprocityScore =
    requirementsAudit.find((r) => r.id === 'relational_reciprocity')?.score ?? 0;
  const hasCoArising = Boolean(secondaryEntity && reciprocityScore >= 0.48);

  const controlMode: IdentityControlMode = hasAblation
    ? 'compensatory_recovery'
    : hasPolarity || Boolean(secondaryEntity && !hasCoArising)
    ? 'boundary_enforcement'
    : hasCoArising
    ? 'reciprocity_synchronization'
    : 'homeostatic_maintenance';

  const primaryAnchorReq = hasAblation
    ? requirementsAudit.find((r) => r.id === 'constitutive_efficacy') ?? weakestReq
    : hasPolarity
    ? requirementsAudit.find((r) => r.id === 'boundary_distinction') ?? weakestReq
    : hasCoArising
    ? requirementsAudit.find((r) => r.id === 'relational_reciprocity') ?? weakestReq
    : weakestReq;

  const focusIdentityWord =
    primaryAnchorReq?.identityNode ?? weakestReq?.identityNode ?? 'identity';
  const focusAbility = primaryAnchorReq ? abilityByReq.get(primaryAnchorReq.id) : weakAbility;
  const controlModeLabel = `${focusIdentityWord} → ${
    focusAbility?.enabledByBehaviorWords[0] ?? behaviorsAbilityGrant.dominantEnablingBehavior
  }`;
  const preferredOrderShift = hasAblation
    ? 4
    : hasPolarity
    ? 2
    : weakestReq?.id === 'self_closure' || hasCoArising
    ? 3
    : 2;

  const boostedStoredSignatureIds: string[] = [];
  if (focusAbility?.enablingStoredSignatureId) {
    boostedStoredSignatureIds.push(focusAbility.enablingStoredSignatureId);
  }
  if (weakAbility?.enablingStoredSignatureId) {
    boostedStoredSignatureIds.push(weakAbility.enablingStoredSignatureId);
  }
  if (boostedStoredSignatureIds.length === 0) {
    boostedStoredSignatureIds.push('sig_mechanistic_cascade');
  }

  const inhibitedBehaviorWords: string[] = [];
  const targetAspectBias: Record<AspectType, number> = {
    genus: 0.14,
    actant: 0.14,
    instrument: 0.16,
    modifier: 0.14,
    causal: 0.18,
    relator: 0.14,
  };
  for (const ra of behaviorsAbilityGrant.requirementAbilities) {
    const reqGap =
      1 - (requirementsAudit.find((r) => r.id === ra.requirementId)?.score ?? 0.5);
    const weight = 0.04 + reqGap * 0.14;
    for (const couple of ra.enablingAspectCouples) {
      targetAspectBias[couple.from] = Number(
        (targetAspectBias[couple.from] + weight * 0.5).toFixed(4)
      );
      targetAspectBias[couple.to] = Number(
        (targetAspectBias[couple.to] + weight * 0.5).toFixed(4)
      );
    }
  }
  const biasSum = Object.values(targetAspectBias).reduce((s, v) => s + v, 0) || 1;
  (Object.keys(targetAspectBias) as AspectType[]).forEach((asp) => {
    targetAspectBias[asp] = Number((targetAspectBias[asp] / biasSum).toFixed(4));
  });

  const rawGap = weakestReq ? 1 - weakestReq.score : 0.35;
  const rawGain = clamp01(0.42 + rawGap * 0.42 + (1 - overallCoherence) * 0.22);
  // Behaviors' relational readiness directly scales how strongly Identity can exert control
  const controlGain = Number(
    clamp01(rawGain * (0.45 + 0.55 * behaviorsAbilityGrant.overallAbilityScore)).toFixed(3)
  );

  const directives: IdentityBehaviorControlDirective[] = [];
  const pushDirective = (
    candidateWord: string,
    action: IdentityBehaviorControlDirective['action'],
    gainDelta: number,
    targetRequirementId: IdentityRequirementId,
    targetIdentityNode: string,
    targetAspectPair: { from: AspectType; to: AspectType },
    rationale: string
  ) => {
    const fallbackWord =
      abilityByReq.get(targetRequirementId)?.enabledByBehaviorWords[0] ??
      behaviorsAbilityGrant.dominantEnablingBehavior ??
      behaviorsMesh.words[0]?.word ??
      'signature';
    const resolvedWord = behaviorsMesh.wordMap[candidateWord] ? candidateWord : fallbackWord;
    if (!behaviorsMesh.wordMap[resolvedWord]) return;
    if (directives.some((d) => d.behaviorWord === resolvedWord)) return;
    directives.push({
      behaviorWord: resolvedWord,
      action,
      gainDelta: Number(gainDelta.toFixed(3)),
      targetRequirementId,
      targetIdentityNode,
      targetAspectPair,
      rationale,
    });
  };

  // Derive primary directives directly from Behaviors' requirementAbilities & mesh definitions
  const orderedAbilities = [...behaviorsAbilityGrant.requirementAbilities].sort((a, b) => {
    const scoreA = requirementsAudit.find((r) => r.id === a.requirementId)?.score ?? 0.5;
    const scoreB = requirementsAudit.find((r) => r.id === b.requirementId)?.score ?? 0.5;
    return scoreA - scoreB;
  });

  orderedAbilities.slice(0, 3).forEach((ability, idx) => {
    const req = requirementsAudit.find((r) => r.id === ability.requirementId);
    const behWord = ability.enabledByBehaviorWords[0] ?? behaviorsAbilityGrant.dominantEnablingBehavior;
    const behDef = behaviorsMesh.wordMap[behWord]?.definition ?? '';
    const couple = ability.enablingAspectCouples[0] ?? { from: 'genus' as AspectType, to: 'causal' as AspectType };
    const action: IdentityBehaviorControlDirective['action'] =
      idx === 0 || (req && req.score < 0.6) ? 'amplify' : 'stabilize';
    const delta =
      action === 'amplify' ? clamp01(controlGain * (1.05 - idx * 0.12)) : 0.56;
    const entityNote = ablationImpacts[0]
      ? `${ablationImpacts[0].source} -(${ablationImpacts[0].aspect})-> ${ablationImpacts[0].missing}`
      : oppositions[0]
      ? `${oppositions[0].word} != ${oppositions[0].negatedTarget}`
      : secondaryEntity
      ? `${primaryEntity} <-> ${secondaryEntity}`
      : primaryEntity;

    pushDirective(
      behWord,
      action,
      delta,
      ability.requirementId,
      req?.identityNode ?? focusIdentityWord,
      couple,
      `${req?.label ?? ability.requirementId} (${((req?.score ?? 0.5) * 100).toFixed(0)}%) via "${behWord}"${
        behDef ? ` [${behDef}]` : ''
      } on ${entityNote}.`
    );
  });

  // Derive inhibition candidate from relocated Relationships types / Behaviors Mesh edges opposing the active structural signal
  if (hasAblation) {
    inhibitedBehaviorWords.push('equivalence');
    const eqNode = RELATIONSHIPS_LEXICON_WORDS.find((w) => w.word === 'equivalence');
    pushDirective(
      'equivalence',
      'inhibit',
      -0.48,
      'boundary_distinction',
      'boundary',
      { from: 'modifier', to: 'modifier' },
      `${ablationImpacts[0].source} / ${ablationImpacts[0].missing} (${ablationImpacts[0].aspect}): equivalence (${eqNode?.definition ?? 'relational balance'}) suppressed.`
    );
  } else if (hasPolarity) {
    inhibitedBehaviorWords.push('union');
    const unionNode = RELATIONSHIPS_LEXICON_WORDS.find((w) => w.word === 'union');
    pushDirective(
      'union',
      'inhibit',
      -0.42,
      'boundary_distinction',
      'boundary',
      { from: 'actant', to: 'actant' },
      `${oppositions[0].word} / ${oppositions[0].negatedTarget}: union (${unionNode?.definition ?? 'convergent binding'}) suppressed.`
    );
  } else if (strongestReq) {
    const stabCouple = abilityByReq.get(strongestReq.id)?.enablingAspectCouples[0] ?? {
      from: 'genus' as AspectType,
      to: 'actant' as AspectType,
    };
    const stabWord =
      abilityByReq.get(strongestReq.id)?.enabledByBehaviorWords[1] ??
      abilityByReq.get(strongestReq.id)?.enabledByBehaviorWords[0] ??
      'closure';
    pushDirective(
      stabWord,
      'stabilize',
      0.55,
      strongestReq.id,
      strongestReq.identityNode,
      stabCouple,
      `${strongestReq.label} (${(strongestReq.score * 100).toFixed(0)}%) anchored on "${primaryEntity}".`
    );
  }

  const ampWords = directives.filter((d) => d.action === 'amplify').map((d) => d.behaviorWord);
  const controlSummary = `Identity (${controlModeLabel}, gain ${(controlGain * 100).toFixed(
    0
  )}%) facilitates control over Behaviors by amplifying [${ampWords.join(', ') || 'signature'}]${
    inhibitedBehaviorWords.length > 0 ? ` and inhibiting [${inhibitedBehaviorWords.join(', ')}]` : ''
  } toward k=${preferredOrderShift} (enabled by ${(behaviorsAbilityGrant.overallAbilityScore * 100).toFixed(
    0
  )}% Behaviors ability).`;

  return {
    controlMode,
    controlModeLabel,
    controlGain,
    focusIdentityWord,
    weakestRequirementId: weakestReq?.id ?? 'self_closure',
    weakestRequirementScore: weakestReq?.score ?? overallCoherence,
    directives,
    targetAspectBias,
    preferredOrderShift,
    boostedStoredSignatureIds: Array.from(new Set(boostedStoredSignatureIds)),
    inhibitedBehaviorWords,
    controlSummary,
  };
}

export function resolveIdentityResolution(params: {
  parse: QuestionParseResult;
  targetMesh: RelationalMeshModel;
  identityMesh: RelationalMeshModel;
  behaviorsMesh?: RelationalMeshModel;
  behaviorsAbilityGrant?: BehaviorsToIdentityAbilityGrant;
  enactedPaths: EnactedPath[];
  sharedHubs: Array<{ word: string; pos: PartOfSpeech; combinedWeight: number }>;
  returnCycle: string[];
  oppositions: Array<{ word: string; negatedTarget: string; context: string }>;
  ablatedSet: Set<string>;
  ablationImpacts: Array<{ source: string; missing: string; aspect: AspectType }>;
  structuralInference: StructuralInferenceReport;
  behaviorsFacilitation?: BehaviorFacilitationResult;
}): IdentityResolutionResult {
  const {
    parse,
    targetMesh,
    identityMesh,
    behaviorsMesh,
    behaviorsAbilityGrant: providedAbilityGrant,
    enactedPaths,
    sharedHubs,
    returnCycle,
    oppositions,
    ablatedSet,
    ablationImpacts,
    structuralInference,
    behaviorsFacilitation,
  } = params;

  const activeBehaviorsMesh = behaviorsMesh ?? getDefaultBehaviorsMesh();
  const anchors = parse.anchoredDefinitionalWords.filter((w) => targetMesh.wordMap[w]);
  const behaviorsAbilityGrant =
    providedAbilityGrant ??
    computeBehaviorsAbilityForIdentity({
      anchors,
      targetMesh,
      behaviorsMesh: activeBehaviorsMesh,
      enactedPaths,
      systemAspectBias: parse.aspectWeights,
      ablatedCount: ablatedSet.size,
    });
  const primaryEntity =
    anchors.find((w) => !ablatedSet.has(w)) ??
    anchors[0] ??
    targetMesh.words.find((w) => w.pos !== 'relator')?.word ??
    targetMesh.words[0]?.word ??
    'thing';
  const secondaryEntity =
    anchors.find((w) => w !== primaryEntity && !ablatedSet.has(w)) ??
    anchors.find((w) => w !== primaryEntity) ??
    null;

  const sig0 = targetMesh.signatures[primaryEntity];
  const sig1 = secondaryEntity ? targetMesh.signatures[secondaryEntity] : undefined;

  const primaryStatus = buildEntityIdentityStatus(
    primaryEntity,
    targetMesh,
    oppositions.length,
    ablationImpacts.length > 0
  );
  const secondaryStatus = secondaryEntity
    ? buildEntityIdentityStatus(secondaryEntity, targetMesh, oppositions.length, false)
    : null;
  const entityIdentities: IdentityEntityStatus[] = [
    ...(primaryStatus ? [primaryStatus] : []),
    ...(secondaryStatus ? [secondaryStatus] : []),
  ];

  // --- Objective Audit of the 5 Formal Requirements for Identity ---
  // 1. Self-Closure
  const diagResonance = getDiagonalPersistence(targetMesh, primaryEntity);
  const cycleLen = sig0?.shortestCycle ? Math.max(2, sig0.shortestCycle.length - 1) : null;
  const recPrim = sig0?.primitiveExpansion.primitives.recursion.score ?? 0.35;
  const diagTensorTrace = sig0
    ? ASPECT_ORDER.reduce((s, a) => s + (sig0.aspectToAspectMatrix[a][a] ?? 0), 0) /
      ASPECT_ORDER.length
    : 0;
  const closureScore = Number(
    clamp01(
      (cycleLen ? Math.min(1, 2.3 / cycleLen) : 0.25) * 0.45 +
        diagResonance * 0.25 +
        recPrim * 0.2 +
        clamp01(diagTensorTrace * 3) * 0.1
    ).toFixed(3)
  );
  const closureSatisfied = closureScore >= 0.48 && cycleLen !== null;

  // 2. Boundary & Distinction
  const sepOverall = sig0?.overallSeparation ?? 0;
  const sepFund = sig0?.fundamentalSeparation ?? 0;
  const divPrim = sig0?.primitiveExpansion.primitives.division.score ?? 0.3;
  const dualPrim = sig0?.primitiveExpansion.primitives.duality.score ?? 0.3;
  const twinName = sig0?.nearestNeighborOverall ?? 'other';
  const pairSeparation =
    sig0 && sig1 ? 1 - cosineSimilarity(sig0.overallHarmonics, sig1.overallHarmonics) : sepOverall;
  const boundaryScore = Number(
    clamp01(
      clamp01(sepOverall * 4.2) * 0.42 +
        clamp01(pairSeparation * 2.5) * 0.2 +
        divPrim * 0.16 +
        dualPrim * 0.12 +
        (oppositions.length > 0 ? 0.22 : 0)
    ).toFixed(3)
  );
  const boundarySatisfied = boundaryScore >= 0.42;

  // 3. Foundational Grounding
  const centralityNorm = sig0
    ? clamp01(sig0.stationaryCentrality * targetMesh.words.length * 0.5)
    : 0.4;
  const presPrim = sig0?.primitiveExpansion.primitives.presence.score ?? 0.4;
  const depPrim = sig0?.primitiveExpansion.primitives.dependence.score ?? 0.4;
  const hierPrim = sig0?.primitiveExpansion.primitives.hierarchy.score ?? 0.4;
  const roots = sig0?.reliantPrimitives.slice(0, 3).map((r) => r.word) ?? [];
  const genusCh = sig0?.aspectChannels.find((c) => c.aspect === 'genus');
  const totalChannelOut = sig0
    ? sig0.aspectChannels.reduce((acc, c) => acc + c.exponentialOut + c.fundamentalOut, 0)
    : 0;
  const genusStrength =
    genusCh && totalChannelOut > 0
      ? (genusCh.exponentialOut + genusCh.fundamentalOut) / totalChannelOut
      : 0;
  const groundingScore = Number(
    clamp01(
      centralityNorm * 0.3 +
        presPrim * 0.25 +
        depPrim * 0.2 +
        hierPrim * 0.15 +
        clamp01(genusStrength * 2.5) * 0.1
    ).toFixed(3)
  );
  const groundingSatisfied = groundingScore >= 0.44 && roots.length > 0;

  // 4. Relational Reciprocity
  const recipPrim = sig0?.primitiveExpansion.primitives.reciprocity.score ?? 0.35;
  const unionPrim = sig0?.primitiveExpansion.primitives.union.score ?? 0.35;
  const eqPrim = sig0?.primitiveExpansion.primitives.equivalence.score ?? 0.3;
  const hubWeight = sharedHubs[0]?.combinedWeight ?? 0;
  const harmonicAlign =
    sig0 && sig1 ? cosineSimilarity(sig0.overallHarmonics, sig1.overallHarmonics) : 0.65;
  const reciprocityScore = Number(
    clamp01(
      clamp01(hubWeight * 2.8) * 0.32 +
        recipPrim * 0.25 +
        unionPrim * 0.2 +
        eqPrim * 0.1 +
        harmonicAlign * 0.13
    ).toFixed(3)
  );
  const reciprocitySatisfied = reciprocityScore >= 0.42 && sharedHubs.length > 0;

  // 5. Constitutive Causal Efficacy
  const causePrim = sig0?.primitiveExpansion.primitives.causation.score ?? 0.4;
  const medPrim = sig0?.primitiveExpansion.primitives.mediation.score ?? 0.4;
  const outFluxNorm = sig0 ? clamp01(sig0.exponentialOutFlux * 0.85) : 0.4;
  const topPairStrength = behaviorsFacilitation?.aspectContext.dominantPairs[0]?.strength ?? 0.45;
  const hasAblationBreakdown = ablationImpacts.length > 0;
  const rawEfficacy =
    outFluxNorm * 0.3 +
    causePrim * 0.25 +
    medPrim * 0.2 +
    clamp01(topPairStrength * 1.4) * 0.15 +
    (enactedPaths.length > 0 ? 0.1 : 0);
  const efficacyScore = Number(
    clamp01(hasAblationBreakdown ? Math.min(0.36, rawEfficacy * 0.45) : rawEfficacy).toFixed(3)
  );
  const efficacySatisfied = !hasAblationBreakdown && efficacyScore >= 0.45;

  const requirementsAudit: IdentityRequirementAudit[] = [
    {
      id: 'self_closure',
      label: 'Self-Closure',
      identityNode: 'closure',
      score: closureScore,
      satisfied: closureSatisfied,
      objectiveMetrics: `${
        cycleLen ? `L=${cycleLen} (${(sig0?.shortestCycle ?? returnCycle).join('→')})` : 'no cycle'
      } · E_ii=${diagResonance.toFixed(3)} · Rec ${(recPrim * 100).toFixed(0)}%`,
      relationalTruth: cycleLen
        ? `"${primaryEntity}" returns upon itself in ${cycleLen} directed hops with diagonal persistence ${diagResonance.toFixed(
            3
          )}, proving circular self-consistency.`
        : `"${primaryEntity}" lacks a tight direct cycle and draws stability from surrounding neighborhood flow.`,
      subjectiveVoice: cycleLen
        ? `I return to myself through ${sig0?.shortestCycle?.join(' → ') ?? primaryEntity}, so my identity does not dissolve.`
        : `I hold together through the surrounding paths that bring my meaning back.`,
    },
    {
      id: 'boundary_distinction',
      label: 'Boundary & Distinction',
      identityNode: 'boundary',
      score: boundaryScore,
      satisfied: boundarySatisfied,
      objectiveMetrics: `d_overall=${sepOverall.toFixed(3)} vs "${twinName}" · Δd=${(
        sepOverall - sepFund
      ).toFixed(3)} · Opp=${oppositions.length}`,
      relationalTruth:
        oppositions.length > 0
          ? `Explicit negation ("${oppositions[0].word}" excludes "${oppositions[0].negatedTarget}") plus margin d=${sepOverall.toFixed(
              3
            )} establish an uncrossable structural border.`
          : `Cosine separation d=${sepOverall.toFixed(3)} keeps "${primaryEntity}" distinct from its closest twin "${twinName}" across higher-order harmonics.`,
      subjectiveVoice:
        oppositions.length > 0
          ? `I know my exact boundary because "${oppositions[0].word}" excludes "${oppositions[0].negatedTarget}", and I refuse to blur what structure divides.`
          : `Even beside my nearest twin "${twinName}", my margin d=${sepOverall.toFixed(
              3
            )} preserves who I am.`,
    },
    {
      id: 'foundational_grounding',
      label: 'Foundational Grounding',
      identityNode: 'ground',
      score: groundingScore,
      satisfied: groundingSatisfied,
      objectiveMetrics: `π=${sig0 ? (sig0.stationaryCentrality * 100).toFixed(2) : '0.00'}% · Pres ${(
        presPrim * 100
      ).toFixed(0)}% · Roots: ${roots.slice(0, 3).join(', ') || 'none'}`,
      relationalTruth: `Equilibrium centrality rests "${primaryEntity}" upon foundational reliant roots (${
        roots.slice(0, 3).join(', ') || 'primitive substrate'
      }) with ${sig0?.primitiveExpansion.relationalArchetype ?? 'grounded'} posture.`,
      subjectiveVoice: `I stand anchored upon ${
        roots.length > 0 ? roots.slice(0, 2).map((r) => `"${r}"`).join(' and ') : 'deep primitives'
      }, which carry steady weight beneath my existence.`,
    },
    {
      id: 'relational_reciprocity',
      label: 'Relational Reciprocity',
      identityNode: 'reciprocity',
      score: reciprocityScore,
      satisfied: reciprocitySatisfied,
      objectiveMetrics: `Hubs=${sharedHubs.slice(0, 2).map((h) => h.word).join(',') || 'none'} · Recip ${(
        recipPrim * 100
      ).toFixed(0)}% · Harm ${(harmonicAlign * 100).toFixed(0)}%`,
      relationalTruth:
        sharedHubs.length > 0
          ? `Exponential intersections converge on shared hub${sharedHubs.length > 1 ? 's' : ''} (${sharedHubs
              .slice(0, 2)
              .map((h) => `"${h.word}"`)
              .join(', ')}), proving "${primaryEntity}"${
              secondaryEntity ? ` and "${secondaryEntity}"` : ''
            } belong to one world.`
          : `Harmonic alignment connects "${primaryEntity}" across its wider conceptual field.`,
      subjectiveVoice:
        sharedHubs.length > 0
          ? `${
              secondaryEntity ? `"${primaryEntity}" and "${secondaryEntity}" meet` : `I meet my counterparts`
            } within ${sharedHubs
              .slice(0, 2)
              .map((h) => `"${h.word}"`)
              .join(' and ')} as mutually grounded realities.`
          : `I participate cleanly in reciprocal exchange across my field.`,
    },
    {
      id: 'constitutive_efficacy',
      label: 'Constitutive Causal Efficacy',
      identityNode: 'efficacy',
      score: efficacyScore,
      satisfied: efficacySatisfied,
      objectiveMetrics: `OutFlux=${sig0?.exponentialOutFlux.toFixed(3) ?? '0.000'} · Cause ${(
        causePrim * 100
      ).toFixed(0)}% · Ablated=${ablationImpacts.length}`,
      relationalTruth: hasAblationBreakdown
        ? `Privative test severs ${ablationImpacts[0].aspect} dependency ("${ablationImpacts[0].source}" → "${ablationImpacts[0].missing}"), proving "${ablationImpacts[0].missing}" is constitutively indispensable to "${ablationImpacts[0].source}".`
        : `Outward flux (${sig0?.exponentialOutFlux.toFixed(3) ?? '0.000'}) and ${
            behaviorsFacilitation?.aspectContext.dominantPairs[0]
              ? `${behaviorsFacilitation.aspectContext.dominantPairs[0].fromAspect}→${behaviorsFacilitation.aspectContext.dominantPairs[0].toAspect}`
              : 'causal'
          } transduction convert static structure into active effect.`,
      subjectiveVoice: hasAblationBreakdown
        ? `Without "${ablationImpacts[0].missing}", my ${ablationImpacts[0].aspect} link breaks, so I confess plainly that my power cannot operate.`
        : `Through intact ${
            enactedPaths[0]?.nodes.slice(1, -1).map((m) => `"${m}"`).join(' and ') || 'constitutive means'
          }, I enact real change rather than stand as an empty name.`,
    },
  ];

  const overallCoherence = Number(
    (
      requirementsAudit.reduce((sum, r) => sum + r.score, 0) /
      Math.max(1, requirementsAudit.length)
    ).toFixed(3)
  );

  // Verdict Selection
  let objectiveVerdict: IdentityResolutionResult['objectiveVerdict'] =
    'coherent_self_closed_identity';
  let objectiveVerdictLabel = 'Coherent Self-Closed Identity';

  if (hasAblationBreakdown) {
    objectiveVerdict = 'compromised_privative_identity';
    objectiveVerdictLabel = 'Compromised Privative Efficacy';
  } else if (oppositions.length > 0 || (parse.hasComparison && secondaryEntity)) {
    objectiveVerdict = 'differentiated_polarity_identity';
    objectiveVerdictLabel = 'Differentiated Polarity Identity';
  } else if (secondaryEntity && sharedHubs.length > 0 && reciprocityScore >= 0.5) {
    objectiveVerdict = 'relational_co_arising_identity';
    objectiveVerdictLabel = 'Co-Arising Relational Identity';
  }

  // Relational Truths Establishing Reality
  const relationalTruths: IdentityRealityTruth[] = [];
  if (roots.length > 0) {
    relationalTruths.push({
      truthStatement: `"${primaryEntity}" stands upon ${roots
        .slice(0, 2)
        .map((r) => `"${r}"`)
        .join(' and ')} as foundational roots (${sig0?.primitiveExpansion.relationalArchetype ?? 'archetype'}).`,
      objectiveBasis: `Reliant primitives + equilibrium centrality π=${
        sig0 ? (sig0.stationaryCentrality * 100).toFixed(2) : '0.00'
      }%`,
      architecturalSource: 'Definitional Grounding & Primitives',
      confidence: groundingScore,
      identityWords: ['ground', 'root', 'stand', 'primitive'],
      definitionalAnchors: [primaryEntity, ...roots.slice(0, 2)],
    });
  }

  if (cycleLen && (sig0?.shortestCycle ?? returnCycle).length >= 2) {
    const cyc = sig0?.shortestCycle ?? returnCycle;
    relationalTruths.push({
      truthStatement: `Circular closure holds along ${cyc.join(' → ')}, confirming "${primaryEntity}" returns identically to itself.`,
      objectiveBasis: `Shortest cycle L=${cycleLen}, E_ii=${diagResonance.toFixed(3)}`,
      architecturalSource: 'Topological Closure & Diagonal Resonance',
      confidence: closureScore,
      identityWords: ['closure', 'cycle', 'return', 'persist'],
      definitionalAnchors: cyc.slice(0, 4),
    });
  }

  if (hasAblationBreakdown) {
    const imp = ablationImpacts[0];
    relationalTruths.push({
      truthStatement: `"${imp.source}" depends constitutively on "${imp.missing}" via ${imp.aspect}; removing "${imp.missing}" breaks functional efficacy.`,
      objectiveBasis: `Privative ablation edge ${imp.source} --[${imp.aspect}]--> ${imp.missing}`,
      architecturalSource: 'Privative Ablation Audit',
      confidence: 0.94,
      identityWords: ['ablation', 'absence', 'fracture', 'confess', 'integrity'],
      definitionalAnchors: [imp.source, imp.missing],
    });
  } else if (oppositions.length > 0) {
    const opp = oppositions[0];
    relationalTruths.push({
      truthStatement: `Definitional polarity divides states where "${opp.word}" explicitly negates "${opp.negatedTarget}".`,
      objectiveBasis: `Direct not-opposition inside "${opp.word}" ("${opp.context}")`,
      architecturalSource: 'Polarity & Opposition Boundary',
      confidence: 0.91,
      identityWords: ['boundary', 'polarity', 'opposition', 'exclude'],
      definitionalAnchors: [opp.word, opp.negatedTarget],
    });
  } else if (enactedPaths[0]) {
    const p = enactedPaths[0];
    relationalTruths.push({
      truthStatement: `Steered relational flow connects ${p.nodes.join(' → ')} across [${p.aspects.join(', ')}].`,
      objectiveBasis: `Steered path weight ${p.steeredScore.toFixed(3)} · Dominant pair ${
        behaviorsFacilitation?.aspectContext.dominantPairs[0]
          ? `${behaviorsFacilitation.aspectContext.dominantPairs[0].fromAspect}→${behaviorsFacilitation.aspectContext.dominantPairs[0].toAspect}`
          : p.aspects[0]
      }`,
      architecturalSource: 'Behaviors Transduction & Definitional Pathing',
      confidence: Number(clamp01(p.steeredScore).toFixed(3)),
      identityWords: ['efficacy', 'enact', 'mediate', 'path'],
      definitionalAnchors: p.nodes,
    });
  }

  if (sharedHubs.length > 0) {
    relationalTruths.push({
      truthStatement: `${
        secondaryEntity ? `"${primaryEntity}" and "${secondaryEntity}" converge` : `"${primaryEntity}" converges`
      } within shared hub${sharedHubs.length > 1 ? 's' : ''} ${sharedHubs
        .slice(0, 2)
        .map((h) => `"${h.word}"`)
        .join(' and ')}.`,
      objectiveBasis: `Exponential hub weight=${sharedHubs[0].combinedWeight.toFixed(3)}`,
      architecturalSource: 'Shared Hub Reciprocity',
      confidence: reciprocityScore,
      identityWords: ['reciprocity', 'hub', 'converge', 'we'],
      definitionalAnchors: [
        primaryEntity,
        ...(secondaryEntity ? [secondaryEntity] : []),
        ...sharedHubs.slice(0, 2).map((h) => h.word),
      ],
    });
  }

  // Propagate activations across Identity Mesh via e^(alpha A_identity)
  const seedTriggers = new Map<string, number>();
  for (const req of requirementsAudit) {
    if (identityMesh.wordMap[req.identityNode]) {
      seedTriggers.set(req.identityNode, Math.max(0.45, req.score));
    }
  }
  for (const truth of relationalTruths) {
    for (const w of truth.identityWords) {
      if (identityMesh.wordMap[w]) {
        seedTriggers.set(w, Math.max(seedTriggers.get(w) ?? 0, clamp01(truth.confidence)));
      }
    }
  }
  for (const tok of parse.normalizedTokens) {
    if (identityMesh.wordMap[tok]) {
      seedTriggers.set(tok, Math.max(seedTriggers.get(tok) ?? 0, 0.85));
    }
  }
  if (identityMesh.wordMap[behaviorsAbilityGrant.dominantEnablingBehavior]) {
    seedTriggers.set(
      behaviorsAbilityGrant.dominantEnablingBehavior,
      Math.max(
        seedTriggers.get(behaviorsAbilityGrant.dominantEnablingBehavior) ?? 0,
        clamp01(0.55 + behaviorsAbilityGrant.overallAbilityScore * 0.4)
      )
    );
  }
  if (identityMesh.wordMap['identity']) {
    seedTriggers.set('identity', Math.max(seedTriggers.get('identity') ?? 0, overallCoherence));
  }
  if (identityMesh.wordMap['self']) {
    seedTriggers.set('self', Math.max(seedTriggers.get('self') ?? 0, closureScore));
  }
  if (sharedHubs.length > 0 && secondaryEntity && identityMesh.wordMap['we']) {
    seedTriggers.set('we', Math.max(seedTriggers.get('we') ?? 0, reciprocityScore));
  } else if (identityMesh.wordMap['i']) {
    seedTriggers.set('i', Math.max(seedTriggers.get('i') ?? 0, 0.85));
  }

  const n = identityMesh.words.length;
  const idxMap: Record<string, number> = {};
  identityMesh.words.forEach((w, i) => {
    idxMap[w.word] = i;
  });

  const u0 = new Array(n).fill(0);
  seedTriggers.forEach((val, word) => {
    const i = idxMap[word];
    if (i !== undefined) u0[i] = val;
  });

  const propagated = [...u0];
  for (let i = 0; i < n; i++) {
    if (u0[i] === 0) continue;
    const row = identityMesh.exponentialMatrix[i];
    if (!row) continue;
    for (let j = 0; j < n; j++) {
      propagated[j] += u0[i] * row[j] * 0.72;
    }
  }

  const maxAct = Math.max(1e-6, ...propagated);
  const activatedIdentityNodes = identityMesh.words
    .map((w, i) => {
      const meta = IDENTITY_META_MAP[w.word];
      return {
        word: w.word,
        category: meta?.category ?? 'relational_anchor',
        activation: Number((propagated[i] / maxAct).toFixed(3)),
        role: meta?.role ?? w.definition,
      };
    })
    .sort((a, b) => b.activation - a.activation)
    .slice(0, 12);

  // Trace interconnected paths inside the Identity Mesh from activated anchors to highest-activation identity expressions
  const sortedReqs = [...requirementsAudit].sort((a, b) => b.score - a.score);
  const reqTopNode = sortedReqs[0]?.identityNode ?? 'closure';
  const reqLowNode = sortedReqs[sortedReqs.length - 1]?.identityNode ?? 'efficacy';
  const voiceTargets = activatedIdentityNodes
    .filter(
      (n) =>
        n.word !== reqTopNode &&
        n.word !== reqLowNode &&
        (identityMesh.wordMap[n.word]?.pos === 'verb' || n.category === 'subjective_voice')
    )
    .slice(0, 3)
    .map((n) => n.word);

  const dynamicPairs: Array<[string, string]> = [];
  if (voiceTargets[0]) dynamicPairs.push([reqLowNode, voiceTargets[0]]);
  if (voiceTargets[1]) dynamicPairs.push([reqTopNode, voiceTargets[1]]);
  const thirdSource = activatedIdentityNodes.find(
    (n) => n.word !== reqTopNode && n.word !== reqLowNode && !voiceTargets.includes(n.word)
  )?.word;
  if (thirdSource && (voiceTargets[2] || voiceTargets[0])) {
    dynamicPairs.push([thirdSource, voiceTargets[2] ?? voiceTargets[0]]);
  }

  const interconnectedIdentityPaths = dynamicPairs
    .map(([from, to]) => findIdentityPath(identityMesh, from, to))
    .filter((p): p is { from: string; to: string; nodes: string[]; weight: number } => p !== null);

  // --- Synthesize First-Person Subjective Voice Grounded directly in Identity + Target Mesh ---
  const rootLabel =
    roots.length > 0 ? roots.slice(0, 2).map((r) => `"${r}"`).join(' & ') : 'closed primitives';
  const hubLabel =
    sharedHubs.length > 0
      ? sharedHubs
          .slice(0, 2)
          .map((h) => `"${h.word}"`)
          .join(' & ')
      : twinName;
  const loopLabel =
    sig0?.shortestCycle && sig0.shortestCycle.length >= 2
      ? sig0.shortestCycle.join(' → ')
      : primaryEntity;

  const speakerPronoun =
    secondaryEntity && reciprocityScore >= 0.5 && activatedIdentityNodes.some((n) => n.word === 'we')
      ? 'We'
      : 'I';
  const leadPathStr = interconnectedIdentityPaths[0]?.nodes.join(' → ') ?? activatedIdentityNodes.slice(0, 3).map((n) => n.word).join(' → ');
  const activeVoiceVerb = voiceTargets[0] ?? 'stand';
  const activeVoiceDef = identityMesh.wordMap[activeVoiceVerb]?.definition ?? '';

  const speakerPerspective = `${speakerPronoun} · "${primaryEntity}"${
    secondaryEntity ? ` ↔ "${secondaryEntity}"` : ''
  } (${leadPathStr})`;

  const structuralFact = ablationImpacts[0]
    ? `without "${ablationImpacts[0].missing}" (${ablationImpacts[0].aspect}), "${ablationImpacts[0].source}" loses efficacy (${(efficacyScore * 100).toFixed(0)}%)`
    : oppositions[0]
    ? `"${oppositions[0].word}" excludes "${oppositions[0].negatedTarget}" (margin d=${sepOverall.toFixed(3)} vs "${twinName}")`
    : enactedPaths[0]
    ? `${enactedPaths[0].nodes.join(' → ')} across [${enactedPaths[0].aspects.join(', ')}]`
    : `${loopLabel} alongside "${twinName}" (d=${sepOverall.toFixed(3)})`;

  const firstPersonStatement = `"${primaryEntity}"${
    secondaryEntity ? ` & "${secondaryEntity}"` : ''
  } [${roots.length > 0 ? rootLabel : loopLabel}] -> ${structuralFact} -> ${speakerPronoun} ${activeVoiceVerb}${
    activeVoiceDef ? ` (${activeVoiceDef})` : ''
  } via ${leadPathStr} within ${hubLabel}.`;

  const reqSummary = requirementsAudit
    .map((r) => `${r.identityNode}:${(r.score * 100).toFixed(0)}%`)
    .join(', ');
  const elaboration = `${reqSummary} | coherence ${(overallCoherence * 100).toFixed(
    0
  )}% | Behaviors "${behaviorsAbilityGrant.dominantEnablingBehavior}" ${(
    behaviorsAbilityGrant.overallAbilityScore * 100
  ).toFixed(0)}%${
    behaviorsAbilityGrant.dominantEnablingCouple
      ? ` (${behaviorsAbilityGrant.dominantEnablingCouple.from}→${behaviorsAbilityGrant.dominantEnablingCouple.to})`
      : ''
  }.`;

  const behaviorsControlPlan = computeIdentityControlForBehaviors({
    objectiveVerdict,
    overallCoherence,
    primaryEntity,
    secondaryEntity,
    requirementsAudit,
    oppositions,
    ablationImpacts,
    behaviorsMesh: activeBehaviorsMesh,
    behaviorsAbilityGrant,
  });

  const highlightedIdentityWords = Array.from(
    new Set([
      behaviorsControlPlan.focusIdentityWord,
      ...requirementsAudit.map((r) => r.identityNode),
      ...interconnectedIdentityPaths.flatMap((p) => p.nodes),
      ...activatedIdentityNodes.slice(0, 6).map((a) => a.word),
    ])
  )
    .filter((w) => identityMesh.wordMap[w])
    .slice(0, 14);

  const highlightedDefinitionalWords = Array.from(
    new Set([
      primaryEntity,
      ...(secondaryEntity ? [secondaryEntity] : []),
      ...roots.slice(0, 2),
      ...sharedHubs.slice(0, 2).map((h) => h.word),
      ...(sig0?.nearestNeighborOverall ? [sig0.nearestNeighborOverall] : []),
      ...ablationImpacts.map((imp) => imp.missing),
    ])
  ).filter((w) => targetMesh.wordMap[w]);

  return {
    objectiveVerdict,
    objectiveVerdictLabel,
    overallCoherence,
    primaryEntity,
    secondaryEntity,
    entityIdentities,
    requirementsAudit,
    relationalTruths,
    activatedIdentityNodes,
    interconnectedIdentityPaths,
    subjectiveSpeech: {
      speakerPerspective,
      firstPersonStatement,
      elaboration,
      realityAnchors: highlightedDefinitionalWords,
    },
    behaviorsAbilityGrant,
    behaviorsControlPlan,
    highlightedIdentityWords,
    highlightedDefinitionalWords,
  };
}

/**
 * Interactive Probe for the Identity Mesh tab:
 * Reuses a synchronized System enactment when matching, or audits any single Definitional
 * anchor / custom inquiry through objective requirements into first-person subjective speech.
 */
export function probeIdentityNode(
  identityWord: string,
  targetWordOrQuery: string,
  targetMesh: RelationalMeshModel,
  identityMesh: RelationalMeshModel,
  systemMesh: RelationalMeshModel,
  behaviorsMesh: RelationalMeshModel,
  existingEnactment?: SystemEnactmentResult | null,
  runSystemEnactment?: (
    q: string,
    target: RelationalMeshModel,
    sys: RelationalMeshModel,
    beh: RelationalMeshModel
  ) => SystemEnactmentResult
): IdentityProbeResult {
  const cleaned = targetWordOrQuery.trim();
  const isSingleDefinitionalWord = Boolean(
    cleaned && !/\s/.test(cleaned) && targetMesh.wordMap[cleaned.toLowerCase()]
  );

  let resolution: IdentityResolutionResult | undefined;
  let anchorWord = 'eye';
  let probeInput = cleaned || 'What is eye?';

  if (
    existingEnactment?.identityResolution &&
    (!cleaned ||
      cleaned === existingEnactment.parse.rawQuestion.trim() ||
      (isSingleDefinitionalWord &&
        cleaned.toLowerCase() === existingEnactment.identityResolution.primaryEntity))
  ) {
    resolution = existingEnactment.identityResolution;
    anchorWord = resolution.primaryEntity;
    probeInput = existingEnactment.parse.rawQuestion;
  } else {
    const dynamicDefault =
      existingEnactment?.parse.rawQuestion?.trim() ||
      `What is ${targetMesh.words.find((w) => w.pos !== 'relator')?.word ?? identityWord}?`;
    const queryToRun = isSingleDefinitionalWord
      ? `What is ${cleaned.toLowerCase()}?`
      : cleaned || dynamicDefault;
    probeInput = queryToRun;

    if (runSystemEnactment) {
      const enacted = runSystemEnactment(queryToRun, targetMesh, systemMesh, behaviorsMesh);
      if (enacted.identityResolution) {
        resolution = enacted.identityResolution;
        anchorWord = isSingleDefinitionalWord
          ? cleaned.toLowerCase()
          : enacted.identityResolution.primaryEntity;
      }
    }
  }

  // Fallback synthetic probe if called directly without runSystemEnactment callback
  if (!resolution) {
    const fallbackAnchor = isSingleDefinitionalWord
      ? cleaned.toLowerCase()
      : existingEnactment?.identityResolution?.primaryEntity ??
        targetMesh.words.find((w) => w.pos !== 'relator')?.word ??
        'eye';
    anchorWord = fallbackAnchor;
    const sig = targetMesh.signatures[fallbackAnchor];
    const relTargets = sig?.reliantPrimitives.slice(0, 3) ?? [];
    const syntheticParse: QuestionParseResult = {
      rawQuestion: probeInput,
      normalizedTokens: [fallbackAnchor],
      speechTokens: [],
      clauseStructure: {
        clauses: [probeInput],
        subjects: [fallbackAnchor],
        actions: [],
        objects: [],
        constraints: [],
        isPassive: false,
      },
      linguisticRulesFired: ['Direct Identity Probe'],
      intent: 'essence',
      intentLabel: 'Essence / Identity Audit',
      isNegated: false,
      hasComparison: false,
      hasConditional: false,
      directSystemTriggers: [{ word: 'truth', strength: 0.9, reason: 'Identity probe' }],
      systemActivations: { truth: 0.9, ground: 0.85 },
      enactedPipeline: [{ word: 'verify', behavior: 'verify_truth', activation: 0.9 }],
      aspectWeights: { genus: 0.25, actant: 0.2, instrument: 0.2, modifier: 0.15, causal: 0.15, relator: 0.05 },
      posWeights: { noun: 0.4, verb: 0.25, adjective: 0.2, relator: 0.15 },
      groundings: [],
      anchoredDefinitionalWords: [fallbackAnchor],
      ablatedDefinitionalWords: [],
    };
    const fallbackHubs = relTargets.map((r) => ({
      word: r.word,
      pos: r.pos,
      combinedWeight: Number(r.totalWeight.toFixed(4)),
    }));
    const dummyInference: StructuralInferenceReport = {
      nodeProximity: {
        focalPair: [fallbackAnchor, relTargets[0]?.word ?? fallbackAnchor],
        exponentialProximity: 0.7,
        harmonicSimilarity: 0.7,
        neighborhoodOverlap: 0.5,
        aspectAlignment: 0.6,
        directionalAsymmetry: 0.1,
      },
      subgraphDensity: {
        nodeCount: 6,
        edgeCount: 10,
        localEdgeDensity: 0.33,
        globalBaselineDensity: 0.1,
        clusteringRatio: 3.3,
        meanNodeDegree: 3.3,
        densityRegime: 'Cohesive Local Manifold',
      },
      aspectDimensions: [],
      posCouplings: [],
      dependencyDimensions: [],
      activePrimitives: sig
        ? sig.primitiveExpansion.rankedPrimitives.slice(0, 5).map((id) => ({
            id,
            label: PRIMITIVE_META[id].label,
            score: sig.primitiveExpansion.primitives[id].score,
          }))
        : [],
      exponentialEmergence: [
        { order: 1, interAnchorWeight: 0.5, clusterFlow: 0.5, dominantChannel: 'presence' },
      ],
      peakEmergenceOrder: 2,
      relatedProperties: [],
      propertyProximities: [],
      inverseProximityPatterns: [],
      scopedMechanisms: [],
      exponentialFactors: [],
      scopeDepthSummary: `Anchored on ${fallbackAnchor}`,
      conclusions: [],
      summaryLine: `Anchored on ${fallbackAnchor}`,
    };

    resolution = resolveIdentityResolution({
      parse: syntheticParse,
      targetMesh,
      identityMesh,
      behaviorsMesh,
      enactedPaths: [],
      sharedHubs: fallbackHubs,
      returnCycle: sig?.shortestCycle ?? [],
      oppositions: [],
      ablatedSet: new Set(),
      ablationImpacts: [],
      structuralInference: dummyInference,
    });
  }

  const focusedNode = identityMesh.wordMap[identityWord] ? identityWord : 'identity';
  const focusMeta = IDENTITY_META_MAP[focusedNode];

  const highlightedIdentityWords = Array.from(
    new Set([focusedNode, ...resolution.highlightedIdentityWords])
  )
    .filter((w) => identityMesh.wordMap[w])
    .slice(0, 14);

  const highlightedSystemWords = Array.from(
    new Set([
      ...(focusMeta?.linksToSystem ?? []),
      ...(existingEnactment?.parse.directSystemTriggers.slice(0, 3).map((t) => t.word) ?? ['truth']),
    ])
  ).filter((w) => systemMesh.wordMap[w]);

  const highlightedBehaviorWords = Array.from(
    new Set([
      ...(resolution.behaviorsControlPlan?.directives.map((d) => d.behaviorWord) ?? []),
      ...(resolution.behaviorsAbilityGrant
        ? [resolution.behaviorsAbilityGrant.dominantEnablingBehavior]
        : []),
      ...(focusMeta?.linksToBehaviors ?? []),
      ...(existingEnactment?.behaviorsFacilitation?.activatedBehaviors
        .slice(0, 3)
        .map((b) => b.word) ?? ['closure']),
    ])
  ).filter((w) => behaviorsMesh.wordMap[w]);

  const highlightedSpeechWords = Array.from(
    new Set([
      ...(focusMeta?.linksToSpeech ?? []),
      ...(existingEnactment?.speechRealization?.firedRules.slice(0, 3).map((r) => r.word) ?? [
        'syntax',
      ]),
    ])
  );

  return {
    probeInput,
    focusedIdentityWord: focusedNode,
    anchorWord,
    resolution,
    highlightedIdentityWords,
    highlightedDefinitionalWords: resolution.highlightedDefinitionalWords,
    highlightedSystemWords,
    highlightedBehaviorWords,
    highlightedSpeechWords,
  };
}
