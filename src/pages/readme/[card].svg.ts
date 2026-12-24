// Serves the profile README graphics as static files: /readme/<card>-<size>-<theme>.svg
// and /readme/link-<name>-<theme>.svg. The README links to these URLs, so keep them stable.
import type { APIRoute } from 'astro';
import { githubActivity } from '../../data/githubActivity';
import { contacts, experience, profile } from '../../data/site';
import { contributionsCard, headerCard, linkButton, reposCard, type LinkData, type Size, type Theme } from '../../readme/cards';

const themes: Theme[] = ['light', 'dark'];
const sizes: Size[] = ['wide', 'narrow'];

const header = {
  name: profile.name,
  role: profile.role,
  org: experience[0].org.split(' · ')[0],
  location: profile.location,
  taglines: profile.taglines,
};
const cards: Record<string, (t: Theme, s: Size) => string> = {
  header: (t, s) => headerCard(header, t, s),
  contributions: (t, s) => contributionsCard(githubActivity, t, s),
  repos: (t, s) => reposCard(githubActivity, t, s),
};

const contact = (label: string): LinkData => {
  const c = contacts.find((k) => k.label === label);
  if (!c) throw new Error(`readme: no "${label}" entry in contacts (src/data/site.ts)`);
  return c;
};
const links: Record<string, LinkData> = {
  site: {
    label: 'nathancj.com', viewBox: '0 0 24 24', color: 'var(--accent)', stroke: true,
    svg: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2c5.5 5.8 5.5 14.2 0 20c-5.5-5.8-5.5-14.2 0-20"/>',
  },
  linkedin: contact('LinkedIn'),
  stackoverflow: contact('Stack Overflow'),
  devto: {
    label: 'dev.to', viewBox: '0 0 24 24', color: 'var(--text)',
    svg: '<path d="M7.42 10.05c-.18-.16-.46-.23-.84-.23H6l.02 2.44.04 2.45.56-.02c.41 0 .63-.07.83-.26.24-.24.26-.36.26-2.2 0-1.91-.02-1.96-.29-2.18zM0 4.94v14.12h24V4.94H0zM8.56 15.3c-.44.58-1.06.77-2.53.77H4.71V8.53h1.4c1.67 0 2.16.18 2.6.9.27.43.29.6.32 2.57.05 2.23-.02 2.73-.47 3.3zm5.09-5.47h-2.47v1.77h1.52v1.28l-.72.04-.75.03v1.77l1.22.03 1.2.04v1.28h-1.6c-1.53 0-1.6-.01-1.87-.3l-.3-.28v-3.16c0-3.02.01-3.18.25-3.48.23-.31.25-.31 1.88-.31h1.64v1.3zm4.68 5.45c-.17.43-.64.79-1 .79-.18 0-.45-.15-.67-.39-.32-.32-.45-.63-.82-2.08l-.9-3.39-.45-1.67h.76c.4 0 .75.02.75.05 0 .06 1.16 4.54 1.26 4.83.04.15.32-.7.73-2.3l.66-2.52.74-.04c.4-.02.73 0 .73.04 0 .14-1.67 6.38-1.8 6.68z"/>',
  },
};

export const getStaticPaths = () => [
  ...Object.entries(cards).flatMap(([name, render]) =>
    sizes.flatMap((s) => themes.map((t) => ({ params: { card: `${name}-${s}-${t}` }, props: { svg: render(t, s) } }))),
  ),
  ...Object.entries(links).flatMap(([name, link]) => themes.map((t) => ({ params: { card: `link-${name}-${t}` }, props: { svg: linkButton(link, t) } }))),
];

export const GET: APIRoute = ({ props }) => new Response(props.svg, { headers: { 'Content-Type': 'image/svg+xml; charset=utf-8' } });
