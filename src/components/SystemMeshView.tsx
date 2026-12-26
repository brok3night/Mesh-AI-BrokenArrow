import React, { useMemo } from 'react';
import { ArrowRight, Play, X } from 'lucide-react';
import { ASPECT_META, ASPECT_ORDER, POS_META } from '../data/closedLexicon';
import { SYSTEM_CATEGORY_META, SYSTEM_META_MAP } from '../data/systemLexicon';
import { BEHAVIOR_CATEGORY_META } from '../data/behaviorsLexicon';
import { PRIMITIVE_META } from '../engine/relationalPrimitives';
import { RelationalMeshModel } from '../types/lexicon';
import {
  EnactedDefinitionalHighlight,
  NexusMeshId,
  SystemEnactmentResult,
} from '../types/system';
import { useTheme } from '../theme/themeConfig';

interface SystemComprehensionBarProps {
  targetModel: RelationalMeshModel;
  questionInput: string;
  onChangeQuestionInput: (q: string) => void;
  enactment: SystemEnactmentResult | null;
  onRunEnactment: (question: string) => void;
  onClearEnactment: () => void;
  onEnactOnDefinitionalMesh: (highlight: EnactedDefinitionalHighlight) => void;
  onInspectTargetWord: (word: string) => void;
  onSelectSystemWord?: (word: string) => void;
  onInspectBehaviorWord?: (word: string) => void;
  onInspectIdentityWord?: (word: string, query?: string) => void;
  onInspectSpeechWord?: (word: string, question?: string) => void;
  onInspectAudioWord?: (word: string, query?: string) => void;
}

