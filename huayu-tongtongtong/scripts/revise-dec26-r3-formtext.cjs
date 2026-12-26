const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const priorPath=process.env.HUAYU_R3_BASE_FORMTEXT;
assert(priorPath,'Set HUAYU_R3_BASE_FORMTEXT to the isolated 60-slide R2 fragment');
const d=JSON.parse(fs.readFileSync(priorPath,'utf8'));
assert.equal(d.slides.length,60);
const localLesson=require('../data/guest-b1/lesson.json');
const {slides,groups,oldPageMap,studyMapping}=d;
const q=(prompt,answer)=>({prompt,answer,promptPy:'',promptTr:'',answerPy:'',answerTr:''});
const production=(role,audience,purpose,product,scaffold)=>({mode:'communicative',role,audience,purpose,product,scaffold,referenceOptional:true});
const replacements={
 'structure-1-1aj1gkk':{
 task:'你要和同學一起準備中文考試。參考圖中在室內與戶外學習的不同情況，向同學分享一份可以持續執行的學習安排，說明不論時間或地點如何改變，自己都能維持哪些做法。使用「不論……都……」或「不論……總是……」。',
 answer:'不論是在家還是在戶外，我都會安排時間練習中文。不論是平日還是假日，我總是先複習生詞，再練習口說。這樣我們就能一起維持學習習慣。',
 meta:production('準備考試的同學','共同準備考試的同伴','分享一個可持續的學習安排','一段說明不同情況下固定做法的學習計畫',['不論是……還是……，我都……。','不論……，我總是……。'])
 },
 'structure-2-1151n9l':{
 task:'班上要做「科技如何改變生活」的小報導。請選圖中一種人物（學生、工作者或長者），向全班報告科技普及前後他的生活如何改變。使用「隨著……」把兩項一起發展的變化說清楚。',
 answer:'隨著網路技術的進步，學生越來越常用電腦和手機查找學習資料。隨著線上課程越來越普及，他們也能在家看教學影片，不一定要到教室上課。',
 meta:production('班級小報導記者','全班同學','報導科技普及帶來的具體變化','一段有前後發展關係的口頭報導',['隨著……越來越……，……也……。','選一種圖中人物，不必報導所有人。'])
 },
 'structure-3-103f0bx':{
 task:'你的朋友第一次出門旅行，不知道該怎麼準備。參考圖中的旅行和行李情境，給朋友一個清楚、可以照做的準備流程，運用「首先……，其次……」交代先後步驟。',
 answer:'準備旅行時，首先，要確認目的地的天氣和交通時間；其次，按照行程準備適合的衣物、證件和需要的用品。這樣出門時就不容易忘東忘西。',
 meta:production('有旅行經驗的朋友','第一次出門旅行的朋友','讓對方能依順序準備旅行','一份簡短、可操作的旅行準備流程',['首先，……；其次，……。','步驟可依朋友的需要延伸，不限兩項。'])
 },
 'structure-4-1dhhr0u':{
 task:'班級要介紹一項科技服務。選擇圖中的學生、工作者或長者其中一位，向同學推薦一項有用的科技功能；先指出常見的便利，再用「甚至……」補充更進一步、令人意外的用途。',
 answer:'我想推薦手機視訊給住得離家人比較遠的長者。手機讓他們可以和家人聯絡，甚至在家就能看到遠方親人的樣子。這樣即使不常見面，也能保持聯繫。',
 meta:production('科技服務介紹者','班級中的聽眾','推薦一項能拓展生活用途的科技服務','一段由一般便利進一步強調特殊用途的推薦',['……很方便，甚至……。','更進一步的例子必須比前面更具體或更難做到。'])
 },
 'structure-5-17uyi4k':{
 task:'社區要舉辦科技使用課程。參考圖中學生、工作者與長者的不同需要，向主辦人建議課程應如何安排，至少選擇兩類使用者。運用「對……來說」說明為何他們需要不同的功能。',
 answer:'對學生來說，查資料和看教學影片比較重要；對長者來說，操作簡單、方便與家人聯絡的功能更重要。因此，課程可以分成網路學習和手機視訊兩種內容，讓大家依需要選擇。',
 meta:production('社區課程規劃者','課程主辦人','依不同使用者的觀點規劃適合的課程','一段具體的分眾課程建議',['對……來說，……比較重要。','建議可以涵蓋兩位使用者與不同需求。'])
 },
 'structure-6-drcd6f':{
 task:'你們的小組正在完成「科技與生活」簡報，需要一段結尾。從圖中至少選兩個科技用途，整理出共同的發現或值得注意的問題，再運用「總之」向同學提出結論，讓聽眾知道整段報告想傳達什麼。',
 answer:'學生可以透過網路查資料，工作者可以在線上和同事開會，長者也能在家用手機與家人聯絡。不過，每個人都需要學會適合自己的使用方式。總之，科技帶來便利，合理使用才能真正改善生活。',
 meta:production('小組簡報結語負責人','全班聽眾','把具體發現收束成一個清楚結論','一段具兩項例證與總結的報告結語',['先整理兩項觀察，再用「總之，……」。','結論應能涵蓋前文，而不是突然加入新主題。'])
 },
 'structure-7-1c7ridl':{
 task:'你要協助一位不熟悉科技的長者與遠方家人保持聯絡。參考圖中的手機視訊情境，向長者或家人說明選擇這項工具的理由，並運用「因此」說出它會帶來的具體結果。',
 answer:'手機可以讓您透過視訊看到遠方家人的樣子，也能在家使用，因此，即使沒有時間出門見面，也能經常和家人聊天、保持聯絡。',
 meta:production('協助學習手機的志工','長者及其家人','說明科技用途與它所產生的實際結果','一段有具體原因與結果的科技工具介紹',['因果關係要清楚：……，因此……。','先說工具為什麼有幫助，再說它帶來的結果。'])
 },
 'structure-8-ppxary':{
 task:'你的同學在準備一份中文報告，正在考慮使用紙本資料或電腦。參考圖中的兩種學習方式，運用「跟／和……比起來」比較至少一項共同需求（例如查找或整理資料），並給同學一個選擇建議。',
 answer:'跟使用紙本資料比起來，電腦可以更快查找不同來源的資訊，也比較容易整理資料。不過，紙本閱讀比較不容易受到訊息通知影響。如果要準備包含很多資料的報告，我會建議先用電腦查找資料，再用紙筆整理重點。',
 meta:production('協助準備報告的同學','需要選擇學習工具的同學','比較兩種工具並提出有理由的選擇','一段基於共同目的的比較與建議',['跟／和……比起來，……比較……。','比較的事物與用途應相同，再據此提出建議。'])
 }
};
function reviseProduction(s,{task,answer,meta}){s.studentTask=task;s.questions=[q(task,answer)];s.productionTask=meta;s.activityRole=s.activityRole==='discourse-transfer'?'discourse-transfer':'transfer';s.lines=[];s.body='';return s}
for(const s of slides){
 s.lessonTiming={...s.lessonTiming,designRevision:2,pedagogyRevision:3};
 if(s.lessonTiming.pppStage==='P3'&&s.lessonTiming.phaseId==='ppp-form'){
  const spec=replacements[s.lessonTiming.groupKey];assert(spec,'missing P3 replacement '+s.lessonTiming.groupKey);reviseProduction(s,spec);
  const p2=slides.find(x=>x.activityRole==='same-scene-practice'&&x.lessonTiming.groupKey===s.lessonTiming.groupKey);
  assert(p2&&p2.imageId!==s.imageId);
  assert(p2.questions.length>=2);
 }
}
const textP3=slides.filter(s=>s.activityRole==='discourse-transfer');assert.equal(textP3.length,2);
reviseProduction(textP3[0],{
 task:'學校正在討論是否推廣線上教學影片。參考圖中老師錄製、學生觀看課程的情境，請以學生代表的身分，向老師說明你對推廣教學影片的看法。依課文的「提出觀點 → 具體例證 → 轉折／限制」組織方式完成一段有脈絡的建議。',
 answer:'我認為學校可以提供更多教學影片，因為它讓學生更容易得到學習資源。例如，看不懂上課內容時，我們可以回看影片，甚至可以在家與同學線上討論。但是，如果學生只觀看影片或直接查答案，可能缺少和老師討論及自己思考的機會。學校可以搭配討論活動，讓學生真正理解內容。',
 meta:production('學生代表','考慮推廣線上教學影片的老師','說明意見並提供具體改進建議','一個有觀點、例證與轉折的連貫段落',['先提出對教學影片的觀點。','用具體例子支持，再說明限制或問題。','以與觀點相關的短建議收束。'])
});
reviseProduction(textP3[1],{
 task:'家庭要決定是否更換仍可使用的舊手機。參考圖中家庭討論預算與手機的情境，請以家人的身分，向其他家人提出一項有理由的科技消費建議。依課文的「提出挑戰 → 說明成因或影響 → 總結並建議」組織一段話。',
 answer:'新的手機價格可能比家裡原本的手機高，這會增加家庭的負擔。手機升級速度也很快，如果現在的手機還能正常使用，馬上換新可能會造成資源浪費。總之，我們應先了解自己實際需要的功能和可以負擔的預算，再決定是否更換手機。',
 meta:production('參與家庭科技消費決策的家人','家中的其他成員','提出合理的換機建議並說明理由','一個有挑戰、成因或影響，以及結論建議的段落',['指出一項家庭面臨的挑戰。','補充具體成因或後果。','用總結銜接實際可做的建議。'])
});
const tReading=slides.find(s=>s.activityRole==='whole-text-reading');
tReading.studentTask='閱讀四段完整課文：先找每段核心內容，再看段落如何從主題、兩種影響走到結論與建議。';
tReading.body='';
tReading.title=tReading.studentTitle='全文閱讀：辨認篇章組織';
const tComp=slides.find(s=>s.activityRole==='whole-text-comprehension');
tComp.title=tComp.studentTitle='閱讀策略：從全篇掌握作者觀點';
tComp.studentTask='讀完全文，先抓文章主旨，再看四段各自的功能與關係；最後辨認作者的態度。需要時點「教材」回查原文。';
tComp.questions=[
 q('看全文首尾，作者主要談什麼？最希望我們理解的事是什麼？','科技已成為生活中不可缺少的一部分，既帶來便利，也帶來挑戰，因此要合理使用科技。'),
 q('四段如何組織主題？哪些段落是提出具體影響、哪些負責引入與收束？','第一段引入科技的便利及過度依賴的問題；第二段說明學習和工作的便利、舉例並轉折；第三段補充家庭經濟負擔及資源浪費；第四段總結便利與挑戰，提出合理使用與個資安全的建議。'),
 q('作者只是介紹科技功能，還是提出自己的態度？你從哪些段落知道？','作者不是只介紹功能；第一段提醒留意科技影響，第二、三段指出可能的問題，第四段建議保持獨立思考、合理使用資訊並保護個資。')
];
const media=(id)=>{
 const found=slides.find(s=>s.imageId===id)||localLesson.slides.find(s=>s.imageId===id);
 assert(found&&localLesson.assets[id],'missing verified picture '+id);
 return {imageId:id,sceneDescription:found.sceneDescription,sceneRequired:true,alt:found.alt||'本頁教學情境圖'};
};
const baseDialog={
 title:'情境對話（延伸教材，非教材原文）',studentTitle:'情境對話（延伸教材，非教材原文）',
 sourceLesson:false,dialogueOrigin:'extension',body:'教師帶讀：本段為依原課文科技使用主題另行設計的情境對話，非原教材對話，目前沒有合成音檔。',
 vocab:[],objective:'',hidePrompts:false,stage:'',lessonTiming:{method:'溝通型',phaseId:'ppp-dialog',groupKey:'dialogue-extension-report',groupLabel:'科技與小組報告（延伸教材）',extensionDialogue:true,designRevision:2,pedagogyRevision:3,minutes:4,goalIndex:1,goalRef:localLesson.goals[1],ruleRevision:3,coverageRevision:1}
};
const dialogLines=[
 {sp:'A',zh:'明天要做科技與生活的報告，我們怎麼準備比較好？',py:'',tr:'We have a report on technology and life tomorrow. How should we prepare?'},
 {sp:'B',zh:'我們可以先用電腦查找資料，再整理各自的想法。',py:'',tr:'We can first look up information on the computer, and then organize our own ideas.'},
 {sp:'A',zh:'好，但如果只是把網路上的答案照抄下來，可能沒有自己的看法。',py:'',tr:'Sure, but if we only copy answers from the internet, we may not have our own views.'},
 {sp:'B',zh:'那我們先各自選一個科技使用的例子，查完資料以後，再一起討論有哪些好處和問題。',py:'',tr:'Then let us each choose one example of using technology, and after looking up information, discuss its benefits and problems together.'},
 {sp:'A',zh:'可以。我負責找線上學習的資料，你負責找手機使用的資料。我們今天下午一起整理。',py:'',tr:'Good. I will look for information on online learning and you can look for information on mobile phone use. Let us organize it together this afternoon.'},
 {sp:'B',zh:'就這樣決定吧！我們記得確認資料的來源，並用自己的話說明。',py:'',tr:'It is settled! Let us remember to check the sources and explain them in our own words.'}
];
const dialogMedia=media('03c1ac7e-ecc1-52e9-8260-3f8c5a665125');
const dialogP1={...structuredClone(baseDialog),...dialogMedia,
 studentTask:'圖中兩位同學準備小組報告。聽老師帶讀並閱讀完整延伸對話，找出兩人共同的目標、不同意見及最後如何分工。',lines:dialogLines,
 questions:[q('兩人共同要完成什麼事？對準備方式有什麼顧慮？','要完成科技與生活的報告。他們需要查找資料並形成自己的看法，而不只是照抄網路答案。'),q('兩人最後怎麼分工與確認安排？','A找線上學習的資料，B找手機使用的資料，今天下午再共同整理，並確認資料來源、用自己的話說明。')],
 activityRole:'supplemental-dialogue-model'
};
dialogP1.lessonTiming={...dialogP1.lessonTiming,phase:'情境對話（延伸教材）｜科技與小組報告・呈現',pppStage:'P1'};
const dialogP2={...structuredClone(baseDialog),...dialogMedia,
 studentTask:'沿用剛才的報告情境及完整對話：先由老師扮演 A、全班扮演 B 跟讀，再由學生兩人一組交換 A／B 角色；第二輪不逐句照讀，每人依對方的話提出回應、分工並確認安排。',
 lines:dialogLines,
 questions:[q('角色 B：A 想知道報告要怎麼準備，請提出查資料與整理想法的安排。','我們先各自查資料，再整理自己的想法，然後一起討論。'),q('角色 A：B 提議先選例子、再討論。請回應並確認具體分工與時間。','好。我負責線上學習，你負責手機使用，我們今天下午一起整理，記得確認資料來源。')],
 activityRole:'supplemental-dialogue-practice'};
