const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const sharp = require("sharp");
const seo = require("./seo");
const store = require("./store");

const ROOT = __dirname;
const PORT = Number(process.env.PORT || 5502);
const DATA = path.join(ROOT, "data");
const sessions = new Map();

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(path.join(DATA, file), "utf8"));
  } catch {
    return fallback;
  }
}

function writeJson(file, value) {
  fs.writeFileSync(path.join(DATA, file), JSON.stringify(value, null, 2), "utf8");
}

function send(res, status, body, headers = {}) {
  const payload = typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": typeof body === "object" && !Buffer.isBuffer(body) ? "application/json; charset=utf-8" : headers["Content-Type"] || "text/plain; charset=utf-8",
    ...headers,
  });
  res.end(payload);
}

function parseCookies(header = "") {
  return Object.fromEntries(
    header.split(";").map((part) => part.trim()).filter(Boolean).map((part) => {
      const index = part.indexOf("=");
      return [part.slice(0, index), decodeURIComponent(part.slice(index + 1))];
    })
  );
}

function currentUser(req) {
  const token = parseCookies(req.headers.cookie).wn_admin;
  if (!token || !sessions.has(token)) return null;
  return sessions.get(token);
}

function readBody(req, limit = 28 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(new Error("الملف أكبر من الحد المسموح"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function safeName(name, fallback) {
  const base = path.basename(String(name || fallback)).replace(/[^\w.\-]+/g, "-");
  return base || fallback;
}

async function optimizeImage(buffer, type) {
  let pipeline = sharp(buffer, { failOn: "none" }).rotate();
  const meta = await pipeline.metadata();
  if ((meta.width || 0) > 1600) pipeline = pipeline.resize({ width: 1600, withoutEnlargement: true });
  if (type === "image/png") return pipeline.png({ compressionLevel: 8 }).toBuffer();
  if (type === "image/webp") return pipeline.webp({ quality: 82 }).toBuffer();
  return pipeline.jpeg({ quality: 82, mozjpeg: true }).toBuffer();
}

async function saveImage(folder, file, index) {
  const ext = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" }[file.type];
  if (!ext) throw new Error("يُسمح بصور JPG أو PNG أو WEBP فقط");
  const raw = String(file.data || "").replace(/^data:[^;]+;base64,/, "");
  const original = Buffer.from(raw, "base64");
  if (!original.length || original.length > 6 * 1024 * 1024) throw new Error("حجم الصورة غير مناسب");
  const buffer = await optimizeImage(original, file.type);
  fs.mkdirSync(folder, { recursive: true });
  const stem = safeName(file.name, "photo").replace(/\.(jpe?g|png|webp)$/i, "") || "photo";
  const filename = `${String(index).padStart(2, "0")}-${stem}${ext}`;
  fs.writeFileSync(path.join(folder, filename), buffer);
  return filename;
}

function parseBodyBlocks(body) {
  if (Array.isArray(body.bodyBlocks)) {
    return body.bodyBlocks.map((block) => {
      if (block.type === "image") {
        return {
          type: "image",
          src: String(block.src || "").trim(),
          alt: String(block.alt || "").trim(),
          caption: String(block.caption || "").trim(),
          align: ["start", "center", "end"].includes(block.align) ? block.align : "center",
          width: ["50", "75", "100"].includes(String(block.width)) ? String(block.width) : "100",
        };
      }
      if (block.type === "h2" || block.type === "h3") return { type: block.type, text: String(block.text || "").trim() };
      return { type: "p", text: String(block.text || "").trim() };
    }).filter((block) => block.type === "image" ? block.src : block.text);
  }
  const content = String(body.body || "").trim();
  return content.split(/\n\s*\n/).map((block) => block.trim()).filter(Boolean).map((block) => {
    if (block.startsWith("### ")) return { type: "h3", text: block.slice(4).trim() };
    if (block.startsWith("## ")) return { type: "h2", text: block.slice(3).trim() };
    return { type: "p", text: block.replace(/\n/g, " ") };
  });
}

function postSeoFrom(body, fallback = {}) {
  const seoBody = body.seo || {};
  return {
    metaTitle: String(seoBody.metaTitle ?? fallback.metaTitle ?? "").trim(),
    metaDescription: String(seoBody.metaDescription ?? fallback.metaDescription ?? "").trim(),
    canonical: String(seoBody.canonical ?? fallback.canonical ?? "").trim(),
    ogTitle: String(seoBody.ogTitle ?? fallback.ogTitle ?? "").trim(),
    ogDescription: String(seoBody.ogDescription ?? fallback.ogDescription ?? "").trim(),
    ogImage: String(seoBody.ogImage ?? fallback.ogImage ?? "").trim(),
    index: seoBody.index !== false && seoBody.index !== "false",
    follow: seoBody.follow !== false && seoBody.follow !== "false",
  };
}

function removeInside(relativePath) {
  const target = path.normalize(path.join(ROOT, relativePath));
  if (!target.startsWith(ROOT) || target === ROOT) return;
  fs.rmSync(target, { recursive: true, force: true });
}

function nextProjectId(projects) {
  const numbers = projects.map((item) => Number(String(item.id).replace("project-", "")) || 0);
  return `project-${Math.max(0, ...numbers) + 1}`;
}

function slugify(title) {
  const slug = String(title || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^\w\u0600-\u06FF-]+/g, "")
    .slice(0, 48);
  return slug || `post-${Date.now()}`;
}

function serveStatic(req, res) {
  const url = new URL(req.url, "http://127.0.0.1");
  let pathname = decodeURIComponent(url.pathname);
  if (pathname === "/") pathname = "/index.html";
  else if (pathname === "/admin") pathname = "/admin.html";
  else if (!path.extname(pathname) && fs.existsSync(path.join(ROOT, pathname.replace(/^\//, "") + ".html"))) pathname += ".html";
  if (
    pathname === "/data/admin.json" ||
    pathname === "/data/firebase-service-account.json" ||
    pathname === "/server.js" ||
    pathname === "/store.js"
  ) {
    send(res, 404, "Not found");
    return;
  }
  const filePath = path.normalize(path.join(ROOT, pathname));
  if (!filePath.startsWith(ROOT)) {
    send(res, 403, "Forbidden");
    return;
  }
  fs.readFile(filePath, (error, data) => {
    if (error) {
      send(res, 404, "Not found");
      return;
    }
    const type = MIME[path.extname(filePath).toLowerCase()] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": type });
    res.end(data);
  });
}

async function handleApi(req, res) {
  const url = new URL(req.url, "http://127.0.0.1");

  if (req.method === "GET" && url.pathname === "/api/session") {
    send(res, 200, { ok: Boolean(currentUser(req)) });
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/export-content") {
    const { spawnSync } = require("child_process");
    const exported = spawnSync(process.execPath, [path.join(ROOT, "tools", "export-content.js")], {
      cwd: ROOT,
      encoding: "utf8",
    });
    if (exported.status !== 0) {
      send(res, 500, { ok: false });
      return;
    }
    send(res, 200, { ok: true });
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/login") {
    const body = JSON.parse((await readBody(req, 20_000)) || "{}");
    const email = String(body.username || body.email || "").trim().toLowerCase();
    let signedIn;
    try {
      signedIn = await store.signIn(email, String(body.password || ""));
    } catch (error) {
      send(res, error.status || 401, { error: error.message || "بيانات الدخول غير صحيحة" });
      return;
    }
    const token = crypto.randomBytes(24).toString("hex");
    sessions.set(token, signedIn);
    send(res, 200, { ok: true }, {
      "Set-Cookie": `wn_admin=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=28800`,
    });
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/logout") {
    const token = parseCookies(req.headers.cookie).wn_admin;
    if (token) sessions.delete(token);
    send(res, 200, { ok: true }, {
      "Set-Cookie": "wn_admin=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0",
    });
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/projects") {
    send(res, 200, store.get("projects"));
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/posts") {
    send(res, 200, store.get("posts"));
    return;
  }

  if (!currentUser(req)) {
    send(res, 401, { error: "يلزم تسجيل الدخول" });
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/projects") {
    const body = JSON.parse((await readBody(req)) || "{}");
    const title = String(body.title || "").trim();
    const summary = String(body.summary || "").trim();
    const images = Array.isArray(body.images) ? body.images : [];
    if (!title || !summary || !images.length) {
      send(res, 400, { error: "اكتب اسم المشروع والوصف وارفع صورة واحدة على الأقل" });
      return;
    }
    const projects = store.get("projects").slice();
    const id = nextProjectId(projects);
    const folder = path.join(ROOT, "assets", "photos", id);
    const saved = [];
    for (const [index, file] of images.entries()) {
      const filename = await saveImage(folder, file, index + 1);
      saved.push({
        src: `assets/photos/${id}/${filename}`,
        alt: `${title} — صورة ${index + 1}`,
      });
    }
    const facts = String(body.facts || "")
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    if (!facts.some((line) => line.includes("وديان نجران"))) {
      facts.push("تنفيذ: م. حسام خليل — وديان نجران");
    }
    const project = {
      id,
      title,
      summary,
      cardSummary: String(body.cardSummary || summary).trim(),
      cover: saved[0].src,
      facts,
      images: saved,
    };
    projects.push(project);
    await store.setProjects(projects);
    send(res, 201, project);
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/posts") {
    const body = JSON.parse((await readBody(req)) || "{}");
    const title = String(body.title || "").trim();
    const excerpt = String(body.excerpt || "").trim();
    const blocks = parseBodyBlocks(body);
    if (!title || !excerpt || !blocks.length || !body.cover) {
      send(res, 400, { error: "أكمل عنوان المقال والمقدمة والنص وصورة الغلاف" });
      return;
    }
    const posts = store.get("posts").slice();
    let id = slugify(title);
    if (posts.some((post) => post.id === id)) id = `${id}-${Date.now()}`;
    const folder = path.join(ROOT, "assets", "photos", "blog");
    const filename = await saveImage(folder, body.cover, posts.length + 1);
    const cover = `assets/photos/blog/${filename}`;
    const post = {
      id,
      title,
      category: String(body.category || "مقاولات").trim() || "مقاولات",
      readTime: String(body.readTime || "4 دقائق قراءة").trim(),
      excerpt,
      cover,
      coverAlt: String(body.coverAlt || title).trim() || title,
      published: body.published !== false,
      updatedAt: new Date().toISOString().slice(0, 10),
      body: blocks,
      seo: postSeoFrom(body, { ogImage: cover }),
    };
    posts.unshift(post);
    await store.setPosts(posts);
    send(res, 201, post);
    return;
  }

  if (req.method === "DELETE" && url.pathname.startsWith("/api/projects/")) {
    const id = decodeURIComponent(url.pathname.slice("/api/projects/".length));
    const projects = store.get("projects");
    const removed = projects.find((item) => item.id === id);
    await store.setProjects(projects.filter((item) => item.id !== id));
    if (removed && /^project-\d+$/.test(id)) removeInside(path.join("assets", "photos", id));
    send(res, 200, { ok: true });
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/media") {
    const body = JSON.parse((await readBody(req)) || "{}");
    if (!body.file) {
      send(res, 400, { error: "ارفع صورة" });
      return;
    }
    const folder = path.join(ROOT, "assets", "photos", "blog");
    const filename = await saveImage(folder, body.file, Date.now());
    send(res, 201, { src: `assets/photos/blog/${filename}` });
    return;
  }

  if (req.method === "PUT" && url.pathname.startsWith("/api/posts/")) {
    const id = decodeURIComponent(url.pathname.slice("/api/posts/".length));
    const body = JSON.parse((await readBody(req)) || "{}");
    const posts = store.get("posts").slice();
    const index = posts.findIndex((item) => item.id === id);
    if (index < 0) {
      send(res, 404, { error: "المقال غير موجود" });
      return;
    }
    const current = posts[index];
    const blocks = parseBodyBlocks(body);
    const title = String(body.title || current.title).trim();
    const excerpt = String(body.excerpt || current.excerpt).trim();
    if (!title || !excerpt || !blocks.length) {
      send(res, 400, { error: "أكمل عنوان المقال والمقدمة والنص" });
      return;
    }
    let cover = current.cover;
    if (body.cover?.data) {
      const folder = path.join(ROOT, "assets", "photos", "blog");
      const filename = await saveImage(folder, body.cover, Date.now());
      cover = `assets/photos/blog/${filename}`;
    }
    const seoFields = postSeoFrom(body, current.seo || {});
    if (!seoFields.ogImage) seoFields.ogImage = cover;
    posts[index] = {
      ...current,
      title,
      category: String(body.category || current.category).trim(),
      readTime: String(body.readTime || current.readTime).trim(),
      excerpt,
      cover,
      coverAlt: String(body.coverAlt || current.coverAlt || title).trim(),
      published: body.published !== false,
      updatedAt: new Date().toISOString().slice(0, 10),
      body: blocks,
      seo: seoFields,
    };
    await store.setPosts(posts);
    send(res, 200, posts[index]);
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/seo") {
    send(res, 200, { settings: store.get("seo"), pages: store.get("pages") });
    return;
  }

  if (req.method === "PUT" && url.pathname === "/api/seo") {
    const body = JSON.parse((await readBody(req, 200_000)) || "{}");
    const current = store.get("seo") || {};
    const next = {
      ...current,
      ...body,
      canonicalBaseUrl: String(body.canonicalBaseUrl ?? current.canonicalBaseUrl ?? "").trim().replace(/\/$/, ""),
      robots: { ...(current.robots || {}), ...(body.robots || {}) },
      sitemap: { ...(current.sitemap || {}), ...(body.sitemap || {}) },
      schema: { ...(current.schema || {}), ...(body.schema || {}) },
      canonical: { ...(current.canonical || {}), ...(body.canonical || {}) },
    };
    await store.setSeo(next);
    send(res, 200, next);
    return;
  }

  if (req.method === "PUT" && url.pathname === "/api/pages") {
    const body = JSON.parse((await readBody(req, 200_000)) || "{}");
    if (!Array.isArray(body.pages)) {
      send(res, 400, { error: "بيانات الصفحات غير مكتملة" });
      return;
    }
    await store.setPages(body.pages);
    send(res, 200, body.pages);
    return;
  }

  if (req.method === "DELETE" && url.pathname.startsWith("/api/posts/")) {
    const id = decodeURIComponent(url.pathname.slice("/api/posts/".length));
    const posts = store.get("posts");
    const removed = posts.find((item) => item.id === id);
    const remaining = posts.filter((item) => item.id !== id);
    await store.setPosts(remaining);
    const cover = String(removed?.cover || "");
    if (cover.startsWith("assets/photos/blog/") && !remaining.some((item) => item.cover === cover)) {
      removeInside(cover);
    }
    send(res, 200, { ok: true });
    return;
  }

  send(res, 404, { error: "المسار غير موجود" });
}

const PUBLIC_PAGES = new Set(["index.html", "about.html", "services.html", "projects.html", "testimonials.html", "contact.html"]);

function sendHtml(res, status, html) {
  res.writeHead(status, { "Content-Type": "text/html; charset=utf-8" });
  res.end(html);
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://127.0.0.1");
    if (url.pathname.startsWith("/api/")) {
      await handleApi(req, res);
      return;
    }
    if (req.method === "GET" && url.pathname === "/sitemap.xml") {
      const xml = seo.sitemapXml(req);
      if (!xml) {
        send(res, 404, "Sitemap disabled");
        return;
      }
      res.writeHead(200, { "Content-Type": "application/xml; charset=utf-8" });
      res.end(xml);
      return;
    }
    if (req.method === "GET" && url.pathname === "/robots.txt") {
      res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
      res.end(seo.robotsTxt(req));
      return;
    }
    if (req.method === "GET" && (url.pathname === "/blog" || url.pathname === "/blog.html")) {
      sendHtml(res, 200, seo.renderBlogHtml(req));
      return;
    }
    const topicMatch = url.pathname.match(/^\/blog\/topic\/(.+?)(?:\.html)?$/);
    if (req.method === "GET" && topicMatch) {
      sendHtml(res, 200, seo.renderBlogHtml(req, decodeURIComponent(topicMatch[1])));
      return;
    }
    const englishArticleMatch = url.pathname.match(/^\/en\/blog\/([^/]+?)(?:\.html)?$/);
    const articleMatch = url.pathname.match(/^\/blog\/([^/]+?)(?:\.html)?$/);
    if (req.method === "GET" && (articleMatch || englishArticleMatch)) {
      const match = englishArticleMatch || articleMatch;
      const id = decodeURIComponent(match[1]);
      const post = seo.publishedPosts().find((item) => (item.slug || item.id) === id || item.id === id);
      if (!post) {
        send(res, 404, "Not found");
        return;
      }
      sendHtml(res, 200, seo.renderArticleHtml(post, req, Boolean(englishArticleMatch)));
      return;
    }
    if (req.method === "GET" && /\.html$/i.test(url.pathname)) {
      const clean = url.pathname.toLowerCase() === "/index.html" ? "/" : url.pathname.replace(/\.html$/i, "");
      res.writeHead(301, { Location: clean + url.search });
      res.end();
      return;
    }
    const projectMatch = url.pathname.match(/^\/projects\/([^/]+)$/);
    if (req.method === "GET" && projectMatch) {
      sendHtml(res, 200, fs.readFileSync(path.join(ROOT, "project.html"), "utf8"));
      return;
    }
    let pathname = decodeURIComponent(url.pathname);
    if (pathname === "/") pathname = "/index.html";
    else if (/^\/(about|services|projects|testimonials|contact)$/.test(pathname)) pathname += ".html";
    else if (/^\/services\/[a-z0-9-]+$/.test(pathname)) pathname += ".html";
    const file = pathname.replace(/^\//, "");
    const isServicePage = /^services\/[a-z0-9-]+\.html$/.test(file);
    if (req.method === "GET" && (PUBLIC_PAGES.has(file) || isServicePage)) {
      if (isServicePage && !fs.existsSync(path.join(ROOT, file))) {
        send(res, 404, "Not found");
        return;
      }
      const html = seo.renderPublicPage(file, req);
      sendHtml(res, 200, html);
      return;
    }
    serveStatic(req, res);
  } catch (error) {
    send(res, 400, { error: error.message || "تعذر تنفيذ الطلب" });
  }
});

store.init()
  .then(() => {
    console.log("Firestore data is ready");
  })
  .catch((error) => {
    console.error("Firestore init failed:", error.message);
  })
  .finally(() => {
    server.listen(PORT, "127.0.0.1", () => {
      console.log(`WODYAN NAJRAN running on http://127.0.0.1:${PORT}`);
    });
  });
