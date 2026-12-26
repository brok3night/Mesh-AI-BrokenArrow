import { ASPECT_ORDER, POS_ORDER } from '../data/closedLexicon';
import {
  AspectType,
  DependencyDimensionKey,
  PartOfSpeech,
  RelationalMeshModel,
  RelationalPrimitiveId,
} from '../types/lexicon';
import {
  AspectChannelInference,
  AwarenessEnactmentImpact,
  DampProfileResult,
  DependencyDimensionScore,
  EnactedPath,
  ExponentialInteractiveFactor,
  InverseProximityPattern,
  LiveAwarenessCognitionContext,
  OrderEmergencePoint,
  PosCouplingInference,
  PrimitiveDimensionScore,
  PropertyProximityPair,
  QuestionParseResult,
  RelatedPropertyNode,
  ScopedMechanismDecomposition,
  StructuralConclusion,
  StructuralInferenceReport,
} from '../types/system';
import {
  DEPENDENCY_DIM_META,
  DEPENDENCY_DIM_ORDER,
  PRIMITIVE_META,
  PRIMITIVE_ORDER,
} from './relationalPrimitives';

const GENERIC_PROPERTY_STOPWORDS = new Set([
  'thing',
  'way',
  'make',
  'part',
  'state',
  'quality',
  'kind',
  'form',
  'use',
  'act',
  'action',
  'something',
  'someone',
  'have',
  'be',
  'do',
  'one',
  'other',
  'some',
  'many',
  'much',
  'very',
  'more',
  'most',
  'good',
  'great',
  'new',
  'old',
  'same',
  'like',
  'such',
]);

function quoteWords(items: string[]): string {
  const quoted = items.map((w) => `"${w}"`);
  if (quoted.length === 0) return '';
  if (quoted.length === 1) return quoted[0];
  if (quoted.length === 2) return `${quoted[0]} and ${quoted[1]}`;
  return `${quoted.slice(0, -1).join(', ')}, and ${quoted[quoted.length - 1]}`;
}

function buildScopedMechanismExplanation(params: {
  word: string;
  pos: PartOfSpeech;
  mesh: RelationalMeshModel;
  anchors: string[];
  ablatedSet: Set<string>;
  wordIdxMap: Record<string, number>;
  incomingEnablers: Array<{ word: string; aspect: AspectType }>;
  outgoingEffects: Array<{ word: string; aspect: AspectType }>;
  coInteractiveTerms: string[];
  peakOrder: number;
}): {
  roleLabel: string;
  inScopeMechanics: string;
  ablationImpact: string | null;
} {
  const {
    word,
    pos,
    mesh,
    anchors,
    ablatedSet,
    wordIdxMap,
    incomingEnablers,
    outgoingEffects,
    coInteractiveTerms,
    peakOrder,
  } = params;

  const anchorSet = new Set(anchors);
  const allOut = mesh.edges.filter(
    (e) =>
      e.source === word &&
      e.target !== word &&
      e.targetPos !== 'relator' &&
      !GENERIC_PROPERTY_STOPWORDS.has(e.target)
  );
  const allIn = mesh.edges.filter(
    (e) =>
      e.target === word &&
      e.source !== word &&
      e.sourcePos !== 'relator' &&
      !GENERIC_PROPERTY_STOPWORDS.has(e.source)
  );

  const causalVerbsOut = Array.from(
    new Set(
      allOut
        .filter((e) => e.targetPos === 'verb' && (e.aspect === 'genus' || e.aspect === 'causal' || e.aspect === 'modifier'))
        .map((e) => e.target)
    )
  ).slice(0, 3);
  const genusNounsOut = Array.from(
    new Set(
      allOut
        .filter((e) => e.targetPos === 'noun' && (e.aspect === 'genus' || e.aspect === 'actant'))
        .map((e) => e.target)
    )
  ).slice(0, 3);
  const modifiersOut = Array.from(
    new Set(
      allOut
        .filter((e) => e.targetPos === 'adjective')
        .map((e) => e.target)
    )
  ).slice(0, 2);
  const actantOrInstOut = Array.from(
    new Set(
      allOut
        .filter((e) => (e.aspect === 'actant' || e.aspect === 'instrument') && e.targetPos !== 'adjective')
        .map((e) => e.target)
    )
  ).slice(0, 4);

  const anchorDrivers = Array.from(
    new Set([
      ...allIn.filter((e) => anchorSet.has(e.source) || ablatedSet.has(e.source)).map((e) => e.source),
      ...incomingEnablers.map((e) => e.word),
    ])
  ).slice(0, 3);

  const downstreamReach = Array.from(
    new Set([
      ...outgoingEffects.map((e) => e.word),
      ...allIn
        .filter((e) => !anchorSet.has(e.source) && !ablatedSet.has(e.source))
        .map((e) => e.source),
    ])
  )
    .filter((w) => w !== word && !anchorDrivers.includes(w))
    .slice(0, 3);

  const defText = mesh.wordMap[word]?.definition ?? '';
  const notMatch = /\bnot\s+(?:[a-z]+\s+){0,1}([a-z]+)/i.exec(defText);
  const negatedTarget = notMatch && mesh.wordMap[notMatch[1]] ? notMatch[1] : null;
  const isPrivative = Boolean(negatedTarget);

  const aspectTallies: Record<string, number> = {};
  allOut.forEach((e) => {
    aspectTallies[e.aspect] = (aspectTallies[e.aspect] ?? 0) + e.normalizedWeight;
  });
  const topOutEdge = [...allOut].sort((a, b) => b.normalizedWeight - a.normalizedWeight)[0];
  const dominantOutAspect = Object.entries(aspectTallies).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'genus';
  const roleLabel = isPrivative
    ? `relator != ${negatedTarget}`
    : `${pos} · ${dominantOutAspect}${topOutEdge ? ` → ${topOutEdge.target}` : ''}`;

  const edgeTargets = Array.from(
    new Set([
      ...causalVerbsOut,
      ...genusNounsOut,
      ...actantOrInstOut,
      ...modifiersOut,
    ])
  ).slice(0, 4);
  const relationSegments: string[] = [];
  if (defText) relationSegments.push(`"${word}" (${defText})`);
  else relationSegments.push(`"${word}"`);
  if (negatedTarget) relationSegments.push(`excludes "${negatedTarget}"`);
  if (edgeTargets.length > 0) relationSegments.push(`links [${edgeTargets.join(', ')}]`);
  if (anchorDrivers.length > 0) relationSegments.push(`from [${anchorDrivers.join(', ')}]`);
  if (coInteractiveTerms.length > 0) {
    relationSegments.push(`k=${peakOrder} with [${coInteractiveTerms.slice(0, 3).join(', ')}]`);
  } else if (downstreamReach.length > 0) {
    relationSegments.push(`into [${downstreamReach.slice(0, 2).join(', ')}]`);
  }
  const inScopeMechanics = `${relationSegments.join(' · ')}.`;

  let ablationImpact: string | null = null;
  if (ablatedSet.size > 0) {
    const ablWord = Array.from(ablatedSet)[0];
    const ablIdx = wordIdxMap[ablWord];
    const wordIdx = wordIdxMap[word];
    const directDep = allOut.some((e) => e.target === ablWord) || allIn.some((e) => e.source === ablWord);
    const expCoupling =
      ablIdx !== undefined && wordIdx !== undefined
        ? (mesh.exponentialMatrix[ablIdx]?.[wordIdx] ?? 0) +
          (mesh.exponentialMatrix[wordIdx]?.[ablIdx] ?? 0)
        : 0;
    const targetVerb =
      causalVerbsOut[0] ?? allOut.find((e) => e.targetPos === 'verb')?.target ?? null;

    if (directDep) {
      ablationImpact = `Because "${word}" directly engages "${ablWord}", removing "${ablWord}" strips "${word}" of the active input needed to ${
        targetVerb ? `"${targetVerb}"` : 'complete its mechanism'
      }.`;
    } else if (expCoupling >= 0.015) {
      ablationImpact = `At exponential walk coupling (${(expCoupling * 100).toFixed(
        1
      )}% via e^(αA)), ablating "${ablWord}" starves "${word}" across its upstream medium.`;
    }
  }

  return { roleLabel, inScopeMechanics, ablationImpact };
}

