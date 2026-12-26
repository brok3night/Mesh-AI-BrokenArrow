import nlp from 'compromise';
import { ASPECT_ORDER } from '../data/closedLexicon';
import { BEHAVIORS_META_MAP } from '../data/behaviorsLexicon';
import { SPEECH_LEXICON, SPEECH_LEXICON_WORDS, SPEECH_META_MAP } from '../data/speechLexicon';
import { buildRelationalMesh } from './relationalMath';
import {
  AspectType,
  LexiconWord,
  PartOfSpeech,
  RelationalMeshModel,
  RelationalPrimitiveId,
} from '../types/lexicon';
import {
  AwarenessEnactmentImpact,
  BehaviorFacilitationResult,
  ContextualPredicateSignature,
  DampProfileResult,
  EnactedPath,
  LiveAwarenessCognitionContext,
  QuestionIntent,
  QuestionParseResult,
  SpeechFiredRule,
  SpeechProbeResult,
  SpeechRealizationAudit,
  SpeechRealizationResult,
  SpeechRuleCategory,
  SystemBehaviorPathing,
} from '../types/system';

let defaultSpeechMeshCache: RelationalMeshModel | null = null;

/** Returns the default closed Speech & Syntax relational mesh model (memoized). */
export function getDefaultSpeechMesh(): RelationalMeshModel {
  if (!defaultSpeechMeshCache) {
    defaultSpeechMeshCache = buildRelationalMesh(SPEECH_LEXICON_WORDS, {
      maxOrder: 4,
      alpha: 0.65,
      activeAspects: new Set(ASPECT_ORDER),
    });
  }
  return defaultSpeechMeshCache;
}

const IRREGULAR_3SG: Record<string, string> = {
  be: 'is',
  is: 'is',
  are: 'is',
  have: 'has',
  has: 'has',
  do: 'does',
  does: 'does',
  go: 'goes',
  can: 'can',
  must: 'must',
};

const IRREGULAR_PARTICIPLE: Record<string, string> = {
  see: 'seen',
  make: 'made',
  take: 'taken',
  give: 'given',
  know: 'known',
  drive: 'driven',
  freeze: 'frozen',
  break: 'broken',
  hold: 'held',
  keep: 'kept',
  feel: 'felt',
  hear: 'heard',
  find: 'found',
  put: 'put',
  set: 'set',
  do: 'done',
  go: 'gone',
  say: 'said',
  come: 'come',
  bring: 'brought',
  think: 'thought',
  lead: 'led',
  send: 'sent',
  bind: 'bound',
  heat: 'heated',
  move: 'moved',
  reach: 'reached',
  connect: 'connected',
  couple: 'coupled',
  anchor: 'anchored',
};

/**
 * Deterministic 3rd-person singular English verb conjugation supplementing `compromise`.
 */
export function conjugateThirdPersonSingular(verb: string, subjectIsPlural = false): string {
  const clean = verb.trim().toLowerCase();
  if (!clean) return subjectIsPlural ? 'connect' : 'connects';
  const doc = nlp(clean);
  const inf = doc.verbs().toInfinitive().text().trim().toLowerCase() || clean;

  if (subjectIsPlural) {
    if (inf === 'be' || clean === 'is' || clean === 'are') return 'are';
    return inf;
  }

  if (IRREGULAR_3SG[clean]) return IRREGULAR_3SG[clean];
  if (IRREGULAR_3SG[inf]) return IRREGULAR_3SG[inf];

  if (/(s|sh|ch|x|z)$/.test(inf)) return `${inf}es`;
  if (/[^aeiou]y$/.test(inf)) return `${inf.slice(0, -1)}ies`;
  return `${inf}s`;
}

/**
 * Deterministic past participle builder for passive voice realization beyond `compromise`.
 */
export function buildPassiveParticiple(verb: string): string {
  const clean = verb.trim().toLowerCase();
  if (!clean) return 'connected';
  const inf = nlp(clean).verbs().toInfinitive().text().trim().toLowerCase() || clean;
  if (IRREGULAR_PARTICIPLE[inf]) return IRREGULAR_PARTICIPLE[inf];
  if (inf.endsWith('e')) return `${inf}d`;
  if (/[^aeiou]y$/.test(inf)) return `${inf.slice(0, -1)}ied`;
  return `${inf}ed`;
}

/**
 * Phonotactic indefinite article selector ("a" vs "an") beyond basic token lookup.
 */
export function selectIndefiniteArticle(phrase: string): 'a' | 'an' {
  const clean = phrase
    .trim()
    .toLowerCase()
    .replace(/^[^a-z]+/, '');
  if (!clean) return 'a';
  if (/^(uni|use|user|ut|eu|one)/.test(clean)) return 'a';
  if (/^(hour|honest|honor|heir)/.test(clean)) return 'an';
  return /^[aeiou]/.test(clean) ? 'an' : 'a';
}

const GENERIC_GENUS_STOPWORDS = new Set([
  'thing',
  'something',
  'way',
  'kind',
  'form',
  'state',
  'part',
  'one',
  'all',
]);

const GENERIC_MODIFIER_STOPWORDS = new Set([
  'one',
  'real',
  'all',
  'own',
  'many',
  'some',
  'such',
  'other',
  'same',
  'good',
  'full',
  'new',
  'old',
]);

const DEFINITIONAL_SKIP_TOKENS = new Set([
  'a',
  'an',
  'the',
  'of',
  'in',
  'on',
  'to',
  'for',
  'with',
  'by',
  'from',
  'as',
  'into',
  'onto',
  'over',
  'under',
  'through',
  'between',
  'among',
  'after',
  'before',
  'when',
  'where',
  'while',
  'if',
  'then',
  'therefore',
  'so',
  'and',
  'or',
  'not',
  'is',
  'are',
  'be',
  'can',
  'must',
]);

const INTRANSITIVE_MOTION_VERBS = new Set([
  'flow',
  'move',
  'go',
  'come',
  'travel',
  'pass',
  'spread',
  'float',
  'rise',
  'fall',
  'look',
  'react',
  'work',
  'act',
]);

const ASPECT_PROSE_RELATION: Record<AspectType, string> = {
  genus: 'taxonomic kind',
  actant: 'active participant',
  instrument: 'functional instrument',
  modifier: 'distinctive quality',
  causal: 'causal driver',
  relator: 'structural link',
};

function joinNaturalEnglishList(items: string[], conjunction: 'and' | 'or' = 'and'): string {
  const clean = items.filter(Boolean);
  if (clean.length === 0) return '';
  if (clean.length === 1) return clean[0];
  if (clean.length === 2) return `${clean[0]} ${conjunction} ${clean[1]}`;
  return `${clean.slice(0, -1).join(', ')}, ${conjunction} ${clean[clean.length - 1]}`;
}

interface NonCircularComponents {
  word: string;
  pos: PartOfSpeech;
  genus: string | null;
  wholeContext: string | null;
  modifiers: string[];
  features: string[];
  functionVerb: string | null;
  functionObjects: string[];
}

/**
 * Extracts non-circular taxonomic genus, salient modifiers, structural features, and causal/functional
 * purpose directly from `targetMesh.wordMap` and `targetMesh.edges` — never dumps raw dictionary definitions.
 */
