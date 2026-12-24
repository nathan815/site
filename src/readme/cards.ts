// SVG cards for the GitHub profile README (github.com/nathan815/nathan815).
// Rendered at build time by src/pages/readme/[card].svg.ts from the same data as the site.
//
// GitHub shows these through <img>, so each file has to stand alone: no scripts, no external
// fonts or images, and no page CSS variables. The font is embedded, and colors come per theme.
import fs from 'node:fs';
import path from 'node:path';
import type { Calendar, GithubActivity, RepoActivity } from '../data/githubActivity';

export type Theme = 'light' | 'dark';
export type Size = 'wide' | 'narrow'; // narrow is for phones, where a wide card would shrink to unreadable text

interface Palette {
  surface: string; border: string; text: string; muted: string; accent: string;
  levels: [string, string, string, string, string];
}

// Same values as src/styles/global.css. The levels are its color-mix() steps worked out,
// because not every SVG renderer supports color-mix().
const mix = (a: string, b: string, share: number) => {
  const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [rgb(a), rgb(b)];
  return '#' + x.map((v, i) => Math.round(v * share + y[i] * (1 - share)).toString(16).padStart(2, '0')).join('');
};
const palette = (surface: string, border: string, text: string, muted: string, accent: string): Palette => ({
  surface, border, text, muted, accent,
  levels: [mix(border, surface, 0.6), mix(accent, surface, 0.3), mix(accent, surface, 0.52), mix(accent, surface, 0.76), accent],
});
const palettes: Record<Theme, Palette> = {
  light: palette('#ffffff', '#dde2e8', '#121820', '#5b6676', '#1f66c1'),
  dark: palette('#151a21', '#252c36', '#e6e9ee', '#8a94a3', '#5aa0e6'),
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

function wrap(s: string, maxChars: number, maxLines: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of s.split(/\s+/).filter(Boolean)) {
    if (line && line.length + 1 + word.length > maxChars) {
      lines.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  const cut = lines.slice(0, maxLines);
  const last = cut.length - 1;
  if (lines.length > maxLines) cut[last] = `${cut[last]} …`;
  return cut.map((l, i) => {
    if (l.length <= maxChars) return l;
    return i === last ? l.slice(0, maxChars - 1).replace(/[\s,.;:]*…?$/, '') + '…' : l.slice(0, maxChars);
  });
}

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

/* ---------- contributions ---------- */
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

export function contributionsCard(a: GithubActivity, theme: Theme, size: Size): string {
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

  // Same quartile scale as the site's heatmap.
  const nonZero = cal.weeks.flatMap((k) => k.days).filter((n): n is number => n !== null && n > 0).sort((m, n) => m - n);
  const q = (f: number) => nonZero[Math.min(nonZero.length - 1, Math.floor(f * nonZero.length))] ?? 0;
  const cuts = [q(0.25), q(0.5), q(0.75)];
  const level = (n: number) => (n === 0 ? 0 : 1 + cuts.filter((c) => n > c).length);

  const weeks = wide ? cal.weeks : cal.weeks.slice(-24);
  const gy = top + 46 + (statRows - 1) * 60 + 62;
  const pitch = (inner + 3) / weeks.length;
  const cell = pitch - 3;
  let lastLabel = { x: -Infinity, m: '' };
  weeks.forEach((k, i) => {
    const m = date(k.start, { month: 'short' });
    const lx = x + i * pitch;
    if (m !== lastLabel.m && lx - lastLabel.x >= 3 * pitch && lx + textWidth(m, 11) <= w - x) {
      body.push(text(m, { x: lx, y: gy - 8, size: 11, fill: p.muted }));
      lastLabel = { x: lx, m };
    }
    k.days.forEach((n, d) => {
      if (n !== null) body.push(`<rect x="${r2(lx)}" y="${r2(gy + d * pitch)}" width="${r2(cell)}" height="${r2(cell)}" rx="2" fill="${p.levels[level(n)]}"/>`);
    });
  });

  const fy = gy + 7 * pitch + 20;
  const updated = date(a.generatedAt, { month: 'short', day: 'numeric', year: 'numeric' });
  body.push(text(wide ? `Last 12 months, updated ${updated}` : `Graph: last ${weeks.length} weeks. ${updated}`, { x, y: fy, size: 11, fill: p.muted }));
  if (wide) {
    const lx = w - x - 5 * 15 + 3 - textWidth('More', 11) - 6;
    body.push(text('Less', { x: lx - 6, y: fy, size: 11, fill: p.muted, anchor: 'end' }));
    p.levels.forEach((c, i) => body.push(`<rect x="${r2(lx + i * 15)}" y="${r2(fy - 10)}" width="12" height="12" rx="2" fill="${c}"/>`));
    body.push(text('More', { x: w - x, y: fy, size: 11, fill: p.muted, anchor: 'end' }));
  }
  return svg({
    w, h: Math.ceil(fy + 20), p, body: body.join('\n'),
    title: `${num(cal.total)} contributions in the last year on ${s.active} active days. Current streak ${plural(s.current, 'day')}, longest ${plural(s.longest, 'day')}.`,
  });
}

/* ---------- recent repos ---------- */
const LANG: Record<string, string> = {
  TypeScript: '#3178c6', JavaScript: '#d4b106', Shell: '#89e051', PowerShell: '#4b83c4', Python: '#3572a5', Go: '#00add8',
  'C#': '#2e9e3f', 'F#': '#b845fc', Astro: '#ff5d01', HTML: '#e34c26', CSS: '#8a5fc0', Java: '#b07219', Vue: '#41b883',
};

export function reposCard(a: GithubActivity, theme: Theme, size: Size): string {
  const p = palettes[theme];
  const wide = size === 'wide';
  const w = WIDTH[size], x = PAD[size];
  const cols = wide ? 2 : 1, gap = 14;
  const repos = a.repos.slice(0, wide ? 6 : 4);
  const cw = (w - 2 * x - gap * (cols - 1)) / cols;
  const ch = 108, ip = 16, top = wide ? 40 : 36;
  const maxChars = Math.floor((cw - 2 * ip) / (12 * CHAR));

  const tile = (r: RepoActivity, i: number) => {
    const rx = x + (i % cols) * (cw + gap);
    const ry = top + 20 + Math.floor(i / cols) * (ch + gap);
    const out = [
      `<rect x="${r2(rx)}" y="${ry}" width="${r2(cw)}" height="${ch}" rx="8" fill="none" stroke="${p.border}"/>`,
      text(wrap(r.name, Math.floor((cw - 2 * ip) / (14 * CHAR)), 1)[0], { x: rx + ip, y: ry + 27, size: 14, weight: 700, fill: p.accent }),
      ...wrap(r.description, maxChars, 2).map((l, n) => text(l, { x: rx + ip, y: ry + 48 + n * 17, size: 12, fill: p.muted })),
    ];
    let mx = rx + ip;
    const my = ry + ch - 14;
    const meta = [r.language, r.commits ? plural(r.commits, 'commit') : '', r.prs ? plural(r.prs, 'PR') : ''].filter(Boolean);
    if (r.language) {
      out.push(`<circle cx="${r2(mx + 5)}" cy="${my - 4}" r="5" fill="${LANG[r.language] ?? p.muted}"/>`);
      mx += 16;
    }
    for (const m of meta) {
      out.push(text(m, { x: mx, y: my, size: 11, fill: p.text }));
      mx += textWidth(m, 11) + 16;
    }
    return out.join('');
  };

  const rows = Math.ceil(repos.length / cols);
  const h = top + 20 + rows * (ch + gap) - gap + 40;
  const body = [
    text('$ ls ~/repos', { x, y: top, size: wide ? 15 : 13, fill: p.accent }),
    ...repos.map(tile),
    text(`Public repos, last ${a.windowDays} days`, { x, y: h - 17, size: 11, fill: p.muted }),
  ].join('\n');
  return svg({ w, h, p, body, title: `Recently active repositories: ${repos.map((r) => r.name).join(', ')}` });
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
