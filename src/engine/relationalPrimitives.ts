import { ASPECT_ORDER, POS_ORDER } from '../data/closedLexicon';
import {
  AspectType,
  DependencyDimensionKey,
  LexiconWord,
  PartOfSpeech,
  PrimitiveFieldMetrics,
  PrimitivePolarityAxis,
  PrimitivePropertyProfile,
  PrimitiveSubDimension,
  PrimitiveWitness,
  RelationalPrimitiveId,
  ReliantEntry,
  WordAspectChannelSummary,
  WordExpansionInsight,
  WordPrimitiveExpansion,
} from '../types/lexicon';

export const PRIMITIVE_ORDER: RelationalPrimitiveId[] = [
  'presence',
  'absence',
  'division',
  'union',
  'duality',
  'recursion',
  'causation',
  'dependence',
  'reciprocity',
  'hierarchy',
  'mediation',
  'equivalence',
];

export const PRIMITIVE_META: Record<
  RelationalPrimitiveId,
  {
    label: string;
    short: string;
    color: string;
    formula: string;
    summary: string;
  }
> = {
  presence: {
    label: 'Presence',
    short: 'PRES',
    color: '#22D3EE',
    formula: 'π_i · √(F_out · F_in) + E_ii',
    summary: 'Stationary field occupancy, bidirectional flux anchoring, and multi-aspect persistence.',
  },
  absence: {
    label: 'Absence',
    short: 'ABSN',
    color: '#94A3B8',
    formula: '1 - |Reach(i)|/(N-1) + SinkDeficit',
    summary: 'Horizon unreachability, structural hole exposure, and negational boundary deficit.',
  },
  division: {
    label: 'Division',
    short: 'DIVN',
    color: '#F43F5E',
    formula: 'Σ W_iu W_iv / (1 + 20 W_uv) · H_pos',
    summary: 'Cut-bridge bifurcation cleaving weakly coupled neighborhoods across aspects and classes.',
  },
  union: {
    label: 'Union',
    short: 'UNON',
    color: '#10B981',
    formula: 'Σ min(W_iu, W_iv)·W_uv + TriClosure',
    summary: 'Weighted triangle closure and convergent binding of actants, instruments, and genera.',
  },
  duality: {
    label: 'Duality',
    short: 'DUAL',
    color: '#A78BFA',
    formula: '√(Sim(E_out, E_in) · Diff_asym) + ΔSep',
    summary: 'Dialectical co-tension between similarity mirroring and directional difference divergence.',
  },
  recursion: {
    label: 'Recursion',
    short: 'RECR',
    color: '#38BDF8',
    formula: '1/L_cycle + E_ii + Tr(T_aspect)',
    summary: 'Cyclic definitional return, diagonal self-resonance, and fixed-point feedback.',
  },
  causation: {
    label: 'Causation',
    short: 'CAUS',
    color: '#F59E0B',
    formula: '(Causal+Inst) · (F_out - F_in) + CascAmp',
    summary: 'Directed generative impulse projecting causal/instrumental cascades downstream.',
  },
  dependence: {
    label: 'Dependence',
    short: 'DEPN',
    color: '#FB923C',
    formula: 'Σ E_ij π_j + GenusAnchor',
    summary: 'Upstream reliance on foundational high-centrality primitives and genus roots.',
  },
  reciprocity: {
    label: 'Reciprocity',
    short: 'RCPR',
    color: '#2DD4BF',
    formula: '2 Σ min(E_ij, E_ji) / Σ (E_ij + E_ji)',
    summary: 'Mutual bidirectional flow symmetry and 2-hop back-and-forth exchange.',
  },
  hierarchy: {
    label: 'Hierarchy',
    short: 'HIER',
    color: '#818CF8',
    formula: '|Σ E_ij (π_j - π_i)| + RankSpan',
    summary: 'Taxonomic elevation gradient between foundational genera and specialized dependents.',
  },
  mediation: {
    label: 'Mediation',
    short: 'MEDN',
    color: '#E879F9',
    formula: '(1 - SamePOS) · (1 - Tr(T)/ΣT) · H_16',
    summary: 'Cross-POS and cross-aspect transduction translating nouns, verbs, modifiers, and relators.',
  },
  equivalence: {
    label: 'Equivalence',
    short: 'EQVL',
    color: '#34D399',
    formula: '(1 - d_fund) · Cos(H_i, H_field)',
    summary: 'Harmonic neighborhood isomorphism and structural symmetry across the closed mesh.',
  },
};

export const DEPENDENCY_DIM_ORDER: DependencyDimensionKey[] = [
  'direct',
  'exponential',
  'aspectTensor',
  'posTransduction',
  'cyclicReturn',
  'stationaryField',
];

export const DEPENDENCY_DIM_META: Record<
  DependencyDimensionKey,
  { label: string; short: string; color: string; description: string }
> = {
  direct: {
    label: 'Direct 1-Hop (A¹)',
    short: 'A¹ Direct',
    color: '#94A3B8',
    description: 'Immediate definitional edge structure at hop order k=1.',
  },
  exponential: {
    label: 'Exponential Walk (e^αA)',
    short: 'e^αA Walk',
    color: '#F59E0B',
    description: 'Multi-hop damped relational propagation across k=1..K.',
  },
  aspectTensor: {
    label: 'Aspect Tensor (e^αT)',
    short: 'e^αT Aspect',
    color: '#E879F9',
    description: '6×6 inter-aspect coupling across genus, actant, instrument, modifier, causal, relator.',
  },
  posTransduction: {
    label: 'POS Transduction',
    short: 'POS 4×4',
    color: '#22D3EE',
    description: 'Grammatical class transitions across Noun, Verb, Adjective, and Relator.',
  },
  cyclicReturn: {
    label: 'Cyclic Closure',
    short: 'Cycle Loop',
    color: '#38BDF8',
    description: 'Closed definitional feedback loops returning through the lexicon.',
  },
  stationaryField: {
    label: 'Stationary Field (π)',
    short: 'π Equilibrium',
    color: '#10B981',
    description: 'Global equilibrium centrality and primitive grounding weight.',
  },
};

export interface PrimitiveComputationInput {
  words: LexiconWord[];
  alpha: number;
  maxOrder: number;
  rawMatrix: number[][];
  orderMatrices: number[][][];
  exponentialMatrix: number[][];
  fullExpMatrix: number[][];
  stationary: number[];
  cycles: string[][];
  globalHarmonics: number[];
  perWord: Array<{
    word: string;
    pos: PartOfSpeech;
    fundamentalAspectOut: Record<AspectType, number>;
    posPairCoupling: Record<string, number>;
    aspectToAspectMatrix: Record<AspectType, Record<AspectType, number>>;
    aspectChannels: WordAspectChannelSummary[];
    expOutFlux: number;
    expInReliance: number;
    overallHarmonics: number[];
    fundamentalSeparation: number;
    overallSeparation: number;
    nearestNeighborFundamental: string;
    nearestNeighborOverall: string;
    reliantPrimitives: ReliantEntry[];
    dependentWords: ReliantEntry[];
  }>;
}

function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(1, v));
}

function shannonEntropyNormalized(values: number[]): number {
  const sum = values.reduce((a, b) => a + Math.max(0, b), 0);
  if (sum <= 1e-12 || values.length <= 1) return 0;
  let h = 0;
  for (let i = 0; i < values.length; i++) {
    const p = Math.max(0, values[i]) / sum;
    if (p > 1e-12) h -= p * Math.log2(p);
  }
  return clamp01(h / Math.log2(values.length));
}

