import {generateStudyDraft} from '../supabase/functions/huayu-launch/study-draft-core.mjs';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import assert from 'node:assert/strict';
const load=(file)=>JSON.parse(readFileSync(new URL(file,import.meta.url),'utf8'));
const old=load('./assessment-principles-edge-patch.json'),fix=load('./assessment-recovery-dec20.json');
const apply=(s,changes)=>changes.reduce((str,[a,b])=>str.replace(a,()=>b),s);
const t=(x,n)=>typeof x==='string'?x.trim().slice(0,n):''; const text=t,cap=t;
const verify=(oral,check)=>{
const s={type:'speaking',prompt:'請說說你週末想做什麼。',stimulus:'',reason:'我想去公園走走。'};
assert.equal(oral({exam:[s]},1).kept.length,1);
for(const reason of ['',s.prompt])assert.equal(oral({exam:[{...s,reason}]},1).kept.length,0);
const q={type:'listening',tocflType:'b-list-dialogue',level:'B2',turns:[{speaker:'female',line:'您原先規劃的路線遇到施工。'},{speaker:'male',line:'那我們改走另一條路。'}],evidenceTurnIds:[1,2],prompt:'男子決定怎麼做？',options:['改道','取消','等待','回家'],answer:0,reason:'原路施工，所以改道。',authorNotes:{targetSkill:'辨認變更',sourceProvenance:'交通；新編情境',distractorRationales:['','是改道','沒有等待','未提回家']}};
const w=x=>check(x,'listening','b-list-dialogue','B2',4);
assert.deepEqual(w(q).authorNotes.evidence,q.turns.map(t=>t.line)); for(const f of [{evidenceTurnIds:[0]},{evidenceTurnIds:[1,1]},{level:'B1'},{turns:[q.turns[0],q.turns[0]]},{turns:[q.turns[0],{speaker:'male',line:'男生：我們改道吧。'}]},{options:['改道','改道','等待','回家']},{authorNotes:{...q.authorNotes,distractorRationales:['','','','']}}])assert.equal(typeof w({...q,...f}),'string'); console.log('A2 oral and B2 grounded dialogue: 11 assertions passed');
};
// Legacy source-transform baseline: original prepends plus the Dec 20 changes.
verify(eval(stripTypeScriptTypes(apply(old.short.prepend,fix.short.changes)+'\n;asCheck')),eval(stripTypeScriptTypes(fix.batch.prepend+old.batch.prepend+'\n;asB2Dialogue')));
// Synced live sources already include the Dec 20 recovery (huayu-launch v6, huayu-exam-batch v11).
// Evaluate their helper blocks directly; changes are checked as present, never applied again.
const src=(f)=>readFileSync(new URL(f,import.meta.url),'utf8');
const launch=src('../supabase/functions/huayu-launch/index.ts'),exam=src('../supabase/functions/huayu-exam-batch/index.ts');
const block=(s,end)=>{const i=s.indexOf(end);assert.ok(i>0,'helper block boundary: '+end);return s.slice(0,i);};
const launchBlock=block(launch,'\nconst ORIGIN=').replace("import { generateStudyDraft } from './study-draft-core.mjs';\n",''),examBlock=block(exam,'\n// Isolated teacher-only paper batch.');
for(const [,after] of fix.short.changes)assert.equal(launch.split(after).length,2,'Dec 20 oral recovery present exactly once in huayu-launch');
for(const [,after] of fix.batch.changes)assert.equal(exam.split(after).length,2,'Dec 20 B2 dialogue change present exactly once in huayu-exam-batch');
verify(eval(stripTypeScriptTypes(launchBlock+'\n;asCheck')),eval(stripTypeScriptTypes(examBlock+'\n;asB2Dialogue')));

// Structured short-question recovery uses actual turns as evidence, never free-form quotes.
const fromTurns=eval(stripTypeScriptTypes(launchBlock+'\n;asListeningFromTurns'));
const raw={turns:[{speaker:'male',line:'這個週末圖書館還沒開。'},{speaker:'female',line:'那我們星期一去圖書館吧。'}],evidenceTurnIds:[2],prompt:'他們決定哪一天去圖書館？',options:['星期一','星期二','星期日'],answer:0,reason:'最後決定星期一。',goalIndex:0,authorNotes:{targetSkill:'決定',sourceProvenance:'教材主題的平行情境',distractorRationales:['','未提星期二','未提星期日']}};
const good=fromTurns(raw,1);assert.equal(good.type,'listening');assert.deepEqual(good.authorNotes.evidence,[raw.turns[1].line]);assert.match(good.stimulus,/男生：.*\n女生：/);
for(const v of [{...raw,evidenceTurnIds:[0]},{...raw,evidenceTurnIds:[2,2]},{...raw,turns:[raw.turns[0],{speaker:'male',line:'別的說法。'}]},{...raw,turns:[raw.turns[0],{speaker:'female',line:'女生：我想去圖書館。'}]}])assert.equal(fromTurns(v,1),null);
console.log('Structured short dialogue repair: exact role and spoken evidence tests passed');
