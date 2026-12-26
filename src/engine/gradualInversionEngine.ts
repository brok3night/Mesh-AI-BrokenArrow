import { ASPECT_META, ASPECT_ORDER, POS_META, POS_ORDER } from '../data/closedLexicon';
import { BEHAVIORS_LEXICON } from '../data/behaviorsLexicon';
import { getDefaultBehaviorsMesh, scoreDefinitionalWordForBehavior } from './behaviorsEngine';
import {
  DEPENDENCY_DIM_META,
  DEPENDENCY_DIM_ORDER,
  PRIMITIVE_META,
  PRIMITIVE_ORDER,
} from './relationalPrimitives';
import {
  AspectType,
  DependencyDimensionKey,
  PartOfSpeech,
  RelationalMeshModel,
  RelationalPrimitiveId,
  WordSignature,
} from '../types/lexicon';
import {
  BehavioralInversionBridge,
  GradualInversionResult,
  GradualInversionStage,
  OpposingMatrixCell,
  OpposingSignatureEntry,
  PosInversionBridge,
  PrimitiveInversionBridge,
  VariableRelationalDimension,
} from '../types/inversion';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function clamp01(v: number): number {
  return clamp(v, 0, 1);
}

function cosine(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  const denom = Math.sqrt(na) * Math.sqrt(nb);
  return denom > 1e-9 ? clamp(dot / denom, -1, 1) : 0;
}

const ASPECT_DUAL_MAP: Record<AspectType, AspectType> = {
  genus: 'causal',
  causal: 'genus',
  actant: 'instrument',
  instrument: 'actant',
  modifier: 'relator',
  relator: 'modifier',
};

const POS_DUAL_MAP: Record<PartOfSpeech, PartOfSpeech> = {
  noun: 'verb',
  verb: 'noun',
  adjective: 'relator',
  relator: 'adjective',
};

const PRIMITIVE_DUAL_MAP: Record<RelationalPrimitiveId, RelationalPrimitiveId> = {
  presence: 'absence',
  absence: 'presence',
  division: 'union',
  union: 'division',
  duality: 'recursion',
  recursion: 'duality',
  causation: 'dependence',
  dependence: 'causation',
  reciprocity: 'hierarchy',
  hierarchy: 'reciprocity',
  mediation: 'equivalence',
  equivalence: 'mediation',
};

const DEPENDENCY_DUAL_MAP: Record<DependencyDimensionKey, DependencyDimensionKey> = {
  direct: 'exponential',
  exponential: 'direct',
  aspectTensor: 'posTransduction',
  posTransduction: 'aspectTensor',
  cyclicReturn: 'stationaryField',
  stationaryField: 'cyclicReturn',
};

const BEHAVIOR_POLARITY_DUAL: Record<
  'unifying' | 'bridging' | 'differentiating' | 'cyclic' | 'privative',
  'unifying' | 'bridging' | 'differentiating' | 'cyclic' | 'privative'
> = {
  unifying: 'privative',
  privative: 'unifying',
  bridging: 'differentiating',
  differentiating: 'bridging',
  cyclic: 'differentiating',
};

/**
 * Extracts a 34-dimensional normalized relational basis vector for any word + targetAspect
 * anchored across all model-based starting points:
 *  [0..5]   Aspect-to-Aspect transitions from targetAspect
 *  [6..9]   POS fundamental+exponential distributions
 *  [10..21] 12 Relational Primitive Fundamentals
 *  [22..27] 6 Dependency Dimensions
 *  [28..32] 5 Behavioral Polarity Postures (unifying, bridging, differentiating, cyclic, privative)
 */
function buildWordRelationalVector(
  sig: WordSignature,
  focusAspect: AspectType
): number[] {
  const aspRow = sig.aspectToAspectMatrix[focusAspect];
  const aspTotal = ASPECT_ORDER.reduce((s, a) => s + (aspRow?.[a] ?? 0), 0);
  const aspectVec = ASPECT_ORDER.map((a) => {
    const rowShare = aspTotal > 1e-6 ? (aspRow?.[a] ?? 0) / aspTotal : sig.fundamentalAspectOut[a] ?? 1 / 6;
    const revShare = sig.aspectToAspectMatrix[a]?.[focusAspect] ?? 0;
    return clamp01(rowShare * 0.72 + Math.min(1, revShare * 2.5) * 0.28);
  });

  const posVec = POS_ORDER.map((p) => {
    const fund = sig.fundamentalPosOut[p] ?? 0;
    const exp = sig.exponentialPosOut[p] ?? 0;
    return clamp01(0.45 * fund + 0.55 * exp);
  });

  const primVec = PRIMITIVE_ORDER.map((p) => clamp01(sig.primitiveExpansion.primitives[p]?.score ?? 0));
  const depVec = DEPENDENCY_DIM_ORDER.map((d) => clamp01(sig.primitiveExpansion.multiDimProfile[d] ?? 0));

  const pMap = sig.primitiveExpansion.primitives;
  const behPostures = [
    clamp01(0.55 * (pMap.union?.score ?? 0) + 0.45 * (pMap.presence?.score ?? 0)), // unifying
    clamp01(0.6 * (pMap.mediation?.score ?? 0) + 0.4 * (pMap.causation?.score ?? 0)), // bridging
    clamp01(0.55 * (pMap.duality?.score ?? 0) + 0.45 * (pMap.division?.score ?? 0)), // differentiating
    clamp01(0.6 * (pMap.recursion?.score ?? 0) + 0.4 * (pMap.reciprocity?.score ?? 0)), // cyclic
    clamp01(0.6 * (pMap.absence?.score ?? 0) + 0.4 * (pMap.division?.score ?? 0)), // privative
  ];

  return [...aspectVec, ...posVec, ...primVec, ...depVec, ...behPostures];
}

