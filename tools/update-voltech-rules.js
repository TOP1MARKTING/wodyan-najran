const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.join(__dirname, "..");
const account = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "firebase-service-account.json"), "utf8"));

function base64url(value) {
  return Buffer.from(value).toString("base64").replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

async function accessToken() {
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = base64url(JSON.stringify({
    iss: account.client_email,
    scope: "https://www.googleapis.com/auth/cloud-platform",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  }));
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(`${header}.${claim}`);
  const jwt = `${header}.${claim}.${base64url(signer.sign(account.private_key))}`;
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `grant_type=${encodeURIComponent("urn:ietf:params:oauth:grant-type:jwt-bearer")}&assertion=${jwt}`,
  });
  const body = await res.json();
  if (!body.access_token) throw new Error("token failed");
  return body.access_token;
}

async function api(token, url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...(options.headers || {}) },
  });
  const text = await res.text();
  const body = text ? JSON.parse(text) : {};
  if (!res.ok) throw new Error(`${res.status} ${body.error?.message || text.slice(0, 200)}`);
  return body;
}

function insertBefore(source, marker, addition) {
  if (source.includes(addition.trim().split("\n")[0])) return source;
  const index = source.lastIndexOf(marker);
  if (index < 0) throw new Error(`marker missing: ${marker}`);
  return `${source.slice(0, index)}${addition}\n${source.slice(index)}`;
}

async function release(token, name, source, fileName) {
  const ruleset = await api(token, "https://firebaserules.googleapis.com/v1/projects/voltech-bf2eb/rulesets", {
    method: "POST",
    body: JSON.stringify({ source: { files: [{ name: fileName, content: source }] } }),
  });
  await api(token, `https://firebaserules.googleapis.com/v1/${name}`, {
    method: "PATCH",
    body: JSON.stringify({ release: { name, rulesetName: ruleset.name } }),
  });
}

async function main() {
  const token = await accessToken();
  const releases = await api(token, "https://firebaserules.googleapis.com/v1/projects/voltech-bf2eb/releases");
  for (const item of releases.releases || []) {
    const ruleset = await api(token, `https://firebaserules.googleapis.com/v1/${item.rulesetName}`);
    const file = ruleset.source.files[0];
    console.log("release", item.name, file.name, file.content.includes("wodyan_projects") || file.content.includes("/wodyan/"));
    if (file.name.includes("firestore") || item.name.includes("cloud.firestore")) {
      const next = insertBefore(file.content, "    // Deny anything not explicitly matched above.", `
    match /wodyan_projects/{docId} {
      allow read: if true;
      allow write: if request.auth != null && request.auth.token.email == "hossam@admin.com";
    }

    match /wodyan_posts/{docId} {
      allow read: if (request.auth != null && request.auth.token.email == "hossam@admin.com")
        || !("published" in resource.data)
        || resource.data.published == true;
      allow write: if request.auth != null && request.auth.token.email == "hossam@admin.com";
    }

    match /wodyan_pages/{docId} {
      allow read: if true;
      allow write: if request.auth != null && request.auth.token.email == "hossam@admin.com";
    }

    match /wodyan_testimonials/{docId} {
      allow read: if true;
      allow write: if request.auth != null && request.auth.token.email == "hossam@admin.com";
    }

    match /wodyan_settings/{docId} {
      allow read: if true;
      allow write: if request.auth != null && request.auth.token.email == "hossam@admin.com";
    }
`);
      if (next !== file.content) {
        await release(token, item.name, next, file.name);
        console.log("firestore rules updated");
      }
    }
    if (file.name.includes("storage") || item.name.includes("firebase.storage")) {
      const next = insertBefore(file.content, "    match /{allPaths=**} {", `
    match /wodyan/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null
        && request.auth.token.email == "hossam@admin.com"
        && request.resource.contentType.matches("image/.*")
        && request.resource.size < 6 * 1024 * 1024;
    }
`);
      if (next !== file.content) {
        await release(token, item.name, next, file.name);
        console.log("storage rules updated");
      }
    }
  }

  const config = await api(token, "https://identitytoolkit.googleapis.com/admin/v2/projects/voltech-bf2eb/config");
  const domains = new Set(config.authorizedDomains || []);
  ["wodyan-najran.web.app", "wodyan-najran.firebaseapp.com", "localhost", "127.0.0.1"].forEach((domain) => domains.add(domain));
  await api(token, "https://identitytoolkit.googleapis.com/admin/v2/projects/voltech-bf2eb/config?updateMask=authorizedDomains", {
    method: "PATCH",
    body: JSON.stringify({ authorizedDomains: [...domains] }),
  });
  console.log("domains", [...domains].join(","));
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
