import { ASPECT_ORDER, POS_ORDER } from '../data/closedLexicon';
import {
  BASE_STORED_SIGNATURES,
  BEHAVIORS_LEXICON,
  BEHAVIORS_LEXICON_WORDS,
  BEHAVIORS_META_MAP,
} from '../data/behaviorsLexicon';
import { buildRelationalMesh } from './relationalMath';
import { PRIMITIVE_META } from './relationalPrimitives';
import {
  AspectType,
  PartOfSpeech,
  RelationalMeshModel,
  RelationalPrimitiveId,
  WordSignature,
} from '../types/lexicon';
import {
  AspectPairSignature,
  BehaviorFacilitationResult,
  BehaviorIdentityAbility,
  BehaviorNodeMeta,
  BehaviorProbeResult,
  BehaviorsToIdentityAbilityGrant,
  EnactedPath,
  IdentityRequirementId,
  IdentityResolutionResult,
  IdentityToBehaviorsControlPlan,
  LiveAwarenessCognitionContext,
  QuestionParseResult,
  RelativeDefinitionalMatch,
  StoredOperationSignature,
  StructuralInferenceReport,
} from '../types/system';

let cachedDefaultBehaviorsMesh: RelationalMeshModel | null = null;

export function getDefaultBehaviorsMesh(): RelationalMeshModel {
  if (!cachedDefaultBehaviorsMesh) {
    cachedDefaultBehaviorsMesh = buildRelationalMesh(BEHAVIORS_LEXICON_WORDS, {
      maxOrder: 4,
      alpha: 0.65,
      activeAspects: new Set(ASPECT_ORDER),
    });
  }
  return cachedDefaultBehaviorsMesh;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

const ASPECT_PAIR_CONTEXT_LABELS: Record<string, string> = {
  'genus->genus': 'Taxonomic Essence Inheritance (kind grounds kind)',
  'genus->actant': 'Categorical Agent Grounding (kind defines bearer)',
  'genus->instrument': 'Structural Medium Grounding (kind supplies mechanism)',
  'genus->modifier': 'Inherent Quality Grounding (kind carries attribute)',
  'genus->causal': 'Taxonomic-to-Generative Drive (kind induces process)',
  'genus->relator': 'Essential Boundary Framing (kind fixes relation)',
  'actant->genus': 'Bearer-to-Substance Identity (agent resolves to kind)',
  'actant->actant': 'Mutual Agent-Patient Coupling (entity interacts with entity)',
  'actant->instrument': 'Agentive Means Recruitment (bearer engages instrument)',
  'actant->modifier': 'Entity-to-Attribute Expression (bearer exhibits state)',
  'actant->causal': 'Agentive Action Trigger (bearer initiates process)',
  'actant->relator': 'Situated Actor Framing (bearer anchors boundary)',
  'instrument->genus': 'Mechanism-to-Substrate Dependency (means relies on substance)',
  'instrument->actant': 'Instrumental Action Upon Target (means affects bearer)',
  'instrument->instrument': 'Chained Mechanism Relay (means reinforces means)',
  'instrument->modifier': 'Mechanistic-to-Property Manifestation (means yields observable trait)',
  'instrument->causal': 'Instrumental Mechanism Cascade (means drives causal effect)',
  'instrument->relator': 'Mediated Constraint Routing (means bridges frame)',
  'modifier->genus': 'Attribute-to-Class Convergence (quality classifies substance)',
  'modifier->actant': 'Property-to-Bearer Coupling (quality characterizes actor)',
  'modifier->instrument': 'Intensive State Enabling Means (property enables mechanism)',
  'modifier->modifier': 'Cross-Property Polarity Resonance (traits align or contrast)',
  'modifier->causal': 'Intensive Property Activation (attribute triggers behavior)',
  'modifier->relator': 'Qualitative Threshold Framing (trait marks boundary)',
  'causal->genus': 'Generative Origin Resolution (process forms or alters kind)',
  'causal->actant': 'Generative-to-Patient Coupling (cause acts upon entity)',
  'causal->instrument': 'Process-to-Mechanism Feedback (effect recruits means)',
  'causal->modifier': 'Causal-to-State Expression (process manifests as quality)',
  'causal->causal': 'Multi-Hop Causal Cascade (process chains to effect)',
  'causal->relator': 'Causal Boundary Transition (process shifts frame)',
  'relator->genus': 'Frame-Gated Taxonomic Scope (condition bounds kind)',
  'relator->actant': 'Relational Positioning (frame locates bearer)',
  'relator->instrument': 'Conditional Medium Gate (frame enables/blocks means)',
  'relator->modifier': 'Contextual Polarity Constraint (frame qualifies state)',
  'relator->causal': 'Boundary-Gated Causation (condition triggers or aborts effect)',
  'relator->relator': 'Structural Frame Closure (relation nests relation)',
};

export function describeAspectPairContext(from: AspectType, to: AspectType): string {
  return (
    ASPECT_PAIR_CONTEXT_LABELS[`${from}->${to}`] ??
    `${from}-to-${to} aspect transduction`
  );
}

/**
 * Derives the canonical (fromAspect -> toAspect) relational pairs targeted by a Behaviors node.
 */
export function deriveBehaviorTargetAspectPairs(
  meta: BehaviorNodeMeta
): Array<{ from: AspectType; to: AspectType }> {
  const aspects = meta.signatureFocus.aspects;
  const pairs: Array<{ from: AspectType; to: AspectType }> = [];

  if (aspects.length >= 2) {
    pairs.push({ from: aspects[0], to: aspects[1] });
    pairs.push({ from: aspects[1], to: aspects[0] });
    if (aspects[2]) {
      pairs.push({ from: aspects[0], to: aspects[2] });
      pairs.push({ from: aspects[1], to: aspects[2] });
    }
  } else if (aspects.length === 1) {
    const primary = aspects[0];
    switch (meta.signatureFocus.polarity) {
      case 'bridging':
        pairs.push({ from: primary, to: primary === 'causal' ? 'instrument' : 'causal' });
        pairs.push({ from: primary === 'instrument' ? 'causal' : 'instrument', to: primary });
        break;
      case 'differentiating':
        pairs.push({ from: primary, to: 'modifier' });
        pairs.push({ from: 'modifier', to: primary });
        break;
      case 'privative':
        pairs.push({ from: 'relator', to: primary === 'relator' ? 'causal' : primary });
        pairs.push({ from: primary, to: 'relator' });
        break;
      case 'cyclic':
        pairs.push({ from: primary, to: primary });
        pairs.push({ from: primary, to: 'genus' });
        break;
      default:
        pairs.push({ from: primary, to: primary });
        pairs.push({ from: primary, to: primary === 'genus' ? 'modifier' : 'genus' });
        break;
    }
  }

  return pairs;
}

/**
 * Computes normalized 6x6 aspect-to-aspect transition weights for a single WordSignature.
 */
function getNormalizedAspectMatrix(
  sig: WordSignature
): Record<AspectType, Record<AspectType, number>> {
  let total = 0;
  for (const a1 of ASPECT_ORDER) {
    for (const a2 of ASPECT_ORDER) {
      total += sig.aspectToAspectMatrix[a1]?.[a2] ?? 0;
    }
  }
  const denom = Math.max(1e-6, total);
  const norm = {} as Record<AspectType, Record<AspectType, number>>;
  for (const a1 of ASPECT_ORDER) {
    norm[a1] = {} as Record<AspectType, number>;
    for (const a2 of ASPECT_ORDER) {
      norm[a1][a2] = (sig.aspectToAspectMatrix[a1]?.[a2] ?? 0) / denom;
    }
  }
  return norm;
}

export function getTopAspectPairsForSignature(
  sig: WordSignature,
  limit = 4
): Array<{ from: AspectType; to: AspectType; weight: number; normalizedShare: number }> {
  const norm = getNormalizedAspectMatrix(sig);
  const list: Array<{ from: AspectType; to: AspectType; weight: number; normalizedShare: number }> = [];
  for (const from of ASPECT_ORDER) {
    for (const to of ASPECT_ORDER) {
      const raw = sig.aspectToAspectMatrix[from]?.[to] ?? 0;
      if (raw > 1e-5) {
        list.push({
          from,
          to,
          weight: Number(raw.toFixed(4)),
          normalizedShare: Number(norm[from][to].toFixed(4)),
        });
      }
    }
  }
  list.sort((a, b) => b.weight - a.weight);
  return list.slice(0, limit);
}

export function scoreDefinitionalWordForBehavior(
  sig: WordSignature,
  meta: BehaviorNodeMeta
): {
  score: number;
  matchedAspect: AspectType;
  matchedAspectPair: { from: AspectType; to: AspectType };
  matchedPrimitive: RelationalPrimitiveId;
  rationale: string;
} {
  const aspects = meta.signatureFocus.aspects;
  const prims = meta.signatureFocus.primitives;
  const normMatrix = getNormalizedAspectMatrix(sig);

  // 1. Single-aspect out-channel strength
  let bestAspect: AspectType = aspects[0] ?? 'genus';
  let bestAspScore = -1;
  let aspTotal = 0;
  for (const asp of aspects) {
    const outVal = sig.fundamentalAspectOut[asp] ?? 0;
    const tensorSum = ASPECT_ORDER.reduce(
      (sum, tgt) => sum + (normMatrix[asp]?.[tgt] ?? 0),
      0
    );
    const val = 0.55 * outVal + 0.45 * Math.min(1, tensorSum * 2.2);
    aspTotal += val;
    if (val > bestAspScore) {
      bestAspScore = val;
      bestAspect = asp;
    }
  }
  const aspScore = aspects.length > 0 ? clamp01(aspTotal / aspects.length) : 0.25;

  // 2. Direct 6x6 Aspect-to-Aspect Relational Signature alignment
  const targetPairs = deriveBehaviorTargetAspectPairs(meta);
  let bestPair = targetPairs[0] ?? { from: bestAspect, to: bestAspect };
  let bestPairVal = -1;
  let pairSum = 0;
  for (const pair of targetPairs) {
    const pVal = normMatrix[pair.from]?.[pair.to] ?? 0;
    pairSum += pVal;
    if (pVal > bestPairVal) {
      bestPairVal = pVal;
      bestPair = pair;
    }
  }
  const pairScore =
    targetPairs.length > 0
      ? clamp01((pairSum / targetPairs.length) * 6.5)
      : 0.25;

  // 3. Primitive archetype activation
  let bestPrim: RelationalPrimitiveId = prims[0] ?? 'presence';
  let bestPrimScore = -1;
  let primTotal = 0;
  for (const p of prims) {
    const pScore = sig.primitiveExpansion.primitives[p]?.score ?? 0;
    primTotal += pScore;
    if (pScore > bestPrimScore) {
      bestPrimScore = pScore;
      bestPrim = p;
    }
  }
  const primScore = prims.length > 0 ? clamp01(primTotal / prims.length) : 0.3;

  // 4. Polarity & topological signature fit
  let postureBonus = 0;
  const cycleBonus =
    sig.shortestCycle.length >= 2 ? 1 / Math.max(2, sig.shortestCycle.length - 1) : 0;
  switch (meta.signatureFocus.polarity) {
    case 'unifying':
      postureBonus =
        0.5 * (sig.primitiveExpansion.primitives.union?.score ?? 0) +
        0.5 * Math.min(1, sig.stationaryCentrality * 60);
      break;
    case 'bridging':
      postureBonus =
        0.55 * (sig.primitiveExpansion.primitives.mediation?.score ?? 0) +
        0.45 * Math.min(1, sig.exponentialOutFlux * 1.1);
      break;
    case 'differentiating':
      postureBonus =
        0.55 * (sig.primitiveExpansion.primitives.duality?.score ?? 0) +
        0.45 * Math.min(1, sig.overallSeparation * 2.5);
      break;
    case 'cyclic':
      postureBonus =
        0.6 * cycleBonus +
        0.4 * (sig.primitiveExpansion.primitives.recursion?.score ?? 0);
      break;
    case 'privative':
      postureBonus =
        0.65 * (sig.primitiveExpansion.primitives.absence?.score ?? 0) +
        0.35 * (sig.primitiveExpansion.primitives.duality?.score ?? 0);
      break;
  }

  const score = clamp01(
    0.26 * aspScore + 0.34 * pairScore + 0.24 * primScore + 0.16 * postureBonus
  );

  const primLabel = PRIMITIVE_META[bestPrim]?.label.toLowerCase() ?? bestPrim;
  const pairSharePct = ((normMatrix[bestPair.from]?.[bestPair.to] ?? 0) * 100).toFixed(1);
  const rationale = `${bestPair.from}→${bestPair.to} aspect coupling (${pairSharePct}% share) + ${primLabel} (${(
    bestPrimScore * 100
  ).toFixed(0)}%)`;

  return {
    score: Number(score.toFixed(4)),
    matchedAspect: bestAspect,
    matchedAspectPair: bestPair,
    matchedPrimitive: bestPrim,
    rationale,
  };
}

/**
 * Finds the Behaviors node whose aspect-to-aspect focus best governs a given (from -> to) aspect transition.
 */
function findGoverningBehaviorForAspectPair(
  from: AspectType,
  to: AspectType,
  behaviorsMesh: RelationalMeshModel
): string {
  let bestWord = 'aspect';
  let bestScore = -1;

  for (const bNode of BEHAVIORS_LEXICON) {
    if (bNode.category === 'relational_anchor') continue;
    const pairs = deriveBehaviorTargetAspectPairs(bNode);
    let score = 0;
    if (pairs.some((p) => p.from === from && p.to === to)) {
      score += 1.4;
    } else if (pairs.some((p) => p.from === from || p.to === to)) {
      score += 0.55;
    }
    if (bNode.signatureFocus.aspects[0] === from) score += 0.4;
    if (bNode.signatureFocus.aspects.includes(to)) score += 0.3;
    if (bNode.category === 'reasoning_operator' || bNode.category === 'facilitation_gate') {
      score += 0.25;
    }
    score += (behaviorsMesh.signatures[bNode.word]?.stationaryCentrality ?? 0) * 6;

    if (score > bestScore) {
      bestScore = score;
      bestWord = bNode.word;
    }
  }

  return bestWord;
}

/**
 * Analyzes relational signatures BETWEEN aspects of definitions across the anchored concepts
 * and enacted paths to determine the relational context between aspects relevant to the question/statement.
 */
export function analyzeAspectRelationalContext(
  anchors: string[],
  targetMesh: RelationalMeshModel,
  behaviorsMesh: RelationalMeshModel,
  enactedPaths: EnactedPath[] = [],
  systemAspectBias?: Record<AspectType, number>
): {
  dominantPairs: AspectPairSignature[];
  contextSummary: string;
  aspectTensionRatio: number;
} {
  const anchorSet = new Set(anchors);
  const pathNodeSet = new Set<string>(anchors);
  enactedPaths.slice(0, 3).forEach((p) => p.nodes.forEach((n) => pathNodeSet.add(n)));

  const pairWeights: Record<string, number> = {};
  const pairInterconnections: Record<
    string,
    Array<{
      sourceWord: string;
      targetWord: string;
      sourcePos: PartOfSpeech;
      targetPos: PartOfSpeech;
      weight: number;
      isEmergent: boolean;
    }>
  > = {};

  let totalAspectWeight = 0;
  let emergentAspectWeight = 0;

  const focusWords = anchors.length > 0 ? anchors : targetMesh.words.slice(0, 5).map((w) => w.word);

  // 1. Aggregate 6x6 aspect-to-aspect tensors & inter-anchor aspect channel connections
  for (const w of focusWords) {
    const sig = targetMesh.signatures[w];
    if (!sig) continue;
    const normM = getNormalizedAspectMatrix(sig);

    for (const fromAsp of ASPECT_ORDER) {
      const biasBoost = systemAspectBias ? 0.7 + (systemAspectBias[fromAsp] ?? 0.16) * 2.0 : 1;
      for (const toAsp of ASPECT_ORDER) {
        const key = `${fromAsp}->${toAsp}`;
        const wVal = (normM[fromAsp]?.[toAsp] ?? 0) * biasBoost;
        pairWeights[key] = (pairWeights[key] ?? 0) + wVal;
      }
    }

    // Collect concrete aspect-to-aspect bridges from this anchor's aspect channels
    for (const ch of sig.aspectChannels) {
      for (const tgt of ch.topTargets) {
        const key = `${ch.aspect}->${tgt.targetAspect}`;
        const isInterAnchor = anchorSet.has(tgt.targetWord) || pathNodeSet.has(tgt.targetWord);
        const bonus = isInterAnchor ? 2.4 : 1.0;
        const effectiveW = tgt.exponentialWeight * bonus;

        pairWeights[key] = (pairWeights[key] ?? 0) + effectiveW * 0.45;
        totalAspectWeight += tgt.exponentialWeight;
        const emergentPortion = Math.max(0, tgt.exponentialWeight - 0.65 * tgt.fundamentalWeight);
        emergentAspectWeight += emergentPortion;
        const isEmergent = emergentPortion > tgt.exponentialWeight * 0.35;

        if (!pairInterconnections[key]) pairInterconnections[key] = [];
        pairInterconnections[key].push({
          sourceWord: w,
          targetWord: tgt.targetWord,
          sourcePos: sig.pos,
          targetPos: tgt.targetPos,
          weight: Number(effectiveW.toFixed(4)),
          isEmergent,
        });
      }
    }
  }

  // 2. Also incorporate explicit path aspect-to-aspect transitions observed along enacted chains
  for (const path of enactedPaths.slice(0, 3)) {
    for (let idx = 0; idx < path.aspects.length - 1; idx++) {
      const fromAsp = path.aspects[idx];
      const toAsp = path.aspects[idx + 1];
      const key = `${fromAsp}->${toAsp}`;
      pairWeights[key] = (pairWeights[key] ?? 0) + 0.35;

      const srcWord = path.nodes[idx];
      const tgtWord = path.nodes[idx + 2] ?? path.nodes[idx + 1];
      if (srcWord && tgtWord && targetMesh.wordMap[srcWord] && targetMesh.wordMap[tgtWord]) {
        if (!pairInterconnections[key]) pairInterconnections[key] = [];
        pairInterconnections[key].push({
          sourceWord: srcWord,
          targetWord: tgtWord,
          sourcePos: targetMesh.wordMap[srcWord].pos,
          targetPos: targetMesh.wordMap[tgtWord].pos,
          weight: Number((path.steeredScore || 0.25).toFixed(4)),
          isEmergent: true,
        });
      }
    }
  }

  // 3. Also scan global aspectInterconnections linking any two focus nodes
  if (focusWords.length >= 2) {
    for (const ic of targetMesh.aspectInterconnections) {
      if (pathNodeSet.has(ic.sourceWord) && pathNodeSet.has(ic.targetWord)) {
        const key = `${ic.sourceAspect}->${ic.targetAspect}`;
        if (!pairInterconnections[key]) pairInterconnections[key] = [];
        pairInterconnections[key].push({
          sourceWord: ic.sourceWord,
          targetWord: ic.targetWord,
          sourcePos: ic.sourcePos,
          targetPos: ic.targetPos,
          weight: Number((ic.exponentialWeight * 1.8).toFixed(4)),
          isEmergent: ic.fundamentalWeight < 1e-4,
        });
      }
    }
  }

  const maxPairW = Math.max(0.001, ...Object.values(pairWeights));
  const rankedPairs = Object.entries(pairWeights)
    .map(([key, rawW]) => {
      const [fromAspect, toAspect] = key.split('->') as [AspectType, AspectType];
      // Deduplicate interconnections for this aspect pair
      const seen = new Set<string>();
      const exemplars = (pairInterconnections[key] ?? [])
        .sort((a, b) => b.weight - a.weight)
        .filter((item) => {
          const sigKey = `${item.sourceWord}->${item.targetWord}`;
          if (seen.has(sigKey)) return false;
          seen.add(sigKey);
          return true;
        })
        .slice(0, 4);

      return {
        fromAspect,
        toAspect,
        strength: Number(clamp01(rawW / maxPairW).toFixed(3)),
        relationalContext: describeAspectPairContext(fromAspect, toAspect),
        governingBehavior: findGoverningBehaviorForAspectPair(
          fromAspect,
          toAspect,
          behaviorsMesh
        ),
        exemplarInterconnections: exemplars,
      };
    })
    .sort((a, b) => b.strength - a.strength)
    .slice(0, 4);

  const aspectTensionRatio =
    totalAspectWeight > 0
      ? Number((emergentAspectWeight / totalAspectWeight).toFixed(3))
      : 0.5;

  const top1 = rankedPairs[0];
  const top2 = rankedPairs[1];
  const topEx = top1?.exemplarInterconnections[0];

  const contextSummary = top1
    ? `Primary aspect-to-aspect signature is ${top1.fromAspect}→${top1.toAspect} (${top1.relationalContext})${
        top2 ? `, coupled with ${top2.fromAspect}→${top2.toAspect}` : ''
      }${
        topEx
          ? `—evidenced across "${topEx.sourceWord}" [${top1.fromAspect}] → "${topEx.targetWord}" [${top1.toAspect}]`
          : ''
      } (${(aspectTensionRatio * 100).toFixed(0)}% multi-hop emergent aspect coupling).`
    : 'No active aspect-to-aspect signature detected.';

  return {
    dominantPairs: rankedPairs,
    contextSummary,
    aspectTensionRatio,
  };
}

const STORED_SIG_CACHE = new WeakMap<
  RelationalMeshModel,
  Map<string, StoredOperationSignature[]>
>();

/**
 * Resolves Stored Operation Signatures dynamically relative to the current Definitional Mesh,
 * scoring both single aspects, 6x6 aspect-to-aspect couples, POS, and primitives.
 */
export function resolveStoredOperationSignatures(
  targetMesh: RelationalMeshModel,
  customSignatures: Array<Omit<StoredOperationSignature, 'definitionalAnchorExamples'>> = []
): StoredOperationSignature[] {
  const cacheKey =
    customSignatures.length === 0
      ? '__base__'
      : customSignatures.map((s) => `${s.id}:${s.behaviorWord}`).join('|');
  let meshCache = STORED_SIG_CACHE.get(targetMesh);
  if (!meshCache) {
    meshCache = new Map();
    STORED_SIG_CACHE.set(targetMesh, meshCache);
  }
  const hit = meshCache.get(cacheKey);
  if (hit) return hit;

  const allTemplates = [...BASE_STORED_SIGNATURES, ...customSignatures];

  const resolved = allTemplates.map((tmpl) => {
    const rankedWords: Array<{ word: string; score: number }> = [];

    for (const w of targetMesh.words) {
      if (w.pos === 'relator') continue;
      const sig = targetMesh.signatures[w.word];
      if (!sig) continue;

      let aspMatch = 0;
      for (const asp of ASPECT_ORDER) {
        aspMatch += (sig.fundamentalAspectOut[asp] ?? 0) * (tmpl.aspectProfile[asp] ?? 0);
      }

      let coupleMatch = 0;
      if (tmpl.aspectCoupleProfile && tmpl.aspectCoupleProfile.length > 0) {
        const normM = getNormalizedAspectMatrix(sig);
        for (const cp of tmpl.aspectCoupleProfile) {
          coupleMatch += (normM[cp.from]?.[cp.to] ?? 0) * cp.weight * 8;
        }
      }

      const posMatch = tmpl.posProfile[w.pos] ?? 0.1;
      const primMatch =
        tmpl.targetPrimitives.reduce(
          (acc, p) => acc + (sig.primitiveExpansion.primitives[p]?.score ?? 0),
          0
        ) / Math.max(1, tmpl.targetPrimitives.length);

      const total = 0.28 * aspMatch * 3.2 + 0.32 * coupleMatch + 0.25 * primMatch + 0.15 * posMatch;
      rankedWords.push({ word: w.word, score: total });
    }

    rankedWords.sort((a, b) => b.score - a.score);

    return {
      ...tmpl,
      definitionalAnchorExamples: rankedWords.slice(0, 5).map((r) => r.word),
    };
  });

  if (meshCache.size < 16) {
    meshCache.set(cacheKey, resolved);
  }
  return resolved;
}

/**
 * Builds a reusable Stored Operation Signature directly from any live Definitional word,
 * capturing its 6-aspect vector AND top 6x6 aspect-to-aspect relational couples.
 */
export function createStoredSignatureFromWord(
  word: string,
  targetMesh: RelationalMeshModel
): StoredOperationSignature | null {
  const sig = targetMesh.signatures[word];
  if (!sig) return null;

  const aspNorm: Record<AspectType, number> = {
    genus: 0,
    actant: 0,
    instrument: 0,
    modifier: 0,
    causal: 0,
    relator: 0,
  };
  let aspSum = 0;
  for (const asp of ASPECT_ORDER) {
    const val = Math.max(0.05, sig.fundamentalAspectOut[asp] ?? 0);
    aspNorm[asp] = val;
    aspSum += val;
  }
  for (const asp of ASPECT_ORDER) {
    aspNorm[asp] = Number((aspNorm[asp] / Math.max(0.001, aspSum)).toFixed(3));
  }

  // Capture top 6 normalized aspect-to-aspect couples from the 6x6 tensor
  const topCouplesRaw = getTopAspectPairsForSignature(sig, 6);
  const coupleSum = Math.max(
    0.001,
    topCouplesRaw.reduce((acc, c) => acc + c.normalizedShare, 0)
  );
  const aspectCoupleProfile = topCouplesRaw.map((c) => ({
    from: c.from,
    to: c.to,
    weight: Number((c.normalizedShare / coupleSum).toFixed(3)),
  }));

  const posNorm: Record<PartOfSpeech, number> = {
    noun: 0.15,
    verb: 0.15,
    adjective: 0.15,
    relator: 0.05,
  };
  for (const p of POS_ORDER) {
    posNorm[p] = Number(Math.max(0.05, sig.exponentialPosOut[p] ?? 0.15).toFixed(3));
  }

  const topPrims = sig.primitiveExpansion.rankedPrimitives.slice(0, 3);
  const matchingBehavior =
    BEHAVIORS_LEXICON.map((b) => ({
      word: b.word,
      fit: scoreDefinitionalWordForBehavior(sig, b).score,
    })).sort((a, b) => b.fit - a.fit)[0]?.word ?? 'signature';

  const baseId = `custom_${word}_${sig.signatureCode.toLowerCase()}`;
  const exemplars = sig.dependentWords
    .slice(0, 3)
    .map((d) => d.word)
    .concat(sig.reliantPrimitives.slice(0, 2).map((r) => r.word));

  const topPairLabel = aspectCoupleProfile[0]
    ? `${aspectCoupleProfile[0].from}→${aspectCoupleProfile[0].to}`
    : 'genus→causal';

  return {
    id: baseId,
    name: `${word} Signature (${topPairLabel})`,
    behaviorWord: matchingBehavior,
    description: `Stored aspect-couple signature from "${word}" (${sig.signatureCode}), led by ${topPairLabel} and ${topPrims
      .map((p) => PRIMITIVE_META[p].label.toLowerCase())
      .join(', ')}.`,
    aspectProfile: aspNorm,
    aspectCoupleProfile,
    posProfile: posNorm,
    preferredOrder: sig.shortestCycle.length >= 2 && sig.shortestCycle.length <= 4 ? 3 : 2,
    targetPrimitives: topPrims,
    systemOperators: BEHAVIORS_META_MAP[matchingBehavior]?.facilitatesSystemWords ?? [
      'explain',
      'trace',
      'infer',
    ],
    definitionalAnchorExamples: Array.from(new Set([word, ...exemplars])).slice(0, 5),
  };
}

/**
 * Provides Higher-Level Insight on a single word inside the Definitional Mesh by
 * projecting its 6x6 aspect-to-aspect signature onto Behaviors reasoning operators.
 */
export function getDefinitionalWordBehaviorsInsight(
  word: string,
  targetMesh: RelationalMeshModel,
  behaviorsMesh: RelationalMeshModel = getDefaultBehaviorsMesh()
): {
  governingBehaviors: Array<{
    behaviorWord: string;
    role: string;
    score: number;
    rationale: string;
    matchedAspectPair: { from: AspectType; to: AspectType };
    facilitatesSystemWords: string[];
  }>;
  dominantAspectPairs: Array<{
    from: AspectType;
    to: AspectType;
    share: number;
    context: string;
    sampleTarget: string | null;
  }>;
  bestStoredSignature: StoredOperationSignature | null;
  higherLevelInsight: string;
} {
  const sig = targetMesh.signatures[word];
  if (!sig) {
    return {
      governingBehaviors: [],
      dominantAspectPairs: [],
      bestStoredSignature: null,
      higherLevelInsight: '',
    };
  }

  const candidateBehaviors = BEHAVIORS_LEXICON.filter(
    (b) =>
      b.category === 'reasoning_operator' ||
      b.category === 'facilitation_gate' ||
      b.category === 'primitive_archetype' ||
      b.category === 'signature_metric' ||
      b.category === 'aspect_tensor'
  );

  const scored = candidateBehaviors
    .map((b) => {
      const res = scoreDefinitionalWordForBehavior(sig, b);
      const bCentrality = behaviorsMesh.signatures[b.word]?.stationaryCentrality ?? 0;
      return {
        behaviorWord: b.word,
        role: b.role,
        score: Number((res.score + bCentrality * 0.35).toFixed(4)),
        rationale: res.rationale,
        matchedAspectPair: res.matchedAspectPair,
        facilitatesSystemWords: b.facilitatesSystemWords,
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  const topPairs = getTopAspectPairsForSignature(sig, 3).map((tp) => {
    const ch = sig.aspectChannels.find((c) => c.aspect === tp.from);
    const sample = ch?.topTargets.find((t) => t.targetAspect === tp.to)?.targetWord ?? null;
    return {
      from: tp.from,
      to: tp.to,
      share: tp.normalizedShare,
      context: describeAspectPairContext(tp.from, tp.to),
      sampleTarget: sample,
    };
  });

  const stored = resolveStoredOperationSignatures(targetMesh);
  const bestStoredSignature =
    stored.find((s) => s.definitionalAnchorExamples.includes(word)) ??
    stored.sort((a, b) => {
      const fitA = a.targetPrimitives.reduce(
        (acc, p) => acc + (sig.primitiveExpansion.primitives[p]?.score ?? 0),
        0
      );
      const fitB = b.targetPrimitives.reduce(
        (acc, p) => acc + (sig.primitiveExpansion.primitives[p]?.score ?? 0),
        0
      );
      return fitB - fitA;
    })[0] ??
    null;

  const topB = scored[0];
  const topPair = topPairs[0];
  const topRel = sig.reliantPrimitives.slice(0, 2).map((r) => r.word);
  const topDep = sig.dependentWords.slice(0, 2).map((d) => d.word);

  const higherLevelInsight = topB
    ? `Aspect-to-aspect signature of "${word}" is led by ${
        topPair
          ? `${topPair.from}→${topPair.to} (${(topPair.share * 100).toFixed(0)}% tensor share${
              topPair.sampleTarget ? `, reaching "${topPair.sampleTarget}"` : ''
            })`
          : 'balanced aspect coupling'
      }, governed by Behaviors node "${topB.behaviorWord}" (${topB.role}). Grounded in ${
        topRel.length > 0 ? topRel.join(' & ') : 'core roots'
      } and projecting onto ${topDep.length > 0 ? topDep.join(' & ') : 'neighboring concepts'}${
        bestStoredSignature
          ? `, it aligns with "${bestStoredSignature.name}" (System gates: ${bestStoredSignature.systemOperators
              .slice(0, 4)
              .join(', ')})`
          : ''
      }.`
    : '';

  return {
    governingBehaviors: scored,
    dominantAspectPairs: topPairs,
    bestStoredSignature,
    higherLevelInsight,
  };
}

/**
 * Pre-enactment facilitation: computes signature-steered aspect modulation from
 * the Behaviors Mesh using the aspect-to-aspect relational signatures of target anchors.
 */
export function computePreEnactmentBehaviorModulation(
  parse: QuestionParseResult,
  targetMesh: RelationalMeshModel,
  behaviorsMesh: RelationalMeshModel,
  customStoredSignatures: Array<Omit<StoredOperationSignature, 'definitionalAnchorExamples'>> = [],
  liveAwareness?: LiveAwarenessCognitionContext | null
): {
  modulatedAspectWeights: Record<AspectType, number>;
  boostedSystemOperators: string[];
  selectedSignatures: StoredOperationSignature[];
} {
  const anchors = parse.anchoredDefinitionalWords;
  const resolvedStored = resolveStoredOperationSignatures(targetMesh, customStoredSignatures);

  // Extract pre-search aspect-to-aspect context across the question's grounded anchors
  const preAspectContext = analyzeAspectRelationalContext(
    anchors,
    targetMesh,
    behaviorsMesh,
    [],
    parse.aspectWeights
  );

  const awarenessGainFactor = liveAwareness
    ? 1 + Math.max(0, liveAwareness.selfDampModel.modulationGain)
    : 1;

  // Score each stored signature against linguistic cues, anchor 6x6 aspect couples, and awareness realizations
  const rankedStored = resolvedStored
    .map((sigOp) => {
      let score = 0;

      // 1. Linguistic & System operator resonance
      for (const sysOp of sigOp.systemOperators) {
        const act = parse.systemActivations[sysOp] ?? 0;
        score += act * 0.42;
      }

      // 2. Intent & structural cue alignment
      if (parse.intent === 'causal' || parse.intent === 'means') {
        if (sigOp.id === 'sig_mechanistic_cascade') score += 0.9;
        if (sigOp.id === 'sig_property_convergence') score += 0.45;
      }
      if (parse.isNegated || parse.ablatedDefinitionalWords.length > 0) {
        if (sigOp.id === 'sig_privative_boundary') score += 1.05;
      }
      if (parse.hasComparison || parse.intent === 'contrast' || parse.intent === 'verification') {
        if (sigOp.id === 'sig_polarity_resolution') score += 0.85;
      }
      if (parse.intent === 'essence') {
        if (sigOp.id === 'sig_taxonomic_closure') score += 0.95;
      }

      // 3. Aspect-to-aspect couple alignment with the live question's dominant aspect pairs
      if (sigOp.aspectCoupleProfile && sigOp.aspectCoupleProfile.length > 0) {
        for (const qPair of preAspectContext.dominantPairs) {
          const match = sigOp.aspectCoupleProfile.find(
            (cp) => cp.from === qPair.fromAspect && cp.to === qPair.toAspect
          );
          if (match) {
            score += match.weight * qPair.strength * 2.2;
          }
        }
      }

      // 4. Anchor Definitional signature & 6x6 couple alignment
      for (const a of anchors.slice(0, 3)) {
        const aSig = targetMesh.signatures[a];
        if (!aSig) continue;
        for (const asp of ASPECT_ORDER) {
          score += (aSig.fundamentalAspectOut[asp] ?? 0) * (sigOp.aspectProfile[asp] ?? 0) * 0.6;
        }
        if (sigOp.aspectCoupleProfile) {
          const normM = getNormalizedAspectMatrix(aSig);
          for (const cp of sigOp.aspectCoupleProfile) {
            score += (normM[cp.from]?.[cp.to] ?? 0) * cp.weight * 1.4;
          }
        }
        for (const prim of sigOp.targetPrimitives) {
          score += (aSig.primitiveExpansion.primitives[prim]?.score ?? 0) * 0.3;
        }
      }

      // 5. Live awareness realizations, accumulated disposition, last learned & self-analysis steering
      if (liveAwareness) {
        if (sigOp.behaviorWord === liveAwareness.autonomousBehWord) {
          score += 0.42 * awarenessGainFactor;
        }
        if (
          liveAwareness.latestLearned &&
          sigOp.behaviorWord === liveAwareness.latestLearned.recommendedBehaviorWord
        ) {
          score += 0.56 * liveAwareness.latestLearned.confidence;
        }
        if (
          liveAwareness.latestSelfAnalysis &&
          sigOp.behaviorWord === liveAwareness.latestSelfAnalysis.recommendedNextBehavior
        ) {
          score += 0.48;
        }
        if (liveAwareness.disposition) {
          const dispWeight = liveAwareness.disposition.behaviorWeights[sigOp.behaviorWord];
          if (dispWeight !== undefined) {
            score += dispWeight * 0.42;
          }
          if (liveAwareness.disposition.suppressedBehaviorOperators.includes(sigOp.behaviorWord)) {
            score *= 0.62;
          }
        }
        for (const conn of liveAwareness.formedConnections.slice(-8)) {
          if (sigOp.targetPrimitives.includes(conn.primitiveId)) {
            score += 0.24 * conn.resonanceScore * awarenessGainFactor;
          }
          if (
            sigOp.aspectCoupleProfile?.some(
              (cp) => cp.from === conn.sourceAspect && cp.to === conn.targetAspect
            )
          ) {
            score += 0.32 * conn.dimensionalSpanScore * awarenessGainFactor;
          }
          if (
            conn.sourceWord === sigOp.behaviorWord ||
            conn.targetWord === sigOp.behaviorWord
          ) {
            score += 0.38 * conn.resonanceScore;
          }
        }
      }

      const bSig = behaviorsMesh.signatures[sigOp.behaviorWord];
      if (bSig) {
        score += bSig.stationaryCentrality * 8;
      }

      return { sigOp, score };
    })
    .sort((a, b) => b.score - a.score);

  const topOps = rankedStored.slice(0, 2).map((r) => r.sigOp);
  const realizedBehOps = liveAwareness
    ? liveAwareness.formedConnections
        .filter((c) => c.sourceMesh === 'system' || c.targetMesh === 'system')
        .slice(-4)
        .flatMap((c) => [
          ...(c.sourceMesh === 'system' ? [c.sourceWord] : []),
          ...(c.targetMesh === 'system' ? [c.targetWord] : []),
        ])
    : [];
  const boostedSystemOperators = Array.from(
    new Set([...topOps.flatMap((op) => op.systemOperators), ...realizedBehOps])
  ).slice(0, 10);

  // Blend System linguistic weights with Stored Signature aspect biases + accumulated Disposition & Last Learned
  const modulatedAspectWeights: Record<AspectType, number> = { ...parse.aspectWeights };
  const pairChannelBoost: Record<AspectType, number> = {
    genus: 0,
    actant: 0,
    instrument: 0,
    modifier: 0,
    causal: 0,
    relator: 0,
  };
  for (const dp of preAspectContext.dominantPairs.slice(0, 3)) {
    pairChannelBoost[dp.fromAspect] += dp.strength * 0.14;
    pairChannelBoost[dp.toAspect] += dp.strength * 0.14;
  }

  const hasDisp = Boolean(liveAwareness?.disposition);
  const awarenessAspectBlend = liveAwareness
    ? (liveAwareness.formedConnections.length > 0 || hasDisp
        ? Math.min(
            0.24,
            0.06 +
              liveAwareness.formedConnections.length * 0.012 +
              (liveAwareness.disposition?.knowledgeCount ?? 0) * 0.012
          ) *
          (0.65 + liveAwareness.selfDampModel.selfAnchorCoherence * 0.45)
        : 0)
    : 0;

  if (topOps.length > 0) {
    let total = 0;
    for (const asp of ASPECT_ORDER) {
      const behaviorBias =
        topOps.reduce((s, op) => s + (op.aspectProfile[asp] ?? 0), 0) / topOps.length;
      const baseBlended =
        0.65 * (parse.aspectWeights[asp] ?? 0) +
        0.23 * behaviorBias +
        0.12 * pairChannelBoost[asp];
      const dispTarget =
        liveAwareness?.disposition?.accumulatedAspectBias[asp] ??
        liveAwareness?.transformedAspectVector[asp] ??
        baseBlended;
      const learnedTarget = liveAwareness?.latestLearned?.aspectVector[asp] ?? dispTarget;
      const awarenessTarget = 0.55 * dispTarget + 0.25 * learnedTarget + 0.2 * (liveAwareness?.transformedAspectVector[asp] ?? dispTarget);
      const blended =
        awarenessAspectBlend > 0 && liveAwareness
          ? (1 - awarenessAspectBlend) * baseBlended + awarenessAspectBlend * awarenessTarget
          : baseBlended;
      modulatedAspectWeights[asp] = blended;
      total += blended;
    }
    if (total > 0) {
      for (const asp of ASPECT_ORDER) {
        modulatedAspectWeights[asp] = Number((modulatedAspectWeights[asp] / total).toFixed(4));
      }
    }
  }

  return {
    modulatedAspectWeights,
    boostedSystemOperators,
    selectedSignatures: topOps,
  };
}

const IDENTITY_REQUIREMENT_SPEC: Record<
  IdentityRequirementId,
  {
    label: string;
    identityNode: string;
    candidateBehaviors: string[];
    preferredCouples: Array<{ from: AspectType; to: AspectType }>;
    fallbackSignatureId: string;
    mechanismPrefix: string;
  }
> = {
  self_closure: {
    label: 'Self-Closure',
    identityNode: 'closure',
    candidateBehaviors: ['closure', 'recursion', 'cycle', 'resonance'],
    preferredCouples: [
      { from: 'genus', to: 'genus' },
      { from: 'causal', to: 'genus' },
      { from: 'actant', to: 'genus' },
    ],
    fallbackSignatureId: 'sig_taxonomic_closure',
    mechanismPrefix: 'Cyclic recursion and taxonomic closure couples trace return paths',
  },
  boundary_distinction: {
    label: 'Boundary & Distinction',
    identityNode: 'boundary',
    candidateBehaviors: ['polarity', 'separation', 'duality', 'opposition', 'division', 'boundary'],
    preferredCouples: [
      { from: 'modifier', to: 'modifier' },
      { from: 'relator', to: 'modifier' },
      { from: 'genus', to: 'modifier' },
    ],
    fallbackSignatureId: 'sig_polarity_resolution',
    mechanismPrefix: 'Polarity differentiation and opposition vectors hold margins apart',
  },
  foundational_grounding: {
    label: 'Foundational Grounding',
    identityNode: 'ground',
    candidateBehaviors: ['ground', 'anchor', 'equilibrium', 'genus', 'centrality', 'presence'],
    preferredCouples: [
      { from: 'genus', to: 'actant' },
      { from: 'actant', to: 'genus' },
      { from: 'instrument', to: 'genus' },
    ],
    fallbackSignatureId: 'sig_taxonomic_closure',
    mechanismPrefix: 'Stationary equilibrium anchoring secures primary genus roots',
  },
  relational_reciprocity: {
    label: 'Relational Reciprocity',
    identityNode: 'reciprocity',
    candidateBehaviors: ['reciprocity', 'convergence', 'bridge', 'harmonic', 'mediator', 'union'],
    preferredCouples: [
      { from: 'actant', to: 'actant' },
      { from: 'instrument', to: 'actant' },
      { from: 'modifier', to: 'actant' },
    ],
    fallbackSignatureId: 'sig_property_convergence',
    mechanismPrefix: 'Harmonic convergence and cross-hub bridging coordinate mutual fields',
  },
  constitutive_efficacy: {
    label: 'Constitutive Causal Efficacy',
    identityNode: 'efficacy',
    candidateBehaviors: ['cascade', 'transduction', 'ablation', 'emergence', 'mediation', 'amplify'],
    preferredCouples: [
      { from: 'instrument', to: 'causal' },
      { from: 'causal', to: 'instrument' },
      { from: 'actant', to: 'causal' },
      { from: 'relator', to: 'instrument' },
    ],
    fallbackSignatureId: 'sig_mechanistic_cascade',
    mechanismPrefix: 'Multi-order aspect transduction and privative gates drive active effect',
  },
};

export function getBehaviorEnabledIdentityRequirements(
  meta: BehaviorNodeMeta
): IdentityRequirementId[] {
  const reqs = new Set<IdentityRequirementId>();
  const { polarity, aspects, primitives } = meta.signatureFocus;

  if (
    polarity === 'cyclic' ||
    primitives.includes('recursion') ||
    ['closure', 'cycle', 'recursion', 'resonance'].includes(meta.word)
  ) {
    reqs.add('self_closure');
  }
  if (
    polarity === 'differentiating' ||
    polarity === 'privative' ||
    primitives.includes('duality') ||
    primitives.includes('division') ||
    primitives.includes('absence') ||
    ['polarity', 'separation', 'opposition', 'boundary', 'ablation'].includes(meta.word)
  ) {
    reqs.add('boundary_distinction');
  }
  if (
    polarity === 'unifying' ||
    primitives.includes('presence') ||
    primitives.includes('dependence') ||
    primitives.includes('hierarchy') ||
    ['ground', 'anchor', 'equilibrium', 'genus', 'centrality'].includes(meta.word)
  ) {
    reqs.add('foundational_grounding');
  }
  if (
    primitives.includes('reciprocity') ||
    primitives.includes('union') ||
    primitives.includes('equivalence') ||
    ['reciprocity', 'convergence', 'bridge', 'harmonic'].includes(meta.word)
  ) {
    reqs.add('relational_reciprocity');
  }
  if (
    polarity === 'bridging' ||
    polarity === 'privative' ||
    primitives.includes('causation') ||
    primitives.includes('mediation') ||
    aspects.includes('causal') ||
    aspects.includes('instrument') ||
    ['cascade', 'transduction', 'ablation', 'emergence', 'amplify', 'steer'].includes(meta.word)
  ) {
    reqs.add('constitutive_efficacy');
  }

  if (reqs.size === 0) {
    reqs.add('foundational_grounding');
  }
  return Array.from(reqs);
}

/**
 * Behaviors -> Identity:
 * Quantifies how the Behaviors Mesh's executable operators, 6x6 aspect-to-aspect transduction couples,
 * and stored operation signatures grant Identity the relational ability to audit & regulate itself.
 */
export function computeBehaviorsAbilityForIdentity(params: {
  anchors: string[];
  targetMesh: RelationalMeshModel;
  behaviorsMesh: RelationalMeshModel;
  enactedPaths?: EnactedPath[];
  customStoredSignatures?: Array<Omit<StoredOperationSignature, 'definitionalAnchorExamples'>>;
  systemAspectBias?: Record<AspectType, number>;
  ablatedCount?: number;
}): BehaviorsToIdentityAbilityGrant {
  const {
    anchors,
    targetMesh,
    behaviorsMesh,
    enactedPaths = [],
    customStoredSignatures = [],
    systemAspectBias,
    ablatedCount = 0,
  } = params;

  const anchorWord =
    anchors.find((a) => targetMesh.wordMap[a]) ??
    targetMesh.words.find((w) => w.pos !== 'relator')?.word ??
    'eye';
  const anchorSig = targetMesh.signatures[anchorWord];
  const resolvedStored = resolveStoredOperationSignatures(targetMesh, customStoredSignatures);
  const aspectCtx = analyzeAspectRelationalContext(
    anchors.length > 0 ? anchors : [anchorWord],
    targetMesh,
    behaviorsMesh,
    enactedPaths,
    systemAspectBias
  );

  const normMatrix = anchorSig ? getNormalizedAspectMatrix(anchorSig) : null;
  const reqIds: IdentityRequirementId[] = [
    'self_closure',
    'boundary_distinction',
    'foundational_grounding',
    'relational_reciprocity',
    'constitutive_efficacy',
  ];

  const requirementAbilities: BehaviorIdentityAbility[] = reqIds.map((reqId) => {
    const spec = IDENTITY_REQUIREMENT_SPEC[reqId];
    const verifiedBehaviors = spec.candidateBehaviors
      .filter((bw) => behaviorsMesh.wordMap[bw] && BEHAVIORS_META_MAP[bw])
      .map((bw) => {
        const meta = BEHAVIORS_META_MAP[bw];
        const align = anchorSig ? scoreDefinitionalWordForBehavior(anchorSig, meta).score : 0.45;
        const centrality = behaviorsMesh.signatures[bw]?.stationaryCentrality ?? 0.005;
        return { word: bw, score: align + centrality * 6 };
      })
      .sort((a, b) => b.score - a.score);

    const enabledByBehaviorWords = verifiedBehaviors.slice(0, 3).map((v) => v.word);
    const coupleScores = spec.preferredCouples
      .map((cp) => {
        const ctxMatch = aspectCtx.dominantPairs.find(
          (dp) => dp.fromAspect === cp.from && dp.toAspect === cp.to
        );
        const rawShare = normMatrix ? normMatrix[cp.from]?.[cp.to] ?? 0 : 0.05;
        const strength = Number(
          clamp01(rawShare * 4.5 + (ctxMatch ? ctxMatch.strength * 0.45 : 0)).toFixed(3)
        );
        return { from: cp.from, to: cp.to, strength };
      })
      .sort((a, b) => b.strength - a.strength);

    const bestBehScore = verifiedBehaviors[0]?.score ?? 0.42;
    const bestCoupleScore = coupleScores[0]?.strength ?? 0.35;
    const pathBoost = enactedPaths.length > 0 ? 0.1 : 0;
    const baseReadiness = clamp01(bestBehScore * 0.52 + bestCoupleScore * 0.38 + pathBoost);

    // If a privative ablation is active, Behaviors still equips Identity via sig_privative_boundary + ablation detector
    const chosenSigId =
      reqId === 'constitutive_efficacy' && ablatedCount > 0
        ? 'sig_privative_boundary'
        : spec.fallbackSignatureId;
    const matchedStoredSig =
      resolvedStored.find((s) => s.id === chosenSigId) ?? resolvedStored[0];

    const enablingReadiness = Number(
      clamp01(reqId === 'constitutive_efficacy' && ablatedCount > 0 ? Math.max(0.42, baseReadiness * 0.78) : baseReadiness).toFixed(3)
    );

    const leadPair = coupleScores[0];
    const leadBeh = enabledByBehaviorWords[0] ?? 'signature';

    return {
      requirementId: reqId,
      requirementLabel: spec.label,
      identityNode: spec.identityNode,
      enablingReadiness,
      enabledByBehaviorWords,
      enablingAspectCouples: coupleScores.slice(0, 2),
      enablingStoredSignatureId: matchedStoredSig?.id ?? chosenSigId,
      enablingStoredSignatureName: matchedStoredSig?.name ?? spec.label,
      abilityMechanism: `${spec.mechanismPrefix} via "${leadBeh}" (${
        leadPair ? `${leadPair.from}→${leadPair.to}` : 'multi-aspect'
      }) and "${matchedStoredSig?.name ?? chosenSigId}".`,
    };
  });

  const overallAbilityScore = Number(
    (
      requirementAbilities.reduce((s, r) => s + r.enablingReadiness, 0) /
      Math.max(1, requirementAbilities.length)
    ).toFixed(3)
  );

  const strongestReq = [...requirementAbilities].sort(
    (a, b) => b.enablingReadiness - a.enablingReadiness
  )[0];
  const dominantEnablingBehavior = strongestReq?.enabledByBehaviorWords[0] ?? 'signature';
  const dominantEnablingCouple = strongestReq?.enablingAspectCouples[0]
    ? {
        from: strongestReq.enablingAspectCouples[0].from,
        to: strongestReq.enablingAspectCouples[0].to,
      }
    : aspectCtx.dominantPairs[0]
    ? {
        from: aspectCtx.dominantPairs[0].fromAspect,
        to: aspectCtx.dominantPairs[0].toAspect,
      }
    : null;

  const abilitySummary = `Behaviors equips Identity with ${(overallAbilityScore * 100).toFixed(
    0
  )}% relational ability on "${anchorWord}", led by "${dominantEnablingBehavior}" (${
    dominantEnablingCouple ? `${dominantEnablingCouple.from}→${dominantEnablingCouple.to}` : 'aspect'
  }) enabling ${strongestReq?.requirementLabel ?? 'Identity audit'}.`;

  return {
    overallAbilityScore,
    anchorWord,
    requirementAbilities,
    dominantEnablingBehavior,
    dominantEnablingCouple,
    abilitySummary,
  };
}

/**
 * Full Behaviors-Mesh facilitation & aspect-to-aspect signature reasoning computed relative to
 * the live Definitional Mesh, System Mesh enactment, and Identity Mesh executive control directives.
 */
export function facilitateSystemWithBehaviors(params: {
  parse: QuestionParseResult;
  targetMesh: RelationalMeshModel;
  behaviorsMesh: RelationalMeshModel;
  enactedPaths: EnactedPath[];
  sharedHubs: Array<{ word: string; pos: PartOfSpeech; combinedWeight: number }>;
  oppositions: Array<{ word: string; negatedTarget: string; context: string }>;
  ablatedSet: Set<string>;
  structuralInference: StructuralInferenceReport;
  customStoredSignatures?: Array<Omit<StoredOperationSignature, 'definitionalAnchorExamples'>>;
  identityControl?: IdentityToBehaviorsControlPlan;
  identityAbilityGrant?: BehaviorsToIdentityAbilityGrant;
  liveAwareness?: LiveAwarenessCognitionContext | null;
}): BehaviorFacilitationResult {
  const {
    parse,
    targetMesh,
    behaviorsMesh,
    enactedPaths,
    sharedHubs,
    oppositions,
    ablatedSet,
    structuralInference,
    customStoredSignatures = [],
    identityControl,
    identityAbilityGrant,
    liveAwareness,
  } = params;

  const anchors = parse.anchoredDefinitionalWords;
  const wordIdxMap: Record<string, number> = {};
  behaviorsMesh.words.forEach((w, idx) => {
    wordIdxMap[w.word] = idx;
  });

  // 0. Compute live aspect-to-aspect relational context for the question/statement
  const aspectContext = analyzeAspectRelationalContext(
    anchors,
    targetMesh,
    behaviorsMesh,
    enactedPaths,
    parse.aspectWeights
  );

  // 1. Seed Behaviors mesh from:
  //    (a) dominant aspect-to-aspect signatures, (b) System operators, (c) Structural cues,
  //    (d) Anchor signatures, and (e) Identity -> Behaviors executive control directives
  const seeds: Record<string, number> = {};
  const addSeed = (w: string, amt: number) => {
    if (wordIdxMap[w] === undefined) return;
    seeds[w] = Math.max(0.05, Math.min(1.85, (seeds[w] ?? 0) + amt));
  };

  for (const dp of aspectContext.dominantPairs.slice(0, 3)) {
    addSeed(dp.fromAspect, dp.strength * 0.52);
    addSeed(dp.toAspect, dp.strength * 0.45);
    addSeed(dp.governingBehavior, dp.strength * 0.6);
  }
  addSeed('aspect', 0.45);
  addSeed('transduction', 0.4);

  for (const pipe of parse.enactedPipeline.slice(0, 8)) {
    for (const bNode of BEHAVIORS_LEXICON) {
      if (bNode.facilitatesSystemWords.includes(pipe.word)) {
        addSeed(bNode.word, pipe.activation * 0.38);
      }
    }
  }

  if (structuralInference.peakEmergenceOrder >= 2 || enactedPaths[0]?.nodes.length >= 3) {
    addSeed('cascade', 0.5);
    addSeed('mediator', 0.45);
    addSeed('emergence', 0.42);
  }
  if (structuralInference.subgraphDensity.clusteringRatio >= 10) {
    addSeed('density', 0.45);
    addSeed('convergence', 0.45);
    addSeed('cluster', 0.4);
  }
  if (oppositions.length > 0 || parse.hasComparison) {
    addSeed('polarity', 0.6);
    addSeed('duality', 0.45);
    addSeed('opposition', 0.45);
  }
  if (ablatedSet.size > 0 || parse.isNegated) {
    addSeed('ablation', 0.68);
    addSeed('boundary', 0.5);
    addSeed('negation', 0.42);
  }
  if (structuralInference.propertyProximities.length > 0) {
    addSeed('proximity', 0.5);
    addSeed('inverse', 0.45);
    addSeed('property', 0.4);
  }

  for (const a of anchors.slice(0, 3)) {
    const aSig = targetMesh.signatures[a];
    if (!aSig) continue;
    const topPrim = aSig.primitiveExpansion.rankedPrimitives[0];
    if (topPrim) addSeed(topPrim, 0.4);
  }

  // Apply Identity -> Behaviors executive control directives + accumulated self-analysis suppression
  const inhibitedSet = new Set<string>([
    ...(identityControl?.inhibitedBehaviorWords ?? []),
    ...(liveAwareness?.disposition?.suppressedBehaviorOperators ?? []),
  ]);
  if (identityControl) {
    for (const dir of identityControl.directives) {
      if (dir.action === 'amplify') {
        addSeed(dir.behaviorWord, 0.45 + dir.gainDelta * 0.65);
      } else if (dir.action === 'stabilize') {
        addSeed(dir.behaviorWord, 0.28 + dir.gainDelta * 0.35);
      } else if (dir.action === 'inhibit') {
        if (seeds[dir.behaviorWord] !== undefined) {
          seeds[dir.behaviorWord] = Math.max(0.05, seeds[dir.behaviorWord] * 0.35);
        }
      }
    }
  }

  // Apply Live Awareness, Last Learned Lesson, Accumulated Disposition & Self-Analysis into Behaviors seed activation
  if (liveAwareness) {
    const modGain = Math.max(0, liveAwareness.selfDampModel.modulationGain);
    addSeed(liveAwareness.autonomousBehWord, 0.48 + modGain * 0.82);
    addSeed('awareness', 0.32 + modGain * 0.6);
    if (liveAwareness.latestLearned) {
      addSeed(
        liveAwareness.latestLearned.recommendedBehaviorWord,
        0.58 * liveAwareness.latestLearned.confidence
      );
      addSeed(liveAwareness.latestLearned.primitiveId, 0.35);
      addSeed(liveAwareness.latestLearned.dominantAspect, 0.3);
    }
    if (liveAwareness.latestSelfAnalysis) {
      addSeed(liveAwareness.latestSelfAnalysis.recommendedNextBehavior, 0.52);
    }
    if (liveAwareness.disposition) {
      for (const pref of liveAwareness.disposition.preferredBehaviorOperators.slice(0, 3)) {
        addSeed(pref.word, Math.min(0.7, pref.weight * 0.42));
      }
    }
    for (const stratum of liveAwareness.selfDampModel.strata.slice(0, 4)) {
      if (wordIdxMap[stratum.focusConcept] !== undefined) {
        addSeed(stratum.focusConcept, stratum.groundingWeight * (0.35 + modGain * 0.5));
      }
    }
    for (const conn of liveAwareness.formedConnections.slice(-8)) {
      addSeed(conn.primitiveId, 0.32 * conn.resonanceScore * (1 + modGain));
      addSeed(conn.sourceAspect, 0.24 * conn.resonanceScore);
      addSeed(conn.targetAspect, 0.22 * conn.resonanceScore);
      if (conn.sourceMesh === 'behaviors') addSeed(conn.sourceWord, 0.52 * conn.resonanceScore);
      if (conn.targetMesh === 'behaviors') addSeed(conn.targetWord, 0.52 * conn.resonanceScore);
    }
  }

  // 2. Propagate across Behaviors mesh via e^(alpha A_behaviors)
  const rawActs = new Array(behaviorsMesh.words.length).fill(0);
  Object.entries(seeds).forEach(([seedWord, strength]) => {
    const sIdx = wordIdxMap[seedWord];
    if (sIdx === undefined) return;
    rawActs[sIdx] += strength;
    const row = behaviorsMesh.exponentialMatrix[sIdx];
    if (!row) return;
    for (let j = 0; j < behaviorsMesh.words.length; j++) {
      rawActs[j] += strength * (row[j] ?? 0) * 0.9;
    }
  });

  if (inhibitedSet.size > 0) {
    behaviorsMesh.words.forEach((w, idx) => {
      if (inhibitedSet.has(w.word)) {
        rawActs[idx] *= 0.48;
      }
    });
  }

  const maxAct = Math.max(0.001, ...rawActs);
  const activatedBehaviors = behaviorsMesh.words
    .map((w, idx) => {
      const meta = BEHAVIORS_META_MAP[w.word];
      return {
        word: w.word,
        category: meta?.category ?? 'signature_metric',
        activation: Number((rawActs[idx] / maxAct).toFixed(3)),
        role: meta?.role ?? w.definition,
      };
    })
    .filter((b) => b.category !== 'relational_anchor' && b.activation >= 0.22)
    .sort((a, b) => b.activation - a.activation)
    .slice(0, 10);

  // 3. Stored Operation Signatures applied & Higher-Level Definitional Insights per anchor
  const preMod = computePreEnactmentBehaviorModulation(
    parse,
    targetMesh,
    behaviorsMesh,
    customStoredSignatures,
    liveAwareness
  );

  // Re-order / blend Stored Signatures & Aspect Weights under Identity executive control
  let selectedSignatures = preMod.selectedSignatures;
  const modulatedAspectWeights: Record<AspectType, number> = { ...preMod.modulatedAspectWeights };
  if (identityControl) {
    const resolvedAll = resolveStoredOperationSignatures(targetMesh, customStoredSignatures);
    const boostedIds = new Set(identityControl.boostedStoredSignatureIds);
    const mergedSigs = [...selectedSignatures];
    for (const s of resolvedAll) {
      if (boostedIds.has(s.id) && !mergedSigs.some((m) => m.id === s.id)) {
        mergedSigs.push(s);
      }
    }
    selectedSignatures = mergedSigs
      .sort((a, b) => Number(boostedIds.has(b.id)) - Number(boostedIds.has(a.id)))
      .slice(0, 3);

    let normSum = 0;
    for (const asp of ASPECT_ORDER) {
      const ctrlW = identityControl.targetAspectBias[asp] ?? modulatedAspectWeights[asp];
      const blended =
        modulatedAspectWeights[asp] * (1 - 0.34 * identityControl.controlGain) +
        ctrlW * (0.34 * identityControl.controlGain);
      modulatedAspectWeights[asp] = blended;
      normSum += blended;
    }
    if (normSum > 0) {
      for (const asp of ASPECT_ORDER) {
        modulatedAspectWeights[asp] = Number((modulatedAspectWeights[asp] / normSum).toFixed(4));
      }
    }
  }

  const computedAbilityGrant =
    identityAbilityGrant ??
    computeBehaviorsAbilityForIdentity({
      anchors,
      targetMesh,
      behaviorsMesh,
      enactedPaths,
      customStoredSignatures,
      systemAspectBias: modulatedAspectWeights,
      ablatedCount: ablatedSet.size,
    });

  const relativeDefinitionalInsights = anchors.slice(0, 3).map((anchorWord) => {
    const insight = getDefinitionalWordBehaviorsInsight(anchorWord, targetMesh, behaviorsMesh);
    const topGov = insight.governingBehaviors[0];
    return {
      anchorWord,
      governingBehavior: topGov?.behaviorWord ?? 'signature',
      role: topGov?.role ?? 'Relational Anchor',
      insight: insight.higherLevelInsight,
      signatureAlignment: topGov?.score ?? 0.5,
    };
  });

  const topBehavior = activatedBehaviors[0];
  const topStored = selectedSignatures[0];
  const topAspectPair = aspectContext.dominantPairs[0];
  const topHub = sharedHubs[0]?.word;

  const awarenessBehNote =
    liveAwareness && liveAwareness.formedConnections.length > 0
      ? ` Self-DAMP (+${(liveAwareness.selfDampModel.modulationGain * 100).toFixed(
          0
        )}% gain, ${liveAwareness.formedConnections.length} realized link${
          liveAwareness.formedConnections.length === 1 ? '' : 's'
        }) steers "${liveAwareness.autonomousBehWord}".`
      : '';

  const higherLevelSummary = topBehavior
    ? `Across ${
        anchors.length > 0 ? anchors.map((a) => `"${a}"`).join(', ') : 'the Definitional Mesh'
      }, relational aspect signatures center on ${
        topAspectPair
          ? `${topAspectPair.fromAspect}→${topAspectPair.toAspect} (${topAspectPair.relationalContext})`
          : 'multi-aspect coupling'
      } via "${topBehavior.word}"${
        topStored ? ` and stored signature "${topStored.name}"` : ''
      }${topHub ? `, converging on "${topHub}"` : ''}${
        identityControl ? ` under Identity ${identityControl.controlModeLabel}` : ''
      }.${awarenessBehNote}`
    : 'Behaviors aspect-signature reasoning active relative to Definitional Mesh.';

  return {
    activatedBehaviors,
    storedSignaturesApplied: selectedSignatures,
    relativeDefinitionalInsights,
    aspectContext,
    systemFacilitation: {
      boostedBehaviors: preMod.boostedSystemOperators,
      aspectModulation: modulatedAspectWeights,
      facilitationNote: topStored
        ? `Stored signature "${topStored.name}" aligned with ${
            topAspectPair ? `${topAspectPair.fromAspect}→${topAspectPair.toAspect}` : 'aspect'
          } context (k=${topStored.preferredOrder}) to steer System gates: ${preMod.boostedSystemOperators
            .slice(0, 5)
            .join(', ')}.${
            identityControl
              ? ` Identity control (${identityControl.controlModeLabel}, gain ${(
                  identityControl.controlGain * 100
                ).toFixed(0)}%) modulates "${
                  identityControl.directives[0]?.behaviorWord ?? topBehavior?.word ?? 'signature'
                }".`
              : ''
          }${awarenessBehNote}`
        : `Aspect weights modulated relative to live aspect-to-aspect signatures.${awarenessBehNote}`,
    },
    identityAbilityGrant: computedAbilityGrant,
    identityControlReceived: identityControl,
    higherLevelSummary,
  };
}

/**
 * Interactive Probe for the Behaviors Mesh View:
 * Selects a Behaviors operator/aspect-node and optional target Definitional word,
 * resolving its aspect-to-aspect resonators, relational aspect context, and System gates.
 */
export function probeBehaviorsNode(
  behaviorWord: string,
  targetMesh: RelationalMeshModel,
  behaviorsMesh: RelationalMeshModel,
  systemMesh: RelationalMeshModel,
  targetDefinitionalWord?: string | null,
  activeIdentityResolution?: IdentityResolutionResult | null
): BehaviorProbeResult {
  const bMeta =
    BEHAVIORS_META_MAP[behaviorWord] ?? BEHAVIORS_META_MAP['signature'] ?? BEHAVIORS_LEXICON[0];

  const matches: RelativeDefinitionalMatch[] = [];
  for (const w of targetMesh.words) {
    if (w.pos === 'relator') continue;
    const sig = targetMesh.signatures[w.word];
    if (!sig) continue;
    const scored = scoreDefinitionalWordForBehavior(sig, bMeta);
    matches.push({
      word: w.word,
      pos: w.pos,
      resonanceScore: scored.score,
      matchedAspect: scored.matchedAspect,
      matchedAspectPair: scored.matchedAspectPair,
      matchedPrimitive: scored.matchedPrimitive,
      rationale: scored.rationale,
    });
  }

  matches.sort((a, b) => b.resonanceScore - a.resonanceScore);
  const topMatches = matches.slice(0, 8);

  const focusWord =
    targetDefinitionalWord && targetMesh.wordMap[targetDefinitionalWord]
      ? targetDefinitionalWord
      : topMatches[0]?.word ?? targetMesh.words[0]?.word ?? 'water';

  const focusInsight = getDefinitionalWordBehaviorsInsight(focusWord, targetMesh, behaviorsMesh);
  const probeAnchors = Array.from(
    new Set([focusWord, ...topMatches.slice(0, 3).map((m) => m.word)])
  );
  const aspectContext = analyzeAspectRelationalContext(
    probeAnchors,
    targetMesh,
    behaviorsMesh
  );

  const resolvedStored = resolveStoredOperationSignatures(targetMesh);
  const matchingStored =
    resolvedStored.filter((s) => s.behaviorWord === bMeta.word).length > 0
      ? resolvedStored.filter((s) => s.behaviorWord === bMeta.word)
      : focusInsight.bestStoredSignature
      ? [focusInsight.bestStoredSignature]
      : resolvedStored.slice(0, 2);

  // Behaviors -> Identity relational abilities enabled for this focus word & focused behavior
  const abilityGrant = computeBehaviorsAbilityForIdentity({
    anchors: [focusWord],
    targetMesh,
    behaviorsMesh,
  });
  const directEnabledReqIds = new Set(getBehaviorEnabledIdentityRequirements(bMeta));
  const enabledIdentityRequirements = [...abilityGrant.requirementAbilities].sort(
    (a, b) =>
      Number(directEnabledReqIds.has(b.requirementId)) -
        Number(directEnabledReqIds.has(a.requirementId)) ||
      b.enablingReadiness - a.enablingReadiness
  );

  const controlPlan = activeIdentityResolution?.behaviorsControlPlan;
  const activeDirective =
    controlPlan?.directives.find((d) => d.behaviorWord === bMeta.word) ?? null;

  const bIdx = behaviorsMesh.words.findIndex((w) => w.word === bMeta.word);
  const bRow = bIdx >= 0 ? behaviorsMesh.exponentialMatrix[bIdx] : undefined;
  const activatedBehaviors = behaviorsMesh.words
    .map((w, idx) => {
      const m = BEHAVIORS_META_MAP[w.word];
      let act = w.word === bMeta.word ? 1 : bRow ? Math.min(0.96, (bRow[idx] ?? 0) * 3.5) : 0;
      const ctrlDir = controlPlan?.directives.find((d) => d.behaviorWord === w.word);
      if (ctrlDir) {
        if (ctrlDir.action === 'amplify') act = Math.min(1, act + 0.24 * ctrlDir.gainDelta);
        else if (ctrlDir.action === 'stabilize') act = Math.min(1, act + 0.12 * ctrlDir.gainDelta);
        else if (ctrlDir.action === 'inhibit') act = act * 0.55;
      }
      return {
        word: w.word,
        category: m?.category ?? 'signature_metric',
        activation: Number(act.toFixed(3)),
        role: m?.role ?? w.definition,
      };
    })
    .filter((item) => item.category !== 'relational_anchor' && item.activation >= 0.18)
    .sort((a, b) => b.activation - a.activation)
    .slice(0, 8);

  const aspectModulation: Record<AspectType, number> = {
    genus: 0.12,
    actant: 0.14,
    instrument: 0.2,
    modifier: 0.16,
    causal: 0.24,
    relator: 0.14,
  };
  const focusAspects = bMeta.signatureFocus.aspects;
  for (const asp of focusAspects) {
    aspectModulation[asp] = Number((aspectModulation[asp] + 0.18).toFixed(3));
  }

  const boostedSystemWords = bMeta.facilitatesSystemWords.filter((sw) => systemMesh.wordMap[sw]);
  const targetPairs = deriveBehaviorTargetAspectPairs(bMeta);
  const targetPairStr = targetPairs
    .slice(0, 2)
    .map((p) => `${p.from}→${p.to}`)
    .join(', ');

  const highlightedIdentityWords = Array.from(
    new Set([
      ...(activeIdentityResolution?.highlightedIdentityWords ?? []),
      ...enabledIdentityRequirements
        .filter((r) => directEnabledReqIds.has(r.requirementId))
        .map((r) => r.identityNode),
      ...(controlPlan ? [controlPlan.focusIdentityWord] : []),
    ])
  ).slice(0, 8);

  return {
    targetLabel: `${bMeta.word} (${targetPairStr}) ↔ "${focusWord}"`,
    focusedBehaviorWord: bMeta.word,
    relativeMatches: topMatches,
    facilitation: {
      activatedBehaviors,
      storedSignaturesApplied: matchingStored,
      relativeDefinitionalInsights: [
        {
          anchorWord: focusWord,
          governingBehavior:
            focusInsight.governingBehaviors[0]?.behaviorWord ?? bMeta.word,
          role: focusInsight.governingBehaviors[0]?.role ?? bMeta.role,
          insight: focusInsight.higherLevelInsight,
          signatureAlignment: focusInsight.governingBehaviors[0]?.score ?? 0.75,
        },
      ],
      aspectContext,
      systemFacilitation: {
        boostedBehaviors: boostedSystemWords,
        aspectModulation,
        facilitationNote: `"${bMeta.word}" targets aspect-to-aspect couples (${targetPairStr}) across Definitional signatures, facilitating System gates: ${
          boostedSystemWords.join(', ') || 'global enactment'
        }.`,
      },
      identityAbilityGrant: abilityGrant,
      identityControlReceived: controlPlan,
      higherLevelSummary: bMeta.reasoningRule,
    },
    enabledIdentityRequirements,
    identityControlAlignment:
      activeIdentityResolution && controlPlan
        ? {
            controlModeLabel: controlPlan.controlModeLabel,
            controlGain: controlPlan.controlGain,
            anchorVerdictLabel: activeIdentityResolution.objectiveVerdictLabel,
            anchorIdentityCoherence: activeIdentityResolution.overallCoherence,
            directives: controlPlan.directives,
            activeOnFocusedBehavior: activeDirective,
            controlSummary: controlPlan.controlSummary,
          }
        : undefined,
    highlightedBehaviorWords: activatedBehaviors.map((a) => a.word),
    highlightedDefinitionalWords: Array.from(
      new Set([focusWord, ...topMatches.slice(0, 5).map((m) => m.word)])
    ),
    highlightedIdentityWords,
    highlightedSystemWords: boostedSystemWords,
  };
}
