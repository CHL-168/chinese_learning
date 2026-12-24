/* Original scoped UI locale support. Never translate learning content, answers, or generated texts. */
(function () {
  'use strict';
  const messages = {
  "zh-Hant": {
    "language": "介面語言",
    "scope": "介面提供五語導覽與核心操作；教材、試題、教師自訂內容及尚未翻譯的進階訊息保留原文。",
    "tagline": "一份教材，串起教與學",
    "footer": "以教學目標串連備課、自學與評量",
    "about": "關於與資料來源",
    "home": "返回平台",
    "title": "關於華語通通通",
    "creditHeading": "開發單位署名（擬）",
    "credit": "國立中正大學語言學研究所（正式署名仍待開發團隊確認；不代表官方認證或背書）。",
    "purposeHeading": "平台用途",
    "purpose": "教師提供教材並設定程度，AI 協助設計簡報、自學與評量；教師可審閱、修訂及核准。此處的模擬評量並非華測會官方試題。",
    "tbclHeading": "TBCL 資料來源與使用",
    "tbcl": "本平台載入國家教育研究院《TBCL華語文詞表2026修訂版》主詞表第 1–5 級及《臺灣華語文能力基準語法點表》（112-01-04）。原站列明兩項資料採 CC BY 授權。本站將資料轉為機讀 JSON，保留原序號等資訊，未納入詞綴與延伸詞附錄；不代表所有原始資源都採同一授權。詞彙與語法點用於級別檢核、補充建議、活動設計與分析。",
    "source": "國教院資料下載與授權",
    "notice": "2026 詞表修訂公告",
    "tocfl": "華語文能力測驗官方網站",
    "privacyHeading": "教材權利與資料隱私",
    "privacy": "教師應確認教材及上傳媒體有權使用。練習作答、錄音與成績屬學習紀錄，須由獲授權的學生與教師依班級權限使用；匿名即時問答請勿填入可辨識個人的資訊。完整保存、刪除與聯絡政策仍待正式公布，本頁不取代法律聲明。",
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
    "forwardOnly": "確認本題後不能回頭修改；交卷後才能看回饋。已確認的題目會儲存，下次可接續。",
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
    "listenPrompt": "播放／重聽"
  },
  "en": {
    "language": "Interface language",
    "scope": "Five-language navigation and core controls. Materials, questions, teacher-entered content and untranslated advanced messages keep their original language.",
    "tagline": "One set of materials, connecting teaching and learning",
    "footer": "Connect lesson planning, self-study and assessment through learning goals",
    "about": "About & sources",
    "home": "Return to platform",
    "title": "About All-in-One Mandarin",
    "creditHeading": "Proposed development credit",
    "credit": "Graduate Institute of Linguistics, National Chung Cheng University (formal attribution remains subject to team confirmation; no official certification or endorsement is implied).",
    "purposeHeading": "Purpose",
    "purpose": "Teachers provide materials and select the level. AI assists in designing slides, self-study and assessment; teachers can review, revise and approve them. Practice assessments are not official TOCFL test items.",
    "tbclHeading": "TBCL data and use",
    "tbcl": "This platform loads levels 1–5 of NAER’s TBCL Chinese Word List, 2026 revision, and the TBCL Grammar Points List (2023-01-04). The source lists both resources under CC BY. The platform converts the data into machine-readable JSON, retaining entry numbers and related information; the affix and extended-word appendices are excluded. Other resources may have different terms. The lists support level checks, suggestions, activity design and analysis.",
    "source": "NAER downloads and licensing",
    "notice": "2026 word list revision announcement",
    "tocfl": "Official TOCFL website",
    "privacyHeading": "Material rights and privacy",
    "privacy": "Teachers should ensure they have permission to use materials and uploaded media. Practice answers, recordings and scores are learning records and should be accessed only by authorized learners and teachers within the class. Do not enter personally identifiable information in anonymous live responses. Full retention, deletion and contact policies await formal publication; this page is not a substitute for a legal notice.",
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
    "forwardOnly": "Once you confirm this answer, you cannot go back and change it. Feedback is available after submission. Confirmed answers are saved so you can resume later.",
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
    "listenPrompt": "Play / replay"
  },
  "vi": {
    "language": "Ngôn ngữ giao diện",
    "scope": "Điều hướng và thao tác chính có năm ngôn ngữ. Tài liệu, câu hỏi, nội dung giáo viên nhập và thông báo nâng cao chưa dịch giữ nguyên bản.",
    "tagline": "Một bộ tài liệu, kết nối việc dạy và học",
    "footer": "Kết nối soạn bài, tự học và đánh giá theo mục tiêu học tập",
    "about": "Giới thiệu và nguồn dữ liệu",
    "home": "Quay lại nền tảng",
    "title": "Giới thiệu All-in-One Mandarin",
    "creditHeading": "Ghi công đơn vị phát triển (dự kiến)",
    "credit": "Viện Ngôn ngữ học, Đại học Quốc lập Trung Chính (ghi công chính thức còn chờ xác nhận; không hàm ý chứng nhận hay bảo trợ chính thức).",
    "purposeHeading": "Mục đích",
    "purpose": "Giáo viên cung cấp tài liệu và xác định trình độ. AI hỗ trợ thiết kế bài trình chiếu, tự học và đánh giá; giáo viên có thể xem xét, chỉnh sửa và phê duyệt. Bài đánh giá mô phỏng không phải đề thi TOCFL chính thức.",
    "tbclHeading": "Nguồn và cách sử dụng TBCL",
    "tbcl": "Nền tảng sử dụng danh mục từ vựng TBCL bản sửa đổi 2026 (cấp 1–5) và bảng điểm ngữ pháp TBCL (04/01/2023) của NAER. Nguồn công bố hai tài nguyên này theo CC BY. Dữ liệu được chuyển thành JSON, giữ số mục và thông tin liên quan, không gồm phụ lục phụ tố và từ mở rộng. Các tài nguyên khác có thể có điều khoản khác. Danh mục hỗ trợ kiểm tra trình độ, gợi ý bổ sung, thiết kế hoạt động và phân tích.",
    "source": "Tải dữ liệu và giấy phép NAER",
    "notice": "Thông báo sửa đổi danh mục từ 2026",
    "tocfl": "Trang TOCFL chính thức",
    "privacyHeading": "Quyền sử dụng tài liệu và quyền riêng tư",
    "privacy": "Giáo viên cần xác nhận quyền sử dụng tài liệu và phương tiện đã tải lên. Câu trả lời, bản ghi âm và điểm số là hồ sơ học tập; chỉ học viên và giáo viên được cấp quyền trong lớp nên truy cập. Không nhập thông tin nhận dạng cá nhân khi trả lời trực tiếp ẩn danh. Chính sách lưu giữ, xóa và liên hệ đầy đủ chưa được công bố chính thức; trang này không thay thế thông báo pháp lý.",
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
    "forwardOnly": "Sau khi xác nhận, bạn không thể quay lại sửa câu trả lời. Bạn xem phản hồi sau khi nộp bài. Câu đã xác nhận được lưu để lần sau làm tiếp.",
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
    "listenPrompt": "Phát / nghe lại"
  },
  "id": {
    "language": "Bahasa antarmuka",
    "scope": "Navigasi dan kontrol utama tersedia dalam lima bahasa. Materi, soal, konten guru, dan pesan lanjutan yang belum diterjemahkan tetap dalam bahasa asli.",
    "tagline": "Satu set materi, menghubungkan pengajaran dan pembelajaran",
    "footer": "Hubungkan persiapan pelajaran, belajar mandiri, dan penilaian dengan tujuan belajar",
    "about": "Tentang & sumber",
    "home": "Kembali ke platform",
    "title": "Tentang All-in-One Mandarin",
    "creditHeading": "Kredit unit pengembang (usulan)",
    "credit": "Institut Pascasarjana Linguistik, National Chung Cheng University (atribusi resmi masih menunggu konfirmasi tim; tidak menyiratkan sertifikasi atau dukungan resmi).",
    "purposeHeading": "Tujuan",
    "purpose": "Guru menyediakan materi dan memilih tingkat. AI membantu merancang slide, belajar mandiri, dan penilaian; guru dapat meninjau, merevisi, dan menyetujuinya. Penilaian simulasi bukan soal resmi TOCFL.",
    "tbclHeading": "Data dan penggunaan TBCL",
    "tbcl": "Platform memuat daftar kosakata TBCL revisi 2026 tingkat 1–5 dan daftar tata bahasa TBCL (4 Januari 2023) dari NAER. Sumber mencantumkan lisensi CC BY untuk keduanya. Data dikonversi ke JSON dengan mempertahankan nomor entri dan informasi terkait, tanpa lampiran afiks dan kosakata tambahan. Sumber lain mungkin memiliki ketentuan berbeda. Daftar digunakan untuk pemeriksaan tingkat, saran, desain kegiatan, dan analisis.",
    "source": "Unduhan dan lisensi NAER",
    "notice": "Pengumuman revisi kosakata 2026",
    "tocfl": "Situs resmi TOCFL",
    "privacyHeading": "Hak materi dan privasi",
    "privacy": "Guru perlu memastikan izin penggunaan materi dan media yang diunggah. Jawaban latihan, rekaman, dan nilai adalah catatan pembelajaran; akses seharusnya hanya bagi siswa dan guru yang berwenang di kelas. Jangan masukkan informasi identitas pribadi dalam tanggapan langsung anonim. Kebijakan retensi, penghapusan, dan kontak lengkap belum diterbitkan resmi; halaman ini bukan pengganti pemberitahuan hukum.",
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
    "forwardOnly": "Setelah mengonfirmasi jawaban, Anda tidak dapat kembali untuk mengubahnya. Umpan balik tersedia setelah pengumpulan. Jawaban yang dikonfirmasi disimpan agar dapat dilanjutkan nanti.",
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
    "listenPrompt": "Putar / putar ulang"
  },
  "ja": {
    "language": "表示言語",
    "scope": "ナビゲーションと主要操作は5言語対応です。教材・問題・教師の入力内容・未翻訳の詳細メッセージは原文表示です。",
    "tagline": "一つの教材で、教えることと学ぶことをつなぐ",
    "footer": "学習目標に沿って授業準備・自習・評価をつなぐ",
    "about": "概要・資料出典",
    "home": "プラットフォームに戻る",
    "title": "All-in-One Mandarin について",
    "creditHeading": "開発組織の表記（案）",
    "credit": "国立中正大学 言語学研究所（正式な表記は開発チームの確認待ち。公的認定・推奨を示すものではありません）。",
    "purposeHeading": "目的",
    "purpose": "教師が教材を用意し、レベルを指定します。AI がスライド、自習、評価の設計を支援し、教師が確認・修正・承認できます。模擬評価は TOCFL の公式問題ではありません。",
    "tbclHeading": "TBCL データの出典と利用",
    "tbcl": "本サイトは国家教育研究院の TBCL 中国語語彙表2026改訂版の第1〜5級と TBCL 文法項目表（2023年1月4日）を使用しています。出典サイトでは両資料を CC BY としています。項目番号などを保持して機械可読の JSON に変換し、接辞・拡張語彙の付録を除外しています。他の資料には異なる利用条件があり得ます。レベル確認、補足提案、活動設計、分析に活用します。",
    "source": "国家教育研究院 ダウンロード・利用条件",
    "notice": "語彙表2026改訂のお知らせ",
    "tocfl": "TOCFL 公式サイト",
    "privacyHeading": "教材の権利とプライバシー",
    "privacy": "教師は教材とアップロードしたメディアの利用権限を確認してください。練習の回答・録音・成績は学習記録であり、授業の権限を持つ学習者と教師のみが利用すべきです。匿名のリアルタイム回答に個人を特定できる情報を入力しないでください。保存期間、削除、連絡先に関する正式な方針は未公表です。本ページは法的通知に代わるものではありません。",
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
    "forwardOnly": "回答を確定すると前に戻って変更できません。提出後にフィードバックを確認できます。確定済みの回答は保存され、次回続けられます。",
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
    "listenPrompt": "再生・再聴取"
  }
};
  const supported = Object.keys(messages);
  // Selector- and source-specific operational strings; no text scanning in learning
  // content or user-entered fields. Match only direct text nodes of known UI elements.
  const interfaceRows = [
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
    "分享學生版簡報",
    "Share student slides",
    "Chia sẻ slide cho học viên",
    "Bagikan slide siswa",
    "学習者用スライドを共有"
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
    "#study-learner-preview",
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
    "生成課堂評量草稿",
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
    "#q20-stop,#study-stop",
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
    "查看成績與評語",
    "View scores and feedback",
    "Xem điểm và nhận xét",
    "Lihat nilai dan komentar",
    "成績と講評を見る"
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
    ".navjump a[href=\"#prepare\"] b",
    "教師備課",
    "Lesson preparation",
    "Soạn bài",
    "Persiapan pelajaran",
    "授業準備"
  ],
  [
    ".navjump a[href=\"#history\"] b",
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
    "授課時間與教學策略",
    "Duration and teaching strategy",
    "Thời lượng và chiến lược dạy",
    "Durasi dan strategi mengajar",
    "授業時間・指導方針"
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
    "時間與策略",
    "Time and strategy",
    "Thời gian và chiến lược",
    "Waktu dan strategi",
    "時間・方針"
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
    "下一步：時間與策略 →",
    "Next: time and strategy →",
    "Tiếp: thời gian và chiến lược →",
    "Lanjut: waktu dan strategi →",
    "次へ：時間・方針 →"
  ],
  [
    "[data-prep-next=\"3\"]",
    "← 上一步：時間與策略",
    "← Previous: time and strategy",
    "← Trước: thời gian và chiến lược",
    "← Sebelumnya: waktu dan strategi",
    "← 前へ：時間・方針"
  ],
  [
    "[data-prep-next=\"4\"]",
    "確認課程流程與時間 → 教案與簡報",
    "Confirm schedule → plan and slides",
    "Xác nhận lịch → giáo án và slide",
    "Konfirmasi jadwal → rencana dan slide",
    "進行・時間確定 → 授業案・スライド"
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
    "已暫存至教材庫。下次請點「繼續備課」；這份草稿未核准，也未發放。",
    "Draft saved to material library. Choose Continue planning next time. Not approved or released.",
    "Đã lưu bản nháp vào kho tài liệu. Chọn tiếp tục soạn bài lần sau. Chưa duyệt hay giao.",
    "Draf tersimpan di pustaka. Pilih lanjutkan persiapan lain kali. Belum disetujui atau dirilis.",
    "教材庫に下書きを保存しました。次回は授業準備を続けてください。未承認・未公開です。"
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
  ]
];

  const key = 'aom-interface-language-v1';
  let locale = 'zh-Hant';
  try { const previous = window.localStorage.getItem(key); if (supported.includes(previous)) locale = previous; } catch (_) {}
  const patternRows = [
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
  ]
].map(([selector,pattern,...values])=>({selector,pattern:new RegExp(pattern,'u'),values}));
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
        const translated = source.replace(trimmed,()=>label);
        localized.set(node,{source, rendered:translated});
        if (value !== translated) node.nodeValue = translated;
        // Mixed text/control labels retain their existing structure. Mark a
        // pure UI leaf with the correct pronunciation language.
        if (!element.childElementCount && element.lang !== locale) element.lang=locale;
      }
    }
  }
  function apply(root = document) {
    applyInterface(root);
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
          }
          for (const node of record.addedNodes || []) if (node.nodeType === 1) apply(node);
        }
      }).observe(app, { childList: true, characterData:true, subtree: true });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once:true});
  else start();
})();