function extractNonCircularComponents(
  targetMesh: RelationalMeshModel,
  word: string,
  excludeWords: string[] = []
): NonCircularComponents {
  const entry = targetMesh.wordMap[word];
  const exclude = new Set([word.toLowerCase(), ...excludeWords.map((w) => w.toLowerCase())]);
  if (!entry) {
    return {
      word,
      pos: 'noun',
      genus: null,
      wholeContext: null,
      modifiers: [],
      features: [],
      functionVerb: null,
      functionObjects: [],
    };
  }

  const tokens = entry.definition
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter(Boolean);
  const outEdges = targetMesh.edges
    .filter((e) => e.source === word && e.target !== word)
    .sort((a, b) => b.normalizedWeight - a.normalizedWeight);

  // Split definition into head/context region vs telic purpose region (`to <verb> ...` or `therefore ...`)
  const toIdx = tokens.findIndex((t, idx) => idx > 0 && t === 'to' && targetMesh.wordMap[tokens[idx + 1]]?.pos === 'verb');
  const thereforeIdx = tokens.indexOf('therefore');
  const splitCut =
    toIdx > 0 && thereforeIdx > 0
      ? Math.min(toIdx, thereforeIdx)
      : toIdx > 0
      ? toIdx
      : thereforeIdx > 0
      ? thereforeIdx
      : tokens.length;

  const headRegion = tokens.slice(0, splitCut);
  const purposeRegion = splitCut < tokens.length ? tokens.slice(splitCut) : [];

  const withIdx = headRegion.indexOf('with');
  const whenIdx = headRegion.indexOf('when');
  const structuralCut = [withIdx, whenIdx].filter((i) => i > 0).sort((a, b) => a - b)[0] ?? headRegion.length;
  const leadSpan = headRegion.slice(0, structuralCut);
  const detailSpan = headRegion.slice(structuralCut);

  // Detect `... of <whole>` pattern in leadSpan (e.g. "part of face", "form of water")
  let wholeContext: string | null = null;
  const ofIdx = leadSpan.indexOf('of');
  if (ofIdx >= 0) {
    const nounAfterOf = leadSpan
      .slice(ofIdx + 1)
      .find((t) => !exclude.has(t) && targetMesh.wordMap[t]?.pos === 'noun' && !GENERIC_GENUS_STOPWORDS.has(t));
    if (nounAfterOf) wholeContext = nounAfterOf;
  }

  // Extract taxonomic genus (prefer specific non-generic noun in leadSpan before `of`; preserve qualified `part/form of whole`)
  const beforeOfSpan = ofIdx >= 0 ? leadSpan.slice(0, ofIdx) : leadSpan;
  const leadSpecificNouns = beforeOfSpan.filter(
    (t) =>
      !exclude.has(t) &&
      targetMesh.wordMap[t]?.pos === 'noun' &&
      !GENERIC_GENUS_STOPWORDS.has(t)
  );
  const genericLeadNoun = beforeOfSpan.find(
    (t) => !exclude.has(t) && targetMesh.wordMap[t]?.pos === 'noun'
  );
  const edgeGenusNouns = outEdges
    .filter(
      (e) =>
        e.aspect === 'genus' &&
        e.targetPos === 'noun' &&
        !exclude.has(e.target) &&
        !GENERIC_GENUS_STOPWORDS.has(e.target)
    )
    .map((e) => e.target);

  let genus: string | null =
    genericLeadNoun && wholeContext && GENERIC_GENUS_STOPWORDS.has(genericLeadNoun) && leadSpecificNouns.length === 0
      ? genericLeadNoun
      : leadSpecificNouns[0] ?? edgeGenusNouns[0] ?? null;

  // Fallback to 2-hop non-generic genus when no wholeContext qualifies a generic noun
  if (!genus && genericLeadNoun) {
    const hop2 = targetMesh.edges.find(
      (e) =>
        e.source === genericLeadNoun &&
        e.aspect === 'genus' &&
        e.targetPos === 'noun' &&
        !exclude.has(e.target) &&
        !GENERIC_GENUS_STOPWORDS.has(e.target)
    )?.target;
    genus = hop2 ?? genericLeadNoun;
  }

  // Extract 1-2 salient modifiers from headRegion first (before falling back to edges) so trailing result adjectives like "visible" don't override core qualities like "clear, transparent"
  const modifierCandidates: string[] = [];
  for (const t of headRegion) {
    if (
      !exclude.has(t) &&
      t !== genus &&
      t !== wholeContext &&
      targetMesh.wordMap[t]?.pos === 'adjective' &&
      !GENERIC_MODIFIER_STOPWORDS.has(t) &&
      !modifierCandidates.includes(t)
    ) {
      modifierCandidates.push(t);
    }
  }
  if (modifierCandidates.length === 0) {
    for (const e of outEdges) {
      if (
        e.aspect === 'modifier' &&
        e.targetPos === 'adjective' &&
        !exclude.has(e.target) &&
        !GENERIC_MODIFIER_STOPWORDS.has(e.target) &&
        !modifierCandidates.includes(e.target)
      ) {
        modifierCandidates.push(e.target);
      }
    }
  }
  const modifiers = modifierCandidates.slice(0, 2);

  // Extract up to 2 structural components/features from `detailSpan` or instrument/actant edges
  const featureCandidates: string[] = [];
  for (const t of detailSpan) {
    if (
      !exclude.has(t) &&
      t !== genus &&
      t !== wholeContext &&
      !modifiers.includes(t) &&
      targetMesh.wordMap[t]?.pos === 'noun' &&
      !GENERIC_GENUS_STOPWORDS.has(t) &&
      !featureCandidates.includes(t)
    ) {
      featureCandidates.push(t);
    }
  }
  if (featureCandidates.length === 0) {
    for (const e of outEdges) {
      if (
        (e.aspect === 'instrument' || e.aspect === 'actant') &&
        e.targetPos === 'noun' &&
        !exclude.has(e.target) &&
        e.target !== genus &&
        e.target !== wholeContext &&
        !GENERIC_GENUS_STOPWORDS.has(e.target) &&
        !featureCandidates.includes(e.target)
      ) {
        featureCandidates.push(e.target);
      }
    }
  }
  const features = featureCandidates.slice(0, 2);

  // Extract functional verb + 1-2 core object targets from purposeRegion (`to <verb> ...`) stopping at clause relators
  let functionVerb: string | null = null;
  const functionObjects: string[] = [];
  const CLAUSE_BOUNDARY_WORDS = new Set([
    'and',
    'or',
    'to',
    'therefore',
    'so',
    'after',
    'before',
    'when',
    'where',
    'while',
    'because',
    'if',
    'not',
  ]);

  if (toIdx > 0 && tokens[toIdx + 1] && targetMesh.wordMap[tokens[toIdx + 1]]?.pos === 'verb') {
    const candidateVerb = tokens[toIdx + 1];
    if (!exclude.has(candidateVerb) && candidateVerb !== 'be') {
      functionVerb = candidateVerb;
      for (let i = toIdx + 2; i < Math.min(tokens.length, toIdx + 12); i++) {
        const tok = tokens[i];
        if (CLAUSE_BOUNDARY_WORDS.has(tok)) break;
        if (
          !exclude.has(tok) &&
          tok !== genus &&
          targetMesh.wordMap[tok]?.pos === 'noun' &&
          !GENERIC_GENUS_STOPWORDS.has(tok) &&
          !functionObjects.includes(tok)
        ) {
          functionObjects.push(tok);
          if (functionObjects.length >= 2) break;
        }
      }
    }
  }

  if (!functionVerb) {
    const verbEdge = outEdges.find(
      (e) =>
        (e.aspect === 'causal' || e.aspect === 'instrument' || e.aspect === 'actant') &&
        e.targetPos === 'verb' &&
        !exclude.has(e.target) &&
        e.target !== 'be'
    );
    if (verbEdge) {
      functionVerb = verbEdge.target;
      const vObjEdge = targetMesh.edges.find(
        (e) =>
          e.source === verbEdge.target &&
          e.targetPos === 'noun' &&
          !exclude.has(e.target) &&
          e.target !== word &&
          !GENERIC_GENUS_STOPWORDS.has(e.target)
      );
      if (vObjEdge) functionObjects.push(vObjEdge.target);
    }
  }

  if (functionVerb && functionObjects.length === 0) {
    const tailNoun = (purposeRegion.length > 0 ? purposeRegion : headRegion).find(
      (t) =>
        !exclude.has(t) &&
        t !== genus &&
        targetMesh.wordMap[t]?.pos === 'noun' &&
        !GENERIC_GENUS_STOPWORDS.has(t) &&
        !DEFINITIONAL_SKIP_TOKENS.has(t)
    );
    if (tailNoun) functionObjects.push(tailNoun);
  }

  return {
    word,
    pos: entry.pos,
    genus,
    wholeContext,
    modifiers,
    features,
    functionVerb,
    functionObjects,
  };
}

/**
 * Renders a concise, non-circular natural English phrase describing `word` from `targetMesh`
 * without quoting every token or dumping raw unpunctuated dictionary definitions.
 */
function renderNonCircularGloss(
  targetMesh: RelationalMeshModel,
  word: string,
  excludeWords: string[] = [],
  includeFeatures = true
): string {
  const c = extractNonCircularComponents(targetMesh, word, excludeWords);
  if (c.pos === 'verb') {
    const vConj = conjugateThirdPersonSingular(word, false);
    const objStr =
      c.functionObjects.length > 0
        ? joinNaturalEnglishList(c.functionObjects)
        : c.features.length > 0
        ? joinNaturalEnglishList(c.features)
        : 'connected states';
    return `a process that ${vConj} ${objStr}`;
  }
  if (c.pos === 'adjective') {
    const qualWords = [...c.modifiers, ...c.features].filter((w) => w !== word).slice(0, 2);
    const head = c.genus ?? 'quality';
    const art = selectIndefiniteArticle(head);
    return qualWords.length > 0
      ? `${art} ${head} marked by ${joinNaturalEnglishList(qualWords)}`
      : `${art} ${head} condition`;
  }

  const headBase = c.genus ?? 'entity';
  const modText = c.modifiers.join(', ');
  const artTarget = c.modifiers[0] ?? headBase;
  const art = selectIndefiniteArticle(artTarget);

  const nounParts: string[] = [`${art}${modText ? ` ${modText}` : ''} ${headBase}`];
  if (c.wholeContext) {
    nounParts.push(`of ${c.wholeContext}`);
  }
  if (includeFeatures && c.features.length > 0) {
    nounParts.push(`with ${joinNaturalEnglishList(c.features)}`);
  }
  if (c.functionVerb) {
    const v3 = conjugateThirdPersonSingular(c.functionVerb, false);
    const prep = INTRANSITIVE_MOTION_VERBS.has(c.functionVerb) ? ' on' : '';
    const objTxt = c.functionObjects.length > 0 ? `${prep} ${joinNaturalEnglishList(c.functionObjects)}` : '';
    nounParts.push(`that ${v3}${objTxt}`);
  }

  return nounParts.join(' ');
}

/**
 * Translates an enacted multi-hop `EnactedPath` into fluent natural English prose rather than arrow notation.
 */
function renderNaturalMechanism(targetMesh: RelationalMeshModel, path: EnactedPath): string {
  const nodes = path.nodes;
  if (nodes.length === 0) return '';
  if (nodes.length === 1) return nodes[0];

  if (nodes.length === 2) {
    const [n0, n1] = nodes;
    const asp = path.aspects[0];
    const p1 = targetMesh.wordMap[n1]?.pos;
    if (p1 === 'verb') {
      return `${n0} ${conjugateThirdPersonSingular(n1, false)}`;
    }
    if (asp === 'genus') {
      const art = selectIndefiniteArticle(n1);
      return `${n0} is ${art} ${n1}`;
    }
    if (asp === 'causal') {
      const bridgeVerb = targetMesh.edges.find(
        (e) => e.source === n0 && e.targetPos === 'verb' && targetMesh.edges.some((e2) => e2.source === e.target && e2.target === n1)
      )?.target;
      return bridgeVerb
        ? `${n0} ${conjugateThirdPersonSingular(bridgeVerb, false)} ${n1}`
        : `${n0} generates ${n1}`;
    }
    if (asp === 'instrument') {
      return `${n0} operates through ${n1}`;
    }
    if (asp === 'modifier') {
      return `${n0} exhibits ${n1}`;
    }
    if (asp === 'actant') {
      return `${n0} acts on ${n1}`;
    }
    return `${n0} connects with ${n1}`;
  }

  const phrases: string[] = [nodes[0]];
  for (let i = 0; i < nodes.length - 1; i++) {
    const curr = nodes[i];
    const next = nodes[i + 1];
    const asp = path.aspects[i] ?? 'relator';
    const currPos = targetMesh.wordMap[curr]?.pos ?? 'noun';
    const nextPos = targetMesh.wordMap[next]?.pos ?? 'noun';

    if (currPos !== 'verb' && nextPos === 'verb') {
      const vConj = conjugateThirdPersonSingular(next, false);
      phrases.push(i === 0 ? vConj : `, which ${vConj}`);
    } else if (currPos === 'verb' && nextPos !== 'verb') {
      const prep = INTRANSITIVE_MOTION_VERBS.has(curr) ? ' into' : '';
      phrases.push(`${prep} ${next}`);
    } else if (asp === 'causal') {
      phrases.push(i === 0 ? `generates ${next}` : `to produce ${next}`);
    } else if (asp === 'instrument') {
      phrases.push(`through ${next}`);
    } else if (asp === 'actant') {
      phrases.push(i === 0 ? `engages ${next}` : `acting on ${next}`);
    } else if (asp === 'genus') {
      const art = selectIndefiniteArticle(next);
      phrases.push(i === 0 ? `is ${art} ${next}` : `, ${art} ${next}`);
    } else if (asp === 'modifier') {
      phrases.push(`with ${next}`);
    } else {
      phrases.push(`onto ${next}`);
    }
  }

  return phrases.join(' ').replace(/\s+,/g, ',').replace(/\s+/g, ' ').trim();
}

function summarizeDefinitionClause(targetMesh: RelationalMeshModel, word: string): string {
  const w = targetMesh.wordMap[word];
  if (!w) return word;
  return renderNonCircularGloss(targetMesh, word, [], true);
}

function formatEdgeChain(path: EnactedPath): string {
  const parts: string[] = [path.nodes[0]];
  for (let i = 0; i < path.aspects.length; i++) {
    parts.push(`--[${path.aspects[i]}]--> ${path.nodes[i + 1]}`);
  }
  return parts.join(' ');
}

function normalizeSentence(raw: string): string {
  const trimmed = raw
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\s+([.,;!?])/g, '$1');
  if (!trimmed) return 'Mesh propagation yielded no surface tokens.';
  const withCapital = trimmed.replace(/^[a-z]/, (c) => c.toUpperCase());
  return /[.!?]$/.test(withCapital) ? withCapital : `${withCapital}.`;
}

const ASPECT_TO_SPEECH_SEED: Record<AspectType, string[]> = {
  genus: ['taxonomic', 'is', 'as', 'closure', 'explain', 'noncircular'],
  actant: ['active', 'subject', 'and', 'bind', 'claim'],
  instrument: ['instrumental', 'through', 'mediator', 'by', 'mechanism'],
  modifier: ['contrastive', 'whereas', 'while', 'polarity', 'distinction', 'clear'],
  causal: ['causal', 'because', 'since', 'so', 'therefore', 'cascade', 'warrant'],
  relator: ['in', 'on', 'scope', 'connective', 'condition', 'context'],
};

