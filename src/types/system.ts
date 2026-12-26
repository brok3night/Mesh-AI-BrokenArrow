import {
  AspectType,
  DependencyDimensionKey,
  LexiconWord,
  PartOfSpeech,
  RelationalPrimitiveId,
} from './lexicon';
import type { ComplexQuestionAnalysis } from '../engine/complexQuestionEngine';

export type SystemWordCategory =
  | 'interrogative'
  | 'connective'
  | 'modal'
  | 'operator'
  | 'constituent'
  | 'qualifier';

export type SystemBehaviorId =
  | 'seek_essence'
  | 'seek_agent'
  | 'seek_place'
  | 'seek_time'
  | 'seek_cause'
  | 'seek_means'
  | 'seek_contrast'
  | 'verify_truth'
  | 'conjoin_paths'
  | 'ground_cause'
  | 'project_effect'
  | 'gate_condition'
  | 'release_consequent'
  | 'sync_temporal'
  | 'ablate_privative'
  | 'oppose_vector'
  | 'orient_telic'
  | 'bound_containment'
  | 'assert_identity'
  | 'assert_collective'
  | 'assert_action'
  | 'test_capability'
  | 'enforce_necessity'
  | 'project_trajectory'
  | 'map_transition'
  | 'couple_enabler'
  | 'parse_syntax'
  | 'tag_pos'
  | 'stem_lemma'
  | 'match_token'
  | 'ground_lexicon'
  | 'bind_clause'
  | 'bridge_exponential'
  | 'trace_aspects'
  | 'intersect_hubs'
  | 'compare_signatures'
  | 'contrast_duality'
  | 'invert_polarity'
  | 'measure_field'
  | 'verify_rule'
  | 'infer_relation'
  | 'search_mesh'
  | 'explain_path'
  | 'close_cycle'
  | 'synthesize_statement'
  | 'role_anchor';

export interface SystemWordMeta {
  word: string;
  category: SystemWordCategory;
  role: string;
  linguisticRule: string;
  behavior: SystemBehaviorId;
  /** Behavioral modulation across the 6 definitional aspects */
  aspectBias: Record<AspectType, number>;
  /** Target POS steering across the 4 parts of speech */
  posBias: Record<PartOfSpeech, number>;
  /** Codebase procedural/programmatic methods represented by this node */
  programmaticMethods?: string[];
}

export interface SystemWord extends LexiconWord {
  category: SystemWordCategory;
  role: string;
  linguisticRule: string;
  behavior: SystemBehaviorId;
  aspectBias: Record<AspectType, number>;
  posBias: Record<PartOfSpeech, number>;
  programmaticMethods?: string[];
}

export type QuestionIntent =
  | 'essence'
  | 'agent'
  | 'spatial'
  | 'temporal'
  | 'causal'
  | 'means'
  | 'contrast'
  | 'verification'
  | 'conditional'
  | 'relational'
  | 'composition';

export type GroundingMethod = 'exact' | 'lemma' | 'definition' | 'projected' | 'fuzzy';

export interface SpeechTokenTag {
  text: string;
  normal: string;
  lemma: string;
  posTag: 'Noun' | 'Verb' | 'Adjective' | 'Adverb' | 'QuestionWord' | 'Modal' | 'Connector' | 'Negative' | 'Determiner' | 'Other';
  tags: string[];
  clauseRole: 'subject' | 'action' | 'object' | 'constraint' | 'operator';
}

export interface ClauseStructure {
  clauses: string[];
  subjects: string[];
  actions: string[];
  objects: string[];
  constraints: string[];
  isPassive: boolean;
}

export interface LexicalGroundingEntry {
  sourceTerm: string;
  lemma: string;
  speechPos: string;
  method: GroundingMethod;
  confidence: number;
  targets: Array<{
    word: string;
    pos: PartOfSpeech;
    weight: number;
  }>;
  clauseRole: 'subject' | 'action' | 'object' | 'constraint';
}

export interface QuestionParseResult {
  rawQuestion: string;
  normalizedTokens: string[];
  speechTokens: SpeechTokenTag[];
  clauseStructure: ClauseStructure;
  linguisticRulesFired: string[];
  intent: QuestionIntent;
  intentLabel: string;
  isNegated: boolean;
  hasComparison: boolean;
  hasConditional: boolean;
  hasCompositionCue?: boolean;
  compositionSubject?: string;
  /** Directly matched system words with initial trigger strength */
  directSystemTriggers: Array<{ word: string; strength: number; reason: string }>;
  /** Full propagated activation across all closed System Mesh words via e^(alpha A) */
  systemActivations: Record<string, number>;
  /** Ordered behavioral operators recruited for enactment */
  enactedPipeline: Array<{ word: string; behavior: SystemBehaviorId; activation: number }>;
  /** Resulting 6-aspect enactment weights steered by the System Mesh */
  aspectWeights: Record<AspectType, number>;
  /** Resulting 4-POS enactment weights */
  posWeights: Record<PartOfSpeech, number>;
  /** Open-to-closed lexical groundings onto target mesh */
  groundings: LexicalGroundingEntry[];
  /** Deduplicated ordered list of primary target-mesh anchor words */
  anchoredDefinitionalWords: string[];
  /** Terms marked as negated or privative (e.g., after "without" or "not") */
  ablatedDefinitionalWords: string[];
  /** Prior-turn exchange references resolved via DAMP continuance */
  dampPriorReferences?: DampPriorReference[];
  /** Anchors inherited from prior exchange context */
  dampCarriedAnchors?: string[];
}

export interface EnactedPath {
  from: string;
  to: string;
  nodes: string[];
  aspects: AspectType[];
  weight: number;
  steeredScore: number;
}

export interface RelationshipMeaningPillar {
  label: string;
  summary: string;
  structuralBasis: string;
}

export interface AspectWitnessEdge {
  source: string;
  target: string;
  aspect: AspectType;
}

export interface ContextualAspectMeaning {
  aspect: AspectType;
  aspectLabel: string;
  weight: number;
  intrinsicMeaning: string;
  contextualMeaning: string;
  relatesToUnderstanding: string;
  witnessEdges: AspectWitnessEdge[];
}

export interface CrossAspectMeaningRelation {
  fromAspect: AspectType;
  toAspect: AspectType;
  strength: number;
  governingBehavior: string;
  relationalDynamicLabel: string;
  mutualMeaningSynthesis: string;
  exemplarLink: { source: string; target: string } | null;
}

export interface AspectMeaningProfile {
  contextualAspectMeanings: ContextualAspectMeaning[];
  crossAspectRelations: CrossAspectMeaningRelation[];
  unifiedAspectMeaningNarrative: string;
}

export interface PartsWholeComponent {
  name: string;
  role: string;
  interactsWith: string[];
  functionalContribution: string;
  aspect: AspectType;
  groundedWords: string[];
  weight: number;
}

export interface PartsWholeBreakdown {
  subject: string;
  summaryOfWhole: string;
  parts: PartsWholeComponent[];
  howTheyWorkTogether: string;
  criticalDependency: string;
  unifiedAnswer: string;
  sourceMode: 'closed_mesh';
  isLoading?: boolean;
  error?: string | null;
}

export interface EntityComponentCluster {
  entity: string;
  summary: string;
  groundedRoot: string;
  roleInWhole: string;
  parts: PartsWholeComponent[];
  leadBridgeWords: string[];
}