/**
 * Constructs the structured dual-inverted target vector at full gamma = 1.0,
 * permuting opposing poles across Aspect, POS, Primitives, Dependency, and Behavioral postures.
 */
function buildInvertedBasisVector(primaryVec: number[]): number[] {
  const aspectInv = ASPECT_ORDER.map((a) => {
    const dualIdx = ASPECT_ORDER.indexOf(ASPECT_DUAL_MAP[a]);
    return primaryVec[dualIdx];
  });
  const posInv = POS_ORDER.map((p) => {
    const dualIdx = POS_ORDER.indexOf(POS_DUAL_MAP[p]);
    return primaryVec[6 + dualIdx];
  });
  const primInv = PRIMITIVE_ORDER.map((p) => {
    const dualIdx = PRIMITIVE_ORDER.indexOf(PRIMITIVE_DUAL_MAP[p]);
    return primaryVec[10 + dualIdx];
  });
  const depInv = DEPENDENCY_DIM_ORDER.map((d) => {
    const dualIdx = DEPENDENCY_DIM_ORDER.indexOf(DEPENDENCY_DUAL_MAP[d]);
    return primaryVec[22 + dualIdx];
  });
  const behKeys: Array<'unifying' | 'bridging' | 'differentiating' | 'cyclic' | 'privative'> = [
    'unifying',
    'bridging',
    'differentiating',
    'cyclic',
    'privative',
  ];
  const behInv = behKeys.map((b) => {
    const dualIdx = behKeys.indexOf(BEHAVIOR_POLARITY_DUAL[b]);
    return primaryVec[28 + dualIdx];
  });

  return [...aspectInv, ...posInv, ...primInv, ...depInv, ...behInv];
}

function interpolateVector(a: number[], b: number[], gamma: number): number[] {
  const g = clamp01(gamma);
  return a.map((va, idx) => va * (1 - g) + b[idx] * g);
}

function multiplyMatrices(a: number[][], b: number[][]): number[][] {
  const n = a.length;
  const out = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < n; k++) {
      const aik = a[i][k];
      if (aik === 0) continue;
      for (let j = 0; j < n; j++) {
        out[i][j] += aik * b[k][j];
      }
    }
  }
  return out;
}

function frobeniusNorm(m: number[][]): number {
  let sum = 0;
  for (let i = 0; i < m.length; i++) {
    for (let j = 0; j < m[i].length; j++) {
      sum += m[i][j] * m[i][j];
    }
  }
  return Math.sqrt(sum);
}

/**
 * Computes a Gradual Inversion & Exponentially Expanding Opposing Signature Matrix
 * around `focusWord` and any chosen reasoning aspect `focusAspect`, leveraging:
 *  - Fundamental Behavioral Operators (Behaviors Mesh),
 *  - Parts of Speech 4x4 Couplings, and
 *  - 12 Relational Primitive Fundamentals & 6D Dependency Basis.
 */
