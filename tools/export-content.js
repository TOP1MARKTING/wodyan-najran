const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const DATA = path.join(ROOT, "data");

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(path.join(DATA, file), "utf8"));
  } catch {
    return fallback;
  }
}

function writeJson(file, value) {
  fs.writeFileSync(path.join(DATA, file), `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

function hasItems(value) {
  return Array.isArray(value) && value.length > 0;
}

function plain(value) {
  if (value == null || typeof value !== "object") return value;
  if (typeof value.toDate === "function") return value.toDate().toISOString();
  if (Array.isArray(value)) return value.map(plain);
  const out = {};
  for (const [key, item] of Object.entries(value)) out[key] = plain(item);
  return out;
}

function mediaIds(projects, posts) {
  const ids = new Set();
  const add = (src) => {
    const value = String(src || "");
    if (value.startsWith("media:")) ids.add(value.slice(6));
  };
  for (const project of projects) {
    add(project.cover);
    for (const image of project.images || []) add(image.src);
  }
  for (const post of posts) {
    add(post.cover);
    add(post.coverEn);
    for (const html of [post.bodyHtml, post.bodyHtmlEn]) {
      for (const match of String(html || "").matchAll(/media:([\w-]+)/g)) ids.add(match[1]);
    }
    for (const block of post.body || []) if (block.type === "image") add(block.src);
  }
  return [...ids];
}

async function main() {
  let projects = readJson("projects.json", []);
  let posts = readJson("posts.json", []);
  const media = {};
  const accountPath = path.join(DATA, "firebase-service-account.json");

  if (fs.existsSync(accountPath)) {
    try {
      const { initializeApp, cert, getApps } = require("firebase-admin/app");
      const { getFirestore } = require("firebase-admin/firestore");
      if (!getApps().length) {
        initializeApp({ credential: cert(require(accountPath)) });
      }
      const db = getFirestore();
      const snap = await db.collection("wodyan_projects").get();
      const remoteProjects = snap.docs.map((doc) => ({ id: doc.id, ...plain(doc.data()) }));
      const postSnap = await db.collection("wodyan_posts").get();
      const remotePosts = postSnap.docs.map((doc) => ({ id: doc.id, ...plain(doc.data()) }));
      if (hasItems(remoteProjects)) {
        projects = remoteProjects;
        writeJson("projects.json", projects);
      }
      posts = remotePosts;
      writeJson("posts.json", posts);
      for (const id of mediaIds(projects, posts)) {
        const doc = await db.collection("wodyan_media").doc(id).get();
        if (doc.exists && doc.data().dataUrl) media[id] = String(doc.data().dataUrl);
      }
      console.log("firestore export", remoteProjects.length, remotePosts.length, Object.keys(media).length);
    } catch (error) {
      console.log("firestore export skipped", error.message);
    }
  }

  if (!hasItems(projects)) {
    throw new Error("content export has no projects");
  }

  writeJson("content.json", { projects, posts, media });
  console.log("content exported", projects.length, posts.length);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
