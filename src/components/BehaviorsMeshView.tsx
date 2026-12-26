import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookmarkPlus, Sparkles } from 'lucide-react';
import { ASPECT_META, POS_META } from '../data/closedLexicon';
import { BEHAVIOR_CATEGORY_META, BEHAVIORS_META_MAP } from '../data/behaviorsLexicon';
import { PRIMITIVE_META } from '../engine/relationalPrimitives';
import { useTheme } from '../theme/themeConfig';
import { RelationalMeshModel } from '../types/lexicon';
import {
  BehaviorProbeResult,
  EnactedDefinitionalHighlight,
  StoredOperationSignature,
} from '../types/system';

interface BehaviorsOperationBarProps {
  definitionalModel: RelationalMeshModel;
  behaviorsModel: RelationalMeshModel;
  selectedBehaviorWord: string;
  probeTargetWord: string;
  onChangeProbeTargetWord: (word: string) => void;
  storedSignatures: StoredOperationSignature[];
  probeResult: BehaviorProbeResult;
  onSelectBehaviorWord: (word: string) => void;
  onStoreSignatureFromWord: (word: string) => void;
  onOpenDefinitionalHighlight: (highlight: EnactedDefinitionalHighlight) => void;
  onFacilitateSystemQuestion: (question: string) => void;
  onInspectIdentityWord?: (word: string, query?: string) => void;
  activeSystemQuery?: string;
  onReturnToSystemNexus?: () => void;
}

