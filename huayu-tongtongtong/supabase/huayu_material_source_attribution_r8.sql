-- Optional teacher-provided attribution, using the existing private JSON
-- documents. No source is inferred from titles, OCR, another material or the
-- public demonstration. Apply after independent snapshot + R6 media/schema
-- migrations. Does not update existing rows, alter RLS, quotas or release state.
begin;
create or replace function huayu_launch.material_source_attribution(meta jsonb)
returns jsonb language plpgsql immutable set search_path=pg_catalog as $fn$
declare out jsonb:='{}'; k text; size_limit integer; v text; host_name text;
begin
 if jsonb_typeof(meta) is distinct from 'object' then return null;end if;
 for k,size_limit in select * from (values('author',150),('date',80),('title',220),('reviewer',150),('publisher',180),('citation',400)) f(key,n) loop
  if jsonb_typeof(meta->k)='string' then
   v:=left(btrim(regexp_replace(meta->>k,'[[:cntrl:]]',' ','g')),size_limit);
   if v<>'' then out:=out||jsonb_build_object(k,v);end if;
  end if;
 end loop;
 if jsonb_typeof(meta->'url')='string' then
  v:=btrim(meta->>'url');
  host_name:=substring(lower(v) from '^https://([^/:?#]+)');
  -- Strict public-DNS HTTPS link; never invite a browser to open credentials,
  -- local/private hostnames, controls or token-bearing links. No remote fetch.
  if length(v) between 1 and 1200
     and v !~ '[^ -~]' and v !~ '[[:space:]]' and position(chr(92) in v)=0
     and v ~* '^https://([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}(:443)?([/?#].*)?$'
     and host_name !~ '\.(localhost|local|internal|lan|test|invalid|example)$'
     and v !~* '[?&#](access_token|refresh_token|id_token|token|signature|sig|secret|password|passwd|jwt|auth|authorization|x-amz-signature|x-amz-credential)='
     and v !~ '[?&#][^=&#+]*%[^=&#+]*='
  then out:=out||jsonb_build_object('url',v);end if;
 end if;
 return nullif(out,'{}'::jsonb);
end
$fn$;
create or replace function huayu_launch.with_material_source_attribution(doc jsonb)
returns jsonb language sql immutable set search_path=pg_catalog as $fn$
 select case when jsonb_typeof(doc)='object' and doc?'sourceAttribution' then
  (doc-'sourceAttribution')||case when huayu_launch.material_source_attribution(doc->'sourceAttribution') is null
    then '{}'::jsonb else jsonb_build_object('sourceAttribution',huayu_launch.material_source_attribution(doc->'sourceAttribution')) end
 else doc end
$fn$;
revoke all on function huayu_launch.material_source_attribution(jsonb),huayu_launch.with_material_source_attribution(jsonb) from public,anon,authenticated;

-- An insertion guard protects the full-package save, and any other new unit
-- written via a different approved path; old approved rows stay untouched.
create or replace function huayu_launch.guard_material_source_attribution()
returns trigger language plpgsql security definer set search_path=pg_catalog as $fn$
begin
 if new.data?'sourceAttribution' then new.data:=huayu_launch.with_material_source_attribution(new.data);end if;
 return new;
end
$fn$;
revoke all on function huayu_launch.guard_material_source_attribution() from public,anon,authenticated;
drop trigger if exists material_source_attribution_guard on huayu_launch.units;
create trigger material_source_attribution_guard before insert on huayu_launch.units for each row
 execute function huayu_launch.guard_material_source_attribution();

