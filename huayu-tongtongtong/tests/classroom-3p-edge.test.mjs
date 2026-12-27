import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const edge = readFileSync(new URL('../supabase/functions/huayu-teaching-draft/index.ts',import.meta.url),'utf8');
const {readInput,makePrompt,shapeOutput}=new Function('Deno',edge+'\nreturn {readInput,makePrompt,shapeOutput};')({serve(){}});
const source='週末本來約下午兩點，但店還沒有開，因此改成下午三點見面。';
const request=(id, slots, anchor='')=>({action:'slides',level:'A2',tbcl:3,method:'構式型',minutes:20,source,goals:['能說明改約'],phase:{id,label:id,goals:[0],instruction:'依教材設計 QA。',anchor,minutes:slots.length,slots}});
const slot=(step, action='活動')=>({id:'s'+step,step,minutes:1,action,goalIndex:0});
const example={title:'說說新安排',body:'教師操作',studentTask:'用兩句話說明。',sceneDescription:'',questions:[],lines:[],vocab:[]};

test('edge step-specific prompt distinguishes classroom modules and keeps Can-do separate',()=>{
 const cases={
  'ppp-lex':[/問答帶出同組相關詞彙/,/提取、搭配/,/詞組或簡單句回答/],
  'ppp-form':[/先問意義/,/老師換新情境提問.*目標構式回答/,/一至兩個.*重複使用同一構式/],
  'ppp-dialog':[/先不看文本聽.*原對話.*原對話找到線索/,/先逐句跟讀|逐句跟讀.*老師演 A、學生演 B.*老師演 B、學生演 A/,/平行情境/],
  'ppp-text':[/完整原文/,/運用原課文段落回應/,/部分原文篇章結構.*平行情境/]
 };
 for(const [id, expected] of Object.entries(cases)){
  for(let i=1;i<=3;i++){
   const req=readInput(request(id,[slot(i)],'已完成的呈現頁片段'));
   assert.equal(req.phase.anchor,'已完成的呈現頁片段');
   const {prompt,schema}=makePrompt(req);
   assert.match(prompt,expected[i-1],id+' / P'+i);
   assert.match(prompt,/Can-do 回顧在 3P 之外/);
   assert.equal(schema.properties.slidesBySlot.required.join(),'s'+i);
   const result=shapeOutput({slidesBySlot:{['s'+i]:example}},req);
   assert.equal(result.slides[0].studentTask,i===3?example.studentTask:'');
  }
 }
});

test('legacy steps infer stage and ordinary task generation still returns its instruction',()=>{
 const actions=['呈現：P1呈現','練習：P2操練第二輪','產出：P3產出修訂'];
 for(let i=1;i<=3;i++){
  const {step,...previous}=slot(i,actions[i-1]);
  assert.equal(readInput(request('ppp-dialog',[previous])).phase.slots[0].step,i);
 }
 const {step,...normal}=slot(1,'請做任務');
 const generic=readInput(request('task-card',[normal]));
 assert.doesNotMatch(makePrompt(generic).prompt,/Can-do 回顧在 3P 之外/);
 assert.equal(shapeOutput({slidesBySlot:{s1:example}},generic).slides[0].studentTask,example.studentTask);
 assert.equal(readInput(request('ppp-dialog',[slot(4)])),null);
});


test('edge rejects generic practice/production answers when explicit source vocabulary targets supplied',()=>{
 const body=request('ppp-lex',[slot(2),slot(3)]);
 body.source='公園旁邊有 205 大樓，附近還有商場。今天學生討論在公園集合。';
 body.phase.targets=['205 大樓','公園'];
 const req=readInput(body);
 assert.deepEqual(req.phase.targets,['205 大樓','公園']);
 const q=(prompt,answer)=>({prompt,answer});
 const good={...example,questions:[q('你想去哪裡？','我想去公園。')]};
 const bad={...example,questions:[q('你覺得怎麼樣？','很好。')]};
 assert.equal(shapeOutput({slidesBySlot:{s2:bad,s3:good}},req),null);
 assert.equal(shapeOutput({slidesBySlot:{s2:good,s3:bad}},req),null);
 assert.ok(shapeOutput({slidesBySlot:{s2:good,s3:{...good,questions:[q('約在哪裡？','205大樓。')]} }},req));
 body.phase.targets=['教材沒有的詞'];assert.equal(readInput(body),null);
 body.phase.targets=['205 大樓','205大樓'];assert.equal(readInput(body),null);
});

test('teacher-approved original lines are passed to model as source evidence and cannot be fabricated',()=>{
 const body=request('ppp-text',[slot(1),slot(2),slot(3)]);
 body.phase.originalLines=[{sp:'',zh:source}];
 const input=readInput(body);
 assert.deepEqual(input.phase.originalLines,body.phase.originalLines);
 assert.match(makePrompt(input).prompt,/P2 every reference answer must quote a contiguous original phrase/);
 assert.match(makePrompt(input).prompt,/禁止用「呈現／練習／運用/);
 body.phase.originalLines[0].zh='教材沒有的原文。';
 assert.equal(readInput(body),null);
});