export const BehaviorsOperationBar: React.FC<BehaviorsOperationBarProps> = ({
  definitionalModel,
  selectedBehaviorWord,
  probeTargetWord,
  onChangeProbeTargetWord,
  storedSignatures,
  probeResult,
  onSelectBehaviorWord,
  onStoreSignatureFromWord,
  onOpenDefinitionalHighlight,
  onFacilitateSystemQuestion,
  onInspectIdentityWord,
  activeSystemQuery,
  onReturnToSystemNexus,
}) => {
  const [targetInput, setTargetInput] = useState(probeTargetWord);
  useEffect(() => {
    setTargetInput(probeTargetWord);
  }, [probeTargetWord]);
  const topAnchor = probeResult.relativeMatches[0]?.word ?? probeTargetWord;
  const isValidTarget = Boolean(definitionalModel.wordMap[targetInput.trim().toLowerCase()]);

  const handleApplyTarget = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = targetInput.trim().toLowerCase();
    if (definitionalModel.wordMap[cleaned]) {
      onChangeProbeTargetWord(cleaned);
    }
  };

  const handleHighlightDefinitional = () => {
    const primary = probeResult.highlightedDefinitionalWords[0] ?? topAnchor ?? 'water';
    const compare =
      probeResult.highlightedDefinitionalWords.find((w) => w !== primary) ?? null;
    onOpenDefinitionalHighlight({
      question: `Behaviors[${selectedBehaviorWord}] ↔ ${primary}`,
      statement: probeResult.facilitation.higherLevelSummary,
      primaryWord: primary,
      compareWord: compare,
      highlightedWords: probeResult.highlightedDefinitionalWords,
      highlightedEdges: [],
    });
  };

  const handleRunSystemProbe = () => {
    const sysOp = probeResult.highlightedSystemWords[0] ?? 'why';
    const anchor = definitionalModel.wordMap[probeTargetWord]
      ? probeTargetWord
      : topAnchor ?? 'water';
    const question =
      sysOp === 'without' || sysOp === 'not'
        ? `How does ${anchor} work without its primary medium?`
        : sysOp === 'contrast' || sysOp === 'opposite' || sysOp === 'compare'
        ? `Compare ${anchor} and ${probeResult.relativeMatches[1]?.word ?? 'air'}`
        : sysOp === 'what' || sysOp === 'is'
        ? `What is ${anchor}?`
        : `Why does ${anchor} behave this way?`;
    onFacilitateSystemQuestion(question);
  };

  return (
    <div className="px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-2.5 shrink-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <form onSubmit={handleApplyTarget} className="flex flex-wrap items-center gap-2 flex-1 min-w-0 w-full">
          <span className="text-[11px] font-mono text-[var(--text-muted)] shrink-0">
            Target Anchor:
          </span>
          <input
            type="text"
            value={targetInput}
            onChange={(e) => {
              setTargetInput(e.target.value);
              const cleaned = e.target.value.trim().toLowerCase();
              if (definitionalModel.wordMap[cleaned]) {
                onChangeProbeTargetWord(cleaned);
              }
            }}
            placeholder="Definitional word (e.g., water, air, oil, sky, eye)..."
            aria-label="Target Definitional Mesh word for relative Behaviors reasoning"
            className="theme-input flex-1 max-w-[260px] px-2.5 py-1 text-xs"
          />
          <button
            type="submit"
            disabled={!isValidTarget}
            className="theme-btn-secondary px-2.5 py-1 text-[11px] font-medium disabled:opacity-40 cursor-pointer whitespace-nowrap"
          >
            Focus Relative
          </button>
          <button
            type="button"
            disabled={!isValidTarget}
            onClick={() => onStoreSignatureFromWord(targetInput.trim().toLowerCase())}
            className="px-2.5 py-1 text-[11px] font-medium border disabled:opacity-40 flex items-center gap-1 cursor-pointer whitespace-nowrap"
            style={{
              borderRadius: 'var(--radius-control)',
              borderColor: 'var(--tone-violet-border)',
              backgroundColor: 'var(--tone-violet-soft)',
              color: 'var(--tone-violet)',
            }}
            title="Store this Definitional word's relational signature as an executable Behaviors profile"
          >
            <BookmarkPlus className="w-3 h-3" />
            Store Relative Signature
          </button>
        </form>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleHighlightDefinitional}
            className="px-2.5 py-1 text-[11px] font-medium border flex items-center gap-1 cursor-pointer whitespace-nowrap"
            style={{
              borderRadius: 'var(--radius-control)',
              borderColor: 'var(--tone-emerald-border)',
              backgroundColor: 'var(--tone-emerald-soft)',
              color: 'var(--tone-emerald)',
            }}
          >
            Inspect Resonators on Definitional
            <ArrowRight className="w-3 h-3" />
          </button>
          {onInspectIdentityWord && (
            <button
              type="button"
              onClick={() => {
                const targetIdNode =
                  probeResult.identityControlAlignment?.activeOnFocusedBehavior
                    ?.targetIdentityNode ??
                  probeResult.enabledIdentityRequirements[0]?.identityNode ??
                  'identity';
                onInspectIdentityWord(targetIdNode, activeSystemQuery || probeTargetWord);
              }}
              className="px-2.5 py-1 text-[11px] font-medium border flex items-center gap-1 cursor-pointer whitespace-nowrap"
              style={{
                borderRadius: 'var(--radius-control)',
                borderColor: 'var(--tone-rose-border)',
                backgroundColor: 'var(--tone-rose-soft)',
                color: 'var(--tone-rose)',
              }}
              title={
                probeResult.identityControlAlignment?.controlSummary ??
                'Inspect relational abilities granted to Identity'
              }
            >
              {probeResult.identityControlAlignment
                ? `Identity: ${probeResult.identityControlAlignment.controlModeLabel} (${(
                    probeResult.identityControlAlignment.controlGain * 100
                  ).toFixed(0)}%)`
                : `Identity Ability: ${
                    probeResult.enabledIdentityRequirements[0]?.identityNode ?? 'identity'
                  }`}
              <ArrowRight className="w-3 h-3" />
            </button>
          )}
          <button
            type="button"
            onClick={handleRunSystemProbe}
            className="px-2.5 py-1 text-[11px] font-medium border flex items-center gap-1 cursor-pointer whitespace-nowrap"
            style={{
              borderRadius: 'var(--radius-control)',
              borderColor: 'var(--accent-border)',
              backgroundColor: 'var(--accent-soft)',
              color: 'var(--accent-text)',
            }}
          >
            <Sparkles className="w-3 h-3" />
            Ask in Chat
          </button>
          {onReturnToSystemNexus && (
            <button
              type="button"
              onClick={onReturnToSystemNexus}
              className="theme-btn-secondary px-2.5 py-1 text-[11px] font-medium cursor-pointer whitespace-nowrap"
              title={activeSystemQuery ? `Active Chat query: ${activeSystemQuery}` : 'Open Chat tab'}
            >
              Open Chat
            </button>
          )}
        </div>
      </div>

      {/* Stored Operation Signatures Strip */}
      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
        <span className="font-mono text-[10px] text-[var(--text-muted)] mr-1">
          Stored Signatures ({storedSignatures.length}):
        </span>
        {storedSignatures.map((sigOp) => {
          const isActive = sigOp.behaviorWord === selectedBehaviorWord;
          return (
            <button
              key={sigOp.id}
              type="button"
              onClick={() => onSelectBehaviorWord(sigOp.behaviorWord)}
              className={`px-2 py-0.5 border text-[11px] transition-colors cursor-pointer ${
                isActive
                  ? 'font-medium text-[var(--accent-text)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
              }`}
              style={{
                borderRadius: 'var(--radius-control)',
                ...(isActive
                  ? {
                      borderColor: 'var(--accent-border)',
                      backgroundColor: 'var(--accent-soft)',
                    }
                  : {}),
              }}
              title={sigOp.description}
            >
              {sigOp.name}
            </button>
          );
        })}
      </div>

      {/* Live Relative Insight Line */}
      {probeResult.facilitation.relativeDefinitionalInsights[0]?.insight && (
        <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed pt-1 border-t border-[var(--border-subtle)]">
          {probeResult.facilitation.relativeDefinitionalInsights[0].insight}
        </p>
      )}
    </div>
  );
};

