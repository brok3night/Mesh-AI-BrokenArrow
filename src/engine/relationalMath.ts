import { ASPECT_ORDER, POS_META, POS_ORDER } from '../data/closedLexicon';
import { computeRelationalPrimitives } from './relationalPrimitives';
import {
  AspectInterconnection,
  AspectType,
  ClosureAudit,
  DirectedAspectEdge,
  ExponentialConnection,
  GlobalSignatureMetrics,
  LexiconWord,
  PartOfSpeech,
  PathTrace,
  RelationalMeshModel,
  ReliantEntry,
  WordAspectChannelSummary,
  WordSignature,
} from '../types/lexicon';

const ASPECT_BASE_WEIGHT: Record<AspectType, number> = {
  genus: 1.45,
  causal: 1.25,
  instrument: 1.2,
  actant: 1.1,
  modifier: 0.9,
  relator: 0.65,
};

export function tokenizeDefinition(definition: string): string[] {
  return definition
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

/**
 * Infers the semantic aspect of a defining token relative to the source word's POS,
 * the target word's POS, and its preceding syntactic cue.
 */
export function inferAspect(
  sourcePos: PartOfSpeech,
  targetWord: LexiconWord,
  prevToken: string | undefined,
  indexInDef: number
): AspectType {
  if (targetWord.pos === 'relator') return 'relator';
  if (prevToken === 'by' || prevToken === 'with') return 'instrument';
  if (prevToken === 'to' || prevToken === 'for') {
    return targetWord.pos === 'verb' ? 'causal' : 'actant';
  }
  if (indexInDef === 0 && targetWord.pos === sourcePos) return 'genus';
  if (targetWord.pos === 'adjective') return 'modifier';
  if (sourcePos === 'noun' && targetWord.pos === 'noun' && indexInDef <= 2) return 'genus';
  if (sourcePos === 'verb' && targetWord.pos === 'verb' && indexInDef <= 1) return 'genus';
  if (targetWord.pos === 'verb') return 'causal';
  return 'actant';
}

function emptyPosRecord(): Record<PartOfSpeech, number> {
  return { noun: 0, verb: 0, adjective: 0, relator: 0 };
}

function emptyAspectRecord(): Record<AspectType, number> {
  return { genus: 0, actant: 0, instrument: 0, modifier: 0, causal: 0, relator: 0 };
}

function normalizeVector(vec: number[]): number[] {
  const norm = Math.sqrt(vec.reduce((acc, v) => acc + v * v, 0));
  if (norm < 1e-12) return vec.map(() => 0);
  return vec.map((v) => v / norm);
}

export function hashHarmonics(pos: PartOfSpeech, harmonics: number[]): string {
  let h = 2166136261;
  for (let i = 0; i < harmonics.length; i++) {
    const quantized = Math.round(harmonics[i] * 997);
    h ^= quantized;
    h = Math.imul(h, 16777619);
  }
  const hex = (h >>> 0).toString(16).toUpperCase().padStart(8, '0').slice(0, 4);
  return `${POS_META[pos].short}·${hex}`;
}

function multiplyWithSparseRight(
  A: number[][],
  sparseB: Array<Array<{ j: number; w: number }>>
): number[][] {
  const n = A.length;
  const C: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    const rowA = A[i];
    const rowC = C[i];
    for (let k = 0; k < n; k++) {
      const aik = rowA[k];
      if (aik === 0) continue;
      const bEdges = sparseB[k];
      for (let idx = 0; idx < bEdges.length; idx++) {
        const e = bEdges[idx];
        rowC[e.j] += aik * e.w;
      }
    }
  }
  return C;
}

function matrixRowEntropy(M: number[][]): number {
  const n = M.length;
  if (n === 0) return 0;
  let totalEntropy = 0;
  let validRows = 0;
  for (let i = 0; i < n; i++) {
    const sum = M[i].reduce((a, b) => a + b, 0);
    if (sum <= 1e-12) continue;
    validRows++;
    let h = 0;
    for (let j = 0; j < n; j++) {
      const p = M[i][j] / sum;
      if (p > 1e-12) h -= p * Math.log2(p);
    }
    totalEntropy += h;
  }
  return validRows > 0 ? totalEntropy / (validRows * Math.log2(Math.max(2, n))) : 0;
}

function findShortestCycle(adjList: number[][], startIdx: number, words: LexiconWord[]): string[] {
  const n = words.length;
  const parent = new Int32Array(n).fill(-1);
  const visited = new Uint8Array(n);
  const queue: number[] = [];

  for (const next of adjList[startIdx]) {
    if (next === startIdx) {
      return [words[startIdx].word, words[startIdx].word];
    }
    if (!visited[next]) {
      visited[next] = 1;
      parent[next] = startIdx;
      queue.push(next);
    }
  }

  let head = 0;
  while (head < queue.length) {
    const curr = queue[head++];
    for (const next of adjList[curr]) {
      if (next === startIdx) {
        // Reconstruct cycle
        const rev: string[] = [words[startIdx].word];
        let p = curr;
        while (p !== startIdx && p !== -1) {
          rev.push(words[p].word);
          p = parent[p];
        }
        rev.push(words[startIdx].word);
        return rev.reverse();
      }
      if (!visited[next]) {
        visited[next] = 1;
        parent[next] = curr;
        queue.push(next);
      }
    }
  }
  return [];
}

/**
 * Computes the complete Fundamental + Exponential + Overall Relational Signature Mesh.
 */
