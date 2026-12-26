import React, { useState } from 'react';
import { POS_META } from '../data/closedLexicon';
import { useTheme } from '../theme/themeConfig';
import { PartOfSpeech } from '../types/lexicon';

const HARMONIC_AXIS_LABELS = [
  { short: 'Out:N', full: 'Outgoing → Noun' },
  { short: 'Out:V', full: 'Outgoing → Verb' },
  { short: 'Out:Adj', full: 'Outgoing → Adjective' },
  { short: 'Out:Rel', full: 'Outgoing → Relator' },
  { short: 'In:N', full: 'Reliant ← Noun' },
  { short: 'In:V', full: 'Reliant ← Verb' },
  { short: 'In:Adj', full: 'Reliant ← Adjective' },
  { short: 'In:Rel', full: 'Reliant ← Relator' },
  { short: 'Asp:Gen', full: 'Genus & Actant' },
  { short: 'Asp:Ins', full: 'Instrument & Means' },
  { short: 'Asp:Mod', full: 'Modifier & Quality' },
  { short: 'Asp:Cau', full: 'Causal & Structural' },
];

interface SignatureGlyphProps {
  title?: string;
  pos?: PartOfSpeech;
  fundamentalHarmonics: number[];
  exponentialHarmonics: number[];
  overallHarmonics: number[];
  signatureCode: string;
  size?: number;
  compareOverlay?: {
    label: string;
    overallHarmonics: number[];
    color: string;
  };
}

function buildPolarPoints(values: number[], cx: number, cy: number, maxR: number): Array<[number, number]> {
  const count = values.length;
  return values.map((v, i) => {
    const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
    const r = Math.max(0.08, Math.min(1, v)) * maxR;
    return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r];
  });
}

function pointsToClosedSmoothPath(points: Array<[number, number]>): string {
  if (points.length < 3) return '';
  const n = points.length;
  let d = '';
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];

    const cp1x = p1[0] + (p2[0] - p0[0]) / 6;
    const cp1y = p1[1] + (p2[1] - p0[1]) / 6;
    const cp2x = p2[0] - (p3[0] - p1[0]) / 6;
    const cp2y = p2[1] - (p3[1] - p1[1]) / 6;

    if (i === 0) {
      d += `M ${p1[0].toFixed(2)} ${p1[1].toFixed(2)} `;
    }
    d += `C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2[0].toFixed(2)} ${p2[1].toFixed(2)} `;
  }
  return `${d}Z`;
}

