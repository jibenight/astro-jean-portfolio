import type { APIRoute } from 'astro';
import { getPortfolioProjects } from '../lib/portfolio.js';
import { buildLlmsFull } from '../lib/profil-ia.js';

// Profil complet en Markdown, lisible par un agent IA en une seule requête.
export const GET: APIRoute = async ({ site }) =>
  new Response(buildLlmsFull(await getPortfolioProjects(), site), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
