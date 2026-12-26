import { ASPECT_META } from '../data/closedLexicon';
import { findCorrelatedKnowledgeForAnchors } from './correlatedConnectionEngine';
import { AspectType, RelationalMeshModel } from '../types/lexicon';
import {
  EnactedPath,
  LiveAwarenessCognitionContext,
  PartsWholeBreakdown,
  PartsWholeComponent,
  StructuralInferenceReport,
} from '../types/system';

export interface PartsWholeDetectionResult {
  isPartsWhole: boolean;
  subject: string;
  hasPartsCue: boolean;
  hasWholeSynergyCue: boolean;
}

export const COMPOSITION_WRAPPER_STOPWORDS = new Set([
  'part',
  'parts',
  'piece',
  'pieces',
  'component',
  'components',
  'element',
  'elements',
  'constituent',
  'constituents',
  'section',
  'sections',
  'portion',
  'portions',
  'different',
  'various',
  'many',
  'whole',
  'entire',
  'entirety',
  'together',
  'combine',
  'combined',
  'interact',
  'interacts',
  'interacting',
  'cooperate',
  'cooperates',
  'work',
  'works',
  'working',
  'operate',
  'operates',
  'operating',
  'function',
  'functions',
  'functioning',
  'make',
  'makes',
  'made',
  'consist',
  'consists',
  'comprise',
  'comprises',
  'compose',
  'composed',
  'tell',
  'explain',
  'describe',
  'show',
  'give',
  'break',
  'down',
  'something',
  'anything',
  'everything',
  'whenever',
  'regardless',
]);

const GENERIC_SKIP_WORDS = new Set([
  'thing',
  'something',
  'part',
  'whole',
  'other',
  'same',
  'one',
  'all',
  'many',
  'some',
  'such',
  'be',
  'have',
  'do',
  'make',
  'use',
  'get',
  'go',
  'come',
  'put',
  'keep',
  'let',
  'in',
  'on',
  'at',
  'to',
  'of',
  'by',
  'for',
  'with',
  'from',
  'as',
  'and',
  'or',
  'not',
]);

/**
 * Extracts a normalized subject from a mereological / compositional question.
 */
export function extractCompositionSubject(rawQuestion: string): string {
  let cleaned = rawQuestion
    .trim()
    .replace(/[?!.]+$/g, '')
    .replace(/\s+/g, ' ');

  cleaned = cleaned
    .replace(
      /(?<=\S)\s*,?\s*(?:and\s+)?(?:explain\s+)?how\s+(?:do\s+|does\s+|can\s+|could\s+|would\s+|will\s+)?(?:all\s+)?(?:the\s+|those\s+|these\s+|its\s+|their\s+)?(?:parts?|components?|pieces?|elements?|subsystems?|they|it)\s+(?:all\s+)?(?:work|operate|function|act|interact|fit|come|combine|connect)(?:\s+together)?(?:\s+as\s+(?:a|one)\s+(?:single\s+)?whole)?(?:\s+system)?.*$/i,
      ''
    )
    .replace(/(?<=\S)\s+(?:work|working|operate|function)(?:\s+together)?\s+as\s+(?:a|one)\s+whole.*$/i, '')
    .replace(/(?<=\S)\s+as\s+(?:a|one)\s+whole.*$/i, '')
    .replace(/(?<=\S)\s+(?:and\s+)?(?:explain\s+)?how\s+(?:they|it)\s+(?:work|operate|function).*$/i, '')
    .replace(/\s+together$/i, '');

  const leadingPatterns = [
    /^(?:can you\s+|could you\s+|please\s+)?(?:tell me|explain|describe|list|show me|name|break down|analyze)\s+/i,
    /^(?:what\s+(?:are|is)\s+)(?:all\s+)?(?:the\s+)?(?:different\s+|various\s+|main\s+|key\s+|major\s+|core\s+|basic\s+)?(?:parts?|components?|pieces?|elements?|constituents?|anatomy|structure|subsystems?|layers?)\s+(?:of|inside|in|within|that\s+make\s+up)\s+/i,
    /^(?:what\s+makes\s+up|what\s+consists?\s+of|what\s+comprises)\s+/i,
    /^(?:how\s+do\s+(?:all\s+)?(?:the\s+)?(?:different\s+|various\s+)?(?:parts?|components?|pieces?|elements?)\s+of)\s+/i,
    /^(?:the\s+)?(?:different\s+|various\s+|main\s+|key\s+)?(?:parts?|components?|pieces?|elements?|anatomy|structure)\s+(?:of|in|for)\s+/i,
    /^(?:how\s+(?:does|do)\s+)/i,
    /^(?:what\s+(?:is|are)\s+)/i,
  ];

  for (const pat of leadingPatterns) {
    cleaned = cleaned.replace(pat, '');
  }

  cleaned = cleaned
    .replace(/\s+(?:work|works|operate|operates|function|functions)(?:\s+together)?$/i, '')
    .replace(/^(?:a|an|the)\s+/i, '')
    .trim();

  return cleaned || rawQuestion.trim().replace(/[?!.]+$/g, '');
}

