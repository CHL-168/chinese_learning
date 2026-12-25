## 2026-12-19：TBCL 互動學習分析及補充候選（PR #83）

- `huayu-tongtongtong/launch.html` 在教材卡讀取當下選定的核准簡報、自學與評量，顯示摘要、可篩選熱圖、可點查原句、明確表達指令與目標連結。尚未核准的版本不算零次；同頁相同文字不重計，不提交學生資料。
- 改善詞句推薦：已教內容排除，課文已見另列複習；新增可展開的官方詞條候選，採同級優先、以情境與目標挑選；AI 與規則候選適當標示。維持教師勾選、原核准版本不自動改寫。
- Node `tests/tbcl-material-analysis.mjs` 已驗詞條級別、已教內容排除、語法線索和文字計數；正式站《週末計畫》確認三環節 18／18 教材生詞可查及 2／4 語法點形式線索，熱圖可開原句。《認識臺灣》只納入核准自學與評量，簡報標未核准；以私有備課草稿重查推薦，可展開更多補充詞且未勾選或改動教材。
- 未採用語意猜測作核准：單一標記或列名不清只列待核對；活動目標無明確標記則不自動配對；資料不足顯示「無可辨識資料」。

## 2026-12-19：教材庫以三項成果判定就緒（PR #82）

- 使用同一教材卡顯示簡報、學生自學、學習評量的獨立核准狀態；有後續草稿不遮住已核准成果。不再要求三項一定要在同一筆課程儲存。明確教材 ID、舊連結或正規化後完全相同的教材來源可彙整；不靠同名合併。
- `huayu-tongtongtong/supabase/huayu_material_readiness.sql` 提供教師本人可見的唯讀狀態。`huayu-tongtongtong/launch.html` 增教材卡及投影／發放捷徑，保留選擇核准版本、草稿及恢復封存。未生成、覆寫、核准、刪除或發放教材。
- Node `tests/material-readiness.mjs` 與正式站教師測試通過：《週末計畫》三項就緒，從教材卡開啟 14 張簡報上課模式；《認識臺灣》2／3 就緒，簡報仍為草稿；分享自學及發放評量均帶入各自已核准版本，未選班級或發出邀請。

## 2026-12-19：50 題改為跨教材總複習（PR #81）

- 目標：取消單元的 50 題新生成，從教材庫多選已核准的題庫版本組卷。閱讀／聽力／口語預設 23／23／4，可調為合計 50。系統只處理題數及完整題組，不用模型重審、改寫或語意去重。不沿用 50 題單元草稿作為核准來源。
- 檔案：`huayu-tongtongtong/launch.html`、`supabase/huayu_cross_material_review.sql`、`tests/cross-material-review.mjs`。試卷獨立保存教師專用快照，不綁定單一教材、不改原圖音；同題只入卷一次。保留既有 50 題草稿唯讀及原 20 題流程。
- 驗證：Node 檢查精確配額、整組保留、缺題情況及相同題幹跨教材不去重。Supabase 完成遷移；以回滾交易驗 50 題另存及讀回、重送不重複儲存、跨教師拒讀（未留下測試資料）。
- 正式測試帳號目前僅有 1 份可組卷教材（《週末計畫》的最大已核准題庫為 12 題）；《認識臺灣》未核准的長卷草稿不取用。未達 50 時，不自動生成題目，也不宣稱已完成真實教材整卷驗收。未開啟學生發放。

## 2026-12-19：首次 Band B 閱讀命題改用已鎖定的原句（PR #80）

- Edge Function 先取素材短文、由伺服器建立原句編號，再只用編號命題與回填引用，無效編號仍退回。試過同一次生成短文、編號與題目，但 Safari 仍遇到無效編號，因此改兩階段。無前台、學生資料或發放規則變更。
- Node 模擬檢核通過：出題前拿到固定原句、排除無效編號、僅保留通過題、補一題；舊的閱讀填空與權限測試仍過。正式 Supabase 已部署。
- Mac Studio Safari《認識臺灣》B2：50 題草稿閱讀理解第 2 批由 4/5 補至 5/5，已讀回私人草稿；首題未覆寫，新題解析兩則引用均可逐字在自己的閱讀短文確認。未發放。
- 待教師覆核：第五題雖標為推論，答案主要仍由原文明示，宜改標明示資訊或重修為真正需要整合線索的推論。只完成該批生成，不表示本卷完成或題目已核准。

## 2026-12-19：Band B 閱讀理解逐題補跑（PR #79）

- 目標：修正《認識臺灣》閱讀理解有一題引用不符時整批退件，且不放寬出題檢核。
- 檔案：`huayu-tongtongtong/supabase/functions/huayu-exam-batch/index.ts`、`huayu-tongtongtong/launch.html`、`huayu-tongtongtong/tests/teacher-exam-batch-edge.mjs`。先判定各題，再凍結退件題的閱讀短文，提供系統抽取的原句編號；最多額外一次批次請求，只修未通過的題目，無限重試和整批重生都不採用。前台保存通過題，補做只要求餘數。
- 測試：Node 模擬通過原句引用、失敗單題補跑、再次不合格時仍保留通過題、舊客戶端與權限判定；前台腳本語法及模擬「部分保存 → 補做餘題 → 保留原題」通過。已確認正式 Edge Function 成功部署，並讀取 GitHub Pages 正式頁確認前端新程式已上線。
- 待驗：未登入新的 Safari 分頁實際重跑《認識臺灣》；未重寫既有草稿或開放長卷給學生。自動檢核不等於人工驗證推論唯一性與誘答品質。

## 2026-12-19：長卷出題品質修正與獨立發放驗收門檻

正式站補驗：新閱讀批次因第 1 題引用的線索不是逐字原文而被完整退回，原草稿未更動；新版填空分空格退回提示通過隔離測試。另完成獨立 20／50 題伺服器逐題鎖定的隔離原型：禁止先讀答案、跳題或倒退，相同重送不重複計分，交卷後保留口語教師評分。未部署此原型；仍須接固定帳密、私有音檔及正式測試班的完整流程。

- PR #77，正式 Supabase 已讀回修正後的 Edge Function 程式。新的 Band B 填空退回時會指出哪一空（或題組）和原因：原文缺詞、重複出現、挖空位置重疊、選項重複、正解未逐字對應等。新的 Band B 閱讀批次區分明示資訊、主旨和推論；推論須至少有兩處不重疊、能逐字查回的原文線索。退回可直接抄出答案的推論題；選項排除理由留供教師逐題覆核。規則不取代難度與誘答品質的人審，不批次改寫舊卷。
- 隔離程式測試已驗到特定空格退回、假推論與重疊線索退回、合規推論通過、教師權限與既有限額。現存《認識臺灣》B2 20 題草稿、既有快考與學生紀錄不受影響。
- 獨立發放線：PGlite 再驗先前 20 題版（9/9/2）的班級範圍、交卷前不給答案、語音回放、重考紀錄與教師評分；舊 53 題引擎另驗私有分塊素材與回饋，但不是 50 題課堂合卷。兩個原型都不直接部署；20 題版仍欠固定帳密入口與伺服器強制逐題。
- 實作門檻：另建不可變的核准長卷版本與班級發放紀錄。發布前驗 20=9/9/2、50=23/23/4，確認既定級別、所有題目及必需素材；登入後由伺服器確認班級與本次作答，僅回傳目前一題和範圍受限的私有媒體。只許同一份剛送出的作答重試，不可跳題、倒退或先讀答案。交卷後再計客觀分數；口語原檔、教師評分、回饋發布分別處理。先用隔離班驗完整 20 與 50，並做跨班、過期連結、原短卷和舊紀錄回歸；保持正式短卷 12 題上限。
  
## 2026-12-18 晚間：正式長卷分批出題（尚未完整驗收）

