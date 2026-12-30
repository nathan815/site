// SVG cards for the GitHub profile README (github.com/nathan815/nathan815).
// Rendered at build time by src/pages/readme/[card].svg.ts from the same data as the site.
//
// GitHub shows these through <img>, so each file has to stand alone: no scripts, no external
// fonts or images, and no page CSS variables. The font is embedded, and colors come per theme.
import fs from 'node:fs';
import path from 'node:path';
import type { AllTime, Calendar, GithubActivity, Streak } from '../data/githubActivity';

// auto follows the browser's color scheme from inside the SVG. The README uses it for the phone cards:
// when a theme is chosen on GitHub, GitHub rewrites every <source> that mentions prefers-color-scheme to
// match always or never, which drops a max-width in the same media query.
export type Theme = 'light' | 'dark' | 'auto';
export type Size = 'wide' | 'narrow'; // narrow is for phones, where a wide card would shrink to unreadable text

interface Palette {
  surface: string; border: string; text: string; muted: string; accent: string;
}

// Same values as src/styles/global.css.
const fixed: Record<'light' | 'dark', Palette> = {
  light: { surface: '#ffffff', border: '#dde2e8', text: '#121820', muted: '#5b6676', accent: '#1f66c1' },
  dark: { surface: '#151a21', border: '#252c36', text: '#e6e9ee', muted: '#8a94a3', accent: '#5aa0e6' },
};
const keys = ['surface', 'border', 'text', 'muted', 'accent'] as const;
const vars = (p: Palette) => keys.map((k) => `--${k}:${p[k]}`).join(';');
const palettes: Record<Theme, Palette> = {
  ...fixed,
  auto: { surface: 'var(--surface)', border: 'var(--border)', text: 'var(--text)', muted: 'var(--muted)', accent: 'var(--accent)' },
};
const autoCss = `:root{${vars(fixed.light)}}@media (prefers-color-scheme:dark){:root{${vars(fixed.dark)}}}\n`;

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
${p === palettes.auto ? autoCss : ''}${css}</style>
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
// Leaves out the contribution graph: GitHub already shows it right below the README.
interface Day { date: string; weekday: number; count: number }

export const calendarDays = (cal: Calendar): Day[] =>
  cal.weeks.flatMap((w) =>
    w.days.flatMap((count, weekday) =>
      count === null ? [] : [{ date: new Date(Date.parse(w.start) + weekday * 864e5).toISOString().slice(0, 10), weekday, count }],
    ),
  );

const DAY = 864e5;
const none: Streak = { days: 0, start: '', end: '' };

// `today` is the date where I live. GitHub's calendar can already be a day ahead of it, and neither
// today nor that extra day is over yet, so an empty one does not end the streak.
// `current` is null when the calendar is too old to tell.
export function streaks(days: Day[], today: string, all?: AllTime | null): { current: Streak | null; longest: Streak } {
  let recent = none, run = none;
  for (const d of days) {
    if (d.count > 0) run = { days: run.days + 1, start: run.start || d.date, end: d.date };
    else if (d.date < today) run = none;
    if (run.days > recent.days) recent = run;
  }
  // The calendar covers one year. A run that reaches its first day may have started earlier, so look
  // for the start in the all-time data. For any other run, the calendar already shows the start.
  const before = all?.latest;
  if (run.days && run.start === days[0].date && before?.days && before.start < run.start && Date.parse(before.end) >= Date.parse(run.start) - DAY) {
    run = { start: before.start, end: run.end, days: Math.round((Date.parse(run.end) - Date.parse(before.start)) / DAY) + 1 };
  }
  // On a tie the earlier streak keeps the record.
  const longest = [all?.longest ?? none, recent, run].reduce((m, k) => (k.days > m.days ? k : m));
  const stale = !days.length || Date.parse(days[days.length - 1].date) < Date.parse(today) - DAY;
  return { current: stale ? null : run, longest };
}

