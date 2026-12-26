import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export type ThemeSkinId = 'obsidian' | 'clinical' | 'parchment';
export type ColorVariantId = 'cyan' | 'cobalt' | 'emerald' | 'amber' | 'crimson' | 'custom';

export interface SkinDefinition {
  id: ThemeSkinId;
  name: string;
  subtitle: string;
  polarity: 'dark' | 'light';
  bgCanvas: string;
  bgSurface: string;
  bgSurfaceAlt: string;
  bgElevated: string;
  borderSubtle: string;
  borderStrong: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  radiusCard: string;
  radiusControl: string;
  shadowSurface: string;
  canvas: {
    bg: string;
    grid: string;
    ringGuide: string;
    ringLabel: string;
    edgeNeutral: string;
    edgeNeutralMuted: string;
    nodeCore: string;
    nodeCoreSelected: string;
    nodeLabel: string;
    nodeLabelSelected: string;
    nodeOutline: string;
    matrixDiag: string;
    matrixZero: string;
    matrixHoverStroke: string;
    matrixSelectedStroke: string;
    matrixCrosshair: string;
    glyphRing: string;
    glyphAxisMuted: string;
    glyphAxisHover: string;
    glyphFundStroke: string;
    glyphFundFill: string;
  };
}

export const THEME_SKINS: Record<ThemeSkinId, SkinDefinition> = {
  obsidian: {
    id: 'obsidian',
    name: 'Obsidian Console',
    subtitle: 'Deep Space · Precision Dark',
    polarity: 'dark',
    bgCanvas: '#070A10',
    bgSurface: '#0D121B',
    bgSurfaceAlt: '#090D14',
    bgElevated: '#151D2B',
    borderSubtle: '#1E293B',
    borderStrong: '#334155',
    textPrimary: '#F1F5F9',
    textSecondary: '#CBD5E1',
    textMuted: '#7C8CA4',
    radiusCard: '8px',
    radiusControl: '6px',
    shadowSurface: 'none',
    canvas: {
      bg: '#070A10',
      grid: 'rgba(30, 41, 59, 0.38)',
      ringGuide: 'rgba(71, 85, 105, 0.45)',
      ringLabel: 'rgba(148, 163, 184, 0.72)',
      edgeNeutral: 'rgba(148, 163, 184, 0.35)',
      edgeNeutralMuted: 'rgba(148, 163, 184, 0.2)',
      nodeCore: '#0F172A',
      nodeCoreSelected: '#F8FAFC',
      nodeLabel: '#E2E8F0',
      nodeLabelSelected: '#FFFFFF',
      nodeOutline: 'rgba(148, 163, 184, 0.35)',
      matrixDiag: '#1E293B',
      matrixZero: '#0B111E',
      matrixHoverStroke: '#38BDF8',
      matrixSelectedStroke: '#FFFFFF',
      matrixCrosshair: 'rgba(255, 255, 255, 0.06)',
      glyphRing: '#1E293B',
      glyphAxisMuted: '#64748B',
      glyphAxisHover: '#F8FAFC',
      glyphFundStroke: '#94A3B8',
      glyphFundFill: 'rgba(148, 163, 184, 0.08)',
    },
  },
  clinical: {
    id: 'clinical',
    name: 'Clinical Daylight',
    subtitle: 'Lab Paper · Clean Light',
    polarity: 'light',
    bgCanvas: '#F1F4F8',
    bgSurface: '#FFFFFF',
    bgSurfaceAlt: '#E9EEF5',
    bgElevated: '#DEE6F0',
    borderSubtle: '#D3DCE8',
    borderStrong: '#B2C0D4',
    textPrimary: '#0F172A',
    textSecondary: '#334155',
    textMuted: '#5B6C82',
    radiusCard: '12px',
    radiusControl: '8px',
    shadowSurface: '0 1px 2px rgba(15, 23, 42, 0.05)',
    canvas: {
      bg: '#F6F8FB',
      grid: 'rgba(148, 163, 184, 0.25)',
      ringGuide: 'rgba(100, 116, 139, 0.32)',
      ringLabel: 'rgba(71, 85, 105, 0.85)',
      edgeNeutral: 'rgba(71, 85, 105, 0.28)',
      edgeNeutralMuted: 'rgba(100, 116, 139, 0.16)',
      nodeCore: '#FFFFFF',
      nodeCoreSelected: '#0F172A',
      nodeLabel: '#1E293B',
      nodeLabelSelected: '#0F172A',
      nodeOutline: 'rgba(51, 65, 85, 0.35)',
      matrixDiag: '#CBD5E1',
      matrixZero: '#E2E8F0',
      matrixHoverStroke: '#0284C7',
      matrixSelectedStroke: '#0F172A',
      matrixCrosshair: 'rgba(15, 23, 42, 0.07)',
      glyphRing: '#CBD5E1',
      glyphAxisMuted: '#64748B',
      glyphAxisHover: '#0F172A',
      glyphFundStroke: '#475569',
      glyphFundFill: 'rgba(71, 85, 105, 0.08)',
    },
  },
  parchment: {
    id: 'parchment',
    name: 'Drafting Studio',
    subtitle: 'Warm Stone · Architectural',
    polarity: 'light',
    bgCanvas: '#ECE6DA',
    bgSurface: '#FAF7F0',
    bgSurfaceAlt: '#E6DFD1',
    bgElevated: '#DDD4C3',
    borderSubtle: '#D2C8B6',
    borderStrong: '#B0A38D',
    textPrimary: '#1C1917',
    textSecondary: '#44403C',
    textMuted: '#6D655B',
    radiusCard: '4px',
    radiusControl: '3px',
    shadowSurface: '0 1px 0 rgba(28, 25, 23, 0.06)',
    canvas: {
      bg: '#F4EFE4',
      grid: 'rgba(120, 113, 108, 0.2)',
      ringGuide: 'rgba(87, 83, 78, 0.32)',
      ringLabel: 'rgba(68, 64, 60, 0.85)',
      edgeNeutral: 'rgba(87, 83, 78, 0.28)',
      edgeNeutralMuted: 'rgba(120, 113, 108, 0.16)',
      nodeCore: '#FAF7F0',
      nodeCoreSelected: '#1C1917',
      nodeLabel: '#292524',
      nodeLabelSelected: '#1C1917',
      nodeOutline: 'rgba(68, 64, 60, 0.36)',
      matrixDiag: '#D6CFC2',
      matrixZero: '#EAE3D5',
      matrixHoverStroke: '#0F766E',
      matrixSelectedStroke: '#1C1917',
      matrixCrosshair: 'rgba(28, 25, 23, 0.07)',
      glyphRing: '#D6CFC2',
      glyphAxisMuted: '#78716C',
      glyphAxisHover: '#1C1917',
      glyphFundStroke: '#57534E',
      glyphFundFill: 'rgba(87, 83, 78, 0.08)',
    },
  },
};

