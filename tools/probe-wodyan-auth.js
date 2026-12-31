const fs = require("fs");
const path = require("path");

const tokenFile = path.join(process.env.USERPROFILE || "", ".config", "configstore", "firebase-tools.json");

async function cliToken() {
  const store = JSON.parse(fs.readFileSync(tokenFile, "utf8"));
  const refresh = store.tokens?.refresh_token || store.user?.refresh_token;
  if (!refresh) throw new Error("no refresh token");
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: "563584335869-fgrhgmd47bqnekij5i8b5pr03ho849e6.apps.googleusercontent.com",
      client_secret: "j9iVZfS8kkCEFUPaAeJV0sAi",
      refresh_token: refresh,
      grant_type: "refresh_token",
    }),
  });
  const body = await res.json();
  if (!body.access_token) throw new Error(body.error || "refresh failed");
  return body.access_token;
}

async function call(token, url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...(options.headers || {}) },
  });
  const text = await res.text();
  return { status: res.status, text: text.slice(0, 500) };
}

async function main() {
  const token = await cliToken();
  const checks = [
    ["auth-config", "https://identitytoolkit.googleapis.com/admin/v2/projects/wodyan-najran/config"],
    ["firestore", "https://firestore.googleapis.com/v1/projects/wodyan-najran/databases/(default)"],
    ["storage", "https://firebasestorage.googleapis.com/v0/b/wodyan-najran.firebasestorage.app/o?maxResults=1"],
    ["billing", "https://cloudbilling.googleapis.com/v1/projects/wodyan-najran/billingInfo"],
  ];
  for (const [name, url] of checks) {
    const result = await call(token, url);
    console.log(name, result.status, result.text.replace(/\s+/g, " ").slice(0, 220));
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
