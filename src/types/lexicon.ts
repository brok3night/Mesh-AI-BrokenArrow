export type PartOfSpeech = 'noun' | 'verb' | 'adjective' | 'relator';

export type AspectType =
  | 'genus'
  | 'actant'
  | 'instrument'
  | 'modifier'
  | 'causal'
  | 'relator';

export interface DefinitionAspect {
  target: string;
  aspect: AspectType;
  weight: number;
}

export interface LexiconWord {
  id: string;
  word: string;
  pos: PartOfSpeech;
  definition: string;
  /** Optional explicit aspect annotations; inferred automatically if omitted or edited */
  explicitAspects?: Record<string, AspectType>;
}

export interface DirectedAspectEdge {
  id: string;
  source: string;
  target: string;
  sourcePos: PartOfSpeech;
  targetPos: PartOfSpeech;
  aspect: AspectType;
  weight: number;
  normalizedWeight: number;
  isAiRealized?: boolean;
  realizationConnectionId?: string;
  realizedPrimitiveId?: RelationalPrimitiveId;
  realizedTick?: number;
  realizedOrigin?: 'thinking' | 'reasoning';
  realizedReason?: string;
  insightHeadline?: string;
  insightDetail?: string;
}

export interface ReliantEntry {
  word: string;
  pos: PartOfSpeech;
  totalWeight: number;
  fundamentalWeight: number; // k = 1 contribution
  exponentialWeight: number; // k >= 2 contribution
  dominantAspect: AspectType;
  shortestHops: number;
}

export interface AspectInterconnection {
  sourceWord: string;
  sourceAspect: AspectType;
  targetWord: string;
  targetAspect: AspectType;
  sourcePos: PartOfSpeech;
  targetPos: PartOfSpeech;
  fundamentalWeight: number;
  exponentialWeight: number;
}

export interface WordAspectChannelSummary {
  aspect: AspectType;
  fundamentalOut: number;
  exponentialOut: number;
  exponentialIn: number;
  topTargets: Array<{
    targetWord: string;
    targetAspect: AspectType;
    targetPos: PartOfSpeech;
    exponentialWeight: number;
    fundamentalWeight: number;
  }>;
}

export type RelationalPrimitiveId =
  | 'presence'
  | 'absence'
  | 'division'
  | 'union'
  | 'duality'
  | 'recursion'
  | 'causation'
  | 'dependence'
  | 'reciprocity'
  | 'hierarchy'
  | 'mediation'
  | 'equivalence';

export type DependencyDimensionKey =
  | 'direct'
  | 'exponential'
  | 'aspectTensor'
  | 'posTransduction'
  | 'cyclicReturn'
  | 'stationaryField';

export interface PrimitiveSubDimension {
  key: string;
  label: string;
  value: number; // normalized 0..1
  detail: string;
}

export interface PrimitiveWitness {
  word: string;
  pos: PartOfSpeech;
  role: string;
  weight: number;
}

export interface PrimitivePropertyProfile {
  id: RelationalPrimitiveId;
  /** Normalized 0..1 relative activation across the closed lexicon */
  score: number;
  /** Percentile rank 0..100 among all words in the closed set */
  percentile: number;
  /** Unnormalized mathematical magnitude */
  rawValue: number;
  /** Specific sub-dimensions of this primitive's relational properties */
  subDimensions: PrimitiveSubDimension[];
  /** Decomposition across the 6 relational dependency dimensions */
  dependencyDimensions: Record<DependencyDimensionKey, number>;
  /** Concrete words in the closed lexicon witnessing this primitive for the analyzed word */
  witnesses: PrimitiveWitness[];
}

export interface PrimitivePolarityAxis {
  id: string;
  label: string;
  leftLabel: string;
  rightLabel: string;
  leftPrimitive: RelationalPrimitiveId;
  rightPrimitive: RelationalPrimitiveId;
  /** Signed balance in [-1, +1]: negative leans left, positive leans right */
  balance: number;
  /** Co-activation tension in [0, 1] when both poles are simultaneously active */
  tension: number;
  synthesis: string;
}

export interface WordExpansionInsight {
  title: string;
  primitiveId: RelationalPrimitiveId;
  statement: string;
  evidence: string;
}

export interface WordPrimitiveExpansion {
  word: string;
  pos: PartOfSpeech;
  primitives: Record<RelationalPrimitiveId, PrimitivePropertyProfile>;
  /** Ordered from highest activation score to lowest */
  rankedPrimitives: RelationalPrimitiveId[];
  /** 6 bipolar relational tension axes */
  polarityAxes: PrimitivePolarityAxis[];
  /** Dominant computational dependency dimension across all active primitives */
  dominantDimension: DependencyDimensionKey;
  /** Normalized 6-dimension dependency profile */
  multiDimProfile: Record<DependencyDimensionKey, number>;
  /** Archetypal relational posture label (e.g., "Transductive Divider", "Cyclic Anchor") */
  relationalArchetype: string;
  /** Synthesized multi-dimensional understanding expansions grounded in primitive witnesses */
  expansionInsights: WordExpansionInsight[];
}

