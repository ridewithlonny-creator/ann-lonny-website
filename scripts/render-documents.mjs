import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { checkHead } from "../tests/check-head.mjs";
import { registerPrerenderCloudflareLoader } from "../node_modules/vinext/dist/build/prerender-cloudflare-loader.js";

// Render through the same Worker entry as the SSR tests. No external requests,
// user input or public files. Each document includes its own hydration stream.
registerPrerenderCloudflareLoader();
const { default: worker } = await import("../dist/server/index.js");
const mode = process.argv[2];
assert.ok(mode === "preview" || mode === "production");
const production = mode === "production";
const origin = production ? "https://annlonny.com" : "https://annlonny-website-migration-preview.ridewithlonny.workers.dev";
const pages = {};
let headers;
for (const path of ["/", "/en/"]) {
  for (const suffix of ["", "?pricing=australia", "?booking=australia", "?pricing=australia&booking=australia"]) {
    const key = path + suffix;
    // vinext 1.4.8 skips htmlLimitedBots entirely when User-Agent is absent.
    const request = new Request(origin + key, {
      headers: { accept: "text/html", "user-agent": "AnnLonnyBuild/1.0" },
    });
    const response = await worker.fetch(request, { ANNLONNY_WEBSITE_MODE: mode }, { waitUntil() {} });
    const html = await response.text();
    assert.equal(response.status, 200);
    assert.equal(response.headers.has("set-cookie"), false);
    assert.equal(response.headers.has("x-robots-tag"), !production);
    assert.equal(html.includes('type="application/ld+json"'), production);
    assert.equal(html.includes('id="booking-australia"'), suffix.includes("booking="));
    assert.equal(html.includes('class="pricing-table"'), !suffix.includes("pricing="));
    assert.ok(html.includes('<html lang="' + (path === "/" ? "zh-Hant" : "en") + '">'));
    assert.ok(html.includes("vinext.navigationRuntime") && html.endsWith("</html>"));
    checkHead(html, origin, path, production);
    const common = Object.fromEntries(["cache-control", "content-type", "vary"].map(name => [name, response.headers.get(name)]));
    assert.match(common["cache-control"], /no-store/);
    headers ??= common;
    assert.deepEqual(common, headers);
    pages[key] = html;
  }
}

// Wrangler no_bundle uploads this ES module privately alongside the SSR fallback.
const entry = new URL("../dist/server/website-" + mode + ".js", import.meta.url);
await writeFile(entry, `import worker from "./index.js";
const snapshots = ${JSON.stringify({ mode, origin, pages, headers })};
export default { fetch(request, env, ctx) { return worker.fetch(request, env, ctx, snapshots); } };
`, { flag: "wx" });
console.log(mode, Object.keys(pages).length, "private HTML documents");
// Exercise the actual packaged entry too. A failing assertion must fail the build.
execFileSync(process.execPath, ["--test", "tests/documents.test.mjs"], {
  env: { ...process.env, DOCUMENT_MODE: mode }, stdio: "inherit",
});