test('revision2 edge requires complete target use, same picture and deferred production',()=>{
 const body=request('ppp-lex',[slot(1),slot(2),slot(3)]);
 body.source='在公園旁邊搭公車，學生討論在公園集合。其他朋友也在等他們。';
 body.phase.targets=['公園','公車'];body.phase.designRevision=2;
 const req=readInput(body);assert.equal(req.phase.designRevision,2);
 assert.match(makePrompt(req).prompt,/完全相同 sceneDescription/);
 assert.match(makePrompt(req).prompt,/studentTask 明列本組全部/);
 const q=(prompt,answer)=>({prompt,answer}),pic='公園旁的兩個學生在公車站討論集合。';
 const intro={...example,sceneDescription:pic,lines:[{zh:'學生搭公車。'},{zh:'他們到公園。'}],vocab:[{w:'公車'},{w:'公園'}]};
 const practice={...example,sceneDescription:pic,questions:[q('他們怎麼去？','搭公車。'),q('他們去哪裡？','到公園。')]};
 const prod={...example,sceneDescription:'小美在公園外等公車。',studentTask:'看圖說明，再談自己怎麼使用公車到公園。',questions:[q('看圖她在等什麼？','她在等公車。'),q('你想去哪裡？','我想去公園。')]};
 const output=(s2=practice,s3=prod)=>shapeOutput({slidesBySlot:{s1:intro,s2,s3}},req);
 assert.ok(output());
 assert.equal(output({...practice,sceneDescription:'另一張無關圖片'}),null);
 assert.equal(output(practice,{...prod,studentTask:'用公園說話'}),null);
 assert.equal(output(practice,{...prod,lines:[{zh:'這裡提前顯示答案。'}]}),null);
 const integrated=request('ppp-lex',[slot(3)]);integrated.source='公園、公車、商場、圖書館、咖啡。這些是本課已核對的五個詞。學生正在練習共同情境。';
 integrated.phase.targets=['公園','公車','商場','圖書館','咖啡'];integrated.phase.designRevision=2;integrated.phase.integrated=true;
 assert.ok(readInput(integrated));delete integrated.phase.integrated;assert.equal(readInput(integrated),null);
});
test('revision2 prose practice must return each complete source sentence, not unrelated fragments',()=>{
 const body=request('ppp-text',[slot(2)]);body.source='先買菜，再回家洗菜。洗完菜以後，大家一起做飯。最後大家一起吃飯。';
 body.phase.designRevision=2;body.phase.slots[0].sourceLines=[{zh:'先買菜，再回家洗菜。'},{zh:'洗完菜以後，大家一起做飯。'}];
 const req=readInput(body);assert.ok(req);assert.equal(req.phase.slots[0].sourceLines.length,2);
 const candidate={...example,lines:body.phase.slots[0].sourceLines,questions:[{prompt:'先做什麼？',answer:'先買菜，再回家洗菜。'},{prompt:'接著做什麼？',answer:'洗完菜以後，大家一起做飯。'}]};
 assert.ok(shapeOutput({slidesBySlot:{s2:candidate}},req));
 assert.equal(shapeOutput({slidesBySlot:{s2:{...candidate,questions:[{prompt:'先做什麼？',answer:'買菜。'}]}}},req),null);
 body.phase.slots[0].sourceLines=[{zh:'這句不在原文裡。'}];assert.equal(readInput(body),null);
});

test('latest edge permits one complete P3 task, rejects same scene, missing task metadata and fake extension source',()=>{
 const body=request('ppp-lex',[slot(3)]);body.source='公園、公車是已核對教材詞。學生去公園搭公車，和同伴說明安排。';
 Object.assign(body.phase,{targets:['公園','公車'],designRevision:2,pedagogyRevision:3});
 const req=readInput(body),task={mode:'communicative',role:'學生',audience:'同學',purpose:'安排交通',product:'一段完整安排',scaffold:[],referenceOptional:true};
 const prod={...example,sceneDescription:'新車站兩位學生看路線圖。',studentTask:'先觀察圖片，描述圖中交通，再向同伴使用公園、公車說明交通安排。',productionTask:task,questions:[{prompt:'說明安排。',answer:'我們搭公車去公園，然後在門口見面。'}]};
 assert.ok(shapeOutput({slidesBySlot:{s3:prod}},req));
 assert.equal(shapeOutput({slidesBySlot:{s3:{...prod,productionTask:{...task,role:''}}}},req),null);
 assert.equal(shapeOutput({slidesBySlot:{s3:{...prod,questions:[{prompt:'說明安排。',answer:'只去公園。'}]}}},req),null);
 assert.match(makePrompt(req).prompt,/無需固定兩道提問/);
 const d=request('ppp-dialog',[slot(1),slot(2),slot(3)]);Object.assign(d.phase,{designRevision:2,pedagogyRevision:3,extensionDialogue:true});
 const dr=readInput(d);assert.ok(dr);assert.match(makePrompt(dr).prompt,/延伸教材，非教材原文/);
 const lines=[{sp:'甲',zh:'你去公園嗎？'},{sp:'乙',zh:'去。'},{sp:'甲',zh:'下午三點？'},{sp:'乙',zh:'好。'}],pic='兩人在公園入口談計畫。',intro={...example,sceneDescription:pic,lines,questions:[{prompt:'他們去哪裡？',answer:'公園。'},{prompt:'他們幾點見面？',answer:'下午三點。'}]},practice={...intro},output=(a=intro,b=practice,c=prod)=>shapeOutput({slidesBySlot:{s1:a,s2:b,s3:c}},dr);
 assert.ok(output());assert.equal(output(intro,{...practice,lines:lines.slice(1)}),null);assert.equal(output(intro,practice,{...prod,sceneDescription:pic}),null);
 d.phase.originalLines=[{sp:'甲',zh:source}];assert.equal(readInput(d),null);
});

