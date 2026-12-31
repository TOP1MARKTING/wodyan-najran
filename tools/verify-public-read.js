const key = "AIzaSyC1CBJhK-zbJ1-fxezdI1jU2EPT8Dl6xR4";
const base = "https://firestore.googleapis.com/v1/projects/voltech-bf2eb/databases/(default)/documents";

async function check(name, url) {
  const res = await fetch(url);
  const body = await res.json();
  const count = Array.isArray(body.documents) ? body.documents.length : 0;
  console.log(name, res.status, count || body.error?.status || "ok");
}

async function main() {
  await check("projects", `${base}/wodyan_projects?key=${key}&pageSize=20`);
  await check("posts-unfiltered", `${base}/wodyan_posts?key=${key}&pageSize=20`);
  const query = await fetch(`${base}:runQuery?key=${key}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: "wodyan_posts" }],
        where: { fieldFilter: { field: { fieldPath: "published" }, op: "EQUAL", value: { booleanValue: true } } },
      },
    }),
  });
  const rows = await query.json();
  console.log("posts-published", query.status, Array.isArray(rows) ? rows.filter((row) => row.document).length : rows.error?.status);
  await check("users-denied", `${base}/users?key=${key}&pageSize=1`);
  await check("leads-denied", `${base}/leads?key=${key}&pageSize=1`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
