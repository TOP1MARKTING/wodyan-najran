const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const DATA = path.join(ROOT, "data");
const ADMIN_EMAIL = "hossam@admin.com";
const API_KEY = "AIzaSyC1CBJhK-zbJ1-fxezdI1jU2EPT8Dl6xR4";

const cache = {
  projects: [],
  posts: [],
  pages: [],
  seo: {},
  testimonials: [],
};

let db = null;
let auth = null;
let ready = false;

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

function pageId(page) {
  const raw = String(page.path || page.file || "page");
  return raw === "/" ? "home" : raw.replace(/^\//, "").replace(/[^\w.-]+/g, "-");
}

function loadLocal() {
  cache.projects = readJson("projects.json", []);
  cache.posts = readJson("posts.json", []);
  cache.pages = readJson("pages.json", []);
  cache.seo = readJson("seo.json", {});
  cache.testimonials = readJson("testimonials.json", []);
}

function persistLocal() {
  writeJson("projects.json", cache.projects);
  writeJson("posts.json", cache.posts);
  writeJson("pages.json", cache.pages);
  writeJson("seo.json", cache.seo);
  if (cache.testimonials.length) writeJson("testimonials.json", cache.testimonials);
}

function initFirebase() {
  const accountPath = path.join(DATA, "firebase-service-account.json");
  if (!fs.existsSync(accountPath)) throw new Error("ملف حساب Firebase غير موجود");
  const { initializeApp, cert, getApps } = require("firebase-admin/app");
  const { getAuth } = require("firebase-admin/auth");
  const { getFirestore } = require("firebase-admin/firestore");
  if (!getApps().length) {
    initializeApp({ credential: cert(require(accountPath)) });
  }
  db = getFirestore();
  auth = getAuth();
}

async function readCollection(name) {
  const snap = await db.collection(name).get();
  return snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
}

async function replaceCollection(name, items, idFor) {
  const existing = await db.collection(name).get();
  const keep = new Set(items.map((item) => idFor(item)));
  const batch = db.batch();
  existing.docs.forEach((doc) => {
    if (!keep.has(doc.id)) batch.delete(doc.ref);
  });
  items.forEach((item) => {
    const id = idFor(item);
    const data = { ...item };
    delete data.id;
    if (name !== "wodyan_projects" && name !== "wodyan_posts") data.id = item.id || id;
    batch.set(db.collection(name).doc(id), name === "wodyan_projects" || name === "wodyan_posts" ? { ...item } : data);
  });
  await batch.commit();
}

async function pull() {
  const [projects, posts, pages, testimonials, seoDoc] = await Promise.all([
    readCollection("wodyan_projects"),
    readCollection("wodyan_posts"),
    readCollection("wodyan_pages"),
    readCollection("wodyan_testimonials"),
    db.collection("wodyan_settings").doc("seo").get(),
  ]);
  if (projects.length) cache.projects = projects;
  cache.posts = posts;
  if (pages.length) {
    const localPages = readJson("pages.json", []);
    const remoteByPath = new Map(pages.map((page) => [page.path, page]));
    for (const page of localPages) {
      if (page.path && !remoteByPath.has(page.path)) remoteByPath.set(page.path, page);
    }
    cache.pages = [...remoteByPath.values()];
    const order = localPages.map((page) => page.path);
    cache.pages.sort((a, b) => order.indexOf(a.path) - order.indexOf(b.path));
  }
  if (testimonials.length) cache.testimonials = testimonials.sort((a, b) => (a.order || 0) - (b.order || 0));
  if (seoDoc.exists) cache.seo = seoDoc.data();
  persistLocal();
}

async function pushAll() {
  await replaceCollection("wodyan_projects", cache.projects, (item) => item.id);
  await replaceCollection("wodyan_posts", cache.posts, (item) => item.id);
  await replaceCollection("wodyan_pages", cache.pages, pageId);
  if (cache.testimonials.length) {
    await replaceCollection("wodyan_testimonials", cache.testimonials, (item) => item.id);
  }
  await db.collection("wodyan_settings").doc("seo").set(cache.seo);
}

async function init() {
  loadLocal();
  initFirebase();
  const existing = await db.collection("wodyan_projects").limit(1).get();
  if (existing.empty) await pushAll();
  else await pull();
  ready = true;
}

function get(name) {
  return cache[name];
}

async function setProjects(projects) {
  cache.projects = projects;
  writeJson("projects.json", projects);
  if (db) await replaceCollection("wodyan_projects", projects, (item) => item.id);
}

async function setPosts(posts) {
  cache.posts = posts;
  writeJson("posts.json", posts);
  if (db) await replaceCollection("wodyan_posts", posts, (item) => item.id);
}

async function setPages(pages) {
  cache.pages = pages;
  writeJson("pages.json", pages);
  if (db) await replaceCollection("wodyan_pages", pages, pageId);
}

async function setSeo(seo) {
  cache.seo = seo;
  writeJson("seo.json", seo);
  if (db) await db.collection("wodyan_settings").doc("seo").set(seo);
}

async function signIn(email, password) {
  const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  });
  const body = await response.json();
  if (!response.ok || !body.idToken) {
    const error = new Error("بيانات الدخول غير صحيحة");
    error.status = 401;
    throw error;
  }
  if (String(body.email || "").toLowerCase() !== ADMIN_EMAIL) {
    const error = new Error("هذا الحساب غير مصرح له بلوحة الإدارة");
    error.status = 403;
    throw error;
  }
  if (auth) await auth.verifyIdToken(body.idToken);
  return body.email;
}

module.exports = {
  ADMIN_EMAIL,
  init,
  get,
  setProjects,
  setPosts,
  setPages,
  setSeo,
  signIn,
  ready: () => ready,
};