const PRIMITIVE_TO_SPEECH_SEED: Record<RelationalPrimitiveId, string[]> = {
  presence: ['taxonomic', 'is', 'active', 'claim'],
  absence: ['privative', 'without', 'not', 'ablation', 'condition'],
  division: ['contrastive', 'whereas', 'while', 'however', 'invert', 'polarity', 'distinction'],
  union: ['convergence', 'and', 'join', 'on', 'coherent'],
  duality: ['contrastive', 'whereas', 'while', 'distinction', 'pair'],
  recursion: ['closure', 'in', 'taxonomic', 'rephrase', 'noncircular'],
  causation: ['causal', 'because', 'since', 'so', 'therefore', 'cascade', 'warrant', 'mechanism'],
  dependence: ['because', 'since', 'through', 'conditional', 'condition', 'premise', 'constraint'],
  reciprocity: ['convergence', 'and', 'with', 'correlate', 'coherent'],
  hierarchy: ['taxonomic', 'as', 'of', 'is', 'explain'],
  mediation: ['instrumental', 'through', 'mediator', 'by', 'mechanism'],
  equivalence: ['as', 'align', 'correlate', 'rephrase'],
};

/**
 * Evaluates a polar capability/truth query (e.g., "Can ice freeze fire?") directly from
 * target-mesh edges, oppositions, and thermal/state polarity without any hardcoded entity checks.
 */
function evaluatePolarVerificationClaim(params: {
  parse: QuestionParseResult;
  targetMesh: RelationalMeshModel;
  anchors: string[];
  enactedPaths: EnactedPath[];
  oppositions: Array<{
    word: string;
    negatedTarget: string;
    context: string;
    sourceAnchor?: string;
    opposedAnchor?: string;
  }>;
  predicateSignature?: ContextualPredicateSignature | null;
}): {
  isVerificationQuery: boolean;
  verdict: 'affirmative' | 'negated';
  subject: string;
  actionVerb: string | null;
  object: string | null;
  actionTargets: string[];
  conflictReason: string | null;
  reverseActionNote: string | null;
  mediatedPlainStatement?: string | null;
  mediatorWord?: string | null;
} | null {
  const { parse, targetMesh, anchors, enactedPaths, oppositions, predicateSignature } = params;
  if (parse.intent !== 'verification') return null;

  // Prefer the POS × Aspect Contextual Predicate Signature whenever decisive
  if (predicateSignature && predicateSignature.verdict !== 'indeterminate' && predicateSignature.subject.word) {
    const isAff =
      predicateSignature.verdict === 'supported_direct' ||
      predicateSignature.verdict === 'supported_mediated';
    const medWord = predicateSignature.mediators.find((m) => m.role === 'medium')?.word ?? null;
    return {
      isVerificationQuery: true,
      verdict: isAff ? 'affirmative' : 'negated',
      subject: predicateSignature.subject.word,
      actionVerb: predicateSignature.predicate.word,
      object: predicateSignature.object.word,
      actionTargets: predicateSignature.predicate.targetPrototypeWords,
      conflictReason: predicateSignature.polarityConflictDetail ?? (
        predicateSignature.verdict === 'unsupported_subject_capability'
          ? `${predicateSignature.predicate.word} operates through ${predicateSignature.predicate.canonicalAgentWords.join(' and ') || 'a compatible organ'}`
          : predicateSignature.verdict === 'unsupported_object_receptivity'
          ? `${predicateSignature.object.word} does not match the target domain of ${predicateSignature.predicate.word}`
          : null
      ),
      reverseActionNote: predicateSignature.reverseCapabilityNote,
      mediatedPlainStatement: predicateSignature.plainEnglishVerdict,
      mediatorWord: medWord,
    };
  }

  const subjectFromRole =
    parse.groundings.find(
      (g) => g.clauseRole === 'subject' && g.targets[0]?.pos === 'noun'
    )?.targets[0]?.word ??
    parse.groundings.find(
      (g) => g.clauseRole === 'subject' && g.targets[0]?.word
    )?.targets[0]?.word;
  const actionFromRole = parse.groundings.find(
    (g) => g.clauseRole === 'action' && g.targets[0]?.pos === 'verb'
  )?.targets[0]?.word;
  const objectFromRole =
    parse.groundings.find(
      (g) => g.clauseRole === 'object' && g.targets[0]?.pos === 'noun'
    )?.targets[0]?.word ??
    parse.groundings.find(
      (g) => g.clauseRole === 'object' && g.targets[0]?.word
    )?.targets[0]?.word;

  const subj =
    subjectFromRole ??
    anchors.find((a) => targetMesh.wordMap[a]?.pos === 'noun') ??
    anchors[0];
  if (!subj) return null;

  const verbFromAnchors = anchors.find((a) => a !== subj && targetMesh.wordMap[a]?.pos === 'verb') ?? null;
  const actionVerb = actionFromRole ?? verbFromAnchors;
  const obj =
    (objectFromRole && objectFromRole !== subj && objectFromRole !== actionVerb ? objectFromRole : null) ??
    anchors.find(
      (a) => a !== subj && a !== actionVerb && targetMesh.wordMap[a]?.pos === 'noun'
    ) ??
    null;

  if (!actionVerb && !obj) return null;

  // Gather direct causal/actant targets of the action verb in the mesh
  const actionOutEdges = actionVerb
    ? targetMesh.edges
        .filter(
          (e) =>
            e.source === actionVerb &&
            e.target !== actionVerb &&
            e.targetPos === 'noun' &&
            !GENERIC_GENUS_STOPWORDS.has(e.target)
        )
        .sort((a, b) => b.normalizedWeight - a.normalizedWeight)
    : [];
  const actionTargets = Array.from(new Set(actionOutEdges.map((e) => e.target))).slice(0, 4);

  // Check semantic polarity tokens (e.g. cold/freeze vs hot/heat/fire) directly via closed-mesh definitions & edges
  const collectSemanticField = (w: string): Set<string> => {
    const field = new Set<string>([w]);
    const defToks = (targetMesh.wordMap[w]?.definition ?? '').split(/[^a-z]+/).filter(Boolean);
    defToks.forEach((t) => field.add(t));
    targetMesh.edges
      .filter((e) => e.source === w && e.normalizedWeight >= 0.12)
      .slice(0, 8)
      .forEach((e) => field.add(e.target));
    return field;
  };

  const subjField = collectSemanticField(subj);
  const actionField = actionVerb ? collectSemanticField(actionVerb) : new Set<string>();
  const objField = obj ? collectSemanticField(obj) : new Set<string>();

  // Detect opposition via explicit oppositions list OR cross-field negation markers ("not hot" vs "hot"/"heat")
  const checkNotInField = (field: Set<string>, word: string): string | null => {
    const def = targetMesh.wordMap[word]?.definition ?? '';
    const m = def.match(/\bnot\s+([a-z]+)/g);
    if (!m) return null;
    for (const pair of m) {
      const negated = pair.replace(/^not\s+/, '');
      if (field.has(negated)) return negated;
    }
    return null;
  };

  const directOpp = oppositions.find(
    (op) =>
      op.sourceAnchor === subj ||
      op.opposedAnchor === obj ||
      op.negatedTarget === obj ||
      op.negatedTarget === subj
  );

  let conflictReason: string | null = null;
  let reverseActionNote: string | null = null;

  // Check if action targets explicitly exclude obj while matching an opposed domain
  const actionMatchesObj = obj
    ? actionTargets.includes(obj) ||
      objField.has(actionVerb ?? '') ||
      enactedPaths.some(
        (p) =>
          p.from === subj &&
          p.to === obj &&
          (!actionVerb || p.nodes.includes(actionVerb)) &&
          p.steeredScore > 0.35
      )
    : false;

  // Dynamically derive polarity conflict strictly from mesh definitions ("not X") & antonym edges
  const findGraphPolarityConflict = (a: string, b: string): string | null => {
    const defA = targetMesh.wordMap[a]?.definition?.toLowerCase() ?? '';
    const defB = targetMesh.wordMap[b]?.definition?.toLowerCase() ?? '';
    const negsA = (defA.match(/\bnot\s+([a-z]+)/g) ?? []).map((p) => p.replace(/^not\s+/, ''));
    const negsB = (defB.match(/\bnot\s+([a-z]+)/g) ?? []).map((p) => p.replace(/^not\s+/, ''));
    const sharedNegA = negsA.find((tok) => objField.has(tok) || (actionVerb && actionField.has(tok) && tok === b));
    if (sharedNegA) return sharedNegA;
    const sharedNegB = negsB.find((tok) => subjField.has(tok) || actionField.has(tok));
    if (sharedNegB) return sharedNegB;
    return null;
  };

  const negatedBySubj = obj ? checkNotInField(objField, subj) : null;
  const negatedByObj = obj ? checkNotInField(subjField, obj) : null;
  const graphCrossNeg = obj ? findGraphPolarityConflict(subj, obj) : null;

  if (directOpp) {
    conflictReason = `${directOpp.word} opposes ${directOpp.negatedTarget}`;
  } else if (negatedBySubj || negatedByObj) {
    const negTok = negatedBySubj ?? negatedByObj!;
    conflictReason = `${subj} and ${obj} lie on opposite sides of ${negTok}`;
  } else if (graphCrossNeg && obj && actionTargets.length > 0 && !actionMatchesObj) {
    conflictReason = `${actionVerb} applies to ${joinNaturalEnglishList(
      actionTargets.filter((t) => t !== subj).slice(0, 2) || actionTargets.slice(0, 2)
    )}, whereas ${obj} opposes ${graphCrossNeg}`;
  } else if (parse.isNegated) {
    conflictReason = `the query explicitly tests negative polarity for ${subj}`;
  }

  // Dynamically discover reciprocal action strictly from outgoing targetMesh edges
  if (conflictReason && obj && subj) {
    const directRecipVerb = targetMesh.edges.find(
      (e) =>
        e.source === obj &&
        e.targetPos === 'verb' &&
        e.target !== actionVerb &&
        targetMesh.edges.some((e2) => e2.source === e.target && e2.target === subj)
    )?.target;

    if (directRecipVerb) {
      reverseActionNote = `Instead, ${obj} links directly to ${directRecipVerb} ${subj}`;
    } else {
      const carrierEdge = targetMesh.edges
        .filter(
          (e) =>
            e.source === obj &&
            e.target !== subj &&
            (e.aspect === 'causal' || e.aspect === 'instrument') &&
            e.targetPos === 'noun'
        )
        .sort((x, y) => y.normalizedWeight - x.normalizedWeight)
        .find((ce) =>
          targetMesh.edges.some(
            (ve) =>
              ve.source === ce.target &&
              ve.targetPos === 'verb' &&
              targetMesh.edges.some((e2) => e2.source === ve.target && e2.target === subj)
          )
        );
      if (carrierEdge) {
        const mediatedVerb = targetMesh.edges.find(
          (ve) =>
            ve.source === carrierEdge.target &&
            ve.targetPos === 'verb' &&
            targetMesh.edges.some((e2) => e2.source === ve.target && e2.target === subj)
        )?.target;
        if (mediatedVerb) {
          reverseActionNote = `Instead, ${obj} engages ${carrierEdge.target} to ${mediatedVerb} ${subj}`;
        }
      }
    }
  }

  const verdict: 'affirmative' | 'negated' =
    conflictReason || (obj && actionVerb && actionTargets.length > 0 && !actionMatchesObj)
      ? 'negated'
      : 'affirmative';

  return {
    isVerificationQuery: true,
    verdict,
    subject: subj,
    actionVerb,
    object: obj,
    actionTargets,
    conflictReason,
    reverseActionNote,
  };
}