test('R5 shares one generation response for task English; missing, placeholder or translated-away target is rejected',()=>{
 const body=request('ppp-lex',[slot(3)]);body.source='在公園旁邊搭公車，學生討論公園集合。其他朋友也在等。';Object.assign(body.phase,{targets:['公園','公車'],designRevision:2,pedagogyRevision:3,assistanceRevision:1});
 const req=readInput(body);assert.ok(req);const prompt=makePrompt(req);assert.ok(prompt.schema.properties.slidesBySlot.properties.s3.required.includes('studentTaskEn'));assert.match(prompt.prompt,/不翻譯課文、對話、例句、參考答案/);
 const task={mode:'communicative',role:'學生',audience:'同學',purpose:'安排',product:'完整安排',scaffold:[],referenceOptional:true};
 const prod={...example,sceneDescription:'新車站兩人看路線圖。',studentTask:'先觀察圖片，描述圖中交通，再向同伴使用公園、公車說明交通安排。',studentTaskEn:'Explain your travel plan to your partner using 「公園」 and 「公車」.',productionTask:task,questions:[{prompt:'說明安排。',answer:'我們搭公車去公園。'}]};
 const out=x=>shapeOutput({slidesBySlot:{s3:x}},req);assert.equal(out(prod).slides[0].studentTaskEn,prod.studentTaskEn);for(const en of ['', '???','Use park and bus to explain your plan.'])assert.equal(out({...prod,studentTaskEn:en}),null);
 const legacy={...body,phase:{...body.phase,assistanceRevision:0}};assert.ok(shapeOutput({slidesBySlot:{s3:{...prod,studentTaskEn:''}}},readInput(legacy)));
});
test('R5 discourse maps follow actual genre and all ordered exact source sentence indices; unsafe map omitted or rejected',()=>{
 const body=request('ppp-text',[{...slot(1),readingComprehension:true}]);
 const originalLines=['小明收到朋友的邀請。','他忘了帶雨傘。','朋友把雨傘借給他。','兩人一起到公園。','他們開心地回家。'].map(zh=>({sp:'',zh}));
 body.source=originalLines.map(l=>l.zh).join('');Object.assign(body.phase,{designRevision:2,pedagogyRevision:3,assistanceRevision:1,originalLines,sourceGroups:[[0],[1,2],[3,4]]});
 const req=readInput(body);assert.ok(req);assert.ok(makePrompt(req).schema.properties.slidesBySlot.properties.s1.required.includes('discourseMap'));
 const node=(label,summary,icon,ids)=>({label,summary,icon,sourceLineIndices:ids});
 const map={genre:'敘事',title:'一起去公園',nodes:[node('起因','收到邀請','context',[0]),node('問題與解決','忘帶傘，朋友借傘','problem',[1,2]),node('結果','一起出遊回家','result',[3,4])]};
 const row={...example,studentTask:'',studentTaskEn:'',lines:[],questions:[{prompt:'事情怎麼發展？',answer:'朋友借傘後一起出遊。'}],discourseMap:map};
 const out=x=>shapeOutput({slidesBySlot:{s1:x}},req);
 assert.deepEqual(out(row).slides[0].discourseMap,map);
 const explanation={genre:'說明',title:'原文情境說明',nodes:[node('情境','接受邀請及未帶傘','context',[0,1]),node('後續','借傘並出遊','process',[2,3,4])]};
 assert.deepEqual(out({...row,discourseMap:explanation}).slides[0].discourseMap,explanation,'variable node counts; no fixed four');
 for(const nodes of [map.nodes.slice().reverse(),map.nodes.slice(1),[...map.nodes,{...map.nodes[0],sourceLineIndices:[0]}],[...map.nodes.slice(0,2),node('虛構','超出原文','result',[3,4,5])]])assert.equal(out({...row,discourseMap:{...map,nodes}}),null);
 assert.ok(out({...row,discourseMap:{genre:'',title:'',nodes:[]}}),'insufficient evidence may abstain; no fake map');
 assert.equal(out({...row,studentTaskEn:'Translate the whole article.'}),null,'no English aid on a no-task page');
 body.phase.sourceGroups=[[0,2],[1,3,4]];assert.equal(readInput(body),null);
});

