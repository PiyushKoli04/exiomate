import { execSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL(".", import.meta.url));
const BRAND_NAME = "EXIOMATE";
const GENERATE = process.argv.includes("--generate");
const CHECK = process.argv.includes("--check") || !GENERATE;

function readDomain() {
  const cnamePath = join(ROOT, "CNAME");
  if (!existsSync(cnamePath)) {
    throw new Error("CNAME file is missing at repository root.");
  }
  const domain = readFileSync(cnamePath, "utf8").trim().split(/\r?\n/)[0].trim();
  if (!domain || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(domain)) {
    throw new Error(`Invalid domain in CNAME: "${domain}"`);
  }
  return `https://${domain}`;
}

function getLastMod(filePath) {
  const rel = relative(ROOT, filePath).replace(/\\/g, "/");
  try {
    const iso = execSync(`git log -1 --format=%cI -- "${rel}"`, {
      cwd: ROOT,
      stdio: ["ignore", "pipe", "ignore"],
    })
      .toString()
      .trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(iso)) return iso.slice(0, 10);
  } catch {
    /* fall back to mtime */
  }
  return statSync(filePath).mtime.toISOString().slice(0, 10);
}

function getAttr(tag, name) {
  const regex = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i");
  const match = tag.match(regex);
  return match ? (match[1] ?? match[2] ?? "") : null;
}

function getMetaContent(html, key, attr = "name") {
  const tags = html.match(/<meta\b[^>]*>/gi) || [];
  for (const tag of tags) {
    const val = getAttr(tag, attr);
    if (val && val.toLowerCase() === key.toLowerCase()) {
      return getAttr(tag, "content") || "";
    }
  }
  return null;
}

function getLinkHref(html, rel) {
  const tags = html.match(/<link\b[^>]*>/gi) || [];
  for (const tag of tags) {
    const val = getAttr(tag, "rel");
    if (val && val.toLowerCase().split(/\s+/).includes(rel.toLowerCase())) {
      return getAttr(tag, "href") || "";
    }
  }
  return null;
}

function routePriority(fileName) {
  if (fileName === "index.html") return { priority: "1.0", changefreq: "weekly" };
  if (fileName === "tracks.html" || fileName === "roadmap.html") return { priority: "0.8", changefreq: "weekly" };
  if (fileName === "auth.html") return { priority: "0.6", changefreq: "monthly" };
  return { priority: "0.5", changefreq: "weekly" };
}

function canonicalUrlFor(origin, fileName) {
  return fileName === "index.html" ? `${origin}/` : `${origin}/${fileName}`;
}

function xmlEscape(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function collectHtmlFiles() {
  return readdirSync(ROOT)
    .filter((entry) => entry.endsWith(".html") && !entry.startsWith("_"))
    .sort((a, b) => (a === "index.html" ? -1 : b === "index.html" ? 1 : a.localeCompare(b)));
}

function buildSitemapXml(origin, indexablePages) {
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ];
  for (const page of indexablePages) {
    const { priority, changefreq } = routePriority(page.fileName);
    lines.push("  <url>");
    lines.push(`    <loc>${xmlEscape(page.canonical)}</loc>`);
    lines.push(`    <lastmod>${page.lastmod}</lastmod>`);
    lines.push(`    <changefreq>${changefreq}</changefreq>`);
    lines.push(`    <priority>${priority}</priority>`);
    lines.push("  </url>");
  }
  lines.push("</urlset>");
  return `${lines.join("\n")}\n`;
}

function buildRobotsTxt(origin) {
  return [
    "# EXIOMATE Robots Policy",
    "User-agent: *",
    "Allow: /",
    "Allow: /assets/",
    "",
    "# Keep internal application scripts and data helpers out of crawl budget",
    "Disallow: /core/",
    "Disallow: /companion/",
    "Disallow: /data/",
    "Disallow: /docs/",
    "Disallow: /engines/",
    "Disallow: /firebase/",
    "Disallow: /functions/",
    "Disallow: /scripts_",
    "",
    `Sitemap: ${origin}/sitemap.xml`,
    "",
  ].join("\n");
}

