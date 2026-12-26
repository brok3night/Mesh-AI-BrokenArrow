import { ASPECT_ORDER } from '../data/closedLexicon';
import { MESH_ROLE_MAP } from '../data/meshFunctionalRoles';
import { AspectType, RelationalMeshModel } from '../types/lexicon';
import { GradualInversionResult } from '../types/inversion';
import {
  AudioSignalOutput,
  BehaviorFacilitationResult,
  DampProfileResult,
  DualHubBridgeSpec,
  DualHubReasoningReport,
  EnactedPath,
  IdentityResolutionResult,
  LiveAwarenessCognitionContext,
  NexusMeshId,
  QuestionParseResult,
  RationalAlgorithmExecution,
  RationalAlgorithmId,
  SpeechRealizationResult,
  StructuralInferenceReport,
} from '../types/system';

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function validNodes(candidates: string[], model: RelationalMeshModel): string[] {
  const unique = Array.from(new Set(candidates)).filter((w) => Boolean(model.wordMap[w]));
  if (unique.length > 0) return unique;
  return model.words.slice(0, 2).map((w) => w.word);
}

/**
 * Dual-Hub Rational Reasoning Coordinator:
 * Uses BOTH `SYSTEM` (linguistic intent, constraint gating, orchestration) and
 * `BEHAVIORS` (executable operators, 6x6 aspect tensors, polarity postures, stored signatures)
 * as paired coordinating hubs interconnecting all 5 specialized domain meshes via 6 canonical
 * rational reasoning algorithms: Inversion, Introspection, Counterfactual Ablation,
 * Abductive Inference, Analogical Mapping, and Temporal Contextual Reconciliation.
 */
