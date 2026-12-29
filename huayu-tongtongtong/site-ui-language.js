/* Original scoped UI locale support. Never translate learning content, answers, or generated texts. */
(function () {
  'use strict';
  const messages = {
  "zh-Hant": {
    "r99ManagementTitle": "教材與班級管理",
    "r99ManagementIntro": "從既有教材直接開始",
    "r99MaterialTitle": "教材庫",
    "r99MaterialHint": "開啟、複製、編輯教材",
    "r99CourseTitle": "課程管理",
    "r99CourseHint": "核准版本、班級發放",
    "r99AccountTitle": "班級與學生",
    "r99AccountHint": "名冊、座號、學生入口",
    "loginLandingTitle": "登入與示範",
    "loginLandingIntro": "建立互動簡報、自學與評量活動。",
    "loginDemoIntro": "免帳號體驗完整簡報、自學與 20 題評量。",
    "loginDemoCTA": "免登入體驗",
    "loginStudentIntro": "使用老師提供的帳號與密碼，進入課程或接續進度。",
    "loginStudentCTA": "學生登入｜我的課程",
    "loginStudentHelp": "找不到連結或帳密，請洽任課老師。",
    "guideDesignHelp": "設計理念與使用說明",
    "guideHelp": "使用說明",
    "teacherPreviewNotice": "教師預覽 · 不儲存進度或上傳任何資料。",
    "returnTeacherPreview": "回教師工作台",
    "examQuickPreviewNote": "可跳題檢視，不記錄作答、不模擬計時。",
    "uiInstruction14": "文字簡報可先編修、預覽和暫存。一次只處理你選擇的階段，每批最多生成 3 組新圖；已有圖片不覆蓋。",
    "uiInstruction13": "先核對目標，再選適合的教學法。簡報依教材完整度與各單元 3P 規劃，不限制授課時間或分堂。",
    "uiInstruction12": "備課草稿可先依本課原文核對詞彙分級；核准後可再開啟完整覆蓋分析。",
    "uiInstruction11": "從備課定級、課中句內色標、無輔助評量，到 Can-do 達標與補救，都對齊同一套分級。",
    "uiInstruction10": "完成後不會自動上傳這些文字或錄音；已交給老師的作答不受影響。",
    "uiInstruction9": "錄音完成。可回放、重錄或刪除。",
    "uiInstruction8": "這是教師核准音檔。慢速不會生成新音檔。",
    "uiInstruction7": "這一段未提供音檔，可以先讀文字。",
    "uiInstruction6": "這份活動目前只提供練習。若需要完整課文、生詞及學習路徑，請老師確認並發放含教材的自學版本。",
    "uiInstruction5": "正在確認上次學習位置…",
    "uiInstruction4": "可以切到「跟著教材學」，閱讀本課或完成教材內的小練習。",
    "uiInstruction3": "目前沒有另派的練習",
    "uiInstruction2": "交卷後不能修改作答。確認送出後，才會將答案和錄音交給老師。",
    "guestSubmitNotice": "交卷後不能修改作答。本次只供示範，不會上傳作答或錄音。",
    "materialLibraryHint": "教材和備課草稿",
    "courseLibraryHint": "已核准、可發放的版本",
    "uiInstruction1": "點 ▶ 聽這一句。沒有音檔時可以先讀。",
    "studentLoginIntro": "請使用老師發給你的固定學生帳號與密碼。班級 QR Code 只提供活動入口。",
    "teacherLoginIntro": "從教材、教學目標出發，建立互動簡報、自學與評量活動。",
    "guestKicker": "免登入體驗",
    "guestIntro": "不需帳號，直接體驗同一課的完整版簡報、完整版自學與 20 題學習評量。全程使用內建範例，不寫入正式資料。",
    "studentKicker": "學生由此進",
    "studentGuideIntro": "使用老師提供的固定帳號與密碼，直接查看所有已開放的單元。",
    "studentGuide1": "使用老師提供的固定學生帳號與密碼登入「我的課程」。",
    "studentGuide2": "班級 QR Code 或連結只提供活動入口，不取代學生登入。依老師指示使用同一組帳密。",
    "studentGuide3": "已完成或暫存的活動，可用同一組帳密回到「我的課程」接續。",
    "studentGuideHelp": "找不到連結或 QR Code，請直接問任課老師。",
    "courseHomeIntro": "選擇班級及單元，開始或接續自學、評量。完成後可以查看回饋及重複練習。",
    "backMyCourses": "← 回我的課程",
    "studentLogout": "登出學生",
    "language": "介面語言",
    "scope": "介面提供五語導覽與核心操作；教材、試題、教師自訂內容及尚未翻譯的進階訊息保留原文。",
    "tagline": "一份教材，串起教與學",
    "footer": "以教學目標串連備課、自學與評量",
    "about": "關於與資料來源",
    "home": "返回平台",
    "title": "關於華語通通通",
    "creditHeading": "平台聲明",
    "credit": "本平台不代表官方認證或背書。",
    "purposeHeading": "平台用途",
    "purpose": "教師提供教材並設定程度，AI 協助設計簡報、自學與評量；教師可審閱、修訂及核准。此處的模擬評量並非華測會官方試題。",
    "tbclHeading": "TBCL 資料來源與使用",
    "tbcl": "本平台載入國家教育研究院《TBCL華語文詞表2026修訂版》主詞表第 1–5 級及《臺灣華語文能力基準語法點表》（112-01-04）。原站列明兩項資料採 CC BY 授權。本站將資料轉為機讀 JSON，保留原序號等資訊，未納入詞綴與延伸詞附錄；不代表所有原始資源都採同一授權。詞彙與語法點用於級別檢核、補充建議、活動設計與分析。",
    "source": "國教院資料下載與授權",
    "notice": "2026 詞表修訂公告",
    "tocfl": "華語文能力測驗官方網站",
    "privacyHeading": "教材權利與資料隱私",
    "privacy": "教師應確認教材及上傳媒體有權使用。練習作答、錄音與成績屬學習紀錄，須由獲授權的學生與教師依班級權限使用；匿名即時問答請勿填入可辨識個人的資訊。如對學習紀錄有疑問，請洽任課教師。本頁為使用說明，不取代法律聲明。",
    "teacher": "教師登入",
    "student": "學生登入",
    "email": "電子郵件",
    "studentID": "學生代號",
    "password": "密碼",
    "login": "登入",
    "teacherAccount": "教師帳號登入",
    "myCourses": "我的課程",
    "learnMode": "跟著教材學",
    "practiceMode": "動手練習",
    "dictionary": "查辭典 ↗",
    "saveExit": "暫存並離開",
    "classAssessment": "課堂評量",
    "notOfficial": "非華語文能力測驗正式模擬卷",
    "oneQuestion": "每次只顯示一題。",
    "forwardOnly": "確認本題後不能回頭修改；交卷後才能看成績與答案。已確認的題目會儲存，下次可接續。",
    "previewOnly": "這是教師預覽，可返回檢查，不會儲存作答。",
    "startAssessment": "開始評量",
    "resumeAssessment": "開始／接續評量",
    "previousQuestion": "上一題",
    "nextQuestion": "下一題",
    "nextStep": "下一步",
    "confirmNext": "確認本題，前往下一題",
    "confirmSubmit": "確認本題，準備交卷",
    "reviewPractice": "查看本次練習",
    "reviewSubmit": "檢查並交卷",
    "cannotChange": "確認後不能更改本題作答。",
    "reviewVocabulary": "詞句練習與複習",
    "startVocabulary": "開始詞句練習",
    "reviewMistakes": "不熟／常錯詞句複習",
    "reviewPreview": "教師預覽不計入學生紀錄。",
    "reviewUnavailable": "目前未取得練習紀錄，不能判定待加強項目。",
    "reviewNextStep": "建議先複習最近一次答錯或自評不熟的詞句。",
    "reviewNoPending": "目前已同步的紀錄沒有待複習項目；仍可自由練習。",
    "reviewWords": "詞彙",
    "reviewStructures": "句型構式",
    "reviewExerciseCount": "待複習練習",
    "listenPrompt": "播放／重聽",
    "journeySourceBook": "教材詞彙",
    "journeySourceBookSupplement": "教材補充詞彙",
    "journeySourceTbclSupplement": "TBCL 補充"
  },
  "en": {
    "r99ManagementTitle": "Materials and class management",
    "r99ManagementIntro": "Start with existing materials",
    "r99MaterialTitle": "Material library",
    "r99MaterialHint": "Open, copy, edit materials",
    "r99CourseTitle": "Course management",
    "r99CourseHint": "Approved versions and class release",
    "r99AccountTitle": "Classes and students",
    "r99AccountHint": "Roster, seat numbers, student access",
    "loginLandingTitle": "Sign in & demo",
    "loginLandingIntro": "Create interactive slides, self-study lessons and assessments.",
    "loginDemoIntro": "Try the complete slides, self-study and 20-question assessment without an account.",
    "loginDemoCTA": "Try without signing in",
    "loginStudentIntro": "Use the account and password provided by your teacher to enter a course or resume your progress.",
    "loginStudentCTA": "Student sign-in · My courses",
    "loginStudentHelp": "If you cannot find your link or login details, ask your teacher.",
    "guideDesignHelp": "Design & user guide",
    "guideHelp": "Instructions",
    "teacherPreviewNotice": "Teacher preview · no progress is saved or data uploaded.",
    "returnTeacherPreview": "Return to teacher workspace",
    "examQuickPreviewNote": "Jump to any question. No answers are saved and no exam timer runs.",
    "uiInstruction14": "Edit, preview and save text slides first. Only the selected phase is processed; up to three new image groups per batch. Existing images are retained.",
    "uiInstruction13": "Check the objectives, then choose a teaching method. Slides cover the verified material through each 3P cycle, without scheduled duration or lesson divisions.",
    "uiInstruction12": "Check vocabulary levels against the lesson source. After approval, open the complete coverage analysis.",
    "uiInstruction11": "Level setting, classroom highlighting, unaided assessment, Can-do achievement and support use the same scale.",
    "uiInstruction10": "Finishing does not automatically upload this text or recording. Previously submitted work is unaffected.",
    "uiInstruction9": "Recording complete. You can play it back, record again, or delete it.",
    "uiInstruction8": "This audio is approved by your teacher. Slow playback does not generate new audio.",
    "uiInstruction7": "No audio is available for this section. You can read the text first.",
    "uiInstruction6": "This activity currently includes practice only. Ask your teacher for a self-study version with the text, vocabulary and learning path.",
    "uiInstruction5": "Checking your last learning position…",
    "uiInstruction4": "Switch to Learn with the materials to read this lesson or complete its short exercises.",
    "uiInstruction3": "No additional practice assigned",
    "uiInstruction2": "Answers cannot be changed after submission. Confirm submission to send your answers and recordings to your teacher.",
    "guestSubmitNotice": "Answers cannot be changed after submission. This is a demo: your answers and recordings will not be uploaded.",
    "materialLibraryHint": "Materials and lesson drafts",
    "courseLibraryHint": "Approved versions for release",
    "uiInstruction1": "Tap ▶ to listen to this sentence. If audio is unavailable, read it first.",
    "studentLoginIntro": "Use the fixed student ID and password provided by your teacher. The class QR code is only an activity entry link.",
    "teacherLoginIntro": "Create interactive slides, self-study lessons and assessments from your teaching materials and objectives.",
    "guestKicker": "Try without signing in",
    "guestIntro": "Try a full lesson deck, complete self-study and a 20-question assessment without an account. Built-in examples only; no live records are saved.",
    "studentKicker": "Student access",
    "studentGuideIntro": "Use your teacher-provided fixed ID and password to view every available unit.",
    "studentGuide1": "Sign in to My courses with the fixed student ID and password from your teacher.",
    "studentGuide2": "Class QR codes and links open activities; they do not replace student sign-in. Use the same credentials as directed by your teacher.",
    "studentGuide3": "Use the same credentials to return to My courses and continue saved activities or revisit completed ones.",
    "studentGuideHelp": "If you cannot find a link or QR code, ask your teacher.",
    "courseHomeIntro": "Choose your class and unit to start or resume learning and assessment. Review feedback or practice again after completion.",
    "backMyCourses": "← My courses",
    "studentLogout": "Sign out",
    "language": "Interface language",
    "scope": "Five-language navigation and core controls. Materials, questions, teacher-entered content and untranslated advanced messages keep their original language.",
    "tagline": "One set of materials, connecting teaching and learning",
    "footer": "Connect lesson planning, self-study and assessment through learning goals",
    "about": "About & sources",
    "home": "Return to platform",
    "title": "About All-in-One Mandarin",
    "creditHeading": "Platform notice",
    "credit": "No official certification or endorsement is implied.",
    "purposeHeading": "Purpose",
    "purpose": "Teachers provide materials and select the level. AI assists in designing slides, self-study and assessment; teachers can review, revise and approve them. Practice assessments are not official TOCFL test items.",
    "tbclHeading": "TBCL data and use",
    "tbcl": "This platform loads levels 1–5 of NAER’s TBCL Chinese Word List, 2026 revision, and the TBCL Grammar Points List (2023-01-04). The source lists both resources under CC BY. The platform converts the data into machine-readable JSON, retaining entry numbers and related information; the affix and extended-word appendices are excluded. Other resources may have different terms. The lists support level checks, suggestions, activity design and analysis.",
    "source": "NAER downloads and licensing",
    "notice": "2026 word list revision announcement",
    "tocfl": "Official TOCFL website",
    "privacyHeading": "Material rights and privacy",
    "privacy": "Teachers should ensure they have permission to use materials and uploaded media. Practice answers, recordings and scores are learning records and should be accessed only by authorized learners and teachers within the class. Do not enter personally identifiable information in anonymous live responses. For questions about learning records, please contact your teacher. This page is a usage guide, not a substitute for a legal notice.",
    "teacher": "Teacher sign-in",
    "student": "Student sign-in",
    "email": "Email",
    "studentID": "Student ID",
    "password": "Password",
    "login": "Sign in",
    "teacherAccount": "Sign in as teacher",
    "myCourses": "My courses",
    "learnMode": "Learn with the materials",
    "practiceMode": "Practice",
    "dictionary": "Dictionary ↗",
    "saveExit": "Save and exit",
    "classAssessment": "Classroom assessment",
    "notOfficial": "Not an official TOCFL practice paper",
    "oneQuestion": "Only one question is shown at a time.",
    "forwardOnly": "Once you confirm this answer, you cannot go back and change it. Scores and correct answers are available after submission. Confirmed answers are saved so you can resume later.",
    "previewOnly": "This is a teacher preview. You can go back to review; answers are not saved.",
    "startAssessment": "Start assessment",
    "resumeAssessment": "Start / resume assessment",
    "previousQuestion": "Previous question",
    "nextQuestion": "Next question",
    "nextStep": "Next step",
    "confirmNext": "Confirm and continue",
    "confirmSubmit": "Confirm and prepare to submit",
    "reviewPractice": "Review this practice",
    "reviewSubmit": "Review and submit",
    "cannotChange": "You cannot change this answer after confirming.",
    "reviewVocabulary": "Vocabulary and sentence review",
    "startVocabulary": "Start vocabulary and sentence practice",
    "reviewMistakes": "Review unfamiliar / frequently missed items",
    "reviewPreview": "Teacher preview does not count toward student records.",
    "reviewUnavailable": "Practice records are unavailable; review needs cannot be determined.",
    "reviewNextStep": "Start by reviewing items last answered incorrectly or marked unfamiliar.",
    "reviewNoPending": "No pending review items in synced records. You can still practice freely.",
    "reviewWords": "Vocabulary",
    "reviewStructures": "Sentence patterns",
    "reviewExerciseCount": "Practice items to review",
    "listenPrompt": "Play / replay",
    "journeySourceBook": "Textbook vocabulary",
    "journeySourceBookSupplement": "Textbook supplementary vocabulary",
    "journeySourceTbclSupplement": "TBCL supplement"
  },
  "vi": {
    "r99ManagementTitle": "Quản lý tài liệu và lớp học",
    "r99ManagementIntro": "Bắt đầu từ tài liệu hiện có",
    "r99MaterialTitle": "Kho tài liệu",
    "r99MaterialHint": "Mở, sao chép, chỉnh sửa tài liệu",
    "r99CourseTitle": "Quản lý khóa học",
    "r99CourseHint": "Bản đã duyệt và phát cho lớp",
    "r99AccountTitle": "Lớp và học viên",
    "r99AccountHint": "Danh sách, số báo danh, lối vào",
    "loginLandingTitle": "Đăng nhập và trải nghiệm",
    "loginLandingIntro": "Tạo bài trình chiếu tương tác, bài tự học và hoạt động đánh giá.",
    "loginDemoIntro": "Trải nghiệm đầy đủ bài trình chiếu, bài tự học và bài đánh giá 20 câu mà không cần tài khoản.",
    "loginDemoCTA": "Trải nghiệm không đăng nhập",
    "loginStudentIntro": "Dùng tài khoản và mật khẩu do giáo viên cung cấp để vào khóa học hoặc tiếp tục tiến độ học tập.",
    "loginStudentCTA": "Đăng nhập học viên · Khóa học của tôi",
    "loginStudentHelp": "Nếu không tìm thấy liên kết hoặc thông tin đăng nhập, hãy hỏi giáo viên.",
    "guideDesignHelp": "Thiết kế và hướng dẫn",
    "guideHelp": "Hướng dẫn sử dụng",
    "teacherPreviewNotice": "Giáo viên xem trước · không lưu tiến độ hay tải dữ liệu lên.",
    "returnTeacherPreview": "Về không gian giáo viên",
    "examQuickPreviewNote": "Có thể chuyển đến bất kỳ câu nào. Không lưu câu trả lời và không tính giờ thi.",
    "uiInstruction14": "Chỉnh sửa, xem trước và lưu bản nháp văn bản trước. Chỉ xử lý giai đoạn được chọn, tối đa 3 nhóm ảnh mới mỗi đợt. Không ghi đè ảnh hiện có.",
    "uiInstruction13": "Kiểm tra mục tiêu rồi chọn phương pháp giảng dạy. Slide bao quát tài liệu đã xác nhận theo từng chu trình 3P, không ấn định thời lượng hay chia buổi học.",
    "uiInstruction12": "Kiểm tra trình độ từ vựng theo văn bản gốc; sau khi duyệt, mở phân tích độ bao phủ đầy đủ.",
    "uiInstruction11": "Xác định trình độ, đánh dấu trên lớp, đánh giá không trợ giúp, mục tiêu Can-do và ôn bổ sung đều dùng cùng một thang.",
    "uiInstruction10": "Hoàn thành không tự động tải văn bản hoặc bản ghi âm lên. Bài đã nộp không bị ảnh hưởng.",
    "uiInstruction9": "Đã ghi âm xong. Bạn có thể nghe lại, ghi lại hoặc xóa.",
    "uiInstruction8": "Đây là âm thanh đã được giáo viên duyệt. Phát chậm không tạo âm thanh mới.",
    "uiInstruction7": "Phần này không có âm thanh. Bạn có thể đọc văn bản trước.",
    "uiInstruction6": "Hoạt động này hiện chỉ có bài luyện tập. Hãy nhờ giáo viên phát hành bản tự học có đầy đủ bài khóa, từ vựng và lộ trình.",
    "uiInstruction5": "Đang kiểm tra vị trí học lần trước…",
    "uiInstruction4": "Chuyển sang Học theo tài liệu để đọc bài hoặc hoàn thành các bài luyện tập ngắn.",
    "uiInstruction3": "Chưa có bài luyện tập bổ sung",
    "uiInstruction2": "Không thể sửa câu trả lời sau khi nộp. Xác nhận nộp để gửi câu trả lời và bản ghi âm cho giáo viên.",
    "guestSubmitNotice": "Không thể sửa câu trả lời sau khi nộp. Đây là bản trải nghiệm: câu trả lời và bản ghi âm sẽ không được tải lên.",
    "materialLibraryHint": "Tài liệu và bản nháp bài dạy",
    "courseLibraryHint": "Phiên bản đã duyệt, sẵn sàng giao",
    "uiInstruction1": "Nhấn ▶ để nghe câu này. Nếu không có âm thanh, hãy đọc trước.",
    "studentLoginIntro": "Hãy dùng mã học viên và mật khẩu cố định do giáo viên cung cấp. Mã QR của lớp chỉ là lối vào hoạt động.",
    "teacherLoginIntro": "Tạo bài trình chiếu tương tác, bài tự học và đánh giá từ tài liệu và mục tiêu giảng dạy.",
    "guestKicker": "Trải nghiệm không cần đăng nhập",
    "guestIntro": "Trải nghiệm bài trình chiếu đầy đủ, bài tự học và bài đánh giá 20 câu mà không cần tài khoản. Chỉ dùng ví dụ có sẵn, không lưu dữ liệu thật.",
    "studentKicker": "Lối vào học viên",
    "studentGuideIntro": "Dùng mã học viên và mật khẩu cố định do giáo viên cung cấp để xem tất cả bài đã mở.",
    "studentGuide1": "Đăng nhập vào Khóa học của tôi bằng mã học viên và mật khẩu cố định do giáo viên cung cấp.",
    "studentGuide2": "Mã QR hoặc liên kết của lớp chỉ mở hoạt động, không thay thế đăng nhập. Dùng cùng thông tin đăng nhập theo hướng dẫn của giáo viên.",
    "studentGuide3": "Dùng cùng thông tin đăng nhập để quay lại Khóa học của tôi, tiếp tục hoạt động đã lưu hoặc xem lại hoạt động đã hoàn thành.",
    "studentGuideHelp": "Nếu không tìm thấy liên kết hoặc mã QR, hãy hỏi giáo viên.",
    "courseHomeIntro": "Chọn lớp và bài để bắt đầu hoặc tiếp tục tự học và đánh giá. Sau khi hoàn thành, xem phản hồi hoặc luyện tập lại.",
    "backMyCourses": "← Khóa học của tôi",
    "studentLogout": "Đăng xuất",
    "language": "Ngôn ngữ giao diện",
    "scope": "Điều hướng và thao tác chính có năm ngôn ngữ. Tài liệu, câu hỏi, nội dung giáo viên nhập và thông báo nâng cao chưa dịch giữ nguyên bản.",
    "tagline": "Một bộ tài liệu, kết nối việc dạy và học",
    "footer": "Kết nối soạn bài, tự học và đánh giá theo mục tiêu học tập",
    "about": "Giới thiệu và nguồn dữ liệu",
    "home": "Quay lại nền tảng",
    "title": "Giới thiệu All-in-One Mandarin",
    "creditHeading": "Thông báo về nền tảng",
    "credit": "Không hàm ý chứng nhận hay bảo trợ chính thức.",
    "purposeHeading": "Mục đích",
    "purpose": "Giáo viên cung cấp tài liệu và xác định trình độ. AI hỗ trợ thiết kế bài trình chiếu, tự học và đánh giá; giáo viên có thể xem xét, chỉnh sửa và phê duyệt. Bài đánh giá mô phỏng không phải đề thi TOCFL chính thức.",
    "tbclHeading": "Nguồn và cách sử dụng TBCL",
    "tbcl": "Nền tảng sử dụng danh mục từ vựng TBCL bản sửa đổi 2026 (cấp 1–5) và bảng điểm ngữ pháp TBCL (04/01/2023) của NAER. Nguồn công bố hai tài nguyên này theo CC BY. Dữ liệu được chuyển thành JSON, giữ số mục và thông tin liên quan, không gồm phụ lục phụ tố và từ mở rộng. Các tài nguyên khác có thể có điều khoản khác. Danh mục hỗ trợ kiểm tra trình độ, gợi ý bổ sung, thiết kế hoạt động và phân tích.",
    "source": "Tải dữ liệu và giấy phép NAER",
    "notice": "Thông báo sửa đổi danh mục từ 2026",
    "tocfl": "Trang TOCFL chính thức",
    "privacyHeading": "Quyền sử dụng tài liệu và quyền riêng tư",
    "privacy": "Giáo viên cần xác nhận quyền sử dụng tài liệu và phương tiện đã tải lên. Câu trả lời, bản ghi âm và điểm số là hồ sơ học tập; chỉ học viên và giáo viên được cấp quyền trong lớp nên truy cập. Không nhập thông tin nhận dạng cá nhân khi trả lời trực tiếp ẩn danh. Nếu có thắc mắc về hồ sơ học tập, vui lòng liên hệ giáo viên phụ trách. Trang này là hướng dẫn sử dụng, không thay thế thông báo pháp lý.",
    "teacher": "Đăng nhập giáo viên",
    "student": "Đăng nhập học viên",
    "email": "Email",
    "studentID": "Mã học viên",
    "password": "Mật khẩu",
    "login": "Đăng nhập",
    "teacherAccount": "Đăng nhập bằng tài khoản giáo viên",
    "myCourses": "Khóa học của tôi",
    "learnMode": "Học theo tài liệu",
    "practiceMode": "Luyện tập",
    "dictionary": "Tra từ điển ↗",
    "saveExit": "Lưu và thoát",
    "classAssessment": "Đánh giá trên lớp",
    "notOfficial": "Không phải đề thi thử TOCFL chính thức",
    "oneQuestion": "Mỗi lần chỉ hiển thị một câu hỏi.",
    "forwardOnly": "Sau khi xác nhận, bạn không thể quay lại sửa câu trả lời. Bạn xem điểm và đáp án đúng sau khi nộp bài. Câu đã xác nhận được lưu để lần sau làm tiếp.",
    "previewOnly": "Đây là bản xem trước dành cho giáo viên. Bạn có thể quay lại kiểm tra; câu trả lời không được lưu.",
    "startAssessment": "Bắt đầu đánh giá",
    "resumeAssessment": "Bắt đầu / tiếp tục đánh giá",
    "previousQuestion": "Câu trước",
    "nextQuestion": "Câu tiếp theo",
    "nextStep": "Bước tiếp theo",
    "confirmNext": "Xác nhận và tiếp tục",
    "confirmSubmit": "Xác nhận và chuẩn bị nộp bài",
    "reviewPractice": "Xem lại lần luyện tập này",
    "reviewSubmit": "Kiểm tra và nộp bài",
    "cannotChange": "Không thể sửa câu trả lời sau khi xác nhận.",
    "reviewVocabulary": "Luyện tập và ôn tập từ, câu",
    "startVocabulary": "Bắt đầu luyện từ và câu",
    "reviewMistakes": "Ôn từ chưa quen / thường sai",
    "reviewPreview": "Bản xem trước của giáo viên không tính vào hồ sơ học viên.",
    "reviewUnavailable": "Chưa lấy được hồ sơ luyện tập; chưa thể xác định mục cần ôn.",
    "reviewNextStep": "Hãy ôn trước những mục vừa trả lời sai hoặc tự đánh dấu chưa quen.",
    "reviewNoPending": "Hồ sơ đã đồng bộ không có mục cần ôn; vẫn có thể tự do luyện tập.",
    "reviewWords": "Từ vựng",
    "reviewStructures": "Cấu trúc câu",
    "reviewExerciseCount": "Bài tập cần ôn",
    "listenPrompt": "Phát / nghe lại",
    "journeySourceBook": "Từ vựng tài liệu",
    "journeySourceBookSupplement": "Từ vựng bổ sung trong tài liệu",
    "journeySourceTbclSupplement": "Bổ sung TBCL"
  },
  "id": {
    "r99ManagementTitle": "Pengelolaan materi dan kelas",
    "r99ManagementIntro": "Mulai dari materi yang ada",
    "r99MaterialTitle": "Pustaka materi",
    "r99MaterialHint": "Buka, salin, edit materi",
    "r99CourseTitle": "Pengelolaan kursus",
    "r99CourseHint": "Versi disetujui dan pembagian kelas",
    "r99AccountTitle": "Kelas dan siswa",
    "r99AccountHint": "Daftar, nomor kursi, akses siswa",
    "loginLandingTitle": "Masuk & demo",
    "loginLandingIntro": "Buat slide interaktif, kegiatan belajar mandiri, dan penilaian.",
    "loginDemoIntro": "Coba slide lengkap, belajar mandiri, dan penilaian 20 soal tanpa akun.",
    "loginDemoCTA": "Coba tanpa masuk",
    "loginStudentIntro": "Gunakan akun dan kata sandi dari guru untuk membuka kursus atau melanjutkan progres.",
    "loginStudentCTA": "Masuk siswa · Kursus saya",
    "loginStudentHelp": "Jika tautan atau informasi login tidak ditemukan, hubungi guru.",
    "guideDesignHelp": "Desain dan panduan",
    "guideHelp": "Petunjuk penggunaan",
    "teacherPreviewNotice": "Pratinjau guru · tidak menyimpan progres atau mengunggah data.",
    "returnTeacherPreview": "Kembali ke ruang kerja guru",
    "examQuickPreviewNote": "Lompat ke soal mana pun. Jawaban tidak disimpan dan waktu ujian tidak berjalan.",
    "uiInstruction14": "Edit, pratinjau, dan simpan draf slide teks dahulu. Hanya tahap yang dipilih diproses, maksimal tiga kelompok gambar baru per batch. Gambar lama tidak ditimpa.",
    "uiInstruction13": "Periksa tujuan, lalu pilih metode pengajaran. Slide mencakup materi terverifikasi melalui setiap siklus 3P, tanpa batas durasi atau pembagian sesi.",
    "uiInstruction12": "Periksa level kosakata berdasarkan teks asli. Setelah disetujui, buka analisis cakupan lengkap.",
    "uiInstruction11": "Penentuan level, penandaan di kelas, penilaian tanpa bantuan, target Can-do, dan remediasi menggunakan skala yang sama.",
    "uiInstruction10": "Menyelesaikan latihan tidak otomatis mengunggah teks atau rekaman. Jawaban yang telah dikirim tetap utuh.",
    "uiInstruction9": "Perekaman selesai. Anda dapat memutar ulang, merekam ulang, atau menghapusnya.",
    "uiInstruction8": "Audio ini disetujui guru. Pemutaran lambat tidak menghasilkan audio baru.",
    "uiInstruction7": "Tidak ada audio untuk bagian ini. Anda dapat membaca teks dahulu.",
    "uiInstruction6": "Aktivitas ini hanya berisi latihan. Minta guru memberikan versi belajar mandiri dengan teks, kosakata, dan jalur belajar.",
    "uiInstruction5": "Memeriksa posisi belajar terakhir…",
    "uiInstruction4": "Pindah ke Belajar dengan materi untuk membaca pelajaran atau menyelesaikan latihan singkat.",
    "uiInstruction3": "Belum ada latihan tambahan",
    "uiInstruction2": "Jawaban tidak dapat diubah setelah dikirim. Konfirmasikan pengiriman untuk mengirim jawaban dan rekaman kepada guru.",
    "guestSubmitNotice": "Jawaban tidak dapat diubah setelah dikirim. Ini hanya demo: jawaban dan rekaman tidak akan diunggah.",
    "materialLibraryHint": "Materi dan draf pelajaran",
    "courseLibraryHint": "Versi disetujui, siap dibagikan",
    "uiInstruction1": "Ketuk ▶ untuk mendengarkan kalimat ini. Jika audio tidak tersedia, bacalah dahulu.",
    "studentLoginIntro": "Gunakan ID siswa dan kata sandi tetap yang diberikan guru. Kode QR kelas hanya merupakan tautan masuk aktivitas.",
    "teacherLoginIntro": "Buat slide interaktif, kegiatan belajar mandiri, dan penilaian dari materi serta tujuan pengajaran.",
    "guestKicker": "Coba tanpa masuk",
    "guestIntro": "Coba slide lengkap, belajar mandiri, dan penilaian 20 soal tanpa akun. Hanya memakai contoh bawaan; tidak menyimpan data resmi.",
    "studentKicker": "Akses siswa",
    "studentGuideIntro": "Gunakan ID dan kata sandi tetap dari guru untuk melihat semua unit yang tersedia.",
    "studentGuide1": "Masuk ke Kursus saya dengan ID siswa dan kata sandi tetap dari guru.",
    "studentGuide2": "Kode QR atau tautan kelas hanya membuka aktivitas, bukan menggantikan proses masuk. Gunakan kredensial yang sama sesuai petunjuk guru.",
    "studentGuide3": "Gunakan kredensial yang sama untuk kembali ke Kursus saya, melanjutkan aktivitas tersimpan, atau meninjau aktivitas yang selesai.",
    "studentGuideHelp": "Jika tautan atau kode QR tidak ditemukan, tanyakan kepada guru.",
    "courseHomeIntro": "Pilih kelas dan unit untuk memulai atau melanjutkan belajar dan penilaian. Setelah selesai, lihat umpan balik atau berlatih lagi.",
    "backMyCourses": "← Kursus saya",
    "studentLogout": "Keluar",
    "language": "Bahasa antarmuka",
    "scope": "Navigasi dan kontrol utama tersedia dalam lima bahasa. Materi, soal, konten guru, dan pesan lanjutan yang belum diterjemahkan tetap dalam bahasa asli.",
    "tagline": "Satu set materi, menghubungkan pengajaran dan pembelajaran",
    "footer": "Hubungkan persiapan pelajaran, belajar mandiri, dan penilaian dengan tujuan belajar",
    "about": "Tentang & sumber",
    "home": "Kembali ke platform",
    "title": "Tentang All-in-One Mandarin",
    "creditHeading": "Pemberitahuan platform",
    "credit": "Tidak menyiratkan sertifikasi atau dukungan resmi.",
    "purposeHeading": "Tujuan",
    "purpose": "Guru menyediakan materi dan memilih tingkat. AI membantu merancang slide, belajar mandiri, dan penilaian; guru dapat meninjau, merevisi, dan menyetujuinya. Penilaian simulasi bukan soal resmi TOCFL.",
    "tbclHeading": "Data dan penggunaan TBCL",
    "tbcl": "Platform memuat daftar kosakata TBCL revisi 2026 tingkat 1–5 dan daftar tata bahasa TBCL (4 Januari 2023) dari NAER. Sumber mencantumkan lisensi CC BY untuk keduanya. Data dikonversi ke JSON dengan mempertahankan nomor entri dan informasi terkait, tanpa lampiran afiks dan kosakata tambahan. Sumber lain mungkin memiliki ketentuan berbeda. Daftar digunakan untuk pemeriksaan tingkat, saran, desain kegiatan, dan analisis.",
    "source": "Unduhan dan lisensi NAER",
    "notice": "Pengumuman revisi kosakata 2026",
    "tocfl": "Situs resmi TOCFL",
    "privacyHeading": "Hak materi dan privasi",
    "privacy": "Guru perlu memastikan izin penggunaan materi dan media yang diunggah. Jawaban latihan, rekaman, dan nilai adalah catatan pembelajaran; akses seharusnya hanya bagi siswa dan guru yang berwenang di kelas. Jangan masukkan informasi identitas pribadi dalam tanggapan langsung anonim. Jika ada pertanyaan tentang catatan pembelajaran, hubungi guru Anda. Halaman ini adalah panduan penggunaan, bukan pengganti pemberitahuan hukum.",
    "teacher": "Masuk guru",
    "student": "Masuk siswa",
    "email": "Email",
    "studentID": "ID siswa",
    "password": "Kata sandi",
    "login": "Masuk",
    "teacherAccount": "Masuk dengan akun guru",
    "myCourses": "Kursus saya",
    "learnMode": "Belajar dengan materi",
    "practiceMode": "Latihan",
    "dictionary": "Kamus ↗",
    "saveExit": "Simpan dan keluar",
    "classAssessment": "Penilaian kelas",
    "notOfficial": "Bukan soal simulasi resmi TOCFL",
    "oneQuestion": "Hanya satu soal ditampilkan setiap kali.",
    "forwardOnly": "Setelah mengonfirmasi jawaban, Anda tidak dapat kembali untuk mengubahnya. Nilai dan jawaban benar tersedia setelah pengumpulan. Jawaban yang dikonfirmasi disimpan agar dapat dilanjutkan nanti.",
    "previewOnly": "Ini adalah pratinjau guru. Anda dapat kembali untuk memeriksa; jawaban tidak disimpan.",
    "startAssessment": "Mulai penilaian",
    "resumeAssessment": "Mulai / lanjutkan penilaian",
    "previousQuestion": "Soal sebelumnya",
    "nextQuestion": "Soal berikutnya",
    "nextStep": "Langkah berikutnya",
    "confirmNext": "Konfirmasi dan lanjutkan",
    "confirmSubmit": "Konfirmasi dan siapkan pengumpulan",
    "reviewPractice": "Tinjau latihan ini",
    "reviewSubmit": "Periksa dan kumpulkan",
    "cannotChange": "Jawaban tidak dapat diubah setelah dikonfirmasi.",
    "reviewVocabulary": "Latihan dan ulasan kosakata serta kalimat",
    "startVocabulary": "Mulai latihan kosakata dan kalimat",
    "reviewMistakes": "Ulangi item yang belum dikuasai / sering salah",
    "reviewPreview": "Pratinjau guru tidak masuk ke catatan siswa.",
    "reviewUnavailable": "Catatan latihan belum tersedia; kebutuhan ulasan belum dapat ditentukan.",
    "reviewNextStep": "Mulai dengan mengulang item yang terakhir salah atau ditandai belum dikuasai.",
    "reviewNoPending": "Tidak ada item ulasan tertunda dalam catatan tersinkron; Anda tetap dapat berlatih bebas.",
    "reviewWords": "Kosakata",
    "reviewStructures": "Pola kalimat",
    "reviewExerciseCount": "Latihan untuk diulang",
    "listenPrompt": "Putar / putar ulang",
    "journeySourceBook": "Kosakata materi",
    "journeySourceBookSupplement": "Kosakata tambahan materi",
    "journeySourceTbclSupplement": "Tambahan TBCL"
  },
  "ja": {
    "r99ManagementTitle": "教材・クラス管理",
    "r99ManagementIntro": "既存教材から始める",
    "r99MaterialTitle": "教材ライブラリ",
    "r99MaterialHint": "教材を開く・複製・編集",
    "r99CourseTitle": "コース管理",
    "r99CourseHint": "承認済み版・クラスへの配布",
    "r99AccountTitle": "クラス・学習者",
    "r99AccountHint": "名簿・出席番号・学習者入口",
    "loginLandingTitle": "ログインとデモ",
    "loginLandingIntro": "インタラクティブなスライド、自習教材、評価活動を作成します。",
    "loginDemoIntro": "アカウントなしで完全版スライド、自習教材、20問の評価を体験できます。",
    "loginDemoCTA": "ログインせずに体験",
    "loginStudentIntro": "教師から配布されたアカウントとパスワードで、コースに入り、学習を続けられます。",
    "loginStudentCTA": "学習者ログイン・マイコース",
    "loginStudentHelp": "リンクやログイン情報が見つからない場合は、担当教師に確認してください。",
    "guideDesignHelp": "設計・利用ガイド",
    "guideHelp": "使用説明",
    "teacherPreviewNotice": "教師プレビュー・進捗の保存やデータのアップロードは行いません。",
    "returnTeacherPreview": "教師ワークスペースに戻る",
    "examQuickPreviewNote": "任意の問題を確認できます。解答は保存されず、試験時間の計測も行いません。",
    "uiInstruction14": "テキストのスライドを編集・プレビュー・一時保存できます。選択した段階のみ処理し、1回につき新しい画像は最大3組です。既存の画像は上書きしません。",
    "uiInstruction13": "目標を確認してから指導法を選びます。確認済み教材を各3Pサイクルで扱い、授業時間や回数は固定しません。",
    "uiInstruction12": "原文に基づいて語彙レベルを確認し、承認後に全体のカバー率分析を開けます。",
    "uiInstruction11": "レベル設定、授業での色分け、補助なしの評価、Can-do達成、補習は同じ尺度に沿います。",
    "uiInstruction10": "完了してもテキストや録音は自動送信されません。提出済みの解答には影響しません。",
    "uiInstruction9": "録音が完了しました。再生、再録音、削除ができます。",
    "uiInstruction8": "教師が承認した音声です。低速再生で新しい音声は生成されません。",
    "uiInstruction7": "この部分には音声がありません。先にテキストを読めます。",
    "uiInstruction6": "現在は練習のみです。本文、語彙、学習経路を含む自習版の配布を教師に依頼してください。",
    "uiInstruction5": "前回の学習位置を確認中…",
    "uiInstruction4": "「教材で学ぶ」に切り替えて、本文を読んだり小練習に取り組んだりできます。",
    "uiInstruction3": "追加練習はありません",
    "uiInstruction2": "提出後は解答を変更できません。提出を確認すると、解答と録音が教師に送信されます。",
    "guestSubmitNotice": "提出後は解答を変更できません。これはデモのため、解答と録音はアップロードされません。",
    "materialLibraryHint": "教材と授業準備の下書き",
    "courseLibraryHint": "承認済み・配布可能な版",
    "uiInstruction1": "▶を押してこの文を聞きます。音声がない場合は先に読んでください。",
    "studentLoginIntro": "教師から配布された固定の学習者IDとパスワードを使用してください。クラスのQRコードは活動への入口です。",
    "teacherLoginIntro": "教材と学習目標をもとに、インタラクティブなスライド、自習、評価活動を作成します。",
    "guestKicker": "ログイン不要の体験",
    "guestIntro": "アカウントなしで、1課分の完全版スライド、自習教材、20問の評価を体験できます。内蔵サンプルのみで、本番データは保存しません。",
    "studentKicker": "学習者入口",
    "studentGuideIntro": "教師から配布された固定IDとパスワードで、公開済みの単元を確認できます。",
    "studentGuide1": "教師から配布された固定の学習者IDとパスワードでマイコースにログインします。",
    "studentGuide2": "クラスのQRコードやリンクは活動への入口であり、ログインの代わりではありません。教師の指示に従い、同じ認証情報を使用してください。",
    "studentGuide3": "同じ認証情報でマイコースに戻り、保存済みの活動を続けたり、完了した活動を復習したりできます。",
    "studentGuideHelp": "リンクやQRコードが見つからない場合は、担当教師に確認してください。",
    "courseHomeIntro": "クラスと単元を選んで、自習や評価を開始・再開できます。完了後はフィードバックを確認したり、再練習したりできます。",
    "backMyCourses": "← マイコース",
    "studentLogout": "ログアウト",
    "language": "表示言語",
    "scope": "ナビゲーションと主要操作は5言語対応です。教材・問題・教師の入力内容・未翻訳の詳細メッセージは原文表示です。",
    "tagline": "一つの教材で、教えることと学ぶことをつなぐ",
    "footer": "学習目標に沿って授業準備・自習・評価をつなぐ",
    "about": "概要・資料出典",
    "home": "プラットフォームに戻る",
    "title": "All-in-One Mandarin について",
    "creditHeading": "プラットフォームについて",
    "credit": "公的認定・推奨を示すものではありません。",
    "purposeHeading": "目的",
    "purpose": "教師が教材を用意し、レベルを指定します。AI がスライド、自習、評価の設計を支援し、教師が確認・修正・承認できます。模擬評価は TOCFL の公式問題ではありません。",
    "tbclHeading": "TBCL データの出典と利用",
    "tbcl": "本サイトは国家教育研究院の TBCL 中国語語彙表2026改訂版の第1〜5級と TBCL 文法項目表（2023年1月4日）を使用しています。出典サイトでは両資料を CC BY としています。項目番号などを保持して機械可読の JSON に変換し、接辞・拡張語彙の付録を除外しています。他の資料には異なる利用条件があり得ます。レベル確認、補足提案、活動設計、分析に活用します。",
    "source": "国家教育研究院 ダウンロード・利用条件",
    "notice": "語彙表2026改訂のお知らせ",
    "tocfl": "TOCFL 公式サイト",
    "privacyHeading": "教材の権利とプライバシー",
    "privacy": "教師は教材とアップロードしたメディアの利用権限を確認してください。練習の回答・録音・成績は学習記録であり、授業の権限を持つ学習者と教師のみが利用すべきです。匿名のリアルタイム回答に個人を特定できる情報を入力しないでください。学習記録についてのご質問は、担当の教師にお問い合わせください。本ページは利用案内であり、法的通知に代わるものではありません。",
    "teacher": "教師ログイン",
    "student": "学習者ログイン",
    "email": "メールアドレス",
    "studentID": "学習者ID",
    "password": "パスワード",
    "login": "ログイン",
    "teacherAccount": "教師アカウントでログイン",
    "myCourses": "マイコース",
    "learnMode": "教材で学ぶ",
    "practiceMode": "練習する",
    "dictionary": "辞書を引く ↗",
    "saveExit": "保存して終了",
    "classAssessment": "授業内評価",
    "notOfficial": "TOCFL 公式模擬試験ではありません",
    "oneQuestion": "一度に一問ずつ表示します。",
    "forwardOnly": "回答を確定すると前に戻って変更できません。提出後に成績と正解を確認できます。確定済みの回答は保存され、次回続けられます。",
    "previewOnly": "教師用プレビューです。前の問題を確認できます。回答は保存されません。",
    "startAssessment": "評価を始める",
    "resumeAssessment": "評価を開始・再開",
    "previousQuestion": "前の問題",
    "nextQuestion": "次の問題",
    "nextStep": "次のステップ",
    "confirmNext": "確定して次へ",
    "confirmSubmit": "確定して提出準備",
    "reviewPractice": "今回の練習を確認",
    "reviewSubmit": "確認して提出",
    "cannotChange": "確定後はこの回答を変更できません。",
    "reviewVocabulary": "語彙・文の練習と復習",
    "startVocabulary": "語彙・文の練習を始める",
    "reviewMistakes": "未習得・よく間違える項目の復習",
    "reviewPreview": "教師プレビューは学習記録に含まれません。",
    "reviewUnavailable": "練習記録を取得できないため、復習項目を判断できません。",
    "reviewNextStep": "直近で誤答した項目や未習得と自己評価した項目から復習しましょう。",
    "reviewNoPending": "同期済み記録に復習項目はありません。自由に練習できます。",
    "reviewWords": "語彙",
    "reviewStructures": "文型",
    "reviewExerciseCount": "要復習の練習",
    "listenPrompt": "再生・再聴取",
    "journeySourceBook": "教材語彙",
    "journeySourceBookSupplement": "教材の補足語彙",
    "journeySourceTbclSupplement": "TBCL補足"
  }
};
  const supported = Object.keys(messages);
  // Selector- and source-specific operational strings; no text scanning in learning
  // content or user-entered fields. Match only direct text nodes of known UI elements.
  const interfaceRows = [
    // R100: exact self-study UI labels (including complete phase labels).
  [".huayu-journey .j-chunk>h3,.huayu-journey .j-chunk h4,.huayu-journey .j-targets>strong,.huayu-journey .j-vocab-heading h3", "本組生詞", "New words in this section", "Từ mới trong phần này", "Kosakata baru bagian ini", "この部分の新出語"],
  [".huayu-journey .j-phase", "學習 · 本組生詞", "Learn · New words in this section", "Học · Từ mới trong phần này", "Belajar · Kosakata baru bagian ini", "学習 · この部分の新出語"],
  [".huayu-journey .j-phase", "練習 · 本組生詞", "Practice · New words in this section", "Luyện tập · Từ mới trong phần này", "Latihan · Kosakata baru bagian ini", "練習 · この部分の新出語"],
  [".huayu-journey .j-phase", "回顧 · 本組生詞", "Review · New words in this section", "Ôn lại · Từ mới trong phần này", "Tinjau ulang · Kosakata baru bagian ini", "振り返り · この部分の新出語"],
  [".huayu-journey .j-chunk>h3,.huayu-journey .j-chunk h4,.huayu-journey .j-targets>strong,.huayu-journey .j-vocab-heading h3", "本段生詞", "New words in this section", "Từ mới trong phần này", "Kosakata baru bagian ini", "この部分の新出語"],
  [".huayu-journey .j-phase", "學習 · 本段生詞", "Learn · New words in this section", "Học · Từ mới trong phần này", "Belajar · Kosakata baru bagian ini", "学習 · この部分の新出語"],
  [".huayu-journey .j-phase", "練習 · 本段生詞", "Practice · New words in this section", "Luyện tập · Từ mới trong phần này", "Latihan · Kosakata baru bagian ini", "練習 · この部分の新出語"],
  [".huayu-journey .j-phase", "回顧 · 本段生詞", "Review · New words in this section", "Ôn lại · Từ mới trong phần này", "Tinjau ulang · Kosakata baru bagian ini", "振り返り · この部分の新出語"],
  [".huayu-journey [data-journey-examples-open]", "教材例句", "Textbook examples", "Ví dụ trong tài liệu", "Contoh kalimat materi", "教材の例文"],
  [".huayu-journey .j-phase", "學習 · 教材例句", "Learn · Textbook examples", "Học · Ví dụ trong tài liệu", "Belajar · Contoh kalimat materi", "学習 · 教材の例文"],
  [".huayu-journey .j-phase", "練習 · 教材例句", "Practice · Textbook examples", "Luyện tập · Ví dụ trong tài liệu", "Latihan · Contoh kalimat materi", "練習 · 教材の例文"],
  [".huayu-journey .j-phase", "回顧 · 教材例句", "Review · Textbook examples", "Ôn lại · Ví dụ trong tài liệu", "Tinjau ulang · Contoh kalimat materi", "振り返り · 教材の例文"],
  [".huayu-journey .j-exercise h3,.huayu-journey summary", "自己答完，再看參考說法", "Answer first, then see the sample", "Tự trả lời rồi xem mẫu", "Jawab dulu, lalu lihat contoh", "答えてから回答例を見る"],
  [".huayu-journey .j-phase", "學習 · 自己答完，再看參考說法", "Learn · Answer first, then see the sample", "Học · Tự trả lời rồi xem mẫu", "Belajar · Jawab dulu, lalu lihat contoh", "学習 · 答えてから回答例を見る"],
  [".huayu-journey .j-phase", "練習 · 自己答完，再看參考說法", "Practice · Answer first, then see the sample", "Luyện tập · Tự trả lời rồi xem mẫu", "Latihan · Jawab dulu, lalu lihat contoh", "練習 · 答えてから回答例を見る"],
  [".huayu-journey .j-phase", "回顧 · 自己答完，再看參考說法", "Review · Answer first, then see the sample", "Ôn lại · Tự trả lời rồi xem mẫu", "Tinjau ulang · Jawab dulu, lalu lihat contoh", "振り返り · 答えてから回答例を見る"],
  [".huayu-journey .j-step-tag", "自評與下一段", "Self-check and next section", "Tự đánh giá và phần tiếp theo", "Penilaian diri dan bagian berikutnya", "自己評価と次の部分"],
  [".huayu-journey .j-phase", "學習 · 自評與下一段", "Learn · Self-check and next section", "Học · Tự đánh giá và phần tiếp theo", "Belajar · Penilaian diri dan bagian berikutnya", "学習 · 自己評価と次の部分"],
  [".huayu-journey .j-phase", "練習 · 自評與下一段", "Practice · Self-check and next section", "Luyện tập · Tự đánh giá và phần tiếp theo", "Latihan · Penilaian diri dan bagian berikutnya", "練習 · 自己評価と次の部分"],
  [".huayu-journey .j-phase", "回顧 · 自評與下一段", "Review · Self-check and next section", "Ôn lại · Tự đánh giá và phần tiếp theo", "Tinjau ulang · Penilaian diri dan bagian berikutnya", "振り返り · 自己評価と次の部分"],
  [".huayu-journey .j-step-tag", "03 · 自評與下一段", "03 · Self-check and next section", "03 · Tự đánh giá và phần tiếp theo", "03 · Penilaian diri dan bagian berikutnya", "03 · 自己評価と次の部分"],
  [".huayu-journey .j-step-tag", "04 · 自評與下一段", "04 · Self-check and next section", "04 · Tự đánh giá và phần tiếp theo", "04 · Penilaian diri dan bagian berikutnya", "04 · 自己評価と次の部分"],
  ["#study-course,#exam-course", "從課程管理選擇", "Choose in course management", "Chọn trong quản lý khóa học", "Pilih di pengelolaan kursus", "コース管理から選択"],
  ["#material-library-results button", "到課程管理查找", "Find in course management", "Tìm trong quản lý khóa học", "Cari di pengelolaan kursus", "コース管理で検索"],
  ["#prep-step-status", "課程管理：開啟核准版本。", "Course management: open an approved version.", "Quản lý khóa học: mở bản đã duyệt.", "Pengelolaan kursus: buka versi disetujui.", "コース管理：承認済み版を開きます。"],
  ["#staff-navigation-toggle", "收合工作台導覽", "Collapse navigation", "Thu gọn điều hướng", "Tutup navigasi", "ナビゲーションを折りたたむ"],
  ["#staff-navigation-toggle", "展開工作台導覽", "Expand navigation", "Mở điều hướng", "Buka navigasi", "ナビゲーションを展開"],
  [".exam-answer-receipt h2", "題目與答案", "Questions & answers", "Câu hỏi và đáp án", "Soal dan jawaban", "問題と解答"],
  [".exam #app h2,#exam-item-feedback h2,#exam-review h2", "口語練習（未評分）", "Speaking practice (ungraded)", "Luyện nói (chưa chấm điểm)", "Latihan berbicara (belum dinilai)", "口頭練習（未採点）"],

  [".huayu-journey .j-chunk>h3,.huayu-journey .j-chunk h4,.huayu-journey .j-step-titlebar button,.huayu-journey .j-material-head h2,.huayu-journey .j-step-review h3,.huayu-journey .j-exercise h4", "本段生詞", "New words in this section", "Từ mới trong phần này", "Kosakata baru pada bagian ini", "この部分の新出語"],
  [".huayu-journey .j-chunk>h3,.huayu-journey .j-chunk h4,.huayu-journey .j-step-titlebar button,.huayu-journey .j-material-head h2,.huayu-journey .j-step-review h3,.huayu-journey .j-exercise h4", "本組生詞", "New words in this group", "Từ mới trong nhóm này", "Kosakata baru dalam kelompok ini", "このグループの新出語"],
  [".huayu-journey .j-chunk>h3,.huayu-journey .j-chunk h4,.huayu-journey .j-step-titlebar button,.huayu-journey .j-material-head h2,.huayu-journey .j-step-review h3,.huayu-journey .j-exercise h4", "情境與生詞", "Situation and vocabulary", "Tình huống và từ mới", "Situasi dan kosakata", "場面と新出語"],
  [".huayu-journey .j-chunk>h3,.huayu-journey .j-chunk h4,.huayu-journey .j-step-titlebar button,.huayu-journey .j-material-head h2,.huayu-journey .j-step-review h3,.huayu-journey .j-exercise h4", "情境示範", "Situation example", "Mẫu tình huống", "Contoh situasi", "場面の例"],
  [".huayu-journey .j-chunk>h3,.huayu-journey .j-chunk h4,.huayu-journey .j-step-titlebar button,.huayu-journey .j-material-head h2,.huayu-journey .j-step-review h3,.huayu-journey .j-exercise h4", "看情境，想用詞", "Look at the situation and think of suitable words", "Xem tình huống, nghĩ từ phù hợp", "Amati situasi dan pikirkan kata yang sesuai", "場面を見て使う語を考える"],
  [".huayu-journey .j-chunk>h3,.huayu-journey .j-chunk h4,.huayu-journey .j-step-titlebar button,.huayu-journey .j-material-head h2,.huayu-journey .j-step-review h3,.huayu-journey .j-exercise h4", "原教材句段", "Original material excerpt", "Đoạn trích tài liệu gốc", "Kutipan materi asli", "教材の原文抜粋"],
  [".huayu-journey .j-chunk>h3,.huayu-journey .j-chunk h4,.huayu-journey .j-step-titlebar button,.huayu-journey .j-material-head h2,.huayu-journey .j-step-review h3,.huayu-journey .j-exercise h4", "本組其餘教材原句", "Other source sentences for this group", "Các câu gốc khác của nhóm này", "Kalimat sumber lainnya dalam kelompok ini", "このグループのその他の原文"],
  [".huayu-journey .j-chunk>h3,.huayu-journey .j-chunk h4,.huayu-journey .j-step-titlebar button,.huayu-journey .j-material-head h2,.huayu-journey .j-step-review h3,.huayu-journey .j-exercise h4", "本組原教材例句", "Original textbook examples for this group", "Câu ví dụ gốc của nhóm này", "Contoh asli buku ajar dalam kelompok ini", "このグループの教材例文"],
  [".huayu-journey .j-chunk>h3,.huayu-journey .j-chunk h4,.huayu-journey .j-step-titlebar button,.huayu-journey .j-material-head h2,.huayu-journey .j-step-review h3,.huayu-journey .j-exercise h4", "本組其餘原教材例句", "Other original examples for this group", "Các ví dụ gốc khác của nhóm này", "Contoh asli lain untuk kelompok ini", "このグループのその他の教材例文"],
  [".huayu-journey .j-chunk>h3,.huayu-journey .j-chunk h4,.huayu-journey .j-step-titlebar button,.huayu-journey .j-material-head h2,.huayu-journey .j-step-review h3,.huayu-journey .j-exercise h4", "讀例句，觀察詞語的用法", "Read examples and observe word use", "Đọc ví dụ và quan sát cách dùng từ", "Baca contoh dan amati penggunaan kata", "例文を読んで語の使い方を観察"],
  [".huayu-journey .j-chunk>h3,.huayu-journey .j-chunk h4,.huayu-journey .j-step-titlebar button,.huayu-journey .j-material-head h2,.huayu-journey .j-step-review h3,.huayu-journey .j-exercise h4", "讀例句，觀察構式的用途", "Read examples and observe construction use", "Đọc ví dụ và quan sát cách dùng cấu trúc", "Baca contoh dan amati penggunaan pola", "例文を読んで構文の用途を観察"],
  [".huayu-journey .j-chunk>h3,.huayu-journey .j-chunk h4,.huayu-journey .j-step-titlebar button,.huayu-journey .j-material-head h2,.huayu-journey .j-step-review h3,.huayu-journey .j-exercise h4", "看例句，觀察構式", "Look at examples and observe the construction", "Xem ví dụ, quan sát cấu trúc", "Lihat contoh dan amati pola", "例文を見て構文を観察"],
  [".huayu-journey .j-chunk>h3,.huayu-journey .j-chunk h4,.huayu-journey .j-step-titlebar button,.huayu-journey .j-material-head h2,.huayu-journey .j-step-review h3,.huayu-journey .j-exercise h4", "看圖，預測課文內容", "Look at the picture and predict the text", "Xem hình và dự đoán nội dung bài đọc", "Lihat gambar dan prediksi isi teks", "絵を見て本文の内容を予測"],
  [".huayu-journey .j-chunk>h3,.huayu-journey .j-chunk h4,.huayu-journey .j-step-titlebar button,.huayu-journey .j-material-head h2,.huayu-journey .j-step-review h3,.huayu-journey .j-exercise h4", "看圖，猜猜人物要說什麼", "Look and guess what the speakers will say", "Xem hình và đoán nhân vật sẽ nói gì", "Lihat gambar dan tebak apa yang akan dikatakan tokoh", "絵を見て登場人物の話を予測"],
  [".huayu-journey .j-chunk>h3,.huayu-journey .j-chunk h4,.huayu-journey .j-step-titlebar button,.huayu-journey .j-material-head h2,.huayu-journey .j-step-review h3,.huayu-journey .j-exercise h4", "完整課文", "Full text", "Toàn văn bài đọc", "Teks lengkap", "本文全文"],
  [".huayu-journey .j-chunk>h3,.huayu-journey .j-chunk h4,.huayu-journey .j-step-titlebar button,.huayu-journey .j-material-head h2,.huayu-journey .j-step-review h3,.huayu-journey .j-exercise h4", "完整對話", "Full dialogue", "Hội thoại đầy đủ", "Dialog lengkap", "会話全文"],
  [".huayu-journey .j-chunk>h3,.huayu-journey .j-chunk h4,.huayu-journey .j-step-titlebar button,.huayu-journey .j-material-head h2,.huayu-journey .j-step-review h3,.huayu-journey .j-exercise h4", "理解練習", "Comprehension practice", "Luyện hiểu", "Latihan pemahaman", "理解練習"],
  [".huayu-journey .j-chunk>h3,.huayu-journey .j-chunk h4,.huayu-journey .j-step-titlebar button,.huayu-journey .j-material-head h2,.huayu-journey .j-step-review h3,.huayu-journey .j-exercise h4", "自己試一次", "Try it yourself", "Tự thử một lần", "Coba sendiri", "自分でやってみる"],
  [".huayu-journey .j-chunk>h3,.huayu-journey .j-chunk h4,.huayu-journey .j-step-titlebar button,.huayu-journey .j-material-head h2,.huayu-journey .j-step-review h3,.huayu-journey .j-exercise h4", "先自己回答", "Answer on your own first", "Tự trả lời trước", "Jawab sendiri terlebih dahulu", "まず自分で答える"],
  [".huayu-journey .j-chunk>h3,.huayu-journey .j-chunk h4,.huayu-journey .j-step-titlebar button,.huayu-journey .j-material-head h2,.huayu-journey .j-step-review h3,.huayu-journey .j-exercise h4", "自己答完，再看參考說法", "Check the sample after answering", "Xem câu trả lời mẫu sau khi tự trả lời", "Lihat contoh setelah menjawab sendiri", "自分で答えた後に回答例を見る"],
  [".huayu-journey .j-chunk>h3,.huayu-journey .j-chunk h4,.huayu-journey .j-step-titlebar button,.huayu-journey .j-material-head h2,.huayu-journey .j-step-review h3,.huayu-journey .j-exercise h4", "這一段，學會了什麼？", "What did you learn in this section?", "Bạn đã học được gì ở phần này?", "Apa yang Anda pelajari pada bagian ini?", "この部分で何を学びましたか。"],
  [".huayu-journey .j-chunk>h3,.huayu-journey .j-chunk h4,.huayu-journey .j-step-titlebar button,.huayu-journey .j-material-head h2,.huayu-journey .j-step-review h3,.huayu-journey .j-exercise h4", "回單元選段", "Back to unit selection", "Quay lại chọn bài", "Kembali memilih unit", "ユニット選択へ戻る"],
  [".huayu-journey .j-chunk>h3,.huayu-journey .j-chunk h4,.huayu-journey .j-step-titlebar button,.huayu-journey .j-material-head h2,.huayu-journey .j-step-review h3,.huayu-journey .j-exercise h4", "教材", "Materials", "Tài liệu", "Materi", "教材"],
  [".huayu-journey .j-chunk>h3,.huayu-journey .j-chunk h4,.huayu-journey .j-step-titlebar button,.huayu-journey .j-material-head h2,.huayu-journey .j-step-review h3,.huayu-journey .j-exercise h4", "教材｜完整原文", "Materials · full original text", "Tài liệu · toàn văn gốc", "Materi · teks asli lengkap", "教材・原文全文"],
  [".huayu-journey .j-chunk>h3,.huayu-journey .j-chunk h4,.huayu-journey .j-step-titlebar button,.huayu-journey .j-material-head h2,.huayu-journey .j-step-review h3,.huayu-journey .j-exercise h4", "教材｜完整篇章", "Materials · full passage", "Tài liệu · toàn văn bài đọc", "Materi · bacaan lengkap", "教材・文章全文"],
  [".huayu-journey .j-chunk>h3,.huayu-journey .j-chunk h4,.huayu-journey .j-step-titlebar button,.huayu-journey .j-material-head h2,.huayu-journey .j-step-review h3,.huayu-journey .j-exercise h4", "教材｜完整原對話", "Materials · original dialogue", "Tài liệu · hội thoại gốc đầy đủ", "Materi · dialog asli lengkap", "教材・原会話全文"],
  [".huayu-journey .j-chunk>h3,.huayu-journey .j-chunk h4,.huayu-journey .j-step-titlebar button,.huayu-journey .j-material-head h2,.huayu-journey .j-step-review h3,.huayu-journey .j-exercise h4", "離開全螢幕", "Exit full screen", "Thoát toàn màn hình", "Keluar layar penuh", "全画面を終了"],
  [".huayu-journey .j-chunk>h3,.huayu-journey .j-chunk h4,.huayu-journey .j-step-titlebar button,.huayu-journey .j-material-head h2,.huayu-journey .j-step-review h3,.huayu-journey .j-exercise h4", "已使用滿版", "Already using full view", "Đã dùng chế độ toàn màn hình", "Sudah menggunakan tampilan penuh", "全画面表示中"],
  [".huayu-journey [data-journey-block]>p:not([class]),.huayu-journey .j-muted,.huayu-journey .j-cycle-question,.huayu-journey .j-exercise>p:not([class]),.huayu-journey .j-card small,.huayu-journey .j-feedback", "先認識本組詞彙與情境的關係，再試著用到自己的生活。", "Learn how these words relate to the situation, then use them in your own life.", "Tìm hiểu mối liên hệ giữa các từ và tình huống rồi thử vận dụng vào đời sống của bạn.", "Pelajari hubungan kosakata dengan situasi, lalu coba terapkan dalam kehidupan Anda.", "語彙と場面の関係を理解してから、自分の生活で使ってみましょう。"],
  [".huayu-journey [data-journey-block]>p:not([class]),.huayu-journey .j-muted,.huayu-journey .j-cycle-question,.huayu-journey .j-exercise>p:not([class]),.huayu-journey .j-card small,.huayu-journey .j-feedback", "先看這個說法在情境中有什麼作用，再用相同結構表達。", "Observe how the expression works in context, then use the same structure.", "Quan sát cách diễn đạt có tác dụng gì trong tình huống, sau đó dùng cùng cấu trúc để nói.", "Amati fungsi ungkapan dalam situasi, lalu gunakan pola yang sama.", "表現の場面での働きを観察し、同じ構文で伝えましょう。"],
  [".huayu-journey [data-journey-block]>p:not([class]),.huayu-journey .j-muted,.huayu-journey .j-cycle-question,.huayu-journey .j-exercise>p:not([class]),.huayu-journey .j-card small,.huayu-journey .j-feedback", "先聽／讀原對話，找出人物想取得的資訊。", "Listen to or read the original dialogue and find the information the speakers need.", "Nghe hoặc đọc hội thoại gốc và tìm thông tin mà nhân vật cần.", "Dengar atau baca dialog asli dan temukan informasi yang dibutuhkan tokoh.", "原会話を聞くか読んで、登場人物が必要とする情報を探しましょう。"],
  [".huayu-journey [data-journey-block]>p:not([class]),.huayu-journey .j-muted,.huayu-journey .j-cycle-question,.huayu-journey .j-exercise>p:not([class]),.huayu-journey .j-card small,.huayu-journey .j-feedback", "先理解本段原文，抓出重點和支持線索。", "Understand the original passage, identify its main point and supporting details.", "Hiểu đoạn văn gốc, tìm ý chính và các manh mối hỗ trợ.", "Pahami bacaan asli, temukan pokok dan petunjuk pendukung.", "原文を理解して、要点と根拠となる情報を探しましょう。"],
  [".huayu-journey [data-journey-block]>p:not([class]),.huayu-journey .j-muted,.huayu-journey .j-cycle-question,.huayu-journey .j-exercise>p:not([class]),.huayu-journey .j-card small,.huayu-journey .j-feedback", "回想簡報學過的表達方式，再做本課任務。", "Recall the expressions from the slides, then complete the lesson task.", "Nhớ lại cách diễn đạt đã học trong bài trình chiếu rồi hoàn thành nhiệm vụ.", "Ingat kembali ungkapan dari slide, lalu lakukan tugas pelajaran.", "スライドで学んだ表現を思い出し、この課の課題に取り組みましょう。"],
  [".huayu-journey [data-journey-block]>p:not([class]),.huayu-journey .j-muted,.huayu-journey .j-cycle-question,.huayu-journey .j-exercise>p:not([class]),.huayu-journey .j-card small,.huayu-journey .j-feedback", "看看情境圖中的人物與事件，想想課文會討論哪些事情。", "Look at the people and events in the picture and think about what the text may discuss.", "Quan sát nhân vật và sự việc trong hình, suy nghĩ bài đọc sẽ đề cập điều gì.", "Amati tokoh dan peristiwa pada gambar, pikirkan apa yang mungkin dibahas teks.", "絵の人物と出来事を見て、本文で何が話題になるか考えましょう。"],
  [".huayu-journey [data-journey-block]>p:not([class]),.huayu-journey .j-muted,.huayu-journey .j-cycle-question,.huayu-journey .j-exercise>p:not([class]),.huayu-journey .j-card small,.huayu-journey .j-feedback", "看看人物、地點與正在做的事，想想他們可能需要什麼資訊。", "Look at the people, place and actions. Think about the information they might need.", "Quan sát nhân vật, địa điểm và việc đang làm. Nghĩ xem họ có thể cần thông tin gì.", "Amati tokoh, tempat, dan kegiatan. Pikirkan informasi yang mungkin mereka perlukan.", "人物、場所、行動を見て、どんな情報が必要か考えましょう。"],
  [".huayu-journey [data-journey-block]>p:not([class]),.huayu-journey .j-muted,.huayu-journey .j-cycle-question,.huayu-journey .j-exercise>p:not([class]),.huayu-journey .j-card small,.huayu-journey .j-feedback", "讀題目，先預測原文會提供哪些線索。", "Read the task and predict what clues the original material will provide.", "Đọc yêu cầu và dự đoán văn bản gốc sẽ cung cấp manh mối nào.", "Baca tugas dan prediksi petunjuk dari materi asli.", "課題を読み、原文から得られる情報を予測しましょう。"],
  [".huayu-journey [data-journey-block]>p:not([class]),.huayu-journey .j-muted,.huayu-journey .j-cycle-question,.huayu-journey .j-exercise>p:not([class]),.huayu-journey .j-card small,.huayu-journey .j-feedback", "點詞語或例句聽發音；灰色表示音檔尚未提供。", "Tap words or examples to hear pronunciation. Gray means audio is unavailable.", "Chạm vào từ hoặc ví dụ để nghe phát âm. Màu xám nghĩa là chưa có âm thanh.", "Ketuk kata atau contoh untuk mendengar pelafalan. Abu-abu berarti audio belum tersedia.", "語や例文をタップして発音を聞きます。灰色は音声未提供です。"],
  [".huayu-journey [data-journey-block]>p:not([class]),.huayu-journey .j-muted,.huayu-journey .j-cycle-question,.huayu-journey .j-exercise>p:not([class]),.huayu-journey .j-card small,.huayu-journey .j-feedback", "先口說或寫出自己的想法；開放性表達不由系統自動給分。", "Say or write your ideas first. Open responses are not automatically scored.", "Hãy nói hoặc viết ý kiến của mình trước. Hệ thống không tự chấm câu trả lời mở.", "Ucapkan atau tulis ide Anda terlebih dahulu. Jawaban terbuka tidak dinilai otomatis.", "まず自分の考えを話すか書きましょう。自由回答は自動採点されません。"],
  [".huayu-journey [data-journey-block]>p:not([class]),.huayu-journey .j-muted,.huayu-journey .j-cycle-question,.huayu-journey .j-exercise>p:not([class]),.huayu-journey .j-card small,.huayu-journey .j-feedback", "本段以詞句練習或開放表達為主。可回到練習頁重練、核對參考說法。", "Practice words and expressions, or speak freely. Return to practice or review examples.", "Luyện từ, câu hoặc diễn đạt tự do. Bạn có thể luyện lại hoặc xem câu trả lời mẫu.", "Latih kata dan ungkapan atau berbicara bebas. Anda dapat berlatih kembali atau meninjau contoh.", "語や表現を練習し、自由に話します。練習に戻ることも回答例を見ることもできます。"],
  [".huayu-journey [data-journey-block]>p:not([class]),.huayu-journey .j-muted,.huayu-journey .j-cycle-question,.huayu-journey .j-exercise>p:not([class]),.huayu-journey .j-card small,.huayu-journey .j-feedback", "本段尚無答對的理解核對紀錄，可返回重練。", "No correct comprehension response yet. Return to practice.", "Chưa có câu trả lời đúng ở phần luyện hiểu. Hãy quay lại luyện tập.", "Belum ada jawaban pemahaman yang benar. Kembali untuk berlatih.", "理解練習でまだ正解していません。練習に戻れます。"],
  [".huayu-journey [data-journey-block]>p:not([class]),.huayu-journey .j-muted,.huayu-journey .j-cycle-question,.huayu-journey .j-exercise>p:not([class]),.huayu-journey .j-card small,.huayu-journey .j-feedback", "本段理解題已答對，可回到練習重做。", "You answered the comprehension task correctly. You can practice again.", "Bạn đã trả lời đúng phần luyện hiểu. Có thể luyện lại.", "Anda telah menjawab latihan pemahaman dengan benar. Anda dapat berlatih kembali.", "理解練習に正解しました。もう一度練習できます。"],
  [".huayu-journey [data-journey-block]>p:not([class]),.huayu-journey .j-muted,.huayu-journey .j-cycle-question,.huayu-journey .j-exercise>p:not([class]),.huayu-journey .j-card small,.huayu-journey .j-feedback", "本教材未提供獨立原對話。", "No separate dialogue is provided in this material.", "Tài liệu này không có hội thoại riêng.", "Materi ini tidak menyediakan dialog terpisah.", "この教材には独立した会話がありません。"],
  [".huayu-journey [data-journey-block]>p:not([class]),.huayu-journey .j-muted,.huayu-journey .j-cycle-question,.huayu-journey .j-exercise>p:not([class]),.huayu-journey .j-card small,.huayu-journey .j-feedback", "在這裡先試著寫，再完成本段練習。", "Try writing here, then complete this section's practice.", "Thử viết ở đây rồi hoàn thành phần luyện tập.", "Coba menulis di sini, lalu selesaikan latihan bagian ini.", "ここでまず書いてから、この部分の練習をしましょう。"],
  [".huayu-journey [data-journey-block]>p:not([class]),.huayu-journey .j-muted,.huayu-journey .j-cycle-question,.huayu-journey .j-exercise>p:not([class]),.huayu-journey .j-card small,.huayu-journey .j-feedback", "可回上一畫面看題幹。", "You can return to the previous screen to read the question.", "Bạn có thể quay lại màn hình trước để đọc đề.", "Anda dapat kembali ke layar sebelumnya untuk membaca soal.", "前の画面に戻って問題文を確認できます。"],
  [".huayu-journey [data-journey-block]>p:not([class]),.huayu-journey .j-muted,.huayu-journey .j-cycle-question,.huayu-journey .j-exercise>p:not([class]),.huayu-journey .j-card small,.huayu-journey .j-feedback", "先自己回答。", "Answer on your own first.", "Tự trả lời trước.", "Jawab sendiri terlebih dahulu.", "まず自分で答えましょう。"],
  [".huayu-journey [data-journey-block]>p:not([class]),.huayu-journey .j-muted,.huayu-journey .j-cycle-question,.huayu-journey .j-exercise>p:not([class]),.huayu-journey .j-card small,.huayu-journey .j-feedback", "想再試一次？回到練習。", "Want another try? Return to practice.", "Muốn thử lại? Quay về phần luyện tập.", "Ingin mencoba lagi? Kembali ke latihan.", "もう一度試しますか。練習に戻りましょう。"],
  [".huayu-journey [data-journey-block]>p:not([class]),.huayu-journey .j-muted,.huayu-journey .j-cycle-question,.huayu-journey .j-exercise>p:not([class]),.huayu-journey .j-card small,.huayu-journey .j-feedback", "可以再練一次，或回看參考說法。", "Practice again or review the sample response.", "Bạn có thể luyện lại hoặc xem lại câu trả lời mẫu.", "Anda dapat berlatih lagi atau meninjau contoh jawaban.", "もう一度練習するか、回答例を確認できます。"],
  [".huayu-journey [data-journey-block]>p:not([class]),.huayu-journey .j-muted,.huayu-journey .j-cycle-question,.huayu-journey .j-exercise>p:not([class]),.huayu-journey .j-card small,.huayu-journey .j-feedback", "這段音檔暫時無法播放，仍可閱讀原文。", "Audio is temporarily unavailable; read the original text.", "Tạm thời không phát được âm thanh; bạn vẫn có thể đọc văn bản gốc.", "Audio sementara tidak tersedia; Anda tetap dapat membaca teks asli.", "音声は一時的に再生できません。原文は読めます。"],
  [".huayu-journey [data-journey-block]>p:not([class]),.huayu-journey .j-muted,.huayu-journey .j-cycle-question,.huayu-journey .j-exercise>p:not([class]),.huayu-journey .j-card small,.huayu-journey .j-feedback", "此裝置尚未提供臺灣華語朗讀，可先看文字。", "Taiwan Mandarin device speech is unavailable; read the text first.", "Thiết bị chưa hỗ trợ giọng đọc tiếng Hoa Đài Loan; bạn có thể đọc văn bản trước.", "Pembacaan Mandarin Taiwan belum tersedia di perangkat ini; baca teks terlebih dahulu.", "この端末は台湾華語の読み上げに未対応です。まず文字を読んでください。"],
  [".huayu-journey [data-journey-block]>p:not([class]),.huayu-journey .j-muted,.huayu-journey .j-cycle-question,.huayu-journey .j-exercise>p:not([class]),.huayu-journey .j-card small,.huayu-journey .j-feedback", "裝置語音朗讀中（非教材錄音）", "Device speech playing (not a textbook recording)", "Đang phát giọng đọc của thiết bị (không phải bản thu giáo trình)", "Suara perangkat sedang diputar (bukan rekaman buku ajar)", "端末の読み上げ中（教材の録音ではありません）"],
  [".huayu-journey [data-journey-block]>p:not([class]),.huayu-journey .j-muted,.huayu-journey .j-cycle-question,.huayu-journey .j-exercise>p:not([class]),.huayu-journey .j-card small,.huayu-journey .j-feedback", "裝置語音朗讀完成。", "Device speech complete.", "Đã đọc xong bằng giọng thiết bị.", "Pembacaan oleh perangkat selesai.", "端末の読み上げが完了しました。"],
  [".huayu-journey [data-journey-block]>p:not([class]),.huayu-journey .j-muted,.huayu-journey .j-cycle-question,.huayu-journey .j-exercise>p:not([class]),.huayu-journey .j-card small,.huayu-journey .j-feedback", "裝置語音暫時無法播放，可先看文字。", "Device speech is unavailable for now; read the text first.", "Tạm thời không phát được giọng đọc; bạn có thể đọc văn bản trước.", "Suara perangkat sementara tidak tersedia; baca teks terlebih dahulu.", "端末の読み上げは一時的に利用できません。文字を読んでください。"],
  [".huayu-journey button:not([data-journey-keyword]):not([data-journey-cycle-keyword]):not([data-study-point]):not([data-journey-option]):not([data-journey-evidence]),.huayu-journey summary,.huayu-journey label,.huayu-journey select option", "情境示範", "Situation example", "Mẫu tình huống", "Contoh situasi", "場面の例"],
  [".huayu-journey button:not([data-journey-keyword]):not([data-journey-cycle-keyword]):not([data-study-point]):not([data-journey-option]):not([data-journey-evidence]),.huayu-journey summary,.huayu-journey label,.huayu-journey select option", "回看參考說法", "Review the sample response", "Xem lại câu trả lời mẫu", "Tinjau contoh jawaban", "回答例を見直す"],
  [".huayu-journey button:not([data-journey-keyword]):not([data-journey-cycle-keyword]):not([data-study-point]):not([data-journey-option]):not([data-journey-evidence]),.huayu-journey summary,.huayu-journey label,.huayu-journey select option", "自己答完，再看參考說法", "Check sample after answering", "Tự trả lời rồi xem mẫu", "Lihat contoh setelah menjawab", "答えてから回答例を見る"],
  [".huayu-journey button:not([data-journey-keyword]):not([data-journey-cycle-keyword]):not([data-study-point]):not([data-journey-option]):not([data-journey-evidence]),.huayu-journey summary,.huayu-journey label,.huayu-journey select option", "自我核對", "Self-check", "Tự kiểm tra", "Periksa sendiri", "自己確認"],
  [".huayu-journey button:not([data-journey-keyword]):not([data-journey-cycle-keyword]):not([data-study-point]):not([data-journey-option]):not([data-journey-evidence]),.huayu-journey summary,.huayu-journey label,.huayu-journey select option", "試完再核對", "Check after trying", "Thử rồi tự kiểm tra", "Periksa setelah mencoba", "試してから確認"],
  [".huayu-journey button:not([data-journey-keyword]):not([data-journey-cycle-keyword]):not([data-study-point]):not([data-journey-option]):not([data-journey-evidence]),.huayu-journey summary,.huayu-journey label,.huayu-journey select option", "看表達提綱", "View speaking outline", "Xem dàn ý diễn đạt", "Lihat kerangka ekspresi", "表現の構成を見る"],
  [".huayu-journey button:not([data-journey-keyword]):not([data-journey-cycle-keyword]):not([data-study-point]):not([data-journey-option]):not([data-journey-evidence]),.huayu-journey summary,.huayu-journey label,.huayu-journey select option", "看一個提示", "Show a hint", "Xem một gợi ý", "Lihat satu petunjuk", "ヒントを一つ見る"],
  [".huayu-journey button:not([data-journey-keyword]):not([data-journey-cycle-keyword]):not([data-study-point]):not([data-journey-option]):not([data-journey-evidence]),.huayu-journey summary,.huayu-journey label,.huayu-journey select option", "已顯示全部提示", "All hints shown", "Đã hiện tất cả gợi ý", "Semua petunjuk ditampilkan", "ヒントをすべて表示済み"],
  [".huayu-journey button:not([data-journey-keyword]):not([data-journey-cycle-keyword]):not([data-study-point]):not([data-journey-option]):not([data-journey-evidence]),.huayu-journey summary,.huayu-journey label,.huayu-journey select option", "聽詞語", "Listen to the word", "Nghe từ", "Dengarkan kata", "語を聞く"],
  [".huayu-journey button:not([data-journey-keyword]):not([data-journey-cycle-keyword]):not([data-study-point]):not([data-journey-option]):not([data-journey-evidence]),.huayu-journey summary,.huayu-journey label,.huayu-journey select option", "聽這一句", "Listen to this sentence", "Nghe câu này", "Dengarkan kalimat ini", "この文を聞く"],
  [".huayu-journey button:not([data-journey-keyword]):not([data-journey-cycle-keyword]):not([data-study-point]):not([data-journey-option]):not([data-journey-evidence]),.huayu-journey summary,.huayu-journey label,.huayu-journey select option", "裝置朗讀", "Device read-aloud", "Đọc bằng giọng thiết bị", "Pembacaan perangkat", "端末で読み上げ"],
  [".huayu-journey button:not([data-journey-keyword]):not([data-journey-cycle-keyword]):not([data-study-point]):not([data-journey-option]):not([data-journey-evidence]),.huayu-journey summary,.huayu-journey label,.huayu-journey select option", "上一題", "Previous question", "Câu trước", "Soal sebelumnya", "前の問題"],
  [".huayu-journey button:not([data-journey-keyword]):not([data-journey-cycle-keyword]):not([data-study-point]):not([data-journey-option]):not([data-journey-evidence]),.huayu-journey summary,.huayu-journey label,.huayu-journey select option", "下一題", "Next question", "Câu tiếp theo", "Soal berikutnya", "次の問題"],
  [".huayu-journey button:not([data-journey-keyword]):not([data-journey-cycle-keyword]):not([data-study-point]):not([data-journey-option]):not([data-journey-evidence]),.huayu-journey summary,.huayu-journey label,.huayu-journey select option", "展開篇章結構", "Expand passage structure", "Mở cấu trúc bài đọc", "Buka struktur bacaan", "文章構成を展開"],
  [".huayu-journey button:not([data-journey-keyword]):not([data-journey-cycle-keyword]):not([data-study-point]):not([data-journey-option]):not([data-journey-evidence]),.huayu-journey summary,.huayu-journey label,.huayu-journey select option", "只看全文", "View full text only", "Chỉ xem toàn văn", "Lihat teks lengkap saja", "全文のみ表示"],
  [".huayu-journey button:not([data-journey-keyword]):not([data-journey-cycle-keyword]):not([data-study-point]):not([data-journey-option]):not([data-journey-evidence]),.huayu-journey summary,.huayu-journey label,.huayu-journey select option", "不顯示", "Hide", "Không hiển thị", "Sembunyikan", "表示しない"],
  [".huayu-journey button:not([data-journey-keyword]):not([data-journey-cycle-keyword]):not([data-study-point]):not([data-journey-option]):not([data-journey-evidence]),.huayu-journey summary,.huayu-journey label,.huayu-journey select option,.huayu-journey a", "學習者詞典 ↗", "Learner's dictionary ↗", "Từ điển người học ↗", "Kamus pembelajar ↗", "学習者辞典 ↗"],
  [".huayu-journey button:not([data-journey-keyword]):not([data-journey-cycle-keyword]):not([data-study-point]):not([data-journey-option]):not([data-journey-evidence]),.huayu-journey summary,.huayu-journey label,.huayu-journey select option", "學習", "Learn", "Học", "Belajar", "学習"],
  [".huayu-journey button:not([data-journey-keyword]):not([data-journey-cycle-keyword]):not([data-study-point]):not([data-journey-option]):not([data-journey-evidence]),.huayu-journey summary,.huayu-journey label,.huayu-journey select option", "練習", "Practice", "Luyện tập", "Latihan", "練習"],
  [".huayu-journey button:not([data-journey-keyword]):not([data-journey-cycle-keyword]):not([data-study-point]):not([data-journey-option]):not([data-journey-evidence]),.huayu-journey summary,.huayu-journey label,.huayu-journey select option", "回顧", "Review", "Ôn lại", "Tinjau ulang", "振り返り"],
  [".huayu-journey button:not([data-journey-keyword]):not([data-journey-cycle-keyword]):not([data-study-point]):not([data-journey-option]):not([data-journey-evidence]),.huayu-journey summary,.huayu-journey label,.huayu-journey select option", "完成後自我核對", "Self-check after completion", "Tự kiểm tra sau khi hoàn thành", "Periksa sendiri setelah selesai", "完了後に自己確認"],
  [".huayu-journey button:not([data-journey-keyword]):not([data-journey-cycle-keyword]):not([data-study-point]):not([data-journey-option]):not([data-journey-evidence]),.huayu-journey summary,.huayu-journey label,.huayu-journey select option", "完成後，核對參考說法", "Check the sample after completion", "Xem mẫu sau khi hoàn thành", "Lihat contoh setelah selesai", "終えてから回答例を確認"],
  [".huayu-journey button:not([data-journey-keyword]):not([data-journey-cycle-keyword]):not([data-study-point]):not([data-journey-option]):not([data-journey-evidence]),.huayu-journey summary,.huayu-journey label,.huayu-journey select option", "需要提示時再看", "View hints when needed", "Xem gợi ý khi cần", "Lihat petunjuk bila diperlukan", "必要ならヒントを見る"],
  [".huayu-journey button:not([data-journey-keyword]):not([data-journey-cycle-keyword]):not([data-study-point]):not([data-journey-option]):not([data-journey-evidence]),.huayu-journey summary,.huayu-journey label,.huayu-journey select option", "回答後，對照參考說法", "Compare the sample after answering", "Đối chiếu mẫu sau khi trả lời", "Bandingkan contoh setelah menjawab", "回答後に回答例と比べる"],
  [".huayu-journey button:not([data-journey-keyword]):not([data-journey-cycle-keyword]):not([data-study-point]):not([data-journey-option]):not([data-journey-evidence]),.huayu-journey summary,.huayu-journey label,.huayu-journey select option", "老師安排的練習", "Teacher-assigned practice", "Bài luyện do giáo viên giao", "Latihan yang ditugaskan guru", "教師が指定した練習"],
  ["body.staff [data-staff-tab],body.staff #app button,body.staff #app h2", "班級課程", "Class courses", "Khóa học của lớp", "Kursus kelas", "クラスコース"],
  ["body.staff [data-staff-tab],body.staff #app button,body.staff #app h2", "核准內容", "Approve content", "Duyệt nội dung", "Setujui konten", "内容を承認"],
  ["body.staff [data-staff-tab],body.staff #app button,body.staff #app h2", "發放給學生", "Release to students", "Giao cho học viên", "Bagikan kepada siswa", "学習者に配布"],
  ["body.staff [data-staff-tab],body.staff #app button,body.staff #app h2", "開始投影", "Start presentation", "Bắt đầu trình chiếu", "Mulai presentasi", "投影を開始"],
  [".exam h2,.exam h3,.exam-theatre h2,.exam-theatre h3,.exam-result h2,.exam-result h3,.exam-result h4,.exam-result strong,.exam-result b,.assessment-result strong,.assessment-result h2,.assessment-result h3", "題目與答案", "Questions & answers", "Câu hỏi và đáp án", "Soal dan jawaban", "問題と解答"],
  [".exam h2,.exam h3,.exam-theatre h2,.exam-theatre h3,.exam-result h2,.exam-result h3,.exam-result h4,.exam-result strong,.exam-result b,.assessment-result strong,.assessment-result h2,.assessment-result h3", "口語練習（未評分）", "Speaking practice (ungraded)", "Luyện nói (chưa chấm điểm)", "Latihan berbicara (belum dinilai)", "口頭練習（未採点）"],
  [".exam h2,.exam h3,.exam-theatre h2,.exam-theatre h3,.exam-result h2,.exam-result h3,.exam-result h4,.exam-result strong,.exam-result b,.assessment-result strong,.assessment-result h2,.assessment-result h3", "你的答案", "Your answer", "Câu trả lời của bạn", "Jawaban Anda", "自分の回答"],
  [".exam h2,.exam h3,.exam-theatre h2,.exam-theatre h3,.exam-result h2,.exam-result h3,.exam-result h4,.exam-result strong,.exam-result b,.assessment-result strong,.assessment-result h2,.assessment-result h3", "正確答案", "Correct answer", "Đáp án đúng", "Jawaban benar", "正解"],
  [".exam h2,.exam h3,.exam-theatre h2,.exam-theatre h3,.exam-result h2,.exam-result h3,.exam-result h4,.exam-result strong,.exam-result b,.assessment-result strong,.assessment-result h2,.assessment-result h3", "解析", "Explanation", "Giải thích", "Penjelasan", "解説"],

  ["#open-class-question,body.staff #app button", "發放簡報", "Release slides", "Giao slide", "Bagikan slide", "スライドを配布"],
  ["#independent-release-study", "發放自學", "Release self-study", "Giao bài tự học", "Bagikan belajar mandiri", "自習を配布"],
  ["#independent-release-exam,#exam-edits button", "發放評量", "Release assessment", "Giao bài đánh giá", "Bagikan penilaian", "評価を配布"],
  ["[data-journey-fullscreen],[data-journey-focus],.huayu-journey button", "全螢幕", "Full screen", "Toàn màn hình", "Layar penuh", "全画面"],
  ["[data-journey-pinyin]", "關鍵詞拼音", "Keyword pinyin", "Pinyin của từ khóa", "Pinyin kata kunci", "キーワードのピンイン"],
  [".study-gloss-picker,.huayu-journey label", "關鍵詞翻譯", "Keyword translation", "Dịch từ khóa", "Terjemahan kata kunci", "キーワードの訳"],
  [".huayu-journey button", "放大圖", "Enlarge image", "Phóng to hình", "Perbesar gambar", "画像を拡大"],
  ["[data-journey-cycle-audio]", "聽提問", "Listen to question", "Nghe câu hỏi", "Dengarkan pertanyaan", "質問を聞く"],
  ["[data-journey-cycle-audio]", "聽示範", "Listen to example", "Nghe mẫu", "Dengarkan contoh", "例を聞く"],
  [".huayu-journey .j-chunk h3", "看圖，聽懂怎麼說", "Look and listen to the example", "Xem hình, nghe cách nói", "Lihat gambar dan dengarkan contoh", "絵を見て言い方を聞く"],
  ["[data-journey-cycle-answer],.huayu-journey summary", "看參考說法", "See sample response", "Xem câu trả lời mẫu", "Lihat contoh jawaban", "回答例を見る"],
  ["[data-journey-cycle-answer]", "返回自己的回答", "Return to your response", "Quay lại câu trả lời của bạn", "Kembali ke jawaban Anda", "自分の回答に戻る"],
  [".huayu-journey .j-muted", "這是你自己的檢查，不算成績。", "This is your own check, not a grade.", "Đây là phần tự kiểm tra, không tính điểm.", "Ini pemeriksaan mandiri, bukan nilai.", "自己確認です。成績には含まれません。"],

  ["#goal-confirm-title", "必要確認", "Required confirmation", "Xác nhận bắt buộc", "Konfirmasi wajib", "必須確認"],
  ["#approval-hint", "尚未確認。請先核對教材、程度與教學目標，再勾選。", "Not confirmed. Review the material, level and teaching goals, then check the box.", "Chưa xác nhận. Kiểm tra tài liệu, cấp độ và mục tiêu giảng dạy, rồi đánh dấu.", "Belum dikonfirmasi. Periksa materi, level, dan tujuan mengajar, lalu centang.", "未確認です。教材・レベル・指導目標を確認し、チェックしてください。"],
  ["#approval-hint", "已確認，可以繼續教學策略。", "Confirmed. Continue to teaching strategy.", "Đã xác nhận. Tiếp tục chiến lược giảng dạy.", "Sudah dikonfirmasi. Lanjutkan ke strategi pengajaran.", "確認済みです。指導方略に進めます。"],
  ["#approval-hint", "請先勾選「已核對教材及目標」，才能繼續。", "Check the material and goals confirmation before continuing.", "Hãy xác nhận đã kiểm tra tài liệu và mục tiêu trước khi tiếp tục.", "Centang konfirmasi materi dan tujuan sebelum melanjutkan.", "教材と目標の確認にチェックしてから進んでください。"],
  ["#prep-pace .prep-plan h4", "教學流程", "Teaching sequence", "Quy trình giảng dạy", "Alur pengajaran", "指導の流れ"],
  ["#prep-lesson-plan .prep-plan h4", "完整教案（不投影）", "Full lesson plan (not projected)", "Giáo án đầy đủ (không chiếu)", "Rencana pelajaran lengkap (tidak diproyeksikan)", "完全な授業指導案（投影しない）"],
  ["#open-full-lesson-plan", "查看完整教案", "View full lesson plan", "Xem giáo án đầy đủ", "Lihat rencana pelajaran lengkap", "完全な授業指導案を見る"],
  ["#slide-teacher-guide h5,#full-lesson-plan-dialog h5", "教師如何引導", "Teacher guidance", "Cách giáo viên hướng dẫn", "Cara guru membimbing", "教師の働きかけ"],
  ["#slide-teacher-guide h5,#full-lesson-plan-dialog h5", "學生如何回應", "Student response", "Cách học viên đáp lại", "Respons siswa", "学習者の応答"],
  ["#slide-teacher-guide h5,#full-lesson-plan-dialog h5", "參考回答", "Sample response", "Câu trả lời tham khảo", "Contoh jawaban", "参考回答"],
  ["#slide-teacher-tools summary", "頁面管理與其他工具", "Page management and other tools", "Quản lý trang và công cụ khác", "Kelola halaman dan alat lain", "ページ管理とその他のツール"],
  ["#full-lesson-plan-dialog button", "下載教案（HTML）", "Download lesson plan (HTML)", "Tải giáo án (HTML)", "Unduh rencana pelajaran (HTML)", "指導案をダウンロード（HTML）"],
  ["#full-lesson-plan-dialog button", "返回簡報", "Return to slides", "Quay lại bài giảng", "Kembali ke slide", "スライドに戻る"],
  ["[data-prep-draft-resume]", "繼續核對教材", "Continue reviewing material", "Tiếp tục kiểm tra tài liệu", "Lanjutkan pemeriksaan materi", "教材の確認を続ける"],
  ["[data-material-copy],#material-copy-title", "複製教材", "Duplicate material", "Sao chép tài liệu", "Gandakan materi", "教材を複製"],
  ["#material-copy-dialog label", "新教材名稱", "New material name", "Tên tài liệu mới", "Nama materi baru", "新しい教材名"],
  ["#material-copy-dialog button", "建立副本並編輯", "Create and edit copy", "Tạo và chỉnh sửa bản sao", "Buat dan edit salinan", "複製を作成して編集"],
  ["#material-copy-dialog p", "沿用原文、簡報、自學、評量與既有圖音，另建可編輯草稿。原版及已發放的班級紀錄不變。", "Reuse the source, slides, self-study, assessment and existing media in a new editable draft. Original versions and class records stay unchanged.", "Dùng lại nguyên văn, slide, phần tự học, đánh giá và media trong bản nháp mới. Bản gốc và hồ sơ lớp không thay đổi.", "Gunakan kembali teks, slide, belajar mandiri, penilaian, dan media dalam draf baru. Versi asli dan catatan kelas tetap sama.", "原文、スライド、自習、評価、既存の画像と音声を新しい編集用下書きに引き継ぎます。元の版とクラス記録は変わりません。"],
  ["[data-prep-draft-resume]", "繼續備課", "Continue planning", "Tiếp tục soạn bài", "Lanjutkan persiapan", "授業準備を続ける"],
  [".prep-draft-management summary", "草稿管理", "Manage draft", "Quản lý bản nháp", "Kelola draf", "下書きの管理"],
  [".prep-draft-management button", "捨棄草稿", "Discard draft", "Bỏ bản nháp", "Buang draf", "下書きを破棄"],
  [".material-drafts-panel p", "不影響已核准的版本。", "Approved versions are unchanged.", "Không ảnh hưởng đến bản đã duyệt.", "Versi yang disetujui tidak berubah.", "承認済み版には影響しません。"],
  [".tbcl-dashboard-tabs button", "分析總覽", "Overview", "Tổng quan", "Ringkasan", "概要"],
  [".tbcl-dashboard-tabs button", "詞彙複現", "Vocabulary recurrence", "Tần suất từ vựng", "Kemunculan kosakata", "語彙再出現"],
  [".tbcl-dashboard-tabs button", "語法點複現", "Grammar recurrence", "Tần suất ngữ pháp", "Kemunculan tata bahasa", "文法再出現"],
  [".tbcl-dashboard-tabs button", "Can-do 目標對照", "Can-do alignment", "Đối chiếu Can-do", "Pemetaan Can-do", "Can-do 対応"],
  [".tbcl-dashboard-head p", "只分析所選核准版本，不代表個別學生已習得。", "Only selected approved versions are analyzed; this does not measure individual mastery.", "Chỉ phân tích phiên bản đã duyệt được chọn; không đo mức độ thành thạo của từng học viên.", "Hanya versi yang disetujui dan dipilih yang dianalisis; bukan ukuran penguasaan individu.", "選択した承認済み版のみを分析し、個人の習得度を示すものではありません。"],
  [".tbcl-dashboard-head button", "關閉分析", "Close analysis", "Đóng phân tích", "Tutup analisis", "分析を閉じる"],
  [".tbcl-panel h3", "本課 TBCL 概覽", "TBCL lesson overview", "Tổng quan TBCL của bài", "Ringkasan TBCL pelajaran", "本課のTBCL概要"],
  [".tbcl-chart-card h4", "詞彙分級分布", "Vocabulary by level", "Phân bố từ vựng theo cấp", "Kosakata menurut level", "レベル別語彙分布"],
  [".tbcl-chart-card p", "以教材生詞與 TBCL 補充詞分組。點選級別查看明細。", "Grouped by textbook and TBCL supplementary vocabulary. Select a level to view details.", "Phân nhóm theo từ mới trong bài và từ bổ sung TBCL. Chọn cấp để xem chi tiết.", "Dikelompokkan menurut kosakata materi dan tambahan TBCL. Pilih level untuk melihat detail.", "教材語彙とTBCL補足語彙を分類しています。レベルを選択して詳細を確認してください。"],
  [".tbcl-kpi span", "教材生詞覆蓋", "Textbook vocabulary coverage", "Độ bao phủ từ mới trong bài", "Cakupan kosakata materi", "教材語彙カバー率"],
  [".tbcl-kpi span", "TBCL 補充詞覆蓋", "TBCL supplement coverage", "Độ bao phủ từ bổ sung TBCL", "Cakupan tambahan TBCL", "TBCL補足語彙カバー率"],
  [".tbcl-kpi span", "跨環節複現", "Cross-stage recurrence", "Xuất hiện qua các giai đoạn", "Kemunculan lintas tahap", "段階横断の再出現"],
  [".tbcl-kpi span", "語法點形式線索", "Grammar form cues", "Dấu hiệu hình thức ngữ pháp", "Petunjuk bentuk tata bahasa", "文法形式の手がかり"],
  [".tbcl-panel h3", "詞彙覆現熱圖", "Vocabulary recurrence heatmap", "Bản đồ nhiệt từ vựng", "Peta panas kosakata", "語彙再出現ヒートマップ"],
  [".tbcl-panel h3", "語法點複現熱圖", "Grammar recurrence heatmap", "Bản đồ nhiệt ngữ pháp", "Peta panas tata bahasa", "文法再出現ヒートマップ"],
  [".tbcl-panel p", "點選有色數字，可查看教材、簡報、自學及評量中的實際原句。", "Select a colored number to view the original wording in the materials, slides, self-study or assessment.", "Chọn số có màu để xem câu gốc trong tài liệu, bài giảng, tự học hoặc đánh giá.", "Pilih angka berwarna untuk melihat teks asli dalam materi, slide, belajar mandiri, atau penilaian.", "色付きの数値を選ぶと、教材・スライド・自習・評価の原文を確認できます。"],
  [".tbcl-panel p", "綠色表示多段固定形式線索；琥珀色表示待人工核對。點選數字查看原句。", "Green marks multiple fixed-form cues; amber marks items needing human review. Select a number to see the original wording.", "Màu xanh biểu thị nhiều dấu hiệu hình thức; màu vàng hổ phách cần kiểm tra thủ công. Chọn số để xem câu gốc.", "Hijau menandai beberapa petunjuk bentuk tetap; kuning menandai perlunya tinjauan manual. Pilih angka untuk melihat teks asli.", "緑は複数の形式的手がかり、黄は手動確認が必要な項目です。数値を選ぶと原文を確認できます。"],
  [".tbcl-method summary", "計算與核對方式", "Calculation and verification", "Cách tính và kiểm tra", "Cara menghitung dan memeriksa", "計算と確認方法"],
  [".tbcl-panel h3", "教學目標對照", "Learning objective alignment", "Đối chiếu mục tiêu học tập", "Pemetaan tujuan belajar", "学習目標との対応"],
  [".tbcl-evidence button", "返回熱圖", "Return to heatmap", "Quay lại bản đồ nhiệt", "Kembali ke peta panas", "ヒートマップに戻る"],
  [".tbcl-evidence button", "顯示更多原句", "Show more original wording", "Xem thêm câu gốc", "Tampilkan lebih banyak teks asli", "原文をさらに表示"],
  [".tbcl-dashboard-filters option", "所有級別", "All levels", "Tất cả các cấp", "Semua level", "すべてのレベル"],
  [".tbcl-dashboard-filters option", "全部詞彙", "All vocabulary", "Tất cả từ vựng", "Semua kosakata", "すべての語彙"],
  [".tbcl-dashboard-filters option", "教材生詞", "Textbook vocabulary", "Từ mới trong bài", "Kosakata materi", "教材語彙"],
  [".tbcl-dashboard-filters option", "TBCL 補充詞", "TBCL supplementary vocabulary", "Từ bổ sung TBCL", "Kosakata tambahan TBCL", "TBCL補足語彙"],
  [".history-section-nav button", "班級進度一覽", "Class progress", "Tiến độ lớp", "Progres kelas", "クラス進捗"],
  [".history-section-nav button", "班級名單與發放進度", "Roster and activity progress", "Danh sách lớp và tiến độ hoạt động", "Daftar siswa dan progres aktivitas", "名簿と配布進捗"],
  [".history-section-nav button", "學習狀態", "Learning status", "Trạng thái học tập", "Status belajar", "学習状況"],
  [".history-section-nav button", "依題目檢視評量", "Assessment by question", "Đánh giá theo câu hỏi", "Penilaian menurut soal", "問題別評価"],
  [".history-section-nav button", "詞句練習與常錯統計", "Vocabulary and pattern practice", "Luyện từ, mẫu câu và lỗi thường gặp", "Latihan kosakata, pola, dan kesalahan umum", "語彙・文型練習と誤答"],
  [".history-section-nav button", "學生紀錄", "Student records", "Hồ sơ học viên", "Catatan siswa", "学習者記録"],
  [".history-skill-card small", "查看此能力題目", "View questions for this skill", "Xem câu hỏi của kỹ năng này", "Lihat soal untuk kemampuan ini", "この技能の問題を表示"],
  [".history-skill-card .sub", "資料不足或少於 5 位作答者，暫不判讀", "Insufficient data or fewer than 5 respondents; no estimate shown.", "Không đủ dữ liệu hoặc dưới 5 người trả lời; chưa hiển thị kết quả.", "Data tidak cukup atau kurang dari 5 responden; tidak ditampilkan estimasi.", "データ不足または回答者が5人未満のため、判定しません。"],
  [".history-skill-card .sub", "未取得可核對的口語回饋統計", "No verified speaking feedback statistics available.", "Chưa có thống kê phản hồi nói có thể kiểm chứng.", "Belum ada statistik umpan balik berbicara yang terverifikasi.", "確認可能な口頭フィードバック統計がありません。"],
  [".history-roster-chart .sub", "已完成／進行中／未開始均以此活動的可核對班級名單為分母；點選色塊篩選。", "Completion, in progress, and not started use the verified class roster. Select a colored segment to filter.", "Hoàn thành, đang làm và chưa bắt đầu dựa trên danh sách lớp đã xác minh. Chọn phần màu để lọc.", "Selesai, sedang berjalan, dan belum mulai memakai daftar kelas terverifikasi. Pilih segmen warna untuk memfilter.", "完了・進行中・未開始の分母は確認済みのクラス名簿です。色付き部分を選択して絞り込めます。"],

  ["#staff-tbcl-note", "備課草稿可先依本課原文核對詞彙分級；核准後可再開啟完整覆蓋分析。", "Check vocabulary levels against the lesson source. After approval, open the complete coverage analysis.", "Kiểm tra trình độ từ vựng theo văn bản gốc; sau khi duyệt, mở phân tích độ bao phủ đầy đủ.", "Periksa level kosakata berdasarkan teks asli. Setelah disetujui, buka analisis cakupan lengkap.", "原文に基づいて語彙レベルを確認し、承認後に全体のカバー率分析を開けます。"],
  ["#app [role=\"status\"]", "正在確認上次學習位置…", "Checking your last learning position…", "Đang kiểm tra vị trí học lần trước…", "Memeriksa posisi belajar terakhir…", "前回の学習位置を確認中…"],

  ["#note,.work-feedback,#app [role=\"status\"],#app .small,#app .exam-scope p", "完成後不會自動上傳這些文字或錄音；已交給老師的作答不受影響。", "Finishing does not automatically upload this text or recording. Previously submitted work is unaffected.", "Hoàn thành không tự động tải văn bản hoặc bản ghi âm lên. Bài đã nộp không bị ảnh hưởng.", "Menyelesaikan latihan tidak otomatis mengunggah teks atau rekaman. Jawaban yang telah dikirim tetap utuh.", "完了してもテキストや録音は自動送信されません。提出済みの解答には影響しません。"],
  ["#note,.work-feedback,#app [role=\"status\"],#app .small,#app .exam-scope p", "錄音完成。可回放、重錄或刪除。", "Recording complete. You can play it back, record again, or delete it.", "Đã ghi âm xong. Bạn có thể nghe lại, ghi lại hoặc xóa.", "Perekaman selesai. Anda dapat memutar ulang, merekam ulang, atau menghapusnya.", "録音が完了しました。再生、再録音、削除ができます。"],
  ["#note,.work-feedback,#app [role=\"status\"],#app .small,#app .exam-scope p", "這是教師核准音檔。慢速不會生成新音檔。", "This audio is approved by your teacher. Slow playback does not generate new audio.", "Đây là âm thanh đã được giáo viên duyệt. Phát chậm không tạo âm thanh mới.", "Audio ini disetujui guru. Pemutaran lambat tidak menghasilkan audio baru.", "教師が承認した音声です。低速再生で新しい音声は生成されません。"],
  ["#note,.work-feedback,#app [role=\"status\"],#app .small,#app .exam-scope p", "這一段未提供音檔，可以先讀文字。", "No audio is available for this section. You can read the text first.", "Phần này không có âm thanh. Bạn có thể đọc văn bản trước.", "Tidak ada audio untuk bagian ini. Anda dapat membaca teks dahulu.", "この部分には音声がありません。先にテキストを読めます。"],
  ["#note,.work-feedback,#app [role=\"status\"],#app .small,#app .exam-scope p", "這份活動目前只提供練習。若需要完整課文、生詞及學習路徑，請老師確認並發放含教材的自學版本。", "This activity currently includes practice only. Ask your teacher for a self-study version with the text, vocabulary and learning path.", "Hoạt động này hiện chỉ có bài luyện tập. Hãy nhờ giáo viên phát hành bản tự học có đầy đủ bài khóa, từ vựng và lộ trình.", "Aktivitas ini hanya berisi latihan. Minta guru memberikan versi belajar mandiri dengan teks, kosakata, dan jalur belajar.", "現在は練習のみです。本文、語彙、学習経路を含む自習版の配布を教師に依頼してください。"],
  ["#note,.work-feedback", "評量進行中，請完成或依原流程暫存後再返回首頁。", "Assessment in progress. Finish or save using the existing controls before returning home.", "Đang làm bài đánh giá. Hãy hoàn thành hoặc lưu theo hướng dẫn trước khi về trang chủ.", "Penilaian sedang berlangsung. Selesaikan atau simpan melalui kontrol yang tersedia sebelum kembali ke beranda.", "評価中です。完了するか、既存の操作で保存してからホームに戻ってください。"],
  ["#note,.work-feedback", "新增班級課程…", "Adding class course…", "Đang thêm khóa học lớp…", "Menambahkan kursus kelas…", "クラスコースを追加中…"],
  ["#note,.work-feedback", "移除課程安排…", "Removing assignment…", "Đang xóa phân công…", "Menghapus penetapan…", "コース設定を削除中…"],
  ["#note,.work-feedback", "已移除這項班級安排。", "Class assignment removed.", "Đã xóa phân công lớp.", "Penetapan kelas dihapus.", "クラス設定を削除しました。"],
  ["#course-assignment-results", "班級課程安排後台尚未啟用；下方既有課程仍可使用。", "Class assignment service is not active yet; existing courses below remain available.", "Dịch vụ phân công lớp chưa bật; khóa học hiện có bên dưới vẫn dùng được.", "Layanan penetapan kelas belum aktif; kursus yang ada di bawah tetap tersedia.", "クラス設定サービスは未有効ですが、下の既存コースは使用できます。"],
  ["#course-assignment-results", "目前無法讀取班級課程安排。", "Unable to load class course assignments.", "Không tải được phân công khóa học lớp.", "Tidak dapat memuat penetapan kursus kelas.", "クラスコース設定を読み込めません。"],
  ["#slide-version", "備課草稿｜整份簡報尚未核准，尚未分享", "Lesson draft · slides not approved or shared", "Bản nháp · slide chưa duyệt hoặc chia sẻ", "Draf pelajaran · slide belum disetujui atau dibagikan", "授業下書き｜スライド未承認・未共有"],
  ["body.staff #app button", "前移", "Move earlier", "Di chuyển lên trước", "Pindah lebih awal", "前へ移動"],
  ["body.staff #app button", "後移", "Move later", "Di chuyển ra sau", "Pindah lebih akhir", "後へ移動"],
  ["[data-slide-guide-empty]", "只顯示教材已有或教師已補充的英文及拼音。", "Only English and pinyin already in materials or supplied by the teacher are shown.", "Chỉ hiển thị tiếng Anh và pinyin có sẵn trong tài liệu hoặc giáo viên bổ sung.", "Hanya bahasa Inggris dan pinyin dari materi atau tambahan guru ditampilkan.", "教材既存または教師補足の英語とピンインのみ表示します。"],
  ["#toggle-slide-edit", "編輯本頁", "Edit this slide", "Sửa slide này", "Edit slide ini", "このページを編集"],
  ["[data-deck-back]", "回上一步", "Previous step", "Quay lại bước trước", "Kembali ke langkah sebelumnya", "前のステップへ"],
  ["body.staff label.inline", "附任務卡骨架", "Include task-card scaffold", "Kèm khung thẻ nhiệm vụ", "Sertakan kerangka kartu tugas", "タスクカードの枠組みを追加"],
  ["#add-slide-page", "新增頁面", "Add slide", "Thêm slide", "Tambah slide", "ページを追加"],
  ["#delete-slide-page", "刪除本頁", "Delete this slide", "Xóa slide này", "Hapus slide ini", "このページを削除"],
  ["#move-slide-order-prev", "本頁前移", "Move this slide earlier", "Di chuyển slide lên trước", "Pindah slide lebih awal", "このページを前へ"],
  ["#move-slide-order-next", "本頁後移", "Move this slide later", "Di chuyển slide ra sau", "Pindah slide lebih akhir", "このページを後へ"],
  ["#slide-outline-expand", "▶ 展開大綱", "▶ Expand outline", "▶ Mở dàn ý", "▶ Buka kerangka", "▶ 概要を展開"],
  ["#slide-present-toggle", "離開投影放大", "Exit enlarged projection", "Thoát phóng to trình chiếu", "Keluar tampilan proyeksi besar", "拡大投影を終了"],
  ["[data-class-full]", "全螢幕", "Full screen", "Toàn màn hình", "Layar penuh", "全画面"],
  ["[data-class-close]", "關閉預覽", "Close preview", "Đóng xem trước", "Tutup pratinjau", "プレビューを閉じる"],
  ["[data-deck-next]", "已完成本頁問答", "Slide questions completed", "Đã hoàn thành hỏi đáp slide", "Tanya jawab slide selesai", "このページの質疑完了"],
  [".tbcl-kicker", "臺灣華語文能力基準 TBCL", "Taiwan Benchmarks for the Chinese Language (TBCL)", "Chuẩn năng lực Hoa ngữ Đài Loan (TBCL)", "Tolok ukur bahasa Mandarin Taiwan (TBCL)", "台湾華語文能力基準（TBCL）"],
  ["#staff-tbcl-note", "TBCL 官方索引格式有誤。", "The official TBCL index format is invalid.", "Định dạng chỉ mục TBCL chính thức không hợp lệ.", "Format indeks resmi TBCL tidak valid.", "TBCL公式索引の形式に誤りがあります。"],
  ["[data-guide-view=\"idea\"]", "設計理念", "Design philosophy", "Triết lý thiết kế", "Filosofi desain", "設計理念"],
  [".vision-kicker", "TBCL × AI × 教師專業", "TBCL × AI × Teacher expertise", "TBCL × AI × Chuyên môn giáo viên", "TBCL × AI × Keahlian guru", "TBCL × AI × 教師の専門性"],
  [".vision-hero h4", "從完整教材，到真正做得到的華語溝通", "From complete materials to real-life communication", "Từ tài liệu đầy đủ đến giao tiếp thực tế", "Dari materi lengkap hingga komunikasi nyata", "教材全体から実際にできる華語コミュニケーションへ"],
  [".vision-hero-copy>p", "教師主導，AI 協助設計。以臺灣華語文能力基準串連教、學、評、析。", "Teachers lead; AI assists. TBCL connects teaching, learning, assessment and analysis.", "Giáo viên chủ trì, AI hỗ trợ. TBCL kết nối dạy, học, đánh giá và phân tích.", "Guru memimpin, AI membantu. TBCL menghubungkan pengajaran, pembelajaran, penilaian dan analisis.", "教師が主導し、AIが支援します。TBCLで指導・学習・評価・分析をつなぎます。"],
  [".vision-benchmark b", "詞彙 · 語法點 · 能力基準", "Vocabulary · Grammar · Benchmarks", "Từ vựng · Ngữ pháp · Chuẩn năng lực", "Kosakata · Tata bahasa · Tolok ukur", "語彙・文法・能力基準"],
  [".vision-benchmark small", "級別 × 情境 × 溝通目的", "Level × Context × Purpose", "Cấp độ × Ngữ cảnh × Mục đích", "Level × Konteks × Tujuan", "レベル × 場面 × 目的"],
  [".vision-goal b", "目標貫穿全課", "Goals throughout the lesson", "Mục tiêu xuyên suốt bài học", "Tujuan sepanjang pelajaran", "目標は授業全体を貫く"],
  [".vision-heading h4", "教、學、評、析形成閉環", "A teaching, learning, assessment and analysis loop", "Chu trình dạy, học, đánh giá và phân tích", "Siklus pengajaran, pembelajaran, penilaian, dan analisis", "指導・学習・評価・分析の循環"],
  [".vision-heading p", "點選各環節，探索教師決策與實際功能。", "Select a stage to explore teacher decisions and features.", "Chọn mỗi bước để khám phá quyết định và chức năng.", "Pilih tahap untuk melihat keputusan dan fitur guru.", "段階を選択して教師の判断と機能を確認します。"],
  [".vision-heading h4", "教學法設計活動，3P 組織課堂", "Teaching methods shape activities; 3P organizes lessons", "Phương pháp định hình hoạt động; 3P tổ chức giờ học", "Metode membentuk aktivitas; 3P mengatur pembelajaran", "指導法が活動を、3Pが授業を構成"],
  [".vision-heading p", "3P 是呈現、練習、運用，不是教學法，也不是全站流程。", "3P means presentation, practice and production, not a teaching method or site workflow.", "3P là trình bày, luyện tập và vận dụng, không phải phương pháp hay quy trình trang web.", "3P berarti penyajian, latihan dan penerapan, bukan metode atau alur situs.", "3Pは提示・練習・使用で、指導法やサイト全体の流れではありません。"],
  [".vision-heading h4", "TBCL：從資源應用到可追溯證據", "TBCL: from resources to traceable evidence", "TBCL: từ tài nguyên đến chứng cứ truy nguyên", "TBCL: dari sumber daya ke bukti tertelusur", "TBCL：資源活用から追跡可能な根拠へ"],
  [".vision-heading p", "覆現不等於習得；以材料出處與實際作答分開檢視。", "Recurrence is not mastery; inspect source evidence and responses separately.", "Lặp lại không đồng nghĩa với đạt được; xem riêng nguồn và bài làm.", "Kemunculan bukan penguasaan; periksa sumber dan jawaban secara terpisah.", "再出現は習得と同じではなく、出典と実際の解答を別々に確認します。"],
  [".vision-feature h4", "探索平台特色", "Explore platform features", "Khám phá tính năng", "Jelajahi fitur platform", "プラットフォームの特徴"],
  ["[data-guide-view=\"howto\"]", "使用說明", "Instructions", "Hướng dẫn sử dụng", "Petunjuk penggunaan", "使用説明"],
  ["[data-guide-go]", "前往相關功能", "Open related feature", "Mở chức năng liên quan", "Buka fitur terkait", "関連機能へ"],
  ["[data-guide-go]", "前往對應功能", "Open corresponding feature", "Mở chức năng tương ứng", "Buka fitur yang sesuai", "対応機能へ"],
  ["[data-guide-feature-demo]", "開啟完整示範總覽", "Open complete demo overview", "Mở tổng quan bản demo", "Buka ikhtisar demo lengkap", "デモ全体を開く"],
  ["[data-guide-feature-demo]", "觀看課堂投影簡報", "View classroom presentation", "Xem trình chiếu lớp học", "Lihat presentasi kelas", "授業スライドを見る"],
  ["[data-guide-feature-demo]", "體驗完整教材自學", "Try complete-material self-study", "Trải nghiệm tự học với giáo trình đầy đủ", "Coba belajar mandiri dengan materi lengkap", "教材全体の自習を体験する"],
  ["[data-guide-feature-demo]", "查看 TBCL 學習分析", "View TBCL learning analysis", "Xem phân tích học tập TBCL", "Lihat analisis pembelajaran TBCL", "TBCL学習分析を見る"],
  ["#guide-tbcl-detail", "點選階段，看 TBCL 如何支援教學決定。", "Select a stage to see how TBCL supports teaching decisions.", "Chọn giai đoạn để xem TBCL hỗ trợ quyết định dạy học.", "Pilih tahap untuk melihat dukungan TBCL terhadap keputusan mengajar.", "段階を選択してTBCLの授業判断支援を確認します。"],
  ["#guide-card-detail", "點一張卡片看對應功能。", "Choose a card to see the associated feature.", "Chọn thẻ để xem chức năng tương ứng.", "Pilih kartu untuk melihat fitur terkait.", "カードを選択して対応機能を確認します。"],
  ["#toggle-slide-edit", "儲存本頁草稿", "Save slide draft", "Lưu bản nháp slide", "Simpan draf slide", "このページの下書きを保存"],
  [".slide-inline-title", "學生看到的標題", "Title learners see", "Tiêu đề học viên thấy", "Judul yang dilihat siswa", "学習者向けタイトル"],
  ["body.staff #app label.field", "情境描述（僅教師可見）", "Scenario description (teacher only)", "Mô tả tình huống (chỉ giáo viên)", "Deskripsi situasi (hanya guru)", "場面説明（教師のみ）"],
  ["body.staff #app label.inline", "這頁的作答必須看圖", "Answering this slide requires the picture", "Trả lời slide này cần xem hình", "Menjawab slide ini memerlukan gambar", "このページの回答には画像が必要"],
  ["body.staff #app label.field", "上傳替換圖", "Upload replacement picture", "Tải ảnh thay thế", "Unggah gambar pengganti", "差し替え画像をアップロード"],
  ["body.staff #app label.inline", "上課時先聽提問，不先顯示文字", "Play the question first in class without showing text", "Trong lớp nghe câu hỏi trước, chưa hiện chữ", "Putar pertanyaan dahulu tanpa menampilkan teks", "授業では文字を先に表示せず質問を聞く"],
  ["#add-slide-question", "新增提問", "Add question", "Thêm câu hỏi", "Tambah pertanyaan", "質問を追加"],
  ["body.staff #app label.field", "翻譯", "Translation", "Bản dịch", "Terjemahan", "翻訳"],
  ["body.staff #app label.field", "活動種類", "Activity type", "Loại hoạt động", "Jenis aktivitas", "活動の種類"],
  ["body.staff #app label.field", "投影給學生的活動指令", "Activity instructions projected to learners", "Hướng dẫn hoạt động chiếu cho học viên", "Instruksi aktivitas yang diproyeksikan ke siswa", "学習者に投影する活動指示"],
  ["#note,.work-feedback", "已新增一頁，模塊導覽與頁碼已同步。", "Slide added; module navigation and page numbers synced.", "Đã thêm slide; điều hướng mô-đun và số trang đã đồng bộ.", "Slide ditambah; navigasi modul dan nomor halaman disinkronkan.", "ページを追加し、モジュールナビとページ番号を同期しました。"],
  ["#study-route-save-status", "學習位置已保留在本分頁，尚未同步。", "Learning position saved in this tab; not yet synced.", "Vị trí học đã lưu trong tab này; chưa đồng bộ.", "Posisi belajar disimpan di tab ini; belum disinkronkan.", "学習位置はこのタブに保存済み、未同期です。"],
  ["#note,.work-feedback", "準備學生畫面…", "Preparing learner view…", "Đang chuẩn bị giao diện học viên…", "Menyiapkan tampilan siswa…", "学習者画面を準備中…"],
  ["body.staff #app .small", "評量預設使用 OpenAI，以臺灣華語朗讀。雙人對話請一男一女，每行標出角色（例：阿哲（男）：…）。勾選後依情境、提問、選項順序朗讀，不含答案與解析。逐段試聽會使用評量語音額度；整題會重新合成。請完整播放並確認內容。", "Assessment uses OpenAI Taiwan Mandarin by default. For two-person dialogue, use one male and one female role, marked on every line (e.g., 阿哲（男）：…). Selected content is read in scenario, question and option order, without answers or explanations. Previewing segments consumes the assessment speech quota; the entire question is synthesized again. Play fully and verify.", "Đánh giá mặc định dùng OpenAI tiếng Hoa Đài Loan. Hội thoại hai người dùng một vai nam và một vai nữ, đánh dấu từng dòng (ví dụ 阿哲（男）：…). Nội dung chọn đọc theo tình huống, câu hỏi và lựa chọn, không đọc đáp án hay giải thích. Nghe thử từng đoạn dùng hạn mức giọng nói; cả câu được tổng hợp lại. Nghe hết và xác nhận.", "Penilaian menggunakan OpenAI Mandarin Taiwan secara default. Dialog dua orang memakai satu peran pria dan satu wanita pada tiap baris (contoh 阿哲（男）：…). Konten dipilih dibacakan dalam urutan situasi, pertanyaan dan pilihan, tanpa jawaban atau penjelasan. Pratinjau segmen memakai kuota audio; seluruh soal disintesis ulang. Putar penuh dan verifikasi.", "評価は既定でOpenAI台湾華語音声を使用します。2人の会話は男女1人ずつ、各行に役割を明記（例：阿哲（男）：…）。選択した場面・質問・選択肢の順に読み上げ、正解・解説は含みません。部分試聴は音声枠を使用し、設問全体を再合成します。最後まで再生して確認してください。"],
  ["body.staff label:has(select[data-exam-time-minutes])", "課堂評量時間限制", "Classroom assessment time limit", "Giới hạn thời gian đánh giá lớp", "Batas waktu penilaian kelas", "授業評価の制限時間"],
  ["select[data-exam-time-minutes] option", "不限時練習", "Untimed practice", "Luyện tập không giới hạn thời gian", "Latihan tanpa batas waktu", "時間制限なしの練習"],
  ["p[data-timed-hint]", "限時模式非官方華測；開始後持續計時，到時只提交已確認的答案。補考須經教師核准。", "Timed mode is not official TOCFL. Once started, the timer continues; at expiry, only confirmed answers are submitted. A make-up requires teacher approval.", "Chế độ giới hạn giờ không phải TOCFL chính thức. Đồng hồ chạy liên tục sau khi bắt đầu; hết giờ chỉ nộp đáp án đã xác nhận. Thi bù cần giáo viên duyệt.", "Mode berbatas waktu bukan TOCFL resmi. Timer terus berjalan setelah dimulai; saat habis waktu, hanya jawaban terkonfirmasi dikirim. Ujian susulan perlu persetujuan guru.", "時間制限モードは公式TOCFLではありません。開始後も計時を継続し、時間切れには確定回答のみ提出。再受験は教師承認が必要です。"],
  [".exam p,#note,.work-feedback", "時間已到；正在確認交卷，請保持連線。", "Time is up; confirming submission. Stay connected.", "Hết giờ; đang xác nhận nộp bài. Hãy giữ kết nối.", "Waktu habis; mengonfirmasi pengiriman. Tetap terhubung.", "時間終了。提出を確認中です。接続を保ってください。"],
  [".exam p", "補考須經教師核准。", "A make-up requires teacher approval.", "Thi bù cần giáo viên duyệt.", "Ujian susulan memerlukan persetujuan guru.", "再受験は教師承認が必要です。"],
  [".exam p,#note,.work-feedback", "時間已到，已確認作答自動交卷。", "Time expired; confirmed answers submitted automatically.", "Hết giờ; đáp án đã xác nhận được nộp tự động.", "Waktu habis; jawaban terkonfirmasi dikirim otomatis.", "時間切れのため確定回答を自動提出しました。"],
  [".exam p,#note,.work-feedback", "教師已結束本次作答。", "The teacher ended this attempt.", "Giáo viên đã kết thúc lần làm bài này.", "Guru mengakhiri percobaan ini.", "教師が今回の解答を終了しました。"],
  ["button[data-timed-makeup]", "結束本次並核准補考", "End attempt and approve make-up", "Kết thúc lần này và duyệt thi bù", "Akhiri percobaan dan setujui ujian susulan", "今回を終了し再受験を承認"],
  ["#works p,#note,.work-feedback", "已核准補考", "Make-up approved", "Đã duyệt thi bù", "Ujian susulan disetujui", "再受験承認済み"],
  ["#note,.work-feedback", "未能核准補考，請再試一次。", "Could not approve make-up. Try again.", "Chưa thể duyệt thi bù. Hãy thử lại.", "Gagal menyetujui ujian susulan. Coba lagi.", "再受験を承認できませんでした。もう一度お試しください。"],
  ["#study-route-save-status", "可跨裝置接續；教師只看到已同步的練習紀錄。", "Resume across devices. Your teacher sees only synced practice records.", "Tiếp tục trên thiết bị khác. Giáo viên chỉ thấy hồ sơ luyện tập đã đồng bộ.", "Lanjutkan di berbagai perangkat. Guru hanya melihat catatan latihan tersinkron.", "別の端末で再開できます。教師には同期済み練習記録だけが表示されます。"],
  ["#study-journey h4", "老師安排的練習", "Teacher-assigned practice", "Bài luyện giáo viên giao", "Latihan yang ditugaskan guru", "教師が設定した練習"],
  ["#study-journey [data-journey-complete]", "已標記完成", "Marked completed", "Đã đánh dấu hoàn thành", "Ditandai selesai", "完了として記録済み"],
  ["#study-journey .j-muted", "可以先寫關鍵詞，再自己把內容接起來；這裡的筆記只留在本分頁，不會送給老師。", "Write key words first, then connect them yourself. Notes stay in this tab and are not sent to your teacher.", "Viết từ khóa trước rồi tự nối nội dung. Ghi chú chỉ lưu trong tab này, không gửi giáo viên.", "Tulis kata kunci lalu hubungkan sendiri. Catatan hanya di tab ini, tidak dikirim ke guru.", "キーワードを書いてから自分で内容をつなぎます。メモはこのタブ内に留まり、教師には送信されません。"],
  ["#works .eyebrow", "教師工作台 ／ 學習歷程", "Teacher workspace / Learning history", "Không gian giáo viên / Lịch sử học tập", "Ruang kerja guru / Riwayat belajar", "教師ワークスペース／学習履歴"],
  ["#works h2", "班級學習歷程", "Class learning history", "Lịch sử học tập của lớp", "Riwayat belajar kelas", "クラスの学習履歴"],
  ["#works p", "先看班級進度，再點開學生紀錄、聽口語作答並留下回饋。", "Review class progress, then open individual records, listen to oral answers and give feedback.", "Xem tiến độ lớp rồi mở hồ sơ học viên, nghe bài nói và phản hồi.", "Lihat kemajuan kelas, lalu buka catatan siswa, dengarkan jawaban lisan dan beri umpan balik.", "クラスの進捗を確認し、個別記録を開き、口頭回答を聞いてフィードバックします。"],
  ["#works label", "單元", "Unit", "Bài", "Unit", "単元"],
  ["#works label", "活動類型", "Activity type", "Loại hoạt động", "Jenis aktivitas", "活動の種類"],
  ["#works label", "學生", "Student", "Học viên", "Siswa", "学習者"],
  ["#works label", "評量分析範圍", "Assessment analysis scope", "Phạm vi phân tích đánh giá", "Cakupan analisis penilaian", "評価分析の範囲"],
  ["#works h3", "班級名單與發放進度", "Class roster and release progress", "Danh sách lớp và tiến độ phát bài", "Daftar kelas dan kemajuan pembagian", "クラス名簿と配布進捗"],
  ["#works .sub", "以本班目前啟用且已綁定座號的名單為準。只計這一份發放；歷次紀錄不互相覆寫。", "Uses active class members with assigned seat numbers. Counts this release only; attempts never overwrite each other.", "Dùng danh sách đang hoạt động có số thứ tự. Chỉ tính lần phát này; các lần làm bài không ghi đè nhau.", "Gunakan anggota kelas aktif dengan nomor urut. Hanya hitung pembagian ini; percobaan tidak saling menimpa.", "有効な座席番号付きクラス名簿を使用。この配布のみ集計し、履歴を相互に上書きしません。"],
  ["#works label", "發放活動", "Released activity", "Hoạt động đã phát", "Aktivitas yang dibagikan", "配布活動"],
  ["#works .sub", "請先選一份活動。", "Select an activity first.", "Chọn một hoạt động trước.", "Pilih aktivitas terlebih dahulu.", "まず活動を選択してください。"],
  ["#works h3", "詞句練習與常錯統計", "Vocabulary and sentence practice / common errors", "Luyện từ và câu / lỗi thường gặp", "Latihan kosakata dan kalimat / kesalahan umum", "語彙・文型練習と頻出誤答"],
  ["#works .sub", "只計已同步的實際作答；翻字卡、看提示不等於答錯。字卡自評與客觀作答分開。非程度認證分數。", "Counts synced answers only. Flipping cards or viewing hints is not an error. Card self-ratings are separate from objective answers. Not a proficiency certification score.", "Chỉ tính bài làm đã đồng bộ. Lật thẻ hay xem gợi ý không phải trả lời sai. Tự đánh giá thẻ tách khỏi bài khách quan. Không phải điểm chứng nhận trình độ.", "Hanya hitung jawaban tersinkron. Membalik kartu atau melihat petunjuk bukan salah. Penilaian diri kartu terpisah dari jawaban objektif. Bukan nilai sertifikasi kemampuan.", "同期済み回答のみ集計。カードをめくる・ヒントを見ることは誤答ではありません。自己評価と客観回答は別集計。能力認定の得点ではありません。"],
  ["#works h4", "各類詞句練習送出狀況", "Submission status by practice type", "Trạng thái nộp theo loại luyện tập", "Status pengiriman menurut jenis latihan", "練習種類別の提出状況"],
  ["#works .sub", "同一學生同一項目的重練只計一筆；總可練習項目數未核對，不顯示完成百分比。字卡為自評，不等同答對。", "Repeated practice counts once per student and item. No completion percentage before total items are verified. Card self-ratings do not equal correct answers.", "Mỗi mục luyện lặp của một học viên chỉ tính một lần. Không hiển thị phần trăm khi chưa xác nhận tổng mục. Tự đánh giá thẻ không đồng nghĩa đúng.", "Latihan berulang dihitung sekali per siswa dan item. Persentase tidak ditampilkan sebelum total item terverifikasi. Penilaian diri kartu bukan jawaban benar.", "同じ学習者・項目の再練習は1件。総項目数確認前は完了率を表示しません。カード自己評価は正解と同義ではありません。"],
  ["#works h4", "常錯詞彙／構式（按答錯次數）", "Common vocabulary / construction errors (by error count)", "Lỗi từ vựng / cấu trúc thường gặp (theo số lỗi)", "Kesalahan kosakata / konstruksi umum (jumlah kesalahan)", "頻出語彙・構文誤答（回数順）"],
  ["#works .sub", "點長條查看相關教材線索與學生紀錄；長度代表錯答次數，不是程度評分。", "Select a bar for source clues and student records. Length is number of errors, not proficiency.", "Chọn thanh để xem manh mối và hồ sơ học viên. Độ dài là số lỗi, không phải điểm trình độ.", "Pilih batang untuk petunjuk materi dan catatan siswa. Panjang berarti jumlah salah, bukan kemampuan.", "棒を選択して教材手がかりと個別記録を確認。長さは誤答回数であり能力得点ではありません。"],
  ["#works h3", "班級進度一覽", "Class progress overview", "Tổng quan tiến độ lớp", "Ringkasan kemajuan kelas", "クラス進捗一覧"],
  ["#works .sub", "目前範圍沒有已上傳的自學錄音或已交卷的口語錄音。", "No uploaded self-study recordings or submitted oral recordings in this scope.", "Không có bản ghi tự học hoặc nói đã nộp trong phạm vi này.", "Tidak ada rekaman mandiri atau rekaman lisan yang dikirim dalam cakupan ini.", "この範囲に自習録音・提出済み口頭録音はありません。"],
  ["#works h3", "學習狀態", "Learning status", "Trạng thái học tập", "Status belajar", "学習状況"],
  ["#works .sub", "計算的是已產生的活動紀錄，不是全班應繳人數。點圖表可篩選下方清單。", "Counts activity records, not the class roster. Select the chart to filter the list below.", "Đếm hồ sơ hoạt động, không phải số học viên phải nộp. Chọn biểu đồ để lọc danh sách.", "Hitung catatan aktivitas, bukan seluruh daftar siswa. Pilih bagan untuk menyaring daftar.", "活動記録の件数であり提出対象人数ではありません。グラフから一覧を絞り込みます。"],
  ["#works [data-state=\"all\"]", "全部紀錄", "All records", "Tất cả hồ sơ", "Semua catatan", "全記録"],
  ["#works [data-state=\"done\"]", "已完成", "Completed", "Đã hoàn thành", "Selesai", "完了"],
  ["#works [data-state=\"ongoing\"]", "進行中", "In progress", "Đang thực hiện", "Sedang berjalan", "進行中"],
  ["#works [data-state=\"voice\"]", "有錄音", "With recording", "Có bản ghi", "Ada rekaman", "録音あり"],
  ["#works [data-state=\"pending\"]", "待回饋", "Awaiting feedback", "Chờ phản hồi", "Menunggu umpan balik", "フィードバック待ち"],
  ["#works h3", "依題目檢視評量", "Review assessment by question", "Xem đánh giá theo câu", "Tinjau penilaian per soal", "設問別の評価確認"],
  ["#works .sub", "先選一個單元，再依閱讀、聽力、口語或已確認目標檢視題目；不同版本的題目不混算。", "Choose a unit, then review reading, listening, speaking or verified goals. Different versions are counted separately.", "Chọn bài rồi xem theo đọc, nghe, nói hoặc mục tiêu đã xác nhận. Không trộn các phiên bản.", "Pilih unit lalu tinjau membaca, menyimak, berbicara atau tujuan terverifikasi. Versi berbeda dihitung terpisah.", "単元を選び、読解・聴解・口頭・確認済み目標別に確認。版の異なる問題は別集計します。"],
  ["#works .sub", "這個篩選範圍目前沒有紀錄。", "No records in this filter.", "Không có hồ sơ trong bộ lọc này.", "Tidak ada catatan dalam filter ini.", "この条件に該当する記録はありません。"],
  ["#works button", "清除詞句篩選", "Clear word/sentence filter", "Xóa lọc từ/câu", "Hapus filter kata/kalimat", "語句フィルターを解除"],
  ["body.staff #app button", "開啟課程", "Open course", "Mở khóa học", "Buka kursus", "コースを開く"],
  ["body.staff #app button", "安排發放", "Arrange release", "Sắp xếp phát bài", "Atur pembagian", "配布を設定"],
  ["body.staff #app h4", "教師教案", "Teacher lesson plan", "Giáo án giáo viên", "Rencana pelajaran guru", "教師用授業案"],
  [".prep-plan-stage-meta", "生成簡報後，這裡會依投影片順序整理活動指令、時間和教師備註。", "After slide generation, activity instructions, time and teacher notes appear here in slide order.", "Sau khi tạo slide, hướng dẫn hoạt động, thời gian và ghi chú giáo viên xuất hiện theo thứ tự.", "Setelah slide dibuat, instruksi aktivitas, waktu dan catatan guru muncul sesuai urutan slide.", "スライド生成後、活動指示・時間・教師メモをスライド順に整理します。"],
  ["#slide-version", "尚無簡報", "No slides yet", "Chưa có slide", "Belum ada slide", "スライドなし"],
  ["#slide-present-toggle", "投影放大／全螢幕預覽", "Enlarge projection / full-screen preview", "Phóng to / xem trước toàn màn hình", "Perbesar proyeksi / pratinjau layar penuh", "投影拡大／全画面プレビュー"],
  ["body.staff #app label", "簡報配色", "Slide theme", "Màu slide", "Tema warna slide", "スライド配色"],
  ["#slide-theme-picker-laser", "雷射筆", "Laser pointer", "Bút chỉ laser", "Penunjuk laser", "レーザーポインター"],
  ["body.staff #app p", "核准教學目標並生成草稿後，就能使用互動簡報。", "Approve lesson goals and generate a draft to use interactive slides.", "Duyệt mục tiêu và tạo bản nháp để dùng slide tương tác.", "Setujui tujuan dan buat draf untuk menggunakan slide interaktif.", "授業目標を承認し下書きを生成すると対話型スライドを使えます。"],
  ["body.staff #app summary", "教師帶課指引與頁面管理", "Teaching guide and slide management", "Hướng dẫn dạy và quản lý trang", "Panduan mengajar dan kelola halaman", "授業ガイドとページ管理"],
  ["#note,.work-feedback", "已開啟核准課程；重新儲存才會建立新版本。", "Approved course opened; save again to create a new version.", "Đã mở khóa học duyệt; lưu lại mới tạo phiên bản mới.", "Kursus disetujui dibuka; simpan lagi untuk versi baru.", "承認済みコースを開きました。再保存時のみ新版を作成します。"],
  ["body.staff #app .small", "本題型素材尚未齊備：須加入指定的題目圖，或三個對應選項圖。", "Question media is incomplete: add the required question picture or three corresponding option pictures.", "Thiếu tư liệu câu hỏi: thêm ảnh câu hỏi hoặc ba ảnh lựa chọn tương ứng.", "Media soal belum lengkap: tambahkan gambar soal atau tiga gambar pilihan terkait.", "必要な素材が未完成です。指定の問題画像、または対応する3つの選択肢画像を追加してください。"],
  ["[data-exam-key-review]", "選項文字已變更，原本的答案序號沒有自動更改。請核對正確選項。", "Options were edited; the answer index was not automatically changed. Verify the correct option.", "Đã sửa lựa chọn; số đáp án không tự đổi. Xác nhận lại lựa chọn đúng.", "Pilihan diubah; indeks jawaban tidak otomatis berubah. Verifikasi pilihan benar.", "選択肢を編集しました。正解番号は自動変更されません。正解を確認してください。"],
  ["[data-exam-key-review]", "請核對新講稿是否支持正解，並確認解析一致。原答案和解析不會自動改寫。", "Check that the new script supports the correct answer and matches the explanation. Original answer and explanation are not automatically rewritten.", "Kiểm tra kịch bản mới phù hợp đáp án và giải thích. Đáp án và giải thích gốc không tự viết lại.", "Periksa naskah baru mendukung jawaban dan penjelasan. Jawaban dan penjelasan asli tidak otomatis diubah.", "新しい台本が正解を裏付け、解説と一致するか確認してください。元の正解と解説は自動変更されません。"],
  ["body.staff #app .small", "這題沒有作答音檔。", "No response audio for this question.", "Chưa có âm thanh làm bài cho câu này.", "Tidak ada audio pengerjaan untuk soal ini.", "この設問に解答用音声がありません。"],
  ["body.staff #app label.field", "情境／對話講稿（學生是否會聽到由下方設定）", "Scenario/dialogue script (set what learners hear below)", "Kịch bản tình huống/hội thoại (cài đặt phần học viên nghe ở dưới)", "Naskah situasi/dialog (atur yang didengar siswa di bawah)", "場面／会話台本（学習者が聞く内容は下で設定）"],
  ["body.staff #app legend", "學生實際會聽到的內容", "Content learners will hear", "Nội dung học viên thực sự nghe", "Konten yang benar-benar didengar siswa", "学習者が実際に聞く内容"],
  ["body.staff #app button", "試聽情境／對話", "Preview scenario/dialogue audio", "Nghe thử tình huống/hội thoại", "Pratinjau audio situasi/dialog", "場面／会話音声を試聴"],
  ["body.staff #app button", "試聽題幹／提問", "Preview prompt audio", "Nghe thử câu hỏi", "Pratinjau audio pertanyaan", "質問音声を試聴"],
  ["body.staff #app button", "試聽選項", "Preview option audio", "Nghe thử lựa chọn", "Pratinjau audio pilihan", "選択肢音声を試聴"],
  ["body.staff #app button", "生成作答用聽力音檔", "Generate listening audio for assessment", "Tạo âm thanh nghe để làm bài", "Buat audio menyimak untuk penilaian", "解答用聴解音声を生成"],
  ["body.staff #app label.field", "或上傳按同一順序錄製的作答音檔（MP3／M4A／WAV）", "Or upload assessment audio recorded in the same order (MP3/M4A/WAV)", "Hoặc tải âm thanh ghi theo cùng thứ tự (MP3/M4A/WAV)", "Atau unggah audio penilaian yang direkam dalam urutan sama (MP3/M4A/WAV)", "または同じ順番で録音した解答用音声（MP3/M4A/WAV）をアップロード"],
  ["[data-exam-final]", "目前還沒有與設定一致的完整音檔。", "No complete audio matches the current settings yet.", "Chưa có âm thanh hoàn chỉnh phù hợp cài đặt.", "Belum ada audio lengkap yang sesuai pengaturan.", "設定に一致する完全な音声がまだありません。"],
  [".exam-theatre p", "可展開各題檢查文字、圖片和音檔。修改先套用至草稿，關閉後再按「儲存評量草稿」。", "Expand each question to inspect text, pictures and audio. Changes apply to the draft; close and select Save assessment draft.", "Mở từng câu để kiểm tra chữ, ảnh, âm thanh. Sửa vào bản nháp; đóng rồi lưu bản nháp đánh giá.", "Buka setiap soal untuk memeriksa teks, gambar dan audio. Perubahan berlaku pada draf; tutup lalu simpan draf penilaian.", "各設問を展開して文字、画像、音声を確認。変更を下書きに適用し、閉じて評価下書きを保存してください。"],
  [".exam-theatre summary", "試答設定（本次）", "Trial settings (this attempt)", "Cài đặt làm thử (lần này)", "Pengaturan uji coba (kali ini)", "今回の試答設定"],
  [".exam-theatre label.inline", "模擬順序作答（不能回上一題）", "Sequential trial (no previous question)", "Làm thử theo thứ tự (không quay về câu trước)", "Uji berurutan (tidak dapat kembali)", "順番に試答（前の問題に戻れません）"],
  [".exam-theatre label.inline", "播放提示叮聲（分段音檔不重疊）", "Play cue chime (audio clips do not overlap)", "Phát tiếng báo (đoạn âm thanh không chồng nhau)", "Putar bunyi isyarat (audio tidak tumpang tindih)", "合図音を再生（音声は重なりません）"],
  [".exam-theatre p", "修改後請重核答案或音檔；補三張選項圖。", "After editing, recheck the answer or audio and add three option pictures.", "Sau khi sửa, kiểm tra đáp án hoặc âm thanh và thêm ba ảnh lựa chọn.", "Setelah mengedit, periksa ulang jawaban atau audio dan tambahkan tiga gambar pilihan.", "編集後は正解・音声を再確認し、選択肢画像3枚を補ってください。"],
  ["#app p", "從教材、教學目標出發，建立互動簡報、自學與評量活動。", "Build interactive slides, self-study and assessments from materials and goals.", "Tạo bài trình chiếu tương tác, tự học và đánh giá từ tài liệu và mục tiêu.", "Buat slide interaktif, belajar mandiri dan penilaian dari materi dan tujuan.", "教材と目標から対話型スライド、自習、評価を作成します。"],
  ["#app .kicker", "免登入體驗", "Try without signing in", "Trải nghiệm không đăng nhập", "Coba tanpa masuk", "ログインせずに体験"],
  ["#app .kicker", "學生由此進", "Student entrance", "Lối vào học viên", "Masuk sebagai siswa", "学習者はこちら"],
  ["#reanalyze-current-material", "AI 重新整理教材", "Reorganize materials with AI", "Sắp xếp lại tài liệu bằng AI", "Susun ulang materi dengan AI", "AIで教材を再整理"],
  ["body.staff #app .small", "不必重傳；整理後只需逐區核對。", "No re-upload needed; review each section after organizing.", "Không cần tải lại; kiểm tra từng phần sau khi sắp xếp.", "Tidak perlu unggah ulang; periksa setiap bagian setelah disusun.", "再アップロード不要。整理後に各区分を確認してください。"],
  ["#material-check-all", "⚡ 一鍵全部核對分區", "⚡ Verify all sections", "⚡ Xác nhận tất cả các phần", "⚡ Verifikasi semua bagian", "⚡ 全区分を一括確認"],
  [".material-card-tag", "教材內容", "Material content", "Nội dung tài liệu", "Isi materi", "教材内容"],
  [".material-reading-note", "閱讀排版 · 僅整理呈現，不改教材文字。", "Reading layout · presentation only; source text is unchanged.", "Bố cục đọc · chỉ trình bày, không đổi văn bản gốc.", "Tata letak baca · hanya tampilan, teks asli tidak berubah.", "読みやすく整形するだけで、原文は変更しません。"],
  ["body.staff #app summary", "查看此區原始辨識文字", "View original recognized text", "Xem văn bản nhận dạng gốc", "Lihat teks asli hasil pengenalan", "この区分の認識原文を表示"],
  ["body.staff #app button", "拆分這一區", "Split this section", "Tách phần này", "Pisahkan bagian ini", "この区分を分割"],
  ["body.staff #app button", "與原文相鄰區合併", "Merge with adjacent source section", "Gộp với phần liền kề trong bản gốc", "Gabung dengan bagian sumber di sebelahnya", "原文の隣接区分と結合"],
  ["body.staff #app button", "重新命名", "Rename", "Đổi tên", "Ubah nama", "名前を変更"],
  [".material-order-caption", "本次核對順序（不改授課內容）", "Review order (teaching content unchanged)", "Thứ tự kiểm tra (không đổi nội dung dạy)", "Urutan pemeriksaan (isi ajar tidak berubah)", "確認順序（授業内容は変更しません）"],
  ["#move-material-up", "向上移動", "Move up", "Di chuyển lên", "Pindah ke atas", "上へ移動"],
  ["#move-material-down", "向下移動", "Move down", "Di chuyển xuống", "Pindah ke bawah", "下へ移動"],
  [".material-main-edit", "編輯分區內容", "Edit section content", "Sửa nội dung phần", "Edit isi bagian", "区分内容を編集"],
  [".material-card-remove", "從教材移除", "Remove from material", "Xóa khỏi tài liệu", "Hapus dari materi", "教材から削除"],
  [".unit-mark", "取消本區核對", "Undo section confirmation", "Hủy xác nhận phần này", "Batalkan konfirmasi bagian", "この区分の確認を解除"],
  [".unit-mark", "確認這區", "Confirm this section", "Xác nhận phần này", "Konfirmasi bagian ini", "この区分を確認"],
  ["body.staff #app .small", "另起一行輸入 可以手動分區。", "Enter a separate line to divide sections manually.", "Nhập trên dòng riêng để chia phần thủ công.", "Masukkan di baris terpisah untuk membagi bagian manual.", "別の行に入力して手動で区分できます。"],
  ["body.staff #app .small", "目前無法讀取此清單，既有資料不受影響。", "This list cannot currently be loaded. Existing data is unchanged.", "Chưa thể tải danh sách. Dữ liệu hiện có không đổi.", "Daftar belum dapat dimuat. Data yang ada tidak berubah.", "現在リストを読み込めません。既存データは変更されません。"],
  ["body.staff #app label.field", "分區名稱", "Section name", "Tên phần", "Nama bagian", "区分名"],
  ["body.staff #app button", "套用修改", "Apply edits", "Áp dụng chỉnh sửa", "Terapkan perubahan", "編集を適用"],
  ["body.staff #app button", "取消修改", "Cancel edits", "Hủy chỉnh sửa", "Batalkan perubahan", "編集を取り消す"],
  ["#prep-local", "此分頁已暫存", "This tab has been saved temporarily", "Đã lưu tạm tab này", "Tab ini telah disimpan sementara", "このタブは一時保存済み"],
  ["body.staff #app button", "前往待核對區", "Go to unconfirmed section", "Đến phần chưa xác nhận", "Buka bagian belum dikonfirmasi", "未確認の区分へ"],
  ["body.staff #app .small", "讓 AI 判斷內容關係與分區；可明確辨識的頁碼、重複頁首及封面署名會移到原稿備查。", "AI identifies relationships and sections; clear page numbers, repeated headers and cover credits are kept in the original for reference.", "AI nhận diện quan hệ và phân phần; số trang, đầu trang lặp và tên trên bìa được giữ trong bản gốc để đối chiếu.", "AI mengenali hubungan dan bagian; nomor halaman, header berulang dan nama pada sampul disimpan pada naskah asli untuk referensi.", "AIが内容の関連と区分を判断。明確なページ番号、重複見出し、表紙署名は原稿に保管します。"],
  ["#note,.work-feedback", "已存入教材庫。既有課程和已發放內容不會變更。", "Saved to the material library. Existing courses and released content are unchanged.", "Đã lưu vào kho tài liệu. Khóa học và nội dung đã phát không đổi.", "Disimpan ke pustaka materi. Kursus dan konten yang sudah dibagikan tidak berubah.", "教材ライブラリに保存しました。既存コース・配布済み内容は変更しません。"],
  ["#prep-step-status", "教材庫：繼續未完成的備課，或取用已核對的教材。", "Material library: resume unfinished preparation or use verified materials.", "Kho tài liệu: tiếp tục soạn bài hoặc dùng tài liệu đã xác nhận.", "Pustaka materi: lanjutkan persiapan atau gunakan materi terverifikasi.", "教材ライブラリ：未完了の準備を再開、または確認済み教材を使用"],
  ["#material-library-results .small", "目前只有核對教材，尚未連結完整課程。", "Only verified materials are available; no complete course is linked yet.", "Hiện chỉ có tài liệu đã xác nhận; chưa liên kết khóa học hoàn chỉnh.", "Hanya materi terverifikasi tersedia; belum terhubung ke kursus lengkap.", "確認済み教材のみ。完全なコースは未連携です。"],
  ["#material-library-results button", "到課程庫查找", "Find in course library", "Tìm trong kho khóa học", "Cari di pustaka kursus", "コースライブラリで探す"],
  ["#material-library-results button", "從教材備課", "Prepare from material", "Soạn bài từ tài liệu", "Siapkan dari materi", "教材から授業準備"],
  ["#material-library-results button", "封存教材", "Archive material", "Lưu trữ tài liệu", "Arsipkan materi", "教材をアーカイブ"],
  ["#material-library-results .small,#course-assignment-results .small", "尚無可恢復的項目。", "Nothing to restore.", "Chưa có mục có thể khôi phục.", "Tidak ada item yang dapat dipulihkan.", "復元できる項目はありません。"],
  ["#file-name", "已載入核對教材，不需重新辨識。", "Verified material loaded; recognition is not needed again.", "Đã tải tài liệu xác nhận; không cần nhận dạng lại.", "Materi terverifikasi dimuat; tidak perlu pengenalan ulang.", "確認済み教材を読み込みました。再認識は不要です。"],
  ["#note,.work-feedback", "教材已取用。設好本課目標後即可生成，不會改動原有課程。", "Material selected. Set lesson goals to generate; original courses remain unchanged.", "Đã chọn tài liệu. Đặt mục tiêu bài học để tạo; khóa học gốc không đổi.", "Materi dipilih. Tetapkan tujuan pelajaran untuk membuat; kursus asli tidak berubah.", "教材を取得しました。授業目標設定後に生成できます。元のコースは変更しません。"],
  ["#prep-step-status", "課程庫：開啟核准版本。", "Course library: open an approved version.", "Kho khóa học: mở phiên bản đã duyệt.", "Pustaka kursus: buka versi yang disetujui.", "コースライブラリ：承認済み版を開く"],
  ["#course-assignment-results p", "選班級和教材即可新增課程。不必生成簡報，也不會自動對學生發放。", "Select a class and material to add a course. No slides are generated or automatically released.", "Chọn lớp và tài liệu để thêm khóa học. Không cần tạo slide hay tự động phát.", "Pilih kelas dan materi untuk menambah kursus. Tidak perlu membuat slide atau membagikan otomatis.", "クラスと教材を選ぶとコースを追加できます。スライド生成・自動配布は行いません。"],
  ["#course-assignment-results label.field", "教材", "Material", "Tài liệu", "Materi", "教材"],
  ["#course-assignment-results button", "新增班級課程", "Add class course", "Thêm khóa học cho lớp", "Tambah kursus kelas", "クラスコースを追加"],
  ["#course-assignment-results p", "尚未安排班級課程。", "No class course assigned yet.", "Chưa xếp khóa học cho lớp.", "Belum ada kursus kelas.", "クラスコースは未設定です。"],
  ["#course-assignment-results p", "教材安排不等於發放；正式發放後才進入學生的「我的課程」。", "Assignment is not release; formally released activities appear in students’ My Courses.", "Xếp tài liệu không phải phát bài; chỉ nội dung đã phát mới xuất hiện trong Khóa học của tôi.", "Penetapan materi bukan pembagian; hanya aktivitas yang dirilis muncul di Kursus Saya.", "教材設定は配布ではありません。正式配布後に学習者の「マイコース」に表示されます。"],
  ["#course-assignment-results button", "查看本班發放與學習紀錄", "View class releases and learning records", "Xem bài đã phát và hồ sơ học của lớp", "Lihat pembagian dan riwayat belajar kelas", "クラスの配布・学習記録を確認"],
  ["#course-assignment-results button", "移除這項安排", "Remove assignment", "Xóa phân công này", "Hapus penetapan ini", "この設定を削除"],
  ["#note,.work-feedback", "已新增班級課程；尚未發放給學生。", "Class course added; not released to students.", "Đã thêm khóa học cho lớp; chưa phát cho học viên.", "Kursus kelas ditambahkan; belum dibagikan ke siswa.", "クラスコースを追加しました。学習者には未配布です。"],
  ["#course-assignment-results button", "本班已安排這份教材", "Material already assigned to this class", "Tài liệu đã được xếp cho lớp này", "Materi sudah ditetapkan untuk kelas ini", "この教材はクラスに設定済み"],
  ["#prep-step-status", "班級與學生帳號設定。", "Class and student account settings.", "Cài đặt lớp và tài khoản học viên.", "Pengaturan kelas dan akun siswa.", "クラスと学習者アカウント設定"],
  ["#study-reader .small", "從核對好的課文帶入對話、生詞、拼音與英譯。", "Import dialogue, vocabulary, pinyin and English translations from verified text.", "Nhập hội thoại, từ mới, pinyin và bản dịch Anh từ văn bản đã xác nhận.", "Impor dialog, kosakata, pinyin dan terjemahan Inggris dari teks terverifikasi.", "確認済み本文から会話、語彙、ピンイン、英訳を取り込みます。"],
  ["#study-import-reader", "帶入已核對教材", "Import verified materials", "Nhập tài liệu đã xác nhận", "Impor materi terverifikasi", "確認済み教材を取り込む"],
  ["body.staff #app p", "還沒有自學活動。先準備簡報，再用上方按鈕生成自學內容。", "No self-study activity yet. Prepare slides, then generate self-study above.", "Chưa có hoạt động tự học. Chuẩn bị slide rồi tạo nội dung tự học ở trên.", "Belum ada aktivitas mandiri. Siapkan slide, lalu buat konten mandiri di atas.", "自習活動はまだありません。スライド準備後、上のボタンで自習を生成してください。"],
  ["body.staff #app .small", "儲存包含簡報、自學和評量的新版本，不會覆蓋之前已核准或已發放的內容。", "Save a new version of slides, self-study and assessment; previously approved or released content is not overwritten.", "Lưu phiên bản mới của slide, tự học và đánh giá; không ghi đè nội dung đã duyệt hoặc phát.", "Simpan versi baru slide, belajar mandiri dan penilaian; konten yang disetujui atau dibagikan tidak ditimpa.", "スライド、自習、評価の新版を保存。承認・配布済み内容は上書きしません。"],
  ["body.staff #app summary", "既有個人連結（選用）", "Existing personal link (optional)", "Liên kết cá nhân hiện có (tùy chọn)", "Tautan pribadi yang ada (opsional)", "既存の個人リンク（任意）"],
  ["body.staff #app p", "選定班級與已核准單元後，為一位學生建立個人 QR Code。請個別轉交，勿貼在全班群組。", "After selecting a class and approved unit, generate a personal QR code for one student. Share privately, never in the whole-class group.", "Chọn lớp và bài đã duyệt rồi tạo QR cá nhân cho một học viên. Gửi riêng, không đăng trong nhóm lớp.", "Pilih kelas dan unit disetujui, lalu buat QR pribadi untuk satu siswa. Bagikan secara pribadi, bukan grup kelas.", "クラスと承認済み単元を選び、学習者一人の個人QRを作成します。クラス全体には共有せず個別に渡してください。"],
  ["body.staff #app label", "座號", "Seat number", "Số thứ tự", "Nomor urut", "座席番号"],
  ["body.staff #app label", "本班學習者", "Learners in this class", "Học viên trong lớp", "Siswa kelas ini", "このクラスの学習者"],
  ["body.staff #app .small", "尚未選定要發放的版本。", "No release version selected.", "Chưa chọn phiên bản phát.", "Versi untuk dibagikan belum dipilih.", "配布する版が未選択です。"],
  ["body.staff #app .small", "可在學習歷程中檢視已留下的自學或評量紀錄。", "View existing self-study or assessment records in learning history.", "Xem hồ sơ tự học hoặc đánh giá trong lịch sử học tập.", "Lihat catatan belajar mandiri atau penilaian di riwayat belajar.", "自習・評価の記録は学習履歴から確認できます。"],
  ["body.staff #app h3", "本班進行中的活動", "Active class activities", "Hoạt động đang diễn ra của lớp", "Aktivitas kelas yang sedang berjalan", "クラスで進行中の活動"],
  ["body.staff #app p", "這個班級目前沒有進行中的活動。", "There are no active activities in this class.", "Lớp này chưa có hoạt động đang diễn ra.", "Tidak ada aktivitas yang sedang berjalan di kelas ini.", "このクラスに進行中の活動はありません。"],
  ["#note,.work-feedback", "班級已建立並選取。請選課程再發放。", "Class created and selected. Choose a course before release.", "Đã tạo và chọn lớp. Chọn khóa học rồi phát.", "Kelas dibuat dan dipilih. Pilih kursus sebelum membagikan.", "クラスを作成・選択しました。コースを選んで配布してください。"],
  [
    "#exit",
    "登出",
    "Sign out",
    "Đăng xuất",
    "Keluar",
    "ログアウト"
  ],
  [
    "#prep-quick",
    "新增教材／開始備課",
    "New material / plan lesson",
    "Thêm tài liệu / soạn bài",
    "Materi baru / siapkan pelajaran",
    "教材追加・授業準備"
  ],
  [
    "#prep-material-library",
    "開啟教材庫",
    "Material library",
    "Kho tài liệu",
    "Pustaka materi",
    "教材ライブラリ"
  ],
  [
    "#prep-library",
    "開啟課程庫",
    "Course library",
    "Kho khóa học",
    "Pustaka kursus",
    "コースライブラリ"
  ],
  [
    "#prep-accounts",
    "班級與學生",
    "Classes and students",
    "Lớp và học viên",
    "Kelas dan siswa",
    "クラス・学習者"
  ],
  [
    "#archive-material",
    "將核對教材存入教材庫",
    "Save reviewed material",
    "Lưu tài liệu đã kiểm tra",
    "Simpan materi terverifikasi",
    "確認済み教材を保存"
  ],
  [
    "#organize-paste",
    "請 AI 分析貼上內容",
    "Analyze pasted text with AI",
    "Phân tích văn bản bằng AI",
    "Analisis teks dengan AI",
    "貼り付けた文をAIで分析"
  ],
  [
    "#split-unit",
    "在游標處插入 ---",
    "Insert --- at cursor",
    "Chèn --- tại con trỏ",
    "Sisipkan --- di kursor",
    "カーソル位置に --- を挿入"
  ],
  [
    "#analyze",
    "AI 擬定教學目標（預設 3 項）",
    "Draft learning goals with AI (default 3)",
    "Tạo mục tiêu bằng AI (mặc định 3)",
    "Buat tujuan dengan AI (bawaan 3)",
    "AIで学習目標を作成（初期値3件）"
  ],
  [
    "#add-goal",
    "新增教學目標",
    "Add learning goal",
    "Thêm mục tiêu",
    "Tambah tujuan belajar",
    "学習目標を追加"
  ],
  [
    "#request-tbcl",
    "重新推送建議",
    "Refresh suggestions",
    "Tạo lại gợi ý",
    "Perbarui saran",
    "提案を再取得"
  ],
  [
    "#skip-tbcl",
    "本課不加補充",
    "Skip supplements",
    "Không bổ sung",
    "Lewati tambahan",
    "補足なし"
  ],
  [
    "#confirm-tbcl",
    "確認所選補充",
    "Confirm selections",
    "Xác nhận mục đã chọn",
    "Konfirmasi pilihan",
    "選択を確定"
  ],
  [
    "#generate",
    "生成互動簡報草稿",
    "Generate interactive slide draft",
    "Tạo bản nháp slide tương tác",
    "Buat draf slide interaktif",
    "対話型スライドの下書き作成"
  ],
  [
    "#prev-slide,#class-read-prev,[data-class-prev]",
    "上一張",
    "Previous slide",
    "Slide trước",
    "Slide sebelumnya",
    "前のスライド"
  ],
  [
    "#next-slide,#class-read-next,[data-class-next]",
    "下一張",
    "Next slide",
    "Slide tiếp theo",
    "Slide berikutnya",
    "次のスライド"
  ],
  [
    "#preview-classroom",
    "預覽簡報",
    "Preview slides",
    "Xem trước slide",
    "Pratinjau slide",
    "スライド確認"
  ],
  [
    "#start-classroom",
    "開始上課",
    "Start teaching",
    "Bắt đầu dạy",
    "Mulai mengajar",
    "授業開始"
  ],
  [
    "#open-class-question",
    "分享課堂簡報",
    "Share classroom slides",
    "Chia sẻ slide lớp học",
    "Bagikan slide kelas",
    "授業用スライドを共有"
  ],
  [
    "#download-slides",
    "匯出互動 HTML",
    "Export interactive HTML",
    "Xuất HTML tương tác",
    "Ekspor HTML interaktif",
    "対話型HTMLを出力"
  ],
  [
    "#reopen",
    "讀回已存單元",
    "Open saved unit",
    "Mở bài đã lưu",
    "Buka unit tersimpan",
    "保存済み単元を開く"
  ],
  [
    "#student-new",
    "建立學習者",
    "Create learner",
    "Tạo học viên",
    "Buat akun siswa",
    "学習者を作成"
  ],
  [
    "#study-generate",
    "依核對教材生成自學草稿",
    "Generate self-study draft from reviewed material",
    "Tạo bản nháp tự học từ tài liệu đã kiểm tra",
    "Buat draf belajar mandiri dari materi terverifikasi",
    "確認済み教材から自習の下書き作成"
  ],
  [
    "#study-course,#exam-course",
    "從課程庫選擇",
    "Choose from course library",
    "Chọn từ kho khóa học",
    "Pilih dari pustaka kursus",
    "コースライブラリから選ぶ"
  ],
  [
    "#study-new-activity",
    "新增自學活動",
    "Add self-study activity",
    "Thêm hoạt động tự học",
    "Tambah aktivitas belajar mandiri",
    "自習活動を追加"
  ],
  [
    "#study-learner-preview,#exam-learner-preview",
    "用學生畫面預覽",
    "Preview as learner",
    "Xem trước như học viên",
    "Pratinjau sebagai siswa",
    "学習者画面を確認"
  ],
  [
    "#study-save-private",
    "儲存私人自學草稿",
    "Save private study draft",
    "Lưu bản nháp tự học riêng",
    "Simpan draf belajar pribadi",
    "自習の非公開下書きを保存"
  ],
  [
    "#study-load-private",
    "讀回私人自學草稿",
    "Open private study draft",
    "Mở bản nháp tự học riêng",
    "Buka draf belajar pribadi",
    "自習の非公開下書きを開く"
  ],
  [
    "#exam-generate",
    "生成單元評量",
    "Generate classroom assessment draft",
    "Tạo bản nháp đánh giá lớp",
    "Buat draf penilaian kelas",
    "授業内評価の下書き作成"
  ],
  [
    "#exam-review-paper",
    "跨教材總複習 · 50 題",
    "Multi-material review · 50 questions",
    "Ôn tập nhiều tài liệu · 50 câu",
    "Ulasan lintas materi · 50 soal",
    "教材横断復習・50問"
  ],
  [
    "#save",
    "儲存核准版本",
    "Save approved version",
    "Lưu phiên bản đã duyệt",
    "Simpan versi disetujui",
    "承認済み版を保存"
  ],
  [
    "[data-course-save]",
    "儲存核准單元",
    "Save approved unit",
    "Lưu bài đã duyệt",
    "Simpan unit disetujui",
    "承認済み単元を保存"
  ],
  [
    "#issue-study",
    "開放學生自學",
    "Release self-study",
    "Mở hoạt động tự học",
    "Buka belajar mandiri",
    "自習を公開"
  ],
  [
    "#issue-exam",
    "開放學習評量",
    "Release assessment",
    "Mở bài đánh giá",
    "Buka penilaian",
    "評価を公開"
  ],
  [
    "#reveal-pw",
    "顯示密碼",
    "Show password",
    "Hiện mật khẩu",
    "Tampilkan kata sandi",
    "パスワード表示"
  ],
  [
    "#q20-test",
    "試錄 2 秒",
    "Test recording for 2 seconds",
    "Thử ghi âm 2 giây",
    "Uji rekaman 2 detik",
    "2秒間録音テスト"
  ],
  [
    "#q20-skip",
    "略過此題（未作答）",
    "Skip this question",
    "Bỏ qua câu này",
    "Lewati soal ini",
    "この問題を飛ばす"
  ],
  [
    "#q20-skip",
    "略過口語試錄",
    "Skip speaking recording test",
    "Bỏ qua thử ghi âm nói",
    "Lewati uji rekaman lisan",
    "発話録音テストを飛ばす"
  ],
  [
    "#q20-play",
    "播放聽力",
    "Play listening audio",
    "Phát audio nghe",
    "Putar audio simakan",
    "リスニング音声再生"
  ],
  [
    "#q20-matrix-skip",
    "略過整組（未作答）",
    "Skip entire group",
    "Bỏ qua cả nhóm câu",
    "Lewati seluruh kelompok",
    "問題グループを飛ばす"
  ],
  [
    "#q20-stop,#study-stop,#stop",
    "停止錄音",
    "Stop recording",
    "Dừng ghi âm",
    "Hentikan rekaman",
    "録音停止"
  ],
  [
    "#q20-voice",
    "確認本題錄音",
    "Confirm recording",
    "Xác nhận ghi âm",
    "Konfirmasi rekaman",
    "録音を確定"
  ],
  [
    "#q20-return,#return-answer",
    "回到作答",
    "Return to answers",
    "Quay lại làm bài",
    "Kembali ke jawaban",
    "解答に戻る"
  ],
  [
    "#return-answer",
    "返回作答",
    "Return to answers",
    "Quay lại làm bài",
    "Kembali ke jawaban",
    "解答に戻る"
  ],
  [
    "#q20-submit,#exam-submit",
    "確認交卷",
    "Confirm submission",
    "Xác nhận nộp bài",
    "Konfirmasi pengumpulan",
    "提出を確定"
  ],
  [
    "#exam-submit",
    "確認送出",
    "Confirm submission",
    "Xác nhận gửi",
    "Konfirmasi kirim",
    "提出を確定"
  ],
  [
    "#q20-load",
    "查看成績與答案",
    "View scores and answers",
    "Xem điểm và đáp án",
    "Lihat nilai dan jawaban",
    "成績と正解を見る"
  ],
  [
    "#guest-exam-intro",
    "確認本題後不能回頭修改；公開示範只在本分頁作答，不會登記成績。",
    "Confirmed answers cannot be changed. Demo activity remains in this tab; no scores are recorded.",
    "Không thể sửa câu đã xác nhận. Bản dùng thử chỉ ở trong thẻ này; không ghi điểm.",
    "Jawaban terkonfirmasi tidak dapat diubah. Demo hanya di tab ini; nilai tidak disimpan.",
    "確定した回答は変更できません。公開デモはこのタブのみで、成績は記録しません。"
  ],
  [
    "#exam-view-result",
    "查看評量結果",
    "View assessment results",
    "Xem kết quả đánh giá",
    "Lihat hasil penilaian",
    "評価結果を確認"
  ],
  [
    "#exam-finished-screen #h,.exam-theatre h2",
    "結束考試，請查看評量結果",
    "Assessment finished. View your results.",
    "Đã kết thúc bài thi. Hãy xem kết quả.",
    "Penilaian selesai. Lihat hasil Anda.",
    "試験終了。評価結果を確認してください。"
  ],
  [
    "#record,#q20-rec",
    "錄音中",
    "Recording",
    "Đang ghi âm",
    "Merekam",
    "録音中"
  ],
  [
    "#q20-history",
    "查看歷次成績",
    "View past scores",
    "Xem điểm các lần trước",
    "Lihat nilai sebelumnya",
    "過去の成績を見る"
  ],
  [
    "#copy",
    "複製學生連結",
    "Copy student link",
    "Sao chép liên kết học viên",
    "Salin tautan siswa",
    "学習者リンクをコピー"
  ],
  [
    "#check-feedback",
    "更新口語評分",
    "Refresh speaking scores",
    "Cập nhật điểm nói",
    "Perbarui nilai berbicara",
    "口頭試験の成績を更新"
  ],
  [
    ".exam-answer-receipt h2",
    "正確答案",
    "Correct answers",
    "Đáp án đúng",
    "Jawaban benar",
    "正解"
  ],
  [
    "#check-feedback",
    "更新本次回饋",
    "Refresh feedback",
    "Cập nhật phản hồi",
    "Perbarui umpan balik",
    "フィードバックを更新"
  ],
  [
    "#study-record",
    "錄我的練習",
    "Record my practice",
    "Ghi âm luyện tập",
    "Rekam latihan saya",
    "練習を録音"
  ],
  [
    "#study-remove",
    "刪除錄音",
    "Delete recording",
    "Xóa ghi âm",
    "Hapus rekaman",
    "録音を削除"
  ],
  [
    "#study-submit-voice",
    "確認並上傳給老師",
    "Confirm and upload to teacher",
    "Xác nhận và gửi giáo viên",
    "Konfirmasi dan unggah ke guru",
    "確定して教師に送信"
  ],
  [
    "#study-load-voice",
    "回放已上傳版本",
    "Replay uploaded recording",
    "Nghe lại bản đã gửi",
    "Putar ulang rekaman terunggah",
    "送信済み録音を再生"
  ],
  [
    "#record",
    "開始錄音",
    "Start recording",
    "Bắt đầu ghi âm",
    "Mulai rekaman",
    "録音開始"
  ],
  [
    "#stop",
    "停止",
    "Stop",
    "Dừng",
    "Berhenti",
    "停止"
  ],
  [
    "#play-listen",
    "▶ 播放聽力",
    "▶ Play audio",
    "▶ Phát audio",
    "▶ Putar audio",
    "▶ 音声再生"
  ],
  [
    "#demo-entry-title",
    "評審／訪客示範模式",
    "Reviewer / guest demo",
    "Bản xem thử khách / giám khảo",
    "Demo tamu / penilai",
    "審査員・ゲスト用デモ"
  ],
  [
    "#demo-enter-btn",
    "免登入體驗：評審／訪客示範模式",
    "Open guest demo (no sign-in)",
    "Mở bản xem thử (không đăng nhập)",
    "Buka demo tanpa masuk",
    "ログイン不要のデモを開く"
  ],
  [
    "#student-guide-title",
    "我是學生，要從哪裡進？",
    "Students: where do I start?",
    "Học viên bắt đầu ở đâu?",
    "Siswa: mulai dari mana?",
    "学習者はこちらから"
  ],
  [
    "#student-guide a[href=\"#courses=1\"]",
    "學生登入｜我的課程",
    "Student sign-in · My courses",
    "Đăng nhập · Khóa học của tôi",
    "Masuk siswa · Kursus saya",
    "学習者ログイン・マイコース"
  ],
  [
    ".staff #h",
    "教師工作台",
    "Teacher workspace",
    "Không gian giáo viên",
    "Ruang kerja guru",
    "教師ワークスペース"
  ],
  [
    ".staff-rail>p",
    "工作流程",
    "Workflow",
    "Quy trình",
    "Alur kerja",
    "作業手順"
  ],
  [
    "[data-staff-tab=\"deck\"]",
    "課堂簡報",
    "Class slides",
    "Slide trên lớp",
    "Slide kelas",
    "授業スライド"
  ],
  [
    "[data-staff-tab=\"study\"],.navjump a[href=\"#study\"] b,#study>.stage-head h2",
    "學生自學",
    "Self-study",
    "Tự học",
    "Belajar mandiri",
    "自習"
  ],
  [
    "[data-staff-tab=\"exam\"],.navjump a[href=\"#exam\"] b,#exam>.stage-head h2",
    "學習評量",
    "Assessment",
    "Đánh giá",
    "Penilaian",
    "評価"
  ],
  [
    "[data-staff-tab=\"tbcl\"],#staff-tbcl>h2",
    "TBCL 學習分析",
    "TBCL learning analysis",
    "Phân tích học tập TBCL",
    "Analisis belajar TBCL",
    "TBCL 学習分析"
  ],
  [
    "[data-staff-tab=\"guide\"]",
    "設計理念與使用說明",
    "Design and user guide",
    "Thiết kế và hướng dẫn",
    "Desain dan panduan",
    "設計・利用ガイド"
  ],
  [
    "[data-staff-tab=\"prepare\"],.navjump a[href=\"#prepare\"] b",
    "教師備課",
    "Lesson preparation",
    "Soạn bài",
    "Persiapan pelajaran",
    "授業準備"
  ],
  [
    "[data-staff-tab=\"history\"],.navjump a[href=\"#history\"] b",
    "學習歷程",
    "Learning history",
    "Lịch sử học tập",
    "Riwayat belajar",
    "学習履歴"
  ],
  [
    ".navjump a[href=\"#prepare\"] small",
    "教材核對、教學目標與互動簡報",
    "Materials, goals, interactive slides",
    "Tài liệu, mục tiêu, slide tương tác",
    "Materi, tujuan, slide interaktif",
    "教材・目標・対話型スライド"
  ],
  [
    ".navjump a[href=\"#study\"] small",
    "編輯自學內容、語音與班級發放",
    "Edit study, audio and release",
    "Sửa tự học, âm thanh và giao cho lớp",
    "Edit belajar, audio dan rilis",
    "自習・音声・クラス公開"
  ],
  [
    ".navjump a[href=\"#exam\"] small",
    "選級別、出題與班級發放",
    "Level, questions and release",
    "Trình độ, câu hỏi và giao cho lớp",
    "Tingkat, soal dan rilis",
    "レベル・出題・クラス公開"
  ],
  [
    ".navjump a[href=\"#history\"] small",
    "班級總覽、錄音與回饋",
    "Class overview, recordings, feedback",
    "Tổng quan lớp, ghi âm, phản hồi",
    "Ringkasan kelas, rekaman, umpan balik",
    "クラス概要・録音・フィードバック"
  ],
  [
    "#prep-overview-title",
    "備課進度總覽",
    "Preparation overview",
    "Tổng quan soạn bài",
    "Ringkasan persiapan",
    "授業準備の概要"
  ],
  [
    "#prep-save-leave",
    "暫存並離開",
    "Save and exit",
    "Lưu và thoát",
    "Simpan dan keluar",
    "保存して終了"
  ],
  [
    "#prep-h-1",
    "教材與分區核對",
    "Review material sections",
    "Kiểm tra các phần tài liệu",
    "Periksa bagian materi",
    "教材の区分確認"
  ],
  [
    "#prep-h-2",
    "目標、程度與 TBCL 補充",
    "Goals, level and TBCL supplements",
    "Mục tiêu, cấp độ, bổ sung TBCL",
    "Tujuan, tingkat, tambahan TBCL",
    "目標・レベル・TBCL補足"
  ],
  [
    "#prep-h-3",
    "教學策略",
    "Teaching strategy",
    "Chiến lược dạy",
    "Strategi mengajar",
    "指導方針"
  ],
  [
    "#prep-h-4",
    "教案與互動簡報",
    "Lesson plan and interactive slides",
    "Giáo án và slide tương tác",
    "Rencana dan slide interaktif",
    "授業案・対話型スライド"
  ],
  [
    "[data-prep-page=\"1\"]",
    "教材核對",
    "Review materials",
    "Kiểm tra tài liệu",
    "Periksa materi",
    "教材確認"
  ],
  [
    "[data-prep-page=\"2\"]",
    "目標與程度",
    "Goals and level",
    "Mục tiêu và trình độ",
    "Tujuan dan tingkat",
    "目標・レベル"
  ],
  [
    "[data-prep-page=\"3\"]",
    "教學策略",
    "Teaching strategy",
    "Chiến lược dạy",
    "Strategi mengajar",
    "指導方針"
  ],
  [
    "[data-prep-page=\"4\"]",
    "教案與簡報",
    "Plan and slides",
    "Giáo án và slide",
    "Rencana dan slide",
    "授業案・スライド"
  ],
  [
    "[data-prep-next=\"1\"]",
    "← 上一步：教材核對",
    "← Previous: materials",
    "← Trước: tài liệu",
    "← Sebelumnya: materi",
    "← 前へ：教材"
  ],
  [
    "[data-prep-next=\"2\"]",
    "下一步：目標與程度 →",
    "Next: goals and level →",
    "Tiếp: mục tiêu và cấp độ →",
    "Lanjut: tujuan dan tingkat →",
    "次へ：目標・レベル →"
  ],
  [
    "[data-prep-next=\"2\"]",
    "← 上一步：目標與程度",
    "← Previous: goals and level",
    "← Trước: mục tiêu và cấp độ",
    "← Sebelumnya: tujuan dan tingkat",
    "← 前へ：目標・レベル"
  ],
  [
    "[data-prep-next=\"3\"]",
    "下一步：教學策略 →",
    "Next: teaching strategy →",
    "Tiếp: chiến lược dạy →",
    "Lanjut: strategi mengajar →",
    "次へ：指導方針 →"
  ],
  [
    "[data-prep-next=\"3\"]",
    "← 上一步：教學策略",
    "← Previous: teaching strategy",
    "← Trước: chiến lược dạy",
    "← Sebelumnya: strategi mengajar",
    "← 前へ：指導方針"
  ],
  [
    "[data-prep-next=\"4\"]",
    "確認教學內容架構 → 教案與簡報",
    "Confirm content outline → plan and slides",
    "Xác nhận nội dung → giáo án và slide",
    "Konfirmasi struktur materi → rencana dan slide",
    "内容構成を確認 → 授業案・スライド"
  ],
  [
    "#cancel-slide-plan",
    "停止生成",
    "Stop generation",
    "Dừng tạo",
    "Hentikan pembuatan",
    "生成停止"
  ],
  [
    "#resume-slide-plan",
    "續跑未完成段落",
    "Resume unfinished sections",
    "Tiếp tục phần chưa xong",
    "Lanjutkan bagian tersisa",
    "未完了部分を再開"
  ],
  [
    "#slide-scene-title",
    "分階段處理情境圖",
    "Scene images by stage",
    "Hình tình huống theo giai đoạn",
    "Gambar situasi per tahap",
    "段階別の場面画像"
  ],
  [
    "#materials>summary",
    "互動簡報",
    "Interactive slides",
    "Slide tương tác",
    "Slide interaktif",
    "対話型スライド"
  ],
  [
    "#slide-thumbnails>summary",
    "簡報內容架構｜模塊導覽",
    "Slide outline · modules",
    "Dàn ý slide · mô-đun",
    "Kerangka slide · modul",
    "スライド構成・モジュール"
  ],
  [
    "#slide-outline-toggle",
    "◀ 收合大綱",
    "◀ Collapse outline",
    "◀ Thu dàn ý",
    "◀ Tutup kerangka",
    "◀ 構成を閉じる"
  ],
  [
    "#slide-outline-narrow",
    "窄",
    "Narrow",
    "Hẹp",
    "Sempit",
    "狭い"
  ],
  [
    "#slide-outline-mid",
    "中",
    "Medium",
    "Vừa",
    "Sedang",
    "中"
  ],
  [
    "#slide-outline-wide",
    "寬",
    "Wide",
    "Rộng",
    "Lebar",
    "広い"
  ],
  [
    "#panel-material-library>summary",
    "教材庫",
    "Material library",
    "Kho tài liệu",
    "Pustaka materi",
    "教材ライブラリ"
  ],
  [
    "#panel-courses>summary",
    "課程庫",
    "Course library",
    "Kho khóa học",
    "Pustaka kursus",
    "コースライブラリ"
  ],
  [
    "#panel-accounts>summary",
    "管理班級與學生帳號",
    "Manage classes and student accounts",
    "Quản lý lớp và tài khoản học viên",
    "Kelola kelas dan akun siswa",
    "クラス・学習者アカウント管理"
  ],
  [
    "#save-dialog>summary",
    "核准與儲存",
    "Approve and save",
    "Duyệt và lưu",
    "Setujui dan simpan",
    "承認して保存"
  ],
  [
    "#independent-release-exam",
    "核准／發放評量",
    "Approve / release assessment",
    "Duyệt / giao bài đánh giá",
    "Setujui / rilis penilaian",
    "評価を承認・公開"
  ],
  [
    "#release-multi-approved",
    "同時發放多個班級",
    "Release to multiple classes",
    "Giao cho nhiều lớp",
    "Rilis ke beberapa kelas",
    "複数のクラスに公開"
  ],
  [
    "#release-manage-class",
    "建立／管理班級名冊",
    "Create / manage class roster",
    "Tạo / quản lý danh sách lớp",
    "Buat / kelola daftar kelas",
    "クラス名簿を作成・管理"
  ],
  [
    "#release-roster-return",
    "返回原活動發放",
    "Return to activity release",
    "Quay lại giao hoạt động",
    "Kembali ke rilis aktivitas",
    "活動の公開に戻る"
  ],
  [
    "#release-editor-status button",
    "核准／發放目前活動",
    "Approve / release this activity",
    "Duyệt / giao hoạt động này",
    "Setujui / rilis aktivitas ini",
    "現在の活動を承認・公開"
  ],
  [
    "#links button",
    "顯示班級共用連結與 QR Code",
    "Show class link and QR code",
    "Hiển thị liên kết lớp và mã QR",
    "Tampilkan tautan kelas dan kode QR",
    "クラスリンクとQRコードを表示"
  ],
  [
    "#links button",
    "另取既有固定帳密連結（選用）",
    "Get existing password link (optional)",
    "Lấy liên kết mật khẩu cũ (tùy chọn)",
    "Ambil tautan sandi lama (opsional)",
    "既存のパスワードリンクを取得（任意）"
  ],
  [
    "#release-batch-result h3",
    "班級發放結果",
    "Class release results",
    "Kết quả giao bài cho lớp",
    "Hasil rilis kelas",
    "クラスへの公開結果"
  ],
  [
    "#release-batch-result button, #qr-result button",
    "複製班級共用連結",
    "Copy class link",
    "Sao chép liên kết lớp",
    "Salin tautan kelas",
    "クラスリンクをコピー"
  ],
  [
    "#release-batch-result button, #qr-result button",
    "複製固定帳密連結",
    "Copy password link",
    "Sao chép liên kết mật khẩu",
    "Salin tautan sandi",
    "パスワードリンクをコピー"
  ],
  [
    "#release-batch-result button, #qr-result button",
    "管理此班座號名冊／入口",
    "Manage this class roster / access",
    "Quản lý danh sách / truy cập lớp này",
    "Kelola daftar / akses kelas ini",
    "このクラスの名簿・入口を管理"
  ],
  [
    "#release-batch-result button",
    "重試未完成／新增發放班級",
    "Retry or add classes",
    "Thử lại hoặc thêm lớp",
    "Coba lagi atau tambah kelas",
    "再試行・クラス追加"
  ],
  [
    "#release-title",
    "班級發放",
    "Class release",
    "Giao cho lớp",
    "Rilis kelas",
    "クラス公開"
  ],
  [
    "#release-history",
    "查看此班級與版本的學習歷程",
    "View learning history for class and version",
    "Xem lịch sử học của lớp và phiên bản",
    "Lihat riwayat kelas dan versi",
    "クラス・版別の学習履歴"
  ],
  [
    "#staff-tbcl-open",
    "開啟本課 TBCL 分析",
    "Open TBCL analysis",
    "Mở phân tích TBCL",
    "Buka analisis TBCL",
    "TBCL分析を開く"
  ],
  [
    "#study-input-mode [data-mode=\"voice\"]",
    "口說錄音",
    "Speaking recording",
    "Ghi âm nói",
    "Rekaman lisan",
    "発話録音"
  ],
  [
    "#study-input-mode [data-mode=\"text\"]",
    "打字作答",
    "Type answer",
    "Nhập câu trả lời",
    "Ketik jawaban",
    "入力で回答"
  ],
  [
    "#study-send-text",
    "確認送出文字",
    "Submit written answer",
    "Gửi câu trả lời viết",
    "Kirim jawaban tertulis",
    "記述回答を送信"
  ],
  [
    "#study-journey [data-journey-start]",
    "開始學習",
    "Start learning",
    "Bắt đầu học",
    "Mulai belajar",
    "学習開始"
  ],
  [
    "#study-journey [data-journey-start]",
    "繼續學習",
    "Continue learning",
    "Tiếp tục học",
    "Lanjutkan belajar",
    "学習を続ける"
  ],
  ["#study-journey [data-journey-phase]","學習","Learn","Học","Belajar","学習"],
  ["#study-journey [data-journey-phase]","練習","Practice","Luyện tập","Latihan","練習"],
  ["#study-journey [data-journey-phase]","回顧","Review","Ôn lại","Tinjau","振り返り"],
  ["#study-journey [data-journey-screen-prev]","上一畫面","Previous","Trang trước","Sebelumnya","前の画面"],
  ["#study-journey [data-journey-screen-next]","下一畫面","Next","Trang sau","Berikutnya","次の画面"],
  ["#study-journey [data-journey-screen-prev]","上一小段","Previous section","Phần trước","Bagian sebelumnya","前の区分"],
  ["#study-journey [data-journey-screen-next]","下一小段","Next section","Phần sau","Bagian berikutnya","次の区分"],
  ["#study-journey [data-journey-screen-next]","回單元選段","Choose a section","Chọn phần","Pilih bagian","学習区分を選択"],
  ["#study-journey [data-journey-screen-prev]","上頁","Previous","Trang trước","Sebelumnya","前の画面"],
  ["#study-journey [data-journey-screen-next]","下頁","Next","Trang sau","Berikutnya","次の画面"],
  ["#study-journey [data-journey-reference-open], #study-journey [data-journey-source-first]","教材","Material","Tài liệu","Materi","教材"],
  ["#study-journey [data-journey-module=structure]>strong","結構","Structures","Cấu trúc","Struktur","構文"],
  ["#study-journey [data-journey-reference-open]","回查教材","View source","Xem tài liệu","Lihat materi","教材を確認"],
  ["#study-journey [data-journey-screen-prev]","上一段原文","Previous source","Văn bản trước","Teks sebelumnya","前の原文"],
  ["#study-journey [data-journey-screen-next]","下一段原文","Next source","Văn bản sau","Teks berikutnya","次の原文"],
  ["#study-journey [data-journey-screen-next]","返回學習","Back to learning","Quay lại học","Kembali belajar","学習に戻る"],
  ["#study-journey [data-journey-reference-back]","返回目前畫面","Back to current step","Quay lại bước hiện tại","Kembali ke langkah ini","現在の画面に戻る"],
  [
    "#study-journey [data-journey-home]",
    "回單元選段",
    "Choose another section",
    "Chọn phần khác",
    "Pilih bagian lain",
    "学習区分を選択"
  ],
  [
    "#study-journey [data-journey-play-section]",
    "播放本段",
    "Play this section",
    "Phát phần này",
    "Putar bagian ini",
    "この部分を再生"
  ],
  [
    "#study-journey [data-journey-play-line]",
    "聽這一句",
    "Listen to this sentence",
    "Nghe câu này",
    "Dengarkan kalimat ini",
    "この文を聞く"
  ],
  [
    "#study-journey [data-journey-blind]",
    "只聽不看",
    "Listen without text",
    "Chỉ nghe, không nhìn",
    "Dengarkan tanpa teks",
    "文を見ずに聞く"
  ],
  [
    "#study-journey [data-journey-blind]",
    "顯示原文",
    "Show original text",
    "Hiện văn bản gốc",
    "Tampilkan teks asli",
    "原文を表示"
  ],
  [
    "#study-journey [data-journey-hints]",
    "看一個提示",
    "Show one hint",
    "Xem một gợi ý",
    "Lihat satu petunjuk",
    "ヒントを一つ表示"
  ],
  [
    "#study-journey [data-journey-hints]",
    "已顯示全部提示",
    "All hints shown",
    "Đã hiện mọi gợi ý",
    "Semua petunjuk ditampilkan",
    "全ヒント表示済み"
  ],
  [
    "#study-journey [data-journey-practice]",
    "前往老師安排的表達練習",
    "Open teacher's practice",
    "Mở bài luyện do giáo viên giao",
    "Buka latihan guru",
    "教師の練習へ"
  ],
  [
    "#study-journey [data-journey-route-start]",
    "開始今天的學習",
    "Start today's learning",
    "Bắt đầu học hôm nay",
    "Mulai belajar hari ini",
    "今日の学習を始める"
  ],
  [
    "#study-journey .j-hero h2",
    "這一課，你可以…",
    "In this unit you can…",
    "Trong bài này, bạn có thể…",
    "Dalam unit ini, Anda dapat…",
    "この単元でできること…"
  ],
  [
    "#study-journey .j-immediate>h3",
    "02 · 馬上練習",
    "02 · Practice now",
    "02 · Luyện ngay",
    "02 · Latihan sekarang",
    "02 · 今すぐ練習"
  ],
  [
    "#study-journey .j-step-tag",
    "01 · 學習",
    "01 · Learn",
    "01 · Học",
    "01 · Belajar",
    "01 · 学ぶ"
  ],
  [
    "#study-journey .j-targets>strong",
    "本段生詞",
    "Vocabulary in this section",
    "Từ mới phần này",
    "Kosakata bagian ini",
    "この部分の語彙"
  ],
  [
    "#study-journey .j-learning-side>h3",
    "自學進度導覽",
    "Self-study progress",
    "Tiến độ tự học",
    "Progres belajar mandiri",
    "自習進捗"
  ],
  [
    "#study-journey [data-journey-curriculum-toggle]",
    "◀ 收合步驟",
    "◀ Collapse steps",
    "◀ Thu các bước",
    "◀ Tutup langkah",
    "◀ 手順を閉じる"
  ],
  [
    "#study-journey [data-journey-curriculum-toggle]",
    "▶ 展開步驟",
    "▶ Expand steps",
    "▶ Mở các bước",
    "▶ Buka langkah",
    "▶ 手順を開く"
  ],
  [
    "#student-course-home .course-home-pager button",
    "上一單元",
    "Previous unit",
    "Bài trước",
    "Unit sebelumnya",
    "前の単元"
  ],
  [
    "#student-course-home .course-home-pager button",
    "下一單元",
    "Next unit",
    "Bài tiếp theo",
    "Unit berikutnya",
    "次の単元"
  ],
  [
    "#student-course-home [data-course-link]",
    "開始活動",
    "Start activity",
    "Bắt đầu hoạt động",
    "Mulai aktivitas",
    "活動を開始"
  ],
  [
    "#student-course-home [data-course-link]",
    "接續活動",
    "Resume activity",
    "Tiếp tục hoạt động",
    "Lanjutkan aktivitas",
    "活動を再開"
  ],
  [
    "#student-course-home [data-course-link]",
    "查看回饋／再次練習",
    "Review feedback / practice again",
    "Xem phản hồi / luyện lại",
    "Lihat umpan balik / latihan lagi",
    "フィードバック・再練習"
  ],
  [
    "#student-course-home>p",
    "目前沒有已開放且可使用的學習活動。請老師確認本班已發放自學或評量。",
    "No available released activities. Ask your teacher to check the class release.",
    "Chưa có hoạt động được mở. Hãy hỏi giáo viên.",
    "Belum ada aktivitas terbuka. Tanyakan kepada guru.",
    "公開済み活動がありません。教師に確認してください。"
  ],
  [
    ".exam #h",
    "閱讀",
    "Reading",
    "Đọc",
    "Membaca",
    "読解"
  ],
  [
    ".exam #h",
    "聽力",
    "Listening",
    "Nghe",
    "Menyimak",
    "聴解"
  ],
  [
    ".exam #h",
    "口語",
    "Speaking",
    "Nói",
    "Berbicara",
    "発話"
  ],
  [
    ".exam #h",
    "確認交卷",
    "Confirm submission",
    "Xác nhận nộp bài",
    "Konfirmasi pengumpulan",
    "提出確認"
  ],
  [
    ".exam fieldset>legend",
    "請選一個答案",
    "Choose one answer",
    "Chọn một đáp án",
    "Pilih satu jawaban",
    "答えを一つ選ぶ"
  ],
  [
    "#study-model-state",
    "正在確認本題播放設定…",
    "Checking audio settings…",
    "Đang kiểm tra cài đặt audio…",
    "Memeriksa pengaturan audio…",
    "音声設定を確認中…"
  ],
  [
    "#note",
    "目前作業尚未完成，請完成後再暫存。",
    "Finish the current operation before saving.",
    "Hoàn tất thao tác hiện tại trước khi lưu.",
    "Selesaikan operasi saat ini sebelum menyimpan.",
    "現在の操作を完了してから保存してください。"
  ],
  [
    "#note",
    "教材仍在辨識或分區；目前不能暫存，請保留本頁等處理結束。",
    "Material recognition or segmentation is still running. Keep this page open until it finishes.",
    "Đang nhận dạng hoặc phân đoạn tài liệu. Giữ trang mở đến khi hoàn tất.",
    "Pengenalan atau segmentasi materi masih berlangsung. Biarkan halaman terbuka.",
    "教材の認識・区分処理中です。完了までページを開いてください。"
  ],
  [
    "#note",
    "正在暫存備課…",
    "Saving preparation draft…",
    "Đang lưu bản nháp…",
    "Menyimpan draf…",
    "授業準備を保存中…"
  ],
  [
    "#note",
    "正在儲存核對教材…",
    "Saving reviewed material…",
    "Đang lưu tài liệu đã kiểm tra…",
    "Menyimpan materi terverifikasi…",
    "確認済み教材を保存中…"
  ],
  [
    "#note",
    "儲存私人自學草稿…",
    "Saving private study draft…",
    "Đang lưu bản nháp tự học…",
    "Menyimpan draf belajar pribadi…",
    "自習の下書きを保存中…"
  ],
  [
    "#note",
    "讀回私人自學草稿…",
    "Opening private study draft…",
    "Đang mở bản nháp tự học…",
    "Membuka draf belajar pribadi…",
    "自習の下書きを開いています…"
  ],
  [
    "#note",
    "本單元已有 50 項活動。",
    "This unit already has 50 activities.",
    "Bài này đã có 50 hoạt động.",
    "Unit ini sudah memiliki 50 aktivitas.",
    "この単元には既に50件の活動があります。"
  ],
  [
    "#note,.work-feedback",
    "正在連線…",
    "Connecting…",
    "Đang kết nối…",
    "Menghubungkan…",
    "接続中…"
  ],
  [
    "#note,.work-feedback",
    "正在登入…",
    "Signing in…",
    "Đang đăng nhập…",
    "Sedang masuk…",
    "ログイン中…"
  ],
  [
    "#note,.work-feedback",
    "正在核對座號…",
    "Checking seat number…",
    "Đang kiểm tra số chỗ…",
    "Memeriksa nomor siswa…",
    "座席番号を確認中…"
  ],
  [
    "#note,.work-feedback",
    "更新我的課程…",
    "Refreshing my courses…",
    "Đang cập nhật khóa học…",
    "Memperbarui kursus…",
    "コースを更新中…"
  ],
  [
    "#note,.work-feedback",
    "請先完成目前的編輯。",
    "Finish the current edit first.",
    "Hoàn tất chỉnh sửa hiện tại.",
    "Selesaikan pengeditan saat ini.",
    "現在の編集を完了してください。"
  ],
  [
    "#note,.work-feedback",
    "正在整理教材，原稿會保留…",
    "Organizing material; original will be kept…",
    "Đang sắp xếp tài liệu, giữ bản gốc…",
    "Mengatur materi; asli tetap tersimpan…",
    "教材を整理中。原稿を保持します…"
  ],
  [
    "#note,.work-feedback",
    "已復原原有分區與來源資訊。",
    "Original sections and sources restored.",
    "Đã khôi phục các phần và nguồn gốc.",
    "Bagian dan sumber asli dipulihkan.",
    "元の区分と出典を復元しました。"
  ],
  [
    "#note,.work-feedback",
    "已套用草稿；其他已核對的區塊不受影響。",
    "Draft applied; other reviewed sections are unchanged.",
    "Đã áp dụng bản nháp; giữ nguyên phần đã kiểm tra.",
    "Draf diterapkan; bagian terverifikasi tetap.",
    "下書きを適用しました。他の確認済み区分は変更していません。"
  ],
  [
    "#note,.work-feedback",
    "已暫存至教材庫。下次請從教材卡繼續草稿；這份草稿未核准，也未發放。",
    "Draft saved to material library. Continue the draft from its material card next time. Not approved or released.",
    "Đã lưu bản nháp vào kho tài liệu. Lần sau tiếp tục từ thẻ tài liệu. Chưa duyệt hay giao.",
    "Draf tersimpan di pustaka. Lanjutkan draf dari kartu materi lain kali. Belum disetujui atau dirilis.",
    "教材庫に下書きを保存しました。次回は教材カードから下書きを続けてください。未承認・未公開です。"
  ],
  [
    "#note,.work-feedback",
    "正在處理中，完成後再切換。",
    "Wait for processing to finish before switching.",
    "Đợi xử lý xong trước khi chuyển.",
    "Tunggu proses selesai sebelum berpindah.",
    "処理完了後に切り替えてください。"
  ],
  [
    "#note,.work-feedback",
    "AI 正在分析貼上的文字…",
    "AI is analyzing the pasted text…",
    "AI đang phân tích văn bản…",
    "AI sedang menganalisis teks…",
    "AIが貼り付けた文を分析中…"
  ],
  [
    "#note,.work-feedback",
    "AI 正在讀教材與擬定三項目標…",
    "AI is reading materials and drafting three goals…",
    "AI đang đọc tài liệu và soạn ba mục tiêu…",
    "AI membaca materi dan membuat tiga tujuan…",
    "AIが教材を読み、3件の目標を作成中…"
  ],
  [
    "#note,.work-feedback",
    "本次評量出題未完成；已保留通過核對的部分題目。",
    "Assessment generation is incomplete; validated questions were kept.",
    "Chưa tạo xong bài đánh giá; giữ câu đã kiểm tra.",
    "Pembuatan soal belum selesai; soal terverifikasi disimpan.",
    "出題未完了。検証済み問題は保持しています。"
  ],
  [
    "#note,.work-feedback",
    "評量草稿已生成。請逐題核對；聽力需另行配音。",
    "Assessment draft ready. Review each question; listening needs audio.",
    "Bản nháp đã sẵn sàng. Kiểm tra từng câu; phần nghe cần audio.",
    "Draf penilaian siap. Periksa setiap soal; simakan perlu audio.",
    "評価の下書きができました。各問題を確認し、聴解音声を用意してください。"
  ],
  [
    "#note,.work-feedback",
    "正在儲存核准版本…",
    "Saving approved version…",
    "Đang lưu phiên bản đã duyệt…",
    "Menyimpan versi disetujui…",
    "承認済み版を保存中…"
  ],
  [
    "#note,.work-feedback",
    "已儲存核准單元，可在自學或評量發放。",
    "Approved unit saved. Release from self-study or assessment.",
    "Đã lưu bài duyệt. Có thể giao tự học hoặc đánh giá.",
    "Unit disetujui tersimpan. Rilis dari belajar mandiri atau penilaian.",
    "承認済み単元を保存しました。自習または評価から公開できます。"
  ],
  [
    "#note,.work-feedback",
    "正在讀回已存的單元與圖音…",
    "Opening saved unit and media…",
    "Đang mở bài và phương tiện đã lưu…",
    "Membuka unit dan media tersimpan…",
    "保存済み単元とメディアを読込中…"
  ],
  [
    "#note,.work-feedback",
    "正在為所選班級開放活動…",
    "Releasing activity to selected class…",
    "Đang mở hoạt động cho lớp đã chọn…",
    "Membuka aktivitas untuk kelas terpilih…",
    "選択したクラスへ活動を公開中…"
  ],
  [
    "#note,.work-feedback",
    "此班尚未綁定學生，未發放。請先批次建立固定帳密或配對既有帳號。",
    "No learners are linked to this class; not released. Create fixed accounts or link existing ones first.",
    "Chưa có học viên liên kết, chưa giao. Tạo tài khoản cố định hoặc liên kết tài khoản có sẵn trước.",
    "Belum ada siswa terhubung, belum dirilis. Buat akun tetap atau tautkan akun yang ada dahulu.",
    "学習者が未登録のため公開していません。固定アカウント作成または既存アカウント登録を先に行ってください。"
  ],
  [
    "#note,.work-feedback",
    "正在生成情境圖…",
    "Generating scene image…",
    "Đang tạo hình tình huống…",
    "Membuat gambar situasi…",
    "場面画像を生成中…"
  ],
  [
    "#note,.work-feedback",
    "情境圖已更新到草稿。",
    "Scene image updated in draft.",
    "Đã cập nhật hình vào bản nháp.",
    "Gambar situasi diperbarui di draf.",
    "下書きの場面画像を更新しました。"
  ],
  [
    "#note,.work-feedback",
    "試答未啟動，請檢查題目。",
    "Trial not started; check the questions.",
    "Chưa bắt đầu làm thử; kiểm tra câu hỏi.",
    "Uji coba belum dimulai; periksa soal.",
    "試答未開始。問題を確認してください。"
  ],
  [
    "#note,.work-feedback",
    "正在準備逐句配音…",
    "Preparing sentence audio…",
    "Đang chuẩn bị audio từng câu…",
    "Menyiapkan audio per kalimat…",
    "文ごとの音声を準備中…"
  ],
  [
    "#note,.work-feedback",
    "已配完所有句子。",
    "Audio ready for all sentences.",
    "Đã tạo audio cho mọi câu.",
    "Audio semua kalimat siap.",
    "全ての文の音声を作成しました。"
  ],
  [
    "#note,.work-feedback",
    "已取消。",
    "Canceled.",
    "Đã hủy.",
    "Dibatalkan.",
    "キャンセルしました。"
  ],
  [
    "#note,.work-feedback",
    "準備學生畫面…",
    "Preparing learner view…",
    "Đang chuẩn bị giao diện học viên…",
    "Menyiapkan tampilan siswa…",
    "学習者画面を準備中…"
  ],
  [
    "#note,.work-feedback",
    "已回教師端，未建立學生紀錄。",
    "Returned to teacher view; no student record created.",
    "Đã quay về giao diện giáo viên; không tạo hồ sơ học viên.",
    "Kembali ke tampilan guru; tanpa membuat catatan siswa.",
    "教師画面に戻りました。学習記録は作成していません。"
  ],
  [
    "#note,.work-feedback",
    "已讀回私人自學草稿，未變更已發放內容。",
    "Private study draft opened; released content is unchanged.",
    "Đã mở bản nháp riêng; giữ nguyên nội dung đã giao.",
    "Draf pribadi dibuka; materi dirilis tidak berubah.",
    "非公開下書きを開きました。公開済み内容は変更していません。"
  ],
  [
    "#note,.work-feedback",
    "正在補齊自學語言輔助…",
    "Completing self-study language aids…",
    "Đang bổ sung hỗ trợ ngôn ngữ tự học…",
    "Melengkapi bantuan bahasa…",
    "自習の言語補助を補充中…"
  ],
  [
    "#student-guide>p",
    "使用老師提供的固定帳號與密碼，直接查看所有已開放的單元。",
    "Sign in with your teacher-provided account and password to view all released units.",
    "Dùng tài khoản và mật khẩu giáo viên cấp để xem các bài đã mở.",
    "Masuk dengan akun dan kata sandi dari guru untuk melihat semua unit terbuka.",
    "教師から提供されたアカウントとパスワードで公開済み単元を確認できます。"
  ],
  [
    "#student-guide>p",
    "找不到連結或 QR Code，請直接問任課老師。",
    "If you cannot find the link or QR code, ask your teacher.",
    "Không tìm thấy liên kết hoặc mã QR, hãy hỏi giáo viên.",
    "Jika tautan atau kode QR tidak ditemukan, tanyakan kepada guru.",
    "リンクやQRコードが見つからない場合は教師に確認してください。"
  ],
  [
    "#student-guide li",
    "如果是座號連結，打開後選自己的座號即可。",
    "For a seat-number link, select your own seat number.",
    "Nếu là liên kết số chỗ, hãy chọn số của mình.",
    "Untuk tautan nomor siswa, pilih nomor Anda sendiri.",
    "座席番号リンクの場合は自分の番号を選択してください。"
  ],
  [
    "#student-guide li",
    "打開老師提供的個人學習連結，或用手機掃描課堂上的 QR Code，就會直接進入活動。",
    "Open your personal link from the teacher or scan the class QR code to enter the activity.",
    "Mở liên kết cá nhân giáo viên gửi hoặc quét mã QR của lớp để vào hoạt động.",
    "Buka tautan pribadi dari guru atau pindai kode QR kelas untuk masuk aktivitas.",
    "教師からの個人リンクまたは授業のQRコードから活動に入ります。"
  ],
  [
    "#student-guide li",
    "老師若另外發了學生帳號與密碼，請先打開老師給的活動連結，再在那一頁登入。",
    "If your teacher issued a separate account and password, open the activity link and sign in there.",
    "Nếu giáo viên cấp tài khoản riêng, mở liên kết hoạt động rồi đăng nhập tại đó.",
    "Jika guru memberikan akun terpisah, buka tautan aktivitas lalu masuk di halaman itu.",
    "教師が別のアカウントとパスワードを発行した場合は、活動リンクを開いてログインしてください。"
  ],
  [
    "#demo-entry-title+p",
    "不需帳號，直接體驗同一課的完整版簡報、完整版自學與 20 題學習評量。全程使用內建範例，不寫入正式資料。",
    "No account required: try the full slides, self-study and 20-question assessment from one lesson. Built-in examples only; no production records are written.",
    "Không cần tài khoản: thử slide, tự học và 20 câu đánh giá của cùng bài. Chỉ dùng ví dụ có sẵn; không ghi dữ liệu chính thức.",
    "Tanpa akun: coba slide, belajar mandiri, dan 20 soal dari satu pelajaran. Hanya contoh bawaan; tidak menulis data resmi.",
    "アカウント不要。同一単元のスライド・自習・20問評価を体験できます。内蔵例のみで本番データに書き込みません。"
  ],
  [
    "#study-journey .j-immediate>p",
    "練完這段再往下，或回看上方教材。",
    "Practice this section before continuing, or review the material above.",
    "Luyện phần này trước khi tiếp tục, hoặc xem lại tài liệu trên.",
    "Latih bagian ini sebelum lanjut atau tinjau materi di atas.",
    "次へ進む前に練習するか、上の教材を復習してください。"
  ],
  [
    "#study-journey .j-feedback",
    "再試一次，或回到上面找線索。",
    "Try again or look for clues above.",
    "Thử lại hoặc tìm gợi ý ở trên.",
    "Coba lagi atau cari petunjuk di atas.",
    "もう一度試すか、上の手がかりを探してください。"
  ],
  [
    "#study-journey .j-feedback",
    "已核對過這一題，可再練一次。",
    "Already checked. You can practice again.",
    "Đã kiểm tra câu này, có thể luyện lại.",
    "Sudah diperiksa. Anda bisa berlatih lagi.",
    "確認済みです。再練習できます。"
  ],
  [
    "label:has(>#upload)",
    "上傳教材（PDF、Word (.docx)、TXT、Markdown (.md)）",
    "Upload material (PDF, Word, TXT, Markdown)",
    "Tải tài liệu (PDF, Word, TXT, Markdown)",
    "Unggah materi (PDF, Word, TXT, Markdown)",
    "教材をアップロード（PDF、Word、TXT、Markdown）"
  ],
  [
    "label:has(>#source)",
    "教材文字",
    "Material text",
    "Văn bản tài liệu",
    "Teks materi",
    "教材本文"
  ],
  [
    "label:has(>#title)",
    "單元名稱",
    "Unit title",
    "Tên bài",
    "Judul unit",
    "単元名"
  ],
  [
    "label:has(>#tbcl)",
    "程度（TBCL／TOCFL）",
    "Level (TBCL / TOCFL)",
    "Trình độ (TBCL / TOCFL)",
    "Tingkat (TBCL / TOCFL)",
    "レベル（TBCL／TOCFL）"
  ],
  [
    "label:has(>#approval)",
    "已核對教材及目標",
    "Materials and goals reviewed",
    "Đã kiểm tra tài liệu và mục tiêu",
    "Materi dan tujuan terverifikasi",
    "教材・目標を確認済み"
  ],
  [
    "label:has(>#minutes)",
    "授課總分鐘",
    "Total teaching minutes",
    "Tổng phút dạy",
    "Total menit mengajar",
    "授業時間（分）"
  ],
  [
    "label:has(>#method)",
    "主教學法",
    "Main teaching approach",
    "Phương pháp dạy chính",
    "Pendekatan utama",
    "主な指導法"
  ],
  [
    "label:has(>#course-search)",
    "搜尋課程",
    "Search courses",
    "Tìm khóa học",
    "Cari kursus",
    "コース検索"
  ],
  [
    "label:has(>#student-label)",
    "學生顯示代號（勿用真名）",
    "Student display ID (no real names)",
    "Mã hiển thị học viên (không dùng tên thật)",
    "ID tampilan siswa (tanpa nama asli)",
    "学習者表示ID（本名不要）"
  ],
  [
    "label:has(>#study-use-slides)",
    "選用已核准的課堂簡報作為參考",
    "Use approved slides as reference",
    "Dùng slide đã duyệt làm tham khảo",
    "Gunakan slide terverifikasi sebagai rujukan",
    "承認済みスライドを参考にする"
  ],
  [
    "label:has(>#reviewed)",
    "已核對簡報、自學活動、評量題與聽力音檔",
    "Slides, study, assessment and audio reviewed",
    "Đã kiểm tra slide, tự học, câu hỏi và audio",
    "Slide, belajar, soal dan audio terverifikasi",
    "スライド・自習・評価・音声を確認済み"
  ],
  [
    "label:has(>#publish-class)",
    "1. 班級",
    "1. Class",
    "1. Lớp",
    "1. Kelas",
    "1. クラス"
  ],
  [
    "label:has(>#units)",
    "2. 已核准課程",
    "2. Approved course",
    "2. Khóa học đã duyệt",
    "2. Kursus disetujui",
    "2. 承認済みコース"
  ],
  [
    "#prep-step-1>.source-review>h3",
    "教材分區核對",
    "Review material sections",
    "Kiểm tra phần tài liệu",
    "Periksa bagian materi",
    "教材区分確認"
  ],
  [
    "#prep-step-2>.goal-block>h3",
    "教學目標",
    "Learning goals",
    "Mục tiêu học",
    "Tujuan belajar",
    "学習目標"
  ],
  [
    "#prep-step-2>.tbcl-stage>h3",
    "TBCL 補充建議",
    "TBCL supplement suggestions",
    "Gợi ý bổ sung TBCL",
    "Saran tambahan TBCL",
    "TBCL補足提案"
  ],
  [
    "#tbcl-theme-summary",
    "選擇情境主題（可複選）",
    "Choose situation topics (multiple)",
    "Chọn chủ đề tình huống (nhiều)",
    "Pilih topik situasi (beberapa)",
    "場面テーマを選択（複数可）"
  ],
  [
    "#tbcl>option[value=\"\"]",
    "請教師選擇級別",
    "Select level",
    "Chọn cấp độ",
    "Pilih tingkat",
    "レベルを選択"
  ],
  [
    "#panel-material-library>h3",
    "教材與備課草稿",
    "Materials and planning drafts",
    "Tài liệu và bản nháp soạn bài",
    "Materi dan draf persiapan",
    "教材・授業準備下書き"
  ],
  [
    "#panel-courses>h3",
    "班級課程安排",
    "Class course assignments",
    "Phân công khóa học cho lớp",
    "Penugasan kursus kelas",
    "クラスのコース割り当て"
  ],
  [
    "#panel-courses>h3",
    "已核准教學版本",
    "Approved teaching versions",
    "Phiên bản dạy đã duyệt",
    "Versi pengajaran disetujui",
    "承認済み授業版"
  ],
  [
    "#panel-accounts h3",
    "班級",
    "Classes",
    "Lớp",
    "Kelas",
    "クラス"
  ],
  [
    "#panel-accounts h3",
    "學生帳號",
    "Student accounts",
    "Tài khoản học viên",
    "Akun siswa",
    "学習者アカウント"
  ],
  [
    "#panel-accounts summary",
    "依班級批次建立固定帳密",
    "Create fixed class accounts in bulk",
    "Tạo hàng loạt tài khoản cố định",
    "Buat akun tetap kelas sekaligus",
    "クラスの固定アカウントを一括作成"
  ],
  [
    "#panel-accounts summary",
    "個別新增既有類型的帳號",
    "Add individual account",
    "Thêm tài khoản riêng lẻ",
    "Tambah akun individu",
    "個別アカウントを追加"
  ],
  [
    "#study-journey .j-immediate h4",
    "理解練習",
    "Comprehension practice",
    "Luyện hiểu",
    "Latihan pemahaman",
    "理解練習"
  ],
  [
    "#study-journey .j-immediate h4",
    "自己試一次",
    "Try it yourself",
    "Tự thử một lần",
    "Coba sendiri",
    "自分で試す"
  ],
  [
    "#study-journey [data-journey-module=\"vocabulary\"]>strong",
    "學詞彙",
    "Vocabulary",
    "Từ vựng",
    "Kosakata",
    "語彙"
  ],
  [
    "#study-journey [data-journey-module=\"structure\"]>strong",
    "練句型",
    "Sentence patterns",
    "Mẫu câu",
    "Pola kalimat",
    "文型"
  ],
  [
    "#study-journey [data-journey-module=\"dialogue\"]>strong",
    "聽對話",
    "Dialogue",
    "Hội thoại",
    "Dialog",
    "会話"
  ],
  [
    "#study-journey [data-journey-module=\"text\"]>strong",
    "讀篇章",
    "Reading",
    "Đọc đoạn văn",
    "Membaca wacana",
    "読解"
  ],
  [
    "[data-study-panel=\"practice\"]>.study-content>.lifecycle>h3",
    "1. 看情境，聽示範",
    "1. View the situation and listen",
    "1. Xem tình huống, nghe mẫu",
    "1. Lihat situasi, dengarkan contoh",
    "1. 場面を見て例を聞く"
  ],
  [
    "[data-study-panel=\"practice\"]>.study-content>.lifecycle>h3",
    "2. 跟讀或自己回答",
    "2. Repeat or answer yourself",
    "2. Đọc theo hoặc tự trả lời",
    "2. Ikuti bacaan atau jawab sendiri",
    "2. 復唱または自分で答える"
  ],
  [
    "#study-input-control>h3",
    "3. 試著回答",
    "3. Try answering",
    "3. Thử trả lời",
    "3. Coba jawab",
    "3. 回答してみる"
  ],
  [
    "label:has(>#study-written)",
    "寫下你的回答（不計入口說）",
    "Write your answer (not speaking score)",
    "Viết câu trả lời (không tính điểm nói)",
    "Tulis jawaban (bukan nilai lisan)",
    "回答を書く（発話得点には含めない）"
  ],
  [
    "label:has(>#study-slow)",
    "慢速",
    "Slow",
    "Chậm",
    "Lambat",
    "ゆっくり"
  ],
  [
    "label:has(>#voice-confirm)",
    "確認使用這段錄音",
    "Confirm use of this recording",
    "Xác nhận dùng bản ghi âm",
    "Konfirmasi penggunaan rekaman",
    "この録音を使用する"
  ],
  [
    "#study-journey [data-journey-source]>summary",
    "回查完整教材",
    "Review complete material",
    "Xem lại toàn bộ tài liệu",
    "Tinjau materi lengkap",
    "教材全文を確認"
  ],
  [
    ".student-study .study-gloss-picker",
    "詞義語言",
    "Gloss language",
    "Ngôn ngữ nghĩa từ",
    "Bahasa arti kata",
    "語義の言語"
  ],
  [
    "#study-journey [data-journey-pinyin]",
    "拼音",
    "Pinyin",
    "Phiên âm Pinyin",
    "Pinyin",
    "ピンイン"
  ],
  [
    "#study-journey [data-journey-translation]",
    "英文翻譯",
    "English translation",
    "Dịch tiếng Anh",
    "Terjemahan Inggris",
    "英訳"
  ],
  [
    "#study-journey [data-journey-next]",
    "下一段",
    "Next section",
    "Phần tiếp theo",
    "Bagian berikutnya",
    "次の部分"
  ],
  [
    "#study-journey [data-journey-prev]",
    "上一段",
    "Previous section",
    "Phần trước",
    "Bagian sebelumnya",
    "前の部分"
  ],
  [
    "#study-journey [data-journey-complete]",
    "完成這段",
    "Finish this section",
    "Hoàn thành phần này",
    "Selesaikan bagian ini",
    "この部分を完了"
  ],
  [
    "#study-journey [data-journey-play-section]",
    "聽本段有音檔的句子",
    "Listen to available sentences",
    "Nghe các câu có audio",
    "Dengarkan kalimat dengan audio",
    "音声のある文を聞く"
  ],
  [
    "#study-journey [data-journey-practice]",
    "前往老師設計的相關練習",
    "Open teacher-designed related practice",
    "Mở luyện tập liên quan do giáo viên thiết kế",
    "Buka latihan terkait dari guru",
    "教師が作成した関連練習へ"
  ],
  [
    "#study-journey .j-bar label",
    "慢速",
    "Slow",
    "Chậm",
    "Lambat",
    "ゆっくり"
  ],
  ["#study-journey .j-chunk>h3","選擇學習內容","Choose learning content","Chọn nội dung học","Pilih materi belajar","学習内容を選ぶ"],
  ["#study-journey .j-chunk>h3","分項練習","Practice by category","Luyện tập theo mục","Latihan menurut kategori","項目別練習"],
  ["#study-journey [data-journey-legacy-practice]","前往老師安排的練習","Go to teacher-assigned practice","Đến bài luyện tập giáo viên giao","Buka latihan dari guru","教師が指定した練習へ"],
  ["#study-journey [data-journey-module=\"vocabulary\"]>strong","詞彙","Vocabulary","Từ vựng","Kosakata","語彙"],
  ["#study-journey [data-journey-module=\"structure\"]>strong","結構","Sentence patterns","Mẫu câu","Pola kalimat","文型"],
  ["#study-journey [data-journey-module=\"dialogue\"]>strong","對話","Dialogue","Hội thoại","Dialog","会話"],
  ["#study-journey [data-journey-module=\"text\"]>strong","篇章","Reading","Đọc đoạn văn","Membaca wacana","読解"],
  ["#study-journey [data-journey-module=\"task\"]>strong","綜合任務","Integrated tasks","Nhiệm vụ tổng hợp","Tugas terpadu","総合タスク"],
  ["#study-journey [data-journey-module]>span","情境中的生詞、詞義與搭配","Words, meanings and collocations in context","Từ mới, nghĩa và cách kết hợp trong ngữ cảnh","Kosakata, makna, dan kolokasi dalam konteks","場面の新出語・意味・語の組み合わせ"],
  ["#study-journey [data-journey-module]>span","構式形式、功能及情境運用","Forms, functions and contextual use","Hình thức, chức năng và cách dùng trong ngữ cảnh","Bentuk, fungsi, dan penggunaan dalam konteks","文型の形式・機能・場面での活用"],
  ["#study-journey [data-journey-module]>span","完整對話與角色互換","Full dialogue and role switching","Hội thoại đầy đủ và đổi vai","Dialog lengkap dan pertukaran peran","会話全文と役割交代"],
  ["#study-journey [data-journey-module]>span","完整篇章、段落與文章結構","Full text, paragraphs and text structure","Toàn văn, đoạn văn và cấu trúc bài","Teks lengkap, paragraf, dan struktur teks","全文・段落・文章構成"],
  ["#study-journey [data-journey-module]>span","綜合運用所學，完成生活任務","Apply what you learned to real-life tasks","Vận dụng kiến thức để hoàn thành nhiệm vụ thực tế","Terapkan pelajaran pada tugas kehidupan sehari-hari","学んだことを生活場面の課題で活用"],
  [
    "#study-journey .j-chunk>h3",
    "自由選擇學習內容",
    "Choose learning content",
    "Tự chọn nội dung học",
    "Pilih materi belajar",
    "学習内容を自由に選ぶ"
  ],
  [
    "#study-journey .j-chunk>h3",
    "今天想學多久？",
    "How long will you learn today?",
    "Hôm nay bạn muốn học bao lâu?",
    "Berapa lama Anda ingin belajar hari ini?",
    "今日は何分学びますか？"
  ],
  [
    "#study-journey .j-chunk>p",
    "先學一小段，完成相應練習；也可以從任一項開始。",
    "Study a short section, then practice. You can start anywhere.",
    "Học một phần ngắn rồi luyện. Có thể bắt đầu từ bất cứ mục nào.",
    "Pelajari bagian pendek lalu berlatih. Mulai dari mana saja.",
    "短い部分を学んで練習します。どこからでも始められます。"
  ],
  [
    "#study-journey .j-chunk>p",
    "依建議順序安排未完成段落；也可以直接選擇想學的模組。時間僅供規劃，不會強迫跳題。",
    "Plan unfinished sections in the suggested order or choose any module. Timing is for planning only.",
    "Sắp xếp phần chưa xong theo thứ tự gợi ý hoặc tự chọn mô-đun. Thời gian chỉ để lập kế hoạch.",
    "Susun bagian belum selesai sesuai saran atau pilih modul. Waktu hanya untuk perencanaan.",
    "推奨順で未完了部分を計画するか、モジュールを選べます。時間は目安であり強制ではありません。"
  ],
  [
    "#study-journey details>summary",
    "看看最後的生活任務",
    "View the final real-life task",
    "Xem nhiệm vụ đời sống cuối bài",
    "Lihat tugas kehidupan akhir",
    "最後の生活場面タスクを見る"
  ],
  [
    "#study-journey details>summary",
    "說完再自我核對",
    "Check after speaking",
    "Tự kiểm tra sau khi nói",
    "Periksa setelah berbicara",
    "話した後に自己確認"
  ],
  [
    "#study-journey details>summary",
    "試完再核對",
    "Check after trying",
    "Kiểm tra sau khi thử",
    "Periksa setelah mencoba",
    "試した後に確認"
  ],
  [
    "#study-journey details>summary",
    "看本段詞句",
    "View this section's words and sentences",
    "Xem từ và câu phần này",
    "Lihat kata dan kalimat bagian ini",
    "この部分の語彙・文を見る"
  ],
  [
    "#study-journey details>summary",
    "看詞義",
    "View meaning",
    "Xem nghĩa từ",
    "Lihat arti",
    "語義を見る"
  ],
  [
    "#study-journey details>summary",
    "看表達提綱",
    "View expression outline",
    "Xem dàn ý diễn đạt",
    "Lihat kerangka ungkapan",
    "表現の構成を見る"
  ],
  [
    "#study-journey details>summary",
    "我試過了，看看對方的回應",
    "I tried; reveal the partner's response",
    "Đã thử; xem phản hồi đối phương",
    "Sudah mencoba; lihat jawaban lawan bicara",
    "試したので相手の応答を見る"
  ],
  [
    "#study-journey .j-exercise>h4",
    "模擬對話",
    "Simulated dialogue",
    "Hội thoại mô phỏng",
    "Simulasi dialog",
    "模擬会話"
  ],
  [
    "#study-journey .j-exercise>h4",
    "換角色練對話",
    "Practice another role",
    "Luyện vai khác",
    "Latih peran lain",
    "役割を変えて練習"
  ],
  [
    "#study-journey .j-exercise>p",
    "看著已核對的原文，選一個角色。先自己開口，再翻看自己的原句；對方有核准音檔時可以播放。",
    "Choose a role from the reviewed text. Speak first, then reveal your line; play the partner's approved audio when available.",
    "Chọn vai từ văn bản đã duyệt. Nói trước rồi xem câu của mình; nghe audio đối phương nếu có.",
    "Pilih peran dari teks terverifikasi. Bicara dulu, lalu lihat kalimat Anda; putar audio lawan jika tersedia.",
    "確認済み原文から役を選び、先に話してから自分の文を確認します。相手の承認済み音声があれば再生できます。"
  ],
  [
    "#study-journey [data-journey-source]>summary",
    "回查完整教材",
    "Review complete material",
    "Xem lại toàn bộ tài liệu",
    "Tinjau materi lengkap",
    "教材全文を確認"
  ],
  [
    ".student-study .study-reader>summary",
    "詞句練習 · 自己試試看",
    "Word and sentence practice",
    "Luyện từ và câu",
    "Latihan kata dan kalimat",
    "語彙・文の練習"
  ],
  [
    ".student-study .study-reader>summary",
    "不熟與常錯詞句複習",
    "Review unfamiliar and missed items",
    "Ôn từ câu chưa quen và sai",
    "Ulas kata dan kalimat belum dikuasai",
    "苦手項目を復習"
  ],
  [
    ".student-study .study-reader>.flexrow>button",
    "字卡",
    "Flashcards",
    "Thẻ từ",
    "Kartu kata",
    "単語カード"
  ],
  [
    ".student-study .study-reader>.flexrow>button",
    "配對",
    "Matching",
    "Ghép cặp",
    "Pencocokan",
    "マッチング"
  ],
  [
    ".student-study .study-reader>.flexrow>button",
    "課文填空",
    "Text cloze",
    "Điền khuyết văn bản",
    "Isian teks",
    "本文の穴埋め"
  ],
  [
    ".student-study .study-reader>.flexrow>button",
    "語法對話填空",
    "Grammar dialogue cloze",
    "Điền khuyết hội thoại ngữ pháp",
    "Isian dialog tata bahasa",
    "会話文法穴埋め"
  ],
  [
    "#study-card-flip",
    "翻面",
    "Flip card",
    "Lật thẻ",
    "Balik kartu",
    "カードを裏返す"
  ],
  [
    ".student-study .study-practice:has(#study-card-flip)>.flexrow>button",
    "我記得",
    "I remember",
    "Tôi nhớ",
    "Saya ingat",
    "覚えている"
  ],
  [
    ".student-study .study-practice:has(#study-card-flip)>.flexrow>button",
    "我還不熟",
    "Still unfamiliar",
    "Tôi chưa quen",
    "Belum hafal",
    "まだ不慣れ"
  ],
  [
    ".student-study .study-practice>button",
    "下一個",
    "Next item",
    "Mục tiếp theo",
    "Item berikutnya",
    "次の項目"
  ],
  [
    ".student-study .study-practice>button",
    "再練一次",
    "Practice again",
    "Luyện lại",
    "Latihan lagi",
    "もう一度練習"
  ],
  [
    ".student-study .study-practice:has(input)>.flexrow>button",
    "核對",
    "Check",
    "Kiểm tra",
    "Periksa",
    "確認"
  ],
  [
    ".student-study .study-practice:has(input)>.flexrow>button",
    "看原句",
    "View original sentence",
    "Xem câu gốc",
    "Lihat kalimat asli",
    "原文を見る"
  ],
  [
    ".student-study .study-practice:has(input)>.flexrow>button",
    "看提示",
    "View hint",
    "Xem gợi ý",
    "Lihat petunjuk",
    "ヒントを見る"
  ],
  [
    ".student-study .study-practice>p[role=\"status\"]",
    "已作自我核對（不計分）。",
    "Self-check complete (not scored).",
    "Đã tự kiểm tra (không tính điểm).",
    "Pemeriksaan mandiri selesai (tanpa nilai).",
    "自己確認済み（採点なし）。"
  ],
  [
    ".student-study .study-practice>p[role=\"status\"]",
    "稍後可從複習入口重練。",
    "Practice again from review later.",
    "Có thể luyện lại trong mục ôn tập.",
    "Latih lagi dari ulasan nanti.",
    "後で復習から練習できます。"
  ],
  [
    ".student-study .study-practice>p[role=\"status\"]",
    "再看看課文，試試別的意思。",
    "Review the text and try another meaning.",
    "Xem lại văn bản và thử nghĩa khác.",
    "Tinjau teks dan coba arti lain.",
    "本文を見直して別の意味を選びましょう。"
  ],
  [
    ".student-study .study-practice>p[role=\"status\"]",
    "先填入自己的答案。",
    "Enter your own answer first.",
    "Nhập câu trả lời của bạn trước.",
    "Masukkan jawaban Anda dahulu.",
    "先に自分の答えを入力してください。"
  ],
  [
    ".student-study .study-practice>p[role=\"status\"]",
    "和課文一樣！",
    "Matches the text!",
    "Giống văn bản gốc!",
    "Sesuai teks!",
    "本文と一致しています！"
  ],
  [
    ".student-study .study-practice>p[role=\"status\"]",
    "再試一次，或對照課文中的說法。",
    "Try again or compare with the text.",
    "Thử lại hoặc đối chiếu văn bản.",
    "Coba lagi atau bandingkan dengan teks.",
    "もう一度試すか本文と比較してください。"
  ],
  [
    ".student-study .study-reader>p[role=\"status\"]",
    "正在儲存這次練習…",
    "Saving this practice…",
    "Đang lưu lần luyện này…",
    "Menyimpan latihan ini…",
    "練習を保存中…"
  ],
  [
    ".student-study .study-reader>p[role=\"status\"]",
    "已儲存這次練習紀錄。",
    "Practice saved.",
    "Đã lưu luyện tập.",
    "Latihan tersimpan.",
    "練習を保存しました。"
  ],
  [
    ".student-study .study-reader>p[role=\"status\"]",
    "本次只練習，未傳送統計。",
    "Practice only; no statistics sent.",
    "Chỉ luyện tập, không gửi thống kê.",
    "Hanya latihan; statistik tidak dikirim.",
    "練習のみ。統計は送信していません。"
  ],
  [
    ".student-study .study-reader>p[role=\"status\"]",
    "本次沒有同步至教師；只供自己練習。",
    "Not synced to teacher; practice only.",
    "Chưa đồng bộ với giáo viên, chỉ tự luyện.",
    "Belum tersinkron ke guru; hanya latihan.",
    "教師へ未同期。自主練習のみです。"
  ],
  [
    ".student-study .study-reader>p[role=\"status\"]",
    "還未同步至教師；本次練習可重試同步。",
    "Not synced to teacher; retry this practice sync.",
    "Chưa đồng bộ với giáo viên; thử lại.",
    "Belum tersinkron ke guru; coba lagi.",
    "教師へ未同期。再同期できます。"
  ],
  [
    ".student-study .study-reader>p[role=\"status\"]>button",
    "重試同步",
    "Retry sync",
    "Thử đồng bộ lại",
    "Coba sinkron ulang",
    "同期を再試行"
  ],
  [
    "#study-route-save-status,[data-study-route-status]",
    "本次僅能保留本分頁的學習位置；詞句統計未連線。",
    "Learning position is saved only in this tab; practice statistics are offline.",
    "Vị trí học chỉ giữ trong tab; thống kê luyện tập chưa kết nối.",
    "Posisi belajar hanya disimpan di tab ini; statistik offline.",
    "学習位置はこのタブのみ。練習統計は未接続です。"
  ],
  [
    "#study-route-save-status,[data-study-route-status]",
    "學習位置已同步。",
    "Learning position synced.",
    "Đã đồng bộ vị trí học.",
    "Posisi belajar tersinkron.",
    "学習位置を同期しました。"
  ],
  [
    "[data-study-practice-list]>summary",
    "練習題目目錄",
    "Practice question list",
    "Danh sách câu luyện tập",
    "Daftar soal latihan",
    "練習問題一覧"
  ],
  [
    "[data-study-practice-drawer=\"lesson\"]>summary",
    "看課文",
    "View lesson text",
    "Xem bài đọc",
    "Lihat teks pelajaran",
    "本文を見る"
  ],
  [
    "[data-study-practice-drawer=\"vocab\"]>summary",
    "看生詞卡",
    "View vocabulary cards",
    "Xem thẻ từ mới",
    "Lihat kartu kosakata",
    "語彙カードを見る"
  ],
  [
    "#speak-prompt",
    "播放／重聽",
    "Play / replay",
    "Phát / nghe lại",
    "Putar / ulangi",
    "再生・再聴取"
  ],
  [
    "[data-study-practice-content] .lifecycle>details>summary",
    "看參考說法",
    "View reference response",
    "Xem cách trả lời mẫu",
    "Lihat jawaban acuan",
    "参考回答を見る"
  ],
  [
    "[data-study-practice-content] .lifecycle>details>summary",
    "看提示",
    "View hint",
    "Xem gợi ý",
    "Lihat petunjuk",
    "ヒントを見る"
  ],
  [
    "[data-study-practice-content] .lifecycle>p",
    "有音檔時可以重播跟讀。也可以先想一想，再自己回答。",
    "Replay the audio and repeat, or think first and answer yourself.",
    "Nghe lại và đọc theo, hoặc suy nghĩ trước và tự trả lời.",
    "Putar ulang dan ikuti, atau pikirkan dahulu lalu jawab.",
    "音声を繰り返して復唱するか、自分で考えて答えましょう。"
  ],
  [
    "#study-voice-wrap>p",
    "錄音預設只供自己回放。只有你按「確認並上傳給老師」，這題才會送出。",
    "Recording is private by default. Only send it by selecting Confirm and upload to teacher.",
    "Bản ghi mặc định chỉ để tự nghe. Chỉ gửi khi chọn xác nhận và gửi giáo viên.",
    "Rekaman bersifat pribadi secara bawaan. Hanya terkirim setelah konfirmasi unggah ke guru.",
    "録音は初期状態では自分のみ再生できます。教師への送信を確定した場合のみ提出されます。"
  ],
  [
    "#study-voice-wrap>p",
    "只在這個頁面供你回放，不會上傳；完成練習或離開頁面後會清除。",
    "Replay only on this page, not uploaded. Cleared when you finish or leave.",
    "Chỉ tự nghe trong trang này, không tải lên; xóa khi hoàn thành hoặc rời trang.",
    "Hanya diputar di halaman ini, tidak diunggah; dihapus setelah selesai atau keluar.",
    "このページでのみ再生でき、送信しません。練習完了または離脱時に消去します。"
  ],
  [
    "#study-voice-state",
    "這題尚未上傳。",
    "This response has not been uploaded.",
    "Câu này chưa tải lên.",
    "Jawaban ini belum diunggah.",
    "この回答は未送信です。"
  ],
  [
    "#study-voice-state",
    "本次錄音尚未上傳。",
    "This recording has not been uploaded.",
    "Bản ghi này chưa tải lên.",
    "Rekaman ini belum diunggah.",
    "この録音は未送信です。"
  ],
  [
    "#study-voice-state",
    "已上傳給老師。",
    "Uploaded to teacher.",
    "Đã gửi giáo viên.",
    "Diunggah ke guru.",
    "教師に送信しました。"
  ],
  [
    ".student-study #h",
    "自學已暫存",
    "Self-study saved",
    "Đã lưu tự học",
    "Belajar mandiri tersimpan",
    "自習を保存しました"
  ],
  [
    "#study-reenter",
    "返回活動",
    "Return to activity",
    "Quay lại hoạt động",
    "Kembali ke aktivitas",
    "活動に戻る"
  ],
  [
    "#study-reenter",
    "重新登入",
    "Sign in again",
    "Đăng nhập lại",
    "Masuk lagi",
    "再ログイン"
  ],
  [
    ".student-study .study-attempt-review details>summary",
    "看參考說法",
    "View reference response",
    "Xem cách trả lời mẫu",
    "Lihat jawaban acuan",
    "参考回答を見る"
  ],
  [
    ".student-study .study-attempt-review p",
    "尚無教師文字回饋。",
    "No written feedback from teacher yet.",
    "Chưa có phản hồi viết từ giáo viên.",
    "Belum ada umpan balik tertulis.",
    "教師の記述フィードバックはまだありません。"
  ],
  [
    ".exam .card>p.small",
    "口語短答。站內錄音最長 23 秒；請勿說出姓名或其他個資。",
    "Short speaking response. Record up to 23 seconds; do not say your name or personal information.",
    "Trả lời nói ngắn. Ghi âm tối đa 23 giây; không nói tên hoặc thông tin cá nhân.",
    "Jawaban lisan singkat. Rekam maksimal 23 detik; jangan sebut nama atau data pribadi.",
    "短い発話回答。録音は最大23秒です。氏名などの個人情報を話さないでください。"
  ],
  [
    ".exam .card>p.small",
    "本題音檔可能使用 AI 合成語音。",
    "Audio for this question may use AI speech.",
    "Audio câu này có thể dùng giọng AI.",
    "Audio soal ini mungkin menggunakan suara AI.",
    "この問題の音声にはAI合成音声が使われる場合があります。"
  ],
  [
    ".exam .card>p",
    "交卷後不能修改作答。確認送出後，才會將答案和錄音交給老師。",
    "After submission, answers cannot be changed. Confirm to send answers and recordings to the teacher.",
    "Không sửa được sau khi nộp. Xác nhận gửi đáp án và ghi âm cho giáo viên.",
    "Jawaban tidak dapat diubah setelah dikumpulkan. Konfirmasi untuk mengirim jawaban dan rekaman ke guru.",
    "提出後は回答を変更できません。確定すると回答と録音が教師に送信されます。"
  ],
  [
    ".staff-banner>.kicker",
    "備課 · 自學 · 評量",
    "Plan · Study · Assess",
    "Soạn bài · Tự học · Đánh giá",
    "Persiapan · Belajar · Penilaian",
    "授業準備・自習・評価"
  ],
  [
    ".staff-banner>p",
    "選教材 → 確認目標 → 產生草稿 → 預覽。要給學生練習時，再選班級發放。",
    "Choose material → confirm goals → draft → preview. Select a class when ready to release.",
    "Chọn tài liệu → xác nhận mục tiêu → tạo bản nháp → xem trước. Chọn lớp khi giao bài.",
    "Pilih materi → konfirmasi tujuan → draf → pratinjau. Pilih kelas saat siap dirilis.",
    "教材選択→目標確認→下書き→確認。学習者に公開する際はクラスを選択します。"
  ],
  [
    "#prep-local",
    "尚未暫存",
    "Not saved yet",
    "Chưa lưu",
    "Belum disimpan",
    "未保存"
  ],
  [
    "#prep-step-1 .import-zone>p",
    "也可直接貼上文本。舊版 .doc 請先另存為 .docx。",
    "You can paste text. Save old .doc files as .docx first.",
    "Có thể dán văn bản. Lưu tệp .doc cũ thành .docx trước.",
    "Anda juga dapat menempel teks. Simpan .doc lama sebagai .docx dahulu.",
    "テキストを直接貼り付けられます。古い.docは先に.docxで保存してください。"
  ],
  [
    "#source-sections>p",
    "上傳教材後，系統會先整理內容，再列出可核對的分區。",
    "Upload material to organize content into reviewable sections.",
    "Tải tài liệu để hệ thống sắp xếp thành các phần kiểm tra.",
    "Unggah materi untuk memilah isi menjadi bagian yang dapat diperiksa.",
    "教材をアップロードすると内容を整理し、確認できる区分を表示します。"
  ],
  [
    "#prep-step-1 .advanced>summary",
    "進階：貼上或調整全部文字",
    "Advanced: paste or adjust full text",
    "Nâng cao: dán hoặc sửa toàn văn",
    "Lanjutan: tempel atau sesuaikan teks lengkap",
    "詳細：全文貼り付け・調整"
  ],
  [
    "#panel-material-library>p",
    "開啟完整課程會載入已儲存的簡報、自學與評量。要從教材另做一份，請選「重新備課」。",
    "Opening a complete course loads saved slides, study and assessment. To start another plan, choose Prepare again.",
    "Mở khóa học đầy đủ sẽ tải slide, tự học, đánh giá đã lưu. Muốn soạn bản khác, chọn soạn lại.",
    "Membuka kursus lengkap memuat slide, belajar dan penilaian tersimpan. Untuk rencana lain, pilih siapkan ulang.",
    "完全なコースを開くと保存済みスライド・自習・評価を読み込みます。別の授業案には再準備を選びます。"
  ],
  [
    "#panel-courses>p",
    "開啟課程不會重新生成或發放。同一核准版本可以安排給不同班級。新增教材請到教材庫。",
    "Opening a course does not regenerate or release it. Assign one approved version to multiple classes. Add material in the library.",
    "Mở khóa học không tạo lại hay giao bài. Có thể giao một phiên bản cho nhiều lớp. Thêm tài liệu trong kho.",
    "Membuka kursus tidak membuat ulang atau merilis. Satu versi bisa ditugaskan ke banyak kelas. Tambah materi di pustaka.",
    "コースを開いても再生成・公開しません。同じ承認済み版を複数クラスに割り当てられます。教材追加は教材庫へ。"
  ],
  [
    "#saved-courses>p",
    "尚未儲存課程。",
    "No saved courses.",
    "Chưa lưu khóa học.",
    "Belum ada kursus tersimpan.",
    "保存済みコースがありません。"
  ],
  [
    "#panel-courses summary",
    "已封存課程版本",
    "Archived course versions",
    "Phiên bản khóa học lưu trữ",
    "Versi kursus diarsipkan",
    "アーカイブ済みコース版"
  ],
  [
    "#history-classes label",
    "班級名稱",
    "Class name",
    "Tên lớp",
    "Nama kelas",
    "クラス名"
  ],
  [
    "#history-classes button",
    "建立班級",
    "Create class",
    "Tạo lớp",
    "Buat kelas",
    "クラスを作成"
  ],
  [
    "#history-classes p",
    "尚未建立班級。",
    "No classes yet.",
    "Chưa tạo lớp.",
    "Belum ada kelas.",
    "クラスがありません。"
  ],
  [
    "#fixed-class-accounts label",
    "班級",
    "Class",
    "Lớp",
    "Kelas",
    "クラス"
  ],
  [
    "#fixed-class-accounts label",
    "班級人數",
    "Number of students",
    "Số học viên",
    "Jumlah siswa",
    "学習者数"
  ],
  [
    "#fixed-class-accounts button",
    "建立尚未有帳號的座號",
    "Create missing seat accounts",
    "Tạo tài khoản cho số chỗ còn thiếu",
    "Buat akun nomor siswa yang belum ada",
    "未登録座席のアカウント作成"
  ],
  [
    "#fixed-class-accounts button",
    "讀取本班座號",
    "Load class seat numbers",
    "Đọc số chỗ lớp",
    "Muat nomor siswa kelas",
    "クラスの座席番号を読み込む"
  ],
  [
    "#learner-list p",
    "還沒有學習者帳號。",
    "No learner accounts yet.",
    "Chưa có tài khoản học viên.",
    "Belum ada akun siswa.",
    "学習者アカウントがありません。"
  ],
  [
    "#fixed-class-accounts p",
    "每位學生一組固定帳密。建立後請個別交給學生，勿貼班級群組；畫面離開後不再顯示密碼。已建立的座號不會重建或改密碼。",
    "One fixed account per student. Share privately, not in a class group. Passwords are hidden after leaving. Existing seat accounts and passwords stay unchanged.",
    "Mỗi học viên một tài khoản cố định. Gửi riêng, không gửi nhóm lớp. Rời trang sẽ ẩn mật khẩu. Tài khoản và mật khẩu cũ không đổi.",
    "Satu akun tetap per siswa. Bagikan secara pribadi, bukan grup kelas. Kata sandi tersembunyi setelah keluar. Akun dan sandi lama tetap.",
    "一人につき固定アカウント1件。クラスのグループには貼らず個別に渡してください。画面を離れるとパスワードは非表示になります。既存アカウント・パスワードは変わりません。"
  ],
  [
    "#study>.stage-head>p",
    "核對教材、程度與教學目標後即可生成，不需先排授課時間或製作簡報。",
    "Generate after reviewing material, level and goals; no need to schedule or make slides first.",
    "Tạo sau khi kiểm tra tài liệu, trình độ và mục tiêu; không cần xếp lịch hay tạo slide trước.",
    "Buat setelah memeriksa materi, tingkat, dan tujuan; tidak perlu jadwal atau slide dahulu.",
    "教材・レベル・目標を確認後に生成できます。時間配分やスライドを先に作る必要はありません。"
  ],
  [
    "#exam>.stage-head>p",
    "先選 Band 與適用題型，再用本單元的教材設計、核對及發放。",
    "Select Band and question types, then design, review and release using this unit's material.",
    "Chọn Band và dạng câu, rồi thiết kế, kiểm tra và giao dựa trên tài liệu bài này.",
    "Pilih Band dan tipe soal, lalu desain, periksa, dan rilis memakai materi unit ini.",
    "Bandと出題形式を選び、この単元の教材から作成・確認・公開します。"
  ],
  [
    "#study-edits h3",
    "全課一鍵補齊",
    "Complete missing items for unit",
    "Bổ sung phần thiếu cả bài",
    "Lengkapi bagian kurang seluruh unit",
    "単元全体の不足項目を補充"
  ],
  [
    "#study-edits label",
    "全課缺少的引導（先注意、自己練習、換個情境）",
    "Missing guidance (notice, practice, transfer)",
    "Hướng dẫn còn thiếu (chú ý, luyện tập, chuyển tình huống)",
    "Panduan kurang (perhatikan, latihan, penerapan)",
    "不足ガイド（気づき・練習・転用）"
  ],
  [
    "#study-edits label",
    "全課缺少的音檔（Azure）",
    "Missing audio (Azure)",
    "Audio còn thiếu (Azure)",
    "Audio kurang (Azure)",
    "不足音声（Azure）"
  ],
  [
    "#study-edits label",
    "也為尚未啟用語音的活動補齊提問與情境",
    "Include prompts and situations for activities without enabled audio",
    "Thêm câu hỏi và tình huống cho hoạt động chưa bật audio",
    "Sertakan pertanyaan dan situasi aktivitas tanpa audio aktif",
    "音声未設定の活動も質問・場面を補充"
  ],
  [
    "#study-audio-batch-all",
    "合成全課缺少的音檔（Azure）",
    "Synthesize missing unit audio (Azure)",
    "Tạo audio còn thiếu (Azure)",
    "Sintesis audio kurang (Azure)",
    "単元の不足音声を合成（Azure）"
  ],
  [
    "#study-import-reader",
    "重新帶入教材",
    "Reimport material",
    "Nhập lại tài liệu",
    "Impor ulang materi",
    "教材を再取り込み"
  ],
  [
    "#study-edits summary",
    "核對課文、詞卡與逐句配音",
    "Review text, vocabulary and sentence audio",
    "Kiểm tra văn bản, thẻ từ và audio từng câu",
    "Periksa teks, kartu dan audio per kalimat",
    "本文・語彙カード・文別音声を確認"
  ],
  [
    "#study-gloss-generate",
    "AI 補齊英・日・韓・越詞義草稿",
    "AI: draft missing EN/JA/KO/VI glosses",
    "AI: bổ sung nghĩa từ Anh/Nhật/Hàn/Việt",
    "AI: lengkapi arti EN/JA/KO/VI",
    "AIで不足英・日・韓・越語義を作成"
  ],
  [
    "#study-edits label",
    "說話者",
    "Speaker",
    "Người nói",
    "Pembicara",
    "話者"
  ],
  [
    "#study-edits label",
    "中文",
    "Chinese",
    "Tiếng Trung",
    "Bahasa Mandarin",
    "中国語"
  ],
  [
    "#study-edits label",
    "漢語拼音",
    "Pinyin",
    "Pinyin",
    "Pinyin",
    "ピンイン"
  ],
  [
    "#study-edits label",
    "英文翻譯",
    "English translation",
    "Bản dịch tiếng Anh",
    "Terjemahan Inggris",
    "英訳"
  ],
  [
    "#study-reader-synth",
    "重新合成本句",
    "Resynthesize sentence",
    "Tạo lại audio câu này",
    "Sintesis ulang kalimat",
    "この文を再合成"
  ],
  [
    "#study-edits button",
    "試聽本句片段",
    "Preview sentence audio clips",
    "Nghe thử đoạn audio câu này",
    "Pratinjau audio kalimat",
    "この文の音声を試聴"
  ],
  [
    "#study-assist-all",
    "補齊拼音與英譯（含 AI）",
    "Complete pinyin and English (uses AI)",
    "Bổ sung pinyin và bản Anh (dùng AI)",
    "Lengkapi pinyin dan Inggris (dengan AI)",
    "ピンイン・英訳を補充（AI使用）"
  ],
  [
    "#study-edits label",
    "選擇要編輯的活動",
    "Select activity to edit",
    "Chọn hoạt động để sửa",
    "Pilih aktivitas untuk diedit",
    "編集する活動を選ぶ"
  ],
  [
    "[data-study-author-nav=\"previous\"]",
    "上一項",
    "Previous activity",
    "Hoạt động trước",
    "Aktivitas sebelumnya",
    "前の活動"
  ],
  [
    "[data-study-author-nav=\"next\"]",
    "下一項",
    "Next activity",
    "Hoạt động tiếp theo",
    "Aktivitas berikutnya",
    "次の活動"
  ],
  [
    "#study-move-up",
    "↑ 上移",
    "↑ Move up",
    "↑ Lên",
    "↑ Pindah ke atas",
    "↑ 上へ"
  ],
  [
    "#study-move-down",
    "↓ 下移",
    "↓ Move down",
    "↓ Xuống",
    "↓ Pindah ke bawah",
    "↓ 下へ"
  ],
  [
    "#study-remove-item",
    "刪除此項",
    "Delete activity",
    "Xóa hoạt động",
    "Hapus aktivitas",
    "活動を削除"
  ],
  [
    "#study-edits label",
    "情境或對話（選填）",
    "Situation or dialogue (optional)",
    "Tình huống hoặc hội thoại (tùy chọn)",
    "Situasi atau dialog (opsional)",
    "場面・会話（任意）"
  ],
  [
    "#study-edits button",
    "從本課課文勾選句子帶入",
    "Select sentences from lesson",
    "Chọn câu từ bài",
    "Pilih kalimat dari pelajaran",
    "本文から文を選ぶ"
  ],
  [
    "#study-edits button",
    "AI 依本題生成情境對話",
    "AI: generate situation dialogue",
    "AI: tạo hội thoại tình huống",
    "AI: buat dialog situasi",
    "AIで場面会話を作成"
  ],
  [
    "#study-edits label,#study-edits legend",
    "學生提問",
    "Learner prompt",
    "Câu hỏi cho học viên",
    "Pertanyaan siswa",
    "学習者への質問"
  ],
  [
    "#study-edits label",
    "提示",
    "Hint",
    "Gợi ý",
    "Petunjuk",
    "ヒント"
  ],
  [
    "#study-edits label,#study-edits legend",
    "參考說法",
    "Reference response",
    "Cách trả lời mẫu",
    "Jawaban acuan",
    "参考回答"
  ],
  [
    "#study-edits label",
    "可供練習的選項（一行一個，不計分）",
    "Practice options (one per line, unscored)",
    "Lựa chọn luyện tập (mỗi dòng một mục, không tính điểm)",
    "Opsi latihan (satu per baris, tanpa nilai)",
    "練習選択肢（1行1項目、採点なし）"
  ],
  [
    "#study-edits label",
    "本題錄音時間上限",
    "Recording time limit",
    "Giới hạn thời gian ghi âm",
    "Batas waktu rekaman",
    "録音時間の上限"
  ],
  [
    "#study-edits summary",
    "情境詞彙圖 · 搭配課文與已選補充詞句",
    "Scene vocabulary map · text and selected supplements",
    "Sơ đồ từ vựng tình huống · văn bản và từ bổ sung",
    "Peta kosakata situasi · teks dan tambahan",
    "場面語彙図・本文と選択補足語句"
  ],
  [
    "#study-edits summary",
    "編輯自學教材與學習順序",
    "Edit study content and order",
    "Sửa nội dung và thứ tự tự học",
    "Edit materi dan urutan belajar",
    "自習教材・学習順序を編集"
  ],
  [
    "#study-edits button",
    "補齊本題缺少的引導",
    "Complete missing guidance",
    "Bổ sung hướng dẫn còn thiếu",
    "Lengkapi panduan kurang",
    "不足ガイドを補充"
  ],
  [
    "#study-edits label",
    "先注意：本題的語言重點",
    "Notice: language focus",
    "Chú ý: trọng điểm ngôn ngữ",
    "Perhatikan: fokus bahasa",
    "気づき：言語のポイント"
  ],
  [
    "#study-edits label",
    "自己練習：一步一步說",
    "Practice: speak step by step",
    "Luyện tập: nói từng bước",
    "Latihan: bicara bertahap",
    "練習：段階的に話す"
  ],
  [
    "#study-edits label",
    "換個情境：再試一次",
    "Transfer: try another situation",
    "Chuyển tình huống: thử lại",
    "Penerapan: coba situasi lain",
    "転用：別場面で試す"
  ],
  [
    "#study-edits legend",
    "本題語音",
    "Question audio",
    "Audio câu hỏi",
    "Audio soal",
    "問題音声"
  ],
  [
    "#study-edits label",
    "提供本題音檔",
    "Provide audio for question",
    "Cung cấp audio câu hỏi",
    "Sediakan audio soal",
    "問題音声を提供"
  ],
  [
    "#study-edits summary",
    "朗讀哪些內容？",
    "What should be read aloud?",
    "Đọc nội dung nào?",
    "Apa yang dibacakan?",
    "読み上げ内容を選ぶ"
  ],
  [
    "#study-edits label",
    "朗讀情境／對話",
    "Read situation / dialogue",
    "Đọc tình huống / hội thoại",
    "Bacakan situasi / dialog",
    "場面・会話を読み上げ"
  ],
  [
    "#study-edits label",
    "朗讀題幹／提問",
    "Read stem / prompt",
    "Đọc câu dẫn / câu hỏi",
    "Bacakan petunjuk / pertanyaan",
    "問題文・問いを読み上げ"
  ],
  [
    "#study-edits label",
    "朗讀選項",
    "Read options",
    "Đọc lựa chọn",
    "Bacakan pilihan",
    "選択肢を読み上げ"
  ],
  [
    "#study-edits button",
    "合成並套用本題音檔",
    "Synthesize and apply question audio",
    "Tạo và áp dụng audio câu hỏi",
    "Sintesis dan terapkan audio soal",
    "問題音声を合成して適用"
  ],
  [
    "#study-edits h4",
    "參考說法音檔",
    "Reference response audio",
    "Audio trả lời mẫu",
    "Audio jawaban acuan",
    "参考回答音声"
  ],
  [
    "#study-edits button",
    "合成參考說法音檔",
    "Synthesize reference response audio",
    "Tạo audio trả lời mẫu",
    "Sintesis audio jawaban acuan",
    "参考回答音声を合成"
  ],
  [
    "#study-edits summary",
    "進階：上傳、逐段試聽或移除音檔",
    "Advanced: upload, preview clips or remove audio",
    "Nâng cao: tải lên, nghe thử, xóa audio",
    "Lanjutan: unggah, pratinjau, hapus audio",
    "詳細：アップロード・個別試聴・削除"
  ],
  [
    "#study-edits label",
    "上傳教師音檔",
    "Upload teacher audio",
    "Tải audio giáo viên",
    "Unggah audio guru",
    "教師音声をアップロード"
  ],
  [
    "#study-edits summary",
    "逐段試聽與組合",
    "Preview and combine clips",
    "Nghe thử và ghép đoạn",
    "Pratinjau dan gabungkan klip",
    "個別試聴・連結"
  ],
  [
    "#study-edits button",
    "套用已試聽的所有片段",
    "Apply all previewed clips",
    "Áp dụng tất cả đoạn đã nghe thử",
    "Terapkan semua klip yang dipratinjau",
    "試聴済み音声を全て適用"
  ],
  [
    "#study-edits button",
    "移除本題音檔",
    "Remove question audio",
    "Xóa audio câu hỏi",
    "Hapus audio soal",
    "問題音声を削除"
  ],
  [
    "#study-edits button",
    "移除參考說法音檔",
    "Remove reference audio",
    "Xóa audio mẫu",
    "Hapus audio acuan",
    "参考音声を削除"
  ],
  [
    "#study-edits summary",
    "本活動情境圖（選用）",
    "Activity scene image (optional)",
    "Hình tình huống hoạt động (tùy chọn)",
    "Gambar situasi aktivitas (opsional)",
    "活動場面画像（任意）"
  ],
  [
    "#study-edits summary",
    "帶入本課簡報既有圖片",
    "Reuse image from lesson slides",
    "Dùng lại hình từ slide",
    "Gunakan ulang gambar slide",
    "授業スライドの既存画像を使用"
  ],
  [
    "#study-edits legend",
    "自學情境圖",
    "Self-study scene image",
    "Hình tình huống tự học",
    "Gambar situasi belajar mandiri",
    "自習場面画像"
  ],
  [
    "#study-edits label",
    "替代文字（描述圖面，不透露答案）",
    "Alt text (describe, do not reveal answers)",
    "Văn bản thay thế (mô tả, không lộ đáp án)",
    "Teks alternatif (deskripsi tanpa jawaban)",
    "代替テキスト（描写のみ、答えは含めない）"
  ],
  [
    "#study-edits label",
    "出圖描述（教師可先調整）",
    "Image prompt (editable by teacher)",
    "Mô tả tạo ảnh (giáo viên có thể sửa)",
    "Deskripsi gambar (guru dapat mengedit)",
    "画像生成の指示（教師が編集可）"
  ],
  [
    "#study-edits button",
    "生成情境圖",
    "Generate scene image",
    "Tạo hình tình huống",
    "Buat gambar situasi",
    "場面画像を生成"
  ],
  [
    "#study-edits summary",
    "語言輔助：拼音與翻譯",
    "Language aids: pinyin and translation",
    "Hỗ trợ ngôn ngữ: pinyin và dịch",
    "Bantuan bahasa: pinyin dan terjemahan",
    "言語補助：ピンイン・翻訳"
  ],
  [
    "#study-edits legend",
    "情境或對話",
    "Situation or dialogue",
    "Tình huống hoặc hội thoại",
    "Situasi atau dialog",
    "場面・会話"
  ],
  [
    "#study-edits button",
    "新增關鍵詞",
    "Add keyword",
    "Thêm từ khóa",
    "Tambah kata kunci",
    "キーワード追加"
  ],
  [
    "#study-edits button",
    "帶入已核對的詞句",
    "Import reviewed words and sentences",
    "Nhập từ và câu đã kiểm tra",
    "Impor kata dan kalimat terverifikasi",
    "確認済み語句を取り込む"
  ],
  [
    "#independent-release-study",
    "核准／發放自學",
    "Approve / release self-study",
    "Duyệt / giao bài tự học",
    "Setujui / rilis belajar mandiri",
    "自習を承認・公開"
  ],
  [
    "#release-title",
    "發放本課自學",
    "Release this self-study",
    "Giao tự học bài này",
    "Rilis belajar mandiri unit ini",
    "この単元の自習を公開"
  ],
  [
    "#release-title",
    "發放本課評量",
    "Release this assessment",
    "Giao bài đánh giá này",
    "Rilis penilaian unit ini",
    "この単元の評価を公開"
  ],
  [
    "#seat-issue-btn",
    "建立個人連結",
    "Create personal link",
    "Tạo liên kết cá nhân",
    "Buat tautan pribadi",
    "個人リンクを作成"
  ],
  [
    "#seat-reissue-btn",
    "補發個人連結",
    "Reissue personal link",
    "Cấp lại liên kết cá nhân",
    "Terbitkan ulang tautan pribadi",
    "個人リンクを再発行"
  ],
  [
    "#panel-distribution .release-status-badge",
    "目前有未儲存稿",
    "Unsaved draft",
    "Bản nháp chưa lưu",
    "Draf belum disimpan",
    "未保存の下書き"
  ],
  [
    "#publish-note",
    "班級服務尚未就緒，不會建立未分班活動。",
    "Class service not ready; no unassigned activity will be created.",
    "Dịch vụ lớp chưa sẵn sàng; không tạo hoạt động ngoài lớp.",
    "Layanan kelas belum siap; aktivitas tanpa kelas tidak dibuat.",
    "クラスサービス未準備。クラス未指定活動は作成しません。"
  ],
  [
    ".student-study #h",
    "自學預覽",
    "Self-study preview",
    "Xem trước tự học",
    "Pratinjau belajar mandiri",
    "自習プレビュー"
  ],
  [
    ".student-study #h",
    "自學進度",
    "Self-study progress",
    "Tiến độ tự học",
    "Progres belajar mandiri",
    "自習進捗"
  ],
  [
    ".student-study #h",
    "自學完成",
    "Self-study complete",
    "Hoàn thành tự học",
    "Belajar mandiri selesai",
    "自習完了"
  ],
  [
    ".student-study #h",
    "完成部分練習",
    "Practice partly complete",
    "Hoàn thành một phần luyện tập",
    "Latihan selesai sebagian",
    "練習を一部完了"
  ],
  [
    ".student-study #h",
    "尚未送出作答",
    "No response submitted",
    "Chưa gửi câu trả lời",
    "Belum mengirim jawaban",
    "未提出"
  ],
  [
    ".exam #h",
    "已交卷",
    "Submitted",
    "Đã nộp bài",
    "Sudah dikumpulkan",
    "提出済み"
  ],
  [
    "#student-item-feedback>h2",
    "這次練習與回饋",
    "Practice and feedback",
    "Luyện tập và phản hồi",
    "Latihan dan umpan balik",
    "今回の練習とフィードバック"
  ],
  [
    "#student-item-feedback>h2",
    "本次錄音與教師逐題回饋",
    "Recordings and teacher feedback",
    "Bản ghi và phản hồi giáo viên",
    "Rekaman dan umpan balik guru",
    "録音と教師の問題別講評"
  ],
  [
    "#student-item-feedback .study-attempt-review button",
    "回放本次錄音",
    "Replay this recording",
    "Nghe lại bản ghi này",
    "Putar rekaman ini kembali",
    "今回の録音を再生"
  ],
  [
    "#pending-title",
    "還有作答只存在這次練習",
    "Some answers are only in this session",
    "Một số câu chỉ lưu trong lần luyện này",
    "Sebagian jawaban hanya ada di sesi ini",
    "今回の練習内にのみ保存された回答があります"
  ],
  [
    "dialog[aria-labelledby=\"pending-title\"] button[value=\"cancel\"]",
    "繼續練習",
    "Continue practice",
    "Tiếp tục luyện tập",
    "Lanjutkan latihan",
    "練習を続ける"
  ],
  [
    "dialog[aria-labelledby=\"pending-title\"] button[value=\"review\"]",
    "回去核對作答",
    "Return to review answers",
    "Quay lại kiểm tra đáp án",
    "Kembali periksa jawaban",
    "回答確認に戻る"
  ],
  [
    "dialog[aria-labelledby=\"pending-title\"] button[value=\"discard\"]",
    "不送出，查看本次練習",
    "Review practice without sending",
    "Xem luyện tập mà không gửi",
    "Tinjau latihan tanpa mengirim",
    "提出せず練習を確認"
  ],
  [
    "#study-written-status",
    "私人草稿，尚未送出給老師。",
    "Private draft; not sent to teacher.",
    "Bản nháp riêng, chưa gửi giáo viên.",
    "Draf pribadi, belum dikirim ke guru.",
    "非公開下書き。教師へ未送信です。"
  ],
  [
    "#study-written-status",
    "尚未送出給老師。",
    "Not sent to teacher.",
    "Chưa gửi giáo viên.",
    "Belum dikirim ke guru.",
    "教師へ未送信です。"
  ],
  [
    "#study-written-status",
    "教師預覽不會送出任何作答。",
    "Teacher preview does not submit answers.",
    "Xem trước của giáo viên không gửi đáp án.",
    "Pratinjau guru tidak mengirim jawaban.",
    "教師プレビューでは回答を提出しません。"
  ],
  [
    "#study-written-status",
    "尚未送出給老師。文字仍在本頁，可重試或暫存。",
    "Not sent. Text remains here; retry or save draft.",
    "Chưa gửi. Văn bản còn ở đây; thử lại hoặc lưu nháp.",
    "Belum dikirim. Teks tetap di sini; coba lagi atau simpan draf.",
    "未送信です。文章は保持されています。再試行か下書き保存してください。"
  ],
  [
    "#study-written-status",
    "尚未確認是否送出。文字仍在本頁，可更新後重試。",
    "Submission not confirmed. Text remains here; refresh status and retry.",
    "Chưa xác nhận gửi. Văn bản còn ở đây; cập nhật rồi thử lại.",
    "Pengiriman belum dikonfirmasi. Teks tetap di sini; perbarui lalu coba lagi.",
    "送信結果が未確認です。文章は保持されています。状態を更新し再試行してください。"
  ],
  [
    "#note,.work-feedback",
    "請先停止錄音，再切換作答方式。",
    "Stop recording before switching answer mode.",
    "Dừng ghi âm trước khi đổi cách trả lời.",
    "Hentikan rekaman sebelum mengganti mode jawaban.",
    "回答方式を変更する前に録音を停止してください。"
  ],
  [
    "#note,.work-feedback",
    "請先結束錄音，再換題。",
    "Finish recording before changing question.",
    "Kết thúc ghi âm trước khi đổi câu.",
    "Selesaikan rekaman sebelum mengganti soal.",
    "問題を変える前に録音を終えてください。"
  ],
  [
    "#note,.work-feedback",
    "正在切換練習…",
    "Switching practice…",
    "Đang chuyển luyện tập…",
    "Mengganti latihan…",
    "練習を切り替え中…"
  ],
  [
    "#note,.work-feedback",
    "正在送出這題的文字…",
    "Submitting written response…",
    "Đang gửi câu trả lời viết…",
    "Mengirim jawaban tertulis…",
    "記述回答を送信中…"
  ],
  [
    "#note,.work-feedback",
    "已載入這次的錄音。",
    "Recording loaded.",
    "Đã tải bản ghi.",
    "Rekaman dimuat.",
    "録音を読み込みました。"
  ],
  [
    "#note,.work-feedback",
    "讀取這段錄音…",
    "Loading recording…",
    "Đang tải bản ghi…",
    "Memuat rekaman…",
    "録音を読み込み中…"
  ],
  [
    "#note,.work-feedback",
    "這句音檔暫時無法播放。",
    "This sentence audio is temporarily unavailable.",
    "Audio câu này tạm thời không phát được.",
    "Audio kalimat ini sementara tidak tersedia.",
    "この文の音声は一時的に再生できません。"
  ],
  [
    "#note,.work-feedback",
    "連線中斷，結果尚未確認。若剛才是儲存或發放，請先檢查是否已生效。",
    "Connection lost; result unconfirmed. For save or release, verify whether it succeeded first.",
    "Mất kết nối, chưa xác nhận kết quả. Nếu lưu hoặc giao bài, hãy kiểm tra đã có hiệu lực chưa.",
    "Koneksi terputus; hasil belum dikonfirmasi. Periksa keberhasilan penyimpanan atau rilis dahulu.",
    "接続が切断され結果が未確認です。保存・公開の場合は先に反映済みか確認してください。"
  ],
  [
    ".student-study .card>p",
    "已保留文字草稿、練習選項與目前題目。已送出的文字和錄音仍在原紀錄。",
    "Written draft, selected options and current question are retained. Submitted text and audio remain in the original record.",
    "Giữ bản nháp, lựa chọn và câu hiện tại. Văn bản và ghi âm đã gửi vẫn ở hồ sơ cũ.",
    "Draf, pilihan, dan soal saat ini dipertahankan. Teks dan audio terkirim tetap pada catatan asli.",
    "文章下書き・選択肢・現在の問題を保持しています。提出済み文章・録音は元の記録にあります。"
  ],
  [
    "#student-item-feedback .study-attempt-review p",
    "尚無教師文字回饋。",
    "No written feedback yet.",
    "Chưa có phản hồi viết.",
    "Belum ada umpan balik tertulis.",
    "記述フィードバックはまだありません。"
  ],
  [
    "#exam-edits label",
    "參照 Band",
    "Reference Band",
    "Band tham chiếu",
    "Band acuan",
    "参照Band"
  ],
  [
    "#exam-edits label",
    "卷型",
    "Paper type",
    "Loại đề",
    "Jenis lembar",
    "試験形式"
  ],
  [
    "#exam-edits button",
    "新增評量題",
    "Add assessment question",
    "Thêm câu đánh giá",
    "Tambah soal penilaian",
    "評価問題を追加"
  ],
  [
    "#exam-edits button",
    "儲存評量草稿",
    "Save assessment draft",
    "Lưu bản nháp đánh giá",
    "Simpan draf penilaian",
    "評価下書きを保存"
  ],
  [
    "#exam-edits button",
    "讀回評量草稿",
    "Open assessment draft",
    "Mở bản nháp đánh giá",
    "Buka draf penilaian",
    "評価下書きを開く"
  ],
  [
    "[data-exam-next=\"prev\"]",
    "上一題",
    "Previous question",
    "Câu trước",
    "Soal sebelumnya",
    "前の問題"
  ],
  [
    "[data-exam-next=\"next\"]",
    "下一題",
    "Next question",
    "Câu tiếp theo",
    "Soal berikutnya",
    "次の問題"
  ],
  [
    "#exam-edits button",
    "將本題往前移",
    "Move question earlier",
    "Chuyển câu lên",
    "Pindahkan soal ke atas",
    "問題を前へ移動"
  ],
  [
    "#exam-edits button",
    "將本題往後移",
    "Move question later",
    "Chuyển câu xuống",
    "Pindahkan soal ke bawah",
    "問題を後へ移動"
  ],
  [
    "#exam-edits button",
    "從草稿刪除本題",
    "Remove question from draft",
    "Xóa câu khỏi bản nháp",
    "Hapus soal dari draf",
    "下書きから問題を削除"
  ],
  [
    ".exam-next-edit-btn",
    "編輯題幹",
    "Edit question stem",
    "Sửa câu dẫn",
    "Edit pokok soal",
    "問題文を編集"
  ],
  [
    ".exam-next-edit-btn",
    "編輯題材或情境",
    "Edit material or situation",
    "Sửa tài liệu hoặc tình huống",
    "Edit materi atau situasi",
    "題材・場面を編集"
  ],
  [
    ".exam-next-edit-btn",
    "新增選項",
    "Add option",
    "Thêm lựa chọn",
    "Tambah pilihan",
    "選択肢を追加"
  ],
  [
    ".exam-next-student legend",
    "請選一個答案",
    "Choose one answer",
    "Chọn một đáp án",
    "Pilih satu jawaban",
    "答えを一つ選ぶ"
  ],
  [
    ".exam-next-staff>summary",
    "教師設定：答案、解析、題型與音檔",
    "Teacher settings: answer, explanation, type and audio",
    "Cài đặt giáo viên: đáp án, giải thích, dạng câu, audio",
    "Pengaturan guru: jawaban, penjelasan, tipe dan audio",
    "教師設定：答え・解説・形式・音声"
  ],
  [
    ".exam-next-staff label",
    "解析或口語參考說法",
    "Explanation or speaking reference",
    "Giải thích hoặc câu nói mẫu",
    "Penjelasan atau acuan lisan",
    "解説または発話参考回答"
  ],
  [
    ".exam-next-staff label",
    "正確選項（從 1 起算）",
    "Correct option (starting at 1)",
    "Đáp án đúng (bắt đầu từ 1)",
    "Pilihan benar (mulai dari 1)",
    "正答番号（1から）"
  ],
  [
    ".exam-next-staff label",
    "參照題型",
    "Reference item type",
    "Dạng câu tham chiếu",
    "Tipe soal acuan",
    "参照出題形式"
  ],
  [
    ".exam-next-staff label",
    "對應教學目標",
    "Linked learning goal",
    "Mục tiêu học tương ứng",
    "Tujuan belajar terkait",
    "対応学習目標"
  ],
  [
    ".exam-next-staff button",
    "已試聽，確認音檔符合本題",
    "Audio checked and matches question",
    "Đã nghe, xác nhận audio đúng câu",
    "Audio diperiksa dan sesuai soal",
    "試聴し問題に合うことを確認"
  ],
  [
    ".exam-next-staff button",
    "查看並核對正確選項",
    "Review correct option",
    "Xem và kiểm tra đáp án đúng",
    "Tinjau pilihan benar",
    "正答を確認"
  ],
  [
    ".exam-next-staff button",
    "確認本題正確選項",
    "Confirm correct option",
    "Xác nhận đáp án đúng",
    "Konfirmasi pilihan benar",
    "正答を確定"
  ],
  [
    ".exam-next-staff button",
    "確認講稿、正確選項與解析一致",
    "Confirm transcript, answer and explanation match",
    "Xác nhận lời thoại, đáp án và giải thích nhất quán",
    "Konfirmasi transkrip, jawaban, dan penjelasan cocok",
    "原稿・正答・解説の一致を確認"
  ],
  [
    "#exam-edits summary",
    "題目或選項圖片",
    "Question or option images",
    "Hình câu hỏi hoặc lựa chọn",
    "Gambar soal atau pilihan",
    "問題・選択肢画像"
  ],
  [
    "#exam-edits legend",
    "題目圖片",
    "Question image",
    "Hình câu hỏi",
    "Gambar soal",
    "問題画像"
  ],
  [
    "#exam-edits label",
    "替代文字（描述圖面，不透露答案）",
    "Alt text (describe, do not reveal answers)",
    "Văn bản thay thế (không lộ đáp án)",
    "Teks alternatif (tanpa jawaban)",
    "代替テキスト（答えは含めない）"
  ],
  [
    "#exam-edits label",
    "出圖描述（教師可先調整）",
    "Image prompt (editable by teacher)",
    "Mô tả tạo ảnh (sửa được)",
    "Deskripsi gambar (dapat diedit guru)",
    "画像生成指示（編集可）"
  ],
  [
    "#exam-edits button",
    "生成情境圖",
    "Generate scene image",
    "Tạo hình tình huống",
    "Buat gambar situasi",
    "場面画像を生成"
  ],
  [
    "#independent-release-exam",
    "準備發放單元評量",
    "Prepare unit assessment release",
    "Chuẩn bị giao đánh giá theo bài",
    "Siapkan rilis penilaian unit",
    "単元評価公開を準備"
  ],
  [
    "#exam-edits button",
    "生成本題型",
    "Generate this item type",
    "Tạo dạng câu này",
    "Buat tipe soal ini",
    "この形式を出題"
  ],
  [
    "#exam-edits button",
    "補做未完成",
    "Complete missing questions",
    "Bổ sung câu chưa xong",
    "Lengkapi soal belum selesai",
    "不足問題を補充"
  ],
  [
    "#exam-edits button",
    "檢視本批",
    "Review this batch",
    "Xem lô này",
    "Tinjau kelompok ini",
    "今回のグループを確認"
  ],
  [
    "[data-exam-inspect]",
    "整卷檢視",
    "Review full paper",
    "Xem toàn bộ đề",
    "Tinjau seluruh lembar",
    "全試験を確認"
  ],
  [
    "#exam-edits button",
    "整卷試答（學生視角）",
    "Trial full paper (learner view)",
    "Làm thử toàn đề (góc học viên)",
    "Uji seluruh lembar (tampilan siswa)",
    "全試験を試答（学習者画面）"
  ],
  [
    "#exam-edits button",
    "查看既有單元 50 題草稿",
    "View existing 50-question draft",
    "Xem bản nháp 50 câu có sẵn",
    "Lihat draf 50 soal yang ada",
    "既存50問下書きを見る"
  ],
  [
    "#exam-edits p",
    "尚無評量題。可在本單元生成或讀回已儲存的評量。",
    "No questions yet. Generate or open saved assessment.",
    "Chưa có câu hỏi. Tạo hoặc mở bài đã lưu.",
    "Belum ada soal. Buat atau buka penilaian tersimpan.",
    "問題がありません。生成するか保存済み評価を開いてください。"
  ],
  [
    ".exam-next-student p.small",
    "口語短答。正式作答時可錄音與回放；預覽不使用麥克風。",
    "Short speaking response. Recording and playback in real assessment; preview does not use microphone.",
    "Trả lời nói ngắn. Bài thật cho ghi và nghe lại; xem trước không dùng mic.",
    "Jawaban lisan singkat. Ujian nyata dapat merekam dan memutar; pratinjau tanpa mikrofon.",
    "短い発話回答。本番は録音・再生できます。プレビューではマイクを使用しません。"
  ],
  [
    ".exam-next-student button",
    "開始錄音",
    "Start recording",
    "Bắt đầu ghi âm",
    "Mulai rekaman",
    "録音開始"
  ],
  [
    ".exam-theatre>button",
    "結束試答",
    "End trial",
    "Kết thúc làm thử",
    "Akhiri uji coba",
    "試答終了"
  ],
  [
    ".exam-theatre>button",
    "關閉整卷檢視",
    "Close paper review",
    "Đóng xem toàn đề",
    "Tutup tinjau lembar",
    "試験確認を閉じる"
  ],
  [
    ".exam-theatre>strong",
    "TOCFL 類型整卷試答 · 僅供教師核對（不發放、不登記成績）",
    "TOCFL-style trial · teacher review only (not released or scored)",
    "Làm thử dạng TOCFL · giáo viên kiểm tra (không giao, không tính điểm)",
    "Uji gaya TOCFL · tinjau guru saja (tanpa rilis/nilai)",
    "TOCFL形式の試答・教師確認専用（公開・成績登録なし）"
  ],
  [
    ".exam-theatre article h3",
    "整卷試做",
    "Full-paper trial",
    "Làm thử toàn đề",
    "Uji seluruh lembar",
    "全試験試答"
  ],
  [
    "#q20-start",
    "開始作答",
    "Start answering",
    "Bắt đầu làm bài",
    "Mulai menjawab",
    "回答開始"
  ],
  [
    ".exam-theatre article h2",
    "這題尚不能試答",
    "This question is not ready",
    "Câu này chưa sẵn sàng",
    "Soal ini belum siap",
    "この問題は試答できません"
  ],
  [
    ".exam-theatre article h3",
    "閱讀",
    "Reading",
    "Đọc",
    "Membaca",
    "読解"
  ],
  [
    ".exam-theatre article h3",
    "聽力",
    "Listening",
    "Nghe",
    "Menyimak",
    "聴解"
  ],
  [
    ".exam-theatre article h3",
    "口語",
    "Speaking",
    "Nói",
    "Berbicara",
    "発話"
  ],
  [
    ".exam-theatre p",
    "採計首次，試做不評分。這是課堂評量，不是正式華語文能力測驗。",
    "First attempt counted; trial unscored. Classroom assessment, not an official TOCFL test.",
    "Tính lần đầu; làm thử không tính điểm. Đây là đánh giá lớp, không phải TOCFL chính thức.",
    "Hitung percobaan pertama; uji coba tanpa nilai. Penilaian kelas, bukan TOCFL resmi.",
    "初回を採計し、試答は採点しません。授業内評価でありTOCFL公式試験ではありません。"
  ],
  [
    ".exam-theatre p",
    "沿用各題型播放次數；作答時間為本次試答提醒，不是官方規定。",
    "Playback limits follow item type; timing is a trial reminder, not official rules.",
    "Số lần phát theo dạng câu; thời gian chỉ là nhắc làm thử, không phải quy định chính thức.",
    "Batas pemutaran sesuai tipe; waktu hanya pengingat uji coba, bukan aturan resmi.",
    "再生回数は問題形式に従います。時間は試答の目安で公式規定ではありません。"
  ],
  [
    "#exam-edits button",
    "核准並發放單元評量",
    "Approve and release unit assessment",
    "Duyệt và giao đề 20 câu",
    "Setujui dan rilis lembar 20 soal",
    "20問試験を承認・公開"
  ],
  [
    "[data-review-paper] button",
    "核准並發放 50 題總複習",
    "Approve and release 50-question review",
    "Duyệt và giao đề ôn tập 50 câu",
    "Setujui dan rilis ulasan 50 soal",
    "50問総復習を承認・公開"
  ],
  [
    "[data-review-paper] label",
    "發放班級",
    "Release class",
    "Lớp nhận bài",
    "Kelas penerima",
    "公開先クラス"
  ],
  [
    "[data-review-paper] option[value=\"\"]",
    "請選班級",
    "Select class",
    "Chọn lớp",
    "Pilih kelas",
    "クラスを選択"
  ],
  [
    "[data-review-paper] h2",
    "跨教材總複習 · 50 題",
    "Multi-material review · 50 questions",
    "Ôn tập nhiều tài liệu · 50 câu",
    "Ulasan lintas materi · 50 soal",
    "教材横断復習・50問"
  ],
  [
    "[data-review-paper] p",
    "勾選教材及核准題庫版本。只選用既有試題，不重出、不改題、不拆題組。請先另存及教師預覽，再選擇班級核准發放。",
    "Select materials and approved banks. Existing questions only: no regeneration, edits or splitting groups. Save separately and preview before selecting the class for approval and release.",
    "Chọn tài liệu và ngân hàng đã duyệt. Chỉ dùng câu có sẵn; không tạo lại, sửa hay tách nhóm. Lưu riêng, xem trước rồi chọn lớp để duyệt và giao.",
    "Pilih materi dan bank disetujui. Hanya soal yang ada; tidak membuat ulang, mengedit atau memecah kelompok. Simpan terpisah dan pratinjau sebelum memilih kelas.",
    "教材と承認済み問題バンクを選びます。既存問題のみ使用し、再生成・編集・分割はしません。別保存・教師確認後にクラスを選び承認公開します。"
  ],
  [
    "[data-review-paper] p[role=\"status\"]",
    "已核准；此班需先建立座號，尚未發放。",
    "Approved; create seat accounts for this class before release.",
    "Đã duyệt; tạo tài khoản số chỗ trước khi giao.",
    "Disetujui; buat akun nomor siswa sebelum rilis.",
    "承認済みです。公開前にこのクラスの座席アカウントを作成してください。"
  ],
  [
    "[data-review-paper] p[role=\"status\"]",
    "已發給指定班級，學生可從固定帳密的我的課程開啟。",
    "Released to selected class. Students can open it from My Courses with their fixed accounts.",
    "Đã giao lớp đã chọn. Học viên mở từ Khóa học của tôi bằng tài khoản cố định.",
    "Dirilis ke kelas terpilih. Siswa dapat membuka dari Kursus Saya dengan akun tetap.",
    "選択クラスに公開しました。学習者は固定アカウントでマイコースから開けます。"
  ],
  [
    "#exam-edits p",
    "20 題課堂合卷。編輯、試答後，所有必需圖音及正解均核對才能發放，學生作答不可返回。",
    "20-question classroom paper. Release only after editing, trial and review of required media and answers. Students cannot return to confirmed questions.",
    "Đề 20 câu trên lớp. Chỉ giao sau sửa, làm thử và kiểm tra media, đáp án. Học viên không quay lại câu đã xác nhận.",
    "Lembar kelas 20 soal. Rilis setelah edit, uji coba, verifikasi media dan jawaban. Siswa tidak dapat kembali ke soal terkonfirmasi.",
    "授業内20問試験。編集・試答・必要メディアと正答の確認後のみ公開できます。学習者は確定済み問題へ戻れません。"
  ],
  [
    ".exam #h",
    "閱讀 · 共用篇章題組",
    "Reading · shared passage group",
    "Đọc · nhóm câu cùng văn bản",
    "Membaca · kelompok dengan bacaan bersama",
    "読解・共通本文問題グループ"
  ],
  [
    ".exam-group-instructions",
    "每一題選一個答案",
    "Choose one answer for each question",
    "Chọn một đáp án cho mỗi câu",
    "Pilih satu jawaban setiap soal",
    "各問題で答えを一つ選ぶ"
  ],
  [
    ".exam-group-instructions",
    "每一題選一個答案，每個選項只限使用一次",
    "Choose one answer per question; use each option only once",
    "Mỗi câu chọn một đáp án; mỗi lựa chọn dùng một lần",
    "Pilih satu jawaban per soal; setiap pilihan hanya sekali",
    "各問題で答えを一つ選び、各選択肢は一度のみ使用"
  ],
  [
    ".exam-group-choices .exam-group-option-heading",
    "選項",
    "Options",
    "Lựa chọn",
    "Pilihan",
    "選択肢"
  ],
  [
    "#learner-matrix-next",
    "確認整組，繼續",
    "Confirm group and continue",
    "Xác nhận nhóm và tiếp tục",
    "Konfirmasi kelompok dan lanjut",
    "問題グループを確定して次へ"
  ],
  [
    ".exam #h",
    "題目讀取未完成",
    "Question loading incomplete",
    "Chưa tải xong câu hỏi",
    "Pemuatan soal belum selesai",
    "問題の読込未完了"
  ],
  [
    ".exam .card>p[role=\"status\"]",
    "本題組未能讀取，不會改動任何答案。",
    "Group could not load; existing answers are unchanged.",
    "Không tải được nhóm; đáp án đã có không đổi.",
    "Kelompok tidak dapat dimuat; jawaban tetap.",
    "問題グループを読み込めません。回答は変更していません。"
  ],
  [
    "#learner-matrix-retry",
    "重讀目前題目",
    "Reload current question",
    "Tải lại câu hiện tại",
    "Muat ulang soal saat ini",
    "現在の問題を再読込"
  ],
  [
    "#play-count",
    "播放完畢，請作答。",
    "Playback finished. Answer now.",
    "Đã phát xong. Hãy trả lời.",
    "Pemutaran selesai. Silakan jawab.",
    "再生完了。回答してください。"
  ],
  [
    "#play-count",
    "尚未成功播放。再按播放可接續已保留的本遍。",
    "Playback did not succeed. Play again to resume the reserved playback.",
    "Phát chưa thành công. Bấm phát lại để tiếp tục lượt đã giữ.",
    "Pemutaran belum berhasil. Putar lagi untuk melanjutkan jatah tersimpan.",
    "再生できませんでした。再生ボタンで確保済みの回を再開できます。"
  ],
  [
    "#play-count",
    "未能確認播放，請重讀目前題目。",
    "Playback not confirmed; reload current question.",
    "Chưa xác nhận phát; tải lại câu hiện tại.",
    "Pemutaran belum terkonfirmasi; muat ulang soal.",
    "再生を確認できません。現在の問題を再読込してください。"
  ],
  [
    "#play-count",
    "音檔讀取失敗；請重讀圖音。",
    "Audio could not load; reload media.",
    "Không tải được audio; tải lại dữ liệu.",
    "Audio gagal dimuat; muat ulang media.",
    "音声を読み込めません。メディアを再読込してください。"
  ],
  [
    "#play-count",
    "本題已達播放次數，可繼續作答。",
    "Playback limit reached; continue answering.",
    "Đã hết lượt nghe; tiếp tục trả lời.",
    "Batas pemutaran tercapai; lanjut menjawab.",
    "再生上限に達しました。回答を続けてください。"
  ],
  [
    "#note,.work-feedback",
    "確認整組作答…",
    "Confirming group answers…",
    "Đang xác nhận đáp án nhóm…",
    "Mengonfirmasi jawaban kelompok…",
    "問題グループ回答を確定中…"
  ],
  [
    "#note,.work-feedback",
    "讀取目前題目…",
    "Loading current question…",
    "Đang tải câu hiện tại…",
    "Memuat soal saat ini…",
    "現在の問題を読み込み中…"
  ],
  [
    "#note,.work-feedback",
    "音檔未能播放或次數已用完；若已保留播放次數，請聯絡老師。",
    "Audio failed or playback exhausted. If a play was reserved, contact your teacher.",
    "Không phát được hoặc hết lượt. Nếu đã giữ lượt, hãy liên hệ giáo viên.",
    "Audio gagal atau jatah habis. Jika putaran dicadangkan, hubungi guru.",
    "音声再生不可または上限到達。回数を確保済みの場合は教師へ連絡してください。"
  ],
  [
    "#note,.work-feedback",
    "音檔未能播放，本次不計入播放次數。",
    "Audio failed; this play is not counted.",
    "Không phát được, lượt này không tính.",
    "Audio gagal; putaran ini tidak dihitung.",
    "再生できませんでした。この回は数えません。"
  ]
];

  const key = 'aom-interface-language-v1';
  let locale = 'zh-Hant';
  try { const previous = window.localStorage.getItem(key); if (supported.includes(previous)) locale = previous; } catch (_) {}
  const patternRows = [
  [".exam-answer-receipt p", "^我的答案：(.*)$", "My answer: $1", "Câu trả lời của tôi: $1", "Jawaban saya: $1", "自分の回答：$1"],
  [".exam-answer-receipt p", "^正確答案：(.*)$", "Correct answer: $1", "Đáp án đúng: $1", "Jawaban benar: $1", "正解：$1"],
  [".exam-answer-receipt p", "^解析：(.*)$", "Explanation: $1", "Giải thích: $1", "Penjelasan: $1", "解説：$1"],
  [".exam-answer-receipt strong", "^第 (\\d+) 題 · 閱讀 · 正確$", "Question $1 · Reading · Correct", "Câu $1 · Đọc · Đúng", "Soal $1 · Membaca · Benar", "第$1問・読解・正解"],
  [".exam-answer-receipt strong", "^第 (\\d+) 題 · 閱讀 · 錯誤$", "Question $1 · Reading · Incorrect", "Câu $1 · Đọc · Sai", "Soal $1 · Membaca · Salah", "第$1問・読解・不正解"],
  [".exam-answer-receipt strong", "^第 (\\d+) 題 · 聽力 · 正確$", "Question $1 · Listening · Correct", "Câu $1 · Nghe · Đúng", "Soal $1 · Menyimak · Benar", "第$1問・聴解・正解"],
  [".exam-answer-receipt strong", "^第 (\\d+) 題 · 聽力 · 錯誤$", "Question $1 · Listening · Incorrect", "Câu $1 · Nghe · Sai", "Soal $1 · Menyimak · Salah", "第$1問・聴解・不正解"],
  [".exam-answer-receipt strong", "^第 (\\d+) 題 · 閱讀(.*)$", "Question $1 · Reading$2", "Câu $1 · Đọc$2", "Soal $1 · Membaca$2", "第$1問・読解$2"],
  [".exam-answer-receipt strong", "^第 (\\d+) 題 · 聽力(.*)$", "Question $1 · Listening$2", "Câu $1 · Nghe$2", "Soal $1 · Menyimak$2", "第$1問・聴解$2"],
  ["#exam-result h3,#exam-item-feedback h3,#app.exam h3,.exam h3", "^第 (\\d+) 題 · 口語$", "Question $1 · Speaking", "Câu $1 · Nói", "Soal $1 · Berbicara", "第$1問・口頭"],

  [".huayu-journey .j-kicker", "^詞彙 · (\\d+)／(\\d+) 段$", "Vocabulary · $1/$2", "Từ vựng · $1/$2", "Kosakata · $1/$2", "語彙・$1/$2"],
  [".huayu-journey .j-kicker", "^結構 · (\\d+)／(\\d+) 段$", "Structures · $1/$2", "Cấu trúc · $1/$2", "Struktur · $1/$2", "構文・$1/$2"],
  [".huayu-journey .j-kicker", "^對話 · (\\d+)／(\\d+) 段$", "Dialogue · $1/$2", "Hội thoại · $1/$2", "Dialog · $1/$2", "会話・$1/$2"],
  [".huayu-journey .j-kicker", "^篇章 · (\\d+)／(\\d+) 段$", "Passage · $1/$2", "Bài đọc · $1/$2", "Bacaan · $1/$2", "文章・$1/$2"],
  [".huayu-journey .j-kicker", "^綜合任務 · (\\d+)／(\\d+) 段$", "Integrated task · $1/$2", "Nhiệm vụ tổng hợp · $1/$2", "Tugas terpadu · $1/$2", "統合課題・$1/$2"],
  [".huayu-journey .j-phase", "^學習 · 情境示範$", "Learn · Situation example", "Học · Mẫu tình huống", "Belajar · Contoh situasi", "学習 · 場面の例"],
  [".huayu-journey .j-phase", "^學習 · 學習重點$", "Learn · Learning focus", "Học · Trọng tâm học tập", "Belajar · Fokus belajar", "学習 · 学習の要点"],
  [".huayu-journey .j-phase", "^學習 · 情境與用詞$", "Learn · Situation and vocabulary", "Học · Tình huống và cách dùng từ", "Belajar · Situasi dan penggunaan kata", "学習 · 場面と語の使い方"],
  [".huayu-journey .j-phase", "^學習 · 情境與生詞$", "Learn · Situation and vocabulary", "Học · Tình huống và từ mới", "Belajar · Situasi dan kosakata", "学習 · 場面と新出語"],
  [".huayu-journey .j-phase", "^學習 · 情境預測$", "Learn · Predict the situation", "Học · Dự đoán tình huống", "Belajar · Prediksi situasi", "学習 · 場面予測"],
  [".huayu-journey .j-phase", "^學習 · 形式與功能$", "Learn · Form and function", "Học · Hình thức và chức năng", "Belajar · Bentuk dan fungsi", "学習 · 形式と機能"],
  [".huayu-journey .j-phase", "^學習 · 全文與篇章結構$", "Learn · Full text and structure", "Học · Toàn văn và cấu trúc", "Belajar · Teks lengkap dan struktur", "学習 · 全文と文章構成"],
  [".huayu-journey .j-phase", "^學習 · 完整對話$", "Learn · Full dialogue", "Học · Hội thoại đầy đủ", "Belajar · Dialog lengkap", "学習 · 会話全文"],
  [".huayu-journey .j-phase", "^學習 · 原文$", "Learn · Original text", "Học · Văn bản gốc", "Belajar · Teks asli", "学習 · 原文"],
  [".huayu-journey .j-phase", "^學習 · 理解示範$", "Learn · Comprehension example", "Học · Mẫu luyện hiểu", "Belajar · Contoh pemahaman", "学習 · 理解の例"],
  [".huayu-journey .j-phase", "^學習 · 理解練習$", "Learn · Comprehension practice", "Học · Luyện hiểu", "Belajar · Latihan pemahaman", "学習 · 理解練習"],
  [".huayu-journey .j-phase", "^學習 · 詞句練習 · 自己試試看$", "Learn · Word and sentence practice", "Học · Luyện từ và câu", "Belajar · Latihan kata dan kalimat", "学習 · 語と文の練習"],
  [".huayu-journey .j-phase", "^學習 · 自己試一次$", "Learn · Try it yourself", "Học · Tự thử lần nữa", "Belajar · Coba sendiri", "学習 · 自分で試す"],
  [".huayu-journey .j-phase", "^學習 · 換情境運用$", "Learn · Apply in a new situation", "Học · Vận dụng tình huống mới", "Belajar · Terapkan pada situasi baru", "学習 · 新しい場面で応用"],
  [".huayu-journey .j-phase", "^學習 · 自主作答$", "Learn · Answer independently", "Học · Tự trả lời", "Belajar · Jawab sendiri", "学習 · 自分で回答"],
  [".huayu-journey .j-phase", "^學習 · 即時評估$", "Learn · Quick check", "Học · Kiểm tra nhanh", "Belajar · Pemeriksaan cepat", "学習 · クイック確認"],
  [".huayu-journey .j-phase", "^學習 · 回顧與自評$", "Learn · Review and self-check", "Học · Ôn lại và tự kiểm tra", "Belajar · Tinjau dan periksa sendiri", "学習 · 振り返りと自己確認"],
  [".huayu-journey .j-phase", "^學習 · 聽讀原對話$", "Learn · Original dialogue", "Học · Hội thoại gốc", "Belajar · Dialog asli", "学習 · 原会話"],
  [".huayu-journey .j-phase", "^學習 · 原教材例句$", "Learn · Original examples", "Học · Ví dụ gốc", "Belajar · Contoh asli", "学習 · 教材例文"],
  [".huayu-journey .j-phase", "^學習 · 本組原教材例句$", "Learn · Original examples", "Học · Ví dụ gốc", "Belajar · Contoh asli", "学習 · 教材例文"],
  [".huayu-journey .j-phase", "^學習 · 原文 (\\d+)(.*)$", "Learn · Original text $1$2", "Học · Văn bản gốc $1$2", "Belajar · Teks asli $1$2", "学習 · 原文 $1$2"],
  [".huayu-journey .j-phase", "^學習 · 補充原文 (\\d+)(.*)$", "Learn · Additional source $1$2", "Học · Văn bản bổ sung $1$2", "Belajar · Teks tambahan $1$2", "学習 · 補足原文 $1$2"],
  [".huayu-journey .j-phase", "^學習 · 例句 (\\d+)(.*)$", "Learn · Example $1$2", "Học · Ví dụ $1$2", "Belajar · Contoh $1$2", "学習 · 例文 $1$2"],
  [".huayu-journey .j-phase", "^學習 · 原教材練習 (\\d+)(.*)$", "Learn · Original exercise $1$2", "Học · Bài tập gốc $1$2", "Belajar · Latihan asli $1$2", "学習 · 教材練習 $1$2"],
  [".huayu-journey .j-phase", "^學習 · 同一情境 · 問答 (\\d+)(.*)$", "Learn · Same situation · Q&A $1$2", "Học · Cùng tình huống · Hỏi đáp $1$2", "Belajar · Situasi sama · Tanya jawab $1$2", "学習 · 同じ場面・問答 $1$2"],
  [".huayu-journey .j-phase", "^學習 · 平行情境 · 問答 (\\d+)(.*)$", "Learn · Parallel situation · Q&A $1$2", "Học · Tình huống tương tự · Hỏi đáp $1$2", "Belajar · Situasi serupa · Tanya jawab $1$2", "学習 · 類似場面・問答 $1$2"],
  [".huayu-journey .j-phase", "^學習 · 情境示範句 (\\d+)(.*)$", "Learn · Model sentence $1$2", "Học · Câu mẫu tình huống $1$2", "Belajar · Kalimat contoh $1$2", "学習 · 場面の例文 $1$2"],
  [".huayu-journey .j-phase", "^學習 · 詞義與搭配 (\\d+)(.*)$", "Learn · Word meaning and use $1$2", "Học · Nghĩa từ và kết hợp từ $1$2", "Belajar · Makna dan kolokasi $1$2", "学習 · 語義と共起 $1$2"],
  [".huayu-journey .j-phase", "^學習 · (.+)$", "Learn · $1", "Học · $1", "Belajar · $1", "学習 · $1"],
  [".huayu-journey .j-phase", "^練習 · 情境示範$", "Practice · Situation example", "Luyện tập · Mẫu tình huống", "Latihan · Contoh situasi", "練習 · 場面の例"],
  [".huayu-journey .j-phase", "^練習 · 學習重點$", "Practice · Learning focus", "Luyện tập · Trọng tâm học tập", "Latihan · Fokus belajar", "練習 · 学習の要点"],
  [".huayu-journey .j-phase", "^練習 · 情境與用詞$", "Practice · Situation and vocabulary", "Luyện tập · Tình huống và cách dùng từ", "Latihan · Situasi dan penggunaan kata", "練習 · 場面と語の使い方"],
  [".huayu-journey .j-phase", "^練習 · 情境與生詞$", "Practice · Situation and vocabulary", "Luyện tập · Tình huống và từ mới", "Latihan · Situasi dan kosakata", "練習 · 場面と新出語"],
  [".huayu-journey .j-phase", "^練習 · 情境預測$", "Practice · Predict the situation", "Luyện tập · Dự đoán tình huống", "Latihan · Prediksi situasi", "練習 · 場面予測"],
  [".huayu-journey .j-phase", "^練習 · 形式與功能$", "Practice · Form and function", "Luyện tập · Hình thức và chức năng", "Latihan · Bentuk dan fungsi", "練習 · 形式と機能"],
  [".huayu-journey .j-phase", "^練習 · 全文與篇章結構$", "Practice · Full text and structure", "Luyện tập · Toàn văn và cấu trúc", "Latihan · Teks lengkap dan struktur", "練習 · 全文と文章構成"],
  [".huayu-journey .j-phase", "^練習 · 完整對話$", "Practice · Full dialogue", "Luyện tập · Hội thoại đầy đủ", "Latihan · Dialog lengkap", "練習 · 会話全文"],
  [".huayu-journey .j-phase", "^練習 · 原文$", "Practice · Original text", "Luyện tập · Văn bản gốc", "Latihan · Teks asli", "練習 · 原文"],
  [".huayu-journey .j-phase", "^練習 · 理解示範$", "Practice · Comprehension example", "Luyện tập · Mẫu luyện hiểu", "Latihan · Contoh pemahaman", "練習 · 理解の例"],
  [".huayu-journey .j-phase", "^練習 · 理解練習$", "Practice · Comprehension practice", "Luyện tập · Luyện hiểu", "Latihan · Latihan pemahaman", "練習 · 理解練習"],
  [".huayu-journey .j-phase", "^練習 · 詞句練習 · 自己試試看$", "Practice · Word and sentence practice", "Luyện tập · Luyện từ và câu", "Latihan · Latihan kata dan kalimat", "練習 · 語と文の練習"],
  [".huayu-journey .j-phase", "^練習 · 自己試一次$", "Practice · Try it yourself", "Luyện tập · Tự thử lần nữa", "Latihan · Coba sendiri", "練習 · 自分で試す"],
  [".huayu-journey .j-phase", "^練習 · 換情境運用$", "Practice · Apply in a new situation", "Luyện tập · Vận dụng tình huống mới", "Latihan · Terapkan pada situasi baru", "練習 · 新しい場面で応用"],
  [".huayu-journey .j-phase", "^練習 · 自主作答$", "Practice · Answer independently", "Luyện tập · Tự trả lời", "Latihan · Jawab sendiri", "練習 · 自分で回答"],
  [".huayu-journey .j-phase", "^練習 · 即時評估$", "Practice · Quick check", "Luyện tập · Kiểm tra nhanh", "Latihan · Pemeriksaan cepat", "練習 · クイック確認"],
  [".huayu-journey .j-phase", "^練習 · 回顧與自評$", "Practice · Review and self-check", "Luyện tập · Ôn lại và tự kiểm tra", "Latihan · Tinjau dan periksa sendiri", "練習 · 振り返りと自己確認"],
  [".huayu-journey .j-phase", "^練習 · 聽讀原對話$", "Practice · Original dialogue", "Luyện tập · Hội thoại gốc", "Latihan · Dialog asli", "練習 · 原会話"],
  [".huayu-journey .j-phase", "^練習 · 原教材例句$", "Practice · Original examples", "Luyện tập · Ví dụ gốc", "Latihan · Contoh asli", "練習 · 教材例文"],
  [".huayu-journey .j-phase", "^練習 · 本組原教材例句$", "Practice · Original examples", "Luyện tập · Ví dụ gốc", "Latihan · Contoh asli", "練習 · 教材例文"],
  [".huayu-journey .j-phase", "^練習 · 原文 (\\d+)(.*)$", "Practice · Original text $1$2", "Luyện tập · Văn bản gốc $1$2", "Latihan · Teks asli $1$2", "練習 · 原文 $1$2"],
  [".huayu-journey .j-phase", "^練習 · 補充原文 (\\d+)(.*)$", "Practice · Additional source $1$2", "Luyện tập · Văn bản bổ sung $1$2", "Latihan · Teks tambahan $1$2", "練習 · 補足原文 $1$2"],
  [".huayu-journey .j-phase", "^練習 · 例句 (\\d+)(.*)$", "Practice · Example $1$2", "Luyện tập · Ví dụ $1$2", "Latihan · Contoh $1$2", "練習 · 例文 $1$2"],
  [".huayu-journey .j-phase", "^練習 · 原教材練習 (\\d+)(.*)$", "Practice · Original exercise $1$2", "Luyện tập · Bài tập gốc $1$2", "Latihan · Latihan asli $1$2", "練習 · 教材練習 $1$2"],
  [".huayu-journey .j-phase", "^練習 · 同一情境 · 問答 (\\d+)(.*)$", "Practice · Same situation · Q&A $1$2", "Luyện tập · Cùng tình huống · Hỏi đáp $1$2", "Latihan · Situasi sama · Tanya jawab $1$2", "練習 · 同じ場面・問答 $1$2"],
  [".huayu-journey .j-phase", "^練習 · 平行情境 · 問答 (\\d+)(.*)$", "Practice · Parallel situation · Q&A $1$2", "Luyện tập · Tình huống tương tự · Hỏi đáp $1$2", "Latihan · Situasi serupa · Tanya jawab $1$2", "練習 · 類似場面・問答 $1$2"],
  [".huayu-journey .j-phase", "^練習 · 情境示範句 (\\d+)(.*)$", "Practice · Model sentence $1$2", "Luyện tập · Câu mẫu tình huống $1$2", "Latihan · Kalimat contoh $1$2", "練習 · 場面の例文 $1$2"],
  [".huayu-journey .j-phase", "^練習 · 詞義與搭配 (\\d+)(.*)$", "Practice · Word meaning and use $1$2", "Luyện tập · Nghĩa từ và kết hợp từ $1$2", "Latihan · Makna dan kolokasi $1$2", "練習 · 語義と共起 $1$2"],
  [".huayu-journey .j-phase", "^練習 · (.+)$", "Practice · $1", "Luyện tập · $1", "Latihan · $1", "練習 · $1"],
  [".huayu-journey .j-phase", "^回顧 · 情境示範$", "Review · Situation example", "Ôn lại · Mẫu tình huống", "Tinjau ulang · Contoh situasi", "振り返り · 場面の例"],
  [".huayu-journey .j-phase", "^回顧 · 學習重點$", "Review · Learning focus", "Ôn lại · Trọng tâm học tập", "Tinjau ulang · Fokus belajar", "振り返り · 学習の要点"],
  [".huayu-journey .j-phase", "^回顧 · 情境與用詞$", "Review · Situation and vocabulary", "Ôn lại · Tình huống và cách dùng từ", "Tinjau ulang · Situasi dan penggunaan kata", "振り返り · 場面と語の使い方"],
  [".huayu-journey .j-phase", "^回顧 · 情境與生詞$", "Review · Situation and vocabulary", "Ôn lại · Tình huống và từ mới", "Tinjau ulang · Situasi dan kosakata", "振り返り · 場面と新出語"],
  [".huayu-journey .j-phase", "^回顧 · 情境預測$", "Review · Predict the situation", "Ôn lại · Dự đoán tình huống", "Tinjau ulang · Prediksi situasi", "振り返り · 場面予測"],
  [".huayu-journey .j-phase", "^回顧 · 形式與功能$", "Review · Form and function", "Ôn lại · Hình thức và chức năng", "Tinjau ulang · Bentuk dan fungsi", "振り返り · 形式と機能"],
  [".huayu-journey .j-phase", "^回顧 · 全文與篇章結構$", "Review · Full text and structure", "Ôn lại · Toàn văn và cấu trúc", "Tinjau ulang · Teks lengkap dan struktur", "振り返り · 全文と文章構成"],
  [".huayu-journey .j-phase", "^回顧 · 完整對話$", "Review · Full dialogue", "Ôn lại · Hội thoại đầy đủ", "Tinjau ulang · Dialog lengkap", "振り返り · 会話全文"],
  [".huayu-journey .j-phase", "^回顧 · 原文$", "Review · Original text", "Ôn lại · Văn bản gốc", "Tinjau ulang · Teks asli", "振り返り · 原文"],
  [".huayu-journey .j-phase", "^回顧 · 理解示範$", "Review · Comprehension example", "Ôn lại · Mẫu luyện hiểu", "Tinjau ulang · Contoh pemahaman", "振り返り · 理解の例"],
  [".huayu-journey .j-phase", "^回顧 · 理解練習$", "Review · Comprehension practice", "Ôn lại · Luyện hiểu", "Tinjau ulang · Latihan pemahaman", "振り返り · 理解練習"],
  [".huayu-journey .j-phase", "^回顧 · 詞句練習 · 自己試試看$", "Review · Word and sentence practice", "Ôn lại · Luyện từ và câu", "Tinjau ulang · Latihan kata dan kalimat", "振り返り · 語と文の練習"],
  [".huayu-journey .j-phase", "^回顧 · 自己試一次$", "Review · Try it yourself", "Ôn lại · Tự thử lần nữa", "Tinjau ulang · Coba sendiri", "振り返り · 自分で試す"],
  [".huayu-journey .j-phase", "^回顧 · 換情境運用$", "Review · Apply in a new situation", "Ôn lại · Vận dụng tình huống mới", "Tinjau ulang · Terapkan pada situasi baru", "振り返り · 新しい場面で応用"],
  [".huayu-journey .j-phase", "^回顧 · 自主作答$", "Review · Answer independently", "Ôn lại · Tự trả lời", "Tinjau ulang · Jawab sendiri", "振り返り · 自分で回答"],
  [".huayu-journey .j-phase", "^回顧 · 即時評估$", "Review · Quick check", "Ôn lại · Kiểm tra nhanh", "Tinjau ulang · Pemeriksaan cepat", "振り返り · クイック確認"],
  [".huayu-journey .j-phase", "^回顧 · 回顧與自評$", "Review · Review and self-check", "Ôn lại · Ôn lại và tự kiểm tra", "Tinjau ulang · Tinjau dan periksa sendiri", "振り返り · 振り返りと自己確認"],
  [".huayu-journey .j-phase", "^回顧 · 聽讀原對話$", "Review · Original dialogue", "Ôn lại · Hội thoại gốc", "Tinjau ulang · Dialog asli", "振り返り · 原会話"],
  [".huayu-journey .j-phase", "^回顧 · 原教材例句$", "Review · Original examples", "Ôn lại · Ví dụ gốc", "Tinjau ulang · Contoh asli", "振り返り · 教材例文"],
  [".huayu-journey .j-phase", "^回顧 · 本組原教材例句$", "Review · Original examples", "Ôn lại · Ví dụ gốc", "Tinjau ulang · Contoh asli", "振り返り · 教材例文"],
  [".huayu-journey .j-phase", "^回顧 · 原文 (\\d+)(.*)$", "Review · Original text $1$2", "Ôn lại · Văn bản gốc $1$2", "Tinjau ulang · Teks asli $1$2", "振り返り · 原文 $1$2"],
  [".huayu-journey .j-phase", "^回顧 · 補充原文 (\\d+)(.*)$", "Review · Additional source $1$2", "Ôn lại · Văn bản bổ sung $1$2", "Tinjau ulang · Teks tambahan $1$2", "振り返り · 補足原文 $1$2"],
  [".huayu-journey .j-phase", "^回顧 · 例句 (\\d+)(.*)$", "Review · Example $1$2", "Ôn lại · Ví dụ $1$2", "Tinjau ulang · Contoh $1$2", "振り返り · 例文 $1$2"],
  [".huayu-journey .j-phase", "^回顧 · 原教材練習 (\\d+)(.*)$", "Review · Original exercise $1$2", "Ôn lại · Bài tập gốc $1$2", "Tinjau ulang · Latihan asli $1$2", "振り返り · 教材練習 $1$2"],
  [".huayu-journey .j-phase", "^回顧 · 同一情境 · 問答 (\\d+)(.*)$", "Review · Same situation · Q&A $1$2", "Ôn lại · Cùng tình huống · Hỏi đáp $1$2", "Tinjau ulang · Situasi sama · Tanya jawab $1$2", "振り返り · 同じ場面・問答 $1$2"],
  [".huayu-journey .j-phase", "^回顧 · 平行情境 · 問答 (\\d+)(.*)$", "Review · Parallel situation · Q&A $1$2", "Ôn lại · Tình huống tương tự · Hỏi đáp $1$2", "Tinjau ulang · Situasi serupa · Tanya jawab $1$2", "振り返り · 類似場面・問答 $1$2"],
  [".huayu-journey .j-phase", "^回顧 · 情境示範句 (\\d+)(.*)$", "Review · Model sentence $1$2", "Ôn lại · Câu mẫu tình huống $1$2", "Tinjau ulang · Kalimat contoh $1$2", "振り返り · 場面の例文 $1$2"],
  [".huayu-journey .j-phase", "^回顧 · 詞義與搭配 (\\d+)(.*)$", "Review · Word meaning and use $1$2", "Ôn lại · Nghĩa từ và kết hợp từ $1$2", "Tinjau ulang · Makna dan kolokasi $1$2", "振り返り · 語義と共起 $1$2"],
  [".huayu-journey .j-phase", "^回顧 · (.+)$", "Review · $1", "Ôn lại · $1", "Tinjau ulang · $1", "振り返り · $1"],
  [".huayu-journey h3,.huayu-journey h4,.huayu-journey summary", "^看同一個情境，再回答 (\\d+)(.*)$", "Same situation: answer $1$2", "Cùng tình huống: trả lời $1$2", "Situasi sama: jawab $1$2", "同じ場面で答える $1$2"],
  [".huayu-journey h3,.huayu-journey h4,.huayu-journey summary", "^換個情境 (\\d+)(.*)$", "New situation $1$2", "Tình huống mới $1$2", "Situasi baru $1$2", "新しい場面 $1$2"],
  [".huayu-journey h3,.huayu-journey h4,.huayu-journey summary", "^完整段落 · (\\d+)(.*)$", "Full paragraph · $1$2", "Đoạn văn đầy đủ · $1$2", "Paragraf lengkap · $1$2", "段落全文・ $1$2"],
  [".huayu-journey h3,.huayu-journey h4,.huayu-journey summary", "^原教材練習 (\\d+)(.*)$", "Original exercise $1$2", "Bài tập gốc $1$2", "Latihan asli $1$2", "教材練習 $1$2"],
  [".huayu-journey h3,.huayu-journey h4,.huayu-journey summary", "^即時評估 (\\d+)(.*)$", "Quick check $1$2", "Kiểm tra nhanh $1$2", "Pemeriksaan cepat $1$2", "クイック確認 $1$2"],
  [".huayu-journey h3,.huayu-journey h4,.huayu-journey summary", "^原教材例句 (\\d+)(.*)$", "Original example $1$2", "Ví dụ gốc $1$2", "Contoh asli $1$2", "教材例文 $1$2"],
  [".huayu-journey .j-card small", "^已瀏覽 (\\d+)／(\\d+) 小單元$", "Viewed $1/$2 units", "Đã xem $1/$2 mục", "Dilihat $1/$2 bagian", "閲覧済み $1/$2 ユニット"],
  [".huayu-journey .j-cycle-question", "^閱讀時找答案：(.+)$", "Find the answer while reading: $1", "Tìm câu trả lời khi đọc: $1", "Temukan jawaban saat membaca: $1", "読みながら答えを探す：$1"],
  [".exam p,.exam-theatre p,.exam-result p", "^錄音最長 (\\d+) 秒，可提前停止；請勿說出姓名或其他個資。$", "Recording limit: $1 seconds. You may stop early. Do not say your name or other personal data.", "Ghi âm tối đa $1 giây, có thể dừng sớm. Không nói tên hay thông tin cá nhân khác.", "Rekaman maksimal $1 detik. Boleh berhenti lebih awal. Jangan menyebut nama atau data pribadi.", "録音は最大$1秒です。早めに停止できます。氏名や個人情報は話さないでください。"],
  ["#exam-record-state,.exam p,.exam-theatre p,.exam-result p", "^錄音中，剩餘 (\\d+) 秒。$", "Recording: $1 seconds left.", "Đang ghi âm, còn $1 giây.", "Merekam, tersisa $1 detik.", "録音中、残り$1秒。"],

  ["[data-deck-next]", "^顯示第 (\\d+) 題$", "Show question $1", "Hiển thị câu $1", "Tampilkan soal $1", "第$1問を表示"],
  [".deck-q-number", "^第 (\\d+) 題$", "Question $1", "Câu $1", "Soal $1", "第$1問"],
  [".study-reader .small", "^字卡 (\\d+)／(\\d+)$", "Flashcard $1/$2", "Thẻ $1/$2", "Kartu $1/$2", "カード $1/$2"],
  [".study-reader .small", "^配對 (\\d+)／(\\d+)$", "Matching $1/$2", "Ghép cặp $1/$2", "Mencocokkan $1/$2", "マッチング $1/$2"],
  [".study-reader .small", "^語法對話填空 (\\d+)／(\\d+)$", "Grammar dialogue gap-fill $1/$2", "Điền hội thoại ngữ pháp $1/$2", "Isian dialog tata bahasa $1/$2", "文法会話穴埋め $1/$2"],
  [".exam-theatre .step", "^課堂合卷 · Band ([AB]) · (\\d+) 題$", "Classroom composite · Band $1 · $2 questions", "Đề tổng hợp lớp · Band $1 · $2 câu", "Lembar gabungan kelas · Band $1 · $2 soal", "授業総合評価・Band $1・$2問"],
  [".exam-theatre .step", "^第 (\\d+)／(\\d+) 題$", "Question $1/$2", "Câu $1/$2", "Soal $1/$2", "第$1/$2問"],
  ["body.staff #exam .step", "^(\\d+)／(\\d+) · 閱讀$", "$1/$2 · Reading", "$1/$2 · Đọc", "$1/$2 · Membaca", "$1/$2・読解"],
  ["body.staff #exam .step", "^(\\d+)／(\\d+) · 聽力$", "$1/$2 · Listening", "$1/$2 · Nghe", "$1/$2 · Menyimak", "$1/$2・聴解"],
  ["body.staff #exam .step", "^(\\d+)／(\\d+) · 口語$", "$1/$2 · Speaking", "$1/$2 · Nói", "$1/$2 · Berbicara", "$1/$2・口頭"],
  ["select[data-exam-time-minutes] option", "^(\\d+) 分鐘$", "$1 minutes", "$1 phút", "$1 menit", "$1分"],
  ["p[data-timed-start]", "^本次課堂評量限時 (\\d+) 分鐘；離開網頁也不會暫停計時。$", "Time limit for this classroom assessment: $1 minutes. Leaving the page does not pause the timer.", "Đánh giá lớp giới hạn $1 phút. Rời trang không dừng đồng hồ.", "Penilaian kelas dibatasi $1 menit. Meninggalkan halaman tidak menjeda timer.", "授業評価の制限時間は$1分。ページを離れても時間は停止しません。"],
  ["[role=timer]", "^課堂評量剩餘時間 (\\d+:\\d\\d)$", "Classroom assessment time remaining $1", "Thời gian đánh giá còn lại $1", "Sisa waktu penilaian kelas $1", "授業評価の残り時間 $1"],
  [".exam p,.exam summary", "^未作答｜(.*)$", "Unanswered | $1", "Chưa trả lời | $1", "Belum dijawab | $1", "未回答｜$1"],
  ["#source-sections .small", "^已核對 (\\d+)／(\\d+) 區$", "Verified $1/$2 sections", "Đã xác nhận $1/$2 phần", "Terverifikasi $1/$2 bagian", "確認済み $1/$2 区分"],
  ["#material-library-results summary", "^已封存教材（(\\d+)）$", "Archived materials ($1)", "Tài liệu lưu trữ ($1)", "Materi diarsipkan ($1)", "アーカイブ教材（$1）"],
  ["#course-assignment-results summary", "^已移除的班級安排（(\\d+)）$", "Removed class assignments ($1)", "Phân công lớp đã xóa ($1)", "Penetapan kelas dihapus ($1)", "削除済みクラス設定（$1）"],
  ["body.staff #app summary", "^編輯學生自學（(\\d+)）$", "Edit student self-study ($1)", "Sửa tự học học viên ($1)", "Edit belajar mandiri siswa ($1)", "学習者自習を編集（$1）"],
  ["body.staff #app summary", "^編輯閱讀、聽力與口語評量（(\\d+)）$", "Edit reading, listening and speaking assessment ($1)", "Sửa đánh giá đọc, nghe và nói ($1)", "Edit penilaian membaca, menyimak dan berbicara ($1)", "読解・聴解・口頭評価を編集（$1）"],
  ["[data-band-status]", "^教材難度固定：(.*)（TBCL (\\d+)） · 題型參照 Band ([AB])。改 Band 或題數不改教材難度。$", "Fixed material level: $1 (TBCL $2) · question types based on Band $3. Changing Band or item count does not change material level.", "Trình độ tài liệu cố định: $1 (TBCL $2) · dạng câu theo Band $3. Đổi Band hoặc số câu không đổi trình độ.", "Level materi tetap: $1 (TBCL $2) · jenis soal mengacu Band $3. Mengubah Band atau jumlah soal tidak mengubah level.", "教材難易度固定：$1（TBCL $2）・問題形式はBand $3準拠。Band・問題数の変更で難易度は変わりません。"],
  ["[data-exam-paper-progress]", "^閱讀 (\\d+)／(\\d+) · 聽力 (\\d+)／(\\d+) · 口語 (\\d+)／(\\d+)。請先補足題數。$", "Reading $1/$2 · Listening $3/$4 · Speaking $5/$6. Complete item counts first.", "Đọc $1/$2 · Nghe $3/$4 · Nói $5/$6. Bổ sung đủ số câu trước.", "Membaca $1/$2 · Menyimak $3/$4 · Berbicara $5/$6. Lengkapi jumlah soal dahulu.", "読解 $1/$2・聴解 $3/$4・口頭 $5/$6。問題数を先に補ってください。"],
  ["[data-exam-paper-progress]", "^閱讀 (\\d+)／(\\d+) · 聽力 (\\d+)／(\\d+) · 口語 (\\d+)／(\\d+)。試答時會標示尚未就緒的題目。$", "Reading $1/$2 · Listening $3/$4 · Speaking $5/$6. Unready items are marked in trial.", "Đọc $1/$2 · Nghe $3/$4 · Nói $5/$6. Câu chưa sẵn sàng được đánh dấu khi làm thử.", "Membaca $1/$2 · Menyimak $3/$4 · Berbicara $5/$6. Soal belum siap ditandai dalam uji coba.", "読解 $1/$2・聴解 $3/$4・口頭 $5/$6。試答時に未準備の問題を表示します。"],
  ["[data-exam-paper-progress],#note,.work-feedback", "^本批 (\\d+)／(\\d+) 題完成，整卷 (\\d+)／(\\d+) 題。已存為私人草稿。\\s*請逐題核對。$", "Batch $1/$2 complete, paper $3/$4. Private draft saved. Review each question.", "Lô $1/$2 hoàn thành, đề $3/$4. Đã lưu bản nháp riêng. Kiểm tra từng câu.", "Batch $1/$2 selesai, lembar $3/$4. Draf pribadi tersimpan. Periksa tiap soal.", "バッチ$1/$2完了、全体$3/$4。非公開下書きを保存しました。各設問を確認してください。"],
  ["[data-exam-paper-progress],#note,.work-feedback", "^未完成：這個教師帳號的 24 小時用量已達上限。\\s*原評量草稿未更動。$", "Not completed: this teacher account reached its 24-hour quota. Original assessment draft unchanged.", "Chưa hoàn thành: tài khoản giáo viên đạt giới hạn 24 giờ. Bản nháp đánh giá gốc không đổi.", "Belum selesai: akun guru mencapai batas 24 jam. Draf penilaian asli tidak berubah.", "未完了：教師アカウントの24時間使用上限に達しました。元の評価下書きは変更されません。"],
  ["body.staff .exam-next-edit-btn", "^編輯選項 (\\d+)$", "Edit option $1", "Sửa lựa chọn $1", "Edit pilihan $1", "選択肢 $1 を編集"],
  ["body.staff #exam legend", "^選項 (\\d+) 圖片$", "Option $1 picture", "Ảnh lựa chọn $1", "Gambar pilihan $1", "選択肢 $1 の画像"],
  [".exam-theatre h2", "^共 (\\d+) 題 · 教師編輯$", "$1 questions · teacher editor", "$1 câu · giáo viên chỉnh sửa", "$1 soal · editor guru", "全 $1 問・教師編集"],
  [".exam-theatre label.field", "^([ab]-[a-z-]+) 作答時間（秒，0 為不限時）$", "$1 response time (seconds; 0 = unlimited)", "Thời gian làm $1 (giây; 0 = không giới hạn)", "Waktu jawab $1 (detik; 0 = tanpa batas)", "$1 解答時間（秒、0は無制限）"],
  [".exam p", "^(\\d+) 題均已確認，不能回頭修改。交卷後可看閱讀、聽力成績與解析；口語由老師評閱後回饋。$", "All $1 answers confirmed; no changes allowed. Reading/listening scores and explanations follow submission; oral feedback follows teacher review.", "Đã xác nhận $1 câu, không thể sửa lại. Điểm đọc/nghe và giải thích sau khi nộp; phản hồi nói sau khi giáo viên chấm.", "Semua $1 jawaban dikonfirmasi; tidak dapat diubah. Nilai membaca/menyimak dan pembahasan setelah dikirim; umpan balik lisan setelah guru menilai.", "全$1問確定済み、変更できません。提出後に読解・聴解の得点と解説、口頭は教師評価後にフィードバック。"],
  ["#study-journey .j-muted", "^你已標記完成 (\\d+)／(\\d+) 段（非測驗成績）$", "Marked $1/$2 sections completed (not a test score)", "Đã đánh dấu $1/$2 phần hoàn thành (không phải điểm thi)", "Ditandai selesai $1/$2 bagian (bukan nilai ujian)", "$1/$2区分を完了として記録（試験得点ではありません）"],
  ["#study-journey [data-journey-route]", "^(\\d+) 分鐘$", "$1 minutes", "$1 phút", "$1 menit", "$1 分"],
  ["#study-journey p", "^約 (\\d+) 分鐘 · (\\d+) 段$", "About $1 min · $2 sections", "Khoảng $1 phút · $2 phần", "Sekitar $1 menit · $2 bagian", "約 $1 分・$2 区分"],
  ["#study-journey h2", "^聽對話｜第 (\\d+) 段$", "Listen to dialogue · Section $1", "Nghe hội thoại · Phần $1", "Dengarkan dialog · Bagian $1", "会話を聞く｜第$1区分"],
  ["#study-journey h2", "^讀原文｜第 (\\d+) 組$", "Read source text · Group $1", "Đọc văn bản gốc · Nhóm $1", "Baca teks asli · Kelompok $1", "原文を読む｜第$1組"],
  ["#study-journey [data-journey-role]", "^我是 (.+)$", "I am $1", "Tôi là $1", "Saya $1", "私は $1"],
  ["#works .sub", "^(\\d+) 位已同步學習位置，合計自評完成 (\\d+) 段；標記完成並非熟練度。$", "$1 learners synced their position, $2 self-marked sections completed; not proficiency.", "$1 học viên đã đồng bộ vị trí, tự đánh dấu $2 phần hoàn thành; không phải năng lực.", "$1 siswa menyinkronkan posisi, $2 bagian ditandai selesai; bukan kemampuan.", "$1人の学習位置同期、自己申告完了$2区分。習熟度ではありません。"],
  ["#works .sub", "^目前篩選範圍：(\\d+) 位有活動紀錄的學生、(\\d+) 筆活動紀錄。同一位學生跨活動只計一次；不等於全班應繳人數。$", "Filter: $1 learners with records, $2 activity records. Each learner counts once across activities; not class submission roster.", "Bộ lọc: $1 học viên có hồ sơ, $2 hồ sơ hoạt động. Mỗi học viên tính một lần, không phải danh sách phải nộp.", "Filter: $1 siswa dengan catatan, $2 catatan aktivitas. Setiap siswa dihitung sekali; bukan daftar yang wajib mengirim.", "絞り込み：記録あり$1人、活動記録$2件。活動をまたぐ学習者は1人として集計し、提出対象人数とは異なります。"],
  ["#works h3", "^全部紀錄 · (\\d+) 筆$", "All records · $1", "Tất cả hồ sơ · $1", "Semua catatan · $1", "全記録・$1件"],
  ["#works .sr", "^顯示 (\\d+) 筆紀錄。$", "Showing $1 records.", "Hiển thị $1 hồ sơ.", "Menampilkan $1 catatan.", "$1件を表示。"],
  ["#works .sub", "^目前檢視：(.*)$", "Currently viewing: $1", "Đang xem: $1", "Sedang melihat: $1", "現在の表示：$1"],
  ["#works .sub", "^教材線索：(.*)$", "Source clue: $1", "Manh mối văn bản: $1", "Petunjuk materi: $1", "教材の手がかり：$1"],
  ["#works .sub", "^答錯 (\\d+)／(\\d+) 次；同一學生可重練。$", "Incorrect $1/$2 attempts; learners may practice again.", "Sai $1/$2 lần; học viên có thể luyện lại.", "Salah $1/$2 kali; siswa dapat berlatih ulang.", "誤答$1/$2回。学習者は再練習できます。"],
  [
    "#student-course-home .course-home-class>h2",
    "^(.*)｜座號 (.+)$",
    "$1 | Seat $2",
    "$1 | Số $2",
    "$1 | Nomor $2",
    "$1｜座席番号 $2"
  ],
  [
    "#student-course-home .course-home-class>p",
    "^活動完成 (\\d+)／(\\d+)（非能力達成率）$",
    "Activities completed $1/$2 (not a proficiency score)",
    "Hoàn thành $1/$2 hoạt động (không phải điểm năng lực)",
    "Aktivitas selesai $1/$2 (bukan nilai kemampuan)",
    "活動完了 $1/$2（能力達成率ではありません）"
  ],
  [
    "#student-course-home .course-home-unit>h3",
    "^第 (\\d+)／(\\d+) 單元：(.*)$",
    "Unit $1/$2: $3",
    "Bài $1/$2: $3",
    "Unit $1/$2: $3",
    "単元 $1/$2：$3"
  ],
  [
    "#student-course-home .course-home-activity>h4",
    "^自學｜(.*)$",
    "Self-study | $1",
    "Tự học | $1",
    "Belajar mandiri | $1",
    "自習｜$1"
  ],
  [
    "#student-course-home .course-home-activity>h4",
    "^評量｜(.*)$",
    "Assessment | $1",
    "Đánh giá | $1",
    "Penilaian | $1",
    "評価｜$1"
  ],
  [
    "#student-course-home .course-home-activity>p",
    "^尚未開始$",
    "Not started",
    "Chưa bắt đầu",
    "Belum dimulai",
    "未開始"
  ],
  [
    "#student-course-home .course-home-activity>p",
    "^已完成$",
    "Completed",
    "Đã hoàn thành",
    "Selesai",
    "完了"
  ],
  [
    "#student-course-home .course-home-activity>p",
    "^進行中 · (\\d+) 次紀錄，(\\d+) 次完成$",
    "In progress · $1 attempts, $2 completed",
    "Đang học · $1 lần, $2 hoàn thành",
    "Sedang berlangsung · $1 percobaan, $2 selesai",
    "進行中・$1回の記録、$2回完了"
  ],
  [
    "#student-course-home .course-home-activity>p",
    "^已完成 · (\\d+) 次紀錄，(\\d+) 次完成$",
    "Completed · $1 attempts, $2 completed",
    "Đã hoàn thành · $1 lần, $2 hoàn thành",
    "Selesai · $1 percobaan, $2 selesai",
    "完了・$1回の記録、$2回完了"
  ],
  [
    "#student-course-home .course-home-activity>p",
    "^尚未開始 · (\\d+) 次紀錄，(\\d+) 次完成$",
    "Not started · $1 attempts, $2 completed",
    "Chưa bắt đầu · $1 lần, $2 hoàn thành",
    "Belum dimulai · $1 percobaan, $2 selesai",
    "未開始・$1回の記録、$2回完了"
  ],
  [
    "#study-journey .j-hero .j-muted",
    "^你已標記完成 (\\d+)／(\\d+) 段（非測驗成績）$",
    "Marked complete $1/$2 sections (not a test score)",
    "Đánh dấu hoàn thành $1/$2 phần (không phải điểm kiểm tra)",
    "Ditandai selesai $1/$2 bagian (bukan nilai tes)",
    "完了マーク $1/$2（試験成績ではありません）"
  ],
  [
    "#study-journey [data-journey-route]",
    "^(\\d+) 分鐘$",
    "$1 min",
    "$1 phút",
    "$1 menit",
    "$1分"
  ],
  [
    "#study-journey .j-feedback",
    "^答對了。教材線索：(.*)$",
    "Correct. Evidence: $1",
    "Đúng rồi. Dẫn chứng: $1",
    "Benar. Petunjuk: $1",
    "正解。教材の根拠：$1"
  ],
  [
    "#note,.work-feedback",
    "^未完成：(.*)$",
    "Not completed: $1",
    "Chưa hoàn thành: $1",
    "Belum selesai: $1",
    "未完了：$1"
  ],
  ["#study-journey [data-journey-module]>small","^已瀏覽 (\\d+)／(\\d+) 小單元$","Viewed $1/$2 units","Đã xem $1/$2 mục","Dilihat $1/$2 bagian","閲覧済み $1/$2 項目"],
  ["#study-journey [data-journey-module]>small","^看過 (\\d+) · 理解核對 (\\d+) · 自評完成 (\\d+)／(\\d+) 段$","Viewed $1 · understood $2 · self-marked $3/$4","Đã xem $1 · kiểm tra $2 · tự đánh dấu $3/$4","Dilihat $1 · cek pemahaman $2 · ditandai $3/$4","閲覧$1・理解確認$2・自己申告完了$3/$4"],
  [
    "#study-journey [data-journey-module]>small",
    "^(\\d+)／(\\d+) 段自評完成$",
    "$1/$2 sections self-checked",
    "Tự kiểm tra $1/$2 phần",
    "$1/$2 bagian diperiksa sendiri",
    "$1/$2部分を自己確認"
  ],
  [
    "#study-journey [data-journey-section]>small",
    "^(\\d+) 段 · 約 (\\d+) 分鐘 · 自評完成 (\\d+) 段$",
    "$1 sections · about $2 min · $3 self-checked",
    "$1 phần · khoảng $2 phút · tự kiểm tra $3",
    "$1 bagian · sekitar $2 menit · $3 diperiksa sendiri",
    "$1部分・約$2分・自己確認$3"
  ],
  [
    "#study-journey [data-journey-section]>small",
    "^(\\d+) 段 · 約 (\\d+) 分鐘 · 看過 (\\d+) 段 · 自評完成 (\\d+) 段$",
    "$1 sections · about $2 min · $3 viewed · $4 self-checked",
    "$1 phần · khoảng $2 phút · đã xem $3 · tự kiểm tra $4",
    "$1 bagian · sekitar $2 menit · $3 dilihat · $4 diperiksa sendiri",
    "$1部分・約$2分・閲覧$3・自己確認$4"
  ],
  [
    "#study-journey [data-journey-role]",
    "^我是 (.*)$",
    "I am $1",
    "Tôi là $1",
    "Saya $1",
    "私は $1"
  ],
  [
    ".student-study .study-practice>p.small",
    "^字卡 (\\d+)／(\\d+)$",
    "Flashcard $1/$2",
    "Thẻ từ $1/$2",
    "Kartu $1/$2",
    "単語カード $1/$2"
  ],
  [
    ".student-study .study-practice>p.small",
    "^配對 (\\d+)／(\\d+)$",
    "Matching $1/$2",
    "Ghép cặp $1/$2",
    "Pencocokan $1/$2",
    "マッチング $1/$2"
  ],
  [
    ".student-study .study-practice>p.small",
    "^課文填空 (\\d+)／(\\d+)$",
    "Text cloze $1/$2",
    "Điền khuyết $1/$2",
    "Isian teks $1/$2",
    "本文穴埋め $1/$2"
  ],
  [
    ".student-study .study-practice>p.small",
    "^語法對話填空 (\\d+)／(\\d+)$",
    "Dialogue cloze $1/$2",
    "Điền hội thoại $1/$2",
    "Isian dialog $1/$2",
    "会話穴埋め $1/$2"
  ],
  [
    ".student-study .study-practice>p[role=\"status\"]",
    "^配對正確！ (.*)$",
    "Correct match! $1",
    "Ghép đúng! $1",
    "Cocok! $1",
    "正しい組み合わせ！ $1"
  ],
  [
    ".student-study .study-jump-widget>p.small",
    "^看過 (\\d+)／(\\d+) 題 · 第 (\\d+) 題尚未送出作答$",
    "Viewed $1/$2 · question $3 not submitted",
    "Đã xem $1/$2 · câu $3 chưa gửi",
    "Dilihat $1/$2 · soal $3 belum dikirim",
    "閲覧 $1/$2・第$3問は未提出"
  ],
  [
    ".student-study .study-jump-widget>p.small",
    "^看過 (\\d+)／(\\d+) 題 · 第 (\\d+) 題有未送出的練習$",
    "Viewed $1/$2 · question $3 has unsent practice",
    "Đã xem $1/$2 · câu $3 có bài chưa gửi",
    "Dilihat $1/$2 · soal $3 memiliki latihan belum dikirim",
    "閲覧 $1/$2・第$3問は未送信練習あり"
  ],
  [
    ".student-study .study-jump-widget>p.small",
    "^看過 (\\d+)／(\\d+) 題 · 第 (\\d+) 題有已送出的作答$",
    "Viewed $1/$2 · question $3 submitted",
    "Đã xem $1/$2 · câu $3 đã gửi",
    "Dilihat $1/$2 · soal $3 sudah dikirim",
    "閲覧 $1/$2・第$3問提出済み"
  ],
  [
    ".exam label:has(>#voice-file)",
    "^或上傳檔案（最大 (\\d+) KB）$",
    "Or upload a file (max $1 KB)",
    "Hoặc tải tệp lên (tối đa $1 KB)",
    "Atau unggah berkas (maks $1 KB)",
    "ファイルをアップロード（最大$1 KB）"
  ],
  [
    "#study-edits summary",
    "^編輯學生自學（(\\d+)）$",
    "Edit self-study ($1)",
    "Sửa tự học ($1)",
    "Edit belajar mandiri ($1)",
    "自習を編集（$1）"
  ],
  [
    "#study-reader-lines",
    "^課文 (\\d+)$",
    "Sentences $1",
    "Câu $1",
    "Kalimat $1",
    "本文 $1"
  ],
  [
    "#study-reader-vocab",
    "^生詞 (\\d+)$",
    "Vocabulary $1",
    "Từ mới $1",
    "Kosakata $1",
    "語彙 $1"
  ],
  [
    "#study-reader-grammar",
    "^語法 (\\d+)$",
    "Grammar $1",
    "Ngữ pháp $1",
    "Tata bahasa $1",
    "文法 $1"
  ],
  [
    "#study-reader-batch",
    "^合成未配音的句子（(\\d+)）$",
    "Synthesize sentences without audio ($1)",
    "Tạo audio cho câu chưa có ($1)",
    "Sintesis kalimat tanpa audio ($1)",
    "音声未作成の文を合成（$1）"
  ],
  [
    "#study-edits .study-author-position",
    "^第 (\\d+) 項，共 (\\d+) 項$",
    "Activity $1 of $2",
    "Hoạt động $1/$2",
    "Aktivitas $1/$2",
    "活動 $1/$2"
  ],
  [
    "#study-edits p.small",
    "^課文 (\\d+) 句 · 已配音 (\\d+) 句 · 生詞 (\\d+) 個 · 語法 (\\d+) 項$",
    "$1 sentences · $2 audio ready · $3 words · $4 grammar points",
    "$1 câu · $2 có audio · $3 từ · $4 mục ngữ pháp",
    "$1 kalimat · $2 audio siap · $3 kata · $4 poin tata bahasa",
    "本文$1文・音声$2文・語彙$3語・文法$4項目"
  ],
  [
    "#student-item-feedback .study-attempt-review h3",
    "^第 (\\d+) 題：(.*)$",
    "Question $1: $2",
    "Câu $1: $2",
    "Soal $1: $2",
    "第$1問：$2"
  ],
  [
    "#student-item-feedback .study-attempt-review p",
    "^提示：(.*)$",
    "Hint: $1",
    "Gợi ý: $1",
    "Petunjuk: $1",
    "ヒント：$1"
  ],
  [
    "#student-item-feedback .study-written-answer",
    "^我的私人文字草稿：(.*)$",
    "My private draft: $1",
    "Bản nháp riêng của tôi: $1",
    "Draf pribadi saya: $1",
    "私の非公開下書き：$1"
  ],
  [
    "#student-item-feedback .study-written-answer",
    "^我的文字作答：(.*)$",
    "My written response: $1",
    "Câu trả lời viết của tôi: $1",
    "Jawaban tertulis saya: $1",
    "私の記述回答：$1"
  ],
  [
    "#student-item-feedback .study-attempt-review p",
    "^老師回饋：(.*)$",
    "Teacher feedback: $1",
    "Phản hồi giáo viên: $1",
    "Umpan balik guru: $1",
    "教師フィードバック：$1"
  ],
  [
    ".student-study [data-study-panel=\"practice\"]>p",
    "^老師已收到 (\\d+)／(\\d+) 題。(.*)$",
    "Teacher received $1/$2 answers. $3",
    "Giáo viên đã nhận $1/$2 câu. $3",
    "Guru menerima $1/$2 jawaban. $3",
    "教師は$1/$2問を受領しました。$3"
  ],
  [
    ".exam .card>p",
    "^閱讀／聽力：答對 (\\d+)／(\\d+) 題。口語由教師回評。$",
    "Reading/listening: $1/$2 correct. Teacher reviews speaking.",
    "Đọc/nghe: đúng $1/$2. Giáo viên đánh giá nói.",
    "Membaca/menyimak: benar $1/$2. Guru menilai lisan.",
    "読解・聴解：$1/$2問正解。発話は教師が評価します。"
  ],
  [
    ".exam .card>p",
    "^先前整份回饋：(.*)$",
    "Previous overall feedback: $1",
    "Phản hồi tổng thể trước: $1",
    "Umpan balik keseluruhan sebelumnya: $1",
    "前回の全体講評：$1"
  ],
  [
    "#exam-edits summary",
    "^編輯閱讀、聽力與口語評量（(\\d+)）$",
    "Edit reading, listening and speaking ($1)",
    "Sửa đánh giá đọc, nghe, nói ($1)",
    "Edit membaca, menyimak, dan lisan ($1)",
    "読解・聴解・発話評価を編集（$1）"
  ],
  [
    ".exam-next-edit-btn",
    "^編輯選項 (\\d+)$",
    "Edit option $1",
    "Sửa lựa chọn $1",
    "Edit pilihan $1",
    "選択肢$1を編集"
  ],
  [
    ".exam-theatre article .step",
    "^第 (\\d+)／(\\d+) 題$",
    "Question $1/$2",
    "Câu $1/$2",
    "Soal $1/$2",
    "第$1/$2問"
  ],
  [
    ".exam-theatre>h2",
    "^共 (\\d+) 題 · 教師編輯$",
    "$1 questions · teacher edit",
    "$1 câu · giáo viên sửa",
    "$1 soal · edit guru",
    "$1問・教師編集"
  ],
  [
    "[data-exam-paper-progress]",
    "^閱讀 (\\d+)／(\\d+) · 聽力 (\\d+)／(\\d+) · 口語 (\\d+)／(\\d+)。請先補足題數。$",
    "Reading $1/$2 · Listening $3/$4 · Speaking $5/$6. Complete the question count first.",
    "Đọc $1/$2 · Nghe $3/$4 · Nói $5/$6. Bổ sung đủ số câu.",
    "Membaca $1/$2 · Menyimak $3/$4 · Berbicara $5/$6. Lengkapi jumlah soal dahulu.",
    "読解$1/$2・聴解$3/$4・発話$5/$6。先に問題数を補充してください。"
  ],
  [
    "[data-exam-paper-progress]",
    "^閱讀 (\\d+)／(\\d+) · 聽力 (\\d+)／(\\d+) · 口語 (\\d+)／(\\d+)。試答時會標示尚未就緒的題目。$",
    "Reading $1/$2 · Listening $3/$4 · Speaking $5/$6. Unready questions are marked during trial.",
    "Đọc $1/$2 · Nghe $3/$4 · Nói $5/$6. Câu chưa sẵn sàng được đánh dấu khi thử.",
    "Membaca $1/$2 · Menyimak $3/$4 · Berbicara $5/$6. Soal belum siap ditandai saat uji coba.",
    "読解$1/$2・聴解$3/$4・発話$5/$6。試答時に未準備問題を示します。"
  ],
  [
    "#note,.work-feedback,[data-exam-paper-progress]",
    "^本批 (\\d+)／(\\d+) 題完成，整卷 (\\d+)／(\\d+) 題。已存為私人草稿。 請逐題核對。$",
    "Batch $1/$2 complete; paper $3/$4. Private draft saved. Review every question.",
    "Lô $1/$2 hoàn thành; đề $3/$4. Đã lưu bản nháp riêng. Kiểm tra từng câu.",
    "Kelompok $1/$2 selesai; lembar $3/$4. Draf pribadi tersimpan. Periksa setiap soal.",
    "グループ$1/$2完了、全体$3/$4問。非公開下書き保存済み。各問題を確認してください。"
  ],
  [
    "[role=\"timer\"].small",
    "^本次作答經過時間（非正式華測倒數） (\\d+:\\d+)$",
    "Elapsed time (not official TOCFL countdown) $1",
    "Thời gian đã làm (không phải đếm ngược TOCFL chính thức) $1",
    "Waktu berlalu (bukan hitung mundur TOCFL resmi) $1",
    "経過時間（TOCFL公式カウントダウンではありません） $1"
  ],
  [
    "#play-count",
    "^準備再聽一次 · (\\d+) 秒$",
    "Listen again in $1 s",
    "Nghe lại sau $1 giây",
    "Dengarkan lagi dalam $1 dtk",
    "再聴取まで $1秒"
  ],
  [
    "#play-count",
    "^準備作答 · (\\d+) 秒$",
    "Answer in $1 s",
    "Trả lời sau $1 giây",
    "Jawab dalam $1 dtk",
    "回答まで $1秒"
  ],
  [
    "#play-count",
    "^準備播放 · (\\d+) 秒$",
    "Play in $1 s",
    "Phát sau $1 giây",
    "Putar dalam $1 dtk",
    "再生まで $1秒"
  ],
  [
    "#play-count",
    "^正在播放第 (\\d+)／(\\d+) 遍。$",
    "Playing $1/$2.",
    "Đang phát $1/$2.",
    "Memutar $1/$2.",
    "再生中 $1/$2回。"
  ],
  [
    "#play-count",
    "^本題可聽 (\\d+) 遍。$",
    "You may listen $1 time(s).",
    "Có thể nghe $1 lần.",
    "Dapat mendengarkan $1 kali.",
    "$1回聞くことができます。"
  ],
  [
    "#play-count",
    "^本題可聽 (\\d+) 遍。兩遍會依序播放，中間停 5 秒。$",
    "You may listen $1 times. Plays run in order with a 5-second pause.",
    "Có thể nghe $1 lần, cách nhau 5 giây.",
    "Dapat mendengarkan $1 kali dengan jeda 5 detik.",
    "$1回聞けます。順に再生し、間に5秒休止します。"
  ],
  [
    "#play-count",
    "^可再播放 (\\d+) 次$",
    "$1 playback(s) remaining",
    "Còn $1 lượt phát",
    "Sisa $1 pemutaran",
    "残り $1回"
  ],
  [
    ".exam-group-number",
    "^第 (\\d+) 題$",
    "Question $1",
    "Câu $1",
    "Soal $1",
    "第$1問"
  ],
  [
    ".exam .card>p.step",
    "^第 (\\d+)–(\\d+)／(\\d+) 題$",
    "Questions $1–$2 of $3",
    "Câu $1–$2/$3",
    "Soal $1–$2/$3",
    "第$1–$2/$3問"
  ],
  [
    "[data-review-paper] p[role=\"status\"]",
    "^已另存「(.*)」50 題。原題庫不受影響。$",
    "Saved “$1” (50 questions). Original bank unchanged.",
    "Đã lưu “$1” 50 câu. Ngân hàng gốc không đổi.",
    "Disimpan “$1” (50 soal). Bank asli tetap.",
    "「$1」50問を別保存しました。元の問題バンクは変更しません。"
  ],
  [
    "[data-review-paper] p[role=\"status\"]",
    "^已讀回「(.*)」50 題。$",
    "Opened “$1” (50 questions).",
    "Đã mở “$1” 50 câu.",
    "Dibuka “$1” (50 soal).",
    "「$1」50問を読み込みました。"
  ]
].map(([selector,pattern,...values])=>({selector,pattern:new RegExp(pattern,'u'),values}));
  // Native confirm/alert are intentionally limited to exact, audited messages.
  // Unknown or user-composed strings go through unchanged; preserve browser confirmation semantics.
  const dialogRows = [
  ["只移除此班的教材安排？可從「已移除的班級安排」加回；這不會封存教材、關閉學生入口或移除學習紀錄。", "Remove only this class assignment? You can restore it from removed assignments. Materials, learner access and records remain unchanged.", "Chỉ xóa phân công lớp này? Có thể khôi phục từ phân công đã xóa. Tài liệu, lối vào học viên và hồ sơ không đổi.", "Hapus hanya penetapan kelas ini? Dapat dipulihkan dari penetapan dihapus. Materi, akses siswa dan catatan tidak berubah.", "このクラスの教材設定のみ削除しますか？削除済み設定から復元できます。教材・学習者入口・記録は変更しません。"],
  ["確認結束本次限時作答，保留已答紀錄並允許新一次補考？", "End this timed attempt, retain confirmed answers and permit a make-up?", "Kết thúc lần làm giới hạn giờ này, giữ câu đã xác nhận và cho phép thi bù?", "Akhiri percobaan berbatas waktu, simpan jawaban terkonfirmasi dan izinkan ujian susulan?", "今回の時間制限付き解答を終了し、確定回答を保持して再受験を許可しますか？"],
  [
    "無法在這台裝置保留跨日連線，請先在這個分頁完成練習。",
    "Cannot retain the session overnight on this device. Finish your practice in this tab.",
    "Không thể giữ phiên qua ngày trên thiết bị này. Hãy hoàn thành luyện tập trong tab này.",
    "Sesi tidak dapat disimpan lintas hari di perangkat ini. Selesaikan latihan di tab ini.",
    "この端末では翌日まで接続を保持できません。このタブで練習を完了してください。"
  ],
  [
    "確定登出？共用裝置請記得登出；如要再次登入，請老師補發。",
    "Sign out? On a shared device, remember to sign out. Ask your teacher for a new link to sign in again.",
    "Đăng xuất? Hãy đăng xuất trên thiết bị dùng chung. Xin giáo viên cấp lại liên kết để đăng nhập.",
    "Keluar? Ingat keluar di perangkat bersama. Minta tautan baru dari guru untuk masuk lagi.",
    "ログアウトしますか？共用端末では必ずログアウトし、再ログインには教師へ再発行を依頼してください。"
  ],
  [
    "補發後舊的啟用連結會失效。確定補發？",
    "Reissuing invalidates the old activation link. Continue?",
    "Cấp lại sẽ vô hiệu hóa liên kết cũ. Tiếp tục?",
    "Penerbitan ulang membatalkan tautan lama. Lanjutkan?",
    "再発行すると以前のリンクは無効になります。続けますか？"
  ],
  [
    "分享這份已核准簡報給這個班級？連結持續有效，直到你手動停止。學生仍以自己的帳號登入。",
    "Share approved slides with this class? The link stays active until manually stopped. Students use their own accounts.",
    "Chia sẻ slide đã duyệt cho lớp? Liên kết có hiệu lực đến khi dừng thủ công. Học viên dùng tài khoản riêng.",
    "Bagikan slide disetujui ke kelas? Tautan aktif hingga dihentikan manual. Siswa memakai akun sendiri.",
    "承認済みスライドをこのクラスに共有しますか？手動停止までリンクは有効です。学習者は自分のアカウントで利用します。"
  ],
  [
    "確定停止學生觀看這份簡報？",
    "Stop student access to these slides?",
    "Dừng quyền xem slide của học viên?",
    "Hentikan akses siswa ke slide?",
    "学習者のスライド閲覧を停止しますか？"
  ],
  [
    "確定刪除本頁？至少保留 1 頁。",
    "Delete this slide? Keep at least one slide.",
    "Xóa slide này? Giữ ít nhất một slide.",
    "Hapus slide ini? Sisakan minimal satu slide.",
    "このスライドを削除しますか？最低1枚残してください。"
  ],
  [
    "將切換目前分頁的內容。若有新修改，請先暫存。確定切換？",
    "Switch this tab's content? Save new changes first.",
    "Chuyển nội dung tab này? Lưu thay đổi mới trước.",
    "Ganti isi tab ini? Simpan perubahan baru dahulu.",
    "このタブの内容を切り替えますか？新たな変更は先に保存してください。"
  ],
  [
    "捨棄這份未完成草稿？已核准或已發放的內容不變。",
    "Discard this unfinished draft? Approved or released content will not change.",
    "Bỏ bản nháp chưa xong? Nội dung đã duyệt hoặc giao không đổi.",
    "Buang draf belum selesai? Konten disetujui atau dirilis tidak berubah.",
    "未完了の下書きを破棄しますか？承認済み・公開済み内容は変更しません。"
  ],
  [
    "重新擬定三項教學目標？完整取得後才會替換原目標。",
    "Regenerate three learning goals? Existing goals are replaced only after a complete result.",
    "Tạo lại ba mục tiêu? Chỉ thay mục tiêu cũ sau khi nhận đủ.",
    "Buat ulang tiga tujuan? Tujuan lama diganti setelah hasil lengkap.",
    "3件の学習目標を再作成しますか？完全な結果を取得後にのみ置き換えます。"
  ],
  [
    "請先確認管理員已處理帳務或生圖設定。解除暫停不會立即送出生圖請求。繼續嗎？",
    "Confirm the administrator has fixed billing or image settings. Resuming does not immediately send an image request. Continue?",
    "Xác nhận quản trị viên đã xử lý thanh toán hoặc cài đặt ảnh. Tiếp tục không gửi yêu cầu tạo ảnh ngay. Tiếp tục?",
    "Pastikan admin telah memperbaiki pembayaran atau pengaturan gambar. Melanjutkan tidak langsung mengirim permintaan gambar. Lanjutkan?",
    "管理者が請求・画像生成設定を対応済みか確認してください。再開しても直ちに画像生成は行いません。続けますか？"
  ],
  [
    "只重做互動簡報草稿；完成前不會取代現有簡報。繼續嗎？",
    "Regenerate only the slide draft; current slides are kept until completion. Continue?",
    "Chỉ tạo lại bản nháp slide; giữ slide hiện tại đến khi hoàn tất. Tiếp tục?",
    "Buat ulang hanya draf slide; slide saat ini dipertahankan hingga selesai. Lanjutkan?",
    "スライドの下書きだけ再作成します。完了まで現在のスライドは保持します。続けますか？"
  ],
  [
    "只重做這個工作區的草稿，會取代目前未儲存的內容。繼續嗎？",
    "Regenerate only this workspace's draft, replacing unsaved content. Continue?",
    "Chỉ tạo lại bản nháp trong khu vực này, thay nội dung chưa lưu. Tiếp tục?",
    "Buat ulang draf ruang kerja ini saja, mengganti konten belum tersimpan. Lanjutkan?",
    "この作業領域の下書きのみ再作成し、未保存内容を置き換えます。続けますか？"
  ],
  [
    "開啟課程將取代此分頁尚未核准的備課草稿。確定切換？",
    "Opening the course replaces this tab's unapproved plan. Switch?",
    "Mở khóa học sẽ thay bản soạn chưa duyệt trong tab. Chuyển?",
    "Membuka kursus mengganti rencana belum disetujui di tab ini. Beralih?",
    "コースを開くとこのタブの未承認授業案が置き換わります。切り替えますか？"
  ],
  [
    "將切換目前備課草稿。要繼續嗎？",
    "Switch the current planning draft. Continue?",
    "Chuyển bản nháp soạn bài hiện tại. Tiếp tục?",
    "Ganti draf persiapan saat ini. Lanjutkan?",
    "現在の授業準備下書きを切り替えます。続けますか？"
  ],
  [
    "只移除此班的教材安排？可從「已移除的班級安排」加回；這不會封存教材、關閉學生入口或移除學習紀錄。",
    "Remove this class's assignment only? You can restore it later. Materials, student access and records remain unchanged.",
    "Chỉ xóa phân công lớp này? Có thể khôi phục. Tài liệu, quyền truy cập và hồ sơ không đổi.",
    "Hapus penugasan kelas ini saja? Dapat dipulihkan. Materi, akses siswa, dan catatan tetap.",
    "このクラスの割り当てのみ解除しますか？復元可能です。教材・学習者入口・記録は変更しません。"
  ],
  [
    "移除本頁任務卡？已個別加入的班級提問不會刪除。",
    "Remove this slide's task card? Separately added class questions are retained.",
    "Xóa thẻ nhiệm vụ slide này? Câu hỏi lớp thêm riêng vẫn giữ.",
    "Hapus kartu tugas slide ini? Soal kelas yang ditambah terpisah tetap.",
    "このスライドのタスクカードを削除しますか？個別追加の質問は保持します。"
  ],
  [
    "上一道即時題仍開放。先停止上一題，再開放本題？",
    "Previous live question is still open. Close it and open this one?",
    "Câu trực tiếp trước vẫn mở. Đóng câu trước và mở câu này?",
    "Soal langsung sebelumnya masih terbuka. Tutup lalu buka soal ini?",
    "前のリアルタイム質問が公開中です。停止してこの質問を開きますか？"
  ],
  [
    "確定刪除本頁？刪除後仍會保留至少 1 頁。",
    "Delete this slide? At least one slide will remain.",
    "Xóa slide này? Vẫn giữ ít nhất một slide.",
    "Hapus slide ini? Minimal satu slide tetap ada.",
    "このスライドを削除しますか？最低1枚残ります。"
  ],
  [
    "只重試這組。只有新草稿通過格式檢查才會取代這組的舊草稿。繼續？",
    "Retry just this group? Old draft is replaced only if the new one passes format checks.",
    "Chỉ thử lại nhóm này? Bản cũ chỉ bị thay khi bản mới qua kiểm tra định dạng.",
    "Ulangi kelompok ini saja? Draf lama diganti hanya jika draf baru lolos pemeriksaan format.",
    "このグループだけ再試行しますか？形式検査に合格した場合のみ置き換えます。"
  ],
  [
    "再試一次？本次試做結果僅保留到關閉視窗為止。",
    "Try again? This trial's result lasts only until the window closes.",
    "Thử lại? Kết quả làm thử chỉ giữ đến khi đóng cửa sổ.",
    "Coba lagi? Hasil uji coba hanya disimpan hingga jendela ditutup.",
    "再試答しますか？結果はウィンドウを閉じるまで保持されます。"
  ],
  [
    "尚未確認的錄音會清除，確定回上一題？",
    "Unconfirmed recording will be cleared. Return to the previous question?",
    "Bản ghi chưa xác nhận sẽ bị xóa. Về câu trước?",
    "Rekaman belum dikonfirmasi akan dihapus. Kembali ke soal sebelumnya?",
    "未確定録音を消去します。前の問題に戻りますか？"
  ],
  [
    "重錄會取代本機錄音，確定重新作答？",
    "Rerecording replaces the local recording. Record again?",
    "Ghi lại sẽ thay bản ghi cục bộ. Ghi lại?",
    "Merekam ulang mengganti rekaman lokal. Rekam lagi?",
    "再録音すると端末上の録音が置き換わります。再録音しますか？"
  ],
  [
    "讀回這個卷型會取代此卷目前的編輯。其他卷型不受影響。確定讀回？",
    "Opening this paper replaces its current edits; other papers are unchanged. Continue?",
    "Mở đề này sẽ thay chỉnh sửa hiện tại; đề khác không đổi. Tiếp tục?",
    "Membuka lembar ini mengganti edit saat ini; lembar lain tetap. Lanjutkan?",
    "この試験を読み込むと現在の編集を置き換えます。他の試験は変更しません。続けますか？"
  ],
  [
    "從目前草稿移除此題？已發放考卷不受影響。",
    "Remove this question from the draft? Released papers are unchanged.",
    "Xóa câu này khỏi bản nháp? Đề đã giao không đổi.",
    "Hapus soal ini dari draf? Lembar dirilis tidak berubah.",
    "下書きからこの問題を削除しますか？公開済み試験は変更しません。"
  ],
  [
    "只重做本題的三項學習引導，題目、參考說法和音檔都會保留。繼續嗎？",
    "Regenerate only the three learning hints. The question, reference answer and audio remain unchanged. Continue?",
    "Chỉ tạo lại ba hướng dẫn học. Câu hỏi, đáp án tham khảo và audio giữ nguyên. Tiếp tục?",
    "Buat ulang tiga panduan belajar saja. Soal, jawaban acuan, dan audio tetap. Lanjutkan?",
    "この問題の3件の学習ガイドだけ再作成します。問題・参考回答・音声を保持します。続けますか？"
  ],
  [
    "讀回自學草稿只會取代目前自學編輯內容，確定繼續？",
    "Opening the study draft replaces only current study edits. Continue?",
    "Mở bản nháp tự học chỉ thay chỉnh sửa tự học hiện tại. Tiếp tục?",
    "Membuka draf belajar hanya mengganti edit belajar saat ini. Lanjutkan?",
    "自習下書きを開くと現在の自習編集のみ置き換えます。続けますか？"
  ],
  [
    "為這班尚未有帳號的座號建立固定帳密？既有帳密與學習紀錄不會更動。",
    "Create fixed accounts for unassigned seat numbers in this class? Existing accounts and records are unchanged.",
    "Tạo tài khoản cố định cho số chỗ chưa có tài khoản? Tài khoản và hồ sơ cũ không đổi.",
    "Buat akun tetap untuk nomor siswa yang belum punya akun? Akun dan catatan lama tetap.",
    "未登録の座席番号に固定アカウントを作成しますか？既存アカウント・記録は変更しません。"
  ],
  [
    "確定登出？尚未暫存的答案不會保留。",
    "Sign out? Unsaved answers will be lost.",
    "Đăng xuất? Câu trả lời chưa lưu sẽ mất.",
    "Keluar? Jawaban belum tersimpan akan hilang.",
    "ログアウトしますか？未保存の回答は失われます。"
  ],
  [
    "確定發給所選班級？原有教材及題庫不會被改動。",
    "Release to selected class? Original materials and question banks remain unchanged.",
    "Giao cho lớp đã chọn? Tài liệu và ngân hàng gốc không đổi.",
    "Rilis ke kelas terpilih? Materi dan bank soal asli tidak berubah.",
    "選択したクラスへ公開しますか？元の教材・問題バンクは変更しません。"
  ]
];
  const errorRows = [
  ["班級未建立。", "Class was not created.", "Chưa tạo được lớp.", "Kelas tidak dibuat.", "クラスを作成できませんでした。"],
  ["請輸入班級名稱。", "Enter a class name.", "Nhập tên lớp.", "Masukkan nama kelas.", "クラス名を入力してください。"],
  ["未確認班級課程已新增。", "Class course addition was not confirmed.", "Chưa xác nhận thêm khóa học lớp.", "Penambahan kursus kelas belum terkonfirmasi.", "クラスコース追加を確認できませんでした。"],
  ["未能確認已移除此安排。", "Removal of the assignment could not be confirmed.", "Chưa xác nhận xóa phân công này.", "Penghapusan penetapan belum terkonfirmasi.", "設定削除を確認できませんでした。"],
  ["未能核准補考，請再試一次。", "Could not approve the make-up. Try again.", "Chưa thể duyệt thi bù. Hãy thử lại.", "Gagal menyetujui ujian susulan. Coba lagi.", "再受験を承認できませんでした。再試行してください。"],
  [
    "請輸入老師給的學生代號",
    "Enter the student ID from your teacher.",
    "Nhập mã học viên giáo viên cấp.",
    "Masukkan ID siswa dari guru.",
    "教師からの学習者IDを入力してください。"
  ],
  [
    "學生帳號或密碼不符。請核對老師提供的固定帳密。",
    "Student ID or password is incorrect. Check the fixed account from your teacher.",
    "Mã học viên hoặc mật khẩu không đúng. Kiểm tra tài khoản giáo viên cấp.",
    "ID siswa atau kata sandi salah. Periksa akun dari guru.",
    "学習者IDまたはパスワードが違います。教師からのアカウントを確認してください。"
  ],
  [
    "無法登入",
    "Unable to sign in.",
    "Không thể đăng nhập.",
    "Tidak dapat masuk.",
    "ログインできません。"
  ],
  [
    "沒有這項活動的權限，或連結已關閉",
    "You do not have access to this activity, or the link is closed.",
    "Bạn không có quyền vào hoạt động hoặc liên kết đã đóng.",
    "Anda tidak memiliki akses atau tautan ditutup.",
    "活動への権限がないかリンクが閉じています。"
  ],
  [
    "請使用老師提供的固定學生帳密。",
    "Use the fixed student account from your teacher.",
    "Dùng tài khoản cố định giáo viên cấp.",
    "Gunakan akun siswa tetap dari guru.",
    "教師から提供された固定学習者アカウントを使用してください。"
  ],
  [
    "我的課程服務尚未啟用，請使用老師原先發放的活動連結。",
    "My Courses is not active yet. Use the original activity link from your teacher.",
    "Khóa học của tôi chưa bật. Dùng liên kết hoạt động cũ từ giáo viên.",
    "Kursus Saya belum aktif. Gunakan tautan awal dari guru.",
    "マイコースが未開通です。教師の元の活動リンクを使用してください。"
  ],
  [
    "暫時無法讀取課程，請使用原活動連結。",
    "Cannot load courses temporarily. Use the original activity link.",
    "Tạm thời không tải được khóa học. Dùng liên kết hoạt động gốc.",
    "Kursus sementara tidak dapat dimuat. Gunakan tautan awal.",
    "コースを一時的に読み込めません。元の活動リンクを使用してください。"
  ],
  [
    "這項活動尚未開放或沒有權限。",
    "Activity not released or access denied.",
    "Hoạt động chưa mở hoặc không có quyền.",
    "Aktivitas belum dibuka atau akses ditolak.",
    "活動が未公開または権限がありません。"
  ],
  [
    "活動尚未就緒，請告知老師。",
    "Activity is not ready; tell your teacher.",
    "Hoạt động chưa sẵn sàng; báo giáo viên.",
    "Aktivitas belum siap; beri tahu guru.",
    "活動の準備ができていません。教師へ連絡してください。"
  ],
  [
    "請先寫下想法或要說的內容。",
    "Write your idea or what you want to say first.",
    "Hãy viết ý tưởng hoặc nội dung muốn nói trước.",
    "Tuliskan ide atau isi yang ingin dikatakan dahulu.",
    "先に考えや話したい内容を書いてください。"
  ],
  [
    "這份自學活動目前未開放文字儲存。",
    "Written responses are not enabled for this study activity.",
    "Hoạt động này chưa mở lưu câu trả lời viết.",
    "Jawaban tertulis belum diaktifkan untuk aktivitas ini.",
    "この自習活動では記述回答が未設定です。"
  ],
  [
    "未收到成功回覆。",
    "No successful response received.",
    "Chưa nhận xác nhận thành công.",
    "Belum menerima respons berhasil.",
    "成功応答を受信していません。"
  ],
  [
    "目前無法播放這段錄音。",
    "Recording cannot be played now.",
    "Hiện không phát được bản ghi.",
    "Rekaman belum dapat diputar.",
    "現在この録音を再生できません。"
  ],
  [
    "沒有可回放的已送出錄音。",
    "No submitted recording is available to replay.",
    "Không có bản ghi đã gửi để nghe lại.",
    "Tidak ada rekaman terkirim untuk diputar.",
    "再生できる提出済み録音がありません。"
  ],
  [
    "暫時無法確認老師收到幾題。這次沒有結束，可稍後再試。",
    "Cannot confirm how many responses the teacher received. This attempt remains open; try later.",
    "Chưa xác nhận được giáo viên đã nhận bao nhiêu câu. Lần luyện vẫn mở; thử lại sau.",
    "Belum dapat memastikan jumlah jawaban yang diterima guru. Sesi masih terbuka; coba nanti.",
    "教師が受領した回答数を確認できません。練習は終了していません。後で再試行してください。"
  ],
  [
    "尚未確認本次練習已完成，請稍後再試。",
    "Practice completion is unconfirmed. Try again later.",
    "Chưa xác nhận hoàn thành luyện tập. Thử lại sau.",
    "Penyelesaian latihan belum dikonfirmasi. Coba nanti.",
    "練習完了の確認ができません。後で再試行してください。"
  ],
  [
    "請先停止錄音並等候處理。",
    "Stop recording and wait for processing.",
    "Dừng ghi âm và đợi xử lý.",
    "Hentikan rekaman dan tunggu proses.",
    "録音を停止し処理を待ってください。"
  ],
  [
    "未能確認目前的自學已暫存；請先不要關頁。",
    "Save could not be confirmed; do not close the page yet.",
    "Chưa xác nhận đã lưu; đừng đóng trang.",
    "Penyimpanan belum dikonfirmasi; jangan tutup halaman.",
    "保存を確認できません。ページを閉じないでください。"
  ]
];
  function localizeDialog(value) {
    if (typeof value !== 'string') return value;
    const row=dialogRows.find(r=>r[0]===value);
    return row ? row[supported.indexOf(locale)] : value;
  }
  function bindDialogs() {
    for (const key of ['confirm','alert']) {
      const native=window[key];
      if (typeof native!=='function' || native.aomLocalized) continue;
      const fn=function(value){return native.call(window,localizeDialog(value));};
      fn.aomLocalized=true;
      window[key]=fn;
    }
  }
  const attributeRows=[
  [".huayu-journey textarea", "placeholder", "先自己說，再記下你的回答", "Say it first, then write your answer", "Tự nói trước, rồi ghi câu trả lời", "Ucapkan dahulu, lalu catat jawaban", "まず話し、その後回答を書く"],
  [".huayu-journey textarea", "placeholder", "先記下你的說法（本分頁筆記）", "Write your response (notes for this page)", "Ghi câu trả lời của bạn (ghi chú trên trang này)", "Tulis respons Anda (catatan halaman ini)", "回答を書き留める（このページのメモ）"],
  [".huayu-journey textarea", "aria-label", "這一題的回答", "Your answer to this question", "Câu trả lời của bạn cho câu này", "Jawaban Anda untuk soal ini", "この問題への回答"],
  [".huayu-journey textarea", "aria-label", "換情境表達筆記", "New situation response notes", "Ghi chú diễn đạt trong tình huống mới", "Catatan respons situasi baru", "新しい場面での表現メモ"],
  [".huayu-journey select", "aria-label", "詞義語言", "Vocabulary translation language", "Ngôn ngữ nghĩa từ", "Bahasa terjemahan kosakata", "語義の翻訳言語"],
  [".huayu-journey audio", "aria-label", "教材語音", "Material audio", "Âm thanh tài liệu", "Audio materi", "教材音声"],

  ["#brand-home", "aria-label", "返回首頁", "Back to home", "Về trang chủ", "Kembali ke beranda", "ホームに戻る"],
  ["#brand-home", "title", "返回首頁", "Back to home", "Về trang chủ", "Kembali ke beranda", "ホームに戻る"],
  [
    "#operation-toast",
    "aria-label",
    "操作訊息",
    "Operation status",
    "Thông báo thao tác",
    "Status operasi",
    "操作状況"
  ],
  [
    "#operation-toast-close",
    "aria-label",
    "關閉操作訊息",
    "Close operation status",
    "Đóng thông báo",
    "Tutup status operasi",
    "操作状況を閉じる"
  ],
  [
    ".staff-main-tabs",
    "aria-label",
    "主分頁",
    "Main pages",
    "Trang chính",
    "Halaman utama",
    "主要ページ"
  ],
  [
    ".navjump",
    "aria-label",
    "教師工作流程",
    "Teacher workflow",
    "Quy trình giáo viên",
    "Alur kerja guru",
    "教師の作業手順"
  ],
  [
    "#prep-steps",
    "aria-label",
    "教師備課步驟",
    "Lesson preparation steps",
    "Các bước soạn bài",
    "Langkah persiapan",
    "授業準備手順"
  ],
  [
    "#course-search",
    "placeholder",
    "輸入課程名稱",
    "Enter course name",
    "Nhập tên khóa học",
    "Masukkan nama kursus",
    "コース名を入力"
  ],
  [
    "#student-course-home .course-home-pager",
    "aria-label",
    "單元導覽",
    "Unit navigation",
    "Điều hướng bài",
    "Navigasi unit",
    "単元ナビゲーション"
  ],
  [
    "#student-course-home .course-home-pager select",
    "aria-label",
    "選擇單元",
    "Select unit",
    "Chọn bài",
    "Pilih unit",
    "単元を選択"
  ],
  [
    "#student-course-home progress",
    "aria-label",
    "活動完成進度",
    "Activity completion",
    "Tiến độ hoàn thành",
    "Progres aktivitas",
    "活動完了進捗"
  ],
  [
    "#study-practice-outline",
    "aria-label",
    "練習導覽",
    "Practice navigation",
    "Điều hướng luyện tập",
    "Navigasi latihan",
    "練習ナビゲーション"
  ],
  [
    ".student-study .study-jump-widget progress",
    "aria-label",
    "已開啟的練習題數",
    "Opened practice questions",
    "Số câu luyện đã mở",
    "Soal latihan dibuka",
    "開いた練習問題数"
  ],
  [
    ".student-study .study-question-list",
    "aria-label",
    "選擇要練習的題號",
    "Select practice question",
    "Chọn câu luyện tập",
    "Pilih soal latihan",
    "練習問題を選択"
  ],
  [
    ".student-study .study-practice input",
    "placeholder",
    "依課文填空",
    "Complete from the text",
    "Điền theo văn bản",
    "Isi berdasarkan teks",
    "本文に沿って入力"
  ],
  [
    ".student-study .study-practice input",
    "aria-label",
    "依課文填空",
    "Complete from the text",
    "Điền theo văn bản",
    "Isi berdasarkan teks",
    "本文に沿って入力"
  ],
  [
    ".exam-theatre",
    "aria-label",
    "整卷試答",
    "Full-paper trial",
    "Làm thử toàn đề",
    "Uji seluruh lembar",
    "全試験試答"
  ],
  [
    ".exam-theatre",
    "aria-label",
    "整卷檢視",
    "Full-paper review",
    "Xem toàn bộ đề",
    "Tinjau seluruh lembar",
    "全試験確認"
  ],
  [
    "#study-replay",
    "aria-label",
    "我的練習錄音",
    "My practice recording",
    "Bản ghi luyện tập của tôi",
    "Rekaman latihan saya",
    "私の練習録音"
  ]
];
  const attrMemo=new WeakMap();
  const attrSelectors=[...new Set(attributeRows.map(x=>x[0]))].join(',');
  function applyAttributes(root) {
    const elements=Array.from(root.querySelectorAll(attrSelectors));
    if(root.matches&&root.matches(attrSelectors))elements.unshift(root);
    for(const el of elements) {
      if(!el.getAttribute||!el.setAttribute)continue;
      const records=attrMemo.get(el)||{};
      const grouped=new Set();
      for(const row of attributeRows) {
        const [selector,attr,...values]=row;
        if(!el.matches(selector)||grouped.has(attr))continue;
        const current=el.getAttribute(attr),prev=records[attr];
        const source=prev&&prev.rendered===current?prev.source:current;
        if(source!==values[0])continue;
        grouped.add(attr);
        const rendered=values[supported.indexOf(locale)];
        records[attr]={source,rendered};
        if(current!==rendered)el.setAttribute(attr,rendered);
      }

      attrMemo.set(el,records);
    }
  }
  const localized = new WeakMap();
  const selectors = [...new Set([...interfaceRows.map(row=>row[0]),...patternRows.map(row=>row.selector)])].join(',');
  function applyInterface(root) {
    const choices = Array.from(root.querySelectorAll(selectors));
    if (root.matches && root.matches(selectors)) choices.unshift(root);
    for (const element of choices) {
      if (!element.childNodes || element.hasAttribute('data-ui-key')) continue;
      const matching = interfaceRows.filter(row=>element.matches(row[0]));
      for (const node of element.childNodes) {
        if (node.nodeType !== 3) continue;
        const value = node.nodeValue;
        const previous = localized.get(node);
        const source = previous && previous.rendered === value ? previous.source : value;
        const trimmed = source.trim();
        const progress = element.matches('.work-feedback') && trimmed.startsWith('處理中 · ');
        const plain = progress ? trimmed.slice('處理中 · '.length) : trimmed;
        const row = matching.find(row=>row[1] === plain);
        const pattern = !row && patternRows.find(entry=>element.matches(entry.selector)&&entry.pattern.test(trimmed));
        if (!row && !pattern) continue;
        const index = supported.indexOf(locale) + 1;
        let label = row ? row[index] : locale==='zh-Hant'?trimmed:trimmed.replace(pattern.pattern,pattern.values[index-2]);
        if (progress && row) label = ['處理中','Working','Đang xử lý','Memproses','処理中'][index-1]+' · '+label;
        if (locale!=='zh-Hant' && element.matches('#note,.work-feedback') && plain.startsWith('未完成：')) {
          const error=errorRows.find(r=>r[0]===plain.slice('未完成：'.length));
          if (error) label=['未完成：','Not completed: ','Chưa hoàn thành: ','Belum selesai: ','未完了：'][index-1]+error[index-1];
          const known=matching.find(r=>r[1]===plain.slice('未完成：'.length));
          if (known) label=['未完成：','Not completed: ','Chưa hoàn thành: ','Belum selesai: ','未完了：'][index-1]+known[index];
        }
        const translated = source.replace(trimmed,()=>label);
        localized.set(node,{source, rendered:translated});
        if (value !== translated) node.nodeValue = translated;
        // Mixed text/control labels retain their existing structure. Mark a
        // pure UI leaf with the correct pronunciation language.
        if (!element.childElementCount && row && element.lang !== locale) element.lang=locale;
      }
    }
  }
  function apply(root = document) {
    applyInterface(root);
    applyAttributes(root);
    const nodes = Array.from(root.querySelectorAll('[data-ui-key]'));
    if (root.matches && root.matches('[data-ui-key]')) nodes.unshift(root);
    for (const node of nodes) {
      const label = messages[locale][node.dataset.uiKey];
      if (typeof label !== 'string') continue;
      // Only explicitly marked UI text-only nodes may be modified.
      if (node.childElementCount) continue;
      if (node.textContent !== label) node.textContent = label;
      if (node.lang !== locale) node.lang = locale;
    }
  }
  function start() {
    const picker = document.getElementById('aom-interface-language');
    if (!picker) return;
    picker.value = locale;
    bindDialogs();
    apply();
    picker.addEventListener('change', () => {
      if (!supported.includes(picker.value)) return;
      locale = picker.value;
      try { window.localStorage.setItem(key, locale); } catch (_) {}
      apply();
    });
    // Reapply only to newly rendered, explicitly marked controls. Do not walk
    // or replace textbook content, exam questions, student input, or answers.
    const app = document.body || document.getElementById('app');
    if (app && typeof MutationObserver === 'function') {
      new MutationObserver(records => {
        for (const record of records) {
          if (record.target) {
            const element=record.target.nodeType===3?record.target.parentElement:record.target;
            // A changing status or button may update its own text in place.
            if (element && element.matches && element.matches(selectors)) applyInterface(element);
            if (element && element.matches && element.matches(attrSelectors)) applyAttributes(element);
          }
          for (const node of record.addedNodes || []) if (node.nodeType === 1) apply(node);
        }
      }).observe(app, { childList: true, characterData:true, subtree: true });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once:true});
  else start();
})();
