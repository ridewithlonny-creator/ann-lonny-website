# Ann&Lonny Website — Project Summary

> 本文件是未來對話的專案脈絡來源。每次網站功能、內容、架構、訂課流程或部署方式有實際變更後，都應同步更新本文件。

## 核對基準

- 2026-12-13 15:51:50（JST）：Phase 12F 正式發布，Worker `9533dd86-386e-485d-859a-48fd223b10c5` 承接 100% 流量。實際部署提交 `58746ed093facb6b174cb70502ae99079e08116c`（程式修復 `ecfab7c`），正式備份 `backup-cloudflare-prerender-12f-2026-12-13`。8 種正式原始 HTML 的 head 與私有快照驗證通過；SSR、RSC、安全、雙語操作和 Perisher 新入口亦通過。Web Analytics 單一 beacon、請求 200／204 已驗證，未核對 Dashboard 入帳。Phase 12C 人工補驗收完成；Phase 12E 六項未逐項回報。正式回退基準仍為 Phase 10C `f49365ab-38f8-4670-b5c1-c2007706a136`，回退會恢復 Perisher 舊入口。
- 實際部署的 `dist` 檔案清單與個別 SHA-256 摘要雜湊為 `eabf71639b48d232c0db81cfece606b511ef6f6104ebac7ce6ffaabe86d18ee0`。上線初期 39 次混合執行，CPU P50／P90／P99 為 0.909／20.016／107.494 ms，0 錯誤；8 次固定頁面 TTFB 中位 87.5 ms，樣本不可用於推算長期效能。

- 2026-12-13 15:39:51（JST）：Phase 12E 程式 `ecfab7c` 僅部署 Preview `5bb02c1a-8ef4-4f9a-b511-6eafbebb6955`。建置請求及無 User-Agent 的 SSR 備援使用非空識別，讓 vinext 遵循既有 blocking metadata 設定。兩種建置均強制檢查初始 head 與私有快照；正式模式及預覽各 19／19 通過，線上 8 種預覽回應與快照一致。正式站維持 Phase 10C，待補驗收及另行發布授權。

- 2026-12-13（JST）：使用者回報 Phase 12C 補驗收完成。Phase 12D 於 15:22:27 以 `2e60a41` 部署 Worker `abd5ab11-5128-4299-a304-f3d5733a5210`，但正式預先渲染的原始 HTML 將標題、canonical 與 hreflang 放在初始 head 後的串流片段。15:23:23 已回退至 Phase 10C `f49365ab-38f8-4670-b5c1-c2007706a136`（100%），中英文首頁 200、初始 head 與單一 Web Analytics beacon 已恢復；Perisher 正式站也回到舊入口。新版僅留在既有 Preview，未推送、同步 main 或建立正式備份 Tag。

- 2026-12-13：Phase 12C 預覽修正將澳洲價目表連至 Perisher 官方私人課資訊頁，說明價格於開賣後公布；維持原訂課流程、日本價目表與 Phase 12B 預先渲染架構，未正式發布。

- 2026-12-13 10:34:08（JST）：Phase 12B 僅部署 Preview。分支 `codex/prerender-performance`，程式 `a2ab941`，版本 `05705120-06ba-42f1-91d3-529059a094fa`。原生 vinext 1.4.8 判定兩頁為動態；改於建置時用原 Worker 產生 8 份私有雙語地區頁面，保留 SSR 備援、安全檢查及原靜態資源。Preview 可退回 `1126cbd4-c868-4b92-94ba-ccc814b900ac`，正式版仍是 Phase 10C。未啟用自訂分析，實體驗收待回報。
- 同日 Preview 桌面 Chrome 各 8 次導覽，Cloudflare 執行統計（JST 10:26–10:28 與 10:34:15–10:34:32）CPU P50 10.816 → 0.510 ms，P90／P99 86.916 → 0.897 ms，均無錯誤。瀏覽器請求至首位元組中位數 65 → 53 ms，load 結束中位數 190.5 → 209 ms。樣本小，不能推論正式站長期體感；HTML 仍消耗 Worker 請求。回退與測試方式見 README。

