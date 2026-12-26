import React, { useEffect, useMemo, useState } from 'react';
import { Activity, MessageSquare, Network, Play, Square, Volume2, X } from 'lucide-react';
import { ASPECT_META } from '../data/closedLexicon';
import { AUDIO_CATEGORY_META } from '../data/audioLexicon';
import {
  isSpectralAudioSupported,
  playSpectralAudioResponse,
  stopSpectralAudioResponse,
} from '../engine/spectralAudioPlayer';
import { useTheme } from '../theme/themeConfig';
import { RelationalMeshModel } from '../types/lexicon';
import { AudioProbeResult, AudioSignalOutput, NexusMeshId } from '../types/system';

const QUICK_AUDIO_NODES = [
  'sound',
  'signal',
  'time',
  'experience',
  'silence',
  'slope',
  'echo',
  'crossing',
  'resonance',
  'linear',
];

const QUICK_PROBES = [
  'How does sound move across time into experience?',
  'Contrast tone and silence through linear zero crossing',
  'How does an echo return after temporal delay?',
];

export type AudioSubViewMode = 'graphic' | 'mesh';

interface AudioOperationBarProps {
  audioModel: RelationalMeshModel;
  selectedAudioWord: string;
  compareAudioWord: string | null;
  probeInput: string;
  onChangeProbeInput: (val: string) => void;
  onCommitProbe: (val: string) => void;
  probeResult: AudioProbeResult;
  subViewMode: AudioSubViewMode;
  onChangeSubViewMode: (mode: AudioSubViewMode) => void;
  onSelectAudioWord: (word: string) => void;
  onSetCompareAudioWord: (word: string | null) => void;
  onInspectCrossMesh: (meshId: NexusMeshId, word: string) => void;
  onOpenChat: () => void;
}