function cosineSim(a: number[], b: number[]): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (na < 1e-12 || nb < 1e-12) return 0;
  return Math.max(-1, Math.min(1, dot / (Math.sqrt(na) * Math.sqrt(nb))));
}

function normalizeDimRecord(
  raw: Record<DependencyDimensionKey, number>
): Record<DependencyDimensionKey, number> {
  const sum = DEPENDENCY_DIM_ORDER.reduce((acc, k) => acc + Math.max(0, raw[k]), 0);
  const out = {} as Record<DependencyDimensionKey, number>;
  if (sum <= 1e-12) {
    DEPENDENCY_DIM_ORDER.forEach((k) => (out[k] = 1 / DEPENDENCY_DIM_ORDER.length));
    return out;
  }
  DEPENDENCY_DIM_ORDER.forEach((k) => (out[k] = Math.max(0, raw[k]) / sum));
  return out;
}

interface RawPrimitiveNodeData {
  rawValue: number;
  subDimensions: PrimitiveSubDimension[];
  dependencyDimensions: Record<DependencyDimensionKey, number>;
  witnesses: PrimitiveWitness[];
}

export function computeRelationalPrimitives(input: PrimitiveComputationInput): {
  expansions: Record<string, WordPrimitiveExpansion>;
  fieldMetrics: PrimitiveFieldMetrics;
} {
  const {
    words,
    rawMatrix,
    orderMatrices,
    exponentialMatrix,
    fullExpMatrix,
    stationary,
    cycles,
    globalHarmonics,
    perWord,
  } = input;

  const n = words.length;
  const wordPosMap: Record<string, PartOfSpeech> = {};
  words.forEach((w) => (wordPosMap[w.word] = w.pos));

  // Precompute symmetric undirected exponential weight W_uv = E_uv + E_vu
  const symW: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));
  const colSums = new Array(n).fill(0);
  const rowSums = new Array(n).fill(0);

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      const w = exponentialMatrix[i][j] + exponentialMatrix[j][i];
      symW[i][j] = w;
      rowSums[i] += exponentialMatrix[i][j];
      colSums[j] += exponentialMatrix[i][j];
    }
  }

  const meanInReliance =
    colSums.reduce((a, b) => a + b, 0) / Math.max(1, n);
  const maxStationary = Math.max(1e-6, ...stationary);
  const meanStationary = 1 / Math.max(1, n);

  // Per-word raw calculations for all 12 primitives
  const rawByWord: Array<Record<RelationalPrimitiveId, RawPrimitiveNodeData>> = [];

  for (let i = 0; i < n; i++) {
    const pw = perWord[i];
    const pi_i = stationary[i];
    const outFlux = pw.expOutFlux;
    const inReliance = pw.expInReliance;
    const cycLen = cycles[i].length >= 2 ? cycles[i].length - 1 : 0;
    const selfLoopExp = fullExpMatrix[i][i];

    // Precompute neighbor lists for i
    const neighborPairs: Array<{ j: number; outW: number; inW: number; sym: number }> = [];
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      const outW = exponentialMatrix[i][j];
      const inW = exponentialMatrix[j][i];
      const s = outW + inW;
      if (s > 0.002) {
        neighborPairs.push({ j, outW, inW, sym: s });
      }
    }
    neighborPairs.sort((a, b) => b.sym - a.sym);
    const topNeighbors = neighborPairs.slice(0, 18);

    // 1. Triangle closure vs Bridge Split across topNeighbors
    let bridgeNum = 0;
    let bridgeDen = 0;
    let triNum = 0;
    let triDen = 0;
    const bridgeWitnessScore: Record<number, number> = {};
    const triWitnessScore: Record<number, number> = {};

    for (let a = 0; a < topNeighbors.length; a++) {
      const u = topNeighbors[a];
      for (let b = a + 1; b < topNeighbors.length; b++) {
        const v = topNeighbors[b];
        const w_uv = symW[u.j][v.j];
        const prod = u.sym * v.sym;
        const minW = Math.min(u.sym, v.sym);
        const splitPart = prod / (1 + 22 * w_uv);
        bridgeNum += splitPart;
        bridgeDen += prod;
        const triPart = minW * Math.min(1, 10 * w_uv);
        triNum += triPart;
        triDen += minW;

        if (w_uv < 0.04) {
          bridgeWitnessScore[u.j] = (bridgeWitnessScore[u.j] ?? 0) + splitPart;
          bridgeWitnessScore[v.j] = (bridgeWitnessScore[v.j] ?? 0) + splitPart;
        }
        if (w_uv >= 0.03) {
          triWitnessScore[u.j] = (triWitnessScore[u.j] ?? 0) + triPart;
          triWitnessScore[v.j] = (triWitnessScore[v.j] ?? 0) + triPart;
        }
      }
    }

    const splitBridgeRatio = bridgeDen > 1e-9 ? clamp01(bridgeNum / bridgeDen) : 0.5;
    const triangleClosure = triDen > 1e-9 ? clamp01(triNum / triDen) : 0;

    // Aspect vector & POS entropy calculations
    const aspectTotals = ASPECT_ORDER.map((a) =>
      ASPECT_ORDER.reduce((acc, b) => acc + pw.aspectToAspectMatrix[a][b], 0)
    );
    const aspectScatterEntropy = shannonEntropyNormalized(aspectTotals);
    const posOutTotals = POS_ORDER.map((p) => {
      let s = 0;
      for (let j = 0; j < n; j++) {
        if (words[j].pos === p) s += exponentialMatrix[i][j];
      }
      return s;
    });
    const posScatterEntropy = shannonEntropyNormalized(posOutTotals);

    const activeAspectsCount = pw.aspectChannels.filter(
      (ch) => ch.exponentialOut > 0.015 || ch.exponentialIn > 0.015
    ).length;

    // Aspect tensor diagonal & total
    let aspectTensorTotal = 0;
    let aspectTensorDiag = 0;
    let aspectTensorSymErr = 0;
    let aspectSynthesisCoupling = 0;
    ASPECT_ORDER.forEach((a) => {
      ASPECT_ORDER.forEach((b) => {
        const vab = pw.aspectToAspectMatrix[a][b];
        const vba = pw.aspectToAspectMatrix[b][a];
        aspectTensorTotal += vab;
        if (a === b) aspectTensorDiag += vab;
        aspectTensorSymErr += Math.abs(vab - vba);
        if (
          (a === 'actant' || a === 'instrument') &&
          (b === 'genus' || b === 'causal')
        ) {
          aspectSynthesisCoupling += vab;
        }
      });
    });

    // POS pair coupling metrics
    let posTotal = 0;
    let samePosTotal = 0;
    const pos16Vals: number[] = [];
    POS_ORDER.forEach((p1) => {
      POS_ORDER.forEach((p2) => {
        const val = pw.posPairCoupling[`${p1}->${p2}`] ?? 0;
        pos16Vals.push(val);
        posTotal += val;
        if (p1 === p2) samePosTotal += val;
      });
    });
    const crossPosRatio = posTotal > 1e-9 ? clamp01(1 - samePosTotal / posTotal) : 0;
    const pos16Entropy = shannonEntropyNormalized(pos16Vals);

    // 1-hop vs >=2-hop flux
    let oneHopFlux = 0;
    let multiHopFlux = 0;
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      const f = rawMatrix[i][j] * input.alpha;
      oneHopFlux += f;
      multiHopFlux += Math.max(0, exponentialMatrix[i][j] - f);
    }

    // -----------------------------------------------------------------------
    // 1. PRESENCE (Ontic Density, Stationary Occupancy & Multi-Aspect Persistence)
    // -----------------------------------------------------------------------
    const presStationary = clamp01(pi_i / maxStationary);
    const presBiFlux = clamp01(Math.sqrt(Math.max(0, outFlux * inReliance)) / 0.85);
    const presSelfPersist = clamp01(selfLoopExp / 0.25);
    const presAspectBreadth = clamp01(activeAspectsCount / 6);
    const presRaw =
      0.38 * presStationary +
      0.32 * presBiFlux +
      0.16 * presSelfPersist +
      0.14 * presAspectBreadth;

    const presWitnesses: PrimitiveWitness[] = topNeighbors
      .slice()
      .sort((a, b) => b.sym * stationary[b.j] - a.sym * stationary[a.j])
      .slice(0, 4)
      .map((nb) => ({
        word: words[nb.j].word,
        pos: words[nb.j].pos,
        role: 'Co-presence field anchor',
        weight: nb.sym * (1 + stationary[nb.j] * 12),
      }));

    // -----------------------------------------------------------------------
    // 2. ABSENCE (Boundary Deficit, Horizon Isolation & Structural Hole Exposure)
    // -----------------------------------------------------------------------
    const reachableCount = neighborPairs.length;
    const absUnreachability = clamp01(1 - reachableCount / Math.max(1, n - 1));
    const absSinkDeficit = clamp01(1 - inReliance / Math.max(0.15, meanInReliance * 1.4));
    const absHoleExposure = clamp01(1 - triangleClosure);
    const absBoundarySkew = clamp01(
      Math.abs(outFlux - inReliance) / (outFlux + inReliance + 1e-6)
    );
    const absRaw =
      0.35 * absSinkDeficit +
      0.28 * absUnreachability +
      0.22 * absHoleExposure +
      0.15 * absBoundarySkew;

    const absWitnesses: PrimitiveWitness[] = [];
    // Words that rely weakly or create boundary contrast
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      const gap = Math.abs(exponentialMatrix[i][j] - exponentialMatrix[j][i]);
      if (exponentialMatrix[i][j] > 0.005 && exponentialMatrix[j][i] < 0.002) {
        absWitnesses.push({
          word: words[j].word,
          pos: words[j].pos,
          role: 'Unreciprocated boundary edge',
          weight: gap,
        });
      }
    }
    absWitnesses.sort((a, b) => b.weight - a.weight);

    // -----------------------------------------------------------------------
    // 3. DIVISION (Partition, Cut-Bridge Bifurcation & Channel Splitting)
    // -----------------------------------------------------------------------
    const divCrossClass = posScatterEntropy;
    const divAspectScatter = aspectScatterEntropy;
    const divSplitRatio = splitBridgeRatio;
    const divDeficit = clamp01(1 - triangleClosure);
    const divRaw =
      0.40 * divSplitRatio +
      0.24 * divCrossClass +
      0.20 * divAspectScatter +
      0.16 * divDeficit;

    const divWitnesses: PrimitiveWitness[] = Object.entries(bridgeWitnessScore)
      .map(([idxStr, w]) => {
        const j = Number(idxStr);
        return {
          word: words[j].word,
          pos: words[j].pos,
          role: 'Bifurcated cluster pole',
          weight: w,
        };
      })
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 4);

    // -----------------------------------------------------------------------
    // 4. UNION (Convergent Synthesis, Triangle Closure & Cohesive Binding)
    // -----------------------------------------------------------------------
    const uniTri = triangleClosure;
    const uniConvergeIn = clamp01(inReliance / Math.max(0.3, meanInReliance * 1.9));
    const uniAspectSynth =
      aspectTensorTotal > 1e-9 ? clamp01((aspectSynthesisCoupling / aspectTensorTotal) * 2.4) : 0;
    const uniDensity = clamp01(topNeighbors.length / 18);
    const uniRaw =
      0.42 * uniTri + 0.28 * uniConvergeIn + 0.16 * uniAspectSynth + 0.14 * uniDensity;

    const uniWitnesses: PrimitiveWitness[] = Object.entries(triWitnessScore)
      .map(([idxStr, w]) => {
        const j = Number(idxStr);
        return {
          word: words[j].word,
          pos: words[j].pos,
          role: 'Triadic union partner',
          weight: w,
        };
      })
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 4);

    // -----------------------------------------------------------------------
    // 5. DUALITY (Difference / Similarity Tension & Mirror Asymmetry)
    // -----------------------------------------------------------------------
    const outVec = exponentialMatrix[i].map((v, idx) => (idx === i ? 0 : v));
    const inVec = words.map((_, idx) => (idx === i ? 0 : exponentialMatrix[idx][i]));
    const outInCos = Math.max(0, cosineSim(outVec, inVec));
    let l1Diff = 0;
    let l1Sum = 0;
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      l1Diff += Math.abs(outVec[j] - inVec[j]);
      l1Sum += outVec[j] + inVec[j];
    }
    const dirAsymmetry = l1Sum > 1e-9 ? clamp01(l1Diff / l1Sum) : 0;
    const simPole = clamp01(0.55 * (1 - pw.fundamentalSeparation) + 0.45 * outInCos);
    const sepGain = clamp01((pw.overallSeparation - pw.fundamentalSeparation + 0.05) / 0.25);
    const diffPole = clamp01(0.58 * dirAsymmetry + 0.42 * sepGain);
    const dualTension = clamp01(
      0.62 * Math.sqrt(Math.max(0, simPole * diffPole)) * 1.45 + 0.38 * diffPole
    );

    const dualWitnesses: PrimitiveWitness[] = [
      {
        word: pw.nearestNeighborFundamental,
        pos: wordPosMap[pw.nearestNeighborFundamental] ?? 'noun',
        role: 'Similarity pole (k=1 mirror)',
        weight: clamp01(1 - pw.fundamentalSeparation),
      },
      {
        word: pw.nearestNeighborOverall,
        pos: wordPosMap[pw.nearestNeighborOverall] ?? 'noun',
        role: 'Difference pole (overall twin)',
        weight: clamp01(1 - pw.overallSeparation),
      },
    ];
    if (topNeighbors[0]) {
      dualWitnesses.push({
        word: words[topNeighbors[0].j].word,
        pos: words[topNeighbors[0].j].pos,
        role: 'Directional polarity anchor',
        weight: Math.abs(topNeighbors[0].outW - topNeighbors[0].inW),
      });
    }

    // -----------------------------------------------------------------------
    // 6. RECURSION (Cyclic Return, Self-Reference & Closed Loop Resonance)
    // -----------------------------------------------------------------------
    const recCycleRate = cycLen >= 2 ? clamp01(2 / cycLen) : 0;
    const recDiagExp = clamp01(selfLoopExp / (selfLoopExp + outFlux + 1e-6) * 2.6);
    const k2Diag = orderMatrices[1]?.[i]?.[i] ?? 0;
    const k3Diag = orderMatrices[2]?.[i]?.[i] ?? 0;
    const recMultiFeedback = clamp01((k2Diag + k3Diag) * 2.2);
    const recAspectEcho =
      aspectTensorTotal > 1e-9 ? clamp01((aspectTensorDiag / aspectTensorTotal) * 2.8) : 0;
    const recRaw =
      0.34 * recCycleRate +
      0.28 * recDiagExp +
      0.22 * recMultiFeedback +
      0.16 * recAspectEcho;

    const recWitnesses: PrimitiveWitness[] = cycles[i]
      .filter((w) => w !== words[i].word)
      .slice(0, 4)
      .map((w, idx) => ({
        word: w,
        pos: wordPosMap[w] ?? 'noun',
        role: `Return cycle hop #${idx + 1}`,
        weight: 1 / (idx + 1),
      }));

    // -----------------------------------------------------------------------
    // 7. CAUSATION (Directed Impulse, Agency & Cascade Amplification)
    // -----------------------------------------------------------------------
    const fundCausalInst =
      (pw.fundamentalAspectOut.causal ?? 0) + (pw.fundamentalAspectOut.instrument ?? 0);
    const causNetEmission = clamp01(
      (outFlux - inReliance) / (outFlux + inReliance + 1e-6) * 0.5 + 0.5
    );
    const causCascadeAmp = clamp01(multiHopFlux / (oneHopFlux + multiHopFlux + 1e-6) * 1.45);
    const verbOutShare =
      outFlux > 1e-9
        ? clamp01(
            words.reduce(
              (acc, w, j) => acc + (w.pos === 'verb' && i !== j ? exponentialMatrix[i][j] : 0),
              0
            ) / outFlux
          )
        : 0;
    const causRaw =
      0.32 * clamp01(fundCausalInst) +
      0.28 * causNetEmission +
      0.24 * causCascadeAmp +
      0.16 * verbOutShare;

    const causWitnesses: PrimitiveWitness[] = neighborPairs
      .filter((nb) => nb.outW > nb.inW)
      .sort((a, b) => (b.outW - b.inW) - (a.outW - a.inW))
      .slice(0, 4)
      .map((nb) => ({
        word: words[nb.j].word,
        pos: words[nb.j].pos,
        role: 'Downstream causal target',
        weight: nb.outW - nb.inW,
      }));

    // -----------------------------------------------------------------------
    // 8. DEPENDENCE (Upstream Grounding, Primitivity Sink & Genus Anchoring)
    // -----------------------------------------------------------------------
    let reliantStationaryWeight = 0;
    for (let j = 0; j < n; j++) {
      if (i !== j) reliantStationaryWeight += exponentialMatrix[i][j] * stationary[j];
    }
    const depPrimGrounding =
      outFlux > 1e-9 ? clamp01((reliantStationaryWeight / outFlux) / (maxStationary * 0.85)) : 0;
    const depInDom = clamp01(inReliance / (outFlux + inReliance + 1e-6));
    const depGenusShare = clamp01((pw.fundamentalAspectOut.genus ?? 0) * 1.35);
    const meanReliantHops =
      pw.reliantPrimitives.length > 0
        ? pw.reliantPrimitives.slice(0, 6).reduce((a, r) => a + r.shortestHops, 0) /
          Math.min(6, pw.reliantPrimitives.length)
        : 1;
    const depDepth = clamp01((meanReliantHops - 1) / 2.2);
    const depRaw =
      0.38 * depPrimGrounding + 0.26 * depGenusShare + 0.22 * depInDom + 0.14 * depDepth;

    const depWitnesses: PrimitiveWitness[] = pw.reliantPrimitives.slice(0, 4).map((r) => ({
      word: r.word,
      pos: r.pos,
      role: `Grounding primitive (k=${r.shortestHops})`,
      weight: r.totalWeight,
    }));

    // -----------------------------------------------------------------------
    // 9. RECIPROCITY (Mutual Bidirectional Flow Symmetry)
    // -----------------------------------------------------------------------
    let minBiSum = 0;
    let totalBiSum = 0;
    let mutualPartners = 0;
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      minBiSum += Math.min(exponentialMatrix[i][j], exponentialMatrix[j][i]);
      totalBiSum += exponentialMatrix[i][j] + exponentialMatrix[j][i];
      if (exponentialMatrix[i][j] > 0.012 && exponentialMatrix[j][i] > 0.012) {
        mutualPartners++;
      }
    }
    const recMutualRatio = totalBiSum > 1e-9 ? clamp01((2 * minBiSum) / totalBiSum) : 0;
    const recSymBalance = clamp01(
      1 - Math.abs(outFlux - inReliance) / (outFlux + inReliance + 1e-6)
    );
    const recTwoHopEcho = clamp01(k2Diag * 4.2);
    const recPartnerDensity = clamp01(mutualPartners / 8);
    const rcprRaw =
      0.40 * recMutualRatio +
      0.24 * recSymBalance +
      0.20 * recTwoHopEcho +
      0.16 * recPartnerDensity;

    const rcprWitnesses: PrimitiveWitness[] = neighborPairs
      .filter((nb) => nb.outW > 0.005 && nb.inW > 0.005)
      .sort((a, b) => Math.min(b.outW, b.inW) - Math.min(a.outW, a.inW))
      .slice(0, 4)
      .map((nb) => ({
        word: words[nb.j].word,
        pos: words[nb.j].pos,
        role: 'Mutual bidirectional partner',
        weight: Math.min(nb.outW, nb.inW),
      }));

    // -----------------------------------------------------------------------
    // 10. HIERARCHY (Taxonomic Subsumption Gradient & Centrality Span)
    // -----------------------------------------------------------------------
    let upGrad = 0;
    let downGrad = 0;
    let minDepPi = Infinity;
    let maxRelPi = 0;
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      if (exponentialMatrix[i][j] > 0.005) {
        upGrad += exponentialMatrix[i][j] * Math.max(0, stationary[j] - pi_i);
        if (stationary[j] > maxRelPi) maxRelPi = stationary[j];
      }
      if (exponentialMatrix[j][i] > 0.005) {
        downGrad += exponentialMatrix[j][i] * Math.max(0, pi_i - stationary[j]);
        if (stationary[j] < minDepPi) minDepPi = stationary[j];
      }
    }
    const hierUp = clamp01((upGrad / Math.max(0.1, outFlux)) / (maxStationary * 0.5));
    const hierDown = clamp01((downGrad / Math.max(0.1, inReliance)) / (maxStationary * 0.5));
    const hierSpan = clamp01(
      (Number.isFinite(minDepPi) ? Math.max(0, maxRelPi - minDepPi) : maxRelPi) / maxStationary
    );
    const hierGenusSkew = clamp01(
      Math.abs((pw.fundamentalAspectOut.genus ?? 0) - (pw.fundamentalAspectOut.relator ?? 0))
    );
    const hierRaw =
      0.34 * Math.max(hierUp, hierDown) +
      0.26 * ((hierUp + hierDown) * 0.5) +
      0.24 * hierSpan +
      0.16 * hierGenusSkew;

    const hierWitnesses: PrimitiveWitness[] = [];
    if (pw.reliantPrimitives[0]) {
      hierWitnesses.push({
        word: pw.reliantPrimitives[0].word,
        pos: pw.reliantPrimitives[0].pos,
        role: 'Upper taxonomic root',
        weight: stationary[words.findIndex((w) => w.word === pw.reliantPrimitives[0].word)] ?? 0,
      });
    }
    if (pw.dependentWords[0]) {
      hierWitnesses.push({
        word: pw.dependentWords[0].word,
        pos: pw.dependentWords[0].pos,
        role: 'Subsumed dependent instance',
        weight: pw.dependentWords[0].totalWeight,
      });
    }

    // -----------------------------------------------------------------------
    // 11. MEDIATION (Cross-POS & Cross-Aspect Transduction)
    // -----------------------------------------------------------------------
    const medCrossAspect =
      aspectTensorTotal > 1e-9 ? clamp01(1 - aspectTensorDiag / aspectTensorTotal) : 0;
    const medRelatorBridge = clamp01(
      ((pw.fundamentalAspectOut.relator ?? 0) + (pw.fundamentalAspectOut.instrument ?? 0)) * 1.45
    );
    const medRaw =
      0.32 * crossPosRatio +
      0.28 * medCrossAspect +
      0.24 * pos16Entropy +
      0.16 * medRelatorBridge;

    const medWitnesses: PrimitiveWitness[] = neighborPairs
      .filter((nb) => words[nb.j].pos !== words[i].pos)
      .slice(0, 4)
      .map((nb) => ({
        word: words[nb.j].word,
        pos: words[nb.j].pos,
        role: `Cross-POS (${words[i].pos}↔${words[nb.j].pos})`,
        weight: nb.sym,
      }));

    // -----------------------------------------------------------------------
    // 12. EQUIVALENCE (Structural Isomorphism & Harmonic Field Echo)
    // -----------------------------------------------------------------------
    const eqTwin = clamp01(1 - pw.fundamentalSeparation);
    const eqOverallTwin = clamp01(1 - pw.overallSeparation);
    const eqFieldAlign = clamp01(cosineSim(pw.overallHarmonics, globalHarmonics));
    const eqAspectSym =
      aspectTensorTotal > 1e-9 ? clamp01(1 - aspectTensorSymErr / (2 * aspectTensorTotal)) : 0;
    const eqRaw =
      0.34 * eqTwin + 0.28 * eqOverallTwin + 0.22 * eqFieldAlign + 0.16 * eqAspectSym;

    const eqWitnesses: PrimitiveWitness[] = [
      {
        word: pw.nearestNeighborOverall,
        pos: wordPosMap[pw.nearestNeighborOverall] ?? 'noun',
        role: 'Closest overall structural twin',
        weight: eqOverallTwin,
      },
      {
        word: pw.nearestNeighborFundamental,
        pos: wordPosMap[pw.nearestNeighborFundamental] ?? 'noun',
        role: 'Closest 1-hop structural twin',
        weight: eqTwin,
      },
    ];

    // Assemble raw node map across the 12 primitives with explicit 6D dependency decompositions
    rawByWord.push({
      presence: {
        rawValue: presRaw,
        subDimensions: [
          { key: 'stationary', label: 'Stationary Occupancy π', value: presStationary, detail: `${(pi_i * 100).toFixed(2)}% equilibrium mass` },
          { key: 'biFlux', label: 'Bidirectional Flux Anchor', value: presBiFlux, detail: `Out ${outFlux.toFixed(2)} · In ${inReliance.toFixed(2)}` },
          { key: 'selfPersist', label: 'Diagonal Self-Persistence', value: presSelfPersist, detail: `E_ii = ${selfLoopExp.toFixed(3)}` },
          { key: 'aspectBreadth', label: 'Aspect Channel Breadth', value: presAspectBreadth, detail: `${activeAspectsCount}/6 aspects active` },
        ],
        dependencyDimensions: normalizeDimRecord({
          direct: 0.2,
          exponential: presBiFlux * 0.85,
          aspectTensor: presAspectBreadth * 0.75,
          posTransduction: posScatterEntropy * 0.35,
          cyclicReturn: presSelfPersist * 0.9,
          stationaryField: presStationary * 1.25,
        }),
        witnesses: presWitnesses,
      },
      absence: {
        rawValue: absRaw,
        subDimensions: [
          { key: 'sinkDeficit', label: 'Incoming Reliance Deficit', value: absSinkDeficit, detail: `In=${inReliance.toFixed(2)} vs μ=${meanInReliance.toFixed(2)}` },
          { key: 'unreachability', label: 'Horizon Sparsity', value: absUnreachability, detail: `${n - 1 - reachableCount}/${n - 1} outside horizon` },
          { key: 'holeExposure', label: 'Structural Hole Exposure', value: absHoleExposure, detail: `1 - TriClosure` },
          { key: 'boundarySkew', label: 'Boundary Imbalance', value: absBoundarySkew, detail: `|Out-In| skew` },
        ],
        dependencyDimensions: normalizeDimRecord({
          direct: absUnreachability * 0.7,
          exponential: absBoundarySkew * 0.8,
          aspectTensor: absHoleExposure * 0.75,
          posTransduction: (1 - crossPosRatio) * 0.3,
          cyclicReturn: cycLen > 4 ? 0.65 : 0.2,
          stationaryField: absSinkDeficit * 1.1,
        }),
        witnesses: absWitnesses.slice(0, 4),
      },
      division: {
        rawValue: divRaw,
        subDimensions: [
          { key: 'splitBridge', label: 'Neighborhood Bifurcation', value: divSplitRatio, detail: 'Separates weakly linked neighbor clusters' },
          { key: 'posPartition', label: 'Grammatical Partitioning', value: divCrossClass, detail: `POS scatter entropy` },
          { key: 'aspectScatter', label: 'Aspect Channel Divergence', value: divAspectScatter, detail: 'Distributes across disparate aspects' },
          { key: 'clusterDeficit', label: 'Inter-Neighbor Cleavage', value: divDeficit, detail: 'Low local triad redundancy' },
        ],
        dependencyDimensions: normalizeDimRecord({
          direct: divDeficit * 0.7,
          exponential: divSplitRatio * 1.1,
          aspectTensor: divAspectScatter * 0.9,
          posTransduction: divCrossClass * 0.95,
          cyclicReturn: 0.25,
          stationaryField: 0.3,
        }),
        witnesses: divWitnesses,
      },
      union: {
        rawValue: uniRaw,
        subDimensions: [
          { key: 'triangleClosure', label: 'Triadic Closure', value: uniTri, detail: 'Closed neighbor triangles' },
          { key: 'convergentIn', label: 'Convergent Inflow Binding', value: uniConvergeIn, detail: `In-reliance ${inReliance.toFixed(2)}` },
          { key: 'aspectSynth', label: 'Actant-Genus Synthesis', value: uniAspectSynth, detail: 'Integrates roles into genus' },
          { key: 'neighborhoodDensity', label: 'Co-Occurrence Density', value: uniDensity, detail: `${topNeighbors.length} dense ties` },
        ],
        dependencyDimensions: normalizeDimRecord({
          direct: uniDensity * 0.75,
          exponential: uniTri * 1.1,
          aspectTensor: uniAspectSynth * 0.9,
          posTransduction: 0.35,
          cyclicReturn: recCycleRate * 0.45,
          stationaryField: uniConvergeIn * 0.9,
        }),
        witnesses: uniWitnesses,
      },
      duality: {
        rawValue: dualTension,
        subDimensions: [
          { key: 'similarityPole', label: 'Similarity Pole', value: simPole, detail: `1-hop twin ${pw.nearestNeighborFundamental}` },
          { key: 'differencePole', label: 'Difference Pole', value: diffPole, detail: `Dir asym ${(dirAsymmetry * 100).toFixed(0)}%` },
          { key: 'sepGain', label: 'Exponential Divergence Gain', value: sepGain, detail: `Δd = ${(pw.overallSeparation - pw.fundamentalSeparation).toFixed(3)}` },
          { key: 'mirrorOverlap', label: 'Out/In Vector Mirroring', value: outInCos, detail: `Cos(E_out, E_in) = ${outInCos.toFixed(2)}` },
        ],
        dependencyDimensions: normalizeDimRecord({
          direct: simPole * 0.9,
          exponential: diffPole * 1.05,
          aspectTensor: aspectScatterEntropy * 0.55,
          posTransduction: crossPosRatio * 0.5,
          cyclicReturn: recMutualRatio * 0.65,
          stationaryField: 0.35,
        }),
        witnesses: dualWitnesses,
      },
      recursion: {
        rawValue: recRaw,
        subDimensions: [
          { key: 'cycleRate', label: 'Return Cycle Tightness', value: recCycleRate, detail: cycLen >= 2 ? `${cycLen}-hop loop` : 'No closed cycle' },
          { key: 'diagExp', label: 'Diagonal Self-Resonance', value: recDiagExp, detail: `E_ii=${selfLoopExp.toFixed(3)}` },
          { key: 'multiFeedback', label: '2–3 Hop Loop Feedback', value: recMultiFeedback, detail: `A²_ii + A³_ii = ${(k2Diag + k3Diag).toFixed(3)}` },
          { key: 'aspectEcho', label: 'Aspect Self-Echo', value: recAspectEcho, detail: 'Diagonal trace of 6×6 T' },
        ],
        dependencyDimensions: normalizeDimRecord({
          direct: 0.2,
          exponential: recMultiFeedback * 0.85,
          aspectTensor: recAspectEcho * 0.8,
          posTransduction: 0.25,
          cyclicReturn: (recCycleRate + recDiagExp) * 1.2,
          stationaryField: presStationary * 0.45,
        }),
        witnesses: recWitnesses,
      },
      causation: {
        rawValue: causRaw,
        subDimensions: [
          { key: 'causalInst', label: 'Causal & Instrument Channels', value: clamp01(fundCausalInst), detail: 'Direct causal/instrument share' },
          { key: 'netEmission', label: 'Net Outward Impulse', value: causNetEmission, detail: `Out ${outFlux.toFixed(2)} vs In ${inReliance.toFixed(2)}` },
          { key: 'cascadeAmp', label: 'Higher-Order Cascade Gain', value: causCascadeAmp, detail: 'Multi-hop k≥2 expansion' },
          { key: 'verbProj', label: 'Action/Verb Projection', value: verbOutShare, detail: `${(verbOutShare * 100).toFixed(0)}% targets verbs` },
        ],
        dependencyDimensions: normalizeDimRecord({
          direct: clamp01(fundCausalInst) * 0.95,
          exponential: causCascadeAmp * 1.15,
          aspectTensor: clamp01(fundCausalInst) * 0.85,
          posTransduction: verbOutShare * 0.8,
          cyclicReturn: 0.2,
          stationaryField: 0.25,
        }),
        witnesses: causWitnesses,
      },
      dependence: {
        rawValue: depRaw,
        subDimensions: [
          { key: 'primGrounding', label: 'Primitive Field Grounding', value: depPrimGrounding, detail: 'Reliance on high-π words' },
          { key: 'genusAnchor', label: 'Genus Root Anchoring', value: depGenusShare, detail: 'Categorical foundation weight' },
          { key: 'inDominance', label: 'Inward Reliance Ratio', value: depInDom, detail: `In/(Out+In)` },
          { key: 'hopDepth', label: 'Multi-Hop Depth', value: depDepth, detail: `Mean ${meanReliantHops.toFixed(2)} hops` },
        ],
        dependencyDimensions: normalizeDimRecord({
          direct: depGenusShare * 0.9,
          exponential: depDepth * 0.85,
          aspectTensor: depGenusShare * 0.75,
          posTransduction: 0.3,
          cyclicReturn: 0.25,
          stationaryField: depPrimGrounding * 1.2,
        }),
        witnesses: depWitnesses,
      },
      reciprocity: {
        rawValue: rcprRaw,
        subDimensions: [
          { key: 'mutualRatio', label: 'Mutual Flow Symmetry', value: recMutualRatio, detail: '2·min(E_ij,E_ji) / Σ' },
          { key: 'symBalance', label: 'Out/In Flux Equilibrium', value: recSymBalance, detail: `Balance ${(recSymBalance * 100).toFixed(0)}%` },
          { key: 'twoHopEcho', label: '2-Hop Direct Echo (A²_ii)', value: recTwoHopEcho, detail: `A²_ii = ${k2Diag.toFixed(3)}` },
          { key: 'partnerDensity', label: 'Reciprocal Partner Density', value: recPartnerDensity, detail: `${mutualPartners} mutual ties` },
        ],
        dependencyDimensions: normalizeDimRecord({
          direct: recTwoHopEcho * 0.9,
          exponential: recMutualRatio * 1.1,
          aspectTensor: eqAspectSym * 0.65,
          posTransduction: 0.35,
          cyclicReturn: recTwoHopEcho * 0.95,
          stationaryField: recSymBalance * 0.55,
        }),
        witnesses: rcprWitnesses,
      },
      hierarchy: {
        rawValue: hierRaw,
        subDimensions: [
          { key: 'upwardAbs', label: 'Upward Abstraction Gradient', value: hierUp, detail: 'Flows into higher-π roots' },
          { key: 'downwardSub', label: 'Downward Subsumption', value: hierDown, detail: 'Subsumes lower-π words' },
          { key: 'rankSpan', label: 'Centrality Rank Span', value: hierSpan, detail: 'Span between roots & leaves' },
          { key: 'genusRelSkew', label: 'Genus/Relator Asymmetry', value: hierGenusSkew, detail: 'Taxonomic tilt' },
        ],
        dependencyDimensions: normalizeDimRecord({
          direct: hierGenusSkew * 0.75,
          exponential: hierSpan * 0.9,
          aspectTensor: hierGenusSkew * 0.65,
          posTransduction: 0.4,
          cyclicReturn: 0.2,
          stationaryField: Math.max(hierUp, hierDown) * 1.2,
        }),
        witnesses: hierWitnesses,
      },
      mediation: {
        rawValue: medRaw,
        subDimensions: [
          { key: 'crossPos', label: 'Cross-POS Transduction', value: crossPosRatio, detail: `${(crossPosRatio * 100).toFixed(0)}% inter-class flow` },
          { key: 'crossAspect', label: 'Cross-Aspect Switching', value: medCrossAspect, detail: `${(medCrossAspect * 100).toFixed(0)}% off-diagonal T` },
          { key: 'posEntropy', label: '16-Channel POS Entropy', value: pos16Entropy, detail: 'Balanced multi-class routing' },
          { key: 'relatorBridge', label: 'Relator/Instrument Conduit', value: medRelatorBridge, detail: 'Bridging operator share' },
        ],
        dependencyDimensions: normalizeDimRecord({
          direct: medRelatorBridge * 0.85,
          exponential: 0.65,
          aspectTensor: medCrossAspect * 1.1,
          posTransduction: (crossPosRatio + pos16Entropy) * 0.95,
          cyclicReturn: 0.25,
          stationaryField: 0.2,
        }),
        witnesses: medWitnesses,
      },
      equivalence: {
        rawValue: eqRaw,
        subDimensions: [
          { key: 'twin1Hop', label: '1-Hop Structural Mirror', value: eqTwin, detail: `Twin: ${pw.nearestNeighborFundamental}` },
          { key: 'overallResonance', label: 'Overall Signature Resonance', value: eqOverallTwin, detail: `Twin: ${pw.nearestNeighborOverall}` },
          { key: 'fieldAlign', label: 'Global Harmonic Alignment', value: eqFieldAlign, detail: `Cos(H_i, H_mesh) = ${eqFieldAlign.toFixed(2)}` },
          { key: 'aspectSym', label: 'Aspect Tensor Symmetry', value: eqAspectSym, detail: 'Transpose invariance of 6×6 T' },
        ],
        dependencyDimensions: normalizeDimRecord({
          direct: eqTwin * 1.0,
          exponential: eqOverallTwin * 1.0,
          aspectTensor: eqAspectSym * 0.85,
          posTransduction: 0.4,
          cyclicReturn: 0.35,
          stationaryField: eqFieldAlign * 0.8,
        }),
        witnesses: eqWitnesses,
      },
    });
  }

  // Min-max & percentile normalize each primitive across all N words so scores reflect structural prominence
  const minRaw: Record<RelationalPrimitiveId, number> = {} as Record<RelationalPrimitiveId, number>;
  const maxRaw: Record<RelationalPrimitiveId, number> = {} as Record<RelationalPrimitiveId, number>;
  const sortedValsByPrim: Record<RelationalPrimitiveId, number[]> = {} as Record<
    RelationalPrimitiveId,
    number[]
  >;

  PRIMITIVE_ORDER.forEach((pId) => {
    const vals = rawByWord.map((r) => r[pId].rawValue);
    minRaw[pId] = Math.min(...vals);
    maxRaw[pId] = Math.max(...vals);
    sortedValsByPrim[pId] = [...vals].sort((a, b) => a - b);
  });

  const normalizedScoresByWord: Array<Record<RelationalPrimitiveId, number>> = [];
  const expansions: Record<string, WordPrimitiveExpansion> = {};

  for (let i = 0; i < n; i++) {
    const w = words[i];
    const pw = perWord[i];
    const primitives = {} as Record<RelationalPrimitiveId, PrimitivePropertyProfile>;
    const scoresMap = {} as Record<RelationalPrimitiveId, number>;

    PRIMITIVE_ORDER.forEach((pId) => {
      const rawNode = rawByWord[i][pId];
      const span = Math.max(1e-6, maxRaw[pId] - minRaw[pId]);
      const normScore = clamp01((rawNode.rawValue - minRaw[pId]) / span);
      const sorted = sortedValsByPrim[pId];
      const rankIdx = sorted.findIndex((v) => v >= rawNode.rawValue);
      const percentile = n > 1 ? Math.round(((rankIdx >= 0 ? rankIdx : 0) / (n - 1)) * 100) : 100;

      scoresMap[pId] = normScore;
      primitives[pId] = {
        id: pId,
        score: normScore,
        percentile,
        rawValue: rawNode.rawValue,
        subDimensions: rawNode.subDimensions,
        dependencyDimensions: rawNode.dependencyDimensions,
        witnesses: rawNode.witnesses,
      };
    });

    normalizedScoresByWord.push(scoresMap);

    const rankedPrimitives = [...PRIMITIVE_ORDER].sort(
      (a, b) => primitives[b].score - primitives[a].score
    );

    // Aggregate 6D multi-dimensional dependency profile weighted by active primitives
    const dimAcc: Record<DependencyDimensionKey, number> = {
      direct: 0,
      exponential: 0,
      aspectTensor: 0,
      posTransduction: 0,
      cyclicReturn: 0,
      stationaryField: 0,
    };
    PRIMITIVE_ORDER.forEach((pId) => {
      const s = 0.25 + primitives[pId].score;
      DEPENDENCY_DIM_ORDER.forEach((d) => {
        dimAcc[d] += s * primitives[pId].dependencyDimensions[d];
      });
    });
    const multiDimProfile = normalizeDimRecord(dimAcc);
    const dominantDimension = [...DEPENDENCY_DIM_ORDER].sort(
      (a, b) => multiDimProfile[b] - multiDimProfile[a]
    )[0];

    // 6 Bipolar Polarity Axes
    const makeAxis = (
      id: string,
      label: string,
      leftLabel: string,
      rightLabel: string,
      leftP: RelationalPrimitiveId,
      rightP: RelationalPrimitiveId,
      bothHighSynth: string,
      leftSynth: string,
      rightSynth: string
    ): PrimitivePolarityAxis => {
      const l = primitives[leftP].score;
      const r = primitives[rightP].score;
      const balance = Math.max(-1, Math.min(1, r - l));
      const tension = clamp01(Math.sqrt(l * r));
      const synthesis =
        tension > 0.55
          ? bothHighSynth
          : balance < -0.15
          ? leftSynth
          : balance > 0.15
          ? rightSynth
          : 'Equilibrium between opposing relational poles.';
      return {
        id,
        label,
        leftLabel,
        rightLabel,
        leftPrimitive: leftP,
        rightPrimitive: rightP,
        balance,
        tension,
        synthesis,
      };
    };

    // Duality similarity vs difference poles directly from duality subDimensions
    const simSub = primitives.duality.subDimensions[0]?.value ?? 0.5;
    const diffSub = primitives.duality.subDimensions[1]?.value ?? 0.5;
    const dualBalance = Math.max(-1, Math.min(1, diffSub - simSub));
    const dualSubTension = clamp01(Math.sqrt(simSub * diffSub));

    const polarityAxes: PrimitivePolarityAxis[] = [
      makeAxis(
        'ontic',
        'Ontic Field Axis',
        'Presence',
        'Absence',
        'presence',
        'absence',
        'Anchored hub operating near structural boundary holes.',
        'High-occupancy anchor radiating persistent field weight.',
        'Boundary-marking deficit operating at sparse margins.'
      ),
      makeAxis(
        'topology',
        'Topological Binding Axis',
        'Division',
        'Union',
        'division',
        'union',
        'Dialectical hinge: cleaves separate clusters while binding inner triads.',
        'Bifurcates neighborhoods into distinct uncoupled branches.',
        'Fuses neighbors into tightly closed triangular assemblies.'
      ),
      {
        id: 'duality',
        label: 'Duality (Similarity ↔ Difference)',
        leftLabel: 'Similarity',
        rightLabel: 'Difference',
        leftPrimitive: 'duality',
        rightPrimitive: 'duality',
        balance: dualBalance,
        tension: dualSubTension,
        synthesis:
          dualSubTension > 0.52
            ? `Mirrors "${pw.nearestNeighborFundamental}" at k=1 yet diverges sharply under exponential flow.`
            : dualBalance > 0.12
            ? 'Strongly directional asymmetry separates outgoing projections from incoming reliance.'
            : 'Balanced reciprocal mirroring across incoming and outgoing neighborhoods.',
      },
      makeAxis(
        'agency',
        'Directional Agency Axis',
        'Dependence',
        'Causation',
        'dependence',
        'causation',
        'Reliant generator: draws from deep genus roots to project downstream cascades.',
        'Foundational sink anchored in primitive genera and upstream ties.',
        'Generative impulse projecting causal and instrumental cascades.'
      ),
      makeAxis(
        'closure',
        'Closure vs. Taxonomic Axis',
        'Recursion',
        'Hierarchy',
        'recursion',
        'hierarchy',
        'Self-referential backbone spanning multiple taxonomic strata.',
        'Tight circular return loop sustaining definitional self-reference.',
        'Vertical elevation spanning foundational roots to specialized dependents.'
      ),
      makeAxis(
        'transduction',
        'Transduction vs. Echo Axis',
        'Mediation',
        'Equivalence',
        'mediation',
        'equivalence',
        'Symmetric bridge translating across POS classes without losing harmonic echo.',
        'Active cross-POS and cross-aspect transducer across grammatical boundaries.',
        'Harmonic twin preserving structural symmetry with the global field.'
      ),
    ];

    // Relational archetype & synthesized expansion insights
    const top1 = rankedPrimitives[0];
    const top2 = rankedPrimitives[1];
    const low1 = rankedPrimitives[rankedPrimitives.length - 1];
    const relationalArchetype = `${PRIMITIVE_META[top1].label}-${PRIMITIVE_META[top2].label} Nexus`;

    const expansionInsights: WordExpansionInsight[] = [
      {
        title: `Primary Primitive: ${PRIMITIVE_META[top1].label} (${Math.round(primitives[top1].score * 100)}%)`,
        primitiveId: top1,
        statement: `"${w.word}" exhibits peak ${PRIMITIVE_META[top1].label.toLowerCase()} (top ${100 - primitives[top1].percentile}% of lexicon): ${PRIMITIVE_META[top1].summary}`,
        evidence:
          primitives[top1].witnesses.length > 0
            ? `Witnessed via ${primitives[top1].witnesses
                .slice(0, 3)
                .map((wt) => `${wt.word} (${wt.role})`)
                .join(' · ')}`
            : `Strongest dimension: ${DEPENDENCY_DIM_META[dominantDimension].label}`,
      },
      {
        title: `Secondary Coupling: ${PRIMITIVE_META[top2].label} (${Math.round(primitives[top2].score * 100)}%)`,
        primitiveId: top2,
        statement: `Its ${PRIMITIVE_META[top1].label.toLowerCase()} co-activates with ${PRIMITIVE_META[top2].label.toLowerCase()}, routing dependency primarily through ${DEPENDENCY_DIM_META[dominantDimension].short}.`,
        evidence:
          primitives[top2].subDimensions
            .slice(0, 2)
            .map((sd) => `${sd.label}: ${Math.round(sd.value * 100)}%`)
            .join(' · '),
      },
      {
        title: `Duality Dialectic (Similarity vs. Difference)`,
        primitiveId: 'duality',
        statement:
          simSub > 0.45 && diffSub > 0.45
            ? `"${w.word}" carries high dialectical duality — sharing 1-hop structure with "${pw.nearestNeighborFundamental}" while diverging into "${pw.nearestNeighborOverall}" across higher-order cascades.`
            : diffSub >= simSub
            ? `Directional difference dominates (${Math.round(diffSub * 100)}%): what "${w.word}" projects outward differs markedly from what flows back into it.`
            : `Similarity dominates (${Math.round(simSub * 100)}%): outgoing and incoming dependency envelopes closely mirror "${pw.nearestNeighborFundamental}".`,
        evidence: `Similarity ${(simSub * 100).toFixed(0)}% · Difference ${(diffSub * 100).toFixed(0)}% · ΔSep ${(pw.overallSeparation - pw.fundamentalSeparation).toFixed(3)}`,
      },
      {
        title: `Division vs. Union Structural Role`,
        primitiveId: primitives.division.score >= primitives.union.score ? 'division' : 'union',
        statement:
          primitives.division.score >= primitives.union.score
            ? `Acts as a semantic divider (${Math.round(primitives.division.score * 100)}%): bridges weakly interconnected clusters across grammatical classes rather than closing dense triangles.`
            : `Acts as a semantic unifier (${Math.round(primitives.union.score * 100)}%): binds neighboring concepts into closed triangular assemblies and convergent inflows.`,
        evidence: `Division ${(primitives.division.score * 100).toFixed(0)}% vs. Union ${(primitives.union.score * 100).toFixed(0)}%`,
      },
      {
        title: `Minimal Counter-Pole: Low ${PRIMITIVE_META[low1].label}`,
        primitiveId: low1,
        statement: `"${w.word}" shows minimal ${PRIMITIVE_META[low1].label.toLowerCase()} (${Math.round(primitives[low1].score * 100)}%), defining the boundary where its relational work gives way to ${PRIMITIVE_META[top1].label.toLowerCase()}.`,
        evidence: `Presence ${(primitives.presence.score * 100).toFixed(0)}% · Absence ${(primitives.absence.score * 100).toFixed(0)}% · Cycle ${cycles[i].length >= 2 ? `${cycles[i].length - 1} hops` : 'open'}`,
      },
    ];

    expansions[w.word] = {
      word: w.word,
      pos: w.pos,
      primitives,
      rankedPrimitives,
      polarityAxes,
      dominantDimension,
      multiDimProfile,
      relationalArchetype,
      expansionInsights,
    };
  }

  // Compute global 12x12 inter-primitive dependency correlation matrix, means & exemplars
  const globalMeans = {} as Record<RelationalPrimitiveId, number>;
  const dependencyMatrix = {} as Record<
    RelationalPrimitiveId,
    Record<RelationalPrimitiveId, number>
  >;
  const topExemplars = {} as PrimitiveFieldMetrics['topExemplars'];

  PRIMITIVE_ORDER.forEach((p1) => {
    const col1 = normalizedScoresByWord.map((row) => row[p1]);
    const mean1 = col1.reduce((a, b) => a + b, 0) / Math.max(1, n);
    globalMeans[p1] = mean1;

    topExemplars[p1] = words
      .map((w, idx) => ({
        word: w.word,
        pos: w.pos,
        score: normalizedScoresByWord[idx][p1],
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 8);

    dependencyMatrix[p1] = {} as Record<RelationalPrimitiveId, number>;
    PRIMITIVE_ORDER.forEach((p2) => {
      if (p1 === p2) {
        dependencyMatrix[p1][p2] = 1;
        return;
      }
      const col2 = normalizedScoresByWord.map((row) => row[p2]);
      const mean2 = col2.reduce((a, b) => a + b, 0) / Math.max(1, n);
      let num = 0;
      let d1 = 0;
      let d2 = 0;
      for (let i = 0; i < n; i++) {
        const a = col1[i] - mean1;
        const b = col2[i] - mean2;
        num += a * b;
        d1 += a * a;
        d2 += b * b;
      }
      const denom = Math.sqrt(d1 * d2);
      dependencyMatrix[p1][p2] = denom > 1e-9 ? Math.max(-1, Math.min(1, num / denom)) : 0;
    });
  });

  return {
    expansions,
    fieldMetrics: {
      dependencyMatrix,
      globalMeans,
      topExemplars,
    },
  };
}
