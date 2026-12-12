import type { Theme } from '../types/theme';

export const THEMES = {
  cyan: { name: 'Cyan Pulse', accent: '#00FFFF' },
  matrix: { name: 'Matrix Green', accent: '#00FF00' },
  sunset: { name: 'Sunset Orange', accent: '#FF6B35' },
} satisfies Record<Theme, { name: string; accent: string }>;

export const DEFAULT_THEME: Theme = 'cyan';
