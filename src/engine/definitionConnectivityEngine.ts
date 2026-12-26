import { ASPECT_META, ASPECT_ORDER } from '../data/closedLexicon';
import {
  SCIENCE_DOMAIN_LABELS,
  SCIENCE_MECHANISM_EDGES,
} from './scienceMechanismCatalog';
import {
  AspectType,
  PartOfSpeech,
  RelationalMeshModel,
  RelationalPrimitiveId,
} from '../types/lexicon';
import {
  ConnectionInsight,
  CrossMeshConnection,
  NexusMeshId,
  RealizedNodalEdgeSpec,
} from '../types/system';

export type DiscoveryMechanism =
  | 'orphan_rescue'
  | 'science_mechanism'
  | 'reciprocal_closure'
  | 'instrument_outcome'
  | 'transitive_bridge'
  | 'co_function_sibling'
  | 'boundary_polarity';

export const DISCOVERY_MECHANISM_META: Record<
  DiscoveryMechanism,
  {
    id: DiscoveryMechanism;
    label: string;
    shortLabel: string;
    description: string;
    color: string;
    defaultAspect: AspectType;
    primitiveId: RelationalPrimitiveId;
  }
> = {
  orphan_rescue: {
    id: 'orphan_rescue',
    label: 'Orphan & Cycle Rescue',
    shortLabel: 'Orphan Rescue',
    description:
      'Closes zero-in-degree and non-cyclic existing nodes by returning specificity-weighted links from terms inside their own definitions.',
    color: '#F43F5E',
    defaultAspect: 'actant',
    primitiveId: 'recursion',
  },
  science_mechanism: {
    id: 'science_mechanism',
    label: 'Scientific Mechanism Chain',
    shortLabel: 'Science Link',
    description:
      'Verified causal links from optics, acoustics, thermodynamics, electromagnetism, biology, Earth systems, ecology, and cybernetics wired strictly between existing mesh terms.',
    color: '#3B82F6',
    defaultAspect: 'causal',
    primitiveId: 'causation',
  },
  reciprocal_closure: {
    id: 'reciprocal_closure',
    label: 'Reciprocal Definition Closure',
    shortLabel: 'Reciprocal',
    description:
      'When A defines itself through specific component B, derives the missing functional return link B → A so both components inform one another.',
    color: '#10B981',
    defaultAspect: 'actant',
    primitiveId: 'reciprocity',
  },
  instrument_outcome: {
    id: 'instrument_outcome',
    label: 'Instrument → Outcome Coupling',
    shortLabel: 'Inst→Outcome',
    description:
      'Extracts triples where an existing definition uses instrument I to cause outcome O, wiring I directly to O.',
    color: '#F59E0B',
    defaultAspect: 'causal',
    primitiveId: 'causation',
  },
  transitive_bridge: {
    id: 'transitive_bridge',
    label: 'Transitive Mechanism Bridge',
    shortLabel: '2-Hop Bridge',
    description:
      'Connects unlinked components A and B via concrete non-generic mediator M (A → M → B), bypassing vague hubs.',
    color: '#06B6D4',
    defaultAspect: 'instrument',
    primitiveId: 'mediation',
  },
  co_function_sibling: {
    id: 'co_function_sibling',
    label: 'Co-Function Sibling Coupling',
    shortLabel: 'Co-Function',
    description:
      'Links existing components sharing multiple rare, specific defining terms (high Adamic-Adar / IDF overlap).',
    color: '#8B5CF6',
    defaultAspect: 'modifier',
    primitiveId: 'equivalence',
  },
  boundary_polarity: {
    id: 'boundary_polarity',
    label: 'Boundary & Polarity Contrast',
    shortLabel: 'Boundary',
    description:
      'Mines explicit "not X" and "without X" constraints written inside existing definitions to wire opposing boundary limits.',
    color: '#EC4899',
    defaultAspect: 'modifier',
    primitiveId: 'duality',
  },
};

export const DISCOVERY_MECHANISM_ORDER: DiscoveryMechanism[] = [
  'orphan_rescue',
  'science_mechanism',
  'instrument_outcome',
  'transitive_bridge',
  'co_function_sibling',
  'reciprocal_closure',
  'boundary_polarity',
];

export interface DiscoveredDefinitionalLink {
  id: string;
  meshId: NexusMeshId;
  source: string;
  target: string;
  sourcePos: PartOfSpeech;
  targetPos: PartOfSpeech;
  mechanism: DiscoveryMechanism;
  aspect: AspectType;
  targetAspect: AspectType;
  primitiveId: RelationalPrimitiveId;
  score: number; // [0..1]
  specificityGain: number; // [0..1]
  mediators: string[];
  sharedTerms: string[];
  relationSummary: string;
  howTheyWorkTogether: string;
  sourceDefinition: string;
  targetDefinition: string;
  alreadyWoven: boolean;
}

export interface MeshTopologySnapshot {
  meshId: NexusMeshId;
  totalWords: number;
  directEdges: number;
  wovenEdges: number;
  zeroInDegreeCount: number;
  zeroInDegreeWords: string[];
  lowInDegreeCount: number;
  noCycleCount: number;
  stronglyConnectedPercent: number;
  meanOutDegree: number;
  meanCycleLength: number;
  disambiguationGainPercent: number;
  genericHubEdgeSharePercent: number;
}

export interface GeneratedComplexQuestion {
  id: string;
  question: string;
  focusLabel: string;
  kind: 'multi_chain' | 'counterfactual' | 'comparison' | 'co_function';
  anchors: string[];
  mechanism: DiscoveryMechanism;
}