function computeScopedMechanismsAndExponentialFactors(params: {
  targetMesh: RelationalMeshModel;
  anchors: string[];
  ablatedSet: Set<string>;
  enactedPaths: EnactedPath[];
  sharedHubs: Array<{ word: string; pos: PartOfSpeech; combinedWeight: number }>;
  wordIdxMap: Record<string, number>;
}): {
  scopedMechanisms: ScopedMechanismDecomposition[];
  exponentialFactors: ExponentialInteractiveFactor[];
  scopeDepthSummary: string;
} {
  const { targetMesh, anchors, ablatedSet, enactedPaths, sharedHubs, wordIdxMap } = params;
  const anchorSet = new Set(anchors);
  const seedAnchors = Array.from(new Set([...anchors, ...Array.from(ablatedSet)]));

  // In-degree specificity so generic hubs ("thing", "part") do not crowd out true interactive mechanisms
  const inDegree = new Array(targetMesh.words.length).fill(0);
  for (const e of targetMesh.edges) {
    const j = wordIdxMap[e.target];
    if (j !== undefined) inDegree[j]++;
  }

  const orderCount = Math.min(4, targetMesh.orderMatrices.length);

  type CandidateStat = {
    word: string;
    pos: PartOfSpeech;
    idx: number;
    score: number;
    emergentScore: number;
    orderContributions: number[];
    peakOrder: number;
    interactsWithAnchors: string[];
    dependsOnAblated: boolean;
    dominantAspect: AspectType;
    isPathMediator: boolean;
    isAnchorProcess: boolean;
  };

  const pathMediatorSet = new Set<string>();
  enactedPaths.slice(0, 4).forEach((p) => {
    p.nodes.slice(1, -1).forEach((n) => {
      if (!anchorSet.has(n) && !GENERIC_PROPERTY_STOPWORDS.has(n)) {
        pathMediatorSet.add(n);
      }
    });
  });

  // Also include pivotal causal/instrument targets out of seed anchors (e.g., "refract", "focus", "lens", "retina")
  const anchorProcessSet = new Set<string>();
  for (const sa of seedAnchors) {
    for (const e of targetMesh.edges) {
      if (
        e.source === sa &&
        !anchorSet.has(e.target) &&
        e.targetPos !== 'relator' &&
        !GENERIC_PROPERTY_STOPWORDS.has(e.target) &&
        (e.aspect === 'causal' || e.aspect === 'instrument' || e.aspect === 'actant')
      ) {
        anchorProcessSet.add(e.target);
      }
    }
  }

  const candidates: CandidateStat[] = [];

  for (let cIdx = 0; cIdx < targetMesh.words.length; cIdx++) {
    const cand = targetMesh.words[cIdx];
    if (cand.pos === 'relator' || anchorSet.has(cand.word) || GENERIC_PROPERTY_STOPWORDS.has(cand.word)) {
      continue;
    }

    const specificity = 1 / Math.pow(1 + inDegree[cIdx] / 8, 0.72);
    const kContribs = new Array(orderCount).fill(0);
    const interacting: string[] = [];
    let rawExpTotal = 0;
    let ablatedExp = 0;

    for (const sa of seedAnchors) {
      const aIdx = wordIdxMap[sa];
      if (aIdx === undefined) continue;
      const eFwd = targetMesh.exponentialMatrix[aIdx]?.[cIdx] ?? 0;
      const eRev = targetMesh.exponentialMatrix[cIdx]?.[aIdx] ?? 0;
      const ePair = eFwd + eRev;
      if (ePair > 0.0025) interacting.push(sa);
      if (ablatedSet.has(sa)) ablatedExp += ePair;
      rawExpTotal += ePair;

      for (let k = 0; k < orderCount; k++) {
        const mat = targetMesh.orderMatrices[k];
        kContribs[k] += (mat[aIdx]?.[cIdx] ?? 0) + (mat[cIdx]?.[aIdx] ?? 0);
      }
    }

    if (rawExpTotal < 0.004 && !pathMediatorSet.has(cand.word)) continue;

    // Normalize kContribs against total series energy per order so higher k orders show real dominance
    const weightedSeries = kContribs.map((val, k) => {
      const alphaCoeff = Math.pow(0.65, k + 1) / [1, 2, 6, 24][k];
      return Number((val * (k === 0 ? alphaCoeff : alphaCoeff * 2.2)).toFixed(4));
    });

    let peakOrder = 1;
    let bestOrderRatio = -1;
    // Compare each k relative to average matrix mass (A^1 is concentrated; A^2..4 diffuse by ~sqrt(deg))
    const orderScale = [1, 3.2, 7.5, 14.0];
    for (let k = 0; k < orderCount; k++) {
      const scaled = kContribs[k] * orderScale[k];
      if (scaled > bestOrderRatio) {
        bestOrderRatio = scaled;
        peakOrder = k + 1;
      }
    }

    const multiAnchorBoost = 1 + 0.38 * Math.max(0, interacting.length - 1);
    const mediatorBonus = pathMediatorSet.has(cand.word)
      ? 1.45
      : anchorProcessSet.has(cand.word)
      ? 1.2
      : 1;
    const higherOrderMass = (kContribs[1] ?? 0) * 0.45 + (kContribs[2] ?? 0) * 0.4 + (kContribs[3] ?? 0) * 0.35;
    const totalScore = (rawExpTotal + higherOrderMass * 0.4) * specificity * multiAnchorBoost * mediatorBonus;
    const emergentScore = (higherOrderMass + (kContribs[0] === 0 ? rawExpTotal : 0)) * specificity * multiAnchorBoost;

    // Dominant aspect connecting seedAnchors <-> cand.word
    let dominantAspect: AspectType = cand.pos === 'verb' ? 'causal' : cand.pos === 'adjective' ? 'modifier' : 'actant';
    let bestEdgeW = -1;
    for (const e of targetMesh.edges) {
      if (
        ((seedAnchors.includes(e.source) && e.target === cand.word) ||
          (e.source === cand.word && seedAnchors.includes(e.target))) &&
        e.normalizedWeight > bestEdgeW
      ) {
        bestEdgeW = e.normalizedWeight;
        dominantAspect = e.aspect;
      }
    }

    candidates.push({
      word: cand.word,
      pos: cand.pos,
      idx: cIdx,
      score: Number(totalScore.toFixed(4)),
      emergentScore: Number(emergentScore.toFixed(4)),
      orderContributions: weightedSeries,
      peakOrder,
      interactsWithAnchors: interacting,
      dependsOnAblated: ablatedExp >= 0.015,
      dominantAspect,
      isPathMediator: pathMediatorSet.has(cand.word),
      isAnchorProcess: anchorProcessSet.has(cand.word),
    });
  }

  // Build top 14 exponential interactive factors balancing direct/bridge + emergent k>=2 factors
  const byTotal = [...candidates].sort((a, b) => b.score - a.score);
  const byEmergent = [...candidates]
    .filter((c) => c.peakOrder >= 2 || (c.orderContributions[1] ?? 0) + (c.orderContributions[2] ?? 0) > 0.01)
    .sort((a, b) => b.emergentScore - a.emergentScore);

  const selectedMap = new Map<string, CandidateStat>();
  for (const c of byTotal.slice(0, 9)) {
    selectedMap.set(c.word, c);
  }
  for (const c of byEmergent) {
    if (selectedMap.size >= 14) break;
    if (!selectedMap.has(c.word)) selectedMap.set(c.word, c);
  }
  for (const c of byTotal) {
    if (selectedMap.size >= 14) break;
    if (!selectedMap.has(c.word)) selectedMap.set(c.word, c);
  }

  const selectedList = Array.from(selectedMap.values()).sort((a, b) => b.score - a.score);
  const selectedWords = selectedList.map((s) => s.word);

  // Compute factor-to-factor mutual coupling and build ScopedMechanismDecomposition + ExponentialInteractiveFactor
  const exponentialFactors: ExponentialInteractiveFactor[] = selectedList.map((stat) => {
    const coFactors = selectedList
      .filter((other) => other.word !== stat.word)
      .map((other) => {
        const pairExp =
          (targetMesh.exponentialMatrix[stat.idx]?.[other.idx] ?? 0) +
          (targetMesh.exponentialMatrix[other.idx]?.[stat.idx] ?? 0);
        return { word: other.word, weight: pairExp };
      })
      .filter((x) => x.weight > 0.002)
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 3)
      .map((x) => x.word);

    const outTargets = targetMesh.edges
      .filter(
        (e) =>
          e.source === stat.word &&
          e.targetPos !== 'relator' &&
          !GENERIC_PROPERTY_STOPWORDS.has(e.target)
      )
      .slice(0, 4)
      .map((e) => e.target);
    const shortRole =
      outTargets.length > 0
        ? `${POS_ORDER.includes(stat.pos) ? stat.pos : 'term'} engaging ${quoteWords(outTargets.slice(0, 3))}${
            coFactors.length > 0 ? ` (couples with ${quoteWords(coFactors.slice(0, 2))})` : ''
          }`
        : `coupled ${stat.pos} along k=${stat.peakOrder}`;

    return {
      word: stat.word,
      pos: stat.pos,
      totalExponentialScore: stat.score,
      peakOrder: stat.peakOrder,
      orderContributions: stat.orderContributions,
      dominantAspect: stat.dominantAspect,
      interactsWithAnchors: stat.interactsWithAnchors,
      coFactors,
      dependsOnAblated: stat.dependsOnAblated,
      functionalRole: shortRole,
    };
  });

  // Select top 5-6 pivotal mechanisms to decompose deeply in scope:
  // prioritize causal verbs & transducers directly bridged from anchors (e.g., refract, focus, lens, retina)
  const nonAblatedFirst = anchors.find((a) => !ablatedSet.has(a));
  const primaryBridgedVerbSet = new Set<string>(
    nonAblatedFirst
      ? targetMesh.edges
          .filter(
            (e) =>
              e.source === nonAblatedFirst &&
              e.targetPos === 'verb' &&
              !ablatedSet.has(e.target) &&
              !GENERIC_PROPERTY_STOPWORDS.has(e.target)
          )
          .map((e) => e.target)
      : []
  );

  const mechPriority = [...candidates].sort((a, b) => {
    const rankWeight = (c: CandidateStat) =>
      c.score +
      (c.isPathMediator ? 0.2 : 0) +
      (primaryBridgedVerbSet.has(c.word) ? 0.22 : 0) +
      (c.pos === 'verb' && c.isAnchorProcess ? 0.14 : 0) +
      (c.pos === 'noun' && c.isAnchorProcess ? 0.09 : 0) +
      (sharedHubs.some((h) => h.word === c.word) ? 0.05 : 0);
    return rankWeight(b) - rankWeight(a);
  });

  const scopedMechanisms: ScopedMechanismDecomposition[] = mechPriority.slice(0, 6).map((stat) => {
    const incomingEnablers = targetMesh.edges
      .filter(
        (e) =>
          e.target === stat.word &&
          e.source !== stat.word &&
          e.sourcePos !== 'relator' &&
          !GENERIC_PROPERTY_STOPWORDS.has(e.source)
      )
      .sort((a, b) => b.normalizedWeight - a.normalizedWeight)
      .slice(0, 4)
      .map((e) => ({ word: e.source, aspect: e.aspect }));

    const outgoingEffects = targetMesh.edges
      .filter(
        (e) =>
          e.source === stat.word &&
          e.target !== stat.word &&
          e.targetPos !== 'relator' &&
          !GENERIC_PROPERTY_STOPWORDS.has(e.target)
      )
      .sort((a, b) => b.normalizedWeight - a.normalizedWeight)
      .slice(0, 5)
      .map((e) => ({ word: e.target, aspect: e.aspect }));

    const coInteractiveTerms = selectedWords
      .filter((w) => w !== stat.word)
      .map((w) => {
        const wIdx = wordIdxMap[w];
        const pairExp =
          wIdx !== undefined
            ? (targetMesh.exponentialMatrix[stat.idx]?.[wIdx] ?? 0) +
              (targetMesh.exponentialMatrix[wIdx]?.[stat.idx] ?? 0)
            : 0;
        return { w, pairExp };
      })
      .filter((x) => x.pairExp > 0.002)
      .sort((a, b) => b.pairExp - a.pairExp)
      .slice(0, 4)
      .map((x) => x.w);

    const { roleLabel, inScopeMechanics, ablationImpact } = buildScopedMechanismExplanation({
      word: stat.word,
      pos: stat.pos,
      mesh: targetMesh,
      anchors,
      ablatedSet,
      wordIdxMap,
      incomingEnablers,
      outgoingEffects,
      coInteractiveTerms,
      peakOrder: stat.peakOrder,
    });

    return {
      word: stat.word,
      pos: stat.pos,
      roleLabel,
      peakOrder: stat.peakOrder,
      exponentialCoupling: stat.score,
      incomingEnablers,
      outgoingEffects,
      coInteractiveTerms,
      inScopeMechanics,
      ablationImpact,
    };
  });

  const leadMech = scopedMechanisms[0];
  const higherOrderWords = exponentialFactors.filter((f) => f.peakOrder >= 2).slice(0, 4).map((f) => f.word);
  const directWords = exponentialFactors.filter((f) => f.peakOrder === 1).slice(0, 4).map((f) => f.word);

  const scopeDepthSummary = leadMech
    ? `${leadMech.inScopeMechanics}${
        leadMech.ablationImpact ? ` ${leadMech.ablationImpact}` : ''
      } Across the wider e^(αA) field, ${
        directWords.length > 0 ? `direct k=1 factors (${directWords.join(', ')})` : 'local mediators'
      } interact with ${
        higherOrderWords.length > 0
          ? `higher-order k≥2 factors (${higherOrderWords.join(', ')})`
          : 'neighboring field nodes'
      }.`
    : 'Scoped mechanism field active.';

  return { scopedMechanisms, exponentialFactors, scopeDepthSummary };
}

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 1e-9 ? Math.max(0, Math.min(1, dot / denom)) : 0;
}

