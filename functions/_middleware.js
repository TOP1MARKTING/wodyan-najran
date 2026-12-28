import { officialOrigin } from "./_canonical.js";

const OFFICIAL_HOSTS = new Set(["wodyannajran.com", "www.wodyannajran.com"]);
const LEGACY_HOSTS = new Set([
  "wodyan-najran.web.app",
  "wodyan-najran.firebaseapp.com",
  "wodyan-najran.vercel.app",
]);

function cleanHtmlPath(pathname) {
  let path = String(pathname || "/");
  if (path === "/index.html" || path === "/index") return "/";
  if (path.endsWith(".html")) path = path.slice(0, -5) || "/";
  return path;
}

export async function onRequest(context) {
  const url = new URL(context.request.url);
  const host = url.hostname.toLowerCase();

  if (LEGACY_HOSTS.has(host)) {
    const target = new URL(`${url.pathname}${url.search}`, `${officialOrigin(context.env)}/`);
    return Response.redirect(target.toString(), 301);
  }

  if (url.pathname.endsWith(".html")) {
    const clean = new URL(url);
    clean.pathname = cleanHtmlPath(url.pathname);
    return Response.redirect(clean.toString(), 301);
  }

  const response = await context.next();
  if (OFFICIAL_HOSTS.has(host)) return response;

  const headers = new Headers(response.headers);
  headers.set("X-Robots-Tag", "noindex, nofollow");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