- 2026-12-13 01:05:07（JST）：Phase 10C 雙語 SSR 正式發布。中文 `/`、英文 `/en/` 共用頁面元件，`/en` 以 308 轉址並保留查詢參數；澳洲價格及訂課選擇使用網址保存，停止寫入語言偏好。正式版含雙向 hreflang、各自 canonical、雙語 Sitemap、共用 Organization 實體；不啟用預先渲染、HTML 快取或自訂事件。部署來源 `d6c1e54c8645c5ad2d7e8613138f5bd6a0856e6b`，Worker Version `f49365ab-38f8-4670-b5c1-c2007706a136`，正式備份 Tag `backup-cloudflare-multilingual-10c-2026-12-13`。候選測試 16／16、發布前重點回歸 6／6，實體裝置人工驗收未回報。Google 即時測試兩頁可索引，只提出一次英文索引要求；Phase 10B 正式版本保留回退。

- 2026-12-13 00:34:44（JST）：Phase 10B 正式發布。來源為 `codex/seo-pricing-discoverability` 的 `4e71d5dd2dacce2771c1b3dfbf69686035a5d4d3`，Worker Version `f44b5042-e884-4f74-b88c-514303048bae`，備份 Tag `backup-cloudflare-seo-10b-2026-12-13` 指向實際部署提交。候選版自動化 15／15、人工驗收 8／8，發布前重點測試 3／3。正式首頁更新搜尋標題、描述、雙語價目表與 Organization JSON-LD；社群分享、價格、訂課、單一網址及 Web Analytics 維持。Search Console 即時測試抓到新標題，已提出一次重新檢索要求。Phase 8C Worker `7f3b145d-c62c-4a3b-9847-516809e9e788` 保留為安全回退基準。

- 2026-12-13：使用者確認 Phase 5 11／11、Phase 8B 14／14、Phase 8C 10／10 通過，並解除 Vercel Git 連接、啟用 All Deployments 保護。Vercel 舊站只保留非公開歷史部署；Cloudflare 是唯一正式官網平台。未獲發布授權的 Phase 7 Analytics 保留獨立開發分支。GitHub `main` 的目標是已驗收正式程式與發布文件，不觸發自動部署。Search Console 已確認首頁收錄，Sitemap 成功讀取；暫不修改 SEO 架構。

- 2026-12-12 19:47:35（JST）：Phase 8C 已正式部署至 `annlonny-website`，Version `7f3b145d-c62c-4a3b-9847-516809e9e788` 承接 100% 流量。來源為 `codex/security-8b-rc` 的 `b7f72e6c89fa930a5d2319c661043fb69f51686a`，本機備份 Tag：`backup-cloudflare-security-8c-2026-12-12`。候選版 15／15、自動化發布前重點測試 3／3、使用者驗收 14／14。正式版含雙語隱私聲明與安全修補，不含 Phase 7 自訂事件；既有 Web Analytics beacon 保留。舊版 `1eeacd42-df2c-46bf-ae5e-531d6b3461ae` 僅供緊急短期回退，含已知安全風險。GitHub main、Preview 與 Vercel 未變更。

- 2026-12-12：Phase 8B 使用 React／RSC 19.3.1、vinext 1.4.8、Next 16.5.1、Vite 8.4.2 及 plugin-rsc 0.5.41。正式候選分支 `codex/security-8b-rc` 不含自訂事件；完整開發分支 `codex/privacy-first-marketing-analytics` 保留 Preview 事件。兩者均未正式部署。切換分支後使用獨立 node_modules、凍結 lockfile 重裝及重建，不使用舊版建置產物。

- SEO 與分析（2026 年 12 月 12 日）：Search Console 網域資源已以根網域 TXT 驗證；Sitemap 已提交，首頁通過即時檢查並已要求索引，但尚未收錄。Cloudflare Web Analytics 原已啟用，自動注入單一 beacon；未增加追蹤工具或重部署。
- 暫以 `codex/cloudflare-production`（`4e3418f`）為開發基準；Vercel Git 隔離與 `main` 同步暫緩，禁止推送 `main`。Web Analytics Free 不提供自動注入的篩選規則；未來啟用其他子網域前，須另外驗證主機隔離。
- Phase 5 開發分支已修正中英文隱私聲明，說明正式官網的 Cloudflare Web Analytics 用途與範圍；正式站仍保留舊版聲明，待驗收及正式部署授權。此次不變更 Analytics 設定。

- 正式 Cloudflare 程式版本已用 `backup-cloudflare-production-2026-12-12` 備份；Tag 指向實際部署的 `387936c`。正式部署採人工作業，必須經使用者授權。

- Cloudflare 遷移第二階段（2026 年 12 月 12 日）：正式官網為 https://annlonny.com/，使用獨立 `annlonny-website` Worker。正式產物提交 `387936c`，Cloudflare Version `1eeacd42-df2c-46bf-ae5e-531d6b3461ae`；GitHub main 與原 Vercel 站保留。WWW 與官網根網域的 HTTP 透過精確的 Cloudflare 規則 301 到 HTTPS 主網址。

