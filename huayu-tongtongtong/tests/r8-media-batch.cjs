// Synthetic, network-free integration of the exact production batch functions.
// The real teacher UI + RPC/storage routes are separately exercised by
// study-full-course-batch.cjs and study-audio-editor.test.cjs.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),crypto=require('node:crypto');
const source=fs.readFileSync(path.join(__dirname,'../launch.html'),'utf8');
const between=(a,b)=>{const x=source.indexOf(a),y=source.indexOf(b,x+1);assert(x>=0&&y>x,a);return source.slice(x,y)};
const parts=[
 between('let prepBatchLease=null','function prepSnapshot(){'),
 between('const STUDY_TAIWAN_VOICES=','async function studyReadClip'),
 between('function studyAudioRowState(','const studyAudioNotices='),
 between('async function checkpointFullStudyBatch(','function studyGuideBatchItems'),
 source.match(/function studyDraftCanonical\(x\)\{[\s\S]*?\n\}/)[0]
];
const sample='data:audio/mpeg;base64,SUQzAAAAAAAAAAAAAA==',teacher='teacher-fixture',draftId='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const id=()=>crypto.randomUUID(),makeRecord=(zh,sp='')=>({sp,zh,base:zh,voice:sp==='B'?'male':'female',voiceName:sp==='B'?'zh-TW-YunJheNeural':'zh-TW-HsiaoChenNeural',audioSpeaker:sp,audioStatus:'ready',playlistIds:[id()]});
const row=(studyUnit)=>({prompt:'請練習',options:[],material:{},media:{enabled:false,read:{prompt:true}},studyUnit:{designRevision:1,words:[],learning:{modelLines:[]},practice:{sourceExercises:[]},production:{},...studyUnit}});
const long='明天我們先參觀圖書館的展覽，看看不同地區的地圖與各式各樣的書籍，並說出大家最喜歡的作品。接著，小組討論如何安排下個月的讀書會，選擇適合的地點與時間，並決定每位同學負責的工作。最後，每位同學提出一項實際建議，向全班說明怎麼讓活動更容易參加並照顧不同的需要。';
const records=Array.from({length:202},(_,i)=>makeRecord('已核對的示範句第'+(i+1)+'句。'));
const words=Array.from({length:31},(_,i)=>({w:'測試詞'+(i+1),py:'',tr:''}));assert.equal(words.length,31);
const initial={title:'R8 音檔測試',source:'已核對教材',tbcl:'4',study:[...Array.from({length:4},(_,i)=>row({learning:{modelLines:records.slice(i*55,(i+1)*55)}})),row({words,production:{reference:long}})],slides:[],exam:[]};
const clone=x=>JSON.parse(JSON.stringify(x));
function backend(){
 return {draft:null,revision:0,ids:new Map(records.flatMap(r=>r.playlistIds.map(id=>[id,sample]))),ledger:new Map(),calls:[],reads:[],writes:[],now:1000,failCall:33,failStatus:429,conflictAt:0,readFail:null,ttsPending:0};
}
function runtime(d,b){
 const A=x=>Array.isArray(x)?x:[],T=(x,n=800)=>typeof x==='string'?x.trim().slice(0,n):'',activityMediaId=x=>typeof x==='string'&&/^[a-f0-9-]{36}$/.test(x)?x:'',okAudio=x=>typeof x==='string'&&x.startsWith('data:audio/'),storageIds=x=>A(x).length&&A(x).every(activityMediaId)?x:[];
 const c={console,TextEncoder,Map,Set,WeakMap,Object,JSON,Array,Number,Error,AbortSignal,crypto:crypto.webcrypto,Date:class extends Date{static now(){return b.now;}},setTimeout:(f,n)=>{b.now+=n;f();},
  A,T,activityMediaId,okAudio,teacherStudyStorageIds:storageIds,teacherStudyReady:v=>storageIds(v?.playlistIds).length,studyReaderKey:v=>String(v||'').replace(/\s+/gu,''),
  activeStudyReader:d=>d.study.find(x=>x.reader)?.reader||null,studyCycleVoiceParts:m=>m?.parts||[],studyAudioLines:(v,r)=>[r.stimulus?v.stimulus:'',r.prompt?v.prompt:'',r.options?(v.options||[]).join('、'):''].filter(Boolean),azureDialogueTurns:()=>null,
  unit:clone(d),prepUserKey:teacher,slideAssetOwner:teacher,jwt:'fixture',seatSession:null,sceneBatchRun:null,durablePrep:b.revision?{id:draftId,revision:b.revision}:null,studyAudioTeacherPreview:null,studyAudioRuns:new WeakMap(),studyFullCourseRuns:new WeakMap(),slideAssetId:activityMediaId,
  $:()=>({checked:false}),checkpointStudyAudio:()=>true,showStudyAudioNotice:()=>{},teacherMediaStorageReady:async()=>{},studyAudioHash:async s=>crypto.createHash('sha256').update(s).digest('hex'),studyReadClip:async()=>null,
  storeActivityMedia:async a=>{const i=id();b.ids.set(i,a);b.writes.push(i);return i;},
  readActivityMedia:async i=>{b.reads.push(i);if(b.readFail===i)throw Object.assign(Error('synthetic storage network outage'),{status:503});assert(b.ids.has(i),'owner storage read must resolve exact registered ID');return b.ids.get(i);},
  req:async(_path,p)=>{const list=p.turns||[p];assert(list.every(t=>t.voice==='male'||t.voice==='female'));const start=b.now;b.now+=317;b.calls.push({text:p.text,voice:p.voice,turns:p.turns?clone(p.turns):undefined,start,end:b.now});if(b.calls.length===b.failCall)throw Object.assign(Error('synthetic quota/authorization stop'),{status:b.failStatus});return {provider:'azure',audio:sample,voices:list.map(t=>t.voice==='male'?'zh-TW-YunJheNeural':'zh-TW-HsiaoChenNeural')};},
  api:async (n,p)=>{
   if(n==='prep_drafts'){
    if(p.p_action==='save'){
     if(b.conflictAt===b.revision+1)throw Object.assign(Error('revision conflict'),{code:'40001'});
     assert.equal(p.p_revision,b.revision||null);assert.equal(p.p_id,b.revision?draftId:null);b.draft=clone(p.p_data);b.revision++;return {id:draftId,revision:b.revision};
    }
    if(p.p_action==='read')return {id:draftId,revision:b.revision,snapshot:clone(b.draft)};
   }
   if(n==='study_audio_batch'){
    const state=p.p_action==='done'?'done':p.p_action==='pause'?'paused':'running';b.ledger.set(p.p_scope,{found:true,state,done:p.p_done,total:p.p_total});return {ok:true,...b.ledger.get(p.p_scope)};
   }
   throw Error('Unexpected RPC '+n);
  }
 };
 c.prepSnapshot=()=>({unit:c.unit,saved:false,controls:{title:c.unit.title,source:c.unit.source},durablePrep:c.durablePrep});
 vm.createContext(c);vm.runInContext(parts.join('\n'),c);
 return c;
}
(async()=>{
 const b=backend(),r=runtime(initial,b);
 const tasks=r.studyAudioBatchItems(r.unit);assert.equal(tasks.readyCount,202);assert.equal(tasks.length,32);assert.equal(tasks.filter(t=>t.kind==='unit-word').length,31);
 const longTask=tasks.find(t=>t.kind==='unit-production');assert.equal(longTask.parts.length,3);assert.equal(longTask.parts.map(p=>p.text).join(''),long);assert(longTask.parts.every(p=>Array.from(p.text).length<=65));
 const paused=await r.studyAudioRun(r.unit,tasks);assert.equal(paused.done,31);assert.equal(paused.failure.status,429);assert.equal(b.calls.length,33);
 const saved=b.draft.unit;
 const p=saved.study.at(-1).studyUnit.production.referenceAudio;assert.equal(p.audioStatus,'pending');assert.deepEqual(p.playlistIds,[]);
 const firstSegmentId=b.writes.at(-1);assert(Object.values(saved.study[0].audioJobAssets).includes(firstSegmentId));
 for(const [i,model] of saved.study.slice(0,4).flatMap(x=>x.studyUnit.learning.modelLines).entries())assert.deepEqual(model.playlistIds,records[i].playlistIds);
 // A new VM (new authenticated tab, no local or session cache) resumes only
 // the missing exact segments from the last revision-checked private draft.
 const r2=runtime(saved,b),pending=r2.studyAudioBatchItems(r2.unit);assert.equal(pending.readyCount,233);assert.equal(pending.length,1);
 const result=await r2.studyAudioRun(r2.unit,pending);assert.equal(result.done,1);assert.equal(result.failure,null);assert.equal(b.calls.length,35);
 const finished=b.draft.unit.study.at(-1).studyUnit.production.referenceAudio;assert.equal(finished.audioStatus,'ready');assert.equal(finished.base,long);assert.equal(finished.playlistIds.length,3);assert.equal(finished.playlistIds[0],firstSegmentId);assert(b.reads.includes(firstSegmentId));assert.equal(b.writes.length,34);
 const successful=b.calls.filter((_,i)=>i!==32);assert.deepEqual(successful.slice(0,31).map(a=>a.text),words.map(w=>w.w));assert.deepEqual(successful.slice(31).map(a=>a.text),clone(longTask.parts.map(p=>p.text)));
 for(let i=1;i<b.calls.length;i++)assert(b.calls[i].start-b.calls[i-1].end>=2200,'pace must start after response completion');
 assert.equal(r2.studyAudioBatchItems(r2.unit).length,0);
 // Changing just one script / role invalidates only that slot.
 const r3=runtime(b.draft.unit,b),m=r3.unit.study[0].studyUnit.learning.modelLines[0];
 m.zh+='修訂。';const one=r3.studyAudioBatchItems(r3.unit);assert.equal(one.length,1);assert.equal(one[0].kind,'unit-model');m.sp='B';const role=r3.studyAudioBatchItems(r3.unit);assert.equal(role.length,1);assert.equal(role[0].parts[0].voice,'male');assert.equal(one[0].current(),false);
 // A missing registered read after interruption must stop; don't silently
 // re-synthesize a previously paid clip on network/auth ambiguity.
 const b2=backend(),a=runtime(initial,b2);b2.failCall=33;await a.studyAudioRun(a.unit,a.studyAudioBatchItems(a.unit));const saved2=b2.draft.unit;const broken=b2.writes.at(-1);b2.readFail=broken;
 const retry=runtime(saved2,b2);const before=b2.calls.length;const paused2=await retry.studyAudioRun(retry.unit,retry.studyAudioBatchItems(retry.unit));assert.equal(paused2.failure.status,503);assert.equal(b2.calls.length,before);assert.equal(retry.unit.study.at(-1).studyUnit.production.referenceAudio.audioStatus,'pending');
 // An optimistic-revision conflict fails closed before sending any TTS.
 const b3=backend();b3.conflictAt=1;const conflict=runtime(initial,b3);const rr=await conflict.studyAudioRun(conflict.unit,conflict.studyAudioBatchItems(conflict.unit));assert(rr.failure);assert.equal(b3.calls.length,0);assert.equal(b3.revision,0);
 // Reuse a verified base and exact voice, not just the same text or same
 // role label. A female reader and male model must have separate assets.
 const b4=backend(),readId=id();b4.ids.set(readId,sample);
 const dup=row({learning:{modelLines:[{sp:'A',zh:'同一句。'},{sp:'B',zh:'同一句。'}]},practice:{sourceExercises:[{id:'1',role:'B',reference:'回答。'}]},production:{reference:'運用。'}});
 dup.reader={lines:[{sp:'A',zh:'同一句。',base:'同一句。',audioSpeaker:'A',voiceGender:'female',voiceName:'zh-TW-HsiaoChenNeural',audioStatus:'ready',playlistIds:[readId]}]};
 dup.material={parts:[{slot:'m0q',text:'你怎麼做？',voice:'female'},{slot:'m0a',text:'我會努力。',voice:'male'}]};
 const rx=runtime({title:'重用',source:'課文',tbcl:'3',study:[dup],slides:[],exam:[]},b4);
 const xx=await rx.studyAudioRun(rx.unit,rx.studyAudioBatchItems(rx.unit));assert.equal(xx.done,6);assert.equal(b4.calls.length,5);const resultRow=rx.unit.study[0];assert.equal(resultRow.studyUnit.learning.modelLines[0].playlistIds[0],readId);assert.notEqual(resultRow.studyUnit.learning.modelLines[1].playlistIds[0],readId);assert.equal(resultRow.studyUnit.learning.modelLines[1].voice,'male');assert.equal(resultRow.cycleVoice.m0a.voiceName,'zh-TW-YunJheNeural');assert.equal(resultRow.studyUnit.practice.sourceExercises[0].referenceAudio.voice,'male');
 // Code-only synthetic provenance regression, not evidence about an unreleased lesson.
 const article=Array.from({length:19},(_,i)=>({sp:'',zh:'自編課文測試句第'+(i+1)+'句。',playlistIds:[id()]}));
 const actualRows=article.map((l,i)=>({...row({learning:{modelLines:[]}}),material:{parts:[{slot:'m0a',text:l.zh,voice:'male'}]},cycleVoice:{m0a:{base:l.zh,voice:'original-article',voiceName:null,audioStatus:'ready',playlistIds:l.playlistIds}}}));
 const model=(text,sp,voice)=>({...makeRecord(text,sp),voice,voiceName:voice==='male'?'zh-TW-YunJheNeural':'zh-TW-HsiaoChenNeural'});
 actualRows.push(row({learning:{modelLines:[model('好，我們先找座位。','A','male'),model('我想坐在窗旁。','B','female')]}}));
 for(let i=0;i<5;i++)actualRows.push(row({learning:{modelLines:Array.from({length:55},(_,j)=>model('語音模型自編測試'+(i*55+j+1)+'。','','male'))}}));
 actualRows[0].reader={lines:article};
 const actual=runtime({title:'合成已核對語音資料',source:'synthetic fixture',tbcl:'4',study:actualRows,slides:[],exam:[]},backend()),actualPending=actual.studyAudioBatchItems(actual.unit);
 assert.equal(actualPending.readyCount,315,'every synthetic approved model, dialogue, reading and cycle clip must count as present');assert.equal(actualPending.length,0,'do not regenerate verified voice assignments or original reading tracks');
 const b5=backend(),reference='A：我們今天先去圖書館好嗎？ B：可以，我先借一本書。 A：然後一起去公園走路。 B：好，我們三點見。 A：那就這樣安排。';
 const dialogueRow=row({learning:{modelLines:[{...makeRecord('第一個角色。','A'),voice:'male',voiceName:'zh-TW-YunJheNeural'},{...makeRecord('第二個角色。','B'),voice:'female',voiceName:'zh-TW-HsiaoChenNeural'}]},production:{reference,referenceAudio:{base:reference,voice:'female',voiceName:'zh-TW-HsiaoChenNeural',audioStatus:'ready',playlistIds:[id()]}}});
 const dm=runtime({title:'對話參考',source:'已核對課文',tbcl:'4',study:[dialogueRow],slides:[],exam:[]},b5),dt=dm.studyAudioBatchItems(dm.unit);
 assert.equal(dt.length,1,'unproven one-voice legacy inline dialogue must not count as valid');assert(dt[0].parts.length<=4);
 const dr=await dm.studyAudioRun(dm.unit,dt);assert.equal(dr.done,1);
 const dref=dm.unit.study[0].studyUnit.production.referenceAudio;assert.equal(dref.base,reference);assert.equal(dref.voicePlan.length,5);assert.deepEqual(clone(dref.voicePlan.map(v=>v.voice)),['male','female','male','female','male']);assert(dref.playlistIds.length<=4);
 const spoken=b5.calls.flatMap(c=>c.turns||[{text:c.text,voice:c.voice}]);assert(spoken.every(t=>!/[AB][：:]/u.test(t.text)));assert.deepEqual(spoken.map(t=>t.text),clone(dref.voicePlan.map(v=>v.text)));
 assert.equal(dm.studyAudioBatchItems(dm.unit).length,0);
 console.log('PASS R8: 202 exact ready audio slots preserved, 31 vocabulary words + 3 contiguous segments, 429 interruption, fresh private-draft resume, readback verification, post-response 2.2s pace, role/text staleness, no duplicate synthesis, distinct A/B, original practice/cycle/production slots, revision conflict and network failure.');
})().catch(e=>{console.error(e);process.exitCode=1});
