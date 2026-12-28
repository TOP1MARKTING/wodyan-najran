function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function assetUrl(src, media) {
  const value = String(src || "");
  if (value.startsWith("media:")) return String((media || {})[value.slice(6)] || "");
  if (!value || /^(https?:|\/|data:)/i.test(value)) return value;
  return `/${value}`;
}

function projectUrl(id) {
  return `/projects/${encodeURIComponent(id)}`;
}

function postUrl(post) {
  return `/blog/${encodeURIComponent(post.slug || post.id)}`;
}

function formatPostDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("ar-EG", { day: "numeric", month: "long", year: "numeric" });
}

function sortedProjects(projects) {
  return [...projects].sort((a, b) => {
    const left = Number(String(a.id).replace("project-", "")) || 0;
    const right = Number(String(b.id).replace("project-", "")) || 0;
    return left - right;
  });
}

function publishedPosts(posts) {
  return posts
    .filter((post) => post.published !== false)
    .sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")));
}

function projectCard(project, media) {
  return `
      <a class="project-card project-card--modern" href="${projectUrl(project.id)}">
        <img src="${escapeHtml(assetUrl(project.cover, media))}" alt="${escapeHtml(project.title)}" />
        <div class="project-card-info">
          <h3>${escapeHtml(project.title)}</h3>
          <p>${escapeHtml(project.cardSummary || project.summary)}</p>
        </div>
      </a>`;
}

function blogCard(post, featured, media) {
  const href = postUrl(post);
  const date = formatPostDate(post.updatedAt);
  const author = post.author || "وديان نجران";
  return `
      <article class="blog-card blog-card--modern">
        <a href="${href}" class="blog-card-media">
          <img src="${escapeHtml(assetUrl(post.cover, media))}" alt="${escapeHtml(post.coverAlt || post.title)}" loading="lazy" />
        </a>
        <div class="blog-card-body">
          <div class="blog-card-tags">
            ${featured ? `<span class="blog-tag blog-tag--hot">رائج</span>` : ""}
            <a class="blog-tag" href="/blog/topic/${encodeURIComponent(post.category || "مقاولات")}">${escapeHtml(post.category || "مقاولات")}</a>
          </div>
          <h3><a href="${href}">${escapeHtml(post.title)}</a></h3>
          <p>${escapeHtml(post.excerpt)}</p>
          <p class="blog-card-foot">
            <a class="blog-read" href="${href}">اقرأ المقال</a>
            ${date ? `<span>${escapeHtml(date)}</span>` : ""}
            <span>${escapeHtml(author)}</span>
          </p>
        </div>
      </article>`;
}

function renderBlock(block, media) {
  if (block.type === "h2") return `<h2>${escapeHtml(block.text)}</h2>`;
  if (block.type === "h3") return `<h3>${escapeHtml(block.text)}</h3>`;
  if (block.type === "image") {
    const width = ["50", "75", "100"].includes(String(block.width)) ? String(block.width) : "100";
    const align = ["start", "center", "end"].includes(block.align) ? block.align : "center";
    return `<figure class="article-inline article-inline--${align}" style="width:${width}%">
        <img src="${escapeHtml(assetUrl(block.src, media))}" alt="${escapeHtml(block.alt || "")}" loading="lazy" decoding="async" />
        ${block.caption ? `<figcaption>${escapeHtml(block.caption)}</figcaption>` : ""}
      </figure>`;
  }
  return `<p>${escapeHtml(block.text)}</p>`;
}

function homeProjectsHtml(projects, media) {
  return sortedProjects(projects).map((project) => projectCard(project, media)).join("");
}