- Cloudflare 遷移第一階段（2026 年 12 月 12 日）：以 Vercel 正式提交 `a093074` 為基準，保留既有 vinext 與原生 Next.js 建置；Cloudflare 預覽使用獨立 Worker、靜態資源優先及防索引，未切換正式網域。

- 最後核對日期：2026 年 12 月 12 日。
- 聯絡方式改善（已驗收）：手機版 LINE 使用已確認的加入好友連結；WeChat 可複製已公開的教練 ID，保留 QR Code 和手動複製備援。本次發布以 V2（`3eba496`）為基準，沿用 GitHub main 到 Vercel 的自動部署流程。
- V2（已驗收）：依校方會議更新日本北海道合作雪校與雙語 FAQ。帳單發送者及資料分享對象不從合作關係推定。本版以 `4e4098a` 為基準。
- Phase 1 已依使用者人工驗收發布：`67ba19260a2dc804bc81356a159aeee7d888a677` 由 `codex/content-conversion-phase1` 快轉推送 GitHub main，Vercel Production 為 READY，原正式網址已對應此 Commit；中英文主要文字、FAQ 及語言切換已核對，瀏覽器無錯誤。備份 Tag 與原始工作目錄保留，後續文件提交不改網站程式。
- 本次雙語修改僅 Hero 介紹、Why 四項價值、價格價值及 FAQ 前兩題；強調找出原因、針對性練習與即時回饋，影片分析視需要使用，不保證立即改善；六種課程、About、人物介紹、價格政策、評價、訂課與聯絡資料經結構比較確認完整保留。
- 驗證：TypeScript、相關 ESLint、vinext 建置、Next.js webpack 建置與 10 項測試通過；Turbopack 不接受跨目錄依賴連結，故使用命令列 webpack 選項，不改建置設定。Worktree 以 node_modules 目錄連結重用既有依賴，未安裝或更新套件。
- 本機預覽 `http://127.0.0.1:3001/` 已檢查中英文手機 Hero、桌面 Why、語言切換、澳洲流程切換及 FAQ 展開，瀏覽器無錯誤；已由使用者完成文案、視覺及 HANAZONO 人工驗收，未實際對外詢問或預約。
- APSI Snowboard Level 3 的教學、示範及滑行分析範圍對照 https://www.apsi.net.au/courses-events/levelthree ，不再使用培訓教練或一堂抵多堂的宣傳。
- 本次正式發布：`6fea3c1` 已將日本價格區「詢問可預約日期」、詢問不代表訂課提醒及雙語簡短範本發布至原 Vercel 網址；平台回報 success，正式中英文文字、複製提示與 WhatsApp 連結參數已核對一致，網址、價格及版面不變。
- 雙語複製範本與 WhatsApp 共用簡短的日期、地點、人數／項目及程度欄位，不預設客人已看過價格，保留所有聯絡方式；僅預填，仍由客人自行送出。
- 本次驗證：lint、typecheck、Next.js／vinext 建置及 10 項測試通過；本機確認價格入口、中英文剪貼簿與 WhatsApp 連結參數一致，手機／平板無水平溢位，瀏覽器無錯誤；未開啟 WhatsApp 外部應用或實際傳送訊息。
- 本次正式發布：`f2569b7` 已將首頁資格與經驗摘要、價格旁教學差異說明及中英文複製詢問範本發布至原 Vercel 網址，平台回報 success；正式中英文內容與剪貼簿功能已驗證，瀏覽器無錯誤。
- 首頁新增 APSI 單板三級／雙板二級、5 季以上官方雪校經驗及中英文教學摘要；聯絡區新增中英文複製詢問範本按鈕，不新增表單、不自動傳送，僅複製失敗時顯示手動複製文字框，已正式發布。
- 首頁及詢問範本驗證：lint、typecheck、兩種建置與 9 項測試通過，已實際核對雙語剪貼簿內容及成功提示；檢查手機／平板／桌面無水平溢位，未模擬瀏覽器拒絕剪貼簿權限的情況。
- 日本價目表旁新增中英文「不只指出問題，更能找出原因」說明，呈現 APSI 單板三級備考訓練、健身教練背景與官方雪校經驗；桌面並排、手機上下排列，價格與訂課流程不變，已正式發布。
- 本次價格區驗證：lint、typecheck、Next.js／vinext 建置及 8 項測試通過；瀏覽器確認中英文、手機／平板／桌面排列及地區切換，無水平溢位或瀏覽器錯誤。
- 本次正式發布：經使用者同意，以 `b66fa3d` 統一日本中英文訂課五步驟與確認提醒，明確為 Accent 寄送 Invoice、核實全額入帳後私訊確認才完成訂課；Vercel 回報 success，已在原正式網址核對中英文內容。澳洲流程、價格、地點、版面及條款未修改。
- 外部 Google Form 的中英文開頭與送出後提示已儲存並重新讀取確認，學生預覽已顯示新說明；保留原本分組填表與回覆副本提醒，未改題目、半日課／Hanazono 選項、條款或管理表，未送出測試回覆。
- 本次驗證：型別檢查、修改檔案 ESLint、Next.js／vinext 正式建置與 7 項回歸測試通過；本機與正式瀏覽器已確認中英文訂課內容，正式頁面無瀏覽器錯誤；未檢查本次文字在手機／平板尺寸的排版，未完成 Vercel 伺服器端執行紀錄查詢。
- 本次發布：中英文 FAQ 改為價格價值第一、Hanazono 第二且第一題預設展開，中文雪場名稱及 APSI 雙板二級資格說明已以 `f2c4208` 發布，Vercel 回報 success；本機中英文驗證已完成，正式畫面尚未完成瀏覽器驗證。
- 中文 FAQ 與價目表的起點標示為 Hirafu（比羅夫）及 Annupuri（安努普利），英文介面維持英文名稱。
- 本次發布：北海道 ACCENT 地區標示、Hanazono 與澳洲人數 FAQ、共同 Instagram 區塊已以 `5f08139` 發布，Vercel 回報 success；正式網站的瀏覽器檢查受自動審核限制，尚未完成，不能視為已驗證線上畫面。
- 核對範圍：目前儲存庫內的程式碼、設定、文件、測試與 `public/` 圖片資產。
- 核對時的正式程式版本：`6fea3c1`（`Simplify lesson enquiries and share bilingual message template`）；以遠端 `8319112` 為基底透過 GitHub 連線發布，保留既有內容，後續文件提交不變更網站程式。本機 HEAD 仍為 `61e8efa`，工作目錄保留已發布修改，下次 Git 操作前須先核對遠端，避免覆蓋新提交。
- 本摘要只記錄儲存庫中已存在或既有文件已明確列出的內容，不代表尚未寫入儲存庫的口頭決定。

