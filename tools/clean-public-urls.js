const fs = require("fs");
const path = require("path");
const ROOT = process.cwd();

function edit(rel, pairs) {
  const file = path.join(ROOT, rel);
  let text = fs.readFileSync(file, "utf8");
  for (const [from, to] of pairs) {
    if (!text.includes(from)) throw new Error(`missing in ${rel}: ${from}`);
    text = text.split(from).join(to);
  }
  fs.writeFileSync(file, text, "utf8");
}

function cleanPageUrl(value) {
  const raw = String(value || "");
  const cut = raw.search(/[?#]/);
  const base = cut === -1 ? raw : raw.slice(0, cut);
  const rest = cut === -1 ? "" : raw.slice(cut);
  let next = base;
  if (/^https:\/\/wodyannajran\.com\/index\.html$/i.test(base)) next = "https://wodyannajran.com/";
  else if (/^https:\/\/wodyannajran\.com\/((?:about|services|projects|contact|testimonials|admin)|(?:services|projects)\/[A-Za-z0-9._-]+)\.html$/i.test(base)) next = base.replace(/\.html$/i, "");
  else if (/^\/?index\.html$/i.test(base)) next = "/";
  else if (/^\/?((?:about|services|projects|contact|testimonials|admin)|(?:services|projects)\/[A-Za-z0-9._-]+)\.html$/i.test(base)) {
    next = `/${base.replace(/^\//, "").replace(/\.html$/i, "")}`;
  }
  return `${next}${rest}`;
}

function rewriteHtml(html) {
  return html
    .replace(/\b(href|content)=(")([^"]+)\2/gi, (all, attr, quote, value) => {
      if (!/\.html(?:[?#]|$)/i.test(value)) return all;
      return `${attr}=${quote}${cleanPageUrl(value)}${quote}`;
    })
    .replaceAll("js/main.js?v=contactwa1", "js/main.js?v=cleanurl1")
    .replaceAll("js/content.js?v=static1", "js/content.js?v=cleanurl1");
}

const htmlFiles = ["index.html", "about.html", "services.html", "projects.html", "project.html", "testimonials.html", "contact.html", "admin.html"];
for (const name of fs.readdirSync(path.join(ROOT, "services"))) {
  if (name.endsWith(".html")) htmlFiles.push(path.join("services", name));
}
for (const rel of htmlFiles) {
  const file = path.join(ROOT, rel);
  fs.writeFileSync(file, rewriteHtml(fs.readFileSync(file, "utf8")), "utf8");
}

const pagesPath = path.join(ROOT, "data", "pages.json");
const pages = JSON.parse(fs.readFileSync(pagesPath, "utf8"));
for (const page of pages) {
  if (typeof page.path === "string" && page.path.endsWith(".html")) page.path = page.path.replace(/\.html$/, "");
  if (typeof page.canonicalPath === "string" && page.canonicalPath.endsWith(".html")) page.canonicalPath = page.canonicalPath.replace(/\.html$/, "");
}
fs.writeFileSync(pagesPath, `${JSON.stringify(pages, null, 2)}\n`, "utf8");

edit("tools/render-content.js", [
  ["return `/projects/${encodeURIComponent(id)}.html`;", "return `/projects/${encodeURIComponent(id)}`;"],
  ['href="/projects.html"', 'href="/projects"'],
  ['href="/contact.html"', 'href="/contact"'],
]);
edit("js/content.js", [
  ["const projectUrl = (id) => `/projects/${encodeURIComponent(id)}.html`;", "const projectUrl = (id) => `/projects/${encodeURIComponent(id)}`;"],
  ['href="/projects.html"', 'href="/projects"'],
  ['href="/contact.html"', 'href="/contact"'],
]);
edit("js/main.js", [
  ['href="/admin.html"', 'href="/admin"'],
  ['href="/contact.html"', 'href="/contact"'],
]);
edit("seo.js", [
  ['href="/contact.html"', 'href="/contact"'],
  ['lines.push("Disallow: /admin.html", "Disallow: /api/", "Disallow: /data/admin.json");', 'lines.push("Disallow: /admin", "Disallow: /admin.html", "Disallow: /api/", "Disallow: /data/admin.json");'],
]);
edit("tools/build-service-pages.js", [
  ["href=\"/services/${item.slug}.html\"", "href=\"/services/${item.slug}\""],
  ["const url = `${BASE}/services/${service.slug}.html`;", "const url = `${BASE}/services/${service.slug}`;"],
  ["const contact = `/contact.html?service=${encodeURIComponent(service.name)}`;", "const contact = `/contact?service=${encodeURIComponent(service.name)}`;"],
  ['item: `${BASE}/services.html`', 'item: `${BASE}/services`'],
  ['href="/index.html"', 'href="/"'],
  ['href="/about.html"', 'href="/about"'],
  ['href="/services.html"', 'href="/services"'],
  ['href="/projects.html"', 'href="/projects"'],
  ['href="/contact.html"', 'href="/contact"'],
  ['<script src="/js/main.js?v=contactwa1"></script>', '<script src="/js/main.js?v=cleanurl1"></script>'],
  ['page.path === "/services.html"', 'page.path === "/services" || page.path === "/services.html"'],
  ["path: `/services/${service.slug}.html`,", "path: `/services/${service.slug}`,"],
  ["canonicalPath: `/services/${service.slug}.html`,", "canonicalPath: `/services/${service.slug}`,"],
]);
edit("tools/prepare-public.js", [
  ["injectCanonical(file, `/projects/${encodeURIComponent(project.id)}.html`);", "injectCanonical(file, `/projects/${encodeURIComponent(project.id)}`);"],
  ["loc: `${BASE}/projects/${encodeURIComponent(project.id)}.html`,", "loc: `${BASE}/projects/${encodeURIComponent(project.id)}`,"],
  ["Disallow: /admin.html", "Disallow: /admin\nDisallow: /admin.html"],
]);
edit("functions/_canonical.js", [
  [`export function canonicalPath(pathname) {
  const path = String(pathname || "/").replace(/\\/$/, "") || "/";
  if (path === "/") return "/";
  return path.endsWith(".html") ? path : \`\${path}.html\`;
}`, `export function canonicalPath(pathname) {
  let path = String(pathname || "/").replace(/\\/$/, "") || "/";
  if (path === "/index" || path === "/index.html") return "/";
  if (path.endsWith(".html")) path = path.slice(0, -5) || "/";
  return path;
}`],
]);
edit("server.js", [
  [`    const projectMatch = url.pathname.match(/^\\/projects\\/([^/]+)\\.html$/);
    if (req.method === "GET" && projectMatch) {
      sendHtml(res, 200, fs.readFileSync(path.join(ROOT, "project.html"), "utf8"));
      return;
    }
    let pathname = decodeURIComponent(url.pathname);
    if (pathname === "/") pathname = "/index.html";
    const file = pathname.replace(/^\\//, "");`, `    if (req.method === "GET" && /\\.html$/i.test(url.pathname)) {
      const clean = url.pathname.toLowerCase() === "/index.html" ? "/" : url.pathname.replace(/\\.html$/i, "");
      res.writeHead(301, { Location: `${clean}${url.search}` });
      res.end();
      return;
    }
    const projectMatch = url.pathname.match(/^\\/projects\\/([^/]+)$/);
    if (req.method === "GET" && projectMatch) {
      sendHtml(res, 200, fs.readFileSync(path.join(ROOT, "project.html"), "utf8"));
      return;
    }
    let pathname = decodeURIComponent(url.pathname);
    if (pathname === "/") pathname = "/index.html";
    else if (/^\\/(about|services|projects|testimonials|contact)$/.test(pathname)) pathname += ".html";
    else if (/^\\/services\\/[a-z0-9-]+$/.test(pathname)) pathname += ".html";
    const file = pathname.replace(/^\\//, "");`],
  [`  if (pathname === "/") pathname = "/index.html";
  if (`, `  if (pathname === "/") pathname = "/index.html";
  else if (pathname === "/admin") pathname = "/admin.html";
  else if (!path.extname(pathname) && fs.existsSync(path.join(ROOT, `${pathname.replace(/^\\//, "")}.html`))) pathname += ".html";
  if (`],
]);
console.log("source urls cleaned");