function projectsHtml(projects, media) {
  const list = sortedProjects(projects);
  return `
      <div class="projects-toolbar">
        <div>
          <p class="section-kicker">أعمال المكتب</p>
          <h2>مشاريع بتفاصيل التنفيذ</h2>
        </div>
      </div>
      <div class="project-showcase" id="projectShowcase">
        ${list.map((project, index) => `
          <a class="showcase-card ${index === 0 ? "showcase-card--featured" : ""}" href="${projectUrl(project.id)}">
            <img src="${escapeHtml(assetUrl(project.cover, media))}" alt="${escapeHtml(project.title)}" />
            <span class="showcase-copy">
              <strong>${escapeHtml(project.title)}</strong>
              <small>${escapeHtml(project.cardSummary || project.summary)}</small>
            </span>
          </a>`).join("")}
      </div>`;
}

function blogHtml(posts, media, category) {
  const visible = publishedPosts(posts).filter((post) => !category || post.category === category);
  const featuredId = visible.find((post) => post.featured)?.id || publishedPosts(posts)[0]?.id;
  return visible.map((post) => blogCard(post, post.id === featuredId, media)).join("");
}

function articleHtml(post, media) {
  return `
      <section class="page-hero">
        <div class="page-hero-media" aria-hidden="true">
          <img src="${escapeHtml(assetUrl(post.cover, media))}" alt="" />
          <div class="page-hero-veil"></div>
          <div class="page-hero-curve"></div>
        </div>
        <div class="page-hero-content">
          <p class="eyebrow" style="color: var(--gold-soft)">${escapeHtml(post.category)}</p>
          <h1>${escapeHtml(post.title)}</h1>
          <p>${escapeHtml(post.excerpt)}</p>
        </div>
      </section>
      <article class="article">
        <p class="article-meta">مدونة وديان نجران</p>
        <div class="article-cover"><img src="${escapeHtml(assetUrl(post.cover, media))}" alt="${escapeHtml(post.coverAlt || post.title)}" /></div>
        <div class="article-body">
          ${(post.body || []).map((block) => renderBlock(block, media)).join("")}
          <p><a class="btn btn-gold" href="/contact">اطلب معاينة مجانية</a></p>
        </div>
      </article>`;
}

function projectHtml(project, media) {
  const images = project.images?.length ? project.images : [{ src: project.cover, alt: project.title }];
  return `
      <section class="page-hero">
        <div class="page-hero-media" aria-hidden="true">
          <img src="${escapeHtml(assetUrl(project.cover, media))}" alt="" />
          <div class="page-hero-veil"></div>
          <div class="page-hero-curve"></div>
        </div>
        <div class="page-hero-content">
          <p class="eyebrow" style="color: var(--gold-soft)"><a href="/projects">مشاريعنا</a></p>
          <h1>${escapeHtml(project.title)}</h1>
          <p>${escapeHtml(project.cardSummary || project.summary)}</p>
        </div>
      </section>
      <section class="section">
        <div class="container project-page">
          <a class="project-page-back" href="/projects">كل المشاريع</a>
          <div class="project-page-gallery">
            <img id="projectPageImage" src="${escapeHtml(assetUrl(images[0].src, media))}" alt="${escapeHtml(images[0].alt || project.title)}" />
            <div class="project-page-thumbs" id="projectPageThumbs">
              ${images.map((image, index) => `
                <button type="button" class="${index === 0 ? "is-active" : ""}" data-src="${escapeHtml(assetUrl(image.src, media))}" data-alt="${escapeHtml(image.alt || project.title)}">
                  <img src="${escapeHtml(assetUrl(image.src, media))}" alt="" />
                </button>`).join("")}
            </div>
          </div>
          <div class="project-page-copy">
            <p>${escapeHtml(project.summary)}</p>
            <ul class="project-facts">${(project.facts || []).map((fact) => `<li>${escapeHtml(fact)}</li>`).join("")}</ul>
            <a class="btn btn-gold" href="/contact">اطلب معاينة</a>
          </div>
        </div>
      </section>`;
}

module.exports = {
  sortedProjects,
  publishedPosts,
  homeProjectsHtml,
  projectsHtml,
  blogHtml,
  articleHtml,
  projectHtml,
};
