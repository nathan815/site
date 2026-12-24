// SVG cards for the GitHub profile README (github.com/nathan815/nathan815).
// Rendered at build time by src/pages/readme/[card].svg.ts from the same data as the site.
//
// GitHub shows these through <img>, so each file has to stand alone: no scripts, no external
// fonts or images, and no page CSS variables. The font is embedded, and colors come per theme.
import fs from 'node:fs';
import path from 'node:path';
import type { Calendar, GithubActivity } from '../data/githubActivity';

export type Theme = 'light' | 'dark';
export type Size = 'wide' | 'narrow'; // narrow is for phones, where a wide card would shrink to unreadable text

interface Palette {
  surface: string; border: string; text: string; muted: string; accent: string;
}

// Same values as src/styles/global.css.
const palettes: Record<Theme, Palette> = {
  light: { surface: '#ffffff', border: '#dde2e8', text: '#121820', muted: '#5b6676', accent: '#1f66c1' },
  dark: { surface: '#151a21', border: '#252c36', text: '#e6e9ee', muted: '#8a94a3', accent: '#5aa0e6' },
};

const WIDTH: Record<Size, number> = { wide: 840, narrow: 400 };
const PAD: Record<Size, number> = { wide: 28, narrow: 20 };

/* ---------- helpers ---------- */
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const num = (n: number) => n.toLocaleString('en-US');
const plural = (n: number, w: string) => `${num(n)} ${w}${n === 1 ? '' : 's'}`;
const r2 = (n: number) => Math.round(n * 100) / 100;
const date = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(iso).toLocaleDateString('en-US', { timeZone: 'UTC', ...o });

// Every JetBrains Mono glyph is 0.6em wide, so text can be measured without a layout engine.
const CHAR = 0.6;
const textWidth = (s: string, size: number) => [...s].length * size * CHAR;

let font: string | undefined;
const fontData = () =>
  (font ??= fs
    .readFileSync(path.resolve('node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2'))
    .toString('base64'));

interface Text { x: number; y: number; size: number; fill: string; weight?: number; anchor?: 'end' | 'middle'; cls?: string }
const text = (s: string, t: Text) =>
  `<text x="${r2(t.x)}" y="${r2(t.y)}" font-size="${t.size}" fill="${t.fill}"${t.weight ? ` font-weight="${t.weight}"` : ''}${t.anchor ? ` text-anchor="${t.anchor}"` : ''}${t.cls ? ` class="${t.cls}"` : ''}>${esc(s)}</text>`;

interface Doc { w: number; h: number; title: string; p: Palette; body: string; css?: string; radius?: number }
function svg({ w, h, title, p, body, css = '', radius = 10 }: Doc): string {
  const box = `x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="${radius}"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<style>
@font-face{font-family:'JetBrains Mono';font-weight:100 800;src:url(data:font/woff2;base64,${fontData()}) format('woff2')}
text{font-family:'JetBrains Mono',ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;white-space:pre}
${css}</style>
<rect ${box} fill="${p.surface}"/>
${body}
<rect ${box} fill="none" stroke="${p.border}"/>
</svg>
`;
}

/* ---------- header ---------- */
// Michigan's Lower Peninsula, as in the site's hero.
const MICHIGAN =
  'M82 11 L91 17 L114 29 L128 47 L128 88 L119 98 L112 119 L128 114 L134 103 L144 97 L157 107 L164 150 L142 183 L128 213 L79 214 L29 212 L7 212 L18 195 L26 180 L29 161 L24 138 L20 102 L27 68 L34 50 L52 40 L48 55 L52 62 L54 45 L62 34 L73 31 L72 28 L68 21 Z';

export interface HeaderData { name: string; role: string; org: string; location: string; taglines: string[] }

