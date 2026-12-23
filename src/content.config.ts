// The fields every game and GPU file must have. A missing or misspelled field stops the build.
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const games = defineCollection({
  loader: glob({ base: './src/content/games', pattern: '**/*.md' }),
  schema: ({ image }) =>
    z.strictObject({
      title: z.string(),
      summary: z.string(),
      year: z.number().int(),
      engine: z.string(),
      role: z.string(),
      teamSize: z.number().int().positive(),
      platforms: z.string(),
      event: z.string().optional(),
      cover: image(),
      trailer: z.url().optional(),
      playUrl: z.url().optional(),
      codeUrl: z.url().optional(),
      featured: z.boolean().default(false),
    }),
});

const gpus = defineCollection({
  loader: glob({ base: './src/content/gpus', pattern: '**/*.md' }),
  schema: ({ image }) =>
    z.strictObject({
      model: z.string(),
      brand: z.string(),
      variant: z.string().optional(),
      chipMaker: z.enum(['NVIDIA', 'AMD', 'Intel', 'Other']),
      releaseYear: z.number().int(),
      vram: z.string(),
      condition: z.string().optional(),
      photos: z.array(image()).min(1),
    }),
});

export const collections = { games, gpus };
