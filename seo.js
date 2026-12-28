const fs = require("fs");
const path = require("path");
const store = require("./store");

const ROOT = __dirname;
const DATA = path.join(ROOT, "data");

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(path.join(DATA, file), "utf8"));
  } catch {
    return fallback;
  }
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function escapeXml(value) {
  return escapeHtml(value).replaceAll("'", "&apos;");
}

function settings() {
  const value = store.get("seo");
  return value && Object.keys(value).length ? value : readJson("seo.json", {});
}

function pages() {
  const value = store.get("pages");
  return Array.isArray(value) && value.length ? value : readJson("pages.json", []);
}

function posts() {
  const local = readJson("posts.json", null);
  if (Array.isArray(local)) return local;
  const value = store.get("posts");
  return Array.isArray(value) && value.length ? value : readJson("posts.json", []);
}

function publishedPosts() {
  return posts().filter((post) => post.published !== false);
}

function siteBase() {
  return String(process.env.SITE_URL || "https://wodyannajran.com").trim().replace(/\/$/, "");
}

function absoluteUrl(base, value) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  if (/^https?:\/\//i.test(raw)) return raw;
  return `${base}${raw.startsWith("/") ? raw : `/${raw}`}`;
}

function postPath(post) {
  return `/blog/${encodeURIComponent(post.slug || post.id)}`;
}

function categoryPath(category) {
  return `/blog/topic/${encodeURIComponent(category)}`;
}

function robotsValue(index, follow) {
  return `${index === false ? "noindex" : "index"}, ${follow === false ? "nofollow" : "follow"}`;
}

function pageSeo(page, req) {
  const seo = settings();
  const base = siteBase(req, seo);
  const metaTitle = String(page.metaTitle || "").trim() || seo.siteName || "وديان نجران";
  const metaDescription = String(page.metaDescription || "").trim() || seo.defaultDescription || "";
  const canonicalPath = page.canonicalPath || page.path || "/";
  return {
    metaTitle,
    metaDescription,
    metaKeywords: String(page.metaKeywords || "").trim(),
    canonical: absoluteUrl(base, canonicalPath),
    ogTitle: String(page.ogTitle || "").trim() || metaTitle,
    ogDescription: String(page.ogDescription || "").trim() || metaDescription,
    ogImage: absoluteUrl(base, page.ogImage || seo.defaultOgImage),
    ogImageAlt: String(page.ogImageAlt || page.label || metaTitle).trim(),
    ogType: "website",
    robots: robotsValue(page.index, page.follow),
    base,
  };
}

function articleSeo(post, req, english = false) {
  const seo = settings();
  const base = siteBase(req, seo);
  const custom = post.seo || {};
  const title = english ? post.titleEn || post.title : post.title;
  const excerpt = english ? post.excerptEn || post.excerpt : post.excerpt;
  const metaTitle = String((english ? post.metaTitleEn || custom.metaTitleEn : post.metaTitle || custom.metaTitle) || "").trim() || title;
  const metaDescription = String((english ? post.metaDescriptionEn || custom.metaDescriptionEn : post.metaDescription || custom.metaDescription) || "").trim() || excerpt || "";
  const canonicalPath = english ? `/en${postPath(post)}` : postPath(post);
  const canonical = String(custom.canonical || "").trim() || absoluteUrl(base, canonicalPath);
  return {
    metaTitle,
    metaDescription,
    metaKeywords: String(custom.metaKeywords || [post.category, ...(post.tags || [])].filter(Boolean).join(", ")).trim(),
    canonical: absoluteUrl(base, canonical),
    ogTitle: String(custom.ogTitle || "").trim() || metaTitle,
    ogDescription: String(custom.ogDescription || "").trim() || metaDescription,
    ogImage: absoluteUrl(base, english ? post.coverEn || post.cover || seo.defaultOgImage : custom.ogImage || post.cover || seo.defaultOgImage),
    ogImageAlt: String((english ? post.coverAltEn || post.coverAlt : post.coverAlt) || title).trim(),
    ogType: "article",
    robots: robotsValue(custom.index, custom.follow),
    base,
    title,
    excerpt,
    english,
  };
}