## 1. Project overview

Ann&Lonny 是一個繁體中文／英文雙語的單頁式個人品牌網站，用來：

- 介紹 Ann 與 Lonny 的背景、教學方式、證照與服務地點。
- 說明雙板、單板、兒童、成人、家庭，以及雪山探索與滑行紀錄課程。
- 分別說明日本北海道與澳洲新州 Perisher 的訂課流程。
- 讓客人透過 WhatsApp、LINE、WeChat 或 Instagram 聯絡 Ann 或 Lonny。

網站本身不是線上訂課平台。目前沒有網站表單、會員系統、登入、資料庫、線上付款、即時預約或 Booking Calendar。詢問、正式表單、付款與課表確認都在網站外完成。

## 2. Tech stack

- Next.js `16.2.6` App Router。
- React／React DOM `19.2.6`。
- TypeScript `5.9.3`，開啟 strict mode。
- Vite `8.0.13` 與 vinext `0.0.50`。
- Cloudflare Vite Plugin、Wrangler 與 Cloudflare Worker 入口。
- OpenAI Sites 專案設定：`.openai/hosting.json`。
- pnpm `11.9.0`；Node.js 要求 `22.13.0` 以上。
- 頁面樣式實際集中在 `app/globals.css` 的手寫 CSS；專案同時保留 Tailwind／PostCSS 套件設定。
- ESLint `9` 與 Next.js Core Web Vitals／TypeScript 規則。
- Node 內建測試執行器，用於正式輸出 HTML、SEO 與資產檢查。
- Drizzle ORM 與 D1 基礎檔案仍保留，但目前 schema 為空、OpenAI Sites 設定的 D1／R2 均為 `null`，網站沒有使用資料庫。

### 建置路徑

- `pnpm run dev`：vinext 本機開發環境。
- `pnpm run build`：OpenAI Sites／Vite／vinext／Cloudflare 建置，輸出至 `dist/`。
- `pnpm run build:vercel`：先執行 TypeScript 檢查，再使用 Next.js 建置，輸出至 `.next/`。
- `pnpm run test`：先執行 vinext production build，再執行 `tests/rendered-html.test.mjs`。
- `pnpm run lint`：ESLint。
- `pnpm run typecheck`：`tsc --noEmit`。

