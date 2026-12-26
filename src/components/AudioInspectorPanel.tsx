import React, { useEffect, useState } from 'react';
import { ArrowRight, Square, Volume2 } from 'lucide-react';
import { ASPECT_META } from '../data/closedLexicon';
import { AUDIO_CATEGORY_META } from '../data/audioLexicon';
import {
  isSpectralAudioSupported,
  playSpectralAudioResponse,
  stopSpectralAudioResponse,
} from '../engine/spectralAudioPlayer';
import { useTheme } from '../theme/themeConfig';
import { RelationalMeshModel } from '../types/lexicon';
import { AudioProbeResult, AudioWordMeta, NexusMeshId } from '../types/system';

interface AudioInspectorPanelProps {
  model: RelationalMeshModel;
  selectedWord: string;
  compareWord: string | null;
  audioMeta: AudioWordMeta;
  probeResult: AudioProbeResult;
  onSelectWord: (word: string) => void;
  onSetCompareWord: (word: string | null) => void;
  onInspectCrossMesh?: (meshId: NexusMeshId, word: string) => void;
}

const QUICK_COMPARE_CANDIDATES = [
  'silence',
  'signal',
  'time',
  'experience',
  'slope',
  'echo',
  'crossing',
  'resonance',
];

export const AudioInspectorPanel: React.FC<AudioInspectorPanelProps> = ({
  model,
  selectedWord,
  compareWord,
  audioMeta,
  probeResult,
  onSelectWord,
  onSetCompareWord,
  onInspectCrossMesh,
}) => {
  const { readableColor } = useTheme();
  const catMeta = AUDIO_CATEGORY_META[audioMeta.category];
  const aspMeta = ASPECT_META[audioMeta.aspectFocus];
  const { signalOutput } = probeResult;
  const [isPlaying, setIsPlaying] = useState(false);

  const audioSupported = isSpectralAudioSupported();

  useEffect(() => {
    stopSpectralAudioResponse();
    setIsPlaying(false);
  }, [signalOutput]);

  useEffect(() => {
    return () => {
      stopSpectralAudioResponse();
    };
  }, []);

  const handleTogglePlay = () => {
    if (isPlaying) {
      stopSpectralAudioResponse();
      setIsPlaying(false);
      return;
    }
    setIsPlaying(true);
    void playSpectralAudioResponse(signalOutput, {
      onEnded: () => setIsPlaying(false),
    });
  };

  const compareChoices = QUICK_COMPARE_CANDIDATES.filter(
    (w) => w !== selectedWord && Boolean(model.wordMap[w])
  );

  return (
    <div className="space-y-4 text-xs">
      {/* Node Identity & Posture */}
      <div className="theme-card p-3.5 space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="text-sm font-semibold text-[var(--text-primary)]">{selectedWord}</span>
            <span
              className="font-mono text-[11px]"
              style={{ color: readableColor(catMeta?.color ?? '#2DD4BF') }}
            >
              {catMeta?.label ?? audioMeta.category}
            </span>
          </div>
          <span className="font-mono text-[11px] text-[var(--text-muted)]">
            Rank 6 Output
          </span>
        </div>

        <p className="text-[11px] font-medium text-[var(--text-secondary)]">{audioMeta.role}</p>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[var(--text-muted)]">
          <span>
            Aspect:{' '}
            <strong style={{ color: readableColor(aspMeta?.color ?? '#38BDF8') }}>
              {aspMeta?.label.split(' / ')[0] ?? audioMeta.aspectFocus}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Linear Mode: <strong className="text-[var(--text-primary)]">{audioMeta.linearBehavior.replace('_', ' ')}</strong>
          </span>
        </div>
      </div>

      {/* Sound, Signal, Time & Experience Principles */}
      <div className="theme-card p-3.5 space-y-2.5">
        <div className="text-[11px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider">
          Sound &amp; Signal Relative to Time &amp; Experience
        </div>

        <div className="space-y-1">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
            Temporal Principle (t ∈ [0, 1])
          </div>
          <p className="text-[11px] text-[var(--text-primary)] leading-relaxed">
            {audioMeta.timePrinciple}
          </p>
        </div>

        <div className="space-y-1 pt-1 border-t border-[var(--border-subtle)]">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
            Experiential Principle (Field &amp; Memory)
          </div>
          <p className="text-[11px] text-[var(--text-primary)] leading-relaxed">
            {audioMeta.experiencePrinciple}
          </p>
        </div>
      </div>

      {/* Active Linear Signal Readout */}
      <div className="theme-card p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider">
            Linear Signal Projection
          </span>
          <span className="font-mono text-[10px] text-[var(--text-muted)]">
            Pure SVG Geometry
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="p-2 bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)]" style={{ borderRadius: 'var(--radius-control)' }}>
            <div className="text-[10px] text-[var(--text-muted)]">Peak Amplitude</div>
            <div className="font-mono tabular-nums text-xs font-semibold text-[var(--text-primary)]">
              {(Math.max(0, ...signalOutput.points.map((p) => Math.abs(p.amplitude))) * 100).toFixed(1)}%
            </div>
          </div>
          <div className="p-2 bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)]" style={{ borderRadius: 'var(--radius-control)' }}>
            <div className="text-[10px] text-[var(--text-muted)]">Mean |dy/dt| Slope</div>
            <div className="font-mono tabular-nums text-xs font-semibold text-[var(--text-primary)]">
              {signalOutput.metrics.meanSlopeMagnitude.toFixed(2)}
            </div>
          </div>
          <div className="p-2 bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)]" style={{ borderRadius: 'var(--radius-control)' }}>
            <div className="text-[10px] text-[var(--text-muted)]">Experience Retention</div>
            <div className="font-mono tabular-nums text-xs font-semibold" style={{ color: readableColor('#FB7185') }}>
              {(signalOutput.metrics.experientialRetention * 100).toFixed(1)}%
            </div>
          </div>
          <div className="p-2 bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)]" style={{ borderRadius: 'var(--radius-control)' }}>
            <div className="text-[10px] text-[var(--text-muted)]">Zero Crossings</div>
            <div className="font-mono tabular-nums text-xs font-semibold text-[var(--text-primary)]">
              {signalOutput.metrics.polarityCrossings}
            </div>
          </div>
        </div>

        <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
          {signalOutput.aiUnderstandingStatement}
        </p>

        {/* Representational Spectral Audio Output */}
        <div className="pt-2.5 border-t border-[var(--border-subtle)] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
              Representational Spectral Audio
            </span>
            <span
              className="font-mono text-[10px]"
              style={{
                color: signalOutput.vibrationalConnection.isVibrationallyConnected
                  ? readableColor('#2DD4BF')
                  : 'var(--text-muted)',
              }}
            >
              {signalOutput.vibrationalConnection.isVibrationallyConnected
                ? 'Vibrationally Connected'
                : 'Linear Projection'}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1.5 font-mono tabular-nums text-[10px]">
            <div className="p-1.5 bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)]" style={{ borderRadius: 'var(--radius-control)' }}>
              <div className="text-[var(--text-muted)]">f0</div>
              <div className="font-semibold text-[var(--text-primary)]">
                {signalOutput.spectralResponse.fundamentalHz.toFixed(0)} Hz
              </div>
            </div>
            <div className="p-1.5 bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)]" style={{ borderRadius: 'var(--radius-control)' }}>
              <div className="text-[var(--text-muted)]">Centroid</div>
              <div className="font-semibold text-[var(--text-primary)]">
                {signalOutput.spectralResponse.spectralCentroidHz.toFixed(0)} Hz
              </div>
            </div>
            <div className="p-1.5 bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)]" style={{ borderRadius: 'var(--radius-control)' }}>
              <div className="text-[var(--text-muted)]">Richness</div>
              <div className="font-semibold text-[var(--text-primary)]">
                {(signalOutput.spectralResponse.harmonicRichness * 100).toFixed(0)}%
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={!audioSupported}
            onClick={handleTogglePlay}
            className="theme-btn-primary w-full px-3 py-1.5 text-[11px] font-medium flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {isPlaying ? (
              <>
                <Square className="w-3 h-3" />
                Stop Spectral Audio
              </>
            ) : (
              <>
                <Volume2 className="w-3.5 h-3.5" />
                Hear Spectral Audio Output
              </>
            )}
          </button>
        </div>
      </div>

      {/* Linear Signal Overlay Comparison */}
      <div className="theme-card p-3.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider">
            Overlay Linear Waveform
          </span>
          {compareWord && (
            <button
              type="button"
              onClick={() => onSetCompareWord(null)}
              className="text-[11px] font-mono text-[var(--accent-text)] hover:underline cursor-pointer"
            >
              Clear ({compareWord})
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {compareChoices.map((w) => {
            const active = compareWord === w;
            return (
              <button
                key={w}
                type="button"
                onClick={() => onSetCompareWord(active ? null : w)}
                className={`px-2 py-1 text-[11px] font-mono border cursor-pointer transition-colors ${
                  active
                    ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-text)] font-medium'
                    : 'bg-[var(--bg-surface-alt)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
                style={{ borderRadius: 'var(--radius-control)' }}
              >
                {w}
              </button>
            );
          })}
        </div>
      </div>

      {/* Cross-Mesh Links */}
      {audioMeta.linksToMeshes.length > 0 && onInspectCrossMesh && (
        <div className="theme-card p-3.5 space-y-2">
          <div className="text-[11px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider">
            Coupled Upstream Meshes
          </div>
          <div className="flex flex-wrap gap-1.5">
            {audioMeta.linksToMeshes
              .filter((m) => m !== 'audio')
              .map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onInspectCrossMesh(m, selectedWord)}
                  className="px-2 py-1 text-[11px] font-mono border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] flex items-center gap-1 cursor-pointer"
                  style={{ borderRadius: 'var(--radius-control)' }}
                >
                  <span>{m}</span>
                  <ArrowRight className="w-3 h-3 opacity-70" />
                </button>
              ))}
          </div>
        </div>
      )}

      {/* Quick Anchor Jump */}
      <div className="text-[11px] text-[var(--text-muted)] flex flex-wrap items-center gap-1.5">
        <span>Explore Audio nodes:</span>
        {['sound', 'signal', 'time', 'experience', 'silence', 'linear'].map((w) =>
          model.wordMap[w] ? (
            <button
              key={w}
              type="button"
              onClick={() => onSelectWord(w)}
              className={`font-mono hover:underline cursor-pointer ${
                w === selectedWord ? 'text-[var(--accent-text)] font-semibold' : 'text-[var(--text-secondary)]'
              }`}
            >
              {w}
            </button>
          ) : null
        )}
      </div>
    </div>
  );
};
