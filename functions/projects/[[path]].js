import { canonicalPath, withCanonical } from "../_canonical.js";

export async function onRequest(context) {
  const url = new URL(context.request.url);
  const pathname = url.pathname.replace(/\/$/, "") || "/";

  if (pathname === "/projects.html") {
    return Response.redirect(new URL(`/projects${url.search}`, url.origin), 301);
  }
  if (pathname === "/projects") {
    return context.env.ASSETS.fetch(new URL("/projects.html", url.origin));
  }

  const htmlPath = pathname.endsWith(".html") ? pathname : `${pathname}.html`;
  const asset = await context.env.ASSETS.fetch(new URL(htmlPath, url.origin));
  if (asset.ok) {
    const html = await asset.clone().text();
    if (html.includes('id="projectApp"')) {
      return withCanonical(asset, context.env, canonicalPath(pathname));
    }
  }

  const fallback = await context.env.ASSETS.fetch(new URL("/project.html", url.origin));
  return withCanonical(fallback, context.env, canonicalPath(pathname));
}