- 正式站原本的長卷把「只出某題型」附在教材尾端，通用服務要求閱讀、聽力、口語一起出，且教材欄位截至 8,500 字可能將這項指示整段截去。PR #74 增加 `huayu-exam-batch`，只接受教師明確設定的級別、題型、題數與目標，仍經原用量閘門，不改通用短評量、OCR、語音、帳號。GitHub Pages 部署完成，正式網頁也實際收到由新服務生成的各技能題。
- PR #75 統一題組空格格式；即使格式合法，實測仍有正解放回句子不成立的情況。PR #76 升級為先生成完整文章，再對唯一原詞挖空、確認正解能逐字還原原文。隔離測試驗證還原、拒絕重複位置／正解不在選項；正式 50 題的填空批仍未過此品質門檻，沒有套用，未調降標準混入無效題。
- 《認識臺灣》B2 20 題從正式站生成閱讀 9／聽力 9／口語 2，已暫存至原本的私有備課稿，重開確認 20 題仍在；由 Mac 的連線瀏覽器驗證，Safari 用於先前的主要流程。這不是可發放試卷：18 題待教師核對，包含早於 PR #76 的填空首組及尚待合成的聽力。模型產出與正式計分仍分開。
- 正式 50 題測試的閱讀理解第一批 5／5 只在獨立分頁，沒有寫進已保存的 20 題草稿；不能算 50 題整卷通過。20 與 50 教師試答另在隔離 Chromium 跑完；合成音源經 MediaRecorder 真正錄製，但不是實體麥克風、學生正式交卷或正式用卷。現行學生發放仍使用短評量，勿把上限由 12 放寬就當作長卷完成。
- 下一階段：長卷應以獨立的核准版本、班級入口、逐題鎖定與私有媒體授權支援 20／50，另驗錄音、交卷、成績和教師回評。先補教材級別相符的題目和素材，再用隔離測試班逐項驗收，不修改既有短卷與既有學生紀錄。

## 2026-12-18 晚間：正式站重新驗收（Safari）

- GitHub Pages 已成功部署 PR #72；Supabase 已更新同一份 `huayu-slide-media` 程式。原本 429 記錄只有狀態，不能反推是 OpenAI 信用額度。這次補圖成功，原 7 張保留，新增 8 張。原稿存回教材庫再重開，逐頁預覽 15／15 張都讀回圖片；未核准簡報或派發正式學生。
- 自學：隔離班測試生提交第一題，第二題先私存，學生與教師都確認 1／2 是部分練習。退出再登入回到同一次和同一題；第二題成功提交，兩端顯示 2／2 才完成。既有 1／2 紀錄未改寫。唯讀查核已發放自學資料有 13／13 段可解析的私有媒體參照；Safari 抽驗播放。批次切到預覽不報錯另用 13 段隔離測試驗證，沒有再次合成已存的 13 段。
- 三題短評量：將解析修成對話實際線索，新版只發隔離班。Safari 閱讀與聽力答對 2／2、聽力未露逐字稿，合成錄音檔可上傳、教師讀回並發佈口語評分 2／3，學生可看結果。未使用真實麥克風收音。
- PR #73 修正歷程計數：短評量語音來自該次已交卷的題號錄音，不在自學錄音表。正式 Supabase 先交易回滾演練再套用 `huayu_history_oral_clip_count.sql`；Safari 班級圖表驗到 0／1 段待回饋。更新只涉及統計，不修改答題或錄音。
- 20／50 題的隔離教師試答均走完；用合成音源實際測試 Chromium 錄音及解碼。正式站的長卷仍是教師草稿／試答，不能發給學生。《認識臺灣》的 20 題第一批閱讀填空實測遭題型檢核退回，不能把合成測試等同真實教材長卷。

## 2026-12-18 晚間：《認識臺灣》正式站驗收修復

- 學生自學：私人草稿游標與後台可交題號本來是兩個欄位。第二題送出文字／錄音前，用既有進度 RPC 確認本次紀錄及答題範圍；網路回覆遺失時由同一筆已交作答讀回核對，不因 400 抹掉文字。只計教師實收的文字或錄音，同題兩種只算一題。未全送出顯示實收題數與接續按鈕，歷程不把舊的部分紀錄算成全完成。
- 教師自學：Azure 批次即使在學生預覽時完成，仍保留本分頁素材進度，不改寫舊伺服器草稿。教師明確儲存後核對讀回內容；保存、音檔已產生與前台畫面三件事不混為一談。讀回不符保留舊資料與已做素材。
- 評量：編輯聽力講稿／題目／選項／答案／解析後，教師再確認正解與解析都有錄音依據。影響朗讀內容時須再試聽，原音檔不自動刪除。沒有使用 AI 判定解析必然正確。
- 試過但放棄：不以清空自學草稿、將已封存的歷史成果改標或修改原核准版本來排障；不將私存文字、畫面顯示配音百分比、整卷教師試做分別當成正式提交、儲存完成和真實交卷。
- 驗收：`tests/study-submission-recovery.cjs` 模擬正式 SQL 題號檢查，覆蓋 1／2、2／2、送出失敗、回覆遺失、歷史部分紀錄與繼續練習。`tests/activity-media-author.cjs` 驗 13 段素材完成、預覽切換、儲存讀回。`tests/listening-evidence.cjs` 驗重核與音檔處理。瀏覽器使用可控替代服務；未代表正式服務、實體麥克風或長卷發放已通過。
- 待驗：正式 Safari 逐題送出、重登入、全部自學音檔讀回、圖片服務配額來源、實機錄音及長卷學生發放。只使用隔離測試班。現行 20／50 題為教師草稿／試答，勿等同正式學生交卷與成績歷程。

## 2026-12-18：自學與評量圖音獨立儲存

- 自學情境圖、課文逐句音檔、示範、參考說法，以及評量題幹／選項圖片與聽力音軌，改走新私有媒體庫。Azure 和 OpenAI 的用途不變。學習者不呼叫 AI。已交卷、錄音、教師回饋及舊版核准資料均不搬動。
- 教師新檔上傳後讀回比對內容及檔案格式，再把教材／試卷中的欄位改為穩定編號。失敗不清除舊媒體。舊檔可仍照原樣讀取，或在教師編輯時分段移轉。只保存經確認的參照，不儲存暫時網址。拍出的新版不覆蓋舊版的檔案。
- 評量只讓登入學生讀取當前作答題號的媒體。卷首頁只取得是否有媒體的標記，不提供媒體識別碼或路徑。若本題媒體未載入，保留原作答並提供重試；未確認前不送答案。完整 20／50 題的教師試答、既有短卷發放範圍皆不擴大。學生的口說錄音不屬於教師媒體庫。
- 自學及評量的教師私人草稿上限各為 20 MB（20,000,000 UTF-8 bytes；伺服器檢查其 JSONB 文字）。包括短評量草稿與 20／50 題合卷草稿，不共用備課 12 MB；核准／發放限制維持。正式端須另外跑大檔周回，確認 Supabase 請求大小也允許。
- 上架順序：先執行 `huayu_activity_media_storage.sql`、`huayu_activity_media_open_readiness.sql`、`huayu_private_draft_capacity.sql`，最後更新前端。SQL 核對原函式的定位點，不以覆蓋整套舊 SQL 上架。測試用合成圖、音，不讀或改用現有真實學生資料。
- 隔離 Chromium 與 PostgreSQL 測試涵蓋舊活動、檔案讀回失敗保留、自學播放、評量重試、逐題動線與送出。Safari 正式站及《認識臺灣》整體驗收仍暫停；部署前需確認正式後台定位點與部署後真實讀寫。

## 2026-12-18：情境圖獨立儲存