test('latest guards constrain representation of same classroom scene, preserve exact reference and diagnose invalid drafts',()=>{
 const b=request('ppp-lex',[slot(1),slot(2),slot(3)]);b.source='公車、公園是已核對教材詞。小文搭公車去公園，和朋友碰面。';Object.assign(b.phase,{targets:['公車','公園'],designRevision:2,pedagogyRevision:3,assistanceRevision:1});
 const req=readInput(b),sp=makePrompt(req).schema.properties.slidesBySlot.properties;
 assert.deepEqual(sp.s1.properties.studentTaskEn.enum,['']);assert.deepEqual(sp.s2.properties.sceneDescription.enum,['沿用P1情境圖']);
 const p1={...example,studentTask:'',studentTaskEn:'',sceneDescription:'兩個人在車站等車。',lines:[{zh:'小文搭公車去公園。'},{zh:'朋友在公園等他。'}],vocab:[{w:'公車'},{w:'公園'}]};
 const p2={...example,studentTask:'',studentTaskEn:'',sceneDescription:'沿用P1情境圖',questions:[{prompt:'小文搭什麼車？',answer:'他搭公車。'},{prompt:'他去哪裡？',answer:'他去公園。'}]};
 const p3={...example,studentTask:'先觀察圖片，描述圖中交通，再用「公車」、「公園」向朋友說明新安排。',studentTaskEn:'Explain a new plan to your partner using 公車 and 公園.',sceneDescription:'兩人看手機交通路線。',productionTask:{mode:'communicative',role:'學生',audience:'同伴',purpose:'安排交通',product:'完整的新安排',scaffold:[],referenceOptional:true},questions:[{prompt:'和同伴說明安排。',answer:'我們搭公車去公園。'}]};
 const rows={s1:p1,s2:p2,s3:p3};const out=shapeOutput({slidesBySlot:rows},req);
 assert.equal(out.slides[1].sceneDescription,p1.sceneDescription);
 for(const [slot,patch,reason] of [['s2',{sceneDescription:'別的地方。'},'scene_mismatch'],['s1',{studentTaskEn:'Look at the picture.'},'task_english'],['s3',{sceneDescription:'沿用P1情境圖'},'scene_reference_invalid'],['s3',{studentTaskEn:'Use the bus and park.'},'task_english'],['s3',{questions:[{prompt:'和同伴說明。',answer:'走路去公園。'}]},'lexical_coverage']]){
 const diagnostic={};assert.equal(shapeOutput({slidesBySlot:{...rows,[slot]:{...rows[slot],...patch}}},req,diagnostic),null);assert.equal(diagnostic.reason,reason);
 }
 const split={...b,phase:{...b.phase,slots:[slot(2)],minutes:1,sceneAnchor:p1.sceneDescription}};
 assert.equal(shapeOutput({slidesBySlot:{s2:p2}},readInput(split)).slides[0].sceneDescription,p1.sceneDescription);
 delete split.phase.sceneAnchor;assert.equal(readInput(split),null,'P2-only without a verified anchor is rejected before an AI call');
 const single1=readInput({...b,phase:{...b.phase,slots:[slot(1)],minutes:1}});
 assert.equal(shapeOutput({slidesBySlot:{s1:p1}},single1).slides.length,1);
 const reason={};assert.equal(shapeOutput({slidesBySlot:{s1:{...p1,sceneDescription:''}}},single1,reason),null);assert.equal(reason.reason,'scene_anchor_missing');
 const single3=readInput({...b,phase:{...b.phase,slots:[slot(3)],minutes:1,sceneAnchor:p1.sceneDescription}});
 assert.equal(shapeOutput({slidesBySlot:{s3:p3}},single3).slides.length,1);
 assert.equal(shapeOutput({slidesBySlot:{s3:{...p3,sceneDescription:p1.sceneDescription}}},single3,reason),null);assert.equal(reason.reason,'production_same_scene');
});
test('extension dialogue reuses exact accepted turns without model retyping; modified turns reject',()=>{
 const b=request('ppp-dialog',[slot(1),slot(2)]);Object.assign(b.phase,{designRevision:2,pedagogyRevision:3,assistanceRevision:1,extensionDialogue:true});
 const turns=[{sp:'甲',zh:'你要去哪裡？'},{sp:'乙',zh:'我去公園。'},{sp:'甲',zh:'一起去好嗎？'},{sp:'乙',zh:'好啊。'}],p1={...example,studentTask:'',studentTaskEn:'',sceneDescription:'兩人在車站說話。',lines:turns,questions:[{prompt:'他要去哪裡？',answer:'他去公園。'},{prompt:'兩人一起去嗎？',answer:'是，他們一起去。'}]},p2={...example,studentTask:'',studentTaskEn:'',sceneDescription:'沿用P1情境圖',lines:[]};
 const req=readInput(b),out=shapeOutput({slidesBySlot:{s1:p1,s2:p2}},req);assert.deepEqual(out.slides[1].lines.map(({sp,zh})=>({sp,zh})),turns);
 const split={...b,phase:{...b.phase,slots:[slot(2)],minutes:1,sceneAnchor:p1.sceneDescription,dialogueAnchor:turns}};
 assert.deepEqual(shapeOutput({slidesBySlot:{s2:p2}},readInput(split)).slides[0].lines.map(({sp,zh})=>({sp,zh})),turns);
 const diagnostic={};assert.equal(shapeOutput({slidesBySlot:{s2:{...p2,lines:turns.slice(1)}}},readInput(split),diagnostic),null);assert.equal(diagnostic.reason,'extension_dialogue_mismatch');
 delete split.phase.dialogueAnchor;assert.equal(readInput(split),null,'extension P2-only without accepted turns stops before AI');
 const introOnly=readInput({...b,phase:{...b.phase,slots:[slot(1)],minutes:1}});
 for(const [lines,reason] of [[turns.slice(0,3),'extension_intro_turn_count'],[[...turns,...turns.slice(0,3)],'extension_intro_turn_count'],[turns.map(l=>({...l,sp:'甲'})),'extension_intro_roles'],[turns.map((l,i)=>i===0?{...l,sp:''}:l),'extension_intro_roles']]){
  const diagnostic={};assert.equal(shapeOutput({slidesBySlot:{s1:{...p1,lines}}},introOnly,diagnostic),null);assert.equal(diagnostic.reason,reason);assert.equal(diagnostic.slot,'s1');
 }
});

test('latest Edge P3 visual task must reference the actual picture and then autonomous new use; prior true B1 failure shapes reject',()=>{
 const b=request('ppp-form',[slot(3)]);b.source='居民使用公共空間。只要先預約，就可以使用。資料完整才能完成申請。';Object.assign(b.phase,{designRevision:2,pedagogyRevision:3,assistanceRevision:1,construction:'只要……就……'});
 const req=readInput(b),row={...example,sceneDescription:'兩人在社區服務櫃台詢問預約。',studentTask:'先觀察圖片，用「只要……就……」描述圖中規則，再向同伴說明新空間的使用條件。',studentTaskEn:'First observe the picture and describe the rules using 只要……就……, then explain the new conditions to a partner.',productionTask:{mode:'communicative',role:'學生',audience:'同伴',purpose:'說明條件',product:'完整口語說明',scaffold:[],referenceOptional:true},questions:[{prompt:'你會怎麼向同伴說明？',answer:'只要先在櫃台預約，就可以使用。'}]};
 assert.match(makePrompt(req).prompt,/先觀察圖片，描述圖中情境，再向/);
 assert.match(makePrompt(req).prompt,/title、body 都必須非空/);
 assert.ok(shapeOutput({slidesBySlot:{s3:row}},req));
 for(const task of ['請用「只要……就……」說明設施借用的條件和結果。','請用「只要……就……」說明活動中心借用流程。','先看地圖，再用「只要……就……」向同伴說明交通。']){
  const diagnostic={};assert.equal(shapeOutput({slidesBySlot:{s3:{...row,studentTask:task}}},req,diagnostic),null);assert.equal(diagnostic.reason,'production_visual_task');
 }
 for(const key of ['title','body']){const diagnostic={};assert.equal(shapeOutput({slidesBySlot:{s3:{...row,[key]:''}}},req,diagnostic),null);assert.equal(diagnostic.reason,'missing_'+key);assert.equal(diagnostic.slot,'s3');}
});

