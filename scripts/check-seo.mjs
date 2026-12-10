import assert from "node:assert/strict";

const base = process.env.SEO_CHECK_URL || "http://127.0.0.1:3000";
const origin = new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://yanceva.com").origin;
const paths = ["/", "/pricing", "/remove-background", "/ecommerce-image-compliance", "/ai-headshot", "/ai-content-detector", "/humanize-text", "/marketing-copy-generator", "/resume-optimizer", "/privacy-policy-generator", "/privacy-policy", "/terms-of-service"];
const localize = (path, locale) => locale === "zh" ? `/zh${path === "/" ? "" : path}` : path;
const decode = (value) => value.replaceAll("&amp;", "&").replaceAll("&quot;", '"').replaceAll("&#x27;", "'");
function tags(html, tag) {
  return [...html.matchAll(new RegExp(`<${tag}\\b([^>]*)>`, "g"))].map((match) => Object.fromEntries(
    [...match[1].matchAll(/([\w:-]+)="([^"]*)"/g)].map((attr) => [attr[1].toLowerCase(), decode(attr[2])]),
  ));
}
async function read(path, headers = {}) {
  const response = await fetch(new URL(path, base), {
    headers: { "User-Agent": "Googlebot", ...headers }, signal: AbortSignal.timeout(30_000),
  });
  assert.equal(response.status, 200, `${path}: HTTP ${response.status}`);
  return response.text();
}

for (const locale of ["en", "zh"]) {
  for (const path of paths) {
    const route = localize(path, locale);
    // Deliberately conflicting preferences: URL must win for crawlers/users.
    const html = await read(route, { Cookie: `nova-locale=${locale === "en" ? "zh" : "en"}`, "Accept-Language": locale === "en" ? "zh-CN" : "en-US", "x-nova-locale": locale === "en" ? "zh" : "en" });
    const head = html.match(/<head>([\s\S]*?)<\/head>/)?.[1] || "";
    const links = tags(head, "link");
    const meta = tags(head, "meta");
    const expected = new URL(route, origin).href;
    assert.equal(tags(html, "html")[0]?.lang, locale === "zh" ? "zh-CN" : "en", `${route}: language`);
    assert.equal(new URL(links.find((tag) => tag.rel === "canonical")?.href || "missing:").href, expected, `${route}: canonical`);
    for (const [language, value] of [["en", path], ["zh-CN", localize(path, "zh")], ["x-default", path]]) {
      assert.equal(new URL(links.find((tag) => tag.hreflang === language)?.href || "missing:").href, new URL(value, origin).href, `${route}: ${language}`);
    }
    assert.ok(meta.find((tag) => tag.name === "description")?.content, `${route}: description`);
    assert.equal(new URL(meta.find((tag) => tag.property === "og:url")?.content || "missing:").href, expected, `${route}: OG URL`);
    assert.equal(meta.find((tag) => tag.name === "twitter:card")?.content, "summary_large_image", `${route}: social card`);
    assert.equal((html.match(/<h1\b/g) || []).length, 1, `${route}: one server-rendered H1`);
    const h1 = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1] || "";
    assert.equal(/[\u4e00-\u9fff]/.test(h1), locale === "zh", `${route}: heading matches URL language`);
    if (locale === "zh") {
      for (const link of tags(html, "a")) {
        if (paths.includes(link.href?.split(/[?#]/)[0])) {
          assert.fail(`${route}: public link loses Chinese locale: ${link.href}`);
        }
      }
    }
    assert.ok(!meta.some((tag) => tag.name === "robots" && tag.content.includes("noindex")), `${route}: indexable`);
    const schemas = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((match) => JSON.parse(match[1]));
    assert.ok(schemas.some((schema) => schema["@graph"]?.some((item) => item["@type"] === "WebSite")), `${route}: site schema`);
    if (!['/', '/pricing', '/privacy-policy', '/terms-of-service'].includes(path)) {
      const graph = schemas.flatMap((schema) => schema["@graph"] || []);
      assert.equal(graph.find((item) => item["@type"] === "WebApplication")?.url, expected, `${route}: app schema`);
      assert.ok(graph.find((item) => item["@type"] === "FAQPage")?.mainEntity.length, `${route}: FAQs`);
    }
    console.log(`PASS ${route}`);
  }
}
for (const path of ["/login", "/signup"]) {
  const html = await read(path);
  assert.ok(tags(html, "meta").some((tag) => tag.name === "robots" && tag.content.includes("noindex")), `${path}: must not be indexed`);
}
const sitemap = await read("/sitemap.xml");
assert.equal((sitemap.match(/<loc>/g) || []).length, 24, "sitemap: 24 public language URLs");
assert.ok(!/localhost|127\.0\.0\.1|\/login|\/dashboard|\/billing/.test(sitemap), "sitemap: public production URLs only");
const robots = await read("/robots.txt");
assert.ok(robots.includes(`Sitemap: ${origin}/sitemap.xml`), "robots: sitemap URL");
assert.ok(!/^Disallow: \/$/m.test(robots), "robots: public pages are crawlable");
const image = await fetch(new URL("/opengraph-image", base));
assert.equal(image.status, 200, "OG image: HTTP 200");
assert.ok(image.headers.get("content-type")?.includes("image/png"), "OG image: PNG");
assert.ok((await image.arrayBuffer()).byteLength > 1000, "OG image: nonempty");
console.log("PASS auth noindex, bilingual sitemap, robots and social image");