- 首先在 Supabase 執行 `huayu-tongtongtong/supabase/huayu_slide_image_storage.sql`，前置為既有備課草稿和情境圖檢核。圖檔存在私有 Storage，檔名不可覆蓋，簡報只引用穩定 UUID。只允許原教師上傳，學生須登入且有仍有效的班級分享權限。核准版綁定的圖不隨新版改變。
- 原有內嵌圖仍會顯示。教師點「移至圖片庫」可分批、讀回逐檔驗證後移轉；只有另存成功才切換教材庫中的草稿。不要移除舊版或刪除圖片 bucket 作為回退方式。
- 草稿的線上暫存上限為前台 12 MB、後端保護 16 MB。核准課程的 1.85 MB 不變，已移轉的圖片不再計入草稿和核准課程內容。這個變更不涵蓋自學、錄音及考卷的媒體配額。
- 在隔離環境驗證私有檔案、分享範圍、舊圖相容、失敗保留、跨頁引用和舊版保留，測試檔位於 `huayu-tongtongtong/tests/`。正式站操作仍須用隔離教師草稿驗證，不應發給真實學生。

## 2026-12-17 教材庫暫存、固定帳密與逐題評量
- 需求：一個原網址、教師按班級人數建立固定帳密、不換原學生識別；教師可將未完成備課暫存到教材庫；學生自學可回題、跨裝置續作；評量已確認的題目不可返回，交卷後才顯示分數與解析。
- 教師備課：伺服器私有暫存與修訂檢查。保存目標、分區、現有編輯與步驟，不重跑已完成的 OCR，不將草稿發放給學生；重新開啟原 PDF 尚未讀完的檔案不在同步範圍。僅在新成品核准存妥後，移除該版本的暫存；落後分頁不覆寫。
- 自學：依學生嘗試記錄私存作答與精確游標；保留傳過的錄音，未上傳錄音在離開前提示；不將私人草稿當成已交答案或 AI 計分。
- 評量：課堂短評量由後台鎖定確認過的題目；閱讀／聽力交卷後評分，口語等待教師發回。正式限時完整模擬另行區分，本次不啟用新的長卷。
- 相容性：不由學生姓名猜測原帳號，不新建來代替已有歷史紀錄的身份；已經發放的活動及其紀錄維持原 ID。固定密碼採系統隨機產生而不是呼叫 AI。本人登入後額外檢查班級名冊，教師才可核發帳密。
- 驗收使用私有《週末計畫》授權素材。原樣本與真實學生紀錄不加入 repo；測試錄音由系統合成，與真實學生無關。

# 華語通通通｜教師備課、學生自學與學習評量交接

## 2026-12-17 教材三合一連結與四階段正式驗收