test('latest P3 provider schema omits preexposed fields, server fills empty arrays and rejects malformed or nonempty input without altering P1/P2',()=>{
 const b=request('ppp-dialog',[slot(1),slot(2),slot(3)]);Object.assign(b.phase,{designRevision:2,pedagogyRevision:3,assistanceRevision:1,extensionDialogue:true});
 const req=readInput(b),schema=makePrompt(req).schema.properties.slidesBySlot.properties;
 assert(schema.s1.properties.lines&&schema.s2.properties.lines&&schema.s1.properties.vocab&&schema.s2.properties.vocab);
 assert(!Object.hasOwn(schema.s3.properties,'lines')&&!Object.hasOwn(schema.s3.properties,'vocab'));
 assert(!schema.s3.required.includes('lines')&&!schema.s3.required.includes('vocab'));assert.equal(schema.s3.additionalProperties,false);
 assert.match(makePrompt(req).prompt,/schema 刻意不含 lines\/vocab/);
 const turns=[{sp:'甲',zh:'你要去市場嗎？'},{sp:'乙',zh:'我下午去。'},{sp:'甲',zh:'我們一起走好嗎？'},{sp:'乙',zh:'好。'}],scene='兩個人在市場入口談出門時間。';
 const p1={...example,studentTask:'',studentTaskEn:'',sceneDescription:scene,lines:turns,vocab:[{w:'市場'}],questions:[{prompt:'他要去哪裡？',answer:'市場。'},{prompt:'他何時去？',answer:'下午。'}]},p2={...example,studentTask:'',studentTaskEn:'',sceneDescription:'沿用P1情境圖',lines:[],vocab:[{w:'市場'}]};
 const p3={title:'重新約時間',body:'先交代兩人的角色與限制。',studentTask:'與朋友協調另一個活動的時間。',studentTaskEn:'Arrange a new activity time with your friend.',sceneDescription:'兩個人在圖書館前確認活動時間。',questions:[{prompt:'你會如何安排？',answer:'我們改成下午四點見面。'}],productionTask:{mode:'communicative',role:'朋友',audience:'同伴',purpose:'協調時間',product:'共同確認的新時間',scaffold:[],referenceOptional:true}};
 const out=x=>{const diagnostic={};return {result:shapeOutput({slidesBySlot:{s1:p1,s2:p2,s3:x}},req,diagnostic),diagnostic};};
 const good=out(p3).result;assert.ok(good);assert.deepEqual(good.slides[2].lines,[]);assert.deepEqual(good.slides[2].vocab,[]);assert.equal(good.slides[0].lines.length,4);assert.deepEqual(good.slides[1].lines,good.slides[0].lines);assert.equal(good.slides[0].vocab[0].w,'市場');
 assert.ok(out({...p3,lines:[],vocab:[]}).result,'compatible explicitly empty arrays remain valid');
 for(const [field,value] of [['lines',[{zh:'提前顯示答案'}]],['lines',[{}]],['lines',null],['vocab',[{w:'預先詞卡'}]],['vocab',[{}]],['vocab','']]){
  const bad=out({...p3,[field]:value});assert.equal(bad.result,null);assert.deepEqual(bad.diagnostic,{reason:'production_preexposed',slot:'s3',field});
 }
 const legacy=readInput({...b,phase:{...b.phase,pedagogyRevision:0,assistanceRevision:0,extensionDialogue:false}});
 assert(makePrompt(legacy).schema.properties.slidesBySlot.properties.s3.properties.lines&&makePrompt(legacy).schema.properties.slidesBySlot.properties.s3.properties.vocab);
});

