import { ASPECT_META } from '../data/closedLexicon';
import { isGenericHubWord } from './definitionConnectivityEngine';
import {
  AspectType,
  DirectedAspectEdge,
  RelationalMeshModel,
} from '../types/lexicon';
import { QuestionParseResult } from '../types/system';

export type ComplexSubQuestionKind =
  | 'mechanism'
  | 'interaction'
  | 'comparison'
  | 'counterfactual'
  | 'cycle_boundary';

export interface ComplexSubQuestion {
  id: string;
  kind: ComplexSubQuestionKind;
  prompt: string;
  anchors: string[];
  pathNodes: string[];
  pathAspects: AspectType[];
  usesWovenEdge: boolean;
  answer: string;
  confidence: number;
}

export interface ComponentInteractionPair {
  source: string;
  target: string;
  relationType: 'direct_base' | 'direct_woven' | 'reciprocal_loop' | 'bridged' | 'indirect';
  bridgeNodes: string[];
  sharedMediators: string[];
  dominantAspect: AspectType;
  usesWovenEdge: boolean;
  isReciprocal: boolean;
  explanation: string;
  strength: number;
}

export interface CounterfactualImpact {
  removedTerm: string;
  directlyBrokenEdges: Array<{ source: string; target: string; aspect: AspectType }>;
  affectedComponents: string[];
  survivingAlternatePaths: Array<{ from: string; to: string; nodes: string[] }>;
  impactSummary: string;
}

export interface EmergentWovenBridge {
  source: string;
  target: string;
  aspect: AspectType;
  reason: string;
}

export interface ComplexQuestionAnalysis {
  isComplexQuestion: boolean;
  complexityScore: number; // 0..1
  complexityReasons: string[];
  subQuestions: ComplexSubQuestion[];
  componentInteractions: ComponentInteractionPair[];
  unifiedChain: {
    nodes: string[];
    aspects: AspectType[];
    usesWovenEdge: boolean;
    summary: string;
  } | null;
  counterfactuals: CounterfactualImpact[];
  emergentWovenBridges: EmergentWovenBridge[];
  synthesizedAnswer: string;
}

interface BestPathResult {
  nodes: string[];
  aspects: AspectType[];
  edges: DirectedAspectEdge[];
  cost: number;
  usesWovenEdge: boolean;
}

function buildSpecificGraph(model: RelationalMeshModel, excludedNodes: Set<string>) {
  const n = model.words.length;
  const inDeg: Record<string, number> = {};
  for (const w of model.words) inDeg[w.word] = 0;
  for (const e of model.edges) {
    if (e.source !== e.target) inDeg[e.target] = (inDeg[e.target] ?? 0) + 1;
  }

  const adj = new Map<string, DirectedAspectEdge[]>();
  const directEdgeMap = new Map<string, DirectedAspectEdge>();

  for (const e of model.edges) {
    if (e.source === e.target) continue;
    if (excludedNodes.has(e.source) || excludedNodes.has(e.target)) continue;
    directEdgeMap.set(`${e.source}->${e.target}`, e);
    let bucket = adj.get(e.source);
    if (!bucket) {
      bucket = [];
      adj.set(e.source, bucket);
    }
    bucket.push(e);
  }

  const isGeneric = (w: string): boolean => {
    const entry = model.wordMap[w];
    if (!entry) return true;
    return isGenericHubWord(w, entry.pos, inDeg[w] ?? 0, n);
  };

  return { adj, directEdgeMap, inDeg, n, isGeneric };
}

/**
 * Unbounded specificity-weighted shortest path (Dijkstra) that strongly avoids routing
 * through vague hubs ("thing", "part", "way") so answers surface real working components.
 * Uses visited-set cycle prevention for guaranteed O((V+E) log V) termination with no depth limit.
 */