const GENERIC_HUB_WORDS = new Set([
  'thing',
  'part',
  'way',
  'state',
  'form',
  'kind',
  'place',
  'time',
  'point',
  'side',
  'top',
  'end',
  'be',
  'have',
  'do',
  'make',
  'use',
  'get',
  'put',
  'let',
  'go',
  'come',
  'stay',
  'one',
  'all',
  'same',
  'other',
  'new',
  'old',
  'good',
  'bad',
  'big',
  'small',
  'real',
  'true',
  'own',
  'many',
  'few',
  'first',
  'last',
  'such',
  'like',
  'some',
  'any',
  'more',
  'most',
  'word',
  'group',
  'person',
]);

export function isGenericHubWord(word: string, pos: PartOfSpeech, inDegree: number, totalWords: number): boolean {
  if (pos === 'relator') return true;
  if (GENERIC_HUB_WORDS.has(word)) return true;
  if (word.length <= 2) return true;
  const degreeRatio = inDegree / Math.max(1, totalWords);
  return degreeRatio > 0.14;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function computeIdf(inDegree: number, totalWords: number): number {
  return Math.log(1 + totalWords / Math.max(1, inDegree + 1));
}

function buildAdjacencyAndStats(model: RelationalMeshModel) {
  const n = model.words.length;
  const outMap = new Map<string, Array<{ target: string; aspect: AspectType; weight: number; isAiRealized: boolean }>>();
  const inMap = new Map<string, Array<{ source: string; aspect: AspectType; weight: number; isAiRealized: boolean }>>();
  const edgeSet = new Set<string>();
  const wovenEdgeSet = new Set<string>();
  const inDeg: Record<string, number> = {};
  const outDeg: Record<string, number> = {};

  for (const w of model.words) {
    outMap.set(w.word, []);
    inMap.set(w.word, []);
    inDeg[w.word] = 0;
    outDeg[w.word] = 0;
  }

  let wovenCount = 0;
  for (const e of model.edges) {
    if (e.source === e.target) continue;
    const key = `${e.source}->${e.target}`;
    edgeSet.add(key);
    if (e.isAiRealized) {
      wovenCount++;
      wovenEdgeSet.add(key);
    }
    outMap.get(e.source)?.push({
      target: e.target,
      aspect: e.aspect,
      weight: e.normalizedWeight,
      isAiRealized: Boolean(e.isAiRealized),
    });
    inMap.get(e.target)?.push({
      source: e.source,
      aspect: e.aspect,
      weight: e.normalizedWeight,
      isAiRealized: Boolean(e.isAiRealized),
    });
    inDeg[e.target] = (inDeg[e.target] ?? 0) + 1;
    outDeg[e.source] = (outDeg[e.source] ?? 0) + 1;
  }

  const maxIdf = Math.log(1 + n);
  const idf: Record<string, number> = {};
  const genericSet = new Set<string>();
  for (const w of model.words) {
    const deg = inDeg[w.word] ?? 0;
    idf[w.word] = computeIdf(deg, n) / Math.max(1e-6, maxIdf);
    if (isGenericHubWord(w.word, w.pos, deg, n)) {
      genericSet.add(w.word);
    }
  }

  return { n, outMap, inMap, edgeSet, wovenEdgeSet, inDeg, outDeg, idf, genericSet, wovenCount };
}

export function computeMeshTopologySnapshot(
  meshId: NexusMeshId,
  model: RelationalMeshModel
): MeshTopologySnapshot {
  const { n, inDeg, genericSet, wovenCount } = buildAdjacencyAndStats(model);
  const zeroInDegreeWords: string[] = [];
  let lowInDegreeCount = 0;
  let noCycleCount = 0;
  let genericTargetEdges = 0;
  let nonSelfEdges = 0;

  for (const w of model.words) {
    const d = inDeg[w.word] ?? 0;
    if (d === 0) zeroInDegreeWords.push(w.word);
    if (d <= 2) lowInDegreeCount++;
    const sig = model.signatures[w.word];
    if (!sig || sig.shortestCycle.length < 2) noCycleCount++;
  }

  for (const e of model.edges) {
    if (e.source === e.target) continue;
    nonSelfEdges++;
    if (genericSet.has(e.target)) genericTargetEdges++;
  }

  return {
    meshId,
    totalWords: n,
    directEdges: nonSelfEdges,
    wovenEdges: wovenCount,
    zeroInDegreeCount: zeroInDegreeWords.length,
    zeroInDegreeWords: zeroInDegreeWords.slice(0, 24),
    lowInDegreeCount,
    noCycleCount,
    stronglyConnectedPercent: model.closure.stronglyConnectedPercent,
    meanOutDegree: n > 0 ? nonSelfEdges / n : 0,
    meanCycleLength: model.global.meanCycleLength,
    disambiguationGainPercent: model.global.disambiguationGainPercent,
    genericHubEdgeSharePercent: nonSelfEdges > 0 ? (genericTargetEdges / nonSelfEdges) * 100 : 0,
  };
}

function summarizeRelationPhrase(
  aspect: AspectType,
  mechanism: DiscoveryMechanism,
  source: string,
  target: string,
  mediators: string[],
  sharedTerms: string[]
): { relationSummary: string; howTheyWorkTogether: string } {
  if (mechanism === 'orphan_rescue') {
    return {
      relationSummary: `Cycle return · "${target}" participates in "${source}"`,
      howTheyWorkTogether: `"${target}" already depends on or names "${source}" inside its definition. Returning this link closes the structural loop so "${source}" can be reached during multi-hop reasoning about "${target}".`,
    };
  }
  if (mechanism === 'instrument_outcome') {
    const host = mediators[0] ?? 'shared definition';
    return {
      relationSummary: `Means→Effect inside "${host}"`,
      howTheyWorkTogether: `Inside "${host}", "${source}" operates as the instrument/means enabling "${target}" as the causal outcome. Linking them directly lets causal and counterfactual questions trace "${source}" → "${target}" without losing the mechanism.`,
    };
  }
  if (mechanism === 'transitive_bridge') {
    const medText = mediators.slice(0, 2).join(', ');
    return {
      relationSummary: `2-hop via [${medText}]`,
      howTheyWorkTogether: `"${source}" connects into "${target}" through specific non-generic mediator "${medText}". Materializing this bridge shortens multi-component reasoning paths and bypasses vague hubs.`,
    };
  }
  if (mechanism === 'co_function_sibling') {
    const shareText = sharedTerms.slice(0, 3).join(', ');
    return {
      relationSummary: `Co-defined via [${shareText}]`,
      howTheyWorkTogether: `"${source}" and "${target}" share rare functional defining terms (${shareText}), indicating parallel or coupled roles inside the same subsystem. Linking them enables cross-comparison and analogical questions.`,
    };
  }
  if (mechanism === 'boundary_polarity') {
    return {
      relationSummary: `Explicit boundary / contrast`,
      howTheyWorkTogether: `An existing definition explicitly contrasts "${source}" against "${target}" ("not / without"). Wiring this boundary connects opposing states so counterfactual "what breaks without…" questions can evaluate contrast directly.`,
    };
  }
  const aspLabel = ASPECT_META[aspect]?.label.split(' / ')[0] ?? aspect;
  return {
    relationSummary: `Reciprocal ${aspLabel.toLowerCase()} return`,
    howTheyWorkTogether: `"${target}" invokes "${source}" as a specific defining component. Adding the return path "${source}" → "${target}" completes bidirectional awareness between the two terms.`,
  };
}

/**
 * Deterministically mines genuinely NEW relational knowledge strictly from
 * existing closed-vocabulary definitions — zero new words imported.
 */
export function mineLatentDefinitionalConnections(
  model: RelationalMeshModel,
  meshId: NexusMeshId,
  options?: {
    perMechanismLimit?: number;
    includeAlreadyWoven?: boolean;
    maxTotal?: number;
  }
): DiscoveredDefinitionalLink[] {
  const perMechLimit = options?.perMechanismLimit ?? 75;
  const includeAlreadyWoven = options?.includeAlreadyWoven ?? true;
  const maxTotal = options?.maxTotal ?? 320;

  const { n, outMap, inMap, edgeSet, wovenEdgeSet, inDeg, idf, genericSet } =
    buildAdjacencyAndStats(model);

  const candidates: DiscoveredDefinitionalLink[] = [];
  const seenKey = new Set<string>();

  const pushCandidate = (params: {
    source: string;
    target: string;
    mechanism: DiscoveryMechanism;
    aspect: AspectType;
    targetAspect: AspectType;
    score: number;
    specificityGain: number;
    mediators?: string[];
    sharedTerms?: string[];
    customSummary?: string;
    customHow?: string;
  }) => {
    const { source, target, mechanism, aspect, targetAspect, score, specificityGain } = params;
    if (source === target) return;
    const srcWord = model.wordMap[source];
    const tgtWord = model.wordMap[target];
    if (!srcWord || !tgtWord) return;
    const edgeKey = `${source}->${target}`;
    if (seenKey.has(edgeKey)) return;

    const isBaseEdge = edgeSet.has(edgeKey) && !wovenEdgeSet.has(edgeKey);
    if (isBaseEdge) return; // Already native in raw definition

    const alreadyWoven = wovenEdgeSet.has(edgeKey);
    if (alreadyWoven && !includeAlreadyWoven) return;

    seenKey.add(edgeKey);
    const mediators = params.mediators ?? [];
    const sharedTerms = params.sharedTerms ?? [];
    const built = summarizeRelationPhrase(aspect, mechanism, source, target, mediators, sharedTerms);

    candidates.push({
      id: `disc-${meshId}-${mechanism}-${source}-${target}`,
      meshId,
      source,
      target,
      sourcePos: srcWord.pos,
      targetPos: tgtWord.pos,
      mechanism,
      aspect,
      targetAspect,
      primitiveId: DISCOVERY_MECHANISM_META[mechanism].primitiveId,
      score: Number(clamp01(score).toFixed(4)),
      specificityGain: Number(clamp01(specificityGain).toFixed(4)),
      mediators,
      sharedTerms,
      relationSummary: params.customSummary ?? built.relationSummary,
      howTheyWorkTogether: params.customHow ?? built.howTheyWorkTogether,
      sourceDefinition: srcWord.definition,
      targetDefinition: tgtWord.definition,
      alreadyWoven,
    });
  };

  // ------------------------------------------------------------------
  // 1. ORPHAN & CYCLE RESCUE: every zero-in-degree or non-cyclic node
  // ------------------------------------------------------------------
  const orphanWords = model.words.filter((w) => {
    const d = inDeg[w.word] ?? 0;
    const cyc = model.signatures[w.word]?.shortestCycle ?? [];
    return d === 0 || cyc.length < 2;
  });

  for (const orphan of orphanWords) {
    const outgoingSpecific = (outMap.get(orphan.word) ?? [])
      .filter((e) => !genericSet.has(e.target) && e.target !== orphan.word)
      .sort((a, b) => (idf[b.target] ?? 0) * (1 + b.weight) - (idf[a.target] ?? 0) * (1 + a.weight));

    const fallbackOut = (outMap.get(orphan.word) ?? [])
      .filter((e) => model.wordMap[e.target]?.pos !== 'relator' && e.target !== orphan.word)
      .sort((a, b) => (idf[b.target] ?? 0) - (idf[a.target] ?? 0));

    const chosenTargets = (outgoingSpecific.length > 0 ? outgoingSpecific : fallbackOut).slice(0, 2);
    for (const tgt of chosenTargets) {
      // Return edge: tgt.target -> orphan.word (so orphan becomes reachable AND forms a 2-cycle!)
      const spec = ((idf[orphan.word] ?? 0.6) + (idf[tgt.target] ?? 0.6)) * 0.5;
      pushCandidate({
        source: tgt.target,
        target: orphan.word,
        mechanism: 'orphan_rescue',
        aspect: tgt.aspect === 'causal' ? 'causal' : tgt.aspect === 'instrument' ? 'instrument' : 'actant',
        targetAspect: tgt.aspect,
        score: clamp01(0.76 + spec * 0.22),
        specificityGain: spec,
        mediators: [orphan.word],
      });
    }
  }

  // Also rescue 1-in-degree nodes that have very low connectivity (helps audio/damp/definitional)
  const lowInBucket: typeof candidates = [];
  const lowInNodes = model.words
    .filter((w) => !genericSet.has(w.word) && (inDeg[w.word] ?? 0) === 1)
    .slice(0, 80);
  for (const node of lowInNodes) {
    const bestOut = (outMap.get(node.word) ?? [])
      .filter((e) => !genericSet.has(e.target) && !edgeSet.has(`${e.target}->${node.word}`))
      .sort((a, b) => (idf[b.target] ?? 0) - (idf[a.target] ?? 0))[0];
    if (!bestOut) continue;
    const spec = ((idf[node.word] ?? 0.5) + (idf[bestOut.target] ?? 0.5)) * 0.5;
    lowInBucket.push({
      id: `disc-${meshId}-orphan_rescue-${bestOut.target}-${node.word}`,
      meshId,
      source: bestOut.target,
      target: node.word,
      sourcePos: model.wordMap[bestOut.target]?.pos ?? 'noun',
      targetPos: node.pos,
      mechanism: 'orphan_rescue',
      aspect: 'actant',
      targetAspect: bestOut.aspect,
      primitiveId: 'recursion',
      score: Number(clamp01(0.68 + spec * 0.22).toFixed(4)),
      specificityGain: Number(clamp01(spec).toFixed(4)),
      mediators: [node.word],
      sharedTerms: [],
      relationSummary: `Low-degree lift · "${bestOut.target}" ↔ "${node.word}"`,
      howTheyWorkTogether: `"${node.word}" currently has only 1 incoming definitional reference. Returning a link from "${bestOut.target}" (which "${node.word}" directly depends on) integrates it into active multi-hop paths.`,
      sourceDefinition: model.wordMap[bestOut.target]?.definition ?? '',
      targetDefinition: node.definition,
      alreadyWoven: wovenEdgeSet.has(`${bestOut.target}->${node.word}`),
    });
  }
  lowInBucket
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.max(0, perMechLimit - orphanWords.length * 2))
    .forEach((c) => {
      pushCandidate({
        source: c.source,
        target: c.target,
        mechanism: c.mechanism,
        aspect: c.aspect,
        targetAspect: c.targetAspect,
        score: c.score,
        specificityGain: c.specificityGain,
        mediators: c.mediators,
        customSummary: c.relationSummary,
        customHow: c.howTheyWorkTogether,
      });
    });

  // ------------------------------------------------------------------
  // 2. INSTRUMENT -> OUTCOME TRIPLES mined inside existing definitions
  // ------------------------------------------------------------------
  const ioList: Array<{
    source: string;
    target: string;
    host: string;
    score: number;
    spec: number;
  }> = [];
  const ioBest = new Map<string, { host: string; hosts: string[]; score: number; spec: number }>();

  for (const w of model.words) {
    if (w.pos === 'relator') continue;
    const out = outMap.get(w.word) ?? [];
    const instruments = out.filter(
      (e) => (e.aspect === 'instrument' || e.aspect === 'actant') && !genericSet.has(e.target) && e.target !== w.word
    );
    const causals = out.filter(
      (e) => e.aspect === 'causal' && !genericSet.has(e.target) && e.target !== w.word
    );
    if (instruments.length === 0 || causals.length === 0) continue;

    for (const inst of instruments.slice(0, 4)) {
      for (const caus of causals.slice(0, 4)) {
        if (inst.target === caus.target) continue;
        if (edgeSet.has(`${inst.target}->${caus.target}`) && !wovenEdgeSet.has(`${inst.target}->${caus.target}`)) {
          continue;
        }
        const key = `${inst.target}->${caus.target}`;
        const spec = ((idf[inst.target] ?? 0.4) + (idf[caus.target] ?? 0.4)) * 0.5;
        const prev = ioBest.get(key);
        if (prev) {
          if (!prev.hosts.includes(w.word)) prev.hosts.push(w.word);
          prev.score = Math.min(0.98, prev.score + 0.08);
        } else {
          ioBest.set(key, {
            host: w.word,
            hosts: [w.word],
            score: 0.5 + spec * 0.36 + Math.min(0.1, (inst.weight + caus.weight) * 0.3),
            spec,
          });
        }
      }
    }
  }

  ioBest.forEach((val, key) => {
    const [source, target] = key.split('->');
    ioList.push({
      source,
      target,
      host: val.host,
      score: val.score,
      spec: val.spec,
    });
  });

  ioList
    .sort((a, b) => b.score - a.score)
    .slice(0, perMechLimit)
    .forEach((item) => {
      const hosts = ioBest.get(`${item.source}->${item.target}`)?.hosts ?? [item.host];
      pushCandidate({
        source: item.source,
        target: item.target,
        mechanism: 'instrument_outcome',
        aspect: 'causal',
        targetAspect: 'instrument',
        score: item.score,
        specificityGain: item.spec,
        mediators: hosts.slice(0, 3),
        customSummary: `Means→Effect inside ${hosts.slice(0, 2).map((h) => `"${h}"`).join(', ')}`,
        customHow: `Across ${hosts.slice(0, 3).map((h) => `"${h}"`).join(', ')}, "${item.source}" acts as the instrument/agent enabling "${item.target}" as the causal outcome. Connecting them directly turns implicit definition structure into an executable causal link.`,
      });
    });

  // ------------------------------------------------------------------
  // 3. BOUNDARY & POLARITY CONTRASTS ("not X" / "without X")
  // ------------------------------------------------------------------
  const boundaryCandidates: Array<{
    source: string;
    target: string;
    cue: string;
    score: number;
    spec: number;
  }> = [];

  const negPattern = /\b(not|without)\s+(?:[a-z]+\s+){0,1}([a-z]+)/gi;
  for (const w of model.words) {
    if (w.pos === 'relator') continue;
    negPattern.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = negPattern.exec(w.definition)) !== null) {
      const cue = m[1].toLowerCase();
      const opp = m[2].toLowerCase();
      if (opp === w.word || !model.wordMap[opp] || genericSet.has(opp)) continue;
      const spec = ((idf[w.word] ?? 0.4) + (idf[opp] ?? 0.4)) * 0.5;
      // Add reverse contrast edge opp -> w if missing
      if (!edgeSet.has(`${opp}->${w.word}`) || wovenEdgeSet.has(`${opp}->${w.word}`)) {
        boundaryCandidates.push({
          source: opp,
          target: w.word,
          cue,
          score: clamp01(0.58 + spec * 0.36),
          spec,
        });
      }
      if (!edgeSet.has(`${w.word}->${opp}`) || wovenEdgeSet.has(`${w.word}->${opp}`)) {
        boundaryCandidates.push({
          source: w.word,
          target: opp,
          cue,
          score: clamp01(0.56 + spec * 0.34),
          spec,
        });
      }
    }
  }

  boundaryCandidates
    .sort((a, b) => b.score - a.score)
    .slice(0, perMechLimit)
    .forEach((b) => {
      pushCandidate({
        source: b.source,
        target: b.target,
        mechanism: 'boundary_polarity',
        aspect: 'modifier',
        targetAspect: 'modifier',
        score: b.score,
        specificityGain: b.spec,
        customSummary: `Polarity bound ("${b.cue}")`,
        customHow: `Definition explicitly constrains polarity via "${b.cue}" between "${b.source}" and "${b.target}". Reciprocal boundary wiring lets counterfactual questions detect immediately which component flips or collapses the other.`,
      });
    });

  // ------------------------------------------------------------------
  // 4. CO-FUNCTION SIBLINGS (Adamic-Adar / IDF shared specific neighbors)
  // ------------------------------------------------------------------
  const invTargetIndex = new Map<string, string[]>();
  for (const w of model.words) {
    if (genericSet.has(w.word)) continue;
    for (const e of outMap.get(w.word) ?? []) {
      if (genericSet.has(e.target) || e.target === w.word) continue;
      let bucket = invTargetIndex.get(e.target);
      if (!bucket) {
        bucket = [];
        invTargetIndex.set(e.target, bucket);
      }
      if (!bucket.includes(w.word)) bucket.push(w.word);
    }
  }

  const coScoreMap = new Map<string, { score: number; shared: string[] }>();
  invTargetIndex.forEach((owners, sharedTarget) => {
    // Ignore overly broad targets that connect > 22 words
    if (owners.length < 2 || owners.length > 22) return;
    const aaWeight = 1 / Math.log(2 + owners.length);
    for (let i = 0; i < owners.length; i++) {
      for (let j = i + 1; j < owners.length; j++) {
        const a = owners[i];
        const b = owners[j];
        if (edgeSet.has(`${a}->${b}`) && !wovenEdgeSet.has(`${a}->${b}`)) continue;
        const key = a < b ? `${a}|${b}` : `${b}|${a}`;
        let entry = coScoreMap.get(key);
        if (!entry) {
          entry = { score: 0, shared: [] };
          coScoreMap.set(key, entry);
        }
        entry.score += aaWeight;
        if (!entry.shared.includes(sharedTarget)) entry.shared.push(sharedTarget);
      }
    }
  });

  const coList = Array.from(coScoreMap.entries())
    .filter(([, val]) => val.shared.length >= 2)
    .map(([key, val]) => {
      const [a, b] = key.split('|');
      const spec = ((idf[a] ?? 0.4) + (idf[b] ?? 0.4)) * 0.5;
      const normScore = clamp01(0.32 + Math.min(0.45, val.score * 0.24) + spec * 0.2);
      return { source: a, target: b, shared: val.shared, score: normScore, spec };
    })
    .sort((x, y) => y.score - x.score)
    .slice(0, perMechLimit);

  for (const item of coList) {
    const chosenAsp: AspectType =
      model.wordMap[item.source]?.pos === model.wordMap[item.target]?.pos ? 'modifier' : 'actant';
    pushCandidate({
      source: item.source,
      target: item.target,
      mechanism: 'co_function_sibling',
      aspect: chosenAsp,
      targetAspect: chosenAsp,
      score: item.score,
      specificityGain: item.spec,
      sharedTerms: item.shared.slice(0, 5),
    });
  }

  // ------------------------------------------------------------------
  // 5. TRANSITIVE MECHANISM BRIDGES (A -> M -> B through concrete mediator M)
  // ------------------------------------------------------------------
  const bridgeScoreMap = new Map<string, { score: number; mediators: string[]; spec: number }>();
  const sampleSources = model.words
    .filter((w) => !genericSet.has(w.word) && (outMap.get(w.word)?.length ?? 0) >= 2)
    .slice(0, Math.min(n, 380));

  for (const src of sampleSources) {
    const firstHops = (outMap.get(src.word) ?? [])
      .filter((e) => !genericSet.has(e.target) && e.target !== src.word)
      .slice(0, 6);
    for (const h1 of firstHops) {
      const med = h1.target;
      const medDeg = inDeg[med] ?? 1;
      if (medDeg > 35) continue; // Keep mediators concrete & specific
      const medWeight = 1 / Math.log(2 + medDeg);
      const secondHops = (outMap.get(med) ?? [])
        .filter((e) => !genericSet.has(e.target) && e.target !== src.word && e.target !== med)
        .slice(0, 5);
      for (const h2 of secondHops) {
        const tgt = h2.target;
        if (edgeSet.has(`${src.word}->${tgt}`) && !wovenEdgeSet.has(`${src.word}->${tgt}`)) continue;
        const key = `${src.word}->${tgt}`;
        const spec = ((idf[src.word] ?? 0.4) + (idf[med] ?? 0.4) + (idf[tgt] ?? 0.4)) / 3;
        const inc = (h1.weight * 0.5 + h2.weight * 0.5) * medWeight * (0.6 + spec * 0.8);
        const prev = bridgeScoreMap.get(key);
        if (prev) {
          prev.score += inc;
          if (!prev.mediators.includes(med)) prev.mediators.push(med);
        } else {
          bridgeScoreMap.set(key, { score: inc, mediators: [med], spec });
        }
      }
    }
  }

  Array.from(bridgeScoreMap.entries())
    .map(([key, val]) => {
      const [source, target] = key.split('->');
      return {
        source,
        target,
        mediators: val.mediators.slice(0, 3),
        spec: val.spec,
        score: clamp01(0.36 + Math.min(0.42, val.score * 1.4) + val.spec * 0.22),
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, perMechLimit)
    .forEach((b) => {
      pushCandidate({
        source: b.source,
        target: b.target,
        mechanism: 'transitive_bridge',
        aspect: 'instrument',
        targetAspect: 'causal',
        score: b.score,
        specificityGain: b.spec,
        mediators: b.mediators,
      });
    });

  // ------------------------------------------------------------------
  // 6. RECIPROCAL DEFINITION CLOSURE (A -> B exists, B -> A missing)
  // ------------------------------------------------------------------
  const recipList: Array<{
    source: string;
    target: string;
    aspect: AspectType;
    score: number;
    spec: number;
  }> = [];

  for (const w of model.words) {
    if (genericSet.has(w.word)) continue;
    for (const e of inMap.get(w.word) ?? []) {
      if (genericSet.has(e.source) || e.source === w.word) continue;
      if (edgeSet.has(`${w.word}->${e.source}`) && !wovenEdgeSet.has(`${w.word}->${e.source}`)) continue;
      const spec = ((idf[w.word] ?? 0.4) + (idf[e.source] ?? 0.4)) * 0.5;
      const aspBoost = e.aspect === 'genus' || e.aspect === 'causal' || e.aspect === 'instrument' ? 0.14 : 0.05;
      recipList.push({
        source: w.word,
        target: e.source,
        aspect: e.aspect,
        score: clamp01(0.42 + spec * 0.36 + aspBoost + Math.min(0.08, e.weight * 0.25)),
        spec,
      });
    }
  }

  recipList
    .sort((a, b) => b.score - a.score)
    .slice(0, perMechLimit)
    .forEach((r) => {
      pushCandidate({
        source: r.source,
        target: r.target,
        mechanism: 'reciprocal_closure',
        aspect: r.aspect,
        targetAspect: 'genus',
        score: r.score,
        specificityGain: r.spec,
      });
    });

  // ------------------------------------------------------------------
  // 7. SCIENTIFIC MECHANISM CHAINS (strictly existing terms only)
  // ------------------------------------------------------------------
  for (const sci of SCIENCE_MECHANISM_EDGES) {
    if (!model.wordMap[sci.source] || !model.wordMap[sci.target]) continue;
    const domainLabel = SCIENCE_DOMAIN_LABELS[sci.domain];
    const spec = ((idf[sci.source] ?? 0.5) + (idf[sci.target] ?? 0.5)) * 0.5;
    pushCandidate({
      source: sci.source,
      target: sci.target,
      mechanism: 'science_mechanism',
      aspect: sci.aspect,
      targetAspect: sci.targetAspect ?? (sci.bidirectional ? sci.aspect : 'genus'),
      score: clamp01(0.76 + spec * 0.2),
      specificityGain: Math.max(0.55, spec),
      customSummary: `${domainLabel}: ${sci.source} → ${sci.target}`,
      customHow: sci.reason,
    });
    if (sci.bidirectional) {
      pushCandidate({
        source: sci.target,
        target: sci.source,
        mechanism: 'science_mechanism',
        aspect: sci.targetAspect ?? sci.aspect,
        targetAspect: sci.aspect,
        score: clamp01(0.74 + spec * 0.2),
        specificityGain: Math.max(0.55, spec),
        customSummary: `${domainLabel}: ${sci.target} → ${sci.source}`,
        customHow: sci.reason,
      });
    }
  }

  // Sort globally prioritizing orphan rescue first, then science links, then highest combined score
  const sorted = candidates.sort((a, b) => {
    const aBonus = a.mechanism === 'orphan_rescue' ? 0.22 : a.mechanism === 'science_mechanism' ? 0.14 : 0;
    const bBonus = b.mechanism === 'orphan_rescue' ? 0.22 : b.mechanism === 'science_mechanism' ? 0.14 : 0;
    return b.score + bBonus - (a.score + aBonus);
  });

  return sorted.slice(0, maxTotal);
}

/**
 * Converts discovered closed-vocabulary links into RealizedNodalEdgeSpecs
 * that apply directly onto liveModels without adding ANY new terms.
 */
export function convertDiscoveredToNodalSpecs(
  links: DiscoveredDefinitionalLink[],
  activeAspects: Set<AspectType>
): RealizedNodalEdgeSpec[] {
  const fallbackAspect = ASPECT_ORDER.find((a) => activeAspects.has(a)) ?? 'causal';
  return links.map((link) => {
    const asp = activeAspects.has(link.aspect) ? link.aspect : fallbackAspect;
    const tgtAsp = activeAspects.has(link.targetAspect) ? link.targetAspect : fallbackAspect;
    const mechLabel = DISCOVERY_MECHANISM_META[link.mechanism].shortLabel;
    return {
      id: `weave-${link.meshId}-${link.mechanism}-${link.source}-${link.target}`,
      meshId: link.meshId,
      sourceWord: link.source,
      targetWord: link.target,
      aspect: asp,
      targetAspect: tgtAsp,
      primitiveId: link.primitiveId,
      resonanceScore: link.score,
      connectionId: link.id,
      realizedTick: 0,
      origin: 'reasoning',
      reason: `${mechLabel}: ${link.relationSummary}`,
      insightHeadline: `${mechLabel} · ${link.meshId}:${link.source} → ${link.target}`,
      insightDetail: link.howTheyWorkTogether,
    };
  });
}

export function buildInsightsForDiscoveredLinks(
  links: DiscoveredDefinitionalLink[]
): ConnectionInsight[] {
  return links.map((link) => ({
    id: `ins-${link.id}`,
    tick: 0,
    timestamp: Date.now(),
    origin: 'reasoning',
    scope: 'intra_mesh',
    sourceMesh: link.meshId,
    sourceWord: link.source,
    targetMesh: link.meshId,
    targetWord: link.target,
    aspect: link.aspect,
    targetAspect: link.targetAspect,
    primitiveId: link.primitiveId,
    resonanceScore: link.score,
    headline: `${DISCOVERY_MECHANISM_META[link.mechanism].shortLabel} · ${link.meshId}:${link.source} → ${link.target}`,
    meaningInsight: link.howTheyWorkTogether,
    structuralImpact: `Raises specificity gain (${(link.specificityGain * 100).toFixed(0)}%) using existing closed terms only.`,
    behavioralShift: `Enables direct multi-hop traversal between "${link.source}" and "${link.target}".`,
  }));
}

/**
 * Discovers cross-mesh bridges strictly between EXISTING tokens shared across the 7 meshes.
 */
export function discoverCrossMeshSharedLinks(
  models: Record<NexusMeshId, RelationalMeshModel>,
  existingCrossKeys: Set<string>,
  maxLinks = 28
): CrossMeshConnection[] {
  const meshIds: NexusMeshId[] = [
    'definitional',
    'system',
    'behaviors',
    'identity',
    'speech',
    'damp',
    'audio',
  ];

  // Find non-trivial words present in >= 2 meshes
  const tokenToMeshes = new Map<string, NexusMeshId[]>();
  for (const mId of meshIds) {
    const model = models[mId];
    for (const w of model.words) {
      if (w.pos === 'relator' || w.word.length <= 2 || GENERIC_HUB_WORDS.has(w.word)) continue;
      let list = tokenToMeshes.get(w.word);
      if (!list) {
        list = [];
        tokenToMeshes.set(w.word, list);
      }
      list.push(mId);
    }
  }

  const ranked = Array.from(tokenToMeshes.entries())
    .filter(([, list]) => list.length >= 2)
    .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));

  const results: CrossMeshConnection[] = [];
  for (const [token, meshes] of ranked) {
    if (results.length >= maxLinks) break;
    // Connect definitional (or first) to sibling mesh
    const srcMesh = meshes[0];
    for (let i = 1; i < meshes.length; i++) {
      if (results.length >= maxLinks) break;
      const tgtMesh = meshes[i];
      const fwd = `${srcMesh}:${token}->${tgtMesh}:${token}`;
      const rev = `${tgtMesh}:${token}->${srcMesh}:${token}`;
      if (existingCrossKeys.has(fwd) || existingCrossKeys.has(rev)) continue;
      existingCrossKeys.add(fwd);
      existingCrossKeys.add(rev);

      const srcSig = models[srcMesh].signatures[token];
      const srcAsp =
        ASPECT_ORDER.find((a) => (srcSig?.fundamentalAspectOut[a] ?? 0) > 0.15) ?? 'genus';
      const primId = srcSig?.primitiveExpansion?.rankedPrimitives?.[0] ?? 'equivalence';

      results.push({
        id: `xmesh-shared-${token}-${srcMesh}-${tgtMesh}`,
        tick: 0,
        timestamp: Date.now(),
        origin: 'reasoning',
        sourceMesh: srcMesh,
        sourceWord: token,
        targetMesh: tgtMesh,
        targetWord: token,
        sourceAspect: srcAsp,
        targetAspect: srcAsp,
        primitiveId: primId,
        resonanceScore: Number(Math.min(0.95, 0.56 + meshes.length * 0.08).toFixed(3)),
        relationMechanism: `Shared Existing Term (${meshes.length} meshes)`,
        insightHeadline: `Shared Node · ${srcMesh}:${token} ↔ ${tgtMesh}:${token}`,
        insightDetail: `Existing term "${token}" bridges ${meshes.join(', ')} directly without importing new vocabulary.`,
      });
    }
  }

  return results;
}

