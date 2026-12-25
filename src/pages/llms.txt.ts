import type { APIRoute } from 'astro';
import { getPortfolioProjects } from '../lib/portfolio.js';
import { buildLlmsIndex } from '../lib/profil-ia.js';

// Sommaire du profil pour les agents IA (convention llms.txt).
export const GET: APIRoute = async ({ site }) =>
  new Response(buildLlmsIndex(await getPortfolioProjects(), site), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
