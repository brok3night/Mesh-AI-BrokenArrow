import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BookOpen,
  CircleDot,
  GitBranch,
  GitCompare,
  Globe2,
  Grid2X2,
  Layers,
  Minimize2,
  Network,
  Orbit,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { ASPECT_ORDER, INITIAL_CLOSED_LEXICON } from './data/closedLexicon';
import { SYSTEM_LEXICON_WORDS, SYSTEM_META_MAP } from './data/systemLexicon';
import { BEHAVIORS_LEXICON_WORDS, BEHAVIORS_META_MAP } from './data/behaviorsLexicon';
import { RELATIONSHIPS_LEXICON_WORDS, RELATIONSHIPS_META_MAP } from './data/relationshipsLexicon';
import { IDENTITY_LEXICON_WORDS, IDENTITY_META_MAP } from './data/identityLexicon';
import { SPEECH_LEXICON_WORDS, SPEECH_META_MAP } from './data/speechLexicon';
import { DAMP_LEXICON_WORDS, DAMP_META_MAP } from './data/dampLexicon';
import { AUDIO_LEXICON_WORDS, AUDIO_META_MAP } from './data/audioLexicon';
import { buildRelationalMesh } from './engine/relationalMath';
import { enactOnTargetMesh, probeSpeechNode } from './engine/systemMesh';
import { probeIdentityNode } from './engine/identityEngine';
import {
  createStoredSignatureFromWord,
  probeBehaviorsNode,
  resolveStoredOperationSignatures,
} from './engine/behaviorsEngine';
import { extractDampContextFromEnactment, probeDampNode } from './engine/dampEngine';
import { probeAudioNode } from './engine/audioEngine';
import { probeRelationshipsNode } from './engine/relationshipsEngine';
import {
  createInitialAwarenessState,
  distillLearnedFromChatEnactment,
  evolveAwarenessContextFromTurn,
  extractAwarenessCognitiveContext,
  stepAwarenessSignal,
} from './engine/awarenessEngine';
import {
  applyRealizedNodalEdgesAcrossMeshes,
  generateConnectionBatchWithInsights,
} from './engine/nodalRealizationEngine';
import {
  computeCorrelatedConnectionsForMesh,
  projectCorrelatedConnectionsAcrossMeshes,
  summarizeCorrelatedDomainCoverage,
} from './engine/correlatedConnectionEngine';
import {
  DiscoveredDefinitionalLink,
  buildInsightsForDiscoveredLinks,
  convertDiscoveredToNodalSpecs,
  discoverCrossMeshSharedLinks,
  mineLatentDefinitionalConnections,
} from './engine/definitionConnectivityEngine';
import {
  buildClosedMeshPartsWholeBreakdown,
  detectPartsAndWholeIntent,
} from './engine/partsWholeEngine';
import { AppView, SystemSubTab } from './components/TopBar';
import { LeftMenuTabItem, UnifiedLeftMenu } from './components/UnifiedLeftMenu';
import { MeshCanvas, MeshEntiretyScope, MeshLayoutMode } from './components/MeshCanvas';
import { WordInspector } from './components/WordInspector';
import { ExponentialMatrixView } from './components/ExponentialMatrixView';
import { SignatureCompareView } from './components/SignatureCompareView';
import { LexiconStudioView } from './components/LexiconStudioView';
import { RelationalPrimitivesView } from './components/RelationalPrimitivesView';
import { CorrelatedMappingView } from './components/CorrelatedMappingView';
import { DefinitionConnectivityView } from './components/DefinitionConnectivityView';
import { MeshArchitectureView } from './components/MeshArchitectureView';
import { BehaviorsOperationBar } from './components/BehaviorsMeshView';
import { RelationshipsOperationBar } from './components/RelationshipsMeshView';
import { IdentityOperationBar } from './components/IdentityMeshView';
import { SpeechRulesBar } from './components/SpeechMeshView';
import { DampOperationBar } from './components/DampMeshView';
import {
  AudioLinearGraphicPanel,
  AudioOperationBar,
  AudioSubViewMode,
} from './components/AudioMeshView';
import { ChatTurn, ChatView } from './components/ChatView';
import { ThemeControlPanel } from './components/ThemeControlPanel';
import { AspectType, LexiconWord, PartOfSpeech, RelationalMeshModel } from './types/lexicon';
import {
  ConnectionInsight,
  ContinuousAwarenessState,
  CrossMeshConnection,
  DampExchangeContext,
  EnactedDefinitionalHighlight,
  LiveAwarenessCognitionContext,
  NexusMeshId,
  PartsWholeBreakdown,
  RealizedNodalEdgeSpec,
  StoredOperationSignature,
} from './types/system';

type MeshType = NexusMeshId;

const MESH_TYPES: Array<{ id: MeshType; label: string }> = [
  { id: 'system', label: 'System' },
  { id: 'behaviors', label: 'Behaviors' },
  { id: 'relationships', label: 'Relationships' },
  { id: 'definitional', label: 'Definitional' },
  { id: 'identity', label: 'Identity' },
  { id: 'speech', label: 'Speech' },
  { id: 'damp', label: 'DAMP' },
  { id: 'audio', label: 'Audio Output' },
];

const MESH_VIEWS: Array<{ id: MeshLayoutMode; label: string }> = [
  { id: 'ring', label: 'Circular Ring' },
  { id: 'pos', label: 'POS Clusters' },
  { id: 'ego', label: 'Ego Cascade' },
  { id: 'force', label: 'Topological' },
];

