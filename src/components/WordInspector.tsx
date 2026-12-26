import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, GitCompare } from 'lucide-react';
import { ASPECT_META, ASPECT_ORDER, POS_META, POS_ORDER } from '../data/closedLexicon';
import { SYSTEM_CATEGORY_META } from '../data/systemLexicon';
import { BEHAVIOR_CATEGORY_META } from '../data/behaviorsLexicon';
import { IDENTITY_CATEGORY_META } from '../data/identityLexicon';
import { SPEECH_CATEGORY_META } from '../data/speechLexicon';
import { DAMP_CATEGORY_META } from '../data/dampLexicon';
import { AUDIO_CATEGORY_META } from '../data/audioLexicon';
import { tokenizeDefinition } from '../engine/relationalMath';
import { DEPENDENCY_DIM_META, PRIMITIVE_META } from '../engine/relationalPrimitives';
import { getDefinitionalWordBehaviorsInsight } from '../engine/behaviorsEngine';
import { getMethodBindingsForNode } from '../engine/proceduralMethodsRegistry';
import {
  CORRELATED_DOMAIN_META,
  CORRELATED_KNOWLEDGE_CORPUS,
  CorrelatedKnowledgeEntry,
} from '../data/correlatedKnowledgeCorpus';
import { findCorrelatedKnowledgeForAnchors } from '../engine/correlatedConnectionEngine';
import { AspectType, RelationalMeshModel, RelationalPrimitiveId } from '../types/lexicon';
import {
  AudioProbeResult,
  AudioWordMeta,
  BehaviorNodeMeta,
  BehaviorProbeResult,
  ConnectionInsight,
  CrossMeshConnection,
  DampProbeResult,
  DampWordMeta,
  IdentityProbeResult,
  IdentityWordMeta,
  NexusMeshId,
  RelationshipNodeMeta,
  RelationshipProbeResult,
  SpeechProbeResult,
  SpeechWordMeta,
  StoredOperationSignature,
  SystemWordMeta,
} from '../types/system';
import { FlowInquiryPanel } from './FlowInquiryPanel';
import { SignatureGlyph } from './SignatureGlyph';
import { BehaviorsInspectorPanel } from './BehaviorsMeshView';
import { RelationshipsInspectorPanel } from './RelationshipsMeshView';
import { IdentityInspectorPanel } from './IdentityMeshView';
import { SpeechInspectorPanel } from './SpeechMeshView';
import { DampInspectorPanel } from './DampMeshView';
import { AudioInspectorPanel } from './AudioInspectorPanel';
import { GradualInversionPanel } from './GradualInversionPanel';
import { LexiconBrowserPanel, MeshControlsPanel } from './MeshControlPanels';
import { useTheme } from '../theme/themeConfig';

interface WordInspectorProps {
  model: RelationalMeshModel;
  selectedWord: string;
  compareWord: string | null;
  focusedAspect: AspectType | null;
  maxOrder: number;
  alpha: number;
  onSelectWord: (word: string) => void;
  onSetCompareWord: (word: string | null) => void;
  onToggleFocusedAspect: (aspect: AspectType | null) => void;
  onOpenCompareView: () => void;
  onOpenPrimitivesView: () => void;
  systemMetaMap?: Record<string, SystemWordMeta>;
  behaviorsMetaMap?: Record<string, BehaviorNodeMeta>;
  behaviorsInspection?: {
    definitionalModel: RelationalMeshModel;
    systemModel: RelationalMeshModel;
    storedSignatures: StoredOperationSignature[];
    probeResult: BehaviorProbeResult;
    onInspectDefinitionalWord: (word: string) => void;
    onInspectSystemWord: (word: string) => void;
    onStoreSignatureFromWord: (word: string) => void;
  };
  onInspectBehaviorWord?: (word: string) => void;
  onStoreDefinitionalSignature?: (word: string) => void;
  identityMetaMap?: Record<string, IdentityWordMeta>;
  identityInspection?: {
    definitionalModel: RelationalMeshModel;
    systemModel: RelationalMeshModel;
    behaviorsModel: RelationalMeshModel;
    probeResult: IdentityProbeResult;
    onInspectDefinitionalWord: (word: string) => void;
    onInspectSystemWord: (word: string) => void;
    onInspectBehaviorWord: (word: string) => void;
    onInspectSpeechWord: (word: string, question?: string) => void;
  };
  onInspectIdentityWord?: (word: string, query?: string) => void;
  speechMetaMap?: Record<string, SpeechWordMeta>;
  speechInspection?: {
    definitionalModel: RelationalMeshModel;
    systemModel: RelationalMeshModel;
    behaviorsModel: RelationalMeshModel;
    probeResult: SpeechProbeResult;
    onInspectDefinitionalWord: (word: string) => void;
    onInspectSystemWord: (word: string) => void;
    onInspectBehaviorWord: (word: string) => void;
  };
  onInspectSpeechWord?: (word: string, question?: string) => void;
  dampMetaMap?: Record<string, DampWordMeta>;
  dampInspection?: {
    probeResult: DampProbeResult;
    onInspectDefinitionalWord: (word: string) => void;
    onInspectSystemWord: (word: string) => void;
    onInspectBehaviorWord: (word: string) => void;
    onInspectIdentityWord: (word: string, query?: string) => void;
    onInspectSpeechWord: (word: string, query?: string) => void;
  };
  audioMetaMap?: Record<string, AudioWordMeta>;
  audioInspection?: {
    probeResult: AudioProbeResult;
  };
  relationshipsMetaMap?: Record<string, RelationshipNodeMeta>;
  relationshipsInspection?: {
    probeResult: RelationshipProbeResult | null;
    onJumpToMeshNode: (meshId: 'system' | 'behaviors' | 'definitional' | 'identity' | 'speech' | 'damp' | 'audio', node: string) => void;
  };
  headerTitle?: string;
  onChangeMaxOrder: (val: number) => void;
  onChangeAlpha: (val: number) => void;
  activeAspects: Set<AspectType>;
  onToggleAspect: (aspect: AspectType) => void;
  showFundamentalEdges: boolean;
  onToggleFundamentalEdges: () => void;
  showExponentialArcs: boolean;
  onToggleExponentialArcs: () => void;
  exponentialThreshold: number;
  onChangeExponentialThreshold: (val: number) => void;
  crossMeshConnections?: CrossMeshConnection[];
  connectionInsights?: ConnectionInsight[];
  onInspectCrossMesh?: (meshId: NexusMeshId, word: string) => void;
  embedded?: boolean;
}