function clamp01(val: number): number {
  return Math.max(0, Math.min(1, val));
}

function getDirectNeighbors(
  mesh: RelationalMeshModel,
  word: string
): Set<string> {
  const set = new Set<string>();
  for (const edge of mesh.edges) {
    if (edge.source === word && edge.target !== word && edge.targetPos !== 'relator') {
      set.add(edge.target);
    } else if (edge.target === word && edge.source !== word && edge.sourcePos !== 'relator') {
      set.add(edge.source);
    }
  }
  return set;
}

function computePairNodeMetrics(
  mesh: RelationalMeshModel,
  wordIdxMap: Record<string, number>,
  wordA: string,
  wordB: string
) {
  const idxA = wordIdxMap[wordA];
  const idxB = wordIdxMap[wordB];
  const sigA = mesh.signatures[wordA];
  const sigB = mesh.signatures[wordB];

  if (idxA === undefined || idxB === undefined || !sigA || !sigB) {
    return {
      exponentialProximity: 0,
      harmonicSimilarity: 0,
      neighborhoodOverlap: 0,
      aspectAlignment: 0,
      directionalAsymmetry: 0,
    };
  }

  const eAB = mesh.exponentialMatrix[idxA]?.[idxB] ?? 0;
  const eBA = mesh.exponentialMatrix[idxB]?.[idxA] ?? 0;
  const exponentialProximity = clamp01(1 - Math.exp(-(eAB + eBA) * 2.4));
  const harmonicSimilarity = cosineSimilarity(sigA.overallHarmonics, sigB.overallHarmonics);

  const neighA = getDirectNeighbors(mesh, wordA);
  const neighB = getDirectNeighbors(mesh, wordB);
  let intersect = 0;
  neighA.forEach((n) => {
    if (neighB.has(n)) intersect++;
  });
  const unionSize = neighA.size + neighB.size - intersect;
  const neighborhoodOverlap = unionSize > 0 ? intersect / unionSize : 0;

  const aspVecA = ASPECT_ORDER.map((a) => sigA.fundamentalAspectOut[a] ?? 0);
  const aspVecB = ASPECT_ORDER.map((a) => sigB.fundamentalAspectOut[a] ?? 0);
  const aspectAlignment = cosineSimilarity(aspVecA, aspVecB);

  const directionalAsymmetry =
    eAB + eBA > 1e-6 ? Math.abs(eAB - eBA) / (eAB + eBA) : 0;

  return {
    exponentialProximity: Number(exponentialProximity.toFixed(4)),
    harmonicSimilarity: Number(harmonicSimilarity.toFixed(4)),
    neighborhoodOverlap: Number(neighborhoodOverlap.toFixed(4)),
    aspectAlignment: Number(aspectAlignment.toFixed(4)),
    directionalAsymmetry: Number(directionalAsymmetry.toFixed(4)),
  };
}

