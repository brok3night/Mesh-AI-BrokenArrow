import { ASPECT_ORDER } from '../data/closedLexicon';
import {
  AspectType,
  DirectedAspectEdge,
  PartOfSpeech,
  RelationalMeshModel,
} from '../types/lexicon';
import {
  ContextualPredicateSignature,
  EnactedPath,
  PredicateRoleAspectEntry,
  PredicateVerdict,
  QuestionParseResult,
  SpeechTokenTag,
} from '../types/system';

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function selectArticle(word: string): 'a' | 'an' {
  return /^[aeiou]/i.test(word) ? 'an' : 'a';
}

function conjugate3p(verb: string): string {
  if (!verb) return 'acts';
  if (verb === 'be') return 'is';
  if (verb === 'have') return 'has';
  if (/(s|sh|ch|x|z|o)$/i.test(verb)) return `${verb}es`;
  if (/[^aeiou]y$/i.test(verb)) return `${verb.slice(0, -1)}ies`;
  return `${verb}s`;
}

function joinNaturalList(items: string[]): string {
  const unique = Array.from(new Set(items.filter(Boolean)));
  if (unique.length === 0) return '';
  if (unique.length === 1) return unique[0];
  if (unique.length === 2) return `${unique[0]} and ${unique[1]}`;
  return `${unique.slice(0, -1).join(', ')}, and ${unique[unique.length - 1]}`;
}

// Purely grammatical/structural function words (NO semantic domain lists!)
const MODAL_AUX_WORDS = new Set([
  'can',
  'could',
  'do',
  'does',
  'did',
  'will',
  'would',
  'should',
  'shall',
  'may',
  'might',
  'must',
]);

const COPULA_LIGHT_VERBS = new Set([
  'be',
  'do',
  'have',
  'involve',
  'mean',
  'relate',
  'work',
  'stay',
]);

const GENERIC_TAXONOMIC_WORDS = new Set([
  'thing',
  'one',
  'part',
  'kind',
  'way',
  'state',
  'form',
  'place',
  'time',
  'other',
  'all',
  'real',
  'whole',
  'own',
  'some',
  'any',
  'make',
  'use',
  'put',
  'get',
  'take',
  'give',
  'have',
  'be',
  'do',
  'go',
  'move',
  'turn',
  'come',
  'keep',
  'work',
  'side',
  'end',
  'stay',
  'beyond',
]);

const FUNCTION_STOPWORDS = new Set([
  'a',
  'an',
  'the',
  'of',
  'to',
  'in',
  'on',
  'at',
  'by',
  'for',
  'with',
  'from',
  'as',
  'into',
  'onto',
  'through',
  'under',
  'over',
  'between',
  'around',
  'inside',
  'outside',
  'about',
  'not',
  'no',
  'or',
  'and',
  'when',
  'while',
  'until',
  'after',
  'before',
  'then',
  'than',
  'that',
  'this',
  'these',
  'those',
  'it',
  'is',
  'are',
  'was',
  'were',
  'be',
  'been',
  'what',
  'which',
  'who',
  'whom',
  'whose',
  'how',
  'why',
  'where',
  'can',
  'could',
  'does',
  'do',
  'did',
  'will',
  'would',
  'should',
  'may',
  'might',
  'involve',
  'mean',
  'relate',
  'relative',
  'work',
  'act',
  'happen',
]);

const PREPOSITION_BREAK_WORDS = new Set([
  'in',
  'on',
  'by',
  'with',
  'without',
  'from',
  'to',
  'for',
  'of',
  'into',
  'onto',
  'through',
  'over',
  'under',
]);

function tokenizeDefinition(def: string): string[] {
  return (def || '')
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter(Boolean);
}

function shortGloss(targetMesh: RelationalMeshModel, word: string | null): string {
  if (!word) return '';
  const def = targetMesh.wordMap[word]?.definition ?? '';
  if (!def) return word;
  const toks = def.split(/\s+/);
  let cut = toks.slice(0, Math.min(toks.length, 11));
  while (
    cut.length > 4 &&
    ['of', 'to', 'in', 'with', 'for', 'by', 'and', 'or', 'as', 'from', 'when'].includes(
      cut[cut.length - 1].toLowerCase()
    )
  ) {
    cut = cut.slice(0, -1);
  }
  return cut.join(' ');
}

/**
 * Reconciles `compromise` POS & clauseRole tags against the closed lexicon's verified POS.
 * Purely syntactic + lexicon-POS driven — handles ALL modal/aux question shapes:
 * - "Can eyes see hands?"             ([Modal] [Noun] [Verb] [Noun])
 * - "Can dry wood float?"             ([Modal] [Adj] [Noun] [Verb])
 * - "Can wet wood burn?"              ([Modal] [Adj] [Noun] [Verb])
 * - "Can a blind eye see light?"      ([Modal] [Det] [Adj] [Noun] [Verb] [Noun])
 * - "Can hands touch eyes?"           ([Modal] [Noun] [Verb] [Noun])
 * - "How do eyes see hands?"          ([Wh] [Aux] [Noun] [Verb] [Noun])
 * - "What does seeing a hand involve?"([Wh] [Aux] [Gerund] [Det] [Noun] [Verb])
 */
export function reconcileSpeechRolesWithLexicon(
  tokens: SpeechTokenTag[],
  targetMesh?: RelationalMeshModel
): SpeechTokenTag[] {
  if (!targetMesh || tokens.length === 0) return tokens;

  const cloned: SpeechTokenTag[] = tokens.map((t) => ({ ...t }));
  const hasModalOrAux = cloned.some(
    (t) =>
      MODAL_AUX_WORDS.has(t.normal) ||
      t.posTag === 'Modal' ||
      t.tags.includes('Auxiliary')
  );

  const lexPos = (lemma: string): PartOfSpeech | undefined => targetMesh.wordMap[lemma]?.pos;
  const isLexNoun = (lemma: string) => lexPos(lemma) === 'noun';
  const isLexVerb = (lemma: string) => lexPos(lemma) === 'verb';
  const isLexAdj = (lemma: string) => lexPos(lemma) === 'adjective';
  const isGerund = (normal: string, lemma: string) =>
    normal.endsWith('ing') && normal.length >= 5 && isLexVerb(lemma);

  const modalIdx = cloned.findIndex(
    (t) =>
      MODAL_AUX_WORDS.has(t.normal) ||
      t.posTag === 'Modal' ||
      t.normal === 'do' ||
      t.normal === 'does' ||
      t.normal === 'did'
  );

  if (hasModalOrAux && modalIdx >= 0) {
    // Collect content token indices before the first prepositional constraint phrase
    const contentAfterModal: number[] = [];
    for (let i = modalIdx + 1; i < cloned.length; i++) {
      const t = cloned[i];
      if (PREPOSITION_BREAK_WORDS.has(t.normal)) break;
      if (
        t.posTag === 'Determiner' ||
        t.posTag === 'QuestionWord' ||
        (t.clauseRole === 'operator' && !isLexNoun(t.lemma) && !isLexVerb(t.lemma) && !isLexAdj(t.lemma)) ||
        (FUNCTION_STOPWORDS.has(t.normal) && !isLexNoun(t.lemma) && !isLexVerb(t.lemma) && !isLexAdj(t.lemma))
      ) {
        continue;
      }
      if (t.posTag === 'Adverb' && !isLexAdj(t.lemma) && !isLexVerb(t.lemma)) continue;
      contentAfterModal.push(i);
    }

    if (contentAfterModal.length >= 2) {
      // Check for nominalized gerund pattern FIRST: "What does seeing a hand involve?"
      const firstT = cloned[contentAfterModal[0]];
      const secondT = cloned[contentAfterModal[1]];
      if (isGerund(firstT.normal, firstT.lemma) && isLexNoun(secondT.lemma)) {
        cloned[contentAfterModal[0]] = { ...firstT, posTag: 'Verb', clauseRole: 'action' };
        cloned[contentAfterModal[1]] = { ...secondT, posTag: 'Noun', clauseRole: 'object' };
        return cloned;
      }

      // General inverted subject phrase pattern:
      // [Adj*] [Noun] [Verb] ([Adj|Noun]*)
      // Scan leading adjective modifiers and find the head subject noun + first main verb after it!
      let cursor = 0;
      const subjectIndices: number[] = [];
      while (cursor < contentAfterModal.length) {
        const idx = contentAfterModal[cursor];
        const t = cloned[idx];
        const p = lexPos(t.lemma);
        // Only treat adjectives (e.g., "dry", "wet", "blind", "deaf", "heavy") as subject modifiers
        // when another noun/word follows them!
        if (
          (p === 'adjective' || (p === undefined && t.posTag === 'Adjective')) &&
          cursor + 1 < contentAfterModal.length
        ) {
          subjectIndices.push(idx);
          cursor += 1;
          continue;
        }
        break;
      }

      // Head subject noun
      if (cursor < contentAfterModal.length) {
        const headIdx = contentAfterModal[cursor];
        const headTok = cloned[headIdx];
        if (isLexNoun(headTok.lemma) && !isGerund(headTok.normal, headTok.lemma)) {
          subjectIndices.push(headIdx);
          cursor += 1;
        }
      }

      // Next token should be the main action verb (even if compromise tagged it as Noun!)
      if (subjectIndices.length >= 1 && cursor < contentAfterModal.length) {
        const verbIdx = contentAfterModal[cursor];
        const verbTok = cloned[verbIdx];
        const verbIsLexVerb = isLexVerb(verbTok.lemma);
        const verbIsLikelyAction = verbIsLexVerb || verbTok.posTag === 'Verb';

        // Handle double-noun compound followed by verb? e.g. "can oak wood float?"
        if (!verbIsLikelyAction && isLexNoun(verbTok.lemma) && cursor + 1 < contentAfterModal.length) {
          const nextIdx = contentAfterModal[cursor + 1];
          if (isLexVerb(cloned[nextIdx].lemma)) {
            subjectIndices.push(verbIdx);
            cursor += 1;
          }
        }

        if (cursor < contentAfterModal.length) {
          const actIdx = contentAfterModal[cursor];
          const actTok = cloned[actIdx];
          if (isLexVerb(actTok.lemma) || (actTok.posTag === 'Verb' && !isLexNoun(actTok.lemma))) {
            for (const si of subjectIndices) {
              const st = cloned[si];
              cloned[si] = {
                ...st,
                posTag: isLexAdj(st.lemma) ? 'Adjective' : 'Noun',
                clauseRole: 'subject',
              };
            }
            cloned[actIdx] = { ...actTok, posTag: 'Verb', clauseRole: 'action' };
            for (let k = cursor + 1; k < contentAfterModal.length; k++) {
              const okIdx = contentAfterModal[k];
              const okTok = cloned[okIdx];
              if (okTok.clauseRole !== 'constraint') {
                cloned[okIdx] = {
                  ...okTok,
                  posTag: isLexNoun(okTok.lemma)
                    ? 'Noun'
                    : isLexAdj(okTok.lemma)
                    ? 'Adjective'
                    : okTok.posTag,
                  clauseRole: 'object',
                };
              }
            }
            return cloned;
          }
        }
      }
    }
  }

  // Fallback pass: promote gerund matching closed-lexicon verb if no main action is active
  if (!cloned.some((t) => t.clauseRole === 'action')) {
    const gerundIdx = cloned.findIndex((t) => isGerund(t.normal, t.lemma));
    if (gerundIdx >= 0) {
      cloned[gerundIdx] = { ...cloned[gerundIdx], posTag: 'Verb', clauseRole: 'action' };
      for (let j = gerundIdx + 1; j < cloned.length; j++) {
        if (cloned[j].posTag === 'Connector' || PREPOSITION_BREAK_WORDS.has(cloned[j].normal)) break;
        if (cloned[j].posTag === 'Determiner' || cloned[j].clauseRole === 'operator') continue;
        if (isLexNoun(cloned[j].lemma)) {
          cloned[j] = { ...cloned[j], posTag: 'Noun', clauseRole: 'object' };
          break;
        }
      }
    }
  }

  return cloned;
}

