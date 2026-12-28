(() => {
  const homeProjects = document.getElementById("homeProjects");
  const projectsApp = document.getElementById("projectsApp");
  const projectApp = document.getElementById("projectApp");

  const projectUrl = (id) => `/projects/${encodeURIComponent(id)}`;

  const escapeHtml = (value) =>
    String(value || "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");

  const assetUrl = (src) => {
    const value = String(src || "");
    if (!value || /^(https?:|\/|data:)/i.test(value)) return value;
    return `/${value}`;
  };

  let mediaMap = {};

  function resolveSrc(src) {
    const value = String(src || "");
    if (!value.startsWith("media:")) return assetUrl(value);
    return String(mediaMap[value.slice(6)] || "");
  }

  function hydrateProjects(projects) {
    for (const project of projects) {
      project.cover = resolveSrc(project.cover);
      for (const image of project.images || []) image.src = resolveSrc(image.src);
    }
    return projects;
  }

  function hydratePosts(posts) {
    for (const post of posts) {
      post.cover = resolveSrc(post.cover);
      for (const block of post.body || []) {
        if (block.type === "image") block.src = resolveSrc(block.src);
      }
    }
    return posts;
  }

  const postUrl = (post) => `/blog/${encodeURIComponent(post.slug || post.id)}`;

  const formatPostDate = (value) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleDateString("ar-EG", { day: "numeric", month: "long", year: "numeric" });
  };

  function blogCard(post, featured) {
    const href = postUrl(post);
    const date = formatPostDate(post.updatedAt);
    const author = post.author || "وديان نجران";
    return `
      <article class="blog-card blog-card--modern">
        <a href="${href}" class="blog-card-media">
          <img src="${escapeHtml(assetUrl(post.cover))}" alt="${escapeHtml(post.coverAlt || post.title)}" loading="lazy" />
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

  async function loadContent() {
    const response = await fetch("/data/content.json", { cache: "no-cache" });
    if (!response.ok) throw new Error("missing-content");
    const data = await response.json();
    mediaMap = data.media && typeof data.media === "object" ? data.media : {};
    return data;
  }

  function renderBlock(block) {
    if (block.type === "h2") return `<h2>${escapeHtml(block.text)}</h2>`;
    if (block.type === "h3") return `<h3>${escapeHtml(block.text)}</h3>`;
    if (block.type === "image") {
      const width = ["50", "75", "100"].includes(String(block.width)) ? String(block.width) : "100";
      const align = ["start", "center", "end"].includes(block.align) ? block.align : "center";
      return `<figure class="article-inline article-inline--${align}" style="width:${width}%">
        <img src="${escapeHtml(assetUrl(block.src))}" alt="${escapeHtml(block.alt || "")}" loading="lazy" decoding="async" />
        ${block.caption ? `<figcaption>${escapeHtml(block.caption)}</figcaption>` : ""}
      </figure>`;
    }
    return `<p>${escapeHtml(block.text)}</p>`;
  }

  function projectCard(project, href) {
    return `
      <a class="project-card project-card--modern" href="${href}">
        <img src="${escapeHtml(assetUrl(project.cover))}" alt="${escapeHtml(project.title)}" />
        <div class="project-card-info">
          <h3>${escapeHtml(project.title)}</h3>
          <p>${escapeHtml(project.cardSummary || project.summary)}</p>
        </div>
      </a>`;
  }

  function renderHome(projects) {
    if (!homeProjects || !projects.length) return;
    homeProjects.innerHTML = projects.map((project) => projectCard(project, projectUrl(project.id))).join("");
    const desc = document.getElementById("homeProjectsDesc");
    if (desc) desc.textContent = `${projects.length} مشاريع من أعمال المكتب.`;
  }

  function renderProjects(projects) {
    if (!projectsApp || !projects.length) return;
    const hash = decodeURIComponent(location.hash.replace("#", ""));
    if (hash && projects.some((project) => project.id === hash)) {
      location.replace(projectUrl(hash));
      return;
    }
    projectsApp.innerHTML = `
      <div class="projects-toolbar">
        <div>
          <p class="section-kicker">أعمال المكتب</p>
          <h2>مشاريع بتفاصيل التنفيذ</h2>
        </div>
      </div>
      <div class="project-showcase" id="projectShowcase">
        ${projects.map((project, index) => `
          <a class="showcase-card ${index === 0 ? "showcase-card--featured" : ""}" href="${projectUrl(project.id)}">
            <img src="${escapeHtml(assetUrl(project.cover))}" alt="${escapeHtml(project.title)}" />
            <span class="showcase-copy">
              <strong>${escapeHtml(project.title)}</strong>
              <small>${escapeHtml(project.cardSummary || project.summary)}</small>
            </span>
          </a>`).join("")}
      </div>`;
  }

  function renderProject(projects) {
    if (!projectApp) return;
    const pathId = location.pathname.match(/\/projects\/([^/]+?)(?:\.html)?$/);
    const id = pathId ? decodeURIComponent(pathId[1]) : new URLSearchParams(location.search).get("id");
    const project = projects.find((item) => item.id === id);
    if (!project) return;
    const images = project.images?.length ? project.images : [{ src: project.cover, alt: project.title }];
    document.title = `${project.title} | وديان نجران`;
    const descriptionTag = document.querySelector('meta[name="description"]');
    if (descriptionTag) descriptionTag.setAttribute("content", project.summary || project.cardSummary || "");
    projectApp.innerHTML = `
      <section class="page-hero">
        <div class="page-hero-media" aria-hidden="true">
          <img src="${escapeHtml(assetUrl(project.cover))}" alt="" />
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
            <img id="projectPageImage" src="${escapeHtml(assetUrl(images[0].src))}" alt="${escapeHtml(images[0].alt || project.title)}" />
            <div class="project-page-thumbs" id="projectPageThumbs">
              ${images.map((image, index) => `
                <button type="button" class="${index === 0 ? "is-active" : ""}" data-src="${escapeHtml(image.src)}" data-alt="${escapeHtml(image.alt || project.title)}">
                  <img src="${escapeHtml(assetUrl(image.src))}" alt="" />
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

    projectApp.addEventListener("click", (event) => {
      const thumb = event.target.closest("#projectPageThumbs button");
      if (!thumb) return;
      const main = document.getElementById("projectPageImage");
      main.src = assetUrl(thumb.dataset.src);
      main.alt = thumb.dataset.alt;
      projectApp.querySelectorAll("#projectPageThumbs button").forEach((button) => button.classList.toggle("is-active", button === thumb));
    });
  }

  function renderBlog(posts) {
    if (!blogGrid || !posts.length) return;
    const topic = location.pathname.match(/\/blog\/topic\/(.+?)(?:\.html)?$/);
    const category = topic ? decodeURIComponent(topic[1]) : "";
    const visible = posts.filter((post) => post.published !== false && (!category || post.category === category));
    if (!visible.length) return;
    const featuredId = visible.find((post) => post.featured)?.id || visible[0]?.id;
    blogGrid.innerHTML = visible.map((post) => blogCard(post, post.id === featuredId)).join("");
  }

  function renderArticle(posts) {
    if (!articleApp) return;
    if (document.documentElement.dataset.articleSsr === "1" && articleApp.children.length) return;
    const pathId = location.pathname.match(/\/blog\/([^/]+?)(?:\.html)?$/);
    const id = pathId ? decodeURIComponent(pathId[1]) : new URLSearchParams(location.search).get("id");
    const post = posts.find((item) => item.id === id && item.published !== false);
    if (!post) return;
    const metaTitle = post.seo?.metaTitle || `${post.title} | مدونة وديان نجران`;
    const metaDescription = post.seo?.metaDescription || post.excerpt || "";
    document.title = metaTitle;
    const descriptionTag = document.querySelector('meta[name="description"]');
    if (descriptionTag) descriptionTag.setAttribute("content", metaDescription);
    articleApp.innerHTML = `
      <section class="page-hero">
        <div class="page-hero-media" aria-hidden="true">
          <img src="${escapeHtml(assetUrl(post.cover))}" alt="" />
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
        <div class="article-cover"><img src="${escapeHtml(assetUrl(post.cover))}" alt="${escapeHtml(post.coverAlt || post.title)}" /></div>
        <div class="article-body">
          ${(post.body || []).map(renderBlock).join("")}
          <p><a class="btn btn-gold" href="/contact">اطلب معاينة مجانية</a></p>
        </div>
      </article>`;
  }

  async function boot() {
    try {
      const data = await loadContent();
      if (homeProjects || projectsApp || projectApp) {
        const projects = hydrateProjects([...(data.projects || [])].sort((a, b) => {
          const left = Number(String(a.id).replace("project-", "")) || 0;
          const right = Number(String(b.id).replace("project-", "")) || 0;
          return left - right;
        }));
        renderHome(projects);
        renderProjects(projects);
        renderProject(projects);
      }
    } catch {
      // Keep the HTML generated at build time.
    }
  }

  boot();
})();