function extractAnchorProperties(
  mesh: RelationalMeshModel,
  anchors: string[],
  ablatedSet: Set<string>,
  wordIdxMap: Record<string, number>
): RelatedPropertyNode[] {
  const activeAnchors = anchors.filter((a) => !ablatedSet.has(a)).slice(0, 3);
  const targetAnchors = activeAnchors.length > 0 ? activeAnchors : anchors.slice(0, 2);
  const anchorSet = new Set(anchors);
  const results: RelatedPropertyNode[] = [];

  for (const owner of targetAnchors) {
    const candidates = new Map<
      string,
      { pos: PartOfSpeech; aspect: AspectType; score: number }
    >();

    const ownerIdx = wordIdxMap[owner];
    for (const edge of mesh.edges) {
      let candWord: string | null = null;
      let candPos: PartOfSpeech | null = null;
      let dirWeight = 1;

      if (edge.source === owner && edge.target !== owner) {
        candWord = edge.target;
        candPos = edge.targetPos;
        dirWeight = 2.6;
      } else if (edge.target === owner && edge.source !== owner) {
        candWord = edge.source;
        candPos = edge.sourcePos;
        dirWeight = 0.25;
      }

      if (!candWord || !candPos || candPos === 'relator' || anchorSet.has(candWord)) {
        continue;
      }
      if (GENERIC_PROPERTY_STOPWORDS.has(candWord)) continue;

      const aspectPriority =
        edge.aspect === 'modifier' || edge.aspect === 'causal' || edge.aspect === 'instrument'
          ? 1.25
          : edge.aspect === 'genus'
          ? 1.15
          : 0.9;
      const posPriority =
        candPos === 'adjective' ? 1.18 : candPos === 'verb' ? 1.1 : 1.05;
      const candIdx = wordIdxMap[candWord];
      const expOut = ownerIdx !== undefined && candIdx !== undefined ? mesh.exponentialMatrix[ownerIdx]?.[candIdx] ?? 0 : 0;
      const expIn = ownerIdx !== undefined && candIdx !== undefined ? mesh.exponentialMatrix[candIdx]?.[ownerIdx] ?? 0 : 0;
      const expBoost = expOut * 1.3 + expIn * 0.35;

      const score =
        edge.normalizedWeight * dirWeight * aspectPriority * posPriority + expBoost;

      const prev = candidates.get(candWord);
      if (!prev || score > prev.score) {
        candidates.set(candWord, { pos: candPos, aspect: edge.aspect, score });
      }
    }

    const sorted = Array.from(candidates.entries())
      .sort((a, b) => b[1].score - a[1].score)
      .slice(0, 5);

    for (const [word, meta] of sorted) {
      results.push({
        word,
        pos: meta.pos,
        owner,
        aspect: meta.aspect,
        strength: Number(meta.score.toFixed(4)),
      });
    }
  }

  return results;
}

function findSharedMediator(
  mesh: RelationalMeshModel,
  wordIdxMap: Record<string, number>,
  propA: string,
  propB: string,
  excludeSet: Set<string>
): string | null {
  const idxA = wordIdxMap[propA];
  const idxB = wordIdxMap[propB];
  if (idxA === undefined || idxB === undefined) return null;

  let bestWord: string | null = null;
  let bestScore = 0.008;

  for (let mIdx = 0; mIdx < mesh.words.length; mIdx++) {
    const cand = mesh.words[mIdx];
    if (
      cand.pos === 'relator' ||
      cand.word === propA ||
      cand.word === propB ||
      excludeSet.has(cand.word) ||
      GENERIC_PROPERTY_STOPWORDS.has(cand.word)
    ) {
      continue;
    }
    const couplingA = Math.max(
      mesh.exponentialMatrix[idxA]?.[mIdx] ?? 0,
      mesh.exponentialMatrix[mIdx]?.[idxA] ?? 0
    );
    const couplingB = Math.max(
      mesh.exponentialMatrix[idxB]?.[mIdx] ?? 0,
      mesh.exponentialMatrix[mIdx]?.[idxB] ?? 0
    );
    const joint = Math.min(couplingA, couplingB);
    if (joint > bestScore) {
      bestScore = joint;
      bestWord = cand.word;
    }
  }

  return bestWord;
}

function computePropertyProximities(
  mesh: RelationalMeshModel,
  wordIdxMap: Record<string, number>,
  properties: RelatedPropertyNode[],
  anchors: string[]
): PropertyProximityPair[] {
  const pairs: PropertyProximityPair[] = [];
  const seenPairs = new Set<string>();
  const anchorSet = new Set(anchors);

  const distinctOwners = new Set(properties.map((p) => p.owner)).size;

  for (let i = 0; i < properties.length; i++) {
    for (let j = i + 1; j < properties.length; j++) {
      const pA = properties[i];
      const pB = properties[j];
      if (pA.word === pB.word) continue;
      if (distinctOwners >= 2 && pA.owner === pB.owner) continue;

      const pairKey = [pA.word, pB.word].sort().join('::');
      if (seenPairs.has(pairKey)) continue;
      seenPairs.add(pairKey);

      const idxA = wordIdxMap[pA.word];
      const idxB = wordIdxMap[pB.word];
      const sigA = mesh.signatures[pA.word];
      const sigB = mesh.signatures[pB.word];
      if (idxA === undefined || idxB === undefined || !sigA || !sigB) continue;

      const eSum =
        (mesh.exponentialMatrix[idxA]?.[idxB] ?? 0) +
        (mesh.exponentialMatrix[idxB]?.[idxA] ?? 0);
      const exponentialProximity = clamp01(1 - Math.exp(-eSum * 2.8));
      const harmonicSimilarity = cosineSimilarity(sigA.overallHarmonics, sigB.overallHarmonics);

      const primVecA = PRIMITIVE_ORDER.map(
        (id) => sigA.primitiveExpansion.primitives[id]?.score ?? 0
      );
      const primVecB = PRIMITIVE_ORDER.map(
        (id) => sigB.primitiveExpansion.primitives[id]?.score ?? 0
      );
      const primitiveOverlap = cosineSimilarity(primVecA, primVecB);

      const combined =
        0.48 * exponentialProximity + 0.34 * harmonicSimilarity + 0.18 * primitiveOverlap;
      const inverseDistanceWeight = Number(
        (1 / (1 - Math.min(0.95, combined) + 0.15)).toFixed(3)
      );

      const directEdge = mesh.edges.find(
        (e) =>
          (e.source === pA.word && e.target === pB.word) ||
          (e.source === pB.word && e.target === pA.word)
      );

      let bridgeAspect: AspectType | null = directEdge?.aspect ?? null;
      if (!bridgeAspect) {
        let bestAspScore = -1;
        for (const asp of ASPECT_ORDER) {
          const jointAsp =
            (sigA.fundamentalAspectOut[asp] ?? 0) * (sigB.fundamentalAspectOut[asp] ?? 0);
          if (jointAsp > bestAspScore) {
            bestAspScore = jointAsp;
            bridgeAspect = asp;
          }
        }
      }

      const sharedMediator = findSharedMediator(mesh, wordIdxMap, pA.word, pB.word, anchorSet);

      pairs.push({
        propA: pA.word,
        posA: pA.pos,
        ownerA: pA.owner,
        propB: pB.word,
        posB: pB.pos,
        ownerB: pB.owner,
        exponentialProximity: Number(exponentialProximity.toFixed(4)),
        harmonicSimilarity: Number(harmonicSimilarity.toFixed(4)),
        primitiveOverlap: Number(primitiveOverlap.toFixed(4)),
        inverseDistanceWeight,
        bridgeAspect,
        sharedMediator,
      });
    }
  }

  return pairs
    .sort(
      (a, b) =>
        b.inverseDistanceWeight - a.inverseDistanceWeight ||
        b.exponentialProximity - a.exponentialProximity
    )
    .slice(0, 8);
}

function getLexicalTokenPositionMap(parse: QuestionParseResult): Record<string, number> {
  const posMap: Record<string, number> = {};
  parse.groundings.forEach((g) => {
    const primaryTarget = g.targets[0]?.word;
    if (!primaryTarget || posMap[primaryTarget] !== undefined) return;
    const tokIdx = parse.speechTokens.findIndex(
      (t) => t.normal === g.sourceTerm || t.lemma === g.lemma
    );
    if (tokIdx >= 0) {
      posMap[primaryTarget] = tokIdx;
    }
  });
  return posMap;
}

