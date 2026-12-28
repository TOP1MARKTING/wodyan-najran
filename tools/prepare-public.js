const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const PUBLIC = path.join(ROOT, "public");
const { siteUrl } = require("./site-url");
const {
  homeProjectsHtml,
  projectsHtml,
  projectHtml,
  blogHtml,
} = require("./render-content");
const BASE = siteUrl();

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const source = path.join(from, entry.name);
    const target = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(source, target);
    else fs.copyFileSync(source, target);
  }
}

function read(file) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, "data", file), "utf8"));
}

function escapeXml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function resolveMediaRefs(value, mediaPaths) {
  return String(value || "").replace(/media:([\w-]+)/g, (match, id) => mediaPaths[id] || "");
}

function rootAsset(src) {
  const value = String(src || "");
  if (!value || /^(https?:|\/|data:)/i.test(value)) return value;
  return `/${value}`;
}

function safeArticleHtml(value) {
  return String(value || "")
    .replace(/<(script|style|iframe|object|embed|form)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<(script|style|iframe|object|embed|form)\b[^>]*\/?>/gi, "")
    .replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|src)\s*=\s*(["'])\s*javascript:[\s\S]*?\2/gi, "$1=\"#\"");
}

function postSlug(post) {
  return String(post.slug || post.id || "article").trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "") || "article";
}

function postImages(post) {
  const images = [post.cover, ...((post.body || []).filter((block) => block.type === "image").map((block) => block.src))];
  for (const match of String(post.bodyHtml || "").matchAll(/<img\b[^>]*\bsrc=['"]([^'"]+)['"]/gi)) images.push(match[1]);
  return [...new Set(images.filter(Boolean))];
}

function legacyBodyHtml(blocks) {
  return (blocks || []).map((block) => {
    const text = escapeHtml(block.text || "");
    if (block.type === "h2" || block.type === "h3") return `<${block.type}>${text}</${block.type}>`;
    if (block.type === "image") return `<figure><img src="${escapeHtml(block.src || "")}" alt="${escapeHtml(block.alt || "")}" />${block.caption ? `<figcaption>${escapeHtml(block.caption)}</figcaption>` : ""}</figure>`;
    return `<p>${text}</p>`;
  }).join("\n");
}