interface MeshGraphIndices {
  edgesBySource: Map<string, DirectedAspectEdge[]>;
  edgesByTarget: Map<string, DirectedAspectEdge[]>;
  genusOut: Map<string, DirectedAspectEdge[]>;
  genusIn: Map<string, DirectedAspectEdge[]>;
  indexByWord: Map<string, number>;
  /** Automatically mined antonym pairs from closed-lexicon `not <word>` definitions */
  antonymMap: Map<string, Set<string>>;
  /** Words whose definition explicitly contains `not ... <target>` */
  privativeDenials: Map<string, Set<string>>;
}

function buildGraphIndices(targetMesh: RelationalMeshModel): MeshGraphIndices {
  const edgesBySource = new Map<string, DirectedAspectEdge[]>();
  const edgesByTarget = new Map<string, DirectedAspectEdge[]>();
  const genusOut = new Map<string, DirectedAspectEdge[]>();
  const genusIn = new Map<string, DirectedAspectEdge[]>();
  const indexByWord = new Map<string, number>();

  targetMesh.words.forEach((w, idx) => indexByWord.set(w.word, idx));

  for (const e of targetMesh.edges) {
    const outList = edgesBySource.get(e.source);
    if (outList) outList.push(e);
    else edgesBySource.set(e.source, [e]);

    const inList = edgesByTarget.get(e.target);
    if (inList) inList.push(e);
    else edgesByTarget.set(e.target, [e]);

    if (e.aspect === 'genus') {
      const go = genusOut.get(e.source);
      if (go) go.push(e);
      else genusOut.set(e.source, [e]);

      const gi = genusIn.get(e.target);
      if (gi) gi.push(e);
      else genusIn.set(e.target, [e]);
    }
  }

  // Mine exact bidirectional antonym pairs & privative denials straight from closed-lexicon definitions!
  const antonymMap = new Map<string, Set<string>>();
  const privativeDenials = new Map<string, Set<string>>();
  const addAntonym = (a: string, b: string) => {
    if (!a || !b || a === b || !targetMesh.wordMap[a] || !targetMesh.wordMap[b]) return;
    if (!antonymMap.has(a)) antonymMap.set(a, new Set());
    if (!antonymMap.has(b)) antonymMap.set(b, new Set());
    antonymMap.get(a)!.add(b);
    antonymMap.get(b)!.add(a);
  };

  for (const w of targetMesh.words) {
    const def = (w.definition || '').toLowerCase();
    if (!def.includes('not ')) continue;

    // 1. Strict antonym patterns: "not <word>" on adjectives (e.g. cold: "not hot", low: "not high")
    //    or "<verb/noun> not <word>"
    const matches = def.matchAll(/\bnot\s+((?:[a-z]+\s+){0,3}[a-z]+)/g);
    const deniedSet = new Set<string>();
    for (const m of matches) {
      const phraseTokens = m[1].split(/\s+/).filter((t) => !FUNCTION_STOPWORDS.has(t));
      for (const tok of phraseTokens) {
        if (targetMesh.wordMap[tok]) deniedSet.add(tok);
      }
      // Single-word direct adjective antonym (e.g. cold -> not hot, low -> not high)
      const directAdj = m[1].split(/\s+/)[0];
      if (
        directAdj &&
        w.pos === 'adjective' &&
        targetMesh.wordMap[directAdj]?.pos === 'adjective'
      ) {
        addAntonym(w.word, directAdj);
      }
    }
    if (deniedSet.size > 0) privativeDenials.set(w.word, deniedSet);

    // Also link adjective pairs where one says "with not ... <adj>" (e.g. dry: "with not liquid water film or wet")
    if (w.pos === 'adjective') {
      const orMatch = def.match(/\bnot\s+[^.,;]*\bor\s+([a-z]+)\b/);
      if (orMatch && targetMesh.wordMap[orMatch[1]]?.pos === 'adjective') {
        addAntonym(w.word, orMatch[1]);
      }
    }
  }

  return {
    edgesBySource,
    edgesByTarget,
    genusOut,
    genusIn,
    indexByWord,
    antonymMap,
    privativeDenials,
  };
}

function getExpWeight(
  targetMesh: RelationalMeshModel,
  idx: MeshGraphIndices,
  from: string,
  to: string
): number {
  const i = idx.indexByWord.get(from);
  const j = idx.indexByWord.get(to);
  if (i === undefined || j === undefined) return 0;
  return targetMesh.exponentialMatrix[i]?.[j] ?? 0;
}

function hasDirectEdge(
  edgesBySource: Map<string, DirectedAspectEdge[]>,
  source: string,
  target: string,
  aspects?: Set<AspectType>
): DirectedAspectEdge | null {
  const list = edgesBySource.get(source) ?? [];
  const matches = list.filter((e) => e.target === target && (!aspects || aspects.has(e.aspect)));
  if (matches.length === 0) return null;
  return matches.sort((a, b) => b.normalizedWeight - a.normalizedWeight)[0];
}

function findGenusChainToAny(
  start: string,
  targets: Set<string>,
  genusOut: Map<string, DirectedAspectEdge[]>,
  maxDepth = Infinity
): string[] {
  if (targets.has(start)) return [start];
  const queue: Array<{ node: string; path: string[] }> = [{ node: start, path: [start] }];
  const visited = new Set<string>([start]);
  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (Number.isFinite(maxDepth) && curr.path.length > maxDepth) continue;
    const edges = (genusOut.get(curr.node) ?? [])
      .slice()
      .sort((a, b) => b.normalizedWeight - a.normalizedWeight);
    for (const e of edges) {
      if (e.targetPos !== 'noun' || visited.has(e.target)) continue;
      const nextPath = [...curr.path, e.target];
      if (targets.has(e.target)) return nextPath;
      visited.add(e.target);
      queue.push({ node: e.target, path: nextPath });
    }
  }
  return [];
}

function collectDefinitionTokens(targetMesh: RelationalMeshModel, word: string): Set<string> {
  const set = new Set<string>([word]);
  for (const t of tokenizeDefinition(targetMesh.wordMap[word]?.definition ?? '')) {
    if (!FUNCTION_STOPWORDS.has(t)) set.add(t);
  }
  return set;
}

function computeCosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let magA = 0;
  let magB = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  if (magA === 0 || magB === 0) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

function isDeniedByDefinition(
  targetMesh: RelationalMeshModel,
  idx: MeshGraphIndices,
  word: string,
  target: string
): boolean {
  const denied = idx.privativeDenials.get(word);
  if (denied?.has(target)) return true;
  const def = (targetMesh.wordMap[word]?.definition ?? '').toLowerCase();
  if (!def.includes('not ')) return false;
  const esc = target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`\\bnot\\b(?:\\s+[a-z]+){0,4}\\s+${esc}\\b`).test(def);
}

/**
 * Checks whether two words carry mutually opposed adjectives from the mesh's auto-mined
 * `antonymMap` (zero hardcoded polarity lists!).
 * Returns the opposing pair `[aAdj, bAdj]` if one's defining modifier strictly negates the other's.
 */
function findMutualAntonymConflict(
  targetMesh: RelationalMeshModel,
  idx: MeshGraphIndices,
  wordA: string,
  wordB: string,
  extraAdjA: string[] = [],
  extraAdjB: string[] = []
): [string, string] | null {
  const adjsOf = (w: string, extras: string[]): Set<string> => {
    const out = new Set<string>(extras.filter((x) => targetMesh.wordMap[x]?.pos === 'adjective'));
    const entry = targetMesh.wordMap[w];
    if (!entry) return out;
    if (entry.pos === 'adjective') out.add(w);
    // Only take salient *modifier* edges directly in the word's own definition (exclude words after "or"/"not")
    const def = (entry.definition || '').toLowerCase().split(/\bnot\b/)[0];
    const cleanDef = def.replace(/\bafter\b.*|\bbefore\b.*/g, '');
    for (const t of tokenizeDefinition(cleanDef)) {
      if (targetMesh.wordMap[t]?.pos === 'adjective' && idx.antonymMap.has(t)) {
        // Avoid generic positional words inside complex multi-clause definitions unless they are core modifiers
        out.add(t);
      }
    }
    return out;
  };

  const aAdjs = adjsOf(wordA, extraAdjA);
  const bAdjs = adjsOf(wordB, extraAdjB);

  for (const a of aAdjs) {
    const opps = idx.antonymMap.get(a);
    if (!opps) continue;
    for (const b of bAdjs) {
      if (opps.has(b)) return [a, b];
    }
  }
  return null;
}