export function computeStructuralInference(params: {
  parse: QuestionParseResult;
  targetMesh: RelationalMeshModel;
  anchors: string[];
  sharedHubs: Array<{ word: string; pos: PartOfSpeech; combinedWeight: number }>;
  enactedPaths: EnactedPath[];
  oppositions: Array<{ word: string; negatedTarget: string; context: string }>;
  ablatedSet: Set<string>;
  liveAwareness?: LiveAwarenessCognitionContext | null;
  traversedRealizedEdges?: AwarenessEnactmentImpact['traversedRealizedEdges'];
}): StructuralInferenceReport {
  const {
    parse,
    targetMesh,
    anchors,
    sharedHubs,
    enactedPaths,
    oppositions,
    ablatedSet,
    liveAwareness,
    traversedRealizedEdges = [],
  } = params;

  const wordIdxMap: Record<string, number> = {};
  targetMesh.words.forEach((w, idx) => {
    wordIdxMap[w.word] = idx;
  });

  const nonAblatedAnchors = anchors.filter((a) => !ablatedSet.has(a));
  const focalA = nonAblatedAnchors[0] ?? anchors[0] ?? '';
  const focalB =
    (nonAblatedAnchors.length >= 2
      ? nonAblatedAnchors[nonAblatedAnchors.length - 1]
      : anchors.find((a) => a !== focalA)) ??
    sharedHubs[0]?.word ??
    targetMesh.signatures[focalA]?.nearestNeighborOverall ??
    '';

  const focalPair: [string, string] | null = focalA && focalB ? [focalA, focalB] : null;
  const nodeProximityMetrics = focalPair
    ? computePairNodeMetrics(targetMesh, wordIdxMap, focalPair[0], focalPair[1])
    : {
        exponentialProximity: 0,
        harmonicSimilarity: 0,
        neighborhoodOverlap: 0,
        aspectAlignment: 0,
        directionalAsymmetry: 0,
      };

  // Subgraph Density around anchors + enacted paths + shared hubs
  const subgraphNodes = new Set<string>(anchors);
  enactedPaths.slice(0, 4).forEach((p) => p.nodes.forEach((n) => subgraphNodes.add(n)));
  sharedHubs.slice(0, 4).forEach((h) => subgraphNodes.add(h.word));
  nonAblatedAnchors.slice(0, 3).forEach((a) => {
    let added = 0;
    for (const e of targetMesh.edges) {
      if (added >= 3) break;
      if (e.source === a && e.targetPos !== 'relator' && !subgraphNodes.has(e.target)) {
        subgraphNodes.add(e.target);
        added++;
      }
    }
  });

  const nodeCount = subgraphNodes.size;
  let edgeCount = 0;
  for (const e of targetMesh.edges) {
    if (e.source !== e.target && subgraphNodes.has(e.source) && subgraphNodes.has(e.target)) {
      edgeCount++;
    }
  }
  const possibleLocalEdges = nodeCount > 1 ? nodeCount * (nodeCount - 1) : 1;
  const localEdgeDensity = edgeCount / possibleLocalEdges;

  const totalN = targetMesh.words.length;
  const nonSelfTotalEdges = targetMesh.edges.filter((e) => e.source !== e.target).length;
  const globalBaselineDensity = totalN > 1 ? nonSelfTotalEdges / (totalN * (totalN - 1)) : 0.001;
  const clusteringRatio = localEdgeDensity / Math.max(1e-6, globalBaselineDensity);
  const meanNodeDegree = nodeCount > 0 ? edgeCount / nodeCount : 0;

  const densityRegime =
    clusteringRatio >= 18 || localEdgeDensity >= 0.18
      ? 'Dense Mechanistic Cluster'
      : clusteringRatio >= 8 || localEdgeDensity >= 0.08
      ? 'Moderately Coupled Field'
      : 'Cross-Domain Sparse Bridge';

  // All 6 Aspect Dimensions & 6x6 Aspect-to-Aspect Coupling Tensor
  const evalAnchors = nonAblatedAnchors.length > 0 ? nonAblatedAnchors : anchors;
  const anchorSigs = evalAnchors
    .map((w) => targetMesh.signatures[w])
    .filter((s): s is NonNullable<typeof s> => Boolean(s));

  const aspectDimensions: AspectChannelInference[] = ASPECT_ORDER.map((aspect) => {
    const meanOut =
      anchorSigs.length > 0
        ? anchorSigs.reduce((sum, s) => sum + (s.fundamentalAspectOut[aspect] ?? 0), 0) /
          anchorSigs.length
        : 0;
    const steered = parse.aspectWeights[aspect] ?? 0;
    const pathHits = enactedPaths
      .slice(0, 3)
      .reduce(
        (cnt, p) => cnt + p.aspects.filter((pa) => pa === aspect).length / Math.max(1, p.aspects.length),
        0
      );
    const weight = clamp01(0.45 * meanOut + 0.35 * steered + 0.2 * Math.min(1, pathHits));

    // Average row of 6x6 aspectToAspectMatrix across anchors
    let bestTargetAspect: AspectType = aspect;
    let bestCoupling = -1;
    for (const tgtAsp of ASPECT_ORDER) {
      const avgCouple =
        anchorSigs.length > 0
          ? anchorSigs.reduce(
              (sum, s) => sum + (s.aspectToAspectMatrix[aspect]?.[tgtAsp] ?? 0),
              0
            ) / anchorSigs.length
          : 0;
      if (avgCouple > bestCoupling) {
        bestCoupling = avgCouple;
        bestTargetAspect = tgtAsp;
      }
    }

    const exemplarSet = new Set<string>();
    for (const a of evalAnchors) {
      for (const e of targetMesh.edges) {
        if (e.aspect === aspect && (e.source === a || e.target === a)) {
          const other = e.source === a ? e.target : e.source;
          if (!evalAnchors.includes(other) && other.length > 1) {
            exemplarSet.add(other);
          }
          if (exemplarSet.size >= 3) break;
        }
      }
      if (exemplarSet.size >= 3) break;
    }

    return {
      aspect,
      weight: Number(weight.toFixed(4)),
      topCoupledTargetAspect: bestTargetAspect,
      couplingStrength: Number(Math.max(0, bestCoupling).toFixed(4)),
      exemplarWords: Array.from(exemplarSet),
    };
  }).sort((a, b) => b.weight - a.weight);

  // POS-to-POS couplings across anchors
  const posCouplings: PosCouplingInference[] = POS_ORDER.flatMap((srcPos) =>
    POS_ORDER.map((tgtPos) => {
      const pair = `${srcPos}->${tgtPos}`;
      const strength =
        anchorSigs.length > 0
          ? anchorSigs.reduce((sum, s) => sum + (s.posPairCoupling[pair] ?? 0), 0) /
            anchorSigs.length
          : 0;
      return {
        pair: `${srcPos}→${tgtPos}`,
        sourcePos: srcPos,
        targetPos: tgtPos,
        strength: Number(strength.toFixed(4)),
      };
    })
  )
    .filter((p) => p.strength > 0)
    .sort((a, b) => b.strength - a.strength)
    .slice(0, 6);

  // 6 Evaluative Dependency Dimensions aggregated across statement anchors
  const dependencyDimensions: DependencyDimensionScore[] = DEPENDENCY_DIM_ORDER.map(
    (dim: DependencyDimensionKey) => {
      const score =
        anchorSigs.length > 0
          ? anchorSigs.reduce(
              (sum, s) => sum + (s.primitiveExpansion.multiDimProfile[dim] ?? 0),
              0
            ) / anchorSigs.length
          : 0;
      return {
        id: dim,
        label: DEPENDENCY_DIM_META[dim].label,
        score: Number(score.toFixed(4)),
      };
    }
  ).sort((a, b) => b.score - a.score);

  // All 12 Relational Primitives aggregated across statement anchors
  const activePrimitives: PrimitiveDimensionScore[] = PRIMITIVE_ORDER.map(
    (prim: RelationalPrimitiveId) => {
      const score =
        anchorSigs.length > 0
          ? anchorSigs.reduce(
              (sum, s) => sum + (s.primitiveExpansion.primitives[prim]?.score ?? 0),
              0
            ) / anchorSigs.length
          : 0;
      return {
        id: prim,
        label: PRIMITIVE_META[prim].label,
        score: Number(score.toFixed(4)),
      };
    }
  ).sort((a, b) => b.score - a.score);

  // Exponential Emergence by Walk Order k = 1..maxOrder
  const subIndices = Array.from(subgraphNodes)
    .map((w) => wordIdxMap[w])
    .filter((i): i is number => i !== undefined);

  const exponentialEmergence: OrderEmergencePoint[] = targetMesh.orderMatrices.map(
    (mat, kIdx) => {
      const order = kIdx + 1;
      let interAnchorWeight = 0;
      if (focalPair) {
        const iA = wordIdxMap[focalPair[0]];
        const iB = wordIdxMap[focalPair[1]];
        if (iA !== undefined && iB !== undefined) {
          interAnchorWeight = (mat[iA]?.[iB] ?? 0) + (mat[iB]?.[iA] ?? 0);
        }
      }

      let totalSubFlow = 0;
      for (const u of subIndices) {
        for (const v of subIndices) {
          if (u !== v) totalSubFlow += mat[u]?.[v] ?? 0;
        }
      }
      const clusterFlow = subIndices.length > 0 ? totalSubFlow / subIndices.length : 0;

      const dominantChannel =
        order === 1
          ? 'Direct 1-hop definition'
          : order === 2
          ? '2-hop property / hub mediation'
          : order === 3
          ? '3-hop causal / molecular cascade'
          : 'Deep cyclic field closure';

      return {
        order,
        interAnchorWeight: Number(interAnchorWeight.toFixed(4)),
        clusterFlow: Number(clusterFlow.toFixed(4)),
        dominantChannel,
      };
    }
  );

  let peakEmergenceOrder = 1;
  let peakScore = -1;
  for (const pt of exponentialEmergence) {
    const score = pt.interAnchorWeight > 0 ? pt.interAnchorWeight : pt.clusterFlow * 0.25;
    if (score > peakScore) {
      peakScore = score;
      peakEmergenceOrder = pt.order;
    }
  }

  // Related Properties & THEIR Proximities
  const relatedProperties = extractAnchorProperties(targetMesh, anchors, ablatedSet, wordIdxMap);
  const propertyProximities = computePropertyProximities(
    targetMesh,
    wordIdxMap,
    relatedProperties,
    anchors
  );

  // Linguistic Rule Inverse Proximity Patterning
  const inverseProximityPatterns: InverseProximityPattern[] = [];
  const tokenPosMap = getLexicalTokenPositionMap(parse);

  // Rule 1: Privative Boundary Collapse ("not X" / "without X")
  if (ablatedSet.size > 0 && focalA) {
    const ablatedWord = Array.from(ablatedSet)[0];
    const ablMetrics = computePairNodeMetrics(targetMesh, wordIdxMap, focalA, ablatedWord);
    const invWeight = Number(
      (1 / (1 - Math.min(0.92, Math.max(ablMetrics.exponentialProximity, ablMetrics.harmonicSimilarity)) + 0.15)).toFixed(2)
    );
    inverseProximityPatterns.push({
      ruleName: 'Privative Boundary Collapse',
      linguisticCue: `Negation/privative rule ablates "${ablatedWord}" from "${focalA}"`,
      lexicalSlotDistance:
        tokenPosMap[focalA] !== undefined && tokenPosMap[ablatedWord] !== undefined
          ? Math.abs(tokenPosMap[focalA] - tokenPosMap[ablatedWord])
          : 2,
      structuralProximity: ablMetrics.exponentialProximity,
      inverseProximityScore: invWeight,
      anchorsInvolved: [focalA, ablatedWord],
      insight: `Although surface phrasing separates or negates "${ablatedWord}", its high inverse structural proximity (${invWeight}×) to "${focalA}" reveals that "${ablatedWord}" is a boundary condition governing whether "${focalA}" propagates or fails.`,
    });
  }

  // Rule 2: Polarity Inversion Paradox (high shared property/harmonic similarity despite explicit contrast/negation)
  if (oppositions.length > 0 || parse.hasComparison || parse.isNegated) {
    const opp = oppositions[0];
    if (opp && focalPair && !ablatedSet.has(opp.negatedTarget)) {
      const oppMetrics = computePairNodeMetrics(targetMesh, wordIdxMap, focalPair[0], focalPair[1]);
      const sharedTerm = sharedHubs[0]?.word ?? propertyProximities[0]?.sharedMediator ?? 'shared field';
      const inverseScore = Number(
        (
          (oppMetrics.harmonicSimilarity + 0.25) /
          Math.max(0.15, 1 - oppMetrics.harmonicSimilarity + 0.15)
        ).toFixed(2)
      );
      inverseProximityPatterns.push({
        ruleName: 'Polarity Inversion Paradox',
        linguisticCue: `Definitional opposition on "${opp.word}" (not ${opp.negatedTarget})`,
        lexicalSlotDistance:
          tokenPosMap[focalPair[0]] !== undefined && tokenPosMap[focalPair[1]] !== undefined
            ? Math.abs(tokenPosMap[focalPair[0]] - tokenPosMap[focalPair[1]])
            : 2,
        structuralProximity: oppMetrics.harmonicSimilarity,
        inverseProximityScore: inverseScore,
        anchorsInvolved: Array.from(new Set([focalPair[0], focalPair[1], opp.word])),
        insight: `Although "${opp.word}" explicitly enforces polarity inversion ("not ${opp.negatedTarget}"), the underlying nodes still exhibit ${(
          oppMetrics.harmonicSimilarity * 100
        ).toFixed(0)}% harmonic similarity converging via "${sharedTerm}"—proving opposition occurs within a shared physical interface.`,
      });
    }
  }

  // Rule 3: Latent Bridge Resonance (distant or unlinked anchors bridged by unmentioned high inverse-proximity hub/property)
  if (focalPair) {
    const slotDist =
      tokenPosMap[focalPair[0]] !== undefined && tokenPosMap[focalPair[1]] !== undefined
        ? Math.abs(tokenPosMap[focalPair[0]] - tokenPosMap[focalPair[1]])
        : 2;
    const directOrder1 = exponentialEmergence[0]?.interAnchorWeight ?? 0;
    const multiHopWeight = exponentialEmergence
      .slice(1)
      .reduce((acc, pt) => acc + pt.interAnchorWeight, 0);
    const bestPath = enactedPaths[0];
    const unmentionedBridge =
      bestPath?.nodes.find((n) => !anchors.includes(n) && n !== focalPair[0] && n !== focalPair[1]) ??
      propertyProximities[0]?.sharedMediator ??
      sharedHubs.find((h) => h.word !== focalPair[0] && h.word !== focalPair[1])?.word;

    if (
      unmentionedBridge &&
      (directOrder1 < 0.04 || multiHopWeight > directOrder1 * 0.25 || slotDist >= 2)
    ) {
      const topPropPair = propertyProximities[0];
      const bridgeProximity = topPropPair
        ? Math.max(nodeProximityMetrics.exponentialProximity, topPropPair.exponentialProximity)
        : nodeProximityMetrics.exponentialProximity;
      const inverseScore = Number((1 / (1 - Math.min(0.92, bridgeProximity) + 0.18)).toFixed(2));
      inverseProximityPatterns.push({
        ruleName: 'Latent Bridge Resonance',
        linguisticCue: `${parse.intentLabel} spans ${slotDist} surface token steps without naming "${unmentionedBridge}"`,
        lexicalSlotDistance: slotDist,
        structuralProximity: Number(bridgeProximity.toFixed(3)),
        inverseProximityScore: inverseScore,
        anchorsInvolved: [focalPair[0], unmentionedBridge, focalPair[1]],
        insight:
          directOrder1 < 0.01
            ? `"${focalPair[0]}" and "${focalPair[1]}" have no direct 1-hop overlap (k=1: ${directOrder1.toFixed(
                3
              )}), converging across higher-order walks via the unstated bridge "${unmentionedBridge}"${
                topPropPair ? ` (coupling properties "${topPropPair.propA}" ↔ "${topPropPair.propB}")` : ''
              }.`
            : `Beyond 1-hop mention (k=1: ${directOrder1.toFixed(
                3
              )}), multi-hop exponential pathways (k≥2: ${multiHopWeight.toFixed(
                3
              )}) route mechanistic coupling between "${focalPair[0]}" and "${focalPair[1]}" through the unstated bridge "${unmentionedBridge}"${
                topPropPair ? ` (linking "${topPropPair.propA}" ↔ "${topPropPair.propB}")` : ''
              }.`,
      });
    }
  }

  // Rule 4: Asymmetric Directional Gradient (bidirectional flux imbalance between linguistic Subject and Object/Property)
  if (focalPair && nodeProximityMetrics.directionalAsymmetry >= 0.35) {
    const iA = wordIdxMap[focalPair[0]];
    const iB = wordIdxMap[focalPair[1]];
    const fwd = iA !== undefined && iB !== undefined ? targetMesh.exponentialMatrix[iA]?.[iB] ?? 0 : 0;
    const rev = iA !== undefined && iB !== undefined ? targetMesh.exponentialMatrix[iB]?.[iA] ?? 0 : 0;
    const dominantDir = fwd >= rev ? `${focalPair[0]} → ${focalPair[1]}` : `${focalPair[1]} → ${focalPair[0]}`;
    const asymScore = Number((1 / (1 - nodeProximityMetrics.directionalAsymmetry + 0.25)).toFixed(2));
    inverseProximityPatterns.push({
      ruleName: 'Asymmetric Directional Gradient',
      linguisticCue: `Clause syntax frames ${focalPair[0]} → ${focalPair[1]} (asymmetry ${(
        nodeProximityMetrics.directionalAsymmetry * 100
      ).toFixed(0)}%)`,
      lexicalSlotDistance: 1,
      structuralProximity: nodeProximityMetrics.exponentialProximity,
      inverseProximityScore: asymScore,
      anchorsInvolved: [focalPair[0], focalPair[1]],
      insight: `Exponential flow is strongly directional along ${dominantDir} (${(
        nodeProximityMetrics.directionalAsymmetry * 100
      ).toFixed(0)}% asymmetry): one term presupposes the other definitionally while the reverse unfolds through multi-hop causal/aspect mechanisms.`,
    });
  }

  // Rule 5: Dense Cluster Convergence
  if (clusteringRatio >= 7 || (propertyProximities[0]?.inverseDistanceWeight ?? 0) >= 2.0) {
    const topPP = propertyProximities[0];
    inverseProximityPatterns.push({
      ruleName: 'Dense Cluster Convergence',
      linguisticCue: `${parse.clauseStructure.clauses.length} clause(s) condense into ${clusteringRatio.toFixed(1)}× baseline density`,
      lexicalSlotDistance: Math.max(1, parse.groundings.length),
      structuralProximity: Number(clamp01(localEdgeDensity * 3).toFixed(3)),
      inverseProximityScore: Number(Math.min(9.9, Math.max(1.5, clusteringRatio / 4)).toFixed(2)),
      anchorsInvolved: evalAnchors.slice(0, 3),
      insight: `Across ${nodeCount} interconnected concepts (${edgeCount} directed links), local density runs ${clusteringRatio.toFixed(
        1
      )}× above global mesh baseline${
        topPP
          ? `, tightly binding "${topPP.propA}" and "${topPP.propB}" (inv-dist ${topPP.inverseDistanceWeight}×)`
          : ''
      }.`,
    });
  }

  // Formulate Explicit Structural Conclusions
  const conclusions: StructuralConclusion[] = [];
  const topAspect = aspectDimensions[0];
  const secondAspect = aspectDimensions[1];
  const topPrim = activePrimitives[0];
  const topDim = dependencyDimensions[0];
  const topPos = posCouplings[0];

  // Conclusion 1: Node Proximity & Multi-Order Exponential Emergence
  if (focalPair) {
    const [nA, nB] = focalPair;
    const peakPt = exponentialEmergence[peakEmergenceOrder - 1];
    conclusions.push({
      kind: 'exponential',
      title: 'Exponential Order & Node Proximity',
      statement:
        peakEmergenceOrder === 1
          ? `"${nA}" and "${nB}" couple directly at walk order k=1 (e^(αA) proximity ${(
              nodeProximityMetrics.exponentialProximity * 100
            ).toFixed(0)}%, harmonic similarity ${(
              nodeProximityMetrics.harmonicSimilarity * 100
            ).toFixed(0)}%), establishing an immediate definitional link.`
          : `"${nA}" and "${nB}" synchronize most strongly at walk order k=${peakEmergenceOrder} (${peakPt?.dominantChannel ?? 'multi-hop path'}), reaching ${(
              nodeProximityMetrics.exponentialProximity * 100
            ).toFixed(0)}% exponential proximity and ${(
              nodeProximityMetrics.harmonicSimilarity * 100
            ).toFixed(0)}% harmonic similarity${
              enactedPaths[0] ? ` along ${enactedPaths[0].nodes.join(' → ')}` : ''
            }.`,
      confidence: Number(
        clamp01(
          0.5 +
            0.3 * Math.max(nodeProximityMetrics.exponentialProximity, nodeProximityMetrics.harmonicSimilarity) +
            0.2 * Math.min(1, peakEmergenceOrder / 3)
        ).toFixed(2)
      ),
      evidence: `k_peak=${peakEmergenceOrder} · ExpProx=${(
        nodeProximityMetrics.exponentialProximity * 100
      ).toFixed(0)}% · HarmSim=${(nodeProximityMetrics.harmonicSimilarity * 100).toFixed(0)}% · Asym=${(
        nodeProximityMetrics.directionalAsymmetry * 100
      ).toFixed(0)}%`,
    });
  }

  // Conclusion 2: Density & All-Aspect Tensor Dimensionality
  if (topAspect) {
    conclusions.push({
      kind: 'density',
      title: 'Subgraph Density & Aspect Tensor Coupling',
      statement: `The inquiry engages a ${densityRegime.toLowerCase()} (${nodeCount} nodes, ${edgeCount} links, ${clusteringRatio.toFixed(
        1
      )}× baseline density) led by the ${topAspect.aspect} dimension (${(
        topAspect.weight * 100
      ).toFixed(0)}%) cross-coupling with ${topAspect.topCoupledTargetAspect} (${(
        topAspect.couplingStrength * 100
      ).toFixed(0)}% tensor strength)${
        topPos ? ` via ${topPos.pair} transduction` : ''
      }.`,
      confidence: Number(clamp01(0.58 + Math.min(0.35, clusteringRatio / 50)).toFixed(2)),
      evidence: `Density ${(localEdgeDensity * 100).toFixed(1)}% (${clusteringRatio.toFixed(
        1
      )}×) · ${topAspect.aspect}→${topAspect.topCoupledTargetAspect}${
        secondAspect ? ` · #2 ${secondAspect.aspect}` : ''
      }`,
    });
  }

  // Conclusion 3: Related Properties & THEIR Proximity
  if (propertyProximities.length > 0) {
    const pp = propertyProximities[0];
    conclusions.push({
      kind: 'property-field',
      title: 'Related Property Field Proximity',
      statement: `Evaluating the neighbors of the anchored terms reveals that "${pp.propA}" (${pp.ownerA}'s ${pp.posA}) and "${pp.propB}" (${pp.ownerB}'s ${pp.posB}) exhibit ${(
        pp.exponentialProximity * 100
      ).toFixed(0)}% mutual exponential proximity and ${(
        pp.harmonicSimilarity * 100
      ).toFixed(0)}% harmonic alignment${
        pp.sharedMediator ? `—converging through "${pp.sharedMediator}"` : ''
      }${pp.bridgeAspect ? ` on the ${pp.bridgeAspect} channel` : ''}.`,
      confidence: Number(clamp01(0.55 + pp.exponentialProximity * 0.4).toFixed(2)),
      evidence: `InvDist=${pp.inverseDistanceWeight}× · PrimOverlap=${(
        pp.primitiveOverlap * 100
      ).toFixed(0)}%${pp.sharedMediator ? ` · Mediator=${pp.sharedMediator}` : ''}`,
    });
  }

  // Conclusion 4: Linguistic Rule Inverse Proximity Insight & Multidimensional Primitives
  if (inverseProximityPatterns.length > 0) {
    const topPat = inverseProximityPatterns[0];
    conclusions.push({
      kind: 'inverse-pattern',
      title: `Rule Insight: ${topPat.ruleName}`,
      statement: `${topPat.insight}${
        topPrim && topDim
          ? ` Multidimensionally, this resolves through ${topPrim.label.toLowerCase()} (${(
              topPrim.score * 100
            ).toFixed(0)}%) inside the ${topDim.label.toLowerCase()} dimension.`
          : ''
      }`,
      confidence: Number(clamp01(0.62 + Math.min(0.3, topPat.inverseProximityScore / 15)).toFixed(2)),
      evidence: `Rule: ${topPat.ruleName} · InvProx=${topPat.inverseProximityScore}× · Prim=${topPrim?.label ?? 'Presence'}`,
    });
  }

  // Deep Scoped Mechanism Decomposition & All Exponential Interactive Factors (k=1..maxOrder)
  const { scopedMechanisms, exponentialFactors, scopeDepthSummary } =
    computeScopedMechanismsAndExponentialFactors({
      targetMesh,
      anchors,
      ablatedSet,
      enactedPaths,
      sharedHubs,
      wordIdxMap,
    });

  // Conclusion 5: Scoped Mechanism & Multi-Order Exponential Factor Field
  if (scopedMechanisms.length > 0) {
    const leadMech = scopedMechanisms[0];
    const higherOrderSample = exponentialFactors
      .filter((f) => f.peakOrder >= 2)
      .slice(0, 4)
      .map((f) => `"${f.word}" (k=${f.peakOrder})`);
    conclusions.push({
      kind: 'scoped-mechanism',
      title: `In-Scope Mechanism: "${leadMech.word}" & Exponential Field`,
      statement: `${leadMech.inScopeMechanics}${
        leadMech.ablationImpact ? ` ${leadMech.ablationImpact}` : ''
      }${
        higherOrderSample.length > 0
          ? ` Across multi-hop exponential walks, ${higherOrderSample.join(', ')} co-couple across the surrounding interactive web.`
          : ''
      }`,
      confidence: Number(clamp01(0.68 + Math.min(0.28, scopedMechanisms.length * 0.05)).toFixed(2)),
      evidence: `Mechanisms: ${scopedMechanisms
        .slice(0, 3)
        .map((m) => m.word)
        .join(', ')} · ExpFactors=${exponentialFactors.length} (k=1..${targetMesh.orderMatrices.length})`,
    });
  }

  // Conclusion 6: Memory-Formed Realization Bridges & Self-DAMP Awareness Steering
  if (liveAwareness && liveAwareness.formedConnections.length > 0) {
    const anchorSet = new Set(anchors);
    const matchingConns = liveAwareness.formedConnections.filter(
      (c) =>
        anchorSet.has(c.sourceWord) ||
        anchorSet.has(c.targetWord) ||
        subgraphNodes.has(c.sourceWord) ||
        subgraphNodes.has(c.targetWord)
    );
    const leadConns = (
      matchingConns.length > 0 ? matchingConns : liveAwareness.formedConnections
    ).slice(-3);
    const traversedNote =
      traversedRealizedEdges.length > 0
        ? ` Path traversal crossed virtual realized edge(s) ${traversedRealizedEdges
            .map((e) => `"${e.source} ↔ ${e.target}" (${e.aspect})`)
            .join(', ')}.`
        : '';
    conclusions.push({
      kind: 'awareness-realization',
      title: `Self-DAMP Realization Bridge (${liveAwareness.formedConnections.length} Links · +${(
        liveAwareness.selfDampModel.modulationGain * 100
      ).toFixed(0)}% Gain)`,
      statement: `Active autonomous thinking formed ${
        liveAwareness.formedConnections.length
      } multidimensional realization link(s) anchored in Self-DAMP (${(
        liveAwareness.selfDampModel.selfAnchorCoherence * 100
      ).toFixed(0)}% coherence, ${
        liveAwareness.selfDampModel.dimensionalSpan
      } dimensions), led by ${leadConns
        .map((c) => `${c.sourceMesh}:${c.sourceWord} ↔ ${c.targetMesh}:${c.targetWord}`)
        .join(' & ')}.${traversedNote}`,
      confidence: Number(
        clamp01(0.62 + liveAwareness.selfDampModel.selfAnchorCoherence * 0.34).toFixed(2)
      ),
      evidence: `Self-DAMP=${liveAwareness.selfDampModel.dimensionalSpan}D · Gain=+${(
        liveAwareness.selfDampModel.modulationGain * 100
      ).toFixed(0)}% · Traversed=${traversedRealizedEdges.length}`,
    });
  }

  // Conclusion 7: Self-Analysis Accumulation & Learned Disposition Shift
  if (liveAwareness && (liveAwareness.latestSelfAnalysis || liveAwareness.latestLearned)) {
    const disp = liveAwareness.disposition;
    const lrn = liveAwareness.latestLearned;
    const sa = liveAwareness.latestSelfAnalysis;
    conclusions.push({
      kind: 'self-analysis-accumulation',
      title: `Accumulated Disposition (${disp.epistemicPosture} · ${disp.selfAnalysisCount} Self-Analyses)`,
      statement: `${lrn ? `Responding from last learned insight ("${lrn.learnedSummary}"). ` : ''}${
        sa ? sa.finding : disp.lastSelfAnalysisSummary
      } Accumulated disposition now steers next behavior toward "${
        sa?.recommendedNextBehavior ?? liveAwareness.autonomousBehWord
      }" across ${disp.knowledgeCount} learned entry/entries.`,
      confidence: Number(
        clamp01(0.58 + disp.cumulativeSelfAnalysisScore * 0.38).toFixed(2)
      ),
      evidence: `Posture=${disp.epistemicPosture} · NextBeh=${
        sa?.recommendedNextBehavior ?? liveAwareness.autonomousBehWord
      } · SelfScore=${(disp.cumulativeSelfAnalysisScore * 100).toFixed(0)}%`,
    });
  }

  const summaryLine =
    conclusions.length > 0
      ? `${densityRegime} (${clusteringRatio.toFixed(1)}×) · Peak k=${peakEmergenceOrder} · ${
          topAspect?.aspect ?? 'causal'
        }→${topAspect?.topCoupledTargetAspect ?? 'instrument'}${
          scopedMechanisms[0] ? ` · Scope[${scopedMechanisms[0].word}]` : ''
        }${
          propertyProximities[0]
            ? ` · Props ${propertyProximities[0].propA}↔${propertyProximities[0].propB}`
            : ''
        }${
          liveAwareness && liveAwareness.formedConnections.length > 0
            ? ` · Realized=${liveAwareness.formedConnections.length}`
            : ''
        }`
      : 'Closed-field structural inference active.';

  return {
    nodeProximity: {
      focalPair,
      ...nodeProximityMetrics,
    },
    subgraphDensity: {
      nodeCount,
      edgeCount,
      localEdgeDensity: Number(localEdgeDensity.toFixed(4)),
      globalBaselineDensity: Number(globalBaselineDensity.toFixed(5)),
      clusteringRatio: Number(clusteringRatio.toFixed(2)),
      meanNodeDegree: Number(meanNodeDegree.toFixed(2)),
      densityRegime,
    },
    aspectDimensions,
    posCouplings,
    dependencyDimensions,
    activePrimitives,
    exponentialEmergence,
    peakEmergenceOrder,
    relatedProperties,
    propertyProximities,
    inverseProximityPatterns,
    scopedMechanisms,
    exponentialFactors,
    scopeDepthSummary,
    conclusions,
    summaryLine,
  };
}

