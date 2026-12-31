const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const DATA = path.join(ROOT, "data");

function token() {
  const file = path.join(process.env.USERPROFILE, ".config", "configstore", "firebase-tools.json");
  return JSON.parse(fs.readFileSync(file, "utf8")).tokens.access_token;
}

function read(file) {
  return JSON.parse(fs.readFileSync(path.join(DATA, file), "utf8"));
}

function encode(value) {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === "boolean") return { booleanValue: value };
  if (typeof value === "number") return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  if (typeof value === "string") return { stringValue: value };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(encode) } };
  const fields = {};
  for (const [key, item] of Object.entries(value)) fields[key] = encode(item);
  return { mapValue: { fields } };
}

function pageId(page) {
  const raw = String(page.path || page.file || "page");
  return raw === "/" ? "home" : raw.replace(/^\//, "").replace(/[^\w.-]+/g, "-");
}

async function put(collection, id, data) {
  const url = `https://firestore.googleapis.com/v1/projects/wodyan-najran/databases/(default)/documents/${collection}/${encodeURIComponent(id)}`;
  const fields = encode(data).mapValue.fields;
  const res = await fetch(url, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ fields }),
  });
  if (!res.ok) throw new Error(`${collection}/${id} ${res.status} ${(await res.text()).slice(0, 180)}`);
}

async function main() {
  const projects = read("projects.json");
  const posts = read("posts.json").map((post) => ({ ...post, published: post.published !== false }));
  const pages = read("pages.json");
  const testimonials = read("testimonials.json");
  const seo = read("seo.json");
  for (const item of projects) await put("wodyan_projects", item.id, item);
  for (const item of posts) await put("wodyan_posts", item.id, item);
  for (const item of pages) await put("wodyan_pages", pageId(item), item);
  for (const item of testimonials) await put("wodyan_testimonials", item.id, item);
  await put("wodyan_settings", "seo", seo);
  console.log("seeded", projects.length, posts.length, pages.length, testimonials.length);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