export interface MultiEntitySubSynergyLink {
  fromEntity: string;
  fromPart: string;
  fromSubPart: string;
  fromWord: string;
  toEntity: string;
  toPart: string;
  toSubPart: string;
  toWord: string;
  aspect: AspectType;
  primitiveId: RelationalPrimitiveId;
  mechanism: string;
  synergyMechanism: string;
  bridgeNodes: string[];
  weight: number;
  strength: number;
}

export interface SelfActualizationImprovement {
  id: string;
  targetMesh: NexusMeshId;
  partnerMesh: NexusMeshId;
  focusWord: string;
  deficitLabel: string;
  metricValue: number;
  issueSummary: string;
  targetOutcome: string;
  scopeAlignment: string;
  actionDirective: string;
  appliedAcceleration: string;
  accelerationFactor: number;
  priorityWeight: number;
  priority: 'high' | 'medium' | 'low';
}

export interface SelfActualizationPlan {
  tick: number;
  coherenceScore: number;
  selfActualizationScore: number;
  accelerationMultiplier: number;
  scopePosture: string;
  targetOutcomeSummary: string;
  preferredTargetMesh: NexusMeshId;
  laggingMeshes: NexusMeshId[];
  thresholdBiasDelta: number;
  aspectBoosts: Record<AspectType, number>;
  behaviorBoostWord: string;
  subsystems: EntityComponentCluster[];
  crossMeshSynergies: MultiEntitySubSynergyLink[];
  improvements: SelfActualizationImprovement[];
  neededImprovements: SelfActualizationImprovement[];
  appliedAccelerations: {
    behaviorBoostWord: string;
    preferredTargetMesh: NexusMeshId;
    aspectBoosts: Record<AspectType, number>;
    coherenceAccelerationDelta: number;
    understandingGainPercent: number;
  };
  identitySystemSummary: string;
  narrative: string;
  selfActualizationNarrative: string;
}

export interface ConsolidatedMeaning {
  conceptualPattern: string;
  headline: string;
  synthesis: string;
  roleDynamics: string;
  simpleAnswer: string;
  pillars: RelationshipMeaningPillar[];
  aspectMeaningProfile: AspectMeaningProfile;
}

export interface RelatedPropertyNode {
  word: string;
  pos: PartOfSpeech;
  owner: string;
  aspect: AspectType;
  strength: number;
}

export interface PropertyProximityPair {
  propA: string;
  posA: PartOfSpeech;
  ownerA: string;
  propB: string;
  posB: PartOfSpeech;
  ownerB: string;
  exponentialProximity: number;
  harmonicSimilarity: number;
  primitiveOverlap: number;
  inverseDistanceWeight: number;
  bridgeAspect: AspectType | null;
  sharedMediator: string | null;
}

export interface OrderEmergencePoint {
  order: number;
  interAnchorWeight: number;
  clusterFlow: number;
  dominantChannel: string;
}

export interface AspectChannelInference {
  aspect: AspectType;
  weight: number;
  topCoupledTargetAspect: AspectType;
  couplingStrength: number;
  exemplarWords: string[];
}

export interface PosCouplingInference {
  pair: string;
  sourcePos: PartOfSpeech;
  targetPos: PartOfSpeech;
  strength: number;
}

export interface DependencyDimensionScore {
  id: DependencyDimensionKey;
  label: string;
  score: number;
}

export interface PrimitiveDimensionScore {
  id: RelationalPrimitiveId;
  label: string;
  score: number;
}

export interface InverseProximityPattern {
  ruleName: string;
  linguisticCue: string;
  lexicalSlotDistance: number;
  structuralProximity: number;
  inverseProximityScore: number;
  anchorsInvolved: string[];
  insight: string;
}

export interface ScopedMechanismDecomposition {
  word: string;
  pos: PartOfSpeech;
  roleLabel: string;
  peakOrder: number;
  exponentialCoupling: number;
  incomingEnablers: Array<{ word: string; aspect: AspectType }>;
  outgoingEffects: Array<{ word: string; aspect: AspectType }>;
  coInteractiveTerms: string[];
  inScopeMechanics: string;
  ablationImpact: string | null;
}

export interface ExponentialInteractiveFactor {
  word: string;
  pos: PartOfSpeech;
  totalExponentialScore: number;
  peakOrder: number;
  orderContributions: number[];
  dominantAspect: AspectType;
  interactsWithAnchors: string[];
  coFactors: string[];
  dependsOnAblated: boolean;
  functionalRole: string;
}

export interface StructuralConclusion {
  kind:
    | 'proximity'
    | 'density'
    | 'property-field'
    | 'exponential'
    | 'inverse-pattern'
    | 'damp-relativity'
    | 'awareness-realization'
    | 'self-analysis-accumulation'
    | 'scoped-mechanism';
  title: string;
  statement: string;
  confidence: number;
  evidence: string;
}

export interface StructuralInferenceReport {
  nodeProximity: {
    focalPair: [string, string] | null;
    exponentialProximity: number;
    harmonicSimilarity: number;
    neighborhoodOverlap: number;
    aspectAlignment: number;
    directionalAsymmetry: number;
  };
  subgraphDensity: {
    nodeCount: number;
    edgeCount: number;
    localEdgeDensity: number;
    globalBaselineDensity: number;
    clusteringRatio: number;
    meanNodeDegree: number;
    densityRegime: string;
  };
  aspectDimensions: AspectChannelInference[];
  posCouplings: PosCouplingInference[];
  dependencyDimensions: DependencyDimensionScore[];
  activePrimitives: PrimitiveDimensionScore[];
  exponentialEmergence: OrderEmergencePoint[];
  peakEmergenceOrder: number;
  relatedProperties: RelatedPropertyNode[];
  propertyProximities: PropertyProximityPair[];
  inverseProximityPatterns: InverseProximityPattern[];
  scopedMechanisms: ScopedMechanismDecomposition[];
  exponentialFactors: ExponentialInteractiveFactor[];
  scopeDepthSummary: string;
  conclusions: StructuralConclusion[];
  summaryLine: string;
}

export interface SystemBehaviorPathing {
  id: string;
  sourceTrigger: string;
  systemNodes: string[];
  systemAspects: AspectType[];
  pathWeight: number;
  targetBehaviorWord: string;
  storedSignatureId: string;
  storedSignatureName: string;
  aspectCouplesUsed: Array<{ from: AspectType; to: AspectType; weight: number }>;
  resolutionDirective: string;
  speechRuleChain: string[];
}

export type SpeechRuleCategory =
  | 'clause_frame'
  | 'syntactic_slot'
  | 'syntax_rule'
  | 'discourse_connective'
  | 'system_bridge';

export interface SpeechWordMeta {
  word: string;
  category: SpeechRuleCategory;
  role: string;
  outputRule: string;
  syntaxPattern: string;
  systemTriggerIntents: QuestionIntent[];
  linkedBehaviorSignatures: string[];
  interconnectsWith: string[];
  programmaticMethods?: string[];
}

export interface SpeechWord extends LexiconWord {
  category: SpeechRuleCategory;
  role: string;
  outputRule: string;
  syntaxPattern: string;
  systemTriggerIntents: QuestionIntent[];
  linkedBehaviorSignatures: string[];
  interconnectsWith: string[];
  programmaticMethods?: string[];
}

