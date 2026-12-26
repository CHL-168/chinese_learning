const fs = require('node:fs');
const assert = require('node:assert/strict');
// This one-time migration requires the immutable original 105-page export.
// Never treat the already rebuilt current lesson as the original.
const originalPath=process.env.HUAYU_R2_ORIGINAL_LESSON;
assert(originalPath,'Set HUAYU_R2_ORIGINAL_LESSON to the original public 105-page lesson');
const d=JSON.parse(fs.readFileSync(originalPath,'utf8'));
assert.equal(d.slides.length,105);
assert.equal(d.reader.lines.length,12);
assert(d.slides[40].lessonTiming?.phase?.includes('不論'));
const S = d.slides;
const plans=d.reader.learningPlan;
const old=n=>S[n-1];
const slides=[],oldPageMap={},groups=[],studyMapping=[];
const stages={P1:'呈現',P2:'練習',P3:'產出'};
const lookup=new Map();for(const s of S){for(const item of s.questions||[]){if(item.promptTr)lookup.set(item.prompt,{tr:item.promptTr,py:item.promptPy||''});if(item.answerTr)lookup.set(item.answer,{tr:item.answerTr,py:item.answerPy||''});}for(const l of s.lines||[]){if(l.tr)lookup.set(l.zh,{tr:l.tr,py:l.py||''});}}for(const l of d.reader.lines){if(l.tr)lookup.set(l.zh,{tr:l.tr,py:l.py||''});}const q=(prompt,answer,answerTr='',promptTr='')=>({prompt,answer,promptTr:promptTr||lookup.get(prompt)?.tr||'',answerTr:answerTr||lookup.get(answer)?.tr||'',promptPy:lookup.get(prompt)?.py||'',answerPy:lookup.get(answer)?.py||''});
const line=(zh)=>({sp:'',zh,py:'',tr:'',g:''});
function add(plan,phase,opts,sourcePages=[]){
 const {imagePage,questions=[],lines=[],title,task,body='',sourceLesson=false,goalIndex=1,...extra}=opts;
 const source=sourcePages.length? old(sourcePages[0]):old(imagePage||41);
 const p=plan.kind==='structure'?'句型與構式':'篇章與表達';
 const key=plan.kind==='structure'?plan.id:'text-full';
 let timing={method:'溝通型',phase:p+'｜'+(plan.kind==='structure'?plan.pattern:'現代社會與科技（整篇課文）')+'・'+stages[phase],phaseId:plan.kind==='structure'?'ppp-form':'ppp-text',groupKey:key,groupLabel:plan.kind==='structure'?plan.pattern:'現代社會與科技（整篇課文）',pppStage:phase,minutes:phase==='P1'?3:4,goalIndex,goalRef:d.goals[goalIndex]||source.lessonTiming?.goalRef||'',ruleRevision:3,coverageRevision:1};
 if(extra.sourceCoverage?.refs)Object.assign(timing,{coverageKind:'source-practice',coveragePracticeKeys:extra.sourceCoverage.refs.map(r=>r.id)});
 const picture=imagePage?old(imagePage):null;
 const s={title,studentTitle:title,body,studentTask:task,sceneDescription:picture?.sceneDescription||'',sceneRequired:!!picture?.imageId,questions,lines,vocab:[],lessonTiming:timing,sourceLesson,alt:picture?.alt||'',objective:'',hidePrompts:false,stage:'',...extra};
 if(picture?.imageId)s.imageId=picture.imageId;
 slides.push(s); const n=slides.length;
 sourcePages.forEach(i=>{(oldPageMap[i]??=[]).push(n)});
 return n;
}
const specifications=[
{
  key: 'structure-1-1aj1gkk', source:[41,42,43,44], rolePages:[83,84],
  title:'不同情況，習慣不變', p1img:43, p2img:43,p3img:44,
  p1task:'觀察同一人在咖啡館工作、休息的兩格圖，聽老師示範如何說明不同情況下相同的做法。',
  p1:[q('這個人在咖啡館一定要工作才會使用科技工具嗎？','不論是在咖啡館工作還是休息，她都會使用科技工具。','Whether she is working or resting in the café, she uses technology.','Does she use technology only while working in the café?'),q('老師換一個說法，說明她長期維持的習慣。','不論是在咖啡館工作還是休息，她總是帶著自己的電子設備。','Whether working or resting at the café, she always brings her own electronic devices.')],
  p2task:'看同一人在咖啡館工作、休息的兩個情況，說明哪些做法沒有改變；分別用「不論……都……」及「不論……總是……」。',
  p2:[q('工作時使用筆電、休息時使用手機。這兩種情況有什麼共同的做法？','不論是工作還是休息，她都會使用電子設備。'),q('兩個情況下她如何利用網路？請用「不論……總是……」說明。','不論是用筆電工作還是用手機休息，她總是利用網路取得需要的資訊。')],
  p3task:'先看室內與戶外學習的情境，用目標結構描述保持不變的學習習慣；再說你自己的習慣。',
  p3:[q('左圖與右圖的地點不同，但有哪些共同的學習習慣？','不論是在家還是在戶外，他們都會安排時間學習。'),q('回想你自己在不同地點或時間的學習習慣，請說出一件總是會做的事。','不論是平日還是假日，我總是安排一些時間複習中文。')],
  role:[ '不論……都……／不論……總是……','不論工作多忙，我都會安排時間出門走走。']
},
{
  key:'structure-2-1151n9l',source:[45,46,47,50],rolePages:[48,49], title:'描述同時發展的變化',p1img:47,p2img:47,p3img:50,
  p1task:'觀察同一城市前後的街道，聽老師用「隨著……」示範連結兩項一起發展的變化。',
  p1:[q('比較左右兩張城市街道圖，人口、建築有什麼變化？','隨著人口增加，城市裡的高樓也越來越多。')],
  p2task:'觀察同一城市前後的街道，依序描述人口、建築、交通的變化。每次用「隨著……」連結兩項變化。',
  p2:[q('人口變多後，街道有什麼變化？','隨著人口增加，街道上的車輛越來越多。'),q('城市裡高樓和車輛都變多了，交通情況有什麼改變？','隨著城市發展，交通也變得越來越擁擠。')],
  p3task:'先看科技普及後圖中不同人的生活活動，想像普及前後的改變，再從個人生活舉例，使用「隨著……」。',
  p3:[q('觀察學生、工作者或長者的科技使用，選一種情境並描述變化。','隨著網路技術的進步，學生越來越常利用網路查找學習資料。'),q('你自己的學習、工作或與家人聯絡的方式有哪些改變？','隨著智慧型手機越來越普及，我更常和家人視訊。')]
},
{
  key:'structure-3-103f0bx',source:[51,52,53,56],rolePages:[54,55],title:'有條理地說明步驟',p1img:53,p2img:53,p3img:56,
  p1task:'觀察做菜的上下兩格，聽老師用「首先……，其次……」示範如何安排先後步驟。',
  p1:[q('看圖，做菜要先準備什麼，準備好之後又要做什麼？','首先，準備好所有需要的食材和工具；其次，按照食譜一步一步地烹煮。')],
  p2task:'沿用同一幅做菜圖，從備料、烹煮兩個階段依序說明；每次以「首先……，其次……」給同伴清楚的步驟。',
  p2:[q('上圖準備食材的階段：洗菜以後，還要做什麼？請說兩個步驟。','首先，把蔬菜洗乾淨；其次，把需要的蔬菜切好。'),q('下圖開始烹煮的階段：有了食譜和鍋子，要怎麼進行？','首先，按照食譜確認食材的用量；其次，把食材放進鍋裡烹煮。'),q('把備料和烹煮兩個階段連起來，向第一次做菜的人交代做法。','首先，準備食材和廚具；其次，照食譜完成烹煮。')],
  p3task:'先觀察面試與整理行李的圖，選一個場合向同伴說明準備步驟；再描述你自己準備一件事的步驟。',
  p3:[q('左圖的人在準備面試，右圖的人要旅行。選一圖，說出兩個準備步驟。','準備旅行時，首先，要確認行程和天氣；其次，要把衣物和需要的用品放進行李箱。'),q('回想你近期要做的一件事，向同伴說明你要先做什麼，再做什麼。','準備中文報告時，首先，我會先查資料；其次，我會整理重點並練習口頭報告。')]
},
{
  key:'structure-4-1dhhr0u',source:[57,58,59,62],rolePages:[60,61],title:'從一般情況說到更進一步的例子',p1img:59,p2img:59,p3img:62,
  p1task:'看教師錄製影片、學生在家觀看的圖，聽老師先說一般用途，再用「甚至」補充更進一步的用途。',
  p1:[q('網路上的教學影片能讓學生怎麼學習？如果不用到教室，也能聽到老師的課嗎？','學生可以利用網路學習，甚至不用到教室也能聽到老師的課。')],
  p2task:'仍看同一幅錄製及觀看教學影片的圖，從一般使用到更進一步的可能性，依序提出兩個例子。',
  p2:[q('學生想複習上課的內容，網路影片能怎麼幫忙？如果一次沒聽懂呢？','學生可以利用教學影片複習，甚至可以把不懂的部分再看好幾次。'),q('老師想把自己的課程傳給更多人。原本只有教室裡的人能聽，現在還可以怎麼樣？','老師可以錄製教學影片，甚至能分享給沒有到教室的學生。')],
  p3task:'先選圖中的工作者、長者或學生，說一般的科技用途，再說更進一步的例子；再分享個人經驗。',
  p3:[q('觀察圖中的長者與手機視訊。科技除了讓他們能聯絡家人，還能提供什麼進一步的便利？','科技讓長者可以和家人聯絡，甚至在家也能看見遠方親人的樣子。'),q('分享你的經驗：先說科技的常見用途，再舉一個讓你覺得很特別的用途。','我可以用手機查學習資料，甚至能和住在不同國家的同學一起上課。')]
},
{
  key:'structure-5-17uyi4k',source:[63,64,65,68],rolePages:[66,67],title:'從不同人的角度說明需要',p1img:65,p2img:65,p3img:68,
  p1task:'觀察學生與長者各自使用裝置，聽老師以「對……來說」示範兩種生活需要。',
  p1:[q('兩人都用科技，學生和長者最需要的功能一定相同嗎？','對學生來說，查資料和看課程很重要；對長者來說，方便地與家人聯絡也很重要。')],
  p2task:'沿用同一幅圖，先站在學生的角度，再站在長者的角度，用「對……來說」說明需求與可能的困難。',
  p2:[q('圖中的學生在看課程、查資料。哪一項裝置功能對他最有幫助？','對學生來說，能隨時查資料和觀看課程最有幫助。'),q('旁邊的長者正在操作手機。如果要使他容易使用，什麼最重要？','對長者來說，容易看清楚、操作簡單的手機功能比較重要。')],
  p3task:'先比較圖中學生、工作者和長者對科技的需求，再從自己或家人的角度，表達科技的便利和限制。',
  p3:[q('觀察工作者用電腦和同事開會、長者用手機視訊，兩人的需要有何不同？','對工作者來說，快速和同事溝通很重要；對長者來說，方便聯絡家人很重要。'),q('對你自己或一位家人來說，哪一項科技工具最有幫助？為什麼？','對我來說，手機辭典很有用，因為我可以隨時查不懂的中文詞語。')]
},
{
  key:'structure-6-drcd6f',source:[69,70,71,74],rolePages:[72,73],title:'根據前文形成總結',p1img:71,p2img:71,p3img:74,
  p1task:'觀察辦公室情境，聽老師先說兩項具體情況，再用「總之」把訊息收束成一個總結。',
  p1:[q('工作者可用電腦快速開會，但桌上仍有大量文件。說完兩項情況，怎麼用一句話總結？','電腦讓開會更方便，但大家還是需要處理很多文件。總之，科技帶來便利，也需要合理安排工作。')],
  p2task:'沿用同一辦公室圖，以兩項觀察或原因支持一個「總之」結論。先說資訊，再給結論。',
  p2:[q('圖中的電腦和文件呈現哪些工作便利與負擔？請先說兩項觀察，再總結。','電腦可以讓同事遠距開會，桌上大量的文件又讓工作者感到壓力。總之，科技提高溝通效率，但不能代替良好的工作安排。'),q('如果同事要一起處理桌上的工作，他們可怎麼利用科技又避免壓力？先說兩個做法，再用「總之」收束。','他們可以利用網路分享文件，也可以先分配工作並安排休息。總之，要合理運用科技和時間，才能減少工作壓力。')],
  p3task:'先就圖中至少兩種科技用途與可能的挑戰表示觀點，再用「總之」收束；最後連結自身使用經驗。',
  p3:[q('觀察學生、工作者、長者的科技用途，先描述其中兩種，再提出總結。','學生可以用電腦查資料，工作者能線上開會，長者也可用手機聯絡家人。總之，科技讓不同人的生活更加便利。'),q('說明你日常使用科技的兩項便利或困擾，再提出一項總結或建議。','手機讓我查字很方便，但通知也常讓我分心。總之，我應該在需要的時候使用手機。')]
},
{
  key:'structure-7-1c7ridl',source:[75,76,77,80],rolePages:[78,79],title:'從原因推導結果',p1img:75,p2img:77,p3img:80,
  p1task:'觀察圖書館的學習情境，聽老師用「因此」連結具體原因與合理結果。',
  p1:[q('學生可以透過電腦和手機連上課程，這為什麼使學習更方便？','學生能利用電腦和手機隨時查找資料、觀看課程，因此，學習變得更方便。')],
  p2task:'沿用同一幅圖書館圖，依據不同人物的科技用途，分別說明原因、再用「因此」說明結果。',
  p2:[q('圖中學生能利用筆電查找資料，這對準備報告有什麼幫助？','學生可以用筆電很快找到資料，因此，準備報告變得更有效率。'),q('旁邊的同伴可以使用手機與遠端同學討論，這對小組合作有什麼幫助？','同學可以利用手機與別人討論，因此，不在同一個地方也能一起完成作業。')],
  p3task:'先選圖中的一個人物，用具體科技用途說明原因和結果；再就自己生活的例子說明。',
  p3:[q('觀察工作者用電腦開會、長者和家人視訊的情境，選一個說明科技用途與結果。','長者可以透過手機和遠方的家人視訊，因此，即使不常見面也能保持聯絡。'),q('分享你生活中一個具體科技用途，說明它造成的結果。','我可以用網路查詢交通時間，因此，出門時比較容易安排路線。')]
},
{
  key:'structure-8-ppxary',source:[81,82,85],rolePages:[],title:'比較兩種做法的差異',p1img:82,p2img:82,p3img:85,
  p1task:'觀察兩人用手機和筆電觀看同一教學影片，聽老師示範以「跟／和……比起來」表達兩種裝置的差異。',
  p1:[q('比較兩人正在使用的裝置：哪種裝置的畫面比較大？','跟手機比起來，筆電的畫面比較大。')],
  p2task:'看同一個教學影片在手機和筆電上的情境。先比較使用同一用途的兩個工具，再從相反方向比較。',
  p2:[q('看較長的學習影片時，筆電比手機有哪些優點？','跟手機比起來，筆電的螢幕比較大，看較長的教學影片比較舒服。'),q('換個方向。出門時想看影片，手機和筆電比起來有什麼便利？','跟筆電比起來，手機比較小，帶出門時比較方便。')],
  p3task:'先依圖比較紙本學習與利用電腦的學習方式，再對照你自己以前和現在的生活。',
  p3:[q('圖中左邊紙本學習與右邊使用筆電學習，取得資料的方式有何不同？','跟以前使用紙本資料比起來，現在用筆電可以更快查找資料。'),q('跟自己以前比起來，你目前的學習或工作方法有哪些具體變化？','跟我以前比起來，我現在會在網路上查字，也常用線上課程複習。')]
}
];
const roleAnswers={
  '20':'不論是平日還是假日，我都會安排時間運動。','21':'不論工作多忙，我都會安排時間出門旅行。','22':'不論排隊的人有多少，我都願意等一等。',
  '23':'隨著電子產品越來越普及，孩子使用電子產品的時間也變長了。','24':'隨著行動付款越來越普及，人們也越來越常用手機付錢。','25':'隨著人們越來越重視環境保護，越來越多人會自己準備購物袋或餐具。',
  '26':'首先，我學了中文發音；其次，我開始練習常用的生活對話。','27':'首先，你可以確定時間和地點；其次，你可以邀請朋友並準備蛋糕。','28':'首先，把番茄切好並打好蛋；其次，把它們放進鍋裡炒熟。',
  '29':'我已經複習了課本，甚至還做了許多以前的練習題。','30':'這支手機可以拍照和錄影，甚至還能直接翻譯不同語言。','31':'他們的麵包非常受歡迎，甚至有客人從很遠的地方來買。',
  '32':'對我來說，自助旅行比較自由，可以自己安排想去的地方。','33':'對我來說，一開始學開車不容易','34':'對一些年輕人來說，在外租房子能讓生活比較獨立。',
  '35':'我考慮過家裡的負擔和未來的安排，也希望離家人近一點。總之，我決定先在國內繼續學習。','36':'你可以先想自己喜歡什麼，再了解每個科系的課程和未來發展。總之，選適合自己的科系比較重要。','37':'你可以先安排好工作時間，也記得讓自己休息。總之，適時放鬆才能保持效率。',
  '38':'這部電影的故事很吸引人，演員也表現得很好，因此，得到不少觀眾的肯定。','39':'他在大學時就累積了工作經驗，因此，畢業後很快就找到工作。','40':'我每天都練習聽力和口說，也常找台灣朋友聊天，因此，進步得很快。'
};
const sourceOriginalRows=[];
for(const spec of specifications){
 const plan=plans.find(x=>x.id===spec.key);const start=slides.length+1;
 add(plan,'P1',{title:spec.title,task:spec.p1task,imagePage:spec.p1img,questions:spec.p1,activityRole:'teacher-model',goalIndex:0},spec.source.slice(0,spec.source.length===4?2:1));
 add(plan,'P2',{title:'情境練習',task:spec.p2task,imagePage:spec.p2img,questions:spec.p2,activityRole:'same-scene-practice',goalIndex:0},[spec.source.at(-2)]);
 // Preserve all original role exercises and exact source text; one numbered exercise
 // on each actual slide, and no falsely labeled comparison-structure question.
 for(const n of spec.rolePages){
  const prev=old(n);const refs=prev.sourceCoverage.refs;
  for(let k=0;k<refs.length;k++){
   const items=prev.lines.slice(k*3,k*3+3);
   const no=Number(items[0].zh.match(/^\d+/)?.[0]||k+1);
   const answer=roleAnswers[refs[k].id.split('-').at(-1)];
   assert(answer,refs[k].id);
   const pattern=spec.key===specifications[0].key?'不論……都……／不論……總是……':plan.pattern;
   add(plan,'P2',{title:'角色對話練習',task:'第 '+no+' 題｜請扮演角色 B，使用「'+pattern+'」完成對話。',lines:items,questions:[q('角色 B 的參考說法（學生回答後再揭示）',answer)],exerciseNumber:no,activityRole:'source-role-practice',sourceCoverage:{...prev.sourceCoverage,refs:[refs[k]]}},[n]);
   sourceOriginalRows.push(...items);
  }
 }
 add(plan,'P3',{title:'情境任務',task:spec.p3task,imagePage:spec.p3img,questions:spec.p3,activityRole:'transfer',goalIndex:1},[spec.source.at(-1)]);
 const end=slides.length;
 groups.push({...plan,title:spec.title,groupKey:plan.id,slidePages:Array.from({length:end-start+1},(_,i)=>start+i),practicePrompt:spec.p2[0].prompt});
 const prevStudy=d.study.find(x=>x.studyCoverageId===plan.id);
 const oldPrompt=prevStudy?.media?.cycleVoice?.m0q?.base||plan.practicePrompt;
 const sameQuestion=oldPrompt===spec.p2[0].prompt;
 const sameAsset=prevStudy?.media?.imageId===old(spec.p2img).imageId;
 const sameAnswer=prevStudy?.media?.cycleVoice?.m0a?.base===spec.p2[0].answer;
 studyMapping.push({kind:'structure',id:plan.id,oldStudyId:plan.id,oldMediaUnchanged:true,compatibleFirstCycle:sameQuestion&&sameAsset&&sameAnswer,requiresAudioRegenerationForChangedQuestions:true,classroomPracticePrompt:spec.p2[0].prompt,classroomImage:old(spec.p2img).imageId,classroomParallelImage:old(spec.p3img).imageId,oldPracticePrompt:oldPrompt,note:'自學舊音檔必須與原文完全一致才可重用，勿假設新提示對應既存音訊。'});
}
// The entire 4-paragraph article is learned as a single teaching group.
const textPlans=plans.filter(x=>x.kind==='text'), textPlan=textPlans[0], article=d.reader.lines;
assert.equal(article.length,12);
const articleRows=article.map(({sp,zh,py,tr})=>({sp,zh,py,tr,g:''}));
const indices=[0,1,2,3,4,5,6,7,8,9,10,11];
const fullStart=add(textPlan,'P1',{title:'完整課文',task:'先閱讀完整課文。注意作者先介紹科技，再比較便利與挑戰，最後提出使用科技的建議。',lines:articleRows,sourceLesson:true,paragraphs:[[0,1,2],[3,4,5],[6,7,8],[9,10,11]],sourceLineIndices:indices,activityRole:'whole-text-reading',goalIndex:1},[86,89,92,95]);
const understanding=add(textPlan,'P1',{title:'理解全篇',task:'閱讀完全文後，回答這些問題，先掌握文章全貌。需要時點「教材」回查原文。',questions:[
 q('文章的主題是什麼？','現代社會中科技帶來的便利、挑戰與合理使用的方式。'),
 q('作者提到科技影響哪些人的哪些生活場域？','學習和工作中的人們，以及需要負擔科技產品價格的家庭。'),
 q('課文舉了哪些科技便利的例子？','看教學影片、查找資料、線上開會。'),
 q('作者為什麼提醒我們不要過度依賴科技？','依賴科技搜尋答案可能削弱自己解決問題的能力，科技價格與升級也可能增加負擔與浪費。'),
 q('作者最後建議怎麼使用科技？','保持獨立思考、選擇合適資訊、合理使用並保護個人資料安全。')
],activityRole:'whole-text-comprehension',goalIndex:1},[86,89,92,95]);
const paraQuestions=[
 [q('科技在現代社會的生活中扮演什麼角色？',article[0].zh),q('不論在哪些生活場域，科技帶來什麼結果？',article[1].zh),q('但當人們越來越依賴科技時，還應留意什麼？',article[2].zh)],
 [q('作者首先提出科技帶給學習和工作哪一項好處？',article[3].zh),q('接著用哪些例子說明這項好處？',article[4].zh),q('不過，很多人的使用習慣有何改變？可能導致什麼結果？',article[5].zh)],
 [q('作者其次提出哪一項科技挑戰？對家庭有什麼影響？',article[6].zh),q('經濟情形不好時，為何這個影響更加明顯？',article[7].zh),q('此外，科技產品更新得快，還可能造成什麼問題？',article[8].zh)],
 [q('作者最後如何總結科技對生活的影響？',article[9].zh),q('由於便利與挑戰同時存在，作者認為應該如何使用科技？',article[10].zh),q('除了保持獨立思考及合理使用，還應該做什麼？為什麼？',article[11].zh)]
];
const paraTitles=['介紹主題與問題','提出好處、舉例與轉折','補充挑戰及其影響','形成總結並提出建議'];
const paraPages=[];
for(let i=0;i<4;i++){
 const plan=textPlans[i];
 paraPages.push(add(plan,'P2',{title:'第 '+(i+1)+' 段：'+paraTitles[i],task:'回查課文第 '+(i+1)+' 段。依同一段的三個問題逐一使用原文資訊回答，最後把三個回答組成連貫的一段話。',questions:paraQuestions[i],sourceLineIndices:[i*3,i*3+1,i*3+2],activityRole:'paragraph-reconstruction',goalIndex:1},[87,90,93,96].slice(i,i+1)));
}
const integratedPage=add(textPlan,'P2',{title:'整合四段成整篇',task:'依四段的功能說出「科技進入生活 → 好處、例子與問題 → 其他挑戰 → 總結與建議」。把剛才逐段回答連在一起，使用完整內容重述文章；需要時回查完整教材。',questions:[
 q('第一段，如何引入文章主題與需要注意的問題？',article.slice(0,3).map(x=>x.zh).join('')),
 q('第二段，如何說明科技的好處、例子與限制？',article.slice(3,6).map(x=>x.zh).join('')),
 q('第三段，如何補充家庭經濟負擔與資源浪費？',article.slice(6,9).map(x=>x.zh).join('')),
 q('第四段，如何將便利與挑戰整合成建議？',article.slice(9,12).map(x=>x.zh).join(''))
],sourceLineIndices:indices,activityRole:'whole-text-reconstruction',goalIndex:1},[87,90,93,96]);
const readingOriginal=[...old(97).lines,...old(98).lines];
const originalQuestions=readingOriginal.map((r,i)=>q(r.zh,[
 article.slice(0,3).map(x=>x.zh).join(''),
 article.slice(3,5).map(x=>x.zh).join(''),
 article[5].zh,
 article.slice(6,8).map(x=>x.zh).join(''),
 article.slice(10,12).map(x=>x.zh).join('')
][i]));
const readPage=add(textPlan,'P2',{title:'教材原閱讀練習',task:'一次看完教材的五個提問，回查全文整理回答，並依原文說明理由。老師在學生回答後逐題揭示參考。',questions:originalQuestions,sourceOriginalLines:readingOriginal,sourceCoverage:{...old(97).sourceCoverage,refs:[...old(97).sourceCoverage.refs,...old(98).sourceCoverage.refs]},activityRole:'source-reading-practice'},[97,98]);
const orderPage=add(textPlan,'P2',{title:'教材原段落重組',task:'閱讀已給定的文章開頭與 A–E 五段，在同一畫面比較各段內容及銜接詞，依文章組織安排順序。說明你安排開頭、內容與結論的理由。',lines:old(99).lines,sourceCoverage:old(99).sourceCoverage,activityRole:'paragraph-order',exerciseNumber:1},[99]);
const apply1=add(textPlan,'P3',{title:'平行情境：主張、例證、轉折',task:'觀察圖中教師錄製與學生觀看教學影片的情境。請先說圖中學習方式的影響，再借用課文第二段的「提出觀點 → 具體例子 → 轉折問題」組織方式，表達自身經驗。完成一段連貫的說明，不只回答單句。',imagePage:91,questions:[
 q('觀察圖中教師和學生，科技如何改變兩人的教學或學習方式？','這幅圖裡，老師利用電子設備錄製教學影片，學生在家用電腦觀看影片並做筆記。'),
 q('選擇自己的學習經驗：先說科技對學習的好處，再舉例，最後說一項可能的問題。','科技讓我更容易獲得學習資訊。例如，我可以看教學影片、查找資料，甚至和同學一起線上學習。但是，如果我總是直接上網找答案，就可能減少自己思考和解決問題的機會。')
],activityRole:'discourse-transfer',goalIndex:2},[88,91]);
const apply2=add(textPlan,'P3',{title:'平行情境：挑戰、理由、總結與建議',task:'觀察家庭討論更新手機的情境，先說圖中可能的經濟或資源問題，再練習課文第三、四段的組織方式，提出挑戰、具體理由及結論建議。回答兩個問題後整合成一段。',imagePage:94,questions:[
 q('圖中的家庭正在比較哪些物品？他們可能遇到什麼經濟或資源問題？','家庭正在討論是否更換手機，桌上有帳單、舊手機和新手機盒。他們可能需要考慮家庭預算，也要避免仍能使用的手機變成不必要的浪費。'),
 q('回想你購買或使用科技產品的經驗：說出一項挑戰、補充原因，最後提出一項合理使用的建議。','有些科技產品價格高，更新速度也很快，這對家庭來說可能是一個負擔。例如，舊手機還能使用，但新產品不斷推出，可能會讓人想換手機。總之，我們應考慮實際需要再購買，合理使用已有的資源。')
],activityRole:'discourse-transfer',goalIndex:2},[94,100]);
const taskPages=[];
for(const n of [101,102,103,104]){
 const prev=old(n);
 const names={101:'社交媒體與日常生活',102:'智能家電與家庭生活',103:'遠距工作與線上學習',104:'科技生活調查活動'};
 const introTask=n===104?'依原教材活動說明規劃訪問不同年齡與職業的對象，記錄他們使用科技的情形、便利與挑戰，再整合成有脈絡的口頭說明。':'閱讀下方原教材情境與完整提問，先規劃整體回答，再以本課學過的「觀點、例證、轉折」或「挑戰、理由、建議」組織一段連貫內容。';
 taskPages.push(add(textPlan,'P3',{title:names[n],task:introTask,lines:prev.lines,sourceCoverage:prev.sourceCoverage,activityRole:'source-integrated-task',goalIndex:2},[n]));
}
for(let i=0;i<4;i++){
 const p=textPlans[i];
 groups.push({...p,groupKey:'text-full',title:'第 '+(i+1)+' 段｜'+paraTitles[i],slidePages:[fullStart,understanding,paraPages[i],integratedPage,readPage,orderPage,apply1,apply2,...taskPages],practicePrompt:paraQuestions[i][0].prompt});
 studyMapping.push({kind:'text',id:p.id,oldStudyId:p.id,oldMediaUnchanged:true,requiresAudioRegenerationForChangedQuestions:true,classroomPracticePrompt:paraQuestions[i][0].prompt,note:'既有四段自學分組可保留閱讀錄音；整篇共用P1／P2整合／P3，教師新增提問或參考答覆不能沿用不同文字的既有音檔。'});
}
assert.equal(groups.filter(x=>x.kind==='structure').length,8);
for(let i=41;i<=104;i++)assert(oldPageMap[i]?.length,'missing old page '+i);
const out={slides,oldPageMap,groups,studyMapping};
const file=process.argv[2]||require('node:path').join(__dirname,'../data/guest-b1/dec26-r2-formtext.json');
fs.writeFileSync(file,JSON.stringify(out,null,2)+'\n');
console.log(JSON.stringify({slides:slides.length,structures:groups.filter(x=>x.kind==='structure').length,textGroups:4,mappedOldPages:Object.keys(oldPageMap).length,roleRows:sourceOriginalRows.length},null,2));