export const SystemComprehensionBar: React.FC<SystemComprehensionBarProps> = ({
  targetModel,
  questionInput,
  onChangeQuestionInput,
  enactment,
  onRunEnactment,
  onClearEnactment,
  onEnactOnDefinitionalMesh,
  onInspectTargetWord,
  onSelectSystemWord,
  onInspectBehaviorWord,
  onInspectIdentityWord,
  onInspectSpeechWord,
  onInspectAudioWord,
}) => {
  const { readableColor, accentHex } = useTheme();
  const targetWordSet = useMemo(
    () => new Set(targetModel.words.map((w) => w.word)),
    [targetModel.words]
  );

  const renderClickableStatement = (text: string) => {
    const parts = text.split(/(\b[a-z]+\b)/gi);
    return parts.map((part, idx) => {
      const lower = part.toLowerCase();
      if (/^[a-z]+$/i.test(part) && targetWordSet.has(lower)) {
        const isAnchor = enactment?.parse.anchoredDefinitionalWords.includes(lower);
        const posColor = POS_META[targetModel.wordMap[lower].pos].color;
        return (
          <button
            key={idx}
            type="button"
            onClick={() => onInspectTargetWord(lower)}
            className={`hover:underline cursor-pointer ${
              isAnchor ? 'font-semibold' : 'font-medium'
            }`}
            style={{ color: readableColor(posColor) }}
            title={`Inspect "${lower}" in Definitional Mesh`}
          >
            {part}
          </button>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  const handleTriggerEnactToDefinitional = () => {
    if (!enactment) return;
    const anchors = enactment.parse.anchoredDefinitionalWords;
    const primaryWord = anchors[0] ?? enactment.enactedDefinitionalWords[0] ?? 'thing';
    const compareWord = anchors[1] && anchors[1] !== primaryWord ? anchors[1] : null;

    const highlightedEdges: string[] = [];
    enactment.enactedPaths.forEach((p) => {
      for (let i = 0; i < p.nodes.length - 1; i++) {
        highlightedEdges.push(`${p.nodes[i]}->${p.nodes[i + 1]}`);
      }
    });

    onEnactOnDefinitionalMesh({
      question: enactment.parse.rawQuestion,
      statement: enactment.meaningConsolidation.headline || enactment.statement,
      primaryWord,
      compareWord,
      highlightedWords: enactment.enactedDefinitionalWords,
      highlightedEdges,
    });
  };

  const handleJumpToStageMesh = (meshId: NexusMeshId, focusNode: string) => {
    if (!enactment) return;
    if (meshId === 'system') {
      onSelectSystemWord?.(focusNode);
    } else if (meshId === 'behaviors') {
      onInspectBehaviorWord?.(focusNode);
    } else if (meshId === 'definitional') {
      onInspectTargetWord(focusNode);
    } else if (meshId === 'identity') {
      onInspectIdentityWord?.(focusNode, enactment.parse.rawQuestion);
    } else if (meshId === 'speech') {
      onInspectSpeechWord?.(focusNode, enactment.parse.rawQuestion);
    } else if (meshId === 'audio') {
      onInspectAudioWord?.(focusNode, enactment.parse.rawQuestion);
    }
  };

  return (
    <div className="px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-2.5 shrink-0">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (questionInput.trim()) {
            onRunEnactment(questionInput);
          }
        }}
        className="flex items-center gap-2"
      >
        <input
          type="text"
          value={questionInput}
          onChange={(e) => onChangeQuestionInput(e.target.value)}
          placeholder="Ask any general question (e.g., How does vision work without light? Why do cold waves freeze water?)"
          aria-label="General question for System Mesh linguistic comprehension"
          className="theme-input flex-1 px-3 py-1.5 text-xs"
        />
        {questionInput && (
          <button
            type="button"
            onClick={onClearEnactment}
            aria-label="Clear question and enactment"
            className="theme-btn-secondary p-1.5 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
        <button
          type="submit"
          disabled={!questionInput.trim()}
          className="theme-btn-primary px-3.5 py-1.5 text-xs font-medium flex items-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap"
        >
          <Play className="w-3.5 h-3.5" />
          Comprehend & Enact
        </button>
      </form>

      {enactment && (
        <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                <span className="text-[var(--tone-emerald)] font-semibold">
                  {enactment.meaningConsolidation.conceptualPattern}
                </span>
                <span className="text-[var(--text-muted)]" aria-hidden="true">·</span>
                <span className="text-[var(--accent-text)]">{enactment.parse.intentLabel}</span>
              </div>
              <p className="text-xs font-medium text-[var(--text-primary)] leading-relaxed">
                {renderClickableStatement(enactment.meaningConsolidation.headline)}
              </p>
              <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                {renderClickableStatement(enactment.meaningConsolidation.synthesis)}
              </p>
              <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                <span className="font-mono text-[10px] text-[var(--text-muted)] mr-1.5">Resolution:</span>
                {renderClickableStatement(enactment.statement)}
              </p>
              {enactment.identityResolution && (
                <p className="text-[11px] text-[var(--tone-rose)] leading-relaxed">
                  <button
                    type="button"
                    onClick={() =>
                      onInspectIdentityWord?.(
                        enactment.orchestration?.downstreamSync.identityFocusWord ?? 'identity',
                        enactment.parse.rawQuestion
                      )
                    }
                    className="font-mono text-[10px] text-[var(--tone-rose)] hover:underline mr-1.5 cursor-pointer"
                  >
                    Identity Voice:
                  </button>
                  {renderClickableStatement(
                    enactment.identityResolution.subjectiveSpeech.firstPersonStatement
                  )}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={handleTriggerEnactToDefinitional}
              className="px-2.5 py-1 text-[11px] font-medium border border-[var(--tone-emerald-border)] bg-[var(--tone-emerald-soft)] text-[var(--tone-emerald)] rounded-[var(--radius-control)] flex items-center gap-1 shrink-0 cursor-pointer transition-colors whitespace-nowrap"
            >
              Trace on Definitional Mesh
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] font-mono text-[var(--text-secondary)]">
            <span>
              Anchored: {enactment.parse.anchoredDefinitionalWords.join(', ')}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Pipeline: {enactment.parse.enactedPipeline.slice(0, 4).map((p) => p.word).join(' → ')}
            </span>
            {enactment.systemBehaviorPathings && enactment.systemBehaviorPathings[0] && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[var(--accent-text)]">
                  Pathing: {enactment.systemBehaviorPathings[0].systemNodes.join(' → ')}
                </span>
              </>
            )}
            {enactment.identityResolution && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() =>
                    onInspectIdentityWord?.(
                      enactment.orchestration?.downstreamSync.identityFocusWord ?? 'identity',
                      enactment.parse.rawQuestion
                    )
                  }
                  className="text-[var(--tone-rose)] hover:underline cursor-pointer"
                >
                  Identity:{' '}
                  {(enactment.identityResolution.overallCoherence * 100).toFixed(0)}% (
                  {
                    enactment.identityResolution.requirementsAudit.filter((r) => r.satisfied)
                      .length
                  }
                  /5 reqs)
                </button>
                {enactment.identityResolution.behaviorsControlPlan && (
                  <>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() =>
                        onInspectBehaviorWord?.(
                          enactment.identityResolution?.behaviorsControlPlan?.directives[0]
                            ?.behaviorWord ??
                            enactment.orchestration?.downstreamSync.behaviorFocusWord ??
                            'cascade'
                        )
                      }
                      className="text-[var(--tone-amber)] hover:underline cursor-pointer"
                      title={enactment.identityResolution.behaviorsControlPlan.controlSummary}
                    >
                      Behaviors Ctrl:{' '}
                      {enactment.identityResolution.behaviorsControlPlan.controlModeLabel} (
                      {(
                        enactment.identityResolution.behaviorsControlPlan.controlGain * 100
                      ).toFixed(0)}
                      %)
                    </button>
                  </>
                )}
              </>
            )}
            {enactment.speechRealization && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() =>
                    onInspectSpeechWord?.(
                      enactment.speechRealization?.firedRules[0]?.word ?? 'syntax',
                      enactment.parse.rawQuestion
                    )
                  }
                  className="text-[var(--tone-emerald)] hover:underline cursor-pointer"
                >
                  Speech: {enactment.speechRealization.clauseFrame} (
                  {enactment.speechRealization.grammarAudit.passed ? 'audit pass' : 'audit check'})
                </button>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="text-[var(--tone-violet)]">
              Inference: {enactment.structuralInference.summaryLine}
            </span>
          </div>

          {enactment.orchestration && (
            <div className="pt-2 border-t border-[var(--border-subtle)] grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-1.5">
              {enactment.orchestration.stages.map((st) => {
                const accent =
                  st.meshId === 'system'
                    ? 'border-[var(--accent-border)] text-[var(--accent-text)]'
                    : st.meshId === 'behaviors'
                    ? 'border-[var(--tone-amber-border)] text-[var(--tone-amber)]'
                    : st.meshId === 'definitional'
                    ? 'border-[var(--tone-emerald-border)] text-[var(--tone-emerald)]'
                    : st.meshId === 'identity'
                    ? 'border-[var(--tone-rose-border)] text-[var(--tone-rose)]'
                    : st.meshId === 'audio'
                    ? 'border-[#2DD4BF55] text-[#2DD4BF]'
                    : 'border-[var(--tone-violet-border)] text-[var(--tone-violet)]';
                return (
                  <button
                    key={st.meshId}
                    type="button"
                    onClick={() => handleJumpToStageMesh(st.meshId, st.delegatedFocusNode)}
                    className={`px-2 py-1.5 bg-[var(--bg-canvas)] border rounded-[var(--radius-control)] text-left hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer min-w-0 ${accent}`}
                    title={st.delegationDirective}
                  >
                    <div className="flex items-center justify-between gap-1 text-[10px] font-mono">
                      <span className="font-semibold truncate">
                        {st.stage}. {st.meshLabel}
                      </span>
                      <span className="text-[var(--text-primary)] shrink-0">{st.delegatedFocusNode}</span>
                    </div>
                    <div className="text-[10px] font-mono text-[var(--text-muted)] truncate mt-0.5">
                      {st.metricsSummary}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

interface SystemComprehensionPanelProps {
  systemModel: RelationalMeshModel;
  targetModel: RelationalMeshModel;
  enactment: SystemEnactmentResult | null;
  onSelectSystemWord: (word: string) => void;
  onInspectTargetWord: (word: string) => void;
  onInspectBehaviorWord?: (word: string) => void;
  onInspectIdentityWord?: (word: string, query?: string) => void;
  onInspectSpeechWord?: (word: string, question?: string) => void;
  onInspectAudioWord?: (word: string, query?: string) => void;
}

export const SystemComprehensionPanel: React.FC<SystemComprehensionPanelProps> = ({
  systemModel,
  targetModel,
  enactment,
  onSelectSystemWord,
  onInspectTargetWord,
  onInspectBehaviorWord,
  onInspectIdentityWord,
  onInspectSpeechWord,
  onInspectAudioWord,
}) => {
  const { readableColor, accentHex } = useTheme();
  const topActiveSystemWords = useMemo(() => {
    if (!enactment) return [];
    return Object.entries(enactment.parse.systemActivations)
      .filter(([, v]) => v >= 0.24)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);
  }, [enactment]);

  if (!enactment) {
    return (
      <div className="flex-1 p-5 flex flex-col justify-center space-y-3 text-xs text-[var(--text-secondary)]">
        <div className="text-sm font-medium text-[var(--text-primary)]">
          Universal Language Comprehension
        </div>
        <p className="leading-relaxed">
          Enter any general question above. The closed {systemModel.words.length}-word System Mesh parses syntax via linguistic rules, propagates triggers through e^(αA), and enacts steered pathways across any target mesh ({targetModel.words.length} words loaded).
        </p>
      </div>
    );
  }

  const { speechTokens, clauseStructure, linguisticRulesFired } = enactment.parse;
  const { meaningConsolidation, structuralInference } = enactment;
  const targetWordSet = new Set(targetModel.words.map((w) => w.word));

  const renderInteractiveTargetText = (text: string) => {
    const parts = text.split(/(\b[a-z]+\b)/gi);
    return parts.map((part, idx) => {
      const lower = part.toLowerCase();
      if (/^[a-z]+$/i.test(part) && targetWordSet.has(lower)) {
        const posColor = POS_META[targetModel.wordMap[lower].pos].color;
        return (
          <button
            key={idx}
            type="button"
            onClick={() => onInspectTargetWord(lower)}
            className="hover:underline font-medium cursor-pointer"
            style={{ color: readableColor(posColor) }}
            title={`Inspect "${lower}" in Definitional Mesh`}
          >
            {part}
          </button>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  const maxOrderFlow = Math.max(
    0.001,
    ...structuralInference.exponentialEmergence.map((pt) =>
      pt.interAnchorWeight > 0 ? pt.interAnchorWeight : pt.clusterFlow
    )
  );

  const handleJumpStage = (meshId: NexusMeshId, node: string) => {
    if (meshId === 'system') onSelectSystemWord(node);
    else if (meshId === 'behaviors') onInspectBehaviorWord?.(node);
    else if (meshId === 'definitional') onInspectTargetWord(node);
    else if (meshId === 'identity') onInspectIdentityWord?.(node, enactment.parse.rawQuestion);
    else if (meshId === 'speech') onInspectSpeechWord?.(node, enactment.parse.rawQuestion);
    else if (meshId === 'audio') onInspectAudioWord?.(node, enactment.parse.rawQuestion);
  };

  return (
    <div className="flex-1 overflow-y-auto divide-y divide-[var(--border-subtle)]">
      {/* -1. Primary System Nexus Orchestration & Cross-Mesh Delegation */}
      {enactment.orchestration && (
        <div className="p-4 space-y-2.5 bg-[var(--bg-surface)]">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-xs font-semibold text-[var(--accent-text)]">
              System Nexus Orchestration & Delegation
            </h3>
            <span className="font-mono text-[10px] text-[var(--text-secondary)]">
              5-mesh loop
            </span>
          </div>
          <div className="font-mono text-[10px] text-[var(--text-primary)] leading-snug">
            {enactment.orchestration.orchestrationSummary}
          </div>

          <div className="space-y-1.5">
            {enactment.orchestration.stages.map((st) => {
              const stageColor =
                st.meshId === 'system'
                  ? accentHex
                  : st.meshId === 'behaviors'
                  ? '#F59E0B'
                  : st.meshId === 'definitional'
                  ? '#10B981'
                  : st.meshId === 'identity'
                  ? '#FB7185'
                  : '#A78BFA';
              return (
                <div
                  key={st.meshId}
                  className="p-2 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <button
                      type="button"
                      onClick={() => handleJumpStage(st.meshId, st.delegatedFocusNode)}
                      className="font-semibold hover:underline cursor-pointer text-left truncate"
                      style={{ color: readableColor(stageColor) }}
                    >
                      {st.stage}. {st.meshLabel} → {st.delegatedFocusNode}
                    </button>
                    <span className="font-mono text-[10px] text-[var(--text-secondary)] shrink-0">
                      {st.metricsSummary}
                    </span>
                  </div>
                  <p className="text-[10px] text-[var(--text-primary)] leading-snug">
                    {st.delegationDirective}
                  </p>
                  {st.delegatedNodes.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-[var(--text-muted)]">
                      <span>Nodes:</span>
                      {st.delegatedNodes.map((dn) => (
                        <button
                          key={dn}
                          type="button"
                          onClick={() => handleJumpStage(st.meshId, dn)}
                          className="text-[var(--text-primary)] hover:text-[var(--accent-text)] hover:underline cursor-pointer"
                        >
                          {dn}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="p-2 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1">
            <div className="font-mono text-[10px] text-[var(--text-secondary)]">
              Cross-Mesh Bridges ({enactment.orchestration.bridges.length} active)
            </div>
            {enactment.orchestration.bridges.map((br, idx) => (
              <div
                key={`${br.fromMesh}-${br.toMesh}-${idx}`}
                className="text-[10px] space-y-0.5 pb-1 last:pb-0 border-b last:border-b-0 border-[var(--border-subtle)]"
              >
                <div className="flex items-center justify-between gap-2 font-mono">
                  <div className="flex items-center gap-1 min-w-0 truncate text-[var(--text-primary)]">
                    <button
                      type="button"
                      onClick={() => handleJumpStage(br.fromMesh, br.fromNode)}
                      className="hover:text-[var(--accent-text)] hover:underline cursor-pointer truncate"
                    >
                      {br.fromMesh}[{br.fromNode}]
                    </button>
                    <span className="text-[var(--text-muted)]">→</span>
                    <button
                      type="button"
                      onClick={() => handleJumpStage(br.toMesh, br.toNode)}
                      className="hover:text-[var(--accent-text)] hover:underline cursor-pointer truncate"
                    >
                      {br.toMesh}[{br.toNode}]
                    </button>
                  </div>
                  <span className="tabular-nums text-[var(--tone-amber)] shrink-0">
                    w={br.weight.toFixed(3)}
                  </span>
                </div>
                <div className="text-[var(--text-secondary)] leading-snug">{br.mechanism}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 0. Higher-Level Consolidated Meaning */}
      <div className="p-4 space-y-3 bg-[var(--bg-surface-alt)]">
        <div className="space-y-1">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-xs font-semibold text-[var(--tone-emerald)]">
              Higher-Level Meaning Consolidation
            </h3>
            <span className="font-mono text-[10px] text-[var(--text-secondary)] text-right">
              {meaningConsolidation.conceptualPattern}
            </span>
          </div>
          <p className="text-xs font-medium text-[var(--text-primary)] leading-relaxed">
            {renderInteractiveTargetText(meaningConsolidation.headline)}
          </p>
        </div>

        <p className="text-xs text-[var(--text-primary)] leading-relaxed">
          {renderInteractiveTargetText(meaningConsolidation.synthesis)}
        </p>

        <div className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1">
          <div className="font-mono text-[10px] text-[var(--accent-text)]">Role & Field Dynamics</div>
          <p className="text-[11px] text-[var(--text-primary)] leading-relaxed">
            {renderInteractiveTargetText(meaningConsolidation.roleDynamics)}
          </p>
        </div>

        <div className="space-y-2">
          {meaningConsolidation.pillars.map((pillar, idx) => (
            <div
              key={`${pillar.label}-${idx}`}
              className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[11px] font-semibold text-[var(--text-primary)]">{pillar.label}</span>
              </div>
              <p className="text-[11px] text-[var(--text-primary)] leading-relaxed">
                {renderInteractiveTargetText(pillar.summary)}
              </p>
              <div className="font-mono text-[10px] text-[var(--text-muted)] pt-0.5">
                {pillar.structuralBasis}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 0.5 Structural Inference & Inverse Proximity Patterning */}
      <div className="p-4 space-y-3 bg-[var(--bg-surface)]">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-xs font-semibold text-[var(--tone-violet)]">
            Structural Inference & Inverse Proximity
          </h3>
          <span className="font-mono text-[10px] text-[var(--text-secondary)] text-right">
            {structuralInference.subgraphDensity.densityRegime}
          </span>
        </div>

        {/* Formulated Structural Conclusions */}
        {structuralInference.conclusions.length > 0 && (
          <div className="space-y-2">
            {structuralInference.conclusions.map((conc, cIdx) => (
              <div
                key={`${conc.kind}-${cIdx}`}
                className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[var(--text-primary)]">
                    {conc.title}
                  </span>
                  <span className="font-mono tabular-nums text-[10px] text-[var(--tone-violet)] shrink-0">
                    {(conc.confidence * 100).toFixed(0)}% conf
                  </span>
                </div>
                <p className="text-[11px] text-[var(--text-primary)] leading-relaxed">
                  {renderInteractiveTargetText(conc.statement)}
                </p>
                <div className="font-mono text-[10px] text-[var(--text-muted)]">
                  {conc.evidence}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Node Proximity & Subgraph Density Telemetry */}
        <div className="grid grid-cols-2 gap-1.5 text-[11px]">
          <div className="px-2.5 py-1.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)]">
            <div className="font-mono text-[10px] text-[var(--text-muted)]">Node Proximity</div>
            <div className="font-mono tabular-nums text-[var(--text-primary)] mt-0.5">
              e^(αA) {(structuralInference.nodeProximity.exponentialProximity * 100).toFixed(0)}% · Harm{' '}
              {(structuralInference.nodeProximity.harmonicSimilarity * 100).toFixed(0)}%
            </div>
            <div className="font-mono tabular-nums text-[10px] text-[var(--text-secondary)]">
              Overlap {(structuralInference.nodeProximity.neighborhoodOverlap * 100).toFixed(0)}% · Asym{' '}
              {(structuralInference.nodeProximity.directionalAsymmetry * 100).toFixed(0)}%
            </div>
          </div>
          <div className="px-2.5 py-1.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)]">
            <div className="font-mono text-[10px] text-[var(--text-muted)]">Subgraph Density</div>
            <div className="font-mono tabular-nums text-[var(--text-primary)] mt-0.5">
              {(structuralInference.subgraphDensity.localEdgeDensity * 100).toFixed(1)}% (
              {structuralInference.subgraphDensity.clusteringRatio.toFixed(1)}× base)
            </div>
            <div className="font-mono tabular-nums text-[10px] text-[var(--text-secondary)]">
              {structuralInference.subgraphDensity.nodeCount} nodes ·{' '}
              {structuralInference.subgraphDensity.edgeCount} links
            </div>
          </div>
        </div>

        {/* Evaluative Exponential Order Emergence (k = 1..K) */}
        <div className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1.5">
          <div className="flex items-baseline justify-between text-[11px]">
            <span className="text-[var(--text-primary)] font-medium">Exponential Emergence by Order</span>
            <span className="font-mono text-[10px] text-[var(--tone-amber)]">
              Peak k={structuralInference.peakEmergenceOrder}
            </span>
          </div>
          <div className="space-y-1">
            {structuralInference.exponentialEmergence.map((pt) => {
              const rawVal = pt.interAnchorWeight > 0 ? pt.interAnchorWeight : pt.clusterFlow;
              const isPeak = pt.order === structuralInference.peakEmergenceOrder;
              return (
                <div key={pt.order} className="flex items-center gap-2 text-[10px] font-mono">
                  <span className={`w-7 ${isPeak ? 'text-[var(--tone-amber)] font-semibold' : 'text-[var(--text-secondary)]'}`}>
                    k={pt.order}
                  </span>
                  <div className="flex-1 h-1.5 bg-[var(--bg-elevated)] rounded-[var(--radius-control)] overflow-hidden">
                    <div
                      className="h-full"
                      style={{
                        width: `${Math.min(100, (rawVal / maxOrderFlow) * 100)}%`,
                        backgroundColor: isPeak ? '#F59E0B' : accentHex,
                      }}
                    />
                  </div>
                  <span className="w-12 text-right tabular-nums text-[var(--text-secondary)]">
                    {rawVal.toFixed(3)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* All 6 Aspect Tensor Dimensions + Evaluative Multidimensional Profile */}
        <div className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-2">
          <div className="text-[11px] text-[var(--text-primary)] font-medium">
            6-Aspect Tensor & Multidimensional Primitives
          </div>
          <div className="space-y-1">
            {structuralInference.aspectDimensions.map((dim) => (
              <div key={dim.aspect} className="flex items-center justify-between gap-2 text-[10px]">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="font-mono font-medium w-16 shrink-0"
                    style={{ color: readableColor(ASPECT_META[dim.aspect].color) }}
                  >
                    {dim.aspect}
                  </span>
                  <span className="font-mono text-[var(--text-muted)] shrink-0">→</span>
                  <span
                    className="font-mono shrink-0"
                    style={{ color: readableColor(ASPECT_META[dim.topCoupledTargetAspect].color) }}
                  >
                    {dim.topCoupledTargetAspect}
                  </span>
                  {dim.exemplarWords.length > 0 && (
                    <span className="text-[var(--text-muted)] truncate">
                      ({dim.exemplarWords.slice(0, 2).join(', ')})
                    </span>
                  )}
                </div>
                <span className="font-mono tabular-nums text-[var(--text-primary)] shrink-0">
                  {(dim.weight * 100).toFixed(0)}%
                </span>
              </div>
            ))}
          </div>

          <div className="pt-1.5 border-t border-[var(--border-subtle)] flex flex-wrap gap-x-3 gap-y-1 text-[10px] font-mono">
            {structuralInference.activePrimitives.slice(0, 4).map((prim) => (
              <span key={prim.id} style={{ color: readableColor(PRIMITIVE_META[prim.id].color) }}>
                {prim.label} {(prim.score * 100).toFixed(0)}%
              </span>
            ))}
          </div>
        </div>

        {/* Related Properties & THEIR Proximity */}
        {structuralInference.propertyProximities.length > 0 && (
          <div className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-2">
            <div className="text-[11px] text-[var(--text-primary)] font-medium">
              Related Properties & Property-to-Property Proximity
            </div>
            <div className="space-y-1.5">
              {structuralInference.propertyProximities.slice(0, 5).map((pp, pIdx) => (
                <div
                  key={`${pp.propA}-${pp.propB}-${pIdx}`}
                  className="text-[11px] pb-1.5 last:pb-0 border-b last:border-b-0 border-[var(--border-subtle)] space-y-0.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1 min-w-0 truncate">
                      <button
                        type="button"
                        onClick={() => onInspectTargetWord(pp.propA)}
                        className="font-medium hover:underline cursor-pointer"
                        style={{ color: readableColor(POS_META[pp.posA].color) }}
                      >
                        {pp.propA}
                      </button>
                      <span className="text-[10px] font-mono text-[var(--text-muted)]">[{pp.ownerA}]</span>
                      <span className="text-[var(--text-muted)]">↔</span>
                      <button
                        type="button"
                        onClick={() => onInspectTargetWord(pp.propB)}
                        className="font-medium hover:underline cursor-pointer"
                        style={{ color: readableColor(POS_META[pp.posB].color) }}
                      >
                        {pp.propB}
                      </button>
                      <span className="text-[10px] font-mono text-[var(--text-muted)]">[{pp.ownerB}]</span>
                    </div>
                    <span className="font-mono tabular-nums text-[10px] text-[var(--accent-text)] shrink-0">
                      {pp.inverseDistanceWeight}× inv
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 font-mono text-[10px] text-[var(--text-muted)]">
                    <span>exp {(pp.exponentialProximity * 100).toFixed(0)}%</span>
                    <span>· harm {(pp.harmonicSimilarity * 100).toFixed(0)}%</span>
                    {pp.bridgeAspect && <span>· {pp.bridgeAspect}</span>}
                    {pp.sharedMediator && (
                      <span>
                        · via{' '}
                        <button
                          type="button"
                          onClick={() => onInspectTargetWord(pp.sharedMediator!)}
                          className="text-[var(--tone-emerald)] hover:underline cursor-pointer"
                        >
                          {pp.sharedMediator}
                        </button>
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Linguistic Rule Inverse Proximity Patterning */}
        {structuralInference.inverseProximityPatterns.length > 0 && (
          <div className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-2">
            <div className="text-[11px] text-[var(--text-primary)] font-medium">
              Linguistic Rule Inverse Proximity Patterns
            </div>
            <div className="space-y-2">
              {structuralInference.inverseProximityPatterns.map((pat, patIdx) => (
                <div
                  key={`${pat.ruleName}-${patIdx}`}
                  className="space-y-0.5 pb-1.5 last:pb-0 border-b last:border-b-0 border-[var(--border-subtle)]"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[var(--tone-amber)]">
                      {pat.ruleName}
                    </span>
                    <span className="font-mono tabular-nums text-[10px] text-[var(--text-secondary)] shrink-0">
                      {pat.inverseProximityScore}× · slot Δ{pat.lexicalSlotDistance}
                    </span>
                  </div>
                  <div className="font-mono text-[10px] text-[var(--text-muted)]">
                    {pat.linguisticCue}
                  </div>
                  <p className="text-[11px] text-[var(--text-primary)] leading-relaxed">
                    {renderInteractiveTargetText(pat.insight)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 0.75 Behaviors Signature Reasoning & System Facilitation */}
      {enactment.behaviorsFacilitation && (
        <div className="p-4 space-y-2.5 bg-[var(--bg-surface-alt)]">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-xs font-semibold text-[var(--accent-text)]">
              Behaviors Signature Facilitation
            </h3>
            <span className="font-mono text-[10px] text-[var(--text-secondary)]">
              {enactment.behaviorsFacilitation.storedSignaturesApplied.length} stored ops
            </span>
          </div>

          <p className="text-[11px] text-[var(--text-primary)] leading-relaxed">
            {renderInteractiveTargetText(enactment.behaviorsFacilitation.higherLevelSummary)}
          </p>

          {enactment.behaviorsFacilitation.aspectContext?.dominantPairs.length > 0 && (
            <div className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-mono text-[10px] text-[var(--tone-amber)]">
                  Aspect-to-Aspect Relational Context
                </span>
                <span className="font-mono tabular-nums text-[10px] text-[var(--text-muted)]">
                  {(enactment.behaviorsFacilitation.aspectContext.aspectTensionRatio * 100).toFixed(0)}% emergent
                </span>
              </div>
              <p className="text-[11px] text-[var(--text-primary)] leading-relaxed">
                {renderInteractiveTargetText(
                  enactment.behaviorsFacilitation.aspectContext.contextSummary
                )}
              </p>
              <div className="space-y-1 pt-1 border-t border-[var(--border-subtle)]">
                {enactment.behaviorsFacilitation.aspectContext.dominantPairs
                  .slice(0, 3)
                  .map((pair) => (
                    <div
                      key={`${pair.fromAspect}->${pair.toAspect}`}
                      className="flex items-center justify-between gap-2 text-[10px]"
                    >
                      <div className="flex items-center gap-1.5 min-w-0 truncate">
                        <span
                          className="font-mono shrink-0"
                          style={{ color: readableColor(ASPECT_META[pair.fromAspect].color) }}
                        >
                          {pair.fromAspect}
                        </span>
                        <span className="font-mono text-[var(--text-muted)] shrink-0">→</span>
                        <span
                          className="font-mono shrink-0"
                          style={{ color: readableColor(ASPECT_META[pair.toAspect].color) }}
                        >
                          {pair.toAspect}
                        </span>
                        <button
                          type="button"
                          onClick={() => onInspectBehaviorWord?.(pair.governingBehavior)}
                          className="font-mono text-[var(--accent-text)] hover:underline cursor-pointer shrink-0"
                        >
                          [{pair.governingBehavior}]
                        </button>
                        {pair.exemplarInterconnections[0] && (
                          <span className="text-[var(--text-secondary)] truncate">
                            {pair.exemplarInterconnections[0].sourceWord}→
                            {pair.exemplarInterconnections[0].targetWord}
                          </span>
                        )}
                      </div>
                      <span className="font-mono tabular-nums text-[var(--text-secondary)] shrink-0">
                        {(pair.strength * 100).toFixed(0)}%
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            {enactment.behaviorsFacilitation.activatedBehaviors.slice(0, 6).map((b) => {
              const catMeta = BEHAVIOR_CATEGORY_META[b.category];
              return (
                <button
                  key={b.word}
                  type="button"
                  onClick={() => onInspectBehaviorWord?.(b.word)}
                  className="w-full flex items-center gap-2 text-[11px] hover:bg-[var(--bg-elevated)] px-1 py-0.5 rounded-[var(--radius-control)] cursor-pointer"
                >
                  <span className="w-24 text-left font-medium text-[var(--text-primary)] truncate">
                    {b.word}
                  </span>
                  <span className="w-8 text-left font-mono text-[10px]" style={{ color: readableColor(catMeta.color) }}>
                    {catMeta.short}
                  </span>
                  <div className="flex-1 h-1.5 bg-[var(--bg-elevated)] rounded-[var(--radius-control)] overflow-hidden">
                    <div
                      className="h-full"
                      style={{
                        width: `${Math.min(100, b.activation * 100)}%`,
                        backgroundColor: catMeta.color,
                      }}
                    />
                  </div>
                  <span className="w-9 text-right font-mono tabular-nums text-[10px] text-[var(--text-secondary)]">
                    {(b.activation * 100).toFixed(0)}%
                  </span>
                </button>
              );
            })}
          </div>

          {enactment.behaviorsFacilitation.storedSignaturesApplied.length > 0 && (
            <div className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1">
              <div className="font-mono text-[10px] text-[var(--text-muted)]">
                Stored Signatures Modulating System Search
              </div>
              {enactment.behaviorsFacilitation.storedSignaturesApplied.map((op) => (
                <div key={op.id} className="text-[11px] space-y-0.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onInspectBehaviorWord?.(op.behaviorWord)}
                      className="font-medium text-[var(--accent-text)] hover:underline cursor-pointer"
                    >
                      {op.name}
                    </button>
                    <span className="font-mono text-[10px] text-[var(--tone-amber)]">
                      k={op.preferredOrder}
                    </span>
                  </div>
                  <div className="font-mono text-[10px] text-[var(--text-muted)]">
                    Boosts: {op.systemOperators.slice(0, 4).join(', ')} · Exemplars:{' '}
                    {op.definitionalAnchorExamples.slice(0, 3).join(', ')}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 0.85 System -> Behaviors Relational Pathings & Speech Syntax Governance */}
      {enactment.systemBehaviorPathings && enactment.systemBehaviorPathings.length > 0 && (
        <div className="p-4 space-y-2.5 bg-[var(--bg-surface)]">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-xs font-semibold text-[var(--tone-emerald)]">
              System → Behaviors Relational Pathings
            </h3>
            <span className="font-mono text-[10px] text-[var(--text-secondary)]">
              {enactment.systemBehaviorPathings.length} directed routes
            </span>
          </div>

          <div className="space-y-2">
            {enactment.systemBehaviorPathings.map((pathing) => (
              <div
                key={pathing.id}
                className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                  <button
                    type="button"
                    onClick={() => onInspectBehaviorWord?.(pathing.targetBehaviorWord)}
                    className="text-[var(--accent-text)] hover:underline font-semibold cursor-pointer text-left truncate"
                  >
                    {pathing.storedSignatureName}
                  </button>
                  <span className="tabular-nums text-[var(--tone-amber)] shrink-0">
                    w={pathing.pathWeight.toFixed(3)}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1 text-[11px] font-mono">
                  {pathing.systemNodes.map((sn, sIdx) => (
                    <React.Fragment key={`${sn}-${sIdx}`}>
                      <button
                        type="button"
                        onClick={() => onSelectSystemWord(sn)}
                        className="text-[var(--text-primary)] hover:text-[var(--accent-text)] hover:underline cursor-pointer"
                      >
                        {sn}
                      </button>
                      {sIdx < pathing.systemAspects.length && (
                        <span
                          className="text-[9px]"
                          style={{ color: readableColor(ASPECT_META[pathing.systemAspects[sIdx]].color) }}
                        >
                          [{pathing.systemAspects[sIdx]}]→
                        </span>
                      )}
                    </React.Fragment>
                  ))}
                </div>

                <p className="text-[11px] text-[var(--text-primary)] leading-snug">
                  {pathing.resolutionDirective}
                </p>

                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                  <span>
                    Couples:{' '}
                    {pathing.aspectCouplesUsed
                      .slice(0, 2)
                      .map((c) => `${c.from}→${c.to}`)
                      .join(', ')}
                  </span>
                  <span>·</span>
                  <span className="flex flex-wrap items-center gap-1">
                    Speech:
                    {pathing.speechRuleChain.slice(0, 4).map((sr, srIdx) => (
                      <button
                        key={`${sr}-${srIdx}`}
                        type="button"
                        onClick={() => onInspectSpeechWord?.(sr, enactment.parse.rawQuestion)}
                        className="text-[var(--tone-emerald)] hover:underline cursor-pointer"
                      >
                        {sr}
                      </button>
                    ))}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {enactment.speechRealization && (
            <div className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1">
              <div className="flex items-baseline justify-between gap-2 text-[10px] font-mono">
                <span className="text-[var(--text-primary)] font-semibold">
                  Speech Output Syntax ({enactment.speechRealization.clauseFrame})
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onInspectSpeechWord?.(
                      enactment.speechRealization?.firedRules[0]?.word ?? 'syntax',
                      enactment.parse.rawQuestion
                    )
                  }
                  className="text-[var(--tone-emerald)] hover:underline cursor-pointer"
                >
                  Open in Speech Tab →
                </button>
              </div>
              <div className="text-[10px] font-mono text-[var(--text-secondary)]">
                {enactment.speechRealization.slots.voice} voice ·{' '}
                {enactment.speechRealization.slots.polarity} ·{' '}
                {enactment.speechRealization.grammarAudit.passed
                  ? 'Grammar audit passed'
                  : 'Grammar audit check'}{' '}
                · Rules:{' '}
                {enactment.speechRealization.firedRules
                  .slice(0, 4)
                  .map((r) => r.word)
                  .join(', ')}
              </div>
            </div>
          )}

          {enactment.identityResolution && (
            <div className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--tone-rose-border)] rounded-[var(--radius-control)] space-y-1.5">
              <div className="flex items-baseline justify-between gap-2 text-[10px] font-mono">
                <span className="text-[var(--tone-rose)] font-semibold">
                  Identity Audit ({enactment.identityResolution.objectiveVerdictLabel})
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onInspectIdentityWord?.(
                      enactment.orchestration?.downstreamSync.identityFocusWord ?? 'identity',
                      enactment.parse.rawQuestion
                    )
                  }
                  className="text-[var(--tone-rose)] hover:underline cursor-pointer"
                >
                  Open in Identity Tab →
                </button>
              </div>
              <p className="text-[11px] text-[var(--text-primary)] leading-snug">
                {renderInteractiveTargetText(
                  enactment.identityResolution.subjectiveSpeech.firstPersonStatement
                )}
              </p>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] font-mono text-[var(--text-secondary)]">
                {enactment.identityResolution.requirementsAudit.map((req) => (
                  <button
                    key={req.id}
                    type="button"
                    onClick={() =>
                      onInspectIdentityWord?.(req.identityNode, enactment.parse.rawQuestion)
                    }
                    className="hover:text-[var(--tone-rose)] cursor-pointer"
                  >
                    <span className={req.satisfied ? 'text-[var(--tone-emerald)]' : 'text-[var(--tone-amber)]'}>
                      {req.satisfied ? '✓' : '!'}
                    </span>{' '}
                    {req.identityNode} {(req.score * 100).toFixed(0)}%
                  </button>
                ))}
              </div>
              {enactment.identityResolution.behaviorsAbilityGrant &&
                enactment.identityResolution.behaviorsControlPlan && (
                  <div className="pt-1 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
                    <span className="text-[var(--tone-amber)]">
                      Behaviors Readiness:{' '}
                      {(
                        enactment.identityResolution.behaviorsAbilityGrant.overallAbilityScore * 100
                      ).toFixed(0)}
                      % via "{enactment.identityResolution.behaviorsAbilityGrant.dominantEnablingBehavior}"
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onInspectBehaviorWord?.(
                          enactment.identityResolution?.behaviorsControlPlan?.directives[0]
                            ?.behaviorWord ?? 'cascade'
                        )
                      }
                      className="text-[var(--accent-text)] hover:underline cursor-pointer"
                    >
                      Ctrl: {enactment.identityResolution.behaviorsControlPlan.controlModeLabel} (
                      {(
                        enactment.identityResolution.behaviorsControlPlan.controlGain * 100
                      ).toFixed(0)}
                      %) →
                    </button>
                  </div>
                )}
            </div>
          )}
        </div>
      )}

      {/* 1. Compromise Speech Parse & Linguistic Rules */}
      <div className="p-4 space-y-2.5">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-xs font-semibold text-[var(--text-primary)]">
            Linguistic Parse & Fired Rules
          </h3>
          <span className="font-mono text-[10px] text-[var(--text-secondary)] shrink-0">
            {clauseStructure.isPassive ? 'Passive Voice' : 'Active Syntax'} ·{' '}
            {enactment.parse.isNegated ? 'Negated' : 'Affirmative'}
          </span>
        </div>

        {/* Speech Tokens POS Matrix */}
        <div className="flex flex-wrap gap-1.5">
          {speechTokens.map((st, idx) => (
            <div
              key={`${st.normal}-${idx}`}
              className="px-1.5 py-0.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] text-[11px]"
              title={`Tags: ${st.tags.join(', ')} | Lemma: ${st.lemma} | Slot: ${st.clauseRole}`}
            >
              <span className="text-[var(--text-primary)] font-medium">{st.text}</span>{' '}
              <span className="font-mono text-[9px] text-[var(--accent-text)]">{st.posTag}</span>
            </div>
          ))}
        </div>

        {/* Clause Argument Slots */}
        <div className="grid grid-cols-2 gap-1.5 text-[11px] pt-1">
          <div className="px-2 py-1 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)]">
            <span className="font-mono text-[10px] text-[var(--text-muted)]">Subject: </span>
            <span className="text-[var(--accent-text)]">
              {clauseStructure.subjects.length > 0 ? clauseStructure.subjects.join(', ') : '—'}
            </span>
          </div>
          <div className="px-2 py-1 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)]">
            <span className="font-mono text-[10px] text-[var(--text-muted)]">Action: </span>
            <span className="text-[var(--tone-amber)]">
              {clauseStructure.actions.length > 0 ? clauseStructure.actions.join(', ') : '—'}
            </span>
          </div>
          <div className="px-2 py-1 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)]">
            <span className="font-mono text-[10px] text-[var(--text-muted)]">Object: </span>
            <span className="text-[var(--tone-emerald)]">
              {clauseStructure.objects.length > 0 ? clauseStructure.objects.join(', ') : '—'}
            </span>
          </div>
          <div className="px-2 py-1 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)]">
            <span className="font-mono text-[10px] text-[var(--text-muted)]">Constraint: </span>
            <span className="text-[var(--tone-rose)]">
              {clauseStructure.constraints.length > 0
                ? clauseStructure.constraints.join(', ')
                : '—'}
            </span>
          </div>
        </div>

        <div className="space-y-1 pt-1">
          {linguisticRulesFired.map((rule, rIdx) => (
            <div key={rIdx} className="text-[11px] font-mono text-[var(--text-secondary)] leading-snug">
              · {rule}
            </div>
          ))}
        </div>
      </div>

      {/* 2. Target Mesh Dynamic Grounding */}
      <div className="p-4 space-y-2.5">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-xs font-semibold text-[var(--text-primary)]">
            Target Mesh Grounding
          </h3>
          <span className="font-mono tabular-nums text-[10px] text-[var(--text-secondary)]">
            {enactment.targetMeshInfo.totalWords} words · {enactment.targetMeshInfo.signatureCode}
          </span>
        </div>

        {enactment.parse.groundings.length > 0 ? (
          <div className="space-y-1.5">
            {enactment.parse.groundings.map((g, idx) => (
              <div
                key={`${g.sourceTerm}-${idx}`}
                className="px-2.5 py-1.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0 truncate">
                  <span className="text-[var(--text-primary)] font-medium">{g.sourceTerm}</span>
                  <span className="text-[var(--text-muted)] mx-1.5">→</span>
                  {g.targets.map((t, tIdx) => (
                    <React.Fragment key={t.word}>
                      <button
                        type="button"
                        onClick={() => onInspectTargetWord(t.word)}
                        className="hover:underline font-medium cursor-pointer"
                        style={{ color: readableColor(POS_META[t.pos].color) }}
                      >
                        {t.word}
                      </button>
                      {tIdx < g.targets.length - 1 && (
                        <span className="text-[var(--text-muted)]">, </span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
                <span className="font-mono text-[10px] text-[var(--text-muted)] shrink-0">
                  {g.method} · {(g.confidence * 100).toFixed(0)}%
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[var(--text-muted)]">
            No content tokens matched; enacted structural default anchors.
          </p>
        )}
      </div>

      {/* 3. System Mesh e^(alpha A) Propagation & Aspect Steering */}
      <div className="p-4 space-y-3">
        <h3 className="text-xs font-semibold text-[var(--text-primary)]">
          System Mesh Propagation & Aspect Steering
        </h3>

        <div className="space-y-1.5">
          {topActiveSystemWords.map(([word, act]) => {
            const meta = SYSTEM_META_MAP[word];
            if (!meta) return null;
            const catMeta = SYSTEM_CATEGORY_META[meta.category];
            return (
              <button
                key={word}
                type="button"
                onClick={() => onSelectSystemWord(word)}
                className="w-full flex items-center gap-2 text-xs hover:bg-[var(--bg-elevated)] px-1 py-0.5 rounded-[var(--radius-control)] cursor-pointer"
              >
                <span className="w-20 text-left font-medium text-[var(--text-primary)] truncate">
                  {word}
                </span>
                <span className="w-9 text-left font-mono text-[10px]" style={{ color: readableColor(catMeta.color) }}>
                  {catMeta.short}
                </span>
                <div className="flex-1 h-1.5 bg-[var(--bg-elevated)] rounded-[var(--radius-control)] overflow-hidden">
                  <div
                    className="h-full"
                    style={{
                      width: `${Math.min(100, act * 100)}%`,
                      backgroundColor: catMeta.color,
                    }}
                  />
                </div>
                <span className="w-9 text-right font-mono tabular-nums text-[10px] text-[var(--text-secondary)]">
                  {(act * 100).toFixed(0)}%
                </span>
              </button>
            );
          })}
        </div>

        <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1.5">
          <div className="text-[11px] text-[var(--text-secondary)]">Steered Target Aspect Weights</div>
          {ASPECT_ORDER.map((aspect) => {
            const val = enactment.parse.aspectWeights[aspect];
            const meta = ASPECT_META[aspect];
            return (
              <div key={aspect} className="flex items-center gap-2 text-[11px]">
                <span className="w-24 text-[var(--text-primary)] truncate">
                  {meta.label.split(' / ')[0]}
                </span>
                <div className="flex-1 h-1.5 bg-[var(--bg-elevated)] rounded-[var(--radius-control)] overflow-hidden">
                  <div
                    className="h-full"
                    style={{
                      width: `${Math.min(100, val * 300)}%`,
                      backgroundColor: meta.color,
                    }}
                  />
                </div>
                <span className="w-10 text-right font-mono tabular-nums text-[10px] text-[var(--text-secondary)]">
                  {(val * 100).toFixed(1)}%
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. Enacted Target Mesh Pathways & Hubs */}
      <div className="p-4 space-y-2.5">
        <h3 className="text-xs font-semibold text-[var(--text-primary)]">
          Enacted Target Mesh Pathways
        </h3>
        {enactment.enactedPaths.length > 0 ? (
          <div className="space-y-2">
            {enactment.enactedPaths.map((p, idx) => (
              <div
                key={idx}
                className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1.5"
              >
                <div className="flex items-center justify-between font-mono text-[10px] text-[var(--text-secondary)]">
                  <span>
                    {p.from} → {p.to}
                  </span>
                  <span className="tabular-nums text-[var(--tone-amber)]">
                    score {p.steeredScore.toFixed(2)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1 text-xs">
                  {p.nodes.map((node, nIdx) => (
                    <React.Fragment key={`${node}-${nIdx}`}>
                      <button
                        type="button"
                        onClick={() => onInspectTargetWord(node)}
                        className="font-medium hover:underline cursor-pointer"
                        style={{
                          color: readableColor(POS_META[targetModel.wordMap[node]?.pos ?? 'noun'].color),
                        }}
                      >
                        {node}
                      </button>
                      {nIdx < p.aspects.length && (
                        <span
                          className="font-mono text-[10px] px-1"
                          style={{ color: readableColor(ASPECT_META[p.aspects[nIdx]].color) }}
                        >
                          [{p.aspects[nIdx]}]→
                        </span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[var(--text-muted)]">
            Single-concept grounding enacted directly from target definition and hubs.
          </p>
        )}

        {enactment.sharedHubs.length > 0 && (
          <div className="pt-2 border-t border-[var(--border-subtle)]">
            <div className="text-[11px] text-[var(--text-secondary)] mb-1.5">Converging Target Hubs</div>
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
              {enactment.sharedHubs.map((hub) => (
                <button
                  key={hub.word}
                  type="button"
                  onClick={() => onInspectTargetWord(hub.word)}
                  className="font-medium hover:underline cursor-pointer"
                  style={{ color: readableColor(POS_META[hub.pos].color) }}
                >
                  {hub.word}{' '}
                  <span className="font-mono text-[10px] text-[var(--text-muted)]">
                    {hub.combinedWeight.toFixed(2)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
