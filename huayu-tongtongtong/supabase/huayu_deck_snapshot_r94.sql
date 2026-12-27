-- Independently approve currently completed classroom slides. Keep existing
-- approved full lessons and study/exam snapshots untouched. Learners use the
-- existing deck_share_manage / classroom_question authorization and allowlist.
begin;
set local lock_timeout='3s';
create table if not exists huayu_launch.deck_approvals (
 unit uuid primary key references huayu_launch.units(id) on delete cascade,
 owner uuid not null,
 request uuid not null,
 fingerprint bytea not null,
 created timestamptz not null default now(),
 unique(owner,request)
);
alter table huayu_launch.deck_approvals enable row level security;
revoke all on huayu_launch.deck_approvals from public,anon,authenticated;

create or replace function huayu_launch.deck_approval_immutable()
returns trigger language plpgsql security definer set search_path='' as $fn$
begin
 if exists(select 1 from huayu_launch.deck_approvals a where a.unit=old.id) then
  raise exception '已核准簡報不可改寫，請另存新版本。' using errcode='42501';
 end if;
 return new;
end
$fn$;
create or replace function huayu_launch.deck_approval_link_check()
returns trigger language plpgsql security definer set search_path='' as $fn$
begin
 if exists(select 1 from huayu_launch.deck_approvals a where a.unit=new.unit) then
  raise exception '簡報核准版不能當作自學或評量發放。' using errcode='42501';
 end if;
 return new;
end
$fn$;
revoke all on function huayu_launch.deck_approval_immutable(),huayu_launch.deck_approval_link_check() from public,anon,authenticated;
create or replace trigger huayu_deck_approval_immutable before update of owner,id,title,data on huayu_launch.units
 for each row execute function huayu_launch.deck_approval_immutable();
create or replace trigger huayu_deck_approval_link_guard before insert or update of owner,unit,kind on huayu_launch.links
 for each row execute function huayu_launch.deck_approval_link_check();

create or replace function public.huayu_launch_deck_snapshot_list()
returns jsonb language plpgsql stable security definer set search_path='' as $fn$
declare me uuid:=auth.uid();
begin
 if me is null or not coalesce(huayu_suite.is_teacher(me),false) then raise exception '教師身分未確認。' using errcode='42501';end if;
 return coalesce((select jsonb_agg(jsonb_build_object('id',a.unit,'kind','slides','request',a.request) order by a.created desc)
 from huayu_launch.deck_approvals a join huayu_launch.units u on u.id=a.unit and u.owner=me where a.owner=me),'[]'::jsonb);
end
$fn$;