test('latest original and extension dialogue P1 provider requires two named comprehension clues, normalizes both and rejects one/duplicate/malformed',()=>{
 const turns=[{sp:'A',zh:'我們星期五下午去圖書館，好嗎？'},{sp:'B',zh:'不行，我要上課。'},{sp:'A',zh:'那改星期六上午九點。'},{sp:'B',zh:'好，我在門口等你。'}],sourceText=turns.map(l=>l.sp+'：'+l.zh).join('\n');
 const first={prompt:'B 為什麼星期五不能去？',answer:'因為他要上課。'},second={prompt:'最後約在什麼時間？',answer:'星期六上午九點。'};
 for(const extensionDialogue of [false,true]){
  const b=request('ppp-dialog',[slot(1)]);b.source=sourceText;Object.assign(b.phase,{designRevision:2,pedagogyRevision:3,assistanceRevision:1,extensionDialogue,...(!extensionDialogue?{originalLines:turns}:{})});
  const req=readInput(b),schema=makePrompt(req).schema.properties.slidesBySlot.properties.s1;
  assert.deepEqual(schema.properties.comprehensionQA.required,['first','second']);assert(!Object.hasOwn(schema.properties,'questions'));assert.equal(schema.properties.comprehensionQA.additionalProperties,false);
  const row={...example,studentTask:'',studentTaskEn:'',sceneDescription:'兩位同伴在圖書館前協調時間。',lines:turns,comprehensionQA:{first,second}};delete row.questions;
  const out=x=>{const diagnostic={};return {result:shapeOutput({slidesBySlot:{s1:x}},req,diagnostic),diagnostic};};
  const result=out(row).result;assert.ok(result);assert.deepEqual(result.slides[0].questions.map(({prompt,answer})=>({prompt,answer})),[first,second]);assert.deepEqual(result.slides[0].lines.map(({sp,zh})=>({sp,zh})),turns);
  const legacy={...row,questions:[first,second]};delete legacy.comprehensionQA;assert.ok(out(legacy).result);
  for(const [patch,reason] of [[{comprehensionQA:{first}},'dialogue_comprehension_shape'],[{comprehensionQA:{first,second:{...second,answer:''}}},'dialogue_comprehension_clues'],[{comprehensionQA:{first,second:{...second,prompt:first.prompt}}},'dialogue_comprehension_clues'],[{comprehensionQA:{first,second:{...second,answer:first.answer}}},'dialogue_comprehension_clues'],[{questions:[first,second]},'dialogue_comprehension_ambiguous']]){
   const bad=out({...row,...patch});assert.equal(bad.result,null);assert.equal(bad.diagnostic.reason,reason);assert.equal(bad.diagnostic.slot,'s1');
  }
  assert.equal(out({...legacy,questions:[first]}).diagnostic.reason,'dialogue_comprehension_clues');
 }
});
test('latest discourse P3 named organization guides canonicalize to ordered scaffold, reject missing/duplicate and keep hidden answers',()=>{
 const b=request('ppp-text',[slot(3)]);Object.assign(b.phase,{designRevision:2,pedagogyRevision:3,assistanceRevision:1});
 const req=readInput(b),schema=makePrompt(req).schema.properties.slidesBySlot.properties.s3;
 assert.deepEqual(schema.properties.productionTask.properties.organizationGuides.required,['first','second']);assert(!Object.hasOwn(schema.properties.productionTask.properties,'scaffold'));
 const row={...example,studentTask:'向同伴依原文組織方式說明共享活動的新計畫。',studentTaskEn:'Explain your new shared activity plan to a partner.',sceneDescription:'兩位同伴在社區討論新活動。',questions:[{prompt:'你有什麼建議？',answer:'先說明目前的問題，再提出解決方法。'}],productionTask:{mode:'communicative',role:'居民',audience:'同伴',purpose:'提出改善建議',product:'連貫口語提案',organizationGuides:{first:'先說明現有問題',second:'再說明改善方式'},referenceOptional:true}};
 const out=x=>{const diagnostic={};return {result:shapeOutput({slidesBySlot:{s3:x}},req,diagnostic),diagnostic};};
 assert.deepEqual(out(row).result.slides[0].productionTask.scaffold,['先說明現有問題','再說明改善方式']);
 const legacy={...row,productionTask:{...row.productionTask,scaffold:['先說明現有問題','再說明改善方式']}};delete legacy.productionTask.organizationGuides;assert.ok(out(legacy).result);
 assert.equal(out({...row,productionTask:{...row.productionTask,organizationGuides:{first:'問題',second:'問題'}}}).diagnostic.reason,'discourse_organization_clues');
 assert.equal(out({...legacy,productionTask:{...legacy.productionTask,scaffold:['問題']}}).diagnostic.reason,'discourse_organization_clues');
 assert.equal(out({...row,questions:[{prompt:'你會怎麼說？',answer:''}]}).diagnostic.reason,'new_scene_missing');
});

