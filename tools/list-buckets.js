const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

function tokenFromCli() {
  const file = path.join(process.env.USERPROFILE, ".config", "configstore", "firebase-tools.json");
  return JSON.parse(fs.readFileSync(file, "utf8")).tokens.access_token;
}

async function serviceToken() {
  const account = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "firebase-service-account.json"), "utf8"));
  const base64url = (value) => Buffer.from(value).toString("base64").replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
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

async function list(label, token, project) {
  const res = await fetch(`https://storage.googleapis.com/storage/v1/b?project=${project}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const body = await res.json();
  const names = (body.items || []).map((item) => item.name);
  console.log(label, res.status, names.join(",") || body.error?.message || "none");
}

async function main() {
  await list("wodyan", tokenFromCli(), "wodyan-najran");
  await list("voltech", await serviceToken(), "voltech-bf2eb");
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
