// The fields every game and GPU file must have. A missing or misspelled field stops the build.
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/** The sections of the games page, in the order they appear. */
export const gameSections = ['Uplive', 'Personal'] as const;

const games = defineCollection({
  loader: glob({ base: './src/content/games', pattern: '**/*.md' }),
  schema: ({ image }) =>
    z.strictObject({
      title: z.string(),
      summary: z.string(),
      year: z.number().int(),
      engine: z.string(),
      role: z.string(),
      /** A number, or text such as "About 15". */
      teamSize: z.union([z.number().int().positive(), z.string()]),
      platforms: z.string(),
      /** The game jam or the employer it was made for. */
      madeFor: z.string().optional(),
      section: z.enum(gameSections),
      cover: image(),
      screenshots: z.array(z.strictObject({ image: image(), alt: z.string() })).min(1),
      /** A YouTube link plays on the page. Any other link opens in its own page. */
      trailer: z.url().optional(),
      playUrl: z.union([z.url(), z.array(z.url()).min(1)]).optional(),
      /** The game's submission page on the jam's site. */
      jamUrl: z.url().optional(),
      codeUrl: z.url().optional(),
      /** Position among the featured games, which come first. 1 also appears on the home page. */
      featured: z.number().int().positive().optional(),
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