create or replace function public.huayu_launch_deck_snapshot(p_request uuid,p_data jsonb)
returns jsonb language plpgsql security definer set search_path='' as $fn$
declare me uuid:=auth.uid(); doc jsonb; tag bytea; earlier huayu_launch.deck_approvals; freshly uuid; heading text; goal_text text; item jsonb; q jsonb; i int:=0;
begin
 if me is null or not coalesce(huayu_suite.is_teacher(me),false) then raise exception '教師身分未確認。' using errcode='42501';end if;
 if p_request is null or jsonb_typeof(p_data) is distinct from 'object' then raise exception '需要核准資料與請求識別碼。';end if;
 select jsonb_object_agg(key,value) into doc from jsonb_each(p_data)
 where key in ('title','level','tbcl','tbclTheme','tbclThemes','tbclExtras','tbclConfirmed','goals','goal','sourceChecked','source','sourceMeta','sourceAttribution','sourceRawReview','materialReviewAudit','materialLibraryId','evidence','minutes','method','translationLanguage','textLines','slides');
 doc:=coalesce(doc,'{}')||'{"study":[],"exam":[],"snapshotKind":"slides"}'::jsonb;
 if pg_column_size(doc)>1900000 or octet_length(doc::text)>1850000 then raise exception '簡報超過 1.85 MB，請先將大圖移至圖片庫。';end if;
 if to_regprocedure('huayu_launch.with_material_source_attribution(jsonb)') is not null then doc:=huayu_launch.with_material_source_attribution(doc);end if;
 -- A material association is retained only when the same owner and exact
 -- original source match; otherwise keep the independent version unassociated.
 if nullif(doc->>'materialLibraryId','') is not null and not exists(
 select 1 from huayu_launch.teacher_material_library m where m.owner=me and m.id::text=doc->>'materialLibraryId' and m.material->>'source'=doc->>'source') then doc:=doc-'materialLibraryId';end if;
 heading:=btrim(doc->>'title');
 if jsonb_typeof(doc->'title') is distinct from 'string' or length(heading) not between 1 and 120
 or coalesce(doc->>'level','') not in ('A1','A2','B1','B2') or doc->'sourceChecked' is distinct from 'true'::jsonb
 or jsonb_typeof(doc->'source') is distinct from 'string' or length(btrim(doc->>'source')) not between 50 and 40000
 or jsonb_typeof(doc->'goals') is distinct from 'array' or jsonb_array_length(doc->'goals') not between 1 and 12
 or exists(select 1 from jsonb_array_elements(doc->'goals') g where jsonb_typeof(g)<>'string' or length(btrim(g#>>'{}')) not between 1 and 300)
 then raise exception '請核對教材、單元名稱、級別與教學目標。';end if;
 select string_agg(num::text||'. '||btrim(value#>>'{}'),chr(10) order by num) into goal_text from jsonb_array_elements(doc->'goals') with ordinality as g(value,num);
 if length(goal_text)>500 then raise exception '教學目標合計需在 500 字內。';end if;
 doc:=doc||jsonb_build_object('title',heading,'goal',goal_text);
 if jsonb_typeof(doc->'slides') is distinct from 'array' or jsonb_array_length(doc->'slides') not between 1 and 150 then raise exception '目前簡報需有 1–150 張。';end if;
 for item in select value from jsonb_array_elements(doc->'slides') loop
  i:=i+1;
  if jsonb_typeof(item) is distinct from 'object' or length(btrim(coalesce(nullif(item->>'studentTitle',''),item->>'title',''))) not between 1 and 160
  or jsonb_typeof(coalesce(item->'lines','[]')) is distinct from 'array' or jsonb_array_length(coalesce(item->'lines','[]'))>75
  or jsonb_typeof(coalesce(item->'vocab','[]')) is distinct from 'array' or jsonb_array_length(coalesce(item->'vocab','[]'))>75
  or jsonb_typeof(coalesce(item->'questions','[]')) is distinct from 'array' or jsonb_array_length(coalesce(item->'questions','[]'))>30
  then raise exception '第 % 張標題或內容格式不符。',i;end if;
  for q in select value from jsonb_array_elements(coalesce(item->'questions','[]')) loop
   if q?'liveChoices' then
    if length(btrim(coalesce(q->>'prompt',''))) not between 1 and 800 or jsonb_typeof(q->'liveChoices') is distinct from 'array'
     or jsonb_array_length(q->'liveChoices')<>4
     or exists(select 1 from jsonb_array_elements(q->'liveChoices') o where jsonb_typeof(o)<>'string' or length(btrim(o#>>'{}')) not between 1 and 100)
     or (select count(distinct lower(regexp_replace(btrim(o),'[[:space:]]+',' ','g'))) from jsonb_array_elements_text(q->'liveChoices') o)<>4
    then raise exception '第 % 張即時單選題需四個不同選項。',i;end if;
   end if;
  end loop;
 end loop;
 tag:=sha256(convert_to(doc::text,'UTF8'));
 -- Same daily approval budget and lock as other immutable activity versions.
 perform pg_advisory_xact_lock(hashtextextended(me::text,92));
 select * into earlier from huayu_launch.deck_approvals a where a.owner=me and a.request=p_request;
 if found then
  if earlier.fingerprint<>tag then raise exception '簡報內容已改變，請重新確認。' using errcode='PT409';end if;
  return jsonb_build_object('id',earlier.unit,'kind','slides','existing',true);
 end if;
 if (select count(*) from huayu_launch.units where owner=me and created>now()-interval '1 day')>=20 then raise exception '每日最多核准 20 份單元，請稍後再試。';end if;
 insert into huayu_launch.units(owner,title,data) values(me,heading,doc) returning id into freshly;
 insert into huayu_launch.deck_approvals(unit,owner,request,fingerprint) values(freshly,me,p_request,tag);
 return jsonb_build_object('id',freshly,'kind','slides','existing',false);
end
$fn$;
revoke all on function public.huayu_launch_deck_snapshot(uuid,jsonb),public.huayu_launch_deck_snapshot_list() from public,anon,authenticated;
grant execute on function public.huayu_launch_deck_snapshot(uuid,jsonb),public.huayu_launch_deck_snapshot_list() to authenticated;
-- Preserve all deployed readiness enhancements (source attribution, assessment
-- counts, etc.); change exactly two recognized slide-only scope anchors.
do $readiness$
declare src text; out text; old1 text:=$a$scope in ('unit','draft') then slides$a$; new1 text:=$b$scope in ('unit','slides','draft') then slides$b$;
 old2 text:=$a$scope in ('unit','study','exam','draft') and$a$;new2 text:=$b$scope in ('unit','slides','study','exam','draft') and$b$;
begin
 if to_regprocedure('public.huayu_launch_material_readiness()') is not null then
  src:=pg_get_functiondef('public.huayu_launch_material_readiness()'::regprocedure);
  if strpos(src,new1)>0 and strpos(src,new2)>0 then return;end if;
  if length(src)-length(replace(src,old1,''))<>length(old1) or length(src)-length(replace(src,old2,''))<>length(old2) then raise exception 'Unexpected material readiness scope anchor; stop before changing existing function';end if;
  out:=replace(replace(src,old1,new1),old2,new2);execute out;
 end if;
end
$readiness$;
-- Owner-only class ID is needed to retrieve the same class portal after
-- a reload. No token or roster data is added beyond the existing teacher API.
do $shares$
declare src text; old text:=$a$select z.id,c.label class_label,z.created,z.closed$a$;fresh text:=$b$select z.id,c.id class_id,c.label class_label,z.created,z.closed$b$;
begin
 if to_regprocedure('public.huayu_launch_deck_share_manage(text,uuid,uuid)') is not null then
  src:=pg_get_functiondef('public.huayu_launch_deck_share_manage(text,uuid,uuid)'::regprocedure);
  if strpos(src,fresh)>0 then return;end if;
  if length(src)-length(replace(src,old,''))<>length(old) then raise exception 'Unexpected deck share list anchor; stop before changing existing function';end if;
  execute replace(src,old,fresh);
 end if;
end
$shares$;
commit;
notify pgrst,'reload schema';