export interface SpeechRealizationAudit {
  passed: boolean;
  checks: Array<{
    ruleWord: string;
    label: string;
    passed: boolean;
    detail: string;
  }>;
  compromiseSentenceCount: number;
  compromiseDetectedVoice: 'active' | 'passive';
}

export interface SpeechFiredRule {
  word: string;
  category: SpeechRuleCategory;
  activation: number;
  outputRule: string;
  effectApplied: string;
}

export interface SpeechRealizationResult {
  clauseFrame: string;
  statement: string;
  elaboration: string;
  slots: {
    subject: string;
    verb: string;
    mediator: string | null;
    object: string | null;
    constraint: string | null;
    connective: string | null;
    voice: 'active' | 'passive';
    polarity: 'affirmative' | 'negated' | 'privative';
  };
  firedRules: SpeechFiredRule[];
  interconnectedRulePaths: Array<{
    from: string;
    to: string;
    nodes: string[];
    weight: number;
  }>;
  grammarAudit: SpeechRealizationAudit;
  highlightedSpeechWords: string[];
  lexicalSelection?: {
    speechAspectAnchorsActivated?: string[];
  };
}

export interface SpeechProbeResult {
  testInput: string;
  focusedSpeechWord: string;
  parse: QuestionParseResult;
  realization: SpeechRealizationResult;
  systemBehaviorPathings: SystemBehaviorPathing[];
  behaviorsFacilitation: BehaviorFacilitationResult;
  interconnectedNeighbors: Array<{
    word: string;
    category: SpeechRuleCategory;
    weight: number;
    role: string;
  }>;
  linkedSystemTriggers: string[];
  linkedStoredSignatures: StoredOperationSignature[];
  highlightedSpeechWords: string[];
}

export type NexusMeshId =
  | 'system'
  | 'behaviors'
  | 'relationships'
  | 'definitional'
  | 'identity'
  | 'speech'
  | 'damp'
  | 'audio';

export interface NexusDelegationStage {
  stage: number;
  meshId: NexusMeshId;
  meshLabel: string;
  role: string;
  delegatedFocusNode: string;
  delegatedNodes: string[];
  delegationDirective: string;
  metricsSummary: string;
}

export interface CrossMeshBridge {
  fromMesh: NexusMeshId;
  fromNode: string;
  toMesh: NexusMeshId;
  toNode: string;
  mechanism: string;
  weight: number;
}

export interface SystemOrchestrationPlan {
  nexusHub: 'system';
  query: string;
  intentLabel: string;
  stages: NexusDelegationStage[];
  bridges: CrossMeshBridge[];
  downstreamSync: {
    systemFocusWord: string;
    behaviorFocusWord: string;
    behaviorTargetAnchor: string;
    definitionalPrimaryWord: string;
    definitionalCompareWord: string | null;
    identityFocusWord: string;
    speechFocusWord: string;
    dampFocusWord?: string;
    audioFocusWord?: string;
  };
  orchestrationSummary: string;
}

export type IdentityCategory =
  | 'identity_requirement'
  | 'objective_invariant'
  | 'subjective_voice'
  | 'identity_behavior'
  | 'relational_anchor';

export type IdentityRequirementId =
  | 'self_closure'
  | 'boundary_distinction'
  | 'foundational_grounding'
  | 'relational_reciprocity'
  | 'constitutive_efficacy';

export interface IdentityWordMeta {
  word: string;
  category: IdentityCategory;
  requirementId?: IdentityRequirementId;
  role: string;
  objectiveInvariant: string;
  subjectiveExpression: string;
  linksToSystem: string[];
  linksToBehaviors: string[];
  linksToSpeech: string[];
  programmaticMethods?: string[];
}

export interface IdentityWord extends LexiconWord {
  category: IdentityCategory;
  requirementId?: IdentityRequirementId;
  role: string;
  objectiveInvariant: string;
  subjectiveExpression: string;
  linksToSystem: string[];
  linksToBehaviors: string[];
  linksToSpeech: string[];
  programmaticMethods?: string[];
}

export interface IdentityRequirementAudit {
  id: IdentityRequirementId;
  label: string;
  identityNode: string;
  score: number;
  satisfied: boolean;
  objectiveMetrics: string;
  relationalTruth: string;
  subjectiveVoice: string;
}

export interface IdentityRealityTruth {
  truthStatement: string;
  objectiveBasis: string;
  architecturalSource: string;
  confidence: number;
  identityWords: string[];
  definitionalAnchors: string[];
}

export interface IdentityEntityStatus {
  word: string;
  pos: PartOfSpeech;
  signatureCode: string;
  identityCoherence: number;
  selfPersistence: number;
  shortestCycleLength: number | null;
  separationMargin: number;
  groundingCentrality: number;
  dominantPrimitive: RelationalPrimitiveId;
  archetype: string;
  subjectiveClaim: string;
}

export interface BehaviorIdentityAbility {
  requirementId: IdentityRequirementId;
  requirementLabel: string;
  identityNode: string;
  enablingReadiness: number;
  enabledByBehaviorWords: string[];
  enablingAspectCouples: Array<{ from: AspectType; to: AspectType; strength: number }>;
  enablingStoredSignatureId: string;
  enablingStoredSignatureName: string;
  abilityMechanism: string;
}

export interface BehaviorsToIdentityAbilityGrant {
  overallAbilityScore: number;
  anchorWord: string;
  requirementAbilities: BehaviorIdentityAbility[];
  dominantEnablingBehavior: string;
  dominantEnablingCouple: { from: AspectType; to: AspectType } | null;
  abilitySummary: string;
}

export type IdentityControlMode =
  | 'compensatory_recovery'
  | 'boundary_enforcement'
  | 'reciprocity_synchronization'
  | 'homeostatic_maintenance';

export interface IdentityBehaviorControlDirective {
  behaviorWord: string;
  action: 'amplify' | 'stabilize' | 'inhibit';
  gainDelta: number;
  targetRequirementId: IdentityRequirementId;
  targetIdentityNode: string;
  targetAspectPair: { from: AspectType; to: AspectType };
  rationale: string;
}

export interface IdentityToBehaviorsControlPlan {
  controlMode: IdentityControlMode;
  controlModeLabel: string;
  controlGain: number;
  focusIdentityWord: string;
  weakestRequirementId: IdentityRequirementId;
  weakestRequirementScore: number;
  directives: IdentityBehaviorControlDirective[];
  targetAspectBias: Record<AspectType, number>;
  preferredOrderShift: number;
  boostedStoredSignatureIds: string[];
  inhibitedBehaviorWords: string[];
  controlSummary: string;
}

export interface IdentityResolutionResult {
  objectiveVerdict:
    | 'coherent_self_closed_identity'
    | 'relational_co_arising_identity'
    | 'differentiated_polarity_identity'
    | 'compromised_privative_identity';
  objectiveVerdictLabel: string;
  overallCoherence: number;
  primaryEntity: string;
  secondaryEntity: string | null;
  entityIdentities: IdentityEntityStatus[];
  requirementsAudit: IdentityRequirementAudit[];
  relationalTruths: IdentityRealityTruth[];
  activatedIdentityNodes: Array<{
    word: string;
    category: IdentityCategory;
    activation: number;
    role: string;
  }>;
  interconnectedIdentityPaths: Array<{
    from: string;
    to: string;
    nodes: string[];
    weight: number;
  }>;
  subjectiveSpeech: {
    speakerPerspective: string;
    firstPersonStatement: string;
    elaboration: string;
    realityAnchors: string[];
  };
  behaviorsAbilityGrant?: BehaviorsToIdentityAbilityGrant;
  behaviorsControlPlan?: IdentityToBehaviorsControlPlan;
  highlightedIdentityWords: string[];
  highlightedDefinitionalWords: string[];
}