// Adds the year only where it is needed: for older streaks, and for ones that cross New Year.
function range({ days, start, end }: Streak, today: string): string {
  const o: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
  const withYear = { ...o, year: 'numeric' } as const;
  const sameYear = start.slice(0, 4) === end.slice(0, 4);
  const last = date(end, sameYear && end.slice(0, 4) === today.slice(0, 4) ? o : withYear);
  return days === 1 ? last : `${date(start, sameYear ? o : withYear)} – ${last}`;
}

const localToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Detroit' }).format(new Date());

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function statsCard(a: GithubActivity, theme: Theme, size: Size, today = localToday()): string {
  const p = palettes[theme];
  const wide = size === 'wide';
  const w = WIDTH[size], x = PAD[size];
  const days = a.calendar ? calendarDays(a.calendar) : [];
  if (!a.calendar || !days.length) {
    return svg({ w, h: 90, p, title: 'Contribution data is not available right now', body: text('Contribution data is refreshing. Check back soon.', { x, y: 50, size: wide ? 14 : 11.5, fill: p.muted }) });
  }
  const total = a.calendar.total;
  const all = a.allTime?.longest ? a.allTime : null;
  const { current, longest } = streaks(days, today, all);
  const active = days.filter((d) => d.count > 0).length;
  const busiest = days.reduce((m, d) => (d.count > m.count ? d : m));
  const byWeekday = WEEKDAYS.map((_, i) => days.reduce((n, d) => n + (d.weekday === i ? d.count : 0), 0));
  const top = Math.max(...byWeekday);
  const topDay = byWeekday.indexOf(top);
  const through = date(days[days.length - 1].date, { month: 'short', day: 'numeric', year: 'numeric' });
  const busiestDate = date(busiest.date, { month: 'short', day: 'numeric' });
  const activeText = `${plural(active, 'active day')} last year`;
  const busiestText = busiest.count ? `busiest ${busiestDate} (${num(busiest.count)})` : 'busiest day still to come';
  const throughText = `Data through ${through}`;
  const label = (s: string, lx: number, y: number) => text(s, { x: lx, y, size: 12, fill: p.muted });
  const value = (s: string, lx: number, y: number, fs = 13) => text(s, { x: lx, y, size: fs, weight: fs > 13 ? 700 : 500, fill: p.text });
  const line = (x1: number, y1: number, x2: number, y2: number) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${p.border}"/>`;

  // Contributions in the last year and all time. The all-time part is left out until it has been fetched.
  const totals = (ox: number, oy: number) => {
    const c2 = wide ? ox : ox + 190; // second column on phones
    const y2 = wide ? oy + 91 : oy + 32;
    return [
      value(num(total), ox, oy + 32, 38), label('contributions, last year', ox, oy + 54),
      ...(all && all.total >= total ? [value(num(all.total), c2, y2, wide ? 22 : 24), label(`all time, since ${all.since}`, c2, wide ? y2 + 19 : oy + 54)] : []),
    ].join('');
  };

  // Ring: the current streak as a share of the longest one.
  const R = 42, C = 2 * Math.PI * R;
  const share = current && longest.days ? current.days / longest.days : 0;
  const record = current !== null && current.days > 0 && current.start === longest.start;
  const currentText = !current ? 'waiting for fresh data' : current.days ? range(current, today) : 'none right now';
  const longestText = longest.days ? range(longest, today) : 'none yet';
  const count = current ? num(current.days) : '–';
  const rangeSize = (s: string) => (s.length > 22 ? 12 : 13);
  const streakPart = (ox: number, oy: number) => {
    const cx = ox + 47, cy = oy + 59, tx = ox + 114;
    return [
      `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${p.border}" stroke-width="8"/>`,
      share > 0 ? `<circle class="ring" cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${p.accent}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${r2(C * share)} ${r2(C + 10)}" transform="rotate(-90 ${cx} ${cy})"/>` : '',
      text(count, { x: cx, y: cy + 6, size: count.length > 3 ? 20 : 28, weight: 700, fill: p.text, anchor: 'middle' }),
      text(current?.days === 1 ? 'day' : 'days', { x: cx, y: cy + 22, size: 11, fill: p.muted, anchor: 'middle' }),
      label(record ? 'current streak, a new best' : 'current streak', tx, oy + 18), value(currentText, tx, oy + 37, rangeSize(currentText)),
      value(plural(longest.days, 'day'), tx, oy + 78, 22), label(all ? 'longest streak, all time' : 'longest streak, last year', tx, oy + 96), value(longestText, tx, oy + 115, rangeSize(longestText)),
    ].join('');
  };

  // Contributions by weekday; only the top day is highlighted and labeled.
  const weekdayPart = (ox: number, oy: number, pw: number) => {
    const pitch = pw / 7, bw = Math.min(24, pitch - 6), maxH = 62, base = oy + 98;
    return [
      label('by weekday, last year', ox, oy + 12),
      ...byWeekday.map((n, i) => {
        const h = top ? (n / top) * maxH : 0;
        const bx = r2(ox + i * pitch + (pitch - bw) / 2), mid = ox + (i + 0.5) * pitch;
        const r = Math.min(4, h);
        const bar = h ? `<path class="bar" style="animation-delay:${i * 60}ms" d="M${bx} ${base}v${r2(r - h)}q0 ${r2(-r)} ${r2(r)} ${r2(-r)}h${r2(bw - 2 * r)}q${r2(r)} 0 ${r2(r)} ${r2(r)}v${r2(h - r)}z" fill="${p.accent}" fill-opacity="${i === topDay ? 1 : 0.4}"/>` : '';
        return bar
          + (top && i === topDay ? text(num(n), { x: mid, y: base - h - 6, size: 11, weight: 700, fill: p.text, anchor: 'middle' }) : '')
          + text(WEEKDAYS[i].slice(0, 2), { x: mid, y: base + 16, size: 11, fill: top && i === topDay ? p.text : p.muted, anchor: 'middle' });
      }),
      line(ox, base + 0.5, ox + pw, base + 0.5),
    ].join('');
  };

  // Everything is drawn in its final state; the animations only play it in, and only once.
  const css = `.ring{animation:ring 1.2s ease-out}@keyframes ring{from{stroke-dasharray:0 ${r2(C + 10)}}}
.bar{transform-box:fill-box;transform-origin:bottom;animation:bar .6s ease-out backwards}@keyframes bar{from{transform:scaleY(0)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
`;
  const y0 = wide ? 66 : 62;
  const h = wide ? 226 : 492;
  const body = [
    text('$ git log --oneline | stats', { x, y: wide ? 40 : 36, size: wide ? 15 : 13, fill: p.accent }),
    ...(wide
      ? [totals(x, y0), line(222.5, y0, 222.5, y0 + 118), streakPart(250, y0), line(578.5, y0, 578.5, y0 + 118), weekdayPart(606, y0, w - x - 606)]
      : [totals(x, y0), line(x, y0 + 76.5, w - x, y0 + 76.5), streakPart(x, y0 + 96), line(x, y0 + 232.5, w - x, y0 + 232.5), weekdayPart(x, y0 + 248, w - 2 * x)]),
    ...(wide
      ? [text(`${activeText}  ·  ${busiestText}`, { x, y: h - 16, size: 11, fill: p.muted }), text(throughText, { x: w - x, y: h - 16, size: 11, fill: p.muted, anchor: 'end' })]
      : [text(`${activeText} · ${busiestText}`, { x, y: h - 35, size: 11, fill: p.muted }), text(throughText, { x, y: h - 17, size: 11, fill: p.muted })]),
  ].join('\n');
  const spoken = (k: Streak) => plural(k.days, 'day') + (k.days ? ` (${range(k, today)})` : '');
  return svg({
    w, h, p, css, body,
    title: `${num(total)} contributions in the last year on ${plural(active, 'active day')}${all && all.total >= total ? `, ${num(all.total)} all time since ${all.since}` : ''}. Current streak ${current ? spoken(current) : 'unknown'}, longest ${spoken(longest)}. Busiest day ${busiestDate} with ${num(busiest.count)}. By weekday: ${WEEKDAYS.map((d, i) => `${d} ${num(byWeekday[i])}`).join(', ')}.`,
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