function findSpecificShortestPath(
  graph: ReturnType<typeof buildSpecificGraph>,
  source: string,
  target: string,
  anchors: Set<string>,
  maxHops = Infinity
): BestPathResult | null {
  if (source === target) return null;
  if (!graph.adj.has(source)) return null;

  const dist = new Map<string, number>();
  const parent = new Map<string, { prev: string; edge: DirectedAspectEdge }>();
  const hops = new Map<string, number>();
  const visited = new Set<string>();

  const queue: Array<{ node: string; cost: number; hop: number }> = [
    { node: source, cost: 0, hop: 0 },
  ];
  dist.set(source, 0);
  hops.set(source, 0);

  while (queue.length > 0) {
    // Extract min cost
    let minIdx = 0;
    for (let i = 1; i < queue.length; i++) {
      if (queue[i].cost < queue[minIdx].cost) minIdx = i;
    }
    const curr = queue.splice(minIdx, 1)[0];
    if (visited.has(curr.node)) continue;
    visited.add(curr.node);

    if (curr.node === target) {
      const nodes: string[] = [target];
      const aspects: AspectType[] = [];
      const edges: DirectedAspectEdge[] = [];
      let cursor = target;
      while (cursor !== source) {
        const step = parent.get(cursor);
        if (!step) break;
        edges.push(step.edge);
        aspects.push(step.edge.aspect);
        nodes.push(step.prev);
        cursor = step.prev;
      }
      nodes.reverse();
      aspects.reverse();
      edges.reverse();
      return {
        nodes,
        aspects,
        edges,
        cost: curr.cost,
        usesWovenEdge: edges.some((e) => Boolean(e.isAiRealized)),
      };
    }

    if (Number.isFinite(maxHops) && curr.hop >= maxHops) continue;
    const outEdges = graph.adj.get(curr.node) ?? [];
    for (const edge of outEdges) {
      const next = edge.target;
      if (visited.has(next)) continue;

      const nextIsAnchor = anchors.has(next) || next === target;
      const genericPenalty = !nextIsAnchor && graph.isGeneric(next) ? 3.8 : 0;
      const degPenalty = !nextIsAnchor
        ? Math.log(1 + (graph.inDeg[next] ?? 0)) * 0.28
        : 0;
      const aspectBonus =
        edge.aspect === 'causal' || edge.aspect === 'instrument'
          ? -0.2
          : edge.aspect === 'genus' || edge.aspect === 'actant'
          ? -0.12
          : 0;
      const wovenBonus = edge.isAiRealized ? -0.18 : 0;
      const stepCost = Math.max(0.25, 1.15 + genericPenalty + degPenalty + aspectBonus + wovenBonus - edge.normalizedWeight * 0.45);
      const nextCost = curr.cost + stepCost;

      if (nextCost < (dist.get(next) ?? Infinity)) {
        dist.set(next, nextCost);
        hops.set(next, curr.hop + 1);
        parent.set(next, { prev: curr.node, edge });
        queue.push({ node: next, cost: nextCost, hop: curr.hop + 1 });
      }
    }
  }

  return null;
}

function findSharedSpecificMediators(
  graph: ReturnType<typeof buildSpecificGraph>,
  a: string,
  b: string
): string[] {
  const outA = new Set((graph.adj.get(a) ?? []).map((e) => e.target));
  const outB = new Set((graph.adj.get(b) ?? []).map((e) => e.target));
  const shared: Array<{ word: string; deg: number }> = [];

  outA.forEach((cand) => {
    if (outB.has(cand) && cand !== a && cand !== b && !graph.isGeneric(cand)) {
      shared.push({ word: cand, deg: graph.inDeg[cand] ?? 0 });
    }
  });

  // Sort by rarest/most specific first
  shared.sort((x, y) => x.deg - y.deg);
  return shared.slice(0, 4).map((s) => s.word);
}

function shortDefClause(model: RelationalMeshModel, word: string): string {
  const def = model.wordMap[word]?.definition ?? '';
  const words = def.split(/\s+/).filter(Boolean);
  if (words.length <= 14) return def;
  return `${words.slice(0, 14).join(' ')}…`;
}

/**
 * Analyzes ANY question (especially multi-entity, multi-clause, comparative,
 * causal-chain, or counterfactual questions) using the live woven connectivity
 * of the existing closed lexicon. Zero new terms required.
 */
