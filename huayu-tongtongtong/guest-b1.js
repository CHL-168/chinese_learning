// Public, offline-from-private-backend educational bundle. No learner identity,
// writes, remote provider, or private storage IDs. The production classroom and
// student renderers are reused; public media resolves only from this manifest.
let publicB1Guest=null,publicB1Loading=null;
const publicB1Root='./data/guest-b1/';
// Attribution approved for this single public demonstration. Other catalogue
// entries must supply their own sourceAttribution metadata or show no citation.
const publicB1SourceAttribution=Object.freeze({author:'廖婉君',date:'無日期',title:'TBCL_4實驗教材：現代社會與科技',reviewer:'宋如瑜',publisher:'臺灣華語教育資源中心（LMIT）',url:'https://lmit.edu.tw'});
function publicB1Ready(){return !!publicB1Guest}
async function publicB1Load(){
 if(publicB1Loading)return publicB1Loading;
 publicB1Loading=fetch(publicB1Root+'lesson.json',{credentials:'omit'}).then(async r=>{
  if(!r.ok)throw Error('新版示範教材暫無法讀取。');const d=await r.json();
  if(d.title!=='現代社會與科技'||d.level!=='B1'||!Array.isArray(d.slides)||d.slides.length<1||d.slides.length>400||(!Array.isArray(d.study)||d.study.length<1||d.study.length>400||new Set(d.study.map(x=>x.studyCoverageId)).size!==d.study.length||d.reader?.learningPlan?.length!==d.study.length)||d.exam?.length!==20||!d.assets)throw Error('公開示範教材不完整。');
  for(const [id,a] of Object.entries(d.assets))if(!/^[a-f0-9-]{36}$/i.test(id)||!/^media\/[a-f0-9]{24}\.(?:png|webp|mp3|wav|ogg|m4a)$/i.test(a.path)||!['image/png','image/webp','audio/mpeg','audio/wav','audio/ogg','audio/mp4'].includes(a.mime))throw Error('公開媒體清單不符。');
  // Separate public learner aids have exact Chinese anchors. Existing material,
  // media, correct answers, and source wording are untouched.
  let taskAids={};
  try{
   const a=await fetch(publicB1Root+'learner-aids.json',{credentials:'omit'}).then(r=>r.ok?r.json():null);
   if(a?.version===1&&a.lessonTitle===d.title){
    for(const row of A(d.reader.vocab)){
     const values=a.vocab?.[row.w],context=A(d.reader.lines).find(l=>l.zh?.includes(row.w))?.zh||'';
     const reviewed=studyGlossClean(row,d.reader.lines,{context,values});
     if(reviewed)row.gloss=reviewed;
    }
    if(a.tasks&&typeof a.tasks==='object'&&!Array.isArray(a.tasks))taskAids=a.tasks;
   }
  }catch{} // a failed optional source does not block the approved original demo
  return {...d,taskAids,sourceAttribution:publicB1SourceAttribution};
 }).catch(e=>{publicB1Loading=null;throw e});
 return publicB1Loading;
}
function publicB1AssetKnown(id,mime){return publicB1Guest?.assets?.[id]?.mime.startsWith(mime)===true}
async function publicB1Asset(id,mime,signal){
 if(!publicB1AssetKnown(id,mime))throw Error('此媒體未列入公開示範。');
 const a=publicB1Guest.assets[id],r=await fetch(publicB1Root+a.path,{credentials:'omit',signal});
 if(!r.ok)throw Error('示範素材無法讀取。');const b=await r.arrayBuffer();
 if(b.byteLength!==a.bytes)throw Error('示範素材不完整。');
 return new Promise((resolve,reject)=>{const rr=new FileReader();rr.onerror=reject;rr.onload=()=>resolve(rr.result);rr.readAsDataURL(new Blob([b],{type:a.mime}));});
}
function publicB1FeatureEntry(){const feature=new URLSearchParams(location.search).get('demo-feature');return ['overview','deck','study','analysis'].includes(feature)?feature:''}
function publicB1Exit(){
 if(publicB1FeatureEntry()){window.close();status('請關閉此示範分頁，返回原本的工作台或導覽。');return;}
 publicB1Guest=null;demoExit()
}
function publicB1Back(){publicB1Menu()}
function publicB1Return(){const b=document.createElement('button');b.type='button';b.textContent='返回示範總覽';b.id='public-b1-return';b.onclick=publicB1Back;document.querySelector('#app article')?.prepend(b)}
async function publicB1Enter(){
 view('華語通通通｜新版公開示範','<p role="status">正在讀取《現代社會與科技》完整版…</p>','demo-mode');
 try{publicB1Guest=await publicB1Load();publicB1Menu();const feature=publicB1FeatureEntry();if(feature&&feature!=='overview')$('public-b1-'+feature)?.click()}
 catch(e){view('公開示範暫無法開啟','<p role="alert">'+Q(e.message)+'</p>'+button('public-demo-retry','重試新版')+button('public-demo-exit',publicB1FeatureEntry()?'關閉示範，返回原頁':'返回登入'),'demo-mode');on('public-demo-retry',publicB1Enter);on('public-demo-exit',publicB1Exit);}
}
function publicB1Menu(){
 const d=publicB1Guest;if(!d)return publicB1Enter();
 document.querySelectorAll('audio,video').forEach(a=>a.pause());
 view('現代社會與科技｜B1 完整示範','<div class="demo-banner" role="note"><p>免登入體驗，公開教材與媒體；學習紀錄只在目前分頁，不寫入正式資料。</p>'+(d.studyAudioStatus?.requiredPending?'<p role="status">新版自學部分新音檔待補，目前只播放已核對的音檔。</p>':'')+'<button id="public-demo-exit">'+(publicB1FeatureEntry()?'關閉示範，返回原頁':'返回登入')+'</button></div><section class="demo-card"><p class="kicker">TBCL 第四級｜Band B1</p><h2>'+Q(d.title)+'</h2><p id="public-b1-method-focus"><strong>構式導向教學示範</strong>｜以詞句構式在情境中的功能為重點，各單元依 3P 依序展開。</p><div id="public-b1-material-source"></div><ol>'+d.goals.map(x=>'<li>'+Q(x)+'</li>').join('')+'</ol><div class="public-b1-grid">'+[['deck','課堂簡報',d.slides.length+' 張'],['study','學生自學',d.study.length+' 組學習與情境互動'],['exam','學習評量','20 題｜閱讀 9・聽力 9・口語 2'],['analysis','TBCL 學習分析','三環節詞彙與語法點複現'],['guide','設計理念與使用說明','完整教材・TBCL・教學設計']].map(([id,name,n])=>'<button class="demo-card" id="public-b1-'+id+'"><b>'+name+'</b><span>'+n+'</span></button>').join('')+'</div></section>','demo-mode');
 const attribution=materialSourceBadge(d.sourceAttribution,'public-b1-source-dialog');if(attribution)$('public-b1-material-source')?.append(attribution);
 on('public-demo-exit',publicB1Exit);on('public-b1-deck',()=>openClassroomPresenter({slides:d.slides,guest:true}));on('public-b1-study',()=>student({kind:'study',title:d.title,level:d.level,goals:d.goals,reader:d.reader,items:d.study,taskAids:d.taskAids,sourceAttribution:d.sourceAttribution},{preview:true,guestDemo:true,onClose:publicB1Back}));
 on('public-b1-exam',async()=>{try{
  status('正在讀取九份已核准聽力音檔…');const items=await Promise.all(d.exam.map(async q=>({...q,...(q.voiceId?{audio:await publicB1Asset(q.voiceId,'audio')}:{} )})));
  student({kind:'exam',title:d.title,level:d.level,items},{preview:true,guestDemo:true,onClose:publicB1Back});publicB1Return();
 }catch(e){status(e.message||'評量素材暫無法載入。')}});
 on('public-b1-analysis',publicB1Analysis);on('public-b1-guide',publicB1Guide);
}
function publicB1Analysis(){
 const d=publicB1Guest,study=d.study.map(q=>({...q,stimulus:q.media.stimulus,material:q.media.material,options:q.media.options}));const words=d.reader.vocab.map(v=>({word:v.w})),grammar=d.reader.grammar;
 const records={slides:tbclAnalysisSources('slides',{slides:d.slides}),study:tbclAnalysisSources('study',{study}),exam:tbclAnalysisSources('exam',{exam:d.exam})};
 const keys=Object.keys(records),counts=Object.fromEntries(keys.map(k=>[k,tbclAnalysisMatch(records[k],words)]));
 view('TBCL 學習分析｜'+d.title,'<p>教材出現與練習機會，不代表學生習得。公開示範未建立學生紀錄。</p><div class="public-b1-grid"><div class="demo-card"><b>教材詞彙 '+words.length+'</b></div><div class="demo-card"><b>目標語法點 '+grammar.length+'</b></div><div class="demo-card"><b>三環節 '+d.slides.length+' 張 ／ '+d.study.length+' 組 ／ '+d.exam.length+' 題</b></div></div><h2>詞彙複現次數</h2><div id="public-b1-table"></div><h2>語法點形式線索</h2><div id="public-b1-grammar"></div>','demo-mode');publicB1Return();
 const phases={slides:'簡報',study:'自學',exam:'評量'};const build=(host,rows)=>{const table=document.createElement('table');table.className='tbcl-evidence-table';const head=document.createElement('thead'),tr=document.createElement('tr');for(const t of ['學習項目',...keys.map(k=>phases[k])]){const th=document.createElement('th');th.textContent=t;tr.append(th)}head.append(tr);table.append(head); const body=document.createElement('tbody');for(const [label,n] of rows){const row=document.createElement('tr');const th=document.createElement('th');th.textContent=label;row.append(th);n.forEach(c=>{const td=document.createElement('td');td.textContent=String(c);td.style.background=c?'#e2f0e6':'';row.append(td)});body.append(row)}table.append(body);host.append(table)};
 build($('public-b1-table'),words.map(w=>[w.word,keys.map(k=>counts[k]?.get(w.word)?.count||0)]));build($('public-b1-grammar'),grammar.map(g=>[g,keys.map(k=>tbclPatternTraces(g,records[k]).strong.length)]));
}

