import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  GitBranch,
  History,
  Play,
  Sparkles,
  X,
} from 'lucide-react';
import { DAMP_CATEGORY_META, DAMP_META_MAP } from '../data/dampLexicon';
import { useTheme } from '../theme/themeConfig';
import { RelationalMeshModel } from '../types/lexicon';
import { DampProbeResult, NexusMeshId } from '../types/system';

const MESH_NODE_COLORS: Record<NexusMeshId, string> = {
  system: '#22D3EE',
  behaviors: '#F59E0B',
  relationships: '#EC4899',
  definitional: '#10B981',
  identity: '#FB7185',
  speech: '#A78BFA',
  damp: '#38BDF8',
  audio: '#2DD4BF',
};

interface DampOperationBarProps {
  dampModel: RelationalMeshModel;
  selectedDampWord: string;
  probeInput: string;
  onChangeProbeInput: (val: string) => void;
  onCommitProbe: (val: string) => void;
  probeResult: DampProbeResult;
  onSelectDampWord: (word: string) => void;
  onInspectDefinitionalWord: (word: string) => void;
  onInspectSystemWord: (word: string) => void;
  onInspectBehaviorWord: (word: string) => void;
  onInspectIdentityWord: (word: string, query?: string) => void;
  onInspectSpeechWord: (word: string, query?: string) => void;
  onInspectAudioWord?: (word: string, query?: string) => void;
  activeChatQuery?: string;
  onOpenChat: () => void;
}