export function analyzeComplexQuestion(params: {
  parse: QuestionParseResult;
  targetMesh: RelationalMeshModel;
  anchors: string[];
  ablatedSet: Set<string>;
  sharedHubs: Array<{ word: string; combinedWeight: number }>;
}): ComplexQuestionAnalysis {
  const { parse, targetMesh, anchors, ablatedSet, sharedHubs } = params;
  const qLower = parse.rawQuestion.toLowerCase();

  // Assess structural complexity signals
  const complexityReasons: string[] = [];
  const clauseCount = parse.clauseStructure.clauses.length;
  const uniqueAnchors = Array.from(new Set(anchors)).filter((a) => Boolean(targetMesh.wordMap[a]));
  const anchorSet = new Set(uniqueAnchors);

  if (uniqueAnchors.length >= 3) complexityReasons.push(`${uniqueAnchors.length} linked concepts`);
  if (clauseCount >= 2 || /\b(and|while|whereas|because|then|if|when)\b/i.test(qLower)) {
    complexityReasons.push('multi-clause relation');
  }
  if (parse.hasComparison || /\b(compare|differ|difference|both|versus|vs|similar|same)\b/i.test(qLower)) {
    complexityReasons.push('cross-component comparison');
  }
  if (ablatedSet.size > 0 || parse.isNegated || /\b(without|breaks|break|fail|fails|remove|removing|missing|unless)\b/i.test(qLower)) {
    complexityReasons.push('counterfactual / boundary ablation');
  }
  if (/\b(together|work together|connect|trace|chain|cycle|enable|depend)\b/i.test(qLower)) {
    complexityReasons.push('multi-hop mechanism trace');
  }

  const complexityScore = Math.min(
    1,
    0.16 * Math.min(4, uniqueAnchors.length) +
      0.16 * (clauseCount >= 2 ? 1 : 0) +
      0.18 * (parse.hasComparison ? 1 : 0) +
      0.22 * (ablatedSet.size > 0 ? 1 : 0) +
      0.14 * (/\b(together|trace|chain|cycle|both)\b/i.test(qLower) ? 1 : 0)
  );
  const isComplexQuestion = uniqueAnchors.length >= 2 || complexityReasons.length >= 2;

  const fullGraph = buildSpecificGraph(targetMesh, new Set());
  const activeGraph = buildSpecificGraph(targetMesh, ablatedSet);

  // 1. Pairwise Component Interactions (how each pair of grounded concepts works together)
  const componentInteractions: ComponentInteractionPair[] = [];
  const emergentEdgeMap = new Map<string, EmergentWovenBridge>();

  const recordWoven = (edges: DirectedAspectEdge[]) => {
    for (const e of edges) {
      if (e.isAiRealized) {
        const k = `${e.source}->${e.target}`;
        if (!emergentEdgeMap.has(k)) {
          emergentEdgeMap.set(k, {
            source: e.source,
            target: e.target,
            aspect: e.aspect,
            reason: e.realizedReason ?? 'Woven definitional connectivity',
          });
        }
      }
    }
  };

  const inspectAnchors = uniqueAnchors.slice(0, 5);
  for (let i = 0; i < inspectAnchors.length; i++) {
    for (let j = i + 1; j < inspectAnchors.length; j++) {
      const a = inspectAnchors[i];
      const b = inspectAnchors[j];
      const fwdEdge = fullGraph.directEdgeMap.get(`${a}->${b}`);
      const revEdge = fullGraph.directEdgeMap.get(`${b}->${a}`);
      const isReciprocal = Boolean(fwdEdge && revEdge);
      const sharedMediators = findSharedSpecificMediators(fullGraph, a, b);

      let path = findSpecificShortestPath(fullGraph, a, b, anchorSet);
      const revPath = findSpecificShortestPath(fullGraph, b, a, anchorSet);
      if (!path || (revPath && revPath.cost < path.cost)) {
        path = revPath;
      }

      if (fwdEdge) recordWoven([fwdEdge]);
      if (revEdge) recordWoven([revEdge]);
      if (path) recordWoven(path.edges);

      let relationType: ComponentInteractionPair['relationType'] = 'indirect';
      let dominantAspect: AspectType = 'causal';
      let bridgeNodes: string[] = [];
      let usesWovenEdge = false;
      let strength = 0.35;
      let explanation = '';

      if (isReciprocal && fwdEdge && revEdge) {
        relationType = 'reciprocal_loop';
        dominantAspect = fwdEdge.aspect;
        usesWovenEdge = Boolean(fwdEdge.isAiRealized || revEdge.isAiRealized);
        strength = 0.92;
        explanation = `"${a}" and "${b}" form a direct bidirectional loop (${fwdEdge.aspect} / ${revEdge.aspect})${
          usesWovenEdge ? ' completed by woven connectivity' : ''
        }. Each node directly participates in defining or activating the other.`;
      } else if (fwdEdge || revEdge) {
        const active = (fwdEdge ?? revEdge)!;
        const from = active.source;
        const to = active.target;
        relationType = active.isAiRealized ? 'direct_woven' : 'direct_base';
        dominantAspect = active.aspect;
        usesWovenEdge = Boolean(active.isAiRealized);
        strength = active.isAiRealized ? 0.84 : 0.78;
        const aspLabel = ASPECT_META[active.aspect]?.label.split(' / ')[0].toLowerCase() ?? active.aspect;
        explanation = active.isAiRealized
          ? `Woven ${aspLabel} link connects "${from}" → "${to}" (${active.realizedReason ?? 'derived from existing definitions'}).`
          : `"${from}" directly invokes "${to}" as a ${aspLabel} component${
              sharedMediators.length > 0 ? `, also co-engaging [${sharedMediators.slice(0, 2).join(', ')}]` : ''
            }.`;
      } else if (path && path.nodes.length >= 3) {
        relationType = 'bridged';
        bridgeNodes = path.nodes.slice(1, -1);
        dominantAspect = path.aspects[0] ?? 'instrument';
        usesWovenEdge = path.usesWovenEdge;
        strength = Math.max(0.45, Math.min(0.82, 0.92 - bridgeNodes.length * 0.16));
        explanation = `No single 1-hop link; connected via specific chain ${path.nodes.join(' → ')}${
          sharedMediators.length > 0 ? ` (shared components: ${sharedMediators.slice(0, 3).join(', ')})` : ''
        }.`;
      } else if (sharedMediators.length > 0) {
        relationType = 'bridged';
        bridgeNodes = sharedMediators.slice(0, 2);
        strength = 0.56;
        explanation = `"${a}" and "${b}" converge on shared specific component(s): ${sharedMediators.join(', ')}.`;
      } else {
        explanation = `"${a}" and "${b}" relate across broader multi-hop walks inside the closed mesh.`;
      }

      componentInteractions.push({
        source: a,
        target: b,
        relationType,
        bridgeNodes,
        sharedMediators,
        dominantAspect,
        usesWovenEdge,
        isReciprocal,
        explanation,
        strength: Number(strength.toFixed(3)),
      });
    }
  }

  componentInteractions.sort((x, y) => y.strength - x.strength);

  // 2. Unified Multi-Anchor Chain (threads as many query anchors as possible via specific paths)
  let unifiedChain: ComplexQuestionAnalysis['unifiedChain'] = null;
  if (inspectAnchors.length >= 2) {
    const chainNodes: string[] = [inspectAnchors[0]];
    const chainAspects: AspectType[] = [];
    let chainUsesWoven = false;
    let current = inspectAnchors[0];

    for (let i = 1; i < inspectAnchors.length; i++) {
      const next = inspectAnchors[i];
      if (chainNodes.includes(next)) continue;
      const seg = findSpecificShortestPath(fullGraph, current, next, anchorSet);
      if (seg) {
        for (let sIdx = 0; sIdx < seg.aspects.length; sIdx++) {
          chainNodes.push(seg.nodes[sIdx + 1]);
          chainAspects.push(seg.aspects[sIdx]);
        }
        if (seg.usesWovenEdge) chainUsesWoven = true;
        recordWoven(seg.edges);
        current = next;
      } else {
        // Fallback reversed orientation
        const rev = findSpecificShortestPath(fullGraph, next, current, anchorSet);
        if (rev) {
          for (let sIdx = rev.aspects.length - 1; sIdx >= 0; sIdx--) {
            chainNodes.push(rev.nodes[sIdx]);
            chainAspects.push(rev.aspects[sIdx]);
          }
          if (rev.usesWovenEdge) chainUsesWoven = true;
          recordWoven(rev.edges);
          current = next;
        }
      }
    }

    if (chainNodes.length >= 2) {
      unifiedChain = {
        nodes: chainNodes,
        aspects: chainAspects,
        usesWovenEdge: chainUsesWoven,
        summary: `${chainNodes.join(' → ')} (${chainNodes.length} linked nodes${
          chainUsesWoven ? ' · includes woven bridge' : ''
        })`,
      };
    }
  }

  // 3. Counterfactual Ablation Impacts (what breaks vs survives when removed term is absent)
  const counterfactuals: CounterfactualImpact[] = [];
  const cfTargets = Array.from(ablatedSet).filter((w) => Boolean(targetMesh.wordMap[w]));

  for (const removedTerm of cfTargets.slice(0, 2)) {
    const directlyBrokenEdges: CounterfactualImpact['directlyBrokenEdges'] = [];
    const affectedSet = new Set<string>();

    for (const e of targetMesh.edges) {
      if (e.source === removedTerm && !fullGraph.isGeneric(e.target)) {
        directlyBrokenEdges.push({ source: e.source, target: e.target, aspect: e.aspect });
        affectedSet.add(e.target);
      } else if (e.target === removedTerm && !fullGraph.isGeneric(e.source)) {
        directlyBrokenEdges.push({ source: e.source, target: e.target, aspect: e.aspect });
        affectedSet.add(e.source);
      }
    }

    // Check which anchor pairs still have surviving alternate paths without removedTerm
    const survivingAlternatePaths: CounterfactualImpact['survivingAlternatePaths'] = [];
    const otherAnchors = inspectAnchors.filter((a) => a !== removedTerm);
    for (let i = 0; i < otherAnchors.length; i++) {
      for (let j = i + 1; j < otherAnchors.length; j++) {
        const alt = findSpecificShortestPath(activeGraph, otherAnchors[i], otherAnchors[j], anchorSet);
        if (alt) {
          survivingAlternatePaths.push({
            from: otherAnchors[i],
            to: otherAnchors[j],
            nodes: alt.nodes,
          });
        }
      }
    }

    const impactedAnchors = otherAnchors.filter((a) => affectedSet.has(a));
    const impactSummary =
      impactedAnchors.length > 0
        ? `Removing "${removedTerm}" severs direct dependency link(s) to [${impactedAnchors.join(', ')}] and ${Math.max(
            0,
            directlyBrokenEdges.length - impactedAnchors.length
          )} neighboring component edge(s). ${
            survivingAlternatePaths.length > 0
              ? `Alternate path still links ${survivingAlternatePaths[0].from} → ${survivingAlternatePaths[0].nodes.slice(1).join(' → ')}.`
              : 'No surviving alternate path connects the remaining anchors.'
          }`
        : `Removing "${removedTerm}" cuts ${directlyBrokenEdges.length} connected link(s) across [${Array.from(
            affectedSet
          )
            .slice(0, 4)
            .join(', ')}].`;

    counterfactuals.push({
      removedTerm,
      directlyBrokenEdges: directlyBrokenEdges.slice(0, 8),
      affectedComponents: Array.from(affectedSet).slice(0, 8),
      survivingAlternatePaths: survivingAlternatePaths.slice(0, 3),
      impactSummary,
    });
  }

  // 4. Decompose into clear Sub-Questions & Grounded Answers
  const subQuestions: ComplexSubQuestion[] = [];

  if (unifiedChain && unifiedChain.nodes.length >= 2) {
    const start = unifiedChain.nodes[0];
    const end = unifiedChain.nodes[unifiedChain.nodes.length - 1];
    subQuestions.push({
      id: 'sq-chain',
      kind: 'mechanism',
      prompt: `How does "${start}" connect to "${end}" across existing components?`,
      anchors: [start, end],
      pathNodes: unifiedChain.nodes,
      pathAspects: unifiedChain.aspects,
      usesWovenEdge: unifiedChain.usesWovenEdge,
      answer: `${unifiedChain.nodes.join(' → ')}. Specifically, "${start}" is defined as "${shortDefClause(
        targetMesh,
        start
      )}" while "${end}" is defined as "${shortDefClause(targetMesh, end)}".`,
      confidence: unifiedChain.usesWovenEdge ? 0.88 : 0.82,
    });
  }

  // Pairwise interaction sub-question
  if (componentInteractions.length > 0) {
    const topInt = componentInteractions[0];
    subQuestions.push({
      id: `sq-int-${topInt.source}-${topInt.target}`,
      kind: 'interaction',
      prompt: `How do "${topInt.source}" and "${topInt.target}" work with one another?`,
      anchors: [topInt.source, topInt.target],
      pathNodes:
        topInt.bridgeNodes.length > 0
          ? [topInt.source, ...topInt.bridgeNodes, topInt.target]
          : [topInt.source, topInt.target],
      pathAspects: [topInt.dominantAspect],
      usesWovenEdge: topInt.usesWovenEdge,
      answer: topInt.explanation,
      confidence: topInt.strength,
    });
  }

  // Comparison sub-question
  if (
    inspectAnchors.length >= 2 &&
    (parse.hasComparison || /\b(compare|differ|difference|both|same|similar)\b/i.test(qLower))
  ) {
    const a = inspectAnchors[0];
    const b = inspectAnchors[1];
    const shared = findSharedSpecificMediators(fullGraph, a, b);
    const outA = (fullGraph.adj.get(a) ?? [])
      .filter((e) => !fullGraph.isGeneric(e.target) && !shared.includes(e.target))
      .slice(0, 3)
      .map((e) => e.target);
    const outB = (fullGraph.adj.get(b) ?? [])
      .filter((e) => !fullGraph.isGeneric(e.target) && !shared.includes(e.target))
      .slice(0, 3)
      .map((e) => e.target);
    subQuestions.push({
      id: `sq-cmp-${a}-${b}`,
      kind: 'comparison',
      prompt: `Where do "${a}" and "${b}" align vs diverge?`,
      anchors: [a, b],
      pathNodes: shared.length > 0 ? [a, shared[0], b] : [a, b],
      pathAspects: ['modifier'],
      usesWovenEdge: false,
      answer: `${
        shared.length > 0
          ? `Shared functional links: [${shared.join(', ')}]. `
          : 'No direct 1-hop shared rare component. '
      }"${a}" uniquely engages [${outA.join(', ') || 'none'}], whereas "${b}" uniquely engages [${
        outB.join(', ') || 'none'
      }].`,
      confidence: shared.length > 0 ? 0.85 : 0.68,
    });
  }

  // Counterfactual sub-question
  for (const cf of counterfactuals) {
    subQuestions.push({
      id: `sq-cf-${cf.removedTerm}`,
      kind: 'counterfactual',
      prompt: `What breaks or persists without "${cf.removedTerm}"?`,
      anchors: [cf.removedTerm, ...cf.affectedComponents.slice(0, 2)],
      pathNodes: cf.survivingAlternatePaths[0]?.nodes ?? [cf.removedTerm],
      pathAspects: ['modifier'],
      usesWovenEdge: false,
      answer: cf.impactSummary,
      confidence: cf.directlyBrokenEdges.length > 0 ? 0.87 : 0.62,
    });
  }

  // Cycle / boundary closure sub-question for focal anchor
  const focal = inspectAnchors[0] ?? sharedHubs[0]?.word;
  const focalCycle = focal ? targetMesh.signatures[focal]?.shortestCycle ?? [] : [];
  if (focal && focalCycle.length >= 2 && subQuestions.length < 4) {
    subQuestions.push({
      id: `sq-cyc-${focal}`,
      kind: 'cycle_boundary',
      prompt: `What closed feedback cycle anchors "${focal}"?`,
      anchors: [focal],
      pathNodes: focalCycle,
      pathAspects: ['genus'],
      usesWovenEdge: false,
      answer: `"${focal}" closes back onto itself via ${focalCycle.join(' → ')} (${
        focalCycle.length - 1
      } hop${focalCycle.length - 1 === 1 ? '' : 's'}), grounding its role inside the closed lexicon.`,
      confidence: 0.8,
    });
  }

  const emergentWovenBridges = Array.from(emergentEdgeMap.values()).slice(0, 6);

  // Build crisp, readable synthesized answer combining decomposed steps
  const answerParts: string[] = [];
  if (unifiedChain && unifiedChain.nodes.length >= 2) {
    answerParts.push(
      `Across the existing closed definitions, ${unifiedChain.nodes.join(' → ')} connects the inquiry's components${
        unifiedChain.usesWovenEdge ? ' (using woven definitional bridges)' : ''
      }.`
    );
  }
  if (componentInteractions.length > 0) {
    const top = componentInteractions[0];
    answerParts.push(top.explanation);
  }
  if (counterfactuals.length > 0) {
    answerParts.push(counterfactuals[0].impactSummary);
  }
  if (emergentWovenBridges.length > 0) {
    answerParts.push(
      `This answer traversed ${emergentWovenBridges.length} woven link${
        emergentWovenBridges.length === 1 ? '' : 's'
      } (${emergentWovenBridges
        .slice(0, 2)
        .map((b) => `${b.source}→${b.target}`)
        .join(', ')}) derived strictly from existing terms.`
    );
  }

  return {
    isComplexQuestion,
    complexityScore: Number(complexityScore.toFixed(3)),
    complexityReasons,
    subQuestions,
    componentInteractions: componentInteractions.slice(0, 6),
    unifiedChain,
    counterfactuals,
    emergentWovenBridges,
    synthesizedAnswer:
      answerParts.join(' ') ||
      `Grounded [${inspectAnchors.join(', ')}] across ${targetMesh.words.length} closed terms.`,
  };
}
