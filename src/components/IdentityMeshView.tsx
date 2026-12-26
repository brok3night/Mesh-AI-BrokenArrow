import React, { useMemo } from 'react';
import { ArrowRight, CheckCircle2, Play, Sparkles, X, AlertTriangle } from 'lucide-react';
import { ASPECT_META, POS_META } from '../data/closedLexicon';
import { IDENTITY_CATEGORY_META, IDENTITY_META_MAP } from '../data/identityLexicon';
import { PRIMITIVE_META } from '../engine/relationalPrimitives';
import { useTheme } from '../theme/themeConfig';
import { RelationalMeshModel } from '../types/lexicon';
import { IdentityProbeResult } from '../types/system';

interface IdentityOperationBarProps {
  definitionalModel: RelationalMeshModel;
  identityModel: RelationalMeshModel;
  selectedIdentityWord: string;
  probeInput: string;
  onChangeProbeInput: (val: string) => void;
  onCommitProbe: (val: string) => void;
  probeResult: IdentityProbeResult;
  onSelectIdentityWord: (word: string) => void;
  onInspectDefinitionalWord: (word: string) => void;
  onInspectBehaviorWord: (word: string) => void;
  onApplyIdentityControlInBehaviors?: (anchorWord: string, behaviorWord: string) => void;
  onInspectSpeechWord: (word: string, question?: string) => void;
  onTraceOnSystemMesh: (question: string) => void;
  activeSystemQuery?: string;
  onReturnToSystemNexus?: () => void;
}