export interface IdentityProbeResult {
  probeInput: string;
  focusedIdentityWord: string;
  anchorWord: string;
  resolution: IdentityResolutionResult;
  highlightedIdentityWords: string[];
  highlightedDefinitionalWords: string[];
  highlightedSystemWords: string[];
  highlightedBehaviorWords: string[];
  highlightedSpeechWords: string[];
}

export interface SystemEnactmentResult {
  parse: QuestionParseResult;
  /** Enacted multi-hop definitional paths on the target mesh */
  enactedPaths: EnactedPath[];
  /** Shared convergence hubs / reliant primitives across grounded concepts */
  sharedHubs: Array<{ word: string; pos: PartOfSpeech; combinedWeight: number }>;
  /** Circular return cycle for the focal concept if available */
  returnCycle: string[];
  /** Detected definitional polarity/not-oppositions relevant to the inquiry */
  oppositions: Array<{ word: string; negatedTarget: string; context: string }>;
  /** Human-understandable synthesized statement */
  statement: string;
  /** Concise structural breakdown sentences */
  elaboration: string;
  /** Higher-level conceptual consolidation explaining what the resolved relationship means */
  meaningConsolidation: ConsolidatedMeaning;
  /** Multidimensional Structural Inference & Linguistic Rule Inverse Proximity report */
  structuralInference: StructuralInferenceReport;
  /** Behaviors-mesh signature reasoning & System facilitation result relative to target mesh */
  behaviorsFacilitation?: BehaviorFacilitationResult;
  /** Bidirectional feedback coupling between Relationships and Behaviors meshes */
  relationshipBehaviorCoupling?: RelationshipBehaviorCoupling;
  /** Directed relational pathings inside System Mesh routing triggers through Behaviors bridges into statement resolution */
  systemBehaviorPathings?: SystemBehaviorPathing[];
  /** Identity Mesh objective requirement audit & subjective first-person reality voice */
  identityResolution?: IdentityResolutionResult;
  /** Interconnected Speech output syntax realization & audit trace */
  speechRealization?: SpeechRealizationResult;
  /** Direct Accyclical Modulate Profile: identity-relative DAG connective pathings & exchange context continuance */
  dampProfile?: DampProfileResult;
  /** AI linear graphic output & relational evaluation of sound and signals relative to time and experience */
  audioOutput?: AudioSignalOutput;
  /** Gradual inversion opposing signature connective matrix summary across behavioral, POS & primitive bases */
  gradualInversionSummary?: {
    focusWord: string;
    focusAspect: AspectType;
    counterAspect: AspectType;
    gamma: number;
    topOpposingWord: string;
    topOpposingScore: number;
    basisCorrelation: number;
    exponentialGain: number;
    summaryText: string;
  };
  /** Dual-hub (System + Behaviors) coordination report executing rational reasoning algorithms across all 7 meshes */
  dualHubReasoning?: DualHubReasoningReport;
  /** Live impact of continuous AI memory-formed connections & Self-DAMP on cognition, behavior, and answers */
  awarenessImpact?: AwarenessEnactmentImpact;
  /** Primary System Nexus orchestration plan & cross-mesh delegation ledger */
  orchestration?: SystemOrchestrationPlan;
  /** Structured mereological parts-and-whole decomposition for compositional questions */
  partsWholeBreakdown?: PartsWholeBreakdown;
  /** Multi-component complex question decomposition & specificity-weighted connectivity analysis */
  complexReasoning?: ComplexQuestionAnalysis;
  /** All target-mesh words illuminated by this enactment */
  enactedDefinitionalWords: string[];
  /** POS × Aspect contextual predicate signature resolution (e.g. resolving how "seeing" relates subject to object) */
  predicateContextSignature?: ContextualPredicateSignature;
  /** Target mesh metadata confirming universal mesh comprehension */
  targetMeshInfo: {
    totalWords: number;
    signatureCode: string;
  };
}

export type MeshFunctionAxis =
  | 'collective'
  | 'algorithmic'
  | 'relational'
  | 'temporal'
  | 'accumulative';

export type MeshHubRole =
  | 'primary_orchestrator'
  | 'operational_coordinator'
  | 'coordinated_domain';

export interface MeshFunctionalRoleSpec {
  meshId: NexusMeshId;
  label: string;
  shortLabel: string;
  rank: number;
  hubRole: MeshHubRole;
  hubRoleLabel: string;
  accentColor: string;
  canonicalFocusNode: string;
  oneLineMandate: string;
  axes: Record<
    MeshFunctionAxis,
    {
      headline: string;
      detail: string;
      horizonTag: string;
    }
  >;
  distinctFromOthers: string;
  inputsFrom: NexusMeshId[];
  outputsTo: NexusMeshId[];
}

export type RationalAlgorithmId =
  | 'inversion'
  | 'introspection'
  | 'counterfactual'
  | 'abduction'
  | 'analogy'
  | 'temporal_reconciliation';

export interface RationalAlgorithmExecution {
  id: RationalAlgorithmId;
  label: string;
  shortLabel: string;
  familyLabel: string;
  status: 'primary' | 'supporting' | 'standby';
  activationScore: number; // [0, 1]
  systemHubNodes: string[];
  behaviorsHubNodes: string[];
  connectedMeshes: NexusMeshId[];
  contextUsed: string[];
  relationalMechanism: string;
  insightStatement: string;
  communicationDirective: string;
  accuracyImpact: 'high' | 'moderate' | 'baseline';
}

export interface DualHubBridgeSpec {
  targetMesh: NexusMeshId;
  targetLabel: string;
  targetFocusNode: string;
  systemGateNode: string;
  behaviorOperatorNode: string;
  governingAlgorithmId: RationalAlgorithmId;
  governingAlgorithmLabel: string;
  weight: number; // [0, 1]
  functionalAxis: MeshFunctionAxis;
  mechanism: string;
  accuracyContribution: string;
}

export interface DualHubReasoningReport {
  query: string;
  systemHubFocus: string;
  behaviorsHubFocus: string;
  leadAlgorithmId: RationalAlgorithmId;
  supportingAlgorithmIds: RationalAlgorithmId[];
  contextSnapshot: {
    anchors: string[];
    ablatedWords: string[];
    carriedTurnCount: number;
    resolvedPriorReferences: number;
    weakestIdentityRequirement: string;
    identityCoherence: number;
    grammarPassed: boolean;
    dagValidated: boolean;
    vibrationalActive: boolean;
    learnedEntriesCount: number;
    selfAnalysisCount: number;
  };
  algorithms: RationalAlgorithmExecution[];
  dualHubBridges: DualHubBridgeSpec[];
  coordinationSummary: string;
  accuracyEnhancementNote: string;
}

export interface EnactedDefinitionalHighlight {
  question: string;
  statement: string;
  primaryWord: string;
  compareWord: string | null;
  highlightedWords: string[];
  highlightedEdges: string[];
}

