/**
 * Freebuff Sites worker for Wildkin.
 *
 * The game is a static Vite build. Every request is served from the site's
 * static assets (env.ASSETS), including `sw.js`, the manifest, icons, fonts,
 * and `index.html` for client-side routes.
 */
export default {
  async fetch(request, env) {
    if (env && env.ASSETS && typeof env.ASSETS.fetch === 'function') {
      return env.ASSETS.fetch(request);
    }
    return new Response('Wildkin assets are not available.', { status: 503 });
  },
};