function articleMarkup(post, english = false, hasTranslation = false) {
  const title = english ? post.titleEn : post.title;
  const excerpt = english ? post.excerptEn : post.excerpt;
  const cover = rootAsset(english ? post.coverEn || post.cover : post.cover);
  const alt = english ? post.coverAltEn || title : post.coverAlt || title;
  const body = (english ? post.bodyHtmlEn : post.bodyHtml || legacyBodyHtml(post.body))
    .replace(/(src|href)=(['"])(?!https?:|\/|#|mailto:|tel:)([^'"]+)\2/gi, (match, attribute, quote, value) => `${attribute}=${quote}/${value.replace(/^\.\//, "")}${quote}`);
  const category = post.category || "مقاولات";
  const tags = (post.tags || []).map((tag) => `<span class="blog-tag">${escapeHtml(tag)}</span>`).join(" ");
  const slug = postSlug(post);
  const languageLink = hasTranslation
    ? `<a class="article-language" href="${english ? `/blog/${encodeURIComponent(slug)}` : `/en/blog/${encodeURIComponent(slug)}`}">${english ? "العربية" : "English"}</a>`
    : "";
  return `
      <section class="page-hero">
        <div class="page-hero-media" aria-hidden="true"><img src="${escapeHtml(cover || "")}" alt="" /><div class="page-hero-veil"></div><div class="page-hero-curve"></div></div>
        <div class="page-hero-content"><p class="eyebrow" style="color: var(--gold-soft)">${escapeHtml(category)}</p><h1>${escapeHtml(title || post.title)}</h1><p>${escapeHtml(excerpt || post.excerpt || "")}</p></div>
      </section>
      <article class="article">
        <p class="article-meta">${escapeHtml(post.author || "وديان نجران")} · ${escapeHtml(post.updatedAt || "")}</p>
        ${languageLink}
        <div class="article-cover"><img src="${escapeHtml(cover || "")}" alt="${escapeHtml(alt || "")}" /></div>
        <div class="article-body">${safeArticleHtml(body)}${tags ? `<p class="article-tags">${tags}</p>` : ""}<p><a class="btn btn-gold" href="/contact">اطلب معاينة مجانية</a></p></div>
      </article>`;
}

function injectPostSeo(file, post, english = false) {
  const target = path.join(PUBLIC, file);
  const slug = postSlug(post);
  const canonicalPath = english ? `/en/blog/${encodeURIComponent(slug)}` : `/blog/${encodeURIComponent(slug)}`;
  const title = String(english ? post.metaTitleEn || post.titleEn || post.title : post.metaTitle || post.title).trim();
  const description = String(english ? post.metaDescriptionEn || post.excerptEn || post.excerpt : post.metaDescription || post.excerpt).trim();
  const image = absolute(english ? post.coverEn || post.cover : post.cover);
  const tags = [
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}" />`,
    post.tags?.length ? `<meta name="keywords" content="${escapeHtml(post.tags.join(", "))}" />` : "",
    `<meta name="robots" content="index, follow" />`,
    `<link rel="canonical" href="${escapeHtml(absolute(canonicalPath))}" />`,
    `<link rel="alternate" hreflang="ar" href="${escapeHtml(absolute(`/blog/${encodeURIComponent(slug)}`))}" />`,
    post.bodyHtmlEn && post.titleEn ? `<link rel="alternate" hreflang="en" href="${escapeHtml(absolute(`/en/blog/${encodeURIComponent(slug)}`))}" />` : "",
    `<meta property="og:locale" content="${english ? "en_US" : "ar_EG"}" />`,
    `<meta property="og:site_name" content="وديان نجران" />`,
    `<meta property="og:type" content="article" />`,
    `<meta property="og:title" content="${escapeHtml(title)}" />`,
    `<meta property="og:description" content="${escapeHtml(description)}" />`,
    `<meta property="og:url" content="${escapeHtml(absolute(canonicalPath))}" />`,
    `<meta property="og:image" content="${escapeHtml(image)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(description)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(image)}" />`,
  ].filter(Boolean).join("\n  ");
  const schema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: english ? post.titleEn || post.title : post.title,
    description,
    image: [image],
    dateModified: post.updatedAt || undefined,
    author: { "@type": "Organization", name: post.author || "وديان نجران" },
    publisher: { "@type": "Organization", name: "وديان نجران" },
    mainEntityOfPage: absolute(canonicalPath),
    inLanguage: english ? "en" : "ar",
  };
  let html = fs.readFileSync(target, "utf8");
  html = html.replace(/<html lang="ar" dir="rtl">/i, `<html lang="${english ? "en" : "ar"}" dir="${english ? "ltr" : "rtl"}">`);
  html = stripManagedHead(html).replace(/<meta name="viewport"[^>]*>/i, (match) => `${match}\n  ${tags}\n  <script type="application/ld+json">${JSON.stringify(schema).replaceAll("<", "\\u003c")}</script>`);
  fs.writeFileSync(target, html, "utf8");
}

function absolute(src) {
  const value = String(src || "");
  if (!value) return "";
  if (/^https?:/i.test(value)) return value;
  return `${BASE}${value.startsWith("/") ? value : `/${value}`}`;
}

function stripManagedHead(html) {
  return html
    .replace(/<title>[\s\S]*?<\/title>/i, "")
    .replace(/<meta\s+name=["']description["'][^>]*>/gi, "")
    .replace(/<meta\s+name=["']keywords["'][^>]*>/gi, "")
    .replace(/<meta\s+name=["']robots["'][^>]*>/gi, "")
    .replace(/<link\s+rel=["']canonical["'][^>]*>/gi, "")
    .replace(/<meta\s+property=["']og:[^"']+["'][^>]*>/gi, "")
    .replace(/<meta\s+name=["']twitter:[^"']+["'][^>]*>/gi, "")
    .replace(/<link\s+rel=["']image_src["'][^>]*>/gi, "");
}

function injectCanonical(file, pagePath) {
  const target = path.join(PUBLIC, file);
  if (!fs.existsSync(target)) return;
  const canonical = absolute(pagePath);
  const tags = [
    `<link rel="canonical" href="${escapeHtml(canonical)}" />`,
    `<meta property="og:url" content="${escapeHtml(canonical)}" />`,
    `<meta name="twitter:url" content="${escapeHtml(canonical)}" />`,
  ].join("\n  ");
  const html = fs.readFileSync(target, "utf8")
    .replace(/<link\s+rel=["']canonical["'][^>]*>/gi, "")
    .replace(/<meta\s+property=["']og:url["'][^>]*>/gi, "")
    .replace(/<meta\s+name=["']twitter:url["'][^>]*>/gi, "");
  fs.writeFileSync(target, html.replace(/<meta name="viewport"[^>]*>/i, (match) => `${match}\n  ${tags}`), "utf8");
}

function injectPageSeo(file, page) {
  const target = path.join(PUBLIC, file);
  if (!fs.existsSync(target) || !page) return;
  const title = String(page.metaTitle || "").trim() || "وديان نجران";
  const description = String(page.metaDescription || "").trim();
  const canonical = absolute(page.canonicalPath || page.path || "/");
  const ogTitle = String(page.ogTitle || "").trim() || title;
  const ogDescription = String(page.ogDescription || "").trim() || description;
  const ogImage = absolute(page.ogImage);
  const ogImageAlt = String(page.ogImageAlt || page.label || title).trim();
  const robots = `${page.index === false ? "noindex" : "index"}, ${page.follow === false ? "nofollow" : "follow"}`;
  const tags = [
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}" />`,
    page.metaKeywords ? `<meta name="keywords" content="${escapeHtml(page.metaKeywords)}" />` : "",
    `<meta name="robots" content="${escapeHtml(robots)}" />`,
    `<link rel="canonical" href="${escapeHtml(canonical)}" />`,
    `<meta property="og:locale" content="ar_EG" />`,
    `<meta property="og:site_name" content="وديان نجران" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${escapeHtml(ogTitle)}" />`,
    `<meta property="og:description" content="${escapeHtml(ogDescription)}" />`,
    `<meta property="og:url" content="${escapeHtml(canonical)}" />`,
    `<meta property="og:image" content="${escapeHtml(ogImage)}" />`,
    `<meta property="og:image:secure_url" content="${escapeHtml(ogImage)}" />`,
    `<meta property="og:image:type" content="image/jpeg" />`,
    /(?:^|\/)og\//.test(String(page.ogImage || "")) ? `<meta property="og:image:width" content="1200" />` : "",
    /(?:^|\/)og\//.test(String(page.ogImage || "")) ? `<meta property="og:image:height" content="630" />` : "",
    ogImageAlt ? `<meta property="og:image:alt" content="${escapeHtml(ogImageAlt)}" />` : "",
    `<link rel="image_src" href="${escapeHtml(ogImage)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:url" content="${escapeHtml(canonical)}" />`,
    `<meta name="twitter:title" content="${escapeHtml(ogTitle)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(ogDescription)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(ogImage)}" />`,
    ogImageAlt ? `<meta name="twitter:image:alt" content="${escapeHtml(ogImageAlt)}" />` : "",
  ].filter(Boolean).join("\n  ");
  const html = stripManagedHead(fs.readFileSync(target, "utf8"))
    .replace(/<link\s+rel=["']image_src["'][^>]*>/gi, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n");
  fs.writeFileSync(target, html.replace(/<meta name="viewport"[^>]*>/i, (match) => `${match}\n  ${tags}`), "utf8");
}

fs.rmSync(PUBLIC, { recursive: true, force: true });
fs.mkdirSync(PUBLIC, { recursive: true });

for (const file of ["index.html", "about.html", "services.html", "projects.html", "project.html", "testimonials.html", "contact.html", "admin.html", "blog.html", "article.html"]) {
  fs.copyFileSync(path.join(ROOT, file), path.join(PUBLIC, file));
}
copyDir(path.join(ROOT, "css"), path.join(PUBLIC, "css"));
copyDir(path.join(ROOT, "js"), path.join(PUBLIC, "js"));
copyDir(path.join(ROOT, "assets"), path.join(PUBLIC, "assets"));
copyDir(path.join(ROOT, "services"), path.join(PUBLIC, "services"));

const pages = read("pages.json");
for (const page of pages) {
  if (page.file) injectPageSeo(page.file, page);
}

const content = fs.existsSync(path.join(ROOT, "data", "content.json"))
  ? JSON.parse(fs.readFileSync(path.join(ROOT, "data", "content.json"), "utf8"))
  : { projects: read("projects.json"), posts: read("posts.json"), media: {} };
const mediaPaths = {};
const publicMediaDir = path.join(PUBLIC, "assets", "photos", "blog");
fs.mkdirSync(publicMediaDir, { recursive: true });
for (const [id, dataUrl] of Object.entries(content.media || {})) {
  const match = String(dataUrl || "").match(/^data:image\/jpeg;base64,([\s\S]+)$/);
  if (!match || !/^[\w-]+$/.test(id)) continue;
  fs.writeFileSync(path.join(publicMediaDir, `${id}.jpg`), Buffer.from(match[1], "base64"));
  mediaPaths[id] = `assets/photos/blog/${id}.jpg`;
}
const allPosts = Array.isArray(content.posts) ? content.posts : read("posts.json", []);
content.projects = (content.projects || []).map((project) => ({
  ...project,
  cover: resolveMediaRefs(project.cover, mediaPaths),
  images: (project.images || []).map((image) => ({ ...image, src: resolveMediaRefs(image.src, mediaPaths) })),
}));
const publishedPosts = allPosts.filter((post) => post.published !== false).map((post) => ({
  ...post,
  slug: postSlug(post),
  cover: resolveMediaRefs(post.cover, mediaPaths),
  coverEn: resolveMediaRefs(post.coverEn, mediaPaths),
  bodyHtml: safeArticleHtml(resolveMediaRefs(post.bodyHtml || legacyBodyHtml(post.body), mediaPaths)),
  bodyHtmlEn: safeArticleHtml(resolveMediaRefs(post.bodyHtmlEn, mediaPaths)),
  body: (post.body || []).map((block) => block.type === "image" ? { ...block, src: resolveMediaRefs(block.src, mediaPaths) } : block),
}));
content.posts = publishedPosts;
content.media = {};
fs.mkdirSync(path.join(PUBLIC, "data"), { recursive: true });
fs.writeFileSync(path.join(PUBLIC, "data", "content.json"), `${JSON.stringify(content)}\n`, "utf8");

function replaceInner(file, pattern, replacement) {
  const target = path.join(PUBLIC, file);
  if (!fs.existsSync(target)) return;
  const html = fs.readFileSync(target, "utf8");
  fs.writeFileSync(target, html.replace(pattern, replacement), "utf8");
}

replaceInner("index.html", /<div class="project-cards" id="homeProjects">[\s\S]*?<\/div>/, `<div class="project-cards" id="homeProjects">${homeProjectsHtml(content.projects || [], content.media || {})}\n        </div>`);
replaceInner("index.html", /<p class="section-desc" id="homeProjectsDesc">[\s\S]*?<\/p>/, `<p class="section-desc" id="homeProjectsDesc">${(content.projects || []).length} مشاريع من أعمال المكتب.</p>`);
replaceInner("projects.html", /<div id="projectsApp" class="projects-app">[\s\S]*?<\/div>/, `<div id="projectsApp" class="projects-app">${projectsHtml(content.projects || [], content.media || {})}\n        </div>`);
replaceInner("blog.html", /<div class="blog-grid" id="blogGrid">[\s\S]*?<\/div>/, `<div class="blog-grid" id="blogGrid">${blogHtml(publishedPosts, content.media || {}) || '<p class="empty-note">لا توجد مقالات منشورة حالياً.</p>'}</div>`);
injectPageSeo("blog.html", {
  path: "/blog",
  canonicalPath: "/blog",
  label: "المدونة",
  metaTitle: "المدونة | وديان نجران",
  metaDescription: "مقالات ونصائح وديان نجران في المقاولات والتصميم والتشطيبات والتطوير العقاري.",
  ogTitle: "مدونة وديان نجران",
  ogDescription: "خبرة ومقالات عملية في البناء والتصميم والتشطيبات.",
  ogImage: publishedPosts[0]?.cover || "assets/photos/og/logo.jpg",
  index: true,
  follow: true,
});
const projectShell = fs.readFileSync(path.join(PUBLIC, "project.html"), "utf8");
fs.mkdirSync(path.join(PUBLIC, "projects"), { recursive: true });
for (const project of content.projects || []) {
  const file = `projects/${project.id}.html`;
  const baked = projectShell.replace(
    /<main class="page-shell" id="projectApp">[\s\S]*?<\/main>/,
    `<main class="page-shell" id="projectApp">${projectHtml(project, content.media || {})}\n  </main>`
  );
  fs.writeFileSync(path.join(PUBLIC, file), baked, "utf8");
  injectCanonical(file, `/projects/${encodeURIComponent(project.id)}`);
}
const articleShell = fs.readFileSync(path.join(PUBLIC, "article.html"), "utf8");
fs.mkdirSync(path.join(PUBLIC, "blog"), { recursive: true });
fs.mkdirSync(path.join(PUBLIC, "en", "blog"), { recursive: true });
const urls = [];
for (const post of publishedPosts) {
  const slug = postSlug(post);
  const articleFile = `blog/${slug}.html`;
  const articleHtml = articleShell.replace('<main class="page-shell" id="articleApp"></main>', `<main class="page-shell" id="articleApp">${articleMarkup(post, false, Boolean(post.titleEn && post.bodyHtmlEn))}</main>`);
  fs.writeFileSync(path.join(PUBLIC, articleFile), articleHtml, "utf8");
  injectPostSeo(articleFile, post, false);
  urls.push({ loc: absolute(`/blog/${encodeURIComponent(slug)}`), lastmod: post.updatedAt, images: postImages(post) });
  if (post.titleEn && post.bodyHtmlEn) {
    const englishFile = `en/blog/${slug}.html`;
    const englishHtml = articleShell.replace('<main class="page-shell" id="articleApp"></main>', `<main class="page-shell" id="articleApp">${articleMarkup(post, true, true)}</main>`);
    fs.writeFileSync(path.join(PUBLIC, englishFile), englishHtml, "utf8");
    injectPostSeo(englishFile, post, true);
    urls.push({ loc: absolute(`/en/blog/${encodeURIComponent(slug)}`), lastmod: post.updatedAt, images: [post.coverEn || post.cover].filter(Boolean) });
  }
}
const categories = [...new Set(publishedPosts.map((post) => post.category).filter(Boolean))];
for (const category of categories) {
  const categoryFile = `blog/topic/${String(category).replace(/[\\/:*?"<>|]/g, "-")}.html`;
  const target = path.join(PUBLIC, categoryFile);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const categoryHtml = fs.readFileSync(path.join(PUBLIC, "blog.html"), "utf8")
    .replace(/<div class="blog-grid" id="blogGrid">[\s\S]*?<\/div>/, `<div class="blog-grid" id="blogGrid">${blogHtml(publishedPosts, content.media || {}, category) || '<p class="empty-note">لا توجد مقالات في هذا التصنيف.</p>'}</div>`);
  fs.writeFileSync(target, categoryHtml, "utf8");
  injectPageSeo(categoryFile, {
    path: `/blog/topic/${encodeURIComponent(category)}`,
    canonicalPath: `/blog/topic/${encodeURIComponent(category)}`,
    label: category,
    metaTitle: `${category} | مدونة وديان نجران`,
    metaDescription: `مقالات تصنيف ${category} في مدونة وديان نجران.`,
    ogImage: publishedPosts.find((post) => post.category === category)?.cover || "assets/photos/og/logo.jpg",
    index: true,
    follow: true,
  });
}
for (const page of pages) {
  if (page.index === false) continue;
  if (String(page.path || page.file || "").includes("blog")) continue;
  urls.push({ loc: absolute(page.canonicalPath || page.path), image: page.ogImage });
}
urls.push({ loc: absolute("/blog"), image: publishedPosts[0]?.cover });
for (const category of categories) {
  urls.push({ loc: absolute(`/blog/topic/${encodeURIComponent(category)}`) });
}
const projects = content.projects || read("projects.json");
for (const project of projects) {
  urls.push({
    loc: `${BASE}/projects/${encodeURIComponent(project.id)}`,
    image: project.cover,
  });
}

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.map((entry) => `  <url>
    <loc>${escapeXml(entry.loc)}</loc>${entry.lastmod ? `\n    <lastmod>${escapeXml(entry.lastmod)}</lastmod>` : ""}${(entry.images || (entry.image ? [entry.image] : [])).map((src) => `\n    <image:image><image:loc>${escapeXml(absolute(src))}</image:loc></image:image>`).join("")}
  </url>`).join("\n")}
</urlset>
`;

fs.writeFileSync(path.join(PUBLIC, "sitemap.xml"), sitemap, "utf8");
fs.writeFileSync(path.join(PUBLIC, "robots.txt"), `User-agent: *
Allow: /
Allow: /css/
Allow: /js/
Allow: /assets/
Disallow: /admin
Disallow: /admin.html
Sitemap: ${BASE}/sitemap.xml
`, "utf8");
fs.writeFileSync(path.join(PUBLIC, "_redirects"), `# Host redirects to the official domain are handled by functions/_middleware.js.
# Cloudflare Pages _redirects cannot match on hostname.
/article / 301
/article.html / 301
`, "utf8");
fs.writeFileSync(path.join(PUBLIC, "_headers"), `/*
  Cache-Control: no-cache

/css/*
  Cache-Control: no-cache, must-revalidate

/js/*
  Cache-Control: no-cache, must-revalidate

/*.jpg
  Cache-Control: public, max-age=86400
  Access-Control-Allow-Origin: *
`, "utf8");

console.log("public ready", urls.length);
