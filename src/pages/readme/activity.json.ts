// The data behind this build. scripts/github-activity.mjs falls back to it when GitHub cannot be reached.
import type { APIRoute } from 'astro';
import { githubActivity } from '../../data/githubActivity';

export const GET: APIRoute = () => new Response(JSON.stringify(githubActivity), { headers: { 'Content-Type': 'application/json' } });