export function buildRelationalMesh(
  words: LexiconWord[],
  options: {
    maxOrder: number;
    alpha: number;
    activeAspects: Set<AspectType>;
  }
): RelationalMeshModel {
  const { maxOrder, alpha, activeAspects } = options;
  const n = words.length;
  const wordIndex: Record<string, number> = {};
  const wordMap: Record<string, LexiconWord> = {};
  words.forEach((w, idx) => {
    wordIndex[w.word] = idx;
    wordMap[w.word] = w;
  });

  let totalTokens = 0;
  let resolvedTokens = 0;
  const unresolvedTokens: Array<{ word: string; token: string }> = [];

  const rawEdges: DirectedAspectEdge[] = [];
  // Weighted adjacency matrix A_raw[i][j]
  const rawMatrix: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));
  // Unfiltered topological adjacency for cycle verification
  const fullAdjList: number[][] = Array.from({ length: n }, () => []);
  // Dominant aspect lookup between i -> j
  const edgeAspectMap: Record<string, AspectType> = {};

  for (let i = 0; i < n; i++) {
    const src = words[i];
    const tokens = tokenizeDefinition(src.definition);
    const seenEdgeTargets = new Map<string, { weight: number; aspect: AspectType }>();

    tokens.forEach((tok, tokIdx) => {
      totalTokens++;
      const targetWord = wordMap[tok];
      if (!targetWord) {
        unresolvedTokens.push({ word: src.word, token: tok });
        return;
      }
      resolvedTokens++;
      const j = wordIndex[tok];
      if (j === i) return; // ignore self-loop token if any

      if (!fullAdjList[i].includes(j)) {
        fullAdjList[i].push(j);
      }

      const explicit = src.explicitAspects?.[tok];
      const aspect = explicit ?? inferAspect(src.pos, targetWord, tokens[tokIdx - 1], tokIdx);

      if (!activeAspects.has(aspect)) return;

      const w = ASPECT_BASE_WEIGHT[aspect];
      const existing = seenEdgeTargets.get(tok);
      if (existing) {
        existing.weight += w * 0.5;
      } else {
        seenEdgeTargets.set(tok, { weight: w, aspect });
      }
    });

    const rowSum = Array.from(seenEdgeTargets.values()).reduce((acc, v) => acc + v.weight, 0);
    seenEdgeTargets.forEach((val, targetToken) => {
      const j = wordIndex[targetToken];
      const normW = rowSum > 0 ? val.weight / rowSum : 0;
      rawMatrix[i][j] = normW;
      edgeAspectMap[`${i}:${j}`] = val.aspect;
      rawEdges.push({
        id: `${src.word}->${targetToken}`,
        source: src.word,
        target: targetToken,
        sourcePos: src.pos,
        targetPos: wordMap[targetToken].pos,
        aspect: val.aspect,
        weight: val.weight,
        normalizedWeight: normW,
      });
    });
  }

  // Build sparse representation of rawMatrix for fast matrix powers
  const sparseRawRows: Array<Array<{ j: number; w: number }>> = Array.from(
    { length: n },
    () => []
  );
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (rawMatrix[i][j] > 0) {
        sparseRawRows[i].push({ j, w: rawMatrix[i][j] });
      }
    }
  }

  // Compute matrix powers A^1 .. A^K (where K = max(6, maxOrder) for full series convergence)
  const seriesDepth = Math.max(6, maxOrder);
  const orderMatrices: number[][][] = [rawMatrix];
  for (let k = 2; k <= seriesDepth; k++) {
    orderMatrices.push(multiplyWithSparseRight(orderMatrices[k - 2], sparseRawRows));
  }

  // Compute Exponential Relational Mapping E(alpha) = sum_{k=1}^{maxOrder} (alpha^k / k!) A^k
  // Plus full series E_full up to seriesDepth for distinct overall signature calculation
  const exponentialMatrix: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));
  const fullExpMatrix: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));

  const spectralEnergyByOrder: Array<{ order: number; energy: number; entropy: number }> = [];

  let factorial = 1;
  for (let k = 1; k <= seriesDepth; k++) {
    factorial *= k;
    const coeff = Math.pow(alpha, k) / factorial;
    const Ak = orderMatrices[k - 1];
    let orderEnergy = 0;

    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const val = coeff * Ak[i][j];
        fullExpMatrix[i][j] += val;
        if (k <= maxOrder) {
          exponentialMatrix[i][j] += val;
          orderEnergy += val;
        }
      }
    }

    if (k <= maxOrder) {
      spectralEnergyByOrder.push({
        order: k,
        energy: orderEnergy / Math.max(1, n),
        entropy: matrixRowEntropy(Ak),
      });
    }
  }

  // Compute stationary equilibrium centrality via damped power iteration on rawMatrix
  let stationary = new Array(n).fill(1 / Math.max(1, n));
  const damping = 0.88;
  for (let iter = 0; iter < 32; iter++) {
    const next = new Array(n).fill((1 - damping) / Math.max(1, n));
    for (let i = 0; i < n; i++) {
      const rowSum = rawMatrix[i].reduce((a, b) => a + b, 0);
      if (rowSum < 1e-12) {
        const share = (damping * stationary[i]) / Math.max(1, n);
        for (let j = 0; j < n; j++) next[j] += share;
      } else {
        for (let j = 0; j < n; j++) {
          if (rawMatrix[i][j] > 0) {
            next[j] += damping * stationary[i] * rawMatrix[i][j];
          }
        }
      }
    }
    stationary = next;
  }

  // Shortest cycles for each word & strongly connected estimate
  const cycles: string[][] = [];
  let cyclicWords = 0;
  for (let i = 0; i < n; i++) {
    const cyc = findShortestCycle(fullAdjList, i, words);
    cycles.push(cyc);
    if (cyc.length >= 2) cyclicWords++;
  }

  // Compute Full Word-Aspect Exponential Tensor T of dimension M = N * 6
  // State s(i, a) = i * 6 + a represents (word i, aspect a)
  const numAspects = ASPECT_ORDER.length; // 6
  const M = n * numAspects;
  const aspectIdxMap: Record<AspectType, number> = {
    genus: 0,
    actant: 1,
    instrument: 2,
    modifier: 3,
    causal: 4,
    relator: 5,
  };

  // Word j's outgoing aspect distribution (how incoming flow to word j distributes across j's aspects)
  const wordAspectShare: number[][] = Array.from({ length: n }, () => new Array(numAspects).fill(0));
  for (let j = 0; j < n; j++) {
    let sum = 0;
    for (let k = 0; k < n; k++) {
      if (rawMatrix[j][k] > 0) {
        const asp = edgeAspectMap[`${j}:${k}`];
        if (asp) {
          const aIdx = aspectIdxMap[asp];
          wordAspectShare[j][aIdx] += rawMatrix[j][k];
          sum += rawMatrix[j][k];
        }
      }
    }
    if (sum > 1e-12) {
      // Blend 88% outgoing aspect distribution + 12% uniform receptivity across all 6 aspects
      for (let b = 0; b < numAspects; b++) {
        wordAspectShare[j][b] = 0.88 * (wordAspectShare[j][b] / sum) + 0.12 * (1 / numAspects);
      }
    } else {
      for (let b = 0; b < numAspects; b++) {
        wordAspectShare[j][b] = 1 / numAspects;
      }
    }
  }

  // Build fundamental 1-hop Word-Aspect -> Word sparse edges and factorized M1 (M x n)
  const M1 = new Float64Array(M * n);
  const sparseAspectToWord: Array<Array<{ j: number; w: number }>> = Array.from(
    { length: M },
    () => []
  );

  for (let i = 0; i < n; i++) {
    const perAspectTargets: Array<Array<{ j: number; weight: number }>> = Array.from(
      { length: numAspects },
      () => []
    );
    const edgesI = sparseRawRows[i];
    for (let eIdx = 0; eIdx < edgesI.length; eIdx++) {
      const { j, w } = edgesI[eIdx];
      const asp = edgeAspectMap[`${i}:${j}`];
      if (asp) {
        perAspectTargets[aspectIdxMap[asp]].push({ j, weight: w });
      }
    }

    for (let a = 0; a < numAspects; a++) {
      const rIdx = i * numAspects + a;
      const rOff = rIdx * n;
      const targets = perAspectTargets[a];
      if (targets.length === 0) continue;

      const aspSum = targets.reduce((acc, t) => acc + t.weight, 0);
      for (const t of targets) {
        const w_ia_j = aspSum > 0 ? t.weight / aspSum : 0;
        sparseAspectToWord[rIdx].push({ j: t.j, w: w_ia_j });
        M1[rOff + t.j] = w_ia_j;
      }
    }
  }

  // Compute T^k and E_aspect = sum_{k=1}^{maxOrder} (alpha^k / k!) T^k
  // Exact rank-factorization: T_k[r, (j, b)] = M_k[r, j] * wordAspectShare[j][b],
  // where M_1[r, j] = W[r, j] and M_k = M_{k-1} * S_word with S_word[u, j] = sum_a share[u, a] * W[(u, a), j].
  const sWordDense = new Float64Array(n * n);
  for (let u = 0; u < n; u++) {
    const uShare = wordAspectShare[u];
    const uOff = u * n;
    for (let a = 0; a < numAspects; a++) {
      const sVal = uShare[a];
      if (sVal === 0) continue;
      const edges = sparseAspectToWord[u * numAspects + a];
      for (let eIdx = 0; eIdx < edges.length; eIdx++) {
        const edge = edges[eIdx];
        sWordDense[uOff + edge.j] += sVal * edge.w;
      }
    }
  }
  const sparseSWord: Array<Array<{ j: number; w: number }>> = Array.from({ length: n }, () => []);
  for (let u = 0; u < n; u++) {
    const uOff = u * n;
    for (let j = 0; j < n; j++) {
      const w = sWordDense[uOff + j];
      if (w > 0) sparseSWord[u].push({ j, w });
    }
  }

  let prevM = new Float64Array(M1);
  const expM = new Float64Array(M * n);
  const activeAspectRows: number[] = [];
  for (let r = 0; r < M; r++) {
    if (sparseAspectToWord[r].length > 0) {
      activeAspectRows.push(r);
    }
  }

  let aspFactorial = 1;
  for (let k = 1; k <= maxOrder; k++) {
    aspFactorial *= k;
    const coeff = Math.pow(alpha, k) / aspFactorial;

    if (k > 1) {
      const nextM = new Float64Array(M * n);
      for (let aIdx = 0; aIdx < activeAspectRows.length; aIdx++) {
        const r = activeAspectRows[aIdx];
        const rOff = r * n;
        for (let u = 0; u < n; u++) {
          const valRU = prevM[rOff + u];
          if (valRU === 0) continue;
          const sEdges = sparseSWord[u];
          for (let eIdx = 0; eIdx < sEdges.length; eIdx++) {
            const edge = sEdges[eIdx];
            nextM[rOff + edge.j] += valRU * edge.w;
          }
        }
      }
      prevM = nextM;
    }

    for (let aIdx = 0; aIdx < activeAspectRows.length; aIdx++) {
      const r = activeAspectRows[aIdx];
      const rOff = r * n;
      for (let j = 0; j < n; j++) {
        const val = prevM[rOff + j];
        if (val !== 0) expM[rOff + j] += coeff * val;
      }
    }
  }

  // Extract all non-trivial Word-Aspect <-> Word-Aspect interconnections directly from factorized expM * wordAspectShare
  const aspectInterconnections: AspectInterconnection[] = [];
  const globalAspectCoupling: Record<AspectType, Record<AspectType, number>> = {
    genus: emptyAspectRecord(),
    actant: emptyAspectRecord(),
    instrument: emptyAspectRecord(),
    modifier: emptyAspectRecord(),
    causal: emptyAspectRecord(),
    relator: emptyAspectRecord(),
  };
  let globalAspectFlowTotal = 0;

  // Also accumulate incoming exponential weight per (word, aspect)
  const wordAspectInTotal: number[][] = Array.from({ length: n }, () => new Array(numAspects).fill(0));

  for (let i = 0; i < n; i++) {
    for (let a = 0; a < numAspects; a++) {
      const rIdx = i * numAspects + a;
      if (sparseAspectToWord[rIdx].length === 0) continue;
      const rMOff = rIdx * n;
      const srcAsp = ASPECT_ORDER[a];
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        const mVal = expM[rMOff + j];
        if (mVal <= 1e-4) continue;
        const m1Val = M1[rMOff + j];
        const share = wordAspectShare[j];
        const tgtPos = words[j].pos;
        const tgtWord = words[j].word;
        for (let b = 0; b < numAspects; b++) {
          const sb = share[b];
          const expW = mVal * sb;
          if (expW <= 1e-4) continue;
          const tgtAsp = ASPECT_ORDER[b];
          globalAspectCoupling[srcAsp][tgtAsp] += expW;
          globalAspectFlowTotal += expW;
          wordAspectInTotal[j][b] += expW;

          if (expW >= 0.0025) {
            aspectInterconnections.push({
              sourceWord: words[i].word,
              sourceAspect: srcAsp,
              targetWord: tgtWord,
              targetAspect: tgtAsp,
              sourcePos: words[i].pos,
              targetPos: tgtPos,
              fundamentalWeight: m1Val * sb,
              exponentialWeight: expW,
            });
          }
        }
      }
    }
  }
  aspectInterconnections.sort((a, b) => b.exponentialWeight - a.exponentialWeight);

  if (globalAspectFlowTotal > 0) {
    ASPECT_ORDER.forEach((a1) =>
      ASPECT_ORDER.forEach((a2) => {
        globalAspectCoupling[a1][a2] /= globalAspectFlowTotal;
      })
    );
  }

  // Build Fundamental 12-harmonic vectors and Exponential 12-harmonic vectors for every word
  // Harmonic slots (12 dimensions):
  // [0..3]: Outgoing POS weights (N, V, Adj, Rel)
  // [4..7]: Incoming POS reliance weights (N, V, Adj, Rel)
  // [8..11]: Aspect / Structural harmonics (Genus+Actant, Instrument, Modifier, Causal+Relator)
  const fundamentalHarmonicMap: number[][] = [];
  const exponentialHarmonicMap: number[][] = [];
  const overallHarmonicMap: number[][] = [];

  const fundamentalRawVecs: Array<{ idx: Uint16Array; val: Float64Array } | null> = [];
  const overallRawVecs: Array<{ idx: Uint16Array; val: Float64Array } | null> = [];

  const perWordStats = words.map((w, i) => {
    const fundPosOut = emptyPosRecord();
    const fundPosIn = emptyPosRecord();
    const fundAspectOut = emptyAspectRecord();
    const expPosOut = emptyPosRecord();
    const expPosIn = emptyPosRecord();
    const posPairCoupling: Record<string, number> = {};
    POS_ORDER.forEach((p1) =>
      POS_ORDER.forEach((p2) => {
        posPairCoupling[`${p1}->${p2}`] = 0;
      })
    );

    let expOutFlux = 0;
    let expInReliance = 0;

    for (let j = 0; j < n; j++) {
      const targetPos = words[j].pos;
      const fOut = rawMatrix[i][j];
      const fIn = rawMatrix[j][i];
      const eOut = exponentialMatrix[i][j];
      const eIn = exponentialMatrix[j][i];

      if (fOut > 0) {
        fundPosOut[targetPos] += fOut;
        const asp = edgeAspectMap[`${i}:${j}`];
        if (asp) fundAspectOut[asp] += fOut;
      }
      if (fIn > 0) {
        fundPosIn[words[j].pos] += fIn;
      }
      if (eOut > 0) {
        expPosOut[targetPos] += eOut;
        expOutFlux += eOut;
      }
      if (eIn > 0) {
        expPosIn[words[j].pos] += eIn;
        expInReliance += eIn;
      }
    }

    // Compute 2-hop & 3-hop POS-to-POS coupling experienced along walks starting from i
    for (let m = 0; m < n; m++) {
      const w_im = (i === m ? 1 : 0) * 0.5 + exponentialMatrix[i][m];
      if (w_im <= 1e-6) continue;
      const mPos = words[m].pos;
      const mEdges = sparseRawRows[m];
      for (let eIdx = 0; eIdx < mEdges.length; eIdx++) {
        const edge = mEdges[eIdx];
        const key = `${mPos}->${words[edge.j].pos}`;
        posPairCoupling[key] += w_im * edge.w;
      }
    }

    // Compute per-word 6x6 Aspect-to-Aspect coupling & per-aspect channels from factorized expM * wordAspectShare
    const aspectToAspectMatrix: Record<AspectType, Record<AspectType, number>> = {
      genus: emptyAspectRecord(),
      actant: emptyAspectRecord(),
      instrument: emptyAspectRecord(),
      modifier: emptyAspectRecord(),
      causal: emptyAspectRecord(),
      relator: emptyAspectRecord(),
    };
    const aspectChannels: WordAspectChannelSummary[] = [];

    for (let a = 0; a < numAspects; a++) {
      const srcAsp = ASPECT_ORDER[a];
      const rIdx = i * numAspects + a;
      const rMOff = rIdx * n;
      let channelExpOut = 0;
      const topTargets: WordAspectChannelSummary['topTargets'] = [];

      if (sparseAspectToWord[rIdx].length > 0) {
        for (let j = 0; j < n; j++) {
          if (i === j) continue;
          const mVal = expM[rMOff + j];
          if (mVal <= 1e-5) continue;
          const m1Val = M1[rMOff + j];
          const share = wordAspectShare[j];
          const tgtWord = words[j].word;
          const tgtPos = words[j].pos;
          for (let b = 0; b < numAspects; b++) {
            const sb = share[b];
            const expW = mVal * sb;
            if (expW <= 1e-5) continue;
            const tgtAsp = ASPECT_ORDER[b];
            aspectToAspectMatrix[srcAsp][tgtAsp] += expW;
            channelExpOut += expW;
            if (expW >= 0.002) {
              topTargets.push({
                targetWord: tgtWord,
                targetAspect: tgtAsp,
                targetPos: tgtPos,
                exponentialWeight: expW,
                fundamentalWeight: m1Val * sb,
              });
            }
          }
        }
      }

      topTargets.sort((x, y) => y.exponentialWeight - x.exponentialWeight);
      aspectChannels.push({
        aspect: srcAsp,
        fundamentalOut: fundAspectOut[srcAsp],
        exponentialOut: channelExpOut,
        exponentialIn: wordAspectInTotal[i][a],
        topTargets: topTargets.slice(0, 8),
      });
    }

    // Normalize POS distributions
    const normFundOut = normalizeVector(POS_ORDER.map((p) => fundPosOut[p]));
    const normFundIn = normalizeVector(POS_ORDER.map((p) => fundPosIn[p]));
    const normExpOut = normalizeVector(POS_ORDER.map((p) => expPosOut[p]));
    const normExpIn = normalizeVector(POS_ORDER.map((p) => expPosIn[p]));

    const fundAspectVec = normalizeVector([
      fundAspectOut.genus + fundAspectOut.actant * 0.6,
      fundAspectOut.instrument + fundAspectOut.causal * 0.4,
      fundAspectOut.modifier,
      fundAspectOut.relator + fundAspectOut.causal * 0.6,
    ]);

    // Exponential aspect projection from the full 6x6 aspectToAspectMatrix
    const expAspectProjected = [
      ASPECT_ORDER.reduce((acc, a) => acc + aspectToAspectMatrix[a].genus + aspectToAspectMatrix[a].actant * 0.6, 0),
      ASPECT_ORDER.reduce((acc, a) => acc + aspectToAspectMatrix[a].instrument + aspectToAspectMatrix[a].causal * 0.4, 0),
      ASPECT_ORDER.reduce((acc, a) => acc + aspectToAspectMatrix[a].modifier, 0),
      ASPECT_ORDER.reduce((acc, a) => acc + aspectToAspectMatrix[a].relator + aspectToAspectMatrix[a].causal * 0.6, 0),
    ];
    const normExpAspect = normalizeVector(expAspectProjected);

    const fundHarmonics = [...normFundOut, ...normFundIn, ...fundAspectVec].map((v) =>
      Math.min(1, Math.max(0.08, v * 0.92 + 0.08))
    );
    const expHarmonics = [...normExpOut, ...normExpIn, ...normExpAspect].map((v) =>
      Math.min(1, Math.max(0.08, v * 0.92 + 0.08))
    );

    // Distinct Overall Relational Signature combines Fundamental Basis + Exponential Cascade + POS-Pair Tensor
    // + word-specific spectral projection across the N-dimensional exponential row
    const spectralBins = new Array(4).fill(0);
    for (let j = 0; j < n; j++) {
      spectralBins[j % 4] += fullExpMatrix[i][j] * (1 + stationary[j] * 10);
    }
    const normSpecBins = normalizeVector(spectralBins);

    const overallHarmonics = fundHarmonics.map((fVal, idx) => {
      const eVal = expHarmonics[idx];
      const specMod = normSpecBins[idx % 4] * 0.28;
      const raw = 0.36 * fVal + 0.44 * eVal + specMod;
      return Math.min(1, Math.max(0.12, raw));
    });

    fundamentalHarmonicMap.push(fundHarmonics);
    exponentialHarmonicMap.push(expHarmonics);
    overallHarmonicMap.push(overallHarmonics);

    // Build sparse unit-normalized vectors directly for exact fast nearest-neighbor separation
    const fundIdxList: number[] = [];
    const fundValList: number[] = [];
    let fundNormSq = 0;
    const rawRow = rawMatrix[i];
    for (let j = 0; j < n; j++) {
      const v = rawRow[j];
      if (v !== 0) {
        fundIdxList.push(j);
        fundValList.push(v);
        fundNormSq += v * v;
      }
    }
    for (let k = 0; k < normFundOut.length; k++) {
      const v = normFundOut[k];
      if (v !== 0) {
        fundIdxList.push(n + k);
        fundValList.push(v);
        fundNormSq += v * v;
      }
    }
    for (let k = 0; k < normFundIn.length; k++) {
      const v = normFundIn[k];
      if (v !== 0) {
        fundIdxList.push(n + 4 + k);
        fundValList.push(v);
        fundNormSq += v * v;
      }
    }

    const overallIdxList: number[] = [];
    const overallValList: number[] = [];
    let overallNormSq = 0;
    const expRow = exponentialMatrix[i];
    for (let j = 0; j < n; j++) {
      const v = expRow[j];
      if (v !== 0) {
        overallIdxList.push(j);
        overallValList.push(v);
        overallNormSq += v * v;
      }
    }
    let tailOffset = n;
    for (let k = 0; k < overallHarmonics.length; k++) {
      const v = overallHarmonics[k];
      if (v !== 0) {
        overallIdxList.push(tailOffset + k);
        overallValList.push(v);
        overallNormSq += v * v;
      }
    }
    tailOffset += overallHarmonics.length;
    for (let p1 = 0; p1 < POS_ORDER.length; p1++) {
      for (let p2 = 0; p2 < POS_ORDER.length; p2++) {
        const v = posPairCoupling[`${POS_ORDER[p1]}->${POS_ORDER[p2]}`];
        if (v !== 0) {
          overallIdxList.push(tailOffset);
          overallValList.push(v);
          overallNormSq += v * v;
        }
        tailOffset++;
      }
    }
    for (let a1 = 0; a1 < ASPECT_ORDER.length; a1++) {
      for (let a2 = 0; a2 < ASPECT_ORDER.length; a2++) {
        const v = aspectToAspectMatrix[ASPECT_ORDER[a1]][ASPECT_ORDER[a2]];
        if (v !== 0) {
          overallIdxList.push(tailOffset);
          overallValList.push(v);
          overallNormSq += v * v;
        }
        tailOffset++;
      }
    }

    let sparseFund: { idx: Uint16Array; val: Float64Array } | null = null;
    if (fundNormSq >= 1e-12) {
      const inv = 1 / Math.sqrt(fundNormSq);
      const idx = Uint16Array.from(fundIdxList);
      const val = new Float64Array(fundValList.length);
      for (let k = 0; k < fundValList.length; k++) val[k] = fundValList[k] * inv;
      sparseFund = { idx, val };
    }

    let sparseOverall: { idx: Uint16Array; val: Float64Array } | null = null;
    if (overallNormSq >= 1e-12) {
      const inv = 1 / Math.sqrt(overallNormSq);
      const idx = Uint16Array.from(overallIdxList);
      const val = new Float64Array(overallValList.length);
      for (let k = 0; k < overallValList.length; k++) val[k] = overallValList[k] * inv;
      sparseOverall = { idx, val };
    }

    fundamentalRawVecs.push(sparseFund);
    overallRawVecs.push(sparseOverall);

    return {
      word: w.word,
      pos: w.pos,
      fundPosOut,
      fundPosIn,
      fundAspectOut,
      expPosOut,
      expPosIn,
      posPairCoupling,
      aspectToAspectMatrix,
      aspectChannels,
      expOutFlux,
      expInReliance,
      fundHarmonics,
      expHarmonics,
      overallHarmonics,
    };
  });

  // Compute nearest-neighbor separation at k=1 (Fundamental) vs Overall Exponential via sparse dot products
  const minFundDistArr = new Float64Array(n).fill(Infinity);
  const nearestFundIdx = new Int32Array(n).fill(-1);
  const minOverallDistArr = new Float64Array(n).fill(Infinity);
  const nearestOverallIdx = new Int32Array(n).fill(-1);

  const scratchFund = new Float64Array(n + 8);
  const scratchOverall = new Float64Array(n + 64);

  for (let i = 0; i < n; i++) {
    const fi = fundamentalRawVecs[i];
    const oi = overallRawVecs[i];
    if (fi) {
      for (let k = 0; k < fi.idx.length; k++) scratchFund[fi.idx[k]] = fi.val[k];
    }
    if (oi) {
      for (let k = 0; k < oi.idx.length; k++) scratchOverall[oi.idx[k]] = oi.val[k];
    }

    for (let j = i + 1; j < n; j++) {
      const fj = fundamentalRawVecs[j];
      let fd = 1;
      if (fi && fj) {
        let dot = 0;
        const jIdx = fj.idx;
        const jVal = fj.val;
        for (let k = 0; k < jIdx.length; k++) {
          dot += scratchFund[jIdx[k]] * jVal[k];
        }
        fd = 1 - Math.max(-1, Math.min(1, dot));
      }
      if (fd < minFundDistArr[i]) {
        minFundDistArr[i] = fd;
        nearestFundIdx[i] = j;
      }
      if (fd < minFundDistArr[j]) {
        minFundDistArr[j] = fd;
        nearestFundIdx[j] = i;
      }

      const oj = overallRawVecs[j];
      let od = 1;
      if (oi && oj) {
        let dot = 0;
        const jIdx = oj.idx;
        const jVal = oj.val;
        for (let k = 0; k < jIdx.length; k++) {
          dot += scratchOverall[jIdx[k]] * jVal[k];
        }
        od = 1 - Math.max(-1, Math.min(1, dot));
      }
      if (od < minOverallDistArr[i]) {
        minOverallDistArr[i] = od;
        nearestOverallIdx[i] = j;
      }
      if (od < minOverallDistArr[j]) {
        minOverallDistArr[j] = od;
        nearestOverallIdx[j] = i;
      }
    }

    if (fi) {
      for (let k = 0; k < fi.idx.length; k++) scratchFund[fi.idx[k]] = 0;
    }
    if (oi) {
      for (let k = 0; k < oi.idx.length; k++) scratchOverall[oi.idx[k]] = 0;
    }
  }

  let sumFundSep = 0;
  let sumOverallSep = 0;
  const signatures: Record<string, WordSignature> = {};

  for (let i = 0; i < n; i++) {
    const minFundDist = Number.isFinite(minFundDistArr[i]) ? minFundDistArr[i] : 0;
    const nearestFund = nearestFundIdx[i] >= 0 ? words[nearestFundIdx[i]].word : words[i].word;
    const minOverallDist = Number.isFinite(minOverallDistArr[i]) ? minOverallDistArr[i] : 0;
    const nearestOverall =
      nearestOverallIdx[i] >= 0 ? words[nearestOverallIdx[i]].word : words[i].word;

    sumFundSep += minFundDist;
    sumOverallSep += minOverallDist;

    // Reliant primitives: words j that i relies on (weighted by j's stationary fundamentality)
    const reliantPrimitives: ReliantEntry[] = [];
    const dependentWords: ReliantEntry[] = [];

    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      const eOut = exponentialMatrix[i][j];
      const fOut = rawMatrix[i][j];
      if (eOut > 1e-4) {
        let shortestHops = 1;
        if (fOut <= 1e-6) {
          shortestHops = maxOrder + 1;
          for (let k = 2; k <= maxOrder; k++) {
            if (orderMatrices[k - 1][i][j] > 1e-6) {
              shortestHops = k;
              break;
            }
          }
        }
        reliantPrimitives.push({
          word: words[j].word,
          pos: words[j].pos,
          totalWeight: eOut * (1 + stationary[j] * 4),
          fundamentalWeight: fOut * alpha,
          exponentialWeight: Math.max(0, eOut - fOut * alpha),
          dominantAspect: edgeAspectMap[`${i}:${j}`] ?? 'relator',
          shortestHops,
        });
      }

      const eIn = exponentialMatrix[j][i];
      const fIn = rawMatrix[j][i];
      if (eIn > 1e-4) {
        let shortestHops = 1;
        if (fIn <= 1e-6) {
          shortestHops = maxOrder + 1;
          for (let k = 2; k <= maxOrder; k++) {
            if (orderMatrices[k - 1][j][i] > 1e-6) {
              shortestHops = k;
              break;
            }
          }
        }
        dependentWords.push({
          word: words[j].word,
          pos: words[j].pos,
          totalWeight: eIn,
          fundamentalWeight: fIn * alpha,
          exponentialWeight: Math.max(0, eIn - fIn * alpha),
          dominantAspect: edgeAspectMap[`${j}:${i}`] ?? 'relator',
          shortestHops,
        });
      }
    }

    reliantPrimitives.sort((a, b) => b.totalWeight - a.totalWeight);
    dependentWords.sort((a, b) => b.totalWeight - a.totalWeight);

    const stats = perWordStats[i];
    signatures[words[i].word] = {
      word: words[i].word,
      pos: words[i].pos,
      fundamentalPosOut: stats.fundPosOut,
      fundamentalPosIn: stats.fundPosIn,
      fundamentalAspectOut: stats.fundAspectOut,
      exponentialPosOut: stats.expPosOut,
      exponentialPosIn: stats.expPosIn,
      posPairCoupling: stats.posPairCoupling,
      aspectToAspectMatrix: stats.aspectToAspectMatrix,
      aspectChannels: stats.aspectChannels,
      fundamentalHarmonics: stats.fundHarmonics,
      exponentialHarmonics: stats.expHarmonics,
      overallHarmonics: stats.overallHarmonics,
      stationaryCentrality: stationary[i],
      exponentialOutFlux: stats.expOutFlux,
      exponentialInReliance: stats.expInReliance,
      fundamentalSeparation: minFundDist,
      overallSeparation: minOverallDist,
      nearestNeighborFundamental: nearestFund,
      nearestNeighborOverall: nearestOverall,
      signatureCode: hashHarmonics(words[i].pos, stats.overallHarmonics),
      reliantPrimitives: reliantPrimitives.slice(0, 12),
      dependentWords: dependentWords.slice(0, 12),
      shortestCycle: cycles[i],
      primitiveExpansion: undefined as unknown as WordSignature['primitiveExpansion'],
    };
  }

  // Build Exponential Connections list
  const connections: ExponentialConnection[] = [];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      const expW = exponentialMatrix[i][j];
      if (expW <= 1e-4) continue;
      const orderWeights: number[] = [];
      for (let k = 0; k < maxOrder; k++) {
        orderWeights.push(orderMatrices[k][i][j]);
      }
      connections.push({
        source: words[i].word,
        target: words[j].word,
        sourcePos: words[i].pos,
        targetPos: words[j].pos,
        fundamentalWeight: rawMatrix[i][j],
        exponentialWeight: expW,
        orderWeights,
        dominantAspect: edgeAspectMap[`${i}:${j}`] ?? 'relator',
      });
    }
  }
  connections.sort((a, b) => b.exponentialWeight - a.exponentialWeight);

  // Global POS-to-POS Exponential Coupling Matrix
  const posCouplingMatrix: Record<PartOfSpeech, Record<PartOfSpeech, number>> = {
    noun: emptyPosRecord(),
    verb: emptyPosRecord(),
    adjective: emptyPosRecord(),
    relator: emptyPosRecord(),
  };
  let totalPosFlow = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      const w = exponentialMatrix[i][j];
      posCouplingMatrix[words[i].pos][words[j].pos] += w;
      totalPosFlow += w;
    }
  }
  if (totalPosFlow > 0) {
    POS_ORDER.forEach((p1) =>
      POS_ORDER.forEach((p2) => {
        posCouplingMatrix[p1][p2] = posCouplingMatrix[p1][p2] / totalPosFlow;
      })
    );
  }

  // Global Aspect Distribution
  const aspectDistribution = emptyAspectRecord();
  rawEdges.forEach((e) => {
    aspectDistribution[e.aspect] += e.normalizedWeight;
  });
  const totalAsp = ASPECT_ORDER.reduce((acc, a) => acc + aspectDistribution[a], 0);
  if (totalAsp > 0) {
    ASPECT_ORDER.forEach((a) => {
      aspectDistribution[a] /= totalAsp;
    });
  }

  // Global Overall Harmonics (mean across lexicon)
  const globalHarmonics = new Array(12).fill(0);
  for (let i = 0; i < n; i++) {
    for (let h = 0; h < 12; h++) {
      globalHarmonics[h] += overallHarmonicMap[i][h] / Math.max(1, n);
    }
  }

  // Compute multi-dimensional Relational Primitive Fundamentals (presence, absence, division, union, duality, etc.)
  const { expansions: primitiveExpansions, fieldMetrics: primitiveField } =
    computeRelationalPrimitives({
      words,
      alpha,
      maxOrder,
      rawMatrix,
      orderMatrices,
      exponentialMatrix,
      fullExpMatrix,
      stationary,
      cycles,
      globalHarmonics,
      perWord: words.map((w, idx) => {
        const st = perWordStats[idx];
        const sig = signatures[w.word];
        return {
          word: w.word,
          pos: w.pos,
          fundamentalAspectOut: st.fundAspectOut,
          posPairCoupling: st.posPairCoupling,
          aspectToAspectMatrix: st.aspectToAspectMatrix,
          aspectChannels: st.aspectChannels,
          expOutFlux: st.expOutFlux,
          expInReliance: st.expInReliance,
          overallHarmonics: st.overallHarmonics,
          fundamentalSeparation: sig.fundamentalSeparation,
          overallSeparation: sig.overallSeparation,
          nearestNeighborFundamental: sig.nearestNeighborFundamental,
          nearestNeighborOverall: sig.nearestNeighborOverall,
          reliantPrimitives: sig.reliantPrimitives,
          dependentWords: sig.dependentWords,
        };
      }),
    });

  words.forEach((w) => {
    signatures[w.word].primitiveExpansion = primitiveExpansions[w.word];
  });

  const validCycles = cycles.filter((c) => c.length >= 2);
  const meanCycleLength =
    validCycles.length > 0
      ? validCycles.reduce((acc, c) => acc + (c.length - 1), 0) / validCycles.length
      : 0;

  const avgFundSep = sumFundSep / Math.max(1, n);
  const avgOverallSep = sumOverallSep / Math.max(1, n);
  const disambiguationGainPercent =
    avgFundSep > 1e-6 ? ((avgOverallSep - avgFundSep) / avgFundSep) * 100 : 0;

  const closure: ClosureAudit = {
    totalWords: n,
    totalTokens,
    resolvedTokens,
    unresolvedTokens,
    closurePercent: totalTokens > 0 ? (resolvedTokens / totalTokens) * 100 : 100,
    stronglyConnectedPercent: n > 0 ? (cyclicWords / n) * 100 : 0,
  };

  const global: GlobalSignatureMetrics = {
    posCouplingMatrix,
    aspectCouplingMatrix: globalAspectCoupling,
    aspectDistribution,
    spectralEnergyByOrder,
    overallHarmonics: globalHarmonics,
    globalSignatureCode: `MESH·${hashHarmonics('noun', globalHarmonics).split('·')[1]}`,
    meanCycleLength,
    spectralEntropy: matrixRowEntropy(exponentialMatrix),
    disambiguationGainPercent,
    totalAspectInterconnections: aspectInterconnections.length,
  };

  return {
    words,
    wordMap,
    edges: rawEdges,
    signatures,
    connections,
    aspectInterconnections,
    exponentialMatrix,
    orderMatrices,
    closure,
    global,
    primitiveField,
  };
}

