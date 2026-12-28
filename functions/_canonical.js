export function officialOrigin(env) {
  return String(env?.SITE_URL || "https://wodyannajran.com").trim().replace(/\/$/, "");
}

export function canonicalPath(pathname) {
  let path = String(pathname || "/").replace(/\/$/, "") || "/";
  if (path === "/index" || path === "/index.html") return "/";
  if (path.endsWith(".html")) path = path.slice(0, -5) || "/";
  return path;
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

export async function withCanonical(response, env, path) {
  const type = response.headers.get("content-type") || "";
  if (!type.includes("text/html")) return response;

  const canonical = escapeHtml(`${officialOrigin(env)}${path}`);
  let html = await response.text();
  html = html
    .replace(/<link\s+rel=["']canonical["'][^>]*>/gi, "")
    .replace(/<meta\s+property=["']og:url["'][^>]*>/gi, "")
    .replace(/<meta\s+name=["']twitter:url["'][^>]*>/gi, "");

  const tags = [
    `<link rel="canonical" href="${canonical}" />`,
    `<meta property="og:url" content="${canonical}" />`,
    `<meta name="twitter:url" content="${canonical}" />`,
  ].join("\n  ");

  if (/<meta name="viewport"[^>]*>/i.test(html)) {
    html = html.replace(/<meta name="viewport"[^>]*>/i, (match) => `${match}\n  ${tags}`);
  } else {
    html = html.replace(/<head[^>]*>/i, (match) => `${match}\n  ${tags}`);
  }

  const headers = new Headers(response.headers);
  headers.delete("content-length");
  headers.delete("etag");
  return new Response(html, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
