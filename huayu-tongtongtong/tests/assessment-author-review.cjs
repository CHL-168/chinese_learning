const assert=require('node:assert/strict');
const html=require('node:fs').readFileSync(__dirname+'/../launch.html','utf8');
const block=html.slice(html.indexOf('function assessmentAuthorNotes'),html.indexOf('function draftAssessmentIssue'));
const {assessmentAuthorNotes,showAssessmentAuthorNotes,shortAssessmentRecovery,shortAssessmentEvidence}=new Function('A','T','document','separateAssessmentFields','BAND_SKILLS',block+'return {assessmentAuthorNotes,showAssessmentAuthorNotes,shortAssessmentRecovery,shortAssessmentEvidence}')(
 x=>Array.isArray(x)?x:[],(x,n)=>typeof x==='string'?x.trim().slice(0,n):'',
 {createElement(){return {childNodes:[],append(x){this.childNodes.push(x)}}}}, q=>q,{reading:'閱讀',listening:'聽力',speaking:'口語'}
);
const teacher={childNodes:[],append(x){this.childNodes.push(x)}};
const notes={targetSkill:'辨認條件',evidence:['下雨改去室內'],sourceProvenance:'課文：週末計畫',distractorRationales:[null,'忽略下雨']};
const nested=assessmentAuthorNotes(notes);
assert.equal(nested.authorNotes.answerEvidence,'下雨改去室內');
assert.deepEqual(assessmentAuthorNotes(nested),nested);
assert.deepEqual(assessmentAuthorNotes({reason:'已核准舊題',evidence:'舊欄位'}),{});
showAssessmentAuthorNotes(teacher,{...nested,answer:0});
assert.deepEqual(teacher.childNodes[0].childNodes.map(x=>x.textContent),[
 '本題評量重點：辨認條件','正解依據（請對照學生看到／聽到的材料）：下雨改去室內','教材來源（不是正解依據）：課文：週末計畫','選項 B 的誘答理由：忽略下雨']);
assert.match(html,/paperBatch:stage.stageKey,\.\.\.assessmentAuthorNotes\(q\)/);
assert.equal(shortAssessmentEvidence({type:'reading',stimulus:'下雨改去室內。',evidence:['下雨改去室內']}),true);
assert.equal(shortAssessmentEvidence({type:'listening',stimulus:'下雨改去室內。',reason:'因為「下雨改去室內」。'}),true);
assert.equal(shortAssessmentEvidence({type:'reading',stimulus:'下雨改去室內。',evidence:['天晴去公園']}),false);
assert.equal(shortAssessmentEvidence({type:'reading',stimulus:'下雨改去室內。',reason:'正確答案是 B。'}),false);
assert.match(html,/map\(\(\{authorNotes,\.\.\.item\}\)=>item\)/);
const onlyOral=shortAssessmentRecovery([{type:'speaking',prompt:'你的週末計畫是什麼？'}],[{slot:0,reason:'缺閱讀'},{slot:0,reason:'缺聽力'}]);
assert.equal(onlyOral.rejected,0);
assert.deepEqual(onlyOral.missing,['閱讀','聽力']);
assert.equal(onlyOral.issues[1].reason,'缺聽力');
const unusable=shortAssessmentRecovery([{type:'reading',stimulus:'我要去圖書館。',evidence:['去車站']}],[{slot:2,reason:'題幹無法作答'}]);
assert.equal(unusable.rejected,2);
assert.equal(unusable.supported.length,0);
assert.match(html,/showShortAssessmentRecovery\(recovery,false\)/);
console.log('PASS: short prompt and teacher review integration, legacy compatibility, evidence and options display');