### 部署狀態

- Cloudflare Workers 的 <https://annlonny.com/> 是正式品牌官網；<https://ann-lonny-website.vercel.app/> 是原 Vercel 備援，保留既有網址。測試、正式與 Snow Journey 的 Worker 分開管理。
- 2026 年 8 月 16 日已將提交 `61e8efa` 成功發布至同一個 Vercel 正式網址，包含 Ann 的親子滑雪簡介更新。
- OpenAI Sites 專案只保留作內部用途，已恢復為僅限擁有者存取，不作為對外網站。
- 2026 年 9 月 19 日已將價格表、澳洲訂課流程、兒童年齡說明、區塊排序與 About 合照發布至原 Vercel 網址；提交 `70cf0a1` 的 Vercel 狀態為 success，且已在正式網站驗證內容與中英文切換。

## 3. Brand identity

- 品牌名稱：Ann&Lonny。
- 品牌形式：由兩位教練本人經營的個人教學品牌，不是大型旅行社或網站型訂課平台。
- 服務地點：南半球雪季在澳洲新州 Perisher；日本北海道於二世谷與 EPIC 合作授課，於喜樂樂及留壽都與 ACCENT 合作授課。
- 語言：中文與英文。
- 共同背景：兩位都是屏東科技大學休閒運動系校友，畢業後曾在台灣一起擔任健身教練，也共同喜歡衝浪。
- 現有品牌主張：依學生的程度、目標、信心、學習狀態、地形、雪況與雪道人流隨時調整課程；重視清楚說明、科學理解、耐心鼓勵、安全與樂趣。
- 兩位教練目前都列有相同證照：APSI 單板三級、CASI 單板二級、APSI 雙板二級、Avalanche Skills Training 2（AST 2）。
- 現有經驗敘述：兩位都有 5 季以上官方雪校經驗，每季約 300–400 小時；教學文案說明這項經驗有助於更快找出動作問題的原因，並清楚說明調整方法。

## 4. Target users

目前網站內容明確涵蓋：

- 想以中文或英文上課的學生。
- 兒童與家庭。
- 成人與小團體：日本每位教練最多 4 人，澳洲私人課每位教練最多 5 人；成人課程卡片仍建議 4 人以內。
- 第一次接觸雙板或單板的初學者。
- 想改善動作、進行影片分析或提升滑行效率的學生。
- 想探索更多雪道、全山地形，或拍攝滑行照片與影片的學生。
- 從兒童競速學員，到年長成人初次學習單板等不同年齡與程度的學生。

## 5. Current completed features

### 內容與版面

