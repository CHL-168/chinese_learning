const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{PGlite}=require(process.env.HUAYU_PGLITE_PATH||'@electric-sql/pglite');
test('R6 migration preserves learner-visible fields, strips new media IDs and rejects malformed release',async()=>{
 const db=await PGlite.create();try{
 await db.exec(`
 CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role; CREATE SCHEMA huayu_launch;
 CREATE TABLE huayu_launch.test_assets(id text,owner uuid);
 CREATE FUNCTION huayu_launch.activity_media_owned(p_owner uuid,r jsonb,p_kind text,p_max integer,p_null boolean default false) returns boolean language sql as $$ select jsonb_array_length(r) between 1 and p_max and not exists(select 1 from jsonb_array_elements_text(r) z where not exists(select 1 from huayu_launch.test_assets a where a.id=z and a.owner=p_owner)) $$;
 CREATE FUNCTION huayu_launch.activity_media_slots(e_kind text,q jsonb,row_audio jsonb,p_line integer) returns jsonb language sql as $$ select jsonb_build_object('cycleVoice',q->'cycleVoice','playlistIds',q->'playlistIds','reader',row_audio,'referencePlaylistIds',q->'referencePlaylistIds') $$;
 CREATE FUNCTION public.huayu_launch_activity_media_asset(p_action text,p_id uuid,p_path text,p_ids uuid[],p_token text,p_work uuid,p_index integer,p_line integer) returns jsonb language sql as $$ select coalesce(media->'referencePlaylistIds','[]'::jsonb)||coalesce(media#>'{reader,0,playlistIds}','[]'::jsonb) from (select huayu_launch.activity_media_slots('study',p_path::jsonb,null,null) media) x $$;
 CREATE FUNCTION huayu_launch.assert_activity_media(p_owner uuid,doc jsonb) returns void language plpgsql as $$ declare x jsonb; k text;begin k:='study';for x in select value from jsonb_array_elements(doc->'study') loop if k='exam' then null;end if;end loop;end $$;

 CREATE FUNCTION public.huayu_launch_open(p_token text) returns jsonb language sql as $$ select jsonb_build_object('hasParallelScene',v?'parallelImageId','hasCycleAudio',v?'cycleVoice') from (select p_token::jsonb as v) x $$;
 CREATE FUNCTION huayu_launch.assert_study_pedagogy_release(doc jsonb) returns void language plpgsql as $$ declare g jsonb; r jsonb;begin for g in select value from jsonb_array_elements(doc->'study') loop select g into r;if not found then raise exception '新版自學尚缺一組對應練習';end if;end loop;end $$;
 CREATE FUNCTION huayu_launch.guard_activity_media() returns trigger language plpgsql as $$ declare doc jsonb;begin doc:=new.data;if tg_table_name='units' then perform huayu_launch.assert_study_pedagogy_release(doc);end if;return new;end $$;
 CREATE TABLE huayu_launch.units(data jsonb); CREATE TRIGGER guard BEFORE INSERT ON huayu_launch.units FOR EACH ROW EXECUTE FUNCTION huayu_launch.guard_activity_media();
 `);
 const migration=fs.readFileSync(path.join(__dirname,'../supabase/huayu_study_unit_r6.sql'),'utf8');await db.exec(migration);await db.exec(migration);
 const sourceExampleMigration=fs.readFileSync(path.join(__dirname,'../supabase/huayu_study_source_example_audio_r98.sql'),'utf8');await db.exec(sourceExampleMigration);await db.exec(sourceExampleMigration);
 const unit={designRevision:1,kind:'text',title:'閱讀',words:[],learning:{instruction:'讀原文',instructionEn:'Read the original text.',modelLines:[{sp:'',zh:'先買菜。',base:'先買菜。',playlistIds:['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'],voice:'female',hidden:'private'},{sp:'',zh:'再洗菜。',base:'再洗菜。'}],organizer:[{label:'步驟',text:'買菜再洗菜'}]},practice:{instruction:'先回答',instructionEn:'Answer first.'},production:{task:'說說準備流程',instructionEn:'Describe your preparation.',scaffold:['先做什麼'],checklist:['順序清楚']},assessment:{items:[{id:'q1',kind:'single-choice',prompt:'先買菜之後？',options:['先買菜。','再洗菜。'],correct:1,feedback:'再洗菜。',wrongReasons:['這是前句',''],evidence:'再洗菜。'}]}};
 const reader={lines:[{sp:'',zh:'先買菜。'},{sp:'',zh:'再洗菜。'}],learningPlan:[{id:'text-1-a',kind:'text',lineIndices:[0,1]}]},row={studyCoverageId:'text-1-a',studyUnit:unit,reader},doc={source:'先買菜。再洗菜。',study:[row]};
 await db.query('INSERT INTO huayu_launch.units(data) VALUES($1::jsonb)',[JSON.stringify(doc)]);
 const r98=fs.readFileSync(path.join(__dirname,'../supabase/huayu_study_task_aid_r98.sql'),'utf8');
 const baseline=(await db.query('SELECT huayu_launch.study_unit_public($1::jsonb) AS x',[JSON.stringify(unit)])).rows[0].x;
 await db.exec(r98);await db.exec(r98);
 assert.deepEqual((await db.query('SELECT huayu_launch.study_unit_public($1::jsonb) AS x',[JSON.stringify(unit)])).rows[0].x,baseline);
 const language=structuredClone(unit);
 language.learning.instructionAid={base:'讀原文',values:{vi:'Đọc văn bản gốc.',id:'Bacalah teks asli.',ja:'原文を読んでください。',xx:'Unsupported'}};
 language.practice.instructionAid={base:'先回答',values:{en:'Answer first.',vi:'Answer first.',id:'Jawab terlebih dahulu.'}};
 language.production.instructionAid={base:'舊指令',values:{vi:'Không hợp lệ.'}};
 const translated=(await db.query('SELECT public.huayu_launch_open($1) AS x',[JSON.stringify({...row,studyUnit:language})])).rows[0].x.studyUnit;
 assert.deepEqual(translated.learning.instructionAid,{base:'讀原文',values:{vi:'Đọc văn bản gốc.',id:'Bacalah teks asli.',ja:'原文を読んでください。'}});
 assert.deepEqual(translated.practice.instructionAid,{base:'先回答',values:{en:'Answer first.',id:'Jawab terlebih dahulu.'}});
 assert.equal(translated.production.instructionAid,undefined);
 assert.deepEqual(translated.assessment,baseline.assessment);
 assert.deepEqual(translated.learning.modelLines,baseline.learning.modelLines);
 assert.deepEqual(translated.production,baseline.production);
 for(const bad of [{base:'讀原文',values:{vi:'<script>no</script>'}},{base:'讀原文',values:{ja:'Read original.'}},{base:'讀原文',values:{id:'x'.repeat(2001)}},{base:'讀原文',values:{vi:{secret:1}}}]){
  language.learning.instructionAid=bad;
  const safe=(await db.query('SELECT huayu_launch.study_unit_public($1::jsonb) AS x',[JSON.stringify(language)])).rows[0].x;
  assert.equal(safe.learning.instructionAid,undefined);
 }
 console.log('R98 task aids: exact base, requested locale, duplicate English rejection, invalid values omitted, R97 snapshot unchanged');
 const owner='11111111-1111-4111-8111-111111111111',different='22222222-2222-4222-8222-222222222222',audio='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
 await db.query('INSERT INTO huayu_launch.test_assets(id,owner) VALUES($1,$2)',[audio,owner]);
 await db.query('SELECT huayu_launch.assert_activity_media($1::uuid,$2::jsonb)',[owner,JSON.stringify(doc)]);
 await assert.rejects(db.query('SELECT huayu_launch.assert_activity_media($1::uuid,$2::jsonb)',[different,JSON.stringify(doc)]));
 const slots=(await db.query("SELECT huayu_launch.activity_media_slots('study',$1::jsonb,null,null) x",[JSON.stringify(row)])).rows[0].x;assert.deepEqual(slots.studyUnitAudioIds,[audio]);assert.deepEqual(slots.studyUnit.learning.modelLines[0].playlistIds,[audio]);
 const other=(await db.query("SELECT huayu_launch.activity_media_slots('study',$1::jsonb,null,null) x",['{}'])).rows[0].x;assert.deepEqual(other.studyUnitAudioIds,[]);
 const wrong=structuredClone(row);wrong.studyUnit.learning.modelLines[0].voice='wrong';await assert.rejects(db.query("SELECT huayu_launch.activity_media_slots('study',$1::jsonb,null,null)",[JSON.stringify(wrong)]));
 const badVoice=structuredClone(row);delete badVoice.studyUnit.learning.modelLines[0].voice;await assert.rejects(db.query("SELECT huayu_launch.activity_media_slots('study',$1::jsonb,null,null)",[JSON.stringify(badVoice)]));

 const opened=(await db.query('SELECT public.huayu_launch_open($1) AS x',[JSON.stringify(row)])).rows[0].x;
 assert.equal(opened.studyUnit.assessment.items[0].correct,1);assert.equal(opened.studyUnit.learning.modelLines[0].zh,'先買菜。');assert(!JSON.stringify(opened).includes('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'));assert.equal(opened.studyUnit.learning.modelLines[0].audioStatus,'ready');assert(!opened.studyUnit.learning.modelLines[0].hidden);
 assert.equal((await db.query('SELECT public.huayu_launch_open($1) AS x',['{}'])).rows[0].x.studyUnit,null);
 // Exact vocabulary/structure reference-only examples use the same scoped R6 model
 // audio and never leak storage IDs to the initial learner manifest.
 const exDoc=structuredClone(doc),exRow=exDoc.study[0],exUnit=exRow.studyUnit,sourceSentence='買菜以前先寫清單。';
 exUnit.kind='structure';exUnit.learning.modelLines.push({sp:'',zh:sourceSentence,base:sourceSentence,voice:'female',sourceExample:true,playlistIds:[audio]});
 exRow.reader.learningPlan[0].kind='structure';exRow.reader.learningPlan[0].examples=[sourceSentence];exDoc.source+='\n'+sourceSentence;
 await db.query('SELECT huayu_launch.assert_study_unit_release($1::jsonb)',[JSON.stringify(exDoc)]);
 const exPublic=(await db.query('SELECT public.huayu_launch_open($1) AS x',[JSON.stringify(exRow)])).rows[0].x.studyUnit.learning.modelLines.at(-1);
 assert.equal(exPublic.sourceExample,true);assert.equal(exPublic.audioStatus,'ready');assert(!exPublic.playlistIds);
 const exScoped=(await db.query("SELECT huayu_launch.activity_media_slots('study',$1::jsonb,null,null) x",[JSON.stringify(exRow)])).rows[0].x;
 assert.deepEqual(exScoped.studyUnit.learning.modelLines.at(-1).playlistIds,[audio]);assert(exScoped.studyUnitAudioIds.includes(audio));
 await db.query('SELECT huayu_launch.assert_activity_media($1::uuid,$2::jsonb)',[owner,JSON.stringify(exDoc)]);
 await assert.rejects(db.query('SELECT huayu_launch.assert_activity_media($1::uuid,$2::jsonb)',[different,JSON.stringify(exDoc)]));
 for(const change of [d=>d.study[0].reader.learningPlan[0].examples=['其他例句。'],d=>d.source='先買菜。再洗菜。',d=>d.study[0].studyUnit.learning.modelLines.at(-1).base='非原例句。',d=>d.study[0].studyUnit.learning.modelLines.at(-1).sp='B',d=>d.study[0].studyUnit.learning.modelLines.at(-1).sourceExample='true']){
  const invalid=structuredClone(exDoc);change(invalid);await assert.rejects(db.query('SELECT huayu_launch.assert_study_unit_release($1::jsonb)',[JSON.stringify(invalid)]));
 }

 for(const change of [d=>d.study[0].studyUnit.assessment.items[0].correct=5,d=>d.study[0].studyUnit.assessment.items[0].feedback='',d=>d.study[0].studyUnit.learning.modelLines[0].zh='改掉原文。',d=>d.study[0].studyUnit.learning.modelLines[0].base='錯誤語音文本。',d=>d.study[0].studyUnit.assessment.items[0].evidence='不存在的原句',d=>d.study[0].studyUnit.production.checklist=[],d=>d.study.push({...d.study[0],studyCoverageId:'task-2-extra'})]){const bad=structuredClone(doc);change(bad);await assert.rejects(db.query('INSERT INTO huayu_launch.units(data) VALUES($1::jsonb)',[JSON.stringify(bad)]));}
 await db.query('INSERT INTO huayu_launch.units(data) VALUES($1::jsonb)',[JSON.stringify({study:[{prompt:'舊版'}]})]);
 const depth=structuredClone(unit);depth.qualityRevision=1;depth.production.instructionEn='Explain the order of preparing food.';depth.assessment.items=[{id:'depth-1',kind:'single-choice',prompt:'買菜後要做什麼？',options:['洗菜','煮飯','出門'],correct:0,feedback:'原文指出再洗菜。',wrongReasons:['','原文沒有說煮飯。','原文沒有說出門。'],evidence:'再洗菜。',targets:[]}];
 const depthSnapshot=(await db.query('SELECT huayu_launch.study_unit_public($1::jsonb) x',[JSON.stringify(depth)])).rows[0].x;assert.equal(depthSnapshot.qualityRevision,1);assert.equal(depthSnapshot.assessment.items.length,1);assert(!JSON.stringify(depthSnapshot).includes(audio));
 for(const mutate of [v=>v.assessment.items=[],v=>v.assessment.items[0].wrongReasons=['','',''],v=>v.assessment.items[0].evidence='',v=>v.production.instructionEn='']){const invalid=structuredClone(depth);mutate(invalid);await assert.rejects(db.query('SELECT huayu_launch.study_unit_public($1::jsonb)',[JSON.stringify(invalid)]));}

 if(process.env.HUAYU_R6_VOCAB_FRAGMENT&&process.env.HUAYU_R6_FORMTEXT_FRAGMENT){
  const v=JSON.parse(fs.readFileSync(process.env.HUAYU_R6_VOCAB_FRAGMENT,'utf8')),f=JSON.parse(fs.readFileSync(process.env.HUAYU_R6_FORMTEXT_FRAGMENT,'utf8')),source=JSON.parse(fs.readFileSync(path.join(__dirname,'../data/guest-b1/lesson.json'),'utf8')).reader,groups=[...v.groups,...f.groups],rows=[...v.study,...f.study];
  const reviewed={source:source.lines.map(l=>l.zh).join('\n')+'\n'+groups.flatMap(g=>g.sourcePractice||[]).join('\n'),study:rows.map((r,i)=>i===0?{...r,reader:{...source,learningPlan:groups}}:r)};
  const out=[];for(const [i,row] of reviewed.study.entries()){try{const result=(await db.query('SELECT huayu_launch.study_unit_public($1::jsonb) x',[JSON.stringify(row.studyUnit)])).rows[0].x;out.push(result);}catch(e){throw Error('Reviewed R6 row '+(i+1)+': '+e.message);}}
  assert.equal(out.length,35);assert.equal(out.filter(x=>x.learning.extension).length,1);assert.equal(out.flatMap(x=>x.practice.sourceExercises).length,26);assert.equal(out.filter(x=>x.learning.discourseMap).length,rows.filter(x=>x.studyUnit.learning.discourseMap).length);assert.equal(out.filter(x=>x.production.reference).length,rows.filter(x=>x.studyUnit.production.reference).length);
  await db.query('SELECT huayu_launch.assert_study_unit_release($1::jsonb)',[JSON.stringify(reviewed)]);
  const badOriginal=structuredClone(reviewed),ex=badOriginal.study.flatMap(r=>r.studyUnit.practice.sourceExercises||[]).find(e=>e.referenceAudio?.voice==='original-article'&&e.referenceAudio.playlistIds.length>1);assert.ok(ex);ex.referenceAudio.playlistIds.reverse();await assert.rejects(db.query('SELECT huayu_launch.assert_study_unit_release($1::jsonb)',[JSON.stringify(badOriginal)]),/original article audio/);

  console.log('Reviewed 35 public R6 snapshots retain source exercises, map, reference and exact reader source');
 }

 if(process.env.HUAYU_R6_REVIEWED){
  const actual=JSON.parse(fs.readFileSync(process.env.HUAYU_R6_REVIEWED,'utf8')),p=actual.reader.learningPlan,doc={source:actual.reader.lines.map(l=>l.zh).join('\n')+'\n'+p.flatMap(g=>g.sourcePractice||[]).join('\n'),study:actual.study.map((r,i)=>i===0?{...r,reader:actual.reader}:r)};
  await db.query('SELECT huayu_launch.assert_study_unit_release($1::jsonb)',[JSON.stringify(doc)]);
  let ready=0;for(const row of doc.study){const summary=(await db.query('SELECT huayu_launch.study_unit_public($1::jsonb) x',[JSON.stringify(row.studyUnit)])).rows[0].x;if(JSON.stringify(summary).includes('"playlistIds"'))throw Error('Unscoped audio identifiers leaked');const refs=(await db.query('SELECT huayu_launch.study_unit_audio_refs($1::jsonb) x',[JSON.stringify(row.studyUnit)])).rows[0].x;for(const id of refs)await db.query('INSERT INTO huayu_launch.test_assets(id,owner) VALUES($1,$2)',[id,owner]);ready+=refs.length;}
  await db.query('SELECT huayu_launch.assert_activity_media($1::uuid,$2::jsonb)',[owner,JSON.stringify(doc)]);
  assert.equal(doc.study.length,35);assert.ok(ready>0);console.log('Exact assembled 35-unit R6 candidate: scoped audio asset references',ready);
 }
 }finally{await db.close();}
});
