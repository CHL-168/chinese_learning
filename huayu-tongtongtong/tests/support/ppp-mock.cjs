// Deterministic, source-based fixtures for exercising classroom generation and retry gates.
// These outputs are test doubles, not proof of live model teaching quality.
const A=x=>Array.isArray(x)?x:[];
const patterns={
 'V 起來':['這碗飯吃起來很香。','這杯茶喝起來很甜。'],
 '不但……而且……':['這家店不但便宜，而且好吃。','這個地方不但近，而且方便。'],
 '對……有幫助':['每天看書對學中文有幫助。','多和同學說話對學中文有幫助。'],
 '或者／還是':['可以去公園或者看電影。','你想喝茶還是喝水？'],
 '想':['我想去公園。','你想看一本故事書嗎？'],
 '一起':['我們一起去公園。','下午一起看書吧。'],
 '可以':['這裡可以坐嗎？','可以在公園吃飯。'],
 '都':['我什麼書都喜歡。','故事書和照片我都喜歡。']
};
function fixtureSlides(body,{turns=[],words=['公園','運動','朋友'],forceMissing=()=>false}={}){
 const phase=body.phase;if(phase.dialogueBlock==='comprehension'){const ls=A(phase.dialogueAnchor);return {slides:[{slotId:phase.slots[0].id,questions:ls.slice(0,2).map((l,i)=>({prompt:'對話第 '+(i+1)+' 位說了什麼？',answer:l.zh,sourceEvidence:l.zh}))}]};}
 const kind=phase.id.split('-').at(-1),targets=A(phase.targets).length?phase.targets:(phase.label.includes('｜')?phase.label.split('｜').at(-1).split('、'):[]),out=[];
 const actualTurns=turns.map((zh,i)=>({sp:i%2?'小青':'和光',zh}));
 const defaultLex='星期六我想跟朋友去公園運動。';
 const corpus=actualTurns.map(x=>x.zh);
 const q=(prompt,answer)=>({prompt,answer,promptPy:'',promptTr:'',answerPy:'',answerTr:''});
 for(const slot of phase.slots){
  const step=slot.step||Number(slot.action.match(/P([123])/)?.[1])||1;
  let title,lines=[],questions=[],vocab=[],studentTask='',bodyNote='教師依畫面引導學生完成本階段。',sceneDescription='兩位朋友在公園長椅旁聊天，背景是公車站與樹木。';
  if(kind==='lex'){
   const terms=targets.length?targets:words;vocab=terms.map(w=>({w,py:'',tr:''}));
   const example=w=>corpus.find(x=>x.includes(w))||defaultLex;
   const snippets=[...new Set(terms.map(example))];
   const joined=snippets.join('');
   lines=[joined,...snippets.slice(0,3)].map(zh=>({sp:'',zh}));
   // Reuse actual textbook utterances as sample responses so every introduced word
   // has a planned response opportunity; prompts are distinct and contextual.
   questions=terms.map((w,i)=>q(['你想做什麼？','你想去哪裡？','朋友怎麼說？','他還想做什麼？'][i%4]+(i>3?' 再說一次。':''),example(w)));
   if(questions.length===1)questions.push(q('你也想這麼做嗎？',example(terms[0])));
   title=step===1?'看看這個情境':step===2?'跟著圖片說一說':'跟朋友分享你的想法';
   if(step===3){studentTask='看圖說出一個想法。';questions=terms.map((w,i)=>q('換一位朋友，跟他說你的想法（'+w+'）：',example(w).replace(/[\p{P}\s]/gu,'')===w?'我對朋友說「'+w+'」。':example(w)));}
  }else if(kind==='form'){
   const pattern=targets.join('、'),sentences=patterns[pattern]||['如果今天下雨，我們就改天去。','如果有空，我們就去公園。'];
   lines=sentences.map(zh=>({sp:'',zh}));
   questions=[q('天氣變了，你怎麼安排？',sentences[0]),q('換成另一個情況，你會怎麼說？',sentences[1])];
   title=step===1?'看看這兩句怎麼說':step===2?'現在換個情境':'你會怎麼說';
   if(step===3){studentTask='看兩個情境，把你的想法說出來。';questions=[q('星期天要跟朋友改約，你怎麼說？',sentences[0]),q('另一位朋友來問你的計畫，你怎麼答？',sentences[1])];}
  }else if(kind==='dialog'){
   lines=actualTurns.length?actualTurns.slice(0,7):[{sp:'小青',zh:'你想去公園嗎？'},{sp:'和光',zh:'我想和朋友去。'},{sp:'小青',zh:'我們早上去吧！'}];
   questions=[q('他想做什麼？',lines[0].zh),q('另一個人怎麼回答？',lines[1].zh)];
   title=step===1?'先聽，再找出線索':step===2?'交換角色再說一次':'跟朋友重新約時間';
   if(step===2){questions=[];bodyNote='逐句跟讀。第一輪教師扮演 A、學生 B；第二輪互換，教師 B、學生 A。';}
   if(step===3){studentTask='星期天改時間，和朋友約好地點。';lines=[];questions=[q('你想約幾點？','我們約下午三點。')];}
  }else if(kind==='text'){
   const source=body.source.split(/[。！？\n]/).map(t=>t.trim()).filter(t=>t.length>8&&!t.includes('【'))[0]||'我們想去公園';
   title=step===1?'讀一讀本課':step===2?'根據原文回答':'換個情境說一說';
   lines=step===3?[]:[{sp:'',zh:source}];questions=[q('原文提到什麼？',source),q('朋友做了什麼？',source)];
   if(step===3)studentTask='用學過的方式說另一個生活計畫。';
  }
  if(phase.designRevision===2){
   if(kind==='lex'){
    const terms=targets.length?targets:words,first=terms.slice(0,Math.ceil(terms.length/2)),second=terms.slice(Math.ceil(terms.length/2)),example=ts=>'我和朋友一起說：「'+(ts.length?ts:terms.slice(0,1)).join('、')+'」。';
    const firstLine=example(first),secondLine=example(second);
    if(step===1){lines=[{sp:'',zh:firstLine},{sp:'',zh:secondLine}];vocab=terms.map(w=>({w,py:'',tr:''}));}
    if(step===2)questions=[q('看圖第一個人說了什麼？',firstLine),q('接著另一位朋友說了什麼？',secondLine)];
    if(step===3){studentTask='看圖描述人物，再說說自己的生活，使用全部詞：'+terms.join('、')+'。';questions=[q('看圖人物怎麼表達？',firstLine),q('換成你自己，怎麼表達？',secondLine)];}
   }else if(kind==='form'&&step===3)studentTask='看圖用本組構式描述人物，再說說自己的生活。';
   else if(kind==='text'){
    const source=A(slot.sourceLines).length?slot.sourceLines:A(phase.originalLines);
    if(step!==3&&source.length){lines=source;questions=source.map((l,i)=>q('原文第 '+(i+1)+' 句說了什麼？',l.zh));}
    if(step===3){studentTask='看圖，用原文的觀點、例證、轉折來描述新情境。';questions=[q('圖中有什麼情況？','這是一項新的計畫。'),q('你怎麼看？','我想試一試，但要先做好準備。')];}
   }else if(kind==='dialog'&&A(slot.sourceLines).length&&step!==3){lines=slot.sourceLines;if(step===1)questions=lines.slice(0,2).map((l,i)=>q('原文第 '+(i+1)+' 句說了什麼？',l.zh));}
   if(step===3){lines=[];vocab=[];}
  }
  let productionTask;
  if(phase.pedagogyRevision===3){
   if(kind==='dialog'&&phase.extensionDialogue&&step!==3){lines=[{sp:'甲',zh:'你想去公園嗎？'},{sp:'乙',zh:'我想去。'},{sp:'甲',zh:'幾點見面？'},{sp:'乙',zh:'下午三點見面。'}];questions=step===1?[q('他們要去哪裡？','去公園。'),q('幾點見面？','下午三點。')]:[];}
   if(kind==='text'&&slot.readingLead){lines=[];questions=[q('看圖，你猜文章會談什麼？','可能會談日常計畫。')];}
   if(kind==='text'&&slot.readingComprehension){lines=[];questions=[q('全篇在談什麼？','一個共同計畫。'),q('前後如何連結？','從情況到安排。')];}
   if(step===3){sceneDescription='不同人物在圖書館門口討論明天下午活動，背景有階梯和長椅。';if(kind==='form')studentTask='先觀察圖片，運用「'+targets.join('、')+'」描述圖中安排，再向同伴說明自己的計畫。';const answer=questions.map(q=>q.answer).join('');questions=[q(studentTask,answer)];productionTask={mode:'communicative',role:'學生',audience:'同伴',purpose:'交換安排',product:'完整說明安排',scaffold:kind==='text'?['先說明情況','再解釋結果']:[],referenceOptional:true};}
  }
  let studentTaskEn,discourseMap;
  if(phase.assistanceRevision===1){if(step===3){const kept=targets.filter(w=>studentTask.includes(w));studentTaskEn='Describe the new situation and explain your plan to your partner.'+(kept.length?' Use '+kept.map(w=>'「'+w+'」').join(', ')+'.':'');}else studentTaskEn='';if(kind==='text'&&slot.readingComprehension&&A(phase.originalLines).length>=2){const n=phase.originalLines.length,split=Math.ceil(n/2);discourseMap={genre:'說明',title:'情境與安排',nodes:[{label:'情境',summary:'說明前段情境',icon:'context',sourceLineIndices:Array.from({length:split},(_,i)=>i)},{label:'安排',summary:'說明後續安排',icon:'process',sourceLineIndices:Array.from({length:n-split},(_,i)=>split+i)}]};}}
  if(phase.blockRevision===1&&kind==='dialog'&&step===1)questions=lines.slice(0,2).map((l,i)=>({...q('原對話第 '+(i+1)+' 個人物說了什麼？',l.zh),sourceEvidence:l.zh}));
  if(phase.dialogueBlock==='turns'||forceMissing(slot,step))questions=[];
  out.push({slotId:slot.id,title:title+' '+slot.id,body:bodyNote,studentTask,sceneDescription,lines,questions,vocab,...(productionTask?{productionTask}:{}),...(studentTaskEn!==undefined?{studentTaskEn}:{}),...(discourseMap?{discourseMap}:{})});
 }
 return {slides:out};
}
module.exports={fixtureSlides};