- 單頁式 Landing Page，依序為 Header、Hero、About、Lessons、Instructors、Why Learn With Us、Testimonials、Booking Process、Pricing、FAQ、Contact、Instagram 與 Footer；既有導覽項目同步排序。
- 閱讀順序先呈現背景、教學專業與學生回饋，再呈現訂課流程與價格，讓客人先理解教學價值；保留課程區的價格捷徑供已有需求的客人直達。
- 6 種課程卡片：雙板、單板、兒童、成人、家庭、雪山探索與滑行紀錄。
- 訂課流程後設有中英文課程價格區，導覽列與課程區皆可直達；日本為預設第一選項，澳洲為第二選項，且不影響訂課流程的地區選擇。
- 日本選項保留全日價目表與詢問空檔入口；澳洲選項不列固定金額，簡要提醒先至 Perisher 官網查價，再聯絡確認上課時間與指定教練姓名後訂課；完整流程放在訂課流程區。
- 日本課程從 Hirafu／Annupuri 開始為每組 110,000 日圓，留壽都 Rusutsu 開始為每組 130,000 日圓；皆含稅、旺季同價，每位教練帶一組最多 4 人，6 歲以下建議一對一而非強制限制。
- FAQ 明確說明雙板從 4 歲、單板從 7 歲開始；6 歲以下建議 1 對 1 教學，中英文及價目表提醒保持一致。
- 日本全日課包含 5 小時教學＋1 小時用餐，目前無半日課；雪票、雪具租借、餐飲與交通另計，FAQ 的人數與價格說明已同步更新。
- 2 張教練卡片，包含照片、主教項目、語言、證照與簡介。
- Ann 的中英文簡介說明滑雪雖屬極限運動，但掌握合適的安全範圍與速度後，也能成為全家共同體驗的活動，並強調以安全、簡單的方式帶領家庭享受滑雪。
- 「我們是誰」中英文文案說明兩位都持有 APSI 單板三級與雙板二級資格，並能清楚解釋動作、技術與背後理論。
- 日本／澳洲訂課流程切換器，各自顯示 5 個步驟與確認提醒。
- 日本訂課流程為查看價格、聯絡確認日期／程度／人數／地點、填表核對、收到 Invoice 並付款、核實全額入帳後收到私訊確認。
- 8 個 FAQ，使用原生 `<details>`／`<summary>` 收合元件；第 1 題預設展開，解釋價格反映技術訓練、動作分析、個人化練習與教學經驗，不以證照作為唯一價格理由；涵蓋初學與進階需求，其餘題目預設收合。
- Ann 與 Lonny 分開顯示 4 種聯絡方式，共 8 個聯絡入口。
- Contact 下方新增共同經營的 Instagram `@alcouplelife` 區塊，介紹澳洲 Perisher 教學日常及未來日本雪季生活；使用一般外部連結、不嵌入動態，保留個人聯絡入口。
- FAQ 第 2 題區分兩種安排：在其他允許地點先開始課程，再依條件滑行或搭接駁車進入 HANAZONO；或事先確認交通接載，帶住客到其他允許的雪場上課。不能在 HANAZONO 雪場內與學生集合或開始課程。第 3 題說明 Niseko Village 只能在停車場集合或接載，之後前往其他允許的雪場開始課程。移除指定教練題，訂課成立說明移至第 8 題，其他題目內容不變。
- 頁尾包含中英文正式隱私權聲明，最後更新日期為 2026 年 7 月 31 日。
- 學生評價區已啟用並顯示 4 筆取得公開同意的真實評價；評價保留原始語言，課程與地點標示會隨網站語言切換。
- 評價卡片在手機版使用單欄，`680px` 以上使用雙欄網格；未來可直接在資料陣列追加更多評價。

### 語言與互動

- 預設語言為繁體中文。
- Header 中的繁中／EN 切換按鈕在手機與桌面版都獨立顯示。
- 語言偏好儲存在瀏覽器 `localStorage` 的 `site-locale`。
- 切換語言時會同步更新 `<html lang>` 為 `zh-Hant` 或 `en`。
- 手機版選單可用 Escape 鍵關閉，開啟時會鎖定背景捲動。
- WhatsApp 連結與複製詢問範本共用目前語言的簡短訊息，包含日期、國家／雪場、人數／雙板或單板及目前程度；使用者自行填寫並送出，不自動傳送。
- LINE 在手機與觸控版面直接連到各自的官方加入好友頁；WeChat 可複製既有 ID，並提供結果提示、手動複製及 QR Code。寬版且可使用精準游標的裝置保留原本的 LINE 與 WeChat 掃碼入口。Instagram 連到公開帳號。

### 響應式、可用性與視覺

- Mobile-first CSS；主要斷點為 `680px`、`960px` 與 `1240px`。
- Header 為固定式深色導覽列；手機版使用漢堡選單，桌面版顯示完整導覽。
- 手機與桌面 Hero 使用不同 WebP 圖片與裁切位置。
- 課程圖片、教練圖片與 About 圖片都有固定比例、`object-fit: cover` 與個別裁切設定。
- 非 Hero 圖片使用 `loading="lazy"`。
- 具備 skip link、`:focus-visible`、ARIA 標籤、按鈕狀態、語意化區塊與鍵盤操作支援。
- 支援 `prefers-reduced-motion`，並只使用短暫的 hover／狀態 transition；沒有動畫套件、carousel、slider 或自動播放媒體。

### SEO、社群分享與測試

- 預設 HTML 語言為 `zh-Hant`。
- Next.js metadata 包含 title、description、keywords、canonical、robots、Open Graph 與 Twitter Card。
- Open Graph locale 為 `zh_TW`，alternate locale 為 `en_AU`。
- `public/og.png` 為有效的 `1200 × 630` PNG。
- `public/favicon.svg` 已由 metadata 引用。
- 自動測試會檢查 HTML 狀態、主要區塊、中文 metadata、OG／Twitter metadata、favicon、聯絡連結、隱私權聲明，以及程式碼引用的本機資產是否存在。

## 6. Current project structure