/**
 * Generates concrete, answerable multi-component complex questions directly
 * from discovered / woven relationships inside the Definitional Mesh.
 */
export function generateComplexQuestionsFromLinks(
  links: DiscoveredDefinitionalLink[],
  limit = 6
): GeneratedComplexQuestion[] {
  const questions: GeneratedComplexQuestion[] = [];
  const usedKeys = new Set<string>();

  const pickBy = (mech: DiscoveryMechanism) =>
    links.filter((l) => l.mechanism === mech && l.sourcePos !== 'relator' && l.targetPos !== 'relator');

  // 1. Instrument -> Outcome causal chains
  for (const link of pickBy('instrument_outcome').slice(0, 2)) {
    const host = link.mediators[0];
    const key = `io-${link.source}-${link.target}`;
    if (usedKeys.has(key)) continue;
    usedKeys.add(key);
    questions.push({
      id: `cq-${key}`,
      question: host
        ? `How do ${link.source}, ${host}, and ${link.target} work together, and what breaks without ${link.source}?`
        : `How does ${link.source} enable ${link.target}, and what changes without ${link.source}?`,
      focusLabel: `${link.source} → ${link.target}`,
      kind: 'multi_chain',
      anchors: host ? [link.source, host, link.target] : [link.source, link.target],
      mechanism: 'instrument_outcome',
    });
  }

  // 2. Boundary / polarity counterfactuals
  for (const link of pickBy('boundary_polarity').slice(0, 1)) {
    const key = `bp-${link.source}-${link.target}`;
    if (usedKeys.has(key)) continue;
    usedKeys.add(key);
    questions.push({
      id: `cq-${key}`,
      question: `Why do ${link.source} and ${link.target} depend on each other as a boundary, and what happens without ${link.source}?`,
      focusLabel: `${link.source} vs ${link.target}`,
      kind: 'counterfactual',
      anchors: [link.source, link.target],
      mechanism: 'boundary_polarity',
    });
  }

  // 3. Co-function sibling comparisons
  for (const link of pickBy('co_function_sibling').slice(0, 2)) {
    const shared = link.sharedTerms[0];
    const key = `cf-${link.source}-${link.target}`;
    if (usedKeys.has(key)) continue;
    usedKeys.add(key);
    questions.push({
      id: `cq-${key}`,
      question: shared
        ? `Compare how ${link.source} and ${link.target} relate through ${shared}, and explain where they differ.`
        : `Compare how ${link.source} and ${link.target} work together in the same system.`,
      focusLabel: `${link.source} ↔ ${link.target}`,
      kind: 'comparison',
      anchors: shared ? [link.source, link.target, shared] : [link.source, link.target],
      mechanism: 'co_function_sibling',
    });
  }

  // 4. Transitive bridges
  for (const link of pickBy('transitive_bridge').slice(0, 1)) {
    const med = link.mediators[0];
    const key = `tb-${link.source}-${link.target}`;
    if (usedKeys.has(key)) continue;
    usedKeys.add(key);
    questions.push({
      id: `cq-${key}`,
      question: med
        ? `Trace how ${link.source} connects to ${link.target} through ${med}, and whether removing ${med} breaks that link.`
        : `How does ${link.source} connect to ${link.target} across indirect definitions?`,
      focusLabel: `${link.source} → ${med ?? '…'} → ${link.target}`,
      kind: 'multi_chain',
      anchors: med ? [link.source, med, link.target] : [link.source, link.target],
      mechanism: 'transitive_bridge',
    });
  }

  // 5. Orphan rescue check (if e.g. remember/forget/decide are present)
  const orphanPick = pickBy('orphan_rescue')[0];
  if (orphanPick && questions.length < limit) {
    questions.push({
      id: `cq-or-${orphanPick.target}`,
      question: `How does ${orphanPick.target} connect back to ${orphanPick.source}, and what larger cycle does it close?`,
      focusLabel: `Cycle: ${orphanPick.target} ↔ ${orphanPick.source}`,
      kind: 'co_function',
      anchors: [orphanPick.target, orphanPick.source],
      mechanism: 'orphan_rescue',
    });
  }

  return questions.slice(0, limit);
}
