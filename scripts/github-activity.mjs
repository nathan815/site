// Fetches recent public GitHub activity for the site's Activity section and writes
// src/data/github-activity.json. Runs before the build (see netlify.toml).
//
// Env: GITHUB_TOKEN (optional; raises rate limits and enables the official GraphQL calendar),
//      GITHUB_USER (default nathan815), ACTIVITY_WINDOW_DAYS (default 90),
//      ACTIVITY_TIMEOUT_MS (per request, default 15000), SITE_URL (default https://nathancj.com),
//      GITHUB_API_URL (default https://api.github.com), GITHUB_WEB_URL (default https://github.com).
// Each part fails independently. On failure the previous data for that part is kept
// and the build continues. The token is only sent as an Authorization header.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const user = process.env.GITHUB_USER || 'nathan815';
const windowDays = Number(process.env.ACTIVITY_WINDOW_DAYS || 90);
const api = (process.env.GITHUB_API_URL || 'https://api.github.com').replace(/\/$/, '');
const web = (process.env.GITHUB_WEB_URL || 'https://github.com').replace(/\/$/, '');
const token = process.env.GITHUB_TOKEN;
const site = (process.env.SITE_URL || 'https://nathancj.com').replace(/\/$/, '');
const timeoutMs = Number(process.env.ACTIVITY_TIMEOUT_MS || 15000);
const maxRepos = 8;
const exclude = new Set([user, 'pr-reviewer']); // profile README repo and repos hidden from the site
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src/data/github-activity.json');

const headers = {
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
  'User-Agent': 'nathancj-site-build',
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
};

const WEEKDAY_MS = 864e5;
const isoDay = (ms) => new Date(ms).toISOString().slice(0, 10);

// Without a time limit, one server that never answers could hold up the build.
const request = (url, init) => fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });

async function gh(url) {
  const res = await request(url.startsWith('http') ? url : api + url, { headers });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  return res;
}

// Counts commits by the user since a date, paging up to 5 x 100.
async function countCommits(repo, since) {
  let total = 0;
  for (let page = 1; page <= 5; page++) {
    const res = await gh(`/repos/${user}/${repo}/commits?author=${user}&since=${since}&per_page=100&page=${page}`);
    const items = await res.json();
    total += items.length;
    if (items.length < 100) return total;
  }
  return total;
}

async function countPulls(repo, sinceDate) {
  const q = encodeURIComponent(`repo:${user}/${repo} author:${user} type:pr created:>=${sinceDate}`);
  const res = await gh(`/search/issues?q=${q}&per_page=1`);
  return (await res.json()).total_count;
}

async function fetchRepos() {
  const since = new Date(Date.now() - windowDays * 864e5);
  const sinceIso = since.toISOString();
  const sinceDate = sinceIso.slice(0, 10);

  const repos = await (await gh(`/users/${user}/repos?type=owner&sort=pushed&direction=desc&per_page=50`)).json();
  const recent = repos
    .filter((r) => !r.fork && !r.archived && !r.private && !exclude.has(r.name) && new Date(r.pushed_at) >= since)
    .slice(0, maxRepos);

  const rows = [];
  for (const r of recent) {
    const [commits, prs] = await Promise.all([countCommits(r.name, sinceIso), countPulls(r.name, sinceDate)]);
    rows.push({
      name: r.name,
      description: r.description || '',
      language: r.language || '',
      url: r.html_url,
      stars: r.stargazers_count,
      pushedAt: r.pushed_at,
      commits,
      prs,
    });
  }
  rows.sort((a, b) => b.commits + b.prs * 3 - (a.commits + a.prs * 3));
  return rows;
}

