-- Independent lesson publications. No new identity provider, guest access,
-- draft sharing, class membership, link token, queue, or student scoring RPC.
begin;
set local lock_timeout='3s';
create table if not exists huayu_launch.lesson_snapshots (
 unit uuid primary key references huayu_launch.units(id) on delete cascade,
 owner uuid not null,
 request uuid not null,
 kind text not null check(kind in ('study','exam')),
 fingerprint bytea not null,
 created timestamptz not null default now(),
 unique(owner,request)
);
alter table huayu_launch.lesson_snapshots enable row level security;
revoke all on huayu_launch.lesson_snapshots from public,anon,authenticated;
-- Prevent other existing publishers from issuing unsupported kinds on a snapshot.
-- A legacy unit has no marker and passes unchanged.
create or replace function huayu_launch.snapshot_link_check()
returns trigger language plpgsql security definer set search_path='' as $fn$
begin
 if exists(select 1 from huayu_launch.lesson_snapshots s where s.unit=new.unit
    and (s.owner is distinct from new.owner or s.kind is distinct from new.kind))
 then raise exception '請選取相同活動類型的核准版本。' using errcode='42501';end if;
 return new;
end
$fn$;
create or replace function huayu_launch.snapshot_readonly()
returns trigger language plpgsql security definer set search_path='' as $fn$
begin
 if exists(select 1 from huayu_launch.lesson_snapshots s where s.unit=old.id)
 then raise exception '已核准版本不可改寫，請另存新版本。' using errcode='42501';end if;
 return new;
end
$fn$;
revoke all on function huayu_launch.snapshot_link_check(),huayu_launch.snapshot_readonly() from public,anon,authenticated;
create or replace trigger huayu_snapshot_link_kind before insert or update of owner,unit,kind on huayu_launch.links
 for each row execute function huayu_launch.snapshot_link_check();
create or replace trigger huayu_snapshot_immutable before update of owner,id,title,data on huayu_launch.units
 for each row execute function huayu_launch.snapshot_readonly();

-- Make the learner payload from an allowlist; never return the original item.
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
  res:=res||jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('sp',l->>'sp','zh',l->>'zh','py',l->>'py','tr',l->>'tr','voice',voice)));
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

create or replace function public.huayu_launch_snapshot_list()
returns jsonb language plpgsql stable security definer set search_path='' as $fn$
declare me uuid:=auth.uid();
begin
 if me is null or not coalesce(huayu_suite.is_teacher(me),false) then raise exception '教師身分未確認。' using errcode='42501';end if;
 return coalesce((select jsonb_agg(jsonb_build_object('id',s.unit,'kind',s.kind) order by s.created desc)
  from huayu_launch.lesson_snapshots s join huayu_launch.units u on u.id=s.unit and u.owner=me where s.owner=me),'[]'::jsonb);
end $fn$;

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
   if m->'enabled'='true'::jsonb then
    if m->'pending'='true'::jsonb then raise exception '第 % 項音檔有待確認的變更。',i;end if;
    if m->>'source' in ('upload','generated') then voice:=m->>'audio';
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
    if voice is null or length(voice)>470000 or voice !~ '^data:audio/(mpeg|webm|mp4|ogg|wav|x-wav);base64,[A-Za-z0-9+/]+={0,2}$' then raise exception '第 % 項缺合格音檔。',i;end if;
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
revoke all on function public.huayu_launch_snapshot(uuid,text,jsonb),public.huayu_launch_snapshot_list() from public,anon,authenticated;
grant execute on function public.huayu_launch_snapshot(uuid,text,jsonb),public.huayu_launch_snapshot_list() to authenticated;
-- Abort without touching a newer instructor/learner contract.
do $guard$
declare body text;
begin
 select prosrc into body from pg_catalog.pg_proc where oid='public.huayu_launch_open(text)'::regprocedure;
 if body is distinct from $old$
 select jsonb_build_object('title',u.title,'kind',l.kind,'dialogue',case when l.kind='study' and jsonb_typeof(u.data->'textLines')='array' then (select jsonb_agg(jsonb_build_object('sp',left(v->>'sp',40),'zh',left(v->>'zh',800),'py',left(v->>'py',800),'tr',left(v->>'tr',800),'voice',case when huayu_launch.audio(v->>'voice') then v->>'voice' end) order by i) from jsonb_array_elements(u.data->'textLines') with ordinality t(v,i) where length(coalesce(v->>'zh',''))>0) else null end,'items',case when l.kind='study' then (select jsonb_agg(jsonb_build_object('prompt',v->>'prompt','hint',v->>'hint','example',v->>'example') order by i) from jsonb_array_elements(u.data->'study') with ordinality t(v,i)) else (select jsonb_agg(jsonb_build_object('type',v->>'type','prompt',v->>'prompt','stimulus',case when v->>'type'!='listening' then v->>'stimulus' end,'audio',case when v->>'type'='listening' then v->>'audio' end,'options',case when v->>'type'!='speaking' then v->'options' end) order by i) from jsonb_array_elements(u.data->'exam') with ordinality t(v,i)) end)
 from huayu_launch.entry(p_token,auth.uid()) l join huayu_launch.units u on u.id=l.unit