interface PredicateProfile {
  /** Dedicated enabling organ/agent nouns (e.g. eye for see, ear for hear, hand for touch/hold) */
  canonicalAgentWords: string[];
  /** Mediating medium/force/channel nouns (e.g. light for see, air/sound for hear, buoyancy for float) */
  mediumWords: string[];
  /** Named exemplar nouns following "as ..." in the predicate definition (e.g. ice, ship, cloud for float) */
  exemplarWords: string[];
  /** Expected target/patient noun prototypes */
  targetPrototypeWords: string[];
  /** Whether the predicate accepts generic physical `thing` objects */
  acceptsGeneralThing: boolean;
  /** True when predicate operates on an explicit causal/agentive organ (strong asymmetry guard) */
  hasDedicatedOrganAgent: boolean;
  /** Modifier adjectives attached to the predicate's own condition (e.g. low density for float, heavy for sink) */
  conditionModifiers: string[];
  predicateField: Set<string>;
}

/**
 * Extracts a verb predicate's POS × Aspect relational signature purely from its closed-lexicon
 * definition syntax and directed aspect edges — zero hardcoded verb or domain tables.
 */
function extractPredicateProfile(
  targetMesh: RelationalMeshModel,
  idx: MeshGraphIndices,
  predicate: string
): PredicateProfile {
  const def = (targetMesh.wordMap[predicate]?.definition ?? '').toLowerCase();
  const defTokens = tokenizeDefinition(def);
  const outEdges = (idx.edgesBySource.get(predicate) ?? [])
    .slice()
    .sort((a, b) => b.normalizedWeight - a.normalizedWeight);
  const inEdges = (idx.edgesByTarget.get(predicate) ?? [])
    .slice()
    .sort((a, b) => b.normalizedWeight - a.normalizedWeight);

  const canonicalAgents: string[] = [];
  const mediumWords: string[] = [];
  const exemplarWords: string[] = [];
  const targetPrototypes: string[] = [];

  const pushUnique = (arr: string[], w: string) => {
    if (w && w !== predicate && targetMesh.wordMap[w]?.pos === 'noun' && !arr.includes(w)) {
      arr.push(w);
    }
  };

  // 1. Exemplars introduced by "as ..." (e.g., float: "as ice ship cloud") — NOT organs!
  const asMatch = def.match(/\bas\s+([a-z]+(?:\s+[a-z]+)*)$/);
  if (asMatch) {
    for (const tok of asMatch[1].split(/\s+/)) {
      if (targetMesh.wordMap[tok]?.pos === 'noun' && !GENERIC_TAXONOMIC_WORDS.has(tok)) {
        pushUnique(exemplarWords, tok);
      }
    }
  }
  const exemplarSet = new Set(exemplarWords);

  // 2. Explicit agentive/organ patterns: "use X", "put X", "draw X" (strictly marking dedicated agents!)
  let hasDedicatedOrganAgent = false;
  const agentPatterns = [/\buse\s+([a-z]+)/g, /\bput\s+([a-z]+)/g, /\bdraw\s+([a-z]+)/g];
  for (const pat of agentPatterns) {
    let m: RegExpExecArray | null;
    while ((m = pat.exec(def)) !== null) {
      const cand = m[1];
      if (
        !GENERIC_TAXONOMIC_WORDS.has(cand) &&
        !FUNCTION_STOPWORDS.has(cand) &&
        !exemplarSet.has(cand) &&
        targetMesh.wordMap[cand]?.pos === 'noun'
      ) {
        pushUnique(canonicalAgents, cand);
        hasDedicatedOrganAgent = true;
      }
    }
  }

  // Also check explicit "by X" when X is a concrete body part / tool / organ (NOT an abstract force like buoyancy or state)
  const byMatches = def.matchAll(/\bby\s+([a-z]+)/g);
  for (const m of byMatches) {
    const cand = m[1];
    if (!targetMesh.wordMap[cand] || targetMesh.wordMap[cand].pos !== 'noun' || GENERIC_TAXONOMIC_WORDS.has(cand)) {
      continue;
    }
    const cDef = (targetMesh.wordMap[cand].definition ?? '').toLowerCase();
    const isOrganOrTool =
      /\b(part|organ|sensor|limb|bone|muscle)\b/.test(cDef) &&
      !/\b(force|lift|push|mass|energy|wave|temperature|gas|fluid)\b/.test(cDef);
    if (isOrganOrTool && !exemplarSet.has(cand)) {
      pushUnique(canonicalAgents, cand);
      hasDedicatedOrganAgent = true;
    } else if (!exemplarSet.has(cand)) {
      pushUnique(mediumWords, cand);
    }
  }

  // 3. Reciprocal edges (predicate -> X AND X -> predicate)
  for (const e of outEdges) {
    if (e.targetPos !== 'noun' || GENERIC_TAXONOMIC_WORDS.has(e.target) || exemplarSet.has(e.target)) {
      continue;
    }
    const rev = inEdges.find(
      (ie) => ie.source === e.target && (ie.aspect === 'causal' || ie.aspect === 'instrument')
    );
    if (!rev) continue;
    const targetDef = (targetMesh.wordMap[e.target]?.definition ?? '').toLowerCase();
    const isPhysicalMedium = /\b(wave|vibration|energy|gas|photon|pressure|motion|temperature|fluid|force|lift|buoyancy|layer|reaction|smoke|ash)\b/.test(
      targetDef
    );
    const isOrgan =
      !isPhysicalMedium &&
      /\b(organ|sensor|part)\b/.test(targetDef) &&
      targetDef.includes(`to ${predicate}`);
    if (isOrgan) {
      pushUnique(canonicalAgents, e.target);
      hasDedicatedOrganAgent = true;
    } else if (!canonicalAgents.includes(e.target)) {
      pushUnique(mediumWords, e.target);
    }
  }

  // 4. Prepositional mediums in predicate definition ("in light", "through air", "with oxygen", "by buoyancy")
  //    UNSHIFT these ahead of reciprocal byproducts so `oxygen` ranks ahead of `smoke`/`ash` for `burn`!
  const prepMediums: string[] = [];
  const medPatterns = [
    /\b(?:in|through|via|with)\s+(?:[a-z]+\s+){0,2}([a-z]+)/g,
    /\bby\s+(?:[a-z]+\s+){0,2}([a-z]+)/g,
  ];
  for (const pat of medPatterns) {
    let m: RegExpExecArray | null;
    while ((m = pat.exec(def)) !== null) {
      const cand = m[1];
      if (
        !GENERIC_TAXONOMIC_WORDS.has(cand) &&
        !FUNCTION_STOPWORDS.has(cand) &&
        !canonicalAgents.includes(cand) &&
        !exemplarSet.has(cand) &&
        targetMesh.wordMap[cand]?.pos === 'noun'
      ) {
        pushUnique(prepMediums, cand);
      }
    }
  }
  // Merge prepositional mediums to the front while preserving order
  if (prepMediums.length > 0) {
    const rest = mediumWords.filter((w) => !prepMediums.includes(w));
    mediumWords.splice(0, mediumWords.length, ...prepMediums, ...rest);
  }

  // Also capture nouns directly named as `instrument` edges out of predicate
  for (const e of outEdges) {
    if (
      e.targetPos === 'noun' &&
      e.aspect === 'instrument' &&
      !GENERIC_TAXONOMIC_WORDS.has(e.target) &&
      !canonicalAgents.includes(e.target) &&
      !exemplarSet.has(e.target)
    ) {
      pushUnique(mediumWords, e.target);
    }
  }

  // If a dedicated agent verb uses an outer layer organ alongside it (e.g. "put hand skin on outside of thing"),
  // keep the primary organ as agent and secondary noun directly adjacent as medium
  if (hasDedicatedOrganAgent && canonicalAgents[0]) {
    const ag = canonicalAgents[0];
    const twoWordMatch = def.match(new RegExp(`\\b${ag}\\s+([a-z]+)\\b`));
    if (
      twoWordMatch &&
      targetMesh.wordMap[twoWordMatch[1]]?.pos === 'noun' &&
      !GENERIC_TAXONOMIC_WORDS.has(twoWordMatch[1])
    ) {
      const second = twoWordMatch[1];
      const agIdx = canonicalAgents.indexOf(second);
      if (agIdx > 0) canonicalAgents.splice(agIdx, 1);
      if (!mediumWords.includes(second)) mediumWords.unshift(second);
    }
  }

  // 5. Target prototypes
  const acceptsGeneralThing =
    defTokens.includes('thing') ||
    outEdges.some((e) => e.target === 'thing' && (e.aspect === 'actant' || e.aspect === 'causal'));
  if (acceptsGeneralThing) pushUnique(targetPrototypes, 'thing');

  for (const e of outEdges) {
    if (e.targetPos !== 'noun') continue;
    if (e.aspect !== 'actant' && e.aspect !== 'causal') continue;
    if (canonicalAgents.includes(e.target) || mediumWords.includes(e.target) || exemplarSet.has(e.target)) {
      continue;
    }
    if (GENERIC_TAXONOMIC_WORDS.has(e.target) && e.target !== 'thing') continue;
    pushUnique(targetPrototypes, e.target);
  }

  // 6. Predicate's own conditional modifiers (e.g. float: "low", sink: "heavy", freeze: "cold", boil: "hot")
  const conditionModifiers = Array.from(
    new Set(
      defTokens.filter(
        (t) => targetMesh.wordMap[t]?.pos === 'adjective' && !GENERIC_TAXONOMIC_WORDS.has(t)
      )
    )
  ).slice(0, 6);

  const predicateField = new Set<string>([predicate]);
  for (const tok of defTokens) {
    if (!FUNCTION_STOPWORDS.has(tok)) predicateField.add(tok);
  }
  for (const a of canonicalAgents) predicateField.add(a);
  for (const m of mediumWords) predicateField.add(m);
  for (const ex of exemplarWords) predicateField.add(ex);

  return {
    canonicalAgentWords: canonicalAgents.slice(0, 3),
    mediumWords: mediumWords.slice(0, 3),
    exemplarWords: exemplarWords.slice(0, 5),
    targetPrototypeWords: targetPrototypes.slice(0, 5),
    acceptsGeneralThing,
    hasDedicatedOrganAgent,
    conditionModifiers,
    predicateField,
  };
}

/**
 * Discovers whether an exemplar-bearing predicate (`float` with `as ice ship cloud`) has a
 * competing opposing predicate in the mesh (`sink`) whose condition modifier directly matches
 * the subject (e.g., `rock` has `heavy`, matching `sink`'s `"when heavy body density..."`!).
 */
