import assert from "node:assert/strict";
import test from "node:test";
import { checkHead } from "./check-head.mjs";
import { readFile } from "node:fs/promises";
import { registerPrerenderCloudflareLoader } from "../node_modules/vinext/dist/build/prerender-cloudflare-loader.js";

registerPrerenderCloudflareLoader();
const mode = process.env.DOCUMENT_MODE;
assert.ok(["production", "preview"].includes(mode), "Set DOCUMENT_MODE to the freshly built target");
const { default: worker } = await import("../dist/server/website-" + mode + ".js");
const { default: ssr } = await import("../dist/server/index.js");
const origin = mode === "production" ? "https://annlonny.com" : "https://annlonny-website-migration-preview.ridewithlonny.workers.dev";
const entry = await readFile(new URL("../dist/server/website-" + mode + ".js", import.meta.url), "utf8");
const prefix = "const snapshots = ";
const line = entry.split("\n").find(value => value.startsWith(prefix));
const snapshots = JSON.parse(line.slice(prefix.length, -1));
assert.equal(snapshots.mode, mode);
assert.equal(snapshots.origin, origin);
assert.equal(Object.keys(snapshots.pages).length, 8);
const request = (path, init = {}, handler = worker) => handler.fetch(
  new Request(origin + path, { headers: { accept: "text/html" }, ...init }),
  { ANNLONNY_WEBSITE_MODE: mode }, { waitUntil() {} });

test("built documents preserve SSR content, security and language-specific metadata", async () => {
  for (const path of ["/", "/en/"]) {
    for (const suffix of ["", "?booking=australia", "?pricing=australia", "?pricing=australia&booking=australia"]) {
      const url = path + suffix;
      const page = await request(url);
      const reference = await request(url, {}, ssr);
      assert.equal(page.status, 200);
      assert.deepEqual(Object.fromEntries(page.headers), Object.fromEntries(reference.headers));
      const html = await page.text();
      assert.ok(html === snapshots.pages[url], "snapshot mismatch: " + url);
      const metadata = checkHead(html, origin, path, mode === "production");
      assert.equal(page.headers.get("x-robots-tag"), mode === "preview" ? "noindex, nofollow" : null);
      for (const agent of ["Mozilla/5.0", "Googlebot/2.1", "Twitterbot/1.0"]) {
        const response = await request(url, { headers: { accept: "text/html", "user-agent": agent } });
        assert.ok(await response.text() === html, "snapshot varies with user agent");
      }
      const extra = url + (suffix ? "&" : "?") + "check=dynamic";
      const fallback = await request(extra, { headers: { accept: "text/html", "user-agent": "Mozilla/5.0" } });
      const dynamic = await fallback.text();
      assert.ok(dynamic.includes("check=dynamic"));
      assert.deepEqual(checkHead(dynamic, origin, path, mode === "production"), metadata);
      assert.equal(fallback.headers.get("x-robots-tag"), page.headers.get("x-robots-tag"));
      assert.equal(dynamic.includes('id="booking-australia"'), suffix.includes("booking="));
      assert.equal(dynamic.includes('class="pricing-table"'), !suffix.includes("pricing="));
      if (suffix.includes("pricing=australia")) {
        assert.ok(html.includes('href="https://www.perisher.com.au/tickets-passes/snowsports-school/snowsports-school-private-lessons"'));
        assert.ok(html.includes(path === "/" ? "查看 Perisher 私人課資訊" : "View Perisher Private Lessons"));
        assert.ok(html.includes(path === "/" ? "實際價格將於課程開賣後公布" : "Prices will be available once lessons go on sale"));
      }
      const visible = text => text.replace(/<script(?! type="application\/ld\+json")[^>]*>[\s\S]*?<\/script>/g, "");
      assert.ok(visible(html) === visible(await reference.text()), "different SSR markup: " + url);
      assert.equal(html, await (await request(url)).text());
      const head = await request(url, { method: "HEAD" });
      assert.equal(head.status, 200);
      assert.equal(await head.text(), "");
    }
  }
});

test("reject streamed, duplicate or script-only titles and invalid head elements", () => {
  const html = snapshots.pages["/"];
  const start = html.indexOf("<title>");
  const end = html.indexOf("</title>") + 8;
  const title = html.slice(start, end);
  const missing = html.slice(0, start) + html.slice(end);
  const verify = text => checkHead(text, origin, "/", mode === "production");
  assert.throws(() => verify(missing.replace("<body>", "<body><div hidden>" + title + "</div>")), /outside initial head/);
  assert.throws(() => verify(html.replace("</head>", title + "</head>")), /exactly one title/);
  assert.throws(() => verify(missing.replace("</head>", "<script>const example = '" + title + "'</script></head>")), /exactly one title/);
  assert.throws(() => verify(html.replace("<head>", "<head><img src='/bad'>")), /invalid node in head/);
});

test("method checks, private modules, dynamic queries and RSC remain isolated", async () => {
  assert.equal((await request("/", { method: "POST" })).status, 405);
  for (const path of ["/website-" + mode + ".js", "/api/marketing-event", "/missing-page"]) {
    assert.equal((await request(path)).status, 404);
  }
  const dynamic = await (await request("/en/?utm_source=example&booking=australia")).text();
  assert.match(dynamic, /id="booking-australia"/);
  assert.match(dynamic, /href="\/\?utm_source=example&amp;booking=australia"/);
  const init = { headers: { accept: "text/html", rsc: "1" } };
  const rsc = await request("/", init);
  const live = await request("/", init, ssr);
  assert.equal(rsc.status, live.status);
  assert.equal(rsc.headers.get("location"), live.headers.get("location"));
  assert.doesNotMatch(rsc.headers.get("content-type") ?? "", /text\/html/);
  for (const path of ["/", "/en/"]) {
    const headers = { accept: "text/x-component", rsc: "1", "user-agent": "Mozilla/5.0" };
    const redirect = await request(path, { headers });
    assert.equal(redirect.status, 307);
    assert.equal(redirect.headers.get("location"), path + "?_rsc");
    const flight = await request(path + "?_rsc", { headers });
    assert.equal(flight.status, 200);
    assert.match(flight.headers.get("content-type"), /^text\/x-component/);
    assert.ok((await flight.text()).length > 0);
  }
});