export function computeGradualInversionMatrix(params: {
  model: RelationalMeshModel;
  focusWord: string;
  focusAspect: AspectType;
  gamma?: number; // 0..1 gradual inversion factor (default 0.75)
  behaviorsMesh?: RelationalMeshModel;
  maxOrder?: number;
  alpha?: number;
  matrixSize?: number; // number of opposing signature nodes in M x M matrix (default 10)
}): GradualInversionResult {
  const {
    model,
    focusAspect,
    behaviorsMesh = getDefaultBehaviorsMesh(),
    maxOrder = 4,
    alpha = 0.68,
    matrixSize = 10,
  } = params;

  const gamma = clamp01(params.gamma ?? 0.75);
  const focusWord = model.wordMap[params.focusWord]
    ? params.focusWord
    : model.words[0]?.word ?? '';
  const focusSig = model.signatures[focusWord];
  const counterAspect = ASPECT_DUAL_MAP[focusAspect];

  if (!focusSig) {
    throw new Error(`Focus word "${focusWord}" not found in model`);
  }

  const focusIdx = model.words.findIndex((w) => w.word === focusWord);
  const primaryVec = buildWordRelationalVector(focusSig, focusAspect);
  const invertedVec = buildInvertedBasisVector(primaryVec);
  const activeVec = interpolateVector(primaryVec, invertedVec, gamma);

  // 1. Model-Based Starting Point #1: Fundamental Behavioral Bridges
  const operatorNodes = BEHAVIORS_LEXICON.filter(
    (b) =>
      b.category === 'reasoning_operator' ||
      b.category === 'facilitation_gate' ||
      b.category === 'primitive_archetype'
  );
  const scoredPrimaryBehaviors = operatorNodes
    .map((b) => ({
      meta: b,
      fit: scoreDefinitionalWordForBehavior(focusSig, b),
    }))
    .sort((a, b) => b.fit.score - a.fit.score);

  const dominantBehaviorNode = scoredPrimaryBehaviors[0]?.meta ?? operatorNodes[0];

  const behavioralBridges: BehavioralInversionBridge[] = scoredPrimaryBehaviors
    .slice(0, 4)
    .map((item) => {
      const targetPol = BEHAVIOR_POLARITY_DUAL[item.meta.signatureFocus.polarity];
      const opposingCandidate =
        operatorNodes.find(
          (cand) =>
            cand.word !== item.meta.word &&
            cand.signatureFocus.polarity === targetPol &&
            (cand.signatureFocus.aspects.includes(counterAspect) ||
              cand.signatureFocus.aspects.includes(focusAspect))
        ) ??
        operatorNodes.find(
          (cand) =>
            cand.word !== item.meta.word && cand.signatureFocus.polarity === targetPol
        ) ??
        operatorNodes[operatorNodes.length - 1];

      const corr = clamp01(
        item.fit.score * (1 - gamma * 0.2) +
          (behaviorsMesh.signatures[opposingCandidate.word]?.stationaryCentrality ?? 0.01) * 18
      );
      return {
        primaryBehavior: item.meta.word,
        opposingBehavior: opposingCandidate.word,
        primaryPolarity: item.meta.signatureFocus.polarity,
        opposingPolarity: opposingCandidate.signatureFocus.polarity,
        correlationWeight: Number(corr.toFixed(3)),
        mechanism: `${item.meta.word} (${item.meta.signatureFocus.polarity}) ↔ ${opposingCandidate.word} (${opposingCandidate.signatureFocus.polarity}) across ${focusAspect}↔${counterAspect}`,
      };
    });

  // 2. Model-Based Starting Point #2: Parts of Speech (POS) 4x4 Bridges
  const dominantPos: PartOfSpeech = [...POS_ORDER].sort(
    (a, b) => (focusSig.exponentialPosOut[b] ?? 0) - (focusSig.exponentialPosOut[a] ?? 0)
  )[0];

  const posBridges: PosInversionBridge[] = POS_ORDER.map((pos) => {
    const opp = POS_DUAL_MAP[pos];
    const pShare = clamp01(
      0.45 * (focusSig.fundamentalPosOut[pos] ?? 0) +
        0.55 * (focusSig.exponentialPosOut[pos] ?? 0)
    );
    const oShare = clamp01(
      0.45 * (focusSig.fundamentalPosOut[opp] ?? 0) +
        0.55 * (focusSig.exponentialPosOut[opp] ?? 0)
    );
    const crossFlow = focusSig.posPairCoupling[`${pos}->${opp}`] ?? 0;
    const revFlow = focusSig.posPairCoupling[`${opp}->${pos}`] ?? 0;
    const couplingRatio = Number(
      clamp01((crossFlow + revFlow) / Math.max(0.05, pShare + oShare)).toFixed(3)
    );
    return {
      primaryPos: pos,
      opposingPos: opp,
      primaryShare: Number(pShare.toFixed(3)),
      opposingShare: Number(oShare.toFixed(3)),
      crossPosExponentialFlow: Number((crossFlow + revFlow).toFixed(3)),
      couplingRatio,
    };
  });

  // 3. Model-Based Starting Point #3: Primitive Relational Fundamentals (6 Bipolar Pairs)
  const dominantPrimitive = focusSig.primitiveExpansion.rankedPrimitives[0] ?? 'presence';
  const dominantDependencyDim = focusSig.primitiveExpansion.dominantDimension;

  const primitivePairSpecs: Array<{
    label: string;
    left: RelationalPrimitiveId;
    right: RelationalPrimitiveId;
    depDim: DependencyDimensionKey;
  }> = [
    { label: 'Ontic Field', left: 'presence', right: 'absence', depDim: 'stationaryField' },
    { label: 'Topological Binding', left: 'union', right: 'division', depDim: 'exponential' },
    { label: 'Generative Agency', left: 'causation', right: 'dependence', depDim: 'direct' },
    { label: 'Loop vs Stratum', left: 'recursion', right: 'duality', depDim: 'cyclicReturn' },
    { label: 'Symmetric Rank', left: 'reciprocity', right: 'hierarchy', depDim: 'aspectTensor' },
    { label: 'Transduction vs Echo', left: 'mediation', right: 'equivalence', depDim: 'posTransduction' },
  ];

  const primitiveBridges: PrimitiveInversionBridge[] = primitivePairSpecs.map((spec) => {
    const sLeft = focusSig.primitiveExpansion.primitives[spec.left]?.score ?? 0;
    const sRight = focusSig.primitiveExpansion.primitives[spec.right]?.score ?? 0;
    const primaryIsLeft = sLeft >= sRight;
    const pPrim = primaryIsLeft ? spec.left : spec.right;
    const oPrim = primaryIsLeft ? spec.right : spec.left;
    const pScore = primaryIsLeft ? sLeft : sRight;
    const oScore = primaryIsLeft ? sRight : sLeft;
    const invertedTension = clamp01(
      (1 - Math.abs(pScore - oScore)) * 0.5 +
        gamma * Math.abs(pScore - oScore) * 0.5 +
        Math.sqrt(pScore * oScore) * 0.45
    );
    return {
      axisLabel: spec.label,
      primaryPrimitive: pPrim,
      opposingPrimitive: oPrim,
      primaryScore: Number(pScore.toFixed(3)),
      opposingScore: Number(oScore.toFixed(3)),
      invertedTension: Number(invertedTension.toFixed(3)),
      basisDependencyDim: spec.depDim,
    };
  });

  // 4. Enumerate All Variable Relational Dimensions & their Gradual Inversion Deltas
  const variableDimensions: VariableRelationalDimension[] = [];

  ASPECT_ORDER.forEach((asp, idx) => {
    const dual = ASPECT_DUAL_MAP[asp];
    const pVal = primaryVec[idx];
    const iVal = invertedVec[idx];
    const cVal = activeVec[idx];
    variableDimensions.push({
      key: `aspect_${asp}`,
      label: `${ASPECT_META[asp].label} Tensor`,
      group: 'aspect',
      primaryValue: Number(pVal.toFixed(3)),
      invertedValue: Number(iVal.toFixed(3)),
      currentValue: Number(cVal.toFixed(3)),
      dualTargetKey: `aspect_${dual}`,
      dualTargetLabel: ASPECT_META[dual].label,
      delta: Number((cVal - pVal).toFixed(3)),
      basisCorrelation: Number(clamp(1 - Math.abs(pVal - iVal) * 0.6, -1, 1).toFixed(3)),
    });
  });

  POS_ORDER.forEach((pos, idx) => {
    const dual = POS_DUAL_MAP[pos];
    const pVal = primaryVec[6 + idx];
    const iVal = invertedVec[6 + idx];
    const cVal = activeVec[6 + idx];
    variableDimensions.push({
      key: `pos_${pos}`,
      label: `POS: ${POS_META[pos].label}`,
      group: 'pos',
      primaryValue: Number(pVal.toFixed(3)),
      invertedValue: Number(iVal.toFixed(3)),
      currentValue: Number(cVal.toFixed(3)),
      dualTargetKey: `pos_${dual}`,
      dualTargetLabel: POS_META[dual].label,
      delta: Number((cVal - pVal).toFixed(3)),
      basisCorrelation: Number((focusSig.posPairCoupling[`${pos}->${dual}`] ?? 0.25).toFixed(3)),
    });
  });

  PRIMITIVE_ORDER.forEach((prim, idx) => {
    const dual = PRIMITIVE_DUAL_MAP[prim];
    const pVal = primaryVec[10 + idx];
    const iVal = invertedVec[10 + idx];
    const cVal = activeVec[10 + idx];
    const fieldCorr = model.primitiveField.dependencyMatrix[prim]?.[dual] ?? -0.25;
    variableDimensions.push({
      key: `prim_${prim}`,
      label: PRIMITIVE_META[prim].label,
      group: 'primitive',
      primaryValue: Number(pVal.toFixed(3)),
      invertedValue: Number(iVal.toFixed(3)),
      currentValue: Number(cVal.toFixed(3)),
      dualTargetKey: `prim_${dual}`,
      dualTargetLabel: PRIMITIVE_META[dual].label,
      delta: Number((cVal - pVal).toFixed(3)),
      basisCorrelation: Number(fieldCorr.toFixed(3)),
    });
  });

  DEPENDENCY_DIM_ORDER.forEach((dep, idx) => {
    const dual = DEPENDENCY_DUAL_MAP[dep];
    const pVal = primaryVec[22 + idx];
    const iVal = invertedVec[22 + idx];
    const cVal = activeVec[22 + idx];
    variableDimensions.push({
      key: `dep_${dep}`,
      label: DEPENDENCY_DIM_META[dep].short,
      group: 'dependency',
      primaryValue: Number(pVal.toFixed(3)),
      invertedValue: Number(iVal.toFixed(3)),
      currentValue: Number(cVal.toFixed(3)),
      dualTargetKey: `dep_${dual}`,
      dualTargetLabel: DEPENDENCY_DIM_META[dual].short,
      delta: Number((cVal - pVal).toFixed(3)),
      basisCorrelation: Number(clamp(1 - Math.abs(cVal - pVal), -1, 1).toFixed(3)),
    });
  });

  const behLabels: Array<{ key: 'unifying' | 'bridging' | 'differentiating' | 'cyclic' | 'privative'; label: string }> = [
    { key: 'unifying', label: 'Behavior: Unifying' },
    { key: 'bridging', label: 'Behavior: Bridging' },
    { key: 'differentiating', label: 'Behavior: Polarity' },
    { key: 'cyclic', label: 'Behavior: Cyclic' },
    { key: 'privative', label: 'Behavior: Privative' },
  ];
  behLabels.forEach((bl, idx) => {
    const dualKey = BEHAVIOR_POLARITY_DUAL[bl.key];
    const pVal = primaryVec[28 + idx];
    const iVal = invertedVec[28 + idx];
    const cVal = activeVec[28 + idx];
    variableDimensions.push({
      key: `beh_${bl.key}`,
      label: bl.label,
      group: 'behavioral',
      primaryValue: Number(pVal.toFixed(3)),
      invertedValue: Number(iVal.toFixed(3)),
      currentValue: Number(cVal.toFixed(3)),
      dualTargetKey: `beh_${dualKey}`,
      dualTargetLabel: dualKey,
      delta: Number((cVal - pVal).toFixed(3)),
      basisCorrelation: Number(clamp(Math.sqrt(pVal * iVal), 0, 1).toFixed(3)),
    });
  });

  // 5. Score every candidate signature in `model` relative to the gradually inverted basis
  const candidateVectors = new Map<string, number[]>();
  for (const w of model.words) {
    const cSig = model.signatures[w.word];
    if (cSig) {
      candidateVectors.set(w.word, buildWordRelationalVector(cSig, focusAspect));
    }
  }

  const scoreCandidatesAtGamma = (g: number) => {
    const targetVec = interpolateVector(primaryVec, invertedVec, g);
    const list: Array<{
      word: string;
      pos: PartOfSpeech;
      sig: WordSignature;
      opposingScore: number;
      basisCorrelation: number;
      dimensionalInversionFit: number;
      behavioralCounterFit: number;
      posCounterFit: number;
      primitiveCounterFit: number;
      dominantOpposingAspect: AspectType;
      dominantOpposingPrimitive: RelationalPrimitiveId;
    }> = [];

    for (let j = 0; j < model.words.length; j++) {
      const w = model.words[j];
      if (w.word === focusWord) continue;
      const cSig = model.signatures[w.word];
      const cVec = candidateVectors.get(w.word);
      if (!cSig || !cVec) continue;

      // Cosine fit to gradually inverted 33D basis vector
      const invFit = clamp01((cosine(cVec, targetVec) + 1) * 0.5);

      // Contrast vs primary signature (higher when structural difference on opposing dimensions increases)
      const primSim = clamp01((cosine(cVec, primaryVec) + 1) * 0.5);
      const contrastTerm = clamp01(1 - Math.abs(primSim - (1 - g * 0.65)));

      // Behavioral counter-fit (3 aspect-level + behavioral posture cosine)
      const behFit = clamp01((cosine(cVec.slice(28, 33), targetVec.slice(28, 33)) + 1) * 0.5);

      // POS counter-fit (pos class dual bonus + vector cosine)
      const posCos = clamp01((cosine(cVec.slice(6, 10), targetVec.slice(6, 10)) + 1) * 0.5);
      const isDualPos = w.pos === POS_DUAL_MAP[focusSig.pos];
      const posFit = clamp01(posCos * 0.78 + (isDualPos ? 0.22 * g : 0));

      // Primitive counter-fit
      const primFit = clamp01((cosine(cVec.slice(10, 22), targetVec.slice(10, 22)) + 1) * 0.5);

      // Exponential relational walk correlation (ensures opposing signature stays correlated to focusWord's basis)
      const fwdExp = focusIdx >= 0 ? model.exponentialMatrix[focusIdx]?.[j] ?? 0 : 0;
      const revExp = focusIdx >= 0 ? model.exponentialMatrix[j]?.[focusIdx] ?? 0 : 0;
      const walkCorr = clamp01((fwdExp + revExp) * 1.9);
      const harmBasis = clamp01((cosine(focusSig.overallHarmonics, cSig.overallHarmonics) + 1) * 0.5);
      const basisCorrelation = clamp01(0.45 * walkCorr + 0.55 * harmBasis);

      const composite = clamp01(
        0.3 * invFit +
          0.2 * behFit +
          0.16 * posFit +
          0.22 * primFit +
          0.12 * contrastTerm +
          0.08 * basisCorrelation
      );

      const topAsp = [...ASPECT_ORDER].sort(
        (a, b) => (cSig.fundamentalAspectOut[b] ?? 0) - (cSig.fundamentalAspectOut[a] ?? 0)
      )[0];
      const topPrim = cSig.primitiveExpansion.rankedPrimitives[0] ?? 'presence';

      list.push({
        word: w.word,
        pos: w.pos,
        sig: cSig,
        opposingScore: composite,
        basisCorrelation,
        dimensionalInversionFit: invFit,
        behavioralCounterFit: behFit,
        posCounterFit: posFit,
        primitiveCounterFit: primFit,
        dominantOpposingAspect: topAsp,
        dominantOpposingPrimitive: topPrim,
      });
    }

    list.sort((a, b) => b.opposingScore - a.opposingScore);
    return list;
  };

  // Build M x M opposing connective matrix and exponential power series sum_{k=1}^K ((alpha_eff B)^k / k!)
  const buildMatrixForGamma = (g: number, candidateSubsetWords?: string[]) => {
    const ranked = scoreCandidatesAtGamma(g);
    const chosenWords =
      candidateSubsetWords ?? [
        focusWord,
        ...ranked.slice(0, Math.max(4, matrixSize - 1)).map((c) => c.word),
      ];
    const m = chosenWords.length;
    const targetVec = interpolateVector(primaryVec, invertedVec, g);
    const effAlpha = alpha * (1 + 0.48 * g);

    // Raw connective coupling matrix B[r][c]
    const B: number[][] = Array.from({ length: m }, () => new Array(m).fill(0));
    const idxMap: Record<string, number> = {};
    model.words.forEach((w, idx) => (idxMap[w.word] = idx));

    for (let r = 0; r < m; r++) {
      const rw = chosenWords[r];
      const rVec = candidateVectors.get(rw) ?? primaryVec;
      const rGlobalIdx = idxMap[rw] ?? 0;

      for (let c = 0; c < m; c++) {
        if (r === c) {
          // Diagonal self-inversion resonance scales with gamma
          B[r][c] = Number((0.12 + 0.28 * g).toFixed(4));
          continue;
        }
        const cw = chosenWords[c];
        const cVec = candidateVectors.get(cw) ?? primaryVec;
        const cGlobalIdx = idxMap[cw] ?? 0;

        // Cross-inversion bridge strength between row signature and inverted column target
        const cDual = buildInvertedBasisVector(cVec);
        const cAtGamma = interpolateVector(cVec, cDual, g);
        const dimCoupling = clamp01((cosine(rVec, cAtGamma) + 1) * 0.5);
        const targetAlignment = clamp01((cosine(rVec, targetVec) + 1) * 0.5);
        const meshExp =
          (model.exponentialMatrix[rGlobalIdx]?.[cGlobalIdx] ?? 0) +
          (model.exponentialMatrix[cGlobalIdx]?.[rGlobalIdx] ?? 0) * 0.65;
        const aspectTensorLink =
          (model.signatures[rw]?.aspectToAspectMatrix[focusAspect]?.[counterAspect] ?? 0) +
          (model.signatures[cw]?.aspectToAspectMatrix[counterAspect]?.[focusAspect] ?? 0);

        const rawVal =
          0.36 * dimCoupling +
          0.26 * targetAlignment +
          0.24 * Math.min(1, meshExp * 2.2) +
          0.14 * Math.min(1, aspectTensorLink * 2.8);
        B[r][c] = rawVal;
      }

      // Row-normalize lightly to preserve spectral boundedness while letting exponential scaling expand
      const rowSum = B[r].reduce((acc, v) => acc + v, 0);
      if (rowSum > 1e-6) {
        const scaleFactor = (1 + 0.35 * g) / rowSum;
        for (let c = 0; c < m; c++) {
          B[r][c] *= scaleFactor;
        }
      }
    }

    const powers: number[][][] = [B];
    for (let k = 2; k <= maxOrder; k++) {
      powers.push(multiplyMatrices(powers[k - 2], B));
    }

    const expMat: number[][] = Array.from({ length: m }, () => new Array(m).fill(0));
    const orderSeries: Array<{
      order: number;
      fundamentalNorm: number;
      exponentialAccumulatedNorm: number;
      growthFactor: number;
    }> = [];

    const b1Norm = Math.max(1e-6, frobeniusNorm(B));
    let fact = 1;
    for (let k = 1; k <= maxOrder; k++) {
      fact *= k;
      const coeff = Math.pow(effAlpha, k) / fact;
      const Pk = powers[k - 1];
      for (let r = 0; r < m; r++) {
        for (let c = 0; c < m; c++) {
          expMat[r][c] += coeff * Pk[r][c];
        }
      }
      const accNorm = frobeniusNorm(expMat);
      orderSeries.push({
        order: k,
        fundamentalNorm: Number(b1Norm.toFixed(4)),
        exponentialAccumulatedNorm: Number(accNorm.toFixed(4)),
        growthFactor: Number((accNorm / b1Norm).toFixed(3)),
      });
    }

    return {
      ranked,
      chosenWords,
      B,
      powers,
      expMat,
      orderSeries,
      totalEnergy: frobeniusNorm(expMat),
      b1Norm,
    };
  };

  // Compute primary matrix at active gamma
  const activeRun = buildMatrixForGamma(gamma);
  const chosenWords = activeRun.chosenWords;
  const idxMap: Record<string, number> = {};
  model.words.forEach((w, idx) => (idxMap[w.word] = idx));

  // Compute continuous 5-step gradual inversion sweep gamma = 0.0 -> 0.25 -> 0.50 -> 0.75 -> 1.0
  const sweepGammas = [0.0, 0.25, 0.5, 0.75, 1.0];
  const sweepLabels = [
    'Primary Basis (γ=0%)',
    'Early Drift (γ=25%)',
    'Dialectical Hinge (γ=50%)',
    'Counter-Pole Shift (γ=75%)',
    'Full Inversion (γ=100%)',
  ];
  const gradualSweep: GradualInversionStage[] = sweepGammas.map((gVal, stepIndex) => {
    const run = buildMatrixForGamma(gVal, chosenWords);
    const sweepVec = interpolateVector(primaryVec, invertedVec, gVal);
    const retention = clamp01((cosine(sweepVec, primaryVec) + 1) * 0.5);
    const oppContrast = clamp01(1 - cosine(sweepVec, primaryVec) * 0.5);
    const topOpp = run.ranked[0];
    return {
      stepIndex,
      gamma: gVal,
      label: sweepLabels[stepIndex],
      totalConnectiveEnergy: Number(run.totalEnergy.toFixed(3)),
      exponentialExpansionRatio: Number((run.totalEnergy / Math.max(1e-6, run.b1Norm)).toFixed(3)),
      basisRetentionCorrelation: Number(retention.toFixed(3)),
      oppositionContrast: Number(oppContrast.toFixed(3)),
      topOpposingWord: topOpp?.word ?? focusWord,
      topOpposingScore: Number((topOpp?.opposingScore ?? 0).toFixed(3)),
      orderEnergies: run.orderSeries.map((o) => o.exponentialAccumulatedNorm),
    };
  });

  // Assemble top opposing signatures with matrix exponential walk strength & order contributions
  const opposingSignatures: OpposingSignatureEntry[] = activeRun.ranked
    .slice(0, 12)
    .map((item) => {
      const mIdx = chosenWords.indexOf(item.word);
      const expWalkStrength =
        mIdx >= 0
          ? activeRun.expMat[0][mIdx] + activeRun.expMat[mIdx][0]
          : item.basisCorrelation * 0.65;
      const orderContributions = activeRun.powers.map((Pk) =>
        mIdx >= 0 ? Number((Pk[0][mIdx] ?? 0).toFixed(4)) : 0
      );

      const dualPrimOfFocus = PRIMITIVE_DUAL_MAP[dominantPrimitive];
      const matchesDualPos = item.pos === POS_DUAL_MAP[focusSig.pos];
      return {
        word: item.word,
        pos: item.pos,
        signatureCode: item.sig.signatureCode,
        opposingScore: Number(item.opposingScore.toFixed(3)),
        basisCorrelation: Number(item.basisCorrelation.toFixed(3)),
        dimensionalInversionFit: Number(item.dimensionalInversionFit.toFixed(3)),
        behavioralCounterFit: Number(item.behavioralCounterFit.toFixed(3)),
        posCounterFit: Number(item.posCounterFit.toFixed(3)),
        primitiveCounterFit: Number(item.primitiveCounterFit.toFixed(3)),
        exponentialWalkStrength: Number(expWalkStrength.toFixed(4)),
        dominantOpposingAspect: item.dominantOpposingAspect,
        dominantOpposingPrimitive: item.dominantOpposingPrimitive,
        orderContributions,
        opposingRationale: `Opposes "${focusWord}" along ${focusAspect}→${counterAspect} via ${POS_META[item.pos].label}${
          matchesDualPos ? ' (dual POS)' : ''
        } and ${PRIMITIVE_META[item.dominantOpposingPrimitive].label} (dual target ${PRIMITIVE_META[dualPrimOfFocus].label}), retaining ${(
          item.basisCorrelation * 100
        ).toFixed(0)}% basis correlation.`,
      };
    });

  // Extract top cross-dimensional matrix cells
  const topMatrixCells: OpposingMatrixCell[] = [];
  for (let r = 0; r < chosenWords.length; r++) {
    for (let c = 0; c < chosenWords.length; c++) {
      if (r === c) continue;
      const rw = chosenWords[r];
      const cw = chosenWords[c];
      const fundW = activeRun.B[r][c];
      const expW = activeRun.expMat[r][c];
      const rSig = model.signatures[rw];
      const cSig = model.signatures[cw];
      const sharedPrim =
        cSig?.primitiveExpansion.rankedPrimitives[0] ?? dominantPrimitive;
      const sharedAsp =
        r === 0 ? counterAspect : rSig ? counterAspect : focusAspect;

      topMatrixCells.push({
        rowWord: rw,
        colWord: cw,
        rowIndex: r,
        colIndex: c,
        fundamentalWeight: Number(fundW.toFixed(4)),
        exponentialWeight: Number(expW.toFixed(4)),
        expansionGain: Number((expW / Math.max(1e-4, fundW)).toFixed(2)),
        crossDimensionLabel: `${POS_META[model.wordMap[rw]?.pos ?? 'noun'].short}→${POS_META[model.wordMap[cw]?.pos ?? 'noun'].short} · ${sharedAsp} · ${PRIMITIVE_META[sharedPrim].label}`,
        sharedAspectBridge: sharedAsp,
        sharedPrimitive: sharedPrim,
      });
    }
  }
  topMatrixCells.sort((a, b) => b.exponentialWeight - a.exponentialWeight);

  const matrixNodes = chosenWords.map((w, idx) => {
    const oppEntry = opposingSignatures.find((o) => o.word === w);
    const wObj = model.wordMap[w];
    return {
      word: w,
      pos: wObj?.pos ?? 'noun',
      role:
        idx === 0
          ? ('primary_basis' as const)
          : idx <= Math.ceil(chosenWords.length / 2)
          ? ('opposing_pole' as const)
          : ('synthetic_bridge' as const),
      opposingScore: idx === 0 ? 1 : oppEntry?.opposingScore ?? 0.5,
      basisCorrelation: idx === 0 ? 1 : oppEntry?.basisCorrelation ?? 0.5,
    };
  });

  const leadOpp = opposingSignatures[0];

  return {
    focusWord,
    focusPos: focusSig.pos,
    focusSignatureCode: focusSig.signatureCode,
    focusAspect,
    counterAspect,
    gamma,
    maxOrder,
    alpha,
    startingBasisSummary: {
      dominantBehavior: dominantBehaviorNode.word,
      dominantPos,
      dominantPrimitive,
      dominantDependencyDim,
      summaryText: `Anchored on "${focusWord}" (${focusSig.pos}, ${focusAspect}→${counterAspect}) from Behaviors "${dominantBehaviorNode.word}", POS "${POS_META[dominantPos].label}", and Primitive "${PRIMITIVE_META[dominantPrimitive].label}" (${DEPENDENCY_DIM_META[dominantDependencyDim].short}): sweeps γ=${Math.round(
        gamma * 100
      )}% gradual inversion into ${chosenWords.length}×${chosenWords.length} exponential opposing matrix led by "${
        leadOpp?.word ?? focusWord
      }".`,
    },
    behavioralBridges,
    posBridges,
    primitiveBridges,
    variableDimensions,
    gradualSweep,
    opposingSignatures,
    matrixNodes,
    exponentialMatrixGrid: activeRun.expMat.map((row) =>
      row.map((v) => Number(v.toFixed(4)))
    ),
    fundamentalMatrixGrid: activeRun.B.map((row) =>
      row.map((v) => Number(v.toFixed(4)))
    ),
    topMatrixCells: topMatrixCells.slice(0, 16),
    orderExpansionSeries: activeRun.orderSeries,
  };
}