/**
 * Post-realization syntactic, morphophonological & anti-circularity audit combining `compromise` parsing
 * with closed Speech grammar rules (S-V agreement, phonotactic a/an, voice, scope, non-circularity).
 */
export function auditRealizedStatement(
  statement: string,
  slots: SpeechRealizationResult['slots'],
  expectedIntent: QuestionIntent
): SpeechRealizationAudit {
  const doc = nlp(statement);
  const sentenceCount = Math.max(1, doc.sentences().length);
  const lower = statement.toLowerCase();
  const hasPassiveSyntax =
    doc.has('#Copula #PastTense by') ||
    /\b(is|are|be)\s+[a-z]+(?:ed|en|driven|seen|made|taken|given|known|bound|held|felt|heard|found|frozen|heated|focused|refracted)\s+by\b/i.test(
      lower
    );
  const detectedVoice: 'active' | 'passive' = hasPassiveSyntax ? 'passive' : 'active';

  const checks: SpeechRealizationAudit['checks'] = [];

  const startsUpper = /^[A-Z"“]/.test(statement.trim());
  const endsPunct = /[.!?]$/.test(statement.trim());
  checks.push({
    ruleWord: 'sentence',
    label: 'Sentence Boundary & Capitalization',
    passed: startsUpper && endsPunct && sentenceCount >= 1,
    detail: `Parsed ${sentenceCount} sentence(s) via compromise.`,
  });

  const pluralCue = /\sand\s/.test(slots.subject) || /^(both|two|many)\b/i.test(slots.subject);
  const mainClause = statement.split(/[,.;]\s*(?:whereas|because|since|while|however)\b/i)[0] ?? statement;
  const subjEsc = slots.subject.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const hasSingularIsConflict =
    pluralCue &&
    (/\b[a-z]+\s+and\s+[a-z]+\s+is\b/i.test(mainClause) ||
      /"[^"]+"\s+and\s+"[^"]+"\s+is\b/i.test(mainClause));
  const hasPluralAreConflict =
    !pluralCue &&
    (new RegExp(`^${subjEsc}\\s+are\\b`, 'i').test(mainClause.trim()) ||
      /^"[a-z]+"\s+are\b/i.test(mainClause.trim()));
  const agreementOk = !hasSingularIsConflict && !hasPluralAreConflict;
  checks.push({
    ruleWord: 'agreement',
    label: 'Subject-Verb Number Agreement',
    passed: agreementOk,
    detail: `Subject="${slots.subject}", Predicate="${slots.verb}"`,
  });

  const articleViolations: string[] = [];
  const cleanForArticles = statement.replace(/"[^"]+"/g, ' ');
  const artRegex = /\b(a|an)\s+([a-zA-Z]+)/gi;
  let artMatch: RegExpExecArray | null;
  while ((artMatch = artRegex.exec(cleanForArticles)) !== null) {
    const used = artMatch[1].toLowerCase();
    const nextTok = artMatch[2];
    const expected = selectIndefiniteArticle(nextTok);
    if (used !== expected) {
      articleViolations.push(`"${used} ${nextTok}" (expected "${expected} ${nextTok}")`);
    }
  }
  checks.push({
    ruleWord: 'article',
    label: 'Phonotactic Article Selection (a / an)',
    passed: articleViolations.length === 0,
    detail:
      articleViolations.length === 0
        ? 'Indefinite determiners match onset phonotactics.'
        : `Mismatch: ${articleViolations.join(', ')}.`,
  });

  const voiceMatches = detectedVoice === slots.voice || slots.polarity === 'privative';
  checks.push({
    ruleWord: 'voice',
    label: `Diathesis & Clause Order (${slots.voice})`,
    passed: voiceMatches,
    detail: `${slots.voice}: ${slots.subject} -> ${slots.verb}${slots.object ? ` -> ${slots.object}` : ''}`,
  });

  let scopeOk = true;
  if (slots.polarity === 'privative') {
    scopeOk = /\bwithout\b/i.test(lower) && /\bcannot\b|\bnot\b/i.test(lower);
  } else if (slots.polarity === 'negated') {
    scopeOk = /\b(not|no|cannot|does not|is not|are not)\b/i.test(lower);
  } else if (slots.connective === 'whereas') {
    scopeOk = /\bwhereas\b/i.test(lower);
  }
  checks.push({
    ruleWord: slots.polarity === 'privative' ? 'privative' : slots.polarity === 'negated' ? 'negation' : 'scope',
    label: 'Operator & Connective Scope',
    passed: scopeOk,
    detail: `Intent="${expectedIntent}", Frame="${slots.connective ?? 'direct'}"`,
  });

  const hasRawGraphTokens = /-->|--\[|SpeechNode:/i.test(statement);
  const directEchoMatch =
    slots.subject &&
    !slots.subject.includes(' and ') &&
    new RegExp(`^${subjEsc}\\s+is\\s+(?:a|an)?\\s*${subjEsc}\\b`, 'i').test(statement.trim());
  const nonCircularOk = !hasRawGraphTokens && !directEchoMatch;
  checks.push({
    ruleWord: 'noncircular',
    label: 'Non-Circular Explication & Clean Surface Prose',
    passed: nonCircularOk,
    detail: nonCircularOk
      ? 'Surface statement unpacks distinct differentia without circular echo or raw graph telemetry.'
      : 'Detected raw graph tokens or circular subject-predicate echo.',
  });

  return {
    passed: checks.every((c) => c.passed),
    checks,
    compromiseSentenceCount: sentenceCount,
    compromiseDetectedVoice: detectedVoice,
  };
}

/**
 * Propagates System activations, Behaviors signatures, target-mesh aspect evidence, DAMP relativity,
 * and Live Awareness realizations across the closed Speech Mesh via `e^(alpha A_speech)`.
 */
function propagateSpeechMeshActivation(params: {
  parse: QuestionParseResult;
  speechModel: RelationalMeshModel;
  systemBehaviorPathings: SystemBehaviorPathing[];
  behaviorsFacilitation: BehaviorFacilitationResult;
  enactedPaths: EnactedPath[];
  ablationImpacts: Array<{ source: string; missing: string; aspect: AspectType }>;
  oppositions: Array<{ word: string; negatedTarget: string; sourceAnchor?: string; opposedAnchor?: string }>;
  sharedHubs: Array<{ word: string; pos: PartOfSpeech; combinedWeight: number }>;
  dampProfile?: DampProfileResult;
  liveAwareness?: LiveAwarenessCognitionContext | null;
  clauseFrameHint?: string;
  slotsHint?: Partial<SpeechRealizationResult['slots']>;
  traversedRealizedEdgesCount?: number;
}): {
  rawActs: number[];
  maxAct: number;
  actMap: Record<string, number>;
  wordIdx: Record<string, number>;
} {
  const {
    parse,
    speechModel,
    systemBehaviorPathings,
    behaviorsFacilitation,
    enactedPaths,
    ablationImpacts,
    oppositions,
    sharedHubs,
    dampProfile,
    liveAwareness,
    clauseFrameHint,
    slotsHint,
    traversedRealizedEdgesCount = 0,
  } = params;

  const wordIdx: Record<string, number> = {};
  speechModel.words.forEach((w, idx) => {
    wordIdx[w.word] = idx;
  });

  const seeds: Record<string, number> = {};
  const addSeed = (word: string, amt: number) => {
    if (wordIdx[word] === undefined || amt <= 0) return;
    seeds[word] = Math.min(2.8, (seeds[word] ?? 0) + amt);
  };

  // Baseline response-standard & non-circular realization seeds
  addSeed('speech', 0.44);
  addSeed('statement', 0.42);
  addSeed('response', 0.62);
  addSeed('answer', 0.56);
  addSeed('syntax', 0.44);
  addSeed('agreement', 0.5);
  addSeed('realize', 0.42);
  addSeed('audit', 0.46);
  addSeed('noncircular', 0.72);
  addSeed('rephrase', 0.6);
  addSeed('relevant', 0.62);
  addSeed('coherent', 0.6);
  addSeed('reasoning', 0.58);

  // 1. Seed from System activations & direct System->Speech intent associations in Speech Lexicon
  for (const trig of parse.directSystemTriggers) {
    if (wordIdx[trig.word] !== undefined) addSeed(trig.word, trig.strength * 0.6);
  }
  for (const meta of SPEECH_LEXICON) {
    if (meta.systemTriggerIntents.includes(parse.intent)) {
      addSeed(meta.word, 0.25);
    }
  }

  // 2. Seed from System->Behaviors pathings & activated Behaviors nodes
  for (const pathing of systemBehaviorPathings) {
    addSeed('system', 0.42);
    addSeed('behavior', 0.42);
    addSeed('signature', 0.46);
    if (wordIdx[pathing.targetBehaviorWord] !== undefined) {
      addSeed(pathing.targetBehaviorWord, 0.72 * Math.max(0.4, pathing.pathWeight));
    }
    pathing.speechRuleChain.forEach((ruleWord, idx) => {
      addSeed(ruleWord, Math.max(0.25, 0.55 - idx * 0.05));
    });
  }

  for (const beh of behaviorsFacilitation.activatedBehaviors.slice(0, 5)) {
    if (wordIdx[beh.word] !== undefined) {
      addSeed(beh.word, 0.55 * beh.activation);
    }
  }

  for (const sig of behaviorsFacilitation.storedSignaturesApplied.slice(0, 2)) {
    if (wordIdx[sig.behaviorWord] !== undefined) addSeed(sig.behaviorWord, 0.72);
    for (const meta of SPEECH_LEXICON) {
      if (meta.linkedBehaviorSignatures.includes(sig.id)) {
        addSeed(meta.word, 0.42);
      }
    }
  }

  // 3. Seed from Target-Mesh Structural Evidence & Aspect Weights
  ASPECT_ORDER.forEach((asp) => {
    const w = parse.aspectWeights[asp] ?? 0;
    if (w > 0.14) {
      (ASPECT_TO_SPEECH_SEED[asp] ?? []).forEach((sw, idx) => {
        addSeed(sw, w * (0.75 - idx * 0.1));
      });
    }
  });

  const dominantPair = behaviorsFacilitation.aspectContext.dominantPairs[0];
  if (dominantPair) {
    (ASPECT_TO_SPEECH_SEED[dominantPair.fromAspect] ?? []).forEach((sw, idx) =>
      addSeed(sw, dominantPair.strength * (0.58 - idx * 0.09))
    );
    (ASPECT_TO_SPEECH_SEED[dominantPair.toAspect] ?? []).forEach((sw, idx) =>
      addSeed(sw, dominantPair.strength * (0.48 - idx * 0.09))
    );
  }

  if (ablationImpacts.length > 0) {
    addSeed('privative', 1.15);
    addSeed('without', 1.05);
    addSeed('ablation', 0.95);
    addSeed('can', 0.75);
    addSeed('condition', 0.85);
    addSeed('premise', 0.65);
    addSeed('because', 0.68);
  }

  if (parse.intent === 'verification') {
    addSeed('claim', 0.85);
    addSeed('verify', 0.82);
    addSeed('evidence', 0.78);
    addSeed('conclusion', 0.68);
    addSeed('since', 0.72);
    addSeed('however', 0.56);
  }

  if (oppositions.length > 0 && (parse.isNegated || parse.intent === 'verification' || parse.hasComparison)) {
    addSeed('negation', 0.92);
    addSeed('not', 0.9);
    addSeed('invert', 0.65);
    addSeed('verify', 0.55);
    addSeed('distinction', 0.62);
  }

  if (parse.hasComparison || parse.intent === 'contrast') {
    addSeed('contrastive', 0.85);
    addSeed('distinction', 0.88);
    addSeed('whereas', 0.8);
    addSeed('while', 0.72);
    addSeed('pair', 0.65);
  }

  if (parse.intent === 'essence') {
    addSeed('explain', 0.85);
    addSeed('rephrase', 0.82);
    addSeed('noncircular', 0.86);
    addSeed('concise', 0.58);
  }

  if (parse.clauseStructure.isPassive) {
    addSeed('passive', 0.95);
    addSeed('participle', 0.7);
    addSeed('by', 0.7);
  } else {
    addSeed('active', 0.34);
  }

  const bestPath = enactedPaths[0];
  if (bestPath && bestPath.nodes.length <= 2 && bestPath.aspects[0] === 'genus') {
    addSeed('taxonomic', 0.52);
    addSeed('explain', 0.64);
  }
  if (bestPath && bestPath.nodes.length >= 3) {
    addSeed('mediator', 0.64);
    addSeed('mechanism', 0.78);
    addSeed('warrant', 0.7);
    addSeed('through', 0.62);
    addSeed('since', 0.55);
  }
  if (sharedHubs.length >= 2 && parse.anchoredDefinitionalWords.length >= 2) {
    addSeed('convergence', 0.52);
    addSeed('summarize', 0.56);
    addSeed('and', 0.45);
  }

  // 4. Seed from DAMP connective modulation
  const dampSpeechActive = Boolean(
    dampProfile?.relevance.isRelevant &&
      (dampProfile.relevance.appliedToOutputs.includes('speech') ||
        dampProfile.relevance.appliedToOutputs.includes('statement'))
  );
  if (dampSpeechActive && dampProfile) {
    const relBoost = Math.max(0.55, dampProfile.relevance.relevanceScore);
    addSeed('connective', 0.75 * relBoost);
    addSeed(dampProfile.relevance.recommendedConnective, 0.88 * relBoost);
    addSeed('bind', 0.6 * relBoost);
    addSeed('bridge', 0.6 * relBoost);
    addSeed('context', 0.65 * relBoost);
    if (dampProfile.contextContinuance.referencesResolved.length > 0) {
      addSeed('resolve', 0.68);
      addSeed('elaborate', 0.52);
    }
  }

  // 5. Seed from Live Awareness realizations, Self-DAMP aspect shifts, Self-Actualization & latest learned
  if (liveAwareness) {
    const modGain = Math.max(0, liveAwareness.selfDampModel.modulationGain);
    addSeed(liveAwareness.autonomousSpeechWord, 0.72 + modGain * 0.95);
    addSeed('context', 0.55 + modGain * 0.45);
    if (traversedRealizedEdgesCount > 0 || liveAwareness.formedConnections.length > 0) {
      addSeed('elaborate', 0.62 + modGain * 0.55);
      addSeed('warrant', 0.54);
    }
    if (wordIdx[liveAwareness.autonomousBehWord] !== undefined) {
      addSeed(liveAwareness.autonomousBehWord, 0.55 + modGain * 0.75);
    }
    if (liveAwareness.latestSelfAnalysis?.recommendedNextBehavior) {
      const nextB = liveAwareness.latestSelfAnalysis.recommendedNextBehavior;
      if (wordIdx[nextB] !== undefined) addSeed(nextB, 0.62 + modGain * 0.65);
    }
    if (liveAwareness.selfActualization) {
      const sa = liveAwareness.selfActualization;
      if (wordIdx[sa.behaviorBoostWord] !== undefined) {
        addSeed(sa.behaviorBoostWord, 0.65 * sa.accelerationMultiplier);
      }
      if (sa.appliedAccelerations?.aspectBoosts) {
        ASPECT_ORDER.forEach((asp) => {
          const boost = sa.appliedAccelerations?.aspectBoosts?.[asp] ?? 0;
          if (boost > 0.04) {
            (ASPECT_TO_SPEECH_SEED[asp] ?? []).forEach((sw, idx) =>
              addSeed(sw, boost * (0.9 - idx * 0.12))
            );
          }
        });
      }
    }
    if (liveAwareness.lexicalAspectBias) {
      ASPECT_ORDER.forEach((asp) => {
        const bVal = liveAwareness.lexicalAspectBias?.[asp] ?? 0;
        if (bVal > 0.14) {
          (ASPECT_TO_SPEECH_SEED[asp] ?? []).forEach((sw, idx) =>
            addSeed(sw, bVal * (0.55 - idx * 0.08))
          );
        }
      });
    }
    if (liveAwareness.latestLearned) {
      const lrn = liveAwareness.latestLearned;
      if (wordIdx[lrn.recommendedBehaviorWord] !== undefined) {
        addSeed(lrn.recommendedBehaviorWord, 0.58 * lrn.confidence);
      }
      (ASPECT_TO_SPEECH_SEED[lrn.dominantAspect] ?? []).forEach((sw, idx) =>
        addSeed(sw, 0.42 * lrn.confidence * (1 - idx * 0.12))
      );
      (PRIMITIVE_TO_SPEECH_SEED[lrn.primitiveId] ?? []).forEach((sw, idx) =>
        addSeed(sw, 0.44 * lrn.confidence * (1 - idx * 0.12))
      );
    }
    ASPECT_ORDER.forEach((asp) => {
      const tVal = liveAwareness.transformedAspectVector[asp] ?? 0;
      if (tVal > 0.18) {
        (ASPECT_TO_SPEECH_SEED[asp] ?? []).forEach((sw, idx) =>
          addSeed(sw, tVal * (0.4 + modGain * 0.45) * (1 - idx * 0.12))
        );
      }
    });
    for (const conn of liveAwareness.formedConnections.slice(-8)) {
      if (conn.sourceMesh === 'speech') addSeed(conn.sourceWord, 0.72 * conn.resonanceScore);
      if (conn.targetMesh === 'speech') addSeed(conn.targetWord, 0.72 * conn.resonanceScore);
      (PRIMITIVE_TO_SPEECH_SEED[conn.primitiveId] ?? []).forEach((sw, idx) =>
        addSeed(sw, 0.36 * conn.resonanceScore * (1 - idx * 0.12))
      );
    }
  }

  if (clauseFrameHint && wordIdx[clauseFrameHint] !== undefined) {
    addSeed(clauseFrameHint, 0.45);
  }
  if (slotsHint?.connective && wordIdx[slotsHint.connective] !== undefined) {
    addSeed(slotsHint.connective, 0.45);
  }
  if (slotsHint?.voice && wordIdx[slotsHint.voice] !== undefined) {
    addSeed(slotsHint.voice, 0.45);
  }

  // Propagate via e^(alpha A_speech)
  const rawActs = new Array(speechModel.words.length).fill(0);
  Object.entries(seeds).forEach(([seedWord, strength]) => {
    const sIdx = wordIdx[seedWord];
    if (sIdx === undefined) return;
    rawActs[sIdx] += strength;
    const row = speechModel.exponentialMatrix[sIdx];
    if (!row) return;
    for (let j = 0; j < speechModel.words.length; j++) {
      rawActs[j] += strength * (row[j] ?? 0) * 0.82;
    }
  });

  const maxAct = Math.max(0.001, ...rawActs);
  const actMap: Record<string, number> = {};
  speechModel.words.forEach((w, idx) => {
    actMap[w.word] = rawActs[idx] / maxAct;
  });

  return { rawActs, maxAct, actMap, wordIdx };
}

export function activateSpeechRulesForEnactment(params: {
  parse: QuestionParseResult;
  speechModel: RelationalMeshModel;
  systemBehaviorPathings: SystemBehaviorPathing[];
  behaviorsFacilitation: BehaviorFacilitationResult;
  clauseFrame: string;
  slots: SpeechRealizationResult['slots'];
  dampProfile?: DampProfileResult;
  liveAwareness?: LiveAwarenessCognitionContext | null;
}): {
  firedRules: SpeechFiredRule[];
  interconnectedRulePaths: SpeechRealizationResult['interconnectedRulePaths'];
  highlightedSpeechWords: string[];
} {
  const {
    parse,
    speechModel,
    systemBehaviorPathings,
    behaviorsFacilitation,
    clauseFrame,
    slots,
    dampProfile,
    liveAwareness,
  } = params;

  const { rawActs, maxAct, wordIdx } = propagateSpeechMeshActivation({
    parse,
    speechModel,
    systemBehaviorPathings,
    behaviorsFacilitation,
    enactedPaths: [],
    ablationImpacts:
      slots.polarity === 'privative'
        ? [{ source: slots.subject, missing: slots.constraint ?? '', aspect: 'instrument' }]
        : [],
    oppositions: [],
    sharedHubs: [],
    dampProfile,
    liveAwareness,
    clauseFrameHint: clauseFrame,
    slotsHint: slots,
  });

  const describeRuleFromMesh = (word: string): string => {
    const meta = SPEECH_META_MAP[word];
    const edges = speechModel.edges
      .filter((e) => e.source === word)
      .sort((a, b) => b.normalizedWeight - a.normalizedWeight)
      .slice(0, 3)
      .map((e) => `${e.aspect}->${e.target}`);
    const slotBinding = `${slots.subject} | ${slots.verb}${slots.object ? ` | ${slots.object}` : ''}`;
    const edgeStr = edges.length > 0 ? ` [${edges.join(', ')}]` : '';
    return `${meta?.role ?? speechModel.wordMap[word]?.definition ?? word}: ${meta?.outputRule ?? word}${edgeStr} (${slotBinding})`;
  };

  const firedRules: SpeechFiredRule[] = speechModel.words
    .map((w, idx) => {
      const meta = SPEECH_META_MAP[w.word];
      return {
        word: w.word,
        category: meta?.category ?? 'syntax_rule',
        activation: Number((rawActs[idx] / maxAct).toFixed(3)),
        outputRule: meta?.outputRule ?? w.definition,
        effectApplied: describeRuleFromMesh(w.word),
      };
    })
    .filter((r) => r.activation >= 0.25)
    .sort((a, b) => b.activation - a.activation)
    .slice(0, 12);

  const ruleOrigins = Array.from(
    new Set([
      ...systemBehaviorPathings.map((p) =>
        wordIdx[p.targetBehaviorWord] !== undefined ? p.targetBehaviorWord : 'signature'
      ),
      'system',
      clauseFrame,
    ])
  ).filter((w) => wordIdx[w] !== undefined);

  const ruleTargets = Array.from(
    new Set(['agreement', slots.connective ?? 'because', 'statement', 'response', 'audit'].filter((w) => wordIdx[w] !== undefined))
  );

  const findSpeechChain = (from: string, to: string): { nodes: string[]; weight: number } | null => {
    if (from === to) return null;
    const dist: Record<string, number> = { [from]: 0 };
    const prev: Record<string, { node: string; w: number } | null> = { [from]: null };
    const visited = new Set<string>();
    const queue: string[] = [from];

    while (queue.length > 0) {
      queue.sort((a, b) => (dist[a] ?? Infinity) - (dist[b] ?? Infinity));
      const curr = queue.shift()!;
      if (curr === to) break;
      if (visited.has(curr)) continue;
      visited.add(curr);

      const outs = speechModel.edges.filter((e) => e.source === curr);
      for (const edge of outs) {
        const actBias = 0.7 + (rawActs[wordIdx[edge.target] ?? 0] / maxAct) * 1.4;
        const cost = 1 / Math.max(0.05, edge.normalizedWeight * actBias);
        const nextDist = (dist[curr] ?? Infinity) + cost;
        if (nextDist < (dist[edge.target] ?? Infinity)) {
          dist[edge.target] = nextDist;
          prev[edge.target] = { node: curr, w: edge.normalizedWeight };
          queue.push(edge.target);
        }
      }
    }

    if (dist[to] === undefined || !prev[to]) return null;
    const nodes: string[] = [];
    let weight = 1;
    let cursor: string | null = to;
    while (cursor) {
      nodes.unshift(cursor);
      const p: { node: string; w: number } | null | undefined = prev[cursor];
      if (p) {
        weight *= p.w;
        cursor = p.node;
      } else {
        cursor = null;
      }
    }
    if (nodes.length < 2) return null;
    return { nodes, weight: Number(weight.toFixed(4)) };
  };

  const interconnectedRulePaths: SpeechRealizationResult['interconnectedRulePaths'] = [];
  const seenPath = new Set<string>();
  for (const origin of ruleOrigins.slice(0, 3)) {
    for (const target of ruleTargets.slice(0, 3)) {
      const chain = findSpeechChain(origin, target);
      if (chain) {
        const key = chain.nodes.join('->');
        if (!seenPath.has(key)) {
          seenPath.add(key);
          interconnectedRulePaths.push({
            from: origin,
            to: target,
            nodes: chain.nodes,
            weight: chain.weight,
          });
        }
      }
    }
  }
  interconnectedRulePaths.sort((a, b) => b.weight - a.weight || a.nodes.length - b.nodes.length);

  const highlightedSpeechWords = Array.from(
    new Set([
      ...firedRules.slice(0, 10).map((r) => r.word),
      ...interconnectedRulePaths.slice(0, 3).flatMap((p) => p.nodes),
    ])
  );

  return {
    firedRules,
    interconnectedRulePaths: interconnectedRulePaths.slice(0, 6),
    highlightedSpeechWords,
  };
}

/**
 * Generates surface realization directly from live Speech Mesh propagation (`e^(alpha A_speech)`)
 * and Target Mesh edge/definition traversal — non-circular, structured around direct Claim + Warrant + Boundary/Context.
 */
export function realizeStatementWithSpeechRules(params: {
  parse: QuestionParseResult;
  targetMesh: RelationalMeshModel;
  speechModel: RelationalMeshModel;
  anchors: string[];
  ablatedSet: Set<string>;
  ablationImpacts: Array<{ source: string; missing: string; aspect: AspectType }>;
  enactedPaths: EnactedPath[];
  sharedHubs: Array<{ word: string; pos: PartOfSpeech; combinedWeight: number }>;
  returnCycle: string[];
  oppositions: Array<{
    word: string;
    negatedTarget: string;
    context: string;
    sourceAnchor?: string;
    opposedAnchor?: string;
  }>;
  systemBehaviorPathings: SystemBehaviorPathing[];
  behaviorsFacilitation: BehaviorFacilitationResult;
  dampProfile?: DampProfileResult;
  liveAwareness?: LiveAwarenessCognitionContext | null;
  traversedRealizedEdges?: AwarenessEnactmentImpact['traversedRealizedEdges'];
  predicateSignature?: ContextualPredicateSignature | null;
}): SpeechRealizationResult {
  const {
    parse,
    targetMesh,
    speechModel,
    anchors,
    ablatedSet,
    ablationImpacts,
    enactedPaths,
    sharedHubs,
    returnCycle,
    oppositions,
    systemBehaviorPathings,
    behaviorsFacilitation,
    dampProfile,
    liveAwareness,
    traversedRealizedEdges = [],
    predicateSignature = null,
  } = params;

  const bestPath = enactedPaths[0];
  const secondPath = enactedPaths.find((p) => p !== bestPath && p.from !== bestPath?.from);
  const topHubs = sharedHubs
    .map((h) => h.word)
    .filter((w) => !GENERIC_GENUS_STOPWORDS.has(w))
    .slice(0, 3);

  const a0 = anchors[0] ?? bestPath?.from ?? targetMesh.words[0]?.word ?? 'thing';
  const a1 = anchors.find((w) => w !== a0 && targetMesh.wordMap[w]?.pos !== 'verb') ?? bestPath?.to ?? topHubs[0];
  const imp = ablatedSet.size > 0 ? ablationImpacts[0] : undefined;
  const directOpp =
    oppositions.find((op) => anchors.includes(op.negatedTarget) || (op.sourceAnchor && op.opposedAnchor)) ??
    oppositions[0];

  const polarEval = !imp
    ? evaluatePolarVerificationClaim({
        parse,
        targetMesh,
        anchors,
        enactedPaths,
        oppositions,
        predicateSignature,
      })
    : null;

  // Step 1: Propagate Speech Mesh BEFORE surface word selection so live mesh states & new connections decide frame/connectives
  const { actMap } = propagateSpeechMeshActivation({
    parse,
    speechModel,
    systemBehaviorPathings,
    behaviorsFacilitation,
    enactedPaths,
    ablationImpacts,
    oppositions,
    sharedHubs,
    dampProfile,
    liveAwareness,
    traversedRealizedEdgesCount: traversedRealizedEdges.length,
  });

  // Step 2: Select winning Clause Frame directly from propagated Speech Mesh activations
  const feasibleFrames: string[] = ['causal', 'instrumental', 'taxonomic'];
  if (imp) feasibleFrames.push('privative');
  if (directOpp || polarEval) feasibleFrames.push('negation', 'answer');
  if (a1 && a1 !== a0) feasibleFrames.push('contrastive', 'distinction', 'convergence');
  else if (topHubs.length > 0) feasibleFrames.push('convergence');
  if (bestPath || a1) feasibleFrames.push(parse.clauseStructure.isPassive ? 'passive' : 'active');
  if (parse.intent === 'essence') feasibleFrames.push('response');

  let clauseFrame =
    [...feasibleFrames].sort((x, y) => (actMap[y] ?? 0) - (actMap[x] ?? 0))[0] ?? 'taxonomic';

  // Ensure polar verification & privative ablation prioritize their structurally required frames
  if (imp && (actMap['privative'] ?? 0) >= 0.45) {
    clauseFrame = 'privative';
  } else if (polarEval && polarEval.verdict === 'negated') {
    clauseFrame = 'negation';
  } else if (polarEval && polarEval.verdict === 'affirmative' && clauseFrame === 'negation') {
    clauseFrame = bestPath && bestPath.nodes.length >= 2 ? 'causal' : 'answer';
  } else if ((parse.hasComparison || parse.intent === 'contrast') && a1 && a1 !== a0) {
    clauseFrame = (actMap['distinction'] ?? 0) >= (actMap['contrastive'] ?? 0) ? 'distinction' : 'contrastive';
  }

  const voice: 'active' | 'passive' =
    clauseFrame === 'passive' || parse.clauseStructure.isPassive ? 'passive' : 'active';

  // Step 3: Select winning Discourse Connective by traversing outgoing edges from clauseFrame in speechModel
  const frameOutConnectives = speechModel.edges
    .filter(
      (e) =>
        (e.source === clauseFrame ||
          (liveAwareness?.autonomousSpeechWord && e.source === liveAwareness.autonomousSpeechWord)) &&
        SPEECH_META_MAP[e.target]?.category === 'discourse_connective'
    )
    .map((e) => ({
      word: e.target,
      score: e.normalizedWeight * (0.45 + (actMap[e.target] ?? 0)),
    }));

  const allowedConnectives = new Set(
    ['because', 'since', 'through', 'whereas', 'while', 'however', 'therefore', 'so', 'by', 'with', 'and', 'as', 'in'].filter(
      (c) => {
        if ((c === 'whereas' || c === 'while') && !a1 && !directOpp && !polarEval) return false;
        return true;
      }
    )
  );
  if (clauseFrame === 'privative') allowedConnectives.add('without');

  const topFrameConn = frameOutConnectives
    .filter((c) => allowedConnectives.has(c.word))
    .sort((a, b) => b.score - a.score)[0]?.word;

  const topActiveConn = [...allowedConnectives].sort(
    (a, b) => (actMap[b] ?? 0) - (actMap[a] ?? 0)
  )[0];

  let connectiveSlot: string =
    clauseFrame === 'privative'
      ? 'without'
      : clauseFrame === 'contrastive' || clauseFrame === 'distinction'
      ? (actMap['while'] ?? 0) > (actMap['whereas'] ?? 0) + 0.12 && parse.intent !== 'contrast'
        ? 'while'
        : 'whereas'
      : dampProfile?.relevance.isRelevant &&
        dampProfile.relevance.appliedToOutputs.includes('speech') &&
        allowedConnectives.has(dampProfile.relevance.recommendedConnective)
      ? dampProfile.relevance.recommendedConnective
      : topFrameConn ?? topActiveConn ?? 'since';

  if (clauseFrame === 'passive' && connectiveSlot !== 'by' && connectiveSlot !== 'through') {
    connectiveSlot = 'by';
  }

  // Step 4: Extract lexical verbs dynamically from targetMesh & traversedRealizedEdges
  const pickMeshVerb = (word: string, exclude: string[] = []): string => {
    const exSet = new Set(exclude);
    const realizedVerb = traversedRealizedEdges.find(
      (tr) =>
        (tr.source === word || tr.target === word) &&
        targetMesh.wordMap[tr.target]?.pos === 'verb' &&
        !exSet.has(tr.target)
    )?.target;
    if (realizedVerb) return realizedVerb;

    const scoredVerbs = targetMesh.edges
      .filter((e) => e.source === word && e.targetPos === 'verb' && !exSet.has(e.target))
      .map((e) => ({
        word: e.target,
        score:
          e.normalizedWeight *
          (0.6 +
            (parse.aspectWeights[e.aspect] ?? 0.2) +
            (liveAwareness?.transformedAspectVector[e.aspect] ?? 0) * 0.6 +
            (anchors.includes(e.target) ? 0.35 : 0)),
      }))
      .sort((a, b) => b.score - a.score);
    if (scoredVerbs[0]) return scoredVerbs[0].word;

    const pathVerb = bestPath?.nodes.find(
      (n) => n !== word && !exSet.has(n) && targetMesh.wordMap[n]?.pos === 'verb'
    );
    if (pathVerb) return pathVerb;

    const anchorVerb = anchors.find(
      (w) => w !== word && !exSet.has(w) && targetMesh.wordMap[w]?.pos === 'verb'
    );
    if (anchorVerb) return anchorVerb;
    const fallbackVerb = targetMesh.words
      .filter((w) => w.pos === 'verb' && !exSet.has(w.word) && w.word !== 'be' && w.word !== 'have')
      .sort(
        (x, y) =>
          (targetMesh.signatures[y.word]?.stationaryCentrality ?? 0) -
          (targetMesh.signatures[x.word]?.stationaryCentrality ?? 0)
      )[0]?.word;
    return fallbackVerb ?? word;
  };

  const polarity: 'affirmative' | 'negated' | 'privative' =
    clauseFrame === 'privative' && imp
      ? 'privative'
      : (clauseFrame === 'negation' && (directOpp || polarEval?.verdict === 'negated'))
      ? 'negated'
      : 'affirmative';

  let subjectSlot = a0;
  let verbSlot = 'is';
  let mediatorSlot: string | null =
    bestPath && bestPath.nodes.length >= 3 ? bestPath.nodes[1] : null;
  let objectSlot: string | null = bestPath?.to ?? a1 ?? null;
  const constraintSlot: string | null = imp?.missing ?? null;

  const isElaborative =
    (actMap['elaborate'] ?? 0) >= (actMap['concise'] ?? 0) ||
    traversedRealizedEdges.length > 0 ||
    (liveAwareness?.formedConnections.length ?? 0) > 0;

  const sentences: string[] = [];

  if (polarity === 'privative' && imp) {
    const processVerb = pickMeshVerb(imp.source, [imp.missing, 'be', 'have']);
    const art = selectIndefiniteArticle(imp.aspect);
    const missingGloss = renderNonCircularGloss(targetMesh, imp.missing, [imp.source], false);
    const sourceGloss = renderNonCircularGloss(targetMesh, imp.source, [imp.missing], false);
    subjectSlot = imp.source;
    verbSlot = `cannot ${processVerb}`;
    mediatorSlot = imp.missing;
    objectSlot = processVerb;
    connectiveSlot = 'without';
    const warrantConn = (actMap['since'] ?? 0) > (actMap['because'] ?? 0) ? 'since' : 'because';
    sentences.push(
      normalizeSentence(
        `Without ${imp.missing}, ${imp.source} cannot ${processVerb}, ${warrantConn} ${imp.missing} serves as ${art} ${imp.aspect} enabler inside ${imp.source}`
      )
    );
    sentences.push(
      normalizeSentence(
        `Specifically, ${imp.source} is ${sourceGloss} and relies on ${imp.missing}, which is ${missingGloss}`
      )
    );
  } else if (polarEval) {
    const {
      verdict,
      subject,
      actionVerb,
      object,
      actionTargets,
      conflictReason,
      reverseActionNote,
      mediatedPlainStatement,
      mediatorWord,
    } = polarEval;
    const actV = actionVerb ?? pickMeshVerb(subject, [object ?? '', 'be']);
    const actConj = conjugateThirdPersonSingular(actV, false);
    const reasonConn = connectiveSlot === 'because' || connectiveSlot === 'since' ? connectiveSlot : 'since';
    const subjGloss = renderNonCircularGloss(targetMesh, subject, object ? [object] : [], false);
    const objGloss = object ? renderNonCircularGloss(targetMesh, object, [subject], false) : null;

    if (mediatorWord) mediatorSlot = mediatorWord;

    if (mediatedPlainStatement) {
      subjectSlot = subject;
      verbSlot = verdict === 'negated' ? `cannot ${actV}` : `can ${actV}`;
      objectSlot = object;
      connectiveSlot = 'because';
      sentences.push(normalizeSentence(mediatedPlainStatement));
    } else if (verdict === 'negated') {
      subjectSlot = subject;
      verbSlot = `cannot ${actV}`;
      objectSlot = object;
      connectiveSlot = reasonConn;
      const objPhrase = object ? ` ${object}` : '';
      const filteredTargets = actionTargets.filter((t) => t !== subject).slice(0, 2);
      const targetStr =
        filteredTargets.length > 0
          ? joinNaturalEnglishList(filteredTargets)
          : actionTargets.length > 0
          ? joinNaturalEnglishList(actionTargets.slice(0, 2))
          : topHubs[0] ?? a0;
      sentences.push(
        normalizeSentence(
          `No, ${subject} cannot ${actV}${objPhrase}, ${reasonConn} ${subject} is ${subjGloss} and ${actConj} ${targetStr}${
            object && objGloss ? `, whereas ${object} is ${objGloss}` : ''
          }`
        )
      );
      if (reverseActionNote) {
        sentences.push(normalizeSentence(reverseActionNote));
      } else if (conflictReason && isElaborative) {
        sentences.push(normalizeSentence(`However, ${conflictReason}`));
      }
    } else {
      subjectSlot = subject;
      verbSlot = `can ${actV}`;
      objectSlot = object;
      connectiveSlot = reasonConn;
      const objPhrase = object ? ` ${object}` : '';
      const mechClause =
        bestPath && bestPath.nodes.length >= 2
          ? renderNaturalMechanism(targetMesh, bestPath)
          : `${subject} is ${subjGloss}`;
      sentences.push(
        normalizeSentence(`Yes, ${subject} can ${actV}${objPhrase}, ${reasonConn} ${mechClause}`)
      );
      if (object && objGloss && isElaborative) {
        sentences.push(normalizeSentence(`In this relation, ${object} is ${objGloss}`));
      }
    }
  } else if (
    !imp &&
    predicateSignature &&
    (predicateSignature.queryMode === 'mechanism' ||
      predicateSignature.queryMode === 'nominalized_predicate') &&
    predicateSignature.verdict !== 'indeterminate' &&
    predicateSignature.subject.word
  ) {
    subjectSlot = predicateSignature.subject.word;
    verbSlot = conjugateThirdPersonSingular(predicateSignature.predicate.word, false);
    mediatorSlot =
      predicateSignature.mediators.find((m) => m.role === 'medium')?.word ?? mediatorSlot;
    objectSlot = predicateSignature.object.word;
    connectiveSlot = mediatorSlot ? 'through' : 'because';
    sentences.push(normalizeSentence(predicateSignature.plainEnglishVerdict));
  } else if (polarity === 'negated' && directOpp) {
    const srcTerm = directOpp.sourceAnchor ?? a0;
    const oppTerm = directOpp.opposedAnchor ?? directOpp.negatedTarget;
    const activeVerb = pickMeshVerb(srcTerm, [oppTerm, 'be']);
    subjectSlot = srcTerm;
    verbSlot = 'does not';
    objectSlot = oppTerm;
    const conn = connectiveSlot === 'whereas' ? 'since' : connectiveSlot;
    connectiveSlot = conn;
    const oppGloss = renderNonCircularGloss(targetMesh, directOpp.word, [srcTerm, oppTerm], false);
    sentences.push(
      normalizeSentence(
        `${srcTerm} does not ${activeVerb} ${oppTerm}, ${conn} ${directOpp.word} (${oppGloss}) opposes ${directOpp.negatedTarget}`
      )
    );
  } else if ((clauseFrame === 'contrastive' || clauseFrame === 'distinction') && a1 && a1 !== a0) {
    subjectSlot = `${a0} and ${a1}`;
    verbSlot = 'share';
    objectSlot = topHubs[0] ?? bestPath?.to ?? a1;
    // Keep 'whereas' when connectiveSlot === 'whereas' to preserve scope audit compatibility
    const diffConn = connectiveSlot === 'while' ? 'while' : 'whereas';
    connectiveSlot = diffConn;
    const hubText =
      topHubs.length > 0
        ? joinNaturalEnglishList(topHubs)
        : bestPath
        ? renderNaturalMechanism(targetMesh, bestPath)
        : 'connected structural roles';
    const gloss0 = renderNonCircularGloss(targetMesh, a0, [a1], true);
    const gloss1 = renderNonCircularGloss(targetMesh, a1, [a0], true);
    sentences.push(
      normalizeSentence(
        `${a0} and ${a1} converge around ${hubText}, ${diffConn} ${a0} is ${gloss0} and ${a1} is ${gloss1}`
      )
    );
    if (directOpp) {
      sentences.push(
        normalizeSentence(
          `On polarity boundaries, ${directOpp.word} contrasts directly with ${directOpp.negatedTarget}`
        )
      );
    }
  } else if (clauseFrame === 'convergence' && (a1 || topHubs.length > 0)) {
    const pairTerms = a1 && a1 !== a0 ? [a0, a1] : [a0, topHubs[0] ?? a0];
    subjectSlot = pairTerms[0] !== pairTerms[1] ? `${pairTerms[0]} and ${pairTerms[1]}` : pairTerms[0];
    verbSlot = pairTerms[0] !== pairTerms[1] ? 'converge' : 'converges';
    objectSlot = topHubs[0] ?? bestPath?.to ?? pairTerms[1];
    const hubList = topHubs.length > 0 ? joinNaturalEnglishList(topHubs) : objectSlot;
    const tailConn = connectiveSlot === 'whereas' ? 'since' : connectiveSlot;
    connectiveSlot = tailConn;
    if (pairTerms[0] !== pairTerms[1]) {
      sentences.push(
        normalizeSentence(
          `${pairTerms[0]} and ${pairTerms[1]} converge on ${hubList}, ${tailConn} ${pairTerms[0]} is ${renderNonCircularGloss(
            targetMesh,
            pairTerms[0],
            [pairTerms[1]],
            false
          )} and ${pairTerms[1]} is ${renderNonCircularGloss(targetMesh, pairTerms[1], [pairTerms[0]], false)}`
        )
      );
    } else {
      sentences.push(
        normalizeSentence(
          `${pairTerms[0]} is ${renderNonCircularGloss(targetMesh, pairTerms[0], [], true)}, connecting closely with ${hubList}`
        )
      );
    }
  } else if (voice === 'passive' && (bestPath || a1)) {
    const passiveObj = bestPath?.to ?? a1 ?? a0;
    const passiveAgent = bestPath?.from ?? a0;
    const passiveVerb = pickMeshVerb(passiveAgent, [passiveObj, 'be']);
    const pp = buildPassiveParticiple(passiveVerb);
    subjectSlot = passiveObj;
    verbSlot = `is ${pp}`;
    objectSlot = passiveAgent;
    connectiveSlot = 'by';
    const agentGloss = renderNonCircularGloss(targetMesh, passiveAgent, [passiveObj], false);
    const medChain =
      bestPath && bestPath.nodes.length >= 3
        ? ` through ${joinNaturalEnglishList(bestPath.nodes.slice(1, -1))}`
        : '';
    sentences.push(
      normalizeSentence(`${passiveObj} is ${pp} by ${passiveAgent}${medChain}, which acts as ${agentGloss}`)
    );
  } else if (
    (clauseFrame === 'taxonomic' || clauseFrame === 'response' || clauseFrame === 'answer') &&
    !(bestPath && bestPath.nodes.length >= 3 && (parse.intent === 'causal' || parse.intent === 'means'))
  ) {
    const comps = extractNonCircularComponents(targetMesh, a0, []);
    const topNounNeighbor = targetMesh.edges
      .filter((e) => e.source === a0 && e.target !== a0 && e.targetPos === 'noun')
      .sort((x, y) => y.normalizedWeight - x.normalizedWeight)[0]?.target;
    const genusTarget = comps.genus ?? topNounNeighbor ?? topHubs[0] ?? a0;
    subjectSlot = a0;
    verbSlot = 'is';
    objectSlot = genusTarget;
    if (connectiveSlot === 'whereas' || connectiveSlot === 'while') {
      connectiveSlot = 'through';
    }
    const primaryGloss = renderNonCircularGloss(targetMesh, a0, [], true);
    sentences.push(normalizeSentence(`${a0} is ${primaryGloss}`));

    // Secondary warrant sentence from functional mechanism or top structural hubs
    const functionalTargets = targetMesh.edges
      .filter(
        (e) =>
          e.source === a0 &&
          e.target !== a0 &&
          e.targetPos !== 'relator' &&
          !GENERIC_GENUS_STOPWORDS.has(e.target) &&
          e.target !== genusTarget
      )
      .sort((a, b) => b.normalizedWeight - a.normalizedWeight)
      .slice(0, 3)
      .map((e) => e.target);

    if (bestPath && bestPath.nodes.length >= 2 && bestPath.aspects[0] !== 'genus') {
      sentences.push(
        normalizeSentence(`In operation, ${renderNaturalMechanism(targetMesh, bestPath)}`)
      );
    } else if (functionalTargets.length > 0 && isElaborative) {
      sentences.push(
        normalizeSentence(
          `In the wider system, ${a0} connects closely with ${joinNaturalEnglishList(functionalTargets)}`
        )
      );
    }
  } else if (bestPath && bestPath.nodes.length >= 2) {
    const start = bestPath.from;
    const end = bestPath.to;
    const rawVerb = pickMeshVerb(start, [end, 'be']);
    const conjugated = conjugateThirdPersonSingular(rawVerb, false);
    const mediators = bestPath.nodes.slice(1, -1);
    subjectSlot = start;
    verbSlot = conjugated;
    mediatorSlot = mediators[0] ?? null;
    objectSlot = end;
    if (connectiveSlot === 'whereas' || connectiveSlot === 'while') {
      connectiveSlot = 'because';
    }

    const mechanismProse = renderNaturalMechanism(targetMesh, bestPath);
    const startGloss = renderNonCircularGloss(targetMesh, start, [end], false);
    const endGloss = renderNonCircularGloss(targetMesh, end, [start], false);

    sentences.push(
      normalizeSentence(
        `${mechanismProse}, ${connectiveSlot === 'therefore' || connectiveSlot === 'so' ? 'since' : connectiveSlot} ${start} is ${startGloss}`
      )
    );
    if (isElaborative && end !== start) {
      if (mediators.length > 0) {
        const med = mediators[0];
        const medGloss = renderNonCircularGloss(targetMesh, med, [start, end], false);
        sentences.push(
          normalizeSentence(`Here ${med} (${medGloss}) bridges the effect to ${end}, which is ${endGloss}`)
        );
      } else {
        sentences.push(normalizeSentence(`As an outcome, this engages ${end}, which is ${endGloss}`));
      }
    }
  } else {
    const activeVerb = pickMeshVerb(a0, ['be', 'have']);
    const conjVerb = conjugateThirdPersonSingular(activeVerb, false);
    const relTargets = targetMesh.edges
      .filter(
        (e) =>
          e.source === a0 &&
          e.target !== a0 &&
          e.targetPos !== 'relator' &&
          !GENERIC_GENUS_STOPWORDS.has(e.target)
      )
      .sort((a, b) => b.normalizedWeight - a.normalizedWeight)
      .slice(0, 3)
      .map((e) => e.target);
    subjectSlot = a0;
    verbSlot = conjVerb;
    objectSlot = relTargets[0] ?? topHubs[0] ?? a0;
    if (connectiveSlot === 'whereas' || connectiveSlot === 'while') {
      connectiveSlot = 'through';
    }
    sentences.push(normalizeSentence(`${a0} is ${renderNonCircularGloss(targetMesh, a0, [], true)}`));
    if (relTargets.length > 0) {
      sentences.push(
        normalizeSentence(`${a0} actively ${conjVerb} ${joinNaturalEnglishList(relTargets)}`)
      );
    }
  }

  // Context / Awareness qualification in plain natural English when newly formed awareness edges fire
  if (traversedRealizedEdges.length > 0) {
    const tr = traversedRealizedEdges[0];
    if (tr.source !== tr.target) {
      const relLabel = ASPECT_PROSE_RELATION[tr.aspect] ?? tr.aspect;
      const relArt = selectIndefiniteArticle(relLabel);
      sentences.push(
        normalizeSentence(
          `In the current context, active memory links ${tr.source} with ${tr.target} through ${relArt} ${relLabel} connection`
        )
      );
    }
  } else if (
    liveAwareness?.latestLearned &&
    liveAwareness.latestLearned.coreConcepts.some((c) => anchors.includes(c)) &&
    sentences.length < 3
  ) {
    const lrn = liveAwareness.latestLearned;
    const cleanLearned = lrn.learnedSummary.replace(/["[\]]/g, '').trim();
    if (cleanLearned && !cleanLearned.includes('-->')) {
      sentences.push(normalizeSentence(cleanLearned));
    }
  }

  const statement = sentences.join(' ');

  // Keep structural diagnostic trace in `elaboration` (never in primary `statement` or `simpleAnswer`)
  const elabSegments: string[] = [];
  if (bestPath) {
    elabSegments.push(formatEdgeChain(bestPath));
  }
  if (secondPath) {
    elabSegments.push(formatEdgeChain(secondPath));
  }
  if (oppositions.length > 0) {
    elabSegments.push(`"${oppositions[0].word}" != "${oppositions[0].negatedTarget}"`);
  }
  if (returnCycle.length >= 2) {
    elabSegments.push(`Cycle: ${returnCycle.join(' -> ')}`);
  }
  if (systemBehaviorPathings[0]) {
    const p0 = systemBehaviorPathings[0];
    elabSegments.push(`${p0.systemNodes.join(' -> ')} [${p0.storedSignatureName}]`);
  }
  if (dampProfile?.relevance.isRelevant) {
    const br = dampProfile.relevance.dominantBridge;
    elabSegments.push(`${br.fromMesh}:${br.fromNode} --(${br.dampOperator})--> ${br.toMesh}:${br.toNode}`);
  }
  if (liveAwareness && (liveAwareness.formedConnections.length > 0 || liveAwareness.latestLearned)) {
    const latestConn = liveAwareness.formedConnections[liveAwareness.formedConnections.length - 1];
    const parts: string[] = [`SpeechNode:${liveAwareness.autonomousSpeechWord}`];
    if (latestConn) {
      parts.push(`${latestConn.sourceMesh}:${latestConn.sourceWord}<->${latestConn.targetMesh}:${latestConn.targetWord}`);
    }
    if (liveAwareness.latestLearned) {
      parts.push(liveAwareness.latestLearned.learnedSummary);
    }
    elabSegments.push(parts.join(' | '));
  }

  const elaboration = elabSegments.join(' · ');

  const slots: SpeechRealizationResult['slots'] = {
    subject: subjectSlot,
    verb: verbSlot,
    mediator: mediatorSlot,
    object: objectSlot,
    constraint: constraintSlot,
    connective: connectiveSlot,
    voice,
    polarity,
  };

  const grammarAudit = auditRealizedStatement(statement, slots, parse.intent);
  const { firedRules, interconnectedRulePaths, highlightedSpeechWords } =
    activateSpeechRulesForEnactment({
      parse,
      speechModel,
      systemBehaviorPathings,
      behaviorsFacilitation,
      clauseFrame,
      slots,
      dampProfile,
      liveAwareness,
    });

  const topSpeechAspectAnchors = Array.from(
    new Set([
      clauseFrame,
      ...firedRules.slice(0, 6).map((r) => r.word),
      ...highlightedSpeechWords.slice(0, 4),
    ])
  ).slice(0, 8);

  return {
    clauseFrame,
    statement,
    elaboration,
    slots,
    firedRules,
    interconnectedRulePaths,
    grammarAudit,
    highlightedSpeechWords,
    lexicalSelection: {
      speechAspectAnchorsActivated: topSpeechAspectAnchors,
    },
  };
}

/**
 * Pure builder assembling a `SpeechProbeResult` for interactive inspection on the Speech tab.
 */
export function buildSpeechProbeResult(params: {
  speechWord: string;
  testInput: string;
  parse: QuestionParseResult;
  realization: SpeechRealizationResult;
  systemBehaviorPathings: SystemBehaviorPathing[];
  behaviorsFacilitation: BehaviorFacilitationResult;
  speechModel: RelationalMeshModel;
}): SpeechProbeResult {
  const {
    speechWord,
    testInput,
    parse,
    realization,
    systemBehaviorPathings,
    behaviorsFacilitation,
    speechModel,
  } = params;

  const focus = speechModel.wordMap[speechWord] ? speechWord : 'syntax';
  const focusIdx = speechModel.words.findIndex((w) => w.word === focus);
  const row = focusIdx >= 0 ? speechModel.exponentialMatrix[focusIdx] : undefined;

  const interconnectedNeighbors = speechModel.words
    .map((w, idx) => {
      if (w.word === focus) return null;
      const wOut = row?.[idx] ?? 0;
      const wIn = speechModel.exponentialMatrix[idx]?.[focusIdx] ?? 0;
      const combined = Math.max(wOut, wIn);
      const meta = SPEECH_META_MAP[w.word];
      if (!meta || combined <= 0.004) return null;
      return {
        word: w.word,
        category: meta.category as SpeechRuleCategory,
        weight: Number(combined.toFixed(4)),
        role: meta.role,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 10);

  const meta = SPEECH_META_MAP[focus];
  const linkedSystemTriggers = Array.from(
    new Set([
      ...parse.directSystemTriggers.map((t) => t.word),
      ...systemBehaviorPathings.flatMap((p) => p.systemNodes.slice(0, 2)),
    ])
  ).slice(0, 6);

  const linkedStoredSignatures = behaviorsFacilitation.storedSignaturesApplied.filter((sig) =>
    meta ? meta.linkedBehaviorSignatures.includes(sig.id) : false
  );

  const highlightedSpeechWords = Array.from(
    new Set([
      focus,
      ...interconnectedNeighbors.slice(0, 5).map((n) => n.word),
      ...realization.highlightedSpeechWords.slice(0, 8),
    ])
  );

  return {
    testInput,
    focusedSpeechWord: focus,
    parse,
    realization,
    systemBehaviorPathings,
    behaviorsFacilitation,
    interconnectedNeighbors,
    linkedSystemTriggers,
    linkedStoredSignatures:
      linkedStoredSignatures.length > 0
        ? linkedStoredSignatures
        : behaviorsFacilitation.storedSignaturesApplied,
    highlightedSpeechWords,
  };
}

export function getSpeechBehaviorMetadataSummary(behaviorWord: string): string {
  const b = BEHAVIORS_META_MAP[behaviorWord];
  return b ? b.role : behaviorWord;
}

export function getSpeechRuleNodeWords(): LexiconWord[] {
  return SPEECH_LEXICON_WORDS;
}