interface BehaviorsInspectorPanelProps {
  behaviorsModel: RelationalMeshModel;
  definitionalModel: RelationalMeshModel;
  systemModel: RelationalMeshModel;
  selectedBehaviorWord: string;
  storedSignatures: StoredOperationSignature[];
  probeResult: BehaviorProbeResult;
  onSelectBehaviorWord: (word: string) => void;
  onInspectDefinitionalWord: (word: string) => void;
  onInspectSystemWord: (word: string) => void;
  onInspectIdentityWord?: (word: string, query?: string) => void;
  onStoreSignatureFromWord: (word: string) => void;
}

export const BehaviorsInspectorPanel: React.FC<BehaviorsInspectorPanelProps> = ({
  definitionalModel,
  systemModel,
  selectedBehaviorWord,
  storedSignatures,
  probeResult,
  onSelectBehaviorWord,
  onInspectDefinitionalWord,
  onInspectSystemWord,
  onInspectIdentityWord,
  onStoreSignatureFromWord,
}) => {
  const { readableColor } = useTheme();
  const bMeta = BEHAVIORS_META_MAP[selectedBehaviorWord];
  const definitionalWordSet = useMemo(
    () => new Set(definitionalModel.words.map((w) => w.word)),
    [definitionalModel.words]
  );

  const renderClickableDefinitionalText = (text: string) => {
    const parts = text.split(/(\b[a-z]+\b)/gi);
    return parts.map((part, idx) => {
      const lower = part.toLowerCase();
      if (/^[a-z]+$/i.test(part) && definitionalWordSet.has(lower)) {
        const posColor = readableColor(POS_META[definitionalModel.wordMap[lower].pos].color);
        return (
          <button
            key={idx}
            type="button"
            onClick={() => onInspectDefinitionalWord(lower)}
            className="hover:underline font-medium cursor-pointer"
            style={{ color: posColor }}
          >
            {part}
          </button>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  return (
    <div className="flex-1 overflow-y-auto divide-y divide-[var(--border-subtle)]">
      {/* 1. Higher-Level Relative Insight */}
      <div className="p-4 space-y-2.5 bg-[var(--bg-surface)]">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-xs font-semibold text-[var(--accent-text)]">
            Relative Signature Reasoning
          </h3>
          {bMeta && (
            <span
              className="font-mono text-[10px]"
              style={{ color: readableColor(BEHAVIOR_CATEGORY_META[bMeta.category].color) }}
            >
              {BEHAVIOR_CATEGORY_META[bMeta.category].label}
            </span>
          )}
        </div>

        {bMeta && (
          <div className="p-2.5 theme-subcard space-y-1.5">
            <div className="text-xs font-medium text-[var(--text-primary)]">{bMeta.role}</div>
            <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
              {bMeta.reasoningRule}
            </p>
            <div className="flex flex-wrap gap-x-3 gap-y-1 pt-1 font-mono text-[10px] text-[var(--text-muted)]">
              <span>
                Aspects:{' '}
                {bMeta.signatureFocus.aspects.map((asp, i) => (
                  <React.Fragment key={asp}>
                    <span style={{ color: readableColor(ASPECT_META[asp].color) }}>{asp}</span>
                    {i < bMeta.signatureFocus.aspects.length - 1 ? ', ' : ''}
                  </React.Fragment>
                ))}
              </span>
              <span>· Order k={bMeta.signatureFocus.preferredOrder}</span>
              <span>· {bMeta.signatureFocus.polarity}</span>
            </div>
          </div>
        )}

        {/* Aspect-to-Aspect Relational Context */}
        {probeResult.facilitation.aspectContext.dominantPairs.length > 0 && (
          <div className="p-2.5 theme-subcard space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[11px] font-semibold" style={{ color: 'var(--tone-amber)' }}>
                Aspect-to-Aspect Relational Context
              </span>
              <span className="font-mono tabular-nums text-[10px] text-[var(--text-muted)]">
                {(probeResult.facilitation.aspectContext.aspectTensionRatio * 100).toFixed(0)}% emergent
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
              {renderClickableDefinitionalText(
                probeResult.facilitation.aspectContext.contextSummary
              )}
            </p>
            <div className="space-y-1.5 pt-1 border-t border-[var(--border-subtle)]">
              {probeResult.facilitation.aspectContext.dominantPairs.slice(0, 3).map((pair) => (
                <div
                  key={`${pair.fromAspect}->${pair.toAspect}`}
                  className="text-[10px] space-y-0.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1 font-mono">
                      <span style={{ color: readableColor(ASPECT_META[pair.fromAspect].color) }}>
                        {pair.fromAspect}
                      </span>
                      <span className="text-[var(--text-muted)]">→</span>
                      <span style={{ color: readableColor(ASPECT_META[pair.toAspect].color) }}>
                        {pair.toAspect}
                      </span>
                      <span className="text-[var(--text-muted)]">·</span>
                      <button
                        type="button"
                        onClick={() => onSelectBehaviorWord(pair.governingBehavior)}
                        className="text-[var(--accent-text)] hover:underline cursor-pointer"
                      >
                        {pair.governingBehavior}
                      </button>
                    </div>
                    <span className="font-mono tabular-nums text-[var(--text-muted)]">
                      {(pair.strength * 100).toFixed(0)}%
                    </span>
                  </div>
                  <div className="text-[var(--text-muted)]">{pair.relationalContext}</div>
                  {pair.exemplarInterconnections.length > 0 && (
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[var(--text-muted)]">
                      {pair.exemplarInterconnections.slice(0, 2).map((ex, exIdx) => (
                        <span key={`${ex.sourceWord}-${ex.targetWord}-${exIdx}`}>
                          <button
                            type="button"
                            onClick={() => onInspectDefinitionalWord(ex.sourceWord)}
                            className="hover:underline cursor-pointer"
                            style={{ color: readableColor(POS_META[ex.sourcePos].color) }}
                          >
                            {ex.sourceWord}
                          </button>
                          <span className="text-[var(--text-muted)]"> → </span>
                          <button
                            type="button"
                            onClick={() => onInspectDefinitionalWord(ex.targetWord)}
                            className="hover:underline cursor-pointer"
                            style={{ color: readableColor(POS_META[ex.targetPos].color) }}
                          >
                            {ex.targetWord}
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {probeResult.facilitation.relativeDefinitionalInsights.map((ins) => (
          <div key={ins.anchorWord} className="p-2.5 theme-subcard space-y-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[11px] font-semibold" style={{ color: 'var(--tone-emerald)' }}>
                Higher-Level Definitional Insight: "{ins.anchorWord}"
              </span>
              <span className="font-mono tabular-nums text-[10px] text-[var(--text-muted)]">
                {(ins.signatureAlignment * 100).toFixed(0)}% fit
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
              {renderClickableDefinitionalText(ins.insight)}
            </p>
          </div>
        ))}
      </div>

      {/* 2. Top Resonant Definitional Words Relative to Selected Behavior */}
      <div className="p-4 space-y-2.5">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-xs font-semibold text-[var(--text-primary)]">
            Relative Definitional Resonators
          </h3>
          <span className="font-mono text-[10px] text-[var(--text-muted)]">
            {definitionalModel.words.length} targets
          </span>
        </div>

        <div className="space-y-1.5">
          {probeResult.relativeMatches.map((m) => (
            <div key={m.word} className="p-2 theme-subcard space-y-1">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => onInspectDefinitionalWord(m.word)}
                    className="text-xs font-semibold hover:underline cursor-pointer"
                    style={{ color: readableColor(POS_META[m.pos].color) }}
                  >
                    {m.word}
                  </button>
                  <span className="font-mono text-[10px] truncate">
                    <span
                      style={{ color: readableColor(ASPECT_META[m.matchedAspectPair.from].color) }}
                    >
                      {m.matchedAspectPair.from}
                    </span>
                    <span className="text-[var(--text-muted)]">→</span>
                    <span
                      style={{ color: readableColor(ASPECT_META[m.matchedAspectPair.to].color) }}
                    >
                      {m.matchedAspectPair.to}
                    </span>
                    <span className="text-[var(--text-muted)]">
                      {' '}
                      · {PRIMITIVE_META[m.matchedPrimitive]?.short}
                    </span>
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onStoreSignatureFromWord(m.word)}
                    className="text-[10px] font-mono hover:underline cursor-pointer"
                    style={{ color: 'var(--tone-violet)' }}
                    title={`Store "${m.word}" signature`}
                  >
                    +store
                  </button>
                  <span className="font-mono tabular-nums text-[10px] text-[var(--accent-text)]">
                    {(m.resonanceScore * 100).toFixed(0)}%
                  </span>
                </div>
              </div>
              <div className="text-[10px] text-[var(--text-muted)] leading-snug">
                {m.rationale}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Stored Operation Signatures (Relative to Definitional Mesh) */}
      <div className="p-4 space-y-2.5">
        <h3 className="text-xs font-semibold text-[var(--text-primary)]">
          Stored Operation Signatures ({storedSignatures.length})
        </h3>
        <div className="space-y-2">
          {storedSignatures.map((sigOp) => (
            <div
              key={sigOp.id}
              className="p-2.5 theme-subcard space-y-1.5"
              style={
                sigOp.behaviorWord === selectedBehaviorWord
                  ? { borderColor: 'var(--accent-border)' }
                  : undefined
              }
            >
              <div className="flex items-baseline justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onSelectBehaviorWord(sigOp.behaviorWord)}
                  className="text-[11px] font-semibold text-[var(--accent-text)] hover:underline text-left cursor-pointer"
                >
                  {sigOp.name}
                </button>
                <span
                  className="font-mono text-[10px] shrink-0"
                  style={{ color: 'var(--tone-amber)' }}
                >
                  k={sigOp.preferredOrder}
                </span>
              </div>
              <p className="text-[11px] text-[var(--text-muted)] leading-snug">
                {sigOp.description}
              </p>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-mono">
                <span className="text-[var(--text-muted)]">Targets:</span>
                {sigOp.definitionalAnchorExamples.map((ex) => (
                  <button
                    key={ex}
                    type="button"
                    onClick={() => onInspectDefinitionalWord(ex)}
                    className="hover:underline cursor-pointer"
                    style={{
                      color: readableColor(
                        POS_META[definitionalModel.wordMap[ex]?.pos ?? 'noun'].color
                      ),
                    }}
                  >
                    {ex}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3.5 Behaviors -> Identity: Relational Abilities Enabled for Identity */}
      {probeResult.enabledIdentityRequirements.length > 0 && (
        <div className="p-4 space-y-2.5 bg-[var(--bg-surface)]">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-xs font-semibold" style={{ color: 'var(--tone-rose)' }}>
              Relational Abilities Enabled for Identity
            </h3>
            {probeResult.facilitation.identityAbilityGrant && (
              <span
                className="font-mono tabular-nums text-[10px]"
                style={{ color: 'var(--tone-amber)' }}
              >
                {(probeResult.facilitation.identityAbilityGrant.overallAbilityScore * 100).toFixed(0)}
                % readiness
              </span>
            )}
          </div>
          {probeResult.facilitation.identityAbilityGrant && (
            <p className="text-[11px] text-[var(--text-secondary)] leading-snug">
              {renderClickableDefinitionalText(
                probeResult.facilitation.identityAbilityGrant.abilitySummary
              )}
            </p>
          )}
          <div className="space-y-1.5">
            {probeResult.enabledIdentityRequirements.map((reqAb) => {
              const isDirect = reqAb.enabledByBehaviorWords.includes(selectedBehaviorWord);
              return (
                <div
                  key={reqAb.requirementId}
                  className="p-2 theme-subcard space-y-1"
                  style={isDirect ? { borderColor: 'var(--tone-rose-border)' } : undefined}
                >
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                    <button
                      type="button"
                      onClick={() => onInspectIdentityWord?.(reqAb.identityNode)}
                      className="hover:underline font-semibold cursor-pointer text-left truncate"
                      style={{ color: 'var(--tone-rose)' }}
                    >
                      {reqAb.requirementLabel} [{reqAb.identityNode}]
                    </button>
                    <span
                      className="tabular-nums shrink-0"
                      style={{ color: 'var(--tone-amber)' }}
                    >
                      {(reqAb.enablingReadiness * 100).toFixed(0)}%
                    </span>
                  </div>
                  <div className="text-[10px] text-[var(--text-muted)] leading-snug">
                    {reqAb.abilityMechanism}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                    <span className="text-[var(--text-muted)]">Enabled by:</span>
                    {reqAb.enabledByBehaviorWords.slice(0, 3).map((bw) => {
                      const activeBw = bw === selectedBehaviorWord;
                      return (
                        <button
                          key={`${reqAb.requirementId}-${bw}`}
                          type="button"
                          onClick={() => onSelectBehaviorWord(bw)}
                          className={`hover:underline cursor-pointer ${
                            activeBw ? 'text-[var(--accent-text)] font-semibold' : ''
                          }`}
                          style={activeBw ? undefined : { color: 'var(--tone-amber)' }}
                        >
                          {bw}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3.75 Identity -> Behaviors: Executive Control from Identity */}
      {probeResult.identityControlAlignment && (
        <div className="p-4 space-y-2.5 bg-[var(--bg-surface)]">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-xs font-semibold text-[var(--accent-text)]">
              Executive Control from Identity
            </h3>
            <span className="font-mono text-[10px]" style={{ color: 'var(--tone-rose)' }}>
              {probeResult.identityControlAlignment.controlModeLabel} ·{' '}
              {(probeResult.identityControlAlignment.controlGain * 100).toFixed(0)}% gain
            </span>
          </div>

          <div className="p-2 theme-subcard space-y-1">
            <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-[var(--text-muted)]">
              <span>{probeResult.identityControlAlignment.anchorVerdictLabel}</span>
              <span className="tabular-nums">
                {(probeResult.identityControlAlignment.anchorIdentityCoherence * 100).toFixed(0)}%
                coherent
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] leading-snug">
              {renderClickableDefinitionalText(probeResult.identityControlAlignment.controlSummary)}
            </p>
            {probeResult.identityControlAlignment.activeOnFocusedBehavior && (
              <div
                className="pt-1 border-t border-[var(--border-subtle)] text-[10px] font-mono"
                style={{ color: 'var(--tone-emerald)' }}
              >
                Active on "{selectedBehaviorWord}":{' '}
                {probeResult.identityControlAlignment.activeOnFocusedBehavior.action.toUpperCase()}{' '}
                ({probeResult.identityControlAlignment.activeOnFocusedBehavior.gainDelta >= 0
                  ? '+'
                  : ''}
                {(
                  probeResult.identityControlAlignment.activeOnFocusedBehavior.gainDelta * 100
                ).toFixed(0)}
                %) via [
                {probeResult.identityControlAlignment.activeOnFocusedBehavior.targetIdentityNode}]
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            {probeResult.identityControlAlignment.directives.map((dir, dIdx) => {
              const toneStyle =
                dir.action === 'amplify'
                  ? {
                      color: 'var(--tone-emerald)',
                      borderColor: 'var(--tone-emerald-border)',
                      backgroundColor: 'var(--tone-emerald-soft)',
                    }
                  : dir.action === 'stabilize'
                  ? {
                      color: 'var(--accent-text)',
                      borderColor: 'var(--accent-border)',
                      backgroundColor: 'var(--accent-soft)',
                    }
                  : {
                      color: 'var(--tone-rose)',
                      borderColor: 'var(--tone-rose-border)',
                      backgroundColor: 'var(--tone-rose-soft)',
                    };
              return (
                <div
                  key={`${dir.behaviorWord}-${dir.action}-${dIdx}`}
                  className="p-2 theme-subcard space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="px-1.5 py-0.5 border uppercase"
                        style={{ borderRadius: 'var(--radius-control)', ...toneStyle }}
                      >
                        {dir.action}
                      </span>
                      <button
                        type="button"
                        onClick={() => onSelectBehaviorWord(dir.behaviorWord)}
                        className="font-semibold hover:underline cursor-pointer"
                        style={{ color: 'var(--tone-amber)' }}
                      >
                        {dir.behaviorWord}
                      </button>
                      <span className="text-[var(--text-muted)]">←</span>
                      <button
                        type="button"
                        onClick={() => onInspectIdentityWord?.(dir.targetIdentityNode)}
                        className="hover:underline cursor-pointer"
                        style={{ color: 'var(--tone-rose)' }}
                      >
                        {dir.targetIdentityNode}
                      </button>
                    </div>
                    <span className="text-[var(--text-muted)] tabular-nums shrink-0">
                      ({dir.gainDelta >= 0 ? '+' : ''}
                      {(dir.gainDelta * 100).toFixed(0)}%)
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)] leading-snug">
                    {dir.rationale}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. System Mesh Facilitation Gates */}
      <div className="p-4 space-y-2.5">
        <h3 className="text-xs font-semibold text-[var(--text-primary)]">
          System Mesh Facilitation
        </h3>
        <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
          {probeResult.facilitation.systemFacilitation.facilitationNote}
        </p>

        {probeResult.highlightedSystemWords.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {probeResult.highlightedSystemWords.map((sw) => {
              const sNode = systemModel.wordMap[sw];
              if (!sNode) return null;
              return (
                <button
                  key={sw}
                  type="button"
                  onClick={() => onInspectSystemWord(sw)}
                  className="px-2 py-0.5 bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] text-[11px] font-mono text-[var(--accent-text)] cursor-pointer"
                  style={{ borderRadius: 'var(--radius-control)' }}
                  title={`Inspect "${sw}" in System Mesh`}
                >
                  {sw}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
