import { ASPECT_META, ASPECT_ORDER } from '../data/closedLexicon';
import {
  CORRELATED_DOMAIN_META,
  CORRELATED_DOMAIN_ORDER,
  CORRELATED_KNOWLEDGE_CORPUS,
  CorrelatedKnowledgeDomain,
  CorrelatedKnowledgeEntry,
} from '../data/correlatedKnowledgeCorpus';
import { buildConnectionInsight } from './nodalRealizationEngine';
import { PRIMITIVE_META } from './relationalPrimitives';
import {
  AspectType,
  RelationalMeshModel,
  RelationalPrimitiveId,
  WordSignature,
} from '../types/lexicon';
import {
  ConnectionInsight,
  CrossMeshConnection,
  NexusMeshId,
  RealizedNodalEdgeSpec,
} from '../types/system';

const ALL_NEXUS_MESHES: NexusMeshId[] = [
  'system',
  'behaviors',
  'relationships',
  'definitional',
  'identity',
  'speech',
  'damp',
  'audio',
];

export interface CorrelatedMeshAnchorProjection {
  meshId: NexusMeshId;
  sourceWord: string;
  targetWord: string;
  aspect: AspectType;
  targetAspect: AspectType;
  primitiveId: RelationalPrimitiveId;
  mechanism: string;
  presentInMesh: boolean;
}

export interface CorrelatedConnectionMapping {
  id: string;
  source: string;
  target: string;
  sourceOrigin: 'corpus_knowledge' | 'intrinsic_definitional';
  domain: CorrelatedKnowledgeDomain;
  entryId: string | null;
  entryTitle: string;
  sourceAttribution: string;
  aspect: AspectType;
  targetAspect: AspectType;
  primitiveId: RelationalPrimitiveId;
  relationLabel: string;
  scientificPrinciple: string;
  harmonicCosine: number;
  bidirectionalExpFlux: number;
  sharedAspectOverlap: number;
  correlationScore: number;
  meshProjections: CorrelatedMeshAnchorProjection[];
}

export interface CorrelatedDomainSummary {
  domain: CorrelatedKnowledgeDomain;
  entryCount: number;
  corpusPairCount: number;
  intrinsicPairCount: number;
  meanCorrelationScore: number;
  meanHarmonicCosine: number;
  topPairLabel: string;
}

export interface CorrelatedMatchedInsight {
  entry: CorrelatedKnowledgeEntry;
  matchedAnchors: string[];
  matchedPairs: Array<{
    source: string;
    target: string;
    relationLabel: string;
    scientificPrinciple: string;
  }>;
  crossMeshTargets: Array<{
    meshId: NexusMeshId;
    sourceWord: string;
    targetWord: string;
    mechanism: string;
  }>;
  relevanceScore: number;
}

function cosineVec(a: number[], b: number[]): number {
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
  return denom > 1e-12 ? Math.max(0, Math.min(1, dot / denom)) : 0;
}

function aspectOverlap(sigA?: WordSignature, sigB?: WordSignature): number {
  if (!sigA || !sigB) return 0;
  const vecA = ASPECT_ORDER.map((a) => sigA.fundamentalAspectOut[a] ?? 0);
  const vecB = ASPECT_ORDER.map((a) => sigB.fundamentalAspectOut[a] ?? 0);
  return cosineVec(vecA, vecB);
}

function pairMetricsOnMesh(
  model: RelationalMeshModel,
  wordIndexMap: Map<string, number>,
  source: string,
  target: string
): {
  harmonicCosine: number;
  bidirectionalExpFlux: number;
  sharedAspectOverlap: number;
} {
  const sigA = model.signatures[source];
  const sigB = model.signatures[target];
  const idxA = wordIndexMap.get(source);
  const idxB = wordIndexMap.get(target);
  const harmonicCosine =
    sigA && sigB ? cosineVec(sigA.overallHarmonics, sigB.overallHarmonics) : 0;
  const sharedAspectOverlap = aspectOverlap(sigA, sigB);
  let flux = 0;
  if (idxA !== undefined && idxB !== undefined) {
    const fwd = model.exponentialMatrix[idxA]?.[idxB] ?? 0;
    const rev = model.exponentialMatrix[idxB]?.[idxA] ?? 0;
    flux = Math.min(1, (fwd + rev) * 2.1);
  }
  return {
    harmonicCosine,
    bidirectionalExpFlux: flux,
    sharedAspectOverlap,
  };
}