/**
 * Finds the top weighted multi-hop aspect paths from `sourceWord` to `targetWord`
 * using unbounded weighted Dijkstra + Yen-style k-shortest simple paths (no depth limit
 * by default; cycle-free via visited/excluded node checks for guaranteed termination).
 */
export function findExponentialPaths(
  model: RelationalMeshModel,
  sourceWord: string,
  targetWord: string,
  maxHops = Infinity,
  limit = 6
): PathTrace[] {
  if (sourceWord === targetWord) return [];
  const adj: Record<string, DirectedAspectEdge[]> = {};
  model.edges.forEach((e) => {
    if (e.source === e.target) return;
    if (!adj[e.source]) adj[e.source] = [];
    adj[e.source].push(e);
  });
  Object.values(adj).forEach((list) =>
    list.sort((a, b) => b.normalizedWeight - a.normalizedWeight)
  );

  const edgeCost = (w: number) => -Math.log(Math.max(1e-6, Math.min(1, w)));

  function dijkstra(
    start: string,
    goal: string,
    blockedNodes: Set<string>,
    blockedEdges: Set<string>,
    hopBudget: number
  ): PathTrace | null {
    if (blockedNodes.has(start) || blockedNodes.has(goal)) return null;
    const dist = new Map<string, number>();
    const prev = new Map<string, { node: string; edge: DirectedAspectEdge }>();
    const visited = new Set<string>();
    const queue: Array<{ node: string; cost: number; hop: number }> = [
      { node: start, cost: 0, hop: 0 },
    ];
    dist.set(start, 0);

    while (queue.length > 0) {
      let minIdx = 0;
      for (let i = 1; i < queue.length; i++) {
        if (queue[i].cost < queue[minIdx].cost) minIdx = i;
      }
      const curr = queue.splice(minIdx, 1)[0];
      if (visited.has(curr.node)) continue;
      visited.add(curr.node);

      if (curr.node === goal) {
        const nodes: string[] = [goal];
        const aspects: AspectType[] = [];
        let totalWeight = 1;
        let cursor = goal;
        while (cursor !== start) {
          const step = prev.get(cursor);
          if (!step) return null;
          aspects.push(step.edge.aspect);
          totalWeight *= step.edge.normalizedWeight;
          nodes.push(step.node);
          cursor = step.node;
        }
        nodes.reverse();
        aspects.reverse();
        return { nodes, aspects, totalWeight };
      }

      if (Number.isFinite(hopBudget) && curr.hop >= hopBudget) continue;
      const neighbors = adj[curr.node] ?? [];
      for (const edge of neighbors) {
        if (blockedNodes.has(edge.target) || visited.has(edge.target)) continue;
        if (blockedEdges.has(`${curr.node}->${edge.target}`)) continue;
        const nextCost = curr.cost + edgeCost(edge.normalizedWeight);
        if (nextCost < (dist.get(edge.target) ?? Infinity)) {
          dist.set(edge.target, nextCost);
          prev.set(edge.target, { node: curr.node, edge });
          queue.push({ node: edge.target, cost: nextCost, hop: curr.hop + 1 });
        }
      }
    }
    return null;
  }

  const first = dijkstra(sourceWord, targetWord, new Set(), new Set(), maxHops);
  if (!first) return [];
  const accepted: PathTrace[] = [first];
  if (limit <= 1) return accepted;

  const seenKeys = new Set<string>([first.nodes.join('->')]);
  const candidates: PathTrace[] = [];

  for (let k = 1; k < limit; k++) {
    const prevPath = accepted[k - 1];
    for (let i = 0; i < prevPath.nodes.length - 1; i++) {
      const spurNode = prevPath.nodes[i];
      const rootNodes = prevPath.nodes.slice(0, i + 1);
      const rootAspects = prevPath.aspects.slice(0, i);
      let rootWeight = 1;
      for (let r = 0; r < i; r++) {
        const edge = (adj[rootNodes[r]] ?? []).find(
          (e) => e.target === rootNodes[r + 1] && e.aspect === rootAspects[r]
        );
        rootWeight *= edge?.normalizedWeight ?? 0.5;
      }

      const blockedEdges = new Set<string>();
      for (const p of accepted) {
        if (p.nodes.length > i && p.nodes.slice(0, i + 1).every((n, idx) => n === rootNodes[idx])) {
          blockedEdges.add(`${p.nodes[i]}->${p.nodes[i + 1]}`);
        }
      }
      const blockedNodes = new Set<string>(rootNodes.slice(0, i));
      const remainingHops = Number.isFinite(maxHops) ? maxHops - i : Infinity;
      const spur = dijkstra(spurNode, targetWord, blockedNodes, blockedEdges, remainingHops);
      if (spur) {
        const totalNodes = [...rootNodes.slice(0, -1), ...spur.nodes];
        const key = totalNodes.join('->');
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          candidates.push({
            nodes: totalNodes,
            aspects: [...rootAspects, ...spur.aspects],
            totalWeight: rootWeight * spur.totalWeight,
          });
        }
      }
    }

    if (candidates.length === 0) break;
    candidates.sort((a, b) => b.totalWeight - a.totalWeight);
    accepted.push(candidates.shift()!);
  }

  return accepted.slice(0, limit);
}