test('split source dialogue locks original lines, requires exact evidence, and rejects causal question without explicit reason',()=>{
 const turns=[{sp:'A',zh:'我們星期六九點見面。'},{sp:'B',zh:'好，我在車站門口等你。'}],b=request('ppp-dialog',[{...slot(1),sourceLines:turns}]);b.source=turns.map(l=>l.sp+'：'+l.zh).join('\n')+'\n這是核對教材的原對話。';Object.assign(b.phase,{designRevision:2,pedagogyRevision:3,assistanceRevision:1,blockRevision:1,originalLines:turns});
 const req=readInput(b),schema=makePrompt(req).schema.properties.slidesBySlot.properties.s1;
 assert(!Object.hasOwn(schema.properties,'lines'));assert(schema.properties.comprehensionQA.properties.first.required.includes('evidence'));
 const first={prompt:'他們幾點見面？',answer:'星期六九點',evidence:'我們星期六九點見面。'},second={prompt:'B 在哪裡等？',answer:'車站門口',evidence:'好，我在車站門口等你。'};
 const row={...example,studentTask:'',studentTaskEn:'',sceneDescription:'兩名同伴在車站確認時間。',comprehensionQA:{first,second}};delete row.questions;delete row.lines;
 const out=x=>{const diagnostic={};return {result:shapeOutput({slidesBySlot:{s1:x}},req,diagnostic),diagnostic};};
 const good=out(row).result;assert.ok(good);assert.deepEqual(good.slides[0].lines.map(({sp,zh})=>({sp,zh})),turns);assert.equal(good.slides[0].questions[0].sourceEvidence,first.evidence);
 assert.equal(out({...row,lines:[{sp:'A',zh:'捏造內容。'}]}).diagnostic.reason,'source_lines_changed');
 assert.equal(out({...row,comprehensionQA:{first:{...first,evidence:'他們臨時改約。'},second}}).diagnostic.reason,'dialogue_evidence_unverified');
 assert.equal(out({...row,comprehensionQA:{first:{...first,prompt:'為什麼他們星期六見面？'},second}}).diagnostic.reason,'dialogue_cause_not_explicit');
 const ext=request('ppp-dialog',[slot(1)]);Object.assign(ext.phase,{designRevision:2,pedagogyRevision:3,assistanceRevision:1,blockRevision:1,extensionDialogue:true});
 const extension=[{sp:'A',zh:'你星期五能來嗎？'},{sp:'B',zh:'不能，因為我要上課。'},{sp:'A',zh:'那改到星期六。'},{sp:'B',zh:'好。'}],r={...row,lines:extension,comprehensionQA:{first:{prompt:'為什麼不能來？',answer:'因為我要上課。',evidence:'不能，因為我要上課。'},second:{prompt:'改到哪一天？',answer:'星期六',evidence:'那改到星期六。'}}};
 assert.ok(shapeOutput({slidesBySlot:{s1:r}},readInput(ext)));
});
test('split discourse P2 omits model lines and preserves exact original sentences for each paragraph',()=>{
 const rows=[{sp:'',zh:'社區先設置借用地點。'},{sp:'',zh:'居民依照規定歸還。'}],b=request('ppp-text',[{...slot(2),sourceLines:rows}]);b.source=rows.map(l=>l.zh).join('')+'\n大家一起維護公共資源。';Object.assign(b.phase,{designRevision:2,pedagogyRevision:3,assistanceRevision:1,blockRevision:1,originalLines:rows});
 const req=readInput(b);assert(!Object.hasOwn(makePrompt(req).schema.properties.slidesBySlot.properties.s2.properties,'lines'));
 const row={...example,studentTask:'',studentTaskEn:'',questions:rows.map((l,i)=>({prompt:'原文第 '+(i+1)+' 句說了什麼？',answer:l.zh}))};delete row.lines;
 const result=shapeOutput({slidesBySlot:{s2:row}},req);assert.deepEqual(result.slides[0].lines.map(({sp,zh})=>({sp,zh})),rows);
 assert.equal(shapeOutput({slidesBySlot:{s2:{...row,questions:row.questions.slice(0,1)}}},req),null);
});

test('split lexical P1 canonicalizes exact confirmed targets and rejects renamed, extra or missing vocabulary',()=>{
 const b=request('ppp-lex',[slot(1)]);b.source='車站、搭車是已核對詞。朋友在車站等車，等一會兒一起搭車去市場。';Object.assign(b.phase,{designRevision:2,pedagogyRevision:3,blockRevision:1,targets:['車站','搭車']});
 const req=readInput(b),schema=makePrompt(req).schema.properties.slidesBySlot.properties.s1;assert(!Object.hasOwn(schema.properties,'vocab'));assert.deepEqual(schema.properties.vocabAid.required,['w1','w2']);
 const row={...example,studentTask:'',sceneDescription:'兩人在車站候車準備搭車。',lines:[{zh:'我們在車站等朋友。'},{zh:'等朋友來，再一起搭車。'}],questions:[{prompt:'他們在哪裡？',answer:'他們在車站。'}],vocabAid:{w1:{py:'chēzhàn',tr:''},w2:{py:'dāchē',tr:''}}};delete row.vocab;
 const out=x=>{const diagnostic={};return {result:shapeOutput({slidesBySlot:{s1:x}},req,diagnostic),diagnostic};};
 assert.deepEqual(out(row).result.slides[0].vocab.map(x=>x.w),['車站','搭車']);assert.equal(out({...row,vocabAid:{w1:row.vocabAid.w1}}).diagnostic.reason,'vocabulary_aid_shape');
 const legacy={...row,vocab:[{w:'搭車'},{w:'車站'}]};delete legacy.vocabAid;assert.deepEqual(out(legacy).result.slides[0].vocab.map(x=>x.w),['車站','搭車']);
 assert.equal(out({...legacy,vocab:[{w:'車站'},{w:'搭公車'}]}).diagnostic.reason,'vocabulary_target_changed');
 assert.equal(out({...legacy,vocab:[...legacy.vocab,{w:'公園'}]}).diagnostic.reason,'vocabulary_target_changed');
});

