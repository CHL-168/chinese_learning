# P0-2 Edge Functions 同步與盤點

- 盤點日期：2026-12-20
- 依據：唯讀快照 `/tmp/p0_live_snapshot/live_edge_functions_meta.json`（14 支 ACTIVE 函式）與 `/tmp/p0_live_snapshot/edge_functions/*.json`（各函式部署原始碼）。快照不在 repo 內。
- 本輪只把原始碼同步進 repo。**沒有部署、沒有下架任何函式，也沒有連線 Supabase。**
- 本文件、同步後的原始碼與 SQL 都不含金鑰、JWT 或密碼。函式只用 `Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')` 這類環境變數名稱讀取伺服器設定，不寫入值。

## 1. 單一真相來源規範

1. 以 `huayu-tongtongtong/supabase/functions/<slug>/` 為 Edge Function 原始碼的**單一真相來源**。部署、審查、測試都以這個目錄為準。
2. 根目錄 `supabase/functions/` 還留有 `huayu-materials`、`huayu-tbcl` 的副本，本輪**保留不刪不搬**，避免既有參照失效。過渡期規則如下：
   - 這兩支函式的根目錄副本必須和單一真相來源逐字一致。本輪已把根目錄 `huayu-tbcl/index.ts` 同步到 v7；`huayu-materials/index.ts` 原本就和 v3 相同。
   - 要修改時，先改 `huayu-tongtongtong/supabase/functions/`，在同一個 PR 把根目錄副本覆寫成同內容。不要只改根目錄。
   - `tests/p0-demo-functions-secdef.test.mjs` 會檢查兩處 `huayu-tbcl`、`huayu-materials` 是否逐字一致，不一致時 CI 失敗。
   - 確認沒有部署流程再引用根目錄後，再另開 PR 移除根目錄副本（本輪不做）。
3. 從線上同步時，只落檔快照 `files[].content` 的原始碼內容，逐位元保留，包括檔尾有沒有換行。快照 JSON 本身不放進 repo。
4. 快照 metadata 的 `source_sha256`／`ezbr_sha256` 是平台對部署包計算的雜湊，**不等於** `index.ts` 內容的 SHA-256，因此不能用來直接比對單檔。下表的「內容 SHA-256」是本輪對 `files[].content` 自行計算的前 12 碼。

## 2. 14 支線上函式盤點

| slug | 線上版本 | verify_jwt | 最後更新（UTC+8） | repo 對應檔 | 內容 SHA-256（前 12 碼） | 與快照比對 | 本輪處理 |
|---|---|---|---|---|---|---|---|
| ai | v11 | true | 2026-12-12 16:19 | — | `d629d89f8a9d` | 不收錄 | 舊版萬用 CORS，見 §4 |
| huayu-assessment-tts | v3 | true | 2026-12-19 22:12 | `huayu-tongtongtong/supabase/functions/huayu-assessment-tts/index.ts`<br>`huayu-tongtongtong/supabase/functions/huayu-assessment-tts/core.mjs` | `98aeee4a3a33`<br>`07ca4c0bd87d` | ✅ 逐字一致 | `index.ts` 更新為 v3；`core.mjs` 原本已一致（見 §3） |
| huayu-azure-tts | v4 | true | 2026-12-16 13:27 | `huayu-tongtongtong/supabase/functions/huayu-azure-tts/index.ts` | `3e94e54f9fef` | ✅ 逐字一致 | 既有，已一致 |
| huayu-exam-batch | v11 | true | 2026-12-20 08:55 | `huayu-tongtongtong/supabase/functions/huayu-exam-batch/index.ts` | `8316f9f26c67` | ✅ 逐字一致 | 更新為 v11（見 §5） |
| huayu-fixed-accounts | v1 | false | 2026-12-17 16:02 | `huayu-tongtongtong/supabase/functions/huayu-fixed-accounts/index.ts` | `96bb04b6522c` | ✅ 逐字一致 | 既有，已一致 |
| huayu-launch | v6 | true | 2026-12-20 08:54 | `huayu-tongtongtong/supabase/functions/huayu-launch/index.ts` | `842c99a0775d` | ✅ 逐字一致 | 新增 v6（檔尾無換行，照快照保留） |
| huayu-materials | v3 | true | 2026-12-13 18:34 | `huayu-tongtongtong/supabase/functions/huayu-materials/index.ts`（根目錄副本 `supabase/functions/huayu-materials/index.ts` 相同） | `e68e8eb78c1b` | ✅ 逐字一致 | 新增 v3；根目錄副本保留 |
| huayu-seat-access | v6 | false | 2026-12-16 13:27 | `huayu-tongtongtong/supabase/functions/huayu-seat-access/index.ts` | `daaac9b99fa7` | ✅ 逐字一致 | 既有，已一致 |
| huayu-slide-media | v5 | true | 2026-12-18 21:12 | `huayu-tongtongtong/supabase/functions/huayu-slide-media/index.ts` | `e996a4d20cf4` | ✅ 逐字一致 | 既有，已一致 |
| huayu-tbcl | v7 | true | 2026-12-14 20:32 | `huayu-tongtongtong/supabase/functions/huayu-tbcl/index.ts`（根目錄 `supabase/functions/huayu-tbcl/index.ts` 同步為 v7） | `9f1481ad68c0` | ✅ 逐字一致 | 新增 v7；根目錄舊版同步為 v7（檔尾無換行，照快照保留） |
| huayu-teaching-draft | v6 | true | 2026-12-16 13:28 | `huayu-tongtongtong/supabase/functions/huayu-teaching-draft/index.ts` | `4cac83ae68c7` | ✅ 逐字一致 | 既有，已一致 |
| roster | v5 | true | 2026-12-12 10:48 | — | `582cfc58756d` | 不收錄 | 舊版萬用 CORS，見 §4 |
| student-login | v5 | **false** | 2026-12-12 10:48 | — | `090afe0d094b` | 不收錄 | 舊版萬用 CORS，見 §4 |
| tts | v4 | true | 2026-12-12 22:16 | — | `1290979d4612` | 不收錄 | 舊版萬用 CORS，見 §4 |