/**
 * Detects whether a user prompt asks for the constituent parts of a subject and/or
 * how those parts cooperate as an integrated whole.
 */
export function detectPartsAndWholeIntent(rawQuestion: string): PartsWholeDetectionResult {
  const lower = rawQuestion.toLowerCase();
  const hasPartsCue =
    /\b(parts?|components?|pieces?|elements?|constituents?|subsystems?|modules?|organs?|anatomy|structure|ingredients?|layers?|segments?|stages?)\b/.test(
      lower
    ) || /\b(made\s+up\s+of|made\s+of|consists?\s+of|comprises?|composed\s+of|make\s+up|break\s+down)\b/.test(lower);

  const hasWholeSynergyCue =
    /\b(as\s+a\s+whole|as\s+one\s+whole|into\s+a\s+whole|work\s+together|works\s+together|working\s+together|operate\s+together|function\s+together|interact\s+together|fit\s+together|act\s+together|whole\s+system)\b/.test(
      lower
    );

  const hasPartsOfPhrase =
    /\b(parts?|components?|pieces?|elements?|constituents?|anatomy|structure)\s+(of|inside|within|in)\b/.test(
      lower
    ) || /\b(made\s+up\s+of|consists?\s+of|comprises?|composed\s+of|make\s+up)\b/.test(lower);

  const isPartsWhole = hasWholeSynergyCue || hasPartsOfPhrase || (hasPartsCue && /\bhow\b/.test(lower));
  const subject = extractCompositionSubject(rawQuestion);

  return {
    isPartsWhole,
    subject,
    hasPartsCue,
    hasWholeSynergyCue,
  };
}