function inferDomainForIntrinsicPair(
  source: string,
  target: string,
  aspect: AspectType,
  primitiveId: RelationalPrimitiveId
): CorrelatedKnowledgeDomain {
  for (const entry of CORRELATED_KNOWLEDGE_CORPUS) {
    if (entry.anchors.includes(source) || entry.anchors.includes(target)) {
      return entry.domain;
    }
  }
  if (primitiveId === 'recursion' || aspect === 'relator') return 'cybernetics_complexity_math';
  if (primitiveId === 'causation' && aspect === 'instrument') return 'physics_optics_quantum';
  if (primitiveId === 'duality' || primitiveId === 'absence') return 'logic_semiotics_language';
  if (primitiveId === 'hierarchy' || primitiveId === 'presence') return 'philosophy_ontology_ethics';
  if (primitiveId === 'union' || primitiveId === 'reciprocity') return 'chemistry_biology_ecology';
  return 'neuro_cognition_info';
}

export function computeCorrelatedConnectionsForMesh(
  definitionalModel: RelationalMeshModel,
  allModels?: Partial<Record<NexusMeshId, RelationalMeshModel>>,
  maxIntrinsicPairs = 66
): CorrelatedConnectionMapping[] {
  const wordIndexMap = new Map<string, number>();
  definitionalModel.words.forEach((w, idx) => wordIndexMap.set(w.word, idx));

  const seenPairs = new Set<string>();
  const mappings: CorrelatedConnectionMapping[] = [];

  // 1. Convert all scientific & philosophical corpus entries into quantitative Definitional Mesh correlations
  for (const entry of CORRELATED_KNOWLEDGE_CORPUS) {
    for (const pair of entry.definitionalPairs) {
      if (!definitionalModel.wordMap[pair.source] || !definitionalModel.wordMap[pair.target]) {
        continue;
      }
      const pairKey = `${pair.source}<->${pair.target}`;
      const revKey = `${pair.target}<->${pair.source}`;
      seenPairs.add(pairKey);
      seenPairs.add(revKey);

      const { harmonicCosine, bidirectionalExpFlux, sharedAspectOverlap } = pairMetricsOnMesh(
        definitionalModel,
        wordIndexMap,
        pair.source,
        pair.target
      );

      const correlationScore = Math.min(
        0.99,
        0.42 +
          0.26 * harmonicCosine +
          0.18 * bidirectionalExpFlux +
          0.14 * sharedAspectOverlap
      );

      const meshProjections: CorrelatedMeshAnchorProjection[] = entry.meshProjections.map((proj) => {
        const tgtMesh = allModels?.[proj.meshId];
        const presentInMesh = Boolean(
          tgtMesh?.wordMap[proj.sourceWord] && tgtMesh?.wordMap[proj.targetWord]
        );
        return {
          ...proj,
          presentInMesh,
        };
      });

      mappings.push({
        id: `corr-${entry.id}-${pair.source}-${pair.target}`,
        source: pair.source,
        target: pair.target,
        sourceOrigin: 'corpus_knowledge',
        domain: entry.domain,
        entryId: entry.id,
        entryTitle: entry.title,
        sourceAttribution: entry.sourceAttribution,
        aspect: pair.aspect,
        targetAspect: pair.targetAspect,
        primitiveId: pair.primitiveId,
        relationLabel: pair.relationLabel,
        scientificPrinciple: pair.scientificPrinciple,
        harmonicCosine,
        bidirectionalExpFlux,
        sharedAspectOverlap,
        correlationScore,
        meshProjections,
      });
    }
  }

  // 2. Also surface top known definitional relationships already native in the closed lexicon
  const rankedIntrinsic = [...definitionalModel.connections]
    .filter((c) => {
      if (c.source === c.target) return false;
      if (seenPairs.has(`${c.source}<->${c.target}`)) return false;
      const srcW = definitionalModel.wordMap[c.source];
      const tgtW = definitionalModel.wordMap[c.target];
      if (!srcW || !tgtW) return false;
      return srcW.pos !== 'relator' && tgtW.pos !== 'relator';
    })
    .sort((a, b) => b.exponentialWeight - a.exponentialWeight);

  for (const conn of rankedIntrinsic) {
    if (mappings.filter((m) => m.sourceOrigin === 'intrinsic_definitional').length >= maxIntrinsicPairs) {
      break;
    }
    const pairKey = `${conn.source}<->${conn.target}`;
    const revKey = `${conn.target}<->${conn.source}`;
    if (seenPairs.has(pairKey) || seenPairs.has(revKey)) continue;
    seenPairs.add(pairKey);
    seenPairs.add(revKey);

    const { harmonicCosine, bidirectionalExpFlux, sharedAspectOverlap } = pairMetricsOnMesh(
      definitionalModel,
      wordIndexMap,
      conn.source,
      conn.target
    );
    const sigSrc = definitionalModel.signatures[conn.source];
    const sigTgt = definitionalModel.signatures[conn.target];
    const topPrim = sigSrc?.primitiveExpansion.rankedPrimitives[0] ?? 'dependence';
    const tgtAspect =
      ASPECT_ORDER.find((a) => (sigTgt?.fundamentalAspectOut[a] ?? 0) > 0.2) ?? conn.dominantAspect;
    const domain = inferDomainForIntrinsicPair(
      conn.source,
      conn.target,
      conn.dominantAspect,
      topPrim
    );
    const score = Math.min(
      0.98,
      0.32 * harmonicCosine +
        0.34 * Math.min(1, bidirectionalExpFlux) +
        0.2 * sharedAspectOverlap +
        0.14 * Math.min(1, conn.exponentialWeight * 2)
    );

    const matchingProjections: CorrelatedMeshAnchorProjection[] = [];
    for (const mId of ALL_NEXUS_MESHES) {
      if (mId === 'definitional') continue;
      const sibling = allModels?.[mId];
      if (!sibling) continue;
      if (sibling.wordMap[conn.source] && sibling.wordMap[conn.target]) {
        matchingProjections.push({
          meshId: mId,
          sourceWord: conn.source,
          targetWord: conn.target,
          aspect: conn.dominantAspect,
          targetAspect: tgtAspect,
          primitiveId: topPrim,
          mechanism: `Shared closed-lexicon definitional couple active inside ${mId}.`,
          presentInMesh: true,
        });
      }
    }

    const aspectLabel = ASPECT_META[conn.dominantAspect]?.label.split(' / ')[0] ?? conn.dominantAspect;
    const primLabel = PRIMITIVE_META[topPrim]?.label ?? topPrim;
    mappings.push({
      id: `corr-intrinsic-${conn.source}-${conn.target}`,
      source: conn.source,
      target: conn.target,
      sourceOrigin: 'intrinsic_definitional',
      domain,
      entryId: null,
      entryTitle: `Definitional Closure (${conn.source} ↔ ${conn.target})`,
      sourceAttribution: 'Closed Definitional Mesh (e^(αA))',
      aspect: conn.dominantAspect,
      targetAspect: tgtAspect,
      primitiveId: topPrim,
      relationLabel: `${aspectLabel} · ${primLabel}`,
      scientificPrinciple: `Direct/exponential definitional coupling (k1=${conn.fundamentalWeight.toFixed(
        2
      )}, exp=${conn.exponentialWeight.toFixed(3)}) linking "${conn.source}" and "${conn.target}".`,
      harmonicCosine,
      bidirectionalExpFlux,
      sharedAspectOverlap,
      correlationScore: score,
      meshProjections: matchingProjections,
    });
  }

  return mappings.sort((a, b) => b.correlationScore - a.correlationScore);
}