```text
.
├─ .openai/
│  └─ hosting.json              # OpenAI Sites 專案設定；D1、R2 目前未啟用
├─ app/
│  ├─ chatgpt-auth.ts           # Sites header-based auth helper；目前頁面未使用
│  ├─ content.ts                # 品牌、雙語內容、課程、教練、FAQ、聯絡與隱私聲明
│  ├─ globals.css               # 全站設計 token、版面與 responsive CSS
│  ├─ layout.tsx                # SEO、Open Graph、Twitter Card、favicon
│  └─ page.tsx                  # 單頁版面、語言切換、選單與訂課地區互動
├─ build/
│  └─ sites-vite-plugin.ts      # 把 Sites 設定與 migrations 包進 dist
├─ db/
│  ├─ index.ts                  # D1／Drizzle connector；目前未使用
│  └─ schema.ts                 # 空 schema
├─ drizzle/
│  └─ meta/_journal.json        # 空 migration journal
├─ examples/d1/                 # 未接入正式網站的 D1 notes 範例
├─ public/
│  ├─ assets/images/            # Hero、About、課程、教練與聯絡 QR 圖片
│  ├─ favicon.svg
│  ├─ og.png
│  └─ file.svg／globe.svg／window.svg
├─ tests/
│  └─ rendered-html.test.mjs    # Production HTML／SEO／資產檢查
├─ worker/
│  └─ index.ts                  # vinext Cloudflare Worker 與圖片處理入口
├─ .gitignore
├─ CHANGELOG.md                 # 依完成日期記錄功能、修正、內容、設計、重構與文件變更
├─ README.md                    # 維護、GitHub、Vercel、自訂網域與未來擴充說明
├─ WORKFLOW.md                  # 開發、驗證、文件維護與 Git 協作規則
├─ PROJECT_SUMMARY.md           # 專案目前狀態、架構、流程、待辦與已知問題
├─ project-tree.md              # 舊版結構說明；目前圖片清單已不完整
├─ eslint.config.mjs
├─ next.config.ts
├─ package.json
├─ pnpm-lock.yaml
├─ pnpm-workspace.yaml
├─ postcss.config.mjs
├─ drizzle.config.ts
├─ tsconfig.json
└─ vite.config.ts
```

### 正式頁面目前引用的圖片

- Hero：`ann-lonny-hero-mobile.webp`、`ann-lonny-hero.webp`。
- About：`ann-lonny-about-2026.jpg`，使用 Lonny 提供的 APSI 背心雙人合照，以靠下的顯示位置與輕微放大減少天空留白；原始照片與舊圖均保留。
- 課程：`course-ski.webp`、`course-snowboard.webp`、`course-kids.webp`、`course-adults.webp`、`course-family.webp`、`snowboard-adventure.webp`。
- 教練：`lonny-profile-2026.webp`、`ann-profile-2026.webp`。
- 聯絡：Lonny／Ann 的 LINE 與 WeChat QR Code。
- SEO：`og.png`、`favicon.svg`。

## 7. Booking workflow

### 日本｜北海道

以下流程已以 `b66fa3d` 發布至正式網站，與表單開頭及送出提示一致：

1. 客人先查看課程價格與包含項目。
2. 與 Ann／Lonny 確認日期、學生程度、人數與上課地點。
3. 填寫已討論的課程安排與學生資料，由 Ann／Lonny 核對。
4. 客人收到 Invoice 後，在帳單指定期限內付款；付款前教練與時段尚未正式保留。
5. Ann／Lonny 核實全額入帳後，透過私訊確認訂課成功。

網站提醒：填寫表單或收到 Invoice，不代表時段已正式保留；核實全額入帳並私訊確認後才完成訂課。外部 Google Form 的開頭及送出後提示已採用相同中英文流程。

### 澳洲｜新州 Perisher

1. 客人先到 Perisher 官網查看當時價格。
2. 客人與 Ann／Lonny 確認上課日期及時間，並取得指定教練姓名。
3. 客人在 Perisher 官網訂課，並在指定教練欄位填入 Ann／Lonny 提供的姓名。
4. 完成官網付款後，把收據截圖傳給 Ann／Lonny。
5. Ann／Lonny 向主管確認課程已排入官方工作課表，再私訊通知客人訂課成功。

網站提醒：訂課前先確認時間並取得教練姓名；付款後回傳收據，等待 Ann／Lonny 私訊確認訂課成功。

## 8. Design principles

以下是目前程式碼實際呈現的設計規則：