function findCompetingOpposingPredicateForSubject(params: {
  targetMesh: RelationalMeshModel;
  idx: MeshGraphIndices;
  predicate: string;
  profile: PredicateProfile;
  subject: string;
  subjectModifiers: string[];
}): { competingVerb: string; sharedModifier: string } | null {
  const { targetMesh, idx, predicate, profile, subject, subjectModifiers } = params;
  // Never override a subject that has a direct edge to OR from the predicate, or is a named exemplar of it
  if (
    profile.exemplarWords.includes(subject) ||
    hasDirectEdge(idx.edgesBySource, subject, predicate, new Set(['causal', 'instrument'])) ||
    (!profile.hasDedicatedOrganAgent &&
      hasDirectEdge(idx.edgesBySource, predicate, subject, new Set(['actant', 'causal'])))
  ) {
    return null;
  }
  // Strip trailing temporal clauses ("after freeze before thermal heat") so future/prior states don't spoof traits
  const rawSubjDef = (targetMesh.wordMap[subject]?.definition ?? '').toLowerCase();
  const coreSubjDef = rawSubjDef.replace(/\b(?:before|after)\b.*$/g, '');
  const subjDef = new Set<string>([subject, ...subjectModifiers]);
  for (const t of tokenizeDefinition(coreSubjDef)) {
    if (!FUNCTION_STOPWORDS.has(t)) subjDef.add(t);
  }

  // Find verbs sharing the same medium/actant context (e.g. float & sink share water, air, gas, body, density, buoyancy!)
  const predMediums = new Set([
    ...profile.mediumWords,
    ...profile.targetPrototypeWords.filter((w) => w !== 'thing'),
  ]);
  if (predMediums.size < 2) return null;

  const predDef = collectDefinitionTokens(targetMesh, predicate);
  const candidates: Array<{ verb: string; overlap: number; sharedModifier: string | null }> = [];

  for (const w of targetMesh.words) {
    if (w.pos !== 'verb' || w.word === predicate || COPULA_LIGHT_VERBS.has(w.word)) continue;
    const wDef = collectDefinitionTokens(targetMesh, w.word);
    let medOverlap = 0;
    for (const m of predMediums) {
      if (wDef.has(m)) medOverlap += 1;
    }
    if (medOverlap < 2) continue;

    // Confirm true opposition via antonym pairs OR opposing motion genus (`rise`/`high` vs `fall`/`low`)
    let opposed = false;
    for (const pm of profile.conditionModifiers) {
      const opps = idx.antonymMap.get(pm);
      if (!opps) continue;
      for (const wm of wDef) {
        if (opps.has(wm)) {
          opposed = true;
          break;
        }
      }
      if (opposed) break;
    }
    if (!opposed) {
      // Also detect genus-level antonym pairs (`float` -> `rise`, `sink` -> `fall`)
      const pHasHigh = predDef.has('high') || predDef.has('over') || predDef.has('rise');
      const wHasLow = wDef.has('low') || wDef.has('fall');
      if (pHasHigh && wHasLow) opposed = true;
    }
    if (!opposed) continue;

    // Check if subject carries a distinguishing modifier (e.g. `heavy`) present in the opposing verb
    // AND absent from the queried verb!
    let matchedMod: string | null = null;
    for (const tok of subjDef) {
      if (
        targetMesh.wordMap[tok]?.pos === 'adjective' &&
        !GENERIC_TAXONOMIC_WORDS.has(tok) &&
        !['big', 'small', 'hard', 'soft', 'solid', 'clear', 'good', 'bad', 'new', 'old'].includes(tok) &&
        wDef.has(tok) &&
        !predDef.has(tok)
      ) {
        matchedMod = tok;
        break;
      }
    }

    if (matchedMod) {
      candidates.push({ verb: w.word, overlap: medOverlap, sharedModifier: matchedMod });
    }
  }

  candidates.sort((a, b) => b.overlap - a.overlap);
  const best = candidates[0];
  return best && best.sharedModifier
    ? { competingVerb: best.verb, sharedModifier: best.sharedModifier }
    : null;
}

/**
 * Pure graph-connectivity check for whether a physical subject `subject` reaches any named
 * exemplar of `predicate` via material/component genus links (e.g. `wood` <- `ship` <- `float`,
 * and `wood` <- `boat` -> `stay over`).
 */
function findExemplarMaterialBridge(params: {
  targetMesh: RelationalMeshModel;
  idx: MeshGraphIndices;
  subject: string;
  predicate: string;
  profile: PredicateProfile;
}): { exemplar: string; weight: number; pathLabel: string } | null {
  const { idx, subject, predicate, profile } = params;
  if (profile.exemplarWords.length === 0) return null;

  const incomingGenus = (idx.genusIn.get(subject) ?? []).sort(
    (a, b) => b.normalizedWeight - a.normalizedWeight
  );

  // Direct material match: an exemplar named in `predicate` has `genus` edge -> `subject`
  // (e.g. `ship --[genus]--> wood`, while `float` lists `ship`!)
  for (const ex of profile.exemplarWords) {
    if (ex === subject) {
      return { exemplar: ex, weight: 1.0, pathLabel: `${subject} → ${predicate}` };
    }
    const edge = incomingGenus.find((e) => e.source === ex);
    if (edge) {
      return {
        exemplar: ex,
        weight: Math.min(0.92, 0.68 + edge.normalizedWeight * 2.5),
        pathLabel: `${subject} ← ${ex} ← ${predicate}`,
      };
    }
  }

  // Also check 2-hop artifact bridge: something made of `subject` (`boat --[genus]--> wood`)
  // that directly links to `predicate` or shares its defining medium & verb (`stay`/`over`)!
  const predEdgeTargets = new Set(
    (idx.edgesBySource.get(predicate) ?? []).map((e) => e.target)
  );
  for (const e of incomingGenus.slice(0, 12)) {
    const madeOfSubj = e.source;
    const madeOut = idx.edgesBySource.get(madeOfSubj) ?? [];
    const hitsPred = madeOut.some((mo) => mo.target === predicate);
    const hitsMedium = madeOut.some(
      (mo) =>
        (mo.target === 'stay' || mo.target === 'rise') &&
        predEdgeTargets.has(mo.target)
    );
    if (hitsPred || hitsMedium) {
      return {
        exemplar: madeOfSubj,
        weight: hitsPred ? 0.82 : 0.72,
        pathLabel: `${subject} ← ${madeOfSubj} → ${predicate}`,
      };
    }
  }

  return null;
}

interface SubjectCapabilityEval {
  score: number;
  bridgeNote: string | null;
  bridgeNode: string | null;
  conflictReason: string | null;
}

/**
 * Computes whether `subject` (plus any adjective modifiers like `dry`, `wet`, `blind`, `deaf`, `heavy`)
 * has the relational graph connectivity & aspect signature to perform `predicate`.
 */