export const AudioOperationBar: React.FC<AudioOperationBarProps> = ({
  audioModel,
  selectedAudioWord,
  compareAudioWord,
  probeInput,
  onChangeProbeInput,
  onCommitProbe,
  probeResult,
  subViewMode,
  onChangeSubViewMode,
  onSelectAudioWord,
  onSetCompareAudioWord,
  onOpenChat,
}) => {
  const { readableColor } = useTheme();
  const { signalOutput } = probeResult;

  return (
    <div className="px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-2.5 shrink-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const q = probeInput.trim() || `How does ${selectedAudioWord} unfold?`;
            onChangeProbeInput(q);
            onCommitProbe(q);
          }}
          className="flex flex-wrap items-center gap-2 flex-1 min-w-0 w-full"
        >
          <span
            className="text-[11px] font-mono shrink-0 flex items-center gap-1"
            style={{ color: readableColor('#2DD4BF') }}
          >
            <Activity className="w-3.5 h-3.5" />
            Audio Linear Probe:
          </span>
          <input
            type="text"
            value={probeInput}
            onChange={(e) => onChangeProbeInput(e.target.value)}
            placeholder="Describe a sound, signal, time interval, or silence contrast..."
            aria-label="Audio Output probe input"
            className="theme-input flex-1 px-3 py-1.5 text-xs"
          />
          {probeInput && (
            <button
              type="button"
              onClick={() => {
                const fallback = 'How does sound move across time into experience?';
                onChangeProbeInput(fallback);
                onCommitProbe(fallback);
              }}
              aria-label="Reset audio probe"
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
            Project Linear Signal
          </button>
        </form>

        <div className="flex items-center gap-1.5 shrink-0">
          <div
            className="flex items-center border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] p-0.5"
            style={{ borderRadius: 'var(--radius-control)' }}
          >
            <button
              type="button"
              onClick={() => onChangeSubViewMode('graphic')}
              className={`px-2.5 py-1 text-xs font-medium flex items-center gap-1 cursor-pointer transition-colors ${
                subViewMode === 'graphic'
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
              style={{ borderRadius: 'var(--radius-control)' }}
            >
              <Activity className="w-3.5 h-3.5" />
              Linear Graphic
            </button>
            <button
              type="button"
              onClick={() => onChangeSubViewMode('mesh')}
              className={`px-2.5 py-1 text-xs font-medium flex items-center gap-1 cursor-pointer transition-colors ${
                subViewMode === 'mesh'
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
              style={{ borderRadius: 'var(--radius-control)' }}
            >
              <Network className="w-3.5 h-3.5" />
              Audio Mesh Graph
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenChat}
            className="theme-btn-secondary px-2.5 py-1.5 text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Reasoning Chat
          </button>
        </div>
      </div>

      {/* Quick Audio Node Selectors & Live Metrics */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[var(--text-muted)] font-mono">Audio Focus:</span>
          {QUICK_AUDIO_NODES.filter((w) => Boolean(audioModel.wordMap[w])).map((w) => {
            const isSel = w === selectedAudioWord;
            const isCmp = w === compareAudioWord;
            return (
              <button
                key={w}
                type="button"
                onClick={(e) => {
                  if (e.shiftKey) {
                    onSetCompareAudioWord(isCmp ? null : w);
                  } else {
                    onSelectAudioWord(w);
                  }
                }}
                title="Click to focus (Shift+Click to overlay comparison)"
                className={`px-2 py-0.5 font-mono border cursor-pointer transition-colors ${
                  isSel
                    ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-text)] font-medium'
                    : isCmp
                    ? 'border-[#F59E0B] text-[#F59E0B] bg-[var(--bg-surface-alt)]'
                    : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
                style={{ borderRadius: 'var(--radius-control)' }}
              >
                {w}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums text-[var(--text-muted)]">
          {signalOutput.vibrationalConnection.isVibrationallyConnected && (
            <>
              <span style={{ color: readableColor('#2DD4BF') }} className="font-semibold">
                Vibrational Coupled ({(signalOutput.vibrationalConnection.vibrationalStrength * 100).toFixed(0)}%)
              </span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <span>
            f0 <strong className="text-[var(--text-primary)]">{signalOutput.spectralResponse.fundamentalHz.toFixed(0)} Hz</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Peak{' '}
            <strong className="text-[var(--text-primary)]">
              {(Math.max(0, ...signalOutput.points.map((p) => Math.abs(p.amplitude))) * 100).toFixed(0)}%
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Segments <strong className="text-[var(--text-primary)]">{signalOutput.segments.length}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Mean Slope <strong className="text-[var(--text-primary)]">{signalOutput.metrics.meanSlopeMagnitude.toFixed(2)}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Exp Retention <strong style={{ color: readableColor('#FB7185') }}>{(signalOutput.metrics.experientialRetention * 100).toFixed(0)}%</strong>
          </span>
        </div>
      </div>

      {/* Prompt Presets */}
      <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]">
        <span className="font-mono">Presets:</span>
        {QUICK_PROBES.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => {
              onChangeProbeInput(q);
              onCommitProbe(q);
            }}
            className="hover:underline text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            “{q}”
          </button>
        ))}
      </div>
    </div>
  );
};

interface AudioLinearGraphicPanelProps {
  audioModel: RelationalMeshModel;
  probeResult: AudioProbeResult;
  compareSignalOutput?: AudioSignalOutput | null;
  selectedAudioWord: string;
  onSelectAudioWord: (word: string) => void;
  onInspectCrossMesh: (meshId: NexusMeshId, word: string) => void;
}

export const AudioLinearGraphicPanel: React.FC<AudioLinearGraphicPanelProps> = ({
  audioModel,
  probeResult,
  compareSignalOutput,
  selectedAudioWord,
  onSelectAudioWord,
  onInspectCrossMesh,
}) => {
  const { readableColor, skin } = useTheme();
  const { signalOutput } = probeResult;
  const [hoveredSegmentIdx, setHoveredSegmentIdx] = useState<number | null>(null);
  const [showExperienceEnvelope, setShowExperienceEnvelope] = useState<boolean>(true);
  const [showZeroCrossings, setShowZeroCrossings] = useState<boolean>(true);
  const [isPlayingSpectral, setIsPlayingSpectral] = useState<boolean>(false);
  const [playheadT, setPlayheadT] = useState<number | null>(null);

  const audioSupported = isSpectralAudioSupported();

  useEffect(() => {
    stopSpectralAudioResponse();
    setIsPlayingSpectral(false);
    setPlayheadT(null);
  }, [signalOutput]);

  useEffect(() => {
    return () => {
      stopSpectralAudioResponse();
    };
  }, []);

  const handleTogglePlayback = () => {
    if (isPlayingSpectral) {
      stopSpectralAudioResponse();
      setIsPlayingSpectral(false);
      setPlayheadT(null);
      return;
    }
    setIsPlayingSpectral(true);
    setPlayheadT(0);
    void playSpectralAudioResponse(signalOutput, {
      onProgress: (t) => setPlayheadT(t),
      onEnded: () => {
        setIsPlayingSpectral(false);
        setPlayheadT(null);
      },
    });
  };

  const svgWidth = 880;
  const svgHeight = 320;
  const padLeft = 58;
  const padRight = 32;
  const padTop = 30;
  const padBottom = 48;
  const plotW = svgWidth - padLeft - padRight;
  const plotH = svgHeight - padTop - padBottom;

  const toX = (t: number) => padLeft + Math.max(0, Math.min(1, t)) * plotW;
  const toY = (amp: number) => padTop + ((1 - Math.max(-1, Math.min(1, amp))) / 2) * plotH;
  const toExpY = (exp: number) => padTop + plotH - Math.max(0, Math.min(1, exp)) * (plotH * 0.48);

  const primaryPolyline = useMemo(
    () => signalOutput.points.map((pt) => `${toX(pt.t).toFixed(1)},${toY(pt.amplitude).toFixed(1)}`).join(' '),
    [signalOutput.points]
  );

  const experiencePolyline = useMemo(
    () => signalOutput.points.map((pt) => `${toX(pt.t).toFixed(1)},${toExpY(pt.experience).toFixed(1)}`).join(' '),
    [signalOutput.points]
  );

  const comparePolyline = useMemo(() => {
    if (!compareSignalOutput) return '';
    return compareSignalOutput.points
      .map((pt) => `${toX(pt.t).toFixed(1)},${toY(pt.amplitude).toFixed(1)}`)
      .join(' ');
  }, [compareSignalOutput]);

  const activeSegment =
    hoveredSegmentIdx !== null
      ? signalOutput.segments[hoveredSegmentIdx] ?? signalOutput.segments[0]
      : signalOutput.segments[0];

  const dominantAspect = signalOutput.points[0]?.aspect ?? 'causal';

  const isLight = skin.polarity === 'light';
  const gridStroke = isLight ? 'rgba(15, 23, 42, 0.10)' : 'rgba(148, 163, 184, 0.14)';
  const zeroStroke = isLight ? 'rgba(15, 23, 42, 0.28)' : 'rgba(148, 163, 184, 0.36)';

  return (
    <div className="flex-1 overflow-y-auto bg-[var(--bg-canvas)] p-5 space-y-5">
      {/* Header Banner */}
      <div className="theme-card p-4 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-baseline gap-2">
              <h2 className="text-sm font-semibold text-[var(--text-primary)] tracking-tight">
                AI Piecewise-Linear Waveform Projection — Sound × Signal × Time × Experience
              </h2>
              <span className="font-mono text-[11px] text-[var(--text-muted)]">
                Zero Audio Synthesis · Pure Linear Understanding Geometry
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
              {signalOutput.aiUnderstandingStatement}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px]">
            <label className="flex items-center gap-1.5 cursor-pointer text-[var(--text-secondary)]">
              <input
                type="checkbox"
                checked={showExperienceEnvelope}
                onChange={(e) => setShowExperienceEnvelope(e.target.checked)}
                className="accent-[var(--accent)]"
              />
              <span>Experience Envelope E(t)</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer text-[var(--text-secondary)]">
              <input
                type="checkbox"
                checked={showZeroCrossings}
                onChange={(e) => setShowZeroCrossings(e.target.checked)}
                className="accent-[var(--accent)]"
              />
              <span>Zero Crossings</span>
            </label>
            <button
              type="button"
              disabled={!audioSupported}
              onClick={handleTogglePlayback}
              className="theme-btn-primary px-3 py-1.5 text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isPlayingSpectral ? (
                <>
                  <Square className="w-3.5 h-3.5" />
                  Stop Spectral Audio
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5" />
                  Hear Spectral Audio ({signalOutput.spectralResponse.fundamentalHz.toFixed(0)} Hz)
                </>
              )}
            </button>
          </div>
        </div>

        {signalOutput.vibrationalConnection.isVibrationallyConnected && (
          <div
            className="pt-2 border-t border-[var(--border-subtle)] flex flex-wrap items-baseline justify-between gap-2 text-[11px]"
          >
            <span className="font-mono font-semibold" style={{ color: readableColor('#2DD4BF') }}>
              Vibrational Comprehension Connected · Mode: {signalOutput.vibrationalConnection.dominantOscillationMode}
            </span>
            <span className="font-mono text-[var(--text-muted)]">
              Matched: {signalOutput.vibrationalConnection.matchedVibrationalTerms.slice(0, 6).join(', ')}
            </span>
          </div>
        )}
      </div>

      {/* Main Piecewise-Linear Vector Canvas */}
      <div className="theme-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-4 font-mono">
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-4 h-0.5 bg-[#2DD4BF]" />
              <span className="text-[var(--text-primary)]">
                Primary Signal y(t) ({signalOutput.focusedAudioWord})
              </span>
            </span>
            {showExperienceEnvelope && (
              <span className="flex items-center gap-1.5">
                <span className="inline-block w-4 h-0.5 border-t-2 border-dashed border-[#FB7185]" />
                <span style={{ color: readableColor('#FB7185') }}>
                  Experiential Integration E(t)
                </span>
              </span>
            )}
            {compareSignalOutput && (
              <span className="flex items-center gap-1.5">
                <span className="inline-block w-4 h-0.5 bg-[#F59E0B]" />
                <span style={{ color: readableColor('#F59E0B') }}>
                  Overlay ({compareSignalOutput.focusedAudioWord})
                </span>
              </span>
            )}
          </div>

          {activeSegment && (
            <div className="font-mono tabular-nums text-[var(--text-muted)]">
              Segment {activeSegment.index + 1}: [{signalOutput.points[activeSegment.index]?.audioNode ?? activeSegment.audioNode} → {activeSegment.audioNode}] · dy/dt ={' '}
              <strong className="text-[var(--text-primary)]">
                {activeSegment.slope >= 0 ? '+' : ''}
                {activeSegment.slope.toFixed(2)}
              </strong>{' '}
              ({activeSegment.direction})
            </div>
          )}
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="w-full h-auto min-w-[620px] select-none bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)]"
            style={{ borderRadius: 'var(--radius-control)' }}
            role="img"
            aria-label="Piecewise-linear vector graph representing sound amplitude and experiential integration over normalized time"
          >
            {/* Horizontal grid lines (+1, +0.5, 0, -0.5, -1) */}
            {[1, 0.5, 0, -0.5, -1].map((amp) => {
              const y = toY(amp);
              const isZero = amp === 0;
              return (
                <g key={amp}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={svgWidth - padRight}
                    y2={y}
                    stroke={isZero ? zeroStroke : gridStroke}
                    strokeWidth={isZero ? 1.5 : 1}
                    strokeDasharray={isZero ? undefined : '3 3'}
                  />
                  <text
                    x={padLeft - 8}
                    y={y + 4}
                    textAnchor="end"
                    fontSize={10}
                    fontFamily="IBM Plex Mono, monospace"
                    fill="var(--text-muted)"
                  >
                    {amp > 0 ? `+${amp.toFixed(1)}` : amp.toFixed(1)}
                  </text>
                </g>
              );
            })}

            {/* Vertical time ticks t ∈ [0, 1] */}
            {[0, 0.25, 0.5, 0.75, 1].map((t) => {
              const x = toX(t);
              return (
                <g key={t}>
                  <line
                    x1={x}
                    y1={padTop}
                    x2={x}
                    y2={svgHeight - padBottom}
                    stroke={gridStroke}
                    strokeWidth={1}
                  />
                  <text
                    x={x}
                    y={svgHeight - padBottom + 16}
                    textAnchor="middle"
                    fontSize={10}
                    fontFamily="IBM Plex Mono, monospace"
                    fill="var(--text-muted)"
                  >
                    t={t.toFixed(2)}
                  </text>
                </g>
              );
            })}

            {/* Axis Labels */}
            <text
              x={16}
              y={padTop + plotH / 2}
              transform={`rotate(-90, 16, ${padTop + plotH / 2})`}
              textAnchor="middle"
              fontSize={10}
              fontFamily="IBM Plex Mono, monospace"
              fill="var(--text-muted)"
            >
              Linear Amplitude y(t)
            </text>
            <text
              x={padLeft + plotW / 2}
              y={svgHeight - 10}
              textAnchor="middle"
              fontSize={10}
              fontFamily="IBM Plex Mono, monospace"
              fill="var(--text-muted)"
            >
              Normalized Experiential Time Continuum (t ∈ [0.00 → 1.00])
            </text>

            {/* Compare Overlay Polyline */}
            {compareSignalOutput && (
              <polyline
                fill="none"
                stroke="#F59E0B"
                strokeWidth={2}
                strokeOpacity={0.75}
                points={comparePolyline}
              />
            )}

            {/* Leaky Experiential Integration Envelope */}
            {showExperienceEnvelope && (
              <polyline
                fill="none"
                stroke="#FB7185"
                strokeWidth={2}
                strokeDasharray="5 4"
                points={experiencePolyline}
              />
            )}

            {/* Primary Linear Segments (interactive hover) */}
            {signalOutput.segments.map((seg, idx) => {
              const p1 = signalOutput.points[idx];
              const p2 = signalOutput.points[idx + 1];
              if (!p1 || !p2) return null;
              const isHov = hoveredSegmentIdx === idx;
              const zeroY = toY(0);
              return (
                <g key={seg.index}>
                  {/* Subtle polygon area to baseline for visual clarity */}
                  <polygon
                    points={`${toX(p1.t)},${zeroY} ${toX(p1.t)},${toY(p1.amplitude)} ${toX(p2.t)},${toY(
                      p2.amplitude
                    )} ${toX(p2.t)},${zeroY}`}
                    fill={(seg.yStart + seg.yEnd) / 2 < 0 ? 'rgba(251, 113, 133, 0.09)' : 'rgba(45, 212, 191, 0.10)'}
                  />
                  {/* Segment hit line */}
                  <line
                    x1={toX(p1.t)}
                    y1={toY(p1.amplitude)}
                    x2={toX(p2.t)}
                    y2={toY(p2.amplitude)}
                    stroke="transparent"
                    strokeWidth={14}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredSegmentIdx(idx)}
                    onMouseLeave={() => setHoveredSegmentIdx(null)}
                    onClick={() => {
                      if (audioModel.wordMap[seg.audioNode]) onSelectAudioWord(seg.audioNode);
                    }}
                  />
                  {isHov && (
                    <line
                      x1={toX(p1.t)}
                      y1={toY(p1.amplitude)}
                      x2={toX(p2.t)}
                      y2={toY(p2.amplitude)}
                      stroke="#FFFFFF"
                      strokeWidth={4.5}
                      strokeOpacity={0.35}
                    />
                  )}
                </g>
              );
            })}

            {/* Continuous Piecewise-Linear Polyline */}
            <polyline
              fill="none"
              stroke="#2DD4BF"
              strokeWidth={2.5}
              strokeLinejoin="miter"
              points={primaryPolyline}
            />

            {/* Zero-Crossing Polarity Markers */}
            {showZeroCrossings &&
              signalOutput.segments.map((seg, idx) => {
                const p1 = signalOutput.points[idx];
                const p2 = signalOutput.points[idx + 1];
                if (!p1 || !p2) return null;
                if (
                  (p1.amplitude > 0 && p2.amplitude < 0) ||
                  (p1.amplitude < 0 && p2.amplitude > 0)
                ) {
                  const frac =
                    Math.abs(p1.amplitude) /
                    Math.max(1e-6, Math.abs(p1.amplitude) + Math.abs(p2.amplitude));
                  const tCross = p1.t + frac * (p2.t - p1.t);
                  const cx = toX(tCross);
                  const cy = toY(0);
                  return (
                    <g key={`zc-${idx}`}>
                      <line
                        x1={cx}
                        y1={cy - 9}
                        x2={cx}
                        y2={cy + 9}
                        stroke="#F59E0B"
                        strokeWidth={1.5}
                      />
                      <circle cx={cx} cy={cy} r={3.5} fill="#F59E0B" />
                    </g>
                  );
                }
                return null;
              })}

            {/* Linear Time Vertices */}
            {signalOutput.points.map((pt, idx) => {
              const cx = toX(pt.t);
              const cy = toY(pt.amplitude);
              const isSelected = pt.audioNode === selectedAudioWord;
              const aspColor = ASPECT_META[pt.aspect]?.color ?? '#38BDF8';
              const labelOffsetY = pt.amplitude >= 0 ? -12 : 16;
              return (
                <g
                  key={`${pt.index}-${pt.audioNode}`}
                  className="cursor-pointer"
                  onClick={() => {
                    if (audioModel.wordMap[pt.audioNode]) onSelectAudioWord(pt.audioNode);
                  }}
                >
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isSelected ? 6 : 4.5}
                    fill={isSelected ? '#FFFFFF' : aspColor}
                    stroke="#0F172A"
                    strokeWidth={1.5}
                  />
                  <text
                    x={cx}
                    y={Math.max(14, Math.min(svgHeight - padBottom - 4, cy + labelOffsetY))}
                    textAnchor={idx === 0 ? 'start' : idx === signalOutput.points.length - 1 ? 'end' : 'middle'}
                    fontSize={10}
                    fontWeight={isSelected ? 700 : 500}
                    fontFamily="IBM Plex Mono, monospace"
                    fill={isSelected ? 'var(--text-primary)' : 'var(--text-secondary)'}
                  >
                    {pt.audioNode}
                  </text>
                </g>
              );
            })}

            {/* Synchronized Spectral Audio Playhead */}
            {playheadT !== null && (() => {
              const px = toX(playheadT);
              let interpAmp = 0;
              const pts = signalOutput.points;
              if (pts.length >= 2) {
                for (let i = 0; i < pts.length - 1; i++) {
                  if (playheadT >= pts[i].t && playheadT <= pts[i + 1].t) {
                    const span = Math.max(1e-6, pts[i + 1].t - pts[i].t);
                    const alpha = (playheadT - pts[i].t) / span;
                    interpAmp = pts[i].amplitude + alpha * (pts[i + 1].amplitude - pts[i].amplitude);
                    break;
                  }
                }
              }
              const py = toY(interpAmp);
              return (
                <g pointerEvents="none">
                  <line
                    x1={px}
                    y1={padTop}
                    x2={px}
                    y2={svgHeight - padBottom}
                    stroke="#38BDF8"
                    strokeWidth={1.75}
                    strokeDasharray="4 2"
                  />
                  <circle cx={px} cy={py} r={5} fill="#38BDF8" stroke="#0F172A" strokeWidth={1.5} />
                </g>
              );
            })()}
          </svg>
        </div>
      </div>

      {/* Representational Spectral Audio Output (16 Fourier Harmonics from Linear Signal) */}
      <div className="theme-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Representational Spectral Audio — Linear Curve Fourier Projection (16 Partials)
            </h3>
            <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
              {signalOutput.spectralResponse.spectralSummary}
            </p>
          </div>
          <button
            type="button"
            disabled={!audioSupported}
            onClick={handleTogglePlayback}
            className="theme-btn-secondary px-2.5 py-1 text-[11px] font-mono flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-50"
          >
            {isPlayingSpectral ? (
              <>
                <Square className="w-3 h-3" />
                Stop ({playheadT !== null ? `${(playheadT * 100).toFixed(0)}%` : '0%'})
              </>
            ) : (
              <>
                <Volume2 className="w-3 h-3" />
                Play Spectral Response
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px]">
          <div className="p-2 bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)]" style={{ borderRadius: 'var(--radius-control)' }}>
            <div className="text-[10px] text-[var(--text-muted)]">Fundamental f0</div>
            <div className="font-mono tabular-nums font-semibold text-[var(--text-primary)]">
              {signalOutput.spectralResponse.fundamentalHz.toFixed(1)} Hz
            </div>
          </div>
          <div className="p-2 bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)]" style={{ borderRadius: 'var(--radius-control)' }}>
            <div className="text-[10px] text-[var(--text-muted)]">Spectral Centroid</div>
            <div className="font-mono tabular-nums font-semibold text-[var(--text-primary)]">
              {signalOutput.spectralResponse.spectralCentroidHz.toFixed(0)} Hz
            </div>
          </div>
          <div className="p-2 bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)]" style={{ borderRadius: 'var(--radius-control)' }}>
            <div className="text-[10px] text-[var(--text-muted)]">Harmonic Richness</div>
            <div className="font-mono tabular-nums font-semibold" style={{ color: readableColor('#2DD4BF') }}>
              {(signalOutput.spectralResponse.harmonicRichness * 100).toFixed(0)}%
            </div>
          </div>
          <div className="p-2 bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)]" style={{ borderRadius: 'var(--radius-control)' }}>
            <div className="text-[10px] text-[var(--text-muted)]">Inharmonicity Spread</div>
            <div className="font-mono tabular-nums font-semibold text-[var(--text-primary)]">
              {(signalOutput.spectralResponse.inharmonicitySpread * 100).toFixed(0)}%
            </div>
          </div>
          <div className="p-2 bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)]" style={{ borderRadius: 'var(--radius-control)' }}>
            <div className="text-[10px] text-[var(--text-muted)]">Response Duration</div>
            <div className="font-mono tabular-nums font-semibold text-[var(--text-primary)]">
              {signalOutput.spectralResponse.durationSeconds.toFixed(2)}s
            </div>
          </div>
        </div>

        <div
          className="p-3 bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)]"
          style={{ borderRadius: 'var(--radius-control)' }}
        >
          <div className="grid grid-cols-16 gap-1.5 items-end h-24">
            {signalOutput.spectralResponse.bins.map((bin) => {
              const barPct = Math.max(6, Math.round(bin.magnitude * 100));
              return (
                <div
                  key={bin.harmonic}
                  className="flex flex-col items-center justify-end h-full gap-1"
                  title={`Partial ${bin.harmonic} (${bin.frequencyHz.toFixed(0)} Hz): mag ${(
                    bin.magnitude * 100
                  ).toFixed(0)}%, a_n=${bin.cosineCoeff.toFixed(3)}, b_n=${bin.sineCoeff.toFixed(3)}`}
                >
                  <div className="w-full flex items-end justify-center flex-1">
                    <div
                      className="w-full transition-all"
                      style={{
                        height: `${barPct}%`,
                        backgroundColor:
                          bin.harmonic === 1
                            ? '#2DD4BF'
                            : bin.magnitude >= 0.5
                            ? '#38BDF8'
                            : '#94A3B8',
                        opacity: isPlayingSpectral ? 0.95 : 0.8,
                        borderRadius: '2px 2px 0 0',
                      }}
                    />
                  </div>
                  <span className="font-mono tabular-nums text-[9px] text-[var(--text-muted)]">
                    {bin.harmonic}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[10px] font-mono text-[var(--text-muted)]">
            <span>Fourier Harmonic Index (1..16)</span>
            <span>
              {signalOutput.spectralResponse.bins[0]?.frequencyHz.toFixed(0)} Hz →{' '}
              {signalOutput.spectralResponse.bins[
                signalOutput.spectralResponse.bins.length - 1
              ]?.frequencyHz.toFixed(0)}{' '}
              Hz
            </span>
          </div>
        </div>
      </div>

      {/* Sound / Signal Relative to Time & Experience + Segment Slope Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 theme-card p-4 space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            AI Relational Stance: Sound, Time &amp; Experience
          </h3>
          <p className="text-xs text-[var(--text-primary)] leading-relaxed">
            {signalOutput.timeExperienceNarrative}
          </p>

          <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)] text-[11px]">
            <div className="flex items-center justify-between">
              <span className="text-[var(--text-muted)]">Dominant Sound/Signal Aspect</span>
              <span
                className="font-mono font-semibold"
                style={{ color: readableColor(ASPECT_META[dominantAspect].color) }}
              >
                {ASPECT_META[dominantAspect].label}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--text-muted)]">Piecewise-Linear Clarity</span>
              <span className="font-mono tabular-nums font-semibold text-[var(--text-primary)]">
                {(signalOutput.metrics.linearClarityIndex * 100).toFixed(1)}%
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--text-muted)]">Zero-Crossing Polarity Flips</span>
              <span className="font-mono tabular-nums font-semibold text-[var(--text-primary)]">
                {signalOutput.metrics.polarityCrossings}
              </span>
            </div>
          </div>

          <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1.5">
            <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
              Grounded Audio Nodes
            </div>
            <div className="flex flex-wrap gap-1.5">
              {signalOutput.highlightedAudioWords.map((w) => {
                const cat = audioModel.wordMap[w] ? AUDIO_CATEGORY_META.sound_ontology.color : '#2DD4BF';
                return (
                  <button
                    key={w}
                    type="button"
                    onClick={() => onSelectAudioWord(w)}
                    className={`px-2 py-0.5 text-[11px] font-mono border cursor-pointer ${
                      w === selectedAudioWord
                        ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-text)] font-medium'
                        : 'bg-[var(--bg-surface-alt)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                    style={{
                      borderRadius: 'var(--radius-control)',
                      borderColor: w === selectedAudioWord ? undefined : cat + '44',
                    }}
                  >
                    {w}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => onInspectCrossMesh('damp', 'continuance')}
                className="px-2 py-0.5 text-[11px] font-mono text-[var(--accent-text)] hover:underline cursor-pointer"
              >
                Trace DAMP Rank 5 →
              </button>
            </div>
          </div>
        </div>

        {/* Linear Segment Table */}
        <div className="lg:col-span-7 theme-card p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Linear Segment Slope Table (dy/dt)
            </h3>
            <span className="font-mono text-[10px] text-[var(--text-muted)]">
              Click a row to inspect vertex
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-[11px] border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)] font-mono text-left">
                  <th className="py-1.5 pr-2">#</th>
                  <th className="py-1.5 pr-2">Transition</th>
                  <th className="py-1.5 pr-2">Time Span</th>
                  <th className="py-1.5 pr-2 text-right">dy/dt Slope</th>
                  <th className="py-1.5 pr-2">Posture</th>
                  <th className="py-1.5">Experience Note</th>
                </tr>
              </thead>
              <tbody>
                {signalOutput.segments.map((seg) => {
                  const prevAudioWord =
                    signalOutput.points[seg.index]?.audioNode ?? seg.audioNode;
                  const polarityLabel = (seg.yStart + seg.yEnd) / 2 < 0 ? 'negative' : 'positive';
                  return (
                    <tr
                      key={seg.index}
                      onMouseEnter={() => setHoveredSegmentIdx(seg.index)}
                      onMouseLeave={() => setHoveredSegmentIdx(null)}
                      onClick={() => {
                        if (audioModel.wordMap[seg.audioNode]) onSelectAudioWord(seg.audioNode);
                      }}
                      className={`border-b border-[var(--border-subtle)] cursor-pointer transition-colors ${
                        hoveredSegmentIdx === seg.index
                          ? 'bg-[var(--bg-elevated)]'
                          : 'hover:bg-[var(--bg-surface-alt)]'
                      }`}
                    >
                      <td className="py-1.5 pr-2 font-mono tabular-nums text-[var(--text-muted)]">
                        {seg.index + 1}
                      </td>
                      <td className="py-1.5 pr-2 font-mono font-medium text-[var(--text-primary)] whitespace-nowrap">
                        {prevAudioWord} → {seg.audioNode}
                      </td>
                      <td className="py-1.5 pr-2 font-mono tabular-nums text-[var(--text-muted)] whitespace-nowrap">
                        {seg.tStart.toFixed(2)}–{seg.tEnd.toFixed(2)}
                      </td>
                      <td
                        className="py-1.5 pr-2 font-mono tabular-nums text-right font-semibold whitespace-nowrap"
                        style={{
                          color:
                            seg.slope > 0.08
                              ? readableColor('#2DD4BF')
                              : seg.slope < -0.08
                              ? readableColor('#FB7185')
                              : 'var(--text-secondary)',
                        }}
                      >
                        {seg.slope >= 0 ? '+' : ''}
                        {seg.slope.toFixed(2)}
                      </td>
                      <td className="py-1.5 pr-2 font-mono text-[var(--text-secondary)]">
                        {seg.direction} ({polarityLabel})
                      </td>
                      <td className="py-1.5 text-[var(--text-secondary)]">{seg.linearPrinciple}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