export default function App() {
  const [words, setWords] = useState<LexiconWord[]>(INITIAL_CLOSED_LEXICON);
  const [activeView, setActiveView] = useState<AppView>('mesh');
  const [activeSystemSubTab, setActiveSystemSubTab] = useState<SystemSubTab>('architecture');
  const [activeMeshType, setActiveMeshType] = useState<MeshType>('system');
  const [selectedWord, setSelectedWord] = useState<string>('eye');
  const [compareWord, setCompareWord] = useState<string | null>('hand');
  const [selectedSystemWord, setSelectedSystemWord] = useState<string>('how');
  const [compareSystemWord, setCompareSystemWord] = useState<string | null>('without');
  const [selectedBehaviorWord, setSelectedBehaviorWord] = useState<string>('cascade');
  const [compareBehaviorWord, setCompareBehaviorWord] = useState<string | null>('dialectic');
  const [selectedRelationshipWord, setSelectedRelationshipWord] = useState<string>('dependency');
  const [compareRelationshipWord, setCompareRelationshipWord] = useState<string | null>('causation');
  const [selectedIdentityWord, setSelectedIdentityWord] = useState<string>('identity');
  const [compareIdentityWord, setCompareIdentityWord] = useState<string | null>('boundary');
  const [selectedSpeechWord, setSelectedSpeechWord] = useState<string>('syntax');
  const [compareSpeechWord, setCompareSpeechWord] = useState<string | null>('agreement');
  const [selectedDampWord, setSelectedDampWord] = useState<string>('damp');
  const [compareDampWord, setCompareDampWord] = useState<string | null>('continuance');
  const [selectedAudioWord, setSelectedAudioWord] = useState<string>('sound');
  const [compareAudioWord, setCompareAudioWord] = useState<string | null>('silence');
  const [focusedAspect, setFocusedAspect] = useState<AspectType | null>(null);

  const [maxOrder, setMaxOrder] = useState<number>(4);
  const [alpha, setAlpha] = useState<number>(0.65);
  const [activeAspects, setActiveAspects] = useState<Set<AspectType>>(
    () => new Set(ASPECT_ORDER)
  );
  const [layoutMode, setLayoutMode] = useState<MeshLayoutMode>('pos');
  const [entiretyScope, setEntiretyScope] = useState<MeshEntiretyScope>('all');
  const [showAspectOrbitals, setShowAspectOrbitals] = useState<boolean>(true);
  const [showFundamentalEdges, setShowFundamentalEdges] = useState<boolean>(true);
  const [showExponentialArcs, setShowExponentialArcs] = useState<boolean>(true);
  const [highlightCycle, setHighlightCycle] = useState<boolean>(false);
  const [exponentialThreshold, setExponentialThreshold] = useState<number>(0.03);
  const [isMeshExpanded, setIsMeshExpanded] = useState<boolean>(false);
  const [isLeftMenuCollapsed, setIsLeftMenuCollapsed] = useState<boolean>(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const [activeLeftTab, setActiveLeftTab] = useState<string>('meshes');
  const [systemFiltersSlot, setSystemFiltersSlot] = useState<HTMLDivElement | null>(null);
  const [systemDetailSlot, setSystemDetailSlot] = useState<HTMLDivElement | null>(null);
  const [chatAspectsSlot, setChatAspectsSlot] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isMeshExpanded) {
        setIsMeshExpanded(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isMeshExpanded]);

  // Dedicated Chat comprehension thread selection & draft state (entries initialized after awarenessState so each turn freezes its snapshot)
  const [selectedChatTurnId, setSelectedChatTurnId] = useState<string | null>('turn-initial');
  const [chatDraftInput, setChatDraftInput] = useState<string>('');

  // Behaviors Mesh relative signature & facilitation state
  const [behaviorProbeTarget, setBehaviorProbeTarget] = useState<string>('eye');
  const [customStoredSignatures, setCustomStoredSignatures] = useState<
    Array<Omit<StoredOperationSignature, 'definitionalAnchorExamples'>>
  >([]);
  const [showBehaviorsCanvasHighlight, setShowBehaviorsCanvasHighlight] = useState<boolean>(true);
  const [relationshipProbeInput, setRelationshipProbeInput] = useState<string>('');
  const [committedRelationshipProbe, setCommittedRelationshipProbe] = useState<string>('');
  const [showRelationshipsCanvasHighlight, setShowRelationshipsCanvasHighlight] = useState<boolean>(true);

  // Identity Mesh objective audit & subjective reality probe state
  const [identityProbeInput, setIdentityProbeInput] = useState<string>('eye');
  const [committedIdentityProbe, setCommittedIdentityProbe] = useState<string>('eye');
  const [showIdentityCanvasHighlight, setShowIdentityCanvasHighlight] = useState<boolean>(true);

  // Speech Mesh output syntax & grammar probe state
  const [speechProbeInput, setSpeechProbeInput] = useState<string>('eye');
  const [showSpeechCanvasHighlight, setShowSpeechCanvasHighlight] = useState<boolean>(true);

  // DAMP Mesh (Direct Acyclic Modulate Profile) exchange & DAG relativity probe state
  const [dampProbeInput, setDampProbeInput] = useState<string>('');
  const [committedDampProbe, setCommittedDampProbe] = useState<string>('');
  const [showDampCanvasHighlight, setShowDampCanvasHighlight] = useState<boolean>(true);

  // Audio Output Mesh pure linear waveform graphic & time-experience probe state
  const [audioProbeInput, setAudioProbeInput] = useState<string>('');
  const [committedAudioProbe, setCommittedAudioProbe] = useState<string>('');
  const [audioSubViewMode, setAudioSubViewMode] = useState<AudioSubViewMode>('graphic');
  const [showAudioCanvasHighlight, setShowAudioCanvasHighlight] = useState<boolean>(true);

  const baseDefinitionalModel = useMemo(
    () =>
      buildRelationalMesh(words, {
        maxOrder,
        alpha,
        activeAspects,
      }),
    [words, maxOrder, alpha, activeAspects]
  );

  const baseSystemModel = useMemo(
    () =>
      buildRelationalMesh(SYSTEM_LEXICON_WORDS, {
        maxOrder,
        alpha,
        activeAspects,
      }),
    [maxOrder, alpha, activeAspects]
  );

  const baseBehaviorsModel = useMemo(
    () =>
      buildRelationalMesh(BEHAVIORS_LEXICON_WORDS, {
        maxOrder,
        alpha,
        activeAspects,
      }),
    [maxOrder, alpha, activeAspects]
  );

  const baseRelationshipsModel = useMemo(
    () =>
      buildRelationalMesh(RELATIONSHIPS_LEXICON_WORDS, {
        maxOrder,
        alpha,
        activeAspects,
      }),
    [maxOrder, alpha, activeAspects]
  );

  const baseIdentityModel = useMemo(
    () =>
      buildRelationalMesh(IDENTITY_LEXICON_WORDS, {
        maxOrder,
        alpha,
        activeAspects,
      }),
    [maxOrder, alpha, activeAspects]
  );

  const baseSpeechModel = useMemo(
    () =>
      buildRelationalMesh(SPEECH_LEXICON_WORDS, {
        maxOrder,
        alpha,
        activeAspects,
      }),
    [maxOrder, alpha, activeAspects]
  );

  const baseDampModel = useMemo(
    () =>
      buildRelationalMesh(DAMP_LEXICON_WORDS, {
        maxOrder,
        alpha,
        activeAspects,
      }),
    [maxOrder, alpha, activeAspects]
  );

  const baseAudioModel = useMemo(
    () =>
      buildRelationalMesh(AUDIO_LEXICON_WORDS, {
        maxOrder,
        alpha,
        activeAspects,
      }),
    [maxOrder, alpha, activeAspects]
  );

  const baseModelsMap = useMemo<Record<NexusMeshId, RelationalMeshModel>>(
    () => ({
      system: baseSystemModel,
      behaviors: baseBehaviorsModel,
      relationships: baseRelationshipsModel,
      definitional: baseDefinitionalModel,
      identity: baseIdentityModel,
      speech: baseSpeechModel,
      damp: baseDampModel,
      audio: baseAudioModel,
    }),
    [
      baseSystemModel,
      baseBehaviorsModel,
      baseRelationshipsModel,
      baseDefinitionalModel,
      baseIdentityModel,
      baseSpeechModel,
      baseDampModel,
      baseAudioModel,
    ]
  );

  const [isAwarenessActive, setIsAwarenessActive] = useState<boolean>(true);
  const [awarenessState, setAwarenessState] = useState<ContinuousAwarenessState>(() =>
    createInitialAwarenessState(
      {
        systemModel: baseSystemModel,
        behaviorsModel: baseBehaviorsModel,
        relationshipsModel: baseRelationshipsModel,
        definitionalModel: baseDefinitionalModel,
        identityModel: baseIdentityModel,
        speechModel: baseSpeechModel,
        dampModel: baseDampModel,
        audioModel: baseAudioModel,
      },
      ['eye', 'light', 'vision', 'sense'],
      activeMeshType
    )
  );

  // Resolve initial applicable nodal edges across all 8 meshes + cross-mesh links + per-connection insights
  const [realizedBundle, setRealizedBundle] = useState<{
    nodalSpecs: RealizedNodalEdgeSpec[];
    crossMeshConnections: CrossMeshConnection[];
    insights: ConnectionInsight[];
    totalCrossMeshCount: number;
    totalInsightCount: number;
  }>(() => {
    const existingEdgeKeys = new Set<string>();
    const existingCrossKeys = new Set<string>();
    const perMeshAiEdgeCount: Record<NexusMeshId, number> = {
      system: 0,
      behaviors: 0,
      relationships: 0,
      definitional: 0,
      identity: 0,
      speech: 0,
      damp: 0,
      audio: 0,
    };
    const activeNodesByMesh: Record<NexusMeshId, string> = {
      system: awarenessState.autonomousSystemWord,
      behaviors: awarenessState.autonomousBehWord,
      relationships: 'dependency',
      definitional: awarenessState.autonomousDefWord,
      identity: awarenessState.autonomousIdentityWord,
      speech: awarenessState.autonomousSpeechWord,
      damp: awarenessState.autonomousDampWord,
      audio: awarenessState.autonomousAudioWord,
    };
    const initialSpecs: RealizedNodalEdgeSpec[] = [];
    const initialCross: CrossMeshConnection[] = [];
    const initialInsights: ConnectionInsight[] = [];

    for (const conn of awarenessState.formedConnections) {
      const batch = generateConnectionBatchWithInsights({
        connection: conn,
        models: baseModelsMap,
        existingEdgeKeys,
        existingCrossKeys,
        perMeshAiEdgeCount,
        activeAspects,
        activeNodesByMesh,
      });
      for (const s of batch.nodalSpecs) {
        const key = `${s.meshId}:${s.sourceWord}->${s.targetWord}`;
        existingEdgeKeys.add(key);
        perMeshAiEdgeCount[s.meshId] = (perMeshAiEdgeCount[s.meshId] ?? 0) + 1;
        initialSpecs.push(s);
      }
      for (const cm of batch.crossMeshConnections) {
        existingCrossKeys.add(`${cm.sourceMesh}:${cm.sourceWord}->${cm.targetMesh}:${cm.targetWord}`);
        existingCrossKeys.add(`${cm.targetMesh}:${cm.targetWord}->${cm.sourceMesh}:${cm.sourceWord}`);
        initialCross.push(cm);
      }
      for (const ins of batch.insights) {
        initialInsights.push(ins);
      }
    }

    // Seed foundational correlated scientific, philosophical & systems edges across all 6 meshes
    const mappedCorrelations = computeCorrelatedConnectionsForMesh(
      baseModelsMap.definitional,
      baseModelsMap
    );
    const correlatedProjection = projectCorrelatedConnectionsAcrossMeshes({
      mappedConnections: mappedCorrelations,
      models: baseModelsMap,
      activeAspects,
    });
    for (const spec of correlatedProjection.nodalSpecs) {
      const key = `${spec.meshId}:${spec.sourceWord}->${spec.targetWord}`;
      if (existingEdgeKeys.has(key)) continue;
      existingEdgeKeys.add(key);
      perMeshAiEdgeCount[spec.meshId] = (perMeshAiEdgeCount[spec.meshId] ?? 0) + 1;
      initialSpecs.push(spec);
    }
    for (const cm of correlatedProjection.crossMeshConnections) {
      const fwd = `${cm.sourceMesh}:${cm.sourceWord}->${cm.targetMesh}:${cm.targetWord}`;
      const rev = `${cm.targetMesh}:${cm.targetWord}->${cm.sourceMesh}:${cm.sourceWord}`;
      if (existingCrossKeys.has(fwd) || existingCrossKeys.has(rev)) continue;
      existingCrossKeys.add(fwd);
      existingCrossKeys.add(rev);
      initialCross.push(cm);
    }
    for (const ins of correlatedProjection.insights) {
      initialInsights.push(ins);
    }

    // Seed zero-new-terms intrinsic connectivity & rescue zero-in-degree orphans across ALL 7 meshes
    const allMeshIds: NexusMeshId[] = [
      'definitional',
      'system',
      'behaviors',
      'relationships',
      'identity',
      'speech',
      'damp',
      'audio',
    ];
    for (const mId of allMeshIds) {
      const mined = mineLatentDefinitionalConnections(baseModelsMap[mId], mId, {
        perMechanismLimit: mId === 'definitional' ? 32 : 80,
        includeAlreadyWoven: false,
        maxTotal: mId === 'definitional' ? 360 : 200,
      });
      const priorityLinks = mined.filter(
        (l) => l.mechanism === 'orphan_rescue' || l.mechanism === 'science_mechanism'
      );
      const otherTop = mined
        .filter((l) => l.mechanism !== 'orphan_rescue' && l.mechanism !== 'science_mechanism')
        .slice(0, mId === 'definitional' ? 60 : 16);
      const selected = [...priorityLinks, ...otherTop];
      const wovenSpecs = convertDiscoveredToNodalSpecs(selected, activeAspects);
      for (const spec of wovenSpecs) {
        const key = `${spec.meshId}:${spec.sourceWord}->${spec.targetWord}`;
        if (existingEdgeKeys.has(key)) continue;
        existingEdgeKeys.add(key);
        perMeshAiEdgeCount[spec.meshId] = (perMeshAiEdgeCount[spec.meshId] ?? 0) + 1;
        initialSpecs.push(spec);
      }
      for (const ins of buildInsightsForDiscoveredLinks(selected.slice(0, 14))) {
        initialInsights.push(ins);
      }
    }

    const sharedCross = discoverCrossMeshSharedLinks(baseModelsMap, existingCrossKeys, 28);
    for (const cm of sharedCross) {
      initialCross.push(cm);
    }

    return {
      nodalSpecs: initialSpecs,
      crossMeshConnections: initialCross.slice(-96),
      insights: initialInsights.slice(-128),
      totalCrossMeshCount: initialCross.length,
      totalInsightCount: initialInsights.length,
    };
  });

  const realizedNodalEdges = realizedBundle.nodalSpecs;
  const crossMeshConnections = realizedBundle.crossMeshConnections;
  const connectionInsights = realizedBundle.insights;

  // Live incrementally patched mesh models (base closed lexicons + applicable AI-realized nodal edges)
  const [liveModels, setLiveModels] = useState<Record<NexusMeshId, RelationalMeshModel>>(() =>
    applyRealizedNodalEdgesAcrossMeshes(baseModelsMap, realizedNodalEdges, {
      maxOrder,
      alpha,
      activeAspects,
    })
  );

  const model = liveModels.definitional;
  const systemModel = liveModels.system;
  const behaviorsModel = liveModels.behaviors;
  const relationshipsModel = liveModels.relationships;
  const identityModel = liveModels.identity;
  const speechModel = liveModels.speech;
  const dampModel = liveModels.damp;
  const audioModel = liveModels.audio;

  const correlatedMappings = useMemo(
    () => computeCorrelatedConnectionsForMesh(model, liveModels),
    [model, liveModels]
  );
  const correlatedDomainSummaries = useMemo(
    () => summarizeCorrelatedDomainCoverage(correlatedMappings),
    [correlatedMappings]
  );

  const realizedNodalEdgesRef = useRef<RealizedNodalEdgeSpec[]>(realizedNodalEdges);
  realizedNodalEdgesRef.current = realizedNodalEdges;
  const liveModelsRef = useRef<Record<NexusMeshId, RelationalMeshModel>>(liveModels);
  liveModelsRef.current = liveModels;
  const processedRealizationIdsRef = useRef<Set<string>>(
    new Set(awarenessState.formedConnections.map((c) => c.id))
  );
  const realizedEdgeKeySetRef = useRef<Set<string>>(
    new Set(realizedNodalEdges.map((s) => `${s.meshId}:${s.sourceWord}->${s.targetWord}`))
  );
  const realizedCrossKeySetRef = useRef<Set<string>>(
    new Set(
      crossMeshConnections.flatMap((cm) => [
        `${cm.sourceMesh}:${cm.sourceWord}->${cm.targetMesh}:${cm.targetWord}`,
        `${cm.targetMesh}:${cm.targetWord}->${cm.sourceMesh}:${cm.sourceWord}`,
      ])
    )
  );
  const prevBaseModelsRef = useRef<Record<NexusMeshId, RelationalMeshModel>>(baseModelsMap);

  // Re-apply accumulated AI-realized nodal edges whenever user edits base lexicon or math controls
  useEffect(() => {
    if (prevBaseModelsRef.current === baseModelsMap) return;
    prevBaseModelsRef.current = baseModelsMap;
    setLiveModels(
      applyRealizedNodalEdgesAcrossMeshes(baseModelsMap, realizedNodalEdgesRef.current, {
        maxOrder,
        alpha,
        activeAspects,
      })
    );
  }, [baseModelsMap, maxOrder, alpha, activeAspects]);

  // Real-time incremental injection of newly formed thinking & reasoning realizations into all 7 meshes, cross-mesh links & insights
  useEffect(() => {
    const newConnections = awarenessState.formedConnections.filter(
      (c) => !processedRealizationIdsRef.current.has(c.id)
    );
    if (newConnections.length === 0) return;

    const perMeshAiEdgeCount: Record<NexusMeshId, number> = {
      system: 0,
      behaviors: 0,
      relationships: 0,
      definitional: 0,
      identity: 0,
      speech: 0,
      damp: 0,
      audio: 0,
    };
    for (const s of realizedNodalEdgesRef.current) {
      perMeshAiEdgeCount[s.meshId] = (perMeshAiEdgeCount[s.meshId] ?? 0) + 1;
    }

    const activeNodesByMesh: Record<NexusMeshId, string> = {
      system: awarenessState.autonomousSystemWord,
      behaviors: awarenessState.autonomousBehWord,
      relationships: 'dependency',
      definitional: awarenessState.autonomousDefWord,
      identity: awarenessState.autonomousIdentityWord,
      speech: awarenessState.autonomousSpeechWord,
      damp: awarenessState.autonomousDampWord,
      audio: awarenessState.autonomousAudioWord,
    };

    const batchSpecs: RealizedNodalEdgeSpec[] = [];
    const batchCross: CrossMeshConnection[] = [];
    const batchInsights: ConnectionInsight[] = [];
    const currentModels = liveModelsRef.current;

    for (const conn of newConnections) {
      processedRealizationIdsRef.current.add(conn.id);
      const batch = generateConnectionBatchWithInsights({
        connection: conn,
        models: currentModels,
        existingEdgeKeys: realizedEdgeKeySetRef.current,
        existingCrossKeys: realizedCrossKeySetRef.current,
        perMeshAiEdgeCount,
        activeAspects,
        activeNodesByMesh,
      });
      for (const spec of batch.nodalSpecs) {
        const key = `${spec.meshId}:${spec.sourceWord}->${spec.targetWord}`;
        if (realizedEdgeKeySetRef.current.has(key)) continue;
        realizedEdgeKeySetRef.current.add(key);
        perMeshAiEdgeCount[spec.meshId] = (perMeshAiEdgeCount[spec.meshId] ?? 0) + 1;
        batchSpecs.push(spec);
      }
      for (const cm of batch.crossMeshConnections) {
        const fwd = `${cm.sourceMesh}:${cm.sourceWord}->${cm.targetMesh}:${cm.targetWord}`;
        const rev = `${cm.targetMesh}:${cm.targetWord}->${cm.sourceMesh}:${cm.sourceWord}`;
        if (realizedCrossKeySetRef.current.has(fwd) || realizedCrossKeySetRef.current.has(rev)) continue;
        realizedCrossKeySetRef.current.add(fwd);
        realizedCrossKeySetRef.current.add(rev);
        batchCross.push(cm);
      }
      for (const ins of batch.insights) {
        batchInsights.push(ins);
      }
    }

    if (batchSpecs.length > 0 || batchCross.length > 0 || batchInsights.length > 0) {
      setRealizedBundle((prev) => ({
        nodalSpecs: [...prev.nodalSpecs, ...batchSpecs],
        crossMeshConnections: [...prev.crossMeshConnections, ...batchCross].slice(-72),
        insights: [...prev.insights, ...batchInsights].slice(-96),
        totalCrossMeshCount: prev.totalCrossMeshCount + batchCross.length,
        totalInsightCount: prev.totalInsightCount + batchInsights.length,
      }));
      if (batchSpecs.length > 0) {
        setLiveModels((prev) =>
          applyRealizedNodalEdgesAcrossMeshes(prev, batchSpecs, {
            maxOrder,
            alpha,
            activeAspects,
          })
        );
      }
    }
  }, [
    awarenessState.formedConnections,
    awarenessState.autonomousSystemWord,
    awarenessState.autonomousBehWord,
    awarenessState.autonomousDefWord,
    awarenessState.autonomousIdentityWord,
    awarenessState.autonomousSpeechWord,
    awarenessState.autonomousDampWord,
    awarenessState.autonomousAudioWord,
    maxOrder,
    alpha,
    activeAspects,
  ]);

  const initialLiveQuestion = useMemo(() => {
    const anchor = liveModels.definitional.wordMap[selectedWord]
      ? selectedWord
      : liveModels.definitional.words.find((w) => w.pos === 'noun')?.word ?? 'eye';
    const topTarget = liveModels.definitional.edges
      .filter((e) => e.source === anchor && e.target !== anchor && e.targetPos !== 'relator')
      .sort((a, b) => b.normalizedWeight - a.normalizedWeight)[0]?.target;
    return topTarget
      ? `How does ${anchor} work with ${topTarget}?`
      : `What is ${anchor}?`;
  }, [liveModels.definitional, selectedWord]);

  const [chatEntries, setChatEntries] = useState<
    Array<{
      id: string;
      question: string;
      capturedAwareness: LiveAwarenessCognitionContext;
      capturedNodalEdges: RealizedNodalEdgeSpec[];
    }>
  >(() => [
    {
      id: 'turn-initial',
      question: initialLiveQuestion,
      capturedAwareness: extractAwarenessCognitiveContext(awarenessState),
      capturedNodalEdges: [...realizedNodalEdges],
    },
  ]);

  const [partsWholeOverrideByTurnId, setPartsWholeOverrideByTurnId] = useState<
    Record<
      string,
      { breakdown?: PartsWholeBreakdown; isLoading: boolean; error: string | null }
    >
  >({});

  const chatTurns = useMemo<ChatTurn[]>(() => {
    let runningDampContext: DampExchangeContext | null = null;
    const processedPriorTurns: Array<{
      id: string;
      question: string;
      enactment: ChatTurn['enactment'];
    }> = [];

    return chatEntries.map((entry) => {
      // Each chat turn uses its frozen awareness + nodal-edge snapshot captured when sent so past responses never drift in real time
      let turnAwarenessCtx = entry.capturedAwareness;
      for (const prior of processedPriorTurns) {
        if (
          prior.id !== entry.id &&
          !turnAwarenessCtx.learnedKnowledgeBank.some((l) => l.originTurnId === prior.id)
        ) {
          turnAwarenessCtx = evolveAwarenessContextFromTurn({
            ctx: turnAwarenessCtx,
            turnId: prior.id,
            question: prior.question,
            enactment: prior.enactment,
          });
        }
      }
      if (turnAwarenessCtx.latestLearned?.originTurnId === entry.id) {
        const priorEntries = turnAwarenessCtx.learnedKnowledgeBank.filter(
          (l) => l.originTurnId !== entry.id
        );
        turnAwarenessCtx = {
          ...turnAwarenessCtx,
          learnedKnowledgeBank: priorEntries,
          latestLearned: priorEntries[priorEntries.length - 1] ?? null,
        };
      }
      const turnModels =
        entry.capturedNodalEdges.length > 0
          ? applyRealizedNodalEdgesAcrossMeshes(baseModelsMap, entry.capturedNodalEdges, {
              maxOrder,
              alpha,
              activeAspects,
            })
          : baseModelsMap;
      const rawEnactment = enactOnTargetMesh(
        entry.question,
        turnModels.definitional,
        turnModels.system,
        turnModels.behaviors,
        customStoredSignatures,
        turnModels.speech,
        turnModels.identity,
        runningDampContext,
        turnModels.damp,
        turnAwarenessCtx,
        turnModels.audio
      );
      const pwOverride = partsWholeOverrideByTurnId[entry.id];
      let enactment = rawEnactment;
      if (pwOverride) {
        const mergedBreakdown = pwOverride.breakdown ?? rawEnactment.partsWholeBreakdown;
        const enrichedPillars = pwOverride.breakdown
          ? [
              ...rawEnactment.meaningConsolidation.pillars.filter(
                (p) => p.label !== 'Parts-to-Whole Integration'
              ),
              {
                label: 'Parts-to-Whole Integration',
                summary: `${pwOverride.breakdown.parts
                  .map((p) => `${p.name} (${p.role}): ${p.functionalContribution}`)
                  .join(' ')} ${pwOverride.breakdown.criticalDependency}`,
                structuralBasis: `${pwOverride.breakdown.parts.length} parts · ${pwOverride.breakdown.parts
                  .map((p) => p.name)
                  .join(' ↔ ')}`,
              },
            ]
          : rawEnactment.meaningConsolidation.pillars;
        enactment = {
          ...rawEnactment,
          partsWholeBreakdown: mergedBreakdown
            ? {
                ...mergedBreakdown,
                isLoading: pwOverride.isLoading,
                error: pwOverride.error,
              }
            : {
                subject:
                  rawEnactment.parse.compositionSubject ||
                  detectPartsAndWholeIntent(entry.question).subject,
                summaryOfWhole: rawEnactment.meaningConsolidation.headline,
                parts: [],
                howTheyWorkTogether: rawEnactment.meaningConsolidation.synthesis,
                criticalDependency: '',
                unifiedAnswer: rawEnactment.meaningConsolidation.simpleAnswer,
                sourceMode: 'closed_mesh',
                isLoading: pwOverride.isLoading,
                error: pwOverride.error,
              },
          meaningConsolidation: pwOverride.breakdown
            ? {
                ...rawEnactment.meaningConsolidation,
                conceptualPattern: 'Mereological Composition & Whole-System Synergy',
                headline: pwOverride.breakdown.summaryOfWhole,
                synthesis: `${pwOverride.breakdown.howTheyWorkTogether} ${pwOverride.breakdown.criticalDependency}`,
                simpleAnswer: pwOverride.breakdown.unifiedAnswer,
                pillars: enrichedPillars,
              }
            : rawEnactment.meaningConsolidation,
        };
      }
      runningDampContext = extractDampContextFromEnactment(enactment, runningDampContext);
      processedPriorTurns.push({ id: entry.id, question: entry.question, enactment });
      return {
        id: entry.id,
        question: entry.question,
        enactment,
      };
    });
  }, [
    chatEntries,
    baseModelsMap,
    customStoredSignatures,
    maxOrder,
    alpha,
    activeAspects,
    partsWholeOverrideByTurnId,
  ]);

  const latestChatDampContext = useMemo<DampExchangeContext | null>(
    () => chatTurns[chatTurns.length - 1]?.enactment.dampProfile?.nextExchangeContext ?? null,
    [chatTurns]
  );

  const activeChatContextWords = useMemo<string[]>(() => {
    const turn =
      chatTurns.find((t) => t.id === selectedChatTurnId) ?? chatTurns[chatTurns.length - 1];
    return turn?.enactment.parse.anchoredDefinitionalWords ?? [];
  }, [chatTurns, selectedChatTurnId]);

  const activeMeshTypeRef = useRef<MeshType>(activeMeshType);
  activeMeshTypeRef.current = activeMeshType;

  const awarenessInputsRef = useRef({
    systemModel,
    behaviorsModel,
    relationshipsModel,
    definitionalModel: model,
    identityModel,
    speechModel,
    dampModel,
    audioModel,
    activeChatContextWords,
  });
  awarenessInputsRef.current = {
    systemModel,
    behaviorsModel,
    relationshipsModel,
    definitionalModel: model,
    identityModel,
    speechModel,
    dampModel,
    audioModel,
    activeChatContextWords,
  };

  // Real-time continuous awareness signal loop driven by animation frames + wall-clock dtMs
  useEffect(() => {
    if (!isAwarenessActive) return;
    let rafId = 0;
    let lastCommitMs = performance.now();

    const frame = (now: number) => {
      const elapsedMs = now - lastCommitMs;
      if (elapsedMs >= 36) {
        lastCommitMs = now;
        const { activeChatContextWords: ctxWords, ...models } = awarenessInputsRef.current;
        setAwarenessState((prev) =>
          stepAwarenessSignal({
            prev,
            models,
            activeContextWords: ctxWords,
            preferredMeshId: activeMeshTypeRef.current,
            dtMs: elapsedMs,
          })
        );
      }
      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [isAwarenessActive]);

  // Ingest newly resolved conversation turns into persistent live AI awareness, disposition & self-analysis
  const ingestedChatTurnIdsRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    const pendingTurns = chatTurns.filter((t) => !ingestedChatTurnIdsRef.current.has(t.id));
    if (pendingTurns.length === 0) return;
    pendingTurns.forEach((t) => ingestedChatTurnIdsRef.current.add(t.id));

    const { activeChatContextWords: _ignored, ...models } = awarenessInputsRef.current;
    setAwarenessState((prev) => {
      let next = prev;
      for (const turn of pendingTurns) {
        next = distillLearnedFromChatEnactment({
          prev: next,
          models,
          turnId: turn.id,
          question: turn.question,
          enactment: turn.enactment,
        });
      }
      return next;
    });
  }, [chatTurns]);

  const storedSignatures = useMemo(
    () => resolveStoredOperationSignatures(model, customStoredSignatures),
    [model, customStoredSignatures]
  );

  const behaviorsProbeIdentityResolution = useMemo(() => {
    return probeIdentityNode(
      selectedIdentityWord,
      behaviorProbeTarget,
      model,
      identityModel,
      systemModel,
      behaviorsModel,
      null,
      (q, t, s, b) =>
        enactOnTargetMesh(q, t, s, b, customStoredSignatures, speechModel, identityModel)
    ).resolution;
  }, [
    selectedIdentityWord,
    behaviorProbeTarget,
    model,
    identityModel,
    systemModel,
    behaviorsModel,
    customStoredSignatures,
    speechModel,
  ]);

  const behaviorProbeResult = useMemo(
    () =>
      probeBehaviorsNode(
        selectedBehaviorWord,
        model,
        behaviorsModel,
        systemModel,
        behaviorProbeTarget,
        behaviorsProbeIdentityResolution
      ),
    [
      selectedBehaviorWord,
      model,
      behaviorsModel,
      systemModel,
      behaviorProbeTarget,
      behaviorsProbeIdentityResolution,
    ]
  );

  const identityProbeResult = useMemo(
    () =>
      probeIdentityNode(
        selectedIdentityWord,
        committedIdentityProbe,
        model,
        identityModel,
        systemModel,
        behaviorsModel,
        null,
        (q, t, s, b) =>
          enactOnTargetMesh(
            q,
            t,
            s,
            b,
            customStoredSignatures,
            speechModel,
            identityModel
          )
      ),
    [
      selectedIdentityWord,
      committedIdentityProbe,
      model,
      identityModel,
      systemModel,
      behaviorsModel,
      customStoredSignatures,
      speechModel,
    ]
  );

  const speechProbeResult = useMemo(
    () =>
      probeSpeechNode(
        selectedSpeechWord,
        speechProbeInput,
        model,
        speechModel,
        systemModel,
        behaviorsModel,
        customStoredSignatures,
        null
      ),
    [
      selectedSpeechWord,
      speechProbeInput,
      model,
      speechModel,
      systemModel,
      behaviorsModel,
      customStoredSignatures,
    ]
  );

  const dampProbeResult = useMemo(
    () =>
      probeDampNode(
        selectedDampWord,
        committedDampProbe,
        model,
        dampModel,
        systemModel,
        behaviorsModel,
        identityModel,
        speechModel,
        (q, t, s, b, priorCtx) =>
          enactOnTargetMesh(
            q,
            t,
            s,
            b,
            customStoredSignatures,
            speechModel,
            identityModel,
            priorCtx,
            dampModel
          ),
        latestChatDampContext
      ),
    [
      selectedDampWord,
      committedDampProbe,
      model,
      dampModel,
      systemModel,
      behaviorsModel,
      identityModel,
      speechModel,
      customStoredSignatures,
      latestChatDampContext,
    ]
  );

  const audioProbeResult = useMemo(
    () =>
      probeAudioNode(
        selectedAudioWord,
        committedAudioProbe,
        model,
        audioModel,
        systemModel,
        behaviorsModel,
        (q, t, s, b, priorCtx) =>
          enactOnTargetMesh(
            q,
            t,
            s,
            b,
            customStoredSignatures,
            speechModel,
            identityModel,
            priorCtx,
            dampModel,
            null,
            audioModel
          ),
        compareAudioWord,
        latestChatDampContext
      ),
    [
      selectedAudioWord,
      committedAudioProbe,
      model,
      audioModel,
      systemModel,
      behaviorsModel,
      customStoredSignatures,
      speechModel,
      identityModel,
      dampModel,
      compareAudioWord,
      latestChatDampContext,
    ]
  );

  const relationshipProbeResult = useMemo(
    () =>
      probeRelationshipsNode(
        selectedRelationshipWord,
        committedRelationshipProbe,
        relationshipsModel,
        behaviorsModel,
        model
      ),
    [selectedRelationshipWord, committedRelationshipProbe, relationshipsModel, behaviorsModel, model]
  );

  const isSystemMesh = activeMeshType === 'system';
  const isBehaviorsMesh = activeMeshType === 'behaviors';
  const isRelationshipsMesh = activeMeshType === 'relationships';
  const isIdentityMesh = activeMeshType === 'identity';
  const isSpeechMesh = activeMeshType === 'speech';
  const isDampMesh = activeMeshType === 'damp';
  const isAudioMesh = activeMeshType === 'audio';
  const activeModel = isSystemMesh
    ? systemModel
    : isBehaviorsMesh
    ? behaviorsModel
    : isRelationshipsMesh
    ? relationshipsModel
    : isIdentityMesh
    ? identityModel
    : isSpeechMesh
    ? speechModel
    : isDampMesh
    ? dampModel
    : isAudioMesh
    ? audioModel
    : model;
  const activeSelectedWord = isSystemMesh
    ? selectedSystemWord
    : isBehaviorsMesh
    ? selectedBehaviorWord
    : isRelationshipsMesh
    ? selectedRelationshipWord
    : isIdentityMesh
    ? selectedIdentityWord
    : isSpeechMesh
    ? selectedSpeechWord
    : isDampMesh
    ? selectedDampWord
    : isAudioMesh
    ? selectedAudioWord
    : selectedWord;
  const activeCompareWord = isSystemMesh
    ? compareSystemWord
    : isBehaviorsMesh
    ? compareBehaviorWord
    : isRelationshipsMesh
    ? compareRelationshipWord
    : isIdentityMesh
    ? compareIdentityWord
    : isSpeechMesh
    ? compareSpeechWord
    : isDampMesh
    ? compareDampWord
    : isAudioMesh
    ? compareAudioWord
    : compareWord;
  const setActiveSelectedWord = isSystemMesh
    ? setSelectedSystemWord
    : isBehaviorsMesh
    ? setSelectedBehaviorWord
    : isRelationshipsMesh
    ? setSelectedRelationshipWord
    : isIdentityMesh
    ? setSelectedIdentityWord
    : isSpeechMesh
    ? setSelectedSpeechWord
    : isDampMesh
    ? setSelectedDampWord
    : isAudioMesh
    ? setSelectedAudioWord
    : setSelectedWord;
  const setActiveCompareWord = isSystemMesh
    ? setCompareSystemWord
    : isBehaviorsMesh
    ? setCompareBehaviorWord
    : isRelationshipsMesh
    ? setCompareRelationshipWord
    : isIdentityMesh
    ? setCompareIdentityWord
    : isSpeechMesh
    ? setCompareSpeechWord
    : isDampMesh
    ? setCompareDampWord
    : isAudioMesh
    ? setCompareAudioWord
    : setCompareWord;

  const relationshipsHighlight = useMemo<EnactedDefinitionalHighlight | null>(() => {
    if (!showRelationshipsCanvasHighlight) return null;
    const highlightedWords = relationshipProbeResult.highlightedRelationshipWords;
    if (highlightedWords.length === 0) return null;
    const hSet = new Set(highlightedWords);
    const highlightedEdges = relationshipsModel.edges
      .filter((e) => hSet.has(e.source) && hSet.has(e.target))
      .slice(0, 28)
      .map((e) => `${e.source}->${e.target}`);
    return {
      question: relationshipProbeResult.probeInput,
      statement: relationshipProbeResult.summary,
      primaryWord: selectedRelationshipWord,
      compareWord: highlightedWords.find((w) => w !== selectedRelationshipWord) ?? null,
      highlightedWords,
      highlightedEdges,
    };
  }, [showRelationshipsCanvasHighlight, relationshipProbeResult, relationshipsModel, selectedRelationshipWord]);



  const behaviorsHighlight = useMemo<EnactedDefinitionalHighlight | null>(() => {
    if (!showBehaviorsCanvasHighlight) return null;
    const highlightedWords = behaviorProbeResult.highlightedBehaviorWords;
    if (highlightedWords.length === 0) return null;
    const hSet = new Set(highlightedWords);
    const highlightedEdges = behaviorsModel.edges
      .filter((e) => hSet.has(e.source) && hSet.has(e.target))
      .slice(0, 24)
      .map((e) => `${e.source}->${e.target}`);
    return {
      question: behaviorProbeResult.targetLabel,
      statement: behaviorProbeResult.facilitation.higherLevelSummary,
      primaryWord: selectedBehaviorWord,
      compareWord: highlightedWords.find((w) => w !== selectedBehaviorWord) ?? null,
      highlightedWords,
      highlightedEdges,
    };
  }, [showBehaviorsCanvasHighlight, behaviorProbeResult, behaviorsModel, selectedBehaviorWord]);

  const identityHighlight = useMemo<EnactedDefinitionalHighlight | null>(() => {
    if (!showIdentityCanvasHighlight) return null;
    const { resolution } = identityProbeResult;
    const highlightedWords = Array.from(
      new Set([
        selectedIdentityWord,
        ...resolution.highlightedIdentityWords,
        ...resolution.interconnectedIdentityPaths.flatMap((p) => p.nodes),
      ])
    )
      .filter((w) => identityModel.wordMap[w])
      .slice(0, 14);
    if (highlightedWords.length === 0) return null;

    const pathEdgeSet = new Set<string>();
    resolution.interconnectedIdentityPaths.forEach((p) => {
      for (let i = 0; i < p.nodes.length - 1; i++) {
        pathEdgeSet.add(`${p.nodes[i]}->${p.nodes[i + 1]}`);
      }
    });
    const hSet = new Set(highlightedWords);
    const meshEdges = identityModel.edges
      .filter((e) => hSet.has(e.source) && hSet.has(e.target))
      .slice(0, 24)
      .map((e) => `${e.source}->${e.target}`);

    return {
      question: identityProbeResult.probeInput,
      statement: resolution.subjectiveSpeech.firstPersonStatement,
      primaryWord: selectedIdentityWord,
      compareWord: highlightedWords.find((w) => w !== selectedIdentityWord) ?? null,
      highlightedWords,
      highlightedEdges: Array.from(new Set([...pathEdgeSet, ...meshEdges])).slice(0, 28),
    };
  }, [showIdentityCanvasHighlight, identityProbeResult, identityModel, selectedIdentityWord]);

  const speechHighlight = useMemo<EnactedDefinitionalHighlight | null>(() => {
    if (!showSpeechCanvasHighlight) return null;
    const firedWords = speechProbeResult.realization.firedRules
      .map((r) => r.word)
      .filter((w) => speechModel.wordMap[w]);
    const chainNodes = speechProbeResult.realization.interconnectedRulePaths
      .flatMap((c) => c.nodes)
      .filter((w) => speechModel.wordMap[w]);
    const highlightedWords = Array.from(
      new Set([selectedSpeechWord, ...firedWords, ...chainNodes])
    )
      .filter((w) => speechModel.wordMap[w])
      .slice(0, 14);
    if (highlightedWords.length === 0) return null;

    const chainEdgeSet = new Set<string>();
    speechProbeResult.realization.interconnectedRulePaths.forEach((chain) => {
      for (let i = 0; i < chain.nodes.length - 1; i++) {
        chainEdgeSet.add(`${chain.nodes[i]}->${chain.nodes[i + 1]}`);
      }
    });
    const hSet = new Set(highlightedWords);
    const meshEdges = speechModel.edges
      .filter((e) => hSet.has(e.source) && hSet.has(e.target))
      .slice(0, 24)
      .map((e) => `${e.source}->${e.target}`);

    return {
      question: speechProbeResult.testInput,
      statement: speechProbeResult.realization.statement,
      primaryWord: selectedSpeechWord,
      compareWord: highlightedWords.find((w) => w !== selectedSpeechWord) ?? null,
      highlightedWords,
      highlightedEdges: Array.from(new Set([...chainEdgeSet, ...meshEdges])).slice(0, 28),
    };
  }, [showSpeechCanvasHighlight, speechProbeResult, speechModel, selectedSpeechWord]);

  const dampHighlight = useMemo<EnactedDefinitionalHighlight | null>(() => {
    if (!showDampCanvasHighlight) return null;
    const highlightedWords = dampProbeResult.highlightedDampWords;
    if (highlightedWords.length === 0) return null;
    return {
      question: dampProbeResult.probeInput,
      statement: dampProbeResult.profile.contextContinuance.continuitySummary,
      primaryWord: selectedDampWord,
      compareWord: highlightedWords.find((w) => w !== selectedDampWord) ?? null,
      highlightedWords,
      highlightedEdges: dampProbeResult.highlightedEdges,
    };
  }, [showDampCanvasHighlight, dampProbeResult, selectedDampWord]);

  const audioHighlight = useMemo<EnactedDefinitionalHighlight | null>(() => {
    if (!showAudioCanvasHighlight) return null;
    const highlightedWords = audioProbeResult.highlightedAudioWords;
    if (highlightedWords.length === 0) return null;
    return {
      question: audioProbeResult.probeInput,
      statement: audioProbeResult.signalOutput.aiUnderstandingStatement,
      primaryWord: selectedAudioWord,
      compareWord:
        compareAudioWord ?? highlightedWords.find((w) => w !== selectedAudioWord) ?? null,
      highlightedWords,
      highlightedEdges: audioProbeResult.highlightedEdges,
    };
  }, [showAudioCanvasHighlight, audioProbeResult, selectedAudioWord, compareAudioWord]);

  const handleToggleAspect = (aspect: AspectType) => {
    setActiveAspects((prev) => {
      const next = new Set(prev);
      if (next.has(aspect)) {
        if (next.size > 1) next.delete(aspect);
      } else {
        next.add(aspect);
      }
      return next;
    });
  };

  const handleTraceCycle = () => {
    setActiveView('mesh');
    setHighlightCycle((prev) => !prev || activeView !== 'mesh');
  };

  const handleUpdateDefinition = (word: string, newDef: string) => {
    setWords((prev) =>
      prev.map((w) =>
        w.word === word
          ? { ...w, definition: newDef, explicitAspects: undefined }
          : w
      )
    );
  };

  const handleAddWord = (word: string, pos: PartOfSpeech, definition: string) => {
    setWords((prev) => [...prev, { id: word, word, pos, definition }]);
    setSelectedWord(word);
  };

  const handleResetLexicon = () => {
    setWords(INITIAL_CLOSED_LEXICON);
    setSelectedWord('eye');
    setCompareWord('hand');
    setFocusedAspect(null);
  };

  const handleCommitRealizedConnection = (fromWord: string, toWord: string) => {
    if (fromWord === toWord) return;
    const fromExists = words.some((w) => w.word === fromWord);
    const toExists = words.some((w) => w.word === toWord);
    if (!fromExists || !toExists) return;
    setWords((prev) =>
      prev.map((w) => {
        if (w.word !== fromWord) return w;
        if (new RegExp(`\\b${toWord}\\b`, 'i').test(w.definition)) return w;
        const cleanDef = w.definition.trim().replace(/[.;]+$/, '');
        return {
          ...w,
          definition: `${cleanDef}; and that relate to ${toWord}`,
          explicitAspects: undefined,
        };
      })
    );
  };

  const inspectInDefinitionalMesh = (w: string) => {
    setSelectedWord(w);
    setBehaviorProbeTarget(w);
    setActiveMeshType('definitional');
    setActiveView('mesh');
  };

  const inspectInSystemMesh = (w: string) => {
    if (systemModel.wordMap[w]) setSelectedSystemWord(w);
    setActiveMeshType('system');
    setActiveView('mesh');
  };

  const inspectInBehaviorsMesh = (w: string) => {
    if (behaviorsModel.wordMap[w]) setSelectedBehaviorWord(w);
    setShowBehaviorsCanvasHighlight(true);
    setActiveMeshType('behaviors');
    setActiveView('mesh');
  };

  const inspectInIdentityMesh = (w: string, query?: string) => {
    if (identityModel.wordMap[w]) setSelectedIdentityWord(w);
    if (query?.trim()) {
      setIdentityProbeInput(query.trim());
      setCommittedIdentityProbe(query.trim());
    }
    setShowIdentityCanvasHighlight(true);
    setActiveMeshType('identity');
    setActiveView('mesh');
  };

  const inspectInSpeechMesh = (w: string, query?: string) => {
    if (speechModel.wordMap[w]) setSelectedSpeechWord(w);
    if (query?.trim()) {
      setSpeechProbeInput(query.trim());
    }
    setShowSpeechCanvasHighlight(true);
    setActiveMeshType('speech');
    setActiveView('mesh');
  };

  const inspectInDampMesh = (w: string, query?: string) => {
    if (dampModel.wordMap[w]) setSelectedDampWord(w);
    if (query?.trim()) {
      setDampProbeInput(query.trim());
      setCommittedDampProbe(query.trim());
    }
    setShowDampCanvasHighlight(true);
    setActiveMeshType('damp');
    setActiveView('mesh');
  };

  const inspectInAudioMesh = (w: string, query?: string) => {
    if (audioModel.wordMap[w]) setSelectedAudioWord(w);
    if (query?.trim()) {
      setAudioProbeInput(query.trim());
      setCommittedAudioProbe(query.trim());
    }
    setShowAudioCanvasHighlight(true);
    setActiveMeshType('audio');
    setActiveView('mesh');
  };

  const inspectInRelationshipsMesh = (w: string, query?: string) => {
    if (relationshipsModel.wordMap[w]) setSelectedRelationshipWord(w);
    if (query?.trim()) {
      setRelationshipProbeInput(query.trim());
      setCommittedRelationshipProbe(query.trim());
    }
    setShowRelationshipsCanvasHighlight(true);
    setActiveMeshType('relationships');
    setActiveView('mesh');
  };

  const handleInspectCrossMesh = (meshId: NexusMeshId, word: string, query?: string) => {
    if (meshId === 'definitional') inspectInDefinitionalMesh(word);
    else if (meshId === 'system') inspectInSystemMesh(word);
    else if (meshId === 'behaviors') inspectInBehaviorsMesh(word);
    else if (meshId === 'relationships') inspectInRelationshipsMesh(word, query);
    else if (meshId === 'identity') inspectInIdentityMesh(word, query);
    else if (meshId === 'speech') inspectInSpeechMesh(word, query);
    else if (meshId === 'damp') inspectInDampMesh(word, query);
    else if (meshId === 'audio') inspectInAudioMesh(word, query);
  };

  const inspectInActiveMesh = (w: string) => {
    setActiveSelectedWord(w);
    setActiveView('mesh');
  };

  const requestPartsWholeDecomposition = (
    turnId: string,
    question: string,
    closedAnchors: string[] = []
  ) => {
    const detection = detectPartsAndWholeIntent(question);
    const currentModels = liveModelsRef.current;
    const inferredAnchors =
      closedAnchors.length > 0
        ? closedAnchors
        : Array.from(
            new Set(
              question
                .toLowerCase()
                .split(/[^a-z]+/)
                .filter((w) => Boolean(currentModels.definitional.wordMap[w]))
            )
          );

    const breakdown = buildClosedMeshPartsWholeBreakdown({
      subject: detection.subject,
      anchors: inferredAnchors,
      targetMesh: currentModels.definitional,
      sharedHubs: [],
      enactedPaths: [],
      liveAwareness: extractAwarenessCognitiveContext(awarenessState),
    });

    setPartsWholeOverrideByTurnId((prev) => ({
      ...prev,
      [turnId]: { breakdown, isLoading: false, error: null },
    }));

    const leadWords = breakdown.parts
      .map((p) => p.groundedWords[0])
      .filter((w): w is string => Boolean(w && currentModels.definitional.wordMap[w]));
    const newSpecs: RealizedNodalEdgeSpec[] = [];
    for (let i = 0; i + 1 < leadWords.length && i < 3; i++) {
      const src = leadWords[i];
      const tgt = leadWords[i + 1];
      if (src === tgt) continue;
      const key = `definitional:${src}->${tgt}`;
      if (realizedEdgeKeySetRef.current.has(key)) continue;
      realizedEdgeKeySetRef.current.add(key);
      newSpecs.push({
        id: `pw-${turnId}-${i}`,
        meshId: 'definitional',
        sourceWord: src,
        targetWord: tgt,
        aspect: breakdown.parts[i]?.aspect ?? 'instrument',
        targetAspect: breakdown.parts[i + 1]?.aspect ?? 'causal',
        primitiveId: 'mediation',
        resonanceScore: 0.86,
        realizedTick: awarenessState.tick,
        connectionId: `parts-whole-${turnId}`,
        origin: 'reasoning',
        reason: `${breakdown.subject}: ${breakdown.parts[i]?.name ?? src} --[${breakdown.parts[i]?.aspect ?? 'instrument'}]--> ${
          breakdown.parts[i + 1]?.name ?? tgt
        }`,
        insightHeadline: `${breakdown.subject}: ${src} ↔ ${tgt}`,
        insightDetail: breakdown.howTheyWorkTogether,
      });
    }
    if (newSpecs.length > 0) {
      setRealizedBundle((prev) => ({
        ...prev,
        nodalSpecs: [...prev.nodalSpecs, ...newSpecs],
      }));
      setLiveModels((prev) =>
        applyRealizedNodalEdgesAcrossMeshes(prev, newSpecs, {
          maxOrder,
          alpha,
          activeAspects,
        })
      );
    }
  };

  const handleSendChatMessage = (question: string) => {
    const trimmed = question.trim();
    if (!trimmed) return;
    const id = `turn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const capturedAwareness = extractAwarenessCognitiveContext(awarenessState);
    const capturedNodalEdges = [...realizedNodalEdgesRef.current];
    setChatEntries((prev) => [
      ...prev,
      { id, question: trimmed, capturedAwareness, capturedNodalEdges },
    ]);
    setSelectedChatTurnId(id);
    setChatDraftInput('');

    const detection = detectPartsAndWholeIntent(trimmed);
    if (detection.isPartsWhole) {
      void requestPartsWholeDecomposition(id, trimmed, []);
    }
  };

  const handleWeaveDiscoveredLinks = (links: DiscoveredDefinitionalLink[]) => {
    if (links.length === 0) return;
    const specs = convertDiscoveredToNodalSpecs(links, activeAspects);
    const freshSpecs: RealizedNodalEdgeSpec[] = [];
    const freshLinks: DiscoveredDefinitionalLink[] = [];
    for (let i = 0; i < specs.length; i++) {
      const spec = specs[i];
      const key = `${spec.meshId}:${spec.sourceWord}->${spec.targetWord}`;
      if (realizedEdgeKeySetRef.current.has(key)) continue;
      realizedEdgeKeySetRef.current.add(key);
      freshSpecs.push(spec);
      freshLinks.push(links[i]);
    }
    if (freshSpecs.length === 0) return;
    const freshInsights = buildInsightsForDiscoveredLinks(freshLinks);
    setRealizedBundle((prev) => ({
      nodalSpecs: [...prev.nodalSpecs, ...freshSpecs],
      crossMeshConnections: prev.crossMeshConnections,
      insights: [...prev.insights, ...freshInsights].slice(-160),
      totalCrossMeshCount: prev.totalCrossMeshCount,
      totalInsightCount: prev.totalInsightCount + freshInsights.length,
    }));
    setLiveModels((prev) =>
      applyRealizedNodalEdgesAcrossMeshes(prev, freshSpecs, {
        maxOrder,
        alpha,
        activeAspects,
      })
    );
  };

  const handleAskComplexQuestion = (question: string) => {
    handleSendChatMessage(question);
    setActiveView('chat');
  };

  const handleClearChat = () => {
    ingestedChatTurnIdsRef.current.clear();
    setPartsWholeOverrideByTurnId({});
    setChatEntries([]);
    setSelectedChatTurnId(null);
    setChatDraftInput('');
  };

  const handleStoreSignatureFromWord = (word: string) => {
    const created = createStoredSignatureFromWord(word, model);
    if (!created) return;
    setCustomStoredSignatures((prev) => {
      if (prev.some((p) => p.id === created.id)) return prev;
      const { definitionalAnchorExamples: _ex, ...rest } = created;
      return [...prev, rest];
    });
    setBehaviorProbeTarget(word);
    if (behaviorsModel.wordMap[created.behaviorWord]) {
      setSelectedBehaviorWord(created.behaviorWord);
    }
    setActiveMeshType('behaviors');
    setActiveView('mesh');
  };

  const handleFacilitateSystemQuestion = (question: string) => {
    const trimmed = question.trim();
    if (!trimmed) {
      setActiveView('chat');
      return;
    }
    const existing = chatEntries.find(
      (e) => e.question.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (existing) {
      setSelectedChatTurnId(existing.id);
    } else {
      handleSendChatMessage(trimmed);
    }
    setActiveView('chat');
  };

  const handleOpenDefinitionalFromBehaviors = (highlight: EnactedDefinitionalHighlight) => {
    setSelectedWord(highlight.primaryWord);
    if (highlight.compareWord) setCompareWord(highlight.compareWord);
    setActiveMeshType('definitional');
    setActiveView('mesh');
  };

  const handleApplyIdentityControlInBehaviors = (anchorWord: string, behaviorWord: string) => {
    if (model.wordMap[anchorWord]) setBehaviorProbeTarget(anchorWord);
    if (behaviorsModel.wordMap[behaviorWord]) setSelectedBehaviorWord(behaviorWord);
    setShowBehaviorsCanvasHighlight(true);
    setActiveMeshType('behaviors');
    setActiveView('mesh');
  };

  const activeFallbackCompare =
    activeCompareWord ??
    activeModel.words.find((w) => w.word !== activeSelectedWord)?.word ??
    activeSelectedWord;

  const meshNodeStats: Record<MeshType, { count: number; focus: string }> = {
    system: { count: systemModel.words.length, focus: selectedSystemWord },
    behaviors: { count: behaviorsModel.words.length, focus: selectedBehaviorWord },
    relationships: { count: relationshipsModel.words.length, focus: selectedRelationshipWord },
    definitional: { count: model.words.length, focus: selectedWord },
    identity: { count: identityModel.words.length, focus: selectedIdentityWord },
    speech: { count: speechModel.words.length, focus: selectedSpeechWord },
    damp: { count: dampModel.words.length, focus: selectedDampWord },
    audio: { count: audioModel.words.length, focus: selectedAudioWord },
  };

  const VIEW_ICONS: Record<MeshLayoutMode, React.ComponentType<{ className?: string }>> = {
    ring: CircleDot,
    pos: Grid2X2,
    ego: Orbit,
    force: Network,
  };

  const MESH_OPERATION_TAB_LABELS: Partial<Record<MeshType, string>> = {
    behaviors: 'Operations',
    relationships: 'Coupling',
    identity: 'Identity',
    speech: 'Syntax',
    damp: 'DAMP',
    audio: 'Audio',
  };

  const SYSTEM_MODULE_ITEMS: Array<{
    id: SystemSubTab;
    label: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'architecture',
      label: 'Mesh Roles & Hubs',
      desc: '8 roles · R ↔ B coupling',
      icon: Network,
    },
    {
      id: 'connectivity',
      label: 'Connectivity Lab',
      desc: 'Mine & weave existing links',
      icon: GitBranch,
    },
    {
      id: 'primitives',
      label: 'Relational Primitives',
      desc: '12 fundamentals & 6D basis',
      icon: Layers,
    },
    {
      id: 'matrix',
      label: 'Exponential Matrix',
      desc: 'N×N coupling & cascades',
      icon: Activity,
    },
    {
      id: 'compare',
      label: 'Signature Compare',
      desc: 'Harmonic alignment & paths',
      icon: GitCompare,
    },
    {
      id: 'correlations',
      label: 'Correlation Map',
      desc: 'Cross-domain knowledge laws',
      icon: Globe2,
    },
    {
      id: 'studio',
      label: 'Lexicon Studio',
      desc: 'Closed ring editor & builder',
      icon: BookOpen,
    },
  ];

  const MESH_OPERATION_TAB_TONES: Partial<
    Record<MeshType, import('./components/UnifiedLeftMenu').LeftMenuTabTone>
  > = {
    behaviors: 'amber',
    relationships: 'fuchsia',
    identity: 'rose',
    speech: 'sky',
    damp: 'sky',
    audio: 'emerald',
  };

  const activeMeshPanelLabel = MESH_OPERATION_TAB_LABELS[activeMeshType];
  const activeMeshPanelTone = MESH_OPERATION_TAB_TONES[activeMeshType] ?? 'sky';
  const systemModuleHasPortaledPanels =
    activeSystemSubTab === 'connectivity' || activeSystemSubTab === 'correlations';

  const leftMenuTabs: LeftMenuTabItem[] = useMemo(() => {
    if (activeView === 'mesh') {
      const items: LeftMenuTabItem[] = [
        {
          id: 'meshes',
          label: 'Meshes',
          badge: MESH_TYPES.length,
          group: 'primary',
          tone: 'accent',
        },
      ];
      if (activeMeshPanelLabel) {
        items.push({
          id: 'mesh-panel',
          label: activeMeshPanelLabel,
          group: 'subsection',
          tone: activeMeshPanelTone,
        });
      }
      items.push({
        id: 'inspector',
        label: 'Inspector',
        group: 'utility',
        tone: 'violet',
      });
      return items;
    }
    if (activeView === 'system') {
      const items: LeftMenuTabItem[] = [
        {
          id: 'modules',
          label: 'Modules',
          badge: SYSTEM_MODULE_ITEMS.length,
          group: 'primary',
          tone: 'accent',
        },
      ];
      if (systemModuleHasPortaledPanels) {
        items.push({
          id: 'sys-filters',
          label: 'Filters',
          group: 'subsection',
          tone: 'sky',
        });
        items.push({
          id: 'sys-detail',
          label: 'Detail',
          group: 'subsection',
          tone: 'emerald',
        });
      }
      return items;
    }
    return [
      { id: 'chat-aspects', label: 'Aspects', group: 'primary', tone: 'accent' },
      {
        id: 'chat-controls',
        label: 'Thread',
        badge: chatTurns.length,
        group: 'utility',
        tone: 'violet',
      },
    ];
  }, [
    activeView,
    activeMeshPanelLabel,
    activeMeshPanelTone,
    systemModuleHasPortaledPanels,
    chatTurns.length,
  ]);

  const leftMenuSectionLabel =
    activeView === 'mesh' ? 'Meshes' : activeView === 'system' ? 'System' : 'Chat';

  const leftMenuContextLabel =
    activeView === 'mesh'
      ? `${MESH_TYPES.find((m) => m.id === activeMeshType)?.label ?? 'Mesh'} Mesh`
      : activeView === 'system'
      ? SYSTEM_MODULE_ITEMS.find((m) => m.id === activeSystemSubTab)?.label ?? 'System'
      : 'Comprehension Chat';

  const leftMenuContextTone: import('./components/UnifiedLeftMenu').LeftMenuTabTone =
    activeView === 'mesh'
      ? MESH_OPERATION_TAB_TONES[activeMeshType] ?? 'accent'
      : activeView === 'system'
      ? systemModuleHasPortaledPanels
        ? 'sky'
        : 'accent'
      : 'accent';

  const lastTabByViewRef = useRef<Record<AppView, string>>({
    mesh: 'meshes',
    system: 'modules',
    chat: 'chat-aspects',
  });

  useEffect(() => {
    const validIds = new Set(leftMenuTabs.map((t) => t.id));
    if (!validIds.has(activeLeftTab)) {
      const fallback = leftMenuTabs[0]?.id ?? 'meshes';
      lastTabByViewRef.current[activeView] = fallback;
      setActiveLeftTab(fallback);
    } else {
      lastTabByViewRef.current[activeView] = activeLeftTab;
    }
  }, [leftMenuTabs, activeLeftTab, activeView]);

  // Preserve the user's tab location inside each main section when switching back
  const handleSelectMainView = (nextView: AppView) => {
    lastTabByViewRef.current[activeView] = activeLeftTab;
    setActiveView(nextView);
    const remembered = lastTabByViewRef.current[nextView];
    if (remembered) {
      setActiveLeftTab(remembered);
    }
  };

  return (
    <div className="h-screen w-screen flex flex-col md:flex-row bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-hidden transition-colors">
      <UnifiedLeftMenu
        activeView={activeView}
        onSelectView={handleSelectMainView}
        sectionLabel={leftMenuSectionLabel}
        contextLabel={leftMenuContextLabel}
        contextTone={leftMenuContextTone}
        onClickSectionBreadcrumb={() =>
          setActiveLeftTab(
            activeView === 'mesh'
              ? 'meshes'
              : activeView === 'system'
              ? 'modules'
              : 'chat-aspects'
          )
        }
        tabs={leftMenuTabs}
        activeTabId={activeLeftTab}
        onSelectTab={setActiveLeftTab}
        isCollapsed={isLeftMenuCollapsed}
        onToggleCollapse={() => setIsLeftMenuCollapsed((v) => !v)}
        isMobileOpen={isMobileMenuOpen}
        onToggleMobileOpen={() => setIsMobileMenuOpen((v) => !v)}
        isHidden={activeView === 'mesh' && isMeshExpanded}
        onTraceCycle={handleTraceCycle}
        selectedWord={activeSelectedWord}
        canExpand={activeView === 'mesh'}
        onExpand={() => setIsMeshExpanded(true)}
      >
        {/* ── MESHES TAB BODIES ── */}
        {activeView === 'mesh' && activeLeftTab === 'meshes' && (
          <div className="flex-1 overflow-y-auto flex flex-col">
            <div className="p-3.5 border-b border-[var(--border-subtle)]">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[11px] font-medium text-[var(--text-muted)]">
                  Closed Meshes
                </span>
                <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                  {activeModel.words.length} nodes · {activeModel.edges.length} edges
                </span>
              </div>

              <div role="tablist" aria-label="Mesh types" className="space-y-1">
                {MESH_TYPES.map((mesh) => {
                  const isSelected = activeMeshType === mesh.id;
                  const stat = meshNodeStats[mesh.id];
                  const opLabel = MESH_OPERATION_TAB_LABELS[mesh.id];
                  return (
                    <button
                      key={mesh.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => setActiveMeshType(mesh.id)}
                      className={`relative w-full px-2.5 py-2 text-left transition-colors cursor-pointer flex items-center justify-between gap-2 border ${
                        isSelected
                          ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)]'
                          : 'bg-transparent border-transparent hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                      }`}
                      style={{ borderRadius: 'var(--radius-control)' }}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">{mesh.label}</div>
                        <div className="font-mono text-[10px] text-[var(--text-muted)] truncate">
                          focus: {stat.focus}
                          {opLabel ? ` · ${opLabel}` : ''}
                        </div>
                      </div>
                      <span className="font-mono tabular-nums text-[10px] text-[var(--text-muted)] shrink-0">
                        {stat.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-3.5 border-b border-[var(--border-subtle)] space-y-2">
              <div className="text-[11px] font-medium text-[var(--text-muted)]">
                Spatial Geometry
              </div>
              <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="Mesh View">
                {MESH_VIEWS.map((view) => {
                  const Icon = VIEW_ICONS[view.id];
                  const isActive = layoutMode === view.id;
                  return (
                    <button
                      key={view.id}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      onClick={() => setLayoutMode(view.id)}
                      className={`px-2 py-2 text-left border transition-colors cursor-pointer flex items-center gap-1.5 ${
                        isActive
                          ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)]'
                          : 'bg-[var(--bg-surface-alt)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                      }`}
                      style={{ borderRadius: 'var(--radius-control)' }}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="text-[11px] font-medium leading-tight truncate">
                        {view.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-3.5 space-y-1.5 text-[11px] font-mono tabular-nums text-[var(--text-muted)] mt-auto">
              <div className="flex items-center justify-between">
                <span>Active Node</span>
                <span className="text-[var(--accent-text)] font-semibold truncate ml-2">
                  {activeSelectedWord}
                  {activeCompareWord ? ` vs ${activeCompareWord}` : ''}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Order Series</span>
                <span className="text-[var(--text-primary)]">k ≤ {maxOrder}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Decay α</span>
                <span className="text-[var(--text-primary)]">{alpha.toFixed(2)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Realized Links</span>
                <span className="text-[var(--accent-text)]">
                  {awarenessState.cumulativeStats.totalRealizations}
                </span>
              </div>
            </div>
          </div>
        )}

        {activeView === 'mesh' && activeLeftTab === 'mesh-panel' && (
          <div className="flex-1 overflow-y-auto flex flex-col">
            {isBehaviorsMesh && (
              <BehaviorsOperationBar
                definitionalModel={model}
                behaviorsModel={behaviorsModel}
                selectedBehaviorWord={selectedBehaviorWord}
                probeTargetWord={behaviorProbeTarget}
                onChangeProbeTargetWord={setBehaviorProbeTarget}
                storedSignatures={storedSignatures}
                probeResult={behaviorProbeResult}
                onSelectBehaviorWord={(w) => {
                  setSelectedBehaviorWord(w);
                  setShowBehaviorsCanvasHighlight(true);
                }}
                onStoreSignatureFromWord={handleStoreSignatureFromWord}
                onOpenDefinitionalHighlight={handleOpenDefinitionalFromBehaviors}
                onFacilitateSystemQuestion={handleFacilitateSystemQuestion}
                onInspectIdentityWord={inspectInIdentityMesh}
                activeSystemQuery={
                  chatTurns[chatTurns.length - 1]?.question || undefined
                }
                onReturnToSystemNexus={() => handleSelectMainView('chat')}
              />
            )}

            {isRelationshipsMesh && (
              <div className="p-3">
                <RelationshipsOperationBar
                  selectedWord={selectedRelationshipWord}
                  meta={RELATIONSHIPS_META_MAP[selectedRelationshipWord] ?? null}
                  probeInput={relationshipProbeInput}
                  onProbeInputChange={setRelationshipProbeInput}
                  onRunProbe={() => {
                    setCommittedRelationshipProbe(relationshipProbeInput);
                    setShowRelationshipsCanvasHighlight(true);
                  }}
                  probeResult={relationshipProbeResult}
                  showCanvasHighlight={showRelationshipsCanvasHighlight}
                  onToggleCanvasHighlight={() => setShowRelationshipsCanvasHighlight((v) => !v)}
                  onSelectWord={(w) => {
                    if (relationshipsModel.wordMap[w]) {
                      setSelectedRelationshipWord(w);
                      setShowRelationshipsCanvasHighlight(true);
                    }
                  }}
                  onJumpToBehavior={(w) => inspectInBehaviorsMesh(w)}
                />
              </div>
            )}

            {isIdentityMesh && (
              <IdentityOperationBar
                definitionalModel={model}
                identityModel={identityModel}
                selectedIdentityWord={selectedIdentityWord}
                probeInput={identityProbeInput}
                onChangeProbeInput={setIdentityProbeInput}
                onCommitProbe={(val) => {
                  setCommittedIdentityProbe(val);
                  setShowIdentityCanvasHighlight(true);
                }}
                probeResult={identityProbeResult}
                onSelectIdentityWord={(w) => {
                  setSelectedIdentityWord(w);
                  setShowIdentityCanvasHighlight(true);
                }}
                onInspectDefinitionalWord={inspectInDefinitionalMesh}
                onInspectBehaviorWord={inspectInBehaviorsMesh}
                onApplyIdentityControlInBehaviors={handleApplyIdentityControlInBehaviors}
                onInspectSpeechWord={inspectInSpeechMesh}
                onTraceOnSystemMesh={handleFacilitateSystemQuestion}
                activeSystemQuery={
                  chatTurns[chatTurns.length - 1]?.question || undefined
                }
                onReturnToSystemNexus={() => handleSelectMainView('chat')}
              />
            )}

            {isSpeechMesh && (
              <SpeechRulesBar
                definitionalModel={model}
                speechModel={speechModel}
                selectedSpeechWord={selectedSpeechWord}
                probeInput={speechProbeInput}
                onChangeProbeInput={(val) => {
                  setSpeechProbeInput(val);
                  setShowSpeechCanvasHighlight(true);
                }}
                onCommitProbe={(val) => {
                  setSpeechProbeInput(val);
                  setShowSpeechCanvasHighlight(true);
                }}
                probeResult={speechProbeResult}
                onSelectSpeechWord={(w) => {
                  setSelectedSpeechWord(w);
                  setShowSpeechCanvasHighlight(true);
                }}
                onInspectDefinitionalWord={inspectInDefinitionalMesh}
                onTraceOnSystemMesh={handleFacilitateSystemQuestion}
                onInspectBehaviorWord={inspectInBehaviorsMesh}
              />
            )}

            {isDampMesh && (
              <DampOperationBar
                dampModel={dampModel}
                selectedDampWord={selectedDampWord}
                probeInput={dampProbeInput}
                onChangeProbeInput={setDampProbeInput}
                onCommitProbe={(val) => {
                  setCommittedDampProbe(val);
                  setShowDampCanvasHighlight(true);
                }}
                probeResult={dampProbeResult}
                onSelectDampWord={(w) => {
                  setSelectedDampWord(w);
                  setShowDampCanvasHighlight(true);
                }}
                onInspectDefinitionalWord={inspectInDefinitionalMesh}
                onInspectSystemWord={inspectInSystemMesh}
                onInspectBehaviorWord={inspectInBehaviorsMesh}
                onInspectIdentityWord={inspectInIdentityMesh}
                onInspectSpeechWord={inspectInSpeechMesh}
                onInspectAudioWord={inspectInAudioMesh}
                activeChatQuery={chatTurns[chatTurns.length - 1]?.question || undefined}
                onOpenChat={() => handleSelectMainView('chat')}
              />
            )}

            {isAudioMesh && (
              <AudioOperationBar
                audioModel={audioModel}
                selectedAudioWord={selectedAudioWord}
                compareAudioWord={compareAudioWord}
                probeInput={audioProbeInput}
                onChangeProbeInput={setAudioProbeInput}
                onCommitProbe={(val) => {
                  setCommittedAudioProbe(val);
                  setShowAudioCanvasHighlight(true);
                }}
                probeResult={audioProbeResult}
                subViewMode={audioSubViewMode}
                onChangeSubViewMode={setAudioSubViewMode}
                onSelectAudioWord={(w) => {
                  setSelectedAudioWord(w);
                  setShowAudioCanvasHighlight(true);
                }}
                onSetCompareAudioWord={setCompareAudioWord}
                onInspectCrossMesh={(mId, w) => handleInspectCrossMesh(mId, w)}
                onOpenChat={() => handleSelectMainView('chat')}
              />
            )}
          </div>
        )}

        {activeView === 'mesh' && activeLeftTab === 'inspector' && (
          <WordInspector
            embedded
            model={activeModel}
            selectedWord={activeSelectedWord}
            compareWord={activeCompareWord}
            focusedAspect={focusedAspect}
            maxOrder={maxOrder}
            alpha={alpha}
            onSelectWord={setActiveSelectedWord}
            onSetCompareWord={setActiveCompareWord}
            onToggleFocusedAspect={setFocusedAspect}
            onOpenCompareView={() => {
              setActiveSystemSubTab('compare');
              setActiveView('system');
              setActiveLeftTab('modules');
            }}
            onOpenPrimitivesView={() => {
              setActiveSystemSubTab('primitives');
              setActiveView('system');
              setActiveLeftTab('modules');
            }}
            systemMetaMap={isSystemMesh ? SYSTEM_META_MAP : undefined}
            behaviorsMetaMap={isBehaviorsMesh ? BEHAVIORS_META_MAP : undefined}
            behaviorsInspection={
              isBehaviorsMesh
                ? {
                    definitionalModel: model,
                    systemModel,
                    storedSignatures,
                    probeResult: behaviorProbeResult,
                    onInspectDefinitionalWord: inspectInDefinitionalMesh,
                    onInspectSystemWord: inspectInSystemMesh,
                    onStoreSignatureFromWord: handleStoreSignatureFromWord,
                  }
                : undefined
            }
            identityMetaMap={isIdentityMesh ? IDENTITY_META_MAP : undefined}
            identityInspection={
              isIdentityMesh
                ? {
                    definitionalModel: model,
                    systemModel,
                    behaviorsModel,
                    probeResult: identityProbeResult,
                    onInspectDefinitionalWord: inspectInDefinitionalMesh,
                    onInspectSystemWord: inspectInSystemMesh,
                    onInspectBehaviorWord: inspectInBehaviorsMesh,
                    onInspectSpeechWord: inspectInSpeechMesh,
                  }
                : undefined
            }
            speechMetaMap={isSpeechMesh ? SPEECH_META_MAP : undefined}
            speechInspection={
              isSpeechMesh
                ? {
                    definitionalModel: model,
                    systemModel,
                    behaviorsModel,
                    probeResult: speechProbeResult,
                    onInspectDefinitionalWord: inspectInDefinitionalMesh,
                    onInspectSystemWord: inspectInSystemMesh,
                    onInspectBehaviorWord: inspectInBehaviorsMesh,
                  }
                : undefined
            }
            onInspectBehaviorWord={inspectInBehaviorsMesh}
            onInspectIdentityWord={inspectInIdentityMesh}
            onInspectSpeechWord={inspectInSpeechMesh}
            dampMetaMap={isDampMesh ? DAMP_META_MAP : undefined}
            dampInspection={
              isDampMesh
                ? {
                    probeResult: dampProbeResult,
                    onInspectDefinitionalWord: inspectInDefinitionalMesh,
                    onInspectSystemWord: inspectInSystemMesh,
                    onInspectBehaviorWord: inspectInBehaviorsMesh,
                    onInspectIdentityWord: inspectInIdentityMesh,
                    onInspectSpeechWord: inspectInSpeechMesh,
                  }
                : undefined
            }
            audioMetaMap={isAudioMesh ? AUDIO_META_MAP : undefined}
            audioInspection={
              isAudioMesh
                ? {
                    probeResult: audioProbeResult,
                  }
                : undefined
            }
            relationshipsMetaMap={isRelationshipsMesh ? RELATIONSHIPS_META_MAP : undefined}
            relationshipsInspection={
              isRelationshipsMesh
                ? {
                    probeResult: relationshipProbeResult,
                    onJumpToMeshNode: (meshId, node) => handleInspectCrossMesh(meshId, node),
                  }
                : undefined
            }
            onStoreDefinitionalSignature={handleStoreSignatureFromWord}
            headerTitle={
              isSystemMesh
                ? 'Closed System Set'
                : isBehaviorsMesh
                ? 'Closed Behaviors Set'
                : isRelationshipsMesh
                ? 'Closed Relationships Set'
                : isIdentityMesh
                ? 'Closed Identity Set'
                : isSpeechMesh
                ? 'Closed Speech Set'
                : isDampMesh
                ? 'Closed DAMP Set'
                : isAudioMesh
                ? 'Closed Audio Set'
                : 'Closed Word Set'
            }
            onChangeMaxOrder={setMaxOrder}
            onChangeAlpha={setAlpha}
            activeAspects={activeAspects}
            onToggleAspect={handleToggleAspect}
            showFundamentalEdges={showFundamentalEdges}
            onToggleFundamentalEdges={() => setShowFundamentalEdges((v) => !v)}
            showExponentialArcs={showExponentialArcs}
            onToggleExponentialArcs={() => setShowExponentialArcs((v) => !v)}
            exponentialThreshold={exponentialThreshold}
            onChangeExponentialThreshold={setExponentialThreshold}
            crossMeshConnections={crossMeshConnections}
            connectionInsights={connectionInsights}
            onInspectCrossMesh={(meshId, word) => handleInspectCrossMesh(meshId, word)}
          />
        )}

        {/* ── SYSTEM TAB BODIES ── */}
        {activeView === 'system' && activeLeftTab === 'modules' && (
          <div className="flex-1 overflow-y-auto p-3.5 space-y-5">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-[var(--text-muted)]">System Modules</span>
                <span className="font-mono text-[10px] text-[var(--text-muted)]">
                  {SYSTEM_MODULE_ITEMS.length} tools
                </span>
              </div>
              <div role="tablist" aria-label="System workspace modules" className="space-y-1">
                {SYSTEM_MODULE_ITEMS.map((subTab) => {
                  const isSelected = activeSystemSubTab === subTab.id;
                  const Icon = subTab.icon;
                  return (
                    <button
                      key={subTab.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => setActiveSystemSubTab(subTab.id)}
                      className={`w-full px-2.5 py-2 text-left border transition-colors cursor-pointer flex items-start gap-2.5 ${
                        isSelected
                          ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)]'
                          : 'bg-transparent border-transparent hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                      }`}
                      style={{ borderRadius: 'var(--radius-control)' }}
                    >
                      <Icon className="w-4 h-4 mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">{subTab.label}</div>
                        <div className="text-[10px] text-[var(--text-muted)] truncate">
                          {subTab.desc}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 pt-3.5 border-t border-[var(--border-subtle)]">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-medium text-[var(--text-muted)]">Active Mesh Scope</span>
                <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                  {model.closure.totalWords}w core
                </span>
              </div>
              {activeSystemSubTab !== 'studio' &&
              activeSystemSubTab !== 'correlations' &&
              activeSystemSubTab !== 'connectivity' &&
              activeSystemSubTab !== 'architecture' ? (
                <div
                  role="tablist"
                  aria-label="Active mesh scope"
                  className="grid grid-cols-2 gap-1.5"
                >
                  {MESH_TYPES.map((mesh) => {
                    const isActive = activeMeshType === mesh.id;
                    return (
                      <button
                        key={mesh.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setActiveMeshType(mesh.id)}
                        className={`px-2.5 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer text-left ${
                          isActive
                            ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)]'
                            : 'bg-[var(--bg-surface-alt)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                        }`}
                        style={{ borderRadius: 'var(--radius-control)' }}
                      >
                        {mesh.label}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[11px] text-[var(--text-muted)] leading-snug">
                  Synchronized across all 7 closed meshes ({model.closure.totalWords} definitional entries).
                </p>
              )}
            </div>

            <div className="pt-3.5 border-t border-[var(--border-subtle)]">
              <ThemeControlPanel />
            </div>
          </div>
        )}

        {/* Kept mounted when in System so module portals never unmount when toggling tabs */}
        <div
          ref={setSystemFiltersSlot}
          className={
            activeView === 'system' &&
            systemModuleHasPortaledPanels &&
            activeLeftTab === 'sys-filters'
              ? 'flex-1 min-h-0 flex flex-col overflow-hidden'
              : 'hidden'
          }
        />
        <div
          ref={setSystemDetailSlot}
          className={
            activeView === 'system' &&
            systemModuleHasPortaledPanels &&
            activeLeftTab === 'sys-detail'
              ? 'flex-1 min-h-0 flex flex-col overflow-hidden'
              : 'hidden'
          }
        />

        {/* ── CHAT TAB BODIES ── */}
        <div
          ref={setChatAspectsSlot}
          className={
            activeView === 'chat' && activeLeftTab === 'chat-aspects'
              ? 'flex-1 min-h-0 flex flex-col overflow-hidden'
              : 'hidden'
          }
        />
        {activeView === 'chat' && activeLeftTab === 'chat-controls' && (
          <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
            <div className="space-y-1.5 pb-3 border-b border-[var(--border-subtle)]">
              <div className="text-xs font-semibold text-[var(--text-primary)]">
                Thread Controls
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
                <span>Messages</span>
                <span className="text-[var(--text-primary)]">{chatTurns.length}</span>
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
                <span>Active Mesh Nodes</span>
                <span className="text-[var(--text-primary)]">{model.words.length}</span>
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
                <span>Realized Links</span>
                <span className="text-[var(--accent-text)]">
                  {awarenessState.cumulativeStats.totalRealizations}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setIsAwarenessActive((v) => !v)}
                className={`w-full px-3 py-2 text-xs font-medium border flex items-center justify-between cursor-pointer transition-colors ${
                  isAwarenessActive
                    ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)]'
                    : 'bg-[var(--bg-surface-alt)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                }`}
                style={{ borderRadius: 'var(--radius-control)' }}
              >
                <span className="flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  Continuous Awareness
                </span>
                <span className="font-mono text-[10px]">
                  {isAwarenessActive ? 'Active' : 'Paused'}
                </span>
              </button>

              {chatTurns.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearChat}
                  className="theme-btn-secondary w-full px-3 py-2 text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear Thread
                </button>
              )}
            </div>

            <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
              <div className="text-[11px] font-medium text-[var(--text-muted)]">
                Appearance
              </div>
              <ThemeControlPanel />
            </div>
          </div>
        )}
      </UnifiedLeftMenu>

      <main className="flex-1 flex flex-col min-h-0 overflow-hidden">
        {activeView === 'mesh' && (
          <div className="flex-1 flex min-w-0 min-h-0 overflow-hidden">
            <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">

                {isAudioMesh && audioSubViewMode === 'graphic' ? (
                  <div className="relative flex-1 flex flex-col min-h-0 overflow-hidden">
                    {isMeshExpanded && (
                      <button
                        type="button"
                        onClick={() => setIsMeshExpanded(false)}
                        className="absolute top-3 right-3 z-20 px-2.5 py-1.5 text-xs font-medium bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent-text)] flex items-center gap-1.5 cursor-pointer"
                        style={{ borderRadius: 'var(--radius-control)' }}
                      >
                        <Minimize2 className="w-3.5 h-3.5" />
                        <span>Exit Full</span>
                      </button>
                    )}
                    <AudioLinearGraphicPanel
                      audioModel={audioModel}
                      probeResult={audioProbeResult}
                      compareSignalOutput={audioProbeResult.compareSignalOutput}
                      selectedAudioWord={selectedAudioWord}
                      onSelectAudioWord={(w) => {
                        setSelectedAudioWord(w);
                        setShowAudioCanvasHighlight(true);
                      }}
                      onInspectCrossMesh={(mId, w) => handleInspectCrossMesh(mId, w)}
                    />
                  </div>
                ) : (
                  <MeshCanvas
                    key={activeMeshType}
                    model={activeModel}
                    selectedWord={activeSelectedWord}
                    compareWord={activeCompareWord}
                    focusedAspect={focusedAspect}
                    onSelectWord={setActiveSelectedWord}
                    onSetCompareWord={setActiveCompareWord}
                    layoutMode={layoutMode}
                    entiretyScope={entiretyScope}
                    onChangeEntiretyScope={setEntiretyScope}
                    showAspectOrbitals={showAspectOrbitals}
                    onToggleAspectOrbitals={() => setShowAspectOrbitals((v) => !v)}
                    showFundamentalEdges={showFundamentalEdges}
                    showExponentialArcs={showExponentialArcs}
                    highlightCycle={highlightCycle}
                    onToggleHighlightCycle={() => setHighlightCycle((v) => !v)}
                    maxOrder={maxOrder}
                    exponentialThreshold={exponentialThreshold}
                    enactedHighlight={
                      isBehaviorsMesh
                        ? behaviorsHighlight
                        : isRelationshipsMesh
                        ? relationshipsHighlight
                        : isIdentityMesh
                        ? identityHighlight
                        : isSpeechMesh
                        ? speechHighlight
                        : isDampMesh
                        ? dampHighlight
                        : isAudioMesh
                        ? audioHighlight
                        : null
                    }
                    enactedLabel={
                      isBehaviorsMesh
                        ? 'Active Behavior Signature'
                        : isRelationshipsMesh
                        ? 'Active R ↔ B Coupling'
                        : isIdentityMesh
                        ? 'Active Identity State'
                        : isSpeechMesh
                        ? 'Active Speech Rules'
                        : isDampMesh
                        ? 'Active DAMP Profile'
                        : isAudioMesh
                        ? 'Active Linear Audio Signal'
                        : undefined
                    }
                    onDismissEnactedHighlight={
                      isBehaviorsMesh
                        ? () => setShowBehaviorsCanvasHighlight(false)
                        : isRelationshipsMesh
                        ? () => setShowRelationshipsCanvasHighlight(false)
                        : isIdentityMesh
                        ? () => setShowIdentityCanvasHighlight(false)
                        : isSpeechMesh
                        ? () => setShowSpeechCanvasHighlight(false)
                        : isDampMesh
                        ? () => setShowDampCanvasHighlight(false)
                        : isAudioMesh
                        ? () => setShowAudioCanvasHighlight(false)
                        : undefined
                    }
                    aiPulseNode={
                      isSystemMesh
                        ? awarenessState.autonomousSystemWord
                        : isBehaviorsMesh
                        ? awarenessState.autonomousBehWord
                        : isRelationshipsMesh
                        ? selectedRelationshipWord
                        : isIdentityMesh
                        ? awarenessState.autonomousIdentityWord
                        : isSpeechMesh
                        ? awarenessState.autonomousSpeechWord
                        : isDampMesh
                        ? awarenessState.autonomousDampWord
                        : isAudioMesh
                        ? awarenessState.autonomousAudioWord
                        : awarenessState.autonomousDefWord
                    }
                    aiSignalActive={isAwarenessActive}
                    aiSignalReadout={`AI[${
                      isSystemMesh
                        ? awarenessState.autonomousSystemWord
                        : isBehaviorsMesh
                        ? awarenessState.autonomousBehWord
                        : isIdentityMesh
                        ? awarenessState.autonomousIdentityWord
                        : isSpeechMesh
                        ? awarenessState.autonomousSpeechWord
                        : isDampMesh
                        ? awarenessState.autonomousDampWord
                        : isAudioMesh
                        ? awarenessState.autonomousAudioWord
                        : awarenessState.autonomousDefWord
                    }] · ${awarenessState.activeMethod.methodName}() · Links ${awarenessState.cumulativeStats.totalRealizations} · ${(awarenessState.activeElapsedMs / 1000).toFixed(1)}s`}
                    formedConnections={awarenessState.formedConnections}
                    crossMeshConnections={crossMeshConnections}
                    connectionInsights={connectionInsights}
                    totalRealizationsCount={awarenessState.cumulativeStats.totalRealizations}
                    activeMeshId={activeMeshType}
                    selfDampGain={awarenessState.selfDampModel.modulationGain}
                    onInspectCrossMesh={(meshId, word) => handleInspectCrossMesh(meshId, word)}
                    isExpanded={isMeshExpanded}
                    onToggleExpanded={() => setIsMeshExpanded((v) => !v)}
                  />
                )}
            </div>
          </div>
        )}

        {activeView === 'system' && (
          <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden bg-[var(--bg-canvas)]">
              {activeSystemSubTab === 'architecture' && (
                <MeshArchitectureView
                  models={liveModels}
                  defaultQuery={
                    chatTurns[chatTurns.length - 1]?.question ?? initialLiveQuestion
                  }
                  customStoredSignatures={customStoredSignatures}
                  priorDampContext={latestChatDampContext}
                  liveAwareness={extractAwarenessCognitiveContext(awarenessState)}
                  onInspectInMesh={(meshId, word, query) =>
                    handleInspectCrossMesh(meshId, word, query)
                  }
                />
              )}

              {activeSystemSubTab === 'connectivity' && (
                <DefinitionConnectivityView
                  baseModels={baseModelsMap}
                  liveModels={liveModels}
                  onWeaveLinks={handleWeaveDiscoveredLinks}
                  onInspectInMesh={(meshId, word) => handleInspectCrossMesh(meshId, word)}
                  onAskComplexQuestion={handleAskComplexQuestion}
                  filtersPortalTarget={systemFiltersSlot}
                  detailPortalTarget={systemDetailSlot}
                />
              )}

              {activeSystemSubTab === 'primitives' && (
                <RelationalPrimitivesView
                  model={activeModel}
                  selectedWord={activeSelectedWord}
                  onSelectWord={setActiveSelectedWord}
                  onInspectInMesh={inspectInActiveMesh}
                />
              )}

              {activeSystemSubTab === 'matrix' && (
                <ExponentialMatrixView
                  model={activeModel}
                  selectedWord={activeSelectedWord}
                  onSelectWord={setActiveSelectedWord}
                  onInspectInMesh={inspectInActiveMesh}
                  maxOrder={maxOrder}
                  alpha={alpha}
                />
              )}

              {activeSystemSubTab === 'compare' && (
                <SignatureCompareView
                  model={activeModel}
                  wordA={activeSelectedWord}
                  wordB={activeFallbackCompare}
                  onChangeWordA={setActiveSelectedWord}
                  onChangeWordB={(w) => setActiveCompareWord(w)}
                  maxOrder={maxOrder}
                />
              )}

              {activeSystemSubTab === 'correlations' && (
                <CorrelatedMappingView
                  mappings={correlatedMappings}
                  domainSummaries={correlatedDomainSummaries}
                  onInspectInMesh={(meshId, word) => handleInspectCrossMesh(meshId, word)}
                  filtersPortalTarget={systemFiltersSlot}
                  detailPortalTarget={systemDetailSlot}
                />
              )}

              {activeSystemSubTab === 'studio' && (
                <LexiconStudioView
                  words={words}
                  model={model}
                  onUpdateDefinition={handleUpdateDefinition}
                  onAddWord={handleAddWord}
                  onResetLexicon={handleResetLexicon}
                  onInspectInMesh={inspectInDefinitionalMesh}
                />
              )}
          </div>
        )}

        {activeView === 'chat' && (
          <ChatView
            turns={chatTurns}
            selectedTurnId={selectedChatTurnId}
            onSelectTurn={setSelectedChatTurnId}
            draftInput={chatDraftInput}
            onChangeDraftInput={setChatDraftInput}
            onSendMessage={handleSendChatMessage}
            onClearChat={handleClearChat}
            targetModel={model}
            systemModel={systemModel}
            onInspectDefinitionalWord={inspectInDefinitionalMesh}
            onInspectSystemWord={inspectInSystemMesh}
            onInspectBehaviorWord={inspectInBehaviorsMesh}
            onInspectIdentityWord={inspectInIdentityMesh}
            onInspectSpeechWord={inspectInSpeechMesh}
            onInspectDampWord={inspectInDampMesh}
            onInspectAudioWord={inspectInAudioMesh}
            awarenessState={awarenessState}
            realizedNodalEdges={realizedNodalEdges}
            crossMeshConnections={crossMeshConnections}
            connectionInsights={connectionInsights}
            totalCrossMeshCount={realizedBundle.totalCrossMeshCount}
            totalConnectionInsightsCount={realizedBundle.totalInsightCount}
            isAwarenessActive={isAwarenessActive}
            onToggleAwarenessActive={() => setIsAwarenessActive((v) => !v)}
            onCommitRealizedConnection={handleCommitRealizedConnection}
            onRequestPartsWhole={(turnId, q, anchors) =>
              void requestPartsWholeDecomposition(turnId, q, anchors)
            }
            aspectsPortalTarget={chatAspectsSlot}
          />
        )}
      </main>
    </div>
  );
}
