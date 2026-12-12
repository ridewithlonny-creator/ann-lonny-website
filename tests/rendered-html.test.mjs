import assert from "node:assert/strict";
import { access, readFile, stat } from "node:fs/promises";
import test from "node:test";
import { content } from "../app/content.ts";
import { classifySource, createMarketingRecorder, eventBlobs, marketingPath, previewAnalyticsHost } from "../app/marketing-analytics.ts";
import { registerPrerenderCloudflareLoader } from "../node_modules/vinext/dist/build/prerender-cloudflare-loader.js";

// Use vinext's own Node adapter for the Worker-only tracing import.
registerPrerenderCloudflareLoader();

const projectRoot = new URL("../", import.meta.url);
const publicRoot = new URL("../public/", import.meta.url);

async function render(url = "http://localhost/", env = {}, init = {}) {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request(url, {
      headers: { accept: "text/html" },
      ...init,
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
      ...env,
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

const previewOrigin = `https://${previewAnalyticsHost}`;
const marketingUrl = previewOrigin + marketingPath;

test("website rejects non-read methods before SSR and protects HTML without restricting scripts", async () => {
  for (const [origin, mode] of [[previewOrigin, "preview"], ["https://annlonny.com", "production"]]) {
    const runtime = { ANNLONNY_WEBSITE_MODE: mode };
    const page = await render(origin, runtime);
    assert.equal(page.status, 200);
    assert.match(page.headers.get("content-security-policy"), /frame-ancestors 'none'/);
    assert.equal(page.headers.get("x-content-type-options"), "nosniff");
    assert.equal(page.headers.get("referrer-policy"), "strict-origin-when-cross-origin");
    assert.match(page.headers.get("permissions-policy"), /microphone=\(\)/);
    await page.body?.cancel();
    for (const method of ["POST", "PUT", "DELETE"]) {
      const blocked = await render(origin + "/", runtime, { method });
      assert.equal(blocked.status, 405);
      assert.equal(blocked.headers.get("allow"), "GET, HEAD");
      assert.equal(await blocked.text(), "");
    }
  }
});

function postEvent(body, overrides = {}) {
  const { headers, ...init } = overrides;
  return { method: "POST", body, ...init, headers: { Origin: previewOrigin, "Content-Type": "application/json", ...headers } };
}

test("marketing source classification only emits approved labels", () => {
  assert.equal(classifySource("?utm_source=instagram", "", previewAnalyticsHost), "instagram");
  assert.equal(classifySource("?utm_source=referral", "", previewAnalyticsHost), "referral");
  assert.equal(classifySource("?utm_source=private%40example.test", "", previewAnalyticsHost), "other");
  assert.equal(classifySource("?utm_source=instagram&utm_source=google", "", previewAnalyticsHost), "other");
  assert.equal(classifySource("", "https://www.google.com.au/?example=private", previewAnalyticsHost), "google");
  assert.equal(classifySource("", "https://fakeinstagram.com/", previewAnalyticsHost), "other");
  assert.equal(classifySource("", "https://journey.annlonny.com/sensitive-path", previewAnalyticsHost), "snow-journey");
  assert.equal(classifySource("", "", previewAnalyticsHost), "unknown");
});

test("preview event endpoint records fixed fields only and preserves noindex", async () => {
  const points = [];
  const env = { ANNLONNY_WEBSITE_MODE: "preview", MARKETING_EVENTS: { writeDataPoint: (point) => points.push(point) } };
  const events = [
    { event: "page_view", source: "instagram" },
    { event: "contact_click", source: "referral", person: "ann", platform: "wechat", action: "copy_id" },
    { event: "region_select", source: "unknown", value: "australia" },
    { event: "language_change", source: "unknown", value: "en" },
  ];
  for (const event of events) {
    const result = await render(marketingUrl, env, postEvent(JSON.stringify(event), {
      headers: { Cookie: "secret=example", Referer: "https://example.test/private", "CF-Connecting-IP": "192.0.2.1" },
    }));
    assert.equal(result.status, 204);
    assert.equal(result.headers.get("x-robots-tag"), "noindex, nofollow");
    assert.equal(result.headers.get("access-control-allow-origin"), null);
  }
  assert.deepEqual(points, [
    { indexes: ["page_view"], blobs: ["page_view", "instagram"] },
    { indexes: ["contact_click"], blobs: ["contact_click", "referral", "ann", "wechat", "copy_id"] },
    { indexes: ["region_select"], blobs: ["region_select", "unknown", "", "", "", "australia"] },
    { indexes: ["language_change"], blobs: ["language_change", "unknown", "", "", "", "en"] },
  ]);
});

test("marketing bypasses SSR and rejects invalid input or inactive environments", async () => {
  let writes = 0;
  const env = { ANNLONNY_WEBSITE_MODE: "preview", MARKETING_EVENTS: { writeDataPoint: () => writes++ } };
  const valid = JSON.stringify({ event: "page_view", source: "unknown" });
  const statuses = [
    [marketingUrl, env, postEvent(valid, { method: "GET", body: undefined }), 405],
    [marketingUrl, env, postEvent(valid, { headers: { Origin: "https://elsewhere.test" } }), 403],
    [marketingUrl, env, postEvent(valid, { headers: { "Sec-Fetch-Site": "cross-site" } }), 403],
    [marketingUrl + "?extra=1", env, postEvent(valid), 403],
    [marketingUrl, env, postEvent(valid, { headers: { "Content-Type": "text/plain" } }), 415],
    [marketingUrl, env, postEvent("x".repeat(257)), 413],
    [marketingUrl, env, postEvent("{"), 400],
    [marketingUrl, env, postEvent(valid.slice(0, -1) + ',"extra":"private"}'), 400],
    [marketingUrl, env, postEvent(valid, { headers: { "Sec-GPC": "1" } }), 204],
    [marketingUrl, { ...env, ANNLONNY_WEBSITE_MODE: "production" }, postEvent(valid), 404],
    [marketingUrl, { ANNLONNY_WEBSITE_MODE: "preview" }, postEvent(valid), 404],
    ["https://annlonny.com" + marketingPath, env, postEvent(valid), 404],
  ];
  for (const [url, runtime, init, status] of statuses) {
    const response = await render(url, runtime, init);
    assert.equal(response.status, status);
    assert.equal(await response.text(), "");
  }
  assert.equal(writes, 0);
  assert.equal(eventBlobs({ event: "contact_click", source: "unknown", person: "brand", platform: "wechat", action: "copy_id" }), null);
  assert.equal(eventBlobs({ event: "lesson_interest", source: "unknown", value: "ski" }), null);
  const broken = { ...env, MARKETING_EVENTS: { writeDataPoint() { throw new Error("unavailable"); } } };
  assert.equal((await render(marketingUrl, broken, postEvent(valid))).status, 503);
  assert.equal((await render(previewOrigin, broken)).status, 200);
});

test("client analytics is best effort and sends at most one page view per document", () => {
  const record = createMarketingRecorder();
  const calls = [];
  const fetch = (...args) => {
    calls.push(args);
    return Promise.reject(new Error("offline"));
  };
  const location = { hostname: "annlonny.com", search: "?utm_source=instagram" };
  const referrer = "https://example.test/private";
  const page = { event: "page_view" };
  record(page, location, referrer, false, fetch);
  assert.equal(calls.length, 0);
  location.hostname = previewAnalyticsHost;
  record(page, location, referrer, true, fetch);
  assert.equal(calls.length, 0);
  assert.doesNotThrow(() => {
    record(page, location, referrer, false, fetch);
    record(page, location, referrer, false, fetch);
    record({ event: "language_change", value: "en" }, location, referrer, false, fetch);
  });
  assert.equal(calls.length, 2);
  const [path, init] = calls[0];
  assert.equal(path, marketingPath);
  assert.deepEqual(JSON.parse(init.body), { event: "page_view", source: "instagram" });
  assert.equal(init.referrerPolicy, "origin");
  assert.equal(init.credentials, "omit");
  assert.equal(init.keepalive, true);
});

test("Cloudflare preview is noindex and does not expose an indexable sitemap or mask 404s", async () => {
  const origin = "https://annlonny-website-migration-preview.example.workers.dev";
  const env = { ANNLONNY_WEBSITE_MODE: "preview" };
  for (const [path, status] of [["/", 200], ["/robots.txt", 200], ["/sitemap.xml", 404], ["/no-such-page", 404], ["/_vinext/image", 404]]) {
    const response = await render(origin + path, env);
    assert.equal(response.status, status, path);
    assert.equal(response.headers.get("x-robots-tag"), "noindex, nofollow", path);
    if (path === "/") {
      assert.ok((await response.text()).includes(`href="${origin}"`));
    } else {
      await response.body?.cancel();
    }
  }
});

test("Cloudflare production metadata and sitemap use the brand host without preview noindex", async () => {
  const env = { ANNLONNY_WEBSITE_MODE: "production" };
  const homepage = await render("https://annlonny.com/", env);
  assert.equal(homepage.status, 200);
  assert.equal(homepage.headers.get("x-robots-tag"), null);
  const html = await homepage.text();
  // vinext normalises an origin-only URL by omitting the trailing slash.
  for (const tag of [/<link rel="canonical" href="([^"]+)"/, /<meta property="og:url" content="([^"]+)"/]) {
    assert.equal(new URL(html.match(tag)?.[1]).href, "https://annlonny.com/");
  }
  assert.doesNotMatch(html, /noindex|\/api\/marketing-event/i);
  assert.match(html, /https:\/\/annlonny\.com\/og\.png/);
  const sitemap = await render("https://annlonny.com/sitemap.xml", env);
  assert.equal(sitemap.status, 200);
  assert.match(await sitemap.text(), /<loc>https:\/\/annlonny\.com\/<\/loc>/);
  const robots = await render("https://annlonny.com/robots.txt", env);
  assert.equal(robots.status, 200);
  assert.match(await robots.text(), /Sitemap: https:\/\/annlonny\.com\/sitemap\.xml/);
  const alias = await render("https://example.workers.dev/sitemap.xml", env);
  assert.equal(alias.status, 404);
  assert.match(alias.headers.get("x-robots-tag"), /noindex/);
});

test("both privacy notices disclose website analytics without promising anonymous processing", async () => {
  const zh = content.zh.footer.privacy.sections.find(({ title }) => title === "資料如何取得")?.body ?? "";
  const en = content.en.footer.privacy.sections.find(({ title }) => title === "How we collect information")?.body ?? "";

  assert.match(zh, /正式官網使用 Cloudflare Web Analytics 了解網站瀏覽情況、流量來源及載入效能/);
  assert.match(zh, /Cloudflare Web Analytics 不使用 Cookie 或裝置指紋持續追蹤個人/);
  assert.match(zh, /不使用分析工具建立個人廣告追蹤檔案，也不將學生姓名、電話、Email、聯絡內容或私人學習紀錄作為自訂分析事件/);
  assert.match(en, /On our official website, we use Cloudflare Web Analytics to understand page views, traffic sources and loading performance/);
  assert.match(en, /Cloudflare Web Analytics does not use cookies or device fingerprinting to track individuals over time/);
  assert.match(en, /do not use analytics tools to build individual advertising profiles or send students' names, phone numbers, email addresses, message contents or private learning records as custom analytics events/);
  assert.doesNotMatch(zh, /網站分析追蹤|完全不處理/);
  assert.doesNotMatch(en, /analytics trackers|completely anonymous/i);

  const html = await (await render()).text();
  assert.ok(html.match(/<details class="privacy-notice" id="privacy-notice">[\s\S]*?<\/details>/)?.[0].includes(zh));
});

test("Japan pricing explains the training behind the lesson value without changing rates", async () => {
  const html = await (await render()).text();
  const pricing = html.match(/<section id="pricing"[\s\S]*?<\/section>/)?.[0] ?? "";
  assert.match(pricing, /aria-labelledby="pricing-value-title"/);
  assert.match(pricing, /每一次練習，都有清楚的方向/);
  assert.match(pricing, /安排適合自己的練習/);
  assert.match(pricing, /110,000/);
  assert.match(pricing, /130,000/);
  assert.match(pricing, /每組 1 位教練，最多 4 人/);
  assert.match(pricing, /5 小時教學＋1 小時用餐/);
});

test("pricing invites a simple enquiry and WhatsApp prefills the short template", async () => {
  const html = await (await render()).text();
  const pricing = html.match(/<section id="pricing"[\s\S]*?<\/section>/)?.[0] ?? "";
  assert.match(pricing, /href="#contact">詢問可預約日期<\/a>/);
  assert.match(pricing, /詢問不代表訂課/);
  const links = [...html.matchAll(/href="(https:\/\/wa\.me\/[^\"]+)"/g)];
  assert.equal(links.length, 2);
  const expected = "Ann 與 Lonny 你們好，我想詢問可預約日期。\n預計日期：\n國家／雪場：\n人數／雙板或單板：\n目前程度（不確定也沒關係）：";
  for (const [, href] of links) {
    assert.equal(new URL(href).searchParams.get("text"), expected);
  }
  assert.deepEqual(links.map(([, href]) => new URL(href).pathname).sort(), ["/61459495550", "/61497131933"]);
  const source = await readFile(new URL("app/content.ts", projectRoot), "utf8");
  assert.match(source, /enquiryTemplate: siteConfig.prefilledMessage.en/);
  assert.match(source, /enquiryTemplate: siteConfig.prefilledMessage.zh/);
});

test("hero qualifications and compact enquiry template render without a form", async () => {
  const html = await (await render()).text();
  const hero = html.match(/<section id="top"[\s\S]*?<\/section>/)?.[0] ?? "";
  assert.match(hero, /APSI 單板三級・雙板二級｜5 季以上官方雪校經驗｜中英文教學/);
  assert.match(html, /class="template-copy-button" type="button">複製詢問範本<\/button>/);
  assert.match(html, /class="template-feedback" role="status" aria-live="polite"/);
  assert.doesNotMatch(html, /<textarea|<form\b/);
});

test("server-renders the Ann&Lonny website and launch metadata", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<html lang="zh-Hant">/i);
  assert.match(html, /<title>Ann&amp;Lonny｜專屬雙板與單板課程<\/title>/i);
  assert.match(html, /<meta name="description" content="由 Ann 與 Lonny 提供個人化雙板與單板課程/i);
  assert.match(html, /<meta property="og:image" content="https?:\/\/[^\"]+\/og\.png"/i);
  assert.match(html, /<meta property="og:image:width" content="1200"/i);
  assert.match(html, /<meta property="og:image:height" content="630"/i);
  assert.match(html, /<meta name="twitter:card" content="summary_large_image"/i);
  assert.match(html, /<link\b[^>]*\brel="icon" href="\/favicon\.svg" type="image\/svg\+xml"/i);
  assert.match(html, /<main id="main-content">/i);
  assert.match(html, /<div class="language-switcher" aria-label="選擇語言">/i);
  assert.match(html, /aria-pressed="true">繁中<\/button>/i);
  assert.match(html, /aria-pressed="false">EN<\/button>/i);
  assert.match(html, /我們都持有 APSI 單板三級資格/i);
  assert.match(html, /也都持有 APSI 單板三級與雙板二級資格/);
  assert.match(html, /把動作、技術與背後理論解釋得更清楚/i);
  assert.match(html, /同時考量地形、雪況與雪道人流/i);
  assert.match(html, /隨時調整上課內容/i);
  assert.match(html, /快速辨識影響動作的關鍵原因/i);
  assert.match(html, /視需要使用滑行影片分析，而非每堂課固定提供/i);
  assert.match(html, /滑雪是一項極限運動/i);
  assert.match(html, /讓 Ann 帶著你們/i);
  assert.match(html, /用安全、簡單的方式享受滑雪的樂趣/i);
  assert.match(html, /日本課程價格包含哪些教學價值/i);
  assert.doesNotMatch(html, /原本可能需要多堂課處理的問題|培訓其他教練所需/);
  assert.doesNotMatch(html, /雪票和裝備是否包含/i);
  assert.match(html, /依照當天開放的地形、纜車與雪況/i);
  assert.match(html, /不用擔心天氣不好就學不到東西/i);
  assert.match(html, /雙板課程從 4 歲開始，單板課程從 7 歲開始/);
  assert.match(html, /6 歲以下的孩子建議安排 1 對 1 教學/);
  assert.match(html, /6 歲以下兒童建議安排 1 對 1 教學/);
  assert.doesNotMatch(html, /6 歲以下兒童僅安排/);
  assert.match(html, /src="\/assets\/images\/ann-lonny-about-2026\.jpg"/);

  for (const id of ["top", "about", "lessons", "instructors", "booking", "faq", "contact"]) {
    assert.match(html, new RegExp(`<section id="${id}"`, "i"));
  }

  assert.match(html, /href="https:\/\/wa\.me\/61497131933\?text=/i);
  assert.match(html, /href="https:\/\/wa\.me\/61459495550\?text=/i);
  assert.match(html, /href="\/assets\/images\/contact\/ann-line-qr\.jpg"/i);
  assert.match(html, /href="\/assets\/images\/contact\/ann-wechat-qr\.jpg"/i);
  assert.match(html, /href="https:\/\/www\.instagram\.com\/ann_yu0309\/"/i);
  assert.match(html, /<details class="privacy-notice" id="privacy-notice">/i);
  assert.match(html, /隱私權聲明/i);
  assert.match(html, /最後更新日期：2026 年 7 月 31 日/i);
  assert.match(html, /不使用廣告 Cookie，也沒有會員帳號或線上付款系統/i);
  assert.match(html, /class="section testimonials-section"/i);
  assert.match(html, /兩寶的滑雪初體驗很開心/i);
  assert.match(html, /Thanks very much for the review/i);
  assert.match(html, /感謝Lonny教練/i);
  assert.match(html, /感谢Lonny教练两个小时的教学/i);
  for (const name of ["Ingrid", "Anthony", "Dan Lee", "Neko"]) {
    assert.match(html, new RegExp(`<strong>${name}</strong>`, "i"));
  }
  assert.equal((html.match(/<blockquote\b/gi) ?? []).length, 4);
  assert.doesNotMatch(html, /PRIVACY NOTICE PLACEHOLDER|隱私權聲明 PLACEHOLDER/i);
  assert.doesNotMatch(html, /TESTIMONIAL PLACEHOLDER|學生評價 PLACEHOLDER|placeholder-badge/i);
  assert.doesNotMatch(html, /codex-preview|Your site is taking shape|Building your site/i);
});

test("sections follow the agreed reading order and pricing defaults to Japan", async () => {
  const html = await (await render()).text();
  const order = ["top", "about", "lessons", "instructors", "why", "testimonials", "booking", "pricing", "faq", "contact", "instagram"];
  let previous = -1;
  for (const id of order) {
    const position = html.indexOf(`<section id="${id}"`);
    assert.ok(position > previous, `${id} should exist after the preceding section`);
    previous = position;
  }
  assert.match(html, /aria-label="選擇課程價格地區"/);
  assert.match(html, /aria-pressed="true" aria-controls="pricing-region-panel">日本<\/button>/);
  assert.match(html, /aria-pressed="false" aria-controls="pricing-region-panel">澳洲 · Perisher<\/button>/);
  assert.match(html, /110,000/);
  assert.match(html, /130,000/);
});

test("each coach has the correct mobile LINE link, WeChat ID and desktop QR images", async () => {
  const html = await (await render()).text();
  for (const [person, lineUrl, wechatId] of [
    ["lonny", "https://line.me/ti/p/yPPubbeZbo", "Lonny210614"],
    ["ann", "https://line.me/ti/p/KkxgYrwbGI", "Annsnowsport"],
  ]) {
    const card = html.match(new RegExp(`<section class="contact-person" aria-labelledby="contact-${person}">([\\s\\S]*?)</section>`))?.[1];
    assert.ok(card, `Missing contact card for ${person}`);
    assert.ok(card.includes(`class="contact-button contact-mobile" href="${lineUrl}"`));
    assert.ok(card.includes(`class="contact-button contact-desktop" href="/assets/images/contact/${person}-line-qr.jpg"`));
    assert.ok(card.includes(`class="contact-button contact-desktop" href="/assets/images/contact/${person}-wechat-qr.jpg"`));
    assert.ok(card.includes(`class="wechat-qr-link" href="/assets/images/contact/${person}-wechat-qr.jpg"`));
    assert.match(card, /class="contact-button wechat-copy" type="button"/);
    assert.ok(card.includes(`<small>ID：${wechatId}</small>`));
    assert.match(card, /class="wechat-feedback" role="status"/);
  }
});

test("Japan booking requires full payment verification and a private confirmation", async () => {
  const html = await (await render()).text();
  const booking = html.match(/<section id="booking"[\s\S]*?<\/section>/)?.[0];
  assert.ok(booking, "Booking section should render");
  const titles = ["查看課程價格", "聯絡確認課程安排", "填寫預約表單", "收到 Invoice 並付款", "收到訂課確認"];
  let previous = -1;
  for (const [index, title] of titles.entries()) {
    const position = booking.indexOf(`Step ${index + 1} — ${title}`);
    assert.ok(position > previous, `${title} should appear in the agreed order`);
    previous = position;
  }
  assert.match(booking, /收到 Invoice 後，請於帳單指定期限內完成付款/);
  assert.match(booking, /付款前，教練與時段尚未正式保留/);
  assert.doesNotMatch(booking, /\b(?:EPIC|ACCENT)\b/i);
  assert.match(booking, /我們核實收到全額款項後，會透過私訊確認，完成訂課/);
  assert.doesNotMatch(booking, /完成付款後，課程才會正式成立/);

  const source = await readFile(new URL("app/content.ts", projectRoot), "utf8");
  assert.match(source, /Step 1 — Check Lesson Prices/);
  assert.match(source, /Once you receive your invoice, please pay by the deadline shown on it\. Your instructor and lesson time are not officially reserved before payment/);
  assert.match(source, /After we verify receipt of full payment, we will confirm your booking by private message/);
});

test("Hokkaido, Hanazono FAQ, group limits and shared Instagram render correctly", async () => {
  const html = await (await render()).text();
  assert.match(html, /澳洲新州 PERISHER · 日本北海道/);
  assert.match(html, /二世谷（Niseko）與 EPIC 合作授課，並於喜樂樂（Kiroro）及留壽都（Rusutsu）與 ACCENT 合作/);
  assert.match(html, /可能包括澳洲 Perisher、相關日本雪校/);
  const questions = [...html.matchAll(/<summary><span>(\d+)<\/span>(.*?)<i /g)];
  assert.deepEqual(questions.map(([, , question]) => question), [
    "日本課程價格包含哪些教學價值？",
    "可以在 HANAZONO（花園）上課嗎？",
    "可以在 Niseko Village（二世谷村）上課嗎？",
    "最小幾歲能開始上課？",
    "最多幾人能一起上課？",
    "課程價格如何確認？",
    "如果天氣不好怎麼辦？",
    "送出詢問後，是否代表已經完成訂課？",
  ]);
  const faq = html.match(/<div class="faq-list"[^>]*>([\s\S]*?)<\/section>/)[1];
  const details = [...faq.matchAll(/<details([^>]*)>/g)];
  assert.equal(details.length, 8);
  assert.match(details[0][1], /\bopen\b/);
  for (const detail of details.slice(1)) assert.doesNotMatch(detail[1], /\bopen\b/);
  const hanazono = faq.split("</details>")[1];
  assert.match(hanazono, /不能在 HANAZONO 雪場內與學生集合或開始課程/);
  assert.match(hanazono, /從其他允許的地點開始課程，再依照學生程度、當天雪況及雪場規定，一起滑行或搭乘接駁車進入 HANAZONO/);
  assert.match(hanazono, /住在 HANAZONO，我們也可以安排接載，帶你前往其他允許的雪場上課/);
  assert.match(hanazono, /實際接送地點、交通方式及課程安排，請提前與我們確認/);
  assert.match(faq, /不能在 Niseko Village 雪場內開始課程，也不能在停車場以外的雪場地點與學生集合或接載學生/);
  assert.match(faq, /只能在停車場集合，再一同前往其他允許的雪場開始課程/);
  assert.match(html, /Hirafu（比羅夫）／Annupuri（安努普利）/);
  const contentSource = await readFile(new URL("app/content.ts", projectRoot), "utf8");
  assert.match(contentSource, /work with EPIC in Niseko and ACCENT in Kiroro and Rusutsu/);
  assert.match(contentSource, /Perisher in Australia, the relevant snow school in Japan/);
  assert.doesNotMatch(contentSource, /Can I request a specific instructor\?|可以指定教練嗎？/);
  const englishFaq = contentSource.split("    faq: {")[1].split("    contact: {")[0];
  assert.deepEqual([...englishFaq.matchAll(/question: "([^"]+)"/g)].map(([, question]) => question), [
    "What does our Japan lesson price reflect?",
    "Can I have a lesson at HANAZONO?",
    "Can I have a lesson at Niseko Village?",
    "What is the minimum age for lessons?",
    "How many people can join one lesson?",
    "How is the lesson price confirmed?",
    "What happens if the weather is bad?",
    "Does sending an enquiry confirm my booking?",
  ]);
  const englishHanazono = englishFaq.split('question: "Can I have a lesson at HANAZONO?"')[1].split("question:")[0];
  assert.match(englishHanazono, /cannot meet students or start lessons within the HANAZONO ski resort/);
  assert.match(englishHanazono, /start at another permitted location and enter HANAZONO together by skiing, snowboarding or taking a shuttle bus, subject to your ability, snow conditions and resort rules/);
  assert.match(englishHanazono, /staying in HANAZONO, we can also arrange a pick-up and take you to another permitted resort for your lesson/);
  assert.match(englishHanazono, /contact us in advance to confirm pick-up locations, transport and lesson arrangements/);
  assert.match(englishFaq, /cannot start lessons within the Niseko Village ski resort, or meet or pick up students at locations other than the car park/);
  assert.match(englishFaq, /only meet at the car park before travelling together to another permitted resort to start your lesson/);
  assert.match(html, /澳洲私人教練課每位教練最多帶 5 人/);
  assert.match(html, /日本課程每位教練帶一組，最多 4 人/);
  assert.match(html, /href="https:\/\/www\.instagram\.com\/alcouplelife\/" target="_blank" rel="noopener noreferrer"/);
  assert.match(html, /@alcouplelife/);
  assert.match(html, /href="https:\/\/www\.instagram\.com\/lonny0614\/"/);
  assert.match(html, /href="https:\/\/www\.instagram\.com\/ann_yu0309\/"/);
});

test("published testimonials contain no placeholder source", async () => {
  const [contentSource, pageSource, stylesheet] = await Promise.all([
    readFile(new URL("app/content.ts", projectRoot), "utf8"),
    readFile(new URL("app/page.tsx", projectRoot), "utf8"),
    readFile(new URL("app/globals.css", projectRoot), "utf8"),
  ]);

  assert.doesNotMatch(
    `${contentSource}\n${pageSource}\n${stylesheet}`,
    /TESTIMONIAL PLACEHOLDER|學生評價 PLACEHOLDER|placeholder-badge/i,
  );
});

test("all local website assets referenced by the app are present", async () => {
  const sourceFiles = [
    "app/content.ts",
    "app/globals.css",
    "app/layout.tsx",
    "app/page.tsx",
  ];
  const references = new Set();

  for (const file of sourceFiles) {
    const source = await readFile(new URL(file, projectRoot), "utf8");
    for (const match of source.matchAll(/\/(?:assets\/images\/[^\"'()\s]+|og\.png|favicon\.svg)/g)) {
      references.add(match[0]);
    }
  }

  assert.ok(references.size >= 10, "Expected the app to reference its launch image set");
  for (const reference of references) {
    const asset = new URL(reference.slice(1), publicRoot);
    await access(asset);
    assert.ok((await stat(asset)).size > 0, `${reference} should not be empty`);
  }
});

test("Open Graph image and favicon have valid launch dimensions and content", async () => {
  const ogImage = await readFile(new URL("og.png", publicRoot));
  assert.deepEqual([...ogImage.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  assert.equal(ogImage.readUInt32BE(16), 1200);
  assert.equal(ogImage.readUInt32BE(20), 630);

  const favicon = await readFile(new URL("favicon.svg", publicRoot), "utf8");
  assert.match(favicon, /<svg\b/i);
  assert.match(favicon, /viewBox="0 0 24 24"/i);
});