10 支現行函式在 repo 都有逐字一致的原始碼。4 支舊版函式刻意不收錄進單一真相來源，以免看起來像仍在維護。

## 3. `huayu-assessment-tts` 的兩個 `core.mjs`

- 快照 `huayu-assessment-tts.json` 的 `files` 有 3 個項目：`index.ts`、`core.mjs`、`core.mjs`。
- 兩個 `core.mjs` 的 `name` 相同、內容逐字相同，SHA-256 都是 `07ca4c0bd87d…`，長度都是 10,352 字元。判定是平台清單把同一模組列了兩次，**不是兩個不同模組**。
- repo 原有的 `core.mjs` 已和快照內容逐字相同，所以落檔一份，內容不變，沒有覆蓋或漏掉模組。
- `index.ts` 有實質更新：v3 不再用 `npm:ws` 直接以長期金鑰連 Realtime，改成伺服器先換取 30 秒短期 client secret，再用瀏覽器標準 `WebSocket` 連線；環境變數 `HUAYU_ASSESSMENT_OPENAI_API_KEY` 改讀 `OPENAI_API_KEY`。`tests/assessment-speech.test.mjs` 只測 `core.mjs`，同步後 5/5 通過。

## 4. 舊版萬用 CORS 函式掃描（ai、tts、roster、student-login）

### 4.1 快照實碼特徵

| slug | 版本 | verify_jwt | `Access-Control-Allow-Origin: '*'` | 使用 `SUPABASE_SERVICE_ROLE_KEY` 環境變數 | 部署進入點 |
|---|---|---|---|---|---|
| ai | v11 | true | 是 | 是 | `source/index.ts` |
| tts | v4 | true | 是 | 是 | `source/index.ts` |
| roster | v5 | true | 是 | 是 | `source/supabase/functions/roster/index.ts` |
| student-login | v5 | false | 是 | 是 | `source/supabase/functions/student-login/index.ts` |

萬用 CORS 加上 service role 權限，代表任何網站都能從瀏覽器呼叫這些函式，而函式在伺服器端有繞過 RLS 的權限。`student-login` 又是 `verify_jwt=false`，風險最高。

### 4.2 實碼引用掃描（零引用）

在 repo 根目錄 `/tmp/chinese_learning-p0` 執行：

```sh
# (a) launch.html 呼叫的所有 Edge Function 路徑
grep -oE "/functions/v1/[a-z0-9-]+" huayu-tongtongtong/launch.html | sort | uniq -c
# (b) 全 repo 前端/測試/函式碼是否引用 4 支舊版函式
grep -rnE "functions/v1/(ai|tts|roster|student-login)([^a-z0-9-]|$)" \
  --include='*.html' --include='*.js' --include='*.mjs' --include='*.cjs' --include='*.ts' .
# (c) 是否有以字串串接動態組出函式路徑
grep -rnoE "functions/v1/'\s*\+|functions/v1/\"\s*\+|functions/v1/\\$\{" --include='*.html' --include='*.js' .
```

結果：