export const DampOperationBar: React.FC<DampOperationBarProps> = ({
  selectedDampWord,
  probeInput,
  onChangeProbeInput,
  onCommitProbe,
  probeResult,
  onSelectDampWord,
  onInspectDefinitionalWord,
  onInspectSystemWord,
  onInspectBehaviorWord,
  onInspectIdentityWord,
  onInspectSpeechWord,
  onInspectAudioWord,
  activeChatQuery,
  onOpenChat,
}) => {
  const { readableColor } = useTheme();
  const { profile } = probeResult;
  const { contextContinuance } = profile;

  const jumpToMeshNode = (meshId: NexusMeshId, node: string) => {
    if (meshId === 'system') onInspectSystemWord(node);
    else if (meshId === 'behaviors') onInspectBehaviorWord(node);
    else if (meshId === 'definitional') onInspectDefinitionalWord(node);
    else if (meshId === 'identity') onInspectIdentityWord(node, probeResult.probeInput);
    else if (meshId === 'speech') onInspectSpeechWord(node, probeResult.probeInput);
    else if (meshId === 'audio') onInspectAudioWord?.(node, probeResult.probeInput);
    else onSelectDampWord(node);
  };

  return (
    <div className="px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-2.5 shrink-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const q = probeInput.trim() || activeChatQuery || `How does ${selectedDampWord} modulate?`;
            onChangeProbeInput(q);
            onCommitProbe(q);
          }}
          className="flex flex-wrap items-center gap-2 flex-1 min-w-0 w-full"
        >
          <span
            className="text-[11px] font-mono shrink-0 flex items-center gap-1"
            style={{ color: 'var(--tone-sky)' }}
          >
            <GitBranch className="w-3.5 h-3.5" />
            DAMP Exchange Probe:
          </span>
          <input
            type="text"
            value={probeInput}
            onChange={(e) => onChangeProbeInput(e.target.value)}
            placeholder="Test follow-up cue (e.g. Why does that happen without light?)..."
            aria-label="Test inquiry for DAMP acyclic modulation and prior context binding"
            className="theme-input flex-1 px-3 py-1.5 text-xs"
          />
          {probeInput && (
            <button
              type="button"
              onClick={() => {
                const fallback = activeChatQuery || 'Why does that fail without light?';
                onChangeProbeInput(fallback);
                onCommitProbe(fallback);
              }}
              aria-label="Reset DAMP probe"
              className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)] cursor-pointer"
              style={{ borderRadius: 'var(--radius-control)' }}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="submit"
            className="theme-btn-primary px-3 py-1.5 text-xs font-medium flex items-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5" />
            Modulate Profile
          </button>
        </form>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() =>
              onInspectIdentityWord(
                profile.componentRelativities.find((c) => c.meshId === 'identity')?.focusNode ??
                  'identity',
                probeResult.probeInput
              )
            }
            className="px-2.5 py-1 text-[11px] font-medium border flex items-center gap-1 cursor-pointer whitespace-nowrap"
            style={{
              borderRadius: 'var(--radius-control)',
              borderColor: 'var(--tone-rose-border)',
              backgroundColor: 'var(--tone-rose-soft)',
              color: 'var(--tone-rose)',
            }}
          >
            Identity Origin
            <ArrowRight className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={onOpenChat}
            className="px-2.5 py-1 text-[11px] font-medium border flex items-center gap-1 cursor-pointer whitespace-nowrap"
            style={{
              borderRadius: 'var(--radius-control)',
              borderColor: 'var(--accent-border)',
              backgroundColor: 'var(--accent-soft)',
              color: 'var(--accent-text)',
            }}
          >
            <Sparkles className="w-3 h-3" />
            Open Chat Thread
          </button>
        </div>
      </div>

      {/* DAG Validation & Component Relativity Strip */}
      <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="flex items-center gap-1 font-semibold"
              style={{ color: 'var(--tone-emerald)' }}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {profile.dagValidated ? 'ACYCLIC DAG VERIFIED' : 'DAG CHECK'}
            </span>
            <span className="text-[var(--text-muted)]" aria-hidden="true">·</span>
            <span
              className={profile.relevance.isRelevant ? 'font-semibold' : 'text-[var(--text-muted)]'}
              style={profile.relevance.isRelevant ? { color: 'var(--tone-sky)' } : undefined}
            >
              {profile.relevance.isRelevant
                ? `LEVERAGE ACTIVE ${(profile.relevance.relevanceScore * 100).toFixed(0)}% [${profile.relevance.appliedToOutputs.join(', ')}]`
                : `STANDBY ${(profile.relevance.relevanceScore * 100).toFixed(0)}%`}
            </span>
            <span className="text-[var(--text-muted)]" aria-hidden="true">·</span>
            <span style={{ color: 'var(--tone-sky)' }}>
              Turn {profile.turnIndex + 1} ({contextContinuance.carriedTurnCount} prior carried)
            </span>
            <span className="text-[var(--text-muted)]" aria-hidden="true">·</span>
            <span className="text-[var(--text-secondary)] tabular-nums">
              Continuity {(contextContinuance.continuityScore * 100).toFixed(0)}% ·{' '}
              {contextContinuance.referencesResolved.length} ref(s)
            </span>
          </div>
          <span className="text-[var(--text-muted)]">
            Focus: <span style={{ color: 'var(--tone-sky)' }}>{selectedDampWord}</span>
          </span>
        </div>

        {/* Ordered DAG Component Chain relative to Identity */}
        <div className="flex flex-wrap items-center gap-1 text-[11px] font-mono">
          <span className="text-[10px] text-[var(--text-muted)] mr-1">Identity-Relative DAG:</span>
          {profile.componentRelativities.map((comp, idx) => (
            <React.Fragment key={comp.meshId}>
              <button
                type="button"
                onClick={() => jumpToMeshNode(comp.meshId, comp.focusNode)}
                className="px-2 py-0.5 border border-[var(--border-subtle)] hover:border-[var(--tone-sky-border)] bg-[var(--bg-surface-alt)] flex items-center gap-1 cursor-pointer transition-colors"
                style={{ borderRadius: 'var(--radius-control)' }}
                title={comp.relativitySummary}
              >
                <span className="text-[9px] text-[var(--text-muted)]">r{comp.acyclicOrder}</span>
                <span
                  style={{ color: readableColor(MESH_NODE_COLORS[comp.meshId]) }}
                  className="font-semibold"
                >
                  {comp.meshId}
                </span>
                <span className="text-[var(--text-secondary)]">[{comp.focusNode}]</span>
                <span className="tabular-nums" style={{ color: 'var(--tone-amber)' }}>
                  {(comp.identityRelativityScore * 100).toFixed(0)}%
                </span>
              </button>
              {idx < profile.componentRelativities.length - 1 && (
                <ArrowRight className="w-3 h-3 text-[var(--text-muted)] shrink-0" />
              )}
            </React.Fragment>
          ))}
        </div>

        {/* Active DAMP Connective Nodes Strip */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
          <span className="text-[10px] text-[var(--text-muted)] mr-1">Active Modulators:</span>
          {profile.activatedDampNodes.slice(0, 7).map((node) => {
            const isSelected = selectedDampWord === node.word;
            const catMeta = DAMP_CATEGORY_META[node.category];
            return (
              <button
                key={node.word}
                type="button"
                onClick={() => onSelectDampWord(node.word)}
                className={`px-2 py-0.5 border text-[10px] cursor-pointer transition-colors ${
                  isSelected
                    ? ''
                    : 'border-[var(--border-subtle)] hover:border-[var(--tone-sky-border)] bg-[var(--bg-surface-alt)] text-[var(--text-secondary)]'
                }`}
                style={{
                  borderRadius: 'var(--radius-control)',
                  ...(isSelected
                    ? {
                        borderColor: 'var(--tone-sky-border)',
                        backgroundColor: 'var(--tone-sky-soft)',
                        color: 'var(--tone-sky)',
                      }
                    : {}),
                }}
                title={`${node.role} (rank ${node.acyclicRank})`}
              >
                <span style={{ color: readableColor(catMeta.color) }}>{node.word}</span>{' '}
                <span className="text-[var(--text-muted)]">
                  {(node.activation * 100).toFixed(0)}%
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface DampInspectorPanelProps {
  dampModel: RelationalMeshModel;
  selectedDampWord: string;
  probeResult: DampProbeResult;
  onSelectDampWord: (word: string) => void;
  onInspectDefinitionalWord: (word: string) => void;
  onInspectSystemWord: (word: string) => void;
  onInspectBehaviorWord: (word: string) => void;
  onInspectIdentityWord: (word: string, query?: string) => void;
  onInspectSpeechWord: (word: string, query?: string) => void;
}

export const DampInspectorPanel: React.FC<DampInspectorPanelProps> = ({
  dampModel,
  selectedDampWord,
  probeResult,
  onSelectDampWord,
  onInspectDefinitionalWord,
  onInspectSystemWord,
  onInspectBehaviorWord,
  onInspectIdentityWord,
  onInspectSpeechWord,
}) => {
  const { readableColor } = useTheme();
  const { profile } = probeResult;
  const { contextContinuance } = profile;
  const meta = DAMP_META_MAP[selectedDampWord];

  const jumpToMeshNode = (meshId: NexusMeshId, node: string) => {
    if (meshId === 'system') onInspectSystemWord(node);
    else if (meshId === 'behaviors') onInspectBehaviorWord(node);
    else if (meshId === 'definitional') onInspectDefinitionalWord(node);
    else if (meshId === 'identity') onInspectIdentityWord(node, probeResult.probeInput);
    else if (meshId === 'speech') onInspectSpeechWord(node, probeResult.probeInput);
    else if (dampModel.wordMap[node]) onSelectDampWord(node);
  };

  return (
    <div className="flex-1 overflow-y-auto divide-y divide-[var(--border-subtle)]">
      {/* Selected DAMP Node Rule & Identity Relativity */}
      {meta && (
        <div className="p-4 space-y-2 bg-[var(--bg-surface)]">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold" style={{ color: 'var(--tone-sky)' }}>
              {meta.role}
            </h3>
            <span className="font-mono text-[10px] text-[var(--text-muted)]">
              rank r{meta.acyclicRank} · {DAMP_CATEGORY_META[meta.category].short}
            </span>
          </div>
          <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
            {meta.modulationRule}
          </p>
          <div className="p-2 theme-subcard space-y-1">
            <div className="font-mono text-[10px]" style={{ color: 'var(--tone-rose)' }}>
              Relativity to Identity Layer
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] leading-snug">
              {meta.relativityToIdentity}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
            <span className="text-[var(--text-muted)]">Linked Meshes:</span>
            {meta.linksToMeshes.map((mId) => (
              <span
                key={mId}
                className="px-1.5 py-0.5 bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)]"
                style={{
                  borderRadius: 'var(--radius-control)',
                  color: readableColor(MESH_NODE_COLORS[mId]),
                }}
              >
                {mId}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* 6-Mesh Identity Relativity Matrix */}
      <div className="p-4 space-y-2.5">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-xs font-semibold text-[var(--text-primary)]">
            Component Relativity to Identity Layer
          </h3>
          <span className="font-mono text-[10px]" style={{ color: 'var(--tone-emerald)' }}>
            {profile.dagValidated ? '0 cycles' : 'check'}
          </span>
        </div>
        <p className="text-[11px] text-[var(--text-muted)] leading-snug">
          {profile.dagVerificationNote}
        </p>

        <div
          className="p-2 theme-subcard space-y-1"
          style={
            profile.relevance.isRelevant ? { borderColor: 'var(--tone-sky-border)' } : undefined
          }
        >
          <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
            <span
              className="font-semibold"
              style={{
                color: profile.relevance.isRelevant ? 'var(--tone-sky)' : 'var(--text-muted)',
              }}
            >
              {profile.relevance.isRelevant ? 'OUTPUT LEVERAGE ACTIVE' : 'STANDBY'}
            </span>
            <span className="tabular-nums" style={{ color: 'var(--tone-amber)' }}>
              {(profile.relevance.relevanceScore * 100).toFixed(0)}% rel
            </span>
          </div>
          <p className="text-[10px] text-[var(--text-secondary)] leading-snug">
            {profile.relevance.leveragedDirective}
          </p>
          {profile.relevance.isRelevant && (
            <div className="font-mono text-[10px] text-[var(--accent-text)]">
              Applied: {profile.relevance.appliedToOutputs.join(' · ')} ({profile.relevance.recommendedConnective})
            </div>
          )}
        </div>

        <div className="space-y-2">
          {profile.componentRelativities.map((comp) => (
            <div key={comp.meshId} className="p-2.5 theme-subcard space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => jumpToMeshNode(comp.meshId, comp.focusNode)}
                  className="font-semibold hover:underline cursor-pointer flex items-center gap-1.5"
                  style={{ color: readableColor(MESH_NODE_COLORS[comp.meshId]) }}
                >
                  <span className="font-mono text-[10px] text-[var(--text-muted)]">
                    r{comp.acyclicOrder}
                  </span>
                  <span>{comp.meshLabel}</span>
                  <span className="font-mono text-[10px] text-[var(--text-secondary)]">
                    [{comp.focusNode}]
                  </span>
                </button>
                <span
                  className="font-mono tabular-nums text-[11px] font-semibold"
                  style={{ color: 'var(--tone-amber)' }}
                >
                  {(comp.identityRelativityScore * 100).toFixed(0)}% id-rel
                </span>
              </div>

              <div className="h-1.5 bg-[var(--bg-canvas)] rounded-xs overflow-hidden">
                <div
                  className="h-full"
                  style={{
                    width: `${Math.min(100, comp.identityRelativityScore * 100)}%`,
                    backgroundColor: MESH_NODE_COLORS[comp.meshId],
                  }}
                />
              </div>

              <div className="grid grid-cols-4 gap-1 text-[10px] font-mono text-[var(--text-muted)]">
                <span>Coh {(comp.coherenceAlignment * 100).toFixed(0)}%</span>
                <span>
                  BndΔ {comp.boundaryDelta >= 0 ? '+' : ''}
                  {comp.boundaryDelta.toFixed(2)}
                </span>
                <span>Gnd {(comp.groundingPull * 100).toFixed(0)}%</span>
                <span>Eff {(comp.efficacyGain * 100).toFixed(0)}%</span>
              </div>
              <p className="text-[10px] text-[var(--text-muted)] leading-snug">
                {comp.relativitySummary}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Directed Acyclic Connective Pathings */}
      <div className="p-4 space-y-2.5 bg-[var(--bg-surface)]">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-xs font-semibold text-[var(--accent-text)]">
            Directed Acyclic Connective Pathings
          </h3>
          <span className="font-mono text-[10px] text-[var(--text-muted)]">
            {profile.edges.length} forward edges
          </span>
        </div>

        <div className="space-y-2">
          {profile.connectivePaths.map((cp) => (
            <div key={cp.id} className="p-2.5 theme-subcard space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                <span className="text-[var(--text-primary)] font-semibold">{cp.label}</span>
                <span className="tabular-nums" style={{ color: 'var(--tone-amber)' }}>
                  rel={(cp.totalWeight * 100).toFixed(0)}%
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1 text-[11px] font-mono">
                {cp.meshSequence.map((mId, i) => (
                  <React.Fragment key={`${mId}-${i}`}>
                    <button
                      type="button"
                      onClick={() => jumpToMeshNode(mId, cp.nodes[i])}
                      className="hover:underline cursor-pointer"
                      style={{ color: readableColor(MESH_NODE_COLORS[mId]) }}
                    >
                      {mId}[{cp.nodes[i]}]
                    </button>
                    {i < cp.dampNodes.length && (
                      <button
                        type="button"
                        onClick={() => {
                          if (dampModel.wordMap[cp.dampNodes[i]]) {
                            onSelectDampWord(cp.dampNodes[i]);
                          }
                        }}
                        className="text-[9px] text-[var(--text-muted)] hover:text-[var(--accent-text)] cursor-pointer"
                      >
                        —({cp.dampNodes[i]})→
                      </button>
                    )}
                  </React.Fragment>
                ))}
              </div>
              <p className="text-[10px] text-[var(--text-muted)] leading-snug">{cp.pathSummary}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Exchange Context Continuance Ledger */}
      <div className="p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3
            className="text-xs font-semibold flex items-center gap-1.5"
            style={{ color: 'var(--tone-emerald)' }}
          >
            <History className="w-3.5 h-3.5" />
            Exchange Context Continuance
          </h3>
          <span className="font-mono text-[10px] text-[var(--text-muted)]">
            {(contextContinuance.continuityScore * 100).toFixed(0)}% continuity
          </span>
        </div>

        <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
          {contextContinuance.continuitySummary}
        </p>

        {contextContinuance.cumulativeThread.length > 0 && (
          <div className="flex flex-wrap items-center gap-1 text-[10px] font-mono">
            <span className="text-[var(--text-muted)]">Thread:</span>
            {contextContinuance.cumulativeThread.map((item, idx) => (
              <React.Fragment key={`${item}-${idx}`}>
                <span
                  className="px-1.5 py-0.5 bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)]"
                  style={{
                    borderRadius: 'var(--radius-control)',
                    color: 'var(--tone-emerald)',
                  }}
                >
                  {item}
                </span>
                {idx < contextContinuance.cumulativeThread.length - 1 && (
                  <ArrowRight className="w-3 h-3 text-[var(--text-muted)] shrink-0" />
                )}
              </React.Fragment>
            ))}
          </div>
        )}

        {contextContinuance.referencesResolved.length > 0 ? (
          <div className="space-y-1.5">
            {contextContinuance.referencesResolved.map((ref, idx) => (
              <div
                key={`${ref.priorTurnIndex}-${ref.referenceType}-${idx}`}
                className="p-2 theme-subcard space-y-1"
                style={{ borderColor: 'var(--tone-violet-border)' }}
              >
                <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                  <span className="font-semibold" style={{ color: 'var(--tone-violet)' }}>
                    Turn {ref.priorTurnIndex + 1} · {ref.referenceType} ({ref.matchedCue})
                  </span>
                  <span className="tabular-nums" style={{ color: 'var(--tone-amber)' }}>
                    {(ref.continuityStrength * 100).toFixed(0)}%
                  </span>
                </div>
                <p className="text-[10px] text-[var(--text-secondary)] leading-snug">
                  {ref.rationale}
                </p>
                <div className="text-[10px] font-mono text-[var(--text-muted)] truncate">
                  Carried: {ref.carriedAnchors.join(', ')} · Id: {ref.carriedIdentityEntity}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-[10px] text-[var(--text-muted)]">
            Send follow-up turns in Chat (e.g. "Why does that happen?" or "Compare it with hand") to observe explicit anaphora &amp; prior-turn continuance bindings.
          </p>
        )}
      </div>
    </div>
  );
};
