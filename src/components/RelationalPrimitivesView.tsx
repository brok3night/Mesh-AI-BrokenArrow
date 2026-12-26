import React, { useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { POS_META } from '../data/closedLexicon';
import {
  DEPENDENCY_DIM_META,
  DEPENDENCY_DIM_ORDER,
  PRIMITIVE_META,
  PRIMITIVE_ORDER,
} from '../engine/relationalPrimitives';
import { useTheme } from '../theme/themeConfig';
import { RelationalMeshModel, RelationalPrimitiveId } from '../types/lexicon';
import { GradualInversionPanel } from './GradualInversionPanel';

interface RelationalPrimitivesViewProps {
  model: RelationalMeshModel;
  selectedWord: string;
  onSelectWord: (word: string) => void;
  onInspectInMesh: (word: string) => void;
}

export const RelationalPrimitivesView: React.FC<RelationalPrimitivesViewProps> = ({
  model,
  selectedWord,
  onSelectWord,
  onInspectInMesh,
}) => {
  const { readableColor, accentRgb, skin } = useTheme();
  const sig = model.signatures[selectedWord];
  const wordObj = model.wordMap[selectedWord];
  const expansion = sig?.primitiveExpansion;

  const [activePrimitive, setActivePrimitive] = useState<RelationalPrimitiveId>('duality');
  const [hoveredCell, setHoveredCell] = useState<{
    p1: RelationalPrimitiveId;
    p2: RelationalPrimitiveId;
  } | null>(null);

  const selectedPrimProfile = useMemo(() => {
    if (!expansion) return null;
    return expansion.primitives[activePrimitive];
  }, [expansion, activePrimitive]);

  if (!sig || !wordObj || !expansion || !selectedPrimProfile) return null;

  const primMeta = PRIMITIVE_META[activePrimitive];
  const posMeta = POS_META[wordObj.pos];
  const exemplars = model.primitiveField.topExemplars[activePrimitive] ?? [];
  const primReadableColor = readableColor(primMeta.color);

  return (
    <div className="flex-1 h-full overflow-y-auto bg-[var(--bg-canvas)] text-[var(--text-primary)] p-6">
      <div className="max-w-[1360px] mx-auto space-y-6">
        {/* Header: Word Selector, Relational Archetype & 6D Dependency Vector */}
        <div className="theme-card p-5">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
            <div>
              <div className="flex flex-wrap items-baseline gap-2.5">
                <h2 className="text-lg font-semibold text-[var(--text-primary)] tracking-tight">
                  {wordObj.word}
                </h2>
                <span className="font-mono text-xs" style={{ color: readableColor(posMeta.color) }}>
                  {posMeta.label}
                </span>
                <span className="text-[var(--text-muted)]" aria-hidden="true">·</span>
                <span className="font-mono text-xs text-[var(--accent-text)]">
                  {expansion.relationalArchetype}
                </span>
                <span className="text-[var(--text-muted)]" aria-hidden="true">·</span>
                <span className="font-mono text-xs text-[var(--text-muted)]">
                  {sig.signatureCode}
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                “{wordObj.definition}” — Computational expansion across 12 relational primitive fundamentals and 6 dependency dimensions.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <label className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                Analyze Word
                <select
                  value={selectedWord}
                  onChange={(e) => onSelectWord(e.target.value)}
                  className="theme-input px-2.5 py-1.5 font-medium"
                >
                  {model.words.map((w) => (
                    <option key={w.word} value={w.word}>
                      {w.word} ({POS_META[w.pos].short})
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                onClick={() => onInspectInMesh(selectedWord)}
                className="theme-btn-secondary px-3 py-1.5 text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                Mesh View
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* 6-Dimensional Relational Dependency Footprint */}
          <div className="pt-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2.5">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Multi-Dimensional Dependency Basis ({wordObj.word})
              </span>
              <span className="font-mono text-[11px] text-[var(--text-muted)]">
                Dominant Dimension:{' '}
                <span
                  style={{
                    color: readableColor(DEPENDENCY_DIM_META[expansion.dominantDimension].color),
                  }}
                >
                  {DEPENDENCY_DIM_META[expansion.dominantDimension].label}
                </span>
              </span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
              {DEPENDENCY_DIM_ORDER.map((dim) => {
                const meta = DEPENDENCY_DIM_META[dim];
                const val = expansion.multiDimProfile[dim];
                const isDom = expansion.dominantDimension === dim;
                const dimTextColor = readableColor(meta.color);
                return (
                  <div
                    key={dim}
                    className={`p-2.5 border ${
                      isDom
                        ? 'bg-[var(--bg-elevated)] border-[var(--border-strong)]'
                        : 'bg-[var(--bg-surface-alt)] border-[var(--border-subtle)]'
                    }`}
                    style={{ borderRadius: 'var(--radius-control)' }}
                  >
                    <div className="flex items-baseline justify-between gap-1">
                      <span className="text-[11px] font-medium text-[var(--text-secondary)] truncate">
                        {meta.short}
                      </span>
                      <span
                        className="font-mono tabular-nums text-xs font-semibold"
                        style={{ color: dimTextColor }}
                      >
                        {(val * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 bg-[var(--bg-canvas)] rounded-xs overflow-hidden">
                      <div
                        className="h-full transition-all"
                        style={{
                          width: `${Math.min(100, val * 300)}%`,
                          backgroundColor: meta.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Middle Row: 12 Ranked Primitives + Deep Multi-Dimensional Property Inspector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left 5 cols: 12 Relational Primitive Fundamentals Ranking */}
          <div className="lg:col-span-5 theme-card p-5">
            <div className="flex items-baseline justify-between mb-1">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                12 Relational Primitive Fundamentals
              </h3>
              <span className="font-mono text-[11px] text-[var(--text-muted)]">
                Select to decompose
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] mb-4">
              Ranked computational prominence of fundamental relational operators for “{wordObj.word}”.
            </p>

            <div className="space-y-1.5">
              {expansion.rankedPrimitives.map((pId) => {
                const profile = expansion.primitives[pId];
                const meta = PRIMITIVE_META[pId];
                const isSelected = activePrimitive === pId;
                return (
                  <button
                    key={pId}
                    type="button"
                    onClick={() => setActivePrimitive(pId)}
                    className={`w-full text-left px-3 py-2 border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--bg-elevated)] border-[var(--border-strong)]'
                        : 'bg-[var(--bg-surface-alt)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                    }`}
                    style={{ borderRadius: 'var(--radius-control)' }}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2 h-2 rounded-xs shrink-0"
                          style={{ backgroundColor: meta.color }}
                        />
                        <span className="font-medium text-[var(--text-primary)]">{meta.label}</span>
                        <span className="font-mono text-[10px] text-[var(--text-muted)] truncate">
                          {meta.short}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 font-mono tabular-nums text-[11px] shrink-0">
                        <span className="text-[var(--text-muted)]">p{profile.percentile}</span>
                        <span
                          style={{ color: readableColor(meta.color) }}
                          className="font-semibold w-10 text-right"
                        >
                          {(profile.score * 100).toFixed(0)}%
                        </span>
                      </div>
                    </div>

                    <div className="mt-1.5 h-1.5 bg-[var(--bg-canvas)] rounded-xs overflow-hidden">
                      <div
                        className="h-full transition-all"
                        style={{
                          width: `${Math.max(2, profile.score * 100)}%`,
                          backgroundColor: meta.color,
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right 7 cols: Multi-Dimensional Decomposition of Selected Primitive */}
          <div className="lg:col-span-7 theme-card p-5 flex flex-col justify-between space-y-5">
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
                <div>
                  <div className="flex items-baseline gap-2.5">
                    <h3 className="text-base font-semibold" style={{ color: primReadableColor }}>
                      {primMeta.label}
                    </h3>
                    <span className="font-mono text-xs text-[var(--text-muted)]">
                      {wordObj.word} · {(selectedPrimProfile.score * 100).toFixed(1)}% (p
                      {selectedPrimProfile.percentile})
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] mt-1">{primMeta.summary}</p>
                </div>
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  {primMeta.formula}
                </span>
              </div>

              {/* 4 Sub-Dimensions of this Primitive */}
              <div className="mt-4">
                <div className="text-xs font-medium text-[var(--text-secondary)] mb-2.5">
                  Computational Property Sub-Dimensions ({primMeta.label})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {selectedPrimProfile.subDimensions.map((sd) => (
                    <div key={sd.key} className="p-3 theme-subcard">
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="font-medium text-[var(--text-primary)]">{sd.label}</span>
                        <span
                          className="font-mono tabular-nums font-semibold"
                          style={{ color: primReadableColor }}
                        >
                          {(sd.value * 100).toFixed(0)}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 bg-[var(--bg-canvas)] rounded-xs overflow-hidden">
                        <div
                          className="h-full"
                          style={{
                            width: `${Math.max(2, sd.value * 100)}%`,
                            backgroundColor: primMeta.color,
                          }}
                        />
                      </div>
                      <p className="mt-1.5 text-[11px] text-[var(--text-muted)] font-mono">
                        {sd.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 6D Dependency Vector for this specific Primitive */}
              <div className="mt-5">
                <div className="text-xs font-medium text-[var(--text-secondary)] mb-2">
                  Interrelated Dependency Projection Across Dimensions
                </div>
                <div className="space-y-1.5">
                  {DEPENDENCY_DIM_ORDER.map((dim) => {
                    const dimMeta = DEPENDENCY_DIM_META[dim];
                    const share = selectedPrimProfile.dependencyDimensions[dim];
                    return (
                      <div key={dim} className="flex items-center gap-3 text-xs">
                        <span className="w-36 text-[11px] text-[var(--text-secondary)] truncate shrink-0">
                          {dimMeta.label}
                        </span>
                        <div className="flex-1 h-1.5 bg-[var(--bg-canvas)] rounded-xs overflow-hidden">
                          <div
                            className="h-full"
                            style={{
                              width: `${Math.min(100, share * 260)}%`,
                              backgroundColor: dimMeta.color,
                            }}
                          />
                        </div>
                        <span className="w-12 text-right font-mono tabular-nums text-[11px] text-[var(--text-muted)]">
                          {(share * 100).toFixed(1)}%
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Witnesses & Lexicon Exemplars */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[var(--border-subtle)]">
              <div>
                <div className="text-xs font-medium text-[var(--text-secondary)] mb-2">
                  Witness Words in “{wordObj.word}”
                </div>
                {selectedPrimProfile.witnesses.length > 0 ? (
                  <div className="space-y-1.5">
                    {selectedPrimProfile.witnesses.map((wt, idx) => (
                      <button
                        key={`${wt.word}-${idx}`}
                        type="button"
                        onClick={() => onSelectWord(wt.word)}
                        className="w-full px-2.5 py-1.5 bg-[var(--bg-surface-alt)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-between text-xs cursor-pointer transition-colors"
                        style={{ borderRadius: 'var(--radius-control)' }}
                      >
                        <span className="flex items-center gap-2 truncate">
                          <span
                            className="font-semibold"
                            style={{ color: readableColor(POS_META[wt.pos].color) }}
                          >
                            {wt.word}
                          </span>
                          <span className="text-[11px] text-[var(--text-muted)] truncate">
                            {wt.role}
                          </span>
                        </span>
                        <span className="font-mono tabular-nums text-[10px] text-[var(--text-muted)] shrink-0 ml-2">
                          {wt.weight.toFixed(3)}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[var(--text-muted)]">
                    Realized globally through structural sparsity rather than direct witnesses.
                  </p>
                )}
              </div>

              <div>
                <div className="text-xs font-medium text-[var(--text-secondary)] mb-2">
                  Lexicon Exemplars for {primMeta.label}
                </div>
                <div className="space-y-1.5">
                  {exemplars.slice(0, 5).map((ex) => {
                    const isActiveEx = ex.word === selectedWord;
                    return (
                      <button
                        key={ex.word}
                        type="button"
                        onClick={() => onSelectWord(ex.word)}
                        className={`w-full px-2.5 py-1.5 border flex items-center justify-between text-xs cursor-pointer transition-colors ${
                          isActiveEx
                            ? ''
                            : 'bg-[var(--bg-surface-alt)] hover:bg-[var(--bg-elevated)] border-[var(--border-subtle)]'
                        }`}
                        style={{
                          borderRadius: 'var(--radius-control)',
                          ...(isActiveEx
                            ? {
                                backgroundColor: 'var(--accent-soft)',
                                borderColor: 'var(--accent-border)',
                              }
                            : {}),
                        }}
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className="font-semibold"
                            style={{ color: readableColor(POS_META[ex.pos].color) }}
                          >
                            {ex.word}
                          </span>
                          <span className="font-mono text-[10px] text-[var(--text-muted)]">
                            {POS_META[ex.pos].short}
                          </span>
                        </span>
                        <span
                          className="font-mono tabular-nums text-[11px] font-medium"
                          style={{ color: primReadableColor }}
                        >
                          {(ex.score * 100).toFixed(0)}%
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bipolar Polarity Axes + Synthesized Understanding Expansions */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* 6 Bipolar Axes */}
          <div className="lg:col-span-6 theme-card p-5">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-1">
              Bipolar Relational Primitive Tensions
            </h3>
            <p className="text-xs text-[var(--text-muted)] mb-4">
              How opposing primitive fundamentals balance or co-activate within “{wordObj.word}”.
            </p>

            <div className="space-y-3.5">
              {expansion.polarityAxes.map((ax) => {
                const markerPct = ((ax.balance + 1) / 2) * 100;
                return (
                  <div key={ax.id} className="p-3 theme-subcard space-y-1.5">
                    <div className="flex items-baseline justify-between text-xs">
                      <span className="font-medium text-[var(--text-primary)]">{ax.label}</span>
                      <span className="font-mono tabular-nums text-[11px] text-[var(--text-muted)]">
                        Tension {(ax.tension * 100).toFixed(0)}% · Balance {ax.balance >= 0 ? '+' : ''}
                        {ax.balance.toFixed(2)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-[11px] font-mono">
                      <span className="w-20 text-[var(--text-muted)] truncate">{ax.leftLabel}</span>
                      <div className="flex-1 h-2 bg-[var(--bg-canvas)] rounded-xs relative overflow-hidden">
                        <div className="absolute left-1/2 top-0 bottom-0 w-[1px] bg-[var(--border-strong)]" />
                        <div
                          className="absolute top-0 bottom-0 w-2 -ml-1 rounded-xs bg-[var(--accent)]"
                          style={{ left: `${markerPct}%` }}
                        />
                      </div>
                      <span className="w-20 text-right text-[var(--text-muted)] truncate">
                        {ax.rightLabel}
                      </span>
                    </div>

                    <p className="text-[11px] text-[var(--text-muted)] leading-snug">
                      {ax.synthesis}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Synthesized Word Understanding Expansion */}
          <div className="lg:col-span-6 theme-card p-5">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-1">
              Computational Word Understanding Expansion
            </h3>
            <p className="text-xs text-[var(--text-muted)] mb-4">
              Multi-dimensional relational interpretation of “{wordObj.word}” derived from primitive interactions and dependency witnesses.
            </p>

            <div className="space-y-3">
              {expansion.expansionInsights.map((ins, idx) => {
                const meta = PRIMITIVE_META[ins.primitiveId];
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActivePrimitive(ins.primitiveId)}
                    className="w-full text-left p-3.5 bg-[var(--bg-surface-alt)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-colors cursor-pointer space-y-1.5"
                    style={{ borderRadius: 'var(--radius-control)' }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-xs font-semibold"
                        style={{ color: readableColor(meta.color) }}
                      >
                        {ins.title}
                      </span>
                      <span className="font-mono text-[10px] text-[var(--text-muted)]">
                        {meta.short}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      {ins.statement}
                    </p>
                    <p className="text-[11px] font-mono text-[var(--text-muted)]">
                      {ins.evidence}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom: 12x12 Inter-Primitive Dependency Correlation Matrix across the Closed Lexicon */}
        <div className="theme-card p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-4 mb-3">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                12×12 Inter-Primitive Dependency Matrix (Closed Lexicon Field)
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Empirical coupling between fundamental relational primitives across all {model.words.length} closed-set words (accent = co-amplifying, rose = dual inversion).
              </p>
            </div>
            {hoveredCell && (
              <div className="font-mono tabular-nums text-xs text-[var(--text-primary)]">
                {PRIMITIVE_META[hoveredCell.p1].label} ↔ {PRIMITIVE_META[hoveredCell.p2].label}:{' '}
                <span
                  style={{
                    color:
                      model.primitiveField.dependencyMatrix[hoveredCell.p1][hoveredCell.p2] >= 0
                        ? 'var(--accent-text)'
                        : 'var(--tone-rose)',
                  }}
                >
                  {model.primitiveField.dependencyMatrix[hoveredCell.p1][hoveredCell.p2].toFixed(3)}
                </span>
              </div>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-[11px] border-collapse font-mono tabular-nums">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                  <th className="py-2 pr-3 text-left font-normal">Primitive</th>
                  {PRIMITIVE_ORDER.map((p) => (
                    <th
                      key={p}
                      className="py-2 px-1.5 text-center font-medium"
                      style={{ color: readableColor(PRIMITIVE_META[p].color) }}
                    >
                      {PRIMITIVE_META[p].short}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {PRIMITIVE_ORDER.map((p1) => (
                  <tr key={p1}>
                    <td
                      className="py-2 pr-3 font-medium whitespace-nowrap"
                      style={{ color: readableColor(PRIMITIVE_META[p1].color) }}
                    >
                      {PRIMITIVE_META[p1].label}
                    </td>
                    {PRIMITIVE_ORDER.map((p2) => {
                      const val = model.primitiveField.dependencyMatrix[p1][p2];
                      const mag = Math.min(0.62, Math.abs(val) * 0.62);
                      const bg =
                        p1 === p2
                          ? skin.canvas.matrixDiag
                          : val >= 0
                          ? `rgba(${accentRgb}, ${mag.toFixed(2)})`
                          : `rgba(244, 63, 94, ${mag.toFixed(2)})`;
                      return (
                        <td
                          key={p2}
                          onMouseEnter={() => setHoveredCell({ p1, p2 })}
                          onMouseLeave={() => setHoveredCell(null)}
                          onClick={() => setActivePrimitive(p2)}
                          className="py-2 px-1 text-center cursor-pointer transition-opacity"
                          style={{ backgroundColor: bg }}
                        >
                          <span
                            className={
                              p1 === p2
                                ? 'text-[var(--text-muted)]'
                                : 'text-[var(--text-primary)]'
                            }
                          >
                            {val.toFixed(2)}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Gradual Inversion Opposing Signature Connective Matrix */}
        <GradualInversionPanel
          model={model}
          focusWord={selectedWord}
          maxOrder={model.orderMatrices.length || 4}
          onSelectWord={onSelectWord}
        />
      </div>
    </div>
  );
};