export const IdentityOperationBar: React.FC<IdentityOperationBarProps> = ({
  definitionalModel,
  selectedIdentityWord,
  probeInput,
  onChangeProbeInput,
  onCommitProbe,
  probeResult,
  onSelectIdentityWord,
  onInspectDefinitionalWord,
  onInspectBehaviorWord,
  onApplyIdentityControlInBehaviors,
  onInspectSpeechWord,
  onTraceOnSystemMesh,
  activeSystemQuery,
  onReturnToSystemNexus,
}) => {
  const { readableColor } = useTheme();
  const targetWordSet = useMemo(
    () => new Set(definitionalModel.words.map((w) => w.word)),
    [definitionalModel.words]
  );

  const renderClickableDefinitionalText = (text: string) => {
    const parts = text.split(/(\b[a-z]+\b)/gi);
    return parts.map((part, idx) => {
      const lower = part.toLowerCase();
      if (/^[a-z]+$/i.test(part) && targetWordSet.has(lower)) {
        const isAnchor = probeResult.resolution.highlightedDefinitionalWords.includes(lower);
        const posColor = readableColor(POS_META[definitionalModel.wordMap[lower].pos].color);
        return (
          <button
            key={idx}
            type="button"
            onClick={() => onInspectDefinitionalWord(lower)}
            className={`hover:underline cursor-pointer ${
              isAnchor ? 'font-semibold' : 'font-medium'
            }`}
            style={{ color: posColor }}
            title={`Inspect "${lower}" in Definitional Mesh`}
          >
            {part}
          </button>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  const { resolution } = probeResult;
  const satisfiedCount = resolution.requirementsAudit.filter((r) => r.satisfied).length;

  return (
    <div className="px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-2.5 shrink-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const q = probeInput.trim() || resolution.primaryEntity || 'eye';
            onChangeProbeInput(q);
            onCommitProbe(q);
          }}
          className="flex flex-wrap items-center gap-2 flex-1 min-w-0 w-full"
        >
          <span className="text-[11px] font-mono text-[var(--text-muted)] shrink-0">
            Identity Anchor / Inquiry:
          </span>
          <input
            type="text"
            value={probeInput}
            onChange={(e) => onChangeProbeInput(e.target.value)}
            placeholder="Anchor word (eye, water, fire) or inquiry..."
            aria-label="Definitional entity or inquiry for Identity behavioral audit"
            className="theme-input flex-1 px-3 py-1.5 text-xs"
          />
          {probeInput && (
            <button
              type="button"
              onClick={() => {
                const fallback = activeSystemQuery || '';
                onChangeProbeInput(fallback);
                onCommitProbe(fallback);
              }}
              aria-label="Reset identity probe"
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
            Audit Identity & Speak
          </button>
        </form>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => onInspectDefinitionalWord(resolution.primaryEntity)}
            className="px-2.5 py-1 text-[11px] font-medium border flex items-center gap-1 cursor-pointer whitespace-nowrap"
            style={{
              borderRadius: 'var(--radius-control)',
              borderColor: 'var(--tone-emerald-border)',
              backgroundColor: 'var(--tone-emerald-soft)',
              color: 'var(--tone-emerald)',
            }}
          >
            Inspect "{resolution.primaryEntity}"
            <ArrowRight className="w-3 h-3" />
          </button>
          {resolution.behaviorsControlPlan && (
            <button
              type="button"
              onClick={() => {
                const targetBeh =
                  resolution.behaviorsControlPlan?.directives[0]?.behaviorWord ??
                  resolution.behaviorsAbilityGrant?.dominantEnablingBehavior ??
                  'cascade';
                if (onApplyIdentityControlInBehaviors) {
                  onApplyIdentityControlInBehaviors(resolution.primaryEntity, targetBeh);
                } else {
                  onInspectBehaviorWord(targetBeh);
                }
              }}
              className="px-2.5 py-1 text-[11px] font-medium border flex items-center gap-1 cursor-pointer whitespace-nowrap"
              style={{
                borderRadius: 'var(--radius-control)',
                borderColor: 'var(--tone-amber-border)',
                backgroundColor: 'var(--tone-amber-soft)',
                color: 'var(--tone-amber)',
              }}
              title={resolution.behaviorsControlPlan.controlSummary}
            >
              Behaviors Ctrl: {resolution.behaviorsControlPlan.controlModeLabel} (
              {(resolution.behaviorsControlPlan.controlGain * 100).toFixed(0)}%)
              <ArrowRight className="w-3 h-3" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onInspectSpeechWord('syntax', probeResult.probeInput)}
            className="px-2.5 py-1 text-[11px] font-medium border flex items-center gap-1 cursor-pointer whitespace-nowrap"
            style={{
              borderRadius: 'var(--radius-control)',
              borderColor: 'var(--tone-violet-border)',
              backgroundColor: 'var(--tone-violet-soft)',
              color: 'var(--tone-violet)',
            }}
          >
            Speech Voice
            <ArrowRight className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => onTraceOnSystemMesh(probeResult.probeInput)}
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
            >
              Open Chat
            </button>
          )}
        </div>
      </div>

      {/* Objective Audit Readout + Grounded Subjective First-Person Speech */}
      <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold" style={{ color: 'var(--tone-rose)' }}>
              {resolution.objectiveVerdictLabel}
            </span>
            <span className="text-[var(--text-muted)]" aria-hidden="true">·</span>
            <span className="text-[var(--text-secondary)] tabular-nums">
              Coherence {(resolution.overallCoherence * 100).toFixed(0)}% ({satisfiedCount}/5 reqs)
            </span>
            <span className="text-[var(--text-muted)]" aria-hidden="true">·</span>
            <span style={{ color: 'var(--tone-violet)' }}>
              {resolution.subjectiveSpeech.speakerPerspective}
            </span>
          </div>
          <span className="text-[var(--text-muted)]">
            Focus: <span className="text-[var(--text-primary)]">{selectedIdentityWord}</span>
          </span>
        </div>

        <p className="text-xs font-medium text-[var(--text-primary)] leading-relaxed">
          {renderClickableDefinitionalText(resolution.subjectiveSpeech.firstPersonStatement)}
        </p>

        {/* 5 Identity Requirements Interactive Strip */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
          <span className="font-mono text-[10px] text-[var(--text-muted)] mr-1">
            Objective Requirements:
          </span>
          {resolution.requirementsAudit.map((req) => {
            const isSel = selectedIdentityWord === req.identityNode;
            return (
              <button
                key={req.id}
                type="button"
                onClick={() => onSelectIdentityWord(req.identityNode)}
                className={`px-2 py-0.5 border text-[11px] font-mono flex items-center gap-1.5 cursor-pointer transition-colors ${
                  isSel
                    ? ''
                    : 'border-[var(--border-subtle)] hover:border-[var(--tone-rose-border)] bg-[var(--bg-surface-alt)] text-[var(--text-secondary)]'
                }`}
                style={{
                  borderRadius: 'var(--radius-control)',
                  ...(isSel
                    ? {
                        borderColor: 'var(--tone-rose-border)',
                        backgroundColor: 'var(--tone-rose-soft)',
                        color: 'var(--tone-rose)',
                      }
                    : {}),
                }}
                title={`${req.label}: ${req.objectiveMetrics}`}
              >
                <span style={{ color: req.satisfied ? 'var(--tone-emerald)' : 'var(--tone-amber)' }}>
                  {req.satisfied ? '✓' : '!'}
                </span>
                <span>{req.label}</span>
                <span className="text-[var(--text-muted)] tabular-nums">
                  {(req.score * 100).toFixed(0)}%
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface IdentityInspectorPanelProps {
  identityModel: RelationalMeshModel;
  definitionalModel: RelationalMeshModel;
  systemModel: RelationalMeshModel;
  behaviorsModel: RelationalMeshModel;
  selectedIdentityWord: string;
  probeResult: IdentityProbeResult;
  onSelectIdentityWord: (word: string) => void;
  onInspectDefinitionalWord: (word: string) => void;
  onInspectSystemWord: (word: string) => void;
  onInspectBehaviorWord: (word: string) => void;
  onInspectSpeechWord: (word: string, question?: string) => void;
}

export const IdentityInspectorPanel: React.FC<IdentityInspectorPanelProps> = ({
  definitionalModel,
  systemModel,
  behaviorsModel,
  selectedIdentityWord,
  probeResult,
  onSelectIdentityWord,
  onInspectDefinitionalWord,
  onInspectSystemWord,
  onInspectBehaviorWord,
  onInspectSpeechWord,
}) => {
  const { readableColor } = useTheme();
  const { resolution } = probeResult;
  const idMeta = IDENTITY_META_MAP[selectedIdentityWord];
  const targetWordSet = useMemo(
    () => new Set(definitionalModel.words.map((w) => w.word)),
    [definitionalModel.words]
  );

  const renderClickableDefinitionalText = (text: string) => {
    const parts = text.split(/(\b[a-z]+\b)/gi);
    return parts.map((part, idx) => {
      const lower = part.toLowerCase();
      if (/^[a-z]+$/i.test(part) && targetWordSet.has(lower)) {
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
      {/* 1. Grounded Subjective First-Person Reality Voice */}
      <div className="p-4 space-y-2.5 bg-[var(--bg-surface)]">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-xs font-semibold" style={{ color: 'var(--tone-rose)' }}>
            Subjective Voice Grounded in Reality
          </h3>
          <span className="font-mono text-[10px] text-[var(--text-muted)]">
            {(resolution.overallCoherence * 100).toFixed(0)}% coherent
          </span>
        </div>

        <div
          className="p-2.5 theme-subcard space-y-1.5"
          style={{ borderColor: 'var(--tone-rose-border)' }}
        >
          <div className="font-mono text-[10px]" style={{ color: 'var(--tone-violet)' }}>
            {resolution.subjectiveSpeech.speakerPerspective}
          </div>
          <p className="text-xs text-[var(--text-primary)] leading-relaxed font-medium">
            {renderClickableDefinitionalText(resolution.subjectiveSpeech.firstPersonStatement)}
          </p>
          <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
            {renderClickableDefinitionalText(resolution.subjectiveSpeech.elaboration)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono text-[var(--text-muted)]">
          <span>Reality Anchors:</span>
          {resolution.subjectiveSpeech.realityAnchors.map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => onInspectDefinitionalWord(w)}
              className="px-1.5 py-0.5 bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] hover:border-[var(--tone-emerald-border)] cursor-pointer"
              style={{
                borderRadius: 'var(--radius-control)',
                color: definitionalModel.wordMap[w]
                  ? readableColor(POS_META[definitionalModel.wordMap[w].pos].color)
                  : 'var(--text-secondary)',
              }}
            >
              {w}
            </button>
          ))}
        </div>
      </div>

      {/* 2. Objective Audit of the 5 Formal Identity Requirements */}
      <div className="p-4 space-y-2.5 bg-[var(--bg-surface)]">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-xs font-semibold text-[var(--accent-text)]">
            Objective Requirements for Identity
          </h3>
          <span className="font-mono text-[10px] text-[var(--text-muted)]">
            {resolution.objectiveVerdictLabel}
          </span>
        </div>

        <div className="space-y-2">
          {resolution.requirementsAudit.map((req) => (
            <div key={req.id} className="p-2.5 theme-subcard space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => onSelectIdentityWord(req.identityNode)}
                  className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)] hover:underline cursor-pointer text-left"
                >
                  {req.satisfied ? (
                    <CheckCircle2
                      className="w-3.5 h-3.5 shrink-0"
                      style={{ color: 'var(--tone-emerald)' }}
                    />
                  ) : (
                    <AlertTriangle
                      className="w-3.5 h-3.5 shrink-0"
                      style={{ color: 'var(--tone-amber)' }}
                    />
                  )}
                  <span>{req.label}</span>
                  <span className="font-mono text-[10px] text-[var(--text-muted)]">
                    [{req.identityNode}]
                  </span>
                </button>
                <span
                  className="font-mono tabular-nums text-[10px] font-semibold"
                  style={{ color: req.satisfied ? 'var(--tone-emerald)' : 'var(--tone-amber)' }}
                >
                  {(req.score * 100).toFixed(0)}%
                </span>
              </div>

              <div className="h-1 bg-[var(--bg-canvas)] rounded-xs overflow-hidden">
                <div
                  className="h-full"
                  style={{
                    width: `${Math.min(100, req.score * 100)}%`,
                    backgroundColor: req.satisfied ? '#10B981' : '#F59E0B',
                  }}
                />
              </div>

              <div className="font-mono text-[10px] text-[var(--text-muted)]">
                {req.objectiveMetrics}
              </div>

              <p className="text-[11px] text-[var(--text-secondary)] leading-snug">
                {renderClickableDefinitionalText(req.relationalTruth)}
              </p>

              <p
                className="text-[11px] leading-snug border-t border-[var(--border-subtle)] pt-1"
                style={{ color: 'var(--text-secondary)' }}
              >
                <span
                  className="font-mono text-[9px] mr-1 font-semibold"
                  style={{ color: 'var(--tone-violet)' }}
                >
                  Voice:
                </span>
                {renderClickableDefinitionalText(req.subjectiveVoice)}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* 2.5 Behaviors -> Identity: Enabling Relational Ability */}
      {resolution.behaviorsAbilityGrant && (
        <div className="p-4 space-y-2.5 bg-[var(--bg-surface)]">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-xs font-semibold" style={{ color: 'var(--tone-amber)' }}>
              Behaviors Enabling Relational Ability
            </h3>
            <span
              className="font-mono tabular-nums text-[10px]"
              style={{ color: 'var(--tone-amber)' }}
            >
              {(resolution.behaviorsAbilityGrant.overallAbilityScore * 100).toFixed(0)}% readiness
            </span>
          </div>
          <p className="text-[11px] text-[var(--text-secondary)] leading-snug">
            {renderClickableDefinitionalText(resolution.behaviorsAbilityGrant.abilitySummary)}
          </p>
          <div className="space-y-1.5">
            {resolution.behaviorsAbilityGrant.requirementAbilities.map((ab) => (
              <div key={ab.requirementId} className="p-2 theme-subcard space-y-1">
                <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                  <button
                    type="button"
                    onClick={() => onSelectIdentityWord(ab.identityNode)}
                    className="text-[var(--text-primary)] hover:underline font-semibold cursor-pointer text-left truncate"
                  >
                    {ab.requirementLabel} [{ab.identityNode}]
                  </button>
                  <span className="tabular-nums shrink-0" style={{ color: 'var(--tone-amber)' }}>
                    {(ab.enablingReadiness * 100).toFixed(0)}%
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                  <span className="text-[var(--text-muted)]">Ops:</span>
                  {ab.enabledByBehaviorWords.slice(0, 3).map((bw) => (
                    <button
                      key={`${ab.requirementId}-${bw}`}
                      type="button"
                      onClick={() => onInspectBehaviorWord(bw)}
                      className="hover:underline cursor-pointer"
                      style={{ color: 'var(--tone-amber)' }}
                    >
                      {bw}
                    </button>
                  ))}
                  {ab.enablingAspectCouples[0] && (
                    <span className="text-[var(--text-muted)]">
                      ·{' '}
                      <span
                        style={{
                          color: readableColor(
                            ASPECT_META[ab.enablingAspectCouples[0].from].color
                          ),
                        }}
                      >
                        {ab.enablingAspectCouples[0].from}
                      </span>
                      →
                      <span
                        style={{
                          color: readableColor(ASPECT_META[ab.enablingAspectCouples[0].to].color),
                        }}
                      >
                        {ab.enablingAspectCouples[0].to}
                      </span>
                    </span>
                  )}
                  <span className="text-[var(--text-muted)] truncate">
                    · {ab.enablingStoredSignatureName}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2.75 Identity -> Behaviors: Executive Control Facilitation */}
      {resolution.behaviorsControlPlan && (
        <div className="p-4 space-y-2.5 bg-[var(--bg-surface)]">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-xs font-semibold text-[var(--accent-text)]">
              Identity Control Facilitated onto Behaviors
            </h3>
            <span className="font-mono text-[10px] text-[var(--accent-text)]">
              {resolution.behaviorsControlPlan.controlModeLabel} ·{' '}
              {(resolution.behaviorsControlPlan.controlGain * 100).toFixed(0)}% gain
            </span>
          </div>
          <p className="text-[11px] text-[var(--text-secondary)] leading-snug">
            {renderClickableDefinitionalText(resolution.behaviorsControlPlan.controlSummary)}
          </p>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] font-mono text-[var(--text-muted)]">
            <span>
              Weakest: {resolution.behaviorsControlPlan.weakestRequirementId} (
              {(resolution.behaviorsControlPlan.weakestRequirementScore * 100).toFixed(0)}%)
            </span>
            <span>·</span>
            <span>
              Order Shift: {resolution.behaviorsControlPlan.preferredOrderShift >= 0 ? '+' : ''}
              {resolution.behaviorsControlPlan.preferredOrderShift}
            </span>
          </div>

          <div className="space-y-1.5">
            {resolution.behaviorsControlPlan.directives.map((dir, dIdx) => {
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
                        onClick={() => onInspectBehaviorWord(dir.behaviorWord)}
                        className="font-semibold hover:underline cursor-pointer"
                        style={{ color: 'var(--tone-amber)' }}
                      >
                        {dir.behaviorWord}
                      </button>
                      <span className="text-[var(--text-muted)]">←</span>
                      <button
                        type="button"
                        onClick={() => onSelectIdentityWord(dir.targetIdentityNode)}
                        className="hover:underline cursor-pointer"
                        style={{ color: 'var(--tone-rose)' }}
                      >
                        {dir.targetIdentityNode}
                      </button>
                    </div>
                    <span className="text-[var(--text-muted)] tabular-nums shrink-0">
                      <span
                        style={{ color: readableColor(ASPECT_META[dir.targetAspectPair.from].color) }}
                      >
                        {dir.targetAspectPair.from}
                      </span>
                      →
                      <span
                        style={{ color: readableColor(ASPECT_META[dir.targetAspectPair.to].color) }}
                      >
                        {dir.targetAspectPair.to}
                      </span>{' '}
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

      {/* 3. Architectural Truths of Relationship */}
      {resolution.relationalTruths.length > 0 && (
        <div className="p-4 space-y-2.5 bg-[var(--bg-surface)]">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-xs font-semibold" style={{ color: 'var(--tone-emerald)' }}>
              Relational Truths Establishing Reality
            </h3>
            <span className="font-mono text-[10px] text-[var(--text-muted)]">
              {resolution.relationalTruths.length} truths
            </span>
          </div>

          <div className="space-y-2">
            {resolution.relationalTruths.map((rt, idx) => (
              <div key={idx} className="p-2.5 theme-subcard space-y-1">
                <div className="flex items-baseline justify-between gap-2 text-[10px] font-mono">
                  <span style={{ color: 'var(--tone-emerald)' }}>{rt.architecturalSource}</span>
                  <span className="tabular-nums text-[var(--text-muted)]">
                    {(rt.confidence * 100).toFixed(0)}%
                  </span>
                </div>
                <p className="text-[11px] text-[var(--text-primary)] leading-snug">
                  {renderClickableDefinitionalText(rt.truthStatement)}
                </p>
                <div className="font-mono text-[10px] text-[var(--text-muted)]">
                  {rt.objectiveBasis}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. Entity Identity Objective Fundamentals */}
      {resolution.entityIdentities.length > 0 && (
        <div className="p-4 space-y-2.5 bg-[var(--bg-surface)]">
          <h3 className="text-xs font-semibold text-[var(--text-primary)]">
            Entity Identity Fundamentals
          </h3>
          <div className="space-y-2">
            {resolution.entityIdentities.map((ent) => (
              <div key={ent.word} className="p-2.5 theme-subcard space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onInspectDefinitionalWord(ent.word)}
                    className="text-xs font-semibold hover:underline cursor-pointer"
                    style={{ color: readableColor(POS_META[ent.pos].color) }}
                  >
                    {ent.word}
                  </button>
                  <span className="font-mono text-[10px] text-[var(--text-muted)]">
                    {ent.signatureCode} · {(ent.identityCoherence * 100).toFixed(0)}% coherent
                  </span>
                </div>
                <div className="font-mono text-[10px] text-[var(--text-muted)] flex flex-wrap gap-x-2.5 gap-y-0.5">
                  <span>Persist {(ent.selfPersistence * 100).toFixed(0)}%</span>
                  <span>· Margin d={ent.separationMargin.toFixed(3)}</span>
                  <span>· Ground {(ent.groundingCentrality * 100).toFixed(0)}%</span>
                  <span style={{ color: readableColor(PRIMITIVE_META[ent.dominantPrimitive].color) }}>
                    · {PRIMITIVE_META[ent.dominantPrimitive].short}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--text-secondary)] leading-snug">
                  {renderClickableDefinitionalText(ent.subjectiveClaim)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. Identity Mesh e^(alpha A) Activations & Cross-Mesh Bridges */}
      <div className="p-4 space-y-2.5 bg-[var(--bg-surface)]">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-xs font-semibold text-[var(--text-primary)]">
            Identity e^(αA) Field & Cross-Mesh Links
          </h3>
          <span className="font-mono text-[10px] text-[var(--text-muted)]">
            {resolution.activatedIdentityNodes.length} active nodes
          </span>
        </div>

        <div className="space-y-1">
          {resolution.activatedIdentityNodes.slice(0, 7).map((act) => {
            const catMeta = IDENTITY_CATEGORY_META[act.category];
            return (
              <button
                key={act.word}
                type="button"
                onClick={() => onSelectIdentityWord(act.word)}
                className="w-full flex items-center gap-2 text-[11px] hover:bg-[var(--bg-elevated)] px-1 py-0.5 cursor-pointer"
                style={{ borderRadius: 'var(--radius-control)' }}
              >
                <span className="w-24 text-left font-medium text-[var(--text-primary)] truncate">
                  {act.word}
                </span>
                <span
                  className="w-9 text-left font-mono text-[10px]"
                  style={{ color: readableColor(catMeta.color) }}
                >
                  {catMeta.short}
                </span>
                <div className="flex-1 h-1.5 bg-[var(--bg-canvas)] rounded-xs overflow-hidden">
                  <div
                    className="h-full"
                    style={{
                      width: `${Math.min(100, act.activation * 100)}%`,
                      backgroundColor: catMeta.color,
                    }}
                  />
                </div>
                <span className="w-9 text-right font-mono tabular-nums text-[10px] text-[var(--text-muted)]">
                  {(act.activation * 100).toFixed(0)}%
                </span>
              </button>
            );
          })}
        </div>

        {resolution.interconnectedIdentityPaths.length > 0 && (
          <div className="p-2.5 theme-subcard space-y-1">
            <div className="font-mono text-[10px] text-[var(--text-muted)]">
              Identity Objective → Subjective Paths
            </div>
            {resolution.interconnectedIdentityPaths.map((p, idx) => (
              <div
                key={`${p.from}-${p.to}-${idx}`}
                className="flex items-center justify-between gap-2 text-[10px] font-mono"
              >
                <div className="flex flex-wrap items-center gap-1 min-w-0">
                  {p.nodes.map((nd, nIdx) => (
                    <React.Fragment key={`${nd}-${nIdx}`}>
                      <button
                        type="button"
                        onClick={() => onSelectIdentityWord(nd)}
                        className="text-[var(--text-primary)] hover:underline cursor-pointer"
                      >
                        {nd}
                      </button>
                      {nIdx < p.nodes.length - 1 && (
                        <span className="text-[var(--text-muted)]">→</span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
                <span className="shrink-0 tabular-nums" style={{ color: 'var(--tone-amber)' }}>
                  w={p.weight.toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        )}

        {idMeta && (
          <div className="p-2.5 theme-subcard space-y-1.5 text-[10px] font-mono">
            <div className="text-[var(--text-muted)]">
              Cross-Mesh Links for "{idMeta.word}"
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[var(--text-muted)]">System:</span>
              {idMeta.linksToSystem
                .filter((w) => systemModel.wordMap[w])
                .map((w) => (
                  <button
                    key={`sys-${w}`}
                    type="button"
                    onClick={() => onInspectSystemWord(w)}
                    className="text-[var(--accent-text)] hover:underline cursor-pointer"
                  >
                    {w}
                  </button>
                ))}
              <span className="text-[var(--text-muted)]">·</span>
              <span className="text-[var(--text-muted)]">Behaviors:</span>
              {idMeta.linksToBehaviors
                .filter((w) => behaviorsModel.wordMap[w])
                .map((w) => (
                  <button
                    key={`beh-${w}`}
                    type="button"
                    onClick={() => onInspectBehaviorWord(w)}
                    className="hover:underline cursor-pointer"
                    style={{ color: 'var(--tone-amber)' }}
                  >
                    {w}
                  </button>
                ))}
              <span className="text-[var(--text-muted)]">·</span>
              <span className="text-[var(--text-muted)]">Speech:</span>
              {idMeta.linksToSpeech.map((w) => (
                <button
                  key={`sp-${w}`}
                  type="button"
                  onClick={() => onInspectSpeechWord(w, probeResult.probeInput)}
                  className="hover:underline cursor-pointer"
                  style={{ color: 'var(--tone-violet)' }}
                >
                  {w}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
