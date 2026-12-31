const fs = require("fs");
const path = require("path");

function token() {
  const file = path.join(process.env.USERPROFILE, ".config", "configstore", "firebase-tools.json");
  return JSON.parse(fs.readFileSync(file, "utf8")).tokens.access_token;
}

async function call(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json", ...(options.headers || {}) },
  });
  const text = await res.text();
  console.log(options.method || "GET", url.split("?")[0].replace("https://", ""), res.status, text.slice(0, 280).replace(/\s+/g, " "));
  return { status: res.status, text };
}

async function main() {
  const services = [
    "identitytoolkit.googleapis.com",
    "firebase.googleapis.com",
    "firebasestorage.googleapis.com",
  ];
  for (const service of services) {
    await call(`https://serviceusage.googleapis.com/v1/projects/wodyan-najran/services/${service}:enable`, { method: "POST", body: "{}" });
  }
  await call("https://identitytoolkit.googleapis.com/v2/projects/wodyan-najran/identityPlatform:initializeAuth", { method: "POST", body: "{}" });
  await call("https://identitytoolkit.googleapis.com/admin/v2/projects/wodyan-najran/config");
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
