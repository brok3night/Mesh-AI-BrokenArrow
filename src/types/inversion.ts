import {
  AspectType,
  DependencyDimensionKey,
  PartOfSpeech,
  RelationalPrimitiveId,
} from './lexicon';

export type RelationalDimensionGroup =
  | 'behavioral'
  | 'pos'
  | 'primitive'
  | 'aspect'
  | 'dependency';

export interface VariableRelationalDimension {
  key: string;
  label: string;
  group: RelationalDimensionGroup;
  primaryValue: number; // baseline at gamma = 0
  invertedValue: number; // full inversion at gamma = 1
  currentValue: number; // interpolated at active gamma
  dualTargetKey: string;
  dualTargetLabel: string;
  delta: number; // currentValue - primaryValue
  basisCorrelation: number; // [-1, 1] alignment with aspect relational basis
}

export interface GradualInversionStage {
  stepIndex: number;
  gamma: number; // 0.0 .. 1.0
  label: string;
  totalConnectiveEnergy: number;
  exponentialExpansionRatio: number; // ||E_exp|| / ||B_1||
  basisRetentionCorrelation: number; // [0, 1] correlation to primary basis
  oppositionContrast: number; // [0, 1] divergence from primary signature
  topOpposingWord: string;
  topOpposingScore: number;
  orderEnergies: number[]; // k = 1 .. maxOrder
}

export interface BehavioralInversionBridge {
  primaryBehavior: string;
  opposingBehavior: string;
  primaryPolarity: string;
  opposingPolarity: string;
  correlationWeight: number;
  mechanism: string;
}

export interface PosInversionBridge {
  primaryPos: PartOfSpeech;
  opposingPos: PartOfSpeech;
  primaryShare: number;
  opposingShare: number;
  crossPosExponentialFlow: number;
  couplingRatio: number;
}

export interface PrimitiveInversionBridge {
  axisLabel: string;
  primaryPrimitive: RelationalPrimitiveId;
  opposingPrimitive: RelationalPrimitiveId;
  primaryScore: number;
  opposingScore: number;
  invertedTension: number;
  basisDependencyDim: DependencyDimensionKey;
}

export interface OpposingSignatureEntry {
  word: string;
  pos: PartOfSpeech;
  signatureCode: string;
  opposingScore: number; // composite opposing strength at gamma
  basisCorrelation: number; // relational basis correlation to (focusWord, focusAspect)
  dimensionalInversionFit: number; // cosine fit against inverted 28D vector
  behavioralCounterFit: number;
  posCounterFit: number;
  primitiveCounterFit: number;
  exponentialWalkStrength: number; // e^(alpha A_opp) row energy
  dominantOpposingAspect: AspectType;
  dominantOpposingPrimitive: RelationalPrimitiveId;
  orderContributions: number[]; // k = 1 .. maxOrder contributions
  opposingRationale: string;
}

export interface OpposingMatrixCell {
  rowWord: string;
  colWord: string;
  rowIndex: number;
  colIndex: number;
  fundamentalWeight: number; // B^1[i][j]
  exponentialWeight: number; // sum_{k=1..K} (alpha^k / k!) B^k[i][j]
  expansionGain: number; // exponentialWeight / max(1e-4, fundamentalWeight)
  crossDimensionLabel: string;
  sharedAspectBridge: AspectType;
  sharedPrimitive: RelationalPrimitiveId;
}

export interface GradualInversionResult {
  focusWord: string;
  focusPos: PartOfSpeech;
  focusSignatureCode: string;
  focusAspect: AspectType;
  counterAspect: AspectType;
  gamma: number; // active gradual inversion parameter [0, 1]
  maxOrder: number;
  alpha: number;
  /** Model-based starting point vectors */
  startingBasisSummary: {
    dominantBehavior: string;
    dominantPos: PartOfSpeech;
    dominantPrimitive: RelationalPrimitiveId;
    dominantDependencyDim: DependencyDimensionKey;
    summaryText: string;
  };
  /** Behavioral, POS, and Primitive inversion bridges anchored to focusAspect */
  behavioralBridges: BehavioralInversionBridge[];
  posBridges: PosInversionBridge[];
  primitiveBridges: PrimitiveInversionBridge[];
  /** All variable relational dimensions inspected & inverted at active gamma */
  variableDimensions: VariableRelationalDimension[];
  /** Continuous gradual sweep across gamma = 0 -> 1 showing exponential matrix expansion */
  gradualSweep: GradualInversionStage[];
  /** Ranked opposing signatures correlated to the primary relational basis */
  opposingSignatures: OpposingSignatureEntry[];
  /** Matrix axis node labels (focusWord + top opposing signatures) */
  matrixNodes: Array<{
    word: string;
    pos: PartOfSpeech;
    role: 'primary_basis' | 'opposing_pole' | 'synthetic_bridge';
    opposingScore: number;
    basisCorrelation: number;
  }>;
  /** M x M normalized exponential matrix values for fast grid rendering */
  exponentialMatrixGrid: number[][];
  fundamentalMatrixGrid: number[][];
  /** Highlighted cross-dimensional matrix cells */
  topMatrixCells: OpposingMatrixCell[];
  /** Per-order exponential growth across k = 1 .. K for the opposing connective matrix */
  orderExpansionSeries: Array<{
    order: number;
    fundamentalNorm: number;
    exponentialAccumulatedNorm: number;
    growthFactor: number;
  }>;
}