export function computeDualHubReasoningCoordination(params: {
  parse: QuestionParseResult;
  targetMesh: RelationalMeshModel;
  sysModel: RelationalMeshModel;
  behaviorsMesh: RelationalMeshModel;
  anchors: string[];
  enactedPaths: EnactedPath[];
  sharedHubs: Array<{ word: string; combinedWeight: number }>;
  oppositions: Array<{ word: string; negatedTarget: string; context: string }>;
  structuralInference: StructuralInferenceReport;
  behaviorsFacilitation: BehaviorFacilitationResult;
  identityResolution: IdentityResolutionResult;
  speechRealization: SpeechRealizationResult;
  dampProfile: DampProfileResult;
  audioOutput: AudioSignalOutput;
  invMatrixResult: GradualInversionResult;
  liveAwareness?: LiveAwarenessCognitionContext | null;
}): DualHubReasoningReport {
  const {
    parse,
    sysModel,
    behaviorsMesh,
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
  } = params;

  const qLower = parse.rawQuestion.toLowerCase();
  const tokens = new Set(parse.normalizedTokens);

  const hasAny = (list: string[]) => list.some((t) => tokens.has(t) || qLower.includes(t));

  // Primary hub anchors drawn strictly from validated closed lexicons
  const topSysTrigger = parse.directSystemTriggers[0]?.word;
  const topBehNode = behaviorsFacilitation.activatedBehaviors[0]?.word;
  const systemHubFocus =
    topSysTrigger && sysModel.wordMap[topSysTrigger]
      ? topSysTrigger
      : sysModel.wordMap['orchestrate']
      ? 'orchestrate'
      : sysModel.words[0]?.word ?? 'how';
  const behaviorsHubFocus =
    topBehNode && behaviorsMesh.wordMap[topBehNode]
      ? topBehNode
      : behaviorsMesh.wordMap['cascade']
      ? 'cascade'
      : behaviorsMesh.words[0]?.word ?? 'signature';

  // Common live context facts shared across algorithms
  const satisfiedReqs = identityResolution.requirementsAudit.filter((r) => r.satisfied).length;
  const weakestReq = [...identityResolution.requirementsAudit].sort((a, b) => a.score - b.score)[0];
  const topOpp = invMatrixResult.opposingSignatures[0];
  const lastInvOrder =
    invMatrixResult.orderExpansionSeries[invMatrixResult.orderExpansionSeries.length - 1];
  const leadPath = enactedPaths[0];
  const leadHub = sharedHubs[0];
  const carriedTurns = dampProfile.contextContinuance.carriedTurnCount;
  const resolvedRefs = dampProfile.contextContinuance.referencesResolved.length;
  const ungroundedTerms = parse.groundings.filter((g) => g.targets.length === 0).length;
  const learnedCount = liveAwareness?.learnedKnowledgeBank.length ?? 0;
  const selfAnalysisCount = liveAwareness?.disposition.selfAnalysisCount ?? 0;
  const vibActive = audioOutput.vibrationalConnection.isVibrationallyConnected;

  // 1. GRADUAL INVERSION (Dialectical opposition & counter-aspect duality)
  const inversionSignal =
    (parse.isNegated ? 0.34 : 0) +
    (hasAny(['opposite', 'inverse', 'invert', 'contrast', 'reverse', 'against', 'not', 'without', 'instead', 'dual'])
      ? 0.32
      : 0) +
    (oppositions.length > 0 ? 0.16 : 0) +
    (topOpp ? Math.min(0.24, topOpp.opposingScore * 0.28) : 0.08) +
    0.16;
  const inversionScore = Number(clamp01(inversionSignal).toFixed(3));
  const inversionExec: RationalAlgorithmExecution = {
    id: 'inversion',
    label: 'Gradual Inversion',
    shortLabel: 'Inversion',
    familyLabel: 'Dialectical Opposition & Duality',
    status: 'standby',
    activationScore: inversionScore,
    systemHubNodes: validNodes(['invert', 'contrast', 'opposite', 'without'], sysModel),
    behaviorsHubNodes: validNodes(['invert', 'polarity', 'duality', 'absence'], behaviorsMesh),
    connectedMeshes: ['definitional', 'behaviors', 'identity', 'speech'],
    contextUsed: [
      `Anchor: ${invMatrixResult.focusWord} (${invMatrixResult.focusAspect} ↔ ${invMatrixResult.counterAspect})`,
      `γ=${invMatrixResult.gamma.toFixed(2)} inversion`,
      ...(oppositions.length > 0 ? [`${oppositions.length} definitional opposition(s)`] : []),
    ],
    relationalMechanism: `Gradually inverts the ${invMatrixResult.focusAspect} basis toward counter-aspect ${invMatrixResult.counterAspect} at γ=${invMatrixResult.gamma.toFixed(
      2
    )} across behavioral, POS, and primitive dimensions (${(
      lastInvOrder?.growthFactor ?? 1
    ).toFixed(2)}× matrix expansion).`,
    insightStatement: topOpp
      ? `Inverting "${invMatrixResult.focusWord}" exposes "${topOpp.word}" as its strongest opposing signature (${(
          topOpp.opposingScore * 100
        ).toFixed(0)}% opposition, r=${topOpp.basisCorrelation.toFixed(2)}), clarifying boundary limits by showing what breaks or flips when primary roles reverse.`
      : `Inverting "${invMatrixResult.focusWord}" shifts focus from ${invMatrixResult.focusAspect} toward ${invMatrixResult.counterAspect} to test polarity symmetry.`,
    communicationDirective: topOpp
      ? `Anchor precision by contrasting "${invMatrixResult.focusWord}" against its inverted dual "${topOpp.word}" instead of stating affirmative properties alone.`
      : `Pair affirmative claims with their counter-aspect boundary condition to avoid over-generalization.`,
    accuracyImpact: inversionScore >= 0.62 ? 'high' : inversionScore >= 0.42 ? 'moderate' : 'baseline',
  };

  // 2. META-COGNITIVE INTROSPECTION (Self-audit, invariant check & epistemic gaps)
  const weakGap = weakestReq ? Math.max(0, 0.85 - weakestReq.score) : 0;
  const introspectionSignal =
    (hasAny(['self', 'aware', 'know', 'certain', 'accurate', 'gap', 'limit', 'valid', 'verify', 'check', 'audit', 'reflect', 'introspect', 'understand'])
      ? 0.36
      : 0) +
    (!speechRealization.grammarAudit.passed ? 0.22 : 0) +
    (!dampProfile.dagValidated ? 0.22 : 0) +
    Math.min(0.26, weakGap * 0.6) +
    Math.min(0.14, ungroundedTerms * 0.07) +
    (selfAnalysisCount > 0 ? 0.1 : 0) +
    0.22;
  const introspectionScore = Number(clamp01(introspectionSignal).toFixed(3));
  const introspectionGaps: string[] = [];
  if (weakestReq && !weakestReq.satisfied) {
    introspectionGaps.push(`Identity invariant "${weakestReq.label}" (${(weakestReq.score * 100).toFixed(0)}%)`);
  }
  if (!speechRealization.grammarAudit.passed) {
    introspectionGaps.push('Speech grammar agreement check');
  }
  if (!dampProfile.dagValidated) {
    introspectionGaps.push('DAMP DAG cycle guard');
  }
  if (ungroundedTerms > 0) {
    introspectionGaps.push(`${ungroundedTerms} ungrounded query term(s)`);
  }
  const introspectionExec: RationalAlgorithmExecution = {
    id: 'introspection',
    label: 'Meta-Cognitive Introspection',
    shortLabel: 'Introspection',
    familyLabel: 'Self-Audit & Epistemic Calibration',
    status: 'standby',
    activationScore: introspectionScore,
    systemHubNodes: validNodes(['self', 'awareness', 'verify', 'test'], sysModel),
    behaviorsHubNodes: validNodes(['awareness', 'recursion', 'closure', 'equilibrium'], behaviorsMesh),
    connectedMeshes: ['identity', 'damp', 'speech', 'system'],
    contextUsed: [
      `Identity ${satisfiedReqs}/5 (${(identityResolution.overallCoherence * 100).toFixed(0)}%)`,
      `Speech audit: ${speechRealization.grammarAudit.passed ? 'pass' : 'check'}`,
      `DAMP DAG: ${dampProfile.dagValidated ? 'valid' : 'warn'}`,
      ...(selfAnalysisCount > 0 ? [`${selfAnalysisCount} accumulated self-analyses`] : []),
    ],
    relationalMechanism: `Recursively inspects the system's own outputs across Identity (5 invariants), DAMP (DAG acyclicity), and Speech (grammar audit), feeding deficit signals back through Behaviors equilibrium control.`,
    insightStatement:
      introspectionGaps.length > 0
        ? `Self-audit flagged ${introspectionGaps.join(', ')}; calibrated response confidence and prioritized compensatory control (${
            identityResolution.behaviorsControlPlan?.controlModeLabel ?? 'stability pass'
          }).`
        : `Self-audit passed across Identity (${satisfiedReqs}/5 invariants), Speech syntax, and DAMP acyclicity; weakest margin sits on "${
            weakestReq?.label ?? 'closure'
          }" (${((weakestReq?.score ?? 0.8) * 100).toFixed(0)}%).`,
    communicationDirective:
      introspectionGaps.length > 0
        ? `Surface uncertainty honestly where ${introspectionGaps[0]} is weak and state what grounded evidence holds.`
        : `Communicate claims cleanly with explicit structural grounding; no internal audit fault requires hedging.`,
    accuracyImpact:
      introspectionGaps.length > 0 || introspectionScore >= 0.6
        ? 'high'
        : introspectionScore >= 0.42
        ? 'moderate'
        : 'baseline',
  };

  // 3. COUNTERFACTUAL ABLATION (Privative necessity testing)
  const ablatedCount = parse.ablatedDefinitionalWords.length;
  const ablatedMechanisms = structuralInference.scopedMechanisms.filter((m) => Boolean(m.ablationImpact));
  const ablatedFactors = structuralInference.exponentialFactors.filter((f) => f.dependsOnAblated);
  const hasCounterfactualSyntax = hasAny([
    'without',
    'remove',
    'removed',
    'missing',
    'unless',
    'break',
    'breaks',
    'fail',
    'fails',
    'lose',
    'lost',
    'prevent',
    'absent',
    'drop',
  ]);
  const hasConditionalIf = /\bif\b/i.test(parse.rawQuestion) && (hasCounterfactualSyntax || hasAny(['were', 'had', 'not', 'no']));
  const cfSignal =
    (ablatedCount > 0 ? 0.42 : 0) +
    (parse.isNegated ? 0.16 : 0) +
    (hasCounterfactualSyntax ? 0.38 : 0) +
    (hasConditionalIf ? 0.24 : 0) +
    (ablatedMechanisms.length > 0 ? 0.18 : 0) +
    (ablatedFactors.length > 0 ? 0.1 : 0) +
    0.14;
  const cfScore = Number(clamp01(cfSignal).toFixed(3));
  const leadAblationMech = ablatedMechanisms[0];
  const cfExec: RationalAlgorithmExecution = {
    id: 'counterfactual',
    label: 'Counterfactual Ablation',
    shortLabel: 'Counterfactual',
    familyLabel: 'Privative Necessity Testing',
    status: 'standby',
    activationScore: cfScore,
    systemHubNodes: validNodes(['without', 'remove', 'if', 'condition'], sysModel),
    behaviorsHubNodes: validNodes(['ablation', 'separation', 'entropy', 'dependence'], behaviorsMesh),
    connectedMeshes: ['definitional', 'system', 'identity'],
    contextUsed: [
      ...(ablatedCount > 0
        ? [`Ablated terms: ${parse.ablatedDefinitionalWords.join(', ')}`]
        : [`Primary anchor tested: ${anchors[0] ?? 'none'}`]),
      `${ablatedMechanisms.length} mechanism impact(s), ${ablatedFactors.length} factor dep(s)`,
    ],
    relationalMechanism: `Removes or suppresses prerequisite nodes from the definitional matrix and measures downstream reachability loss, separation drift, and Identity dependency collapse.`,
    insightStatement: leadAblationMech
      ? `Privative test on "${leadAblationMech.word}" (${leadAblationMech.roleLabel}): ${leadAblationMech.ablationImpact} (${ablatedFactors.length} exponential factor(s) depend directly on removed term).`
      : ablatedCount > 0
      ? `Privative test on [${parse.ablatedDefinitionalWords.join(', ')}] isolates which compensatory paths remain intact under missing prerequisites.`
      : `Baseline graph shows no explicit removal constraint; testing removal of "${
          anchors[0] ?? leadHub?.word ?? 'core hub'
        }" defines the inquiry's primary failure condition.`,
    communicationDirective:
      leadAblationMech || ablatedCount > 0
        ? `Explicitly separate what breaks from what persists when [${
            parse.ablatedDefinitionalWords.join(', ') || leadAblationMech?.word
          }] is absent.`
        : `Include a concise "what would change if removed" check to sharpen causal precision.`,
    accuracyImpact: cfScore >= 0.62 ? 'high' : cfScore >= 0.42 ? 'moderate' : 'baseline',
  };

  // 4. ABDUCTIVE INFERENCE (Best-explanation hub convergence)
  const abductionSignal =
    (parse.intent === 'causal' || parse.intent === 'means' ? 0.34 : 0.08) +
    (hasAny(['why', 'how', 'because', 'explain', 'reason', 'cause', 'mechanism', 'work', 'enable', 'result'])
      ? 0.24
      : 0) +
    (sharedHubs.length > 0 ? Math.min(0.24, sharedHubs.length * 0.06) : 0) +
    (leadPath ? Math.min(0.2, leadPath.steeredScore * 0.22) : 0) +
    0.12;
  const abductionScore = Number(clamp01(abductionSignal).toFixed(3));
  const abductionExec: RationalAlgorithmExecution = {
    id: 'abduction',
    label: 'Abductive Inference',
    shortLabel: 'Abduction',
    familyLabel: 'Best-Explanation Convergence',
    status: 'standby',
    activationScore: abductionScore,
    systemHubNodes: validNodes(['why', 'because', 'infer', 'explain'], sysModel),
    behaviorsHubNodes: validNodes(['inference', 'convergence', 'exponential', 'hub'], behaviorsMesh),
    connectedMeshes: ['definitional', 'damp', 'speech', 'audio'],
    contextUsed: [
      `${enactedPaths.length} steered path(s) (peak k=${structuralInference.peakEmergenceOrder})`,
      ...(leadHub ? [`Convergence hub: "${leadHub.word}"`] : []),
      `Top behavior: "${behaviorsHubFocus}"`,
    ],
    relationalMechanism: `Scores multi-hop exponential pathways across walk depth k=${structuralInference.peakEmergenceOrder} to infer the minimal mediating hub explaining how grounded anchors produce the observed relation.`,
    insightStatement:
      leadPath && leadHub
        ? `Strongest explanatory route traces ${leadPath.nodes.join(' → ')} (score ${leadPath.steeredScore.toFixed(
            2
          )}), converging on mediating hub "${leadHub.word}" as the best structural explanation linking the inquiry's concepts.`
        : `Convergent hubs [${sharedHubs
            .slice(0, 3)
            .map((h) => h.word)
            .join(', ') || anchors.slice(0, 2).join(', ')}] anchor the highest-probability explanatory bridge inside the closed graph.`,
    communicationDirective: `Lead with the mediating mechanism ("${
      leadHub?.word ?? leadPath?.nodes[1] ?? anchors[0] ?? 'hub'
    }") before listing surface traits so the reader sees why the relation holds.`,
    accuracyImpact: abductionScore >= 0.62 ? 'high' : abductionScore >= 0.42 ? 'moderate' : 'baseline',
  };

  // 5. ANALOGICAL STRUCTURAL MAPPING (Isomorphic cross-mesh transfer)
  const analogySignal =
    (parse.hasComparison ? 0.4 : 0) +
    (anchors.length >= 2 ? 0.2 : 0) +
    (hasAny(['compare', 'same', 'similar', 'like', 'analogy', 'mirror', 'parallel', 'between', 'difference', 'versus', 'vs', 'relate'])
      ? 0.26
      : 0) +
    (vibActive ? 0.14 : 0) +
    0.1;
  const analogyScore = Number(clamp01(analogySignal).toFixed(3));
  const entityA = anchors[0] ?? identityResolution.primaryEntity;
  const entityB = anchors[1] ?? identityResolution.secondaryEntity ?? topOpp?.word ?? leadHub?.word ?? entityA;
  const analogyExec: RationalAlgorithmExecution = {
    id: 'analogy',
    label: 'Analogical Mapping',
    shortLabel: 'Analogy',
    familyLabel: 'Isomorphic Structural Transfer',
    status: 'standby',
    activationScore: analogyScore,
    systemHubNodes: validNodes(['compare', 'same', 'between', 'pattern'], sysModel),
    behaviorsHubNodes: validNodes(['harmonic', 'spectrum', 'equivalence', 'bridge'], behaviorsMesh),
    connectedMeshes: ['definitional', 'behaviors', 'audio'],
    contextUsed: [
      `Pair: "${entityA}" ↔ "${entityB}"`,
      `Aspect shift: ${Object.entries(parse.aspectWeights)
        .sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'causal'}`,
      ...(vibActive ? [`Spectral analogy: ${audioOutput.spectralResponse.fundamentalHz.toFixed(0)} Hz`] : []),
    ],
    relationalMechanism: `Aligns 12-primitive harmonic spectra and aspect-pair distributions between "${entityA}" and "${entityB}" to distinguish genuine structural isomorphism from surface similarity.`,
    insightStatement:
      entityA !== entityB
        ? `Structural comparison maps "${entityA}" against "${entityB}" via ${
            behaviorsFacilitation.aspectContext.dominantPairs[0]
              ? `${behaviorsFacilitation.aspectContext.dominantPairs[0].fromAspect}→${behaviorsFacilitation.aspectContext.dominantPairs[0].toAspect}`
              : 'harmonic'
          } equivalence${
            vibActive
              ? ` and projects their transition shape onto a ${audioOutput.spectralResponse.fundamentalHz.toFixed(
                  0
                )} Hz linear waveform`
              : ''
          }.`
        : `Single-anchor inquiry keeps analogical mapping ready to transfer "${entityA}" roles onto nearest structural neighbors when compared.`,
    communicationDirective: `State both the shared relational role and the exact structural divergence between "${entityA}" and "${entityB}".`,
    accuracyImpact: analogyScore >= 0.62 ? 'high' : analogyScore >= 0.42 ? 'moderate' : 'baseline',
  };

  // 6. TEMPORAL CONTEXTUAL RECONCILIATION (DAMP continuance + Audio continuous time + learned context)
  const temporalSignal =
    (carriedTurns > 0 ? 0.24 : 0) +
    (resolvedRefs > 0 ? 0.26 : 0) +
    (dampProfile.relevance.isRelevant ? 0.16 : 0) +
    (vibActive ? 0.22 : 0) +
    (hasAny(['before', 'after', 'when', 'earlier', 'previous', 'continue', 'over time', 'time', 'sequence', 'history', 'remember', 'again', 'that', 'it'])
      ? 0.22
      : 0) +
    (learnedCount > 0 ? 0.1 : 0) +
    0.12;
  const temporalScore = Number(clamp01(temporalSignal).toFixed(3));
  const temporalExec: RationalAlgorithmExecution = {
    id: 'temporal_reconciliation',
    label: 'Temporal Reconciliation',
    shortLabel: 'Temporal',
    familyLabel: 'Longitudinal Context Integration',
    status: 'standby',
    activationScore: temporalScore,
    systemHubNodes: validNodes(['time', 'before', 'after', 'context'], sysModel),
    behaviorsHubNodes: validNodes(['order', 'cascade', 'return', 'reconcile'], behaviorsMesh),
    connectedMeshes: ['damp', 'audio', 'identity', 'speech'],
    contextUsed: [
      `DAMP carried turns: ${carriedTurns} (${resolvedRefs} resolved ref${resolvedRefs === 1 ? '' : 's'})`,
      `Audio t∈[0,1] coupling: ${(audioOutput.metrics.timeCoupling * 100).toFixed(0)}%`,
      ...(learnedCount > 0 ? [`${learnedCount} learned memory item(s)`] : []),
    ],
    relationalMechanism: `Reconciles discrete multi-turn discourse memory (DAMP DAG continuance) with continuous experiential signal progression (Audio E(t) over t∈[0,1]) so prior context strengthens current inference without creating feedback cycles.`,
    insightStatement:
      resolvedRefs > 0 || carriedTurns > 0
        ? `Reconciled current inquiry with ${carriedTurns} prior exchange turn(s) and ${resolvedRefs} resolved reference(s) while preserving acyclic causality${
            vibActive ? ` and linking continuous ${audioOutput.spectralResponse.durationSeconds.toFixed(1)}s spectral wave dynamics` : ''
          }.`
        : vibActive
        ? `Coupled inquiry time structure to continuous Audio signal trajectory (${audioOutput.segments.length} linear segments, ${(
            audioOutput.metrics.experientialRetention * 100
          ).toFixed(0)}% experiential retention).`
        : `Turn opens a fresh temporal anchor; DAMP holds ${anchors.length} active concept(s) forward for subsequent follow-up continuity.`,
    communicationDirective:
      resolvedRefs > 0
        ? `Explicitly carry resolved prior referents forward so the answer builds coherently on established conversation context.`
        : `Keep temporal ordering crisp (antecedent → transition → outcome) so follow-up questions can lock cleanly onto these anchors.`,
    accuracyImpact: temporalScore >= 0.62 ? 'high' : temporalScore >= 0.42 ? 'moderate' : 'baseline',
  };

  // Rank algorithms and assign primary / supporting / standby status
  const rawAlgos: RationalAlgorithmExecution[] = [
    inversionExec,
    introspectionExec,
    cfExec,
    abductionExec,
    analogyExec,
    temporalExec,
  ].sort((a, b) => b.activationScore - a.activationScore);

  const algorithms: RationalAlgorithmExecution[] = rawAlgos.map((alg, idx) => ({
    ...alg,
    status: idx === 0 ? 'primary' : idx <= 2 && alg.activationScore >= 0.4 ? 'supporting' : 'standby',
  }));

  const leadAlg = algorithms[0];
  const supportingAlgs = algorithms.filter((a) => a.status === 'supporting');

  const dominantAspect: AspectType =
    ([...ASPECT_ORDER].sort(
      (a, b) => (parse.aspectWeights[b] ?? 0) - (parse.aspectWeights[a] ?? 0)
    )[0] as AspectType) ?? 'causal';

  // Pick governing rational algorithm for each of the 5 coordinated domain meshes
  const bestAlgForMesh = (meshId: NexusMeshId): RationalAlgorithmExecution => {
    const candidates = algorithms.filter((a) => a.connectedMeshes.includes(meshId));
    return candidates[0] ?? leadAlg;
  };

  const defAlg = bestAlgForMesh('definitional');
  const idAlg = bestAlgForMesh('identity');
  const spAlg = bestAlgForMesh('speech');
  const dampAlg = bestAlgForMesh('damp');
  const audioAlg = bestAlgForMesh('audio');

  const dualHubBridges: DualHubBridgeSpec[] = [
    {
      targetMesh: 'definitional',
      targetLabel: MESH_ROLE_MAP.definitional.shortLabel,
      targetFocusNode: anchors[0] ?? leadHub?.word ?? 'eye',
      systemGateNode: defAlg.systemHubNodes[0] ?? systemHubFocus,
      behaviorOperatorNode: defAlg.behaviorsHubNodes[0] ?? behaviorsHubFocus,
      governingAlgorithmId: defAlg.id,
      governingAlgorithmLabel: defAlg.shortLabel,
      weight: Number(clamp01(0.45 + defAlg.activationScore * 0.5).toFixed(3)),
      functionalAxis: 'relational',
      mechanism: `System[${defAlg.systemHubNodes[0]}] + Behaviors[${defAlg.behaviorsHubNodes[0]}] steer ${dominantAspect}-channel traversal across the closed lexicon via ${defAlg.label}.`,
      accuracyContribution: defAlg.communicationDirective,
    },
    {
      targetMesh: 'identity',
      targetLabel: MESH_ROLE_MAP.identity.shortLabel,
      targetFocusNode: identityResolution.behaviorsControlPlan?.focusIdentityWord ?? 'identity',
      systemGateNode: idAlg.systemHubNodes[0] ?? systemHubFocus,
      behaviorOperatorNode: idAlg.behaviorsHubNodes[0] ?? behaviorsHubFocus,
      governingAlgorithmId: idAlg.id,
      governingAlgorithmLabel: idAlg.shortLabel,
      weight: Number(clamp01(0.42 + identityResolution.overallCoherence * 0.52).toFixed(3)),
      functionalAxis: 'collective',
      mechanism: `System[${idAlg.systemHubNodes[0]}] + Behaviors[${idAlg.behaviorsHubNodes[0]}] close the objective audit ↔ control loop (${satisfiedReqs}/5 invariants satisfied).`,
      accuracyContribution: idAlg.communicationDirective,
    },
    {
      targetMesh: 'speech',
      targetLabel: MESH_ROLE_MAP.speech.shortLabel,
      targetFocusNode: speechRealization.firedRules[0]?.word ?? 'syntax',
      systemGateNode: spAlg.systemHubNodes[0] ?? systemHubFocus,
      behaviorOperatorNode: spAlg.behaviorsHubNodes[0] ?? behaviorsHubFocus,
      governingAlgorithmId: spAlg.id,
      governingAlgorithmLabel: spAlg.shortLabel,
      weight: Number(
        clamp01((speechRealization.grammarAudit.passed ? 0.8 : 0.52) * 0.7 + spAlg.activationScore * 0.3).toFixed(3)
      ),
      functionalAxis: 'algorithmic',
      mechanism: `System[${spAlg.systemHubNodes[0]}] + Behaviors[${spAlg.behaviorsHubNodes[0]}] align ${speechRealization.clauseFrame} clause realization with active reasoning posture.`,
      accuracyContribution: spAlg.communicationDirective,
    },
    {
      targetMesh: 'damp',
      targetLabel: MESH_ROLE_MAP.damp.shortLabel,
      targetFocusNode: dampProfile.focusedDampWord,
      systemGateNode: dampAlg.systemHubNodes[0] ?? systemHubFocus,
      behaviorOperatorNode: dampAlg.behaviorsHubNodes[0] ?? behaviorsHubFocus,
      governingAlgorithmId: dampAlg.id,
      governingAlgorithmLabel: dampAlg.shortLabel,
      weight: Number(
        clamp01(
          (dampProfile.dagValidated ? 0.52 : 0.32) +
            dampProfile.contextContinuance.continuityScore * 0.25 +
            dampAlg.activationScore * 0.23
        ).toFixed(3)
      ),
      functionalAxis: 'accumulative',
      mechanism: `System[${dampAlg.systemHubNodes[0]}] + Behaviors[${dampAlg.behaviorsHubNodes[0]}] reconcile ${carriedTurns} prior turn(s) inside an acyclic causal graph.`,
      accuracyContribution: dampAlg.communicationDirective,
    },
    {
      targetMesh: 'audio',
      targetLabel: MESH_ROLE_MAP.audio.shortLabel,
      targetFocusNode: audioOutput.focusedAudioWord,
      systemGateNode: audioAlg.systemHubNodes[0] ?? systemHubFocus,
      behaviorOperatorNode: audioAlg.behaviorsHubNodes[0] ?? behaviorsHubFocus,
      governingAlgorithmId: audioAlg.id,
      governingAlgorithmLabel: audioAlg.shortLabel,
      weight: Number(
        clamp01(
          (vibActive ? 0.62 + audioOutput.vibrationalConnection.vibrationalStrength * 0.32 : 0.38 + audioOutput.metrics.timeCoupling * 0.35)
        ).toFixed(3)
      ),
      functionalAxis: 'temporal',
      mechanism: `System[${audioAlg.systemHubNodes[0]}] + Behaviors[${audioAlg.behaviorsHubNodes[0]}] project ${
        vibActive ? 'vibrational harmonic' : 'continuous temporal'
      } geometry into ${audioOutput.segments.length} linear segments (f0=${audioOutput.spectralResponse.fundamentalHz.toFixed(0)} Hz).`,
      accuracyContribution: audioAlg.communicationDirective,
    },
  ];

  const coordinationSummary = `Dual-Hub System[${systemHubFocus}] + Behaviors[${behaviorsHubFocus}] led with ${leadAlg.label} (${Math.round(
    leadAlg.activationScore * 100
  )}%)${
    supportingAlgs.length > 0
      ? `, reinforced by ${supportingAlgs.map((s) => s.shortLabel).join(' + ')}`
      : ''
  }, coordinating all 5 specialized domain meshes across collective, algorithmic, relational, temporal, and accumulative roles.`;

  const accuracyEnhancementNote = leadAlg.insightStatement;

  return {
    query: parse.rawQuestion,
    systemHubFocus,
    behaviorsHubFocus,
    leadAlgorithmId: leadAlg.id,
    supportingAlgorithmIds: supportingAlgs.map((a) => a.id),
    contextSnapshot: {
      anchors: anchors.slice(0, 6),
      ablatedWords: parse.ablatedDefinitionalWords.slice(0, 4),
      carriedTurnCount: carriedTurns,
      resolvedPriorReferences: resolvedRefs,
      weakestIdentityRequirement: weakestReq?.label ?? 'Self Closure',
      identityCoherence: Number(identityResolution.overallCoherence.toFixed(3)),
      grammarPassed: speechRealization.grammarAudit.passed,
      dagValidated: dampProfile.dagValidated,
      vibrationalActive: vibActive,
      learnedEntriesCount: learnedCount,
      selfAnalysisCount,
    },
    algorithms,
    dualHubBridges,
    coordinationSummary,
    accuracyEnhancementNote,
  };
}
