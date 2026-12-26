import nlp from 'compromise';
import { ASPECT_META, ASPECT_ORDER, POS_META, POS_ORDER } from '../data/closedLexicon';
import {
  IRREGULAR_LEMMAS,
  OPEN_LEXICON_PROJECTION,
  SYSTEM_META_MAP,
} from '../data/systemLexicon';
import { DEPENDENCY_DIM_META, PRIMITIVE_META } from './relationalPrimitives';
import {
  applyDampModulationToInference,
  computeStructuralInference,
} from './structuralInference';
import {
  computeBehaviorsAbilityForIdentity,
  computePreEnactmentBehaviorModulation,
  describeAspectPairContext,
  facilitateSystemWithBehaviors,
  getDefaultBehaviorsMesh,
} from './behaviorsEngine';
import {
  buildSpeechProbeResult,
  getDefaultSpeechMesh,
  realizeStatementWithSpeechRules,
} from './speechEngine';
import {
  getDefaultIdentityMesh,
  resolveIdentityResolution,
} from './identityEngine';
import {
  computeDampModulateProfile,
  getDefaultDampMesh,
  resolvePriorExchangeReferences,
} from './dampEngine';
import {
  computeAudioSignalOutput,
  getDefaultAudioMesh,
} from './audioEngine';
import { computeGradualInversionMatrix } from './gradualInversionEngine';
import { computeDualHubReasoningCoordination } from './dualHubReasoningEngine';
import { RELATIONSHIPS_LEXICON_WORDS } from '../data/relationshipsLexicon';
import { buildRelationalMesh } from './relationalMath';
import { computeBidirectionalRelationshipBehaviorCoupling } from './relationshipsEngine';
import {
  analyzeContextualPredicateSignature,
  reconcileSpeechRolesWithLexicon,
} from './contextualPredicateEngine';
import { findCorrelatedKnowledgeForAnchors } from './correlatedConnectionEngine';
import { analyzeComplexQuestion } from './complexQuestionEngine';
import {
  buildClosedMeshPartsWholeBreakdown,
  COMPOSITION_WRAPPER_STOPWORDS,
  detectPartsAndWholeIntent,
} from './partsWholeEngine';
import {
  AspectType,
  DirectedAspectEdge,
  LexiconWord,
  PartOfSpeech,
  RelationalMeshModel,
  RelationalPrimitiveId,
  WordSignature,
} from '../types/lexicon';
import {
  AspectMeaningProfile,
  AspectWitnessEdge,
  AudioSignalOutput,
  AwarenessEnactmentImpact,
  BehaviorFacilitationResult,
  ClauseStructure,
  ContextualPredicateSignature,
  DualHubReasoningReport,
  ConsolidatedMeaning,
  ContextualAspectMeaning,
  CrossAspectMeaningRelation,
  CrossMeshBridge,
  DampExchangeContext,
  DampProfileResult,
  EnactedPath,
  FormedRealizationConnection,
  IdentityResolutionResult,
  LexicalGroundingEntry,
  LiveAwarenessCognitionContext,
  NexusDelegationStage,
  PartsWholeBreakdown,
  QuestionIntent,
  QuestionParseResult,
  RelationshipMeaningPillar,
  SpeechProbeResult,
  SpeechRealizationResult,
  SpeechTokenTag,
  StoredOperationSignature,
  StructuralInferenceReport,
  SystemBehaviorPathing,
  SystemEnactmentResult,
  SystemOrchestrationPlan,
} from '../types/system';

const MODEL_ADJACENCY_CACHE = new WeakMap<
  RelationalMeshModel,
  Map<string, DirectedAspectEdge[]>
>();

let cachedDefaultRelationshipsMesh: RelationalMeshModel | null = null;
function getDefaultRelationshipsMesh(): RelationalMeshModel {
  if (!cachedDefaultRelationshipsMesh) {
    cachedDefaultRelationshipsMesh = buildRelationalMesh(RELATIONSHIPS_LEXICON_WORDS, {
      maxOrder: 4,
      alpha: 0.65,
      activeAspects: new Set(ASPECT_ORDER),
    });
  }
  return cachedDefaultRelationshipsMesh;
}

function getOutEdgesForModel(
  model: RelationalMeshModel,
  sourceWord: string
): DirectedAspectEdge[] {
  let index = MODEL_ADJACENCY_CACHE.get(model);
  if (!index) {
    index = new Map<string, DirectedAspectEdge[]>();
    for (const edge of model.edges) {
      let bucket = index.get(edge.source);
      if (!bucket) {
        bucket = [];
        index.set(edge.source, bucket);
      }
      bucket.push(edge);
    }
    MODEL_ADJACENCY_CACHE.set(model, index);
  }
  return index.get(sourceWord) ?? [];
}

function emptyAspectWeights(): Record<AspectType, number> {
  return { genus: 0, actant: 0, instrument: 0, modifier: 0, causal: 0, relator: 0 };
}

function emptyPosWeights(): Record<PartOfSpeech, number> {
  return { noun: 0, verb: 0, adjective: 0, relator: 0 };
}

const PURE_FILLER_TOKENS = new Set([
  'the',
  'a',
  'an',
  'this',
  'that',
  'these',
  'those',
  'it',
  'its',
  'they',
  'them',
  'their',
  'he',
  'she',
  'him',
  'her',
  'we',
  'us',
  'our',
  'you',
  'your',
  'i',
  'me',
  'my',
  'there',
  'here',
  'very',
  'really',
  'just',
  'actually',
  'please',
  'also',
  'too',
  'so',
  'some',
  'any',
  'much',
  'such',
  'only',
  'even',
  'still',
  'already',
  'ever',
  'often',
  'usually',
  'always',
  'something',
  'anything',
  'everything',
  'would',
  'could',
  'should',
  'might',
  'may',
  'about',
  'into',
  'onto',
  'upon',
  'regarding',
  'like',
  'explain',
  'describe',
  'define',
  'tell',
  'happen',
  'happens',
]);

const SYSTEM_FUNCTION_ONLY = new Set([
  'what',
  'who',
  'where',
  'when',
  'why',
  'how',
  'which',
  'whether',
  'and',
  'or',
  'because',
  'therefore',
  'if',
  'then',
  'while',
  'without',
  'against',
  'toward',
  'within',
  'is',
  'are',
  'was',
  'were',
  'be',
  'being',
  'been',
  'does',
  'do',
  'did',
  'can',
  'could',
  'must',
  'should',
  'will',
  'would',
  'become',
  'becomes',
  'became',
  'enable',
  'enables',
  'compare',
  'contrast',
  'differ',
  'differs',
  'difference',
  'different',
  'versus',
  'vs',
  'relate',
  'relates',
  'related',
  'relationship',
  'connect',
  'connects',
  'connected',
  'connection',
  'between',
  'mean',
  'means',
  'meaning',
]);

const INTENT_LABELS: Record<QuestionIntent, string> = {
  essence: 'Essence / Definitional Inquiry',
  agent: 'Actant / Agent Inquiry',
  spatial: 'Spatial Placement Inquiry',
  temporal: 'Temporal Sequence Inquiry',
  causal: 'Causal / Telic Inquiry',
  means: 'Instrumental / Mechanism Inquiry',
  contrast: 'Contrast / Discrimination Inquiry',
  verification: 'Truth / Capability Verification',
  conditional: 'Conditional Consequence Inquiry',
  relational: 'Relational Synthesis Inquiry',
  composition: 'Parts & Whole Composition Inquiry',
};