function headMarkup(meta, seo = settings()) {
  const verification = String(seo.googleSiteVerification || "").trim();
  return [
    `<title>${escapeHtml(meta.metaTitle)}</title>`,
    `<meta name="description" content="${escapeHtml(meta.metaDescription)}" />`,
    meta.metaKeywords ? `<meta name="keywords" content="${escapeHtml(meta.metaKeywords)}" />` : "",
    `<meta name="robots" content="${escapeHtml(meta.robots)}" />`,
    `<link rel="canonical" href="${escapeHtml(meta.canonical)}" />`,
    `<meta property="og:locale" content="ar_EG" />`,
    `<meta property="og:site_name" content="${escapeHtml(seo.siteName || "وديان نجران")}" />`,
    `<meta property="og:type" content="${escapeHtml(meta.ogType || "website")}" />`,
    `<meta property="og:title" content="${escapeHtml(meta.ogTitle)}" />`,
    `<meta property="og:description" content="${escapeHtml(meta.ogDescription)}" />`,
    `<meta property="og:url" content="${escapeHtml(meta.canonical)}" />`,
    `<meta property="og:image" content="${escapeHtml(meta.ogImage)}" />`,
    `<meta property="og:image:secure_url" content="${escapeHtml(meta.ogImage)}" />`,
    `<meta property="og:image:type" content="image/jpeg" />`,
    /\/og\//.test(String(meta.ogImage || "")) ? `<meta property="og:image:width" content="1200" />` : "",
    /\/og\//.test(String(meta.ogImage || "")) ? `<meta property="og:image:height" content="630" />` : "",
    meta.ogImageAlt ? `<meta property="og:image:alt" content="${escapeHtml(meta.ogImageAlt)}" />` : "",
    `<link rel="image_src" href="${escapeHtml(meta.ogImage)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:url" content="${escapeHtml(meta.canonical)}" />`,
    `<meta name="twitter:title" content="${escapeHtml(meta.ogTitle)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(meta.ogDescription)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(meta.ogImage)}" />`,
    meta.ogImageAlt ? `<meta name="twitter:image:alt" content="${escapeHtml(meta.ogImageAlt)}" />` : "",
    verification ? `<meta name="google-site-verification" content="${escapeHtml(verification)}" />` : "",
  ].filter(Boolean).join("\n  ");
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
    .replace(/<link\s+rel=["']image_src["'][^>]*>/gi, "")
    .replace(/<meta\s+name=["']google-site-verification["'][^>]*>/gi, "")
    .replace(/<script\s+type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi, "");
}

function injectHead(html, meta, schemas = []) {
  const cleaned = stripManagedHead(html);
  const schemaTags = schemas.map((schema) => `<script type="application/ld+json">${JSON.stringify(schema)}</script>`).join("\n  ");
  return cleaned.replace(/<meta name="viewport"[^>]*>/i, (match) => `${match}\n  ${headMarkup(meta)}\n  ${schemaTags}`);
}

function rootAsset(src) {
  const value = String(src || "");
  if (value.startsWith("media:")) {
    const content = readJson("content.json", {});
    return String(content.media?.[value.slice(6)] || "");
  }
  if (!value || /^(https?:|\/|data:)/i.test(value)) return value;
  return `/${value.replace(/^\.\.\//, "")}`;
}

function renderBlocks(blocks) {
  return (blocks || []).map((block) => {
    if (block.type === "h2") return `<h2>${escapeHtml(block.text)}</h2>`;
    if (block.type === "h3") return `<h3>${escapeHtml(block.text)}</h3>`;
    if (block.type === "image") {
      const width = ["50", "75", "100"].includes(String(block.width)) ? String(block.width) : "100";
      const align = ["start", "center", "end"].includes(block.align) ? block.align : "center";
      return `<figure class="article-inline article-inline--${align}" style="width:${width}%">
        <img src="${escapeHtml(rootAsset(block.src))}" alt="${escapeHtml(block.alt || "")}" loading="lazy" decoding="async" />
        ${block.caption ? `<figcaption>${escapeHtml(block.caption)}</figcaption>` : ""}
      </figure>`;
    }
    return `<p>${escapeHtml(block.text)}</p>`;
  }).join("\n");
}

function articleSchemas(post, meta, seo = settings()) {
  if (seo.schema?.enabled === false) return [];
  const schemas = [{
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: meta.title || post.title,
    description: meta.metaDescription,
    image: [meta.ogImage],
    dateModified: post.updatedAt || undefined,
    author: { "@type": "Organization", name: seo.siteName || "وديان نجران" },
    publisher: { "@type": "Organization", name: seo.siteName || "وديان نجران" },
    mainEntityOfPage: meta.canonical,
    inLanguage: meta.english ? "en" : "ar",
  }];
  if (seo.schema?.breadcrumb !== false) {
    schemas.push({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: meta.english ? "Home" : "الرئيسية", item: absoluteUrl(meta.base, "/") },
        { "@type": "ListItem", position: 2, name: meta.english ? "Blog" : "المدونة", item: absoluteUrl(meta.base, "/blog.html") },
        { "@type": "ListItem", position: 3, name: meta.title || post.title, item: meta.canonical },
      ],
    });
  }
  return schemas;
}

function pageSchemas(page, meta, seo = settings()) {
  if (seo.schema?.enabled === false) return [];
  const schemas = [];
  if (page.path === "/" && seo.schema?.organization !== false) {
    schemas.push({
      "@context": "https://schema.org",
      "@type": "GeneralContractor",
      name: seo.siteName || "وديان نجران",
      description: meta.metaDescription,
      url: meta.canonical,
      image: meta.ogImage,
      telephone: "+201003742246",
      address: {
        "@type": "PostalAddress",
        addressLocality: "العاشر من رمضان",
        addressCountry: "EG",
      },
      areaServed: { "@type": "Country", name: "مصر" },
    });
  }
  const isServicePage = String(page.path || "").startsWith("/services/") && page.path !== "/services.html";
  if (isServicePage) {
    schemas.push({
      "@context": "https://schema.org",
      "@type": "Service",
      name: page.label || meta.metaTitle,
      description: meta.metaDescription,
      image: meta.ogImage,
      url: meta.canonical,
      provider: {
        "@type": "GeneralContractor",
        name: seo.siteName || "وديان نجران",
        telephone: "+201003742246",
      },
      areaServed: { "@type": "Country", name: "مصر" },
    });
    if (seo.schema?.breadcrumb !== false) {
      schemas.push({
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "الرئيسية", item: absoluteUrl(meta.base, "/") },
          { "@type": "ListItem", position: 2, name: "خدماتنا", item: absoluteUrl(meta.base, "/services") },
          { "@type": "ListItem", position: 3, name: page.label || meta.metaTitle, item: meta.canonical },
        ],
      });
    }
  }
  return schemas;
}

