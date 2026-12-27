const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'../launch.html'),'utf8');
const start=html.indexOf('function slideAidTaskTargets('),end=html.indexOf('function paintSlideEnglishRepair(',start);
const taskStart=html.indexOf('function classroomTaskEnglishValid('),taskEnd=html.indexOf('function classroomDiscourseMapValid(',taskStart);
assert(start>0&&end>start&&taskStart>0&&taskEnd>taskStart);
const validEnglish=(v,t)=>typeof v==='string'&&v!==t&&/[A-Za-z]/u.test(v)&&!/[\p{Script=Han}]/u.test(v)?v:'';
const T=(x,max=10000)=>typeof x==='string'?x.trim().slice(0,max):'',A=x=>Array.isArray(x)?x:[];
const vocab=v=>typeof v==='string'?{w:v,py:'',tr:''}:{w:v?.w||v?.word||'',py:v?.py||'',tr:v?.tr||v?.translation||v?.en||''};
const mk=(phase,stage,extra)=>({lessonTiming:{phaseId:'ppp-'+phase,phase:stage},...extra});
const text='請用「不論……都……」和「科技」各說一個情況。';
const lex=mk('lex','呈現',{vocab:['科技',{w:'便利',tr:'Convenience.'},{w:'地點',py:'dìdiǎn',tr:'Location.'},'便利'],lines:[{zh:'教材原文',tr:''}],questions:[{prompt:'第一問',answer:'回答一'}],teacherNotes:'私有指引'});
const task=mk('form','產出',{studentTask:text,studentTaskEnOmitted:'teacher-edited',lessonTiming:{phaseId:'ppp-form',phase:'產出',targetTerms:['不論……都……','科技'],assistanceRevision:1},lines:[{zh:'不論在哪裡，都能學習。',tr:''}]});
const legacy=mk('text','產出',{studentTask:'請回答文章後面的任務。'});
const nonTask=mk('dialog','練習',{vocab:[{w:'不應翻譯'}],lines:[],questions:[]});
for(let i=0;i<185;i++){nonTask.lines.push({zh:'原文第'+i+'句'});nonTask.questions.push({prompt:'第'+i+'問',answer:'第'+i+'答'});}
const existing=mk('text','產出',{studentTask:'使用「首先」敘述。',studentTaskEn:'Begin your description with 「首先」.'});
for(let i=0;i<13;i++)lex.vocab.push({w:'補詞'+i,py:'bǔcí'});
const unit={slides:[lex,task,legacy,nonTask,existing],fallback:{'科技':{values:{en:'Technology'}}},sourceChecked:true,goals:['目標']};
const old=JSON.stringify(unit.slides.map(s=>({lines:s.lines,questions:s.questions,teacherNotes:s.teacherNotes,studentTask:s.studentTask})));
let saved=0,requests=[],reports=[],reviewed={checked:true};
const ctx={T,A,slideEnglish:validEnglish,slideGuideVocab:vocab,slideViewDecks:new WeakMap(),slidePatternFrame:()=>'',slideModuleId:s=>s.lessonTiming?.phaseId?.slice(4)||'other',slidePppStage:s=>s.lessonTiming?.phase||'',slideLayoutKey:()=>'',slideLessonTerms:(d)=>new Map(Object.entries(d.fallback||{})),slideWithEnglish:(_old,v)=>v,unit,prepUserKey:'teacher-one',prepStaffOpen:()=>true,slideDraftReceipts:new WeakSet(),slideDirtyUnits:new WeakSet(),$:()=>reviewed,setSlideStatus(){}};
vm.createContext(ctx);vm.runInContext(html.slice(taskStart,taskEnd)+html.slice(start,end)+'\nthis.repair=repairSlideEnglish;this.count=slideRepairEnglishCount;this.counts=slideAidMissing;this.response=slideExactEnglishResponse;this.task=slideAidTaskEnglish;this.targets=slideAidTaskTargets',ctx);
const counts=d=>JSON.parse(JSON.stringify(ctx.counts(d)));
(async()=>{
 assert.equal(ctx.response('沒有英文','中文'),'');assert.equal(ctx.response('中文','中文'),'');assert.equal(ctx.response('[vi] xin chao','中文'),'');assert.equal(ctx.response('English: Example answer.','中文'),'Example answer.');
 assert.equal(ctx.task('Use 「不論...都...」 and 科技.',text,['不論……都……','科技'],true),'');
 assert.equal(ctx.task('Use 「不論……都……」 and 科技 to describe it. 另一句',text,['不論……都……','科技'],true),'');
 assert.ok(ctx.task('Use 「不論……都……」 and 科技 to describe two situations.',text,['不論……都……','科技'],true));
 const published=JSON.parse(fs.readFileSync(path.join(__dirname,'../data/guest-b1/lesson.json'),'utf8'));for(const [i,p] of published.slides.entries())if(p.studentTask&&p.studentTaskEn)assert(ctx.task(p.studentTaskEn,p.studentTask,ctx.targets(p,published)),'approved demo translation page '+(i+1)+' remains usable: '+ctx.targets(p,published));
 const before=counts(unit);assert.equal(before.taskEnglish,2);assert(before.total<30);assert(before.vocabPinyin>0);assert.equal(before.vocabEnglish,14);
 const first=await ctx.repair(unit,{persist(){saved++;return true;},wait:async()=>{},report:r=>reports.push(r),request:async fields=>{
  requests.push(fields);if(requests.length===2)throw Error('quota');
  return {fields:fields.map(f=>({...f,py:'kējì',tr:f.aidKind==='task'?'Bad translation.':f.text==='補詞0'?'中文':'English meaning.'}))};
 }});
 assert.equal(first.failure.message,'quota');assert.equal(requests[0].length,12);assert(first.counts.total>0);
 assert.equal(lex.vocab[0].tr,undefined,'an already usable word gloss from checked source is not regenerated');
 assert.equal(lex.vocab[0].py,'kējì');assert.equal(lex.vocab[1].tr,'Convenience.');assert.equal(lex.vocab[2].tr,'Location.');
 assert.equal(lex.vocab[3].tr,'Convenience.');assert.equal(reviewed.checked,false);assert(saved>=2);
 const recovered=[];const second=await ctx.repair(unit,{persist:()=>true,wait:async()=>{},request:async fields=>{
  recovered.push(...fields);return {fields:fields.map(f=>({...f,py:'bǔcí',tr:f.aidKind==='task'?'Complete the task '+(f.targets||[]).join(' ')+' in English.':'English meaning.'}))};
 }});
 assert.equal(second.counts.total,0);assert.equal(new Set(recovered.map(f=>f.text)).size,recovered.length);assert(recovered.every(f=>f.aidKind==='vocab'||f.aidKind==='task'&&f.needPy===false&&f.needTr===true));
 assert.match(task.studentTaskEn,/不論……都…….*科技/);assert.equal(task.studentTaskEnOmitted,undefined);assert.equal(existing.studentTaskEn,'Begin your description with 「首先」.');
 assert.equal(JSON.stringify(unit.slides.map(s=>({lines:s.lines,questions:s.questions,teacherNotes:s.teacherNotes,studentTask:s.studentTask}))),old);assert.equal(unit.sourceChecked,true);assert.deepEqual(unit.goals,['目標']);
 assert(requests.flat().concat(recovered).every(f=>!/^原文|^第\d+問|私有指引|不應翻譯/.test(f.text)));
 // Teacher edit during the request retained; a mis-echo never accepted; wrong user also ignored.
 const x={slides:[mk('text','產出',{studentTask:'任務甲'}),mk('text','產出',{studentTask:'任務乙'})]};ctx.unit=x;
 const result=await ctx.repair(x,{persist:()=>true,request:async fields=>{x.slides[0].studentTaskEn='Teacher translation.';return {fields:fields.map(f=>({...f,text:f.text==='任務乙'?'錯誤原文':f.text,tr:'Invalid replacement.'}))};}});
 assert.equal(x.slides[0].studentTaskEn,'Teacher translation.');assert.equal(x.slides[1].studentTaskEn,undefined);assert.equal(result.missing,1);
 const y={slides:[mk('text','產出',{studentTask:'任務丙'})]};ctx.unit=y;
 await ctx.repair(y,{persist:()=>{throw Error('must not write another teacher');},request:async fields=>{ctx.prepUserKey='teacher-two';return {fields:fields.map(f=>({...f,tr:'Describe it.'}))};}});
 assert.equal(y.slides[0].studentTaskEn,undefined);
 console.log('PASS scoped aid audit (185 original lines/QA ignored), exact task targets, pinyin split, existing valid data, quota resume, teacher edits, mismatched echoes, auth and source fidelity.');
})().catch(e=>{console.error(e);process.exitCode=1});
