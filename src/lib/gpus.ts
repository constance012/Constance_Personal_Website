import { getCollection, getEntry } from 'astro:content';

/** Every card with its text, newest first. A card without a text yet still has its details. */
export async function getGpus() {
  const cards = await Promise.all(
    (await getCollection('gpus')).map(async ({ id, data }) => {
      const story = await getEntry('gpuStories', id);
      const name = `${data.brand} ${story?.data.name ?? data.model}`;
      const variant = story?.data.variant ?? data.variant;
      return {
        id,
        data,
        story,
        name,
        variant,
        summary: story?.data.summary ?? [name, variant].filter(Boolean).join(' '),
        year: story?.data.releaseYear,
      };
    }),
  );
  return cards.sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || a.name.localeCompare(b.name));
}