export const WordInspector: React.FC<WordInspectorProps> = ({
  model,
  selectedWord,
  compareWord,
  focusedAspect,
  maxOrder,
  alpha,
  onSelectWord,
  onSetCompareWord,
  onToggleFocusedAspect,
  onOpenCompareView,
  onOpenPrimitivesView,
  systemMetaMap,
  behaviorsMetaMap,
  behaviorsInspection,
  onInspectBehaviorWord,
  onStoreDefinitionalSignature,
  identityMetaMap,
  identityInspection,
  onInspectIdentityWord,
  speechMetaMap,
  speechInspection,
  onInspectSpeechWord: _onInspectSpeechWord,
  dampMetaMap,
  dampInspection,
  audioMetaMap,
  audioInspection,
  relationshipsMetaMap,
  relationshipsInspection,
  headerTitle = 'Closed Word Set',
  onChangeMaxOrder,
  onChangeAlpha,
  activeAspects,
  onToggleAspect,
  showFundamentalEdges,
  onToggleFundamentalEdges,
  showExponentialArcs,
  onToggleExponentialArcs,
  exponentialThreshold,
  onChangeExponentialThreshold,
  crossMeshConnections = [],
  connectionInsights = [],
  onInspectCrossMesh,
  embedded = false,
}) => {
  const { readableColor } = useTheme();
  const meshMode: NexusMeshId = audioInspection
    ? 'audio'
    : dampInspection
    ? 'damp'
    : identityInspection
    ? 'identity'
    : speechInspection
    ? 'speech'
    : relationshipsInspection
    ? 'relationships'
    : behaviorsInspection
    ? 'behaviors'
    : systemMetaMap
    ? 'system'
    : 'definitional';

  const [inspectorTab, setInspectorTab] = useState<
    | 'telemetry'
    | 'primitives'
    | 'inversion'
    | 'flow'
    | 'reasoning'
    | 'relations'
    | 'reality'
    | 'syntax'
    | 'damp'
    | 'linear'
    | 'lexicon'
    | 'controls'
  >(
    meshMode === 'audio'
      ? 'linear'
      : meshMode === 'damp'
      ? 'damp'
      : meshMode === 'identity'
      ? 'reality'
      : meshMode === 'speech'
      ? 'syntax'
      : meshMode === 'relationships'
      ? 'relations'
      : meshMode === 'behaviors'
      ? 'reasoning'
      : 'telemetry'
  );
  const [relianceTab, setRelianceTab] = useState<'primitives' | 'dependents'>('primitives');
  const [expandedPrimitive, setExpandedPrimitive] = useState<RelationalPrimitiveId | null>(null);

  const prevMeshModeRef = useRef(meshMode);

  useEffect(() => {
    const modeChanged = prevMeshModeRef.current !== meshMode;
    prevMeshModeRef.current = meshMode;

    if (!modeChanged) return;

    setInspectorTab((current) => {
      if (current === 'linear' && meshMode !== 'audio') return 'telemetry';
      if (current === 'damp' && meshMode !== 'damp') return 'telemetry';
      if (current === 'reality' && meshMode !== 'identity') return 'telemetry';
      if (current === 'syntax' && meshMode !== 'speech') return 'telemetry';
      if (current === 'relations' && meshMode !== 'relationships') return 'telemetry';
      if (current === 'reasoning' && meshMode !== 'behaviors') return 'telemetry';
      if (current === 'flow' && meshMode !== 'definitional') return 'telemetry';
      return current;
    });
  }, [meshMode]);

  const wordObj = model.wordMap[selectedWord];
  const sig = model.signatures[selectedWord];
  const compareSig = compareWord ? model.signatures[compareWord] : undefined;
  const sysMeta = systemMetaMap?.[selectedWord];
  const bMeta = behaviorsMetaMap?.[selectedWord];
  const rMeta = relationshipsMetaMap?.[selectedWord];
  const idMeta = identityMetaMap?.[selectedWord];
  const sMeta = speechMetaMap?.[selectedWord];
  const dMeta = dampMetaMap?.[selectedWord];
  const aMeta = audioMetaMap?.[selectedWord];
  const boundProceduralMethods = useMemo(
    () => getMethodBindingsForNode(meshMode, selectedWord),
    [meshMode, selectedWord]
  );

  const definitionalBehaviorsInsight = useMemo(() => {
    if (
      systemMetaMap ||
      behaviorsInspection ||
      relationshipsInspection ||
      identityInspection ||
      speechInspection ||
      dampInspection ||
      audioInspection ||
      !sig
    ) {
      return null;
    }
    return getDefinitionalWordBehaviorsInsight(selectedWord, model);
  }, [
    systemMetaMap,
    behaviorsInspection,
    relationshipsInspection,
    identityInspection,
    speechInspection,
    dampInspection,
    audioInspection,
    sig,
    selectedWord,
    model,
  ]);

  const correlatedEntriesForNode = useMemo<CorrelatedKnowledgeEntry[]>(() => {
    if (meshMode === 'definitional') {
      return findCorrelatedKnowledgeForAnchors([selectedWord], 3).map((m) => m.entry);
    }
    return CORRELATED_KNOWLEDGE_CORPUS.filter((entry) =>
      entry.meshProjections.some(
        (p) =>
          p.meshId === meshMode &&
          (p.sourceWord === selectedWord || p.targetWord === selectedWord)
      )
    ).slice(0, 3);
  }, [meshMode, selectedWord]);

  if (!wordObj || !sig) return null;

  const posMeta = POS_META[wordObj.pos];
  const tokens = tokenizeDefinition(wordObj.definition);

  const separationDelta = sig.overallSeparation - sig.fundamentalSeparation;
  const posCouplings = POS_ORDER.flatMap((srcPos) =>
    POS_ORDER.map((tgtPos) => ({
      key: `${srcPos}->${tgtPos}`,
      label: `${POS_META[srcPos].short}→${POS_META[tgtPos].short}`,
      srcColor: POS_META[srcPos].color,
      tgtColor: POS_META[tgtPos].color,
      value: sig.posPairCoupling[`${srcPos}->${tgtPos}`] ?? 0,
    }))
  )
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);

  const maxCoupling = Math.max(0.001, ...posCouplings.map((c) => c.value));

  return (
    <aside
      className={
        embedded
          ? 'w-full flex-1 min-h-0 bg-[var(--bg-surface)] flex flex-col overflow-hidden'
          : 'w-[420px] shrink-0 border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-col h-full overflow-hidden'
      }
    >
      {/* Closed Lexicon Closure Summary */}
      <div className="px-4 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0 text-xs">
          <span className="font-medium text-[var(--text-primary)] truncate">{headerTitle}</span>
          <span className="text-[var(--text-muted)]" aria-hidden="true">·</span>
          <span className="font-mono tabular-nums text-[11px] text-[var(--accent-text)] shrink-0">
            {model.closure.closurePercent.toFixed(1)}% closed
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] font-mono tabular-nums text-[var(--text-secondary)] shrink-0">
          <span>{model.closure.totalWords}w</span>
          <span aria-hidden="true">·</span>
          <span>
            {model.edges.length}a
            {(() => {
              const aiCount = model.edges.reduce((acc, e) => acc + (e.isAiRealized ? 1 : 0), 0);
              return aiCount > 0 ? (
                <span className="text-[var(--tone-fuchsia)] ml-1" title="AI-realized nodal connections in this mesh">
                  (+{aiCount} AI)
                </span>
              ) : null;
            })()}
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-[var(--text-muted)]">{model.global.globalSignatureCode}</span>
        </div>
      </div>

      {/* Header & Interactive Circular Definition */}
      <div className="p-4 border-b border-[var(--border-subtle)]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-baseline gap-2.5">
              <h2 className="text-xl font-semibold text-[var(--text-primary)] tracking-tight">
                {wordObj.word}
              </h2>
              <span className="text-xs font-mono" style={{ color: readableColor(posMeta.color) }}>
                {posMeta.label}
              </span>
              <span className="text-[var(--text-muted)]">·</span>
              <span className="text-xs font-mono text-[var(--text-secondary)]">{sig.signatureCode}</span>
            </div>
            <div className="mt-0.5 text-[11px] font-mono tabular-nums text-[var(--text-secondary)]">
              Equilibrium: {(sig.stationaryCentrality * 100).toFixed(2)}% · Out Flux:{' '}
              {sig.exponentialOutFlux.toFixed(3)} · In Reliance:{' '}
              {sig.exponentialInReliance.toFixed(3)}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (compareWord && compareWord !== selectedWord) {
                onOpenCompareView();
              } else {
                const fallback =
                  sig.nearestNeighborFundamental !== selectedWord
                    ? sig.nearestNeighborFundamental
                    : model.words.find((w) => w.word !== selectedWord)?.word ?? selectedWord;
                onSetCompareWord(fallback);
                onOpenCompareView();
              }
            }}
            className="theme-btn-secondary px-2.5 py-1.5 text-[11px] font-medium flex items-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap"
            title="Compare relational signatures"
          >
            <GitCompare className="w-3.5 h-3.5 text-[var(--accent-text)]" />
            Compare
          </button>
        </div>

        {/* Clickable Closed-Set Definition */}
        <div className="mt-3 pt-3 border-t border-[var(--border-subtle)]">
          <div className="text-[11px] text-[var(--text-secondary)] mb-1.5">
            Closed Circular Definition (click any word to traverse)
          </div>
          <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-1 text-sm leading-relaxed">
            {tokens.map((tok, idx) => {
              const target = model.wordMap[tok];
              if (!target) {
                return (
                  <span key={`${tok}-${idx}`} className="text-[var(--tone-rose)] font-mono text-xs">
                    {tok}?
                  </span>
                );
              }
              const tColor = POS_META[target.pos].color;
              return (
                <button
                  key={`${tok}-${idx}`}
                  type="button"
                  onClick={() => onSelectWord(tok)}
                  className="hover:bg-[var(--bg-elevated)] px-1 rounded-[var(--radius-control)] transition-colors cursor-pointer border-b"
                  style={{
                    color: 'var(--text-primary)',
                    borderBottomColor: tColor,
                  }}
                >
                  {tok}
                </button>
              );
            })}
          </div>

          {sysMeta && (
            <div className="mt-2.5 pt-2 border-t border-[var(--border-subtle)] space-y-1">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-medium text-[var(--accent-text)]">{sysMeta.role}</span>
                <span
                  className="font-mono text-[10px]"
                  style={{ color: readableColor(SYSTEM_CATEGORY_META[sysMeta.category].color) }}
                >
                  {SYSTEM_CATEGORY_META[sysMeta.category].label}
                </span>
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] leading-snug">{sysMeta.linguisticRule}</p>
            </div>
          )}

          {bMeta && (
            <div className="mt-2.5 pt-2 border-t border-[var(--border-subtle)] space-y-1">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-medium text-[var(--accent-text)]">{bMeta.role}</span>
                <span
                  className="font-mono text-[10px]"
                  style={{ color: readableColor(BEHAVIOR_CATEGORY_META[bMeta.category].color) }}
                >
                  {BEHAVIOR_CATEGORY_META[bMeta.category].label}
                </span>
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] leading-snug">{bMeta.reasoningRule}</p>
            </div>
          )}

          {idMeta && (
            <div className="mt-2.5 pt-2 border-t border-[var(--border-subtle)] space-y-1">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-medium text-[var(--tone-rose)]">{idMeta.role}</span>
                <span
                  className="font-mono text-[10px]"
                  style={{ color: readableColor(IDENTITY_CATEGORY_META[idMeta.category].color) }}
                >
                  {IDENTITY_CATEGORY_META[idMeta.category].label}
                </span>
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] leading-snug">
                {idMeta.objectiveInvariant}
              </p>
              <p className="text-[11px] text-[var(--tone-rose)] leading-snug italic">
                "{idMeta.subjectiveExpression}"
              </p>
            </div>
          )}

          {sMeta && (
            <div className="mt-2.5 pt-2 border-t border-[var(--border-subtle)] space-y-1">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-medium text-[var(--accent-text)]">{sMeta.role}</span>
                <span
                  className="font-mono text-[10px]"
                  style={{ color: readableColor(SPEECH_CATEGORY_META[sMeta.category].color) }}
                >
                  {SPEECH_CATEGORY_META[sMeta.category].label}
                </span>
              </div>
              <p className="text-[11px] font-mono text-[var(--tone-amber)] leading-snug">
                {sMeta.outputRule}
              </p>
            </div>
          )}

          {dMeta && (
            <div className="mt-2.5 pt-2 border-t border-[var(--border-subtle)] space-y-1">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-medium text-[var(--tone-sky)]">{dMeta.role}</span>
                <span
                  className="font-mono text-[10px]"
                  style={{ color: readableColor(DAMP_CATEGORY_META[dMeta.category].color) }}
                >
                  {DAMP_CATEGORY_META[dMeta.category].label} · r{dMeta.acyclicRank}
                </span>
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] leading-snug">{dMeta.modulationRule}</p>
            </div>
          )}

          {aMeta && (
            <div className="mt-2.5 pt-2 border-t border-[var(--border-subtle)] space-y-1">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-medium text-[var(--tone-emerald)]">{aMeta.role}</span>
                <span
                  className="font-mono text-[10px]"
                  style={{ color: readableColor(AUDIO_CATEGORY_META[aMeta.category].color) }}
                >
                  {AUDIO_CATEGORY_META[aMeta.category].label} · {aMeta.linearBehavior}
                </span>
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] leading-snug">
                {aMeta.timePrinciple}
              </p>
            </div>
          )}

          {(() => {
            const aiEdgesForNode = model.edges.filter(
              (e) => e.isAiRealized && (e.source === selectedWord || e.target === selectedWord)
            );
            const crossForNode = crossMeshConnections.filter(
              (cm) =>
                (cm.sourceMesh === meshMode && cm.sourceWord === selectedWord) ||
                (cm.targetMesh === meshMode && cm.targetWord === selectedWord)
            );
            const insightsForNode = connectionInsights.filter(
              (ins) =>
                (ins.sourceMesh === meshMode && ins.sourceWord === selectedWord) ||
                (ins.targetMesh === meshMode && ins.targetWord === selectedWord)
            );
            if (aiEdgesForNode.length === 0 && crossForNode.length === 0) return null;
            return (
              <div className="mt-2.5 pt-2 border-t border-[var(--border-subtle)] space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                  <span className="text-[var(--tone-fuchsia)]">AI-Realized Nodal &amp; Cross-Mesh</span>
                  <span className="text-[var(--text-muted)] tabular-nums">
                    {aiEdgesForNode.length} nodal
                    {crossForNode.length > 0 ? ` · ${crossForNode.length} cross` : ''}
                  </span>
                </div>
                <div className="space-y-1 max-h-36 overflow-y-auto pr-0.5">
                  {aiEdgesForNode.slice(-5).reverse().map((edge) => {
                    const isOutgoing = edge.source === selectedWord;
                    const peer = isOutgoing ? edge.target : edge.source;
                    return (
                      <button
                        key={edge.id}
                        type="button"
                        onClick={() => onSelectWord(peer)}
                        title={edge.insightDetail ?? edge.realizedReason}
                        className="w-full text-left px-2 py-1 rounded-[var(--radius-control)] bg-[var(--bg-canvas)] border border-[var(--tone-fuchsia-border)] hover:border-[var(--tone-fuchsia)] transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                          <span className="text-[var(--text-primary)] truncate">
                            {isOutgoing ? (
                              <>
                                {edge.source} → <span className="text-[var(--tone-fuchsia)]">{edge.target}</span>
                              </>
                            ) : (
                              <>
                                <span className="text-[var(--tone-fuchsia)]">{edge.source}</span> → {edge.target}
                              </>
                            )}
                          </span>
                          <span className="text-[10px] shrink-0" style={{ color: readableColor(ASPECT_META[edge.aspect].color) }}>
                            {edge.aspect}
                            {edge.realizedPrimitiveId ? ` · ${edge.realizedPrimitiveId}` : ''}
                          </span>
                        </div>
                        {(edge.insightDetail || edge.realizedReason) && (
                          <div className="text-[10px] text-[var(--text-secondary)] truncate">
                            {edge.insightDetail ?? edge.realizedReason}
                          </div>
                        )}
                      </button>
                    );
                  })}
                  {crossForNode.slice(-4).reverse().map((cm) => {
                    const isSrc = cm.sourceMesh === meshMode && cm.sourceWord === selectedWord;
                    const remoteMesh = isSrc ? cm.targetMesh : cm.sourceMesh;
                    const remoteWord = isSrc ? cm.targetWord : cm.sourceWord;
                    return (
                      <button
                        key={cm.id}
                        type="button"
                        onClick={() => onInspectCrossMesh?.(remoteMesh, remoteWord)}
                        title={cm.insightDetail}
                        className="w-full text-left px-2 py-1 rounded-[var(--radius-control)] bg-[var(--bg-canvas)] border border-[var(--accent-border)] hover:border-[var(--accent)] transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                          <span className="text-[var(--accent-text)] truncate">
                            ↔ {remoteMesh}:{remoteWord}
                          </span>
                          <span className="text-[10px] text-[var(--tone-amber)] shrink-0">
                            {cm.origin} · {(cm.resonanceScore * 100).toFixed(0)}%
                          </span>
                        </div>
                        <div className="text-[10px] text-[var(--text-secondary)] truncate">
                          {cm.insightDetail}
                        </div>
                      </button>
                    );
                  })}
                </div>
                {insightsForNode.length > 0 && (
                  <div className="p-1.5 bg-[var(--bg-canvas)] border border-[var(--tone-amber-border)] rounded-[var(--radius-control)] text-[10px] text-[var(--text-primary)] leading-snug">
                    <span className="font-mono text-[var(--tone-amber)]">Latest Insight: </span>
                    {insightsForNode[insightsForNode.length - 1].meaningInsight}
                  </div>
                )}
              </div>
            );
          })()}

          {correlatedEntriesForNode.length > 0 && (
            <div className="mt-2.5 pt-2 border-t border-[var(--border-subtle)] space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                <span className="text-[var(--accent-text)]">Correlated Domain Mapping</span>
                <span className="text-[var(--text-muted)] tabular-nums">
                  {correlatedEntriesForNode.length} law{correlatedEntriesForNode.length === 1 ? '' : 's'}
                </span>
              </div>
              <div className="space-y-1 max-h-40 overflow-y-auto pr-0.5">
                {correlatedEntriesForNode.map((entry) => {
                  const dMeta = CORRELATED_DOMAIN_META[entry.domain];
                  const pair =
                    entry.definitionalPairs.find(
                      (p) => p.source === selectedWord || p.target === selectedWord
                    ) ?? entry.definitionalPairs[0];
                  const proj = entry.meshProjections.find(
                    (p) => p.meshId === meshMode && (p.sourceWord === selectedWord || p.targetWord === selectedWord)
                  );
                  return (
                    <div
                      key={entry.id}
                      className="p-2 rounded-[var(--radius-control)] bg-[var(--bg-canvas)] border border-[var(--border-subtle)] space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                        <span className="truncate font-semibold" style={{ color: readableColor(dMeta.color) }}>
                          {entry.title}
                        </span>
                        <span className="text-[var(--text-muted)] shrink-0">{dMeta.shortLabel}</span>
                      </div>
                      {pair && (
                        <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                          <button
                            type="button"
                            onClick={() => {
                              const nextDef =
                                pair.source === selectedWord ? pair.target : pair.source;
                              if (meshMode === 'definitional') onSelectWord(nextDef);
                              else onInspectCrossMesh?.('definitional', nextDef);
                            }}
                            className="text-[var(--accent-text)] hover:underline cursor-pointer truncate"
                          >
                            def:{pair.source} ↔ {pair.target}
                          </button>
                          <span className="text-[10px] text-[var(--text-secondary)] shrink-0">
                            {pair.relationLabel}
                          </span>
                        </div>
                      )}
                      {proj && (
                        <div className="text-[10px] text-[var(--tone-emerald)] font-mono truncate">
                          {proj.meshId}:{proj.sourceWord} → {proj.targetWord} · {proj.mechanism}
                        </div>
                      )}
                      {!proj && pair && (
                        <div className="text-[10px] text-[var(--text-secondary)] leading-snug">
                          {pair.scientificPrinciple}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {boundProceduralMethods.length > 0 && (
            <div className="mt-2.5 pt-2 border-t border-[var(--border-subtle)] space-y-1">
              <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                <span className="text-[var(--tone-emerald)]">Programmatic Methods</span>
                <span className="text-[var(--text-muted)] tabular-nums">
                  {boundProceduralMethods.length} bound
                </span>
              </div>
              <div className="space-y-1">
                {boundProceduralMethods.map((m) => (
                  <div
                    key={`${m.moduleFile}:${m.methodName}`}
                    className="text-[11px] leading-snug text-[var(--text-primary)]"
                  >
                    <span className="font-mono text-[var(--accent-text)]">{m.methodName}()</span>{' '}
                    <span className="text-[var(--text-muted)] font-mono text-[10px]">
                      · {m.category}
                    </span>
                    <div className="text-[10px] text-[var(--text-secondary)]">{m.summary}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Inspector Mode Switcher */}
      <div className="px-4 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] shrink-0">
        <div className="flex items-center gap-1 p-0.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] overflow-x-auto">
          {audioInspection && (
            <button
              type="button"
              onClick={() => setInspectorTab('linear')}
              className={`flex-1 px-1.5 py-1 text-[11px] font-medium rounded-[var(--radius-control)] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                inspectorTab === 'linear'
                  ? 'bg-[#2DD4BF22] text-[#2DD4BF]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Linear
            </button>
          )}
          {dampInspection && (
            <button
              type="button"
              onClick={() => setInspectorTab('damp')}
              className={`flex-1 px-1.5 py-1 text-[11px] font-medium rounded-[var(--radius-control)] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                inspectorTab === 'damp'
                  ? 'bg-[var(--tone-sky-soft)] text-[var(--tone-sky)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Modulate
            </button>
          )}
          {identityInspection && (
            <button
              type="button"
              onClick={() => setInspectorTab('reality')}
              className={`flex-1 px-1.5 py-1 text-[11px] font-medium rounded-[var(--radius-control)] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                inspectorTab === 'reality'
                  ? 'bg-[var(--tone-rose-soft)] text-[var(--tone-rose)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Reality
            </button>
          )}
          {speechInspection && (
            <button
              type="button"
              onClick={() => setInspectorTab('syntax')}
              className={`flex-1 px-1.5 py-1 text-[11px] font-medium rounded-[var(--radius-control)] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                inspectorTab === 'syntax'
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Syntax
            </button>
          )}
          {relationshipsInspection && (
            <button
              type="button"
              onClick={() => setInspectorTab('relations')}
              className={`flex-1 px-1.5 py-1 text-[11px] font-medium rounded-[var(--radius-control)] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                inspectorTab === 'relations'
                  ? 'bg-[#EC489922] text-[#EC4899]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Coupling
            </button>
          )}
          {behaviorsInspection && (
            <button
              type="button"
              onClick={() => setInspectorTab('reasoning')}
              className={`flex-1 px-1.5 py-1 text-[11px] font-medium rounded-[var(--radius-control)] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                inspectorTab === 'reasoning'
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Reasoning
            </button>
          )}
          <button
            type="button"
            onClick={() => setInspectorTab('telemetry')}
            className={`flex-1 px-1.5 py-1 text-[11px] font-medium rounded-[var(--radius-control)] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              inspectorTab === 'telemetry'
                ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Signature
          </button>
          <button
            type="button"
            onClick={() => setInspectorTab('primitives')}
            className={`flex-1 px-1.5 py-1 text-[11px] font-medium rounded-[var(--radius-control)] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              inspectorTab === 'primitives'
                ? 'bg-[var(--tone-violet-soft)] text-[var(--tone-violet)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Primitives
          </button>
          <button
            type="button"
            onClick={() => setInspectorTab('inversion')}
            className={`flex-1 px-1.5 py-1 text-[11px] font-medium rounded-[var(--radius-control)] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              inspectorTab === 'inversion'
                ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Inversion
          </button>
          {!systemMetaMap &&
            !behaviorsInspection &&
            !relationshipsInspection &&
            !identityInspection &&
            !speechInspection &&
            !dampInspection &&
            !audioInspection && (
              <button
                type="button"
                onClick={() => setInspectorTab('flow')}
                className={`flex-1 px-1.5 py-1 text-[11px] font-medium rounded-[var(--radius-control)] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  inspectorTab === 'flow'
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Ask Flow
              </button>
            )}
          <button
            type="button"
            onClick={() => setInspectorTab('lexicon')}
            className={`flex-1 px-1.5 py-1 text-[11px] font-medium rounded-[var(--radius-control)] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              inspectorTab === 'lexicon'
                ? 'bg-[var(--bg-elevated)] text-[var(--accent-text)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Lexicon
          </button>
          <button
            type="button"
            onClick={() => setInspectorTab('controls')}
            className={`flex-1 px-1.5 py-1 text-[11px] font-medium rounded-[var(--radius-control)] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              inspectorTab === 'controls'
                ? 'bg-[var(--tone-amber-soft)] text-[var(--tone-amber)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Controls
          </button>
        </div>
      </div>

      {inspectorTab === 'lexicon' ? (
        <LexiconBrowserPanel
          model={model}
          selectedWord={selectedWord}
          onSelectWord={onSelectWord}
        />
      ) : inspectorTab === 'controls' ? (
        <MeshControlsPanel
          maxOrder={maxOrder}
          onChangeMaxOrder={onChangeMaxOrder}
          alpha={alpha}
          onChangeAlpha={onChangeAlpha}
          activeAspects={activeAspects}
          onToggleAspect={onToggleAspect}
          showFundamentalEdges={showFundamentalEdges}
          onToggleFundamentalEdges={onToggleFundamentalEdges}
          showExponentialArcs={showExponentialArcs}
          onToggleExponentialArcs={onToggleExponentialArcs}
          exponentialThreshold={exponentialThreshold}
          onChangeExponentialThreshold={onChangeExponentialThreshold}
        />
      ) : inspectorTab === 'linear' && audioInspection && aMeta ? (
        <div className="flex-1 overflow-y-auto p-4">
          <AudioInspectorPanel
            model={model}
            selectedWord={selectedWord}
            compareWord={compareWord}
            audioMeta={aMeta}
            probeResult={audioInspection.probeResult}
            onSelectWord={onSelectWord}
            onSetCompareWord={onSetCompareWord}
            onInspectCrossMesh={onInspectCrossMesh}
          />
        </div>
      ) : inspectorTab === 'relations' && relationshipsInspection && rMeta ? (
        <div className="flex-1 overflow-y-auto p-4">
          <RelationshipsInspectorPanel
            word={selectedWord}
            meta={rMeta}
            probeResult={relationshipsInspection.probeResult}
            onSelectWord={onSelectWord}
            onJumpToMeshNode={relationshipsInspection.onJumpToMeshNode}
          />
        </div>
      ) : inspectorTab === 'inversion' ? (
        <div className="flex-1 overflow-y-auto p-4">
          <GradualInversionPanel
            model={model}
            focusWord={selectedWord}
            initialAspect={focusedAspect ?? 'causal'}
            maxOrder={maxOrder}
            compact
            onSelectWord={onSelectWord}
            onSetCompareWord={onSetCompareWord}
          />
        </div>
      ) : inspectorTab === 'damp' && dampInspection ? (
        <DampInspectorPanel
          dampModel={model}
          selectedDampWord={selectedWord}
          probeResult={dampInspection.probeResult}
          onSelectDampWord={onSelectWord}
          onInspectDefinitionalWord={dampInspection.onInspectDefinitionalWord}
          onInspectSystemWord={dampInspection.onInspectSystemWord}
          onInspectBehaviorWord={dampInspection.onInspectBehaviorWord}
          onInspectIdentityWord={dampInspection.onInspectIdentityWord}
          onInspectSpeechWord={dampInspection.onInspectSpeechWord}
        />
      ) : inspectorTab === 'reality' && identityInspection ? (
        <IdentityInspectorPanel
          identityModel={model}
          definitionalModel={identityInspection.definitionalModel}
          systemModel={identityInspection.systemModel}
          behaviorsModel={identityInspection.behaviorsModel}
          selectedIdentityWord={selectedWord}
          probeResult={identityInspection.probeResult}
          onSelectIdentityWord={onSelectWord}
          onInspectDefinitionalWord={identityInspection.onInspectDefinitionalWord}
          onInspectSystemWord={identityInspection.onInspectSystemWord}
          onInspectBehaviorWord={identityInspection.onInspectBehaviorWord}
          onInspectSpeechWord={identityInspection.onInspectSpeechWord}
        />
      ) : inspectorTab === 'syntax' && speechInspection ? (
        <SpeechInspectorPanel
          speechModel={model}
          definitionalModel={speechInspection.definitionalModel}
          systemModel={speechInspection.systemModel}
          behaviorsModel={speechInspection.behaviorsModel}
          selectedSpeechWord={selectedWord}
          probeResult={speechInspection.probeResult}
          onSelectSpeechWord={onSelectWord}
          onInspectDefinitionalWord={speechInspection.onInspectDefinitionalWord}
          onInspectSystemWord={speechInspection.onInspectSystemWord}
          onInspectBehaviorWord={speechInspection.onInspectBehaviorWord}
        />
      ) : inspectorTab === 'reasoning' && behaviorsInspection ? (
        <BehaviorsInspectorPanel
          behaviorsModel={model}
          definitionalModel={behaviorsInspection.definitionalModel}
          systemModel={behaviorsInspection.systemModel}
          selectedBehaviorWord={selectedWord}
          storedSignatures={behaviorsInspection.storedSignatures}
          probeResult={behaviorsInspection.probeResult}
          onSelectBehaviorWord={onSelectWord}
          onInspectDefinitionalWord={behaviorsInspection.onInspectDefinitionalWord}
          onInspectSystemWord={behaviorsInspection.onInspectSystemWord}
          onInspectIdentityWord={onInspectIdentityWord}
          onStoreSignatureFromWord={behaviorsInspection.onStoreSignatureFromWord}
        />
      ) : inspectorTab === 'flow' ? (
        <FlowInquiryPanel
          model={model}
          selectedWord={selectedWord}
          onSelectWord={onSelectWord}
          maxOrder={maxOrder}
          alpha={alpha}
        />
      ) : inspectorTab === 'primitives' ? (
        <div className="flex-1 overflow-y-auto">
          <div className="p-4 border-b border-[var(--border-subtle)] space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--tone-violet)]">
                {sig.primitiveExpansion.relationalArchetype}
              </span>
              <button
                type="button"
                onClick={onOpenPrimitivesView}
                className="text-[11px] font-mono text-[var(--accent-text)] hover:underline cursor-pointer"
              >
                Full Calculus →
              </button>
            </div>
            <div className="text-[11px] text-[var(--text-secondary)] font-mono">
              Dominant Basis: {DEPENDENCY_DIM_META[sig.primitiveExpansion.dominantDimension].label}
            </div>
          </div>

          {definitionalBehaviorsInsight && definitionalBehaviorsInsight.governingBehaviors.length > 0 && (
            <div className="p-4 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-xs font-semibold text-[var(--accent-text)]">
                  Behaviors Meta-Signature Insight
                </h3>
                {onStoreDefinitionalSignature && (
                  <button
                    type="button"
                    onClick={() => onStoreDefinitionalSignature(selectedWord)}
                    className="text-[10px] font-mono text-[var(--tone-violet)] hover:underline cursor-pointer"
                  >
                    + Store in Behaviors
                  </button>
                )}
              </div>
              <p className="text-[11px] text-[var(--text-primary)] leading-relaxed">
                {definitionalBehaviorsInsight.higherLevelInsight}
              </p>
              {definitionalBehaviorsInsight.dominantAspectPairs.length > 0 && (
                <div className="space-y-1 pt-1 border-t border-[var(--border-subtle)]">
                  {definitionalBehaviorsInsight.dominantAspectPairs.map((dp) => (
                    <div
                      key={`${dp.from}->${dp.to}`}
                      className="flex items-center justify-between gap-2 text-[10px] font-mono"
                    >
                      <div className="flex items-center gap-1 min-w-0 truncate">
                        <span style={{ color: readableColor(ASPECT_META[dp.from].color) }}>{dp.from}</span>
                        <span className="text-[var(--text-muted)]">→</span>
                        <span style={{ color: readableColor(ASPECT_META[dp.to].color) }}>{dp.to}</span>
                        {dp.sampleTarget && (
                          <button
                            type="button"
                            onClick={() => onSelectWord(dp.sampleTarget!)}
                            className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline truncate cursor-pointer"
                          >
                            ({dp.sampleTarget})
                          </button>
                        )}
                      </div>
                      <span className="tabular-nums text-[var(--text-secondary)] shrink-0">
                        {(dp.share * 100).toFixed(0)}%
                      </span>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {definitionalBehaviorsInsight.governingBehaviors.slice(0, 3).map((gb) => (
                  <button
                    key={gb.behaviorWord}
                    type="button"
                    onClick={() => onInspectBehaviorWord?.(gb.behaviorWord)}
                    className="px-2 py-0.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] rounded-[var(--radius-control)] text-[10px] font-mono text-[var(--accent-text)] cursor-pointer"
                    title={gb.rationale}
                  >
                    {gb.behaviorWord} {(gb.score * 100).toFixed(0)}%
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Synthesized Word Understanding Expansion */}
          <div className="p-4 border-b border-[var(--border-subtle)] space-y-2">
            <h3 className="text-xs font-semibold text-[var(--text-primary)]">
              Expanded Understanding via Primitives
            </h3>
            {sig.primitiveExpansion.expansionInsights.slice(0, 3).map((ins, idx) => (
              <div
                key={idx}
                className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-card)] space-y-1"
              >
                <div
                  className="text-[11px] font-semibold"
                  style={{ color: readableColor(PRIMITIVE_META[ins.primitiveId].color) }}
                >
                  {ins.title}
                </div>
                <p className="text-[11px] text-[var(--text-primary)] leading-relaxed">{ins.statement}</p>
                <div className="text-[10px] font-mono text-[var(--text-muted)]">{ins.evidence}</div>
              </div>
            ))}
          </div>

          {/* 6 Bipolar Polarity Axes */}
          <div className="p-4 border-b border-[var(--border-subtle)] space-y-2.5">
            <h3 className="text-xs font-semibold text-[var(--text-primary)]">
              Bipolar Primitive Polarities
            </h3>
            {sig.primitiveExpansion.polarityAxes.map((ax) => {
              const markerPct = ((ax.balance + 1) / 2) * 100;
              return (
                <div key={ax.id} className="space-y-1">
                  <div className="flex items-center justify-between text-[10px] font-mono text-[var(--text-secondary)]">
                    <span>{ax.leftLabel}</span>
                    <span className="text-[var(--text-muted)]">T={(ax.tension * 100).toFixed(0)}%</span>
                    <span>{ax.rightLabel}</span>
                  </div>
                  <div className="h-1.5 bg-[var(--bg-elevated)] rounded-[var(--radius-control)] relative overflow-hidden">
                    <div className="absolute left-1/2 top-0 bottom-0 w-[1px] bg-[var(--border-strong)]" />
                    <div
                      className="absolute top-0 bottom-0 w-1.5 -ml-[3px] bg-[var(--accent)]"
                      style={{ left: `${markerPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Ranked 12 Computational Relational Primitives */}
          <div className="p-4 space-y-1.5">
            <h3 className="text-xs font-semibold text-[var(--text-primary)] mb-2">
              12 Relational Primitive Fundamentals
            </h3>
            {sig.primitiveExpansion.rankedPrimitives.map((pId) => {
              const prof = sig.primitiveExpansion.primitives[pId];
              const meta = PRIMITIVE_META[pId];
              const isOpen = expandedPrimitive === pId;
              return (
                <div
                  key={pId}
                  className="rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedPrimitive(isOpen ? null : pId)}
                    className="w-full px-2.5 py-1.5 flex items-center justify-between text-xs cursor-pointer hover:bg-[var(--bg-elevated)]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2 h-2 rounded-[var(--radius-control)] shrink-0"
                        style={{ backgroundColor: meta.color }}
                      />
                      <span className="font-medium text-[var(--text-primary)] truncate">{meta.label}</span>
                    </div>
                    <div className="flex items-center gap-2 font-mono tabular-nums text-[10px]">
                      <span className="text-[var(--text-muted)]">p{prof.percentile}</span>
                      <span style={{ color: readableColor(meta.color) }} className="font-semibold w-8 text-right">
                        {(prof.score * 100).toFixed(0)}%
                      </span>
                    </div>
                  </button>

                  {isOpen && (
                    <div className="px-2.5 pb-2.5 pt-1.5 border-t border-[var(--border-subtle)] space-y-2">
                      <p className="text-[11px] text-[var(--text-secondary)] leading-snug">{meta.summary}</p>
                      <div className="space-y-1">
                        {prof.subDimensions.map((sd) => (
                          <div key={sd.key} className="flex items-center justify-between text-[10px] font-mono">
                            <span className="text-[var(--text-primary)] truncate">{sd.label}</span>
                            <span style={{ color: readableColor(meta.color) }}>
                              {(sd.value * 100).toFixed(0)}%
                            </span>
                          </div>
                        ))}
                      </div>
                      {prof.witnesses.length > 0 && (
                        <div className="pt-1 border-t border-[var(--border-subtle)] space-y-1">
                          {prof.witnesses.slice(0, 3).map((wt, wIdx) => (
                            <button
                              key={`${wt.word}-${wIdx}`}
                              type="button"
                              onClick={() => onSelectWord(wt.word)}
                              className="w-full flex items-center justify-between text-[10px] hover:bg-[var(--bg-elevated)] px-1 py-0.5 rounded-[var(--radius-control)] cursor-pointer"
                            >
                              <span style={{ color: readableColor(POS_META[wt.pos].color) }} className="font-semibold">
                                {wt.word}
                              </span>
                              <span className="text-[var(--text-secondary)] truncate mx-2">{wt.role}</span>
                              <span className="font-mono text-[var(--text-muted)]">{wt.weight.toFixed(2)}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto">
      {/* Distinct Overall Relational Signature Glyph */}
      <div className="p-4 border-b border-[var(--border-subtle)]">
        <div className="flex items-baseline justify-between mb-2">
          <h3 className="text-xs font-semibold text-[var(--text-primary)]">
            Fundamental vs. Exponential Overall Signature
          </h3>
          {compareWord && compareWord !== selectedWord && (
            <button
              type="button"
              onClick={() => onSetCompareWord(null)}
              className="text-[11px] font-mono text-[var(--tone-emerald)] hover:underline cursor-pointer"
            >
              vs {compareWord} (clear)
            </button>
          )}
        </div>

        <SignatureGlyph
          pos={wordObj.pos}
          fundamentalHarmonics={sig.fundamentalHarmonics}
          exponentialHarmonics={sig.exponentialHarmonics}
          overallHarmonics={sig.overallHarmonics}
          signatureCode={sig.signatureCode}
          size={236}
          compareOverlay={
            compareSig && compareWord && compareWord !== selectedWord
              ? {
                  label: compareWord,
                  overallHarmonics: compareSig.overallHarmonics,
                  color: '#10B981',
                }
              : undefined
          }
        />

        {/* Exponential Disambiguation Readout */}
        <div className="mt-3 pt-2.5 border-t border-[var(--border-subtle)] grid grid-cols-2 gap-3 text-xs">
          <div>
            <div className="text-[11px] text-[var(--text-secondary)]">Nearest at k=1 (Fundamental)</div>
            <button
              type="button"
              onClick={() => onSelectWord(sig.nearestNeighborFundamental)}
              className="mt-0.5 font-mono tabular-nums text-[var(--text-primary)] hover:text-[var(--accent-text)] cursor-pointer"
            >
              {sig.nearestNeighborFundamental} · d={sig.fundamentalSeparation.toFixed(3)}
            </button>
          </div>
          <div>
            <div className="text-[11px] text-[var(--text-secondary)]">Distinct Overall Separation</div>
            <div className="mt-0.5 font-mono tabular-nums text-[var(--tone-emerald)]">
              {sig.nearestNeighborOverall} · d={sig.overallSeparation.toFixed(3)}{' '}
              <span className="text-[10px] text-[var(--text-secondary)]">
                ({separationDelta >= 0 ? '+' : ''}
                {separationDelta.toFixed(3)})
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* POS-Relative Coupling Signature */}
      <div className="p-4 border-b border-[var(--border-subtle)]">
        <h3 className="text-xs font-semibold text-[var(--text-primary)] mb-2">
          POS-Relative Exponential Couplings
        </h3>
        <div className="space-y-1.5">
          {posCouplings.map((item) => (
            <div key={item.key} className="flex items-center gap-2 text-xs">
              <span className="w-16 font-mono text-[11px] text-[var(--text-primary)] shrink-0">
                {item.label}
              </span>
              <div className="flex-1 h-1.5 bg-[var(--bg-elevated)] rounded-[var(--radius-control)] overflow-hidden">
                <div
                  className="h-full transition-all"
                  style={{
                    width: `${Math.min(100, (item.value / maxCoupling) * 100)}%`,
                    backgroundColor: item.tgtColor,
                  }}
                />
              </div>
              <span className="w-12 text-right font-mono tabular-nums text-[11px] text-[var(--text-secondary)]">
                {item.value.toFixed(3)}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* All-Aspect Exponential Interconnections for this Word */}
      <div className="p-4 border-b border-[var(--border-subtle)]">
        <div className="flex items-baseline justify-between mb-2">
          <h3 className="text-xs font-semibold text-[var(--text-primary)]">
            Word-Aspect Exponential Interconnections
          </h3>
          {focusedAspect && (
            <button
              type="button"
              onClick={() => onToggleFocusedAspect(null)}
              className="text-[10px] font-mono text-[var(--accent-text)] hover:underline cursor-pointer"
            >
              Show All Aspects
            </button>
          )}
        </div>
        <p className="text-[11px] text-[var(--text-secondary)] mb-2.5">
          Click an aspect channel to isolate its exponential interconnections to all other words’ aspects.
        </p>

        <div className="space-y-2">
          {sig.aspectChannels.map((ch) => {
            const meta = ASPECT_META[ch.aspect];
            const isFocused = focusedAspect === ch.aspect;
            const isActiveChannel = ch.fundamentalOut > 0 || ch.exponentialOut > 0.001;
            return (
              <div
                key={ch.aspect}
                className={`rounded-[var(--radius-control)] border transition-colors ${
                  isFocused
                    ? 'bg-[var(--bg-elevated)] border-[var(--border-strong)]'
                    : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onToggleFocusedAspect(isFocused ? null : ch.aspect)}
                  className="w-full px-2.5 py-1.5 flex items-center justify-between text-xs cursor-pointer"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2 h-2 rounded-[var(--radius-control)] shrink-0"
                      style={{ backgroundColor: isActiveChannel ? meta.color : 'var(--border-strong)' }}
                    />
                    <span className="font-medium text-[var(--text-primary)] truncate">
                      {meta.label.split(' / ')[0]}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 font-mono tabular-nums text-[10px] text-[var(--text-secondary)] shrink-0">
                    <span>F:{ch.fundamentalOut.toFixed(2)}</span>
                    <span className="text-[var(--tone-amber)]">Out:{ch.exponentialOut.toFixed(2)}</span>
                    <span className="text-[var(--accent-text)]">In:{ch.exponentialIn.toFixed(2)}</span>
                  </div>
                </button>

                {(isFocused || (focusedAspect === null && ch.topTargets.length > 0 && ch.fundamentalOut > 0)) && (
                  <div className="px-2.5 pb-2 pt-1 border-t border-[var(--border-subtle)] space-y-1">
                    {ch.topTargets.slice(0, isFocused ? 6 : 2).map((t, tIdx) => (
                      <button
                        key={`${t.targetWord}-${t.targetAspect}-${tIdx}`}
                        type="button"
                        onClick={() => onSelectWord(t.targetWord)}
                        className="w-full flex items-center justify-between text-[11px] hover:bg-[var(--bg-elevated)] px-1 py-0.5 rounded-[var(--radius-control)] cursor-pointer"
                      >
                        <span className="flex items-center gap-1 text-[var(--text-primary)] truncate">
                          <span className="text-[var(--text-muted)]">→</span>
                          <span className="font-medium" style={{ color: readableColor(POS_META[t.targetPos].color) }}>
                            {t.targetWord}
                          </span>
                          <span className="text-[var(--text-muted)]">:</span>
                          <span className="font-mono text-[10px]" style={{ color: readableColor(ASPECT_META[t.targetAspect].color) }}>
                            {ASPECT_META[t.targetAspect].label.split(' / ')[0]}
                          </span>
                        </span>
                        <span className="font-mono tabular-nums text-[10px] text-[var(--text-secondary)] shrink-0">
                          {t.exponentialWeight.toFixed(3)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Compact 6x6 Word Aspect-to-Aspect Coupling Grid */}
        <div className="mt-3 pt-2.5 border-t border-[var(--border-subtle)]">
          <div className="text-[11px] text-[var(--text-secondary)] mb-1.5">
            6×6 Aspect-to-Aspect Tensor ({wordObj.word})
          </div>
          <div className="grid grid-cols-7 gap-[2px] font-mono text-[9px] text-center">
            <div />
            {ASPECT_ORDER.map((a) => (
              <div key={a} className="truncate text-[var(--text-muted)]">
                {ASPECT_META[a].label.slice(0, 3)}
              </div>
            ))}
            {ASPECT_ORDER.map((srcA) => {
              const maxCell = Math.max(
                0.01,
                ...ASPECT_ORDER.flatMap((a1) =>
                  ASPECT_ORDER.map((a2) => sig.aspectToAspectMatrix[a1][a2])
                )
              );
              return (
                <React.Fragment key={srcA}>
                  <div className="text-left text-[var(--text-secondary)] truncate pr-1">
                    {ASPECT_META[srcA].label.slice(0, 3)}
                  </div>
                  {ASPECT_ORDER.map((tgtA) => {
                    const val = sig.aspectToAspectMatrix[srcA][tgtA];
                    const intensity = Math.min(0.85, (val / maxCell) * 0.85);
                    return (
                      <div
                        key={tgtA}
                        title={`${wordObj.word}:${srcA} → *:${tgtA} = ${val.toFixed(4)}`}
                        className="h-4 rounded-[2px] flex items-center justify-center tabular-nums text-[8px] text-[var(--text-primary)]"
                        style={{
                          backgroundColor:
                            val < 0.001
                              ? 'var(--bg-canvas)'
                              : `rgba(245, 158, 11, ${Math.max(0.14, intensity).toFixed(2)})`,
                        }}
                      >
                        {val >= 0.01 ? val.toFixed(1) : ''}
                      </div>
                    );
                  })}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>

      {/* Reliant Fundamental Signatures */}
      <div className="p-4 border-b border-[var(--border-subtle)]">
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="text-xs font-semibold text-[var(--text-primary)]">
            Reliant Fundamental Signatures
          </h3>
          <div className="flex items-center gap-1 bg-[var(--bg-canvas)] p-0.5 rounded-[var(--radius-control)] border border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => setRelianceTab('primitives')}
              className={`px-2 py-0.5 text-[10px] font-medium rounded-[var(--radius-control)] cursor-pointer ${
                relianceTab === 'primitives'
                  ? 'bg-[var(--bg-elevated)] text-[var(--accent-text)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Relies On
            </button>
            <button
              type="button"
              onClick={() => setRelianceTab('dependents')}
              className={`px-2 py-0.5 text-[10px] font-medium rounded-[var(--radius-control)] cursor-pointer ${
                relianceTab === 'dependents'
                  ? 'bg-[var(--bg-elevated)] text-[var(--tone-amber)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Grounds
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          {(relianceTab === 'primitives' ? sig.reliantPrimitives : sig.dependentWords)
            .slice(0, 7)
            .map((entry) => (
              <button
                key={entry.word}
                type="button"
                onClick={() => onSelectWord(entry.word)}
                className="w-full py-1 px-2 rounded-[var(--radius-control)] hover:bg-[var(--bg-elevated)] transition-colors flex items-center justify-between text-xs cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: POS_META[entry.pos].color }}
                  />
                  <span className="font-medium text-[var(--text-primary)]">{entry.word}</span>
                  <span
                    className="text-[10px] font-mono truncate"
                    style={{ color: readableColor(ASPECT_META[entry.dominantAspect].color) }}
                  >
                    {ASPECT_META[entry.dominantAspect].label.split(' / ')[0]}
                  </span>
                </div>
                <div className="flex items-center gap-2 font-mono tabular-nums text-[10px] text-[var(--text-secondary)] shrink-0">
                  <span>k={entry.shortestHops}</span>
                  <span className="text-[var(--text-primary)]">{entry.totalWeight.toFixed(3)}</span>
                </div>
              </button>
            ))}
        </div>
      </div>

      {/* Shortest Circular Definitional Cycle */}
      <div className="p-4">
        <div className="flex items-baseline justify-between mb-2">
          <h3 className="text-xs font-semibold text-[var(--text-primary)]">
            Shortest Circular Closure Cycle
          </h3>
          <span className="font-mono tabular-nums text-[11px] text-[var(--tone-sky)]">
            {sig.shortestCycle.length >= 2
              ? `${sig.shortestCycle.length - 1} hops`
              : 'No return cycle'}
          </span>
        </div>
        {sig.shortestCycle.length >= 2 ? (
          <div className="flex flex-wrap items-center gap-1 text-xs">
            {sig.shortestCycle.map((w, idx) => (
              <React.Fragment key={`${w}-${idx}`}>
                <button
                  type="button"
                  onClick={() => onSelectWord(w)}
                  className="font-mono text-[var(--text-primary)] hover:text-[var(--accent-text)] cursor-pointer"
                >
                  {w}
                </button>
                {idx < sig.shortestCycle.length - 1 && (
                  <ArrowRight className="w-3 h-3 text-[var(--text-muted)] shrink-0" />
                )}
              </React.Fragment>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[var(--text-muted)]">
            Enable additional definition aspect layers to restore circular return path.
          </p>
        )}
      </div>
        </div>
      )}
    </aside>
  );
};