async function graphql(query, variables) {
  const res = await request(`${api}/graphql`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for graphql`);
  const body = await res.json();
  if (body.errors?.length) throw new Error(`graphql: ${body.errors[0].message}`);
  return body.data;
}

// The contribution calendar is only available from the GraphQL API, which needs a token.
// It holds per-day counts only (no repo names), so it is safe to publish.
async function fetchCalendar() {
  const to = new Date();
  const from = new Date(to.getTime() - 364 * 864e5);
  const query = `query($login:String!,$from:DateTime!,$to:DateTime!){user(login:$login){contributionsCollection(from:$from,to:$to){contributionCalendar{totalContributions weeks{firstDay contributionDays{date weekday contributionCount}}}}}}`;
  const data = await graphql(query, { login: user, from: from.toISOString(), to: to.toISOString() });
  const cal = data?.user?.contributionsCollection?.contributionCalendar;
  if (!cal) throw new Error('graphql: no contribution calendar in response');
  return {
    total: cal.totalContributions,
    weeks: cal.weeks.map((w) => {
      const days = Array(7).fill(null); // index = weekday (0 = Sunday); null = outside the range
      for (const d of w.contributionDays) days[d.weekday] = d.contributionCount;
      return { start: w.firstDay, days };
    }),
  };
}

// Tokenless fallback: the public profile serves the same calendar as an HTML fragment.
// This is not an official API, so the parser is strict and any surprise is treated as a failure.
async function fetchPublicDays(query = '') {
  const res = await request(`${web}/users/${user}/contributions${query}`, {
    headers: { 'User-Agent': headers['User-Agent'], Accept: 'text/html' },
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for the profile calendar`);
  const html = await res.text();

  const today = isoDay(Date.now());
  const counts = new Map(); // YYYY-MM-DD -> count
  for (const cell of html.matchAll(/<td\b[^>]*\bdata-date="(\d{4}-\d{2}-\d{2})"[^>]*\bid="([^"]+)"[^>]*>/g)) {
    const [, date, id] = cell;
    if (date > today) continue;
    const tip = html.match(new RegExp(`<tool-tip\\b[^>]*\\bfor="${id}"[^>]*>\\s*([^<]*?)\\s*</tool-tip>`))?.[1] ?? '';
    const n = /^No contributions/i.test(tip) ? 0 : Number((tip.match(/^([\d,]+) contribution/i) ?? [])[1]?.replace(/,/g, ''));
    if (!Number.isFinite(n)) throw new Error(`profile calendar has no readable count for ${date}; the page layout may have changed`);
    counts.set(date, n);
  }
  return counts;
}

// A missing day would lower the total and break a streak, so every day has to be there.
// Today itself may be absent, depending on the time zone GitHub uses.
function assertComplete(counts, from, to) {
  const end = Math.min(Date.parse(to), Date.parse(isoDay(Date.now())) - WEEKDAY_MS);
  for (let t = Date.parse(from); t <= end; t += WEEKDAY_MS) {
    if (!counts.has(isoDay(t))) throw new Error(`calendar is missing ${isoDay(t)}`);
  }
}

async function fetchCalendarPublic() {
  const counts = await fetchPublicDays();
  if (counts.size < 300) throw new Error(`profile calendar has only ${counts.size} days; the page layout may have changed`);
  assertComplete(counts, [...counts.keys()].sort()[0], isoDay(Date.now()));
  const byWeek = new Map();
  let total = 0;
  for (const [date, n] of [...counts].sort()) {
    const d = new Date(`${date}T00:00:00Z`);
    const weekday = d.getUTCDay();
    const start = new Date(d.getTime() - weekday * WEEKDAY_MS).toISOString().slice(0, 10);
    if (!byWeek.has(start)) byWeek.set(start, Array(7).fill(null));
    byWeek.get(start)[weekday] = n;
    total += n;
  }
  return { total, weeks: [...byWeek].map(([start, days]) => ({ start, days })) };
}

// Longest and most recent runs of consecutive days with contributions, from a complete day map.
function streaks(counts) {
  let longest = { days: 0, start: '', end: '' };
  let latest = longest;
  let open = false;
  for (const [date, n] of [...counts].sort()) {
    if (n > 0) {
      latest = open ? { ...latest, days: latest.days + 1, end: date } : { days: 1, start: date, end: date };
      if (latest.days > longest.days) longest = latest;
    }
    open = n > 0;
  }
  return { longest, latest };
}