export function headerCard(d: HeaderData, theme: Theme, size: Size): string {
  const p = palettes[theme];
  const wide = size === 'wide';
  const w = WIDTH[size], h = wide ? 210 : 186, x = PAD[size];
  const prefix = 'I ';
  const longest = Math.max(...d.taglines.map((t) => t.length));
  const fit = (w - 2 * x - 10) / ((prefix.length + longest) * CHAR);
  const fs = Math.min(wide ? 19 : 14, Math.floor(fit * 10) / 10);
  const ty = wide ? 134 : 116;
  const tx = x + textWidth(prefix, fs);

  // Typing effect: a cover the color of the card, with the caret on its left edge, slides over the
  // current line in one-character steps. Only transform and opacity animate.
  const TYPE = 0.055, HOLD = 2.4, ERASE = 0.025, GAP = 0.35;
  const spans = d.taglines.map((t) => t.length * (TYPE + ERASE) + HOLD + GAP);
  const cycle = spans.reduce((a, b) => a + b, 0);
  const pct = (s: number) => `${((s / cycle) * 100).toFixed(3)}%`;
  let at = 0;
  let caret = '';
  let lineCss = '';
  d.taglines.forEach((t, i) => {
    const typed = at + t.length * TYPE;
    const held = typed + HOLD;
    const erased = held + t.length * ERASE;
    const end = `translateX(${r2(textWidth(t, fs))}px)`;
    const steps = `animation-timing-function:steps(${t.length})`;
    caret += `${pct(at)}{transform:translateX(0);${steps}}${pct(typed)}{transform:${end};animation-timing-function:step-end}${pct(held)}{transform:${end};${steps}}${pct(erased)}{transform:translateX(0);animation-timing-function:step-end}`;
    lineCss += `@keyframes l${i}{0%{opacity:${i ? 0 : 1}}${i ? `${pct(at)}{opacity:1}` : ''}${pct(erased)}{opacity:0}100%{opacity:0}}.l${i}{opacity:${i ? 0 : 1};animation:l${i} ${r2(cycle)}s step-end infinite}\n`;
    at += spans[i];
  });
  // With reduced motion, the first tagline stands still in full.
  const css = `@keyframes type{${caret}100%{transform:translateX(0)}}
.type{transform:translateX(${r2(textWidth(d.taglines[0], fs))}px);animation:type ${r2(cycle)}s infinite}
${lineCss}@keyframes blink{50%{opacity:0}}.caret{animation:blink 1.1s steps(1) infinite}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
`;

  const first = d.name.split(' ')[0];
  const big = wide ? 42 : 30;
  const hy = wide ? 94 : 82;
  const hi = "Hi, I'm ";
  const scale = wide ? 0.8 : 0.4; // on phones it has to end above the tagline, which spans the full width
  const body = [
    text('$ whoami', { x, y: wide ? 44 : 38, size: wide ? 15 : 13, fill: p.accent }),
    d.taglines.map((t, i) => text(t, { x: tx, y: ty, size: fs, fill: p.muted, cls: `l${i}` })).join(''),
    `<g class="type"><rect x="${r2(tx)}" y="${ty - fs - 4}" width="${w}" height="${fs + 14}" fill="${p.surface}"/><rect class="caret" x="${r2(tx + 2)}" y="${r2(ty - fs * 0.85)}" width="${r2(fs * 0.5)}" height="${r2(fs * 1.1)}" fill="${p.accent}"/></g>`,
    // Drawn after the cover, which passes underneath.
    `<path d="${MICHIGAN}" transform="translate(${wide ? w - 180 : w - 88} ${wide ? 15 : 10}) scale(${scale})" fill="${p.accent}" fill-opacity="0.06" stroke="${p.accent}" stroke-opacity="0.35" stroke-width="1.2" stroke-linejoin="round"/>`,
    `<text x="${x}" y="${hy}" font-size="${big}" font-weight="700" letter-spacing="-1" fill="${p.text}">${esc(hi)}<tspan fill="${p.accent}">${esc(first)}</tspan>.</text>`,
    text(prefix, { x, y: ty, size: fs, fill: p.text }),
    ...(wide
      ? [text(`${d.role} @ ${d.org}  ·  ${d.location}`, { x, y: 176, size: 13, fill: p.muted })]
      : [text(d.role, { x, y: 146, size: 11.5, fill: p.muted }), text(`${d.org} · ${d.location}`, { x, y: 164, size: 11.5, fill: p.muted })]),
  ].join('\n');
  return svg({ w, h, p, css, body, title: `${d.name}, ${d.role} at ${d.org}, ${d.location}` });
}