function publicB1Guide(){
 const d=publicB1Guest;
 view('設計理念與使用說明','<section class="demo-card"><p class="kicker">TBCL × AI × 教師專業</p><h2>從完整教材，到真正做得到的華語溝通</h2><p>教師上傳完整教材並確認級別與目標；AI 協助把既有材料轉成簡報、自學與學習評量，教師核對後才用於真實班級。</p><div class="public-b1-grid"><div class="demo-card"><h3>教｜一鍵轉化 3P 教學脈絡</h3><p>依序編排詞彙、句型與篇章，無縫銜接呈現、練習與運用。</p></div><div class="demo-card"><h3>學｜隨時啟動情境式自學</h3><p>整合教材示範、語音與即時練習，自主掌控選段與回顧進度。</p></div><div class="demo-card"><h3>評｜精準對標 TBCL 評量</h3><p>貼合TOCFL題型設計單元檢核，真實反映學習者能力表現。</p></div><div class="demo-card"><h3>析｜看見教材與習得的落差</h3><p>追蹤詞彙複現率與形式線索，支持教師依據實證修訂教學。</p></div></div><h3>本課 Can-do 目標</h3><ol>'+d.goals.map(g=>'<li>'+Q(g)+'</li>').join('')+'</ol><details><summary>使用說明</summary><p>返回總覽，選擇課堂簡報、學生自學、20 題評量或 TBCL 學習分析。簡報可依教學內容、詞彙／結構組別與 3P 階段跳轉，或逐頁操作；自學依類別選擇學習與練習；評量可在本分頁試答並核對閱讀、聽力答案。口語錄音不會交給教師，關閉分頁後不儲存。</p></details></section>','demo-mode');publicB1Return();
}