function capFirst(s: string): string {
  if (!s) return s;
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function joinList(items: string[]): string {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
}

function resolveSubjectAnchorsFromMesh(
  subject: string,
  anchors: string[],
  targetMesh: RelationalMeshModel
): string[] {
  const direct = anchors.filter(
    (w) => !COMPOSITION_WRAPPER_STOPWORDS.has(w) && Boolean(targetMesh.wordMap[w])
  );
  if (direct.length > 0) return direct;

  const subjectTokens = subject
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter((t) => t.length >= 2 && !COMPOSITION_WRAPPER_STOPWORDS.has(t) && !GENERIC_SKIP_WORDS.has(t));

  const scored = new Map<string, number>();
  for (const tok of subjectTokens) {
    if (targetMesh.wordMap[tok]) {
      scored.set(tok, Math.max(scored.get(tok) ?? 0, 1.0));
    }
    const singular = tok.endsWith('s') && tok.length > 3 ? tok.slice(0, -1) : '';
    if (singular && targetMesh.wordMap[singular]) {
      scored.set(singular, Math.max(scored.get(singular) ?? 0, 0.92));
    }
    for (const w of targetMesh.words) {
      if (GENERIC_SKIP_WORDS.has(w.word) || w.pos === 'relator') continue;
      const defWords = w.definition.toLowerCase().split(/[^a-z]+/);
      if (defWords.includes(tok)) {
        scored.set(w.word, (scored.get(w.word) ?? 0) + 0.35);
      } else if (tok.length >= 4 && w.word.startsWith(tok.slice(0, 4))) {
        scored.set(w.word, (scored.get(w.word) ?? 0) + 0.25);
      }
    }
  }

  const ranked = Array.from(scored.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([w]) => w)
    .slice(0, 4);
  if (ranked.length > 0) return ranked;

  // Fall back to highest centrality nouns/verbs in the closed mesh
  return [...targetMesh.words]
    .filter((w) => w.pos !== 'relator' && !GENERIC_SKIP_WORDS.has(w.word))
    .sort(
      (a, b) =>
        (targetMesh.signatures[b.word]?.stationaryCentrality ?? 0) -
        (targetMesh.signatures[a.word]?.stationaryCentrality ?? 0)
    )
    .slice(0, 2)
    .map((w) => w.word);
}

/**
 * Builds a 100% closed-mesh mereological (parts-to-whole) breakdown directly from
 * node definitions, directional aspect edges, `e^(alpha A)` dependencies, and live awareness links.
 */
export function buildClosedMeshPartsWholeBreakdown(params: {
  subject: string;
  anchors: string[];
  targetMesh: RelationalMeshModel;
  sharedHubs: Array<{ word: string; pos: string; combinedWeight: number }>;
  enactedPaths: EnactedPath[];
  structuralInference?: StructuralInferenceReport;
  liveAwareness?: LiveAwarenessCognitionContext | null;
}): PartsWholeBreakdown {
  const {
    subject,
    anchors,
    targetMesh,
    sharedHubs,
    enactedPaths,
    structuralInference,
    liveAwareness,
  } = params;

  const resolvedAnchors = resolveSubjectAnchorsFromMesh(subject, anchors, targetMesh);
  const primaryAnchor = resolvedAnchors[0] ?? targetMesh.words[0]?.word ?? 'thing';
  const anchorWordObj = targetMesh.wordMap[primaryAnchor];
  const anchorSig = targetMesh.signatures[primaryAnchor];

  const candidateMap = new Map<
    string,
    { word: string; aspect: AspectType; weight: number; reason: string }
  >();

  const registerCandidate = (
    word: string,
    aspect: AspectType,
    weight: number,
    reason: string
  ) => {
    if (!targetMesh.wordMap[word]) return;
    if (word === primaryAnchor || GENERIC_SKIP_WORDS.has(word)) return;
    const prev = candidateMap.get(word);
    if (!prev || weight > prev.weight) {
      candidateMap.set(word, { word, aspect, weight, reason });
    }
  };

  for (const w of targetMesh.words) {
    if (w.word === primaryAnchor || GENERIC_SKIP_WORDS.has(w.word)) continue;
    const def = w.definition.toLowerCase();
    const partRegex = new RegExp(`\\b(part|organ|unit|piece|layer|branch|root|side|end|member)\\b.*\\b${primaryAnchor}\\b`);
    if (partRegex.test(def)) {
      registerCandidate(w.word, 'genus', 0.96, w.definition);
    }
  }

  const outEdges = targetMesh.edges.filter((e) => e.source === primaryAnchor);
  for (const e of outEdges) {
    if (GENERIC_SKIP_WORDS.has(e.target)) continue;
    const posBonus =
      e.targetPos === 'noun' ? 0.28 : e.targetPos === 'verb' ? 0.2 : e.targetPos === 'adjective' ? 0.1 : 0;
    const aspectBonus =
      e.aspect === 'instrument' || e.aspect === 'actant'
        ? 0.24
        : e.aspect === 'causal'
        ? 0.2
        : e.aspect === 'genus'
        ? 0.16
        : 0.08;
    registerCandidate(
      e.target,
      e.aspect,
      Math.min(1, 0.45 + posBonus + aspectBonus),
      `${primaryAnchor} --[${e.aspect}]--> ${e.target}`
    );
  }

  const corrMatches = findCorrelatedKnowledgeForAnchors(resolvedAnchors, 2);
  for (const match of corrMatches) {
    for (const pair of match.matchedPairs) {
      const other = pair.source === primaryAnchor ? pair.target : pair.source;
      if (other && other !== primaryAnchor) {
        registerCandidate(other, 'causal', 0.84, `${pair.relationLabel}: ${pair.scientificPrinciple}`);
      }
    }
  }

  if (anchorSig) {
    for (const rel of anchorSig.reliantPrimitives.slice(0, 5)) {
      registerCandidate(
        rel.word,
        rel.dominantAspect,
        Math.min(0.9, 0.55 + rel.totalWeight * 0.8),
        `${rel.dominantAspect} (${rel.shortestHops}h)`
      );
    }
  }

  for (const hub of sharedHubs.slice(0, 4)) {
    registerCandidate(hub.word, 'relator', 0.72, targetMesh.wordMap[hub.word]?.definition ?? hub.word);
  }

  if (structuralInference) {
    for (const mech of structuralInference.scopedMechanisms.slice(0, 4)) {
      registerCandidate(mech.word, 'causal', 0.74, mech.inScopeMechanics);
    }
  }

  if (liveAwareness) {
    for (const conn of liveAwareness.formedConnections.slice(-4)) {
      if (conn.sourceMesh === 'definitional' && conn.sourceWord !== primaryAnchor) {
        registerCandidate(conn.sourceWord, conn.sourceAspect, 0.78 * conn.resonanceScore, conn.primitiveId);
      }
      if (conn.targetMesh === 'definitional' && conn.targetWord !== primaryAnchor) {
        registerCandidate(conn.targetWord, conn.targetAspect, 0.78 * conn.resonanceScore, conn.primitiveId);
      }
    }
  }

  const topCandidates = Array.from(candidateMap.values())
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 6);

  const chosenSet = new Set(topCandidates.map((c) => c.word));
  const parts: PartsWholeComponent[] = topCandidates.map((cand) => {
    const wObj = targetMesh.wordMap[cand.word];
    const directNeighbors = targetMesh.edges
      .filter(
        (e) =>
          (e.source === cand.word && chosenSet.has(e.target) && e.target !== cand.word) ||
          (e.target === cand.word && chosenSet.has(e.source) && e.source !== cand.word)
      )
      .map((e) => (e.source === cand.word ? e.target : e.source));
    const interactsWith = Array.from(
      new Set([
        ...directNeighbors,
        ...topCandidates
          .filter((other) => other.word !== cand.word)
          .slice(0, 2)
          .map((o) => o.word),
      ])
    ).slice(0, 3);

    const outEdgeSummary = targetMesh.edges
      .filter((e) => e.source === cand.word && !GENERIC_SKIP_WORDS.has(e.target))
      .slice(0, 2)
      .map((e) => `--[${e.aspect}]--> "${e.target}"`)
      .join(', ');

    const contrib = `"${cand.word}" (${wObj?.definition ?? cand.reason})${
      outEdgeSummary ? ` -> ${outEdgeSummary}` : ''
    }${interactsWith.length > 0 ? `, coupling with ${joinList(interactsWith.slice(0, 2))}` : ''}.`;

    return {
      name: capFirst(cand.word),
      role: `${ASPECT_META[cand.aspect].label} (${wObj?.pos ?? 'node'})`,
      interactsWith: interactsWith.map(capFirst),
      functionalContribution: contrib,
      aspect: cand.aspect,
      groundedWords: Array.from(new Set([cand.word, ...interactsWith.slice(0, 2)])),
      weight: Number(cand.weight.toFixed(3)),
    };
  });

  const partNames = parts.map((p) => p.name.toLowerCase());
  const bestPath = enactedPaths[0];
  const cycle = anchorSig?.shortestCycle ?? [];

  const summaryOfWhole = anchorWordObj
    ? `"${subject}" maps onto "${primaryAnchor}" ("${anchorWordObj.definition}") across ${
        partNames.length > 0 ? joinList(partNames) : primaryAnchor
      }.`
    : `"${subject}" spans ${joinList(partNames) || primaryAnchor} in the closed mesh.`;

  const pathChain =
    bestPath && bestPath.nodes.length >= 2
      ? bestPath.nodes.map((n, i) => (i < bestPath.aspects.length ? `${n} --[${bestPath.aspects[i]}]-->` : n)).join(' ')
      : parts.map((p) => p.name.toLowerCase()).join(' -> ');

  const cycleChain = cycle.length >= 3 ? ` -> cycle(${cycle.join(' -> ')})` : '';
  const howTheyWorkTogether = `${pathChain}${cycleChain}.`;

  const leadPart = parts[0]?.name.toLowerCase() ?? primaryAnchor;
  const secondPart = parts[1]?.name.toLowerCase() ?? primaryAnchor;
  const leadAspect = parts[0]?.aspect ?? 'instrument';
  const criticalDependency = `Ablating "${leadPart}" severs the ${leadAspect} edge connecting "${primaryAnchor}" to "${secondPart}".`;

  const awarenessConns =
    liveAwareness && liveAwareness.formedConnections.length > 0
      ? liveAwareness.formedConnections
          .slice(-2)
          .map((c) => `${c.sourceWord}<->${c.targetWord}`)
          .join(', ')
      : '';

  const unifiedAnswer = `${capFirst(subject)} ("${anchorWordObj?.definition ?? primaryAnchor}") comprises ${
    partNames.length > 0 ? joinList(partNames) : primaryAnchor
  } along ${pathChain}${cycle.length >= 3 ? ` closing through ${cycle.join(' -> ')}` : ''}${
    awarenessConns ? ` [${awarenessConns}]` : ''
  }.`;

  return {
    subject,
    summaryOfWhole,
    parts,
    howTheyWorkTogether,
    criticalDependency,
    unifiedAnswer,
    sourceMode: 'closed_mesh',
    isLoading: false,
    error: null,
  };
}
