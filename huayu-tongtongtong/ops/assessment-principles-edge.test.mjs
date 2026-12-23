import {generateStudyDraft} from '../supabase/functions/huayu-launch/study-draft-core.mjs';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import vm from 'node:vm';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const patches=JSON.parse(readFileSync(new URL('./assessment-principles-edge-patch.json',import.meta.url),'utf8'));
const tests={
  "short": "\nconst cap=(x,n)=>typeof x==='string'?x.trim().slice(0,n):'';\nconst r={type:'reading',prompt:'在哪裡見面？',stimulus:'我們星期天在車站見面。',reason:'文章有說車站。',options:['車站','學校','公園'],answer:0,authorNotes:{targetSkill:'地點',evidence:['在車站見面'],sourceProvenance:'課文主題',distractorRationales:['','不是學校','不是公園']}};\nconst l={type:'listening',prompt:'最後哪一天見面？',stimulus:'女生：你星期六有空嗎？\\n男生：我星期日才有空。\\n女生：那就星期日吧。',reason:'最後確認星期日。',options:['星期日','星期一','星期六'],answer:0,authorNotes:{targetSkill:'最後決定',evidence:['那就星期日吧。'],distractorRationales:['','未提到星期一','那是原先提議']}};\nconst s={type:'speaking',prompt:'你何時有空？',stimulus:'同學約你見面。',reason:'我星期四有空。'};\nconst a=require('node:assert/strict');\na.equal(asCheck({exam:[r,l,s]},3).kept.length,3);\na.equal(asCheck({exam:[r,l,s]},3).issues.length,0);\nlet x=structuredClone(l);x.authorNotes.evidence=['改成星期二。'];a.equal(asCheck({exam:[r,x,s]},3).issues[0].slot,2);\nx=structuredClone(l);x.authorNotes.evidence=['女生：那就星期日吧。'];a.equal(asCheck({exam:[r,x,s]},3).kept.length,2);\nx=structuredClone(r);x.authorNotes.distractorRationales[0]='錯了';a.equal(asCheck({exam:[x,l,s]},3).kept[0].authorNotes.distractorRationales[0],'');x.authorNotes.distractorRationales[1]='';a.equal(asCheck({exam:[x,l,s]},3).kept.length,2);\nx=structuredClone(r);x.options[1]='車站';a.equal(asCheck({exam:[x,l,s]},3).kept.length,2);\nx=structuredClone(l);x.stimulus=x.stimulus.replace('男生：','女生：');a.equal(asCheck({exam:[r,x,s]},3).kept.length,2);\na.equal(asCheck({exam:[r,r,l,s]},3).issues[0].reason,'重複題目');\nconsole.log('PASS: 8 assertions, evidence and labels, distractors, duplicates, dual voice, recovery');\n",
  "batch": "const text=(x,n)=>typeof x==='string'?x.trim().slice(0,n):''; const a=require('node:assert/strict');\nconst q={type:'listening',tocflType:'b-list-dialogue',level:'B2',prompt:'最後的條件是什麼？',stimulus:'男生：原來的方案可行嗎？\\n女生：先確認步道是否開放，我才同意。',reason:'同意前要先確認步道。',options:['先確認步道','查票價','換老師','約在清晨'],answer:0,authorNotes:{targetSkill:'辨認條件',evidence:['先確認步道是否開放'],distractorRationales:['','沒有討論票價','未提老師','未約時間']}};\nconst check=x=>asBatchCheck(x,1,'listening','b-list-dialogue','B2',4);\na.equal(check(q).authorNotes.targetSkill,'辨認條件');let x=structuredClone(q); x.authorNotes.evidence=['老師要先買票'];a.match(check(x),/逐字/);\nx=structuredClone(q); x.authorNotes.evidence=['女生：先確認步道'];a.match(check(x),/逐字/);\nx=structuredClone(q); x.level='B1';a.match(check(x),/級別/);\nx=structuredClone(q); x.stimulus='女生：只有我。';a.match(check(x),/角色/);\nx=structuredClone(q); x.authorNotes.distractorRationales[0]='wrong';a.equal(check(x).authorNotes.distractorRationales[0],'');x.authorNotes.distractorRationales[1]='';a.match(check(x),/誘答/);\nx={...q,tocflType:'a-list-qa',level:'A2',options:q.options.slice(0,3),authorNotes:{...q.authorNotes,distractorRationales:q.authorNotes.distractorRationales.slice(0,3)}};a.equal(typeof asBatchCheck(x,1,'listening','a-list-qa','A2',3),'object');\nconsole.log('PASS: 7 staged-question assertions; wrong level, role, evidence, and distractor rejection; A2 three options allowed.');"
};
// Legacy source-transform baseline: evaluate the original patch prepends.
for(const kind of ['short','batch']) vm.runInNewContext(stripTypeScriptTypes(patches[kind].prepend+'\n'+tests[kind]),{require,console,structuredClone});
// Synced live sources (huayu-launch v6, huayu-exam-batch v11) already contain these helpers.
// Run the identical assertions on the helper block taken from the repo files; nothing is re-applied.
const live={
  short:{file:'../supabase/functions/huayu-launch/index.ts',end:'\nconst ORIGIN=',wired:["if(mode==='draft'&&b.draftScope==='assessment')return await asDraft(b,upstream);"]},
  batch:{file:'../supabase/functions/huayu-exam-batch/index.ts',end:'\n// Isolated teacher-only paper batch.',wired:['const applies=batch?.assessmentPrinciples===1&&asCoveredTypes.has(name);','asBatchCheck(row,i+1,kind,name,level,s.count)']}
};
for(const kind of ['short','batch']){
  const {file,end,wired}=live[kind], src=readFileSync(new URL(file,import.meta.url),'utf8'), cut=src.indexOf(end);
  if(cut<=0) throw new Error(file+': helper block boundary not found');
  for(const w of wired) if(src.split(w).length!==2) throw new Error(file+': expected exactly one wired call: '+w);
  const helperSource=src.slice(0,cut).replace("import { generateStudyDraft } from './study-draft-core.mjs';\n",'');
  vm.runInNewContext(stripTypeScriptTypes(helperSource+'\n'+tests[kind]),{require,console,structuredClone,generateStudyDraft});
}