/* ---------- stats ---------- */
// Numbers only: GitHub already shows the contribution graph right below the README.
export function streaks(cal: Calendar): { current: number; longest: number; active: number } {
  const days = cal.weeks.flatMap((w) => w.days).filter((n): n is number => n !== null);
  let longest = 0, run = 0;
  for (const n of days) {
    run = n > 0 ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  // The last day is still in progress, so an empty one does not end the streak yet.
  let i = days.length - 1;
  if (days[i] === 0) i--;
  let current = 0;
  for (; i >= 0 && days[i] > 0; i--) current++;
  return { current, longest, active: days.filter((n) => n > 0).length };
}

export function statsCard(a: GithubActivity, theme: Theme, size: Size): string {
  const p = palettes[theme];
  const wide = size === 'wide';
  const w = WIDTH[size], x = PAD[size], inner = w - 2 * x;
  const cal = a.calendar;
  if (!cal) {
    return svg({ w, h: 90, p, title: 'Contribution data is not available right now', body: text('Contribution data is refreshing. Check back soon.', { x, y: 50, size: wide ? 14 : 11.5, fill: p.muted }) });
  }
  const s = streaks(cal);
  const stats = [
    { value: num(cal.total), label: 'contributions' },
    { value: plural(s.current, 'day'), label: 'current streak' },
    { value: plural(s.longest, 'day'), label: 'longest streak' },
    { value: num(s.active), label: 'active days' },
  ];
  const cols = wide ? 4 : 2;
  const top = wide ? 40 : 36;
  const statRows = Math.ceil(stats.length / cols);
  const body: string[] = [
    text('$ git log --since="1 year"', { x, y: top, size: wide ? 15 : 13, fill: p.accent }),
    ...stats.flatMap((st, i) => {
      const sx = x + (i % cols) * (inner / cols);
      const sy = top + 46 + Math.floor(i / cols) * 60;
      return [text(st.value, { x: sx, y: sy, size: wide ? 28 : 24, weight: 700, fill: i === 1 ? p.accent : p.text }), text(st.label, { x: sx, y: sy + 20, size: 12, fill: p.muted })];
    }),
  ];

  const fy = top + 46 + (statRows - 1) * 60 + 50;
  const updated = date(a.generatedAt, { month: 'short', day: 'numeric', year: 'numeric' });
  body.push(text(`Last 12 months, updated ${updated}`, { x, y: fy, size: 11, fill: p.muted }));
  return svg({
    w, h: Math.ceil(fy + 20), p, body: body.join('\n'),
    title: `${num(cal.total)} contributions in the last year on ${s.active} active days. Current streak ${plural(s.current, 'day')}, longest ${plural(s.longest, 'day')}.`,
  });
}

/* ---------- link buttons ---------- */
export interface LinkData { label: string; viewBox: string; svg: string; color: string; stroke?: boolean }

export function linkButton(l: LinkData, theme: Theme): string {
  const p = palettes[theme];
  const h = 36, size = 13;
  const w = Math.ceil(14 + 16 + 9 + textWidth(l.label, size) + 14);
  const color = l.color === 'var(--accent)' ? p.accent : l.color === 'var(--text)' ? p.text : l.color;
  const paint = l.stroke ? `fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"` : `fill="${color}"`;
  const body = `<svg x="14" y="10" width="16" height="16" viewBox="${l.viewBox}" ${paint}>${l.svg}</svg>${text(l.label, { x: 39, y: 22.5, size, weight: 500, fill: p.text })}`;
  return svg({ w, h, p, body, title: l.label, radius: 8 });
}