- (a) `launch.html` 只呼叫 10 支現行函式：`huayu-assessment-tts`（1）、`huayu-azure-tts`（3）、`huayu-exam-batch`（1）、`huayu-fixed-accounts`（1）、`huayu-launch`（2）、`huayu-materials`（1）、`huayu-seat-access`（1）、`huayu-slide-media`（3）、`huayu-teaching-draft`（8）、`huayu-tbcl`（1）。
- (b) **0 筆**。`launch.html` 對 `ai`、`tts`、`roster`、`student-login` 為零引用；全 repo 也是零引用。（`launch.html` 內的 `mode='ai'` 是教材分段模式字串，不是函式呼叫。）
- (c) **0 筆**，沒有動態組出的函式路徑。
- `tests/p0-demo-functions-secdef.test.mjs` 會在 CI 重跑 (a)(b) 的等價檢查，防止日後誤接回舊函式。

限制：這是對本 repo 的靜態掃描，無法排除 repo 外的舊頁面、書籤或第三方仍在呼叫。下架前請照 §6 查看線上呼叫紀錄。

## 5. `huayu-exam-batch` v11 與評量測試

- `ops/assessment-principles-edge-patch.json` 的 `short` 補丁對應 **huayu-launch**（`asCheck`、`asDraft`），`batch` 補丁對應 **huayu-exam-batch**（`asBatchCheck`）。`ops/assessment-recovery-dec20.json` 再修正 `short`，並加上 `asB2Dialogue`。
- 原本兩支 ops 測試只讀補丁 JSON 做 source transform，不讀 `index.ts`，因此同步 v11 本身不會讓測試失敗。不過這也代表舊測試從未驗證過線上碼。
- 核對結果：v6／v11 已逐字內含兩份補丁的 prepend 與所有 Dec 20 變更。所以本輪是在兩支 ops 測試中**新增**對同步後檔案的驗證：
  - 從 `huayu-launch/index.ts`、`huayu-exam-batch/index.ts` 截取檔首的評量輔助函式區塊，跑和舊測試**完全相同的斷言**。不放寬任何斷言，也不重複套用補丁。
  - 檢查 Dec 20 每項變更後的文字在線上檔「恰好出現一次」，以及呼叫點（`asDraft(b,upstream)`、`asBatchCheck(row,…)`）存在。
  - 原本以補丁 JSON 驗證的舊版 baseline 保留不變。
- 變異測試：把 v11 的話輪重複檢查刪掉後，`ops/assessment-recovery-dec20.test.mjs` 失敗；還原後通過。
- 結果：`npm run test:assessment` 10/10 通過。另外 `tests/gate-edge.test.mjs`（34/34）、`tests/teacher-exam-batch-edge.mjs`（1/1）在 v11 下也通過。

## 6. 下架核對清單（建宏 Merge 後手動核准；本輪不執行）

每一支都要逐項打勾，並由建宏核准後才下架。建議順序：`student-login` → `roster` → `ai` → `tts`。

### 共同前置

- [ ] 本 PR 已 Merge，§4.2 掃描在 main 上重跑，結果仍為 0 筆。
- [ ] 已確認 `teacher.html`、`study.html`、`exam.html`、`index.html`、`workspace.html`、`winter-class.html` 等所有已發佈頁面（含 GitHub Pages 舊路徑）都不呼叫這 4 支。
- [ ] 已從 Supabase Dashboard 匯出這 4 支函式的原始碼與設定，存到受控的私人位置作為回復依據（不放進公開 repo）。
- [ ] 已決定下架時段，並通知授課教師。

### 逐支核對

| 項目 | ai | tts | roster | student-login |
|---|---|---|---|---|
| Dashboard → Edge Functions → Logs 近 14 天無呼叫（或只有已知測試） | [ ] | [ ] | [ ] | [ ] |
| 確認有無替代函式（ai→`huayu-launch`／`huayu-teaching-draft`；tts→`huayu-azure-tts`／`huayu-assessment-tts`；roster／student-login→`huayu-fixed-accounts`／`huayu-seat-access`） | [ ] | [ ] | [ ] | [ ] |
| 建宏核准（簽名／日期） | [ ] | [ ] | [ ] | [ ] |
| 由建宏手動下架（Dashboard 或 CLI，本 repo 不提供下架指令） | [ ] | [ ] | [ ] | [ ] |
| 下架後 24 小時：教師登入、學生座號／邀請連結、匿名投票 `#poll=`、評量與自學流程抽測正常 | [ ] | [ ] | [ ] | [ ] |
| 下架後輪替或檢查該函式曾使用的伺服器設定是否仍被其他函式需要（不在文件記錄值） | [ ] | [ ] | [ ] | [ ] |

回復方式：用前置步驟保存的原始碼重新部署同名函式，`verify_jwt` 設定照 §2 表格。
