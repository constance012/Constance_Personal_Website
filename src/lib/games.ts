import { getCollection } from 'astro:content';

/** Every game: featured ones in their chosen order, then the rest, newest first. */
export async function getGames() {
  const games = await getCollection('games');
  const position = (game: (typeof games)[number]) => game.data.featured ?? Number.MAX_SAFE_INTEGER;
  return games.sort((a, b) => position(a) - position(b) || b.data.year - a.data.year);
}

/** "Play on itch.io", "Get it on Google Play" and so on, from a game's link. */
export function playLabel(url: string) {
  const { hostname } = new URL(url);
  if (hostname.endsWith('itch.io')) return 'Play on itch.io';
  if (hostname === 'apps.apple.com') return 'Get it on the App Store';
  if (hostname === 'play.google.com') return 'Get it on Google Play';
  return `Play on ${hostname}`;
}

/** The video ID of a YouTube link, or undefined for any other link. */
export function youtubeId(url: string) {
  const { hostname, pathname, searchParams } = new URL(url);
  if (hostname === 'youtu.be') return pathname.slice(1);
  if (/(^|\.)youtube\.com$/.test(hostname)) return searchParams.get('v') ?? undefined;
}