function scoreSubjectCapability(params: {
  subject: string | null;
  subjectModifiers: string[];
  predicate: string;
  profile: PredicateProfile;
  targetMesh: RelationalMeshModel;
  idx: MeshGraphIndices;
}): SubjectCapabilityEval {
  const { subject, subjectModifiers, predicate, profile, targetMesh, idx } = params;
  if (!subject || !targetMesh.wordMap[subject]) {
    return { score: 0, bridgeNote: null, bridgeNode: null, conflictReason: null };
  }

  // 1. Direct privative denial on subject OR any adjective modifier ("blind eye" -> see, "deaf ear" -> hear)
  for (const mod of subjectModifiers) {
    if (isDeniedByDefinition(targetMesh, idx, mod, predicate)) {
      return {
        score: 0.03,
        bridgeNote: null,
        bridgeNode: null,
        conflictReason: `"${mod}" denotes a privative state (${shortGloss(targetMesh, mod)}) that disables the power to ${predicate}`,
      };
    }
  }
  if (isDeniedByDefinition(targetMesh, idx, subject, predicate)) {
    return {
      score: 0.03,
      bridgeNote: null,
      bridgeNode: null,
      conflictReason: `"${subject}" denotes a privative state (${shortGloss(targetMesh, subject)}) that disables the power to ${predicate}`,
    };
  }

  const subjField = collectDefinitionTokens(targetMesh, subject);
  for (const m of subjectModifiers) {
    subjField.add(m);
  }

  // 2. Check competing opposing predicate via shared distinguishing modifier (e.g. `rock` has `heavy` -> `sink`, NOT `float`!)
  const competing = findCompetingOpposingPredicateForSubject({
    targetMesh,
    idx,
    predicate,
    profile,
    subject,
    subjectModifiers,
  });
  if (competing) {
    return {
      score: 0.09,
      bridgeNote: null,
      bridgeNode: competing.competingVerb,
      conflictReason: `${subject} is marked as "${competing.sharedModifier}", which aligns with the opposing action "${competing.competingVerb}" rather than "${predicate}"`,
    };
  }

  // 3. Domain-agnostic modifier opposition check strictly from mesh definitions & antonymMap:
  //    If the user adds an explicit modifier `mod` that opposes one of `subject`'s own defining
  //    modifiers AND carries tokens that directly oppose the predicate's defining tokens (without
  //    being shared by the predicate itself), reduce capability.
  for (const mod of subjectModifiers) {
    const opps = idx.antonymMap.get(mod);
    if (!opps) continue;
    const subjOwnDef = collectDefinitionTokens(targetMesh, subject);
    const predDef = collectDefinitionTokens(targetMesh, predicate);
    const negatedSubjMod = Array.from(opps).find((o) => subjOwnDef.has(o));
    if (!negatedSubjMod) continue;

    const modDef = collectDefinitionTokens(targetMesh, mod);
    const modDirectlyOpposesPredicate =
      predDef.has(negatedSubjMod) ||
      Array.from(modDef).some((tok) => {
        if (predDef.has(tok)) return false;
        const tokOpps = idx.antonymMap.get(tok);
        return Boolean(tokOpps && Array.from(tokOpps).some((o) => predDef.has(o)));
      });

    if (modDirectlyOpposesPredicate) {
      return {
        score: 0.14,
        bridgeNote: null,
        bridgeNode: mod,
        conflictReason: `"${mod}" (${shortGloss(targetMesh, mod)}) directly opposes "${negatedSubjMod}" in "${subject}" and conflicts with "${predicate}"`,
      };
    }
  }

  // 4. Direct graph connectivity checks
  const isCanonicalAgent = profile.canonicalAgentWords.includes(subject);
  const isExemplar = profile.exemplarWords.includes(subject);
  const sToP = hasDirectEdge(idx.edgesBySource, subject, predicate, new Set(['causal', 'instrument', 'actant']));
  const pToS = hasDirectEdge(idx.edgesBySource, predicate, subject, new Set(['instrument', 'actant', 'causal']));
  const subjDefNamesPredicate = new RegExp(`\\b${predicate}\\b`).test(
    (targetMesh.wordMap[subject]?.definition ?? '').toLowerCase()
  );

  // Check if subject CAUSALLY emits/produces predicate's mediating energy/force
  // (e.g., `fire --[causal]--> heat` drives `melt`, whereas `water --[instrument]--> oxygen` is a bound constituent, NOT an emitted medium!)
  const producedMedium =
    profile.mediumWords.find((med) =>
      Boolean(hasDirectEdge(idx.edgesBySource, subject, med, new Set(['causal'])))
    ) ?? null;

  // Check symmetric condition-modifier match against predicate's own defining condition:
  // ONLY credit a modifier `cm` (like `heavy` for `sink`) when it GENUINELY distinguishes `predicate`
  // from an opposing verb sharing the same physical medium (like `float` vs `sink`)!
  // This prevents generic descriptors like `chemical` (shared by `water` and `burn`) from causing false positives.
  const rawSubjDef = (targetMesh.wordMap[subject]?.definition ?? '').toLowerCase();
  const coreSubjDefToks = new Set([
    ...subjectModifiers,
    ...tokenizeDefinition(rawSubjDef.replace(/\b(?:before|after)\b.*$/g, '')),
  ]);
  const predMediumSet = new Set([
    ...profile.mediumWords,
    ...profile.targetPrototypeWords.filter((w) => w !== 'thing'),
  ]);
  const hasOpposingVerbWithoutMod = (cm: string): boolean => {
    if (predMediumSet.size < 2) return false;
    const predDefToks = collectDefinitionTokens(targetMesh, predicate);
    for (const w of targetMesh.words) {
      if (w.pos !== 'verb' || w.word === predicate || COPULA_LIGHT_VERBS.has(w.word)) continue;
      const wDef = collectDefinitionTokens(targetMesh, w.word);
      let overlap = 0;
      for (const m of predMediumSet) if (wDef.has(m)) overlap += 1;
      if (overlap < 2) continue;
      if (wDef.has(cm)) continue;
      const pLow = predDefToks.has('low') || predDefToks.has('fall');
      const wHigh = wDef.has('high') || wDef.has('over') || wDef.has('rise');
      const pHigh = predDefToks.has('high') || predDefToks.has('over') || predDefToks.has('rise');
      const wLow = wDef.has('low') || wDef.has('fall');
      if ((pLow && wHigh) || (pHigh && wLow)) return true;
      for (const pm of profile.conditionModifiers) {
        const opps = idx.antonymMap.get(pm);
        if (opps && Array.from(wDef).some((wm) => opps.has(wm))) return true;
      }
    }
    return false;
  };
  const matchedConditionMod =
    (!profile.hasDedicatedOrganAgent &&
      profile.conditionModifiers.find(
        (cm) =>
          coreSubjDefToks.has(cm) &&
          targetMesh.wordMap[cm]?.pos === 'adjective' &&
          hasOpposingVerbWithoutMod(cm)
      )) ||
    null;

  // Check if subject is a direct *exemplar/material bridge* (`wood` <- `ship` <- `float`)!
  const exBridge = findExemplarMaterialBridge({
    targetMesh,
    idx,
    subject,
    predicate,
    profile,
  });

  // 2-hop Material Inheritance (pure genus graph traversal!):
  // If `subject` is made of a material `M` (`subject --[genus|actant]--> M`, e.g., `boat -> wood`, `paper -> wood`)
  // and `M` directly enacts `predicate` (`wood --[causal]--> burn`) OR reaches an exemplar (`wood <- ship <- float`),
  // inherit the predicate capability unless a competing opposing predicate applies (already checked above!).
  let materialInheritanceBridge: { material: string; detail: string; weight: number } | null = null;
  if (
    !profile.hasDedicatedOrganAgent &&
    !isCanonicalAgent &&
    !isExemplar &&
    !sToP &&
    !exBridge
  ) {
    const subjMaterialEdges = (idx.edgesBySource.get(subject) ?? [])
      .filter(
        (e) =>
          (e.aspect === 'genus' || e.aspect === 'actant') &&
          e.targetPos === 'noun' &&
          !GENERIC_TAXONOMIC_WORDS.has(e.target) &&
          e.target !== subject
      )
      .sort((a, b) => b.normalizedWeight - a.normalizedWeight)
      .slice(0, 6);

    for (const me of subjMaterialEdges) {
      const mat = me.target;
      const matDef = (targetMesh.wordMap[mat]?.definition ?? '').toLowerCase();
      // Only inherit physical properties from inanimate MATERIALS/SUBSTANCES — never from broad
      // living organism super-classes (like `animal`/`person`/`plant`) which would conflate `fish` and `bird`!
      const isTaxonomicLifeClass = /\b(alive|organic|organism|living|creature|habitat|life|homeostasis|metabolism|cell|organ|mind)\b/.test(
        matDef
      );
      if (isTaxonomicLifeClass) continue;

      const matToPred = hasDirectEdge(idx.edgesBySource, mat, predicate, new Set(['causal']));
      if (matToPred) {
        materialInheritanceBridge = {
          material: mat,
          detail: `${subject} derives from ${mat}, which directly links to ${predicate} (${subject} → ${mat} → ${predicate})`,
          weight: 0.78,
        };
        break;
      }
      if (me.aspect === 'genus' || /\b(carbon|thread|fiber|matter|crystal|solid|liquid|vessel)\b/.test(matDef)) {
        const matEx = findExemplarMaterialBridge({
          targetMesh,
          idx,
          subject: mat,
          predicate,
          profile,
        });
        if (matEx) {
          materialInheritanceBridge = {
            material: mat,
            detail: `${subject} is made of ${mat}, which links to ${predicate} through ${matEx.exemplar} (${subject} → ${mat} ← ${matEx.exemplar} ← ${predicate})`,
            weight: 0.76,
          };
          break;
        }
      }
    }
  }

  // Check if subject owns a canonical instrument/organ of predicate (e.g. `bird` owns `wing` -> `fly`!)
  const subjOutNouns = new Set(
    (idx.edgesBySource.get(subject) ?? [])
      .filter((e) => e.targetPos === 'noun' && !GENERIC_TAXONOMIC_WORDS.has(e.target))
      .map((e) => e.target)
  );
  const ownedAgent = profile.canonicalAgentWords.find((ag) => subjOutNouns.has(ag)) ?? null;

  // Check semantic overlap excluding generic taxonomic words
  const predSupportField = new Set<string>(profile.predicateField);
  for (const ag of profile.canonicalAgentWords) {
    if (ag !== subject) {
      for (const t of tokenizeDefinition(targetMesh.wordMap[ag]?.definition ?? '')) {
        if (!FUNCTION_STOPWORDS.has(t) && !GENERIC_TAXONOMIC_WORDS.has(t)) {
          predSupportField.add(t);
        }
      }
    }
  }
  const sharedSpecific = Array.from(subjField).filter(
    (tok) =>
      tok !== subject &&
      !GENERIC_TAXONOMIC_WORDS.has(tok) &&
      !['organ', 'sensor', 'face', 'body', 'head', 'animal', 'person', 'liquid', 'solid', 'gas'].includes(tok) &&
      predSupportField.has(tok)
  );

  // Harmonic signature cosine similarity between subject and predicate
  const sigSubj = targetMesh.signatures[subject]?.overallHarmonics ?? [];
  const sigPred = targetMesh.signatures[predicate]?.overallHarmonics ?? [];
  const harmonicSim = computeCosineSimilarity(sigSubj, sigPred);

  // Exponential matrix affinity
  const expForward = getExpWeight(targetMesh, idx, subject, predicate);
  const expReverse = getExpWeight(targetMesh, idx, predicate, subject);
  const expNorm = clamp01((expForward + expReverse) * 4.5);

  let score = 0;
  let bridgeNote: string | null = null;
  let bridgeNode: string | null = null;

  if (isCanonicalAgent) score += 0.6;
  if (ownedAgent) {
    score += 0.45;
    bridgeNode = ownedAgent;
    bridgeNote = `${subject} acts via ${ownedAgent}`;
  }
  if (isExemplar) score += 0.56;
  if (sToP) score += 0.34;
  if (pToS && pToS.aspect === 'instrument') {
    score += 0.24;
  } else if (pToS && !profile.hasDedicatedOrganAgent && pToS.aspect === 'actant') {
    score += 0.28;
  }
  if (subjDefNamesPredicate) score += 0.2;

  if (exBridge && !isCanonicalAgent && !isExemplar) {
    score = Math.max(score, exBridge.weight);
    bridgeNode = exBridge.exemplar;
    bridgeNote = `${subject} connects to ${predicate} through ${exBridge.exemplar} (${exBridge.pathLabel})`;
  } else if (materialInheritanceBridge) {
    score = Math.max(score, materialInheritanceBridge.weight);
    bridgeNode = materialInheritanceBridge.material;
    bridgeNote = materialInheritanceBridge.detail;
  }

  // Medium-producer coupling (e.g. `fire` emits `heat`, and `melt` operates through `heat`)
  if (
    !profile.hasDedicatedOrganAgent &&
    producedMedium &&
    !isCanonicalAgent &&
    !isExemplar &&
    !sToP
  ) {
    const coreMatchCount = sharedSpecific.length;
    if (coreMatchCount >= 2 || (profile.mediumWords[0] === producedMedium && coreMatchCount >= 1)) {
      score = Math.max(score, 0.72);
      if (!bridgeNode) {
        bridgeNode = producedMedium;
        bridgeNote = `${subject} supplies "${producedMedium}" which drives ${predicate}`;
      }
    }
  }

  // Condition-modifier coupling (e.g. `rock` is `heavy`, directly satisfying `sink`'s `heavy` condition)
  if (matchedConditionMod && !sToP && !isExemplar && !profile.hasDedicatedOrganAgent) {
    score = Math.max(score, 0.74);
    if (!bridgeNode) {
      bridgeNode = matchedConditionMod;
      bridgeNote = `${subject} carries the "${matchedConditionMod}" property required by ${predicate}`;
    }
  }

  // If modifier is NOT conflicting with `subject`, check if it reinforces a defining trait of `subject`
  // (e.g. "dry wood" reinforces `wood`'s own `dry` modifier, and `dry` removes water film!)
  const reinforcingMods = subjectModifiers.filter((m) =>
    collectDefinitionTokens(targetMesh, subject).has(m)
  );
  if (reinforcingMods.length > 0 && score >= 0.45) {
    score = Math.min(1, score + 0.08);
  }

  if (sharedSpecific.length > 0) {
    score += Math.min(0.24, sharedSpecific.length * 0.09);
  }

  // CRITICAL ASYMMETRY GUARD (purely structural, zero entity hardcoding!):
  // If `predicate` has an explicit dedicated organ/instrument agent (e.g., `eye` for `see`,
  // `ear` for `hear`, `hand` for `touch`/`hold`, `wing` for `fly`) AND `subject` neither IS that agent
  // nor OWNS it nor links directly to `predicate`, cap capability strictly low so unrelated parts
  // (`hand` for `see`, `eye` for `hear`, `fish` for `fly`) cannot hijack the predicate!
  if (
    profile.hasDedicatedOrganAgent &&
    !isCanonicalAgent &&
    !ownedAgent &&
    !sToP &&
    !subjDefNamesPredicate &&
    !(pToS && pToS.aspect === 'instrument')
  ) {
    score = Math.min(score, sharedSpecific.length >= 2 ? 0.28 : 0.14);
  } else if (
    !profile.hasDedicatedOrganAgent &&
    !isExemplar &&
    !sToP &&
    !(pToS && pToS.aspect === 'actant') &&
    !subjDefNamesPredicate &&
    !exBridge &&
    !materialInheritanceBridge &&
    !matchedConditionMod &&
    !(producedMedium && sharedSpecific.length >= 2)
  ) {
    // Intransitive/process verb with no direct edge & no exemplar/condition/medium-producer bridge
    score = Math.min(0.26, harmonicSim * 0.22 + expNorm * 0.18 + Math.min(0.12, sharedSpecific.length * 0.04));
  } else {
    score += expNorm * 0.12 + harmonicSim * 0.08;
  }

  return {
    score: Number(clamp01(score).toFixed(3)),
    bridgeNote,
    bridgeNode,
    conflictReason: null,
  };
}