export type BehaviorCategory =
  | 'signature_metric'
  | 'aspect_tensor'
  | 'primitive_archetype'
  | 'reasoning_operator'
  | 'facilitation_gate'
  | 'relational_anchor';

export type BehaviorPolarity =
  | 'unifying'
  | 'bridging'
  | 'differentiating'
  | 'cyclic'
  | 'privative';

export interface BehaviorNodeMeta {
  word: string;
  category: BehaviorCategory;
  role: string;
  reasoningRule: string;
  signatureFocus: {
    aspects: AspectType[];
    primitives: RelationalPrimitiveId[];
    preferredOrder: number;
    polarity: BehaviorPolarity;
  };
  facilitatesSystemWords: string[];
  programmaticMethods?: string[];
}

export interface BehaviorWord extends LexiconWord {
  category: BehaviorCategory;
  role: string;
  reasoningRule: string;
  signatureFocus: {
    aspects: AspectType[];
    primitives: RelationalPrimitiveId[];
    preferredOrder: number;
    polarity: BehaviorPolarity;
  };
  facilitatesSystemWords: string[];
  programmaticMethods?: string[];
}

export interface StoredOperationSignature {
  id: string;
  name: string;
  behaviorWord: string;
  description: string;
  aspectProfile: Record<AspectType, number>;
  aspectCoupleProfile?: Array<{ from: AspectType; to: AspectType; weight: number }>;
  posProfile: Record<PartOfSpeech, number>;
  preferredOrder: number;
  targetPrimitives: RelationalPrimitiveId[];
  linkedRelationshipTypes?: string[];
  systemOperators: string[];
  definitionalAnchorExamples: string[];
}

export interface RelativeDefinitionalMatch {
  word: string;
  pos: PartOfSpeech;
  resonanceScore: number;
  matchedAspect: AspectType;
  matchedAspectPair: { from: AspectType; to: AspectType };
  matchedPrimitive: RelationalPrimitiveId;
  rationale: string;
}

export interface AspectPairSignature {
  fromAspect: AspectType;
  toAspect: AspectType;
  strength: number;
  relationalContext: string;
  governingBehavior: string;
  exemplarInterconnections: Array<{
    sourceWord: string;
    targetWord: string;
    sourcePos: PartOfSpeech;
    targetPos: PartOfSpeech;
    weight: number;
    isEmergent: boolean;
  }>;
}

export interface BehaviorFacilitationResult {
  activatedBehaviors: Array<{
    word: string;
    category: BehaviorCategory;
    activation: number;
    role: string;
  }>;
  storedSignaturesApplied: StoredOperationSignature[];
  relativeDefinitionalInsights: Array<{
    anchorWord: string;
    governingBehavior: string;
    role: string;
    insight: string;
    signatureAlignment: number;
  }>;
  aspectContext: {
    dominantPairs: AspectPairSignature[];
    contextSummary: string;
    aspectTensionRatio: number;
  };
  systemFacilitation: {
    boostedBehaviors: string[];
    aspectModulation: Record<AspectType, number>;
    facilitationNote: string;
  };
  identityAbilityGrant?: BehaviorsToIdentityAbilityGrant;
  identityControlReceived?: IdentityToBehaviorsControlPlan;
  higherLevelSummary: string;
}

export interface BehaviorProbeResult {
  targetLabel: string;
  focusedBehaviorWord: string;
  relativeMatches: RelativeDefinitionalMatch[];
  facilitation: BehaviorFacilitationResult;
  enabledIdentityRequirements: BehaviorIdentityAbility[];
  identityControlAlignment?: {
    controlModeLabel: string;
    controlGain: number;
    anchorVerdictLabel: string;
    anchorIdentityCoherence: number;
    directives: IdentityBehaviorControlDirective[];
    activeOnFocusedBehavior: IdentityBehaviorControlDirective | null;
    controlSummary: string;
  };
  highlightedBehaviorWords: string[];
  highlightedDefinitionalWords: string[];
  highlightedIdentityWords: string[];
  highlightedSystemWords: string[];
}

export type DampCategory =
  | 'acyclic_conduit'
  | 'identity_relativity'
  | 'modulation_gate'
  | 'context_continuance'
  | 'anaphoric_anchor'
  | 'structural_relator';

export interface DampWordMeta {
  word: string;
  category: DampCategory;
  role: string;
  modulationRule: string;
  acyclicRank: number;
  relativityToIdentity: string;
  linksToMeshes: NexusMeshId[];
  programmaticMethods?: string[];
}

export interface DampWord extends LexiconWord {
  category: DampCategory;
  role: string;
  modulationRule: string;
  acyclicRank: number;
  relativityToIdentity: string;
  linksToMeshes: NexusMeshId[];
  programmaticMethods?: string[];
}

export interface DampComponentNode {
  meshId: NexusMeshId;
  meshLabel: string;
  focusNode: string;
  acyclicOrder: number;
  identityRelativityScore: number;
  coherenceAlignment: number;
  boundaryDelta: number;
  groundingPull: number;
  efficacyGain: number;
  modulationDelta: number;
  dominantDampNode: string;
  relativitySummary: string;
}

export interface DampConnectiveEdge {
  fromMesh: NexusMeshId;
  toMesh: NexusMeshId;
  acyclicOrderFrom: number;
  acyclicOrderTo: number;
  fromNode: string;
  toNode: string;
  dampOperatorWord: string;
  identityRelativityWeight: number;
  modulationEffect: string;
  mechanism: string;
}

export interface DampConnectivePath {
  id: string;
  label: string;
  meshSequence: NexusMeshId[];
  nodes: string[];
  dampNodes: string[];
  totalWeight: number;
  identityAnchor: string;
  pathSummary: string;
}

export type DampReferenceType =
  | 'anaphora'
  | 'entity_continuity'
  | 'contrastive_shift'
  | 'causal_followup'
  | 'identity_persistence';

export interface DampPriorReference {
  priorTurnIndex: number;
  priorQuestion: string;
  referenceType: DampReferenceType;
  matchedCue: string;
  carriedAnchors: string[];
  carriedIdentityEntity: string;
  carriedStatementSnippet: string;
  continuityStrength: number;
  rationale: string;
}

export interface DampExchangeTurnRecord {
  turnIndex: number;
  question: string;
  anchors: string[];
  ablatedWords: string[];
  identityEntity: string;
  coherence: number;
  headline: string;
  statement: string;
  dampFocusWord: string;
}

export interface DampExchangeContext {
  turnIndex: number;
  priorQuestions: string[];
  carriedAnchors: string[];
  carriedAblatedWords: string[];
  carriedHubs: string[];
  carriedIdentityEntity: string;
  carriedIdentityCoherence: number;
  carriedVerdictLabel: string;
  carriedAspectBias: Record<AspectType, number>;
  carriedDampFocusWords: string[];
  carriedConclusions: string[];
  lastHeadline: string;
  lastStatement: string;
  cumulativeContinuityChain: string[];
  turnRecords: DampExchangeTurnRecord[];
}

export type DampRelevanceReason =
  | 'prior_reference'
  | 'thread_continuance'
  | 'coherence_shift'
  | 'boundary_modulation'
  | 'identity_relativity_bridge';

export type DampLeverageTarget = 'inference' | 'speech' | 'statement' | 'meaning';

