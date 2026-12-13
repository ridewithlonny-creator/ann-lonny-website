import assert from "node:assert/strict";
import { createRequire } from "node:module";

// Use the parser bundled with the pinned Next build, never a hydrated DOM.
const { parse } = createRequire(import.meta.url)("next/dist/compiled/node-html-parser");

export function checkHead(html, origin, path, production) {
  const doc = parse(html);
  const english = path === "/en/";
  const one = (selector) => {
    const nodes = doc.querySelectorAll(selector);
    assert.equal(nodes.length, 1, path + ": expected exactly one " + selector);
    return nodes[0];
  };
  const head = one("head");
  const root = one("html");
  assert.equal(root.getAttribute("lang"), english ? "en" : "zh-Hant");
  assert.ok(root.childNodes[0] === head && one("body").range[0] >= head.range[1]);
  assert.equal(html.slice(head.range[1] - 7, head.range[1]), "</head>");
  // Reject elements/text that could cause an HTML5 parser to close head early.
  for (const child of head.childNodes) {
    assert.ok(["TITLE", "META", "LINK", "STYLE", "SCRIPT"].includes(child.tagName)
      || (child.nodeType === 3 && !child.text.trim()), "invalid node in head");
  }
  const fields = new Map();
  function add(node, name, value) {
    assert.ok(node.parentNode === head, path + ": " + name + " outside initial head");
    assert.ok(!fields.has(name), "duplicate " + name);
    assert.ok(value?.trim(), "empty " + name);
    fields.set(name, value);
  }
  const title = one("title");
  add(title, "title", title.text);
  for (const node of doc.querySelectorAll("meta")) {
    const key = (node.getAttribute("property") || node.getAttribute("name"))?.toLowerCase();
    if (key) add(node, key, node.getAttribute("content"));
  }
  for (const node of doc.querySelectorAll("link")) {
    const rel = node.getAttribute("rel")?.toLowerCase();
    if (rel === "canonical" || node.hasAttribute("hreflang")) {
      if (rel !== "canonical") assert.equal(rel, "alternate");
      add(node, rel === "canonical" ? rel : "lang:" + node.getAttribute("hreflang").toLowerCase(), node.getAttribute("href"));
    }
  }
  const get = key => {
    assert.ok(fields.has(key), "missing " + key);
    return fields.get(key);
  };
  assert.equal(get("title"), english ? "Private Ski & Snowboard Lessons in Niseko | Ann&Lonny" : "北海道二世谷中文滑雪教練｜Ann&Lonny 雙板・單板私人課程");
  assert.equal(get("description"), english
    ? "Personalised ski and snowboard lessons in Hokkaido, Japan and Perisher, Australia. Meet your instructors, explore lesson prices and find out how to book."
    : "Ann 與 Lonny 在日本北海道及澳洲 Perisher 提供中英文雙板與單板私人教學。查看課程價格、教練資格、學生評價與訂課方式。");
  for (const key of ["canonical", "og:url"]) assert.equal(new URL(get(key)).href, origin + path);
  assert.equal(get("og:locale"), english ? "en_AU" : "zh_TW");
  assert.equal(get("og:locale:alternate"), english ? "zh_TW" : "en_AU");
  assert.equal(get("og:site_name"), "Ann&Lonny");
  assert.equal(get("og:type"), "website");
  assert.equal(get("og:image"), origin + "/og.png");
  assert.equal(get("og:image:width"), "1200");
  assert.equal(get("og:image:height"), "630");
  get("og:image:alt");
  assert.equal(get("twitter:card"), "summary_large_image");
  for (const key of ["title", "description", "image"]) assert.equal(get("twitter:" + key), get("og:" + key));
  const languages = [...fields.keys()].filter(key => key.startsWith("lang:"));
  assert.equal(languages.length, production ? 3 : 0);
  const schemas = doc.querySelectorAll('script[type="application/ld+json"]');
  assert.equal(schemas.length, production ? 1 : 0);
  if (production) {
    assert.doesNotMatch(html, /noindex|workers\.dev/i);
    assert.equal(get("robots"), "index, follow");
    for (const lang of ["zh-hant", "en", "x-default"]) {
      assert.equal(new URL(get("lang:" + lang)).href, origin + (lang === "en" ? "/en/" : "/"));
    }
    assert.deepEqual(JSON.parse(schemas[0].rawText), {
      "@context": "https://schema.org", "@type": "Organization", "@id": origin + "/#organization",
      name: "Ann&Lonny", url: origin + "/", sameAs: ["https://www.instagram.com/alcouplelife/"],
    });
  }
  return fields;
}
