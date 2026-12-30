# nathancj.com

[![Netlify Status](https://api.netlify.com/api/v1/badges/51bcef1d-cbb6-4ccf-ada6-7c95028a5adb/deploy-status)](https://app.netlify.com/projects/nathanieljohnson/deploys)
[![Deploy worker](https://github.com/nathan815/site/actions/workflows/deploy-worker.yml/badge.svg)](https://github.com/nathan815/site/actions/workflows/deploy-worker.yml)
[![Astro](https://img.shields.io/badge/Astro-7-BC52EE?logo=astro&logoColor=white)](https://astro.build)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Website](https://img.shields.io/website?url=https%3A%2F%2Fnathancj.com&label=nathancj.com)](https://nathancj.com)

Personal site built with [Astro](https://astro.build) + Tailwind CSS v4. Hosted on Netlify (`nathancj.com`; `nathanieljohnson.me` redirects here via `netlify.toml`).

## Develop
```sh
npm install
npm run dev      # http://localhost:4321
npm run build    # static output in dist/
npm run check    # type check
```

## Editing content
All copy lives in `src/data/site.ts`. Items marked `TODO` are placeholders.

## Activity section
Shows a contribution heatmap, a weekly contributions bar chart, and recently active public repos with descriptions and commit and PR counts. `scripts/github-activity.mjs` fetches the data at build time (see `netlify.toml`) and writes `src/data/github-activity.json`. Run it locally with `npm run activity`.

- **Repos and counts:** public REST API, no token needed. A token only raises rate limits.
- **Contribution calendar:** with `GITHUB_TOKEN` set it uses the official GraphQL API (a read-only token with access to public data is enough). Without one it falls back to the public profile page's calendar, which is unofficial and may break if GitHub changes the page.
- **All-time total and longest streak:** taken from the same calendar for each year since the account was created. They only show on the profile stats card.
- **Failure:** each part fails on its own and the build continues with earlier data: the copy the last deploy published at `/readme/activity.json`, or the committed file if that is newer or the site cannot be reached. Until the first successful run the graphs are hidden.
- **Freshness:** the data only updates when the site builds. `.github/workflows/daily-rebuild.yml` triggers a Netlify build every day through a build hook.

The work activity charts (commits, PRs and AI sessions from a separate collector) are hidden until that project exists. See [issue 13](https://github.com/nathan815/site/issues/13).

## GitHub profile graphics
The images in the [profile README](https://github.com/nathan815/nathan815) are static SVGs built by this site from `src/data/site.ts` and the activity data above, so the daily rebuild refreshes them too. Drawing code is in `src/readme/cards.ts`, routes in `src/pages/readme/[card].svg.ts`.

- **Cards:** `/readme/{header,stats}-{wide,narrow}-{light,dark,auto}.svg`. The README picks one with `<picture>`; `narrow` is for phones. Never put `max-width` and `prefers-color-scheme` in the same `<source>`: when a theme is chosen on GitHub, it drops the width part. The phone cards use `auto`, which switches color inside the SVG.
- **Link buttons:** `/readme/link-{site,linkedin,stackoverflow,devto}-{light,dark}.svg`.
- **Keep the URLs stable:** the README points at them. GitHub proxies and caches the images, so changes can take a while to show.

## Backend (optional)
A small Cloudflare Worker in `worker/` powers the terminal's live `status` and `ping` commands. See `worker/README.md`. Set `PUBLIC_API_URL` at build time to enable it. An earlier Go and Azure Container Apps version is documented for reference in `docs/azure-container-apps.md`.

## Analytics
Cloudflare Web Analytics (free, cookie-free). It loads only when `PUBLIC_ANALYTICS_TOKEN` is set as a build variable, so nothing tracks until you add the token in Netlify.

## Keyboard
`Cmd/Ctrl+K` command palette, `` ` `` mini terminal.