export interface DampRelevanceAssessment {
  isRelevant: boolean;
  relevanceScore: number;
  reasons: DampRelevanceReason[];
  coherenceDeltaVsPrior: number;
  recommendedConnective: 'because' | 'whereas' | 'through' | 'as';
  dominantBridge: {
    fromMesh: NexusMeshId;
    toMesh: NexusMeshId;
    fromNode: string;
    toNode: string;
    dampOperator: string;
    weight: number;
  };
  appliedToOutputs: DampLeverageTarget[];
  leveragedDirective: string;
  reasonSummary: string;
}

export interface DampProfileResult {
  turnIndex: number;
  focusedDampWord: string;
  dagValidated: boolean;
  dagVerificationNote: string;
  relevance: DampRelevanceAssessment;
  componentRelativities: DampComponentNode[];
  connectivePaths: DampConnectivePath[];
  edges: DampConnectiveEdge[];
  activatedDampNodes: Array<{
    word: string;
    category: DampCategory;
    activation: number;
    role: string;
    acyclicRank: number;
  }>;
  contextContinuance: {
    continuityScore: number;
    carriedTurnCount: number;
    referencesResolved: DampPriorReference[];
    modulatedAspectWeights: Record<AspectType, number>;
    continuitySummary: string;
    cumulativeThread: string[];
  };
  highlightedDampWords: string[];
  nextExchangeContext: DampExchangeContext;
}

export interface DampProbeResult {
  probeInput: string;
  focusedDampWord: string;
  profile: DampProfileResult;
  enactment: SystemEnactmentResult;
  highlightedDampWords: string[];
  highlightedEdges: string[];
}

export interface ProceduralMethodBinding {
  methodName: string;
  moduleFile: string;
  meshId: NexusMeshId;
  nodeWord: string;
  secondaryNodes?: Array<{ meshId: NexusMeshId; word: string }>;
  category: string;
  summary: string;
  isExported: boolean;
}

export interface AwarenessSignalSample {
  tick: number;
  timestamp: number;
  phaseRad: number;
  inputPulse: number;
  transformedAmplitude: number;
  gainDelta: number;
  behNode: string;
  defNode: string;
  activeMethod: string;
  coherence: number;
  independenceRatio: number;
}

export interface AwarenessMeshRelativity {
  meshId: NexusMeshId;
  meshLabel: string;
  activeNode: string;
  relativityScore: number;
  activeMethod: string;
  couplingSummary: string;
}

export interface AwarenessAspectTransform {
  aspect: AspectType;
  inputValue: number;
  behavioralPull: number;
  definitionalPull: number;
  transformedValue: number;
  delta: number;
}

export type RealizationDimensionTag =
  | 'aspect'
  | 'primitive'
  | 'harmonic'
  | 'memory_depth'
  | 'cross_mesh';

export interface AwarenessMemoryTrace {
  id: string;
  tick: number;
  timestamp: number;
  defNode: string;
  behNode: string;
  identityNode: string;
  dominantAspect: AspectType;
  harmonics12: number[];
  aspectVector: Record<AspectType, number>;
  resonanceStrength: number;
  summary: string;
}

export interface FormedRealizationConnection {
  id: string;
  tick: number;
  timestamp: number;
  sourceMesh: NexusMeshId;
  sourceWord: string;
  targetMesh: NexusMeshId;
  targetWord: string;
  sourceAspect: AspectType;
  targetAspect: AspectType;
  primitiveId: RelationalPrimitiveId;
  dimensions: RealizationDimensionTag[];
  memoryTraceId: string;
  memoryOriginTick: number;
  resonanceScore: number;
  dimensionalSpanScore: number;
  realizationReason: string;
  selfDampRankFrom: number;
  selfDampRankTo: number;
  origin?: 'thinking' | 'reasoning';
  committedToLexicon?: boolean;
}

export interface SelfDampStratumNode {
  id: string;
  rank: number;
  label: string;
  focusConcept: string;
  coherence: number;
  boundaryIntegrity: number;
  groundingWeight: number;
  dimensionalConnectivity: number;
  modulationDelta: number;
  summary: string;
}

export interface SelfDampConnectiveEdge {
  id: string;
  fromId: string;
  toId: string;
  fromRank: number;
  toRank: number;
  dimensionLabel: string;
  weight: number;
  mechanism: string;
}

export interface SelfDampModel {
  tick: number;
  dagValidated: boolean;
  dagVerificationNote: string;
  selfAnchorCoherence: number;
  selfBoundaryMargin: number;
  multidimensionalRichness: number;
  dimensionalSpan: number;
  modulationGain: number;
  realizationThresholdBias: number;
  strata: SelfDampStratumNode[];
  edges: SelfDampConnectiveEdge[];
  dimensionCounts: Record<RealizationDimensionTag, number>;
  selfModelNarrative: string;
}

export interface LearnedKnowledgeEntry {
  id: string;
  tick: number;
  timestamp: number;
  sourceType: 'memory_realization' | 'chat_interaction';
  originTurnId?: string;
  questionOrTrigger: string;
  learnedSummary: string;
  coreConcepts: string[];
  recommendedBehaviorWord: string;
  behaviorImplication: string;
  dominantAspect: AspectType;
  primitiveId: RelationalPrimitiveId;
  aspectVector: Record<AspectType, number>;
  reinforcementCount: number;
  confidence: number;
}

export interface SelfAnalysisEntry {
  id: string;
  tick: number;
  evaluatedBehaviorWord: string;
  referencedLearnedId: string | null;
  coherenceDelta: number;
  boundaryDelta: number;
  alignmentWithLearned: number;
  behavioralAdjustment: 'amplify' | 'pivot' | 'stabilize' | 'prune';
  recommendedNextBehavior: string;
  finding: string;
}

export interface AccumulatedDisposition {
  knowledgeCount: number;
  selfAnalysisCount: number;
  accumulatedAspectBias: Record<AspectType, number>;
  behaviorWeights: Record<string, number>;
  preferredBehaviorOperators: Array<{ word: string; weight: number; reason: string }>;
  suppressedBehaviorOperators: string[];
  cumulativeSelfAnalysisScore: number;
  selfCorrectionDelta: number;
  epistemicPosture: string;
  dispositionNarrative: string;
  lastSelfAnalysisSummary: string;
}

export interface RealizedNodalEdgeSpec {
  id: string;
  meshId: NexusMeshId;
  sourceWord: string;
  targetWord: string;
  aspect: AspectType;
  targetAspect: AspectType;
  primitiveId: RelationalPrimitiveId;
  resonanceScore: number;
  connectionId: string;
  realizedTick: number;
  origin?: 'thinking' | 'reasoning';
  reason: string;
  insightHeadline?: string;
  insightDetail?: string;
}

export interface CrossMeshConnection {
  id: string;
  tick: number;
  timestamp: number;
  origin: 'thinking' | 'reasoning';
  sourceMesh: NexusMeshId;
  sourceWord: string;
  targetMesh: NexusMeshId;
  targetWord: string;
  sourceAspect: AspectType;
  targetAspect: AspectType;
  primitiveId: RelationalPrimitiveId;
  resonanceScore: number;
  relationMechanism: string;
  insightHeadline: string;
  insightDetail: string;
}

