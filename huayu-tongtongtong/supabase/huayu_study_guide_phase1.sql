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
   or pg_catalog.strpos(existing_body, '''reference_playlist''') > 0
 ) then
  raise exception 'Study media phase 1 would overwrite a newer contract; do not rerun this older migration.'
   using errcode='55000';
 end if;
end
$study_media_order$;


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