// All-time total and streaks, from one calendar per year since the account was created.
// All years must be complete, so partial numbers are never published.
async function fetchAllTime() {
  const { created_at } = await (await gh(`/users/${user}`)).json();
  const since = new Date(created_at).getUTCFullYear();
  const thisYear = new Date().getUTCFullYear();
  if (!(since >= 2007 && since <= thisYear)) throw new Error(`unexpected account creation date ${created_at}`);
  const years = Array.from({ length: thisYear - since + 1 }, (_, i) => since + i);
  const summary = (counts) => {
    assertComplete(counts, `${since}-01-01`, `${thisYear}-12-31`);
    return { total: [...counts.values()].reduce((a, b) => a + b, 0), since, ...streaks(counts) };
  };

  if (token) {
    try {
      const parts = years.map((y) => `y${y}:contributionsCollection(from:"${y}-01-01T00:00:00Z",to:"${y}-12-31T23:59:59Z"){contributionCalendar{weeks{contributionDays{date contributionCount}}}}`);
      const data = await graphql(`query($login:String!){user(login:$login){${parts.join(' ')}}}`, { login: user });
      const today = isoDay(Date.now());
      const days = years.flatMap((y) => data.user[`y${y}`].contributionCalendar.weeks.flatMap((w) => w.contributionDays));
      return summary(new Map(days.filter((d) => d.date <= today).map((d) => [d.date, d.contributionCount])));
    } catch (e) {
      console.warn(`github-activity: GraphQL all-time data failed (${e.message}); trying the public profile`);
    }
  }
  const counts = new Map();
  for (const y of years) {
    for (const [date, n] of await fetchPublicDays(`?from=${y}-01-01&to=${y}-12-31`)) counts.set(date, n);
  }
  return summary(counts);
}

// Data to fall back on. Netlify builds start from the committed file, which can be months old,
// so the copy published by the last deploy is used when it is newer.
async function readExisting() {
  let local = {};
  try {
    local = JSON.parse(fs.readFileSync(out, 'utf8'));
  } catch {}
  try {
    const res = await request(`${site}/readme/activity.json`);
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
    const live = await res.json();
    if (live.user === user && Array.isArray(live.repos) && live.generatedAt > (local.generatedAt ?? '')) return live;
  } catch (e) {
    console.warn(`github-activity: no data from the last deploy (${e.message}); falling back to the committed file if needed`);
  }
  return local;
}

async function main() {
  const prev = await readExisting();
  let repos = prev.repos;
  let calendar = prev.calendar ?? null;
  let allTime = prev.allTime ?? null;
  let changed = false;

  try {
    repos = await fetchRepos();
    changed = true;
  } catch (e) {
    console.warn(`github-activity: repos skipped (${e.message}); keeping existing data`);
  }

  let fresh = null;
  if (token) {
    try {
      fresh = await fetchCalendar();
    } catch (e) {
      console.warn(`github-activity: GraphQL calendar failed (${e.message}); trying the public profile`);
    }
  }
  if (!fresh) {
    try {
      fresh = await fetchCalendarPublic();
    } catch (e) {
      console.warn(`github-activity: calendar skipped (${e.message}); keeping existing data`);
    }
  }
  if (fresh) {
    calendar = fresh;
    changed = true;
  }

  try {
    allTime = await fetchAllTime();
    changed = true;
  } catch (e) {
    console.warn(`github-activity: all-time data skipped (${e.message}); keeping existing data`);
  }

  if (!changed) {
    if (prev.generatedAt) fs.writeFileSync(out, JSON.stringify(prev, null, 2) + '\n');
    return;
  }
  const rows = repos ?? [];
  const data = {
    generatedAt: new Date().toISOString(),
    user,
    windowDays,
    totals: {
      repos: rows.length,
      commits: rows.every((r) => r.commits != null) ? rows.reduce((s, r) => s + r.commits, 0) : null,
      prs: rows.every((r) => r.prs != null) ? rows.reduce((s, r) => s + r.prs, 0) : null,
    },
    repos: rows,
    calendar,
    allTime,
  };
  fs.writeFileSync(out, JSON.stringify(data, null, 2) + '\n');
  console.log(`github-activity: wrote ${rows.length} repos${calendar ? `, ${calendar.total} contributions in ${calendar.weeks.length} weeks` : ''}${allTime ? `, ${allTime.total} all time` : ''}`);
}

main().catch((e) => {
  console.warn(`github-activity: skipped (${e.message}); keeping existing data`);
});