export const THEME_SKIN_ORDER: ThemeSkinId[] = ['obsidian', 'clinical', 'parchment'];

export interface ColorVariant {
  id: Exclude<ColorVariantId, 'custom'>;
  name: string;
  hex: string;
}

export const COLOR_VARIANTS: ColorVariant[] = [
  { id: 'cyan', name: 'Signal Cyan', hex: '#06B6D4' },
  { id: 'cobalt', name: 'Azure Cobalt', hex: '#3B82F6' },
  { id: 'emerald', name: 'Veridian', hex: '#10B981' },
  { id: 'amber', name: 'Solar Amber', hex: '#F59E0B' },
  { id: 'crimson', name: 'Crimson', hex: '#F43F5E' },
];

export function normalizeHex(raw: string): string | null {
  const cleaned = raw.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const [r, g, b] = cleaned.split('');
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return null;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const norm = normalizeHex(hex) ?? '#06B6D4';
  const num = parseInt(norm.slice(1), 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function mixRgb(
  c1: { r: number; g: number; b: number },
  c2: { r: number; g: number; b: number },
  weightC2: number
) {
  return {
    r: c1.r * (1 - weightC2) + c2.r * weightC2,
    g: c1.g * (1 - weightC2) + c2.g * weightC2,
    b: c1.b * (1 - weightC2) + c2.b * weightC2,
  };
}

function relativeLuminance(r: number, g: number, b: number): number {
  const linear = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

export function contrastRatio(hexA: string, hexB: string): number {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const la = relativeLuminance(a.r, a.g, a.b);
  const lb = relativeLuminance(b.r, b.g, b.b);
  const hi = Math.max(la, lb);
  const lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}

export function getAccessibleColorOnSurface(hex: string, surfaceHex: string, isDark: boolean): string {
  const rgb = hexToRgb(hex);
  const target = isDark ? { r: 255, g: 255, b: 255 } : { r: 10, g: 15, b: 24 };
  let current = hex;
  if (contrastRatio(current, surfaceHex) >= 4.6) return current;
  for (let step = 1; step <= 12; step++) {
    const mixed = mixRgb(rgb, target, step * 0.075);
    current = rgbToHex(mixed.r, mixed.g, mixed.b);
    if (contrastRatio(current, surfaceHex) >= 4.8) {
      return current;
    }
  }
  return current;
}

export function computeAccentTokens(accentHex: string, skin: SkinDefinition) {
  const rgb = hexToRgb(accentHex);
  const lum = relativeLuminance(rgb.r, rgb.g, rgb.b);
  const isDark = skin.polarity === 'dark';

  const hoverMix = isDark
    ? mixRgb(rgb, { r: 255, g: 255, b: 255 }, 0.16)
    : mixRgb(rgb, { r: 0, g: 0, b: 0 }, 0.14);

  const accentHover = rgbToHex(hoverMix.r, hoverMix.g, hoverMix.b);
  const accentContrast = lum > 0.36 ? '#090D14' : '#FFFFFF';
  const accentText = getAccessibleColorOnSurface(accentHex, skin.bgSurface, isDark);
  const accentSoft = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${isDark ? 0.14 : 0.12})`;
  const accentBorder = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${isDark ? 0.44 : 0.45})`;

  return {
    accent: normalizeHex(accentHex) ?? '#06B6D4',
    accentRgb: `${rgb.r}, ${rgb.g}, ${rgb.b}`,
    accentHover,
    accentContrast,
    accentText,
    accentSoft,
    accentBorder,
  };
}

const STORAGE_KEY = 'bentarrow_ui_theme_v1';

interface StoredThemePrefs {
  skinId: ThemeSkinId;
  colorVariant: ColorVariantId;
  customHex: string;
}

function loadThemePrefs(): StoredThemePrefs {
  if (typeof window === 'undefined') {
    return { skinId: 'obsidian', colorVariant: 'cyan', customHex: '#06B6D4' };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { skinId: 'obsidian', colorVariant: 'cyan', customHex: '#06B6D4' };
    const parsed = JSON.parse(raw) as Partial<StoredThemePrefs>;
    const skinId: ThemeSkinId =
      parsed.skinId && parsed.skinId in THEME_SKINS ? parsed.skinId : 'obsidian';
    const validVariantIds = new Set<ColorVariantId>([
      'cyan',
      'cobalt',
      'emerald',
      'amber',
      'crimson',
      'custom',
    ]);
    const colorVariant: ColorVariantId =
      parsed.colorVariant && validVariantIds.has(parsed.colorVariant)
        ? parsed.colorVariant
        : 'cyan';
    const customHex = normalizeHex(parsed.customHex ?? '') ?? '#06B6D4';
    return { skinId, colorVariant, customHex };
  } catch {
    return { skinId: 'obsidian', colorVariant: 'cyan', customHex: '#06B6D4' };
  }
}

interface ThemeContextValue {
  skinId: ThemeSkinId;
  skin: SkinDefinition;
  isDark: boolean;
  colorVariant: ColorVariantId;
  customHex: string;
  accentHex: string;
  accentTextHex: string;
  accentRgb: string;
  setSkinId: (id: ThemeSkinId) => void;
  setColorVariant: (variant: ColorVariantId) => void;
  setCustomHex: (hex: string) => void;
  readableColor: (hex: string) => string;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [prefs, setPrefs] = useState<StoredThemePrefs>(() => loadThemePrefs());

  const skin = THEME_SKINS[prefs.skinId];
  const isDark = skin.polarity === 'dark';

  const accentHex = useMemo(() => {
    if (prefs.colorVariant === 'custom') return prefs.customHex;
    return COLOR_VARIANTS.find((v) => v.id === prefs.colorVariant)?.hex ?? '#06B6D4';
  }, [prefs.colorVariant, prefs.customHex]);

  const accentTokens = useMemo(
    () => computeAccentTokens(accentHex, skin),
    [accentHex, skin]
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // ignore storage failure
    }
  }, [prefs]);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-skin', skin.id);
    root.setAttribute('data-polarity', skin.polarity);
    if (skin.polarity === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    root.style.setProperty('--bg-canvas', skin.bgCanvas);
    root.style.setProperty('--bg-surface', skin.bgSurface);
    root.style.setProperty('--bg-surface-alt', skin.bgSurfaceAlt);
    root.style.setProperty('--bg-elevated', skin.bgElevated);
    root.style.setProperty('--border-subtle', skin.borderSubtle);
    root.style.setProperty('--border-strong', skin.borderStrong);
    root.style.setProperty('--text-primary', skin.textPrimary);
    root.style.setProperty('--text-secondary', skin.textSecondary);
    root.style.setProperty('--text-muted', skin.textMuted);
    root.style.setProperty('--radius-card', skin.radiusCard);
    root.style.setProperty('--radius-control', skin.radiusControl);
    root.style.setProperty('--shadow-surface', skin.shadowSurface);

    root.style.setProperty('--accent', accentTokens.accent);
    root.style.setProperty('--accent-rgb', accentTokens.accentRgb);
    root.style.setProperty('--accent-hover', accentTokens.accentHover);
    root.style.setProperty('--accent-contrast', accentTokens.accentContrast);
    root.style.setProperty('--accent-text', accentTokens.accentText);
    root.style.setProperty('--accent-soft', accentTokens.accentSoft);
    root.style.setProperty('--accent-border', accentTokens.accentBorder);
  }, [skin, accentTokens]);

  const setSkinId = useCallback((skinId: ThemeSkinId) => {
    setPrefs((prev) => ({ ...prev, skinId }));
  }, []);

  const setColorVariant = useCallback((colorVariant: ColorVariantId) => {
    setPrefs((prev) => ({ ...prev, colorVariant }));
  }, []);

  const setCustomHex = useCallback((hex: string) => {
    const norm = normalizeHex(hex);
    if (!norm) return;
    setPrefs((prev) => ({ ...prev, colorVariant: 'custom', customHex: norm }));
  }, []);

  const readableColor = useCallback(
    (hex: string) => getAccessibleColorOnSurface(hex, skin.bgSurface, isDark),
    [skin.bgSurface, isDark]
  );

  const value = useMemo<ThemeContextValue>(
    () => ({
      skinId: prefs.skinId,
      skin,
      isDark,
      colorVariant: prefs.colorVariant,
      customHex: prefs.customHex,
      accentHex: accentTokens.accent,
      accentTextHex: accentTokens.accentText,
      accentRgb: accentTokens.accentRgb,
      setSkinId,
      setColorVariant,
      setCustomHex,
      readableColor,
    }),
    [
      prefs.skinId,
      prefs.colorVariant,
      prefs.customHex,
      skin,
      isDark,
      accentTokens.accent,
      accentTokens.accentText,
      accentTokens.accentRgb,
      setSkinId,
      setColorVariant,
      setCustomHex,
      readableColor,
    ]
  );

  return React.createElement(ThemeContext.Provider, { value }, children);
};

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}