export function summarizeCorrelatedDomainCoverage(
  mappings: CorrelatedConnectionMapping[]
): CorrelatedDomainSummary[] {
  return CORRELATED_DOMAIN_ORDER.map((domain) => {
    const entriesInDomain = CORRELATED_KNOWLEDGE_CORPUS.filter((e) => e.domain === domain);
    const items = mappings.filter((m) => m.domain === domain);
    const corpusCount = items.filter((m) => m.sourceOrigin === 'corpus_knowledge').length;
    const intrinsicCount = items.filter((m) => m.sourceOrigin === 'intrinsic_definitional').length;
    const meanCorrelationScore =
      items.length > 0
        ? items.reduce((s, m) => s + m.correlationScore, 0) / items.length
        : 0;
    const meanHarmonicCosine =
      items.length > 0 ? items.reduce((s, m) => s + m.harmonicCosine, 0) / items.length : 0;
    const top = items[0];
    return {
      domain,
      entryCount: entriesInDomain.length,
      corpusPairCount: corpusCount,
      intrinsicPairCount: intrinsicCount,
      meanCorrelationScore,
      meanHarmonicCosine,
      topPairLabel: top ? `${top.source} ↔ ${top.target}` : '—',
    };
  });
}

export function projectCorrelatedConnectionsAcrossMeshes(params: {
  mappedConnections: CorrelatedConnectionMapping[];
  models: Record<NexusMeshId, RelationalMeshModel>;
  activeAspects: Set<AspectType>;
  maxDefinitionalEdges?: number;
  maxSiblingEdgesPerMesh?: number;
}): {
  nodalSpecs: RealizedNodalEdgeSpec[];
  crossMeshConnections: CrossMeshConnection[];
  insights: ConnectionInsight[];
} {
  const {
    mappedConnections,
    models,
    activeAspects,
    maxDefinitionalEdges = 24,
    maxSiblingEdgesPerMesh = 8,
  } = params;

  const existingEdgeKeys = new Set<string>();
  for (const mId of ALL_NEXUS_MESHES) {
    for (const e of models[mId].edges) {
      existingEdgeKeys.add(`${mId}:${e.source}->${e.target}`);
    }
  }

  const pickAspect = (pref: AspectType): AspectType =>
    activeAspects.has(pref) ? pref : ASPECT_ORDER.find((a) => activeAspects.has(a)) ?? pref;

  const nodalSpecs: RealizedNodalEdgeSpec[] = [];
  const crossMeshConnections: CrossMeshConnection[] = [];
  const insights: ConnectionInsight[] = [];
  const addedEdgeKeys = new Set<string>();
  const addedCrossKeys = new Set<string>();
  const meshCounts: Record<NexusMeshId, number> = {
    system: 0,
    behaviors: 0,
    relationships: 0,
    definitional: 0,
    identity: 0,
    speech: 0,
    damp: 0,
    audio: 0,
  };

  // Ensure balanced domain representation across definitional edges
  const corpusByDomain: Record<CorrelatedKnowledgeDomain, CorrelatedConnectionMapping[]> = {
    physics_optics_quantum: [],
    neuro_cognition_info: [],
    chemistry_biology_ecology: [],
    philosophy_ontology_ethics: [],
    logic_semiotics_language: [],
    cybernetics_complexity_math: [],
  };
  for (const m of mappedConnections) {
    if (m.sourceOrigin === 'corpus_knowledge') {
      corpusByDomain[m.domain].push(m);
    }
  }

  const perDomainQuota = Math.max(2, Math.floor(maxDefinitionalEdges / CORRELATED_DOMAIN_ORDER.length));
  const selectedDefCandidates: CorrelatedConnectionMapping[] = [];
  for (const domain of CORRELATED_DOMAIN_ORDER) {
    selectedDefCandidates.push(...corpusByDomain[domain].slice(0, perDomainQuota));
  }

  // 1. Apply correlated corpus nodal edges on Definitional Mesh
  for (const item of selectedDefCandidates) {
    if (meshCounts.definitional >= maxDefinitionalEdges) break;
    const edgeKey = `definitional:${item.source}->${item.target}`;
    if (existingEdgeKeys.has(edgeKey) || addedEdgeKeys.has(edgeKey)) continue;
    if (!models.definitional.wordMap[item.source] || !models.definitional.wordMap[item.target]) {
      continue;
    }

    const effAspect = pickAspect(item.aspect);
    const effTargetAspect = pickAspect(item.targetAspect);
    const insight = buildConnectionInsight({
      id: `ins-corr-def-${item.source}-${item.target}`,
      tick: 0,
      origin: 'reasoning',
      scope: 'intra_mesh',
      sourceMesh: 'definitional',
      sourceWord: item.source,
      targetMesh: 'definitional',
      targetWord: item.target,
      aspect: effAspect,
      targetAspect: effTargetAspect,
      primitiveId: item.primitiveId,
      resonanceScore: item.correlationScore,
      models,
      mechanism: item.relationLabel,
    });

    addedEdgeKeys.add(edgeKey);
    meshCounts.definitional += 1;
    nodalSpecs.push({
      id: `corr-nodal-def-${item.source}-${item.target}`,
      meshId: 'definitional',
      sourceWord: item.source,
      targetWord: item.target,
      aspect: effAspect,
      targetAspect: effTargetAspect,
      primitiveId: item.primitiveId,
      resonanceScore: item.correlationScore,
      connectionId: item.id,
      realizedTick: 0,
      origin: 'reasoning',
      reason: `${CORRELATED_DOMAIN_META[item.domain].shortLabel}: ${item.relationLabel}`,
      insightHeadline: insight.headline,
      insightDetail: `${item.scientificPrinciple} ${insight.structuralImpact}`,
    });
    insights.push({
      ...insight,
      headline: `Correlated Knowledge · definitional:${item.source} → ${item.target} (${item.relationLabel})`,
      meaningInsight: `${item.scientificPrinciple} (${item.sourceAttribution}).`,
    });
  }

  // 2. Apply correlated knowledge projections across the other 5 meshes + Cross-Mesh Links
  for (const entry of CORRELATED_KNOWLEDGE_CORPUS) {
    const primaryPair = entry.definitionalPairs[0];
    for (const proj of entry.meshProjections) {
      if (proj.meshId === 'definitional') continue;
      const tgtModel = models[proj.meshId];
      if (!tgtModel?.wordMap[proj.sourceWord] || !tgtModel?.wordMap[proj.targetWord]) continue;

      const edgeKey = `${proj.meshId}:${proj.sourceWord}->${proj.targetWord}`;
      if (
        meshCounts[proj.meshId] < maxSiblingEdgesPerMesh &&
        !existingEdgeKeys.has(edgeKey) &&
        !addedEdgeKeys.has(edgeKey)
      ) {
        const effAspect = pickAspect(proj.aspect);
        const effTargetAspect = pickAspect(proj.targetAspect);
        const insight = buildConnectionInsight({
          id: `ins-corr-${proj.meshId}-${proj.sourceWord}-${proj.targetWord}`,
          tick: 0,
          origin: 'reasoning',
          scope: 'intra_mesh',
          sourceMesh: proj.meshId,
          sourceWord: proj.sourceWord,
          targetMesh: proj.meshId,
          targetWord: proj.targetWord,
          aspect: effAspect,
          targetAspect: effTargetAspect,
          primitiveId: proj.primitiveId,
          resonanceScore: 0.82,
          models,
          mechanism: proj.mechanism,
        });

        addedEdgeKeys.add(edgeKey);
        meshCounts[proj.meshId] += 1;
        nodalSpecs.push({
          id: `corr-nodal-${proj.meshId}-${proj.sourceWord}-${proj.targetWord}`,
          meshId: proj.meshId,
          sourceWord: proj.sourceWord,
          targetWord: proj.targetWord,
          aspect: effAspect,
          targetAspect: effTargetAspect,
          primitiveId: proj.primitiveId,
          resonanceScore: 0.82,
          connectionId: `corr-${entry.id}`,
          realizedTick: 0,
          origin: 'reasoning',
          reason: `${entry.title}: ${proj.mechanism}`,
          insightHeadline: insight.headline,
          insightDetail: `${proj.mechanism} ${insight.structuralImpact}`,
        });
        insights.push({
          ...insight,
          headline: `Correlated Map · ${proj.meshId}:${proj.sourceWord} → ${proj.targetWord}`,
          meaningInsight: `${proj.mechanism} (Grounded in ${entry.title}).`,
        });
      }

      // Link definitional source concept to corresponding sibling mesh operational node
      if (
        primaryPair &&
        models.definitional.wordMap[primaryPair.source] &&
        crossMeshConnections.length < 24
      ) {
        const fwd = `definitional:${primaryPair.source}->${proj.meshId}:${proj.sourceWord}`;
        const rev = `${proj.meshId}:${proj.sourceWord}->definitional:${primaryPair.source}`;
        if (!addedCrossKeys.has(fwd) && !addedCrossKeys.has(rev)) {
          addedCrossKeys.add(fwd);
          addedCrossKeys.add(rev);
          const effAspect = pickAspect(primaryPair.aspect);
          const effTargetAspect = pickAspect(proj.aspect);
          const cmId = `xmesh-corr-${entry.id}-${primaryPair.source}-${proj.meshId}-${proj.sourceWord}`;
          const crossInsight = buildConnectionInsight({
            id: `ins-${cmId}`,
            tick: 0,
            origin: 'reasoning',
            scope: 'cross_mesh',
            sourceMesh: 'definitional',
            sourceWord: primaryPair.source,
            targetMesh: proj.meshId,
            targetWord: proj.sourceWord,
            aspect: effAspect,
            targetAspect: effTargetAspect,
            primitiveId: proj.primitiveId,
            resonanceScore: 0.84,
            models,
            mechanism: proj.mechanism,
          });
          crossMeshConnections.push({
            id: cmId,
            tick: 0,
            timestamp: Date.now(),
            origin: 'reasoning',
            sourceMesh: 'definitional',
            sourceWord: primaryPair.source,
            targetMesh: proj.meshId,
            targetWord: proj.sourceWord,
            sourceAspect: effAspect,
            targetAspect: effTargetAspect,
            primitiveId: proj.primitiveId,
            resonanceScore: 0.84,
            relationMechanism: `${CORRELATED_DOMAIN_META[entry.domain].shortLabel} · ${entry.title}`,
            insightHeadline: crossInsight.headline,
            insightDetail: `${proj.mechanism} (${primaryPair.scientificPrinciple})`,
          });
          insights.push(crossInsight);
        }
      }
    }
  }

  // 3. Connect top correlated scientific/philosophical mappings into Speech lexical-selection aspects
  const lexicalAnchors: Record<AspectType, { slot: string; selector: string }> = {
    genus: { slot: 'frame', selector: 'select' },
    actant: { slot: 'subject', selector: 'bind' },
    instrument: { slot: 'mediator', selector: 'steer' },
    modifier: { slot: 'adjective', selector: 'align' },
    causal: { slot: 'verb', selector: 'realize' },
    relator: { slot: 'connective', selector: 'correlate' },
  };
  let speechCorrAdded = 0;
  for (const item of selectedDefCandidates) {
    if (speechCorrAdded >= 6) break;
    const effAspect = pickAspect(item.aspect);
    const pairAnchor = lexicalAnchors[effAspect];
    if (!pairAnchor) continue;
    const sModel = models.speech;
    if (!sModel.wordMap[pairAnchor.slot] || !sModel.wordMap[pairAnchor.selector]) continue;

    const spEdgeKey = `speech:${pairAnchor.slot}->${pairAnchor.selector}`;
    if (!existingEdgeKeys.has(spEdgeKey) && !addedEdgeKeys.has(spEdgeKey)) {
      addedEdgeKeys.add(spEdgeKey);
      const spInsight = buildConnectionInsight({
        id: `ins-corr-speech-${pairAnchor.slot}-${pairAnchor.selector}`,
        tick: 0,
        origin: 'reasoning',
        scope: 'intra_mesh',
        sourceMesh: 'speech',
        sourceWord: pairAnchor.slot,
        targetMesh: 'speech',
        targetWord: pairAnchor.selector,
        aspect: effAspect,
        targetAspect: 'causal',
        primitiveId: item.primitiveId,
        resonanceScore: item.correlationScore,
        models,
        mechanism: `Correlated ${item.domain} lexical bias (${item.source} ↔ ${item.target})`,
      });
      nodalSpecs.push({
        id: `corr-nodal-speech-${item.source}-${pairAnchor.slot}-${pairAnchor.selector}`,
        meshId: 'speech',
        sourceWord: pairAnchor.slot,
        targetWord: pairAnchor.selector,
        aspect: effAspect,
        targetAspect: 'causal',
        primitiveId: item.primitiveId,
        resonanceScore: item.correlationScore,
        connectionId: item.id,
        realizedTick: 0,
        origin: 'reasoning',
        reason: `Correlated knowledge lexical selection: ${item.source} ↔ ${item.target} (${effAspect})`,
        insightHeadline: spInsight.headline,
        insightDetail: `${item.scientificPrinciple} Channels "${pairAnchor.slot}" → "${pairAnchor.selector}" for reply wording.`,
      });
      insights.push(spInsight);
    }

    if (models.definitional.wordMap[item.source]) {
      const fwd = `definitional:${item.source}->speech:${pairAnchor.selector}`;
      const rev = `speech:${pairAnchor.selector}->definitional:${item.source}`;
      if (!addedCrossKeys.has(fwd) && !addedCrossKeys.has(rev)) {
        addedCrossKeys.add(fwd);
        addedCrossKeys.add(rev);
        speechCorrAdded += 1;
        const cmId = `xmesh-corr-speech-${item.source}-${pairAnchor.selector}`;
        const xInsight = buildConnectionInsight({
          id: `ins-${cmId}`,
          tick: 0,
          origin: 'reasoning',
          scope: 'cross_mesh',
          sourceMesh: 'definitional',
          sourceWord: item.source,
          targetMesh: 'speech',
          targetWord: pairAnchor.selector,
          aspect: effAspect,
          targetAspect: 'causal',
          primitiveId: item.primitiveId,
          resonanceScore: item.correlationScore,
          models,
          mechanism: `Lexical-Selection Aspect Bridge (${item.relationLabel})`,
        });
        crossMeshConnections.push({
          id: cmId,
          tick: 0,
          timestamp: Date.now(),
          origin: 'reasoning',
          sourceMesh: 'definitional',
          sourceWord: item.source,
          targetMesh: 'speech',
          targetWord: pairAnchor.selector,
          sourceAspect: effAspect,
          targetAspect: 'causal',
          primitiveId: item.primitiveId,
          resonanceScore: item.correlationScore,
          relationMechanism: `Correlated Lexical Bridge (${item.relationLabel})`,
          insightHeadline: xInsight.headline,
          insightDetail: `${item.scientificPrinciple} Connects "${item.source}" to Speech "${pairAnchor.selector}".`,
        });
        insights.push(xInsight);
      }
    }
  }

  return { nodalSpecs, crossMeshConnections, insights };
}

