const fs = require("fs");
const path = require("path");
const { initializeApp, cert, getApps } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const { getAuth } = require("firebase-admin/auth");

if (!getApps().length) {
  initializeApp({ credential: cert(require(path.join(__dirname, "..", "data", "firebase-service-account.json"))) });
}

async function main() {
  const db = getFirestore();
  for (const name of ["wodyan_projects", "wodyan_posts", "wodyan_pages", "wodyan_testimonials"]) {
    const snap = await db.collection(name).get();
    const extra = name === "wodyan_posts"
      ? snap.docs.map((doc) => `${doc.id}:${doc.data().published}`).join(",")
      : String(snap.size);
    console.log(name, snap.size, extra);
  }
  const seo = await db.collection("wodyan_settings").doc("seo").get();
  console.log("seo", seo.exists);
  try {
    const user = await getAuth().getUserByEmail("hossam@admin.com");
    console.log("admin-user", Boolean(user.uid), user.disabled);
  } catch (error) {
    console.log("admin-user", error.code || error.message);
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
