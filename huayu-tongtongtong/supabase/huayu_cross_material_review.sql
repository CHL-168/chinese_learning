-- Private cross-material review papers. No student, class or unit writes.
begin;
create table if not exists huayu_launch.review_papers (
 id uuid primary key default gen_random_uuid(), owner uuid not null references auth.users(id) on delete cascade,
 request uuid not null, title text not null, created timestamptz not null default now(),
 data jsonb not null, unique(owner,request)
);
alter table huayu_launch.review_papers enable row level security;
revoke all on huayu_launch.review_papers from public,anon,authenticated;

create or replace function huayu_launch.review_source_banks(me uuid)
returns table(material uuid, bank uuid, title text, bank_title text, level text, created timestamptz, items jsonb)
language sql stable set search_path='' as $$
 select m.id,u.id,m.title,u.title,u.data->>'level',u.created,u.data->'exam'
 from huayu_launch.units u
 join lateral (
   select a.id,a.title from huayu_launch.teacher_material_library a
   where a.owner=me and a.archived_at is null and (
    u.data->>'materialLibraryId'=a.id::text
    or (coalesce(u.data->>'materialLibraryId','')='' and (
     (jsonb_typeof(a.material->'legacyPackageIds')='array' and (a.material->'legacyPackageIds') ? u.id::text)
     or (length(u.data->>'source')>=30 and a.material->>'source'=u.data->>'source'))))
   order by (u.data->>'materialLibraryId'=a.id::text) desc nulls last,
     ((a.material->'legacyPackageIds') ? u.id::text) desc nulls last,a.created_at desc,a.id limit 1
 ) m on true
 where u.owner=me and u.data->'sourceChecked'='true'::jsonb
 and coalesce(u.data->>'snapshotKind','exam')='exam'
 and coalesce(u.data->>'examPaper','lesson')='lesson'
 and not exists(select 1 from huayu_launch.teacher_archived_versions av where av.unit=u.id)
 and case when jsonb_typeof(u.data->'exam')='array' then jsonb_array_length(u.data->'exam') between 1 and 50 else false end
 and not exists(select 1 from jsonb_array_elements(case when jsonb_typeof(u.data->'exam')='array' then u.data->'exam' else '[]'::jsonb end) q
  where not coalesce(q->>'type' in ('reading','listening','speaking'),false)
     or coalesce(trim(q->>'prompt'),'')=''
     or coalesce(q->'reviewAudio'='true'::jsonb,false) or coalesce(q->'reviewKey'='true'::jsonb,false)
     or (q->>'type'<>'speaking' and
       case when jsonb_typeof(q->'options')='array' and q->>'answer'~'^[0-4]$' then
        (q->>'answer')::int>=jsonb_array_length(q->'options') or jsonb_array_length(q->'options')<2 else true end))
$$;
revoke all on function huayu_launch.review_source_banks(uuid) from public,anon,authenticated;

-- Group links form connected components: explicit group, identical reading passage,
-- or the exact same listening sound. Components are never split when swapping/saving.
create or replace function huayu_launch.review_bundles(items jsonb)
returns table(idx integer, bundle integer, item jsonb)
language sql immutable set search_path='' as $$
 with recursive nodes as (
  select ord::int n, v q, v->>'type' skill,nullif(v->>'group','') grp,
    case when v->>'type'='reading' then nullif(trim(v->>'stimulus'),'')
         when v->>'type'='listening' then coalesce(nullif(v->>'voiceId',''),nullif(v->>'audio','')) end shared
  from jsonb_array_elements(items) with ordinality e(v,ord)
 ), edges as (
   select a.n x,b.n y from nodes a join nodes b on a.skill=b.skill and a.n<>b.n
   and ((a.grp is not null and a.grp=b.grp) or (a.shared is not null and a.shared=b.shared))
 ), tree(a,b) as (select n,n from nodes union select t.a,e.y from tree t join edges e on e.x=t.b)
 select n.n, min(t.b), n.q from nodes n join tree t on t.a=n.n group by n.n,n.q order by n.n
$$;
revoke all on function huayu_launch.review_bundles(jsonb) from public,anon,authenticated;

create or replace function public.huayu_launch_review_paper(p_action text,p_id uuid default null,p_banks uuid[] default null,p_data jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); out jsonb; refs jsonb; chosen jsonb; actual int; seen int; loan int;
  bank_count int; name text; wanted uuid; receipt huayu_launch.review_papers%rowtype;