export interface ConnectionInsight {
  id: string;
  tick: number;
  timestamp: number;
  origin: 'thinking' | 'reasoning';
  scope: 'intra_mesh' | 'cross_mesh';
  sourceMesh: NexusMeshId;
  sourceWord: string;
  targetMesh: NexusMeshId;
  targetWord: string;
  aspect: AspectType;
  targetAspect: AspectType;
  primitiveId: RelationalPrimitiveId;
  resonanceScore: number;
  headline: string;
  meaningInsight: string;
  structuralImpact: string;
  behavioralShift: string;
}

export interface ContinuousAwarenessState {
  tick: number;
  phaseRad: number;
  activeElapsedMs: number;
  realTimeRateHz: number;
  cognitiveAccumMs: number;
  realizationAccumMs: number;
  cumulativeStats: {
    totalSignalCycles: number;
    totalMemoryTraces: number;
    totalRealizations: number;
    totalLearnedInsights: number;
    totalSelfAnalyses: number;
    totalNodalEdgesCreated?: number;
    totalCrossMeshLinks?: number;
    totalConnectionInsights?: number;
  };
  inputPulse: number;
  transformedAmplitude: number;
  signalGainDelta: number;
  inputAspectVector: Record<AspectType, number>;
  transformedAspectVector: Record<AspectType, number>;
  aspectTransforms: AwarenessAspectTransform[];
  autonomousBehWord: string;
  autonomousDefWord: string;
  autonomousSystemWord: string;
  autonomousIdentityWord: string;
  autonomousSpeechWord: string;
  autonomousDampWord: string;
  autonomousAudioWord: string;
  activeMethod: ProceduralMethodBinding;
  meshRelativities: AwarenessMeshRelativity[];
  internalHarmonics: number[];
  contextHarmonicsAlignment: number;
  coherenceIndex: number;
  independenceRatio: number;
  postureLabel: string;
  signalTransformSummary: string;
  history: AwarenessSignalSample[];
  memoryBank: AwarenessMemoryTrace[];
  recalledMemoryId: string | null;
  formedConnections: FormedRealizationConnection[];
  latestRealization: FormedRealizationConnection | null;
  selfDampModel: SelfDampModel;
  learnedKnowledgeBank: LearnedKnowledgeEntry[];
  latestLearned: LearnedKnowledgeEntry | null;
  disposition: AccumulatedDisposition;
  selfAnalysisLog: SelfAnalysisEntry[];
  latestSelfAnalysis: SelfAnalysisEntry | null;
  selfActualization?: SelfActualizationPlan;
}

export interface AwarenessEnactmentImpact {
  activeTick: number;
  totalFormedConnections: number;
  selfDampCoherence: number;
  selfDampModulationGain: number;
  dimensionalSpan: number;
  relevantConnections: Array<{
    id: string;
    label: string;
    primitiveId: RelationalPrimitiveId;
    resonanceScore: number;
    dimensionsCount: number;
  }>;
  traversedRealizedEdges: Array<{
    source: string;
    target: string;
    aspect: AspectType;
    connId: string;
  }>;
  latestLearnedUsed: {
    id: string;
    sourceType: 'memory_realization' | 'chat_interaction';
    summary: string;
    concepts: string[];
    recommendedBehavior: string;
  } | null;
  dispositionPosture: string;
  nextBehaviorChosen: string;
  selfAnalysisCount: number;
  selfAnalysisSummary: string;
  cognitiveEffectSummary: string;
  behavioralEffectSummary: string;
  answerEffectSummary: string;
}

export interface LiveAwarenessCognitionContext {
  tick: number;
  formedConnections: FormedRealizationConnection[];
  selfDampModel: SelfDampModel;
  transformedAspectVector: Record<AspectType, number>;
  coherenceIndex: number;
  independenceRatio: number;
  autonomousBehWord: string;
  autonomousDefWord: string;
  autonomousSystemWord: string;
  autonomousIdentityWord: string;
  autonomousSpeechWord: string;
  autonomousDampWord: string;
  autonomousAudioWord: string;
  learnedKnowledgeBank: LearnedKnowledgeEntry[];
  latestLearned: LearnedKnowledgeEntry | null;
  disposition: AccumulatedDisposition;
  selfAnalysisLog: SelfAnalysisEntry[];
  latestSelfAnalysis: SelfAnalysisEntry | null;
  selfActualization?: SelfActualizationPlan;
  postureLabel?: string;
  signalGainDelta?: number;
  lexicalAspectBias?: Record<AspectType, number>;
  expressiveShiftSummary?: string;
}

export type AudioCategory =
  | 'sound_ontology'
  | 'signal_structure'
  | 'temporal_continuum'
  | 'experiential_reception'
  | 'linear_projection'
  | 'relational_connector';

export type AudioLinearBehavior =
  | 'rising_ramp'
  | 'falling_ramp'
  | 'plateau_hold'
  | 'zero_crossing'
  | 'peak_vertex'
  | 'envelope_decay'
  | 'composite_trace';

export interface AudioWordMeta {
  word: string;
  category: AudioCategory;
  role: string;
  timePrinciple: string;
  experiencePrinciple: string;
  linearBehavior: AudioLinearBehavior;
  aspectFocus: AspectType;
  linksToMeshes: NexusMeshId[];
  programmaticMethods?: string[];
}

export interface AudioWord extends LexiconWord {
  category: AudioCategory;
  role: string;
  timePrinciple: string;
  experiencePrinciple: string;
  linearBehavior: AudioLinearBehavior;
  aspectFocus: AspectType;
  linksToMeshes: NexusMeshId[];
  programmaticMethods?: string[];
}

export interface LinearSignalPoint {
  index: number;
  t: number; // Normalized time [0, 1]
  amplitude: number; // Signed linear signal amplitude [-1, 1]
  experience: number; // Accumulated experiential intensity [0, 1]
  audioNode: string;
  definitionalAnchor: string | null;
  aspect: AspectType;
  label: string;
  isZeroCrossing?: boolean;
}

export interface LinearSignalSegment {
  index: number;
  tStart: number;
  tEnd: number;
  yStart: number;
  yEnd: number;
  slope: number; // dy / dt exact linear slope
  expStart: number;
  expEnd: number;
  direction: 'rise' | 'fall' | 'hold' | 'invert';
  crossesZero: boolean;
  audioNode: string;
  definitionalAnchor: string | null;
  aspect: AspectType;
  linearPrinciple: string;
}

export interface VibrationalCouplingAssessment {
  isVibrationallyConnected: boolean;
  vibrationalStrength: number; // [0, 1]
  matchedVibrationalTerms: string[];
  dominantOscillationMode: string;
  connectionDirective: string;
}

export interface SpectralHarmonicBin {
  harmonic: number; // 1 .. 16
  frequencyHz: number;
  cosineCoeff: number;
  sineCoeff: number;
  magnitude: number; // normalized [0, 1]
  phaseRad: number;
}

export interface RepresentationalSpectralAudio {
  fundamentalHz: number;
  spectralCentroidHz: number;
  durationSeconds: number;
  harmonicRichness: number; // [0, 1]
  inharmonicitySpread: number; // [0, 1]
  vibrationalDrive: number; // [0, 1]
  bins: SpectralHarmonicBin[];
  waveformSamples: number[];
  spectralSummary: string;
}

