# 02 學生自學｜全課補齊與圖片沿用（隔離候選分支）

## 功能和操作

1. 在學生自學編輯頁頂部「全課一鍵補齊」勾選缺少的引導、缺少的音檔，或兩者。只有空白引導欄位才補入 AI 產生內容，不更換教師既有文字；重複但非空白的引導仍可在本題調整。既有課文逐句語音、活動提問及參考說法有效時不重做。未啟用語音的題目預設保留原設定；勾選第三項才為缺少語音的活動加入提問及情境音檔。
2. 同一分頁依序處理，顯示完成數、正在處理項目、暫停按鈕。每項與每個新音檔片段完成即保存在原本的 session 草稿與 revision-checked 教材庫備課草稿；伺服器寫入衝突或逾時不覆蓋其他分頁，原頁仍可暫存。批次結束讀回核對最終教材庫草稿，確認後才顯示已同步。
3. 重新開啟草稿再按補齊只跑缺少的欄位和音檔；音檔可按既有片段參照去重。背景音檔可一邊預覽學生畫面，但應先暫停再另存、發放、離開。關閉瀏覽器不會無人監管繼續生成；重新登入後開啟教材庫草稿可續做。
4. 「本活動情境圖（選用）」展開後選擇「帶入本課簡報既有圖片」，按本課縮圖以沿用原圖片 UUID。不重新上傳圖片。仍可手動上傳、生成圖片或移除。未登記的舊圖片需先用簡報圖片庫轉存功能。

## 修改檔案

- `launch.html`：既有自學批次音檔流程、引導生成、草稿 checkpoint、圖片挑選，以及讀取跨 bucket 媒體參照。
- `supabase/huayu_study_slide_media_alias.sql`：新增 activity registry 的 bucket 欄位（原本資料保持原 bucket）、教師專用 RPC、既有 learner media grants 的 bucket-aware 讀取；不複製物件、不改動已核准版本。
- `tests/activity-media-storage.mjs`：增加同 UUID 圖片沿用、跨教師、未授權學生、anon、班級連結關閉、跨 bucket 同路徑的防護回歸。
- `tests/study-full-course-batch.cjs`：真實教師頁面與隔離後端 fixture，驗證一鍵補缺、暫存、AI/語音失敗接續、縮圖及刪除。

## 測試

`CHROMIUM=/path/to/chromium node tests/study-full-course-batch.cjs`
`CHROMIUM=/path/to/chromium node tests/study-audio-editor.test.cjs`
`CHROMIUM=/path/to/chromium node tests/activity-media-author.cjs`
`PGLITE_FILE=/path/to/pglite/dist/index.js node --test tests/activity-media-storage.mjs`

部署時需在隔離後台先驗證並一併套用新 SQL，於原本 slide image storage 和 activity media storage 之後執行。遷移有已知 SQL anchor 檢核；若目前後端版本與候選不同，應先檢視差異而不是強制執行。舊版 SQL 不應在新版之後重新套用。

仍需正式候選測試環境的真實 AI、Azure、Supabase Storage、RLS 與 Safari/手機驗收，這些隔離 fixture 結果不構成正式站驗收或上架。
