import React, { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { ASPECT_META, POS_META, POS_ORDER } from '../data/closedLexicon';
import { findExponentialPaths } from '../engine/relationalMath';
import { useTheme } from '../theme/themeConfig';
import { RelationalMeshModel } from '../types/lexicon';
import { SignatureGlyph } from './SignatureGlyph';

interface SignatureCompareViewProps {
  model: RelationalMeshModel;
  wordA: string;
  wordB: string;
  onChangeWordA: (w: string) => void;
  onChangeWordB: (w: string) => void;
  maxOrder: number;
}

const COMPARE_PRESETS: Array<{ a: string; b: string; note: string }> = [
  { a: 'eye', b: 'hand', note: 'Identical 1-hop Noun frame, divergent Verb cascades (see vs hold)' },
  { a: 'mind', b: 'body', note: 'Cognitive vs spatial grounding inside person' },
  { a: 'give', b: 'take', note: 'Reciprocal transfer verbs across hand & person' },
  { a: 'real', b: 'true', note: 'Closely coupled epistemic adjectives separated by time/truth' },
  { a: 'make', b: 'cause', note: 'Generative vs force-mediated causation verbs' },
];

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (na < 1e-12 || nb < 1e-12) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

export const SignatureCompareView: React.FC<SignatureCompareViewProps> = ({
  model,
  wordA,
  wordB,
  onChangeWordA,
  onChangeWordB,
  maxOrder,
}) => {
  const { readableColor, accentHex } = useTheme();
  const sigA = model.signatures[wordA];
  const sigB = model.signatures[wordB];
  const defA = model.wordMap[wordA];
  const defB = model.wordMap[wordB];

  const pathsAtoB = useMemo(
    () => findExponentialPaths(model, wordA, wordB, Infinity, 4),
    [model, wordA, wordB]
  );
  const pathsBtoA = useMemo(
    () => findExponentialPaths(model, wordB, wordA, Infinity, 4),
    [model, wordA, wordB]
  );

  if (!sigA || !sigB || !defA || !defB) return null;

  const fundSim = cosineSimilarity(sigA.fundamentalHarmonics, sigB.fundamentalHarmonics);
  const expSim = cosineSimilarity(sigA.exponentialHarmonics, sigB.exponentialHarmonics);
  const overallSim = cosineSimilarity(sigA.overallHarmonics, sigB.overallHarmonics);

  const sharedReliant = sigA.reliantPrimitives
    .filter((ra) => sigB.reliantPrimitives.some((rb) => rb.word === ra.word))
    .map((ra) => {
      const rb = sigB.reliantPrimitives.find((x) => x.word === ra.word)!;
      return {
        word: ra.word,
        pos: ra.pos,
        weightA: ra.totalWeight,
        weightB: rb.totalWeight,
      };
    });

  return (
    <div className="flex-1 h-full overflow-y-auto bg-[var(--bg-canvas)] p-6">
      <div className="max-w-[1320px] mx-auto space-y-6">
        <div className="theme-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Relational Signature Divergence &amp; Bridge Analyzer
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Compare how two words share fundamental k=1 structure yet separate into distinct overall signatures through exponential cascades.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                Word A
                <select
                  value={wordA}
                  onChange={(e) => onChangeWordA(e.target.value)}
                  className="theme-input px-2.5 py-1.5 font-medium"
                >
                  {model.words.map((w) => (
                    <option key={w.word} value={w.word}>
                      {w.word} ({POS_META[w.pos].short})
                    </option>
                  ))}
                </select>
              </label>

              <span className="text-[var(--text-muted)] font-mono text-xs">vs</span>

              <label className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                Word B
                <select
                  value={wordB}
                  onChange={(e) => onChangeWordB(e.target.value)}
                  className="theme-input px-2.5 py-1.5 font-medium"
                >
                  {model.words.map((w) => (
                    <option key={w.word} value={w.word}>
                      {w.word} ({POS_META[w.pos].short})
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="pt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs text-[var(--text-muted)] mr-1">Reference pairs:</span>
            {COMPARE_PRESETS.map((p) => {
              const active = p.a === wordA && p.b === wordB;
              return (
                <button
                  key={`${p.a}-${p.b}`}
                  type="button"
                  onClick={() => {
                    onChangeWordA(p.a);
                    onChangeWordB(p.b);
                  }}
                  title={p.note}
                  className={`px-2.5 py-1 text-xs border transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)]'
                      : 'bg-[var(--bg-surface-alt)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                  }`}
                  style={{ borderRadius: 'var(--radius-control)' }}
                >
                  {p.a} vs {p.b}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 theme-card p-5">
            <div className="flex items-baseline justify-between mb-1">
              <h3 className="text-lg font-semibold text-[var(--text-primary)]">{defA.word}</h3>
              <span className="font-mono text-xs" style={{ color: readableColor(POS_META[defA.pos].color) }}>
                {POS_META[defA.pos].label} · {sigA.signatureCode}
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] mb-4">“{defA.definition}”</p>
            <SignatureGlyph
              pos={defA.pos}
              fundamentalHarmonics={sigA.fundamentalHarmonics}
              exponentialHarmonics={sigA.exponentialHarmonics}
              overallHarmonics={sigA.overallHarmonics}
              signatureCode={sigA.signatureCode}
              size={240}
              compareOverlay={{
                label: defB.word,
                overallHarmonics: sigB.overallHarmonics,
                color: '#10B981',
              }}
            />
          </div>

          <div className="lg:col-span-4 theme-card p-5 flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3">
                Harmonic Cosine Alignment
              </h3>

              <div className="space-y-4 font-mono tabular-nums">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[var(--text-muted)]">Fundamental (k=1) Similarity</span>
                    <span className="text-[var(--text-primary)]">{(fundSim * 100).toFixed(2)}%</span>
                  </div>
                  <div className="h-2 bg-[var(--bg-surface-alt)] rounded-xs overflow-hidden">
                    <div className="h-full bg-[var(--text-muted)]" style={{ width: `${fundSim * 100}%` }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[var(--text-muted)]">Exponential e^(αA) Similarity</span>
                    <span style={{ color: 'var(--tone-amber)' }}>{(expSim * 100).toFixed(2)}%</span>
                  </div>
                  <div className="h-2 bg-[var(--bg-surface-alt)] rounded-[var(--radius-control)] overflow-hidden">
                    <div className="h-full bg-[var(--tone-amber)]" style={{ width: `${expSim * 100}%` }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[var(--text-muted)]">Distinct Overall Signature Similarity</span>
                    <span className="text-[var(--accent-text)]">{(overallSim * 100).toFixed(2)}%</span>
                  </div>
                  <div className="h-2 bg-[var(--bg-surface-alt)] rounded-xs overflow-hidden">
                    <div className="h-full" style={{ width: `${overallSim * 100}%`, backgroundColor: 'var(--accent)' }} />
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-[var(--border-subtle)]">
                <h4 className="text-xs font-semibold text-[var(--text-primary)] mb-2">
                  POS-Relative Exponential Outflow Delta
                </h4>
                <div className="space-y-2 text-xs font-mono tabular-nums">
                  {POS_ORDER.map((pos) => {
                    const vA = sigA.exponentialPosOut[pos];
                    const vB = sigB.exponentialPosOut[pos];
                    return (
                      <div key={pos} className="flex items-center justify-between">
                        <span style={{ color: readableColor(POS_META[pos].color) }}>{POS_META[pos].label}</span>
                        <span className="text-[var(--text-secondary)]">
                          {vA.toFixed(3)} vs {vB.toFixed(3)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-[var(--border-subtle)]">
              <div className="text-xs font-semibold text-[var(--text-primary)] mb-2">
                Shared Reliant Fundamental Signatures
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-mono">
                {sharedReliant.slice(0, 6).map((s) => (
                  <span key={s.word} className="text-[var(--text-secondary)]">
                    <span style={{ color: readableColor(POS_META[s.pos].color) }}>{s.word}</span>
                  </span>
                ))}
                {sharedReliant.length === 0 && (
                  <span className="text-[var(--text-muted)]">No shared reliant primitives in top tier</span>
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 theme-card p-5">
            <div className="flex items-baseline justify-between mb-1">
              <h3 className="text-lg font-semibold text-[var(--text-primary)]">{defB.word}</h3>
              <span className="font-mono text-xs" style={{ color: readableColor(POS_META[defB.pos].color) }}>
                {POS_META[defB.pos].label} · {sigB.signatureCode}
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] mb-4">“{defB.definition}”</p>
            <SignatureGlyph
              pos={defB.pos}
              fundamentalHarmonics={sigB.fundamentalHarmonics}
              exponentialHarmonics={sigB.exponentialHarmonics}
              overallHarmonics={sigB.overallHarmonics}
              signatureCode={sigB.signatureCode}
              size={240}
              compareOverlay={{
                label: defA.word,
                overallHarmonics: sigA.overallHarmonics,
                color: accentHex,
              }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="theme-card p-5">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3">
              Exponential Aspect Pathways: {wordA} → {wordB}
            </h3>
            <div className="space-y-2">
              {pathsAtoB.map((p, idx) => (
                <div key={idx} className="p-2.5 theme-subcard text-xs">
                  <div className="flex justify-between font-mono text-[11px] text-[var(--text-muted)] mb-1">
                    <span>{p.nodes.length - 1} hops</span>
                    <span className="text-[var(--accent-text)] tabular-nums">w={p.totalWeight.toFixed(4)}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[var(--text-primary)]">
                    {p.nodes.map((node, i) => (
                      <React.Fragment key={`${node}-${i}`}>
                        <span>{node}</span>
                        {i < p.aspects.length && (
                          <span className="flex items-center gap-1 text-[10px] font-mono" style={{ color: readableColor(ASPECT_META[p.aspects[i]].color) }}>
                            <ArrowRight className="w-3 h-3" />
                            {ASPECT_META[p.aspects[i]].label.split(' / ')[0]}
                            <ArrowRight className="w-3 h-3" />
                          </span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              ))}
              {pathsAtoB.length === 0 && (
                <p className="text-xs text-[var(--text-muted)]">No directed path within {Math.min(4, maxOrder)} hops.</p>
              )}
            </div>
          </div>

          <div className="theme-card p-5">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3">
              Exponential Aspect Pathways: {wordB} → {wordA}
            </h3>
            <div className="space-y-2">
              {pathsBtoA.map((p, idx) => (
                <div key={idx} className="p-2.5 theme-subcard text-xs">
                  <div className="flex justify-between font-mono text-[11px] text-[var(--text-muted)] mb-1">
                    <span>{p.nodes.length - 1} hops</span>
                    <span className="tabular-nums" style={{ color: 'var(--tone-emerald)' }}>w={p.totalWeight.toFixed(4)}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[var(--text-primary)]">
                    {p.nodes.map((node, i) => (
                      <React.Fragment key={`${node}-${i}`}>
                        <span>{node}</span>
                        {i < p.aspects.length && (
                          <span className="flex items-center gap-1 text-[10px] font-mono" style={{ color: readableColor(ASPECT_META[p.aspects[i]].color) }}>
                            <ArrowRight className="w-3 h-3" />
                            {ASPECT_META[p.aspects[i]].label.split(' / ')[0]}
                            <ArrowRight className="w-3 h-3" />
                          </span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              ))}
              {pathsBtoA.length === 0 && (
                <p className="text-xs text-[var(--text-muted)]">No directed path within {Math.min(4, maxOrder)} hops.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
