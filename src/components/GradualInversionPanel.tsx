import React, { useMemo, useState } from 'react';
import { ArrowRight, GitCompare, Layers } from 'lucide-react';
import { ASPECT_META, ASPECT_ORDER, POS_META } from '../data/closedLexicon';
import { computeGradualInversionMatrix } from '../engine/gradualInversionEngine';
import { PRIMITIVE_META } from '../engine/relationalPrimitives';
import { useTheme } from '../theme/themeConfig';
import { AspectType, RelationalMeshModel } from '../types/lexicon';

interface GradualInversionPanelProps {
  model: RelationalMeshModel;
  focusWord: string;
  behaviorsMesh?: RelationalMeshModel;
  initialAspect?: AspectType;
  maxOrder?: number;
  compact?: boolean;
  onSelectWord?: (word: string) => void;
  onSetCompareWord?: (word: string | null) => void;
}

const GAMMA_PRESETS = [0, 0.25, 0.5, 0.75, 1];

export const GradualInversionPanel: React.FC<GradualInversionPanelProps> = ({
  model,
  focusWord,
  behaviorsMesh,
  initialAspect = 'causal',
  maxOrder = 4,
  compact = false,
  onSelectWord,
  onSetCompareWord,
}) => {
  const { readableColor, skin } = useTheme();
  const [gamma, setGamma] = useState<number>(0.65);
  const [focusAspect, setFocusAspect] = useState<AspectType>(initialAspect);
  const [matrixMode, setMatrixMode] = useState<'exponential' | 'fundamental'>('exponential');
  const [selectedCell, setSelectedCell] = useState<{ row: number; col: number } | null>(null);

  const effectiveFocus = model.wordMap[focusWord] ? focusWord : model.words[0]?.word ?? '';

  const result = useMemo(
    () =>
      computeGradualInversionMatrix({
        model,
        focusWord: effectiveFocus,
        focusAspect,
        gamma,
        behaviorsMesh,
        maxOrder: Math.min(6, Math.max(2, maxOrder)),
        matrixSize: compact ? 8 : 10,
      }),
    [model, effectiveFocus, focusAspect, gamma, behaviorsMesh, maxOrder, compact]
  );

  const activeMatrix =
    matrixMode === 'exponential' ? result.exponentialMatrixGrid : result.fundamentalMatrixGrid;
  const maxMatrixVal = useMemo(() => {
    let m = 1e-6;
    for (const row of activeMatrix) {
      for (const v of row) {
        if (v > m) m = v;
      }
    }
    return m;
  }, [activeMatrix]);

  const activeStage = useMemo(() => {
    if (result.gradualSweep.length === 0) return null;
    return result.gradualSweep.reduce((best, cur) =>
      Math.abs(cur.gamma - gamma) < Math.abs(best.gamma - gamma) ? cur : best
    );
  }, [result.gradualSweep, gamma]);

  const maxOrderNorm = useMemo(
    () =>
      Math.max(1e-6, ...result.orderExpansionSeries.map((o) => o.exponentialAccumulatedNorm)),
    [result.orderExpansionSeries]
  );

  const cellHighlight = useMemo(() => {
    if (!selectedCell) {
      const top = result.topMatrixCells[0];
      if (!top) return null;
      return {
        sourceWord: top.rowWord,
        targetWord: top.colWord,
        fundamentalWeight: top.fundamentalWeight,
        exponentialWeight: top.exponentialWeight,
        expansionFactor: top.expansionGain,
      };
    }
    const r = selectedCell.row;
    const c = selectedCell.col;
    const wA = result.matrixNodes[r]?.word;
    const wB = result.matrixNodes[c]?.word;
    if (!wA || !wB) return null;
    return {
      sourceWord: wA,
      targetWord: wB,
      fundamentalWeight: result.fundamentalMatrixGrid[r]?.[c] ?? 0,
      exponentialWeight: result.exponentialMatrixGrid[r]?.[c] ?? 0,
      expansionFactor:
        (result.exponentialMatrixGrid[r]?.[c] ?? 0) /
        Math.max(1e-6, result.fundamentalMatrixGrid[r]?.[c] ?? 1e-6),
    };
  }, [selectedCell, result]);

  const aspectColor = readableColor(ASPECT_META[result.focusAspect].color);
  const counterColor = readableColor(ASPECT_META[result.counterAspect].color);

  return (
    <div className="space-y-4 text-xs">
      {/* Control Header */}
      <div className="theme-card p-3.5 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-baseline gap-2">
              <h3 className="text-xs font-semibold text-[var(--text-primary)] tracking-tight flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                Gradual Inversion Opposing Signature Matrix
              </h3>
              <span className="font-mono text-[11px]" style={{ color: aspectColor }}>
                {result.focusWord} ({ASPECT_META[result.focusAspect].label.split(' / ')[0]})
              </span>
              <span className="text-[var(--text-muted)]" aria-hidden="true">↔</span>
              <span className="font-mono text-[11px]" style={{ color: counterColor }}>
                {ASPECT_META[result.counterAspect].label.split(' / ')[0]}
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] mt-1 leading-relaxed">
              {result.startingBasisSummary.summaryText}
            </p>
          </div>
        </div>

        {/* Continuous Gradual Inversion Scrubber (gamma 0 -> 1) */}
        <div className="space-y-1.5 pt-2 border-t border-[var(--border-subtle)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor={`gamma-slider-${compact ? 'compact' : 'full'}`}
              className="text-[11px] font-medium text-[var(--text-secondary)]"
            >
              Gradual Inversion Factor γ:{' '}
              <span className="font-mono tabular-nums font-semibold text-[var(--accent-text)]">
                {(gamma * 100).toFixed(0)}%
              </span>{' '}
              {activeStage && (
                <span className="text-[var(--text-muted)]">({activeStage.label})</span>
              )}
            </label>
            <div className="flex items-center gap-1">
              {GAMMA_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setGamma(preset)}
                  className={`px-1.5 py-0.5 font-mono tabular-nums text-[10px] border cursor-pointer ${
                    Math.abs(gamma - preset) < 0.03
                      ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-text)] font-semibold'
                      : 'border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                  style={{ borderRadius: 'var(--radius-control)' }}
                >
                  {Math.round(preset * 100)}%
                </button>
              ))}
            </div>
          </div>

          <input
            id={`gamma-slider-${compact ? 'compact' : 'full'}`}
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={gamma}
            onChange={(e) => setGamma(Number(e.target.value))}
            className="w-full accent-[var(--accent)] cursor-pointer"
          />

          <div className="grid grid-cols-3 gap-2 pt-1 font-mono tabular-nums text-[10px]">
            <div className="p-2 bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)]" style={{ borderRadius: 'var(--radius-control)' }}>
              <div className="text-[var(--text-muted)]">Basis Corr cos(v₀, v_γ)</div>
              <div className="text-xs font-semibold text-[var(--text-primary)]">
                {(activeStage?.basisRetentionCorrelation ?? 0).toFixed(3)}
              </div>
            </div>
            <div className="p-2 bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)]" style={{ borderRadius: 'var(--radius-control)' }}>
              <div className="text-[var(--text-muted)]">Matrix Energy ‖E(γ)‖</div>
              <div className="text-xs font-semibold text-[var(--text-primary)]">
                {(activeStage?.totalConnectiveEnergy ?? 0).toFixed(2)}
              </div>
            </div>
            <div className="p-2 bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)]" style={{ borderRadius: 'var(--radius-control)' }}>
              <div className="text-[var(--text-muted)]">Exp Gain Ratio</div>
              <div className="text-xs font-semibold text-[var(--accent-text)]">
                {(activeStage?.exponentialExpansionRatio ?? 1).toFixed(2)}×
              </div>
            </div>
          </div>
        </div>

        {/* Aspect Basis Selector */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[10px] font-mono text-[var(--text-muted)] mr-1">Aspect:</span>
          {ASPECT_ORDER.map((asp) => {
            const active = asp === focusAspect;
            const col = readableColor(ASPECT_META[asp].color);
            return (
              <button
                key={asp}
                type="button"
                onClick={() => setFocusAspect(asp)}
                className={`px-2 py-0.5 font-mono text-[10px] border cursor-pointer ${
                  active
                    ? 'bg-[var(--bg-elevated)] font-semibold'
                    : 'border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
                style={{
                  borderRadius: 'var(--radius-control)',
                  borderColor: active ? col : undefined,
                  color: active ? col : undefined,
                }}
              >
                {ASPECT_META[asp].label.split(' / ')[0]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Model-Based Starting Points: Behaviors + POS + Primitives */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Behavioral Operators */}
        <div className="theme-card p-3 space-y-2">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
            Behavioral Starting Basis
          </div>
          {result.behavioralBridges.slice(0, compact ? 4 : 6).map((b) => (
            <div key={`${b.primaryBehavior}-${b.opposingBehavior}`} className="space-y-0.5">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="text-[var(--text-primary)] font-medium">
                  {b.primaryBehavior} → {b.opposingBehavior}
                </span>
                <span className="tabular-nums text-[var(--accent-text)]">
                  {(b.correlationWeight * 100).toFixed(0)}%
                </span>
              </div>
              <div className="text-[10px] text-[var(--text-muted)]">
                {b.primaryPolarity} ↔ {b.opposingPolarity}
              </div>
            </div>
          ))}
        </div>

        {/* Parts of Speech Inversion */}
        <div className="theme-card p-3 space-y-2">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
            POS Transduction Bridges
          </div>
          {result.posBridges.map((pb) => (
            <div key={pb.primaryPos} className="space-y-0.5">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span>
                  <strong style={{ color: readableColor(POS_META[pb.primaryPos].color) }}>
                    {POS_META[pb.primaryPos].short}
                  </strong>{' '}
                  →{' '}
                  <strong style={{ color: readableColor(POS_META[pb.opposingPos].color) }}>
                    {POS_META[pb.opposingPos].short}
                  </strong>
                </span>
                <span className="tabular-nums text-[var(--text-primary)]">
                  {pb.crossPosExponentialFlow.toFixed(3)}
                </span>
              </div>
              <div className="h-1 bg-[var(--bg-canvas)] rounded-xs overflow-hidden">
                <div
                  className="h-full"
                  style={{
                    width: `${Math.min(100, pb.couplingRatio * 50)}%`,
                    backgroundColor: POS_META[pb.opposingPos].color,
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Primitive Polarity Bridges */}
        <div className="theme-card p-3 space-y-2">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
            Primitive Dual Axes
          </div>
          {result.primitiveBridges.slice(0, compact ? 4 : 6).map((pr) => (
            <div key={`${pr.primaryPrimitive}-${pr.opposingPrimitive}`} className="space-y-0.5">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span style={{ color: readableColor(PRIMITIVE_META[pr.primaryPrimitive].color) }}>
                  {PRIMITIVE_META[pr.primaryPrimitive].label} ↔{' '}
                  {PRIMITIVE_META[pr.opposingPrimitive].label}
                </span>
                <span className="tabular-nums text-[var(--text-primary)]">
                  {(pr.invertedTension * 100).toFixed(0)}%
                </span>
              </div>
              <div className="text-[10px] text-[var(--text-muted)]">
                Base {(pr.primaryScore * 100).toFixed(0)}% → Counter {(pr.opposingScore * 100).toFixed(0)}%
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Exponentially Expanding M x M Matrix Heatmap + Walk Order Expansion */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-7 theme-card p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Connective Opposing Matrix ({result.matrixNodes.length}×{result.matrixNodes.length})
            </span>
            <div className="flex items-center gap-1">
              {(['exponential', 'fundamental'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMatrixMode(m)}
                  className={`px-2 py-0.5 text-[10px] font-mono border cursor-pointer ${
                    matrixMode === m
                      ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-text)] font-semibold'
                      : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
                  }`}
                  style={{ borderRadius: 'var(--radius-control)' }}
                >
                  {m === 'exponential' ? 'Exponential E(γ)' : 'Fundamental B¹(γ)'}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="border-collapse font-mono text-[9px] tabular-nums">
              <thead>
                <tr>
                  <th className="p-1 text-left text-[var(--text-muted)]">From \ To</th>
                  {result.matrixNodes.map((n) => (
                    <th
                      key={n.word}
                      className="p-1 font-normal text-[var(--text-muted)] max-w-[46px] truncate"
                      title={n.word}
                    >
                      {n.word.slice(0, 5)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {result.matrixNodes.map((rowNode, r) => (
                  <tr key={rowNode.word}>
                    <td className="p-1 pr-2 font-medium text-[var(--text-secondary)] whitespace-nowrap">
                      {rowNode.word}
                    </td>
                    {result.matrixNodes.map((colNode, c) => {
                      const val = activeMatrix[r]?.[c] ?? 0;
                      const intensity = Math.max(0, Math.min(1, val / maxMatrixVal));
                      const isSel = selectedCell?.row === r && selectedCell?.col === c;
                      const bg =
                        skin.polarity === 'light'
                          ? `rgba(14, 116, 144, ${(0.08 + intensity * 0.78).toFixed(2)})`
                          : `rgba(56, 189, 248, ${(0.08 + intensity * 0.78).toFixed(2)})`;
                      return (
                        <td
                          key={colNode.word}
                          onClick={() => setSelectedCell({ row: r, col: c })}
                          title={`${rowNode.word} ↔ ${colNode.word}: ${val.toFixed(4)}`}
                          className={`p-1 text-center cursor-pointer border ${
                            isSel ? 'border-[var(--text-primary)]' : 'border-[var(--border-subtle)]'
                          }`}
                          style={{
                            backgroundColor: r === c ? 'var(--bg-surface-alt)' : bg,
                            color: intensity > 0.55 ? '#FFFFFF' : 'var(--text-primary)',
                            minWidth: '34px',
                          }}
                        >
                          {val.toFixed(2)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {cellHighlight && (
            <div className="text-[11px] font-mono text-[var(--text-muted)] pt-1">
              Selected couple{' '}
              <strong className="text-[var(--text-primary)]">
                {cellHighlight.sourceWord} ↔ {cellHighlight.targetWord}
              </strong>
              : B¹={cellHighlight.fundamentalWeight.toFixed(3)} · E(γ)={cellHighlight.exponentialWeight.toFixed(3)} (
              {cellHighlight.expansionFactor.toFixed(2)}× gain)
            </div>
          )}
        </div>

        {/* Walk Order Exponential Growth & Gradual Sweep */}
        <div className="lg:col-span-5 theme-card p-3.5 space-y-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Exponential Order Expansion (k = 1 → {result.orderExpansionSeries.length})
          </div>
          <div className="space-y-2">
            {result.orderExpansionSeries.map((ord) => (
              <div key={ord.order} className="space-y-0.5 font-mono text-[10px]">
                <div className="flex justify-between tabular-nums">
                  <span className="text-[var(--text-secondary)]">
                    k={ord.order} (α^{ord.order}/{ord.order}!)
                  </span>
                  <span className="text-[var(--text-primary)]">
                    ‖E‖={ord.exponentialAccumulatedNorm.toFixed(2)} · {ord.growthFactor.toFixed(2)}×
                  </span>
                </div>
                <div className="h-1.5 bg-[var(--bg-canvas)] rounded-xs overflow-hidden">
                  <div
                    className="h-full bg-[var(--accent)]"
                    style={{
                      width: `${Math.min(100, (ord.exponentialAccumulatedNorm / maxOrderNorm) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1.5">
            <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
              Gradual Inversion Sweep (γ = 0 → 1)
            </div>
            <div className="grid grid-cols-5 gap-1 text-center font-mono tabular-nums text-[10px]">
              {result.gradualSweep.map((st) => (
                <button
                  key={st.gamma}
                  type="button"
                  onClick={() => setGamma(st.gamma)}
                  className={`p-1.5 border cursor-pointer ${
                    Math.abs(gamma - st.gamma) < 0.08
                      ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-text)] font-semibold'
                      : 'bg-[var(--bg-surface-alt)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                  }`}
                  style={{ borderRadius: 'var(--radius-control)' }}
                >
                  <div>γ={st.gamma.toFixed(2)}</div>
                  <div className="text-[var(--text-primary)]">{st.exponentialExpansionRatio.toFixed(2)}×</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Ranked Correlated Opposing Signatures */}
      <div className="theme-card p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Correlated Opposing Signatures across Variable Relational Dimensions
          </span>
          <span className="font-mono text-[10px] text-[var(--text-muted)]">
            Top {result.opposingSignatures.length} in closed lexicon
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {result.opposingSignatures.slice(0, compact ? 6 : 10).map((opp, idx) => (
            <div
              key={opp.word}
              className="p-2.5 bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] flex items-start justify-between gap-2"
              style={{ borderRadius: 'var(--radius-control)' }}
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-1.5 font-mono text-[11px]">
                  <span className="text-[var(--text-muted)] tabular-nums">#{idx + 1}</span>
                  <span className="font-semibold text-[var(--text-primary)]">{opp.word}</span>
                  <span style={{ color: readableColor(POS_META[opp.pos].color) }}>
                    {POS_META[opp.pos].short}
                  </span>
                  <span className="text-[var(--text-muted)]">·</span>
                  <span className="text-[10px] text-[var(--accent-text)]">
                    {ASPECT_META[opp.dominantOpposingAspect].label.split(' / ')[0]}
                  </span>
                </div>
                <div className="text-[10px] text-[var(--text-muted)] truncate">
                  {PRIMITIVE_META[opp.dominantOpposingPrimitive].label} · Opp {Math.round(opp.opposingScore * 100)}% · Exp {opp.exponentialWalkStrength.toFixed(3)} · Corr {Math.round(opp.basisCorrelation * 100)}%
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {onSetCompareWord && (
                  <button
                    type="button"
                    onClick={() => onSetCompareWord(opp.word)}
                    title={`Compare "${effectiveFocus}" with "${opp.word}"`}
                    className="p-1 border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--accent-text)] hover:border-[var(--accent)] cursor-pointer"
                    style={{ borderRadius: 'var(--radius-control)' }}
                  >
                    <GitCompare className="w-3 h-3" />
                  </button>
                )}
                {onSelectWord && (
                  <button
                    type="button"
                    onClick={() => onSelectWord(opp.word)}
                    title={`Inspect "${opp.word}"`}
                    className="p-1 border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
                    style={{ borderRadius: 'var(--radius-control)' }}
                  >
                    <ArrowRight className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
