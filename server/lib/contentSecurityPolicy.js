/**
 * Content-Security-Policy for every page. It limits what a page may load or run, so even if harmful
 * text ever reached a page, the browser would refuse to run scripts from anywhere but this site.
 *
 * What the site loads from elsewhere:
 * - Google Fonts (stylesheet and font files);
 * - the Google Maps venue preview (iframe);
 * - YouTube's player and its script, for a song given as a YouTube link (played out of sight as background music);
 * - photos and music from Cloudinary, or any https address entered in the admin panel;
 * - photo and music uploads from the admin panel straight to Cloudinary's upload API.
 */
export function buildContentSecurityPolicy({ development = false, frameAncestors = "'self'" } = {}) {
  const directives = {
    'default-src': ["'self'"],
    // YouTube's IFrame Player API (iframe_api and the script it loads), for YouTube song links.
    'script-src': ["'self'", 'https://www.youtube.com'],
    // Inline styles: the boot splash in index.html, and styles that Vite injects during development.
    'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
    'font-src': ["'self'", 'https://fonts.gstatic.com'],
    'img-src': ["'self'", 'data:', 'blob:', 'https:'],
    'media-src': ["'self'", 'blob:', 'https:'],
    // The development server's hot reload talks over a WebSocket.
    'connect-src': ["'self'", 'https://api.cloudinary.com', ...(development ? ['ws:', 'wss:'] : [])],
    'frame-src': ['https://google.com', 'https://*.google.com', 'https://www.youtube-nocookie.com'],
    'frame-ancestors': [frameAncestors],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
  }
  return Object.entries(directives)
    .map(([name, values]) => `${name} ${values.join(' ')}`)
    .join('; ')
}