function expandContractions(raw: string): string {
  return raw
    .replace(/\bcan't\b/gi, 'can not')
    .replace(/\bcannot\b/gi, 'can not')
    .replace(/\bdoesn't\b/gi, 'does not')
    .replace(/\bdon't\b/gi, 'do not')
    .replace(/\bdidn't\b/gi, 'did not')
    .replace(/\bisn't\b/gi, 'is not')
    .replace(/\baren't\b/gi, 'are not')
    .replace(/\bwasn't\b/gi, 'was not')
    .replace(/\bweren't\b/gi, 'were not')
    .replace(/\bwon't\b/gi, 'will not')
    .replace(/\bwouldn't\b/gi, 'would not')
    .replace(/\bcouldn't\b/gi, 'could not')
    .replace(/\bshouldn't\b/gi, 'should not')
    .replace(/\bwhat's\b/gi, 'what is')
    .replace(/\bwho's\b/gi, 'who is')
    .replace(/\bwhere's\b/gi, 'where is')
    .replace(/\bwhen's\b/gi, 'when is')
    .replace(/\bwhy's\b/gi, 'why is')
    .replace(/\bhow's\b/gi, 'how is');
}

function classifyCompromisePos(
  normal: string,
  tags: string[]
): SpeechTokenTag['posTag'] {
  const t = new Set(tags);
  if (
    t.has('QuestionWord') ||
    ['what', 'who', 'where', 'when', 'why', 'how', 'which', 'whether'].includes(normal)
  ) {
    return 'QuestionWord';
  }
  if (
    t.has('Negative') ||
    ['not', 'never', 'no', 'without'].includes(normal) ||
    (normal.endsWith('less') && normal.length > 5)
  ) {
    return 'Negative';
  }
  if (t.has('Modal') || ['can', 'could', 'must', 'should', 'will', 'would', 'may', 'might'].includes(normal)) {
    return 'Modal';
  }
  if (t.has('Determiner') || ['the', 'a', 'an', 'this', 'that', 'these', 'those', 'some', 'any'].includes(normal)) {
    return 'Determiner';
  }
  if (t.has('Preposition') || t.has('Conjunction')) {
    return 'Connector';
  }
  if (t.has('Verb') || t.has('Copula') || t.has('Auxiliary')) {
    return 'Verb';
  }
  if (t.has('Adjective') || t.has('Comparable')) {
    return 'Adjective';
  }
  if (t.has('Adverb')) {
    return 'Adverb';
  }
  if (t.has('Noun') || t.has('Singular') || t.has('Plural') || t.has('Pronoun')) {
    return 'Noun';
  }
  return 'Other';
}

function lemmatizeWithCompromise(
  normal: string,
  posTag: SpeechTokenTag['posTag']
): string {
  if (!normal) return normal;
  if (IRREGULAR_LEMMAS[normal]) return IRREGULAR_LEMMAS[normal];
  if (normal.endsWith('less') && normal.length > 5) {
    return normal.slice(0, -4);
  }

  if (posTag === 'Verb') {
    const inf = nlp(normal).verbs().toInfinitive().out('text').trim().toLowerCase();
    if (inf && /^[a-z]+$/.test(inf)) return inf;
  }
  if (posTag === 'Noun') {
    const sing = nlp(normal).nouns().toSingular().out('text').trim().toLowerCase();
    if (sing && /^[a-z]+$/.test(sing)) return sing;
  }

  // Try compromise noun/verb normalization generically if ambiguous
  const vForm = nlp(normal).verbs().toInfinitive().out('text').trim().toLowerCase();
  if (vForm && vForm !== normal && /^[a-z]+$/.test(vForm) && vForm.length >= 2) {
    return vForm;
  }
  const nForm = nlp(normal).nouns().toSingular().out('text').trim().toLowerCase();
  if (nForm && nForm !== normal && /^[a-z]+$/.test(nForm) && nForm.length >= 2) {
    return nForm;
  }

  return normal;
}

/**
 * Runs compromise NLP over the raw utterance to inspect real speech POS tags,
 * clauses, lemmas, passive voice, and syntactic argument roles.
 */
export function analyzeSpeechWithCompromise(
  rawQuestion: string,
  targetMesh?: RelationalMeshModel
): {
  speechTokens: SpeechTokenTag[];
  clauseStructure: ClauseStructure;
  normalizedTokens: string[];
} {
  const cleaned = expandContractions(rawQuestion);
  const doc = nlp(cleaned);
  const clauses = (doc.clauses().out('array') as string[]).filter(Boolean);
  const jsonSentences = doc.json() as Array<{
    terms?: Array<{ text?: string; normal?: string; tags?: string[] }>;
  }>;

  const rawTerms = jsonSentences.flatMap((s) => s.terms ?? []);
  const isPassive =
    doc.has('#Copula #PastTense by') ||
    doc.has('(is|are|was|were|be|been) #Verb+ by');

  const preTokens: Array<{
    text: string;
    normal: string;
    lemma: string;
    posTag: SpeechTokenTag['posTag'];
    tags: string[];
  }> = [];

  rawTerms.forEach((term) => {
    const normal = (term.normal || term.text || '')
      .toLowerCase()
      .replace(/[^a-z]/g, '');
    if (!normal) return;
    const tags = term.tags ?? [];
    const posTag = classifyCompromisePos(normal, tags);
    const lemma = lemmatizeWithCompromise(normal, posTag);
    preTokens.push({
      text: term.text || normal,
      normal,
      lemma,
      posTag,
      tags,
    });
  });

  // Assign syntactic roles (subject, action, object, constraint, operator)
  let seenMainVerb = false;
  let inConstraintPrep = false;
  let inAgentByPhrase = false;

  const rawSpeechTokens: SpeechTokenTag[] = preTokens.map((tok, idx) => {
    const isOperatorWord =
      tok.posTag === 'QuestionWord' ||
      tok.posTag === 'Modal' ||
      tok.posTag === 'Determiner' ||
      tok.posTag === 'Negative' ||
      tok.posTag === 'Connector' ||
      tok.tags.includes('Copula') ||
      tok.tags.includes('Auxiliary');

    if (tok.posTag === 'Connector') {
      if (tok.normal === 'by' && isPassive) {
        inAgentByPhrase = true;
        inConstraintPrep = false;
      } else if (['and', 'or', 'then', 'because', 'therefore'].includes(tok.normal)) {
        inConstraintPrep = false;
        inAgentByPhrase = false;
      } else {
        inConstraintPrep = true;
      }
      return { ...tok, clauseRole: 'operator' };
    }

    if (tok.posTag === 'Negative') {
      inConstraintPrep = true;
      return { ...tok, clauseRole: 'operator' };
    }

    if (isOperatorWord) {
      return { ...tok, clauseRole: 'operator' };
    }

    // Main content verb vs first noun check
    const isFiniteAction =
      tok.posTag === 'Verb' &&
      !['is', 'are', 'was', 'were', 'be', 'do', 'does', 'did'].includes(tok.normal);

    if (isFiniteAction) {
      seenMainVerb = true;
      inConstraintPrep = false;
      inAgentByPhrase = false;
      return { ...tok, clauseRole: 'action' };
    }

    // If compromise tagged an auxiliary-governed verb as Noun (e.g. "does vision work without...", "does sun melt ice")
    const prevTok = idx > 0 ? preTokens[idx - 1] : null;
    if (
      !seenMainVerb &&
      prevTok &&
      (prevTok.posTag === 'Noun' || prevTok.posTag === 'Adjective') &&
      idx >= 2 &&
      preTokens.slice(0, idx).some((p) => ['do', 'does', 'can', 'will', 'must', 'how', 'why'].includes(p.normal)) &&
      tok.posTag === 'Noun'
    ) {
      const nextTok = idx + 1 < preTokens.length ? preTokens[idx + 1] : null;
      if (
        !nextTok ||
        nextTok.posTag === 'Noun' ||
        nextTok.posTag === 'Adjective' ||
        nextTok.posTag === 'Determiner' ||
        nextTok.posTag === 'Connector' ||
        nextTok.posTag === 'Negative' ||
        nextTok.posTag === 'Adverb'
      ) {
        seenMainVerb = true;
        return { ...tok, posTag: 'Verb', clauseRole: 'action' };
      }
    }

    if (inAgentByPhrase) {
      return { ...tok, clauseRole: 'subject' };
    }
    if (inConstraintPrep) {
      return { ...tok, clauseRole: 'constraint' };
    }
    if (!seenMainVerb) {
      return { ...tok, clauseRole: isPassive ? 'object' : 'subject' };
    }
    return { ...tok, clauseRole: 'object' };
  });

  const speechTokens: SpeechTokenTag[] = reconcileSpeechRolesWithLexicon(
    rawSpeechTokens,
    targetMesh
  );

  const subjects: string[] = [];
  const actions: string[] = [];
  const objects: string[] = [];
  const constraints: string[] = [];

  speechTokens.forEach((st) => {
    if (st.clauseRole === 'operator' || PURE_FILLER_TOKENS.has(st.normal) || SYSTEM_FUNCTION_ONLY.has(st.normal)) {
      return;
    }
    if (st.clauseRole === 'subject' && !subjects.includes(st.lemma)) subjects.push(st.lemma);
    if (st.clauseRole === 'action' && !actions.includes(st.lemma)) actions.push(st.lemma);
    if (st.clauseRole === 'object' && !objects.includes(st.lemma)) objects.push(st.lemma);
    if (st.clauseRole === 'constraint' && !constraints.includes(st.lemma)) constraints.push(st.lemma);
  });

  return {
    speechTokens,
    clauseStructure: {
      clauses: clauses.length > 0 ? clauses : [cleaned.trim()],
      subjects,
      actions,
      objects,
      constraints,
      isPassive,
    },
    normalizedTokens: speechTokens.map((t) => t.normal),
  };
}

function suffixCandidates(token: string): Array<{ word: string; isNegatedSuffix: boolean }> {
  const out: Array<{ word: string; isNegatedSuffix: boolean }> = [];
  if (token.endsWith('less') && token.length > 5) {
    out.push({ word: token.slice(0, -4), isNegatedSuffix: true });
  }
  const stems: string[] = [];
  if (token.endsWith('ies') && token.length > 4) stems.push(token.slice(0, -3) + 'y');
  if (token.endsWith('es') && token.length > 3) stems.push(token.slice(0, -2));
  if (token.endsWith('s') && token.length > 3) stems.push(token.slice(0, -1));
  if (token.endsWith('ing') && token.length > 5) {
    stems.push(token.slice(0, -3));
    stems.push(token.slice(0, -3) + 'e');
  }
  if (token.endsWith('ed') && token.length > 4) {
    stems.push(token.slice(0, -2));
    stems.push(token.slice(0, -1));
  }
  if (token.endsWith('ness') && token.length > 6) stems.push(token.slice(0, -4));
  if (token.endsWith('ly') && token.length > 4) stems.push(token.slice(0, -2));
  if (token.endsWith('er') && token.length > 4) {
    stems.push(token.slice(0, -2));
    stems.push(token.slice(0, -1));
  }
  if (token.endsWith('tion') && token.length > 6) {
    stems.push(token.slice(0, -4) + 'e');
    stems.push(token.slice(0, -3) + 'e');
  }

  stems.forEach((s) => out.push({ word: s, isNegatedSuffix: false }));
  return out;
}

function speechPosMatchesTarget(
  speechPos: SpeechTokenTag['posTag'],
  targetPos: PartOfSpeech
): boolean {
  if (speechPos === 'Noun' && targetPos === 'noun') return true;
  if (speechPos === 'Verb' && targetPos === 'verb') return true;
  if ((speechPos === 'Adjective' || speechPos === 'Adverb') && targetPos === 'adjective') {
    return true;
  }
  if (speechPos === 'Connector' && targetPos === 'relator') return true;
  return false;
}

/**
 * Dynamic, target-mesh-agnostic grounding: works on ANY RelationalMeshModel
 * by checking exact words, compromise/irregular lemmas, dynamic definition-text
 * indexing inside the target mesh, open lexicon projections filtered to targetMesh,
 * and fuzzy stem overlap.
 */
function groundTokenOnAnyMesh(
  tok: SpeechTokenTag,
  targetMesh: RelationalMeshModel,
  defTokenDocFreq: Record<string, number>
): {
  method: LexicalGroundingEntry['method'];
  confidence: number;
  targets: Array<{ word: string; pos: PartOfSpeech; weight: number }>;
  isNegatedSuffix: boolean;
} | null {
  const norm = tok.normal;
  const lemma = tok.lemma;

  // 1. Exact token match inside targetMesh
  if (targetMesh.wordMap[norm]) {
    const w = targetMesh.wordMap[norm];
    return {
      method: 'exact',
      confidence: 1.0,
      targets: [{ word: w.word, pos: w.pos, weight: 1.0 }],
      isNegatedSuffix: norm.endsWith('less') && norm.length > 5,
    };
  }

  // 2. Compromise / Irregular / Suffix Lemma match inside targetMesh
  if (lemma !== norm && targetMesh.wordMap[lemma]) {
    const w = targetMesh.wordMap[lemma];
    return {
      method: 'lemma',
      confidence: 0.94,
      targets: [{ word: w.word, pos: w.pos, weight: 0.94 }],
      isNegatedSuffix: norm.endsWith('less') && norm.length > 5,
    };
  }

  for (const cand of suffixCandidates(norm)) {
    if (targetMesh.wordMap[cand.word]) {
      const w = targetMesh.wordMap[cand.word];
      return {
        method: 'lemma',
        confidence: 0.91,
        targets: [{ word: w.word, pos: w.pos, weight: 0.91 }],
        isNegatedSuffix: cand.isNegatedSuffix,
      };
    }
    if (IRREGULAR_LEMMAS[cand.word] && targetMesh.wordMap[IRREGULAR_LEMMAS[cand.word]]) {
      const w = targetMesh.wordMap[IRREGULAR_LEMMAS[cand.word]];
      return {
        method: 'lemma',
        confidence: 0.9,
        targets: [{ word: w.word, pos: w.pos, weight: 0.9 }],
        isNegatedSuffix: cand.isNegatedSuffix,
      };
    }
  }

  // 3. Universal Target-Mesh Definition Indexing:
  // Inspect definitions of ALL words in THIS targetMesh for semantic resonance!
  const searchTerms = Array.from(new Set([norm, lemma].filter((s) => s.length >= 3)));
  const defMatches: Array<{ w: LexiconWord; score: number }> = [];

  for (const w of targetMesh.words) {
    if (w.pos === 'relator') continue;
    const defToks = w.definition.toLowerCase().split(/\s+/);
    let score = 0;

    for (const q of searchTerms) {
      if (defToks.includes(q)) {
        const df = defTokenDocFreq[q] ?? 1;
        score += 0.72 + 0.25 / Math.sqrt(df);
      } else if (
        q.length >= 4 &&
        defToks.some((dt) => dt.startsWith(q.slice(0, 4)) || q.startsWith(dt.slice(0, 4)))
      ) {
        score += 0.45;
      }
    }

    if (score > 0) {
      if (speechPosMatchesTarget(tok.posTag, w.pos)) score += 0.14;
      const sig = targetMesh.signatures[w.word];
      if (sig) score += Math.min(0.1, sig.stationaryCentrality * 6);
      defMatches.push({ w, score });
    }
  }

  if (defMatches.length > 0) {
    defMatches.sort((a, b) => b.score - a.score);
    const bestScore = defMatches[0].score;
    if (bestScore >= 0.65) {
      const topTargets = defMatches.slice(0, 2).map((m, idx) => ({
        word: m.w.word,
        pos: m.w.pos,
        weight: Number(Math.max(0.55, 0.86 - idx * 0.14).toFixed(2)),
      }));
      return {
        method: 'definition',
        confidence: topTargets[0].weight,
        targets: topTargets,
        isNegatedSuffix: false,
      };
    }
  }

  // 4. Open Lexicon semantic projection (filtered dynamically to words present in targetMesh)
  const projKeys = [norm, lemma];
  for (const key of projKeys) {
    const candidates = OPEN_LEXICON_PROJECTION[key];
    if (candidates) {
      const mapped = candidates
        .filter((m) => Boolean(targetMesh.wordMap[m]))
        .map((m, mIdx) => ({
          word: m,
          pos: targetMesh.wordMap[m].pos,
          weight: Number((0.88 - mIdx * 0.14).toFixed(2)),
        }));
      if (mapped.length > 0) {
        return {
          method: 'projected',
          confidence: mapped[0].weight,
          targets: mapped,
          isNegatedSuffix: false,
        };
      }
    }
  }

  // 5. Fuzzy lexical prefix matching against targetMesh (strict >= 4 shared chars to prevent false positives)
  let bestWord: LexiconWord | null = null;
  let bestScore = 0;
  for (const w of targetMesh.words) {
    const candidate = w.word;
    let score = 0;
    const probe = lemma.length >= 4 ? lemma : norm;
    if (candidate.startsWith(probe.slice(0, 4)) && probe.length >= 4 && candidate.length >= 4) {
      let common = 0;
      const minLen = Math.min(probe.length, candidate.length);
      for (let i = 0; i < minLen; i++) {
        if (probe[i] === candidate[i]) common++;
        else break;
      }
      if (common >= 4) {
        score = common / Math.max(probe.length, candidate.length);
      }
    }
    if (speechPosMatchesTarget(tok.posTag, w.pos) && score > 0) {
      score += 0.08;
    }
    if (score > bestScore && score >= 0.66) {
      bestScore = score;
      bestWord = w;
    }
  }

  if (bestWord) {
    return {
      method: 'fuzzy',
      confidence: Number(Math.min(0.75, bestScore).toFixed(2)),
      targets: [{ word: bestWord.word, pos: bestWord.pos, weight: 0.64 }],
      isNegatedSuffix: false,
    };
  }

  return null;
}

/**
 * Comprehends ANY general natural-language question by:
 * 1) Parsing syntax, POS tags, lemmas, voice, and clause roles via `compromise`,
 * 2) Triggering linguistic rules inside the closed System Mesh and propagating
 *    through its continuous-time exponential matrix e^(alpha A),
 * 3) Extracting steered 6-aspect & 4-POS vectors,
 * 4) Dynamically grounding inquiry concepts onto ANY target `RelationalMeshModel`.
 */
export function comprehendGeneralQuestion(
  rawQuestion: string,
  targetMesh: RelationalMeshModel,
  sysModel: RelationalMeshModel,
  priorDampContext?: DampExchangeContext | null,
  liveAwareness?: LiveAwarenessCognitionContext | null
): QuestionParseResult {
  const { speechTokens, clauseStructure, normalizedTokens } =
    analyzeSpeechWithCompromise(rawQuestion, targetMesh);
  const tokenSet = new Set(normalizedTokens);
  const lemmaSet = new Set(speechTokens.map((t) => t.lemma));

  const linguisticRulesFired: string[] = [];
  const triggers = new Map<string, { strength: number; reason: string }>();

  const addTrigger = (word: string, strength: number, reason: string) => {
    if (!sysModel.wordMap[word]) return;
    const prev = triggers.get(word);
    if (!prev || strength > prev.strength) {
      triggers.set(word, { strength, reason });
    }
  };

  // Baseline speech parsing & comprehension pipeline
  linguisticRulesFired.push(
    `Compromise Speech Parse (${speechTokens.length} tokens, ${clauseStructure.clauses.length} clause${clauseStructure.clauses.length > 1 ? 's' : ''}${clauseStructure.isPassive ? ', passive voice' : ''})`
  );
  addTrigger('parse', 0.9, 'Tokenize & segment clauses via speech rules');
  addTrigger('tag', 0.85, 'Assign grammatical POS tags');
  addTrigger('stem', 0.82, 'Reduce surface inflections to root lemmas');
  addTrigger('ground', 0.88, 'Anchor parsed concepts onto active target mesh');
  addTrigger('explain', 0.72, 'Synthesize clear plain-English answer');

  // Direct lexical hits inside the closed System Mesh
  speechTokens.forEach((st) => {
    if (sysModel.wordMap[st.normal]) {
      addTrigger(st.normal, 0.96, `Direct System Word "${st.normal}" (${st.posTag})`);
    } else if (sysModel.wordMap[st.lemma]) {
      addTrigger(st.lemma, 0.9, `Lemmatized System Word "${st.lemma}" from "${st.normal}"`);
    }
  });

  const partsDetection = detectPartsAndWholeIntent(rawQuestion);

  // Rule: Comparison / Discrimination
  const hasExplicitCompareVerb =
    tokenSet.has('compare') ||
    tokenSet.has('contrast') ||
    tokenSet.has('versus') ||
    tokenSet.has('vs') ||
    lemmaSet.has('compare') ||
    lemmaSet.has('contrast');

  const hasCompareCue =
    hasExplicitCompareVerb ||
    (!partsDetection.isPartsWhole &&
      (tokenSet.has('differ') ||
        tokenSet.has('differs') ||
        tokenSet.has('difference') ||
        tokenSet.has('different') ||
        tokenSet.has('against') ||
        speechTokens.some((t) => t.tags.includes('Comparative') || t.tags.includes('Superlative'))));

  if (hasCompareCue) {
    linguisticRulesFired.push('Rule [Contrastive/Comparative]: steer modifier divergence + pair bridge');
    addTrigger('compare', 0.98, 'Comparative cue activates dual signature comparison');
    addTrigger('contrast', 0.94, 'Divergence evaluation');
    addTrigger('difference', 0.85, 'Contrastive axis');
    addTrigger('similarity', 0.78, 'Shared hub alignment');
    addTrigger('pair', 0.8, 'Binary pair comparison');
  }

  // Rule: Negation / Privative
  const isNegated =
    speechTokens.some((t) => t.posTag === 'Negative') ||
    tokenSet.has('not') ||
    tokenSet.has('never') ||
    tokenSet.has('no') ||
    tokenSet.has('without') ||
    tokenSet.has('impossible');

  if (isNegated) {
    linguisticRulesFired.push('Rule [Negation/Privative]: ablate negative constraint & inspect oppositions');
    addTrigger('not', 0.95, 'Negative polarity cue');
    addTrigger('invert', 0.92, 'Invert affirmative assumption');
    addTrigger('negative', 0.88, 'Negated constraint check');
    addTrigger('opposition', 0.84, 'Inspect explicit negation rules in target mesh');
    if (tokenSet.has('without')) {
      addTrigger('without', 1.0, 'Privative removal of required part');
      addTrigger('remove', 0.94, 'Test dependency breakdown upon node ablation');
    }
  }

  // Rule: Conditional ("if / whether ... then")
  const hasConditional = tokenSet.has('if') || tokenSet.has('unless') || tokenSet.has('whether');
  if (tokenSet.has('if') || tokenSet.has('then')) {
    linguisticRulesFired.push('Rule [Conditional Gate]: bind premise condition before projecting effect');
    addTrigger('if', 0.94, 'Conditional antecedent gate');
    addTrigger('condition', 0.9, 'Conditional premise constraint');
    addTrigger('conditional', 0.82, 'Conditional modifier channel');
    addTrigger('then', 0.8, 'Consequent projection');
  }

  // Rule: Interrogative & Mereological Intent Routing
  const firstTok = normalizedTokens[0] ?? '';
  let intent: QuestionIntent = 'relational';

  if (partsDetection.isPartsWhole && !hasExplicitCompareVerb) {
    intent = 'composition';
    linguisticRulesFired.push(
      `Rule [Mereological Parts→Whole]: decompose "${partsDetection.subject}" parts & synergy`
    );
    addTrigger('part', 1.0, 'Constituent part decomposition cue');
    addTrigger('whole', 0.98, 'Whole-system integration cue');
    addTrigger('role', 0.9, 'Distinct functional role per part');
    addTrigger('together', 0.92, 'Cooperative cross-part interaction');
    addTrigger('unit', 0.85, 'Individual constituent unit');
    addTrigger('bridge', 0.88, 'Inter-part functional mediation');
    addTrigger('synthesis', 0.86, 'Unified whole synthesis');
  } else if (hasCompareCue) {
    intent = 'contrast';
  } else if (tokenSet.has('why')) {
    intent = 'causal';
    linguisticRulesFired.push('Rule [Interrogative WHY]: amplify causal + telic purpose trace');
    addTrigger('why', 1.0, 'Causal interrogative gate');
    addTrigger('cause', 0.94, 'Upstream cause lookup');
    addTrigger('purpose', 0.86, 'Telic purpose lookup');
    addTrigger('because', 0.82, 'Backward causal chain');
  } else if (tokenSet.has('how')) {
    intent = 'means';
    linguisticRulesFired.push('Rule [Interrogative HOW]: amplify instrument + operational process chain');
    addTrigger('how', 1.0, 'Instrumental interrogative gate');
    addTrigger('instrument', 0.94, 'Operating means anchor');
    addTrigger('way', 0.9, 'Methodical pathway');
    addTrigger('means', 0.88, 'Mediated process');
    addTrigger('enable', 0.84, 'Enabling prerequisite links');
  } else if (tokenSet.has('where')) {
    intent = 'spatial';
    linguisticRulesFired.push('Rule [Interrogative WHERE]: amplify relator + spatial place anchors');
    addTrigger('where', 1.0, 'Spatial interrogative gate');
    addTrigger('place', 0.95, 'Spatial coordinate noun');
    addTrigger('spatial', 0.9, 'Spatial relator bias');
    addTrigger('inside', 0.82, 'Containment inspection');
  } else if (tokenSet.has('when') || tokenSet.has('before') || tokenSet.has('after')) {
    intent = 'temporal';
    linguisticRulesFired.push('Rule [Interrogative WHEN]: amplify temporal relator sequence');
    addTrigger('when', 0.95, 'Temporal interrogative gate');
    addTrigger('time', 0.92, 'Temporal order anchor');
    addTrigger('temporal', 0.88, 'Temporal sequence bias');
  } else if (tokenSet.has('who')) {
    intent = 'agent';
    linguisticRulesFired.push('Rule [Interrogative WHO]: amplify actant noun + causal agentive source');
    addTrigger('who', 1.0, 'Agentive interrogative gate');
    addTrigger('agent', 0.95, 'Primary causal bearer');
    addTrigger('subject', 0.9, 'Subject actant role');
    addTrigger('noun', 0.84, 'Steer toward entity nouns');
  } else if (tokenSet.has('which')) {
    intent = 'contrast';
    linguisticRulesFired.push('Rule [Interrogative WHICH]: discriminate alternatives via modifier channels');
    addTrigger('which', 1.0, 'Discriminator interrogative');
    addTrigger('distinct', 0.88, 'Distinct property contrast');
  } else if (tokenSet.has('if') && (tokenSet.has('what') || tokenSet.has('then'))) {
    intent = 'conditional';
  } else if (tokenSet.has('what')) {
    intent = 'essence';
    linguisticRulesFired.push('Rule [Interrogative WHAT]: extract genus definition & reliant primitives');
    addTrigger('what', 1.0, 'Essence query gate');
    addTrigger('define', 0.92, 'Genus extraction');
    addTrigger('genus', 0.88, 'Parent taxonomy lookup');
    addTrigger('meaning', 0.84, 'Semantic neighborhood');
  } else if (
    ['can', 'does', 'do', 'is', 'are', 'will', 'must', 'could', 'would', 'did', 'was', 'were'].includes(firstTok) ||
    tokenSet.has('whether')
  ) {
    intent = 'verification';
    linguisticRulesFired.push('Rule [Aux-Initial Verification]: test directed bridge + opposition conflicts');
    addTrigger('whether', 0.95, 'Truth/capability gate');
    addTrigger('verify', 0.94, 'Verify path existence vs negation');
    addTrigger('truth', 0.88, 'Closure truth check');
  } else {
    linguisticRulesFired.push('Rule [Relational Synthesis]: bridge anchored clause roles across hubs');
    addTrigger('bridge', 0.9, 'Aspect-steered bridging');
    addTrigger('intersect', 0.85, 'Convergent hub extraction');
  }

  // Semantic Cue / Clause-Role Rules from speech tokens
  if (clauseStructure.subjects.length > 0) {
    addTrigger('subject', 0.85, `Subject role bound (${clauseStructure.subjects[0]})`);
    addTrigger('source', 0.78, 'Path origin anchor');
  }
  if (clauseStructure.actions.length > 0) {
    addTrigger('action', 0.86, `Action predicate bound (${clauseStructure.actions[0]})`);
    addTrigger('verb', 0.78, 'Steer toward dynamic verb transitions');
  }
  if (clauseStructure.objects.length > 0) {
    addTrigger('object', 0.84, `Object target bound (${clauseStructure.objects[0]})`);
    addTrigger('target', 0.78, 'Path destination anchor');
  }
  if (tokenSet.has('between') || tokenSet.has('relate') || tokenSet.has('connect') || tokenSet.has('link')) {
    addTrigger('between', 0.92, 'Relational bridge cue');
    addTrigger('bridge', 0.9, 'Find connective path');
    addTrigger('intersect', 0.82, 'Find common hub');
  }
  if (tokenSet.has('cause') || tokenSet.has('reason') || tokenSet.has('makes') || tokenSet.has('make')) {
    addTrigger('cause', 0.88, 'Causal cue');
    addTrigger('effect', 0.8, 'Effect projection');
  }
  if (tokenSet.has('need') || tokenSet.has('require') || tokenSet.has('necessary') || tokenSet.has('must')) {
    addTrigger('must', 0.86, 'Necessity modal cue');
    addTrigger('require', 0.9, 'Dependency inspection');
    addTrigger('dependence', 0.84, 'Structural reliance lookup');
  }
  if (tokenSet.has('help') || tokenSet.has('allow') || tokenSet.has('enable') || tokenSet.has('can')) {
    addTrigger('enable', 0.86, 'Facilitative enabler');
    addTrigger('can', 0.82, 'Capability test');
  }

  // Live Active Awareness, Last Learned, Accumulated Disposition & Self-DAMP realization triggers inside System Mesh
  if (liveAwareness && (liveAwareness.formedConnections.length > 0 || liveAwareness.latestLearned)) {
    const modGain = Math.max(0, liveAwareness.selfDampModel.modulationGain);
    linguisticRulesFired.push(
      `Awareness Self-DAMP (+${(modGain * 100).toFixed(0)}% gain, ${liveAwareness.disposition.selfAnalysisCount} self-analyses, ${liveAwareness.formedConnections.length} formed link${liveAwareness.formedConnections.length === 1 ? '' : 's'})`
    );
    addTrigger(
      liveAwareness.autonomousSystemWord,
      Math.min(1, 0.54 + modGain * 0.88),
      'Active autonomous awareness signal inside System Mesh'
    );
    if (liveAwareness.latestLearned) {
      addTrigger('consolidate', 0.64, `Last learned: ${liveAwareness.latestLearned.learnedSummary}`);
      for (const c of liveAwareness.latestLearned.coreConcepts) {
        if (sysModel.wordMap[c]) {
          addTrigger(c, 0.62 * liveAwareness.latestLearned.confidence, 'Last learned concept');
        }
      }
    }
    if (liveAwareness.latestSelfAnalysis) {
      addTrigger(
        'reflect',
        0.58,
        `Self-analysis (${liveAwareness.latestSelfAnalysis.behavioralAdjustment}) → ${liveAwareness.latestSelfAnalysis.recommendedNextBehavior}`
      );
    }
    addTrigger(
      'bridge',
      Math.min(1, 0.52 + modGain * 0.78),
      'Self-DAMP realization bridge modulation'
    );
    for (const conn of liveAwareness.formedConnections.slice(-8)) {
      if (conn.sourceMesh === 'system' && sysModel.wordMap[conn.sourceWord]) {
        addTrigger(
          conn.sourceWord,
          Math.min(1, 0.56 + conn.resonanceScore * 0.36),
          `Formed awareness link (${conn.sourceWord}↔${conn.targetWord})`
        );
      }
      if (conn.targetMesh === 'system' && sysModel.wordMap[conn.targetWord]) {
        addTrigger(
          conn.targetWord,
          Math.min(1, 0.56 + conn.resonanceScore * 0.36),
          `Formed awareness link (${conn.sourceWord}↔${conn.targetWord})`
        );
      }
    }
  }

  // Propagate triggers across the System Mesh's own continuous-time exponential matrix e^(alpha A)
  const sysWordIndex: Record<string, number> = {};
  sysModel.words.forEach((w, idx) => {
    sysWordIndex[w.word] = idx;
  });

  const n = sysModel.words.length;
  const u0 = new Array(n).fill(0);
  triggers.forEach((info, word) => {
    const idx = sysWordIndex[word];
    if (idx !== undefined) u0[idx] = info.strength;
  });

  const propagated = [...u0];
  for (let i = 0; i < n; i++) {
    if (u0[i] === 0) continue;
    const row = sysModel.exponentialMatrix[i];
    if (!row) continue;
    for (let j = 0; j < n; j++) {
      // Combine forward propagation (u_i -> j) + symmetric rule resonance
      propagated[j] += u0[i] * row[j] * 0.85;
      const rev = sysModel.exponentialMatrix[j]?.[i] ?? 0;
      propagated[j] += u0[i] * rev * 0.25;
    }
  }

  const maxAct = Math.max(1e-6, ...propagated);
  const systemActivations: Record<string, number> = {};
  sysModel.words.forEach((w, idx) => {
    systemActivations[w.word] = Number((propagated[idx] / maxAct).toFixed(4));
  });

  // Compute steered 6-aspect weights and 4-POS weights from activated System words
  const aspectWeights = emptyAspectWeights();
  const posWeights = emptyPosWeights();
  sysModel.words.forEach((w) => {
    const act = systemActivations[w.word] ?? 0;
    if (act < 0.08) return;
    const meta = SYSTEM_META_MAP[w.word];
    if (!meta) return;
    ASPECT_ORDER.forEach((a) => {
      aspectWeights[a] += act * meta.aspectBias[a];
    });
    POS_ORDER.forEach((p) => {
      posWeights[p] += act * meta.posBias[p];
    });
  });

  const aspectSum = Math.max(1e-6, ASPECT_ORDER.reduce((acc, a) => acc + aspectWeights[a], 0));
  ASPECT_ORDER.forEach((a) => {
    aspectWeights[a] = Number((aspectWeights[a] / aspectSum).toFixed(4));
  });
  if (liveAwareness && (liveAwareness.formedConnections.length > 0 || liveAwareness.latestLearned)) {
    const blend =
      Math.min(
        0.22,
        0.06 +
          liveAwareness.formedConnections.length * 0.012 +
          (liveAwareness.disposition?.knowledgeCount ?? 0) * 0.012
      ) *
      (0.65 + liveAwareness.selfDampModel.selfAnchorCoherence * 0.45);
    let blendedSum = 0;
    ASPECT_ORDER.forEach((a) => {
      const dispVal =
        liveAwareness.disposition?.accumulatedAspectBias[a] ??
        liveAwareness.transformedAspectVector[a] ??
        aspectWeights[a];
      const learnedVal = liveAwareness.latestLearned?.aspectVector[a] ?? dispVal;
      const targetVal =
        0.5 * dispVal + 0.3 * learnedVal + 0.2 * (liveAwareness.transformedAspectVector[a] ?? dispVal);
      aspectWeights[a] = (1 - blend) * aspectWeights[a] + blend * targetVal;
      blendedSum += aspectWeights[a];
    });
    if (blendedSum > 0) {
      ASPECT_ORDER.forEach((a) => {
        aspectWeights[a] = Number((aspectWeights[a] / blendedSum).toFixed(4));
      });
    }
  }
  const posSum = Math.max(1e-6, POS_ORDER.reduce((acc, p) => acc + posWeights[p], 0));
  POS_ORDER.forEach((p) => {
    posWeights[p] = Number((posWeights[p] / posSum).toFixed(4));
  });

  const enactedPipeline = sysModel.words
    .filter((w) => {
      const meta = SYSTEM_META_MAP[w.word];
      return meta?.category === 'operator' && (systemActivations[w.word] ?? 0) >= 0.24;
    })
    .sort((a, b) => (systemActivations[b.word] ?? 0) - (systemActivations[a.word] ?? 0))
    .map((w) => ({
      word: w.word,
      behavior: SYSTEM_META_MAP[w.word].behavior,
      activation: systemActivations[w.word] ?? 0,
    }));

  // Build target-mesh document frequency map so dynamic definition grounding knows rare vs common words
  const defTokenDocFreq: Record<string, number> = {};
  targetMesh.words.forEach((w) => {
    const seen = new Set(w.definition.toLowerCase().split(/\s+/));
    seen.forEach((tok) => {
      defTokenDocFreq[tok] = (defTokenDocFreq[tok] ?? 0) + 1;
    });
  });

  // Ground parsed content terms onto ANY targetMesh dynamically
  const groundings: LexicalGroundingEntry[] = [];
  const anchoredRolePairs: Array<{ word: string; role: 'subject' | 'action' | 'object' | 'constraint' }> = [];
  const deferredCompositionWrappers: Array<{ word: string; role: 'subject' | 'action' | 'object' | 'constraint' }> = [];
  const ablatedSet = new Set<string>();
  let nextIsAblated = false;

  speechTokens.forEach((tok) => {
    if (tok.normal === 'without' || tok.normal === 'not' || tok.normal === 'no' || tok.normal === 'never') {
      nextIsAblated = true;
      return;
    }
    if (tok.normal === 'and' || tok.normal === 'or' || tok.normal === 'then' || tok.normal === 'because') {
      nextIsAblated = false;
      return;
    }
    if (tok.posTag === 'QuestionWord' || tok.posTag === 'Determiner' || tok.posTag === 'Modal') {
      return;
    }
    if (PURE_FILLER_TOKENS.has(tok.normal) || SYSTEM_FUNCTION_ONLY.has(tok.normal)) {
      return;
    }
    if (tok.posTag === 'Connector' && !['before', 'after', 'between'].includes(tok.normal)) {
      return;
    }

    const res = groundTokenOnAnyMesh(tok, targetMesh, defTokenDocFreq);
    if (!res || res.targets.length === 0) return;

    const assignedRole: LexicalGroundingEntry['clauseRole'] =
      res.isNegatedSuffix || nextIsAblated
        ? 'constraint'
        : tok.clauseRole === 'operator'
        ? 'object'
        : tok.clauseRole;

    if (!groundings.some((g) => g.sourceTerm === tok.normal)) {
      groundings.push({
        sourceTerm: tok.normal,
        lemma: tok.lemma,
        speechPos: tok.posTag,
        method: res.method,
        confidence: res.confidence,
        targets: res.targets,
        clauseRole: assignedRole,
      });
    }

    const primaryTarget = res.targets[0].word;
    if (primaryTarget !== 'not') {
      if (nextIsAblated || res.isNegatedSuffix) {
        ablatedSet.add(primaryTarget);
      }
      if (
        partsDetection.isPartsWhole &&
        (COMPOSITION_WRAPPER_STOPWORDS.has(tok.normal) ||
          COMPOSITION_WRAPPER_STOPWORDS.has(tok.lemma))
      ) {
        if (!deferredCompositionWrappers.some((p) => p.word === primaryTarget)) {
          deferredCompositionWrappers.push({ word: primaryTarget, role: assignedRole });
        }
      } else if (!anchoredRolePairs.some((p) => p.word === primaryTarget)) {
        anchoredRolePairs.push({ word: primaryTarget, role: assignedRole });
      }
    }
    nextIsAblated = false;
  });

  if (partsDetection.isPartsWhole && anchoredRolePairs.length === 0) {
    for (const item of deferredCompositionWrappers) {
      if (!anchoredRolePairs.some((p) => p.word === item.word)) {
        anchoredRolePairs.push(item);
      }
    }
  }

  // Filter out light generic predicate verbs ("make", "cause", "do", "have", "be", etc.)
  // whenever at least 2 richer domain anchors are already grounded in the utterance.
  const LIGHT_PREDICATE_VERBS = new Set([
    'be',
    'have',
    'do',
    'make',
    'cause',
    'create',
    'get',
    'give',
    'take',
    'use',
    'keep',
    'let',
    'put',
    'become',
    'go',
    'come',
  ]);
  const richAnchorCount = anchoredRolePairs.filter(
    (p) => !LIGHT_PREDICATE_VERBS.has(p.word)
  ).length;
  const filteredRolePairs =
    richAnchorCount >= 2
      ? anchoredRolePairs.filter((p) => !LIGHT_PREDICATE_VERBS.has(p.word))
      : anchoredRolePairs;

  // Order anchored concepts cleanly: subjects -> actions -> objects -> non-ablated constraints -> ablated
  const rolePriority: Record<string, number> = {
    subject: 0,
    action: 1,
    object: 2,
    constraint: 3,
  };
  filteredRolePairs.sort((a, b) => rolePriority[a.role] - rolePriority[b.role]);
  const anchoredSet = new Set(filteredRolePairs.map((p) => p.word));

  // DAMP Context Continuance: resolve anaphora, prior-turn references, and aspect modulation
  const priorRefResolution = resolvePriorExchangeReferences({
    rawQuestion,
    speechTokens,
    directAnchors: Array.from(anchoredSet),
    directAblated: Array.from(ablatedSet),
    targetMesh,
    priorContext: priorDampContext,
  });

  if (priorRefResolution.resolvedAnchorsFromPrior.length > 0) {
    priorRefResolution.resolvedAnchorsFromPrior.forEach((w) => anchoredSet.add(w));
    linguisticRulesFired.push(
      `DAMP Continuance: resolved ${priorRefResolution.referencesResolved.length} prior reference(s) → inherited [${priorRefResolution.resolvedAnchorsFromPrior.join(', ')}]`
    );
    addTrigger('relate', 0.88, 'DAMP prior-context entity relation');
  } else if (priorRefResolution.referencesResolved.length > 0) {
    linguisticRulesFired.push(
      `DAMP Continuity: linked [${priorRefResolution.referencesResolved.map((r) => r.matchedCue).join(', ')}] across prior exchange`
    );
  }

  if (priorRefResolution.resolvedAblatedFromPrior.length > 0) {
    priorRefResolution.resolvedAblatedFromPrior.forEach((w) => {
      ablatedSet.add(w);
      anchoredSet.add(w);
    });
  }

  if (priorDampContext && priorRefResolution.continuityBoost > 0.3) {
    let wSum = 0;
    const blend = Math.min(0.32, priorRefResolution.continuityBoost * 0.34);
    ASPECT_ORDER.forEach((a) => {
      aspectWeights[a] =
        (1 - blend) * aspectWeights[a] + blend * (priorRefResolution.modulatedAspectBias[a] ?? 0);
      wSum += aspectWeights[a];
    });
    if (wSum > 0) {
      ASPECT_ORDER.forEach((a) => {
        aspectWeights[a] = Number((aspectWeights[a] / wSum).toFixed(4));
      });
    }
  }

  // Target-mesh-agnostic fallback if utterance contained only abstract operators/interrogatives
  if (anchoredSet.size === 0) {
    const centralWords = [...targetMesh.words]
      .filter((w) => w.pos !== 'relator')
      .sort(
        (a, b) =>
          (targetMesh.signatures[b.word]?.stationaryCentrality ?? 0) -
          (targetMesh.signatures[a.word]?.stationaryCentrality ?? 0)
      );
    const preferKeywords =
      intent === 'spatial'
        ? ['place', 'world', 'earth', 'space', 'region']
        : intent === 'temporal'
        ? ['time', 'day', 'change', 'event', 'order']
        : intent === 'agent'
        ? ['person', 'mind', 'agent', 'subject', 'maker']
        : ['thing', 'truth', 'concept', 'meaning', 'system'];
    for (const kw of preferKeywords) {
      if (targetMesh.wordMap[kw]) anchoredSet.add(kw);
    }
    if (anchoredSet.size === 0) {
      centralWords.slice(0, 2).forEach((w) => anchoredSet.add(w.word));
    }
  }

  return {
    rawQuestion,
    normalizedTokens,
    speechTokens,
    clauseStructure,
    linguisticRulesFired,
    intent,
    intentLabel: INTENT_LABELS[intent],
    isNegated,
    hasComparison: hasCompareCue,
    hasConditional,
    hasCompositionCue: partsDetection.isPartsWhole,
    compositionSubject: partsDetection.subject,
    directSystemTriggers: Array.from(triggers.entries())
      .map(([word, info]) => ({ word, strength: info.strength, reason: info.reason }))
      .sort((a, b) => b.strength - a.strength),
    systemActivations,
    enactedPipeline,
    aspectWeights,
    posWeights,
    groundings,
    anchoredDefinitionalWords: Array.from(anchoredSet),
    ablatedDefinitionalWords: Array.from(ablatedSet),
    dampPriorReferences: priorRefResolution.referencesResolved,
    dampCarriedAnchors: priorRefResolution.resolvedAnchorsFromPrior,
  };
}

/**
 * Aspect-steered shortest path search across ANY target `RelationalMeshModel`.
 */
function findSteeredPath(
  targetMesh: RelationalMeshModel,
  from: string,
  to: string,
  aspectWeights: Record<AspectType, number>,
  ablatedWords: Set<string>,
  excludeDirectEdge = false,
  virtualEdges: Array<{
    source: string;
    target: string;
    aspect: AspectType;
    weight: number;
    connId: string;
  }> = [],
  traversedRealizedOut?: Array<{
    source: string;
    target: string;
    aspect: AspectType;
    connId: string;
  }>
): EnactedPath | null {
  if (from === to) return null;
  const dist: Record<string, number> = { [from]: 0 };
  const prev: Record<
    string,
    { node: string; aspect: AspectType; weight: number; connId?: string } | null
  > = {
    [from]: null,
  };
  const visited = new Set<string>();
  const queue: string[] = [from];

  const virtualBySource = new Map<
    string,
    Array<{ source: string; target: string; aspect: AspectType; weight: number; connId: string }>
  >();
  for (const ve of virtualEdges) {
    let list = virtualBySource.get(ve.source);
    if (!list) {
      list = [];
      virtualBySource.set(ve.source, list);
    }
    list.push(ve);
  }

  while (queue.length > 0) {
    queue.sort((a, b) => (dist[a] ?? Infinity) - (dist[b] ?? Infinity));
    const curr = queue.shift()!;
    if (curr === to) break;
    if (visited.has(curr)) continue;
    visited.add(curr);

    const outEdges = getOutEdgesForModel(targetMesh, curr);
    for (const edge of outEdges) {
      if (excludeDirectEdge && curr === from && edge.target === to) continue;
      if (ablatedWords.has(edge.target) && edge.target !== to) continue;
      const aspectBoost = 0.55 + (aspectWeights[edge.aspect] ?? 0.15) * 2.5;
      const stepCost = 1 / Math.max(0.05, edge.normalizedWeight * aspectBoost);
      const nextDist = (dist[curr] ?? Infinity) + stepCost;
      if (nextDist < (dist[edge.target] ?? Infinity)) {
        dist[edge.target] = nextDist;
        prev[edge.target] = { node: curr, aspect: edge.aspect, weight: edge.normalizedWeight };
        queue.push(edge.target);
      }
    }

    const vEdges = virtualBySource.get(curr);
    if (vEdges) {
      for (const ve of vEdges) {
        if (excludeDirectEdge && curr === from && ve.target === to) continue;
        if (ablatedWords.has(ve.target) && ve.target !== to) continue;
        const aspectBoost = 0.65 + (aspectWeights[ve.aspect] ?? 0.15) * 2.6;
        const stepCost = 1 / Math.max(0.06, ve.weight * aspectBoost);
        const nextDist = (dist[curr] ?? Infinity) + stepCost;
        if (nextDist < (dist[ve.target] ?? Infinity)) {
          dist[ve.target] = nextDist;
          prev[ve.target] = {
            node: curr,
            aspect: ve.aspect,
            weight: ve.weight,
            connId: ve.connId,
          };
          queue.push(ve.target);
        }
      }
    }
  }

  if (dist[to] === undefined || !prev[to]) return null;

  const nodes: string[] = [];
  const aspects: AspectType[] = [];
  let totalWeight = 1;
  let cursor: string | null = to;

  while (cursor) {
    nodes.unshift(cursor);
    const p: { node: string; aspect: AspectType; weight: number; connId?: string } | null | undefined =
      prev[cursor];
    if (p) {
      aspects.unshift(p.aspect);
      totalWeight *= p.weight;
      if (p.connId && traversedRealizedOut) {
        traversedRealizedOut.push({
          source: p.node,
          target: cursor,
          aspect: p.aspect,
          connId: p.connId,
        });
      }
      cursor = p.node;
    } else {
      cursor = null;
    }
  }

  if (nodes.length < 2) return null;
  return {
    from,
    to,
    nodes,
    aspects,
    weight: Number(totalWeight.toFixed(4)),
    steeredScore: Number((1 / Math.max(0.1, dist[to])).toFixed(4)),
  };
}

function summarizeDefinitionClause(targetMesh: RelationalMeshModel, word: string): string {
  const w = targetMesh.wordMap[word];
  if (!w) return word;
  return `"${w.definition}"`;
}

function formatEdgeChain(path: EnactedPath): string {
  const parts: string[] = [path.nodes[0]];
  for (let i = 0; i < path.aspects.length; i++) {
    parts.push(`--[${path.aspects[i]}]--> ${path.nodes[i + 1]}`);
  }
  return parts.join(' ');
}

function detectNotOppositions(
  targetMesh: RelationalMeshModel,
  anchors: string[]
): Array<{ word: string; negatedTarget: string; context: string; sourceAnchor?: string; opposedAnchor?: string }> {
  const results: Array<{
    word: string;
    negatedTarget: string;
    context: string;
    sourceAnchor?: string;
    opposedAnchor?: string;
  }> = [];
  const seen = new Set<string>();

  for (const w of anchors) {
    const obj = targetMesh.wordMap[w];
    if (!obj) continue;
    const toks = obj.definition.toLowerCase().split(/\s+/);
    for (let i = 0; i < toks.length - 1; i++) {
      if (toks[i] === 'not' && targetMesh.wordMap[toks[i + 1]]) {
        const key = `${w}:not:${toks[i + 1]}`;
        if (!seen.has(key)) {
          seen.add(key);
          results.push({
            word: w,
            negatedTarget: toks[i + 1],
            context: obj.definition,
          });
        }
      }
    }
    for (const anchor2 of anchors) {
      if (anchor2 === w) continue;
      const obj2 = targetMesh.wordMap[anchor2];
      if (!obj2) continue;
      if (obj.definition.toLowerCase().includes(`not ${anchor2}`)) {
        const key = `${w}:not:${anchor2}`;
        if (!seen.has(key)) {
          seen.add(key);
          results.push({ word: w, negatedTarget: anchor2, context: obj.definition });
        }
      }
    }
  }

  // Also detect 1-hop entailment oppositions across distinct anchors (e.g., fire->hot("not cold") vs freeze/ice->cold)
  const anchorNeighbors = new Map<string, Set<string>>();
  for (const a of anchors) {
    const set = new Set<string>([a]);
    targetMesh.edges.forEach((e) => {
      if (e.source === a && e.targetPos !== 'relator') {
        set.add(e.target);
      }
    });
    anchorNeighbors.set(a, set);
  }

  for (let i = 0; i < anchors.length; i++) {
    const a = anchors[i];
    const aDeps = anchorNeighbors.get(a);
    if (!aDeps) continue;
    for (const dep of aDeps) {
      const depDef = targetMesh.wordMap[dep]?.definition.toLowerCase() ?? '';
      const toks = depDef.split(/\s+/);
      for (let t = 0; t < toks.length - 1; t++) {
        if (toks[t] !== 'not') continue;
        const negTarget = toks[t + 1];
        if (!targetMesh.wordMap[negTarget]) continue;
        for (let j = 0; j < anchors.length; j++) {
          if (i === j) continue;
          const b = anchors[j];
          const bDeps = anchorNeighbors.get(b);
          if (bDeps?.has(negTarget) && !aDeps.has(negTarget)) {
            const key = `${dep}:not:${negTarget}:${a}:${b}`;
            if (!seen.has(key)) {
              seen.add(key);
              results.push({
                word: dep,
                negatedTarget: negTarget,
                context: depDef,
                sourceAnchor: a,
                opposedAnchor: b,
              });
            }
          }
        }
      }
    }
  }

  return results;
}

const ASPECT_MEANING_PHRASE: Record<AspectType, string> = {
  genus: 'categorical identity',
  actant: 'active participant or essential bearer',
  instrument: 'enabling mechanism or physical medium',
  modifier: 'observable quality or conditioning state',
  causal: 'generative impulse or resulting consequence',
  relator: 'situating boundary or structural condition',
};

const POS_SEMANTIC_ROLE: Record<PartOfSpeech, string> = {
  noun: 'concrete entity or medium',
  verb: 'active process or transformation',
  adjective: 'qualifying state or property',
  relator: 'connective relation or boundary',
};

const PRIMITIVE_CONCEPTUAL_ROLE: Record<RelationalPrimitiveId, string> = {
  presence: 'persistent central occupancy across the mesh',
  absence: 'structural boundary dependence where external completion is needed',
  division: 'conceptual differentiation across distinct semantic branches',
  union: 'integrative binding of participants into one coherent whole',
  duality: 'co-tension between shared kinship and directional difference',
  recursion: 'self-sustaining circular feedback across definitions',
  causation: 'outward generative drive producing downstream change',
  dependence: 'upstream reliance on foundational root concepts',
  reciprocity: 'mutual two-way reinforcement between coupled terms',
  hierarchy: 'vertical elevation linking foundational genera to specific instances',
  mediation: 'cross-class translation between entities, actions, and conditions',
  equivalence: 'structural mirroring with kindred concepts in the field',
};

function articleForEnglish(phrase: string): 'a' | 'an' {
  const clean = phrase.trim().toLowerCase();
  if (/^(uni|use|user|ut|eu)/.test(clean)) return 'a';
  return /^[aeiou]/.test(clean) ? 'an' : 'a';
}

function joinNaturalList(items: string[]): string {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
}

function quoteList(items: string[]): string {
  return joinNaturalList(items.map((w) => `"${w}"`));
}

function describeWordFromMesh(
  word: string,
  targetMesh: RelationalMeshModel,
  sig?: WordSignature
): string {
  const wObj = targetMesh.wordMap[word];
  const def = wObj?.definition ?? word;
  const topPrim = sig?.primitiveExpansion.rankedPrimitives[0];
  const outEdges = targetMesh.edges
    .filter((e) => e.source === word && e.target !== word && e.targetPos !== 'relator')
    .sort((a, b) => b.normalizedWeight - a.normalizedWeight)
    .slice(0, 2)
    .map((e) => `${e.aspect}->"${e.target}"`);
  return `"${word}" (${POS_META[wObj?.pos ?? 'noun'].label.toLowerCase()}: "${def}"${
    topPrim ? `, ${PRIMITIVE_META[topPrim].label.toLowerCase()}` : ''
  }${outEdges.length > 0 ? `, [${outEdges.join(', ')}]` : ''})`;
}

function describeRolePairDynamics(
  wordA: string,
  wordB: string,
  targetMesh: RelationalMeshModel
): string {
  const sigA = targetMesh.signatures[wordA];
  const sigB = targetMesh.signatures[wordB];
  const descA = describeWordFromMesh(wordA, targetMesh, sigA);
  const descB = describeWordFromMesh(wordB, targetMesh, sigB);
  const piA = sigA?.stationaryCentrality ?? 0;
  const piB = sigB?.stationaryCentrality ?? 0;
  const higherWord = piA >= piB ? wordA : wordB;
  const lowerWord = piA >= piB ? wordB : wordA;
  const piRatio = Math.min(piA, piB) > 1e-6 ? Math.max(piA, piB) / Math.min(piA, piB) : 1;
  const edgeBetween = targetMesh.edges.find(
    (e) => (e.source === wordA && e.target === wordB) || (e.source === wordB && e.target === wordA)
  );
  const bridgeTxt = edgeBetween
    ? `${edgeBetween.source} --[${edgeBetween.aspect}]--> ${edgeBetween.target}`
    : `centrality ${(Math.max(piA, piB) * 100).toFixed(2)}% ("${higherWord}") vs ${(
        Math.min(piA, piB) * 100
      ).toFixed(2)}% ("${lowerWord}", ratio ${piRatio.toFixed(2)}x)`;
  return `${descA} <-> ${descB} (${bridgeTxt}).`;
}

function describePathProgression(
  targetMesh: RelationalMeshModel,
  path: EnactedPath
): string {
  return path.nodes
    .map((node, i) => {
      const def = targetMesh.wordMap[node]?.definition;
      const asp = i < path.aspects.length ? ` --[${path.aspects[i]}]--> ` : '';
      return `${node}${def && (i === 0 || i === path.nodes.length - 1) ? ` ("${def}")` : ''}${asp}`;
    })
    .join('');
}

function buildAspectMeaningProfile(params: {
  parse: QuestionParseResult;
  targetMesh: RelationalMeshModel;
  anchors: string[];
  ablatedSet: Set<string>;
  ablationImpacts: Array<{ source: string; missing: string; aspect: AspectType }>;
  enactedPaths: EnactedPath[];
  sharedHubs: Array<{ word: string; pos: PartOfSpeech; combinedWeight: number }>;
  oppositions: Array<{
    word: string;
    negatedTarget: string;
    context: string;
    sourceAnchor?: string;
    opposedAnchor?: string;
  }>;
  a0: string;
  a1?: string;
  structuralInference?: StructuralInferenceReport;
  behaviorsFacilitation?: BehaviorFacilitationResult;
  identityResolution?: IdentityResolutionResult;
}): AspectMeaningProfile {
  const {
    parse,
    targetMesh,
    anchors,
    ablatedSet,
    ablationImpacts,
    enactedPaths,
    sharedHubs,
    oppositions,
    a0,
    a1,
    structuralInference,
    behaviorsFacilitation,
    identityResolution,
  } = params;

  const scopedMechs = structuralInference?.scopedMechanisms ?? [];
  const focusSet = new Set<string>([
    ...anchors,
    ...ablatedSet,
    ...scopedMechs.slice(0, 5).map((m) => m.word),
    ...sharedHubs.slice(0, 4).map((h) => h.word),
  ]);
  const anchorOrAblated = new Set<string>([...anchors, ...ablatedSet]);
  const genericTargets = new Set<string>(['thing', 'part', 'something', 'person']);

  const candidateEdgesByAspect: Record<
    AspectType,
    Array<AspectWitnessEdge & { priority: number }>
  > = {
    genus: [],
    actant: [],
    instrument: [],
    modifier: [],
    causal: [],
    relator: [],
  };

  for (const imp of ablationImpacts) {
    candidateEdgesByAspect[imp.aspect].push({
      source: imp.source,
      target: imp.missing,
      aspect: imp.aspect,
      priority: 10,
    });
  }

  for (const path of enactedPaths.slice(0, 3)) {
    for (let i = 0; i < path.aspects.length; i++) {
      const src = path.nodes[i];
      const tgt = path.nodes[i + 1];
      const asp = path.aspects[i];
      if (src && tgt && src !== tgt) {
        candidateEdgesByAspect[asp].push({
          source: src,
          target: tgt,
          aspect: asp,
          priority: 8,
        });
      }
    }
  }

  const primaryFocal = ablationImpacts[0]?.source ?? a0;
  const missingFocal = ablationImpacts[0]?.missing;

  for (const edge of targetMesh.edges) {
    if (edge.source === edge.target) continue;
    const bothFocused = focusSet.has(edge.source) && focusSet.has(edge.target);
    const touchesAnchor = anchorOrAblated.has(edge.source) || anchorOrAblated.has(edge.target);
    if (!bothFocused && !touchesAnchor) continue;
    const isGenericPenalty =
      edge.aspect !== 'genus' && (genericTargets.has(edge.target) || genericTargets.has(edge.source))
        ? -2
        : 0;
    const primaryBoost = edge.source === primaryFocal ? 3 : 0;
    const missingBoost =
      missingFocal && (edge.source === missingFocal || edge.target === missingFocal) ? 2.5 : 0;
    const priority = (bothFocused ? 6 : 4) + primaryBoost + missingBoost + isGenericPenalty;
    candidateEdgesByAspect[edge.aspect].push({
      source: edge.source,
      target: edge.target,
      aspect: edge.aspect,
      priority,
    });
  }

  const criticalAspects = new Set<AspectType>([
    ...ablationImpacts.map((imp) => imp.aspect),
    ...(enactedPaths[0]?.aspects ?? []),
  ]);

  const rawAspectEntries = ASPECT_ORDER.map((aspect) => {
    const seenEdge = new Set<string>();
    const witnessEdges = candidateEdgesByAspect[aspect]
      .sort((a, b) => b.priority - a.priority)
      .filter((e) => {
        const key = `${e.source}->${e.target}`;
        if (seenEdge.has(key)) return false;
        seenEdge.add(key);
        return true;
      })
      .slice(0, 3)
      .map(({ source, target, aspect: asp }) => ({ source, target, aspect: asp }));

    const steeredW = parse.aspectWeights[aspect] ?? 0;
    const dimW =
      structuralInference?.aspectDimensions.find((d) => d.aspect === aspect)?.weight ?? 0;
    const witnessBoost = witnessEdges.length > 0 ? 0.14 : 0;
    const criticalBoost = criticalAspects.has(aspect) ? 0.22 : 0;
    const combinedWeight = Number(
      Math.min(1, 0.48 * steeredW + 0.42 * dimW + witnessBoost + criticalBoost).toFixed(3)
    );

    return { aspect, weight: combinedWeight, witnessEdges };
  })
    .filter(
      (entry) =>
        criticalAspects.has(entry.aspect) ||
        entry.witnessEdges.length > 0 ||
        entry.weight >= 0.14
    )
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 5);

  const contextualAspectMeanings: ContextualAspectMeaning[] = rawAspectEntries.map(
    ({ aspect, weight, witnessEdges }) => {
      const meta = ASPECT_META[aspect];
      const witnessChains = witnessEdges
        .slice(0, 2)
        .map((e) => `${e.source} --[${aspect}]--> ${e.target} ("${targetMesh.wordMap[e.target]?.definition ?? e.target}")`)
        .join('; ');
      const linkedMechs = scopedMechs
        .filter(
          (m) =>
            m.incomingEnablers.some((e) => e.aspect === aspect) ||
            m.outgoingEffects.some((e) => e.aspect === aspect)
        )
        .map((m) => m.word)
        .slice(0, 3);
      const ablatedOnAspect = ablationImpacts.find((imp) => imp.aspect === aspect);
      const oppRef = oppositions[0];

      const contextualMeaning =
        witnessChains ||
        `"${a0}" (${targetMesh.wordMap[a0]?.definition ?? a0}) weighted ${(weight * 100).toFixed(0)}% on ${meta.label.toLowerCase()}.`;

      const relationParts: string[] = [
        `${meta.label}: ${meta.description}`,
        ablatedOnAspect
          ? `ablated "${ablatedOnAspect.missing}" from "${ablatedOnAspect.source}"`
          : linkedMechs.length > 0
          ? `mechs=${linkedMechs.join(', ')}`
          : '',
        oppRef ? `opp="${oppRef.word}"!="${oppRef.negatedTarget}"` : '',
      ].filter(Boolean);

      return {
        aspect,
        aspectLabel: meta.label,
        weight,
        intrinsicMeaning: meta.description,
        contextualMeaning,
        relatesToUnderstanding: `${relationParts.join(' · ')}.`,
        witnessEdges,
      };
    }
  );

  const behaviorPairs = behaviorsFacilitation?.aspectContext.dominantPairs ?? [];
  const prioritizedPairs = [
    ...behaviorPairs.filter((p) => p.fromAspect !== p.toAspect),
    ...behaviorPairs.filter((p) => p.fromAspect === p.toAspect),
  ];

  if (prioritizedPairs.length === 0 && structuralInference) {
    for (const dim of structuralInference.aspectDimensions.slice(0, 3)) {
      prioritizedPairs.push({
        fromAspect: dim.aspect,
        toAspect: dim.topCoupledTargetAspect,
        strength: dim.weight,
        relationalContext: describeAspectPairContext(dim.aspect, dim.topCoupledTargetAspect),
        governingBehavior: 'aspect',
        exemplarInterconnections: [],
      });
    }
  }

  const seenPairKeys = new Set<string>();
  const crossAspectRelations: CrossAspectMeaningRelation[] = [];

  for (const pair of prioritizedPairs) {
    const key = `${pair.fromAspect}->${pair.toAspect}`;
    if (seenPairKeys.has(key)) continue;
    seenPairKeys.add(key);

    const exemplar = pair.exemplarInterconnections[0]
      ? {
          source: pair.exemplarInterconnections[0].sourceWord,
          target: pair.exemplarInterconnections[0].targetWord,
        }
      : null;
    const exText = exemplar ? ` ("${exemplar.source}" -> "${exemplar.target}")` : '';
    const govDef = behaviorsFacilitation?.activatedBehaviors.find(
      (b) => b.word === pair.governingBehavior
    )?.role;

    const mutualMeaningSynthesis = `[${pair.governingBehavior}${govDef ? `: ${govDef}` : ''}] ${
      pair.fromAspect
    } (${ASPECT_META[pair.fromAspect].label.toLowerCase()}) -> ${pair.toAspect} (${ASPECT_META[
      pair.toAspect
    ].label.toLowerCase()})${exText}, strength ${(pair.strength * 100).toFixed(0)}%.`;

    crossAspectRelations.push({
      fromAspect: pair.fromAspect,
      toAspect: pair.toAspect,
      strength: pair.strength,
      governingBehavior: pair.governingBehavior,
      relationalDynamicLabel: pair.relationalContext,
      mutualMeaningSynthesis,
      exemplarLink: exemplar,
    });

    if (crossAspectRelations.length >= 4) break;
  }

  const topM0 = contextualAspectMeanings[0];
  const topCross = crossAspectRelations[0];
  const idGapNote =
    identityResolution && ablationImpacts.length > 0
      ? ` Identity=${(identityResolution.overallCoherence * 100).toFixed(0)}% (${identityResolution.objectiveVerdictLabel}).`
      : '';

  const unifiedAspectMeaningNarrative = topM0
    ? `${topM0.aspect} (${(topM0.weight * 100).toFixed(0)}%): ${topM0.contextualMeaning}${
        topCross ? ` | ${topCross.mutualMeaningSynthesis}` : ''
      }${idGapNote}`
    : `${a0}${a1 ? ` <-> ${a1}` : ''} resolved across mesh aspects.`;

  return {
    contextualAspectMeanings,
    crossAspectRelations,
    unifiedAspectMeaningNarrative,
  };
}

function buildSimpleTextAnswer(params: {
  targetMesh: RelationalMeshModel;
  anchors: string[];
  enactedPaths: EnactedPath[];
  sharedHubs: Array<{ word: string; pos: PartOfSpeech; combinedWeight: number }>;
  oppositions: Array<{
    word: string;
    negatedTarget: string;
    context: string;
    sourceAnchor?: string;
    opposedAnchor?: string;
  }>;
  a0: string;
  a1?: string;
  speechRealization?: SpeechRealizationResult;
  liveAwareness?: LiveAwarenessCognitionContext | null;
  traversedRealizedEdges?: AwarenessEnactmentImpact['traversedRealizedEdges'];
  partsWholeBreakdown?: PartsWholeBreakdown;
}): string {
  const {
    targetMesh,
    anchors,
    enactedPaths,
    sharedHubs,
    oppositions,
    a0,
    a1,
    speechRealization,
    liveAwareness,
    partsWholeBreakdown,
  } = params;

  if (partsWholeBreakdown && partsWholeBreakdown.parts.length > 0) {
    const partNames = partsWholeBreakdown.parts.map((p) => p.name.toLowerCase()).slice(0, 5);
    const base = speechRealization?.statement?.trim();
    const capSubj = partsWholeBreakdown.subject.trim().replace(/^[a-z]/, (c) => c.toUpperCase());
    const partsClause = `${capSubj} integrates ${joinNaturalList(partNames)} as its core parts.`;
    const wholeClause = partsWholeBreakdown.criticalDependency
      ? partsWholeBreakdown.criticalDependency.replace(/"/g, '')
      : '';
    return [base, partsClause, wholeClause].filter(Boolean).join(' ').trim();
  }

  const baseStatement = speechRealization?.statement?.trim() ?? '';
  if (baseStatement) {
    // Weave relevant learned awareness insight in clean natural prose only when not already included
    const lowerBase = baseStatement.toLowerCase();
    const additions: string[] = [];

    if (
      oppositions[0] &&
      !lowerBase.includes(oppositions[0].negatedTarget.toLowerCase()) &&
      !lowerBase.includes(oppositions[0].word.toLowerCase())
    ) {
      additions.push(`In polarity terms, ${oppositions[0].word} contrasts with ${oppositions[0].negatedTarget}.`);
    }

    if (liveAwareness?.latestLearned) {
      const lrn = liveAwareness.latestLearned;
      const isRelevant = lrn.coreConcepts.some((c) => anchors.includes(c));
      const cleanSummary = lrn.learnedSummary.replace(/["[\]]/g, '').trim();
      if (
        isRelevant &&
        cleanSummary &&
        !cleanSummary.includes('-->') &&
        !lowerBase.includes(cleanSummary.toLowerCase().slice(0, 24))
      ) {
        additions.push(cleanSummary.endsWith('.') ? cleanSummary : `${cleanSummary}.`);
      }
    }

    return [baseStatement, ...additions].filter(Boolean).join(' ').trim();
  }

  // Fallback strictly in clean natural English if speechRealization is omitted
  const hubWords = sharedHubs
    .slice(0, 3)
    .map((h) => h.word)
    .filter((w) => w !== 'thing' && w !== 'something');
  const fallbackParts: string[] = [];
  if (enactedPaths[0] && enactedPaths[0].nodes.length >= 2) {
    fallbackParts.push(`${a0} relates through ${joinNaturalList(enactedPaths[0].nodes)}.`);
  } else if (targetMesh.wordMap[a0]) {
    fallbackParts.push(`${a0} connects with ${joinNaturalList(hubWords.length > 0 ? hubWords : [a1 ?? a0])}.`);
  }
  return fallbackParts.join(' ').trim() || `${a0} resolves within the active mesh.`;
}

function buildConsolidatedMeaning(params: {
  parse: QuestionParseResult;
  targetMesh: RelationalMeshModel;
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
  structuralInference?: StructuralInferenceReport;
  behaviorsFacilitation?: BehaviorFacilitationResult;
  identityResolution?: IdentityResolutionResult;
  speechRealization?: SpeechRealizationResult;
  dampProfile?: DampProfileResult;
  liveAwareness?: LiveAwarenessCognitionContext | null;
  traversedRealizedEdges?: AwarenessEnactmentImpact['traversedRealizedEdges'];
  partsWholeBreakdown?: PartsWholeBreakdown;
  predicateContextSignature?: ContextualPredicateSignature | null;
}): ConsolidatedMeaning {
  const {
    parse,
    targetMesh,
    anchors,
    ablatedSet,
    ablationImpacts,
    enactedPaths,
    sharedHubs,
    returnCycle,
    oppositions,
    structuralInference,
    behaviorsFacilitation,
    identityResolution,
    speechRealization,
    dampProfile,
    liveAwareness,
    traversedRealizedEdges = [],
    partsWholeBreakdown,
    predicateContextSignature,
  } = params;

  const bestPath = enactedPaths[0];
  const topHubWords = sharedHubs.slice(0, 3).map((h) => h.word);

  const primaryOpp =
    oppositions.find((op) => anchors.includes(op.negatedTarget) || (op.sourceAnchor && op.opposedAnchor));
  const useOppPair = Boolean(primaryOpp?.sourceAnchor && primaryOpp?.opposedAnchor);
  const a0 =
    ablationImpacts[0]?.source ??
    (useOppPair ? primaryOpp?.sourceAnchor : undefined) ??
    bestPath?.from ??
    anchors[0] ??
    'thing';
  const a1 =
    ablationImpacts[0]?.missing ??
    (useOppPair ? primaryOpp?.opposedAnchor : undefined) ??
    bestPath?.to ??
    anchors.find((w) => w !== a0);

  const sig0 = targetMesh.signatures[a0];
  const sig1 = a1 ? targetMesh.signatures[a1] : undefined;

  const firstPrim0 = sig0?.primitiveExpansion.rankedPrimitives[0];
  const firstPrim1 = sig1?.primitiveExpansion.rankedPrimitives[0];

  let roleDynamics = '';
  if (a0 && a1 && sig0 && sig1) {
    roleDynamics = describeRolePairDynamics(a0, a1, targetMesh);
  } else if (a0 && sig0) {
    roleDynamics = `${describeWordFromMesh(a0, targetMesh, sig0)} -> ${
      topHubWords.length > 0 ? quoteList(topHubWords) : 'closed loop'
    }.`;
  } else {
    roleDynamics = `${a0} (${targetMesh.wordMap[a0]?.definition ?? a0}).`;
  }

  const topBehavior = behaviorsFacilitation?.activatedBehaviors[0];
  const topSig = behaviorsFacilitation?.storedSignaturesApplied[0];
  const conceptualPattern = `${speechRealization?.clauseFrame ?? 'relational'} · ${
    topSig?.name ?? topBehavior?.word ?? parse.intentLabel
  }`;

  const headline =
    partsWholeBreakdown && partsWholeBreakdown.parts.length > 0
      ? partsWholeBreakdown.summaryOfWhole
      : speechRealization?.statement || `${a0}: "${targetMesh.wordMap[a0]?.definition ?? a0}"`;

  const synSegments: string[] = [];
  if (bestPath) {
    synSegments.push(describePathProgression(targetMesh, bestPath));
  } else if (a0 && targetMesh.wordMap[a0]) {
    synSegments.push(`"${a0}" = "${targetMesh.wordMap[a0].definition}"`);
  }
  if (a1 && targetMesh.wordMap[a1]) {
    synSegments.push(`"${a1}" = "${targetMesh.wordMap[a1].definition}"`);
  }
  if (ablationImpacts.length > 0) {
    const imp = ablationImpacts[0];
    synSegments.push(`Ablated edge: ${imp.source} --[${imp.aspect}]--> ${imp.missing}`);
  }
  if (primaryOpp) {
    synSegments.push(
      `Opposition: "${primaryOpp.word}" ("${targetMesh.wordMap[primaryOpp.word]?.definition ?? ''}") != "${primaryOpp.negatedTarget}"`
    );
  }
  if (topHubWords.length > 0) {
    synSegments.push(`Shared hubs: ${topHubWords.join(', ')}`);
  }
  let synthesis = synSegments.join(' · ') + '.';

  const pillars: RelationshipMeaningPillar[] = [];

  pillars.push({
    label: 'Mesh Synthesis Principle',
    summary: headline,
    structuralBasis: `${conceptualPattern}${
      topHubWords.length > 0 ? ` · Hubs: ${topHubWords.join(', ')}` : ''
    }`,
  });

  // Pillar 2: Class & Aspect Synthesis
  if (ablationImpacts.length > 0) {
    const imp = ablationImpacts[0];
    pillars.push({
      label: 'Class & Aspect Dependency',
      summary: `${imp.source} --[${imp.aspect}]--> ${imp.missing} (ablated "${imp.missing}" from "${imp.source}").`,
      structuralBasis: `${imp.source} --[${imp.aspect}]--> ${imp.missing} (ablated)`,
    });
  } else if (bestPath) {
    const classChain = bestPath.nodes
      .map((node) => POS_META[targetMesh.wordMap[node]?.pos ?? 'noun'].short)
      .join('->');
    const aspectChain = Array.from(new Set(bestPath.aspects))
      .map((asp) => `${asp} (${ASPECT_META[asp].label.toLowerCase()})`)
      .join(', ');
    pillars.push({
      label: 'Class & Aspect Synthesis',
      summary: `${classChain}: ${describePathProgression(targetMesh, bestPath)} [${aspectChain}].`,
      structuralBasis: `${bestPath.nodes.join(' -> ')} · Score ${bestPath.steeredScore.toFixed(2)}`,
    });
  } else {
    const topSteeredAspects = [...ASPECT_ORDER]
      .sort((x, y) => (parse.aspectWeights[y] ?? 0) - (parse.aspectWeights[x] ?? 0))
      .slice(0, 2);
    pillars.push({
      label: 'Class & Aspect Synthesis',
      summary: `${topSteeredAspects
        .map((a) => `${a} (${((parse.aspectWeights[a] ?? 0) * 100).toFixed(0)}%)`)
        .join(', ')} around "${a0}".`,
      structuralBasis: topSteeredAspects
        .map((a) => `${a} ${((parse.aspectWeights[a] ?? 0) * 100).toFixed(0)}%`)
        .join(' · '),
    });
  }

  if (sig0) {
    const exp0 = sig0.primitiveExpansion;
    const pTop1 = exp0.rankedPrimitives[0];
    const pTop2 = exp0.rankedPrimitives[1];
    const agencyAxis = exp0.polarityAxes.find((ax) => ax.id === 'agency');
    const topoAxis = exp0.polarityAxes.find((ax) => ax.id === 'topology');
    const activeAxis =
      (agencyAxis?.tension ?? 0) >= (topoAxis?.tension ?? 0) ? agencyAxis : topoAxis;

    const comparisonClause =
      a1 && sig1 && firstPrim1
        ? ` | "${a1}" -> ${PRIMITIVE_META[firstPrim1].label.toLowerCase()} (${Math.round(
            sig1.primitiveExpansion.primitives[firstPrim1].score * 100
          )}%)`
        : '';

    pillars.push({
      label: 'Primitive & Polarity Balance',
      summary: `"${a0}" (${exp0.relationalArchetype}): ${PRIMITIVE_META[pTop1].label.toLowerCase()} (${Math.round(
        exp0.primitives[pTop1].score * 100
      )}%) + ${PRIMITIVE_META[pTop2].label.toLowerCase()} (${Math.round(
        exp0.primitives[pTop2].score * 100
      )}%)${activeAxis ? ` | ${activeAxis.synthesis}` : ''}${comparisonClause}.`,
      structuralBasis: `${PRIMITIVE_META[pTop1].short} ${Math.round(
        exp0.primitives[pTop1].score * 100
      )}% · ${PRIMITIVE_META[pTop2].short} ${Math.round(
        exp0.primitives[pTop2].score * 100
      )}% · ${DEPENDENCY_DIM_META[exp0.dominantDimension].short}`,
    });
  }

  const loopWord = a0;
  const loopCycle = targetMesh.signatures[loopWord]?.shortestCycle ?? returnCycle;
  const reliantRoots = sig0?.reliantPrimitives.slice(0, 3).map((r) => r.word) ?? [];
  pillars.push({
    label: 'Grounding & Loop Closure',
    summary: `${
      topHubWords.length > 0 ? `Hubs: ${quoteList(topHubWords)}` : `Roots: ${quoteList(reliantRoots)}`
    }${loopCycle.length >= 2 ? ` | Cycle: ${loopCycle.join(' -> ')}` : ''}.`,
    structuralBasis:
      loopCycle.length >= 2
        ? `Cycle (${loopCycle.length - 1} hops): ${loopCycle.join(' -> ')}`
        : `Roots: ${reliantRoots.join(', ') || 'closed field'}`,
  });

  // Travel deeper into in-scope mechanism workings & multi-order exponential interactive factors
  if (structuralInference && structuralInference.scopedMechanisms.length > 0) {
    const mechs = structuralInference.scopedMechanisms;
    const bridgeTargetHint = ablationImpacts[0]
      ? targetMesh.edges
          .filter(
            (e) =>
              e.source === ablationImpacts[0].source &&
              e.target !== ablationImpacts[0].missing &&
              e.targetPos === 'verb'
          )
          .map((e) => e.target)
          .slice(0, 3)
      : [];
    // Prefer the explicit bridged process verb in synthesis order first (e.g. "refract", then "focus")
    const leadMech =
      bridgeTargetHint.map((w) => mechs.find((m) => m.word === w)).find((m): m is NonNullable<typeof m> => Boolean(m)) ??
      mechs.find(
        (m) =>
          (m.pos === 'verb' || m.roleLabel.includes('Transducer')) &&
          !anchors.includes(m.word) &&
          (synthesis.includes(`"${m.word}"`) || headline.includes(`"${m.word}"`))
      ) ??
      mechs.find((m) => m.pos === 'verb' || m.roleLabel.includes('Transducer')) ??
      mechs[0];
    const companionMech =
      bridgeTargetHint
        .filter((w) => w !== leadMech.word)
        .map((w) => mechs.find((m) => m.word === w))
        .find((m): m is NonNullable<typeof m> => Boolean(m)) ??
      mechs.find(
        (m) =>
          m.word !== leadMech.word &&
          (m.roleLabel.includes('Transducer') || m.pos === 'noun') &&
          (m.ablationImpact !== null || m.peakOrder >= 2 || synthesis.includes(`"${m.word}"`))
      );

    const factors = structuralInference.exponentialFactors;
    const higherFactors = factors
      .filter((f) => f.word !== leadMech.word && f.word !== companionMech?.word && f.peakOrder >= 2)
      .slice(0, 4)
      .map((f) => `"${f.word}" (k=${f.peakOrder})`);
    const directFactors = factors
      .filter((f) => f.word !== leadMech.word && f.word !== companionMech?.word && f.peakOrder === 1)
      .slice(0, 4)
      .map((f) => `"${f.word}"`);

    const depthClauseParts: string[] = [leadMech.inScopeMechanics];
    if (leadMech.ablationImpact) {
      depthClauseParts.push(leadMech.ablationImpact);
    }
    if (companionMech) {
      depthClauseParts.push(companionMech.inScopeMechanics);
    }
    if (directFactors.length > 0 || higherFactors.length > 0) {
      depthClauseParts.push(
        `Across the wider e^(αA) exponential interactive field, ${
          directFactors.length > 0 ? `direct drivers (${directFactors.join(', ')})` : 'local conduits'
        }${
          higherFactors.length > 0
            ? ` co-couple with higher-order factors (${higherFactors.join(', ')})`
            : ''
        } to sustain the full contextual circuit.`
      );
    }

    synthesis = `${synthesis} ${depthClauseParts.join(' ')}`;

    pillars.push({
      label: 'In-Scope Mechanisms & Exponential Factors',
      summary: `${leadMech.inScopeMechanics}${
        companionMech ? ` ${companionMech.inScopeMechanics}` : ''
      }${
        higherFactors.length > 0
          ? ` Multi-order e^(αA) interactive factors active here span ${[
              ...directFactors.slice(0, 3),
              ...higherFactors.slice(0, 3),
            ].join(', ')}.`
          : ''
      }`,
      structuralBasis: `Mechanisms: ${mechs
        .slice(0, 4)
        .map((m) => `${m.word}[k=${m.peakOrder}]`)
        .join(' · ')}`,
    });
  }

  // Leverage DAMP connective algorithmic profile inside Meaning Consolidation when deemed relevant
  if (
    dampProfile?.relevance.isRelevant &&
    dampProfile.relevance.appliedToOutputs.includes('meaning')
  ) {
    const { relevance, contextContinuance, componentRelativities } = dampProfile;
    const bridge = relevance.dominantBridge;
    const idComp = componentRelativities.find((c) => c.meshId === 'identity');
    const leadRef = contextContinuance.referencesResolved[0];
    const deltaVal = relevance.coherenceDeltaVsPrior;
    const deltaTxt = `${deltaVal >= 0 ? '+' : ''}${(deltaVal * 100).toFixed(0)}%`;

    if (leadRef) {
      synthesis = `${synthesis} Through DAMP context continuance (${(
        contextContinuance.continuityScore * 100
      ).toFixed(0)}%), this extends Turn ${leadRef.priorTurnIndex + 1} ("${
        leadRef.carriedIdentityEntity
      }") into "${idComp?.focusNode ?? a0}" (${
        Math.abs(deltaVal) >= 0.01 ? `Δcoherence ${deltaTxt}, ` : ''
      }preserving ${quoteList(leadRef.carriedAnchors.slice(0, 2))}).`;
      roleDynamics = `${roleDynamics} Across the active 6-mesh DAG, ${bridge.fromMesh}[${
        bridge.fromNode
      }] couples into ${bridge.toMesh}[${bridge.toNode}] via "${bridge.dampOperator}" (${(
        bridge.weight * 100
      ).toFixed(0)}% Identity relativity).`;
    } else {
      roleDynamics = `${roleDynamics} Under DAMP modulation (${(
        relevance.relevanceScore * 100
      ).toFixed(0)}% relevant), ${bridge.fromMesh}[${bridge.fromNode}] —(${
        bridge.dampOperator
      })→ ${bridge.toMesh}[${bridge.toNode}] aligns ${(bridge.weight * 100).toFixed(
        0
      )}% relative to "${idComp?.focusNode ?? a0}" without cycles.`;
    }
  }

  // Compute Relational Aspect Meaning & Cross-Aspect Relativity comprehension
  const aspectMeaningProfile = buildAspectMeaningProfile({
    parse,
    targetMesh,
    anchors,
    ablatedSet,
    ablationImpacts,
    enactedPaths,
    sharedHubs,
    oppositions,
    a0,
    a1,
    structuralInference,
    behaviorsFacilitation,
    identityResolution,
  });

  if (aspectMeaningProfile.contextualAspectMeanings.length > 0) {
    const topTwo = aspectMeaningProfile.contextualAspectMeanings.slice(0, 2);
    const topCross = aspectMeaningProfile.crossAspectRelations[0];
    synthesis = `${synthesis} ${aspectMeaningProfile.unifiedAspectMeaningNarrative}`;
    pillars.push({
      label: 'Relational Aspect Meanings & Cross-Aspect Relativity',
      summary: `${topTwo.map((m) => `[${m.aspect}] ${m.relatesToUnderstanding}`).join(' ')}${
        topCross ? ` ${topCross.mutualMeaningSynthesis}` : ''
      }`,
      structuralBasis: `${aspectMeaningProfile.contextualAspectMeanings
        .slice(0, 4)
        .map((m) => `${m.aspect} ${(m.weight * 100).toFixed(0)}%`)
        .join(' · ')}${
        topCross ? ` | ${topCross.fromAspect}→${topCross.toAspect} [${topCross.governingBehavior}]` : ''
      }`,
    });
  }

  // Incorporate Live Awareness Realizations, Last Learned Knowledge & Self-Analysis Disposition into Meaning Consolidation
  if (liveAwareness && (liveAwareness.formedConnections.length > 0 || liveAwareness.latestLearned)) {
    const recentConns = liveAwareness.formedConnections.slice(-3);
    const linkLabels = recentConns
      .map((c) => `${c.sourceMesh}:${c.sourceWord} ↔ ${c.targetMesh}:${c.targetWord}`)
      .join(', ');
    const gainPct = Math.round(liveAwareness.selfDampModel.modulationGain * 100);
    const lrn = liveAwareness.latestLearned;
    const disp = liveAwareness.disposition;
    const sa = liveAwareness.latestSelfAnalysis;
    if (recentConns.length > 0) {
      synthesis = `${synthesis} Across ${liveAwareness.formedConnections.length} memory-formed awareness link(s) modeled inside ${liveAwareness.selfDampModel.dimensionalSpan}D Self-DAMP (+${gainPct}% modulation gain), live realization paths (${linkLabels}) reinforce this synthesis.`;
      pillars.push({
        label: 'Memory Realizations & Self-DAMP Impact',
        summary: `Active thinking formed ${liveAwareness.formedConnections.length} multidimensional connection(s) across ${liveAwareness.selfDampModel.dimensionalSpan} dimensions (${Math.round(liveAwareness.selfDampModel.selfAnchorCoherence * 100)}% self-coherence), steering aspect weights and path selection via ${linkLabels}.`,
        structuralBasis: `Self-DAMP Gain +${gainPct}% · Traversed Virtual Links: ${traversedRealizedEdges.length} · Focus: ${liveAwareness.autonomousSystemWord} / ${liveAwareness.autonomousBehWord}`,
      });
    }
    if (lrn || sa) {
      synthesis = `${synthesis}${lrn ? ` Responding from last learned lesson ("${lrn.learnedSummary}"),` : ''} ${disp.epistemicPosture} disposition (${disp.knowledgeCount} learned insights, ${disp.selfAnalysisCount} accumulated self-analyses) steers behavior "${sa?.recommendedNextBehavior ?? liveAwareness.autonomousBehWord}".`;
      pillars.push({
        label: 'Last Learned Lesson & Self-Analysis Disposition',
        summary: `${lrn ? `Last learned: ${lrn.learnedSummary}. ` : ''}${sa ? sa.finding : disp.dispositionNarrative}`,
        structuralBasis: `Posture: ${disp.epistemicPosture} · Next Behavior: ${sa?.recommendedNextBehavior ?? liveAwareness.autonomousBehWord} · Score: ${Math.round(disp.cumulativeSelfAnalysisScore * 100)}%`,
      });
    }
  }

  // Incorporate matched scientific, philosophical, logical & cybernetic correlated connections
  const correlatedMatches = findCorrelatedKnowledgeForAnchors(anchors, 2);
  if (correlatedMatches.length > 0) {
    const topMatch = correlatedMatches[0];
    const leadPair = topMatch.matchedPairs[0];
    if (leadPair) {
      synthesis = `${synthesis} Correlated knowledge mapping (${topMatch.entry.title}) connects ${leadPair.source} ↔ ${leadPair.target}: ${leadPair.scientificPrinciple}`;
    }
    const crossList = topMatch.crossMeshTargets
      .slice(0, 3)
      .map((t) => `${t.meshId}:${t.sourceWord}→${t.targetWord}`)
      .join(' · ');
    pillars.push({
      label: 'Correlated Scientific & Philosophical Mapping',
      summary: correlatedMatches
        .map((m) => {
          const p = m.matchedPairs[0];
          return `${m.entry.title}${p ? ` [${p.source} ↔ ${p.target}: ${p.relationLabel}]` : ''} — ${m.entry.summary}`;
        })
        .join(' '),
      structuralBasis: `Domain: ${topMatch.entry.domain} · Source: ${topMatch.entry.sourceAttribution}${crossList ? ` · Cross-Mesh: ${crossList}` : ''}`,
    });
  }

  if (partsWholeBreakdown) {
    pillars.push({
      label: 'Parts-to-Whole Integration',
      summary: `${partsWholeBreakdown.parts
        .map((p) => `${p.name} (${p.role}): ${p.functionalContribution}`)
        .join(' ')} ${partsWholeBreakdown.criticalDependency}`,
      structuralBasis: `${partsWholeBreakdown.parts.length} parts · ${partsWholeBreakdown.parts
        .map((p) => p.name)
        .join(' ↔ ')}`,
    });
  }

  if (predicateContextSignature && predicateContextSignature.verdict !== 'indeterminate') {
    const medNames = predicateContextSignature.mediators
      .map((m) => `${m.word} (${m.role})`)
      .join(', ');
    pillars.push({
      label: 'POS × Aspect Predicate Signature',
      summary: `${predicateContextSignature.plainEnglishVerdict}${
        medNames ? ` Mediators: ${medNames}.` : ''
      }`,
      structuralBasis: `${predicateContextSignature.predicatePosAspectSignature} · Subject ${Math.round(
        predicateContextSignature.scores.subjectCapability * 100
      )}% · Receptivity ${Math.round(
        predicateContextSignature.scores.objectReceptivity * 100
      )}%`,
    });
  }

  const simpleAnswer = buildSimpleTextAnswer({
    targetMesh,
    anchors,
    enactedPaths,
    sharedHubs,
    oppositions,
    a0,
    a1,
    speechRealization,
    liveAwareness,
    traversedRealizedEdges,
    partsWholeBreakdown,
  });

  return {
    conceptualPattern,
    headline,
    synthesis,
    roleDynamics,
    simpleAnswer,
    pillars,
    aspectMeaningProfile,
  };
}

function getSpeechRuleChainFromMesh(
  speechModel: RelationalMeshModel,
  behaviorWord: string,
  extraAnchors: string[]
): string[] {
  const start = speechModel.wordMap[behaviorWord]
    ? behaviorWord
    : extraAnchors.find((w) => speechModel.wordMap[w]) ?? 'signature';

  const chain: string[] = [start];
  const seen = new Set<string>([start]);
  let cursor = start;

  for (let step = 0; step < 7; step++) {
    const nextEdge = speechModel.edges
      .filter((e) => e.source === cursor && !seen.has(e.target))
      .sort((a, b) => b.normalizedWeight - a.normalizedWeight)[0];
    if (!nextEdge) break;
    chain.push(nextEdge.target);
    seen.add(nextEdge.target);
    cursor = nextEdge.target;
  }

  for (const extra of extraAnchors) {
    if (speechModel.wordMap[extra] && !seen.has(extra) && chain.length < 10) {
      chain.push(extra);
      seen.add(extra);
    }
  }
  return chain;
}

function getResolutionDirectiveFromMesh(
  sig: StoredOperationSignature,
  speechModel: RelationalMeshModel,
  anchors: string[],
  ruleChain: string[]
): string {
  const topCouple = sig.aspectCoupleProfile?.[0];
  const bridgeDef = speechModel.wordMap[sig.behaviorWord]?.definition ?? sig.name;
  const anchorPair = anchors.slice(0, 2).join(' -> ') || 'mesh';
  return `${sig.name} [${anchorPair}] (${
    topCouple ? `${topCouple.from}->${topCouple.to}` : `k=${sig.preferredOrder}`
  }): ${bridgeDef} | Speech: ${ruleChain.slice(0, 5).join(' -> ')}`;
}

/**
 * Computes explicit directed multi-hop pathings inside the closed System Mesh
 * connecting live question triggers -> Behaviors signature bridge nodes -> resolution/Speech gates.
 */
export function computeSystemToBehaviorPathings(params: {
  parse: QuestionParseResult;
  sysModel: RelationalMeshModel;
  selectedSignatures: StoredOperationSignature[];
  effectiveAspectWeights: Record<AspectType, number>;
  ablatedSet: Set<string>;
  liveAwareness?: LiveAwarenessCognitionContext | null;
  speechModel?: RelationalMeshModel;
}): SystemBehaviorPathing[] {
  const {
    parse,
    sysModel,
    selectedSignatures,
    effectiveAspectWeights,
    ablatedSet,
    liveAwareness,
    speechModel = getDefaultSpeechMesh(),
  } = params;

  const topActiveSysWord =
    Object.entries(parse.systemActivations)
      .filter(([w]) => Boolean(sysModel.wordMap[w]))
      .sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'why';

  const virtualSysEdges = liveAwareness
    ? liveAwareness.formedConnections
        .filter(
          (c) =>
            c.sourceMesh === 'system' &&
            c.targetMesh === 'system' &&
            sysModel.wordMap[c.sourceWord] &&
            sysModel.wordMap[c.targetWord]
        )
        .flatMap((c) => [
          {
            source: c.sourceWord,
            target: c.targetWord,
            aspect: c.sourceAspect,
            weight: 0.45 + c.dimensionalSpanScore * 0.45,
            connId: c.id,
          },
          {
            source: c.targetWord,
            target: c.sourceWord,
            aspect: c.targetAspect,
            weight: 0.45 + c.dimensionalSpanScore * 0.45,
            connId: c.id,
          },
        ])
    : [];

  const candidateTriggers = Array.from(
    new Set([
      ...(ablatedSet.size > 0 && sysModel.wordMap['without'] ? ['without'] : []),
      ...(parse.isNegated && sysModel.wordMap['not'] ? ['not'] : []),
      ...parse.directSystemTriggers.map((t) => t.word),
      ...(liveAwareness && sysModel.wordMap[liveAwareness.autonomousSystemWord]
        ? [liveAwareness.autonomousSystemWord]
        : []),
      topActiveSysWord,
    ])
  )
    .filter((w) => Boolean(sysModel.wordMap[w]))
    .slice(0, 5);

  const signaturesToTrace = selectedSignatures.slice(0, 2);
  const pathings: SystemBehaviorPathing[] = [];
  const seenKey = new Set<string>();

  const terminalCandidates = ['speech', 'resolve', 'synthesis', 'explain', 'verify'].filter((w) =>
    Boolean(sysModel.wordMap[w])
  );

  for (const sig of signaturesToTrace) {
    const behaviorBridge = sysModel.wordMap[sig.behaviorWord]
      ? sig.behaviorWord
      : sysModel.wordMap['signature']
      ? 'signature'
      : 'behavior';

    const terminalNode =
      terminalCandidates.sort(
        (a, b) => (parse.systemActivations[b] ?? 0) - (parse.systemActivations[a] ?? 0)
      )[0] ?? 'speech';

    const speechRuleChain = getSpeechRuleChainFromMesh(speechModel, sig.behaviorWord, [
      ...(ablatedSet.size > 0 ? ['privative', 'without'] : []),
      ...(parse.isNegated ? ['negation', 'not'] : []),
      'agreement',
      'audit',
    ]);
    const resolutionDirective = getResolutionDirectiveFromMesh(
      sig,
      speechModel,
      parse.anchoredDefinitionalWords,
      speechRuleChain
    );

    for (const trigger of candidateTriggers) {
      const leg1 =
        trigger === behaviorBridge
          ? {
              from: trigger,
              to: behaviorBridge,
              nodes: [trigger],
              aspects: [] as AspectType[],
              weight: 1,
              steeredScore: 0.95,
            }
          : findSteeredPath(
              sysModel,
              trigger,
              behaviorBridge,
              effectiveAspectWeights,
              new Set(),
              false,
              virtualSysEdges
            );

      if (!leg1) continue;

      const leg2 =
        behaviorBridge === terminalNode
          ? null
          : findSteeredPath(
              sysModel,
              behaviorBridge,
              terminalNode,
              effectiveAspectWeights,
              new Set(),
              false,
              virtualSysEdges
            );

      let nodes = [...leg1.nodes];
      let aspects = [...leg1.aspects];
      let combinedScore = leg1.steeredScore;

      if (leg2 && leg2.nodes.length >= 2) {
        const tailNodes = leg2.nodes.slice(1);
        const existing = new Set(nodes);
        const disjointTail = tailNodes.filter((n) => !existing.has(n));
        if (disjointTail.length === tailNodes.length && nodes.length + tailNodes.length <= 6) {
          nodes = [...nodes, ...tailNodes];
          aspects = [...aspects, ...leg2.aspects];
          combinedScore = Number(
            ((leg1.steeredScore + leg2.steeredScore) * 0.5).toFixed(4)
          );
        }
      }

      const key = `${sig.id}:${nodes.join('->')}`;
      if (seenKey.has(key)) continue;
      seenKey.add(key);

      const couples =
        sig.aspectCoupleProfile && sig.aspectCoupleProfile.length > 0
          ? sig.aspectCoupleProfile.slice(0, 3)
          : ASPECT_ORDER.slice(0, 2).map((asp) => ({
              from: asp,
              to: 'causal' as AspectType,
              weight: sig.aspectProfile[asp] ?? 0.2,
            }));

      pathings.push({
        id: `sys_beh_${sig.id}_${trigger}`,
        sourceTrigger: trigger,
        systemNodes: nodes,
        systemAspects: aspects,
        pathWeight: combinedScore,
        targetBehaviorWord: behaviorBridge,
        storedSignatureId: sig.id,
        storedSignatureName: sig.name,
        aspectCouplesUsed: couples,
        resolutionDirective,
        speechRuleChain,
      });
    }
  }

  pathings.sort((a, b) => b.pathWeight - a.pathWeight || a.systemNodes.length - b.systemNodes.length);
  return pathings.slice(0, 4);
}

function buildSystemOrchestrationPlan(params: {
  parse: QuestionParseResult;
  targetMesh: RelationalMeshModel;
  sysModel: RelationalMeshModel;
  behaviorsMesh: RelationalMeshModel;
  identityMesh: RelationalMeshModel;
  speechMesh: RelationalMeshModel;
  enactedPaths: EnactedPath[];
  sharedHubs: Array<{ word: string; pos: PartOfSpeech; combinedWeight: number }>;
  structuralInference: StructuralInferenceReport;
  behaviorsFacilitation: BehaviorFacilitationResult;
  systemBehaviorPathings: SystemBehaviorPathing[];
  identityResolution: IdentityResolutionResult;
  speechRealization: SpeechRealizationResult;
  dampProfile?: DampProfileResult;
  audioOutput?: AudioSignalOutput;
  dualHubReasoning?: DualHubReasoningReport;
}): SystemOrchestrationPlan {
  const {
    parse,
    targetMesh,
    sysModel,
    behaviorsMesh,
    identityMesh,
    speechMesh,
    enactedPaths,
    sharedHubs,
    structuralInference,
    behaviorsFacilitation,
    systemBehaviorPathings,
    identityResolution,
    speechRealization,
    dampProfile,
    audioOutput,
    dualHubReasoning,
  } = params;

  const systemFocusWord =
    parse.directSystemTriggers.find((t) => sysModel.wordMap[t.word])?.word ??
    parse.enactedPipeline.find((p) => sysModel.wordMap[p.word])?.word ??
    'why';

  const topPathing = systemBehaviorPathings[0];
  const topBehaviorSig = behaviorsFacilitation.storedSignaturesApplied[0];
  const behaviorFocusWord =
    (topPathing?.targetBehaviorWord && behaviorsMesh.wordMap[topPathing.targetBehaviorWord]
      ? topPathing.targetBehaviorWord
      : undefined) ??
    behaviorsFacilitation.activatedBehaviors[0]?.word ??
    'cascade';

  const anchors = parse.anchoredDefinitionalWords;
  const definitionalPrimaryWord =
    anchors[0] ?? enactedPaths[0]?.from ?? targetMesh.words[0]?.word ?? 'thing';
  const definitionalCompareWord =
    (anchors[1] && anchors[1] !== definitionalPrimaryWord ? anchors[1] : null) ??
    (enactedPaths[0]?.to && enactedPaths[0].to !== definitionalPrimaryWord
      ? enactedPaths[0].to
      : null);

  const identityFocusWord =
    (identityResolution.behaviorsControlPlan?.focusIdentityWord &&
    identityMesh.wordMap[identityResolution.behaviorsControlPlan.focusIdentityWord]
      ? identityResolution.behaviorsControlPlan.focusIdentityWord
      : undefined) ??
    identityResolution.activatedIdentityNodes.find((n) => identityMesh.wordMap[n.word])?.word ??
    (identityMesh.wordMap['identity'] ? 'identity' : identityMesh.words[0]?.word ?? 'identity');

  const speechFocusWord =
    speechRealization.firedRules.find((r) => speechMesh.wordMap[r.word])?.word ??
    (speechMesh.wordMap[speechRealization.clauseFrame]
      ? speechRealization.clauseFrame
      : 'syntax');

  const topSysNodes = Array.from(
    new Set([
      ...parse.directSystemTriggers.map((t) => t.word),
      ...(topPathing?.systemNodes ?? []),
      ...parse.enactedPipeline.slice(0, 4).map((p) => p.word),
    ])
  )
    .filter((w) => sysModel.wordMap[w])
    .slice(0, 6);

  const topBehNodes = Array.from(
    new Set([
      behaviorFocusWord,
      ...behaviorsFacilitation.activatedBehaviors.slice(0, 5).map((b) => b.word),
    ])
  )
    .filter((w) => behaviorsMesh.wordMap[w])
    .slice(0, 6);

  const topDefNodes = Array.from(
    new Set([
      ...anchors,
      ...(enactedPaths[0]?.nodes ?? []),
      ...sharedHubs.slice(0, 3).map((h) => h.word),
    ])
  )
    .filter((w) => targetMesh.wordMap[w])
    .slice(0, 6);

  const topIdentityNodes = Array.from(
    new Set([
      identityFocusWord,
      ...identityResolution.requirementsAudit.map((r) => r.identityNode),
      ...identityResolution.activatedIdentityNodes.slice(0, 4).map((a) => a.word),
    ])
  )
    .filter((w) => identityMesh.wordMap[w])
    .slice(0, 6);

  const topSpeechNodes = Array.from(
    new Set([
      speechFocusWord,
      ...speechRealization.firedRules.slice(0, 5).map((r) => r.word),
    ])
  )
    .filter((w) => speechMesh.wordMap[w])
    .slice(0, 6);

  const satisfiedReqCount = identityResolution.requirementsAudit.filter((r) => r.satisfied).length;

  const stages: NexusDelegationStage[] = [
    {
      stage: 1,
      meshId: 'system',
      meshLabel: 'System Nexus',
      role: 'Primary Orchestrator & Intent Router',
      delegatedFocusNode: systemFocusWord,
      delegatedNodes: topSysNodes,
      delegationDirective: `Parsed ${parse.intentLabel.toLowerCase()} with ${parse.directSystemTriggers.length} triggers and routed e^(αA) pipeline across ${systemBehaviorPathings.length} behavior pathings.`,
      metricsSummary: `${topSysNodes.length} active ops · ${parse.clauseStructure.isPassive ? 'passive' : 'active'}`,
    },
    {
      stage: 2,
      meshId: 'behaviors',
      meshLabel: 'Behaviors Calculus',
      role: 'Signature Strategy, Ability Grant & Controlled Execution',
      delegatedFocusNode: behaviorFocusWord,
      delegatedNodes: topBehNodes,
      delegationDirective: `${
        topPathing
          ? topPathing.resolutionDirective
          : behaviorsFacilitation.systemFacilitation.facilitationNote
      }${
        identityResolution.behaviorsControlPlan
          ? ` [Identity Control: ${identityResolution.behaviorsControlPlan.controlModeLabel} (${(
              identityResolution.behaviorsControlPlan.controlGain * 100
            ).toFixed(0)}% gain)]`
          : ''
      }`,
      metricsSummary: `${topBehaviorSig ? topBehaviorSig.name : behaviorFocusWord} · k=${
        topBehaviorSig?.preferredOrder ?? structuralInference.peakEmergenceOrder
      }${
        identityResolution.behaviorsControlPlan
          ? ` · ctrl ${(identityResolution.behaviorsControlPlan.controlGain * 100).toFixed(0)}%`
          : ''
      }`,
    },
    {
      stage: 3,
      meshId: 'definitional',
      meshLabel: 'Definitional Substrate',
      role: 'Semantic Grounding & Steered Traversal',
      delegatedFocusNode: definitionalPrimaryWord,
      delegatedNodes: topDefNodes,
      delegationDirective: enactedPaths[0]
        ? `Traced steered path ${enactedPaths[0].nodes.join(' → ')} converging on ${
            sharedHubs.slice(0, 2).map((h) => `"${h.word}"`).join(', ') || 'closure hubs'
          }.`
        : `Grounded ${anchors.length} definitional concept(s) across ${sharedHubs.length} convergence hubs.`,
      metricsSummary: `${enactedPaths.length} paths · peak k=${structuralInference.peakEmergenceOrder}`,
    },
    {
      stage: 4,
      meshId: 'identity',
      meshLabel: 'Identity & Reality',
      role: 'Objective Audit, Behaviors Control & Subjective Voice',
      delegatedFocusNode: identityFocusWord,
      delegatedNodes: topIdentityNodes,
      delegationDirective: `${identityResolution.objectiveVerdictLabel}: audited ${satisfiedReqCount}/5 invariants (${(
        identityResolution.overallCoherence * 100
      ).toFixed(0)}% coherent) using ${
        identityResolution.behaviorsAbilityGrant
          ? `${(identityResolution.behaviorsAbilityGrant.overallAbilityScore * 100).toFixed(
              0
            )}% Behaviors readiness`
          : 'Behaviors ability'
      }, facilitating ${
        identityResolution.behaviorsControlPlan?.controlModeLabel ?? 'homeostatic control'
      }.`,
      metricsSummary: `${satisfiedReqCount}/5 reqs · ${
        identityResolution.behaviorsAbilityGrant
          ? `ability ${(identityResolution.behaviorsAbilityGrant.overallAbilityScore * 100).toFixed(
              0
            )}%`
          : `${(identityResolution.overallCoherence * 100).toFixed(0)}% coherent`
      }`,
    },
    {
      stage: 5,
      meshId: 'speech',
      meshLabel: 'Speech Realizer',
      role: 'Clause Framing & Grammar Verification',
      delegatedFocusNode: speechFocusWord,
      delegatedNodes: topSpeechNodes,
      delegationDirective: `Realized ${speechRealization.clauseFrame} frame (${speechRealization.slots.voice}, ${speechRealization.slots.polarity}) via ${speechRealization.firedRules.length} syntax rules.`,
      metricsSummary: `${speechRealization.clauseFrame} · ${
        speechRealization.grammarAudit.passed ? 'audit pass' : 'audit check'
      }`,
    },
    ...(dampProfile
      ? [
          {
            stage: 6,
            meshId: 'damp' as const,
            meshLabel: 'DAMP Profile',
            role: 'Acyclic Identity-Relativity & Exchange Continuance',
            delegatedFocusNode: dampProfile.focusedDampWord,
            delegatedNodes: dampProfile.activatedDampNodes.slice(0, 6).map((n) => n.word),
            delegationDirective: `${dampProfile.dagVerificationNote} ${
              dampProfile.relevance.isRelevant
                ? `Leveraged in [${dampProfile.relevance.appliedToOutputs.join(', ')}]: ${
                    dampProfile.relevance.leveragedDirective
                  }`
                : dampProfile.relevance.reasonSummary
            }`,
            metricsSummary: `DAG ${dampProfile.dagValidated ? 'valid' : 'warn'} · ${
              dampProfile.relevance.isRelevant
                ? `${(dampProfile.relevance.relevanceScore * 100).toFixed(0)}% active`
                : 'standby'
            }`,
          },
        ]
      : []),
    ...(audioOutput
      ? [
          {
            stage: 7,
            meshId: 'audio' as const,
            meshLabel: audioOutput.vibrationalConnection.isVibrationallyConnected
              ? 'Audio Output (Vibrational · Spectral)'
              : 'Audio Output',
            role: audioOutput.vibrationalConnection.isVibrationallyConnected
              ? 'Vibrational Signal & Representational Spectral Audio Output'
              : 'Piecewise-Linear Sound, Signal, Time & Experience Geometry',
            delegatedFocusNode: audioOutput.focusedAudioWord,
            delegatedNodes: audioOutput.highlightedAudioWords.slice(0, 6),
            delegationDirective: audioOutput.vibrationalConnection.isVibrationallyConnected
              ? `${audioOutput.vibrationalConnection.connectionDirective} ${audioOutput.spectralResponse.spectralSummary}`
              : audioOutput.aiUnderstandingStatement,
            metricsSummary: `${audioOutput.segments.length} linear segs · f0=${audioOutput.spectralResponse.fundamentalHz.toFixed(
              0
            )}Hz · exp ${(audioOutput.metrics.experientialRetention * 100).toFixed(0)}%`,
          },
        ]
      : []),
  ];

  const topCouple = behaviorsFacilitation.aspectContext.dominantPairs[0];
  const abilityGrant = identityResolution.behaviorsAbilityGrant;
  const controlPlan = identityResolution.behaviorsControlPlan;
  const topControlDirective = controlPlan?.directives[0];
  const bridges: CrossMeshBridge[] = [
    {
      fromMesh: 'system',
      fromNode: systemFocusWord,
      toMesh: 'behaviors',
      toNode: behaviorFocusWord,
      mechanism: topPathing
        ? `Pathing ${topPathing.systemNodes.join('→')} recruits "${topPathing.storedSignatureName}"`
        : 'System trigger delegates operational signature',
      weight: Number((topPathing?.pathWeight ?? 0.65).toFixed(3)),
    },
    {
      fromMesh: 'behaviors',
      fromNode: behaviorFocusWord,
      toMesh: 'definitional',
      toNode: definitionalPrimaryWord,
      mechanism: topCouple
        ? `Aspect couple ${topCouple.fromAspect}→${topCouple.toAspect} steers semantic traversal`
        : 'Modulated aspect weights steer semantic traversal',
      weight: Number((topCouple?.strength ?? 0.6).toFixed(3)),
    },
    {
      fromMesh: 'definitional',
      fromNode: enactedPaths[0]?.to ?? definitionalPrimaryWord,
      toMesh: 'identity',
      toNode: identityFocusWord,
      mechanism: `Feeds objective cycle, separation, roots, and ablation facts into 5-requirement Identity audit`,
      weight: Number(identityResolution.overallCoherence.toFixed(3)),
    },
    {
      fromMesh: 'behaviors',
      fromNode: abilityGrant?.dominantEnablingBehavior ?? behaviorFocusWord,
      toMesh: 'identity',
      toNode: identityFocusWord,
      mechanism: abilityGrant
        ? `Grants ${(abilityGrant.overallAbilityScore * 100).toFixed(
            0
          )}% relational ability across 5 invariants via "${abilityGrant.dominantEnablingBehavior}"${
            abilityGrant.dominantEnablingCouple
              ? ` (${abilityGrant.dominantEnablingCouple.from}→${abilityGrant.dominantEnablingCouple.to})`
              : ''
          }`
        : `Provides operational transduction and aspect-pair ability for Identity invariants`,
      weight: Number((abilityGrant?.overallAbilityScore ?? 0.65).toFixed(3)),
    },
    {
      fromMesh: 'identity',
      fromNode: controlPlan?.focusIdentityWord ?? identityFocusWord,
      toMesh: 'behaviors',
      toNode: topControlDirective?.behaviorWord ?? behaviorFocusWord,
      mechanism: controlPlan
        ? `${controlPlan.controlModeLabel} (${(controlPlan.controlGain * 100).toFixed(
            0
          )}% gain): ${topControlDirective ? `${topControlDirective.action}s "${topControlDirective.behaviorWord}"` : 'regulates signatures'}${
            controlPlan.inhibitedBehaviorWords[0]
              ? `, inhibits "${controlPlan.inhibitedBehaviorWords[0]}"`
              : ''
          }`
        : `Facilitates executive control back onto Behaviors propagation`,
      weight: Number((controlPlan?.controlGain ?? 0.7).toFixed(3)),
    },
    {
      fromMesh: 'identity',
      fromNode: identityMesh.wordMap['voice'] ? 'voice' : identityFocusWord,
      toMesh: 'speech',
      toNode: speechFocusWord,
      mechanism: `Binds grounded truths (S:"${speechRealization.slots.subject}", V:"${speechRealization.slots.verb}") and reality posture into ${speechRealization.clauseFrame} syntax`,
      weight: Number((enactedPaths[0]?.steeredScore ?? 0.7).toFixed(3)),
    },
    {
      fromMesh: 'speech',
      fromNode: speechRealization.grammarAudit.passed ? 'audit' : speechFocusWord,
      toMesh: 'system',
      toNode: sysModel.wordMap['resolve'] ? 'resolve' : systemFocusWord,
      mechanism: speechRealization.grammarAudit.passed
        ? `Verified grammar audit returns closed statement to System nexus`
        : `Flags syntactic review back to System nexus`,
      weight: speechRealization.grammarAudit.passed ? 1 : 0.5,
    },
    ...(dampProfile
      ? [
          {
            fromMesh: 'identity' as const,
            fromNode: identityFocusWord,
            toMesh: 'damp' as const,
            toNode: dampProfile.focusedDampWord,
            mechanism: `Locks "${identityResolution.primaryEntity}" relativity & context continuance across ${
              dampProfile.contextContinuance.carriedTurnCount + 1
            } turn(s) in acyclic DAG`,
            weight: Number(
              (
                dampProfile.componentRelativities.find((c) => c.meshId === 'damp')
                  ?.identityRelativityScore ?? identityResolution.overallCoherence
              ).toFixed(3)
            ),
          },
        ]
      : []),
    ...(dampProfile && audioOutput
      ? [
          {
            fromMesh: 'damp' as const,
            fromNode: dampProfile.focusedDampWord,
            toMesh: 'audio' as const,
            toNode: audioOutput.focusedAudioWord,
            mechanism: `Projects ${dampProfile.connectivePaths[0]?.label ?? 'DAMP trajectory'} into purely piecewise-linear sound/time/experience signal geometry (${audioOutput.segments.length} segments, zero synthesis)`,
            weight: Number(
              (
                dampProfile.componentRelativities.find((c) => c.meshId === 'audio')
                  ?.identityRelativityScore ?? audioOutput.metrics.experientialRetention
              ).toFixed(3)
            ),
          },
        ]
      : []),
    ...(audioOutput?.vibrationalConnection.isVibrationallyConnected
      ? [
          {
            fromMesh: 'definitional' as const,
            fromNode: definitionalPrimaryWord,
            toMesh: 'audio' as const,
            toNode: audioOutput.focusedAudioWord,
            mechanism: `Vibrational trigger [${audioOutput.vibrationalConnection.matchedVibrationalTerms
              .slice(0, 4)
              .join(', ')}] routes output through Audio Mesh and converts linear waveform into representational spectral audio (${audioOutput.spectralResponse.fundamentalHz.toFixed(
              0
            )} Hz f0, ${audioOutput.spectralResponse.spectralCentroidHz.toFixed(0)} Hz centroid)`,
            weight: Number(
              Math.max(0.72, audioOutput.vibrationalConnection.vibrationalStrength).toFixed(3)
            ),
          },
        ]
      : []),
    ...(dualHubReasoning
      ? [
          {
            fromMesh: 'system' as const,
            fromNode: dualHubReasoning.systemHubFocus,
            toMesh: 'behaviors' as const,
            toNode: dualHubReasoning.behaviorsHubFocus,
            mechanism: `Dual-hub coordination runs ${
              dualHubReasoning.algorithms[0]?.label ?? 'Inversion'
            } (${Math.round(
              (dualHubReasoning.algorithms[0]?.activationScore ?? 0.6) * 100
            )}%)${
              dualHubReasoning.supportingAlgorithmIds.length > 0
                ? ` + ${dualHubReasoning.supportingAlgorithmIds
                    .map(
                      (id) =>
                        dualHubReasoning.algorithms.find((a) => a.id === id)?.shortLabel ?? id
                    )
                    .join(' · ')}`
                : ''
            } across all 5 specialized domain meshes`,
            weight: Number(
              Math.max(0.65, dualHubReasoning.algorithms[0]?.activationScore ?? 0.65).toFixed(3)
            ),
          },
        ]
      : []),
  ];

  return {
    nexusHub: 'system',
    query: parse.rawQuestion,
    intentLabel: parse.intentLabel,
    stages,
    bridges,
    downstreamSync: {
      systemFocusWord,
      behaviorFocusWord,
      behaviorTargetAnchor: definitionalPrimaryWord,
      definitionalPrimaryWord,
      definitionalCompareWord,
      identityFocusWord,
      speechFocusWord,
      dampFocusWord: dampProfile?.focusedDampWord,
      audioFocusWord: audioOutput?.focusedAudioWord,
    },
    orchestrationSummary: `System[${systemFocusWord}] ↔ Behaviors[${behaviorFocusWord}]${
      dualHubReasoning ? ` (${dualHubReasoning.algorithms[0]?.shortLabel})` : ''
    } → Definitional[${definitionalPrimaryWord}${
      definitionalCompareWord ? ` ↔ ${definitionalCompareWord}` : ''
    }] → Identity[${identityFocusWord}] → Speech[${speechRealization.clauseFrame}:${speechFocusWord}]${
      dampProfile ? ` → DAMP[${dampProfile.focusedDampWord}]` : ''
    }${audioOutput ? ` → Audio[${audioOutput.focusedAudioWord}]` : ''}`,
  };
}

/**
 * Universal Mesh Comprehension & Enactment:
 * System Mesh acts as the primary orchestrating nexus: parses the English inquiry via System rules +
 * `compromise`, delegates signature strategy & pathing through Behaviors, steers traversal and
 * structural inference across the target Definitional mesh, audits Identity requirements & subjective
 * first-person reality in the Identity mesh, and delegates final output realization & grammar auditing
 * to the closed Speech mesh before returning a unified SystemOrchestrationPlan.
 */
export function enactOnTargetMesh(
  rawQuestion: string,
  targetMesh: RelationalMeshModel,
  sysModel: RelationalMeshModel,
  behaviorsMesh?: RelationalMeshModel,
  customStoredSignatures?: Array<Omit<StoredOperationSignature, 'definitionalAnchorExamples'>>,
  speechMesh?: RelationalMeshModel,
  identityMesh?: RelationalMeshModel,
  priorDampContext?: DampExchangeContext | null,
  dampMesh?: RelationalMeshModel,
  liveAwareness?: LiveAwarenessCognitionContext | null,
  audioMesh?: RelationalMeshModel,
  relationshipsMesh?: RelationalMeshModel
): SystemEnactmentResult {
  const parse = comprehendGeneralQuestion(
    rawQuestion,
    targetMesh,
    sysModel,
    priorDampContext,
    liveAwareness
  );
  const anchors = parse.anchoredDefinitionalWords;
  const ablatedSet = new Set(parse.ablatedDefinitionalWords);
  const activeBehaviorsMesh = behaviorsMesh ?? getDefaultBehaviorsMesh();
  const activeSpeechMesh = speechMesh ?? getDefaultSpeechMesh();
  const activeIdentityMesh = identityMesh ?? getDefaultIdentityMesh();
  const activeDampMesh = dampMesh ?? getDefaultDampMesh();
  const activeAudioMesh = audioMesh ?? getDefaultAudioMesh();
  const activeRelationshipsMesh = relationshipsMesh ?? getDefaultRelationshipsMesh();

  // 0. Behaviors-Mesh pre-facilitation: apply stored operation signatures relative to target anchors & live awareness
  const preBehaviorMod = computePreEnactmentBehaviorModulation(
    parse,
    targetMesh,
    activeBehaviorsMesh,
    customStoredSignatures,
    liveAwareness
  );

  // 0.5 Primary System -> Behaviors Delegation Pathings (steers downstream Definitional traversal)
  const prePathings = computeSystemToBehaviorPathings({
    parse,
    sysModel,
    selectedSignatures: preBehaviorMod.selectedSignatures,
    effectiveAspectWeights: preBehaviorMod.modulatedAspectWeights,
    ablatedSet,
    liveAwareness,
    speechModel: activeSpeechMesh,
  });

  // Blend delegated pathing aspect couples back into effectiveAspectWeights
  const effectiveAspectWeights: Record<AspectType, number> = {
    ...preBehaviorMod.modulatedAspectWeights,
  };
  if (prePathings.length > 0) {
    let wSum = 0;
    for (const p of prePathings.slice(0, 2)) {
      for (const couple of p.aspectCouplesUsed.slice(0, 2)) {
        effectiveAspectWeights[couple.from] =
          (effectiveAspectWeights[couple.from] ?? 0) + couple.weight * 0.08;
        effectiveAspectWeights[couple.to] =
          (effectiveAspectWeights[couple.to] ?? 0) + couple.weight * 0.08;
      }
    }
    for (const asp of ASPECT_ORDER) wSum += effectiveAspectWeights[asp] ?? 0;
    if (wSum > 0) {
      for (const asp of ASPECT_ORDER) {
        effectiveAspectWeights[asp] = Number((effectiveAspectWeights[asp] / wSum).toFixed(4));
      }
    }
  }

  // Construct virtual bidirectional traversable edges inside targetMesh from memory-formed realizations
  const virtualTargetEdges: Array<{
    source: string;
    target: string;
    aspect: AspectType;
    weight: number;
    connId: string;
  }> = [];
  if (liveAwareness) {
    for (const conn of liveAwareness.formedConnections) {
      if (targetMesh.wordMap[conn.sourceWord] && targetMesh.wordMap[conn.targetWord]) {
        const w = Number((0.42 + conn.dimensionalSpanScore * 0.48).toFixed(4));
        virtualTargetEdges.push(
          {
            source: conn.sourceWord,
            target: conn.targetWord,
            aspect: conn.sourceAspect,
            weight: w,
            connId: conn.id,
          },
          {
            source: conn.targetWord,
            target: conn.sourceWord,
            aspect: conn.targetAspect,
            weight: w,
            connId: conn.id,
          }
        );
      }
    }
  }
  const rawTraversedRealized: Array<{
    source: string;
    target: string;
    aspect: AspectType;
    connId: string;
  }> = [];

  // 1. Bridge / trace aspect-steered paths across grounded anchors on targetMesh (augmented by realized connections)
  const enactedPaths: EnactedPath[] = [];
  const isExplanatoryIntent =
    parse.intent === 'causal' || parse.intent === 'means' || parse.intent === 'relational';
  if (anchors.length >= 2) {
    const subjectAnchor = anchors[0];
    const finalAnchor = anchors[anchors.length - 1];
    for (let i = 0; i < Math.min(anchors.length, 4); i++) {
      for (let j = 0; j < Math.min(anchors.length, 4); j++) {
        if (i === j) continue;
        const path = findSteeredPath(
          targetMesh,
          anchors[i],
          anchors[j],
          effectiveAspectWeights,
          ablatedSet,
          false,
          virtualTargetEdges,
          rawTraversedRealized
        );
        if (path) enactedPaths.push(path);
        if (isExplanatoryIntent && path && path.nodes.length === 2 && i === 0) {
          const mechPath = findSteeredPath(
            targetMesh,
            anchors[i],
            anchors[j],
            effectiveAspectWeights,
            ablatedSet,
            true,
            virtualTargetEdges,
            rawTraversedRealized
          );
          if (mechPath) enactedPaths.push(mechPath);
        }
      }
    }

    if (isExplanatoryIntent && anchors.length >= 3) {
      for (let midIdx = 1; midIdx < Math.min(anchors.length, 4); midIdx++) {
        for (let endIdx = 1; endIdx < Math.min(anchors.length, 4); endIdx++) {
          if (midIdx === endIdx) continue;
          const leg1 = findSteeredPath(
            targetMesh,
            subjectAnchor,
            anchors[midIdx],
            effectiveAspectWeights,
            ablatedSet,
            false,
            virtualTargetEdges,
            rawTraversedRealized
          );
          const leg2 = findSteeredPath(
            targetMesh,
            anchors[midIdx],
            anchors[endIdx],
            effectiveAspectWeights,
            ablatedSet,
            false,
            virtualTargetEdges,
            rawTraversedRealized
          );
          if (leg1 && leg2) {
            const combinedNodes = [...leg1.nodes, ...leg2.nodes.slice(1)];
            if (new Set(combinedNodes).size === combinedNodes.length && combinedNodes.length <= 6) {
              enactedPaths.push({
                from: subjectAnchor,
                to: anchors[endIdx],
                nodes: combinedNodes,
                aspects: [...leg1.aspects, ...leg2.aspects],
                weight: Number((leg1.weight * leg2.weight).toFixed(4)),
                steeredScore: Number(
                  ((leg1.steeredScore * leg2.steeredScore) / (leg1.steeredScore + leg2.steeredScore)).toFixed(4)
                ),
              });
            }
          }
        }
      }
    }

    const pathRankScore = (p: EnactedPath): number => {
      let score = p.steeredScore;
      const anchorSet = new Set(anchors);
      const coveredAnchors = new Set(p.nodes.filter((nd) => anchorSet.has(nd))).size;
      if (isExplanatoryIntent) {
        if (p.from === subjectAnchor) score += 0.08;
        if (p.to === finalAnchor) score += 0.03;
        if (p.nodes.length >= 3 && p.nodes.length <= 5) score += 0.045;
        if (coveredAnchors >= 3) score += 0.06 * (coveredAnchors - 2);
      }
      return score;
    };

    enactedPaths.sort(
      (a, b) => pathRankScore(b) - pathRankScore(a) || a.nodes.length - b.nodes.length
    );
  } else if (anchors.length === 1) {
    const focal = anchors[0];
    const sig = targetMesh.signatures[focal];
    const targets = sig?.reliantPrimitives.slice(0, 3).map((r) => r.word) ?? [];
    for (const tgt of targets) {
      const path = findSteeredPath(
        targetMesh,
        focal,
        tgt,
        effectiveAspectWeights,
        ablatedSet,
        false,
        virtualTargetEdges,
        rawTraversedRealized
      );
      if (path) enactedPaths.push(path);
    }
  }

  const seenTraversedKeys = new Set<string>();
  const traversedRealizedEdges = rawTraversedRealized.filter((item) => {
    const k = `${item.connId}:${item.source}->${item.target}`;
    if (seenTraversedKeys.has(k)) return false;
    seenTraversedKeys.add(k);
    return true;
  });

  // 2. Intersect shared convergence hubs via targetMesh.exponentialMatrix (boosted by realized connections)
  const wordIdxMap: Record<string, number> = {};
  targetMesh.words.forEach((w, idx) => {
    wordIdxMap[w.word] = idx;
  });

  const realizedHubBoostWords = new Set<string>();
  if (liveAwareness) {
    liveAwareness.formedConnections.forEach((c) => {
      realizedHubBoostWords.add(c.sourceWord);
      realizedHubBoostWords.add(c.targetWord);
    });
  }
  const hubBoostFactor = liveAwareness
    ? 1 + Math.max(0, liveAwareness.selfDampModel.modulationGain) * 0.45
    : 1;

  const sharedHubs: Array<{ word: string; pos: PartOfSpeech; combinedWeight: number }> = [];
  if (anchors.length >= 2) {
    const anchorIndices = anchors
      .map((a) => wordIdxMap[a])
      .filter((idx) => idx !== undefined);
    targetMesh.words.forEach((candidate, cIdx) => {
      if (anchors.includes(candidate.word) || candidate.pos === 'relator') return;
      let prod = 1;
      let sum = 0;
      let hits = 0;
      for (const aIdx of anchorIndices) {
        const wOut = targetMesh.exponentialMatrix[aIdx]?.[cIdx] ?? 0;
        const wIn = targetMesh.exponentialMatrix[cIdx]?.[aIdx] ?? 0;
        const w = Math.max(wOut, wIn);
        if (w > 0.005) hits++;
        sum += w;
        prod *= Math.max(0.001, w);
      }
      if (hits >= Math.min(2, anchorIndices.length)) {
        const baseWeight = sum * Math.pow(prod, 0.35);
        const boostedWeight = realizedHubBoostWords.has(candidate.word)
          ? baseWeight * hubBoostFactor
          : baseWeight;
        sharedHubs.push({
          word: candidate.word,
          pos: candidate.pos,
          combinedWeight: Number(boostedWeight.toFixed(4)),
        });
      }
    });
    sharedHubs.sort((a, b) => b.combinedWeight - a.combinedWeight);
  } else if (anchors.length === 1) {
    const sig = targetMesh.signatures[anchors[0]];
    if (sig) {
      sig.reliantPrimitives.slice(0, 4).forEach((r) => {
        const boostedWeight = realizedHubBoostWords.has(r.word)
          ? r.totalWeight * hubBoostFactor
          : r.totalWeight;
        sharedHubs.push({
          word: r.word,
          pos: r.pos,
          combinedWeight: Number(boostedWeight.toFixed(4)),
        });
      });
      sharedHubs.sort((a, b) => b.combinedWeight - a.combinedWeight);
    }
  }

  const focalWord = anchors[0];
  const focalSig = targetMesh.signatures[focalWord];
  const returnCycle = focalSig?.shortestCycle ?? [];
  const oppositionTargets = Array.from(
    new Set([...anchors, ...sharedHubs.slice(0, 3).map((h) => h.word)])
  );
  const oppositions = detectNotOppositions(targetMesh, oppositionTargets);

  // 3. Evaluate privative ablation dependencies ("without X" / "not X")
  const ablationImpacts: Array<{ source: string; missing: string; aspect: AspectType }> = [];
  if (ablatedSet.size > 0) {
    anchors.forEach((a) => {
      if (ablatedSet.has(a)) return;
      targetMesh.edges.forEach((e) => {
        if (e.source === a && ablatedSet.has(e.target)) {
          const isExplicitNegation = oppositions.some(
            (op) => op.word === a && op.negatedTarget === e.target
          );
          if (!isExplicitNegation) {
            ablationImpacts.push({ source: a, missing: e.target, aspect: e.aspect });
          }
        }
      });
    });
    if (ablationImpacts.length === 0) {
      sharedHubs.slice(0, 3).forEach((hub) => {
        targetMesh.edges.forEach((e) => {
          if (e.source === hub.word && ablatedSet.has(e.target)) {
            const isExplicitNegation = oppositions.some(
              (op) => op.word === hub.word && op.negatedTarget === e.target
            );
            if (!isExplicitNegation) {
              ablationImpacts.push({ source: hub.word, missing: e.target, aspect: e.aspect });
            }
          }
        });
      });
    }
  }

  // 4. Baseline Structural Inference & Linguistic Rule Inverse Proximity Patterning
  const baseStructuralInference = computeStructuralInference({
    parse,
    targetMesh,
    anchors,
    sharedHubs,
    enactedPaths,
    oppositions,
    ablatedSet,
    liveAwareness,
    traversedRealizedEdges,
  });

  // 5. Behaviors -> Identity: Compute relational ability grant & baseline Behaviors context
  const behaviorsAbilityGrant = computeBehaviorsAbilityForIdentity({
    anchors,
    targetMesh,
    behaviorsMesh: activeBehaviorsMesh,
    enactedPaths,
    customStoredSignatures,
    systemAspectBias: effectiveAspectWeights,
    ablatedCount: ablationImpacts.length,
  });

  const baselineBehaviorsFacilitation = facilitateSystemWithBehaviors({
    parse,
    targetMesh,
    behaviorsMesh: activeBehaviorsMesh,
    enactedPaths,
    sharedHubs,
    oppositions,
    ablatedSet,
    structuralInference: baseStructuralInference,
    customStoredSignatures,
    identityAbilityGrant: behaviorsAbilityGrant,
    liveAwareness,
  });

  // 5.5 Identity Mesh: Evaluate invariants using Behaviors' relational abilities & compute executive control plan
  const identityResolution = resolveIdentityResolution({
    parse,
    targetMesh,
    identityMesh: activeIdentityMesh,
    behaviorsMesh: activeBehaviorsMesh,
    behaviorsAbilityGrant,
    enactedPaths,
    sharedHubs,
    returnCycle,
    oppositions,
    ablatedSet,
    ablationImpacts,
    structuralInference: baseStructuralInference,
    behaviorsFacilitation: baselineBehaviorsFacilitation,
  });

  // 5.8 Identity -> Behaviors: Execute Behaviors facilitation under Identity's executive control directives
  const behaviorsFacilitation = facilitateSystemWithBehaviors({
    parse,
    targetMesh,
    behaviorsMesh: activeBehaviorsMesh,
    enactedPaths,
    sharedHubs,
    oppositions,
    ablatedSet,
    structuralInference: baseStructuralInference,
    customStoredSignatures,
    identityControl: identityResolution.behaviorsControlPlan,
    identityAbilityGrant: behaviorsAbilityGrant,
    liveAwareness,
  });

  // Blend Identity-controlled aspect bias into System -> Behaviors pathings
  const controlledAspectWeights: Record<AspectType, number> = { ...effectiveAspectWeights };
  if (identityResolution.behaviorsControlPlan) {
    let cwSum = 0;
    for (const asp of ASPECT_ORDER) {
      const val =
        0.55 * (effectiveAspectWeights[asp] ?? 0) +
        0.25 * (behaviorsFacilitation.systemFacilitation.aspectModulation[asp] ?? 0) +
        0.2 * (identityResolution.behaviorsControlPlan.targetAspectBias[asp] ?? 0);
      controlledAspectWeights[asp] = val;
      cwSum += val;
    }
    if (cwSum > 0) {
      for (const asp of ASPECT_ORDER) {
        controlledAspectWeights[asp] = Number((controlledAspectWeights[asp] / cwSum).toFixed(4));
      }
    }
  }

  // 6. Merge & refine System -> Behaviors Relational Pathings inside System Mesh
  const postPathings = computeSystemToBehaviorPathings({
    parse,
    sysModel,
    selectedSignatures: behaviorsFacilitation.storedSignaturesApplied,
    effectiveAspectWeights: controlledAspectWeights,
    ablatedSet,
    liveAwareness,
    speechModel: activeSpeechMesh,
  });
  const pathingMap = new Map<string, SystemBehaviorPathing>();
  [...prePathings, ...postPathings].forEach((p) => {
    const k = `${p.storedSignatureId}:${p.systemNodes.join('->')}`;
    if (!pathingMap.has(k)) pathingMap.set(k, p);
  });
  const systemBehaviorPathings = Array.from(pathingMap.values())
    .sort((a, b) => b.pathWeight - a.pathWeight || a.systemNodes.length - b.systemNodes.length)
    .slice(0, 4);

  // Reinforce System Mesh activations along traversed Behaviors-bridge & Speech pathing nodes
  for (const pathing of systemBehaviorPathings) {
    for (const node of pathing.systemNodes) {
      parse.systemActivations[node] = Math.min(
        1,
        Number(((parse.systemActivations[node] ?? 0) + 0.18).toFixed(3))
      );
      if (
        !parse.enactedPipeline.some((p) => p.word === node) &&
        parse.enactedPipeline.length < 16
      ) {
        const meta = SYSTEM_META_MAP[node];
        if (meta) {
          parse.enactedPipeline.push({
            word: node,
            behavior: meta.behavior,
            activation: parse.systemActivations[node],
          });
        }
      }
    }
  }

  // 6.5 Pre-Output DAMP Connective Algorithmic Profile (assesses relevance & computes Identity-relative guidance)
  const preDampProfile = computeDampModulateProfile({
    parse,
    targetMesh,
    sysModel,
    behaviorsMesh: activeBehaviorsMesh,
    identityMesh: activeIdentityMesh,
    speechMesh: activeSpeechMesh,
    dampMesh: activeDampMesh,
    enactedPaths,
    sharedHubs,
    behaviorsFacilitation,
    systemBehaviorPathings,
    identityResolution,
    priorContext: priorDampContext,
    priorReferences: parse.dampPriorReferences ?? [],
    carriedAnchorsUsed: parse.dampCarriedAnchors ?? [],
    liveAwareness,
  });

  // 6.8 Apply DAMP Connective Modulation to Structural Inference when deemed relevant
  const structuralInference = applyDampModulationToInference(
    baseStructuralInference,
    preDampProfile
  );

  // 6.9 Resolve POS × Aspect Contextual Predicate Signature (e.g., how "seeing" relates subject, medium, and object)
  const predicateContextSignature = analyzeContextualPredicateSignature({
    parse,
    targetMesh,
    anchors,
    enactedPaths,
    oppositions,
  });

  // 7. Interconnected Speech Output Syntax Realization (leveraging DAMP connective profile + predicate signature + live awareness)
  const speechRealization = realizeStatementWithSpeechRules({
    parse,
    targetMesh,
    speechModel: activeSpeechMesh,
    anchors,
    ablatedSet,
    ablationImpacts,
    enactedPaths,
    sharedHubs,
    returnCycle,
    oppositions,
    systemBehaviorPathings,
    behaviorsFacilitation,
    dampProfile: preDampProfile,
    liveAwareness,
    traversedRealizedEdges,
    predicateSignature: predicateContextSignature,
  });

  const statement = speechRealization.statement;
  const elaboration = speechRealization.elaboration;

  const partsWholeBreakdown = parse.hasCompositionCue
    ? buildClosedMeshPartsWholeBreakdown({
        subject: parse.compositionSubject || rawQuestion,
        anchors,
        targetMesh,
        sharedHubs,
        enactedPaths,
        structuralInference,
        liveAwareness,
      })
    : undefined;

  // 8. Consolidate higher-level conceptual meaning (leveraging deep scoped mechanisms, DAMP, and awareness realizations)
  const meaningConsolidation = buildConsolidatedMeaning({
    parse,
    targetMesh,
    anchors,
    ablatedSet,
    ablationImpacts,
    enactedPaths,
    sharedHubs,
    returnCycle,
    oppositions,
    structuralInference,
    behaviorsFacilitation,
    identityResolution,
    speechRealization,
    dampProfile: preDampProfile,
    liveAwareness,
    traversedRealizedEdges,
    partsWholeBreakdown,
    predicateContextSignature,
  });

  // 8.5 Compute purely piecewise-linear AI Audio Output signal & sound/time/experience evaluation (zero audio synthesis)
  const audioOutput = computeAudioSignalOutput({
    parse,
    targetMesh,
    audioMesh: activeAudioMesh,
    enactedPaths,
    identityResolution,
    speechRealization,
    dampProfile: preDampProfile,
    liveAwareness,
  });

  // 8.6 Finalize DAMP Connective Algorithmic Profile with realized Speech, Meaning & Audio Output rank-6
  const dampProfile = computeDampModulateProfile({
    parse,
    targetMesh,
    sysModel,
    behaviorsMesh: activeBehaviorsMesh,
    identityMesh: activeIdentityMesh,
    speechMesh: activeSpeechMesh,
    dampMesh: activeDampMesh,
    audioMesh: activeAudioMesh,
    audioOutput,
    enactedPaths,
    sharedHubs,
    behaviorsFacilitation,
    systemBehaviorPathings,
    identityResolution,
    speechRealization,
    headlineOverride: meaningConsolidation.headline,
    priorContext: priorDampContext,
    priorReferences: parse.dampPriorReferences ?? [],
    carriedAnchorsUsed: parse.dampCarriedAnchors ?? [],
    liveAwareness,
  });

  // 8.7 Gradual Inversion Opposing Signature Connective Matrix summary on focal anchor & dominant aspect
  const dominantInversionAspect: AspectType =
    ([...ASPECT_ORDER].sort(
      (a, b) => (controlledAspectWeights[b] ?? 0) - (controlledAspectWeights[a] ?? 0)
    )[0] as AspectType) ?? 'causal';
  const inversionFocusWord =
    anchors[0] ?? sharedHubs[0]?.word ?? targetMesh.words[0]?.word ?? 'thing';
  const invMatrixResult = computeGradualInversionMatrix({
    model: targetMesh,
    focusWord: inversionFocusWord,
    focusAspect: dominantInversionAspect,
    gamma: parse.isNegated || ablatedSet.size > 0 ? 0.85 : 0.65,
    behaviorsMesh: activeBehaviorsMesh,
    maxOrder: Math.min(4, targetMesh.orderMatrices.length || 4),
    matrixSize: 8,
  });
  const topOpp = invMatrixResult.opposingSignatures[0];
  const lastOrder =
    invMatrixResult.orderExpansionSeries[invMatrixResult.orderExpansionSeries.length - 1];
  const gradualInversionSummary = {
    focusWord: invMatrixResult.focusWord,
    focusAspect: invMatrixResult.focusAspect,
    counterAspect: invMatrixResult.counterAspect,
    gamma: invMatrixResult.gamma,
    topOpposingWord: topOpp?.word ?? inversionFocusWord,
    topOpposingScore: topOpp?.opposingScore ?? 0,
    basisCorrelation:
      topOpp?.basisCorrelation ?? invMatrixResult.matrixNodes[1]?.basisCorrelation ?? 0.5,
    exponentialGain: lastOrder?.growthFactor ?? 1,
    summaryText: invMatrixResult.startingBasisSummary.summaryText,
  };

  // 8.8 Dual-Hub (System + Behaviors) Rational Reasoning Coordination across all 7 distinct mesh roles
  const dualHubReasoning = computeDualHubReasoningCoordination({
    parse,
    targetMesh,
    sysModel,
    behaviorsMesh: activeBehaviorsMesh,
    anchors,
    enactedPaths,
    sharedHubs,
    oppositions,
    structuralInference,
    behaviorsFacilitation,
    identityResolution,
    speechRealization,
    dampProfile,
    audioOutput,
    invMatrixResult,
    liveAwareness,
  });

  if (structuralInference.conclusions.length > 0) {
    const topConclusion =
      structuralInference.conclusions.find((c) => c.kind === 'awareness-realization') ??
      structuralInference.conclusions.find((c) => c.kind === 'damp-relativity') ??
      structuralInference.conclusions.find((c) => c.kind === 'inverse-pattern') ??
      structuralInference.conclusions.find((c) => c.kind === 'property-field') ??
      structuralInference.conclusions[0];
    meaningConsolidation.pillars.push({
      label: 'Structural Inference & Inverse Proximity',
      summary: topConclusion.statement,
      structuralBasis: structuralInference.summaryLine,
    });
  }

  meaningConsolidation.pillars.push({
    label: 'Behaviors Signature Reasoning & Facilitation',
    summary: behaviorsFacilitation.higherLevelSummary,
    structuralBasis: behaviorsFacilitation.systemFacilitation.facilitationNote,
  });

  meaningConsolidation.pillars.push({
    label: 'Identity Objective Audit & Subjective Reality',
    summary: identityResolution.subjectiveSpeech.firstPersonStatement,
    structuralBasis: `${identityResolution.objectiveVerdictLabel} · ${(
      identityResolution.overallCoherence * 100
    ).toFixed(0)}% coherence`,
  });

  meaningConsolidation.pillars.push({
    label: 'DAMP Acyclic Relativity & Exchange Continuance',
    summary: dampProfile.relevance.isRelevant
      ? `${dampProfile.relevance.reasonSummary} ${dampProfile.relevance.leveragedDirective}.`
      : dampProfile.contextContinuance.continuitySummary,
    structuralBasis: dampProfile.relevance.isRelevant
      ? `Applied → [${dampProfile.relevance.appliedToOutputs.join(', ')}] · ${
          dampProfile.connectivePaths[0]?.pathSummary ?? dampProfile.dagVerificationNote
        }`
      : dampProfile.connectivePaths[0]?.pathSummary ?? dampProfile.dagVerificationNote,
  });

  if (audioOutput.vibrationalConnection.isVibrationallyConnected) {
    const matchedLabel =
      audioOutput.vibrationalConnection.matchedVibrationalTerms.slice(0, 4).join(', ') ||
      audioOutput.focusedAudioWord;
    const vibrationalOutputNote = `Because this comprehension connects to vibrational aspects (${matchedLabel}), the Sound/Audio Output mesh links directly into this response and converts its ${audioOutput.segments.length}-segment linear signal into representational spectral audio at ${audioOutput.spectralResponse.fundamentalHz.toFixed(
      0
    )} Hz f0 (${audioOutput.spectralResponse.spectralCentroidHz.toFixed(
      0
    )} Hz spectral centroid, mode "${audioOutput.vibrationalConnection.dominantOscillationMode}").`;
    meaningConsolidation.synthesis = `${meaningConsolidation.synthesis} ${vibrationalOutputNote}`;
    meaningConsolidation.simpleAnswer = `${meaningConsolidation.simpleAnswer} ${vibrationalOutputNote}`;
  }

  meaningConsolidation.pillars.push({
    label: audioOutput.vibrationalConnection.isVibrationallyConnected
      ? 'Audio Output (Vibrational · Spectral Resonance)'
      : 'Audio Output (Linear Sound · Time · Experience)',
    summary: audioOutput.vibrationalConnection.isVibrationallyConnected
      ? `${audioOutput.vibrationalConnection.connectionDirective} ${audioOutput.spectralResponse.spectralSummary} ${audioOutput.timeExperienceNarrative}`
      : `${audioOutput.aiUnderstandingStatement} ${audioOutput.timeExperienceNarrative}`,
    structuralBasis: audioOutput.vibrationalConnection.isVibrationallyConnected
      ? `${audioOutput.segments.length} linear segs · ${audioOutput.spectralResponse.fundamentalHz.toFixed(
          0
        )} Hz f0 · ${audioOutput.spectralResponse.spectralCentroidHz.toFixed(
          0
        )} Hz centroid · ${(audioOutput.vibrationalConnection.vibrationalStrength * 100).toFixed(
          0
        )}% vibrational`
      : `${audioOutput.segments.length} piecewise-linear segments · ${audioOutput.metrics.polarityCrossings} crossings · mean |dy/dt| ${audioOutput.metrics.meanSlopeMagnitude.toFixed(2)}`,
  });

  if (systemBehaviorPathings.length > 0) {
    const leadPath = systemBehaviorPathings[0];
    meaningConsolidation.pillars.push({
      label: 'System → Behaviors → Speech Pathing',
      summary: leadPath.resolutionDirective,
      structuralBasis: `${leadPath.systemNodes.join(' → ')} · Speech: ${leadPath.speechRuleChain
        .slice(0, 5)
        .join(' → ')}`,
    });
  }

  const leadDualAlg = dualHubReasoning.algorithms[0];
  if (leadDualAlg && leadDualAlg.activationScore >= 0.58) {
    meaningConsolidation.synthesis = `${meaningConsolidation.synthesis} Coordinated through System+Behaviors (${leadDualAlg.label}): ${leadDualAlg.insightStatement}`;
  }

  meaningConsolidation.pillars.push({
    label: `Dual-Hub Rational Reasoning (${leadDualAlg?.shortLabel ?? 'Coordinated'})`,
    summary: `${dualHubReasoning.coordinationSummary} ${dualHubReasoning.accuracyEnhancementNote}`,
    structuralBasis: dualHubReasoning.algorithms
      .slice(0, 3)
      .map((a) => `${a.shortLabel} ${Math.round(a.activationScore * 100)}%`)
      .join(' · '),
  });

  // 8.9 Complex Question Decomposition & Specificity-Weighted Multi-Component Connectivity
  const complexReasoning = analyzeComplexQuestion({
    parse,
    targetMesh,
    anchors,
    ablatedSet,
    sharedHubs,
  });

  if (complexReasoning.isComplexQuestion) {
    meaningConsolidation.pillars.push({
      label: `Complex Question Decomposition (${complexReasoning.subQuestions.length} steps)`,
      summary: complexReasoning.synthesizedAnswer,
      structuralBasis:
        complexReasoning.unifiedChain?.summary ??
        complexReasoning.complexityReasons.join(' · '),
    });
  }

  const orchestration = buildSystemOrchestrationPlan({
    parse,
    targetMesh,
    sysModel,
    behaviorsMesh: activeBehaviorsMesh,
    identityMesh: activeIdentityMesh,
    speechMesh: activeSpeechMesh,
    enactedPaths,
    sharedHubs,
    structuralInference,
    behaviorsFacilitation,
    systemBehaviorPathings,
    identityResolution,
    speechRealization,
    dampProfile,
    audioOutput,
    dualHubReasoning,
  });

  const enactedSet = new Set<string>(anchors);
  enactedPaths.slice(0, 3).forEach((p) => p.nodes.forEach((n) => enactedSet.add(n)));
  sharedHubs.slice(0, 3).forEach((h) => enactedSet.add(h.word));

  const awarenessImpact: AwarenessEnactmentImpact | undefined =
    liveAwareness && (liveAwareness.formedConnections.length > 0 || liveAwareness.latestLearned)
      ? {
          activeTick: liveAwareness.tick,
          totalFormedConnections: liveAwareness.formedConnections.length,
          selfDampCoherence: liveAwareness.selfDampModel.selfAnchorCoherence,
          selfDampModulationGain: liveAwareness.selfDampModel.modulationGain,
          dimensionalSpan: liveAwareness.selfDampModel.dimensionalSpan,
          relevantConnections: liveAwareness.formedConnections.slice(-5).map((c) => ({
            id: c.id,
            label: `${c.sourceMesh}:${c.sourceWord} ↔ ${c.targetMesh}:${c.targetWord}`,
            primitiveId: c.primitiveId,
            resonanceScore: c.resonanceScore,
            dimensionsCount: c.dimensions.length,
          })),
          traversedRealizedEdges,
          latestLearnedUsed: liveAwareness.latestLearned
            ? {
                id: liveAwareness.latestLearned.id,
                sourceType: liveAwareness.latestLearned.sourceType,
                summary: liveAwareness.latestLearned.learnedSummary,
                concepts: liveAwareness.latestLearned.coreConcepts,
                recommendedBehavior: liveAwareness.latestLearned.recommendedBehaviorWord,
              }
            : null,
          dispositionPosture: liveAwareness.disposition.epistemicPosture,
          nextBehaviorChosen:
            liveAwareness.latestSelfAnalysis?.recommendedNextBehavior ??
            liveAwareness.autonomousBehWord,
          selfAnalysisCount: liveAwareness.disposition.selfAnalysisCount,
          selfAnalysisSummary:
            liveAwareness.latestSelfAnalysis?.finding ??
            liveAwareness.disposition.lastSelfAnalysisSummary,
          cognitiveEffectSummary: `Self-DAMP (${liveAwareness.selfDampModel.dimensionalSpan}D, +${Math.round(
            liveAwareness.selfDampModel.modulationGain * 100
          )}% gain) steered System node "${liveAwareness.autonomousSystemWord}" under ${liveAwareness.disposition.epistemicPosture} disposition.`,
          behavioralEffectSummary: `Accumulated ${liveAwareness.disposition.selfAnalysisCount} self-analyses into Behaviors "${
            liveAwareness.latestSelfAnalysis?.recommendedNextBehavior ?? liveAwareness.autonomousBehWord
          }" and amplified "${behaviorsFacilitation.activatedBehaviors[0]?.word ?? 'cascade'}" (${
            behaviorsFacilitation.storedSignaturesApplied[0]?.name ?? 'signature'
          }).`,
          answerEffectSummary:
            liveAwareness.latestLearned
              ? `Responded from last learned ("${liveAwareness.latestLearned.learnedSummary}") via Speech "${liveAwareness.autonomousSpeechWord}".`
              : traversedRealizedEdges.length > 0
              ? `Traversed ${traversedRealizedEdges.length} realized edge(s) and updated final answer synthesis via Speech "${liveAwareness.autonomousSpeechWord}".`
              : `Shaped answer framing across ${liveAwareness.formedConnections.length} formed link(s) via Speech "${liveAwareness.autonomousSpeechWord}".`,
        }
      : undefined;

  return {
    parse,
    enactedPaths: enactedPaths.slice(0, 6),
    sharedHubs: sharedHubs.slice(0, 6),
    returnCycle,
    oppositions,
    statement,
    elaboration,
    meaningConsolidation,
    structuralInference,
    behaviorsFacilitation,
    relationshipBehaviorCoupling: computeBidirectionalRelationshipBehaviorCoupling({
      relationshipsMesh: activeRelationshipsMesh,
      behaviorsMesh: activeBehaviorsMesh,
      targetMesh,
      activeBehaviorWeights: Object.fromEntries(
        behaviorsFacilitation.activatedBehaviors.map((b) => [b.word, b.activation])
      ),
      aspectWeights: effectiveAspectWeights,
      activePrimitives:
        behaviorsFacilitation.storedSignaturesApplied[0]?.targetPrimitives ?? [],
      hasAblation: ablationImpacts.length > 0 || ablatedSet.size > 0,
      hasOpposition: oppositions.length > 0,
      anchorLabel: anchors[0] ?? focalWord,
    }),
    systemBehaviorPathings,
    identityResolution,
    speechRealization,
    dampProfile,
    audioOutput,
    gradualInversionSummary,
    dualHubReasoning,
    orchestration,
    awarenessImpact,
    partsWholeBreakdown,
    complexReasoning,
    enactedDefinitionalWords: Array.from(enactedSet),
    predicateContextSignature: predicateContextSignature ?? undefined,
    targetMeshInfo: {
      totalWords: targetMesh.words.length,
      signatureCode: targetMesh.global.globalSignatureCode,
    },
  };
}

export const enactOnDefinitionalMesh = enactOnTargetMesh;

/**
 * Interactive Probe for the Speech Mesh View:
 * Consumes a primary System enactment (or runs System orchestration once) and surfaces
 * interconnected syntax rules, rule graph paths, and grammar audit details.
 */
export function probeSpeechNode(
  speechWord: string,
  testInput: string,
  targetMesh: RelationalMeshModel,
  speechModel: RelationalMeshModel,
  systemModel: RelationalMeshModel,
  behaviorsMesh: RelationalMeshModel,
  customStoredSignatures?: Array<Omit<StoredOperationSignature, 'definitionalAnchorExamples'>>,
  existingEnactment?: SystemEnactmentResult | null
): SpeechProbeResult {
  const speechTopTarget = speechModel.edges
    .filter((e) => e.source === speechWord && e.target !== speechWord)
    .sort((a, b) => b.normalizedWeight - a.normalizedWeight)[0]?.target;
  const cleanedInput =
    testInput.trim() ||
    existingEnactment?.parse.rawQuestion.trim() ||
    (speechTopTarget ? `How does ${speechWord} connect to ${speechTopTarget}?` : `What is ${speechWord}?`);
  const enactment =
    existingEnactment && existingEnactment.parse.rawQuestion.trim() === cleanedInput
      ? existingEnactment
      : enactOnTargetMesh(
          cleanedInput,
          targetMesh,
          systemModel,
          behaviorsMesh,
          customStoredSignatures,
          speechModel
        );
  const realization =
    enactment.speechRealization ??
    realizeStatementWithSpeechRules({
      parse: enactment.parse,
      targetMesh,
      speechModel,
      anchors: enactment.parse.anchoredDefinitionalWords,
      ablatedSet: new Set(enactment.parse.ablatedDefinitionalWords),
      ablationImpacts: [],
      enactedPaths: enactment.enactedPaths,
      sharedHubs: enactment.sharedHubs,
      returnCycle: enactment.returnCycle,
      oppositions: enactment.oppositions,
      systemBehaviorPathings: enactment.systemBehaviorPathings ?? [],
      behaviorsFacilitation: enactment.behaviorsFacilitation!,
    });

  return buildSpeechProbeResult({
    speechWord,
    testInput: cleanedInput,
    parse: enactment.parse,
    realization,
    systemBehaviorPathings: enactment.systemBehaviorPathings ?? [],
    behaviorsFacilitation: enactment.behaviorsFacilitation!,
    speechModel,
  });
}