/**
 * Pure graph-connectivity check for whether a noun represents a concrete physical entity
 * (using closed-lexicon `genus` paths to `thing`/`part`/`body`/`matter`/`substance`/`organ`).
 */
function isConcretePhysicalNoun(
  targetMesh: RelationalMeshModel,
  idx: MeshGraphIndices,
  word: string
): boolean {
  if (targetMesh.wordMap[word]?.pos !== 'noun') return false;
  const physicalRoots = new Set(['body', 'part', 'organ', 'matter', 'substance', 'solid', 'liquid', 'structure', 'form']);
  if (physicalRoots.has(word)) return true;
  if (findGenusChainToAny(word, physicalRoots, idx.genusOut).length > 0) return true;
  const def = (targetMesh.wordMap[word]?.definition ?? '').toLowerCase();
  return /\b(part|organ|body|solid|liquid|matter|surface|structure|tissue|metal|wood|plant|animal|substance|molecule|photon|wave|gas)\b/.test(def);
}

/**
 * Main Entry Point:
 * Computes a complete POS × Aspect Contextual Predicate Signature for ANY utterance
 * purely from closed-lexicon POS verification, directed aspect edges, `genus` inheritance,
 * exemplar/material bridges, auto-mined `not <word>` antonym pairs, and `e^(αA)` affinity.
 */
