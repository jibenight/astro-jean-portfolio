import type { APIRoute } from 'astro';
import { getPortfolioProjects } from '../../lib/portfolio.js';
import { buildLlmsEnglish } from '../../lib/profil-ia-en.js';

// Profil complet en anglais pour les agents IA.
export const GET: APIRoute = async ({ site }) =>
  new Response(buildLlmsEnglish(await getPortfolioProjects('en'), site), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