/**
 * Modulates a computed StructuralInferenceReport using the DAMP connective algorithmic profile
 * when DAMP relevance gating deems it applicable (prior references, boundary modulation, or
 * strong cross-mesh Identity relativity bridging).
 */
export function applyDampModulationToInference(
  report: StructuralInferenceReport,
  dampProfile: DampProfileResult
): StructuralInferenceReport {
  const { relevance, contextContinuance, connectivePaths, componentRelativities } = dampProfile;
  if (!relevance.isRelevant || !relevance.appliedToOutputs.includes('inference')) {
    return report;
  }

  const modWeights = contextContinuance.modulatedAspectWeights;
  const blendFactor = contextContinuance.referencesResolved.length > 0 ? 0.32 : 0.2;
  const modulatedAspectDimensions = report.aspectDimensions
    .map((dim) => {
      const modW = modWeights[dim.aspect] ?? dim.weight;
      const nextWeight = Number(
        clamp01((1 - blendFactor) * dim.weight + blendFactor * modW).toFixed(4)
      );
      return {
        ...dim,
        weight: nextWeight,
      };
    })
    .sort((a, b) => b.weight - a.weight);

  const spine = connectivePaths[0];
  const idNode = componentRelativities.find((c) => c.meshId === 'identity');
  const firstRef = contextContinuance.referencesResolved[0];
  const deltaPct = `${relevance.coherenceDeltaVsPrior >= 0 ? '+' : ''}${(
    relevance.coherenceDeltaVsPrior * 100
  ).toFixed(0)}%`;

  const dampConclusionStatement = firstRef
    ? `DAMP connective profile binds Turn ${firstRef.priorTurnIndex + 1} ("${
        firstRef.carriedIdentityEntity
      }") into "${idNode?.focusNode ?? 'identity'}" via ${
        relevance.dominantBridge.fromMesh
      }[${relevance.dominantBridge.fromNode}] —(${
        relevance.dominantBridge.dampOperator
      })→ ${relevance.dominantBridge.toMesh}[${relevance.dominantBridge.toNode}] (${(
        relevance.dominantBridge.weight * 100
      ).toFixed(0)}% Identity relativity, Δcoherence ${deltaPct}), steering ${
        modulatedAspectDimensions[0]?.aspect ?? 'causal'
      } inference.`
    : `Across the strictly acyclic 6-mesh DAG (${
        spine ? `${(spine.totalWeight * 100).toFixed(0)}% spine relativity` : 'verified 0 cycles'
      }), ${relevance.dominantBridge.fromMesh}[${
        relevance.dominantBridge.fromNode
      }] couples into ${relevance.dominantBridge.toMesh}[${
        relevance.dominantBridge.toNode
      }] via "${relevance.dominantBridge.dampOperator}" (${(
        relevance.dominantBridge.weight * 100
      ).toFixed(0)}% Identity relativity), prioritizing ${
        modulatedAspectDimensions[0]?.aspect ?? 'causal'
      } alignment.`;

  const dampConclusion: StructuralConclusion = {
    kind: 'damp-relativity',
    title: `DAMP Connective Relativity (${(relevance.relevanceScore * 100).toFixed(0)}% active)`,
    statement: dampConclusionStatement,
    confidence: Number(
      clamp01(0.55 + relevance.relevanceScore * 0.42).toFixed(2)
    ),
    evidence: `${relevance.dominantBridge.fromMesh}→${relevance.dominantBridge.toMesh} (${(
      relevance.dominantBridge.weight * 100
    ).toFixed(0)}%) · Cont=${(contextContinuance.continuityScore * 100).toFixed(0)}% · Top=${
      modulatedAspectDimensions[0]?.aspect ?? 'causal'
    }`,
  };

  return {
    ...report,
    aspectDimensions: modulatedAspectDimensions,
    conclusions: [...report.conclusions, dampConclusion],
    summaryLine: `${report.summaryLine} · DAMP ${(relevance.relevanceScore * 100).toFixed(0)}% (${
      relevance.dominantBridge.dampOperator
    })`,
  };
}
