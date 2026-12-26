-- R6 additive student-visible self-study unit data. No table, quota, grant,
-- RLS or asset authorization changes. Existing frozen versions remain unchanged.
-- Only evaluated on new approvals; drafts may remain incomplete.
begin;
create or replace function huayu_launch.study_unit_audio_slot(a jsonb,expected text,include_ids boolean default false,allow_original boolean default false)
returns jsonb language plpgsql immutable set search_path='' as $fn$
declare refs jsonb;
begin
 if a is null or a='null'::jsonb then return null;end if;
 refs:=coalesce(a->'playlistIds','[]'::jsonb);
 if jsonb_typeof(refs) is distinct from 'array' or jsonb_array_length(refs)>4 then raise exception 'Invalid R6 audio playlist';end if;
 if jsonb_array_length(refs)=0 then return jsonb_strip_nulls(jsonb_build_object('base',expected,'audioStatus','pending','voice',case when a->>'voice' in ('female','male') then a->>'voice' end));end if;
 if coalesce(expected,'')='' or a->>'base' is distinct from expected or (coalesce(a->>'voice','') not in ('female','male') and not (allow_original and a->>'voice'='original-article')) or exists(select 1 from jsonb_array_elements(refs) v where jsonb_typeof(v)<>'string' or (v#>>'{}') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$') then raise exception 'Invalid R6 audio script, voice or asset';end if;
 return jsonb_strip_nulls(jsonb_build_object('base',expected,'voice',a->>'voice','audioStatus','ready','playlistIds',case when include_ids then refs end));
end
$fn$;
revoke all on function huayu_launch.study_unit_audio_slot(jsonb,text,boolean,boolean) from public,anon,authenticated;
create or replace function huayu_launch.study_unit_public(u jsonb,include_ids boolean default false)
returns jsonb language plpgsql immutable set search_path='' as $fn$
declare w jsonb; l jsonb; q jsonb; v jsonb; n int; at int; learning jsonb; practice jsonb; production jsonb; words jsonb:='[]'; models jsonb:='[]'; organizers jsonb:='[]'; items jsonb:='[]'; exercises jsonb:='[]'; ex jsonb; exlines jsonb; entry jsonb; mapnodes jsonb:='[]'; map jsonb; seen text[]:='{}'; ids text[];
begin
 if u is null or u='null'::jsonb then return null;end if;
 if jsonb_typeof(u) is distinct from 'object' or u->'designRevision' is distinct from '1'::jsonb or coalesce(u->>'kind','') not in ('vocabulary','structure','dialogue','text','task') or length(coalesce(u->>'title','')) not between 1 and 160 then raise exception 'Invalid R6 study unit';end if;
 learning:=u->'learning';practice:=u->'practice';production:=u->'production';
 if jsonb_typeof(learning) is distinct from 'object' or jsonb_typeof(practice) is distinct from 'object' or jsonb_typeof(production) is distinct from 'object' or jsonb_typeof(u->'assessment') is distinct from 'object' then raise exception 'Invalid R6 study phases';end if;
 if length(coalesce(learning->>'instruction','')) not between 1 and 1200 or length(coalesce(learning->>'instructionEn','')) not between 1 and 2000 or length(coalesce(practice->>'instruction','')) not between 1 and 1200 or length(coalesce(practice->>'instructionEn','')) not between 1 and 2000 or length(coalesce(production->>'task','')) not between 1 and 1200 or length(coalesce(production->>'instructionEn',''))>2000 or jsonb_typeof(production->'checklist') is distinct from 'array' or jsonb_array_length(production->'checklist') not between 1 and 12 or jsonb_typeof(coalesce(production->'scaffold','[]'))<>'array' or jsonb_array_length(coalesce(production->'scaffold','[]'))>12 then raise exception 'Invalid R6 task or self-check';end if;
 for v in select value from jsonb_array_elements((production->'checklist')||coalesce(production->'scaffold','[]')) loop
  if jsonb_typeof(v)<>'string' or length(v#>>'{}') not between 1 and 300 then raise exception 'Invalid R6 self-check text';end if;
 end loop;
 if jsonb_typeof(u->'words') is distinct from 'array' or jsonb_array_length(u->'words')>120 or jsonb_typeof(learning->'modelLines') is distinct from 'array' or jsonb_array_length(learning->'modelLines')>60 or jsonb_typeof(coalesce(learning->'organizer','[]'))<>'array' or jsonb_array_length(coalesce(learning->'organizer','[]'))>12 then raise exception 'Invalid R6 learning material';end if;
 for w in select value from jsonb_array_elements(u->'words') loop
  if jsonb_typeof(w)<>'object' or length(coalesce(w->>'w','')) not between 1 and 120 or length(coalesce(w->>'py',''))>240 or length(coalesce(w->>'tr',''))>500 or length(coalesce(w->>'meaning',''))>500 or jsonb_typeof(coalesce(w->'collocations','[]'))<>'array' or jsonb_array_length(coalesce(w->'collocations','[]'))>12 then raise exception 'Invalid R6 vocabulary';end if;
  for v in select value from jsonb_array_elements(coalesce(w->'collocations','[]')) loop
   if jsonb_typeof(v)<>'string' or length(v#>>'{}') not between 1 and 300 then raise exception 'Invalid R6 collocation';end if;
  end loop;
  words:=words||jsonb_build_array(jsonb_build_object('w',w->>'w','py',coalesce(w->>'py',''),'tr',coalesce(w->>'tr',''),'meaning',coalesce(w->>'meaning',''),'collocations',coalesce(w->'collocations','[]'))||huayu_launch.study_unit_audio_slot(w,w->>'w',include_ids));
 end loop;
 for l in select value from jsonb_array_elements(learning->'modelLines') loop
  if jsonb_typeof(l)<>'object' or length(coalesce(l->>'sp',''))>80 or length(coalesce(l->>'zh','')) not between 1 and 1000 or (l?'base' and l->>'base' is distinct from l->>'zh') or (l?'playlistIds' and (jsonb_typeof(l->'playlistIds') is distinct from 'array' or (jsonb_array_length(l->'playlistIds')>0 and l->>'base' is distinct from l->>'zh'))) then raise exception 'Invalid R6 model/script reference';end if;
  -- Never expose or grant new media identifiers from this new field. Source
  -- and cycle audio are still read through the existing authorized endpoints.
  models:=models||jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('sp',l->>'sp','zh',l->>'zh','py',left(l->>'py',1200),'tr',left(l->>'tr',1600)))||huayu_launch.study_unit_audio_slot(l,l->>'zh',include_ids));
 end loop;
 for v in select value from jsonb_array_elements(coalesce(learning->'organizer','[]')) loop
  if jsonb_typeof(v)<>'object' or length(coalesce(v->>'label','')) not between 1 and 80 or length(coalesce(v->>'text','')) not between 1 and 300 then raise exception 'Invalid R6 organizer';end if;
  if v?'sourceLineIndices' and (jsonb_typeof(v->'sourceLineIndices') is distinct from 'array' or jsonb_array_length(v->'sourceLineIndices')>120 or exists(select 1 from jsonb_array_elements(v->'sourceLineIndices') idxval where jsonb_typeof(idxval)<>'number' or (idxval#>>'{}') !~ '^[0-9]{1,3}$')) then raise exception 'Invalid R6 organizer index';end if;
  organizers:=organizers||jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('label',v->>'label','text',v->>'text','summary',left(v->>'summary',300),'icon',left(v->>'icon',40),'sourceLineIndices',v->'sourceLineIndices')));
 end loop;
 if jsonb_typeof(coalesce(practice->'sourceExercises','[]'))<>'array' or jsonb_array_length(coalesce(practice->'sourceExercises','[]'))>30 then raise exception 'Invalid R6 source exercises';end if;
 for ex in select value from jsonb_array_elements(coalesce(practice->'sourceExercises','[]')) loop
  if jsonb_typeof(ex)<>'object' or length(coalesce(ex->>'id','')) not between 1 and 120 or not ((jsonb_typeof(ex->'lines')='array' and jsonb_array_length(ex->'lines') between 1 and 20) or (length(coalesce(ex->>'question','')) between 1 and 800 and not ex?'lines')) then raise exception 'Invalid R6 source exercise';end if;
  exlines:='[]';for l in select value from jsonb_array_elements(coalesce(ex->'lines','[]')) loop
   if jsonb_typeof(l)<>'object' or length(coalesce(l->>'zh','')) not between 1 and 1000 or length(coalesce(l->>'sp',''))>80 then raise exception 'Invalid R6 source exercise line';end if;
   exlines:=exlines||jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('sp',l->>'sp','zh',l->>'zh','py',left(l->>'py',1200),'tr',left(l->>'tr',1600))));
  end loop;
  exercises:=exercises||jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('id',ex->>'id','exerciseNumber',ex->'exerciseNumber','lines',exlines,'question',left(ex->>'question',800),'role',left(ex->>'role',80),'instruction',left(ex->>'instruction',1200),'instructionEn',left(ex->>'instructionEn',2000),'reference',left(ex->>'reference',1200),'referenceAudio',huayu_launch.study_unit_audio_slot(ex->'referenceAudio',ex->>'reference',include_ids,true))));
 end loop;
 map:=learning->'discourseMap';
 if map is not null then
  if jsonb_typeof(map)<>'object' or length(coalesce(map->>'genre','')) not between 1 and 80 or length(coalesce(map->>'title','')) not between 1 and 120 or jsonb_typeof(map->'nodes') is distinct from 'array' or jsonb_array_length(map->'nodes') not between 2 and 12 then raise exception 'Invalid R6 discourse map';end if;
  for v in select value from jsonb_array_elements(map->'nodes') loop
   if length(coalesce(v->>'label','')) not between 1 and 80 or length(coalesce(v->>'summary','')) not between 1 and 300 or length(coalesce(v->>'icon','')) not between 1 and 40 or jsonb_typeof(v->'sourceLineIndices') is distinct from 'array' or jsonb_array_length(v->'sourceLineIndices') not between 1 and 120 then raise exception 'Invalid R6 discourse map node';end if;
   mapnodes:=mapnodes||jsonb_build_array(jsonb_build_object('label',v->>'label','summary',v->>'summary','icon',v->>'icon','sourceLineIndices',v->'sourceLineIndices'));
  end loop;map:=jsonb_build_object('genre',map->>'genre','title',map->>'title','nodes',mapnodes);
 end if;
 if jsonb_typeof(u#>'{assessment,items}') is distinct from 'array' or jsonb_array_length(u#>'{assessment,items}')>12 then raise exception 'Invalid R6 check items';end if;
 for q in select value from jsonb_array_elements(u#>'{assessment,items}') loop
  if jsonb_typeof(q)<>'object' or q->>'kind' is distinct from 'single-choice' or length(coalesce(q->>'id','')) not between 1 and 100 or q->>'id'=any(seen) or length(coalesce(q->>'prompt','')) not between 1 and 800 or length(coalesce(q->>'feedback','')) not between 1 and 1200 or jsonb_typeof(q->'options') is distinct from 'array' or jsonb_array_length(q->'options') not between 2 and 5 or jsonb_typeof(q->'correct') is distinct from 'number' or coalesce(q->>'correct','') !~ '^[0-4]$' then raise exception 'Invalid R6 objective check';end if;
  n:=jsonb_array_length(q->'options');at:=(q->>'correct')::int;if at>=n then raise exception 'Invalid R6 correct option';end if;
  ids:='{}';for v in select value from jsonb_array_elements(q->'options') loop
   if jsonb_typeof(v)<>'string' or length(btrim(v#>>'{}')) not between 1 and 300 or regexp_replace(v#>>'{}','[[:space:]]','','g')=any(ids) then raise exception 'Invalid R6 duplicate or empty option';end if;ids:=array_append(ids,regexp_replace(v#>>'{}','[[:space:]]','','g'));
  end loop;
  if q?'wrongReasons' and (jsonb_typeof(q->'wrongReasons') is distinct from 'array' or jsonb_array_length(q->'wrongReasons')<>n or exists(select 1 from jsonb_array_elements(q->'wrongReasons') z where jsonb_typeof(z)<>'string' or length(z#>>'{}')>1200)) then raise exception 'Invalid R6 option feedback';end if;
  if q?'targets' and (jsonb_typeof(q->'targets') is distinct from 'array' or jsonb_array_length(q->'targets')>120 or exists(select 1 from jsonb_array_elements(q->'targets') z where jsonb_typeof(z)<>'string' or length(z#>>'{}')>120)) then raise exception 'Invalid R6 target list';end if;
  if length(coalesce(q->>'evidence',''))>1000 then raise exception 'Invalid R6 check evidence';end if;
  seen:=array_append(seen,q->>'id');
  items:=items||jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('id',q->>'id','kind','single-choice','prompt',q->>'prompt','options',q->'options','correct',at,'feedback',q->>'feedback','wrongReasons',q->'wrongReasons','targets',q->'targets','evidence',q->>'evidence')));
 end loop;
 if learning?'sourceLineIndices' and (jsonb_typeof(learning->'sourceLineIndices') is distinct from 'array' or jsonb_array_length(learning->'sourceLineIndices')>120 or exists(select 1 from jsonb_array_elements(learning->'sourceLineIndices') idxval where jsonb_typeof(idxval)<>'number' or (idxval#>>'{}') !~ '^[0-9]{1,3}$')) then raise exception 'Invalid R6 reader indices';end if;
 for v in select value from jsonb_array_elements(coalesce(learning->'modelQuestions','[]')||coalesce(learning->'targetVocabulary','[]')||coalesce(learning->'targetStructures','[]')||coalesce(learning->'sourcePractice','[]')||coalesce(practice->'roleLabels','[]')) loop
  if jsonb_typeof(v)<>'string' or length(v#>>'{}')>6000 then raise exception 'Invalid R6 source labels';end if;
 end loop;
 if u->'qualityRevision'='1'::jsonb then
  if jsonb_array_length(items)=0 or length(btrim(coalesce(production->>'instructionEn','')))=0 or exists(select 1 from jsonb_array_elements(items) as quiz(qv) where jsonb_array_length(qv->'options')<3 or length(btrim(coalesce(qv->>'evidence','')))=0 or jsonb_typeof(qv->'wrongReasons') is distinct from 'array' or exists(select 1 from jsonb_array_elements_text(qv->'wrongReasons') with ordinality as wr(reason,ord) where ord-1<>(qv->>'correct')::int and length(btrim(reason))=0)) then raise exception 'Invalid depth study check';end if;
  if u->>'kind'='vocabulary' and exists(select 1 from jsonb_array_elements(words) as vocab(wv) where length(btrim(wv->>'py'))=0 or length(btrim(wv->>'tr'))=0 or length(btrim(wv->>'meaning'))=0 or jsonb_array_length(wv->'collocations')<2 or not exists(select 1 from jsonb_array_elements(items) as quiz(qv) where qv->'targets' ? (wv->>'w'))) then raise exception 'Invalid depth vocabulary';end if;
 end if;
 return jsonb_build_object('designRevision',1,'kind',u->>'kind','title',u->>'title','words',words,
  'learning',jsonb_strip_nulls(jsonb_build_object('instruction',learning->>'instruction','instructionEn',learning->>'instructionEn','modelLines',models,'extension',case when learning->'extension'='true'::jsonb then true end,'organizer',organizers,'modelQuestions',learning->'modelQuestions','sourceReference',left(learning->>'sourceReference',1200),'targetStructure',left(learning->>'targetStructure',160),'dialogueOrigin',case when learning->>'dialogueOrigin'='extension' then 'extension' end,'fullText',case when learning->'fullText'='true'::jsonb then true end,'discourseMap',map,'sourceLineIndices',learning->'sourceLineIndices','targetVocabulary',learning->'targetVocabulary','targetStructures',learning->'targetStructures','prediction',left(learning->>'prediction',800),'predictionReference',left(learning->>'predictionReference',1200),'sourcePractice',learning->'sourcePractice')),
  'practice',jsonb_strip_nulls(jsonb_build_object('instruction',practice->>'instruction','instructionEn',practice->>'instructionEn','sourceExercises',exercises,'roleExchange',case when practice->'roleExchange'='true'::jsonb then true end,'roleLabels',practice->'roleLabels')),
  'production',jsonb_strip_nulls(jsonb_build_object('task',production->>'task','instructionEn',coalesce(production->>'instructionEn',''),'scaffold',coalesce(production->'scaffold','[]'),'checklist',production->'checklist','reference',left(production->>'reference',3000),'referenceOptional',case when production->'referenceOptional'='true'::jsonb then true end,'mode',left(production->>'mode',40),'assessmentMode',left(production->>'assessmentMode',40),'recording',case when production->'recording'='true'::jsonb then true end,'selfAssessmentOnly',case when production->'selfAssessmentOnly'='true'::jsonb then true end,'role',left(production->>'role',300),'audience',left(production->>'audience',300),'purpose',left(production->>'purpose',300),'product',left(production->>'product',300),'referenceAudio',huayu_launch.study_unit_audio_slot(production->'referenceAudio',production->>'reference',include_ids))),
  'assessment',jsonb_build_object('items',items))||case when u->'qualityRevision'='1'::jsonb then jsonb_build_object('qualityRevision',1) else '{}'::jsonb end;
end
$fn$;
revoke all on function huayu_launch.study_unit_public(jsonb,boolean) from public,anon,authenticated;
create or replace function huayu_launch.assert_study_unit_release(doc jsonb)
returns void language plpgsql immutable set search_path='' as $fn$
declare r jsonb; g jsonb; u jsonb; q jsonb; reader jsonb; idx jsonb; actual text[]; expected text[]; evidence text; ex jsonb; original_audio jsonb; original_script text;
begin
 if jsonb_typeof(doc->'study') is distinct from 'array' or not exists(select 1 from jsonb_array_elements(doc->'study') v where v?'studyUnit') then return;end if;
 reader:=doc#>'{study,0,reader}';
 if jsonb_typeof(reader->'learningPlan') is distinct from 'array' then raise exception 'R6 study reader plan required';end if;
 if exists(select 1 from jsonb_array_elements(doc->'study') v where v?'studyUnit' and (select count(*) from jsonb_array_elements(reader->'learningPlan') planrow where planrow->>'id'=v->>'studyCoverageId')<>1) or exists(select 1 from jsonb_array_elements(reader->'learningPlan') planrow where (select count(*) from jsonb_array_elements(doc->'study') v where v->>'studyCoverageId'=planrow->>'id')<>1) then raise exception 'R6 study unit references are not one-to-one';end if;

 for g in select value from jsonb_array_elements(reader->'learningPlan') loop
  select v into r from jsonb_array_elements(doc->'study') v where v->>'studyCoverageId'=g->>'id';
  if not found or not r?'studyUnit' then raise exception 'R6 study unit missing';end if;
  u:=huayu_launch.study_unit_public(r->'studyUnit',true);
  if u->>'kind' is distinct from g->>'kind' then raise exception 'R6 study kind mismatch';end if;
  if g->>'kind' in ('dialogue','text') then
   if u#>'{learning,extension}'='true'::jsonb then
    if g->>'kind'<>'dialogue' or jsonb_array_length(g->'lineIndices')<>0 or jsonb_array_length(u#>'{learning,modelLines}')<4 then raise exception 'R6 extension cannot count as original';end if;
   else
    select array_agg(coalesce(l->>'sp','')||':'||(l->>'zh') order by n) into actual from jsonb_array_elements(u#>'{learning,modelLines}') with ordinality as x(l,n);
    select array_agg(coalesce(reader#>>array['lines',z#>>'{}','sp'],'')||':'||(reader#>>array['lines',z#>>'{}','zh']) order by n) into expected from jsonb_array_elements(g->'lineIndices') with ordinality as x(z,n);
    if actual is distinct from expected and not (coalesce(cardinality(actual),0)=0 and (u#>'{learning,sourceLineIndices}'=g->'lineIndices' or (g->>'kind'='text' and u#>'{learning,sourceLineIndices}'=(select jsonb_agg(n-1 order by n) from jsonb_array_elements(reader->'lines') with ordinality as q(l,n) where coalesce(l->>'sp','')='')))) then raise exception 'R6 model source mismatch';end if;
   end if;
  end if;
  if u#>'{learning,discourseMap}' is not null then
   if (select jsonb_agg(z order by i,j) from jsonb_array_elements(u#>'{learning,discourseMap,nodes}') with ordinality as a(node,i) cross join lateral jsonb_array_elements(node->'sourceLineIndices') with ordinality as b(z,j)) is distinct from (select jsonb_agg(n-1 order by n) from jsonb_array_elements(reader->'lines') with ordinality as q(l,n) where coalesce(l->>'sp','')='') then raise exception 'R6 discourse map source indices mismatch';end if;
  end if;
  for ex in select value from jsonb_array_elements(u#>'{practice,sourceExercises}') loop
   if ex#>>'{referenceAudio,voice}'='original-article' then
    select string_agg(l->>'zh','' order by n) into original_script from jsonb_array_elements(reader->'lines') with ordinality as x(l,n)
     where exists(select 1 from jsonb_array_elements(coalesce(l->'playlistIds','[]')) a where ex#>'{referenceAudio,playlistIds}' @> jsonb_build_array(a));
    select jsonb_agg(a order by n,m) into original_audio from jsonb_array_elements(reader->'lines') with ordinality as x(l,n) cross join lateral jsonb_array_elements(coalesce(l->'playlistIds','[]')) with ordinality as y(a,m)
     where exists(select 1 from jsonb_array_elements(coalesce(l->'playlistIds','[]')) b where ex#>'{referenceAudio,playlistIds}' @> jsonb_build_array(b));
    if original_audio is distinct from ex#>'{referenceAudio,playlistIds}' or regexp_replace(coalesce(original_script,''),'[[:space:]]','','g') is distinct from regexp_replace(coalesce(ex->>'reference',''),'[[:space:]]','','g') then raise exception 'R6 original article audio does not match the verified reader script and clip order';end if;
   end if;
  end loop;
  for q in select value from jsonb_array_elements(u#>'{assessment,items}') loop
   evidence:=regexp_replace(coalesce(q->>'evidence',''),'[[:space:]]','','g');
   if evidence<>'' and strpos(regexp_replace(coalesce(doc->>'source',''),'[[:space:]]','','g'),evidence)=0 and not exists(select 1 from jsonb_array_elements(u#>'{learning,modelLines}') l where strpos(regexp_replace(l->>'zh','[[:space:]]','','g'),evidence)>0) then raise exception 'R6 objective evidence mismatch';end if;
  end loop;
 end loop;
end
$fn$;
revoke all on function huayu_launch.assert_study_unit_release(jsonb) from public,anon,authenticated;
create or replace function huayu_launch.study_unit_audio_refs(u jsonb)
returns jsonb language sql immutable set search_path='' as $fn$
 with v as (select huayu_launch.study_unit_public(u,true) x), refs as (
  select w->'playlistIds' a from v cross join lateral jsonb_array_elements(coalesce(x->'words','[]')) w
  union all select l->'playlistIds' from v cross join lateral jsonb_array_elements(coalesce(x#>'{learning,modelLines}','[]')) l
  union all select ex#>'{referenceAudio,playlistIds}' from v cross join lateral jsonb_array_elements(coalesce(x#>'{practice,sourceExercises}','[]')) ex
  union all select x#>'{production,referenceAudio,playlistIds}' from v
 ) select coalesce(jsonb_agg(distinct z),'[]'::jsonb) from refs cross join lateral jsonb_array_elements(coalesce(a,'[]')) z;
$fn$;
revoke all on function huayu_launch.study_unit_audio_refs(jsonb) from public,anon,authenticated;
create or replace function huayu_launch.assert_study_unit_audio(p_owner uuid,u jsonb)
returns void language plpgsql stable security definer set search_path='' as $fn$
declare refs jsonb:=huayu_launch.study_unit_audio_refs(u);
begin
 if jsonb_array_length(refs)>0 and not huayu_launch.activity_media_owned(p_owner,refs,'audio',400) then raise exception 'R6 study audio missing or belongs to another teacher' using errcode='42501';end if;
end
$fn$;
revoke all on function huayu_launch.assert_study_unit_audio(uuid,jsonb) from public,anon,authenticated;
do $migration$
declare src text; anchor text; replacement text;
begin
 src:=pg_get_functiondef('public.huayu_launch_open(text)'::regprocedure);
 anchor:=$a$'hasParallelScene',v?'parallelImageId','hasCycleAudio',v?'cycleVoice'$a$;
 replacement:=anchor||$a$,'studyUnit',huayu_launch.study_unit_public(v->'studyUnit')$a$;
 if strpos(src,replacement)=0 then
  if strpos(src,anchor)=0 or length(src)-length(replace(src,anchor,''))<>length(anchor) then raise exception 'Unexpected learner study manifest; no R6 changes applied';end if;
  execute replace(src,anchor,replacement);
 end if;
 src:=pg_get_functiondef('huayu_launch.activity_media_slots(text,jsonb,jsonb,integer)'::regprocedure);
 anchor:=$a$'cycleVoice',q->'cycleVoice','playlistIds'$a$;
 replacement:=$a$'cycleVoice',q->'cycleVoice','studyUnit',huayu_launch.study_unit_public(q->'studyUnit',true),'studyUnitAudioIds',huayu_launch.study_unit_audio_refs(q->'studyUnit'),'playlistIds'$a$;
 if strpos(src,replacement)=0 then
  if strpos(src,anchor)=0 or length(src)-length(replace(src,anchor,''))<>length(anchor) then raise exception 'Unexpected current-item study media slots';end if;
  execute replace(src,anchor,replacement);
 end if;
 src:=pg_get_functiondef('public.huayu_launch_activity_media_asset(text,uuid,text,uuid[],text,uuid,integer,integer)'::regprocedure);
 anchor:=$a$coalesce(media->'referencePlaylistIds','[]'::jsonb)||coalesce(media#>'{reader,0,playlistIds}','[]'::jsonb)$a$;
 replacement:=anchor||$a$||coalesce(media->'studyUnitAudioIds','[]'::jsonb)$a$;
 if strpos(src,replacement)=0 then
  if strpos(src,anchor)=0 or length(src)-length(replace(src,anchor,''))<>length(anchor) then raise exception 'Unexpected current-item media grant anchor';end if;
  execute replace(src,anchor,replacement);
 end if;
 src:=pg_get_functiondef('huayu_launch.assert_activity_media(uuid,jsonb)'::regprocedure);
 anchor:=$a$if k='exam' then$a$;
 replacement:=$a$if k='study' then perform huayu_launch.assert_study_unit_audio(p_owner,x->'studyUnit');end if; if k='exam' then$a$;
 if strpos(src,replacement)=0 then
  if strpos(src,anchor)=0 or length(src)-length(replace(src,anchor,''))<>length(anchor) then raise exception 'Unexpected owner media validation anchor';end if;
  execute replace(src,anchor,replacement);
 end if;
 src:=pg_get_functiondef('huayu_launch.guard_activity_media()'::regprocedure);
 anchor:=$a$perform huayu_launch.assert_study_pedagogy_release(doc);$a$;
 replacement:=anchor||$a$ perform huayu_launch.assert_study_unit_release(doc);$a$;
 if strpos(src,replacement)=0 then
  if strpos(src,anchor)=0 or length(src)-length(replace(src,anchor,''))<>length(anchor) then raise exception 'Unexpected study approval guard';end if;
  execute replace(src,anchor,replacement);
 end if;
 -- A directly integrated autonomous task may use its self-check instead of
 -- manufacturing an old two-question cycle. Everything else keeps old gates.
 src:=pg_get_functiondef('huayu_launch.assert_study_pedagogy_release(jsonb)'::regprocedure);
 anchor:=$a$if not found then raise exception '新版自學尚缺一組對應練習';end if;$a$;
 replacement:=anchor||$a$ if r#>'{studyUnit,designRevision}'='1'::jsonb and r->'studyPedagogyRequired' is distinct from 'true'::jsonb then continue;end if;$a$;
 if strpos(src,replacement)=0 then
  if strpos(src,anchor)=0 or length(src)-length(replace(src,anchor,''))<>length(anchor) then raise exception 'Unexpected old study cycle guard';end if;
  execute replace(src,anchor,replacement);
 end if;
end
$migration$;
commit;
