function siteUrl() {
  return String(process.env.SITE_URL || "https://wodyannajran.com").trim().replace(/\/$/, "");
}

module.exports = { siteUrl };
