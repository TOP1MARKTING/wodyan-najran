const fs = require("fs");
const path = require("path");

function token() {
  const file = path.join(process.env.USERPROFILE, ".config", "configstore", "firebase-tools.json");
  return JSON.parse(fs.readFileSync(file, "utf8")).tokens.access_token;
}

async function check(label, url) {
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token()}` } });
  const text = await res.text();
  console.log(label, res.status, text.slice(0, 220).replace(/\s+/g, " "));
}

async function main() {
  await check("auth", "https://identitytoolkit.googleapis.com/admin/v2/projects/wodyan-najran/config");
  await check("firestore", "https://firestore.googleapis.com/v1/projects/wodyan-najran/databases/(default)");
  await check("storage", "https://firebasestorage.googleapis.com/v0/b/wodyan-najran.firebasestorage.app/o");
  await check("billing", "https://cloudbilling.googleapis.com/v1/projects/wodyan-najran/billingInfo");
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
