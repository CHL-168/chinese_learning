-- Follow phase 2 asset install. Verify the live snapshot signature before applying.
begin;

-- Serialize with the other site migrations that replace the same function.
select pg_catalog.pg_advisory_xact_lock(138131821, 20261216);

-- Detect an already-installed newer contract, including installations that
-- predate this guard. Fail before replacing any functions in this transaction.
do $study_media_order$
declare existing_body text;
begin
 select p.prosrc into existing_body
 from pg_catalog.pg_proc p
 where p.oid=pg_catalog.to_regprocedure('public.huayu_launch_study_media(text,integer)');
 if existing_body is not null and (
   pg_catalog.strpos(existing_body, '''record_seconds''') > 0
 ) then
  raise exception 'Study media phase 2 would overwrite a newer contract; do not rerun this older migration.'
   using errcode='55000';
 end if;
end
$study_media_order$;

create or replace function huayu_launch.snapshot_reader_data(r jsonb)
returns jsonb language plpgsql immutable set search_path='' as $fn$
declare
 l jsonb; res jsonb:='[]'; terms jsonb:='[]'; patterns jsonb:='[]'; voice text;
begin
 if r is null or r='null'::jsonb then return null;end if;
 if jsonb_typeof(r)<>'object' then raise exception '自學教材格式不符。';end if;
 if jsonb_array_length(coalesce(r->'lines','[]'))>120 or jsonb_array_length(coalesce(r->'vocab','[]'))>120
    or jsonb_array_length(coalesce(r->'grammar','[]'))>40 then raise exception '教材超過 120 句、120 詞或 40 個句型。';end if;
 for l in select value from jsonb_array_elements(r->'lines') loop
  if jsonb_typeof(l->'zh') is distinct from 'string' or btrim(l->>'zh')='' or length(l->>'zh')>1000
    or length(l->>'sp')>80 or length(l->>'py')>1200 or length(l->>'tr')>1600
    or exists(select 1 from jsonb_each(l) where key in ('sp','py','tr','voice') and jsonb_typeof(value) not in ('string','null'))
    then raise exception '課文第 % 句文字或格式不符。',jsonb_array_length(res)+1;end if;
  voice:=nullif(l->>'voice','');
  if voice is not null and (length(voice)>470000 or voice !~ '^data:audio/(mpeg|webm|mp4|ogg|wav|x-wav);base64,[A-Za-z0-9+/]+={0,2}$') then
    raise exception '課文第 % 句音檔不正確。',jsonb_array_length(res)+1;end if;
  res:=res||jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('sp',l->>'sp','zh',l->>'zh','py',l->>'py','tr',l->>'tr','voice',voice,'playlist',nullif(huayu_launch.study_audio_refs(l->'playlist'),'[]'::jsonb))));
 end loop;
 for l in select value from jsonb_array_elements(r->'vocab') loop
  if jsonb_typeof(l->'w') is distinct from 'string' or btrim(l->>'w')='' or length(l->>'w')>120
   or length(l->>'py')>240 or length(l->>'tr')>500
   or exists(select 1 from jsonb_each(l) where key in ('py','tr') and jsonb_typeof(value) not in ('string','null'))
   then raise exception '第 % 個詞的內容不正確。',jsonb_array_length(terms)+1;end if;
  terms:=terms||jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('w',l->>'w','py',l->>'py','tr',l->>'tr')));
 end loop;
 for l in select value from jsonb_array_elements(r->'grammar') loop
  if jsonb_typeof(l)<>'string' or length(l#>>'{}') not between 1 and 1200 then raise exception '句型格式不符。';end if;
  patterns:=patterns||jsonb_build_array(l);
 end loop;
 return jsonb_build_object('lines',res,'vocab',terms,'grammar',patterns);
end $fn$;
revoke all on function huayu_launch.snapshot_reader_data(jsonb) from public,anon,authenticated;

create or replace function public.huayu_launch_snapshot(p_request uuid,p_kind text,p_data jsonb)
returns jsonb language plpgsql security definer set search_path='' as $fn$
declare
 me uuid:=auth.uid(); tag bytea; earlier huayu_launch.lesson_snapshots;
 item jsonb; m jsonb; ref jsonb; sl jsonb; voice text; i int:=0; n int; reader jsonb;
 doc jsonb; freshly uuid; heading text; level_name text; goal_text text;
begin
 if me is null or not coalesce(huayu_suite.is_teacher(me),false) then raise exception '教師身分未確認。' using errcode='42501';end if;
 if p_request is null or p_kind is null or p_kind not in ('study','exam') or jsonb_typeof(p_data) is distinct from 'object'
   then raise exception '需要活動類型、核准資料與請求識別碼。';end if;
 -- Discard the other workspace *before* size and activity validation.
 select jsonb_object_agg(key,value) into doc from jsonb_each(p_data)
   where key in ('title','level','tbcl','tbclTheme','tbclExtras','tbclConfirmed','goals','goal','sourceChecked','source','sourceMeta','evidence','minutes','method','translationLanguage')
   or (p_kind='study' and key in ('study','textLines'))
   or (p_kind='exam' and key in ('exam','examPaper','examBand'));
 doc:=coalesce(doc,'{}')||case when p_kind='study' then '{"exam":[],"slides":[]}'::jsonb
   else '{"study":[],"slides":[],"textLines":[]}'::jsonb end;
 if pg_column_size(doc)>1900000 or octet_length(doc::text)>1850000 then raise exception '這份活動超過 1.85 MB，請減少大檔案。';end if;
 heading:=btrim(doc->>'title');level_name:=doc->>'level';
 if jsonb_typeof(doc->'title') is distinct from 'string' or length(heading) not between 1 and 120
  or coalesce(level_name,'') not in ('A1','A2','B1','B2') or doc->'sourceChecked' is distinct from 'true'::jsonb
  or jsonb_typeof(doc->'source') is distinct from 'string' or length(btrim(doc->>'source')) not between 50 and 40000 or length(coalesce(doc->>'evidence',''))>500
  or jsonb_typeof(doc->'goals') is distinct from 'array' or jsonb_array_length(doc->'goals') not between 1 and 12
  or exists(select 1 from jsonb_array_elements(doc->'goals') g where jsonb_typeof(g)<>'string' or length(btrim(g#>>'{}')) not between 1 and 300)
  then raise exception '請核對教材、單元名稱、級別及教學目標。';end if;
 select string_agg(num::text||'. '||btrim(value#>>'{}'),chr(10) order by num) into goal_text from jsonb_array_elements(doc->'goals') with ordinality as g(value,num);
 if length(goal_text)>500 then raise exception '教學目標合計需在 500 字內。';end if;
 doc:=doc||jsonb_build_object('title',heading,'goal',goal_text,'snapshotKind',p_kind);
 if jsonb_typeof(doc->p_kind) is distinct from 'array' then raise exception '沒有可核准的活動。';end if;
 n:=jsonb_array_length(doc->p_kind);
 if n<1 or n>(case when p_kind='study' then 50 else 12 end) then raise exception '自學可含 1–50 項；單元短評量可含 1–12 題。';end if;
 if p_kind='exam' and coalesce(doc->>'examPaper','lesson')<>'lesson' then raise exception '整卷不能從短評量發放。';end if;
 if p_kind='study' then
  if jsonb_typeof(coalesce(doc->'textLines','[]'))<>'array' then raise exception '課文逐句格式不符。';end if;
  reader:=huayu_launch.snapshot_reader_data(doc#>'{study,0,reader}');
  if reader is not null then
   if exists(select 1 from jsonb_array_elements(reader->'lines') c(v) where c.v?'playlist' and not huayu_launch.study_owned_audio_refs(me,c.v->'playlist'))
      then raise exception '課文音檔缺少已儲存的片段。';end if;
   doc:=jsonb_set(doc,'{study,0,reader}',reader);
   if jsonb_array_length(reader->'lines')>0 then doc:=doc||'{"textLines":[]}'::jsonb;end if;
  end if;
 end if;
 for item in select value from jsonb_array_elements(doc->p_kind) loop
  i:=i+1;
  if jsonb_typeof(item->'prompt') is distinct from 'string' or length(btrim(item->>'prompt')) not between 1 and 800
   then raise exception '第 % 項缺少提問或超過 800 字。',i;end if;
  if p_kind='study' then
   if i>1 and item?'reader' then raise exception '共用教材只能附在自學第一項。';end if;
   m:=item->'media';voice:=null;
   if item?'referenceVoice' and (item#>>'{referenceVoice,base}') is not distinct from left(btrim(coalesce(item->>'example','')),1200)
      and not huayu_launch.study_owned_audio_refs(me,item#>'{referenceVoice,playlist}')
    then raise exception '第 % 項參考說法音檔缺少片段。',i;end if;
   if m->'enabled'='true'::jsonb then
    if m->'pending'='true'::jsonb then raise exception '第 % 項音檔有待確認的變更。',i;end if;
    if m->>'source'='study_playlist' then
      if not huayu_launch.study_owned_audio_refs(me,m->'playlist') then raise exception '第 % 項有未儲存的音檔片段。',i;end if;
    elsif m->>'source' in ('upload','generated') then voice:=m->>'audio';
    elsif m->>'source'='slide' then
     ref:=m->'ref';
     if ref->>'slide' ~ '^[0-9]{1,3}$' then
      sl:=p_data->'slides'->((ref->>'slide')::integer);
      if ref->>'part'='slide' then voice:=sl->>'voice';
      elsif ref->>'index' ~ '^[0-9]{1,3}$' then
       if ref->>'part'='line' then voice:=sl->'lines'->((ref->>'index')::integer)->>'voice';
       elsif ref->>'part'='question' then voice:=sl->'questions'->((ref->>'index')::integer)->>'promptVoice';end if;
      end if;
     end if;
     if encode(sha256(convert_to(voice,'UTF8')),'hex') is distinct from (m->>'hash') then voice:=null;end if;
     -- Keep the approved sound but never embed an unrelated draft presentation.
     if voice is not null then doc:=jsonb_set(doc,array['study',(i-1)::text,'media'],(m-array['ref','hash'])||jsonb_build_object('source','upload','audio',voice));end if;
    end if;
    if coalesce(m->>'source','')<>'study_playlist' and (voice is null or length(voice)>470000 or voice !~ '^data:audio/(mpeg|webm|mp4|ogg|wav|x-wav);base64,[A-Za-z0-9+/]+={0,2}$') then raise exception '第 % 項缺合格音檔。',i;end if;
   end if;
  else
   if coalesce(item->>'type','') not in ('reading','listening','speaking') or item->>'tocflType' in ('a-read-picture','a-read-cloze','a-list-picture','b-speak-picture','a-read-sentence','a-list-qa','a-list-dialogue-picture','a-read-complete','b-read-cloze','a-speak-video')
    or jsonb_typeof(item->'imageMedia')='object' or jsonb_typeof(item->'choiceMedia')='array' and jsonb_array_length(item->'choiceMedia')>0
    or coalesce(item->>'videoUrl','')<>'' or item->'reviewAudio'='true'::jsonb or item->'reviewKey'='true'::jsonb
    then raise exception '第 % 題需要進階題型或尚未核准。',i;end if;
   if item->>'type'<>'speaking' and (jsonb_typeof(item->'options') is distinct from 'array'
    or jsonb_array_length(item->'options') not between 2 and 5
    or exists(select 1 from jsonb_array_elements(item->'options') o where jsonb_typeof(o)<>'string' or length(btrim(o#>>'{}')) not between 1 and 300)
    or (select count(distinct btrim(o)) from jsonb_array_elements_text(item->'options') o)<>jsonb_array_length(item->'options')
    or jsonb_typeof(item->'answer') is distinct from 'number' or coalesce(item->>'answer','') !~ '^[0-4]$'
    or (item->>'answer')::int>=jsonb_array_length(item->'options')) then raise exception '第 % 題選項或正解不完整。',i;end if;
   if item->>'type'='listening' and (not coalesce(huayu_launch.audio(item->>'audio'),false) or coalesce(item->>'audio','') !~ '^data:audio/(mpeg|webm|mp4|ogg|wav|x-wav);base64,[A-Za-z0-9+/]+={0,2}$' or length(item->>'audio')>470000)
    then raise exception '第 % 題缺聽力音檔。',i;end if;
  end if;
 end loop;
 tag:=sha256(convert_to(doc::text,'UTF8'));
 perform pg_advisory_xact_lock(hashtextextended(me::text,92));
 select * into earlier from huayu_launch.lesson_snapshots s where s.owner=me and s.request=p_request;
 if found then
  if earlier.kind<>p_kind or earlier.fingerprint<>tag then raise exception '活動內容已改變，請重新核准。' using errcode='PT409';end if;
  return jsonb_build_object('id',earlier.unit,'kind',p_kind,'existing',true);
 end if;
 if (select count(*) from huayu_launch.units where owner=me and created>now()-interval '1 day')>=20
   then raise exception '每日最多核准 20 份單元，請稍後再試。';end if;
 if pg_column_size(doc)>1900000 or octet_length(doc::text)>1850000 then raise exception '這份活動超過 1.85 MB，請減少大檔案。';end if;
 insert into huayu_launch.units(owner,title,data) values(me,heading,doc) returning id into freshly;
 insert into huayu_launch.lesson_snapshots(unit,owner,request,kind,fingerprint) values(freshly,me,p_request,p_kind,tag);
 return jsonb_build_object('id',freshly,'kind',p_kind,'existing',false);
end $fn$;
-- The existing learner-entry function owns all token, expiry and account checks.
-- Map one approved item only. Neither teacher metadata nor answers are projected.
create or replace function public.huayu_launch_study_media(p_token text,p_index integer)
returns jsonb
language plpgsql stable security definer
set search_path=pg_catalog,public
as $fn$
declare
 me uuid := auth.uid();
 e huayu_launch.links%rowtype;
 d jsonb;
 item jsonb;
 m jsonb;
 r jsonb;
 sl jsonb;
 voice text;
 opts jsonb := '[]'::jsonb;
 annotation jsonb;
 visible_guide jsonb := null;
 exact_prompt text;
 exact_stimulus text;
 exact_example text;
 allowed_terms text;
 k text;
 hint_src text;
 hint_value jsonb;
 guide_terms jsonb := '[]'::jsonb;
 is_configured boolean := false;
 is_enabled boolean := false;
begin
 if me is null or p_index is null or p_index < 0 or p_index > 49 then
   return jsonb_build_object('ok',false);
 end if;
 select * into e from huayu_launch.entry(p_token,me);
 if e.id is null or e.kind <> 'study' then
   return jsonb_build_object('ok',false);
 end if;
 select u.data into d from huayu_launch.units u where u.id=e.unit and u.owner=e.owner;
 item:=d->'study'->p_index;
 if jsonb_typeof(item) is distinct from 'object' then return jsonb_build_object('ok',false);end if;
 m:=item->'media';
 -- Only annotations for the approved prompt, displayed scenario and optional published reference wording.
 -- No teacher note, assessment data or original JSON is returned.
 annotation:=item->'guide';
 exact_prompt:=left(btrim(coalesce(item->>'prompt','')),800);
 exact_stimulus:=left(btrim(coalesce(item->>'stimulus','')),2500);
 exact_example:=left(btrim(coalesce(item->>'example','')),1200);
 allowed_terms:=concat_ws(E'\n',exact_prompt,exact_stimulus,exact_example);
 if exact_prompt<>'' and jsonb_typeof(annotation)='object' then
   if jsonb_typeof(annotation->'terms')='array' then
     select coalesce(jsonb_agg(jsonb_build_object(
       'zh',left(r.value->>'zh',90),'py',left(r.value->>'py',240),'tr',left(r.value->>'tr',500)
     ) order by r.n),'[]'::jsonb) into guide_terms
     from jsonb_array_elements(annotation->'terms') with ordinality as r(value,n)
     where r.n<=8 and jsonb_typeof(r.value->'zh')='string' and btrim(r.value->>'zh')<>''
       and length(r.value->>'zh')<=90 and strpos(allowed_terms,r.value->>'zh')>0
       and (jsonb_typeof(r.value->'py') is null or jsonb_typeof(r.value->'py')='string')
       and (jsonb_typeof(r.value->'tr') is null or jsonb_typeof(r.value->'tr')='string');
   end if;
   visible_guide:=jsonb_build_object(
     'base',exact_prompt,
     'py',case when annotation->>'base'=exact_prompt and jsonb_typeof(annotation->'py')='string' then left(annotation->>'py',1200) else '' end,
     'tr',case when annotation->>'base'=exact_prompt and jsonb_typeof(annotation->'tr')='string' then left(annotation->>'tr',1600) else '' end,
     'terms',guide_terms);
   foreach k in array array['stimulus','example'] loop
     hint_src:=case when k='stimulus' then exact_stimulus else exact_example end;
     hint_value:=annotation->k;
     if hint_src<>'' and jsonb_typeof(hint_value)='object' and hint_value->>'base'=hint_src then
       visible_guide:=visible_guide||jsonb_build_object(k,jsonb_build_object(
         'base',hint_src,
         'py',case when jsonb_typeof(hint_value->'py')='string' then left(hint_value->>'py',1200) else '' end,
         'tr',case when jsonb_typeof(hint_value->'tr')='string' then left(hint_value->>'tr',1600) else '' end));
     end if;
   end loop;
 end if;
 if jsonb_typeof(item->'options')='array' then
  select coalesce(jsonb_agg(left(value #>> '{}',300) order by n),'[]'::jsonb) into opts
  from jsonb_array_elements(item->'options') with ordinality as o(value,n)
  where n<=5 and jsonb_typeof(value)='string' and btrim(value #>> '{}')<>'';
 end if;
 is_configured:=coalesce(jsonb_typeof(m->'enabled')='boolean',false);
 is_enabled:=coalesce(m->'enabled'='true'::jsonb,false);
 if is_enabled and m->'pending' is distinct from 'true'::jsonb then
   if m->>'source' in ('generated','upload') then
     voice:=m->>'audio';
   elsif m->>'source'='slide' and m->>'hash' ~ '^[0-9a-f]{64}$' then
     r:=m->'ref';
     if jsonb_typeof(r->'slide')='number' and r->>'slide' ~ '^[0-9]{1,3}$' then
       sl:=d->'slides'->((r->>'slide')::integer);
       if r->>'part'='slide' then voice:=sl->>'voice';
       elsif jsonb_typeof(r->'index')='number' and r->>'index' ~ '^[0-9]{1,3}$' then
         if r->>'part'='line' then voice:=sl->'lines'->((r->>'index')::integer)->>'voice';
         elsif r->>'part'='question' then voice:=sl->'questions'->((r->>'index')::integer)->>'promptVoice';
         end if;
       end if;
     end if;
     if voice is not null and (length(voice)>470000 or encode(sha256(convert_to(voice,'UTF8')),'hex') <> m->>'hash') then voice:=null;end if;
   end if;
 end if;
 if voice is not null and (length(voice)>470000 or voice !~ '^data:audio/(mpeg|webm|mp4|ogg|wav|x-wav);base64,[A-Za-z0-9+/]+={0,2}$') then voice:=null;end if;
 return jsonb_build_object('ok',true,'configured',is_configured,'enabled',is_enabled,
   'audio',voice,
   'playlist',case when is_enabled and m->>'source'='study_playlist' and m->'pending' is distinct from 'true'::jsonb then huayu_launch.study_audio_refs(m->'playlist') else '[]'::jsonb end,
   'reference_playlist',case when exact_example<>'' and item#>>'{referenceVoice,base}'=exact_example then huayu_launch.study_audio_refs(item#>'{referenceVoice,playlist}') else '[]'::jsonb end,
   'stimulus',case when jsonb_typeof(item->'stimulus')='string' then left(item->>'stimulus',2500) else '' end,
   'options',opts,'guide',visible_guide,
   'material',jsonb_strip_nulls(jsonb_build_object(
     'focus',case when jsonb_typeof(item->'material'->'focus')='string' then left(item->'material'->>'focus',1200) end,
     'practice',case when jsonb_typeof(item->'material'->'practice')='string' then left(item->'material'->>'practice',1200) end,
     'transfer',case when jsonb_typeof(item->'material'->'transfer')='string' then left(item->'material'->>'transfer',1200) end
   )));
end
$fn$;
revoke all on function public.huayu_launch_study_media(text,integer) from public,anon,authenticated;
grant execute on function public.huayu_launch_study_media(text,integer) to authenticated;

commit;
notify pgrst,'reload schema';
