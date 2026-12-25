import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const workflow = z.array(z.object({ title: z.string(), text: z.string() }));

// Traduction anglaise d’une fiche. Un champ absent reste celui de la fiche.
const english = z.object({
  title: z.string().optional(),
  alt: z.string().optional(),
  creation: z.string().optional(),
  summary: z.string().optional(),
  role: z.string().optional(),
  challenge: z.string().optional(),
  solution: z.string().optional(),
  workflow: workflow.optional(),
  results: z.array(z.string()).optional(),
  testimonial: z.string().optional(),
});

const portfolio = defineCollection({
  loader: glob({
    pattern: '**/*.md',
    base: './src/content/portfolio',
  }),
  schema: z.object({
    title: z.string(),
    alt: z.string(),
    image: z.string(),
    creation: z.string(),
    summary: z.string().optional(),
    role: z.string().optional(),
    challenge: z.string().optional(),
    solution: z.string().optional(),
    workflow: workflow.default([]),
    results: z.array(z.string()).default([]),
    testimonial: z.string().optional(),
    date: z.string(),
    href: z.url(),
    logos: z.array(z.string()).default([]),
    category: z
      .enum(['Agents IA', 'Custom build', 'WordPress', 'Ghost / Headless'])
      .optional(),
    featured: z.boolean().default(false),
    status: z.enum(['online', 'archived']).default('online'),
    github: z.url().optional(),
    en: english.nullish(),
  }),
});

export const collections = { portfolio };
