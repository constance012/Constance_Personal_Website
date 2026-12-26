import { defineMiddleware } from 'astro:middleware';

/**
 * Opens every link to another site in a new tab, and says so to screen readers. Works on the finished
 * page, so it also covers the links written in Markdown. YouTube trailers play on the page instead.
 */
export const onRequest = defineMiddleware(async ({ site }, next) => {
  const response = await next();
  if (!response.headers.get('content-type')?.includes('text/html')) return response;

  const html = (await response.text()).replace(
    /<a\b([^>]*\bhref="(https?:\/\/[^"]+)"[^>]*)>(.*?)<\/a>/gs,
    (link, attributes: string, href: string, content: string) =>
      new URL(href).origin === site?.origin || attributes.includes('data-video')
        ? link
        : `<a${attributes} target="_blank" rel="noopener">${content}<span class="visually-hidden"> (opens in a new tab)</span></a>`,
  );
  return new Response(html, response);
});
