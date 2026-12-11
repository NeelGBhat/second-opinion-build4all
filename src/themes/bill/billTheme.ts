import { defineTheme } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral/built';

/** One mode: a printed statement is black ink on white stock. */
export const colorModes = ['light'];

/**
 * Second Opinion's Astryx theme: Astryx controls wear the marked-up bill.
 * Black print for accents and checked boxes, white statement stock, square-ish corners,
 * and the app's self-hosted faces (next/font variables set on <html>).
 */
export const billTheme = defineTheme({
  name: 'bill',
  extends: neutralTheme,
  radius: { base: 3, multiplier: 1 },
  tokens: {
    '--font-family-body': 'var(--font-atkinson, ui-sans-serif), ui-sans-serif, system-ui, sans-serif',
    '--font-family-heading': 'var(--font-archivo, ui-sans-serif), ui-sans-serif, system-ui, sans-serif',
    '--font-family-code': 'var(--font-atkinson-mono, ui-monospace), ui-monospace, monospace',
    '--color-accent': '#141414',
    '--color-text-accent': '#141414',
    '--color-icon-accent': '#141414',
    '--color-on-accent': '#ffffff',
    '--color-text-primary': '#141414',
    '--color-text-secondary': '#4a4a46',
    '--color-background-surface': '#ffffff',
    '--color-background-body': '#ffffff',
    '--color-border-control': '#5c5c57',
    '--color-border': '#d9d8d2',
  },
});