function checkLocalAssetRef(ref, fromFilePath, fromName, failures) {
  if (!ref || /^(https?:|mailto:|tel:|data:|javascript:|#)/i.test(ref)) return;
  const clean = ref.split("#")[0].split("?")[0];
  if (!clean) return;
  const target = clean.startsWith("/") ? join(ROOT, clean.slice(1)) : resolve(dirname(fromFilePath), clean);
  if (!existsSync(target)) {
    failures.push(`${fromName}: broken local reference "${ref}"`);
  }
}

const origin = readDomain();
const htmlFiles = collectHtmlFiles();
const failures = [];
const indexablePages = [];

for (const fileName of htmlFiles) {
  const fullPath = join(ROOT, fileName);
  const html = readFileSync(fullPath, "utf8");
  const expectedCanonical = canonicalUrlFor(origin, fileName);

  if (!/<!doctype html>/i.test(html)) failures.push(`${fileName}: missing <!DOCTYPE html>`);
  if (!/<html[^>]*\blang=["'][a-z-]+["']/i.test(html)) failures.push(`${fileName}: missing <html lang="...">`);

  const viewport = getMetaContent(html, "viewport");
  if (!viewport || !viewport.includes("width=device-width")) {
    failures.push(`${fileName}: missing responsive viewport meta tag`);
  }

  const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? titleMatch[1].trim() : "";
  if (!title) failures.push(`${fileName}: missing <title>`);
  else {
    if (!title.includes(BRAND_NAME)) failures.push(`${fileName}: <title> should include ${BRAND_NAME} (found "${title}")`);
    if (/algoverse/i.test(title)) failures.push(`${fileName}: <title> still mentions AlgoVerse`);
  }

  const description = getMetaContent(html, "description");
  if (!description || description.length < 40 || description.length > 170) {
    failures.push(`${fileName}: meta description must be 40-170 chars (got ${description ? description.length : 0})`);
  } else if (/algoverse/i.test(description)) {
    failures.push(`${fileName}: meta description still mentions AlgoVerse`);
  }

  const canonical = getLinkHref(html, "canonical");
  if (canonical !== expectedCanonical) {
    failures.push(`${fileName}: canonical expected "${expectedCanonical}", got "${canonical}"`);
  }

  const robots = getMetaContent(html, "robots");
  if (!robots) failures.push(`${fileName}: missing <meta name="robots">`);

  const manifestHref = getLinkHref(html, "manifest");
  if (!manifestHref) failures.push(`${fileName}: missing <link rel="manifest">`);

  const themeColor = getMetaContent(html, "theme-color");
  if (!themeColor) failures.push(`${fileName}: missing <meta name="theme-color">`);

  const ogSiteName = getMetaContent(html, "og:site_name", "property");
  if (ogSiteName !== BRAND_NAME) failures.push(`${fileName}: og:site_name must be ${BRAND_NAME}`);

  const ogTitle = getMetaContent(html, "og:title", "property");
  const ogDesc = getMetaContent(html, "og:description", "property");
  const ogImage = getMetaContent(html, "og:image", "property");
  if (!ogTitle || !ogDesc || !ogImage) {
    failures.push(`${fileName}: missing Open Graph tags (og:title, og:description, og:image)`);
  } else if (ogImage.startsWith(`${origin}/`)) {
    const assetRel = ogImage.slice(origin.length + 1);
    if (!existsSync(join(ROOT, assetRel))) failures.push(`${fileName}: og:image target missing (${assetRel})`);
  }

  const isIndexable = Boolean(robots && !/noindex/i.test(robots));
  if (isIndexable) {
    const twitterCard = getMetaContent(html, "twitter:card");
    const twitterTitle = getMetaContent(html, "twitter:title");
    const twitterImage = getMetaContent(html, "twitter:image");
    if (!twitterCard || !twitterTitle || !twitterImage) {
      failures.push(`${fileName}: indexable page missing Twitter Card meta tags`);
    }
    if (fileName === "index.html") {
      const ldMatch = html.match(/<script\s+type=["']application\/ld\+json["']>([\s\S]*?)<\/script>/i);
      if (!ldMatch) {
        failures.push("index.html: missing JSON-LD structured data");
      } else {
        try {
          JSON.parse(ldMatch[1]);
        } catch (error) {
          failures.push(`index.html: invalid JSON-LD (${error.message})`);
        }
      }
      const h1Count = (html.match(/<h1\b/gi) || []).length;
      if (h1Count !== 1) failures.push(`index.html: expected exactly 1 <h1>, found ${h1Count}`);
    }
    indexablePages.push({
      fileName,
      canonical: expectedCanonical,
      lastmod: getLastMod(fullPath),
    });
  }

  // Check all local href/src references and img alt attributes
  for (const match of html.matchAll(/<(?:a|link|script|img)\b[^>]*>/gi)) {
    const tag = match[0];
    const href = getAttr(tag, "href");
    const src = getAttr(tag, "src");
    if (href) checkLocalAssetRef(href, fullPath, fileName, failures);
    if (src) checkLocalAssetRef(src, fullPath, fileName, failures);
    if (/^<img\b/i.test(tag) && getAttr(tag, "alt") === null) {
      failures.push(`${fileName}: <img> missing alt attribute`);
    }
  }
}

if (GENERATE) {
  writeFileSync(join(ROOT, "sitemap.xml"), buildSitemapXml(origin, indexablePages), "utf8");
  writeFileSync(join(ROOT, "robots.txt"), buildRobotsTxt(origin), "utf8");
  console.log(`Generated sitemap.xml (${indexablePages.length} indexable URLs) and robots.txt for ${origin}`);
}

if (CHECK) {
  const robotsPath = join(ROOT, "robots.txt");
  if (!existsSync(robotsPath)) {
    failures.push("robots.txt is missing");
  } else {
    const robotsTxt = readFileSync(robotsPath, "utf8");
    if (!robotsTxt.includes(`Sitemap: ${origin}/sitemap.xml`)) {
      failures.push(`robots.txt must reference Sitemap: ${origin}/sitemap.xml`);
    }
    if (!/User-agent:\s*\*/i.test(robotsTxt)) {
      failures.push("robots.txt missing User-agent: *");
    }
  }

  const sitemapPath = join(ROOT, "sitemap.xml");
  if (!existsSync(sitemapPath)) {
    failures.push("sitemap.xml is missing");
  } else {
    const xml = readFileSync(sitemapPath, "utf8");
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    const expectedLocs = indexablePages.map((p) => p.canonical);
    if (locs.length !== expectedLocs.length || locs.some((loc, idx) => loc !== expectedLocs[idx])) {
      failures.push(`sitemap.xml URLs out of sync. Expected [${expectedLocs.join(", ")}], found [${locs.join(", ")}]`);
    }
    for (const loc of locs) {
      if (!loc.startsWith(`${origin}/`)) failures.push(`sitemap.xml URL does not match CNAME origin: ${loc}`);
    }
  }

  const manifestPath = join(ROOT, "manifest.webmanifest");
  if (!existsSync(manifestPath)) {
    failures.push("manifest.webmanifest is missing");
  } else {
    try {
      const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
      if (!manifest.short_name || manifest.short_name.toLowerCase() !== BRAND_NAME.toLowerCase()) {
        failures.push("manifest.webmanifest short_name must be EXIOMATE/Exiomate");
      }
      for (const iconEntry of manifest.icons || []) {
        if (!existsSync(join(ROOT, iconEntry.src))) failures.push(`manifest.webmanifest missing icon: ${iconEntry.src}`);
      }
    } catch (error) {
      failures.push(`manifest.webmanifest invalid JSON: ${error.message}`);
    }
  }
}

if (failures.length) {
  for (const failure of failures) console.error(`SEO FAIL: ${failure}`);
  process.exitCode = 1;
} else {
  console.log(`SEO audit passed: ${htmlFiles.length} HTML pages checked, ${indexablePages.length} URLs in sitemap.xml (${origin})`);
}
