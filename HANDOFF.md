# 華語通通通｜02 學生自學與學習評量交接
日期：2026-12-16（臺灣）。整合分支：`fix/huayu-dec16-study-assessment`。基底：`2a6279b33235`（main、PR #44）。本階段沒有合併主分支、沒有部署或更動正式 Supabase，亦未呼叫付費 API。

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

**範圍**：在原交接版 `e6184ce86c7e` 之上分項修正。評量音檔預設 OpenAI，自學仍由教師使用 Azure。這不是部署紀錄：正式站、正式資料庫和舊素材不變，沒有呼叫正式付費 API。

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
依[雙人對話命題與語音驗收](huayu-tongtongtong/ASSESSMENT_DIALOGUE_GUIDE.md)使用臺灣華語。雙人題一男一女、同角色固定聲線；姓名及性別標記不朗讀。評量端使用獨立解析，僅套用到情境／對話，提問、選項、獨白及自學 Azure 不變。既有核准音檔不自動覆蓋。已通過 3 個本機解析測試（`node --test huayu-tongtongtong/tests/assessment-dialogue-authoring.test.mjs`），尚未以正式 OpenAI Realtime 試聽，不能把解析測試視為口音驗收。