export interface AudioSignalOutput {
  focusedAudioWord: string;
  queryOrSubject: string;
  dominantLinearMode: string;
  aiUnderstandingStatement: string;
  timeExperienceNarrative: string;
  temporalSpanLabel: string;
  metrics: {
    timeCoupling: number;
    experienceCoupling: number;
    linearClarityIndex: number;
    meanSlopeMagnitude: number;
    polarityCrossings: number;
    experientialRetention: number;
    silenceRatio: number;
  };
  points: LinearSignalPoint[];
  segments: LinearSignalSegment[];
  activatedAudioNodes: Array<{
    word: string;
    category: AudioCategory;
    activation: number;
    linearBehavior: AudioLinearBehavior;
    role: string;
  }>;
  interconnectedAudioPaths: Array<{
    from: string;
    to: string;
    nodes: string[];
    weight: number;
  }>;
  highlightedAudioWords: string[];
  highlightedDefinitionalWords: string[];
  vibrationalConnection: VibrationalCouplingAssessment;
  spectralResponse: RepresentationalSpectralAudio;
}

export interface AudioProbeResult {
  probeInput: string;
  focusedAudioWord: string;
  compareAudioWord: string | null;
  signalOutput: AudioSignalOutput;
  compareSignalOutput: AudioSignalOutput | null;
  enactment: SystemEnactmentResult;
  highlightedAudioWords: string[];
  highlightedDefinitionalWords: string[];
  highlightedEdges: string[];
}

export type PredicateVerdict =
  | 'supported_direct'
  | 'supported_mediated'
  | 'unsupported_subject_capability'
  | 'unsupported_object_receptivity'
  | 'unsupported_polarity_conflict'
  | 'indeterminate';

export interface PredicateRoleAspectEntry {
  token: string;
  pos: PartOfSpeech;
  syntacticSlot: 'subject' | 'predicate' | 'mediator' | 'object' | 'constraint';
  aspect: AspectType;
  rationale: string;
}

export interface ContextualPredicateSignature {
  queryMode: 'verification' | 'mechanism' | 'nominalized_predicate' | 'declarative_svo';
  subject: {
    raw: string | null;
    word: string | null;
    pos: PartOfSpeech | null;
    aspectRole: AspectType;
    inferredFromPredicate: boolean;
    definitionSnippet: string;
  };
  predicate: {
    raw: string;
    word: string;
    pos: PartOfSpeech;
    aspectRole: AspectType;
    isGerundOrNominalized: boolean;
    canonicalAgentWords: string[];
    mediumWords: string[];
    targetPrototypeWords: string[];
    acceptsGeneralThing: boolean;
    posToPosCoupling: number;
    dominantAspectTransition: { from: AspectType; to: AspectType; weight: number };
  };
  object: {
    raw: string | null;
    word: string | null;
    pos: PartOfSpeech | null;
    aspectRole: AspectType;
    genusChainToTarget: string[];
    isConcretePhysical: boolean;
    definitionSnippet: string;
  };
  verdict: PredicateVerdict;
  polarity: 'affirmative' | 'negated' | 'explanatory';
  scores: {
    subjectCapability: number;
    mediationCoupling: number;
    objectReceptivity: number;
    overallSignatureMatch: number;
    reverseSubjectCapability: number;
  };
  mediators: Array<{
    word: string;
    role: 'organ' | 'medium' | 'state' | 'action_bridge';
    weight: number;
  }>;
  roleAspectMap: PredicateRoleAspectEntry[];
  predicatePosAspectSignature: string;
  plainEnglishVerdict: string;
  reverseCapabilityNote: string | null;
  polarityConflictDetail: string | null;
}

// ===================== RELATIONSHIPS MESH TYPES =====================

export type RelationshipCategory =
  | 'relationship_type'
  | 'aspect_channel'
  | 'pos_interface'
  | 'topology_role'
  | 'relational_posture'
  | 'relational_connector';

export type RelationshipDirectionality =
  | 'unidirectional'
  | 'bidirectional'
  | 'undirected'
  | 'recursive';

export interface RelationshipNodeMeta {
  word: string;
  category: RelationshipCategory;
  role: string;
  structuralRule: string;
  directionality: RelationshipDirectionality;
  transitive: boolean;
  connectedAspects: AspectType[];
  connectedPos: PartOfSpeech[];
  /** Behaviors directly modulated when this relationship is active */
  affectsBehaviors: string[];
  /** Behaviors that reinforce, weaken, invert, or form this relationship */
  affectedByBehaviors: string[];
  /** Primitive family represented by this node */
  primitives: RelationalPrimitiveId[];
  /** Cross-mesh anchors across System, Identity, Speech, DAMP, Audio */
  crossMeshLinks: Partial<Record<Exclude<NexusMeshId, 'relationships'>, string[]>>;
  programmaticMethods?: string[];
}

export interface RelationshipWord extends LexiconWord {
  category: RelationshipCategory;
  role: string;
  structuralRule: string;
  directionality: RelationshipDirectionality;
  transitive: boolean;
  connectedAspects: AspectType[];
  connectedPos: PartOfSpeech[];
  affectsBehaviors: string[];
  affectedByBehaviors: string[];
  primitives: RelationalPrimitiveId[];
  crossMeshLinks: Partial<Record<Exclude<NexusMeshId, 'relationships'>, string[]>>;
  programmaticMethods?: string[];
}

export type RelationshipEffectMode =
  | 'strengthens'
  | 'weakens'
  | 'inverts'
  | 'forms'
  | 'gates';

export interface RelationshipToBehaviorEffect {
  relationshipWord: string;
  behaviorWord: string;
  aspect: AspectType;
  delta: number;
  effectMode: 'amplifies' | 'inhibits' | 'steers' | 'gates';
  rationale: string;
}

export interface BehaviorToRelationshipEffect {
  behaviorWord: string;
  relationshipWord: string;
  aspect: AspectType;
  delta: number;
  effectMode: RelationshipEffectMode;
  rationale: string;
}

export interface RelationshipBehaviorCoupling {
  activeRelationships: Array<{
    word: string;
    category: RelationshipCategory;
    activation: number;
    equilibriumWeight: number;
    directionality: RelationshipDirectionality;
  }>;
  relationshipsAffectBehavior: RelationshipToBehaviorEffect[];
  behaviorAffectsRelationships: BehaviorToRelationshipEffect[];
  connectedAspectsSummary: Array<{
    aspect: AspectType;
    relationshipStrength: number;
    behaviorStrength: number;
    coupledRelationships: string[];
    coupledBehaviors: string[];
  }>;
  posInterfaceSummary: Array<{
    pos: PartOfSpeech;
    relationshipTypes: string[];
    behaviorOperators: string[];
    weight: number;
  }>;
  feedbackLoop: {
    iterations: number;
    stability: 'reinforcing' | 'homeostatic' | 'damping' | 'oscillatory';
    netShift: number;
    summary: string;
  };
  crossMeshBridges: CrossMeshBridge[];
}

export interface RelationshipProbeResult {
  probeInput: string;
  focusedRelationshipWord: string;
  meta: RelationshipNodeMeta;
  coupling: RelationshipBehaviorCoupling;
  highlightedRelationshipWords: string[];
  highlightedBehaviorWords: string[];
  highlightedAspectChannels: AspectType[];
  directNeighbors: Array<{ word: string; weight: number; aspect: AspectType }>;
  summary: string;
}


