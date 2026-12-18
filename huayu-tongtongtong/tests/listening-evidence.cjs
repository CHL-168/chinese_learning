const fs=require('fs'),vm=require('vm'),a=require('node:assert/strict');
const h=fs.readFileSync(new URL('../launch.html','file://'+__filename),'utf8');
const js=h.slice(h.indexOf('function examAudioChanged('),h.indexOf('function examAudioEditor('));
const pend=new WeakSet(),audio=new WeakSet(),ctx={assessmentPendingChoice:pend,markAssessmentAudio:x=>audio.add(x),examAudioPreviews:new WeakMap()};vm.createContext(ctx);vm.runInContext(js,ctx);
for(const key of ['stimulus','prompt','options','reason','answer']){
 const item={type:'listening',audioRead:{stimulus:true,prompt:false,options:false}};ctx.examAudioChanged(item,key);
 a.equal(pend.has(item),true);a.equal(audio.has(item),key==='stimulus');
}
const read={type:'reading'};ctx.examAudioChanged(read,'stimulus');a.equal(pend.has(read),false);
a.match(h,/x\.type==='listening'\?document\.createElement\('input'\)/);
a.match(h,/evidenceCheck\.checked&&T\(draft\.reason,1500\)&&T\(draft\.stimulus,2500\)/);
a.match(h,/assessmentPendingChoice\.has\(x\)\|\|x\.reviewKey===true/);
console.log('PASS listening stimulus/key/reason require review, spoken changes also require clip recheck, no other-skill side effect');
