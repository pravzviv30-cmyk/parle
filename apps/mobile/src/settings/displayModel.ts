import type { DisplayPreference } from '../main/appearanceModel.ts';

export const DISPLAY_OPTIONS = [
  { value: 'system', label: 'Follow device' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
] as const;

export function displayPreferenceLabel(value: DisplayPreference): string {
  return DISPLAY_OPTIONS.find(option => option.value === value)?.label ?? DISPLAY_OPTIONS[0].label;
}

/** Citron or Corail (stage 6 S1). The row shows only while the redesign flag is on. */
export const THEME_OPTIONS = [
  { value: 'citron', label: 'Citron' },
  { value: 'corail', label: 'Corail' },
] as const;

export function lookThemeLabel(value: 'citron' | 'corail'): string {
  return THEME_OPTIONS.find(option => option.value === value)?.label ?? THEME_OPTIONS[0].label;
}

export function themeRowShown(redesignOn: boolean): boolean {
  return redesignOn;
}