export const SignatureGlyph: React.FC<SignatureGlyphProps> = ({
  pos = 'noun',
  fundamentalHarmonics,
  exponentialHarmonics,
  overallHarmonics,
  signatureCode,
  size = 244,
  compareOverlay,
}) => {
  const { skin, readableColor } = useTheme();
  const [hoveredAxis, setHoveredAxis] = useState<number | null>(null);
  const cx = size / 2;
  const cy = size / 2;
  const maxR = size * 0.34;

  const fundPts = buildPolarPoints(fundamentalHarmonics, cx, cy, maxR);
  const expPts = buildPolarPoints(exponentialHarmonics, cx, cy, maxR);
  const overallPts = buildPolarPoints(overallHarmonics, cx, cy, maxR);
  const comparePts = compareOverlay
    ? buildPolarPoints(compareOverlay.overallHarmonics, cx, cy, maxR)
    : null;

  const fundPath = fundPts.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join(' ') + ' Z';
  const expPath = pointsToClosedSmoothPath(expPts);
  const overallPath = pointsToClosedSmoothPath(overallPts);
  const comparePath = comparePts ? pointsToClosedSmoothPath(comparePts) : '';

  const accent = readableColor(POS_META[pos].color);

  return (
    <div className="flex flex-col items-center">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="overflow-visible select-none"
        role="img"
        aria-label={`Relational signature glyph ${signatureCode}`}
      >
        <defs>
          <radialGradient id={`sig-glow-${signatureCode}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={accent} stopOpacity="0.22" />
            <stop offset="100%" stopColor={accent} stopOpacity="0.02" />
          </radialGradient>
        </defs>

        {/* Concentric calibration rings */}
        {[0.33, 0.66, 1].map((scale, idx) => (
          <circle
            key={idx}
            cx={cx}
            cy={cy}
            r={maxR * scale}
            fill="none"
            stroke={skin.canvas.glyphRing}
            strokeWidth={scale === 1 ? 1 : 0.75}
            strokeDasharray={scale < 1 ? '2 3' : undefined}
          />
        ))}

        {/* 12 harmonic axes & interactive vertex targets */}
        {HARMONIC_AXIS_LABELS.map((axis, idx) => {
          const angle = (idx / 12) * Math.PI * 2 - Math.PI / 2;
          const xOuter = cx + Math.cos(angle) * maxR;
          const yOuter = cy + Math.sin(angle) * maxR;
          const xLabel = cx + Math.cos(angle) * (maxR + 18);
          const yLabel = cy + Math.sin(angle) * (maxR + 18);
          const isHovered = hoveredAxis === idx;

          return (
            <g
              key={axis.short}
              onMouseEnter={() => setHoveredAxis(idx)}
              onMouseLeave={() => setHoveredAxis(null)}
              className="cursor-crosshair"
            >
              <line
                x1={cx}
                y1={cy}
                x2={xOuter}
                y2={yOuter}
                stroke={isHovered ? skin.canvas.glyphAxisHover : skin.canvas.glyphRing}
                strokeWidth={isHovered ? 1.25 : 0.75}
              />
              <text
                x={xLabel}
                y={yLabel}
                textAnchor="middle"
                dominantBaseline="central"
                className="font-mono text-[9px]"
                fill={isHovered ? skin.canvas.glyphAxisHover : skin.canvas.glyphAxisMuted}
              >
                {axis.short}
              </text>
              <circle cx={xOuter} cy={yOuter} r={10} fill="transparent" />
            </g>
          );
        })}

        {/* Fundamental Relational Signature (k = 1 polygon) */}
        <path
          d={fundPath}
          fill={skin.canvas.glyphFundFill}
          stroke={skin.canvas.glyphFundStroke}
          strokeWidth={1.25}
          strokeDasharray="3 2"
        />

        {/* Exponential Relational Mapping (e^(alpha A) harmonic curve) */}
        <path
          d={expPath}
          fill="rgba(245, 158, 11, 0.12)"
          stroke="#D97706"
          strokeWidth={1.5}
        />

        {/* Distinct Overall Relational Signature (Fused outer contour) */}
        <path
          d={overallPath}
          fill={`url(#sig-glow-${signatureCode})`}
          stroke={accent}
          strokeWidth={2}
        />

        {/* Optional comparison overlay */}
        {compareOverlay && comparePath && (
          <path
            d={comparePath}
            fill="none"
            stroke={readableColor(compareOverlay.color)}
            strokeWidth={1.75}
            strokeDasharray="4 2"
          />
        )}

        {/* Vertex dots on overall signature */}
        {overallPts.map(([x, y], idx) => (
          <circle
            key={idx}
            cx={x}
            cy={y}
            r={hoveredAxis === idx ? 3.5 : 2}
            fill={hoveredAxis === idx ? skin.textPrimary : accent}
          />
        ))}

        {/* Center fingerprint code */}
        <text
          x={cx}
          y={cy - 4}
          textAnchor="middle"
          className="font-mono text-[10px] font-semibold"
          fill={skin.textPrimary}
        >
          {signatureCode}
        </text>
        <text
          x={cx}
          y={cy + 9}
          textAnchor="middle"
          className="font-mono text-[8px]"
          fill={skin.textMuted}
        >
          OVERALL SIG
        </text>
      </svg>

      {/* Legend & hovered channel readout */}
      <div className="w-full mt-2 pt-2 border-t border-[var(--border-subtle)] flex flex-col gap-1.5 text-[11px]">
        <div className="flex items-center justify-between text-[var(--text-muted)]">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-[2px] border-t border-dashed border-[var(--text-muted)] inline-block" />
            Fundamental (k=1)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-[2px] bg-[var(--tone-amber)] inline-block" />
            Exponential
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-[2px] inline-block" style={{ backgroundColor: accent }} />
            Overall
          </span>
        </div>

        <div className="h-5 flex items-center justify-between font-mono tabular-nums text-[11px] text-[var(--text-secondary)]">
          {hoveredAxis !== null ? (
            <>
              <span className="text-[var(--text-muted)] truncate">{HARMONIC_AXIS_LABELS[hoveredAxis].full}</span>
              <span>
                F:{fundamentalHarmonics[hoveredAxis].toFixed(2)} · E:{exponentialHarmonics[hoveredAxis].toFixed(2)} · Σ:{overallHarmonics[hoveredAxis].toFixed(2)}
              </span>
            </>
          ) : (
            <span className="text-[var(--text-muted)] text-[10px]">
              Hover any radial axis to inspect harmonic weights
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
