// The Content Security Policy for every way the app is served. Everything runs
// locally, so nothing may be loaded from or sent to other sites. The only
// exceptions are the two modpack sites the mrpack tool downloads mods from.
// Hardcoded copies, keep in sync: docker/nginx/default.conf, public/mini-coi.js
const MODPACK_HOSTS =
  "https://cdn.modrinth.com https://www.curseforge.com https://edge.forgecdn.net https://mediafilez.forgecdn.net";

const CONTENT_SECURITY_POLICY = [
  "default-src 'none'",
  "script-src 'self' 'unsafe-eval' blob:",
  "style-src 'self' 'unsafe-inline' blob: data:",
  "img-src 'self' blob: data:",
  "media-src 'self' blob: data:",
  "font-src 'self' blob: data:",
  `connect-src 'self' blob: data: ${MODPACK_HOSTS}`,
  "worker-src 'self' blob:",
  "frame-src 'self' blob: data:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join("; ");

module.exports = { CONTENT_SECURITY_POLICY };
