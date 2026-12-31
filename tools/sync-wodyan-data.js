const fs = require("fs");
const path = require("path");
const { initializeApp, cert, getApps } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");

const ROOT = path.join(__dirname, "..");
const DATA = path.join(ROOT, "data");

if (!getApps().length) {
  initializeApp({ credential: cert(require(path.join(DATA, "firebase-service-account.json"))) });
}

function read(file, fallback) {
  return JSON.parse(fs.readFileSync(path.join(DATA, file), "utf8"));
}

async function replace(db, name, items, idFor) {
  const existing = await db.collection(name).get();
  const keep = new Set(items.map(idFor));
  const batch = db.batch();
  existing.docs.forEach((doc) => {
    if (!keep.has(doc.id)) batch.delete(doc.ref);
  });
  items.forEach((item) => batch.set(db.collection(name).doc(idFor(item)), item));
  await batch.commit();
  console.log(name, items.length);
}

async function main() {
  const db = getFirestore();
  const projects = read("projects.json", []);
  const posts = read("posts.json", []).map((post) => ({ ...post, published: post.published !== false }));
  const pages = read("pages.json", []);
  const testimonials = read("testimonials.json", []);
  const seo = read("seo.json", {});
  await replace(db, "wodyan_projects", projects, (item) => item.id);
  await replace(db, "wodyan_posts", posts, (item) => item.id);
  await replace(db, "wodyan_pages", pages, (item) => (item.path === "/" ? "home" : String(item.path || item.file).replace(/^\//, "")));
  await replace(db, "wodyan_testimonials", testimonials, (item) => item.id);
  await db.collection("wodyan_settings").doc("seo").set(seo);
  console.log("seo saved");
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