$old$ and body is distinct from $new$
 select jsonb_build_object('title',u.title,'kind',l.kind,'dialogue',case when l.kind='study' and jsonb_typeof(u.data->'textLines')='array' then (select jsonb_agg(jsonb_build_object('sp',left(v->>'sp',40),'zh',left(v->>'zh',800),'py',left(v->>'py',800),'tr',left(v->>'tr',800),'voice',case when huayu_launch.audio(v->>'voice') then v->>'voice' end) order by i) from jsonb_array_elements(u.data->'textLines') with ordinality t(v,i) where length(coalesce(v->>'zh',''))>0) else null end,'items',case when l.kind='study' then (select jsonb_agg(jsonb_build_object('prompt',v->>'prompt','hint',v->>'hint','example',v->>'example') order by i) from jsonb_array_elements(u.data->'study') with ordinality t(v,i)) else (select jsonb_agg(jsonb_build_object('type',v->>'type','prompt',v->>'prompt','stimulus',case when v->>'type'!='listening' then v->>'stimulus' end,'audio',case when v->>'type'='listening' then v->>'audio' end,'options',case when v->>'type'!='speaking' then v->'options' end) order by i) from jsonb_array_elements(u.data->'exam') with ordinality t(v,i)) end)
 || case when l.kind='study' and jsonb_typeof(u.data#>'{study,0,reader}')='object' and exists(
   select 1 from huayu_launch.lesson_snapshots snap where snap.unit=u.id and snap.owner=u.owner and snap.owner=l.owner and snap.kind='study'
 ) then jsonb_build_object('reader',huayu_launch.snapshot_reader_data(u.data#>'{study,0,reader}')) else '{}'::jsonb end
 from huayu_launch.entry(p_token,auth.uid()) l join huayu_launch.units u on u.id=l.unit
$new$ then
  raise exception 'Existing huayu_launch_open has changed. Review before patching.';
 end if;
end $guard$;
CREATE OR REPLACE FUNCTION public.huayu_launch_open(p_token text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select jsonb_build_object('title',u.title,'kind',l.kind,'dialogue',case when l.kind='study' and jsonb_typeof(u.data->'textLines')='array' then (select jsonb_agg(jsonb_build_object('sp',left(v->>'sp',40),'zh',left(v->>'zh',800),'py',left(v->>'py',800),'tr',left(v->>'tr',800),'voice',case when huayu_launch.audio(v->>'voice') then v->>'voice' end) order by i) from jsonb_array_elements(u.data->'textLines') with ordinality t(v,i) where length(coalesce(v->>'zh',''))>0) else null end,'items',case when l.kind='study' then (select jsonb_agg(jsonb_build_object('prompt',v->>'prompt','hint',v->>'hint','example',v->>'example') order by i) from jsonb_array_elements(u.data->'study') with ordinality t(v,i)) else (select jsonb_agg(jsonb_build_object('type',v->>'type','prompt',v->>'prompt','stimulus',case when v->>'type'!='listening' then v->>'stimulus' end,'audio',case when v->>'type'='listening' then v->>'audio' end,'options',case when v->>'type'!='speaking' then v->'options' end) order by i) from jsonb_array_elements(u.data->'exam') with ordinality t(v,i)) end)
 || case when l.kind='study' and jsonb_typeof(u.data#>'{study,0,reader}')='object' and exists(
   select 1 from huayu_launch.lesson_snapshots snap where snap.unit=u.id and snap.owner=u.owner and snap.owner=l.owner and snap.kind='study'
 ) then jsonb_build_object('reader',huayu_launch.snapshot_reader_data(u.data#>'{study,0,reader}')) else '{}'::jsonb end
 from huayu_launch.entry(p_token,auth.uid()) l join huayu_launch.units u on u.id=l.unit
$function$
;

-- Non-seat class grants are bound to the original class only. No class is
-- inferred from a teacher-wide learner list, invitation hash or a later
-- assignment in history. The original seat-claim procedure stays unchanged.
create table if not exists huayu_launch.snapshot_class_binding (
 link uuid primary key references huayu_launch.links(id) on delete cascade,
 class uuid not null
);
alter table huayu_launch.snapshot_class_binding enable row level security;
revoke all on huayu_launch.snapshot_class_binding from public,anon,authenticated;
do $guard$
declare body text;
begin
 select prosrc into body from pg_catalog.pg_proc where oid='huayu_launch.entry(text,uuid)'::regprocedure;
 if body is distinct from $old$
 select l from huayu_launch.links l join huayu_launch.learners a on a.owner=l.owner and a.id=me and a.enabled
 where p_token ~ '^[a-f0-9]{64}$' and l.hash=sha256(convert_to(p_token,'UTF8')) and not l.closed
 and l.expires>now() and huayu_suite.is_teacher(l.owner)
 and (
  not exists(select 1 from huayu_launch.seat_activities x where x.link=l.id)
  or exists(select 1 from huayu_launch.seat_activities x join huayu_launch.seat_roster y on y.class=x.class
      join huayu_launch.seat_passes p on p.link=x.link and p.student=y.student and p.seat=y.seat
      where x.link=l.id and y.student=me and p.redeemed is not null)
 )
$old$ and body is distinct from $new$
 select l from huayu_launch.links l join huayu_launch.learners a on a.owner=l.owner and a.id=me and a.enabled
 where p_token ~ '^[a-f0-9]{64}$' and l.hash=sha256(convert_to(p_token,'UTF8')) and not l.closed
 and l.expires>now() and huayu_suite.is_teacher(l.owner)
 and (
  not exists(select 1 from huayu_launch.seat_activities x where x.link=l.id)
  or exists(select 1 from huayu_launch.seat_activities x join huayu_launch.seat_roster y on y.class=x.class
      join huayu_launch.seat_passes p on p.link=x.link and p.student=y.student and p.seat=y.seat
      where x.link=l.id and y.student=me and p.redeemed is not null)
 )
 and (
   not exists(select 1 from huayu_launch.lesson_snapshots ss where ss.unit=l.unit)
   or (me=auth.uid() and exists(
     select 1 from huayu_launch.lesson_snapshots ss
     join huayu_launch.history_link_classes hc on hc.link=l.id
     join huayu_launch.history_classes c on c.id=hc.class and c.owner=ss.owner
     join huayu_launch.seat_roster sr on sr.class=c.id and sr.student=me
     where ss.unit=l.unit and ss.owner=l.owner and ss.kind=l.kind
       and (
         exists(select 1 from huayu_launch.seat_activities sa where sa.link=l.id and sa.class=c.id)
         or exists(select 1 from huayu_launch.snapshot_class_binding cb
                   join huayu_launch.class_invite_tokens it on it.link=cb.link
                   where cb.link=l.id and cb.class=c.id and l.hash=sha256(convert_to(it.token,'UTF8')))
       )
   ))
 )
$new$ then
  raise exception 'The deployed function huayu_launch.entry(text,uuid) changed; review first.';
 end if;
end $guard$;
CREATE OR REPLACE FUNCTION huayu_launch.entry(p_token text, me uuid)
 RETURNS huayu_launch.links
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select l from huayu_launch.links l join huayu_launch.learners a on a.owner=l.owner and a.id=me and a.enabled
 where p_token ~ '^[a-f0-9]{64}$' and l.hash=sha256(convert_to(p_token,'UTF8')) and not l.closed
 and l.expires>now() and huayu_suite.is_teacher(l.owner)
 and (
  not exists(select 1 from huayu_launch.seat_activities x where x.link=l.id)
  or exists(select 1 from huayu_launch.seat_activities x join huayu_launch.seat_roster y on y.class=x.class
      join huayu_launch.seat_passes p on p.link=x.link and p.student=y.student and p.seat=y.seat
      where x.link=l.id and y.student=me and p.redeemed is not null)
 )
 and (
   not exists(select 1 from huayu_launch.lesson_snapshots ss where ss.unit=l.unit)
   or (me=auth.uid() and exists(
     select 1 from huayu_launch.lesson_snapshots ss
     join huayu_launch.history_link_classes hc on hc.link=l.id
     join huayu_launch.history_classes c on c.id=hc.class and c.owner=ss.owner
     join huayu_launch.seat_roster sr on sr.class=c.id and sr.student=me
     where ss.unit=l.unit and ss.owner=l.owner and ss.kind=l.kind
       and (
         exists(select 1 from huayu_launch.seat_activities sa where sa.link=l.id and sa.class=c.id)
         or exists(select 1 from huayu_launch.snapshot_class_binding cb
                   join huayu_launch.class_invite_tokens it on it.link=cb.link
                   where cb.link=l.id and cb.class=c.id and l.hash=sha256(convert_to(it.token,'UTF8')))
       )
   ))
 )
$function$;
do $guard$
declare body text;
begin
 select prosrc into body from pg_catalog.pg_proc where oid='public.huayu_launch_publish_class(uuid,uuid,text)'::regprocedure;
 if body is distinct from $old$
declare
 me uuid:=auth.uid();
 ident uuid;
 tok text;
 made jsonb;
begin
 if me is null or not coalesce(huayu_suite.is_teacher(me),false)
    or p_kind is null or p_kind not in ('study','exam')
    or not exists(select 1 from huayu_launch.units u where u.id=p_unit and u.owner=me)
    or not exists(select 1 from huayu_launch.history_classes c where c.id=p_class and c.owner=me)
 then
  raise exception 'Class or approved lesson not available' using errcode='42501';
 end if;
 -- Same lock as the base issuer; concurrent classroom issuance, and old
 -- unassigned issuance using the same base function, cannot race this check.
 perform pg_advisory_xact_lock(hashtextextended(me::text,93));
 select l.id into ident
 from huayu_launch.links l join huayu_launch.history_link_classes a on a.link=l.id
 where l.owner=me and l.unit=p_unit and l.kind=p_kind and a.class=p_class
   and l.closed is false and l.expires>now()
 order by l.expires desc,l.id limit 1;
 if ident is not null then
  select i.token into tok from huayu_launch.class_invite_tokens i where i.link=ident;
  return jsonb_build_object('id',ident,'token',tok,'existing',true);
 end if;

 made:=public.huayu_launch_publish(p_unit,p_kind);
 ident:=(made->>'id')::uuid;
 tok:=made->>'token';
 if ident is null or tok is null or tok !~ '^[0-9a-f]{64}$'
    or not exists(select 1 from huayu_launch.links l where l.id=ident and l.owner=me and l.unit=p_unit and l.kind=p_kind)
 then
  raise exception 'Could not confirm class invitation';
 end if;
 insert into huayu_launch.history_link_classes(link,class) values(ident,p_class);
 insert into huayu_launch.class_invite_tokens(link,token) values(ident,tok);
 return jsonb_build_object('id',ident,'token',tok,'existing',false);
end
$old$ and body is distinct from $new$
declare
 me uuid:=auth.uid();
 ident uuid;
 tok text;
 made jsonb;
begin
 if me is null or not coalesce(huayu_suite.is_teacher(me),false)
    or p_kind is null or p_kind not in ('study','exam')
    or not exists(select 1 from huayu_launch.units u where u.id=p_unit and u.owner=me)
    or not exists(select 1 from huayu_launch.history_classes c where c.id=p_class and c.owner=me)
 then
  raise exception 'Class or approved lesson not available' using errcode='42501';
 end if;
 -- Same lock as the base issuer; concurrent classroom issuance, and old
 -- unassigned issuance using the same base function, cannot race this check.
 perform pg_advisory_xact_lock(hashtextextended(me::text,93));
 if exists(select 1 from huayu_launch.lesson_snapshots ss where ss.unit=p_unit) then
  if not exists(select 1 from huayu_launch.lesson_snapshots ss
                where ss.unit=p_unit and ss.owner=me and ss.kind=p_kind)
     then raise exception '請選取相同活動類型的核准版本。' using errcode='42501';end if;
  if not exists(select 1 from huayu_launch.seat_roster r
                join huayu_launch.learners a on a.id=r.student and a.owner=me and a.enabled
                where r.class=p_class)
   then return jsonb_build_object('id',null,'token',null,'rosterRequired',true);end if;
 end if;
 select l.id into ident
 from huayu_launch.links l join huayu_launch.history_link_classes a on a.link=l.id
 where l.owner=me and l.unit=p_unit and l.kind=p_kind and a.class=p_class
   and l.closed is false and l.expires>now()
 order by l.expires desc,l.id limit 1;
 if ident is not null then
  select i.token into tok from huayu_launch.class_invite_tokens i where i.link=ident;
  if exists(select 1 from huayu_launch.lesson_snapshots ss where ss.unit=p_unit)
     and not exists(select 1 from huayu_launch.seat_activities sa where sa.link=ident and sa.class=p_class)
     and not exists(select 1 from huayu_launch.snapshot_class_binding cb where cb.link=ident and cb.class=p_class)
    then raise exception '既有入口的班級無法確認。' using errcode='42501';end if;
  return jsonb_build_object('id',ident,'token',tok,'existing',true);
 end if;

 made:=public.huayu_launch_publish(p_unit,p_kind);
 ident:=(made->>'id')::uuid;
 tok:=made->>'token';
 if ident is null or tok is null or tok !~ '^[0-9a-f]{64}$'
    or not exists(select 1 from huayu_launch.links l where l.id=ident and l.owner=me and l.unit=p_unit and l.kind=p_kind)
 then
  raise exception 'Could not confirm class invitation';
 end if;
 insert into huayu_launch.history_link_classes(link,class) values(ident,p_class);
 insert into huayu_launch.class_invite_tokens(link,token) values(ident,tok);
 insert into huayu_launch.snapshot_class_binding(link,class)
 select ident,p_class where exists(select 1 from huayu_launch.lesson_snapshots ss where ss.unit=p_unit and ss.owner=me and ss.kind=p_kind);
 return jsonb_build_object('id',ident,'token',tok,'existing',false);
end
$new$ then
  raise exception 'The deployed function public.huayu_launch_publish_class(uuid,uuid,text) changed; review first.';
 end if;
end $guard$;
CREATE OR REPLACE FUNCTION public.huayu_launch_publish_class(p_class uuid, p_unit uuid, p_kind text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare
 me uuid:=auth.uid();
 ident uuid;
 tok text;
 made jsonb;
begin
 if me is null or not coalesce(huayu_suite.is_teacher(me),false)
    or p_kind is null or p_kind not in ('study','exam')
    or not exists(select 1 from huayu_launch.units u where u.id=p_unit and u.owner=me)
    or not exists(select 1 from huayu_launch.history_classes c where c.id=p_class and c.owner=me)
 then
  raise exception 'Class or approved lesson not available' using errcode='42501';
 end if;
 -- Same lock as the base issuer; concurrent classroom issuance, and old
 -- unassigned issuance using the same base function, cannot race this check.
 perform pg_advisory_xact_lock(hashtextextended(me::text,93));
 if exists(select 1 from huayu_launch.lesson_snapshots ss where ss.unit=p_unit) then
  if not exists(select 1 from huayu_launch.lesson_snapshots ss
                where ss.unit=p_unit and ss.owner=me and ss.kind=p_kind)
     then raise exception '請選取相同活動類型的核准版本。' using errcode='42501';end if;
  if not exists(select 1 from huayu_launch.seat_roster r
                join huayu_launch.learners a on a.id=r.student and a.owner=me and a.enabled
                where r.class=p_class)
   then return jsonb_build_object('id',null,'token',null,'rosterRequired',true);end if;
 end if;
 select l.id into ident
 from huayu_launch.links l join huayu_launch.history_link_classes a on a.link=l.id
 where l.owner=me and l.unit=p_unit and l.kind=p_kind and a.class=p_class
   and l.closed is false and l.expires>now()
 order by l.expires desc,l.id limit 1;
 if ident is not null then
  select i.token into tok from huayu_launch.class_invite_tokens i where i.link=ident;
  if exists(select 1 from huayu_launch.lesson_snapshots ss where ss.unit=p_unit)
     and not exists(select 1 from huayu_launch.seat_activities sa where sa.link=ident and sa.class=p_class)
     and not exists(select 1 from huayu_launch.snapshot_class_binding cb where cb.link=ident and cb.class=p_class)
    then raise exception '既有入口的班級無法確認。' using errcode='42501';end if;
  return jsonb_build_object('id',ident,'token',tok,'existing',true);
 end if;

 made:=public.huayu_launch_publish(p_unit,p_kind);
 ident:=(made->>'id')::uuid;
 tok:=made->>'token';
 if ident is null or tok is null or tok !~ '^[0-9a-f]{64}$'
    or not exists(select 1 from huayu_launch.links l where l.id=ident and l.owner=me and l.unit=p_unit and l.kind=p_kind)
 then
  raise exception 'Could not confirm class invitation';
 end if;
 insert into huayu_launch.history_link_classes(link,class) values(ident,p_class);
 insert into huayu_launch.class_invite_tokens(link,token) values(ident,tok);
 insert into huayu_launch.snapshot_class_binding(link,class)
 select ident,p_class where exists(select 1 from huayu_launch.lesson_snapshots ss where ss.unit=p_unit and ss.owner=me and ss.kind=p_kind);
 return jsonb_build_object('id',ident,'token',tok,'existing',false);
end
$function$;
notify pgrst,'reload schema';
commit;