dialogP2.lessonTiming={...dialogP2.lessonTiming,phase:'情境對話（延伸教材）｜科技與小組報告・練習',pppStage:'P2'};
const dialogP3={...structuredClone(baseDialog),...media('e6a2cbe4-17c6-5d06-9527-18c0e4759f85'),
 studentTask:'換到圖中的辦公室合作情境。你們兩人要共同準備一份工作報告：A 希望用線上會議節省時間；B 擔心還有很多資料沒有整理。請分別扮演 A 與 B，提出可行做法、回應對方的顧慮、協商分工，最後確認會議時間與各自要完成的事項。',
 activityRole:'supplemental-dialogue-transfer',lines:[]};
dialogP3.lessonTiming={...dialogP3.lessonTiming,phase:'情境對話（延伸教材）｜科技與小組報告・產出',pppStage:'P3'};
dialogP3.productionTask=production('A：希望用線上會議的同事；B：需要先整理資料的同事','合作的同事','協調科技使用與工作準備方式','一段有提議、顧慮、協商與最後確認的雙人對話',['先提出需求並詢問對方的情況。','回應顧慮、提出分工或替代做法。','最後確認時間與共同決定。']);
dialogP3.questions=[q(dialogP3.studentTask,'A：我們能不能今天下午開線上會議，把報告的工作確認一下？ B：可以，但我還有一些資料沒有整理。 A：那我們先各自整理自己負責的部分，四點再一起開會；你覺得怎麼樣？ B：好，我先整理資料，你先確認報告的重點。四點我們再一起討論。 A：就這樣決定吧！')];
const prediction={
 title:'閱讀前：看圖預測課文主題',studentTitle:'閱讀前：看圖預測課文主題',body:'',studentTask:'觀察圖中學生、工作者與長者使用不同科技工具的情形。想想這些工具怎麼改變生活，預測文章會談哪些便利、哪些值得注意的問題；先提出假設，再閱讀完整課文驗證。',
 ...media('53aedab1-21d0-5495-b35b-6cf4fc60087e'),
 sourceLesson:false,lines:[],vocab:[],questions:[q('看三種科技使用情境，你預測作者會先介紹什麼、再討論什麼？','可能先介紹科技帶給學習、工作及聯絡家人的便利，再討論過度依賴科技帶來的問題，最後提出合理使用的建議。閱讀時可檢查自己的預測是否吻合。')],
 lessonTiming:{...tReading.lessonTiming,phase:'篇章與表達｜現代社會與科技（整篇課文）・呈現',pppStage:'P1',minutes:3},
 activityRole:'whole-text-prediction'
};
const insertionIndex=slides.findIndex(s=>s.activityRole==='whole-text-reading');
assert.equal(insertionIndex,45);
slides.splice(insertionIndex,0,dialogP1,dialogP2,dialogP3,prediction);
const shift=i=>i>insertionIndex?i+4:i;
for(const key in oldPageMap)oldPageMap[key]=oldPageMap[key].map(shift);
for(const g of groups){g.slidePages=g.slidePages.map(shift);if(g.kind==='text')g.slidePages=[insertionIndex+4,...g.slidePages]}
const groupAt=groups.findIndex(g=>g.kind==='text');
groups.splice(groupAt,0,{id:'dialogue-extension-report',kind:'dialogue',title:'情境對話（延伸教材，非教材原文）',groupKey:'dialogue-extension-report',dialogueOrigin:'extension',extensionDialogue:true,words:[],pattern:'',lineIndices:[],examples:[],sourcePractice:[],dialogueLines:dialogLines,slidePages:[insertionIndex+1,insertionIndex+2,insertionIndex+3],minutes:12,practicePrompt:'兩人共同要完成什麼事？對準備方式有什麼顧慮？'});
const si=studyMapping.findIndex(g=>g.kind==='text');
studyMapping.splice(si,0,{kind:'dialogue',id:'dialogue-extension-report',oldStudyId:null,oldMediaUnchanged:true,requiresAudioRegenerationForChangedQuestions:true,dialogueOrigin:'extension',classroomPracticePrompt:'兩人共同要完成什麼事？對準備方式有什麼顧慮？',classroomImage:dialogP1.imageId,classroomParallelImage:dialogP3.imageId,note:'獨立教學延伸對話，原教材沒有原文對話。新文本與任何舊音檔無關；目前採教師帶讀，若日後要建立自學音訊需另外合成。'});
assert.equal(slides.length,64);
assert.equal(groups.filter(g=>g.kind==='dialogue').length,1);
assert.equal(Object.keys(oldPageMap).length,64);
const out=process.argv[2]||path.join(__dirname,'../data/guest-b1/dec26-r2-formtext.json');
fs.writeFileSync(out,JSON.stringify(d,null,2)+'\n');
console.log(JSON.stringify({slides:slides.length,structures:groups.filter(g=>g.kind==='structure').length,dialogue:3,text:16,oldPages:Object.keys(oldPageMap).length}));