-- Patch only the precise transport anchors. Existing authorization and
-- version/snapshot semantics remain unchanged. Fail atomically if an anchor
-- differs rather than installing an old copy of these production functions.
do $migration$
declare r record; src text; n integer;
begin
 for r in select * from (values
  ('public.huayu_launch_material_library(text,uuid,jsonb)', $a$name text:=btrim(p_data->>'title');$a$,
   $b$name text:=btrim(p_data->>'title'); source_provided boolean:=coalesce(p_data?'sourceAttribution',false);$b$),
  ('public.huayu_launch_material_library(text,uuid,jsonb)', $a$'title',title,'created',created_at) order by created_at desc)$a$,
   $b$'title',title,'created',created_at,'sourceAttribution',huayu_launch.material_source_attribution(material->'sourceAttribution')) order by created_at desc)$b$),
  ('public.huayu_launch_material_library(text,uuid,jsonb)', $a$select id,title,created_at from huayu_launch.teacher_material_library$a$,
   $b$select id,title,created_at,material from huayu_launch.teacher_material_library$b$),
  ('public.huayu_launch_material_library(text,uuid,jsonb)', $a$select material into result from huayu_launch.teacher_material_library$a$,
   $b$select huayu_launch.with_material_source_attribution(material) into result from huayu_launch.teacher_material_library$b$),
  ('public.huayu_launch_material_library(text,uuid,jsonb)', $a$p_data:=p_data-'legacyPackageIds';$a$,
   $b$p_data:=huayu_launch.with_material_source_attribution(p_data-'legacyPackageIds');$b$),
  ('public.huayu_launch_material_library(text,uuid,jsonb)', $a$material=p_data || case when material ? 'legacyPackageIds' then jsonb_build_object('legacyPackageIds',material->'legacyPackageIds') else '{}'::jsonb end where$a$,
   $b$material=p_data || case when material ? 'legacyPackageIds' then jsonb_build_object('legacyPackageIds',material->'legacyPackageIds') else '{}'::jsonb end
     || case when not source_provided and material->>'source'=p_data->>'source' and huayu_launch.material_source_attribution(material->'sourceAttribution') is not null then jsonb_build_object('sourceAttribution',huayu_launch.material_source_attribution(material->'sourceAttribution')) else '{}'::jsonb end where$b$),
  ('public.huayu_launch_prep_drafts(text,uuid,integer,jsonb)', $a$'updated',updated_at) order by updated_at desc)$a$,
   $b$'updated',updated_at,'sourceAttribution',huayu_launch.material_source_attribution(snapshot#>'{unit,sourceAttribution}')) order by updated_at desc)$b$),
  ('public.huayu_launch_prep_drafts(text,uuid,integer,jsonb)', $a$select id,title,step,revision,updated_at from huayu_launch.teacher_prep_drafts$a$,
   $b$select id,title,step,revision,updated_at,snapshot from huayu_launch.teacher_prep_drafts$b$),
  ('public.huayu_launch_prep_drafts(text,uuid,integer,jsonb)', $a$page:=(p_data->>'step')::smallint;$a$,
   $b$p_data:=jsonb_set(p_data,'{unit}',huayu_launch.with_material_source_attribution(p_data->'unit'));
  page:=(p_data->>'step')::smallint;$b$),
  ('public.huayu_launch_prep_drafts(text,uuid,integer,jsonb)', $a$'revision',saved.revision,'snapshot',saved.snapshot);$a$,
   $b$'revision',saved.revision,'snapshot',jsonb_set(saved.snapshot,'{unit}',huayu_launch.with_material_source_attribution(saved.snapshot->'unit')));$b$),
  ('public.huayu_launch_snapshot(uuid,text,jsonb)', $a$'source','sourceMeta','evidence'$a$,
   $b$'source','sourceMeta','sourceAttribution','evidence'$b$),
  ('public.huayu_launch_snapshot(uuid,text,jsonb)', $a$heading:=btrim(doc->>'title');$a$,
   $b$doc:=huayu_launch.with_material_source_attribution(doc);
 heading:=btrim(doc->>'title');$b$),
  ('public.huayu_launch_open(text)', $a$from huayu_launch.entry(p_token,auth.uid()) l join huayu_launch.units u on u.id=l.unit$a$,
   $b$|| case when l.kind='study' and huayu_launch.material_source_attribution(u.data->'sourceAttribution') is not null
   then jsonb_build_object('sourceAttribution',huayu_launch.material_source_attribution(u.data->'sourceAttribution')) else '{}'::jsonb end
 from huayu_launch.entry(p_token,auth.uid()) l join huayu_launch.units u on u.id=l.unit$b$),
  ('public.huayu_launch_material_readiness()', $a$'groupKey',coalesce(linked_material::text,standalone_key),'level',data->>'level'$a$,
   $b$'groupKey',coalesce(linked_material::text,standalone_key),'sourceAttribution',huayu_launch.material_source_attribution(data->'sourceAttribution'),'level',data->>'level'$b$)
 ) v(signature,old,new) loop
  if to_regprocedure(r.signature) is null then raise exception 'Source attribution transport unavailable: %',r.signature;end if;
  src:=pg_get_functiondef(to_regprocedure(r.signature));
  if strpos(src,r.new)>0 then continue;end if;
  n:=length(src)-length(replace(src,r.old,''));
  if n<>length(r.old) then raise exception 'Unexpected or ambiguous source attribution transport anchor: %',r.signature;end if;
  execute replace(src,r.old,r.new);
 end loop;
end
$migration$;
notify pgrst,'reload schema';
commit;