export interface PrimitiveFieldMetrics {
  /** 12x12 inter-primitive dependency correlation matrix across the entire closed lexicon [-1, 1] */
  dependencyMatrix: Record<RelationalPrimitiveId, Record<RelationalPrimitiveId, number>>;
  /** Global mean score per primitive across the lexicon */
  globalMeans: Record<RelationalPrimitiveId, number>;
  /** Top exemplar words maximizing each primitive across the closed set */
  topExemplars: Record<
    RelationalPrimitiveId,
    Array<{ word: string; pos: PartOfSpeech; score: number }>
  >;
}

export interface WordSignature {
  word: string;
  pos: PartOfSpeech;
  /** 1-hop outgoing distribution by target POS */
  fundamentalPosOut: Record<PartOfSpeech, number>;
  /** 1-hop incoming distribution by source POS */
  fundamentalPosIn: Record<PartOfSpeech, number>;
  /** 1-hop outgoing distribution by semantic aspect */
  fundamentalAspectOut: Record<AspectType, number>;
  /** Exponential outgoing distribution by target POS (from e^(alpha A)) */
  exponentialPosOut: Record<PartOfSpeech, number>;
  /** Exponential incoming reliance distribution by source POS */
  exponentialPosIn: Record<PartOfSpeech, number>;
  /** 16-channel POS-to-POS coupling intensity for this word's walks */
  posPairCoupling: Record<string, number>;
  /** 6x6 Aspect-to-Aspect exponential coupling from this word's aspects to all other words' aspects */
  aspectToAspectMatrix: Record<AspectType, Record<AspectType, number>>;
  /** Per-aspect exponential channel breakdown for this word */
  aspectChannels: WordAspectChannelSummary[];
  /** 12-harmonic normalized profile for Fundamental Signature */
  fundamentalHarmonics: number[];
  /** 12-harmonic normalized profile for Exponential Signature */
  exponentialHarmonics: number[];
  /** 12-harmonic fused Overall Relational Signature */
  overallHarmonics: number[];
  /** Eigenvector / PageRank-like stationary centrality in closed circle */
  stationaryCentrality: number;
  /** Total exponential out-flux & in-reliance */
  exponentialOutFlux: number;
  exponentialInReliance: number;
  /** Nearest-neighbor cosine distance at k=1 vs overall exponential */
  fundamentalSeparation: number;
  overallSeparation: number;
  nearestNeighborFundamental: string;
  nearestNeighborOverall: string;
  /** Unique deterministic signature identifier */
  signatureCode: string;
  /** Top words this word relies on (grounding primitives) */
  reliantPrimitives: ReliantEntry[];
  /** Top words that exponentially rely on this word */
  dependentWords: ReliantEntry[];
  /** Shortest directed cycle returning to this word */
  shortestCycle: string[];
  /** Computational relational primitive fundamentals & expanded multi-dimensional understanding */
  primitiveExpansion: WordPrimitiveExpansion;
}

export interface ExponentialConnection {
  source: string;
  target: string;
  sourcePos: PartOfSpeech;
  targetPos: PartOfSpeech;
  fundamentalWeight: number;
  exponentialWeight: number;
  orderWeights: number[]; // weight at k = 1, 2, 3, ...
  dominantAspect: AspectType;
}

export interface ClosureAudit {
  totalWords: number;
  totalTokens: number;
  resolvedTokens: number;
  unresolvedTokens: Array<{ word: string; token: string }>;
  closurePercent: number;
  stronglyConnectedPercent: number;
}

export interface GlobalSignatureMetrics {
  posCouplingMatrix: Record<PartOfSpeech, Record<PartOfSpeech, number>>;
  aspectCouplingMatrix: Record<AspectType, Record<AspectType, number>>;
  aspectDistribution: Record<AspectType, number>;
  spectralEnergyByOrder: Array<{ order: number; energy: number; entropy: number }>;
  overallHarmonics: number[];
  globalSignatureCode: string;
  meanCycleLength: number;
  spectralEntropy: number;
  disambiguationGainPercent: number;
  totalAspectInterconnections: number;
}

export interface RelationalMeshModel {
  words: LexiconWord[];
  wordMap: Record<string, LexiconWord>;
  edges: DirectedAspectEdge[];
  signatures: Record<string, WordSignature>;
  connections: ExponentialConnection[];
  /** Complete word-aspect to word-aspect exponential interconnections across the entire closed set */
  aspectInterconnections: AspectInterconnection[];
  /** N x N exponential matrix indexed by word order */
  exponentialMatrix: number[][];
  /** Per-order matrices A^k for k = 1..maxOrder */
  orderMatrices: number[][][];
  closure: ClosureAudit;
  global: GlobalSignatureMetrics;
  /** Field-wide computational relational primitive correlations & exemplars */
  primitiveField: PrimitiveFieldMetrics;
}

export interface PathTrace {
  nodes: string[];
  aspects: AspectType[];
  totalWeight: number;
}
