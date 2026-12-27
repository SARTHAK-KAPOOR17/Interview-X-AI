/** The version the code editor loads. A test compares it with the installed loader. */
export const EDITOR_CDN = "https://cdn.jsdelivr.net/npm/monaco-editor@0.55.1/";

/**
 * What a page may load and talk to. Pages are prepared when the app is built, so their inline scripts cannot carry a
 * number that changes with every visit. Instead, scripts written into HTML attributes are off, and script files may
 * only come from this site and from one version of the code editor.
 */
export function contentPolicy({ supabaseUrl = "", development = false, mayEval = false }: { supabaseUrl?: string; development?: boolean; mayEval?: boolean } = {}) {
  const data = URL.canParse(supabaseUrl) ? new URL(supabaseUrl) : null;
  const dataHosts = data ? ` ${data.origin} ${data.origin.replace(/^http/, "ws")}` : "";
  return Object.entries({
    "default-src": "'self'",
    // React uses eval while developing. WebAssembly runs Python and finds the face in the camera picture.
    "script-src": `'self' 'unsafe-inline' ${mayEval || development ? "'unsafe-eval'" : "'wasm-unsafe-eval'"} ${EDITOR_CDN}`,
    "script-src-attr": "'none'",
    "style-src": `'self' 'unsafe-inline' ${EDITOR_CDN}`,
    "font-src": `'self' data: ${EDITOR_CDN}`,
    "img-src": "'self' data: blob:",
    "media-src": "'self' blob:",
    "worker-src": "'self' blob:",
    // Sign-in and data (Supabase), voice (Gemini) and the moving face (Simli, LiveKit).
    "connect-src": `'self' blob: data:${development ? " ws:" : ""} ${EDITOR_CDN}${dataHosts} https://generativelanguage.googleapis.com wss://generativelanguage.googleapis.com https://api.simli.ai wss://api.simli.ai https://*.livekit.cloud wss://*.livekit.cloud`,
    "object-src": "'none'",
    "base-uri": "'self'",
    "form-action": "'self'",
    "frame-ancestors": "'none'",
  }).map(([name, value]) => `${name} ${value}`).join("; ");
}

export function securityHeaders(options: Parameters<typeof contentPolicy>[0] = {}) {
  return Object.entries({
    "Content-Security-Policy": contentPolicy(options),
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(self), microphone=(self), display-capture=(), geolocation=(), payment=(), usb=()",
    "Cross-Origin-Opener-Policy": "same-origin",
    // Browsers follow this only when the page came over HTTPS, so it changes nothing on a local address.
    "Strict-Transport-Security": "max-age=31536000",
  }).map(([key, value]) => ({ key, value }));
}