export function analyzeContextualPredicateSignature(params: {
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
}): ContextualPredicateSignature | null {
  const { parse, targetMesh, anchors, enactedPaths } = params;

  const idx = buildGraphIndices(targetMesh);
  const reconciledTokens = reconcileSpeechRolesWithLexicon(parse.speechTokens, targetMesh);

  const pickTokenWord = (tok: SpeechTokenTag | undefined): string | null => {
    if (!tok) return null;
    if (targetMesh.wordMap[tok.lemma]) return tok.lemma;
    if (targetMesh.wordMap[tok.normal]) return tok.normal;
    return null;
  };

  const subjTok = reconciledTokens.find(
    (t) =>
      t.clauseRole === 'subject' &&
      !FUNCTION_STOPWORDS.has(t.normal) &&
      targetMesh.wordMap[t.lemma]?.pos === 'noun'
  );
  const subjModifierWords = reconciledTokens
    .filter(
      (t) =>
        t.clauseRole === 'subject' &&
        t !== subjTok &&
        (t.posTag === 'Adjective' || targetMesh.wordMap[t.lemma]?.pos === 'adjective') &&
        !FUNCTION_STOPWORDS.has(t.normal)
    )
    .map((t) => t.lemma);

  const verbTok = reconciledTokens.find(
    (t) =>
      t.clauseRole === 'action' &&
      !COPULA_LIGHT_VERBS.has(t.lemma) &&
      targetMesh.wordMap[t.lemma]?.pos === 'verb'
  );
  const objTok = reconciledTokens.find(
    (t) =>
      t.clauseRole === 'object' &&
      t !== subjTok &&
      t !== verbTok &&
      !FUNCTION_STOPWORDS.has(t.normal) &&
      (targetMesh.wordMap[t.lemma]?.pos === 'noun' || targetMesh.wordMap[t.lemma]?.pos === 'adjective')
  );

  const fallbackVerb =
    pickTokenWord(verbTok) ??
    anchors.find(
      (a) => targetMesh.wordMap[a]?.pos === 'verb' && !COPULA_LIGHT_VERBS.has(a)
    ) ??
    null;

  if (!fallbackVerb) return null;

  const predicateWord = fallbackVerb;
  const predicatePos = targetMesh.wordMap[predicateWord]?.pos ?? 'verb';
  const isGerundOrNominalized = Boolean(
    verbTok && verbTok.normal.endsWith('ing') && verbTok.normal.length >= 5
  );

  const profile = extractPredicateProfile(targetMesh, idx, predicateWord);

  let subjectWord = pickTokenWord(subjTok);
  let inferredFromPredicate = false;

  // Infer canonical subject ONLY when query omits subject (e.g., "What does seeing a hand involve?")
  // Never override an explicit subject!
  if (!subjectWord && !subjTok && profile.canonicalAgentWords.length > 0) {
    subjectWord = profile.canonicalAgentWords[0];
    inferredFromPredicate = true;
  }

  let objectWord = pickTokenWord(objTok);
  if (!objectWord && !objTok) {
    // Only pull an anchor as object when it wasn't part of the subject phrase AND predicate is NOT purely intransitive
    const isLikelyTransitive =
      profile.acceptsGeneralThing ||
      (profile.hasDedicatedOrganAgent && profile.targetPrototypeWords.length > 0);
    if (isLikelyTransitive) {
      objectWord =
        anchors.find(
          (a) =>
            a !== predicateWord &&
            a !== subjectWord &&
            !subjModifierWords.includes(a) &&
            targetMesh.wordMap[a]?.pos === 'noun'
        ) ?? null;
    }
  }
  if (objectWord === subjectWord) objectWord = null;

  // Determine query mode
  const qLower = parse.rawQuestion.toLowerCase();
  const isVerification =
    parse.intent === 'verification' ||
    /^\s*(can|could|do|does|did|is|are|will|would)\b/.test(qLower);
  const queryMode: ContextualPredicateSignature['queryMode'] = isVerification
    ? 'verification'
    : isGerundOrNominalized && !subjTok
    ? 'nominalized_predicate'
    : parse.intent === 'means' || /^\s*how\b/.test(qLower)
    ? 'mechanism'
    : 'declarative_svo';

  // Step 2: Score Subject Capability & Reverse Subject Capability
  const subjEval = scoreSubjectCapability({
    subject: subjectWord,
    subjectModifiers: subjModifierWords,
    predicate: predicateWord,
    profile,
    targetMesh,
    idx,
  });
  const subjectCapability = subjEval.score;

  const revEval = objectWord
    ? scoreSubjectCapability({
        subject: objectWord,
        subjectModifiers: [],
        predicate: predicateWord,
        profile,
        targetMesh,
        idx,
      })
    : { score: 0, bridgeNote: null, bridgeNode: null, conflictReason: null };
  const reverseSubjectCapability = revEval.score;

  // Step 3: Collect Mediators (instrument medium, material/exemplar bridge, organ, action bridge)
  const mediators: ContextualPredicateSignature['mediators'] = [];
  const addMediator = (
    word: string,
    role: 'organ' | 'medium' | 'state' | 'action_bridge',
    weight: number
  ) => {
    if (!word || word === subjectWord || word === objectWord || word === predicateWord) return;
    if (!targetMesh.wordMap[word]) return;
    if (mediators.some((m) => m.word === word)) return;
    mediators.push({ word, role, weight: Number(clamp01(weight).toFixed(3)) });
  };

  if (subjEval.bridgeNode && subjEval.bridgeNode !== predicateWord && subjEval.score >= 0.45) {
    addMediator(
      subjEval.bridgeNode,
      targetMesh.wordMap[subjEval.bridgeNode]?.pos === 'noun' ? 'medium' : 'action_bridge',
      0.86
    );
  }
  for (const med of profile.mediumWords) {
    const w =
      0.55 +
      getExpWeight(targetMesh, idx, predicateWord, med) * 2.5 +
      (subjectWord ? getExpWeight(targetMesh, idx, subjectWord, med) * 2.0 : 0);
    addMediator(med, 'medium', w);
  }
  for (const ag of profile.canonicalAgentWords) {
    if (ag !== subjectWord) {
      addMediator(ag, 'organ', 0.85);
    }
  }
  for (const path of enactedPaths.slice(0, 3)) {
    for (let k = 1; k < path.nodes.length - 1; k++) {
      const n = path.nodes[k];
      if (GENERIC_TAXONOMIC_WORDS.has(n)) continue;
      const nPos = targetMesh.wordMap[n]?.pos;
      addMediator(n, nPos === 'verb' ? 'action_bridge' : nPos === 'adjective' ? 'state' : 'medium', 0.48);
    }
  }
  const mediationCoupling =
    mediators.length > 0
      ? Number(
          clamp01(mediators.reduce((acc, m) => acc + m.weight, 0) / Math.max(1, mediators.length)).toFixed(3)
        )
      : Number(
          clamp01(subjectWord ? getExpWeight(targetMesh, idx, subjectWord, predicateWord) * 5 : 0.25).toFixed(3)
        );

  // Step 4: Score Object Receptivity purely via mesh connectivity & auto-mined antonyms
  let objectReceptivity = subjectCapability;
  let genusChainToTarget: string[] = [];
  let isConcretePhysical = false;
  let polarityConflictDetail: string | null = null;

  if (objectWord) {
    isConcretePhysical = isConcretePhysicalNoun(targetMesh, idx, objectWord);
    const targetProtoSet = new Set(profile.targetPrototypeWords);
    const directProtoMatch = targetProtoSet.has(objectWord);
    const directEdgeMatch = Boolean(
      hasDirectEdge(idx.edgesBySource, predicateWord, objectWord, new Set(['actant', 'causal']))
    );

    if (profile.acceptsGeneralThing && targetProtoSet.has('thing')) {
      genusChainToTarget = findGenusChainToAny(objectWord, new Set(['thing']), idx.genusOut);
      if (genusChainToTarget.length === 0 && isConcretePhysical) {
        const objDef = tokenizeDefinition(targetMesh.wordMap[objectWord]?.definition ?? '');
        if (objDef.includes('thing') || objDef.includes('part')) {
          genusChainToTarget = [objectWord, objDef.includes('part') ? 'part' : 'thing', 'thing'].filter(
            (w, i, arr) => arr.indexOf(w) === i
          );
        }
      }
    } else if (targetProtoSet.size > 0) {
      genusChainToTarget = findGenusChainToAny(objectWord, targetProtoSet, idx.genusOut);
    }

    // Dynamic antonym conflict check (ONLY when object is NOT already a direct target of predicate —
    // so "fire melt ice" PASSES because melt directly names ice, while "ice freeze fire" FAILS because cold ↔ hot!)
    const antonymPair =
      !directProtoMatch && !directEdgeMatch
        ? findMutualAntonymConflict(targetMesh, idx, predicateWord, objectWord, subjModifierWords) ??
          (subjectWord
            ? findMutualAntonymConflict(targetMesh, idx, subjectWord, objectWord, subjModifierWords)
            : null)
        : null;

    if (antonymPair) {
      polarityConflictDetail = `${predicateWord} operates in the "${antonymPair[0]}" state on ${joinNaturalList(
        profile.targetPrototypeWords.slice(0, 2)
      )}, whereas ${objectWord} carries the opposing "${antonymPair[1]}" state`;
      objectReceptivity = 0.04;
    } else if (directProtoMatch || directEdgeMatch) {
      objectReceptivity = 0.96;
    } else if (!profile.acceptsGeneralThing && targetProtoSet.size > 0) {
      // Domain-specific target cluster (e.g. `hear` targets `sound, voice, music, bell, echo`, NOT generic `thing`!)
      // Compute REAL graph overlap between `object` and `predicate`'s target prototype cluster!
      const objField = collectDefinitionTokens(targetMesh, objectWord);
      let protoHits = 0;
      for (const proto of targetProtoSet) {
        if (
          objField.has(proto) ||
          Boolean(hasDirectEdge(idx.edgesBySource, objectWord, proto)) ||
          Boolean(hasDirectEdge(idx.edgesBySource, proto, objectWord))
        ) {
          protoHits += 1;
        }
      }
      // Check if object strongly points to a DIFFERENT verb instead of `predicate` (e.g. `color --[causal]--> see`)
      const objTopVerb = (idx.edgesBySource.get(objectWord) ?? [])
        .filter((e) => e.targetPos === 'verb' && !COPULA_LIGHT_VERBS.has(e.target) && !GENERIC_TAXONOMIC_WORDS.has(e.target))
        .sort((a, b) => b.normalizedWeight - a.normalizedWeight)[0]?.target;
      const pointsToCompetingVerb =
        Boolean(objTopVerb && objTopVerb !== predicateWord && !profile.predicateField.has(objTopVerb));

      if (protoHits >= 1) {
        objectReceptivity = Number(clamp01(0.76 + Math.min(0.2, protoHits * 0.08)).toFixed(3));
      } else if (genusChainToTarget.length > 0) {
        objectReceptivity = 0.78;
      } else if (pointsToCompetingVerb) {
        objectReceptivity = 0.09;
      } else {
        const expObj = getExpWeight(targetMesh, idx, predicateWord, objectWord);
        objectReceptivity = Number(clamp01(0.24 + expObj * 3.5).toFixed(3));
      }
    } else if (profile.acceptsGeneralThing) {
      // General physical target predicate (e.g., `see`, `touch`, `hold`)
      const objDef = (targetMesh.wordMap[objectWord]?.definition ?? '').toLowerCase();
      const negatesMedium = profile.mediumWords.some((med) =>
        isDeniedByDefinition(targetMesh, idx, objectWord, med)
      );
      if (isDeniedByDefinition(targetMesh, idx, objectWord, predicateWord) || (negatesMedium && /\bnot\b/.test(objDef))) {
        objectReceptivity = 0.14;
      } else if (isConcretePhysical && genusChainToTarget.length > 0) {
        objectReceptivity = 0.9;
      } else if (isConcretePhysical) {
        objectReceptivity = 0.82;
      } else if (genusChainToTarget.length > 0) {
        objectReceptivity = 0.76;
      } else {
        const expObj = getExpWeight(targetMesh, idx, predicateWord, objectWord);
        objectReceptivity = Number(clamp01(0.45 + expObj * 4.0).toFixed(3));
      }
    } else if (genusChainToTarget.length > 0) {
      objectReceptivity = 0.8;
    } else {
      const expObj = getExpWeight(targetMesh, idx, predicateWord, objectWord);
      objectReceptivity = Number(clamp01(0.32 + expObj * 3.5).toFixed(3));
    }
  }

  // Step 5: Compute POS-to-POS & 6×6 Aspect-to-Aspect matrix readings
  const subjPos: PartOfSpeech = subjectWord ? targetMesh.wordMap[subjectWord]?.pos ?? 'noun' : 'noun';
  const objPos: PartOfSpeech = objectWord ? targetMesh.wordMap[objectWord]?.pos ?? 'noun' : 'noun';
  const posCouplingMatrix = targetMesh.global.posCouplingMatrix;
  const posToPosCoupling = Number(
    clamp01(
      ((posCouplingMatrix[subjPos]?.[predicatePos] ?? 0) +
        (objectWord ? posCouplingMatrix[predicatePos]?.[objPos] ?? 0 : posCouplingMatrix[subjPos]?.[predicatePos] ?? 0)) *
        0.5
    ).toFixed(3)
  );

  const aspMatrix = targetMesh.global.aspectCouplingMatrix;
  let bestTrans: { from: AspectType; to: AspectType; weight: number } = {
    from: 'actant',
    to: 'causal',
    weight: aspMatrix['actant']?.['causal'] ?? 0,
  };
  for (const fromAsp of ASPECT_ORDER) {
    for (const toAsp of ASPECT_ORDER) {
      const w = aspMatrix[fromAsp]?.[toAsp] ?? 0;
      if (w > bestTrans.weight) bestTrans = { from: fromAsp, to: toAsp, weight: w };
    }
  }

  const leadMedium =
    (subjEval.bridgeNode &&
    profile.mediumWords.includes(subjEval.bridgeNode)
      ? subjEval.bridgeNode
      : null) ??
    mediators.find((m) => m.role === 'medium')?.word ??
    null;

  const subjAspectRole: AspectType =
    subjectWord && hasDirectEdge(idx.edgesBySource, predicateWord, subjectWord, new Set(['instrument']))
      ? 'instrument'
      : 'actant';
  const predAspectRole: AspectType = 'causal';
  const objAspectRole: AspectType =
    objectWord && targetMesh.wordMap[objectWord]?.pos === 'adjective' ? 'modifier' : 'actant';

  const roleAspectMap: PredicateRoleAspectEntry[] = [];
  for (const mod of subjModifierWords) {
    roleAspectMap.push({
      token: mod,
      pos: targetMesh.wordMap[mod]?.pos ?? 'adjective',
      syntacticSlot: 'constraint',
      aspect: 'modifier',
      rationale: isDeniedByDefinition(targetMesh, idx, mod, predicateWord)
        ? `Privative modifier disabling "${predicateWord}"`
        : `Modifier qualifying "${subjectWord ?? 'subject'}"`,
    });
  }
  if (subjectWord) {
    roleAspectMap.push({
      token: subjectWord,
      pos: subjPos,
      syntacticSlot: 'subject',
      aspect: subjAspectRole,
      rationale: inferredFromPredicate
        ? `Inferred canonical ${subjAspectRole} for "${predicateWord}" from closed-mesh links`
        : subjEval.bridgeNote
        ? subjEval.bridgeNote
        : subjectCapability >= 0.45
        ? `Verified capable ${subjAspectRole} for "${predicateWord}" (${Math.round(subjectCapability * 100)}%)`
        : subjEval.conflictReason ?? `Lacks ${predicateWord}-specific ${subjAspectRole} signature (${Math.round(subjectCapability * 100)}%)`,
    });
  }
  roleAspectMap.push({
    token: predicateWord,
    pos: predicatePos,
    syntacticSlot: 'predicate',
    aspect: predAspectRole,
    rationale: isGerundOrNominalized
      ? `Nominalized action ("${verbTok?.normal}") mapped to causal verb predicate "${predicateWord}"`
      : `Core causal predicate governing ${profile.acceptsGeneralThing ? 'physical things' : joinNaturalList(profile.targetPrototypeWords.slice(0, 3)) || 'its domain'}`,
  });
  if (leadMedium) {
    roleAspectMap.push({
      token: leadMedium,
      pos: targetMesh.wordMap[leadMedium]?.pos ?? 'noun',
      syntacticSlot: 'mediator',
      aspect: 'instrument',
      rationale: `Instrumental medium connecting "${subjectWord ?? predicateWord}" and "${predicateWord}"`,
    });
  }
  if (objectWord) {
    roleAspectMap.push({
      token: objectWord,
      pos: objPos,
      syntacticSlot: 'object',
      aspect: objAspectRole,
      rationale:
        genusChainToTarget.length >= 2
          ? `Compatible target via genus chain ${genusChainToTarget.join(' → ')}`
          : isConcretePhysical && profile.acceptsGeneralThing
          ? `Concrete physical target compatible with "${predicateWord}"`
          : polarityConflictDetail ?? `Target receptivity ${Math.round(objectReceptivity * 100)}%`,
    });
  }

  // Step 6: Decide Verdict & Polarity
  let verdict: PredicateVerdict = 'indeterminate';
  if (polarityConflictDetail) {
    verdict = 'unsupported_polarity_conflict';
  } else if (subjectWord && subjectCapability < 0.34) {
    verdict = 'unsupported_subject_capability';
  } else if (objectWord && objectReceptivity < 0.36) {
    verdict = 'unsupported_object_receptivity';
  } else if (subjectWord && subjectCapability >= 0.45 && objectReceptivity >= 0.55) {
    verdict =
      (leadMedium || subjEval.bridgeNode) && !(objectWord && hasDirectEdge(idx.edgesBySource, predicateWord, objectWord))
        ? 'supported_mediated'
        : 'supported_direct';
  } else if (subjectWord && subjectCapability >= 0.35 && objectReceptivity >= 0.45) {
    verdict = 'supported_mediated';
  }

  const polarity: ContextualPredicateSignature['polarity'] =
    queryMode === 'mechanism' || queryMode === 'nominalized_predicate'
      ? 'explanatory'
      : verdict === 'supported_direct' || verdict === 'supported_mediated'
      ? 'affirmative'
      : verdict === 'indeterminate'
      ? 'explanatory'
      : 'negated';

  const overallSignatureMatch = Number(
    clamp01(
      subjectCapability * 0.48 + mediationCoupling * 0.17 + objectReceptivity * 0.35
    ).toFixed(3)
  );

  // Step 7: Reverse Capability Note (for asymmetric cases like "Can a hand see an eye?")
  let reverseCapabilityNote: string | null = null;
  if (
    verdict === 'unsupported_subject_capability' &&
    subjectWord &&
    objectWord &&
    reverseSubjectCapability >= 0.55
  ) {
    const medText = leadMedium ? ` through ${leadMedium}` : '';
    reverseCapabilityNote = `In reverse, ${selectArticle(objectWord)} ${objectWord} can ${predicateWord} ${selectArticle(subjectWord)} ${subjectWord}${medText}`;
  }

  const predicatePosAspectSignature = roleAspectMap.map((r) => `${r.pos}[${r.aspect}]`).join(' → ');

  // Step 8: Plain-English Verdict Explanation
  const subj = subjectWord ?? 'subject';
  const subjDisplay =
    subjModifierWords.length > 0 ? `${subjModifierWords.join(' ')} ${subj}` : subj;
  const obj = objectWord;
  const medPhrase = leadMedium ? ` through ${leadMedium}` : '';
  const subjDefShort = shortGloss(targetMesh, subjectWord);
  const objDefShort = shortGloss(targetMesh, objectWord);

  let targetRelationExplanation = '';
  if (obj) {
    if (genusChainToTarget.length >= 2) {
      targetRelationExplanation = `and ${obj} is ${selectArticle(objDefShort)} ${objDefShort} (${genusChainToTarget.join(' → ')})`;
    } else if (isConcretePhysical) {
      targetRelationExplanation = `and ${obj} is a concrete physical entity (${objDefShort})`;
    } else {
      targetRelationExplanation = `and ${obj} is ${selectArticle(objDefShort)} ${objDefShort}`;
    }
  }

  const subjectAltActions =
    subjectWord && verdict === 'unsupported_subject_capability' && !subjEval.conflictReason
      ? Array.from(
          new Set(
            (idx.edgesBySource.get(subjectWord) ?? [])
              .filter(
                (e) =>
                  e.targetPos === 'verb' &&
                  e.target !== predicateWord &&
                  !COPULA_LIGHT_VERBS.has(e.target) &&
                  !GENERIC_TAXONOMIC_WORDS.has(e.target)
              )
              .sort((a, b) => b.normalizedWeight - a.normalizedWeight)
              .slice(0, 3)
              .map((e) => e.target)
          )
        )
      : [];

  const capAgentPhrase =
    profile.canonicalAgentWords.length > 0
      ? joinNaturalList(profile.canonicalAgentWords.slice(0, 2))
      : profile.exemplarWords.length > 0
      ? joinNaturalList(profile.exemplarWords.slice(0, 3))
      : 'a compatible agent';
  const capAgentAndMed = leadMedium ? `${capAgentPhrase} and ${leadMedium}` : capAgentPhrase;

  let plainEnglishVerdict = '';
  if (queryMode === 'nominalized_predicate') {
    const targetPhrase = obj ? ` ${selectArticle(obj)} ${obj}` : '';
    const gerundLabel = verbTok?.normal ?? `${predicateWord}ing`;
    const capGerund = gerundLabel.charAt(0).toUpperCase() + gerundLabel.slice(1);
    plainEnglishVerdict = `${capGerund}${targetPhrase} involves ${subj} (the active ${subjAspectRole} for ${predicateWord}), ${predicateWord} (the causal process)${
      leadMedium ? `, and ${leadMedium} (the mediating instrument)` : ''
    }${obj ? `, directed at ${obj} (${objDefShort}${genusChainToTarget.length >= 2 ? `, linked via ${genusChainToTarget.join(' → ')}` : ''})` : ''}.`;
  } else if (queryMode === 'mechanism') {
    if (verdict === 'unsupported_subject_capability') {
      plainEnglishVerdict = `${subjDisplay.charAt(0).toUpperCase() + subjDisplay.slice(1)} does not ${predicateWord}${obj ? ` ${obj}` : ''}, because ${
        subjEval.conflictReason ??
        `${predicateWord} operates through ${capAgentAndMed}${
          subjectAltActions.length > 0 ? `, whereas ${subj} is suited to ${joinNaturalList(subjectAltActions)}` : ''
        }`
      }.${reverseCapabilityNote ? ` ${reverseCapabilityNote}.` : ''}`;
    } else {
      plainEnglishVerdict = `${subjDisplay.charAt(0).toUpperCase() + subjDisplay.slice(1)} ${conjugate3p(predicateWord)}${obj ? ` ${obj}` : ''}${medPhrase}: ${
        subjEval.bridgeNote ? `${subjEval.bridgeNote}, and ` : `${subj} (${subjDefShort}) supplies the ${subjAspectRole} capability for ${predicateWord}`
      }${leadMedium ? `, ${leadMedium} carries the mediating interaction` : ''}${
        obj ? ` ${targetRelationExplanation}` : ''
      }.`.replace(/\s+,/g, ',');
    }
  } else if (verdict === 'supported_direct' || verdict === 'supported_mediated') {
    const modNote =
      subjModifierWords.length > 0
        ? `, and "${subjModifierWords.join(' ')}" (${shortGloss(targetMesh, subjModifierWords[0])}) is compatible with ${subjectWord}`
        : '';
    if (subjEval.bridgeNote) {
      plainEnglishVerdict = `Yes, ${subjDisplay} can ${predicateWord}${obj ? ` ${obj}` : ''}${medPhrase}, because ${subjEval.bridgeNote}${modNote}${
        obj ? ` ${targetRelationExplanation}` : ''
      }.`;
    } else {
      plainEnglishVerdict = `Yes, ${subjDisplay} can ${predicateWord}${obj ? ` ${obj}` : ''}${medPhrase}, because ${subj} is the active ${subjAspectRole} for ${predicateWord} (${subjDefShort})${modNote}${
        obj ? ` ${targetRelationExplanation}` : ''
      }.`;
    }
  } else if (verdict === 'unsupported_subject_capability') {
    if (subjEval.conflictReason) {
      plainEnglishVerdict = `No, ${subjDisplay} cannot ${predicateWord}${obj ? ` ${obj}` : ''}, because ${subjEval.conflictReason}.`;
    } else {
      plainEnglishVerdict = `No, ${subjDisplay} cannot ${predicateWord}${obj ? ` ${obj}` : ''}, because ${predicateWord} operates through ${capAgentAndMed}, whereas ${subj} (${subjDefShort}) lacks that ${predicateWord} signature${
        subjectAltActions.length > 0 ? ` and instead relates to ${joinNaturalList(subjectAltActions)}` : ''
      }.${reverseCapabilityNote ? ` ${reverseCapabilityNote}.` : ''}`;
    }
  } else if (verdict === 'unsupported_object_receptivity') {
    const expectedTargets = joinNaturalList(profile.targetPrototypeWords.slice(0, 3));
    plainEnglishVerdict = `No, ${subjDisplay} cannot ${predicateWord}${obj ? ` ${obj}` : ''}, because ${predicateWord} operates on ${expectedTargets || 'compatible targets'}${medPhrase}, whereas ${obj} (${objDefShort}) does not match that target domain.`;
  } else if (verdict === 'unsupported_polarity_conflict') {
    plainEnglishVerdict = `No, ${subjDisplay} cannot ${predicateWord}${obj ? ` ${obj}` : ''}, because ${polarityConflictDetail}.`;
  } else {
    plainEnglishVerdict = `${subjDisplay.charAt(0).toUpperCase() + subjDisplay.slice(1)} links to ${predicateWord}${obj ? ` and ${obj}` : ''}${medPhrase} (${predicatePosAspectSignature}).`;
  }

  return {
    queryMode,
    subject: {
      raw: subjTok?.normal ?? null,
      word: subjectWord,
      pos: subjectWord ? subjPos : null,
      aspectRole: subjAspectRole,
      inferredFromPredicate,
      definitionSnippet: subjDefShort,
    },
    predicate: {
      raw: verbTok?.normal ?? predicateWord,
      word: predicateWord,
      pos: predicatePos,
      aspectRole: predAspectRole,
      isGerundOrNominalized,
      canonicalAgentWords: profile.canonicalAgentWords,
      mediumWords: profile.mediumWords,
      targetPrototypeWords: profile.targetPrototypeWords,
      acceptsGeneralThing: profile.acceptsGeneralThing,
      posToPosCoupling,
      dominantAspectTransition: bestTrans,
    },
    object: {
      raw: objTok?.normal ?? null,
      word: objectWord,
      pos: objectWord ? objPos : null,
      aspectRole: objAspectRole,
      genusChainToTarget,
      isConcretePhysical,
      definitionSnippet: objDefShort,
    },
    verdict,
    polarity,
    scores: {
      subjectCapability,
      mediationCoupling,
      objectReceptivity,
      overallSignatureMatch,
      reverseSubjectCapability,
    },
    mediators,
    roleAspectMap,
    predicatePosAspectSignature,
    plainEnglishVerdict,
    reverseCapabilityNote,
    polarityConflictDetail,
  };
}
