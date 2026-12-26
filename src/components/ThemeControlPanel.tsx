import React, { useEffect, useState } from 'react';
import { Check, Palette, Pipette, RotateCcw } from 'lucide-react';
import {
  COLOR_VARIANTS,
  normalizeHex,
  THEME_SKIN_ORDER,
  THEME_SKINS,
  useTheme,
} from '../theme/themeConfig';

export const ThemeControlPanel: React.FC = () => {
  const {
    skinId,
    colorVariant,
    customHex,
    accentHex,
    setSkinId,
    setColorVariant,
    setCustomHex,
  } = useTheme();

  const [hexDraft, setHexDraft] = useState(accentHex);

  useEffect(() => {
    setHexDraft(accentHex);
  }, [accentHex]);

  const handleHexInputChange = (raw: string) => {
    setHexDraft(raw);
    const norm = normalizeHex(raw);
    if (norm) {
      setCustomHex(norm);
    }
  };

  return (
    <section
      aria-label="System Theme and Color Picker"
      className="space-y-4 pt-4 border-t border-[var(--border-subtle)]"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
          <Palette className="w-3.5 h-3.5 text-[var(--accent-text)]" />
          <span>Interface Skin &amp; Color</span>
        </div>
        <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
          {THEME_SKINS[skinId].polarity === 'dark' ? 'Dark' : 'Light'} · {accentHex}
        </span>
      </div>

      {/* 3 Theme / Skin Selector Cards with live surface wireframes */}
      <div className="space-y-1.5">
        <div className="text-[11px] font-medium text-[var(--text-muted)]">
          Theme Skins (3)
        </div>
        <div className="grid grid-cols-1 gap-1.5">
          {THEME_SKIN_ORDER.map((id) => {
            const s = THEME_SKINS[id];
            const isSelected = skinId === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSkinId(id)}
                aria-pressed={isSelected}
                className={`w-full p-2 text-left flex items-center gap-2.5 transition-colors cursor-pointer border ${
                  isSelected
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] hover:border-[var(--border-strong)]'
                }`}
                style={{ borderRadius: 'var(--radius-control)' }}
              >
                {/* Miniature visual skin preview swatch */}
                <div
                  className="w-11 h-8 shrink-0 p-1 flex flex-col justify-between border"
                  style={{
                    backgroundColor: s.bgCanvas,
                    borderColor: s.borderStrong,
                    borderRadius: s.radiusControl,
                  }}
                >
                  <div className="flex items-center gap-1">
                    <span
                      className="w-2 h-2 rounded-xs shrink-0"
                      style={{ backgroundColor: accentHex }}
                    />
                    <span
                      className="h-1 flex-1 rounded-xs"
                      style={{ backgroundColor: s.textPrimary, opacity: 0.78 }}
                    />
                  </div>
                  <div
                    className="h-3 w-full px-1 flex items-center gap-1 border"
                    style={{
                      backgroundColor: s.bgSurface,
                      borderColor: s.borderSubtle,
                      borderRadius: '2px',
                    }}
                  >
                    <span
                      className="h-1 w-4 rounded-xs"
                      style={{ backgroundColor: s.textMuted, opacity: 0.7 }}
                    />
                    <span
                      className="h-1 w-2 rounded-xs"
                      style={{ backgroundColor: accentHex, opacity: 0.9 }}
                    />
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`text-xs font-medium truncate ${
                        isSelected
                          ? 'text-[var(--accent-text)]'
                          : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {s.name}
                    </span>
                    {isSelected && (
                      <Check className="w-3.5 h-3.5 text-[var(--accent-text)] shrink-0" />
                    )}
                  </div>
                  <div className="text-[10px] text-[var(--text-muted)] truncate">
                    {s.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 5 Color Variants + Live Custom Color Picker */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-[var(--text-muted)]">
            Color Variants (5) &amp; Picker
          </span>
          {colorVariant === 'custom' && (
            <button
              type="button"
              onClick={() => setColorVariant('cyan')}
              className="text-[10px] font-mono text-[var(--accent-text)] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-2.5 h-2.5" />
              Reset
            </button>
          )}
        </div>

        {/* 5 Curated Color Variant Swatches */}
        <div className="grid grid-cols-5 gap-1.5">
          {COLOR_VARIANTS.map((variant) => {
            const isActive = colorVariant === variant.id;
            return (
              <button
                key={variant.id}
                type="button"
                onClick={() => setColorVariant(variant.id)}
                title={`${variant.name} (${variant.hex})`}
                aria-label={`${variant.name} accent color`}
                aria-pressed={isActive}
                className={`h-8 flex items-center justify-center border transition-transform cursor-pointer ${
                  isActive
                    ? 'border-[var(--text-primary)] scale-[1.03]'
                    : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                }`}
                style={{
                  backgroundColor: variant.hex,
                  borderRadius: 'var(--radius-control)',
                }}
              >
                {isActive && (
                  <Check
                    className="w-3.5 h-3.5 drop-shadow-xs"
                    style={{ color: variant.id === 'amber' ? '#090D14' : '#FFFFFF' }}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Custom Color Picker Control */}
        <div
          className={`p-2 flex items-center gap-2 border transition-colors ${
            colorVariant === 'custom'
              ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
              : 'border-[var(--border-subtle)] bg-[var(--bg-surface-alt)]'
          }`}
          style={{ borderRadius: 'var(--radius-control)' }}
        >
          <label
            htmlFor="system-custom-color-picker"
            className="relative w-7 h-7 shrink-0 cursor-pointer overflow-hidden border border-[var(--border-strong)] flex items-center justify-center"
            style={{
              backgroundColor: customHex,
              borderRadius: 'var(--radius-control)',
            }}
            title="Pick any custom accent color"
          >
            <input
              id="system-custom-color-picker"
              type="color"
              value={colorVariant === 'custom' ? customHex : accentHex}
              onChange={(e) => setCustomHex(e.target.value)}
              aria-label="Custom accent color picker"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <Pipette
              className="w-3.5 h-3.5 pointer-events-none"
              style={{ color: 'var(--accent-contrast)' }}
            />
          </label>

          <div className="min-w-0 flex-1">
            <div className="text-[10px] text-[var(--text-muted)]">Custom Color Picker</div>
            <input
              type="text"
              value={hexDraft}
              onChange={(e) => handleHexInputChange(e.target.value)}
              maxLength={7}
              aria-label="Custom hex color code"
              className="w-full bg-transparent font-mono text-xs font-medium text-[var(--text-primary)] focus:outline-none uppercase"
            />
          </div>
        </div>
      </div>
    </section>
  );
};