- [PR #47](https://github.com/CHL-168/chinese_learning/pull/47) 已合併，正式入口回讀的 HTML blob 為 `9e42b1531a28968be923a9b6daa73721a9865d4a`。先在正式資料庫以回滾交易演練，再提交教材成品查詢及一筆已確認同教師、同原文、非發放快照的舊範例關聯；未改原教材或既有發放。
- 實際登入正式站：從教材庫直接開啟完整課程（14 張簡報、5 項自學、12 道評量），不再觸發 OCR 或生成；正式驗證簡報播放、自學學生預覽、評量逐題預覽。以同一帳號四個備課步驟逐一切換，均有獨立總覽和當前內容區。未登入的成品查詢被拒。
- 生圖的剩餘風險：在同課已有大量自學和評量語音時，新簡報四段 14 張全數完成，但 12 張需用的情境圖只接受 4 張；服務未報錯，8 張因批次或剩餘容量遞延。這是另外的正式測試，不直接等同原使用者 Safari 草稿的暫停原因。圖音容量修正及完整生成追蹤另列。

## 教材庫與完整課程關聯（候選修正）

- 教師備課四階段使用同一雙區版型：上方進度總覽、下方當前階段；有草稿時區分分頁暫存與核准儲存。四階段切換及手機寬度已驗證。

- 在 `huayu-tongtongtong/supabase/` 先核對線上函式差異，再依序套用 `huayu_teacher_material_library.sql`（保護歷史關聯）、`huayu_material_packages.sql`（只讀，需既有 lesson_snapshots），最後部署 launch.html。不新增表格或複製圖音。
- 已從教材庫備課且整組儲存的版本依 materialLibraryId 顯示。沒有 ID 的歷史成品，限管理員私下核對後用 `manual/link_legacy_package.sql` 填入明確 ID；不可用標題比對、提交填值腳本或改寫已發放版本。
- 教材庫「開啟完整課程」直接載入選定的簡報、自學與評量；「重新備課」才只讀教材。私人草稿、單項核准不自動混入。查詢失敗仍能前往課程庫。
- 驗收：同名不同版本、跨教師隔離、封存、未完成與單項快照排除、重存保留、讀取失敗回課程庫。回滾先還原前端，避免舊版儲存函式覆蓋歷史關聯。

## 2026-12-16 晚間正式上架及驗收

- [PR #46](https://github.com/CHL-168/chinese_learning/pull/46) 合併至 `main`（`af6359513f911a50eec66142d52d47a6b587b143`）。正式 GitHub Pages 回讀的 `launch.html` blob 為 `cc57b4934233335c12e0152612d8f020011ac356`，與候選一致。
- 正式資料庫先在可回滾交易內依序試行教材庫、班級課程安排兩支新增遷移，成功後才在同一交易提交；前端隨後合併。正式教師登入後可讀寫自己的教材，未登入讀取被拒絕。本次未建立任何真實班級關聯或學生發放。若僅需回退前端，保留新增資料表與教師已寫資料，不以刪表當回退手段。
- 用《週末計畫》A2、溝通型、100 分鐘對正式生成服務跑部署版的四段產生與品質檢查，完成 14 張（詞彙 3、句型 3、對話 4、篇章 4），未遇先前的對話／篇章中斷。這是新生成內容的服務測試，不等於所有偶發故障都能排除。以新簡報首張情境圖對正式圖片服務另做單張驗證，成功回傳 WebP。
- 正式網站登入後實測：教材庫取用已核對的 5 區，不再 OCR；開既存三合一範本可播放 14 張簡報（首張有圖與揭示題目）、進自學學生預覽（13 句全有配音、5 個活動），以及評量逐題預覽（5 閱讀、5 聽力、2 口語）。新生成驗收沒有覆寫先前檢查範本，也未向真實學生派發。
- 以下為上架前的隔離測試及當時的上架門檻。仍未還原先前教師使用時的完整設定及對應後台紀錄；本次也不聲稱跨裝置續跑、圖像全套重新生成、真實學生交卷或完整長卷通過。

## 2026-12-16 晚間追蹤：教師備課與簡報生成（隔離驗收，未上架）

### 目標與變更
- `huayu-tongtongtong/launch.html`：保留 PPP 與教學法原有品質檢查，對操練頁補問答時只重做缺項頁；生成端回傳 502／逾時時先縮小當段批次。權限、忙碌與明確用量上限不盲重送。進度條分教學內容與圖像兩階段，顯示可預覽的已完成部分，只在有圖草稿全部就緒後套用。可在縮圖用拖放或前移／後移重排；核可、發放仍獨立。
- `launch.html`：本機同一瀏覽器依教師與教材、級別、目標、策略、時間等設定保存進度（24 小時），重新整理可接續；非跨裝置同步，瀏覽器禁用資料儲存時只有本頁記憶。未套用的教材文字與標題可續編；套用只需重核該區。
- `launch.html`：TBCL 主題複選、依教學目標組織情境關聯詞，列出課文錨點、搭配與理由；保留單項採用並加整組採用。教師自補清楚標示未標 TBCL 級別。多主題先在同級候選比對，再沿用既有推薦 API；不偽造官方分類或語料。
- `huayu-tongtongtong/supabase/huayu_teacher_material_library.sql` 及 `huayu_teacher_course_assignments.sql`：教材與班級課程安排獨立儲存；教材可重用且不重跑辨識；班級與教材可多對多。軟封存及解除安排不刪已發放活動。順序先教材庫，再課程安排 SQL。
- 功能和驗收分開提交；根目錄前一階段的正式上架紀錄保留。

### 試過但放棄
- 不以一直重按整卷生成或取消 PPP 檢查來假裝可用。先定位失敗類型、保留已完成段，不能將候選輸出當作現行核准版。
- 初版在其他畫面渲染前重開分區編輯器，且會被登入中的 busy 狀態攔截；瀏覽器重整測試發現，改為待畫面渲染完才回填同教材同分區的私人編輯。

### 測試與建置
- 同一候選 HTML 透過 Chromium 的教師頁入口、攔截全部網路請求。模擬對話缺答案，確認只重做一頁；模擬篇章服務錯誤，保存前三段；重整後只續缺段、圖像錯誤後只續圖像，完成 14 頁並在播放畫面確認順序。429 不加碼重試。不寫正式站。
- Chromium 另驗素材編輯重整、只重核該區、取用教材不重跑 OCR、一份教材放兩班／兩份教材放同班、解除一項關聯、TBCL 主題複選、分組採用、教師自補、重新整理保留。
- PGlite 隔離 PostgreSQL 使用合成 auth/schema，順序套兩支 SQL；驗多對多、防重複、封存、不允許跨教師或學習者讀寫。此測試不等於正式 Supabase 遷移。
- 靜態 HTML 無建置步驟。回歸腳本位於 `huayu-tongtongtong/tests/`：`slide-resume.test.cjs`、`tbcl-group-authoring.test.cjs`、`material-course-authoring.test.cjs`、`teacher-material-course.test.cjs`。前 3 支以 Node、Playwright 及 `HUAYU_TEST_CHROMIUM` 指定 Chromium；SQL 測試使用 `@electric-sql/pglite`。下載 Node 工具至獨立測試環境即可，不需改網站依賴。

### 未解決／上架門檻
- teacher1 原本連續三次失敗未在正式服務重現，未讀回對應後台日誌；仍需用原教材、程度、策略、時間，在隔離草稿驗到實際 AI 文本與實際圖片。模型問題、API 錯誤或用量限制不能從原畫面文字直接判定。
- 候選版使用 24 小時同瀏覽器暫存；未驗跨裝置續跑或真實 iPhone。參照紅藍框的設計原圖未收到，層級調整以文字需求為準。
- 正式 GitHub Pages、Supabase、現有簡報與學生活動均未變更；不要合併／部署，直到在隔離後台驗證兩支遷移、真實生成及舊資料的開啟／播放／發放。

## 正式上架狀態｜2026-12-16 13:33（臺灣時間）
- [PR #45](https://github.com/CHL-168/chinese_learning/pull/45) 已合併；已從 [正式入口](https://chl-168.github.io/chinese_learning/huayu-tongtongtong/launch.html) 回讀新版並確認拼音資源可載入。以下開發分支與隔離測試紀錄屬上架前歷史。
- 45 項後台／SQL 測試及 3 組瀏覽器回歸通過。正式後台驗證了教材命名、三項教學目標、Azure 自學配音與評量草稿生成。未驗證正式班級發放、舊活動逐筆相容或 iPhone 實機；完整長卷不在此次上架範圍。歷史「額度不足」根因仍未定位。
- 人機協作驗收：教師指定臺灣華語和一男一女；OpenAI Realtime（`gpt-realtime-2.1-mini`）依定稿產生四輪測試對話，教師實際試聽後接受該樣本。學生端只播放教師核准的音檔，不在測驗當下合成；自學仍使用 Azure。這是單一樣本的聽感驗收，不代表每段音檔均已人工核對。

開發基底：`2a6279b33235`（PR #44）。原自學整合分支：`fix/huayu-dec16-study-assessment`。

## 目標
從已核對教材產生可編輯、可試聽的自學草稿；避免教師重打拼音、逐段合成；讓座號學生可續練、跳題、交作答和回看原題；讓試題生成失敗時如實區分原因，不把未知狀況誤報成額度耗盡。維持一套前後台、學生錄音不做 AI 分析或評分，也不更動已發放活動與舊版學生紀錄。

## 檔案與提交順序
路徑除本檔外皆以 `huayu-tongtongtong/` 為前綴。前台改動集中於 `launch.html`，各階段由不同提交保留。
| 階段 | 修改檔案和功能 | 主要提交 |
|---|---|---|
| 一・教材／語言輔助 | `launch.html`：移除標題列、拆分詞語／讀音／英譯、修正語法讀取、擴大關鍵詞比對與切題暫存、選原句或產生情境。 `supabase/huayu_study_guide_phase1.sql`：自學學生端只讀核准且與原文一致的資訊。 `vendor/pinyin-pro-3.29.5.js` 與 `.LICENSE`：本地拼音、保留 MIT 授權，先採已核對詞表。 | `c7d2703e3a67`、`1190b800ce7a`、`b63d7162a9b0`、`48cd5ee86cc5`、`c6232dba6eb6` |
| 二・批次語音 | `launch.html`、`supabase/huayu_study_audio_assets_phase2.sql`、`supabase/huayu_study_audio_snapshot_phase2.sql`：切段呼叫原 Azure 函式，教師私人片段、逐句與參考說法播放、整份／單題合成、既有錄製音檔不自動覆蓋。 `supabase/huayu_study_audio_batch_ledger.sql`：後端保存進度並防同一教材重複啟動，前端重開可讀進度、以已存片段續跑。 | `b51f86b8e988`、`5139cc394631`、`d0bb14edb9b1`；續跑 `e5b7eae832d3`、`7e123252ec67` |
| 三・發放／登入 | `launch.html`、`supabase/huayu_study_seat_roster_phase3.sql`：自學獨立核准不依賴考題；相同核准規則適用存版本與發放。座號綁定、自學重整續練、暫時斷線保留憑證、教師／學生分頁隔離、補發前檢查與取消讀回狀態清除。 | `8d1f4c6e0ac1`、`b3f289a0497e` |
| 四・作答／複習 | `launch.html`、`supabase/huayu_study_responses_phase4.sql`、`supabase/huayu_study_media_phase4.sql`：保留多行、跳題與狀態、課文／生詞抽屜、選項高亮、口說／文字、30／60／90 秒設定、完成後讀原題提示及教師回饋。文字不算口說達標。 | `5ff4e11dd325`、`28427fc332ba`、`f607d0cb80cd`、`073e415eaef5` |
| 評量錯誤分流 | `launch.html`：題目生成時先辨識登入／權限／已知服務錯誤；不明 429 唯讀查平台用量；只有確認才顯示哪個上限，其他保留原草稿，不重送或提高額度。 | `d99d9bdd6fd7`；原隔離提交 `ef6e659a74e6`、`f3deb0c4ee1d` |
| 交接 | 根目錄 `HANDOFF.md` | 獨立 docs 提交 |

## 決定及理由／試過而未採用
- 早期以教師端 AI 請求自動補拼音；改為同源、固定版本的本機函式庫，只在教師要求補英譯／擬情境時呼叫相關服務。原因是打字不能持續消耗額度；教材已核對讀音比泛用字典優先，多音字仍需教師校訂。
- 不把長素材解碼後硬合併成單一 WAV／塞入活動 JSON：單段仍受約 345 KB 限制，原本活動快照另有容量限制。改成教師分域的私有片段，發放資料只引用已核准片段，學生以活動權限逐段讀取。
- 不做無人監督、關頁仍持續花額度的伺服器合成。本次用後端進度表＋瀏覽器排隊；整份活動的進度在後端，只有已成功寫入的片段可復用。舊租約最多約 70 秒再允許續跑。這與伺服器長時背景排程不同。
- 不把學生憑證改成跨分頁的長期共用登入，也不把短時斷線當登出。保留同分頁個人入口續練；明確過期／撤銷時才提示索取新連結。舊的已兌換憑證不應假定會被個人 QR 補發即時撤銷。
- 不用提高額度、假定 OpenAI 欠額或自動重送處理原回報。歷史記錄沒有找到對應的失敗請求，不能證實原始根因。沒有已驗證可對應後端日誌的請求 ID，因此不顯示猜測的編號。
- 瀏覽器驗收發現導航掛上之前畫進度會失敗；改在掛上後補畫，才能在切題後立即出現狀態與無障礙名稱。

## 建置與測試結果
- 建置：入口為靜態 `launch.html`，沒有新增 bundler；本機驗證全部內嵌 JavaScript 可解析。引入固定版同源 JS，學習者畫面不為了拼音打 AI API。Supabase 遷移只在隔離／PGlite 測試，未跑上正式站。
- 教師瀏覽器（合成教材）：本機拼音、既有核對詞優先、中文誤填英譯遭拒、切題保留手動修改、草稿儲存；獨立核准不帶入評量。
- 學生瀏覽器（390px，合成教材與本機實音檔）：座號登入後重整回原題、網路暫斷後續練、真正憑證過期要求補發、師生兩分頁互不影響；逐句及接續播放、參考音播放；雙抽屜、換行、跳題草稿、手動送文字及完成頁原題／提示／參考說法／回饋。
- 評量瀏覽器（模擬）：未知 429 路徑在教師、全站未達上限時不誤報，原試題仍在；使用者主動再試且服務成功時才更新。其他模擬含個人／全站門檻、網路、登入／權限及服務帳務回報。
- 隔離 SQL：驗證未授權或不同學生無法讀語言輔助、非該活動音檔被拒、工作計數不倒退及同課租約控制、文字提交與教師回讀回評、回評後防覆寫；90 秒設定可接收約 800 KB 測試資料，30 秒設定拒收同一資料。容量測試不等同 iPhone 實錄 90 秒。
- 已部署版可重現：暫時斷線後重整會清掉座號狀態，網路恢復仍無法續練；修復分支的同一隔離案例通過。未用現有班級或真實學習者作驗收。

## 尚未解決／上架前
1. 關閉教師分頁後只保留進度，**不會繼續跑 Azure**。若之後需要伺服器背景工作，先定義預算、每教師限流、請求冪等、工作取消及未採用的音檔清理規則。
2. 用獲准的《週末計畫》原教材比對 18 詞及實際語法點。多音字／空白英譯由教師核對。勿把真正教材或學習者資料放進 Git 測試。
3. 以隔離專案先核對目前部署中的 `snapshot`、`study_media`、`item_review` 定義，再在備妥回復方式的前提下，依階段按上述 SQL 檔順序套用（第二階段先 assets 再 snapshot；第四階段 responses 再 media；ledger 獨立，前端上線前必須存在）。第四階段的 media 是接續第一、二階段的版本，不要在其後重跑舊版取代它。正式前台須等後端到位才換版。
4. 用獨立測試班、成人同意的測試錄音與 iPhone 真機，驗證 Azure 長對話最後一段、90 秒實錄／上傳、已完成文字與音檔回饋、真實發放與重整、舊活動是否仍可用。個人連結補發實際撤銷已使用的登入與多人共用裝置應另驗，不能只驗未兌換的舊 QR。
5. 原始試題失敗原因仍無對應紀錄。若再次發生，使用提示類別、時間與正式頁網址對照 Edge 日誌，不索取密碼或完整個人網址；此改動不是整卷生成或長卷開放。

## Claude 接手
```bash
git fetch origin
git switch -c fix/huayu-dec16-study-assessment --track origin/fix/huayu-dec16-study-assessment
git log --oneline 2a6279b33235..HEAD
git diff 2a6279b33235...HEAD -- huayu-tongtongtong
```
若本機已有同名分支，直接切分支再根據 `git status` 更新。不需重複建立分支。不要挾帶無關工作樹修改、不要 squash 丟掉本階段提交脈絡。

## 2026-12-16 Claude 審查後續｜fix/huayu-dec16-post-review

**範圍**：在原交接版 `e6184ce86c7e` 之上分項修正。評量音檔預設 OpenAI，自學仍由教師使用 Azure。本節記載審查與隔離驗證階段，不代表現行部署狀態。

### 修了什麼、為什麼
- **標準化評量音檔**：`launch.html` 的教師評量編輯改用 `supabase/functions/huayu-assessment-tts/`；評量可依配置朗讀情境、題幹和選項，不送答案或解析。教師完整試聽後才核准；修改出聲的文字須重新核對，不偷偷替換已核准音檔。學生只播核准音檔，合成不由學生觸發；教師也能上傳自己的錄音。OpenAI 舊 Speech API 模型有停用時間，選 Realtime 路徑，在後台驗證轉寫符合文字，再組成有固定角色間隔的 MP3；仍須人耳核對聲調、重音與是否漏讀。評量音檔仍受每題 345 KB 和原整卷容量限制，較長素材的儲存方式尚未重做。
- **額度分類**：評量語音走 `supabase/huayu_assessment_speech_meter.sql`，以合成輪次保留獨立的 24 小時計數（教師 100／全站 500，2 秒帳號間隔），不扣既有文字或 Azure 計數。為控制成本，已對供應商發送的失敗不自動重送。Azure 和教材草稿 Edge 函式會區分登入、權限、冷卻、已確認的個人／全站限制與額度服務異常；前台不把不明 429 判定為上限已滿，批量翻譯送出前先明示最多幾次，取消不呼叫 API。**Azure 和文字舊額度是否共用仍未證實，也未更動其上限。**
- **遷移不倒退**：第一、二、四階段共用事務鎖；偵測到較新音檔函式合約時，舊腳本明確失敗，避免覆蓋分段音檔／作答秒數。重跑目前階段不視為倒退。
- **續練與歷程**：`huayu_study_resume_phase5.sql`、`huayu-seat-access` 和前台只為個人自學連結提供同裝置選用的加密書籤；學生再次開原個人連結並輸入座號，在活動未關閉且沒有超過 7 日時回原練習。共用裝置可不勾選；補發時只使該活動的舊個人連線失效，不影響其他活動或教師。這不是共用 QR、跨裝置登入或永久登入。換發回應疑似遺失時只重試一次，不調全站 Auth 設定。教師顯示已提交題數，不用最遠跳題。自學音檔預讀下一段，失敗可按鍵重試，參考說法和本題音檔可獨立移除。錄音超量時保留在本頁並提示求助；未提高容量，也不把文字替代口說。

### 隔離驗證與重跑方式
在測試工作區裝 Playwright（含 Chromium）與 PGlite；測試採合成資料，攔截所有服務呼叫，不用正式憑證。可設 `CHROMIUM_PATH` 與 `HUAYU_TEST_CHROMIUM` 指向已裝 Chromium。
```bash
cd huayu-tongtongtong
node --test tests/assessment-speech.test.mjs tests/assessment-speech-meter.cjs tests/gate-edge.test.mjs tests/study-migration-order.cjs tests/study-pass-scope.cjs
node tests/ai-generation-errors.cjs
node tests/assessment-openai-ui.cjs
node tests/study-next-day.cjs
```
- Edge／PGlite：老師才能領取評量語音配額、冷卻、24 小時到期、教師與全站上限、原計數未減；轉寫偏差不出音檔；門檻與供應商或服務故障有區別。已以固定 MP3 編碼器把兩段合成聲波和間隔編成可由 ffmpeg 解碼的音檔。
- 瀏覽器：教師評量合成、完整試聽、核准、保留舊音檔與學生固定播放；各種出題錯誤保留原稿。個人座號可重整、暫時斷線後恢復、模擬隔天以原連結續練、不把明文憑證存入長期儲存；SQL 驗證活動關閉、逾期、補發以及不影響另一個活動。
- 靜態入口不需打包；內嵌 JS 由 Node 檢查，瀏覽器使用合成教材與音檔。

### 尚未解決／正式上架前
1. **正式額度實況**：已嘗試兩台 Mac 的 Supabase 瀏覽器，均要求登入。待在 `chinese-pilot` 唯讀核對實際 `public.huayu_launch_gate` 的 `tts`、文字與冷卻行為，以及正式 `huayu-launch` Edge 原始碼／日誌；不索取帳密，不把可能含密鑰的原始資料直接提交。teacher3 當時失敗原因未確定。
2. **部署順序**：隔離環境先備妥既有 `huayu_seat_access`、`huayu_independent_activity_snapshot` 與可還原的 SQL 定義；自學依「guide → audio assets → audio snapshot → ledger → seat roster → responses → media → resume phase5」。套用獨立評量語音計數遷移；再部署 `huayu-assessment-tts`、`huayu-seat-access` 和版本化的 Azure／teaching-draft。先在伺服器機密設定 `HUAYU_ASSESSMENT_OPENAI_API_KEY`，建議專用 OpenAI 專案與預算，再驗前台。勿把密鑰放前台或聊天。正式換站前須用隔離專案證明舊課程、舊錄音及舊活動仍可播放和回讀。
3. **真實音檔與手機**：尚未以真實 OpenAI 或 Azure 生成本版音檔；用《寒假計畫》Band A 短問答和 Band B 多輪對話校聽臺灣華語聲調、漏讀、音量、角色及提示公平。尚未做 iPhone Safari／LINE 真機的翌日接續、慢速分段、多題 90 秒上傳、教師回讀，不據模擬結果提高錄音上限。較長聽力先使用已壓縮且經教師核對的音檔；學生端不會在考試中由 AI 即時補音。
4. 沒改完整模擬卷的題型、可發放題數及計時；上線規格仍沿用前一階段。錄音的長期容量、逾期清理和舊的未綁定個人連線仍應現場驗證。

```bash
git fetch origin
git switch fix/huayu-dec16-post-review
git log --oneline e6184ce86c7e..HEAD
git diff e6184ce86c7e...HEAD
```

### 聽力雙人對話補充（2026-12-16）
依[雙人對話命題與語音驗收](huayu-tongtongtong/ASSESSMENT_DIALOGUE_GUIDE.md)使用臺灣華語。雙人題一男一女、同角色固定聲線；姓名及性別標記不朗讀。評量端使用獨立解析，僅套用到情境／對話，提問、選項、獨白及自學 Azure 不變。既有核准音檔不自動覆蓋。已通過 3 個本機解析測試（`node --test huayu-tongtongtong/tests/assessment-dialogue-authoring.test.mjs`），解析測試不等同口音驗收；正式試音結果見文件頂部。


### 正式後台驗收紀錄｜2026-12-16 臺灣時間
- `chinese-pilot` 已部署獨立評量合成額度與 `huayu-assessment-tts`。正式後端以臺灣華語合成四輪男女交替的測試對話，HTTP 200，匯出可播放 MP3，教師已確認試聽通過。音檔與金鑰不入版控；學生只播放教師核准的成品。
- 正式資料庫依序試跑 8 個自學遷移並回滾，檢查音檔、座號權限與新版回傳欄位；保留三支原本函式的回復稿後再以單一交易套用。未改原課程內容或用真實學生做驗收。
- 正式 `huayu-teaching-draft` 原先比 GitHub 基底多三段教材命名／三目標處理；不以候選版直接覆蓋，先合併現行輸入驗證、提示與輸出檢核。正式重新開啟回讀座號、Azure 與教材草稿三支函式，均與預定部署檔相符。
- 用教師測試帳號完成正式 API 最小驗收：登入、教材命名、產生三個目標、Azure 自學 MP3、學習評量草稿生成均成功；歷史「額度不足」原始請求仍未定位。未以正式學生資料驗證發放，未驗 iPhone 真機，且不含完整長卷功能。
- 正式前台隨 PR #45 發布，已回讀確認；以文件頂部的正式上架狀態為準。

## 2026-12-17 晚間｜簡報排版、編輯與班級分享說明

- `huayu-tongtongtong/launch.html`：拼音用不改變中文字位置的行內標註，保留詞彙／整句翻譯；完整拼音若不能可靠對齊，保留句下備用提示。同步調整匯出 HTML 的樣式。
- TBCL 用字清單每筆連到實際的投影片標題、活動指令或指定提問。分頁草稿與可分享的核准版本分開標示，草稿不會意外公開；班級簡報與單題即時作答兩個 QR Code 分開說明，附上核准入口。
- 延伸練習於按鈕旁回報結果，可只重試失敗組；不重繪整張編輯卡，避免清除其他組尚未存檔的文字。兩詞組維持不自動生成；格式檢查失敗不取代原草稿。
- 驗收：Chromium 320／410／960 px 比較拼音前後中文字位置；正式頁 CSS 與匯出 CSS 均通過。編輯及 QR 核准門檻、新舊練習分離及失敗後單組續試，以隔離瀏覽器和替身服務驗證（`tests/slide-review-save.cjs`、`tests/practice-lesson.cjs`）。未重跑正式 AI 生成或派發班級，也未驗證原生 Safari。


## 評量新題：閱讀／對話證據和教師核對

- `huayu-tongtongtong/launch.html`：短評量依核定教材級別編題；閱讀與聽力新題至少要有可在作答材料比對的原句。部分不合格不套用；全不合格保留原草稿。逐題與整卷教師檢視展示出題重點、正解依據、來源、誘答理由；發放快照去除教師備註，私人草稿保留。既有音檔核對和 50 題組卷路徑不變。
- 測試：完整瀏覽器腳本語法、教師備註及級別指引單元測試；正式 AI、教師登入重開草稿及學生入口本次尚未實測。詳見 `huayu-tongtongtong/docs/assessment-author-review.md`。
- 回退：發佈後可 revert 本次前端提交，不需移除資料表或刪除既有題庫；新版教師備註是選填欄位。

## 閱讀／對話命題原則：後端發布與驗收（2026-12-20）

- 目標：短評量及 20 題課堂合卷的新生閱讀／聽力題依教材級別命題；工具核對證據，教師仍審定語意；既有核准題、媒體及 50 題跨教材組卷不變。
- 變更：`huayu-tongtongtong/launch.html`（審題欄、局部結果與失敗原因）；`huayu-tongtongtong/ops/assessment-principles-edge-patch.json`（Supabase `huayu-launch/index.ts` 和 `huayu-exam-batch/index.ts` 的相容修補）；`assessment-principles-edge.test.mjs`（回歸案例）。不改資料庫、不動帳號、金鑰、聲音或發放路徑。
- 重要決定：只在明確 `draftScope: assessment`／`assessmentPrinciples: 1` 啟用；不把教材資料當指令。作答證據必須是學生材料的逐字片段，不能從說話者標籤或教師註記取得。正解理由仍在解析欄；一開始要求它對應的誘答欄固定空白，正式試跑發現模型有時會在這欄重複寫正解理由，改為清空該欄（或依錯項順序補齊空位），其他錯項仍須各有理由。
- 放棄前端附加 prompt：舊共用閘道可能截掉放在教材之後的指示。短卷採獨立的系統指令，缺少能力型時最多一次限時補題，只保留逐題通過者。既有短評量不被局部結果覆寫。
- 執行 `node huayu-tongtongtong/ops/assessment-principles-edge.test.mjs`（需支援 `module.stripTypeScriptTypes` 的 Node），已通過短卷 10 項、分批 8 項斷言。正式首先確認兩支部署成功訊息；若要回滾，先回滾前端選用旗標，再使用部署前已備份的 index.ts 或針對補丁反套每組唯一錨點重部署。切勿在已修補版本再 prepend。
- 測試限制：生成與審題流程不等同於實際學生發放或音檔試聽；本次沒有發給學生。班級發放與既有長卷使用限制不變。

## 2026-12-20：A2 口語補題與 B2 對話作答證據

- 正式站 Supabase 已部署 huayu-launch 和 huayu-exam-batch 更新；兩個函式都確認部署成功。先套用 assessment-principles-edge-patch.json，再用 assessment-recovery-dec20.json，後者所有替換定位須恰好匹配一次。
- 單元短評量單獨缺口語時改用一題專用指令，消除原先同時要求三題與只補缺項的衝突。要求具體參考說法，不用獨立情境欄重複題幹，不降低客觀題審查。
- B2 對話批次使用編號話輪；程式從實際朗讀句子取出證據，不讓模型另寫引文。角色、索引、題型、級別、選項、正解與誘答解析仍檢核。少回題不整批丟棄，各缺項有診斷。
- 放棄：放寬逐字驗證、接受缺參考說法、重生或覆寫已核准題庫。無資料庫遷移，無學生發放。
- 驗證：11 項離線斷言通過。正式站瀏覽器測試尚待教師登入：《週末計畫》生成三題並檢查口語參考說法；《認識臺灣》獨立草稿生成五題對話並逐題核對唯一正解、話輪證據，再驗錄音與試答。既有已核准示範與 20 題長卷不覆寫。
- 回退：還原兩個 Edge 函式至本次部署前版本；不需回退資料。

## 2026-12-24 第二階段：補齊後再整體上架（候選，未部署）

基準 PR #108，9e401b25；原正式站 b24cd08 不變。使用者明確選擇補齊剩餘功能後整體上架，不先把部分功能交給正式站。
- #109 7b5811f：教師提供教材，不自動生成教材；A2 原文保留 18 詞／4 構式／13 對話，B2 核對草稿 34 核心＋11 教材補充詞／5 構式／13 篇章句，未編造缺席的篇章或對話。修正 OCR 欄位誤認及 101 大樓漏辨，保留詞彙來源、構式多錨點，前後端指定詞 P2/P3 和原文引句檢核。B2 原 PDF 未取得，不宣稱辨識品質已驗。GitHub 獨立 CI 32/32 通過。
- #110 26d9b08：五語核心操作 485 組明確 UI 字串、動態狀態與確認提示，僅翻譯操作，不改教材、題幹、選項、答案或教師輸入；未涵蓋任意後端訊息和所有進階欄位。Mac Chrome 實測核心自學、登入、課程及矩陣 UI，整合回歸另驗。
- #111 380f904：20 題課堂合卷 9/9/2；50 題從已核對題庫組卷，不另生成；不可回溯、原子群組提交、重試冪等、題目目前游標、聽力一/二次與間隔，交卷後回饋；凍結的舊卷不改。教師手動口語評量，未採 AI 自動計分。長卷不預先下發後續內容、答案或圖音，也不暴露教師標記。課堂合卷顯示經過時間，不宣稱為官方 TOCFL 強制倒數。
- #112 92db33a：私有影片型別、不可改寫 UUID、授權只限當前題目，拒絕跨師生存取；教師可上傳、回讀、預覽及替換，不把影片腳本交給考生。Mac Chrome 影片上傳、播放、失敗恢復均在隔離資料下驗；影片不含真實學生資料。
- 整合：保留原始 commit，合併時加入影片與五語矩陣瀏覽器回歸。Node 24.24.0 及 FFmpeg 已有，npm ci --ignore-scripts 成功。本次本機 36/36 單元及權限／資料庫測試、10/10 評量回歸通過；完整雲端候選 suite 另見 PR 最新 CI。
- 部署準備：先核對現存正式資料庫函式定義與非秘密版本備份、回復流程；SQL 依既有基礎/媒體/快照/題庫/作答依賴 → learner_course_home → assessment_video_storage → whole_paper。Edge 的 huayu-launch（含 study-draft-core.mjs）與 huayu-teaching-draft 應與前端版本一致。不能盲目重跑 SQL；若 anchor 不符，停止並比對。正式教師資料、已核准教材、已發放快照及學生作答不得直接覆寫。
- 未完成或無法在隔離環境實測：實際 OpenAI/Azure/圖片生成，正式端的媒體和口語上傳/教師回饋、A2/B2/陌生教材新生成內容教學品質、實際正式資料庫權限。隔離 Mac 無候選 Edge/local Supabase 服務與已配置提供者，不能用 mock 代替真實驗收。提示叮聲尚無可用 Sound 音效資產，不採程式合成。長卷是課堂/總複習；官方分科完整模擬與強制倒數不等同此功能。仍需正式站隔離測試班級、Safari/行動裝置及真實師生驗收。不要以候選測試通過等同上架。

## 2026-12-24 第三階段：正式站先保留，完成剩餘細項

- #113 181ae095：聽力兩遍之間加入既有非音樂 CC0 鈴聲，原聲來源 [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Gong_or_bell_vibrant_(short).ogg) 與原檔 SHA1、裁切及轉檔資料見 assets/listening-cue-LICENSE.md。部署同源 MP3，不呼叫外部服務、不生成新聲音。5秒間隔中播放、播放一次題型不加鈴、失敗有視覺倒數。獨立 CI 37/37 通過，實際 Chrome 解碼播放；合併後另驗限時截止立即停止提示與後續播放。
- #114 b89d82c：20 題課堂合卷／50 題已核准總複習，可選不限時（既有預設）或 5–180 分鐘。伺服器固定期限、逾期拒絕後續作答與媒體、依已確認作答結算部分分數；教師核准補考、原紀錄保留，錄音仍人工評閱。無背景排程時，無法連線的作答會於下次合法 RPC 或教師處理時結算；逾期不可再送作答。這是課堂限時評量，不等同華測會正式分科考試規格。SQL 新 huayu_timed_assessment.sql 必須在 whole_paper 之後，驗證舊卷與無限時版本不變。
- #115 0870770：重新取得使用者 12/18 上傳的原始《認識臺灣》21頁，原文核心詞34、補充詞11、構式5、主篇章13句且無獨立原文對話。原件文字擷取（排除重複頁首）551非空白字元與候選 reader 相符，45筆拼音/英譯都有欄位，但不宣稱語言品質人工審核完成。修正裸補充詞標題與教師活動引句誤分，保留教材內容和課後練習供教師核對。原始教材不提交 Git。
- #116 ae4a2ee：補齊課程與班級、教材操作、錯誤及狀態、學習歷程、限時操作等五語標籤。保留原中文教材、答案、作者輸入及原始未知後端訊息，不將任意後端文字冒充已翻譯內容。
- 本機整合 Node/PGlite 19/19、評量基線10/10；完整整合 GitHub CI 另驗。現階段未部署，不將真實 AI/語音服務、Safari 或實際師生使用列為已驗，仍須正式站專用驗收班與實際教材生成確認。資料庫部署須原始函式定義核對及備份，anchor 不合即停止。

## 2026-12-24 題組呈現微調（候選）
使用者檢閱對照圖後要求改回典型選擇題樣貌。教師試答和學生整卷共用同一 renderer：篇章顯示一次，逐題直式單選卡，原選項順序與文字不變、勾選狀態清楚，不使用橫向矩陣。同一題組仍採原子提交及既有唯一選項規則，送出後不可回頭；不改 SQL、題庫、配分或限時。新增手機垂直排版、選項原文、五語介面、教師實際試答與學生整卷回歸。

## 2026-12-24 競賽前最後補強（候選、未上線）

- TBCL：核准三項成果各自顯示複現證據；定位簡報張數／提問、學生自學活動／原文、評量題及共用題組。可分批查閱全部來源；素材出現、表達活動、教師參考回應與學生實際表現不混計。
- 自學：首頁突出最近答錯及自評不熟詞句，優先複習、完成後更新；未同步不報假零；保留自由選擇，不呼叫 AI。
- 簡報：補強功能情境、構式 P1 意義問答、詞彙 P3 詞組／簡句、新情境不重複操練、篇章 P2 原文依據；缺席或無法辨識的原文不裝成完整教材。
- 評量：Band A 完成段落五空共用六選項且不重複；Band B 選詞填空共同文本、每空獨立四選項及可重複選項字母。兩者皆傳統直式選擇題、整組原子提交。
- 正式後台唯讀比對確認圖像共用 migration 讓 activity_media_readable 委派共用 grant reader；限時版本改在實際授權函式加入截止檢查（兼容早期直讀函式）。正式 snapshot 七個替換錨點均相符；舊函式已限定匯出保存，不提交 Git。尚未在正式 DB 執行新遷移。
- 本機 PGlite 整合測試通過兩 Band 題組、媒體與截止；Chrome 測試雙 Band 教師試答／學生整卷及五語。個別 3P、TBCL、學生複習隔離測試通過；完整整合 CI 另驗。實際 AI 文字與圖音、Safari 和隔離班級正式回饋尚待驗證，不能用 mock 冒充正式驗收。正式站暫保留 b24cd08。

## 12/24 晚間：正式後台預演、真實 AI 品質驗證與針對性修復

- 使用者完成 Supabase CLI 登入，核實目標為原有 chinese-pilot 正式專案。變更前已備份兩支現有 Edge Functions（來源雜湊與 main 一致）、95 支函式定義、161 項限制、226 欄位資訊、12 項範圍內政策，以及私有媒體 bucket 設定；所有備份保留於使用者私有工作區，不提交機密或學生資料。
- 四項 SQL 依序在同一交易實際預演：course home → assessment video storage → whole paper → timed assessment。正式資料庫回傳 PASS，ROLLBACK 後另行查證新函式與 deadline 欄位均不存在，bucket 亦未被改動。正式前端和正式 Edge 尚未切換。
- 以僅允許 teacher1 測試帳號、保留原始驗證與額度限制的臨時 QA Edge 進行真實模型生成。B2 自學曾因來源證據改寫遭安全檢查拒絕，保留原草稿；改為伺服器產生的逐字可追溯 OCR 錨點與嚴格 enum JSON Schema，僅失敗項目可用一次限量修補，完全不放寬原文證據。實際新版 A2/B2 各得 6 項、全部 3 欄引導完整（A2 11 秒；B2 17 秒）。
- 初次整段 A2 對話與 B2 篇章 P2 超時；已以原有分段補救驗證，並針對篇章、對話送入已核對的完整該類原文與詞句清單（A2 原對話 13 話輪、B2 原篇章 13 句），排除課後題目及答案。模型誤把角色標為 A1/B1 時，投影與角色交換從原文直接取得真實角色及原句；B2 每題優先呈現原文依據。教師術語標題回退至學生問句，不變動已編輯的舊簡報。
- 四個代表性 3P 階段的真實模型輸出（A2 詞彙、構式、對話；B2 篇章，各 3 個步驟）帶回候選 HTML 實際瀏覽器，均通過應用的 3P 與原文引用門檻；原文全量另在完整教材讀者中保留。這是代表性階段與兩份自學生成驗證，不等於兩份教案逐頁人工審核或正式班級實際提交完成。仍需最新全套 CI、真實評量/媒體並完整師生發放與讀回。

- 真實短評量：A2/B2 各 3 題（閱讀／聽力／口語），兩份均回傳 0 項來源或完整性問題。Azure 自學雙聲樣本回傳 MP3 69,120 bytes、5.76 秒；OpenAI 評量雙聲樣本 29,808 bytes、4.968 秒；兩者 macOS 音訊資訊解析成功，臺灣華語發音的人工聽辨仍須以實際教學驗收為準。

## 2026-12-25 evening — self-study pedagogical scene cycle (candidate)
Goal: preserve complete teacher-provided teaching content and approved versions while replacing passive excerpt browsing with source-linked visual study and independent practice by category.

- Implemented structured same-situation Q&A (at least two distinct prompts), a new parallel context, target-word/form recurrence checks, role and paragraph learning order, and readable examples.
- Reused immutable classroom images only when the actual matching Q&A scene matches; a distinct parallel image and teacher-side missing-image generation have separate references. Existing approval versions and student submissions are not overwritten.
- Added Azure batch entries for exact question/reference speech; existing media storage and identity-scoped read grants support new image and audio references. New releases have a completeness guard; private unfinished drafts and legacy releases remain usable.
- Rejected loosening image/storage access or treating a successful layout test as proof of learning quality. A missing/invalid scene or voice must remain unfinished.
- Candidate specs: `huayu-tongtongtong/docs/study-pedagogy-scenes-dec25.md`. New isolated fixtures: `study-pedagogy-cycle.cjs`, `study-pedagogy-media.mjs`; generation contract in `study-draft-edge.test.mjs`.
- Local verified: provider contract 12 tests, private media/approval migration fixture, five real-browser module screens (51 each at 390, 820, 1440 widths), existing source completeness (B1 32 groups, 31 words, 8 forms, 12 lines). Browser images/audio callbacks are synthetic test fixtures, not a formal teacher-generated B1 update.
- Remaining release gates: complete regression and CI, compare actual production SQL definitions to narrow anchors before migration; inspect newly generated B1 draft content and actual image/audio media. Never describe the previous 32 groups as newly generated or replace the existing approved version until all new gates pass.

Follow-up source inspection: different slide pages/UUIDs can describe the identical scene. Require a distinct scene semantic key, preserve an already grounded main Q&A pair where possible, generate the truly new parallel scene only if needed; 5 original objective worksheet groups stay intact rather than becoming new task cycles. Actual B1 has 27 teaching cycles + 5 original exercise groups, 11 main-scene candidates; after semantic matching 4 main and 7 parallel scene image candidates. These are candidate references, not verified media reads.

### 12/25 release preflight (still isolated)
All six previous migration anchors were checked in the actual Supabase function definitions **read-only**: five unique, one old two-field media ID array no longer exists because the live assessment-video extension already adds videoId. Updated the new study migration at the independently unique reader playlist anchor; no change to the current video array. The media test now runs with the actual assessment-video migration before the study migration and separately with the old variant; both pass, preserving video authorization. Also made invalid per-group pedagogy non-blocking (quota/auth still stop), preserved the newly generated main context for scene creation, and tightened answer-target repair/format normalization. Formal DB and code remain unchanged until final test pass and actual B1 material review.

### 12/25 real-material follow-up (release remains gated)
- Ran criterion-based review of an existing approved B1 unit. All 27 contextual teaching cycles were explicitly reviewed (9 vocabulary, 8 constructions, 4 discourse, 6 synthesis); preserved 5 original exercise groups, 31 vocabulary entries, 8 constructions and 12 source lines. No fabricated source dialogue. Local provider drafts did not all pass; reviewer-corrected material is not described as fully automatic generation. Keep source, student work and private image/audio files out of repository.
- Verified 25 independent existing slide images, selected 24 for contextual reuse, generated and visually reviewed two genuinely missing scene images; all were read back from existing private storage. Both main and parallel scenes are different per cycle. All 28 preserved source/practice audio assets were read back. New Azure audio is incomplete (101/164 slots) because the teacher's temporary 350-request limit is exhausted; existing assets remain immutable and retry resumes only missing audio. No increase or bypass of quota. Read-only gate check confirms old 42501 "Rate cap" classification; the three existing teacher Edge adapters now distinguish that exact reason from unrelated permission failures. Added regression for actual permission-coded legacy rate cap. Existing SQL limits and permission rules unchanged.
- Tightened generated structure: canonical transfer block preserved; redundant parallel marker inside practice only removed when separate transfer exists, near duplicate question-answer pairs rejected. Provider regression 14/14. Long text with phrase aids and audio controls is paged at one source sentence on narrow screens and at most two within a conservative length on larger screens; no source deleted. Generic five-module 157-screen regression passed after this adjustment.
- Remains: verify final actual-material layout with source audio controls, all new audio, final CI, then deploy narrow approved changes and store separate revised version only after complete validation.
