import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ASPECT_META, ASPECT_ORDER, POS_META, POS_ORDER } from '../data/closedLexicon';
import { findExponentialPaths } from '../engine/relationalMath';
import { useTheme } from '../theme/themeConfig';
import { AspectType, RelationalMeshModel } from '../types/lexicon';
import { SignatureGlyph } from './SignatureGlyph';

interface ExponentialMatrixViewProps {
  model: RelationalMeshModel;
  selectedWord: string;
  onSelectWord: (word: string) => void;
  onInspectInMesh: (word: string) => void;
  maxOrder: number;
  alpha: number;
}

export const ExponentialMatrixView: React.FC<ExponentialMatrixViewProps> = ({
  model,
  selectedWord,
  onSelectWord,
  onInspectInMesh,
  maxOrder,
  alpha,
}) => {
  const { skin, accentRgb, readableColor } = useTheme();
  const [hoveredCell, setHoveredCell] = useState<{ i: number; j: number } | null>(null);
  const [selectedCell, setSelectedCell] = useState<{ i: number; j: number }>({ i: 10, j: 8 });
  const [tensorTab, setTensorTab] = useState<'pos' | 'aspect'>('aspect');
  const [aspectFilterSrc, setAspectFilterSrc] = useState<AspectType | 'all'>('all');
  const [aspectFilterTgt, setAspectFilterTgt] = useState<AspectType | 'all'>('all');
  const [aspectWordFilter, setAspectWordFilter] = useState<string>('all');

  const orderedWords = useMemo(
    () => POS_ORDER.flatMap((p) => model.words.filter((w) => w.pos === p)),
    [model.words]
  );

  const originalIndexByWord = useMemo(() => {
    const map: Record<string, number> = {};
    model.words.forEach((w, idx) => (map[w.word] = idx));
    return map;
  }, [model.words]);

  const maxMatrixVal = useMemo(() => {
    let m = 0.01;
    for (let i = 0; i < model.exponentialMatrix.length; i++) {
      for (let j = 0; j < model.exponentialMatrix[i].length; j++) {
        if (i !== j && model.exponentialMatrix[i][j] > m) {
          m = model.exponentialMatrix[i][j];
        }
      }
    }
    return m;
  }, [model.exponentialMatrix]);

  const activeCell = hoveredCell ?? selectedCell;
  const srcWordObj = orderedWords[activeCell.i] ?? orderedWords[0];
  const tgtWordObj = orderedWords[activeCell.j] ?? orderedWords[1];
  const srcOrigIdx = originalIndexByWord[srcWordObj?.word] ?? 0;
  const tgtOrigIdx = originalIndexByWord[tgtWordObj?.word] ?? 0;

  const cellExpWeight = model.exponentialMatrix[srcOrigIdx]?.[tgtOrigIdx] ?? 0;
  const cellFundWeight = model.orderMatrices[0]?.[srcOrigIdx]?.[tgtOrigIdx] ?? 0;

  const cellPaths = useMemo(() => {
    if (!srcWordObj || !tgtWordObj) return [];
    return findExponentialPaths(model, srcWordObj.word, tgtWordObj.word, Infinity, 5);
  }, [model, srcWordObj, tgtWordObj]);

  const globalFundHarmonics = useMemo(() => {
    const acc = new Array(12).fill(0);
    const n = Math.max(1, model.words.length);
    model.words.forEach((w) => {
      const s = model.signatures[w.word];
      if (!s) return;
      for (let h = 0; h < 12; h++) acc[h] += s.fundamentalHarmonics[h] / n;
    });
    return acc;
  }, [model]);

  const globalExpHarmonics = useMemo(() => {
    const acc = new Array(12).fill(0);
    const n = Math.max(1, model.words.length);
    model.words.forEach((w) => {
      const s = model.signatures[w.word];
      if (!s) return;
      for (let h = 0; h < 12; h++) acc[h] += s.exponentialHarmonics[h] / n;
    });
    return acc;
  }, [model]);

  const matrixCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const posGroupSpans = useMemo(() => {
    const spans: Array<{ pos: (typeof POS_ORDER)[number]; start: number; count: number }> = [];
    let offset = 0;
    POS_ORDER.forEach((pos) => {
      const count = orderedWords.filter((w) => w.pos === pos).length;
      if (count > 0) {
        spans.push({ pos, start: offset, count });
        offset += count;
      }
    });
    return spans;
  }, [orderedWords]);

  const cellSize = orderedWords.length > 90 ? 6 : orderedWords.length > 55 ? 9 : 14;
  const axisMargin = 30;
  const gridPixels = orderedWords.length * cellSize;
  const canvasLogicalSize = axisMargin + gridPixels + 2;

  useEffect(() => {
    const canvas = matrixCanvasRef.current;
    if (!canvas || orderedWords.length === 0) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(canvasLogicalSize * dpr);
    canvas.height = Math.round(canvasLogicalSize * dpr);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, canvasLogicalSize, canvasLogicalSize);
    ctx.fillStyle = skin.bgSurfaceAlt;
    ctx.fillRect(0, 0, canvasLogicalSize, canvasLogicalSize);

    ctx.font = '600 9px "IBM Plex Mono", monospace';
    posGroupSpans.forEach((span) => {
      const startPx = axisMargin + span.start * cellSize;
      const lenPx = span.count * cellSize;
      const color = readableColor(POS_META[span.pos].color);

      ctx.fillStyle = color;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(startPx, axisMargin - 5, Math.max(1, lenPx - 1), 3);
      ctx.fillRect(axisMargin - 5, startPx, 3, Math.max(1, lenPx - 1));

      if (lenPx >= 32) {
        ctx.globalAlpha = 0.92;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(POS_META[span.pos].short.toUpperCase(), startPx + lenPx / 2, axisMargin - 8);

        ctx.save();
        ctx.translate(axisMargin - 9, startPx + lenPx / 2);
        ctx.rotate(-Math.PI / 2);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(POS_META[span.pos].short.toUpperCase(), 0, 0);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    });

    const n = orderedWords.length;
    for (let i = 0; i < n; i++) {
      const rowOrig = originalIndexByWord[orderedWords[i].word];
      const y = axisMargin + i * cellSize;
      for (let j = 0; j < n; j++) {
        const x = axisMargin + j * cellSize;
        if (i === j) {
          ctx.fillStyle = skin.canvas.matrixDiag;
          ctx.fillRect(x, y, cellSize, cellSize);
          continue;
        }
        const colOrig = originalIndexByWord[orderedWords[j].word];
        const val = model.exponentialMatrix[rowOrig]?.[colOrig] ?? 0;
        const ratio = Math.min(1, val / maxMatrixVal);
        if (ratio < 0.02) {
          ctx.fillStyle = skin.canvas.matrixZero;
        } else if (ratio < 0.45) {
          ctx.fillStyle = `rgba(${accentRgb}, ${(0.22 + ratio * 1.45).toFixed(2)})`;
        } else {
          ctx.fillStyle = `rgba(245, 158, 11, ${(0.5 + (ratio - 0.45) * 0.95).toFixed(2)})`;
        }
        ctx.fillRect(x, y, cellSize, cellSize);
      }
    }

    ctx.strokeStyle = skin.canvas.ringGuide;
    ctx.lineWidth = 1;
    posGroupSpans.slice(1).forEach((span) => {
      const posPx = axisMargin + span.start * cellSize + 0.5;
      ctx.beginPath();
      ctx.moveTo(axisMargin, posPx);
      ctx.lineTo(axisMargin + gridPixels, posPx);
      ctx.moveTo(posPx, axisMargin);
      ctx.lineTo(posPx, axisMargin + gridPixels);
      ctx.stroke();
    });

    const drawHighlight = (cell: { i: number; j: number }, stroke: string, lw: number) => {
      if (cell.i < 0 || cell.i >= n || cell.j < 0 || cell.j >= n) return;
      const cx = axisMargin + cell.j * cellSize;
      const cy = axisMargin + cell.i * cellSize;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.strokeRect(cx - 0.5, cy - 0.5, cellSize + 1, cellSize + 1);
    };

    if (activeCell.i >= 0 && activeCell.i < n && activeCell.j >= 0 && activeCell.j < n) {
      ctx.fillStyle = skin.canvas.matrixCrosshair;
      ctx.fillRect(axisMargin, axisMargin + activeCell.i * cellSize, gridPixels, cellSize);
      ctx.fillRect(axisMargin + activeCell.j * cellSize, axisMargin, cellSize, gridPixels);
    }

    drawHighlight(selectedCell, skin.canvas.matrixSelectedStroke, 1.5);
    if (hoveredCell) {
      drawHighlight(hoveredCell, skin.canvas.matrixHoverStroke, 1.5);
    }

    ctx.restore();
  }, [
    orderedWords,
    originalIndexByWord,
    model.exponentialMatrix,
    maxMatrixVal,
    posGroupSpans,
    cellSize,
    axisMargin,
    gridPixels,
    canvasLogicalSize,
    selectedCell,
    hoveredCell,
    activeCell,
    skin,
    accentRgb,
    readableColor,
  ]);

  const handleMatrixPointer = (
    e: React.MouseEvent<HTMLCanvasElement>,
    isClick: boolean
  ) => {
    const canvas = matrixCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvasLogicalSize / rect.width;
    const scaleY = canvasLogicalSize / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;
    const j = Math.floor((x - axisMargin) / cellSize);
    const i = Math.floor((y - axisMargin) / cellSize);
    const n = orderedWords.length;
    if (i >= 0 && i < n && j >= 0 && j < n) {
      if (isClick) {
        setSelectedCell({ i, j });
      } else {
        setHoveredCell({ i, j });
      }
    } else if (!isClick) {
      setHoveredCell(null);
    }
  };

  return (
    <div className="flex-1 h-full overflow-y-auto bg-[var(--bg-canvas)] p-6">
      <div className="max-w-[1360px] mx-auto space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Global Overall Signature */}
          <div className="lg:col-span-4 theme-card p-5">
            <div className="flex items-baseline justify-between mb-2">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Global Closed-Set Relational Signature
              </h2>
              <span className="font-mono text-xs text-[var(--accent-text)]">
                {model.global.globalSignatureCode}
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] mb-3 leading-relaxed">
              Aggregate harmonic envelope across all {model.words.length} circularly closed words under e^(αA) with α={alpha.toFixed(2)}.
            </p>

            <SignatureGlyph
              pos="noun"
              fundamentalHarmonics={globalFundHarmonics}
              exponentialHarmonics={globalExpHarmonics}
              overallHarmonics={model.global.overallHarmonics}
              signatureCode={model.global.globalSignatureCode}
              size={220}
            />

            <div className="mt-3 pt-3 border-t border-[var(--border-subtle)] grid grid-cols-3 gap-2 font-mono tabular-nums text-xs">
              <div>
                <div className="text-[10px] text-[var(--text-muted)]">Closure</div>
                <div className="text-[var(--accent-text)]">{model.closure.closurePercent.toFixed(1)}%</div>
              </div>
              <div>
                <div className="text-[10px] text-[var(--text-muted)]">Mean Cycle</div>
                <div className="text-[var(--text-primary)]">{model.global.meanCycleLength.toFixed(2)} hops</div>
              </div>
              <div>
                <div className="text-[10px] text-[var(--text-muted)]">Separation Gain</div>
                <div style={{ color: 'var(--tone-emerald)' }}>
                  {model.global.disambiguationGainPercent >= 0 ? '+' : ''}
                  {model.global.disambiguationGainPercent.toFixed(1)}%
                </div>
              </div>
            </div>
          </div>

          {/* POS-Relative & Aspect-to-Aspect Exponential Coupling Tensor */}
          <div className="lg:col-span-5 theme-card p-5 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  {tensorTab === 'aspect'
                    ? '6×6 Aspect-to-Aspect Exponential Matrix'
                    : '4×4 POS-Relative Exponential Matrix'}
                </h2>
                <div
                  className="flex items-center bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] p-0.5"
                  style={{ borderRadius: 'var(--radius-control)' }}
                >
                  <button
                    type="button"
                    onClick={() => setTensorTab('aspect')}
                    className={`px-2 py-0.5 text-[11px] font-medium cursor-pointer ${
                      tensorTab === 'aspect'
                        ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                    style={{ borderRadius: 'var(--radius-control)' }}
                  >
                    Aspects (6×6)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTensorTab('pos')}
                    className={`px-2 py-0.5 text-[11px] font-medium cursor-pointer ${
                      tensorTab === 'pos'
                        ? 'bg-[var(--bg-elevated)] text-[var(--accent-text)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                    style={{ borderRadius: 'var(--radius-control)' }}
                  >
                    POS (4×4)
                  </button>
                </div>
              </div>

              <p className="text-xs text-[var(--text-muted)] mt-1 mb-4">
                {tensorTab === 'aspect'
                  ? `Share of all ${model.global.totalAspectInterconnections.toLocaleString()} exponential aspect-to-aspect couplings flowing between source and target word aspects.`
                  : 'Share of total exponential walk mass flowing from source grammatical class (rows) into target class (columns).'}
              </p>

              {tensorTab === 'pos' ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs border-collapse font-mono tabular-nums">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                        <th className="py-2 pr-3 text-left font-normal">Src \ Tgt</th>
                        {POS_ORDER.map((p) => (
                          <th
                            key={p}
                            className="py-2 px-2 text-right font-medium"
                            style={{ color: readableColor(POS_META[p].color) }}
                          >
                            {POS_META[p].label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {POS_ORDER.map((srcPos) => (
                        <tr key={srcPos}>
                          <td className="py-3 pr-3 font-medium" style={{ color: readableColor(POS_META[srcPos].color) }}>
                            {POS_META[srcPos].label}
                          </td>
                          {POS_ORDER.map((tgtPos) => {
                            const val = model.global.posCouplingMatrix[srcPos][tgtPos];
                            const pct = val * 100;
                            const intensity = Math.min(0.45, val * 2.4);
                            return (
                              <td
                                key={tgtPos}
                                className="py-3 px-2 text-right rounded-xs"
                                style={{
                                  backgroundColor: `rgba(${accentRgb}, ${intensity.toFixed(3)})`,
                                }}
                              >
                                <span className="text-[var(--text-primary)]">{pct.toFixed(1)}%</span>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-[11px] border-collapse font-mono tabular-nums">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                        <th className="py-1.5 pr-2 text-left font-normal">Src \ Tgt</th>
                        {ASPECT_ORDER.map((a) => (
                          <th
                            key={a}
                            className="py-1.5 px-1.5 text-right font-medium"
                            style={{ color: readableColor(ASPECT_META[a].color) }}
                          >
                            {ASPECT_META[a].label.slice(0, 3)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {ASPECT_ORDER.map((srcA) => (
                        <tr key={srcA}>
                          <td
                            className="py-2 pr-2 font-medium whitespace-nowrap"
                            style={{ color: readableColor(ASPECT_META[srcA].color) }}
                          >
                            {ASPECT_META[srcA].label.split(' / ')[0]}
                          </td>
                          {ASPECT_ORDER.map((tgtA) => {
                            const val = model.global.aspectCouplingMatrix[srcA][tgtA];
                            const pct = val * 100;
                            const intensity = Math.min(0.55, val * 7.5);
                            return (
                              <td
                                key={tgtA}
                                className="py-2 px-1.5 text-right rounded-xs"
                                style={{
                                  backgroundColor: `rgba(245, 158, 11, ${intensity.toFixed(3)})`,
                                }}
                              >
                                <span className="text-[var(--text-primary)]">{pct.toFixed(1)}%</span>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Spectral Order Decay Bars */}
            <div className="mt-5 pt-4 border-t border-[var(--border-subtle)]">
              <div className="flex items-baseline justify-between mb-2">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Order-by-Order Series Energy (α^k / k!) · A^k
                </span>
                <span className="font-mono tabular-nums text-[11px] text-[var(--text-muted)]">
                  Entropy: {model.global.spectralEntropy.toFixed(3)}
                </span>
              </div>
              <div className="space-y-1.5">
                {model.global.spectralEnergyByOrder.map((row) => {
                  const maxE = Math.max(0.01, model.global.spectralEnergyByOrder[0]?.energy ?? 1);
                  return (
                    <div key={row.order} className="flex items-center gap-2 text-[11px] font-mono tabular-nums">
                      <span className="w-8 text-[var(--text-muted)]">k={row.order}</span>
                      <div className="flex-1 h-2 bg-[var(--bg-surface-alt)] rounded-xs overflow-hidden">
                        <div
                          className="h-full"
                          style={{
                            width: `${Math.min(100, (row.energy / maxE) * 100)}%`,
                            backgroundColor: 'var(--accent)',
                          }}
                        />
                      </div>
                      <span className="w-16 text-right text-[var(--text-secondary)]">{row.energy.toFixed(4)}</span>
                      <span className="w-20 text-right text-[var(--text-muted)]">H={row.entropy.toFixed(2)}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Selected Pair Pathway Inspector */}
          <div className="lg:col-span-3 theme-card p-5 flex flex-col justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Matrix Cell Coupling Probe
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                Hover or click any matrix cell to trace interconnected definition aspects.
              </p>

              {srcWordObj && tgtWordObj && (
                <div className="mt-4 pt-3 border-t border-[var(--border-subtle)]">
                  <div className="flex items-center justify-between">
                    <div className="text-base font-semibold text-[var(--text-primary)]">
                      <span style={{ color: readableColor(POS_META[srcWordObj.pos].color) }}>{srcWordObj.word}</span>
                      <span className="mx-2 text-[var(--text-muted)]">→</span>
                      <span style={{ color: readableColor(POS_META[tgtWordObj.pos].color) }}>{tgtWordObj.word}</span>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 font-mono tabular-nums text-xs">
                    <div className="p-2 theme-subcard">
                      <div className="text-[10px] text-[var(--text-muted)]">Fundamental (k=1)</div>
                      <div className="text-[var(--text-primary)] mt-0.5">{cellFundWeight.toFixed(4)}</div>
                    </div>
                    <div className="p-2 theme-subcard">
                      <div className="text-[10px] text-[var(--text-muted)]">Exponential Σ</div>
                      <div className="mt-0.5" style={{ color: 'var(--tone-amber)' }}>{cellExpWeight.toFixed(4)}</div>
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="text-xs font-medium text-[var(--text-secondary)] mb-2">
                      Interconnected Aspect Walks
                    </div>
                    {cellPaths.length > 0 ? (
                      <div className="space-y-2">
                        {cellPaths.map((p, idx) => (
                          <div
                            key={idx}
                            className="p-2 theme-subcard text-[11px]"
                          >
                            <div className="flex items-center justify-between font-mono text-[var(--text-muted)] mb-1">
                              <span>{p.nodes.length - 1}-hop path</span>
                              <span className="tabular-nums text-[var(--accent-text)]">{p.totalWeight.toFixed(4)}</span>
                            </div>
                            <div className="flex flex-wrap items-center gap-1 text-[var(--text-primary)]">
                              {p.nodes.map((node, nIdx) => (
                                <React.Fragment key={`${node}-${nIdx}`}>
                                  <button
                                    type="button"
                                    onClick={() => onSelectWord(node)}
                                    className="hover:text-[var(--accent-text)] cursor-pointer"
                                  >
                                    {node}
                                  </button>
                                  {nIdx < p.aspects.length && (
                                    <span
                                      className="text-[10px] font-mono"
                                      style={{ color: readableColor(ASPECT_META[p.aspects[nIdx]].color) }}
                                    >
                                      [{ASPECT_META[p.aspects[nIdx]].label.split(' / ')[0]}]→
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
                        Select distinct source and target words to trace multi-hop aspect chains.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {srcWordObj && (
              <button
                type="button"
                onClick={() => onInspectInMesh(srcWordObj.word)}
                className="theme-btn-secondary mt-4 w-full py-2 px-3 text-xs font-medium cursor-pointer"
              >
                Focus “{srcWordObj.word}” in Meshes
              </button>
            )}
          </div>
        </div>

        {/* Full N×N Exponential Interconnection Canvas Heatmap */}
        <div className="theme-card p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-4 mb-3">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Closed-Set Exponential Interconnection Matrix ({orderedWords.length} × {orderedWords.length})
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Grouped by Noun, Verb, Adjective, and Relator. Hover or click any cell to probe multi-hop aspect flow.
              </p>
            </div>
            <div className="flex items-center gap-4 text-[11px] font-mono text-[var(--text-muted)]">
              {srcWordObj && tgtWordObj && (
                <span className="text-[var(--text-primary)] tabular-nums">
                  <span style={{ color: readableColor(POS_META[srcWordObj.pos].color) }}>{srcWordObj.word}</span>
                  <span className="text-[var(--text-muted)] mx-1">→</span>
                  <span style={{ color: readableColor(POS_META[tgtWordObj.pos].color) }}>{tgtWordObj.word}</span>
                  <span className="ml-2" style={{ color: 'var(--tone-amber)' }}>{cellExpWeight.toFixed(4)}</span>
                </span>
              )}
              <div className="flex items-center gap-2">
                <span>0.00</span>
                <div
                  className="w-24 h-2.5 rounded-xs"
                  style={{
                    background: `linear-gradient(to right, ${skin.canvas.matrixZero}, var(--accent), #F59E0B)`,
                  }}
                />
                <span>{maxMatrixVal.toFixed(2)}</span>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto flex justify-center py-1">
            <canvas
              ref={matrixCanvasRef}
              onMouseMove={(e) => handleMatrixPointer(e, false)}
              onMouseLeave={() => setHoveredCell(null)}
              onClick={(e) => handleMatrixPointer(e, true)}
              style={{
                width: `${canvasLogicalSize}px`,
                height: `${canvasLogicalSize}px`,
              }}
              className="cursor-crosshair block border border-[var(--border-subtle)] rounded"
            />
          </div>
        </div>

        {/* Complete Word-Aspect <-> Word-Aspect Exponential Interconnections Ledger */}
        <div className="theme-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Complete Word-Aspect Exponential Interconnections ({model.aspectInterconnections.length.toLocaleString()} active channels)
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Every (word, aspect) channel exponentially coupled to every other (word, aspect) across the closed lexicon.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                value={aspectWordFilter}
                onChange={(e) => setAspectWordFilter(e.target.value)}
                aria-label="Filter interconnections by word"
                className="theme-input px-2.5 py-1"
              >
                <option value="all">All Words</option>
                {orderedWords.map((w) => (
                  <option key={w.word} value={w.word}>
                    {w.word} ({POS_META[w.pos].short})
                  </option>
                ))}
              </select>

              <select
                value={aspectFilterSrc}
                onChange={(e) => setAspectFilterSrc(e.target.value as AspectType | 'all')}
                aria-label="Filter source aspect"
                className="theme-input px-2.5 py-1"
              >
                <option value="all">All Source Aspects</option>
                {ASPECT_ORDER.map((a) => (
                  <option key={a} value={a}>
                    Src: {ASPECT_META[a].label.split(' / ')[0]}
                  </option>
                ))}
              </select>

              <select
                value={aspectFilterTgt}
                onChange={(e) => setAspectFilterTgt(e.target.value as AspectType | 'all')}
                aria-label="Filter target aspect"
                className="theme-input px-2.5 py-1"
              >
                <option value="all">All Target Aspects</option>
                {ASPECT_ORDER.map((a) => (
                  <option key={a} value={a}>
                    Tgt: {ASPECT_META[a].label.split(' / ')[0]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto max-h-[340px] overflow-y-auto border border-[var(--border-subtle)]" style={{ borderRadius: 'var(--radius-control)' }}>
            <table className="w-full text-xs border-collapse font-mono tabular-nums">
              <thead className="sticky top-0 bg-[var(--bg-surface-alt)] border-b border-[var(--border-subtle)] text-[var(--text-muted)] text-left">
                <tr>
                  <th className="py-2 px-3 font-medium">Source (Word : Aspect)</th>
                  <th className="py-2 px-3 font-medium">Target (Word : Aspect)</th>
                  <th className="py-2 px-3 font-medium text-right">Fundamental T¹</th>
                  <th className="py-2 px-3 font-medium text-right">Exponential e^(αT)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {model.aspectInterconnections
                  .filter((row) => {
                    if (
                      aspectWordFilter !== 'all' &&
                      row.sourceWord !== aspectWordFilter &&
                      row.targetWord !== aspectWordFilter
                    ) {
                      return false;
                    }
                    if (aspectFilterSrc !== 'all' && row.sourceAspect !== aspectFilterSrc) {
                      return false;
                    }
                    if (aspectFilterTgt !== 'all' && row.targetAspect !== aspectFilterTgt) {
                      return false;
                    }
                    return true;
                  })
                  .slice(0, 120)
                  .map((row, idx) => (
                    <tr key={`${row.sourceWord}-${row.sourceAspect}-${row.targetWord}-${row.targetAspect}-${idx}`} className="hover:bg-[var(--bg-elevated)]">
                      <td className="py-1.5 px-3">
                        <button
                          type="button"
                          onClick={() => onSelectWord(row.sourceWord)}
                          className="hover:underline cursor-pointer font-semibold"
                          style={{ color: readableColor(POS_META[row.sourcePos].color) }}
                        >
                          {row.sourceWord}
                        </button>
                        <span className="text-[var(--text-muted)] mx-1">:</span>
                        <span style={{ color: readableColor(ASPECT_META[row.sourceAspect].color) }}>
                          {ASPECT_META[row.sourceAspect].label.split(' / ')[0]}
                        </span>
                      </td>
                      <td className="py-1.5 px-3">
                        <button
                          type="button"
                          onClick={() => onSelectWord(row.targetWord)}
                          className="hover:underline cursor-pointer font-semibold"
                          style={{ color: readableColor(POS_META[row.targetPos].color) }}
                        >
                          {row.targetWord}
                        </button>
                        <span className="text-[var(--text-muted)] mx-1">:</span>
                        <span style={{ color: readableColor(ASPECT_META[row.targetAspect].color) }}>
                          {ASPECT_META[row.targetAspect].label.split(' / ')[0]}
                        </span>
                      </td>
                      <td className="py-1.5 px-3 text-right text-[var(--text-muted)]">
                        {row.fundamentalWeight.toFixed(4)}
                      </td>
                      <td className="py-1.5 px-3 text-right font-semibold" style={{ color: 'var(--tone-amber)' }}>
                        {row.exponentialWeight.toFixed(4)}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