function renderArticleHtml(post, req, english = false) {
  const template = fs.readFileSync(path.join(ROOT, "article.html"), "utf8");
  const meta = articleSeo(post, req, english);
  const cover = rootAsset(english ? post.coverEn || post.cover : post.cover);
  const title = meta.title;
  const excerpt = meta.excerpt;
  const rawBody = english ? post.bodyHtmlEn || post.bodyHtml : post.bodyHtml;
  const hydratedBody = String(rawBody || "").replace(/(src\s*=\s*["'])media:([\w-]+)/gi, (match, prefix, id) => `${prefix}${escapeHtml(rootAsset(`media:${id}`))}`);
  const body = rawBody
    ? hydratedBody.replace(/<(script|style|iframe|object|embed)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, "").replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "").replace(/(href|src)\s*=\s*(["'])\s*javascript:[\s\S]*?\2/gi, '$1="#"')
    : renderBlocks(post.body);
  const languageSwitch = english
    ? `<a class="article-language" href="${escapeHtml(postPath(post))}">العربية</a>`
    : post.titleEn && post.bodyHtmlEn ? `<a class="article-language" href="/en${escapeHtml(postPath(post))}">English</a>` : "";
  const tags = (post.tags || []).map((tag) => `<span class="blog-tag">${escapeHtml(tag)}</span>`).join(" ");
  const article = `
      <section class="page-hero">
        <div class="page-hero-media" aria-hidden="true">
          <img src="${escapeHtml(cover)}" alt="" />
          <div class="page-hero-veil"></div>
          <div class="page-hero-curve"></div>
        </div>
        <div class="page-hero-content">
          <p class="eyebrow" style="color: var(--gold-soft)"><a href="${escapeHtml(categoryPath(post.category || "مقاولات"))}">${escapeHtml(post.category || "مقاولات")}</a></p>
          <h1>${escapeHtml(title)}</h1>
          <p>${escapeHtml(excerpt)}</p>
        </div>
      </section>
      <article class="article">
        <p class="article-meta">${escapeHtml(post.author || "وديان نجران")}</p>
        ${languageSwitch}
        <div class="article-cover"><img src="${escapeHtml(cover)}" alt="${escapeHtml(english ? post.coverAltEn || title : post.coverAlt || title)}" /></div>
        <div class="article-body">
          ${body}
          ${tags ? `<p class="article-tags">${tags}</p>` : ""}
          <p><a class="btn btn-gold" href="/contact">اطلب معاينة مجانية</a></p>
        </div>
      </article>`;
  let html = template.replace('<main class="page-shell" id="articleApp"></main>', `<main class="page-shell" id="articleApp">${article}</main>`);
  html = html.replace(/(href|src)="(?!https?:|\/|#|tel:|mailto:|data:)([^"]+)"/g, '$1="/$2"');
  html = html.replace(/<html lang="ar" dir="rtl">/i, `<html lang="${english ? "en" : "ar"}" dir="${english ? "ltr" : "rtl"}" data-article-ssr="1">`);
  return injectHead(html, meta, articleSchemas(post, meta, settings()));
}

function formatPostDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("ar-EG", { day: "numeric", month: "long", year: "numeric" }).format(date);
}

function blogCard(post, featured) {
  const href = postPath(post);
  const date = formatPostDate(post.updatedAt);
  const author = post.author || "وديان نجران";
  return `
      <article class="blog-card blog-card--modern">
        <a href="${escapeHtml(href)}" class="blog-card-media">
          <img src="${escapeHtml(rootAsset(post.cover))}" alt="${escapeHtml(post.coverAlt || post.title)}" loading="lazy" />
        </a>
        <div class="blog-card-body">
          <div class="blog-card-tags">
            ${featured ? `<span class="blog-tag blog-tag--hot">رائج</span>` : ""}
            <a class="blog-tag" href="${escapeHtml(categoryPath(post.category || "مقاولات"))}">${escapeHtml(post.category || "مقاولات")}</a>
          </div>
          <h3><a href="${escapeHtml(href)}">${escapeHtml(post.title)}</a></h3>
          <p>${escapeHtml(post.excerpt)}</p>
          <p class="blog-card-foot">
            <a class="blog-read" href="${escapeHtml(href)}">اقرأ المقال</a>
            ${date ? `<span>${escapeHtml(date)}</span>` : ""}
            <span>${escapeHtml(author)}</span>
          </p>
        </div>
      </article>`;
}

function blogCards(list) {
  const featuredId = list.find((post) => post.featured)?.id || list[0]?.id;
  return list.map((post) => blogCard(post, post.id === featuredId)).join("");
}

function renderBlogHtml(req, category) {
  let html = fs.readFileSync(path.join(ROOT, "blog.html"), "utf8");
  const list = publishedPosts()
    .filter((post) => !category || post.category === category)
    .sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")));
  html = html.replace(/<div class="blog-grid" id="blogGrid">[\s\S]*?<\/div>/, `<div class="blog-grid" id="blogGrid">${blogCards(list) || `<p class="empty-note">لا توجد مقالات في هذا التصنيف.</p>`}</div>`);
  if (category) {
    html = html.replace(/(href|src)="(?!https?:|\/|#|tel:|mailto:)([^"]+)"/g, '$1="/$2"');
    const page = {
      path: categoryPath(category),
      metaTitle: `${category} | مدونة وديان نجران`,
      metaDescription: `مقالات تصنيف ${category} في مدونة وديان نجران.`,
      canonicalPath: categoryPath(category),
      ogTitle: `${category} | مدونة وديان نجران`,
      ogDescription: `مقالات تصنيف ${category} في مدونة وديان نجران.`,
      ogImage: list[0]?.cover || settings().defaultOgImage,
      index: true,
      follow: true,
    };
    return injectHead(html, pageSeo(page, req), []);
  }
  const blogPage = pages().find((page) => page.path === "/blog") || { path: "/blog", canonicalPath: "/blog", metaTitle: "المدونة | وديان نجران" };
  return injectHead(html, pageSeo(blogPage, req), pageSchemas(blogPage, pageSeo(blogPage, req)));
}

function renderPublicPage(file, req) {
  const html = fs.readFileSync(path.join(ROOT, file), "utf8");
  const pagePath = file === "index.html" ? "/" : `/${file}`;
  const page = pages().find((item) => item.file === file || item.path === pagePath);
  if (!page) return html;
  const meta = pageSeo(page, req);
  return injectHead(html, meta, pageSchemas(page, meta));
}

function sitemapXml(req) {
  const seo = settings();
  if (seo.sitemap?.enabled === false) return "";
  const base = siteBase(req, seo);
  const urls = [];
  for (const page of pages()) {
    if (page.index === false) continue;
    urls.push({ loc: absoluteUrl(base, page.canonicalPath || page.path), image: page.ogImage });
  }
  if (seo.sitemap?.includeCategories !== false) {
    const categories = [...new Set(publishedPosts().map((post) => post.category).filter(Boolean))];
    for (const category of categories) {
      urls.push({ loc: absoluteUrl(base, categoryPath(category)) });
    }
  }
  for (const post of publishedPosts()) {
    if (post.seo?.index === false) continue;
    const images = [];
    if (seo.sitemap?.includeImages !== false) {
      if (post.cover) images.push(post.cover);
      for (const block of post.body || []) {
        if (block.type === "image" && block.src) images.push(block.src);
      }
      for (const match of String(post.bodyHtml || "").matchAll(/<img\b[^>]*\bsrc=["']([^"']+)["']/gi)) images.push(match[1]);
    }
    urls.push({
      loc: String(post.seo?.canonical || "").trim() || absoluteUrl(base, postPath(post)),
      lastmod: post.updatedAt,
      images,
    });
    if (post.titleEn && post.bodyHtmlEn && post.seo?.index !== false) {
      urls.push({
        loc: absoluteUrl(base, `/en${postPath(post)}`),
        lastmod: post.updatedAt,
        images: post.coverEn || post.cover ? [post.coverEn || post.cover] : [],
      });
    }
  }
  const body = urls.map((entry) => {
    const images = (entry.images || []).map((src) => `
    <image:image><image:loc>${escapeXml(absoluteUrl(base, src))}</image:loc></image:image>`).join("");
    return `  <url>
    <loc>${escapeXml(absoluteUrl(base, entry.loc))}</loc>${entry.lastmod ? `\n    <lastmod>${escapeXml(entry.lastmod)}</lastmod>` : ""}${images}
  </url>`;
  }).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${body}
</urlset>
`;
}

function robotsTxt(req) {
  const seo = settings();
  const base = siteBase(req, seo);
  const lines = ["User-agent: *"];
  if (seo.robots?.allowPublic !== false) lines.push("Allow: /");
  lines.push("Allow: /css/", "Allow: /js/", "Allow: /assets/");
  if (seo.robots?.disallowAdmin !== false) {
    lines.push("Disallow: /admin", "Disallow: /admin.html", "Disallow: /api/", "Disallow: /data/admin.json");
  }
  for (const item of seo.robots?.extraDisallow || []) {
    const rule = String(item || "").trim();
    if (rule) lines.push(`Disallow: ${rule.startsWith("/") ? rule : `/${rule}`}`);
  }
  if (seo.sitemap?.enabled !== false) lines.push(`Sitemap: ${absoluteUrl(base, "/sitemap.xml")}`);
  return `${lines.join("\n")}\n`;
}

module.exports = {
  settings,
  pages,
  posts,
  publishedPosts,
  siteBase,
  postPath,
  renderArticleHtml,
  renderBlogHtml,
  renderPublicPage,
  sitemapXml,
  robotsTxt,
  articleSeo,
};