export function findCorrelatedKnowledgeForAnchors(
  anchors: string[],
  maxResults = 4
): CorrelatedMatchedInsight[] {
  if (anchors.length === 0) return [];
  const anchorSet = new Set(anchors.map((a) => a.toLowerCase()));
  const scored: CorrelatedMatchedInsight[] = [];

  for (const entry of CORRELATED_KNOWLEDGE_CORPUS) {
    const matchedAnchors = entry.anchors.filter((a) => anchorSet.has(a));
    const matchedPairs = entry.definitionalPairs.filter(
      (p) => anchorSet.has(p.source) || anchorSet.has(p.target)
    );
    if (matchedAnchors.length === 0 && matchedPairs.length === 0) continue;

    const exactPairBoost = entry.definitionalPairs.some(
      (p) => anchorSet.has(p.source) && anchorSet.has(p.target)
    )
      ? 0.45
      : 0;
    const relevanceScore = Math.min(
      1,
      matchedAnchors.length * 0.22 + matchedPairs.length * 0.18 + exactPairBoost
    );

    scored.push({
      entry,
      matchedAnchors,
      matchedPairs: (matchedPairs.length > 0 ? matchedPairs : entry.definitionalPairs).map((p) => ({
        source: p.source,
        target: p.target,
        relationLabel: p.relationLabel,
        scientificPrinciple: p.scientificPrinciple,
      })),
      crossMeshTargets: entry.meshProjections.map((m) => ({
        meshId: m.meshId,
        sourceWord: m.sourceWord,
        targetWord: m.targetWord,
        mechanism: m.mechanism,
      })),
      relevanceScore,
    });
  }

  return scored
    .sort((a, b) => b.relevanceScore - a.relevanceScore)
    .slice(0, maxResults);
}
