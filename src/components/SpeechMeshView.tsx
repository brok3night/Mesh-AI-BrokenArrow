import React, { useMemo } from 'react';
import { ArrowRight, Play, Sparkles, X } from 'lucide-react';
import { ASPECT_META, POS_META } from '../data/closedLexicon';
import { SPEECH_CATEGORY_META, SPEECH_META_MAP } from '../data/speechLexicon';
import { useTheme } from '../theme/themeConfig';
import { RelationalMeshModel } from '../types/lexicon';
import { SpeechProbeResult } from '../types/system';

interface SpeechRulesBarProps {
  definitionalModel: RelationalMeshModel;
  speechModel: RelationalMeshModel;
  selectedSpeechWord: string;
  probeInput: string;
  onChangeProbeInput: (val: string) => void;
  onCommitProbe?: (val: string) => void;
  probeResult: SpeechProbeResult;
  onSelectSpeechWord: (word: string) => void;
  onInspectDefinitionalWord: (word: string) => void;
  onTraceOnSystemMesh: (question: string) => void;
  onInspectBehaviorWord: (word: string) => void;
}

export const SpeechRulesBar: React.FC<SpeechRulesBarProps> = ({
  definitionalModel,
  speechModel,
  selectedSpeechWord,
  probeInput,
  onChangeProbeInput,
  onCommitProbe,
  probeResult,
  onSelectSpeechWord,
  onInspectDefinitionalWord,
  onTraceOnSystemMesh,
  onInspectBehaviorWord,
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
        const isAnchor = probeResult.parse.anchoredDefinitionalWords.includes(lower);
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

  const { realization, systemBehaviorPathings } = probeResult;
  const topSignature = probeResult.linkedStoredSignatures[0];

  return (
    <div className="px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-2.5 shrink-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const topTgt = speechModel.edges
              .filter((ed) => ed.source === selectedSpeechWord && ed.target !== selectedSpeechWord)
              .sort((a, b) => b.normalizedWeight - a.normalizedWeight)[0]?.target;
            const q =
              probeInput.trim() ||
              (topTgt
                ? `How does ${selectedSpeechWord} connect to ${topTgt}?`
                : `What is ${selectedSpeechWord}?`);
            onChangeProbeInput(q);
            onCommitProbe?.(q);
          }}
          className="flex flex-wrap items-center gap-2 flex-1 min-w-0 w-full"
        >
          <span className="text-[11px] font-mono text-[var(--text-muted)] shrink-0">
            Syntax Probe:
          </span>
          <input
            type="text"
            value={probeInput}
            onChange={(e) => onChangeProbeInput(e.target.value)}
            placeholder={`Probe ${selectedSpeechWord} syntax or enter any inquiry...`}
            aria-label="Test inquiry for Speech output syntax realization"
            className="theme-input flex-1 px-3 py-1.5 text-xs"
          />
          {probeInput && (
            <button
              type="button"
              onClick={() => {
                onChangeProbeInput('');
                onCommitProbe?.('');
              }}
              aria-label="Reset syntax probe"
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
            Realize & Trace Rules
          </button>
        </form>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onTraceOnSystemMesh(probeResult.testInput)}
            className="px-2.5 py-1 text-[11px] font-medium border flex items-center gap-1 cursor-pointer whitespace-nowrap"
            style={{
              borderRadius: 'var(--radius-control)',
              borderColor: 'var(--tone-emerald-border)',
              backgroundColor: 'var(--tone-emerald-soft)',
              color: 'var(--tone-emerald)',
            }}
          >
            Ask in Chat
            <ArrowRight className="w-3 h-3" />
          </button>
          {topSignature && (
            <button
              type="button"
              onClick={() => onInspectBehaviorWord(topSignature.behaviorWord)}
              className="px-2.5 py-1 text-[11px] font-medium border flex items-center gap-1 cursor-pointer whitespace-nowrap"
              style={{
                borderRadius: 'var(--radius-control)',
                borderColor: 'var(--accent-border)',
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent-text)',
              }}
            >
              <Sparkles className="w-3 h-3" />
              Inspect Behavior: {topSignature.behaviorWord}
            </button>
          )}
        </div>
      </div>

      {/* Realized Statement + Audit + Slots */}
      <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[var(--accent-text)] font-semibold">
              Frame: {realization.clauseFrame}
            </span>
            <span className="text-[var(--text-muted)]" aria-hidden="true">·</span>
            <span className="text-[var(--text-secondary)]">
              {realization.slots.voice} voice · {realization.slots.polarity}
            </span>
            <span className="text-[var(--text-muted)]" aria-hidden="true">·</span>
            <span
              style={{
                color: realization.grammarAudit.passed
                  ? 'var(--tone-emerald)'
                  : 'var(--tone-amber)',
              }}
            >
              {realization.grammarAudit.passed
                ? 'Grammar Audit Passed'
                : 'Grammar Audit Flagged'}{' '}
              ({realization.grammarAudit.compromiseSentenceCount} sent,{' '}
              {realization.grammarAudit.compromiseDetectedVoice})
            </span>
          </div>
          {systemBehaviorPathings[0] && (
            <span style={{ color: 'var(--tone-violet)' }}>
              Pathing: {systemBehaviorPathings[0].systemNodes.join(' → ')}
            </span>
          )}
        </div>

        <p className="text-xs font-medium text-[var(--text-primary)] leading-relaxed">
          {renderClickableDefinitionalText(realization.statement)}
        </p>

        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] font-mono text-[var(--text-muted)]">
          <span>S: {realization.slots.subject}</span>
          <span aria-hidden="true">·</span>
          <span>V: {realization.slots.verb}</span>
          {realization.slots.mediator && (
            <>
              <span aria-hidden="true">·</span>
              <span>Med: {realization.slots.mediator}</span>
            </>
          )}
          {realization.slots.object && (
            <>
              <span aria-hidden="true">·</span>
              <span>Obj: {realization.slots.object}</span>
            </>
          )}
          {realization.slots.constraint && (
            <>
              <span aria-hidden="true">·</span>
              <span style={{ color: 'var(--tone-rose)' }}>
                Constraint: {realization.slots.constraint}
              </span>
            </>
          )}
          {realization.slots.connective && (
            <>
              <span aria-hidden="true">·</span>
              <span style={{ color: 'var(--tone-amber)' }}>
                Conn: {realization.slots.connective}
              </span>
            </>
          )}
        </div>

        {/* Clickable Fired Speech Rules Strip */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
          <span className="font-mono text-[10px] text-[var(--text-muted)] mr-1">
            Fired Rules:
          </span>
          {realization.firedRules.slice(0, 8).map((fr) => {
            const catMeta = SPEECH_CATEGORY_META[fr.category];
            return (
              <button
                key={fr.word}
                type="button"
                onClick={() => onSelectSpeechWord(fr.word)}
                className="px-2 py-0.5 border border-[var(--border-subtle)] hover:border-[var(--accent-border)] bg-[var(--bg-surface-alt)] text-[11px] font-mono flex items-center gap-1.5 cursor-pointer transition-colors"
                style={{ borderRadius: 'var(--radius-control)' }}
                title={`${fr.effectApplied} (${fr.outputRule})`}
              >
                <span className="text-[var(--text-primary)]">{fr.word}</span>
                <span style={{ color: readableColor(catMeta.color) }} className="text-[10px]">
                  {(fr.activation * 100).toFixed(0)}%
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface SpeechInspectorPanelProps {
  speechModel: RelationalMeshModel;
  definitionalModel: RelationalMeshModel;
  systemModel: RelationalMeshModel;
  behaviorsModel: RelationalMeshModel;
  selectedSpeechWord: string;
  probeResult: SpeechProbeResult;
  onSelectSpeechWord: (word: string) => void;
  onInspectDefinitionalWord: (word: string) => void;
  onInspectSystemWord: (word: string) => void;
  onInspectBehaviorWord: (word: string) => void;
}

export const SpeechInspectorPanel: React.FC<SpeechInspectorPanelProps> = ({
  selectedSpeechWord,
  probeResult,
  onSelectSpeechWord,
  onInspectDefinitionalWord,
  onInspectSystemWord,
  onInspectBehaviorWord,
}) => {
  const { readableColor } = useTheme();
  const sMeta = SPEECH_META_MAP[selectedSpeechWord];
  const { realization, systemBehaviorPathings } = probeResult;

  return (
    <div className="flex-1 overflow-y-auto divide-y divide-[var(--border-subtle)]">
      {/* 1. Selected Output Syntax Rule Formal Spec */}
      <div className="p-4 space-y-2.5 bg-[var(--bg-surface)]">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-xs font-semibold text-[var(--accent-text)]">
            Output Syntax Rule Specification
          </h3>
          {sMeta && (
            <span
              className="font-mono text-[10px]"
              style={{ color: readableColor(SPEECH_CATEGORY_META[sMeta.category].color) }}
            >
              {SPEECH_CATEGORY_META[sMeta.category].label}
            </span>
          )}
        </div>

        {sMeta && (
          <div className="p-2.5 theme-subcard space-y-1.5">
            <div className="text-xs font-medium text-[var(--text-primary)]">{sMeta.role}</div>
            <div
              className="font-mono text-[11px] leading-snug"
              style={{ color: 'var(--tone-amber)' }}
            >
              {sMeta.outputRule}
            </div>
            <div className="font-mono text-[10px] text-[var(--text-muted)]">
              Pattern: {sMeta.syntaxPattern}
            </div>
            {sMeta.interconnectsWith.length > 0 && (
              <div className="pt-1 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                <span className="text-[var(--text-muted)]">Interconnects:</span>
                {sMeta.interconnectsWith.map((iw) => (
                  <button
                    key={iw}
                    type="button"
                    onClick={() => onSelectSpeechWord(iw)}
                    className="text-[var(--accent-text)] hover:underline cursor-pointer"
                  >
                    {iw}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Grammar & Compromise Audit */}
        <div className="p-2.5 theme-subcard space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[11px] font-semibold text-[var(--text-primary)]">
              Post-Realization Grammar Audit
            </span>
            <span
              className="font-mono text-[10px]"
              style={{
                color: realization.grammarAudit.passed
                  ? 'var(--tone-emerald)'
                  : 'var(--tone-amber)',
              }}
            >
              {realization.grammarAudit.passed ? 'ALL CHECKS PASS' : 'NEEDS REVIEW'}
            </span>
          </div>
          <div className="space-y-1.5">
            {realization.grammarAudit.checks.map((chk, idx) => (
              <div
                key={`${chk.ruleWord}-${idx}`}
                className="text-[10px] pb-1.5 last:pb-0 border-b last:border-b-0 border-[var(--border-subtle)] space-y-0.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectSpeechWord(chk.ruleWord)}
                    className="font-medium text-[var(--text-primary)] hover:text-[var(--accent-text)] hover:underline text-left cursor-pointer"
                  >
                    {chk.label} [{chk.ruleWord}]
                  </button>
                  <span
                    className="font-mono shrink-0"
                    style={{ color: chk.passed ? 'var(--tone-emerald)' : 'var(--tone-rose)' }}
                  >
                    {chk.passed ? 'PASS' : 'FAIL'}
                  </span>
                </div>
                <div className="text-[var(--text-muted)] leading-snug">{chk.detail}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Interconnected Syntax Rule Chains & e^(alpha A) Neighbors */}
      <div className="p-4 space-y-2.5">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-xs font-semibold text-[var(--text-primary)]">
            Interconnected Syntax Rule Chains
          </h3>
          <span className="font-mono text-[10px] text-[var(--text-muted)]">
            e^(αA) speech graph
          </span>
        </div>

        {realization.interconnectedRulePaths.length > 0 && (
          <div className="space-y-1.5">
            {realization.interconnectedRulePaths.map((chain, cIdx) => (
              <div
                key={`${chain.from}-${chain.to}-${cIdx}`}
                className="p-2 theme-subcard space-y-1"
              >
                <div className="flex items-center justify-between font-mono text-[10px] text-[var(--text-muted)]">
                  <span>
                    {chain.from} → {chain.to}
                  </span>
                  <span className="tabular-nums" style={{ color: 'var(--tone-amber)' }}>
                    w={chain.weight.toFixed(3)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1 text-[11px] font-mono">
                  {chain.nodes.map((nd, nIdx) => {
                    const meta = SPEECH_META_MAP[nd];
                    return (
                      <React.Fragment key={`${nd}-${nIdx}`}>
                        <button
                          type="button"
                          onClick={() => onSelectSpeechWord(nd)}
                          className="hover:underline cursor-pointer"
                          style={{
                            color: meta
                              ? readableColor(SPEECH_CATEGORY_META[meta.category].color)
                              : 'var(--text-primary)',
                          }}
                        >
                          {nd}
                        </button>
                        {nIdx < chain.nodes.length - 1 && (
                          <span className="text-[var(--text-muted)]">→</span>
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="space-y-1 pt-1">
          <div className="text-[11px] text-[var(--text-muted)]">
            Exponential Speech Neighbors of "{probeResult.focusedSpeechWord}"
          </div>
          {probeResult.interconnectedNeighbors.slice(0, 7).map((nb) => {
            const cMeta = SPEECH_CATEGORY_META[nb.category];
            return (
              <button
                key={nb.word}
                type="button"
                onClick={() => onSelectSpeechWord(nb.word)}
                className="w-full flex items-center justify-between gap-2 text-[11px] hover:bg-[var(--bg-elevated)] px-1.5 py-1 cursor-pointer"
                style={{ borderRadius: 'var(--radius-control)' }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-medium text-[var(--text-primary)]">{nb.word}</span>
                  <span
                    className="font-mono text-[10px]"
                    style={{ color: readableColor(cMeta.color) }}
                  >
                    {cMeta.short}
                  </span>
                  <span className="text-[10px] text-[var(--text-muted)] truncate">{nb.role}</span>
                </div>
                <span className="font-mono tabular-nums text-[10px] text-[var(--text-muted)] shrink-0">
                  {nb.weight.toFixed(3)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Upstream System -> Behaviors Relational Pathings */}
      <div className="p-4 space-y-2.5 bg-[var(--bg-surface)]">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-xs font-semibold" style={{ color: 'var(--tone-violet)' }}>
            System → Behaviors Governing Pathings
          </h3>
          <span className="font-mono text-[10px] text-[var(--text-muted)]">
            {systemBehaviorPathings.length} active
          </span>
        </div>

        {systemBehaviorPathings.length > 0 ? (
          <div className="space-y-2">
            {systemBehaviorPathings.map((pathing) => (
              <div key={pathing.id} className="p-2.5 theme-subcard space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                  <button
                    type="button"
                    onClick={() => onInspectBehaviorWord(pathing.targetBehaviorWord)}
                    className="text-[var(--accent-text)] hover:underline font-semibold cursor-pointer text-left truncate"
                  >
                    {pathing.storedSignatureName}
                  </button>
                  <span className="tabular-nums shrink-0" style={{ color: 'var(--tone-amber)' }}>
                    w={pathing.pathWeight.toFixed(3)}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1 text-[11px] font-mono">
                  {pathing.systemNodes.map((sn, sIdx) => (
                    <React.Fragment key={`${sn}-${sIdx}`}>
                      <button
                        type="button"
                        onClick={() => onInspectSystemWord(sn)}
                        className="text-[var(--text-primary)] hover:text-[var(--accent-text)] hover:underline cursor-pointer"
                      >
                        {sn}
                      </button>
                      {sIdx < pathing.systemAspects.length && (
                        <span
                          className="text-[9px]"
                          style={{
                            color: readableColor(ASPECT_META[pathing.systemAspects[sIdx]].color),
                          }}
                        >
                          [{pathing.systemAspects[sIdx]}]→
                        </span>
                      )}
                    </React.Fragment>
                  ))}
                </div>

                <p className="text-[11px] text-[var(--text-secondary)] leading-snug">
                  {pathing.resolutionDirective}
                </p>

                <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-[var(--border-subtle)] font-mono text-[10px]">
                  <span className="text-[var(--text-muted)]">Speech chain:</span>
                  {pathing.speechRuleChain.slice(0, 6).map((sr, rIdx) => (
                    <React.Fragment key={`${sr}-${rIdx}`}>
                      <button
                        type="button"
                        onClick={() => onSelectSpeechWord(sr)}
                        className="hover:underline cursor-pointer"
                        style={{ color: 'var(--tone-emerald)' }}
                      >
                        {sr}
                      </button>
                      {rIdx < Math.min(5, pathing.speechRuleChain.length - 1) && (
                        <span className="text-[var(--text-muted)]">→</span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-[11px] text-[var(--text-muted)]">
            Run a test query above to trace upstream System and Behaviors pathings.
          </p>
        )}

        {/* Linked System Triggers & Definitional Anchors */}
        <div className="pt-1.5 border-t border-[var(--border-subtle)] space-y-1.5 text-[10px] font-mono">
          {probeResult.linkedSystemTriggers.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[var(--text-muted)]">System triggers:</span>
              {probeResult.linkedSystemTriggers.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => onInspectSystemWord(st)}
                  className="text-[var(--accent-text)] hover:underline cursor-pointer"
                >
                  {st}
                </button>
              ))}
            </div>
          )}
          {probeResult.parse.anchoredDefinitionalWords.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[var(--text-muted)]">Grounded targets:</span>
              {probeResult.parse.anchoredDefinitionalWords.map((dw) => (
                <button
                  key={dw}
                  type="button"
                  onClick={() => onInspectDefinitionalWord(dw)}
                  className="hover:underline cursor-pointer"
                  style={{ color: 'var(--tone-emerald)' }}
                >
                  {dw}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 4. Fired Rule Effects */}
      <div className="p-4 space-y-2">
        <h3 className="text-xs font-semibold text-[var(--text-primary)]">
          Active Output Rules ({realization.firedRules.length})
        </h3>
        <div className="space-y-1.5">
          {realization.firedRules.slice(0, 8).map((fr) => {
            const catMeta = SPEECH_CATEGORY_META[fr.category];
            return (
              <div key={fr.word} className="p-2 theme-subcard space-y-0.5">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <button
                    type="button"
                    onClick={() => onSelectSpeechWord(fr.word)}
                    className="font-semibold text-[var(--text-primary)] hover:text-[var(--accent-text)] hover:underline cursor-pointer"
                  >
                    {fr.word}
                  </button>
                  <span
                    className="font-mono text-[10px]"
                    style={{ color: readableColor(catMeta.color) }}
                  >
                    {catMeta.short} · {(fr.activation * 100).toFixed(0)}%
                  </span>
                </div>
                <div className="text-[10px] text-[var(--text-muted)] leading-snug">
                  {fr.effectApplied}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
