const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const account = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "firebase-service-account.json"), "utf8"));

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

async function main() {
  const token = await accessToken();
  const headers = { Authorization: `Bearer ${token}` };
  const releases = await fetch("https://firebaserules.googleapis.com/v1/projects/voltech-bf2eb/releases", { headers }).then((res) => res.json());
  const out = [];
  for (const item of releases.releases || []) {
    const ruleset = await fetch(`https://firebaserules.googleapis.com/v1/${item.rulesetName}`, { headers }).then((res) => res.json());
    const file = ruleset.source.files[0];
    out.push(`# ${item.name}\n# ${file.name}\n${file.content}`);
    console.log(item.name, file.name, file.content.length, file.content.includes("wodyan"));
  }
  fs.writeFileSync(path.join(__dirname, "voltech-rules-backup.txt"), out.join("\n\n"), "utf8");
  const bucket = await fetch("https://firebasestorage.googleapis.com/v0/b/voltech-bf2eb.firebasestorage.app/o?maxResults=1", { headers });
  console.log("storage", bucket.status);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