begin
 if me is null or not coalesce(huayu_suite.is_teacher(me),false) then raise exception '需要教師權限。' using errcode='42501';end if;
 if p_action='catalog' then
  select coalesce(jsonb_agg(jsonb_build_object('material',b.material,'bank',b.bank,'title',b.title,'bankTitle',b.bank_title,'level',b.level,'created',b.created,'count',jsonb_array_length(b.items)) order by b.title,b.created desc,b.bank),'[]'::jsonb) into out from huayu_launch.review_source_banks(me) b;
  return out;
 elsif p_action='list' then
  select coalesce(jsonb_agg(jsonb_build_object('id',r.id,'title',r.title,'created',r.created) order by r.created desc),'[]'::jsonb) into out
  from (select * from huayu_launch.review_papers where owner=me order by created desc limit 100) r;
  return out;
 elsif p_action='load' then
  select * into receipt from huayu_launch.review_papers where id=p_id and owner=me;
  if not found then raise exception '找不到總複習評量。' using errcode='P0002';end if;
  return jsonb_build_object('id',receipt.id,'title',receipt.title,'created',receipt.created,'data',receipt.data);
 end if;
 if p_action is null or p_action not in ('pick','save') then raise exception '總複習操作不符。' using errcode='22023';end if;
 if coalesce(cardinality(p_banks),0) not between 2 and 30 then raise exception '請選 2 至 30 份不同教材。' using errcode='22023';end if;
 select count(*),count(distinct b.material) into actual,bank_count from huayu_launch.review_source_banks(me) b where b.bank=any(p_banks);
 if actual<>cardinality(p_banks) or bank_count<>actual then raise exception '教材或題庫版本不可用，或重複選了同一教材。' using errcode='22023';end if;
 if p_action='pick' then
  select jsonb_agg(jsonb_build_object('bank',b.bank,'material',b.material,'title',b.title,'level',b.level,'rows',
   (select jsonb_agg(jsonb_build_object('index',i.idx,'block',i.bundle,'item',i.item) order by i.idx) from huayu_launch.review_bundles(b.items) i)) order by array_position(p_banks,b.bank)) into out
  from huayu_launch.review_source_banks(me) b where b.bank=any(p_banks);
  return out;
 end if;
 name:=btrim(p_data->>'title'); refs:=p_data->'refs'; wanted:=p_id;
 if wanted is null or coalesce(length(name),0) not between 1 and 120 or jsonb_typeof(refs) is distinct from 'array' then raise exception '請輸入評量名稱與題目。' using errcode='22023';end if;
 if jsonb_array_length(refs)<>50 or exists(select 1 from jsonb_array_elements(refs) x where
    jsonb_typeof(x) is distinct from 'object' or not coalesce(x->>'bank'~'^[0-9a-f-]{36}$',false) or not coalesce(x->>'index'~'^[1-9][0-9]?$',false)) then
    raise exception '總複習評量須含 50 道既有題。' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended(me::text,154));
 select * into receipt from huayu_launch.review_papers where owner=me and request=wanted;
 if found then
  if receipt.title is distinct from name or receipt.data->'refs' is distinct from refs then raise exception '儲存請求已使用，請另存新的評量。' using errcode='22023';end if;
  return jsonb_build_object('id',receipt.id,'title',receipt.title,'data',receipt.data);
 end if;
 with banks as (select b.bank,b.material,b.title,b.level,n.idx,n.bundle,n.item
 from huayu_launch.review_source_banks(me) b cross join lateral huayu_launch.review_bundles(b.items) n where b.bank=any(p_banks)),
 sel as (select bank,idx,bundle,material,title,level,item,o from jsonb_array_elements(refs) with ordinality e(x,o)
 join banks b on b.bank::text=x->>'bank' and b.idx::text=x->>'index'),
 broken as (select s.bank,s.bundle from sel s group by s.bank,s.bundle having count(*)<>(select count(*) from banks q where q.bank=s.bank and q.bundle=s.bundle) or max(o)-min(o)+1<>count(*))
 select (select count(*) from sel),(select count(*) from (select distinct bank,idx from sel) d),(select count(*) from broken),
  (select jsonb_agg(jsonb_build_object('bank',bank,'material',material,'title',title,'level',level,'index',idx,'block',bundle,'item',item) order by o) from sel)
 into actual,seen,loan,chosen;
 if actual<>50 or seen<>50 or loan<>0 then raise exception '有重複題、資料已變更，或題組不完整。原題庫不受影響。' using errcode='22023'; end if;
 out:=jsonb_build_object('refs',refs,'rows',chosen);
 if octet_length(out::text)>20000000 then raise exception '評量超過 20 MB；請優先選用獨立儲存的圖音。' using errcode='22023';end if;
 insert into huayu_launch.review_papers(owner,request,title,data) values(me,wanted,name,out) returning * into receipt;
 return jsonb_build_object('id',receipt.id,'title',receipt.title,'created',receipt.created,'data',receipt.data);
end $$;
revoke all on function public.huayu_launch_review_paper(text,uuid,uuid[],jsonb) from public,anon,authenticated;
grant execute on function public.huayu_launch_review_paper(text,uuid,uuid[],jsonb) to authenticated;
do $smoke$
declare got integer[];
begin
 select array_agg(bundle order by idx) into got from huayu_launch.review_bundles(
 '[{"type":"reading","group":"one","stimulus":"甲"},{"type":"reading","group":"one","stimulus":"乙"},{"type":"reading","stimulus":"乙"},{"type":"listening","voiceId":"shared"},{"type":"listening","voiceId":"shared"},{"type":"speaking","prompt":"不共用"}]'::jsonb);
 if got is distinct from array[1,1,1,4,4,6] then raise exception 'Cross-material review bundle smoke failed: %',got;end if;
 if has_function_privilege('anon','public.huayu_launch_review_paper(text,uuid,uuid[],jsonb)','EXECUTE') then
   raise exception 'Anonymous must not access cross-material review papers';
 end if;
end $smoke$;
notify pgrst,'reload schema';
commit;
