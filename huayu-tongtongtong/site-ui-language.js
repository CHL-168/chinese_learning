/* Original scoped UI locale support. Never translate learning content, answers, or generated texts. */
(function () {
  'use strict';
  const messages = {
  "zh-Hant": {
    "language": "介面語言",
    "scope": "目前僅翻譯網站導覽、登入與關於頁；教材與其他功能維持原語言。",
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
    "teacherAccount": "教師帳號登入"
  },
  "en": {
    "language": "Interface language",
    "scope": "Navigation, sign-in and About are translated at this stage. Learning materials and other functions keep their original language.",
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
    "teacherAccount": "Sign in as teacher"
  },
  "vi": {
    "language": "Ngôn ngữ giao diện",
    "scope": "Giai đoạn này chỉ dịch điều hướng, đăng nhập và trang giới thiệu. Tài liệu học tập và các chức năng khác giữ nguyên ngôn ngữ gốc.",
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
    "teacherAccount": "Đăng nhập bằng tài khoản giáo viên"
  },
  "id": {
    "language": "Bahasa antarmuka",
    "scope": "Pada tahap ini hanya navigasi, masuk, dan halaman Tentang yang diterjemahkan. Materi belajar dan fungsi lain tetap menggunakan bahasa aslinya.",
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
    "teacherAccount": "Masuk dengan akun guru"
  },
  "ja": {
    "language": "表示言語",
    "scope": "現在はナビゲーション、ログイン、概要ページのみ翻訳しています。教材やその他の機能は元の言語で表示されます。",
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
    "teacherAccount": "教師アカウントでログイン"
  }
};
  const supported = Object.keys(messages);
  const key = 'aom-interface-language-v1';
  let locale = 'zh-Hant';
  try { const previous = window.localStorage.getItem(key); if (supported.includes(previous)) locale = previous; } catch (_) {}
  function apply(root = document) {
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
    const app = document.getElementById('app');
    if (app && typeof MutationObserver === 'function') {
      new MutationObserver(records => {
        for (const record of records) for (const node of record.addedNodes) {
          if (node.nodeType === 1) apply(node);
        }
      }).observe(app, { childList: true, subtree: true });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once:true});
  else start();
})();
