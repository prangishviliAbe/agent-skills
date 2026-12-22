#!/usr/bin/env node
// Build light and dark color roles from one accent, solved to WCAG contrast in OKLCH, or check a pair.
// Usage: node palette.mjs <accent-hex> [--neutral-hue deg] [--tint 0-0.03] [--json]
//        node palette.mjs check <text-hex> <background-hex>
import { realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const USAGE = 'Usage: node palette.mjs <accent-hex> [--neutral-hue deg] [--tint 0-0.03] [--json]\n       node palette.mjs check <text-hex> <background-hex>';

export function parseHex(input) {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(input).trim());
  if (!match) throw new Error(`Not a hex color: ${input}`);
  const full = match[1].length === 3 ? [...match[1]].map(c => c + c).join('') : match[1];
  return [0, 2, 4].map(i => parseInt(full.slice(i, i + 2), 16) / 255);
}
const toHex = rgb => `#${rgb.map(v => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('')}`;
const linear = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const encoded = v => v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;

export function hexToOklch(hex) {
  const [r, g, b] = parseHex(hex).map(linear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, c: Math.hypot(A, B), h: (Math.atan2(B, A) * 180 / Math.PI + 360) % 360 };
}
function oklchToLinear({ l: L, c, h }) {
  const a = c * Math.cos(h * Math.PI / 180), b = c * Math.sin(h * Math.PI / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}
// Out-of-gamut colors lose chroma, never lightness or hue, so contrast stays predictable.
export function oklchToHex(color) {
  const fits = c => oklchToLinear({ ...color, c }).every(v => v >= -0.0001 && v <= 1.0001);
  let low = 0, high = color.c;
  if (!fits(high)) { for (let i = 0; i < 24; i += 1) { const mid = (low + high) / 2; if (fits(mid)) low = mid; else high = mid; } high = low; }
  return toHex(oklchToLinear({ ...color, c: high }).map(v => encoded(Math.max(0, v))));
}
export function contrast(a, b) {
  const [x, y] = [a, b].map(hex => { const [r, g, bl] = parseHex(hex).map(linear); return 0.2126 * r + 0.7152 * g + 0.0722 * bl; });
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
// Find the lightness closest to `start` that reaches `target` against every background.
export function solve({ start, c, h, against, target, direction }) {
  const step = direction === 'darker' ? -0.004 : 0.004;
  for (let l = start; l >= 0 && l <= 1; l += step) {
    const hex = oklchToHex({ l, c, h });
    if (against.every(bg => contrast(hex, bg) >= target)) return hex;
  }
  return direction === 'darker' ? '#000000' : '#ffffff';
}

export function buildPalette(accentHex, { neutralHue, tint = 0.008 } = {}) {
  const accent = hexToOklch(accentHex), brand = toHex(parseHex(accentHex)), hue = neutralHue ?? accent.h;
  const n = (l, c = tint) => oklchToHex({ l, c, h: hue });
  const onColor = bg => contrast('#ffffff', bg) >= 4.5 ? '#ffffff' : contrast(n(0.18, tint), bg) >= 4.5 ? n(0.18, tint) : contrast('#ffffff', bg) > contrast('#000000', bg) ? '#ffffff' : '#000000';
  const scheme = dark => {
    const page = dark ? n(0.17) : n(0.985, tint / 2), surface = dark ? n(0.215) : '#ffffff', sunk = dark ? n(0.14) : n(0.955);
    const grounds = [page, surface, sunk], direction = dark ? 'lighter' : 'darker';
    const reach = (start, c, h, target, against = grounds) => solve({ start, c, h, against, target, direction });
    const fill = dark && accent.l < 0.55 ? oklchToHex({ l: 0.62, c: accent.c, h: accent.h }) : brand, fillL = hexToOklch(fill).l;
    const soft = oklchToHex({ l: dark ? 0.29 : 0.945, c: Math.min(accent.c, dark ? 0.055 : 0.03), h: accent.h });
    const hoverL = onColor(fill) === '#ffffff' ? fillL - 0.05 : fillL + 0.05;
    const roles = {
      page, surface, sunk,
      border: dark ? n(0.32) : n(0.895), 'border-control': reach(dark ? 0.45 : 0.7, tint, hue, 3),
      text: dark ? n(0.94, tint / 2) : n(0.22, tint * 1.5), 'text-muted': reach(dark ? 0.62 : 0.56, tint * 1.5, hue, 5),
      accent: fill, 'accent-hover': oklchToHex({ l: Math.min(0.97, Math.max(0.05, hoverL)), c: accent.c, h: accent.h }), 'on-accent': onColor(fill),
      'accent-soft': soft, 'accent-text': reach(accent.l, accent.c, accent.h, 4.5, [...grounds, soft]), focus: reach(accent.l, accent.c, accent.h, 3),
    };
    for (const [name, h, c] of [['danger', 27, 0.18], ['warning', 70, 0.12], ['success', 150, 0.12]]) {
      const tone = oklchToHex({ l: dark ? 0.28 : 0.955, c: dark ? 0.05 : 0.025, h });
      roles[`${name}-soft`] = tone;
      roles[`${name}-text`] = reach(dark ? 0.66 : 0.6, c, h, 4.5, [...grounds, tone]);
    }
    return roles;
  };
  return { light: scheme(false), dark: scheme(true) };
}

export const PAIRS = [
  ['text', 'page', 7], ['text', 'surface', 7], ['text', 'sunk', 7], ['text-muted', 'page', 4.5], ['text-muted', 'surface', 4.5], ['text-muted', 'sunk', 4.5],
  ['on-accent', 'accent', 4.5], ['on-accent', 'accent-hover', 4.5], ['accent-text', 'page', 4.5], ['accent-text', 'accent-soft', 4.5], ['border-control', 'surface', 3], ['border-control', 'page', 3], ['focus', 'page', 3], ['focus', 'surface', 3],
  ['danger-text', 'danger-soft', 4.5], ['danger-text', 'surface', 4.5], ['warning-text', 'warning-soft', 4.5], ['success-text', 'success-soft', 4.5],
];
export const audit = palette => ['light', 'dark'].flatMap(mode => PAIRS.map(([ink, ground, need]) => ({ mode, ink, ground, need, ratio: contrast(palette[mode][ink], palette[mode][ground]) })));

function main(argv) {
  if (argv[0] === 'check') {
    if (argv.length !== 3) throw new Error('check needs a text color and a background color');
    const value = contrast(argv[1], argv[2]);
    console.log(`${value.toFixed(2)}:1  body text ${value >= 4.5 ? 'pass' : 'FAIL'}, large text and controls ${value >= 3 ? 'pass' : 'FAIL'}, AAA body ${value >= 7 ? 'pass' : 'fail'}`);
    return value >= 4.5 ? 0 : 1;
  }
  const options = {};
  let accent = null, json = false;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--json') json = true;
    else if (argv[i] === '--neutral-hue' || argv[i] === '--tint') {
      const value = Number(argv[i + 1]);
      if (argv[i + 1] === undefined || Number.isNaN(value) || (argv[i] === '--tint' && (value < 0 || value > 0.03))) throw new Error(`${argv[i]} needs a number${argv[i] === '--tint' ? ' from 0 to 0.03' : ''}`);
      options[argv[i] === '--tint' ? 'tint' : 'neutralHue'] = value; i += 1;
    } else if (argv[i].startsWith('--') || accent) throw new Error(`Unexpected argument ${argv[i]}`);
    else accent = argv[i];
  }
  if (!accent) throw new Error('No accent color given');
  const palette = buildPalette(accent, options), results = audit(palette);
  if (json) { console.log(JSON.stringify({ palette, contrast: results }, null, 2)); return 0; }
  console.log(':root {\n  color-scheme: light dark;');
  for (const role of Object.keys(palette.light)) console.log(`  --${role}: light-dark(${palette.light[role]}, ${palette.dark[role]});`);
  console.log('}\n');
  const failed = results.filter(r => r.ratio < r.need);
  for (const r of results) console.log(`/* ${r.mode.padEnd(5)} ${`${r.ink} on ${r.ground}`.padEnd(30)} ${r.ratio.toFixed(2)}:1  needs ${r.need} ${r.ratio >= r.need ? 'ok' : 'FAIL'} */`);
  return failed.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  try { process.exitCode = main(process.argv.slice(2)); }
  catch (error) { console.error(`palette: ${error.message}\n${USAGE}`); process.exitCode = 2; }
}
