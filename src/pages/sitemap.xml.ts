// Lists every page for search engines. New pages, games and graphics cards are added by themselves.
import type { APIRoute } from 'astro';
import { getGames } from '../lib/games';
import { getGpus } from '../lib/gpus';

const ordinaryPages = Object.keys(import.meta.glob('./**/*.astro'))
  .filter((file) => !file.includes('[') && file !== './404.astro')
  .map((file) => file.replace(/^\.\/|(index)?\.astro$/g, '').replace(/([^/])$/, '$1/'));

export const GET: APIRoute = async ({ site }) => {
  const paths = [
    ...ordinaryPages,
    ...(await getGames()).map(({ id }) => `games/${id}/`),
    ...(await getGpus()).map(({ id }) => `gpus/${id}/`),
  ];
  const urls = paths.map((path) => `  <url><loc>${new URL(path, site)}</loc></url>`).join('\n');
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
};
