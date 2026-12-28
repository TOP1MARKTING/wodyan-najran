(() => {
  const loginView = document.getElementById("loginView");
  const dashView = document.getElementById("dashView");
  const loginForm = document.getElementById("loginForm");
  const loginNote = document.getElementById("loginNote");
  const projectForm = document.getElementById("projectForm");
  const projectNote = document.getElementById("projectNote");
  const projectList = document.getElementById("projectList");
  const postForm = document.getElementById("postForm");
  const postNote = document.getElementById("postNote");
  const postList = document.getElementById("postList");
  const postListNote = document.getElementById("postListNote");
  let projectsCache = [];
  let postsCache = [];
  let listsReady = false;
  let listsPromise = null;
  let slugTouched = false;
  const editorRanges = { ar: null, en: null };
  const coverState = { ar: "", en: "" };
  const inlineFiles = { ar: "postInlineImages", en: "postInlineImagesEn" };
  const editorIds = { ar: "postBodyEditor", en: "postBodyEditorEn" };
  const mediaCache = {};

  const viewMeta = {
    overview: ["لوحة الإدارة", "نظرة عامة"],
    projects: ["المحتوى", "المشاريع"],
    blog: ["المحتوى و SEO", "المدونة"],
    "blog-editor": ["المحتوى و SEO", "تحرير المقال"],
  };

  const escapeHtml = (value) =>
    String(value || "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");

  const assetUrl = (src) => {
    const value = String(src || "");
    if (!value) return "";
    if (/^(https?:|\/|data:)/i.test(value)) return value;
    return `/${value}`;
  };

  function nextProjectId(projects) {
    const numbers = projects.map((item) => Number(String(item.id).replace("project-", "")) || 0);
    return `project-${Math.max(0, ...numbers) + 1}`;
  }

  async function compressImage(file, maxWidth = 1400, quality = 0.74) {
    if (!file || !String(file.type || "").startsWith("image/")) throw new Error("يُسمح بصور JPG أو PNG أو WEBP فقط");
    const bitmap = await createImageBitmap(file);
    const scale = bitmap.width > maxWidth ? maxWidth / bitmap.width : 1;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (!blob) throw new Error("تعذر تجهيز الصورة");
    return blob;
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("تعذر قراءة الصورة"));
      reader.readAsDataURL(blob);
    });
  }

  async function resolveSrc(src) {
    const value = String(src || "");
    if (!value.startsWith("media:")) return assetUrl(value);
    const id = value.slice(6);
    if (mediaCache[id]) return mediaCache[id];
    const snap = await window.wnDb.collection("wodyan_media").doc(id).get();
    const url = snap.exists ? String(snap.data().dataUrl || "") : "";
    mediaCache[id] = url;
    return url;
  }

  async function uploadImage(file) {
    let blob = await compressImage(file, 1600, 0.78);
    let dataUrl = await blobToDataUrl(blob);
    if (dataUrl.length > 700000) {
      blob = await compressImage(file, 1200, 0.68);
      dataUrl = await blobToDataUrl(blob);
    }
    if (dataUrl.length > 850000) {
      blob = await compressImage(file, 900, 0.58);
      dataUrl = await blobToDataUrl(blob);
    }
    if (!dataUrl.startsWith("data:image/jpeg") || dataUrl.length > 900000) {
      throw new Error("الصورة كبيرة، اختار صورة أصغر");
    }
    const id = `img-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    await window.wnDb.collection("wodyan_media").doc(id).set({
      contentType: "image/jpeg",
      dataUrl,
      createdAt: new Date().toISOString(),
    });
    mediaCache[id] = dataUrl;
    return `media:${id}`;
  }

  async function loadPosts() {
    const snap = await window.wnDb.collection("wodyan_posts").get();
    return snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  }

  function slugify(value) {
    return String(value || "")
      .normalize("NFKD")
      .toLowerCase()
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80);
  }

  function sanitizeArticleHtml(value) {
    const parser = new DOMParser();
    const source = parser.parseFromString(String(value || ""), "text/html");
    const allowed = new Set(["P", "H2", "H3", "UL", "OL", "LI", "STRONG", "B", "EM", "I", "A", "FIGURE", "IMG", "FIGCAPTION", "BLOCKQUOTE", "BR", "HR"]);
    const safeUrl = (raw, image = false) => {
      const url = String(raw || "").trim();
      if (/^(https?:\/\/|\/|#|media:)/i.test(url)) return url;
      if (!image && /^(mailto:|tel:)/i.test(url)) return url;
      return "";
    };
    const clean = (node) => {
      if (node.nodeType === Node.TEXT_NODE) return document.createTextNode(node.nodeValue || "");
      if (node.nodeType !== Node.ELEMENT_NODE) return document.createDocumentFragment();
      const tag = node.tagName;
      const fragment = document.createDocumentFragment();
      if (!allowed.has(tag)) {
        [...node.childNodes].forEach((child) => fragment.append(clean(child)));
        return fragment;
      }
      const element = document.createElement(tag.toLowerCase());
      if (tag === "A") {
        const href = safeUrl(node.getAttribute("href"));
        if (href) element.setAttribute("href", href);
        if (/^https?:\/\//i.test(href)) {
          element.setAttribute("target", "_blank");
          element.setAttribute("rel", "noopener noreferrer nofollow");
        }
      }
      if (tag === "IMG") {
        const src = safeUrl(node.getAttribute("data-media-src") || node.getAttribute("src"), true);
        if (!src) return fragment;
        element.setAttribute("src", src);
        element.setAttribute("alt", String(node.getAttribute("alt") || "").slice(0, 180));
        if (node.title) element.setAttribute("title", String(node.title).slice(0, 180));
        return element;
      }
      if (/^H[23]$/.test(tag)) {
        const id = String(node.id || "");
        if (/^section-[\w-]+$/.test(id)) element.id = id;
      }
      [...node.childNodes].forEach((child) => element.append(clean(child)));
      return element;
    };
    const output = document.createElement("div");
    [...source.body.childNodes].forEach((node) => output.append(clean(node)));
    return output.innerHTML.trim();
  }

  async function hydrateArticleHtml(value) {
    const container = document.createElement("div");
    container.innerHTML = String(value || "");
    for (const image of container.querySelectorAll("img[src^='media:']")) {
      const original = image.getAttribute("src");
      image.dataset.mediaSrc = original;
      image.src = await resolveSrc(original);
    }
    return container.innerHTML;
  }

  function legacyBodyHtml(blocks) {
    return (blocks || []).map((block) => {
      const text = escapeHtml(block.text || "");
      if (block.type === "h2" || block.type === "h3") return `<${block.type}>${text}</${block.type}>`;
      if (block.type === "image") return `<figure><img src="${escapeHtml(block.src || "")}" alt="${escapeHtml(block.alt || "")}" />${block.caption ? `<figcaption>${escapeHtml(block.caption)}</figcaption>` : ""}</figure>`;
      return `<p>${text}</p>`;
    }).join("\n");
  }

  function postPath(post) {
    return `/blog/${encodeURIComponent(post.slug || post.id)}`;
  }

  async function refreshPostList() {
    postsCache = await loadPosts();
    postsCache.sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")));
    document.getElementById("statPosts").textContent = String(postsCache.filter((post) => post.published).length);
    const rows = [];
    for (const post of postsCache) {
      const cover = await resolveSrc(post.cover);
      rows.push(`
      <li>
        <img src="${escapeHtml(cover || assetUrl(post.cover))}" alt="" />
        <span>
          <strong>${escapeHtml(post.title || "بدون عنوان")}</strong>
          <small>${post.published ? "منشور" : "مسودة"} · ${escapeHtml(post.category || "بدون تصنيف")} · ${escapeHtml(post.slug || post.id)}</small>
        </span>
        <span class="row-actions">
          <button type="button" class="edit-btn" data-edit-post="${escapeHtml(post.id)}">تعديل</button>
          ${post.published ? `<a class="post-preview-link" href="${escapeHtml(postPath(post))}" target="_blank" rel="noopener">عرض</a>` : ""}
          <button type="button" data-delete-post="${escapeHtml(post.id)}">حذف</button>
        </span>
      </li>`);
    }
    postList.innerHTML = rows.join("") || "<li>لا توجد مقالات بعد — ابدأ بمقال جديد.</li>";
    return postsCache;
  }

  function setEditorHtml(language, html) {
    const editor = document.getElementById(editorIds[language]);
    const preview = document.getElementById(language === "ar" ? "postBodyPreview" : "postBodyPreviewEn");
    editor.innerHTML = html || "";
    editor.hidden = false;
    preview.hidden = true;
    populateHeadingTargets(language);
  }

  function populateHeadingTargets(language) {
    const editor = document.getElementById(editorIds[language]);
    const headings = [...editor.querySelectorAll("h2,h3")];
    headings.forEach((heading, index) => {
      if (!heading.id) heading.id = `section-${index + 1}`;
    });
    const select = document.querySelector(`[data-internal-tool="${language}"] [data-heading-target]`);
    if (!select) return;
    select.innerHTML = headings.map((heading) => `<option value="#${escapeHtml(heading.id)}">${escapeHtml(heading.textContent.trim() || `قسم ${heading.id}`)}</option>`).join("") || `<option value="">${language === "ar" ? "أضف عناوين H2/H3 أولاً" : "Add H2/H3 headings first"}</option>`;
  }

  function updateSearchPreview() {
    const values = new FormData(postForm);
    const slug = String(values.get("slug") || "slug").trim() || "slug";
    const title = String(values.get("metaTitle") || values.get("title") || "عنوان المقال").trim();
    const titleEn = String(values.get("metaTitleEn") || values.get("titleEn") || "Article title").trim();
    document.getElementById("postSearchPreview").textContent = `wodyannajran.com › blog › ${slug} | ${title}`;
    document.getElementById("postSearchPreviewEn").textContent = `wodyannajran.com › en › blog › ${slug} | ${titleEn}`;
    for (const name of ["metaTitle", "metaDescription", "metaTitleEn", "metaDescriptionEn"]) {
      const counter = document.querySelector(`[data-count="${name}"]`);
      if (counter) counter.textContent = String(String(values.get(name) || "").length);
    }
  }

  async function openPostEditor(post) {
    postForm.reset();
    postNote.textContent = "";
    postForm.elements.namedItem("postId").value = post?.id || "";
    document.getElementById("postFormTitle").textContent = post ? "تعديل المقال" : "مقال جديد";
    const fields = ["title", "titleEn", "slug", "category", "excerpt", "excerptEn", "author", "coverAlt", "coverAltEn", "metaTitle", "metaDescription", "metaTitleEn", "metaDescriptionEn"];
    for (const key of fields) {
      const legacyValue = key.startsWith("meta") ? post?.seo?.[key] : "";
      postForm.elements.namedItem(key).value = post?.[key] || (key === "slug" ? post?.id : legacyValue) || "";
    }
    postForm.elements.namedItem("tags").value = (post?.tags || []).join(", ");
    postForm.elements.namedItem("published").value = post?.published !== false ? "true" : "false";
    postForm.elements.namedItem("featured").checked = Boolean(post?.featured);
    slugTouched = Boolean(post);
    coverState.ar = post?.cover || "";
    coverState.en = post?.coverEn || "";
    for (const [language, path, id] of [["ar", coverState.ar, "postCoverPreview"], ["en", coverState.en, "postCoverPreviewEn"]]) {
      const image = document.getElementById(id);
      image.src = path ? await resolveSrc(path) : "";
      image.hidden = !path;
    }
    setEditorHtml("ar", await hydrateArticleHtml(post?.bodyHtml || legacyBodyHtml(post?.body)));
    setEditorHtml("en", await hydrateArticleHtml(post?.bodyHtmlEn || ""));
    document.getElementById("postCover").value = "";
    document.getElementById("postCoverEn").value = "";
    document.getElementById("postInlineImages").value = "";
    document.getElementById("postInlineImagesEn").value = "";
    updateSearchPreview();
    setView("blog-editor");
  }

  function insertHtml(language, html, atEnd = false) {
    const editor = document.getElementById(editorIds[language]);
    editor.focus();
    const selection = window.getSelection();
    const saved = editorRanges[language];
    if (atEnd || !saved || !editor.contains(saved.commonAncestorContainer)) {
      editor.insertAdjacentHTML("beforeend", html);
      return;
    }
    selection.removeAllRanges();
    selection.addRange(saved);
    document.execCommand("insertHTML", false, html);
    editorRanges[language] = null;
  }

  function selectedHeadingText(language) {
    const editor = document.getElementById(editorIds[language]);
    const selection = window.getSelection();
    if (selection && editor.contains(selection.anchorNode)) return selection.toString().trim();
    return editorRanges[language]?.toString().trim() || "";
  }

  async function loadProjects() {
    const snap = await window.wnDb.collection("wodyan_projects").get();
    return snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  }

  async function refreshStaticContent() {
    try {
      const response = await fetch("/api/export-content", { method: "POST" });
      const result = await response.json().catch(() => ({}));
      return response.ok && result.rebuilt !== false;
    } catch {
      // Public pages update on the next successful export or rebuild.
      return false;
    }
  }

  const show = (loggedIn) => {
    loginView.hidden = loggedIn;
    dashView.hidden = !loggedIn;
  };

  function setView(name) {
    const meta = viewMeta[name] || viewMeta.overview;
    document.getElementById("viewKicker").textContent = meta[0];
    document.getElementById("viewTitle").textContent = meta[1];
    document.querySelectorAll("[data-panel]").forEach((panel) => {
      panel.hidden = panel.dataset.panel !== name;
    });
    document.querySelectorAll(".side-nav [data-view]").forEach((button) => {
      button.classList.toggle("is-active", button.dataset.view === name);
    });
  }

  async function refreshLists(force) {
    if (!force && listsReady) return;
    if (listsPromise) return listsPromise;
    listsPromise = (async () => {
      const projects = await loadProjects();
      projects.sort((a, b) => (Number(String(a.id).replace("project-", "")) || 0) - (Number(String(b.id).replace("project-", "")) || 0));
      for (const project of projects) project.coverDisplay = await resolveSrc(project.cover);
      projectsCache = projects;
      document.getElementById("statProjects").textContent = String(projects.length);
      projectList.innerHTML = projects.map((project) => `
        <li>
          <img src="${escapeHtml(project.coverDisplay || assetUrl(project.cover))}" alt="" />
          <span>
            <strong>${escapeHtml(project.title)}</strong>
            <small>${escapeHtml(project.cardSummary || "")}</small>
          </span>
          <button type="button" data-delete-project="${escapeHtml(project.id)}">حذف</button>
        </li>`).join("") || "<li>لا توجد مشاريع بعد.</li>";
      await refreshPostList();
      listsReady = true;
    })();
    try {
      await listsPromise;
    } finally {
      listsPromise = null;
    }
  }

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    loginNote.textContent = "";
    const data = new FormData(loginForm);
    try {
      const email = String(data.get("username") || "").trim().toLowerCase();
      const credential = await window.wnAuth.signInWithEmailAndPassword(email, String(data.get("password") || ""));
      if ((credential.user.email || "").toLowerCase() !== "hossam@admin.com") {
        await window.wnAuth.signOut();
        throw new Error("هذا الحساب غير مصرح له بلوحة الإدارة");
      }
      show(true);
      setView("overview");
    } catch (error) {
      loginNote.textContent = error.message === "هذا الحساب غير مصرح له بلوحة الإدارة" ? error.message : "بيانات الدخول غير صحيحة";
    }
  });

  document.getElementById("logoutBtn").addEventListener("click", async () => {
    listsReady = false;
    projectsCache = [];
    postsCache = [];
    await window.wnAuth.signOut();
    show(false);
  });

  document.getElementById("newPostBtn").addEventListener("click", () => openPostEditor(null));
  document.getElementById("cancelPostBtn").addEventListener("click", () => setView("blog"));

  postForm.addEventListener("input", (event) => {
    if (event.target.matches('[name="slug"]')) slugTouched = true;
    if (event.target.matches('[name="titleEn"], [name="title"]') && !slugTouched) {
      const title = postForm.elements.namedItem("titleEn").value || postForm.elements.namedItem("title").value;
      postForm.elements.namedItem("slug").value = slugify(title);
    }
    if (event.target.closest("#postBodyEditor")) populateHeadingTargets("ar");
    if (event.target.closest("#postBodyEditorEn")) populateHeadingTargets("en");
    updateSearchPreview();
  });

  for (const [language, editorId, previewId] of [["ar", "postBodyEditor", "postBodyPreview"], ["en", "postBodyEditorEn", "postBodyPreviewEn"]]) {
    document.getElementById(editorId).addEventListener("keyup", () => populateHeadingTargets(language));
    document.getElementById(editorId).addEventListener("mouseup", () => populateHeadingTargets(language));
  }

  document.addEventListener("selectionchange", () => {
    const selection = window.getSelection();
    if (!selection || !selection.rangeCount) return;
    for (const language of ["ar", "en"]) {
      const editor = document.getElementById(editorIds[language]);
      if (editor.contains(selection.anchorNode)) editorRanges[language] = selection.getRangeAt(0).cloneRange();
    }
  });

  for (const [inputId, previewId, language] of [["postCover", "postCoverPreview", "ar"], ["postCoverEn", "postCoverPreviewEn", "en"]]) {
    document.getElementById(inputId).addEventListener("change", () => {
      const file = document.getElementById(inputId).files[0];
      const preview = document.getElementById(previewId);
      if (!file) return;
      preview.src = URL.createObjectURL(file);
      preview.hidden = false;
      coverState[language] = "";
    });
  }

  dashView.addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const action = button.dataset.action;
    const language = button.dataset.language || "ar";
    const editor = document.getElementById(editorIds[language]);
    const preview = document.getElementById(language === "ar" ? "postBodyPreview" : "postBodyPreviewEn");

    if (button.dataset.command) {
      editor.focus();
      document.execCommand(button.dataset.command, false, button.dataset.value || null);
      populateHeadingTargets(language);
      return;
    }
    if (action === "preview") {
      if (preview.hidden) {
        preview.innerHTML = await hydrateArticleHtml(sanitizeArticleHtml(editor.innerHTML));
        editor.hidden = true;
        preview.hidden = false;
        button.textContent = language === "ar" ? "كتابة" : "Write";
      } else {
        editor.hidden = false;
        preview.hidden = true;
        button.textContent = language === "ar" ? "معاينة" : "Preview";
      }
      return;
    }
    if (action === "external-link") {
      const tool = document.querySelector(`[data-link-tool="${language}"]`);
      tool.hidden = !tool.hidden;
      const textField = tool.querySelector("[data-link-text]");
      textField.value = selectedHeadingText(language);
      return;
    }
    if (action === "internal-link") {
      populateHeadingTargets(language);
      const tool = document.querySelector(`[data-internal-tool="${language}"]`);
      tool.hidden = !tool.hidden;
      tool.querySelector("[data-internal-text]").value = selectedHeadingText(language);
      return;
    }
    if (action === "apply-link") {
      const tool = document.querySelector(`[data-link-tool="${language}"]`);
      const text = tool.querySelector("[data-link-text]").value.trim() || selectedHeadingText(language);
      const url = tool.querySelector("[data-link-url]").value.trim();
      if (!text || !/^https?:\/\//i.test(url)) {
        postNote.textContent = "اكتب نص الرابط ورابطاً يبدأ بـ https:// أو http://";
        return;
      }
      insertHtml(language, `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer nofollow">${escapeHtml(text)}</a>`);
      tool.hidden = true;
      tool.querySelector("[data-link-url]").value = "";
      return;
    }
    if (action === "apply-internal") {
      const tool = document.querySelector(`[data-internal-tool="${language}"]`);
      const text = tool.querySelector("[data-internal-text]").value.trim() || selectedHeadingText(language);
      const target = tool.querySelector("[data-heading-target]").value;
      if (!text || !target) {
        postNote.textContent = "اكتب نص الرابط واختر عنوان القسم المستهدف.";
        return;
      }
      insertHtml(language, `<a href="${escapeHtml(target)}">${escapeHtml(text)}</a>`);
      tool.hidden = true;
      return;
    }
    if (action === "insert-images" || action === "append-images") {
      const input = document.getElementById(inlineFiles[language]);
      const files = [...input.files];
      if (!files.length) {
        postNote.textContent = language === "ar" ? "اختر صورة واحدة على الأقل أولاً." : "Choose at least one image first.";
        return;
      }
      button.disabled = true;
      postNote.textContent = language === "ar" ? "جاري رفع الصور..." : "Uploading images...";
      try {
        const alt = document.getElementById(language === "ar" ? "postInlineAlt" : "postInlineAltEn").value.trim();
        const caption = document.getElementById(language === "ar" ? "postInlineCaption" : "postInlineCaptionEn").value.trim();
        const figures = [];
        for (const file of files) {
          const src = await uploadImage(file);
          figures.push(`<figure><img src="${src}" alt="${escapeHtml(alt)}" loading="lazy" />${caption ? `<figcaption>${escapeHtml(caption)}</figcaption>` : ""}</figure>`);
        }
        insertHtml(language, figures.join("\n"), action === "append-images");
        input.value = "";
        postNote.textContent = language === "ar" ? "تم إدراج الصور في المقال." : "Images inserted into the article.";
      } catch (error) {
        postNote.textContent = error.message;
      } finally {
        button.disabled = false;
      }
    }
  });

  postForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const submitter = event.submitter;
    const buttons = [...postForm.querySelectorAll('button[type="submit"]')];
    buttons.forEach((button) => { button.disabled = true; });
    postNote.textContent = "جاري حفظ المقال...";
    try {
      const data = new FormData(postForm);
      const oldId = String(data.get("postId") || "").trim();
      const title = String(data.get("title") || "").trim();
      const titleEn = String(data.get("titleEn") || "").trim();
      const slug = slugify(data.get("slug"));
      const excerpt = String(data.get("excerpt") || "").trim();
      const category = String(data.get("category") || "").trim();
      const bodyHtml = sanitizeArticleHtml(document.getElementById("postBodyEditor").innerHTML);
      const bodyHtmlEn = sanitizeArticleHtml(document.getElementById("postBodyEditorEn").innerHTML);
      if (!title || !excerpt || !category || !slug || !bodyHtml) throw new Error("أكمل العنوان العربي والمقتطف والتصنيف ومحتوى المقال.");
      if (bodyHtml.length + bodyHtmlEn.length > 700000) throw new Error("محتوى المقال طويل جداً؛ قلّل النص أو عدد الصور.");
      if (postsCache.some((post) => (post.slug || post.id) === slug && post.id !== oldId)) throw new Error("هذا الرابط مستخدم لمقال آخر. اختر Slug مختلفاً.");
      let cover = coverState.ar;
      let coverEn = coverState.en;
      const coverFile = document.getElementById("postCover").files[0];
      const coverFileEn = document.getElementById("postCoverEn").files[0];
      if (coverFile) cover = await uploadImage(coverFile);
      if (coverFileEn) coverEn = await uploadImage(coverFileEn);
      if (!cover) throw new Error("ارفع صورة الغلاف العربي للمقال.");
      const current = postsCache.find((post) => post.id === oldId);
      const published = submitter?.value === "publish" ? true : data.get("published") === "true";
      const metaTitle = String(data.get("metaTitle") || "").trim();
      const metaDescription = String(data.get("metaDescription") || "").trim();
      const metaTitleEn = String(data.get("metaTitleEn") || "").trim();
      const metaDescriptionEn = String(data.get("metaDescriptionEn") || "").trim();
      const now = new Date().toISOString();
      const post = {
        id: slug,
        slug,
        title,
        titleEn,
        excerpt,
        excerptEn: String(data.get("excerptEn") || "").trim(),
        bodyHtml,
        bodyHtmlEn,
        category,
        tags: String(data.get("tags") || "").split(",").map((tag) => tag.trim()).filter(Boolean).slice(0, 20),
        author: String(data.get("author") || "وديان نجران").trim() || "وديان نجران",
        published,
        featured: Boolean(postForm.elements.namedItem("featured").checked),
        cover,
        coverEn,
        coverAlt: String(data.get("coverAlt") || title).trim() || title,
        coverAltEn: String(data.get("coverAltEn") || titleEn).trim() || titleEn,
        metaTitle,
        metaDescription,
        metaTitleEn,
        metaDescriptionEn,
        seo: { metaTitle, metaDescription, metaTitleEn, metaDescriptionEn, ogImage: cover },
        createdAt: current?.createdAt || now,
        updatedAt: now,
      };
      await window.wnDb.collection("wodyan_posts").doc(slug).set(post);
      if (oldId && oldId !== slug) await window.wnDb.collection("wodyan_posts").doc(oldId).delete();
      postForm.reset();
      coverState.ar = "";
      coverState.en = "";
      const publicUpdated = published || current?.published ? await refreshStaticContent() : true;
      await refreshPostList();
      postListNote.textContent = !published
        ? "تم حفظ المقال كمسودة."
        : publicUpdated
          ? "تم حفظ المقال وإرساله للنشر."
          : "تم حفظ المقال كمنشور في قاعدة البيانات، لكن تحديث الموقع العام يحتاج إعادة بناء أو إعداد Deploy Hook.";
      setView("blog");
    } catch (error) {
      postNote.textContent = error.message || "تعذر حفظ المقال.";
    } finally {
      buttons.forEach((button) => { button.disabled = false; });
    }
  });

  projectForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    projectNote.textContent = "جاري الحفظ...";
    const data = new FormData(projectForm);
    const files = [...document.getElementById("projectImages").files];
    try {
      if (!projectsCache.length) await refreshLists(true);
      const id = nextProjectId(projectsCache);
      const images = [];
      for (const [index, file] of files.entries()) {
        images.push({
          src: await uploadImage(file),
          alt: `${String(data.get("title") || "").trim()} — صورة ${index + 1}`,
        });
      }
      const facts = String(data.get("facts") || "").split("\n").map((line) => line.trim()).filter(Boolean);
      if (!facts.some((line) => line.includes("وديان نجران"))) facts.push("تنفيذ: م. حسام خليل — وديان نجران");
      if (!images.length) throw new Error("ارفع صور المشروع");
      await window.wnDb.collection("wodyan_projects").doc(id).set({
        id,
        title: String(data.get("title") || "").trim(),
        summary: String(data.get("summary") || "").trim(),
        cardSummary: String(data.get("cardSummary") || data.get("summary") || "").trim(),
        cover: images[0].src,
        facts,
        images,
      });
      projectForm.reset();
      projectNote.textContent = "تم حفظ المشروع وظهر في صفحة المشاريع.";
      await refreshStaticContent();
      await refreshLists(true);
      setView("overview");
    } catch (error) {
      projectNote.textContent = error.message;
    }
  });

  dashView.addEventListener("click", async (event) => {
    const viewButton = event.target.closest("[data-view]");
    if (viewButton) {
      setView(viewButton.dataset.view);
      return;
    }
    const editPostButton = event.target.closest("[data-edit-post]");
    if (editPostButton) {
      const post = postsCache.find((item) => item.id === editPostButton.dataset.editPost);
      if (post) await openPostEditor(post);
      return;
    }
    const deletePostButton = event.target.closest("[data-delete-post]");
    if (deletePostButton) {
      const postId = deletePostButton.dataset.deletePost;
      if (!confirm("حذف المقال نهائياً؟")) return;
      try {
        const removedPost = postsCache.find((post) => post.id === postId);
        await window.wnDb.collection("wodyan_posts").doc(postId).delete();
        const publicUpdated = removedPost?.published ? await refreshStaticContent() : true;
        await refreshPostList();
        postListNote.textContent = publicUpdated ? "تم حذف المقال." : "تم حذف المقال من قاعدة البيانات، ويحتاج الموقع العام إلى إعادة بناء لتحديثه.";
      } catch (error) {
        postListNote.textContent = error.message;
      }
      return;
    }
    const projectButton = event.target.closest("[data-delete-project]");
    if (!projectButton) return;
    if (!confirm("حذف هذا المشروع؟")) return;
    await window.wnDb.collection("wodyan_projects").doc(projectButton.dataset.deleteProject).delete();
    await refreshStaticContent();
    await refreshLists(true);
  });

  if (!window.wnAuth) {
    show(false);
    loginNote.textContent = "تعذر الاتصال بفايربيز.";
  } else {
    window.wnAuth.onAuthStateChanged(async (user) => {
      const ok = Boolean(user && (user.email || "").toLowerCase() === "hossam@admin.com");
      show(ok);
      if (!ok) return;
      setView("overview");
      try {
        await refreshLists(false);
      } catch (error) {
        loginNote.textContent = error.message;
      }
    });
  }
})();