- 以深海軍藍、雪白、冰藍與低彩度灰藍為主色。
- 最大內容寬度為 `1200px`，桌面版避免文字與卡片無限制拉寬。
- 使用系統無襯線字體堆疊，包含 `Noto Sans TC` 與 `PingFang TC` fallback，沒有外部字型下載。
- 以大尺寸攝影、留白、清楚標題階層與低密度版面建立戶外品牌感。
- 卡片使用一致的 `16px`／`24px` 圓角、細邊框與克制陰影。
- Hero 使用深色半透明漸層提高文字對比；其餘區塊以純色背景建立節奏。
- CTA 分為實心主要按鈕與描邊次要按鈕。
- Hover 只使用輕微位移、陰影、底線或圖片縮放；尊重 reduced-motion 設定。
- 手機版不是單純縮小桌面版：導覽、按鈕、卡片、聯絡方式與訂課切換器都有專用排列。

## 9. Pending tasks

以下項目已由目前儲存庫內容明確指出尚待處理或確認：

- 只應公開已取得同意的學生照片與影片。
- 兩座雪場的具體集合地點、交通方式與課程安排須事先確認；未指定 Niseko Village 停車場名稱。
- 日本課程價格與費用範圍已於 2026 年 9 月 18 日由 Lonny 確認；澳洲價格依 Perisher 官網，付款、取消、天氣與保險政策仍需隨營運情況核對。
- 隱私權聲明應隨聯絡平台、表單、付款或第三方服務變更而同步更新；README 建議依實際營運地區交由專業人士再次審閱。

## 10. Known issues

- `project-tree.md` 的圖片清單已落後於目前儲存庫：它沒有列出現行的 `course-*`、`*-profile-2026.webp` 與 contact QR Code 等檔案，且仍把數個舊 placeholder 圖片描述為主要資產。
- `package.json` 的 package name 仍是 `site-creator-vinext-starter`，`worker/index.ts` 的檔頭也仍保留 starter template 名稱；這不影響功能，但不是品牌化命名。
- 儲存庫仍保留多個未被正式頁面引用的舊／starter 資產：`ann-profile.webp`、`lonny-profile.webp`、`hero-ski-placeholder.webp`、`snow-lesson-placeholder.webp`、`snowboard-placeholder.webp`、`snowboard-profile-one.webp`、`snowboard-profile-two.webp`、Ann 的 Instagram／WhatsApp QR、Lonny 的 WhatsApp QR，以及 `file.svg`、`globe.svg`、`window.svg`。
- `public/favicon.svg` 目前是藍色幾何圖示，而 Header／Footer 使用的是圓框菱形文字標記；儲存庫內沒有獨立的 Ann&Lonny Logo 檔案。
- 網站預設顯示中文，但 `og.png` 圖面文字目前只有英文；metadata 本身仍以中文為預設。
- D1、Drizzle、ChatGPT auth 與 D1 notes example 都保留在專案內，但目前正式頁面沒有使用它們。這些檔案屬於保留的 Sites／Cloudflare 基礎架構或範例，不應在未確認用途前直接刪除。

## 11. Future roadmap

目前 README 已明確記錄以下未來方向，但尚未實作：

- 增加照片教學內容：在 `app/content.ts` 新增資料，再於 `app/page.tsx` 顯示卡片。
- 增加 YouTube 內容：加入標題、短說明與影片網址，並採點擊後才載入的方式，避免拖慢首頁。
- 當教學內容累積約 `6–10` 篇後，再考慮建立獨立 Resources 頁面。
- 透過 Vercel 專案設定連接自訂網域；目前儲存庫只包含操作說明，沒有版本控制中的自訂網域設定。

## 12. Maintenance rules for future chats

未來修改完成後，至少檢查並更新以下相關區塊：

- 內容、課程、教練、FAQ、聯絡或政策改動：更新第 3、5、7、9 節。
- 新增、刪除或重新命名檔案：更新第 6、10 節。
- 設計系統或 responsive 行為改動：更新第 8 節。
- 新功能完成：從第 9 或 11 節移到第 5 節。
- 部署、框架或建置設定改動：更新第 2 節與「核對基準」。
- 每次更新本文件時，重新填寫核對日期與對應 commit；尚未提交的內容應明確標示為 working tree changes。
- 每項完成的程式或文件任務都應在 `CHANGELOG.md` 新增當日紀錄，包含已完成的功能、修正、內容、設計、重構與文件變更。
- `CHANGELOG.md` 只記錄實際完成且保留在專案中的結果，不記錄未實作構想、失敗實驗或未影響程式碼的暫時測試。