test('R9.1 extension dialogue checkpoints turns without questions; fixed-ID comprehension reconstructs exact quotes and refuses forged or unsupported evidence',()=>{
 const b=request('ppp-dialog',[slot(1)]);Object.assign(b.phase,{designRevision:2,pedagogyRevision:3,assistanceRevision:1,extensionDialogue:true,blockRevision:1,dialogueBlock:'turns'});
 const turns=[{sp:'甲',zh:'你星期五能來嗎？'},{sp:'乙',zh:'不能，因為我要上課。'},{sp:'甲',zh:'那改星期六上午九點。'},{sp:'乙',zh:'好，我在門口等你。'}],scene='兩位同伴在圖書館門口確認約定時間。';
 const turnRequest=readInput(b),turnSchema=makePrompt(turnRequest).schema.properties.slidesBySlot.properties.s1;
 assert(turnSchema.properties.lines);assert(!turnSchema.properties.questions&&!turnSchema.properties.comprehensionQA);
 const row={...example,studentTask:'',studentTaskEn:'',sceneDescription:scene,lines:turns};delete row.questions;
 const out=(r,req)=>{const diagnostic={};return {result:shapeOutput({slidesBySlot:{s1:r}},req,diagnostic),diagnostic};};
 const accepted=out(row,turnRequest).result.slides[0];assert.deepEqual(accepted.lines.map(({sp,zh})=>({sp,zh})),turns);assert.deepEqual(accepted.questions,[]);
 assert.equal(out({...row,questions:[{prompt:'提前問題',answer:'提前答案'}]},turnRequest).diagnostic.reason,'dialogue_turns_preexposed');
 assert.equal(out({...row,lines:turns.slice(0,3)},turnRequest).diagnostic.reason,'extension_intro_turn_count');
 const next=readInput({...b,phase:{...b.phase,dialogueBlock:'comprehension',sceneAnchor:scene,dialogueAnchor:turns}}),schema=makePrompt(next).schema.properties.slidesBySlot.properties.s1;
 assert.deepEqual(Object.keys(schema.properties),['comprehensionQA']);assert.deepEqual(schema.properties.comprehensionQA.properties.first.required,['prompt','quoteId']);
 assert(schema.properties.comprehensionQA.properties.first.properties.quoteId.enum.includes('t2q3'));
 const first={prompt:'為什麼星期五不能來？',quoteId:'t2q3'},second={prompt:'最後幾點見面？',quoteId:'t3q1'};
 const good=out({comprehensionQA:{first,second}},next).result.slides[0];assert.equal(good.questions[0].answer,'因為我要上課');assert.equal(good.questions[0].sourceEvidence,turns[1].zh);assert.equal(good.questions[1].answer,turns[2].zh);assert.deepEqual(Object.keys(good),['slotId','questions']);
 assert.equal(out({comprehensionQA:{first:{...first,quoteId:'t8q9'},second}},next).diagnostic.reason,'dialogue_evidence_id');
 assert.equal(out({comprehensionQA:{first:{...first,evidence:'臨時有事'},second}},next).diagnostic.reason,'dialogue_evidence_id');
 assert.equal(out({comprehensionQA:{first,second:{...second,quoteId:'t2q1'}}},next).diagnostic.reason,'dialogue_comprehension_clues');
 assert.equal(out({comprehensionQA:{first:{...first,quoteId:'t1q1'},second}},next).diagnostic.reason,'dialogue_cause_not_explicit');
 assert.equal(out({comprehensionQA:{first,second},lines:turns},next).diagnostic.reason,'dialogue_comprehension_shape');
 assert.equal(readInput({...b,phase:{...b.phase,dialogueBlock:'comprehension'}}),null,'cannot ask comprehension without verified turns and scene');
});

test('latest server prompt applies all three teacher-selected teaching methods to each module and 3P slot, independent of arbitrary client instruction',()=>{
 const methods=['構式型','溝通型','任務型'],ids=['ppp-lex','ppp-form','ppp-dialog','ppp-text'];
 // The client preview and server-owned method contract must stay synchronized.
 const html=readFileSync(new URL('../launch.html',import.meta.url),'utf8');
 const frontMatrix=new Function(html.slice(html.indexOf('const CLASSROOM_METHOD_STEPS='),html.indexOf('const CLASSROOM_CONTENT_INSTRUCTION='))+'return CLASSROOM_METHOD_STEPS;')();
 for(const id of ids)for(let step=1;step<=3;step++){
  const prompts=methods.map(method=>{
   const body=request(id,[slot(step,'共同的活動（不可作為方法替代）')]);body.method=method;
   Object.assign(body.phase,{designRevision:2,pedagogyRevision:3,assistanceRevision:1,sceneAnchor:'兩位同伴在圖書館門口討論週末見面的時間。'});
   const req=readInput(body);assert.ok(req,id+' P'+step+' '+method);
   const {prompt,schema}=makePrompt(req);assert(prompt.includes('本課教師選定教學法：'+method));assert(prompt.includes(frontMatrix[method][id][step-1]));
   assert.match(prompt,/P2 同原情境，P3 新／平行情境，不預先顯示答案/);
   assert.match(prompt,/不可只寫方法名稱或改標題/);
   if(step===3){const p=schema.properties.slidesBySlot.properties.s3.properties;assert(!Object.hasOwn(p,'lines'));assert(!Object.hasOwn(p,'vocab'));}
   return prompt;
  });
  assert.equal(new Set(prompts).size,3,id+' P'+step);
 }
});
test('language review takes task-only literal targets and lexical aid kinds without changing older exact field response',()=>{
 const body={action:'slide_language_review',level:'A2',title:'英文輔助',body:'必要語言輔助',fields:[
  {id:'aid-1',text:'運用「不論……都……」說明情況。',needPy:false,needTr:true,aidKind:'task',targets:['不論……都……']},
  {id:'aid-2',text:'公園',needPy:true,needTr:true,aidKind:'vocab'},
  {id:'legacy',text:'星期六去公園。',needPy:true,needTr:true}
 ],translationLanguage:'en'};
 const req=readInput(body);assert.ok(req);assert.deepEqual(req.fields[0].targets,['不論……都……']);assert.equal(req.fields[1].aidKind,'vocab');assert.equal(req.fields[2].aidKind,undefined);
 assert.match(makePrompt(req).prompt,/Keep every literal item in that field’s targets unchanged/);
 const res=shapeOutput({fieldsById:{'aid-1':{py:'oops',tr:'Use 「不論……都……」 to describe the situation.'},'aid-2':{py:'gōngyuán',tr:'park'},legacy:{py:'xīngqīliù qù gōngyuán',tr:'Go to the park on Saturday.'}},questions:[]},req);
 assert.deepEqual(res.fields[0],{id:'aid-1',text:body.fields[0].text,py:'',tr:'Use 「不論……都……」 to describe the situation.'});
 for(const targets of [['不論都'],['不論……都……','不論……都……'],['不存在']])assert.equal(readInput({...body,fields:[{...body.fields[0],targets}]}),null);
});
