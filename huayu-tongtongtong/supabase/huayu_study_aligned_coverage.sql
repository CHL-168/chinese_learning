-- Widen only study activity counts. Existing permissions and canonical 1.9MB
-- payload guard remain unchanged. Run in a transaction; any stale anchor aborts.
begin;
create or replace function huayu_launch.snapshot_learning_plan(p jsonb,lines jsonb,terms jsonb,patterns jsonb)
returns jsonb language plpgsql immutable set search_path='' as $$
declare g jsonb; v jsonb; out_plan jsonb:='[]'; words jsonb; ids jsonb; examples jsonb; practice jsonb; pages jsonb; k text; n int; seen text[]:='{}';
begin
 if jsonb_typeof(p) is distinct from 'array' or jsonb_array_length(p) not between 1 and 120 then raise exception 'Invalid learning plan'; end if;
 for g in select value from jsonb_array_elements(p) loop
   k:=g->>'id';
   if coalesce(k,'') !~ '^(vocabulary|structure|dialogue|text|task)-[0-9]{1,3}-[a-z0-9]+$'
      or k=any(seen) or coalesce(g->>'kind','') not in ('vocabulary','structure','dialogue','text','task')
      or length(coalesce(g->>'title','')) not between 1 and 160
      or length(coalesce(g->>'pattern',''))>1200
      or length(coalesce(g->>'practicePrompt','')) not between 1 and 800
      or coalesce(g->>'minutes','') !~ '^[0-9]{1,2}$' then raise exception 'Invalid learning group';end if;
   n:=(g->>'minutes')::int;if n not between 2 and 15 then raise exception 'Invalid learning duration';end if;
   seen:=array_append(seen,k);
   words:=g->'words';ids:=g->'lineIndices';examples:=g->'examples';practice:=g->'sourcePractice';pages:=g->'slidePages';
   if jsonb_typeof(words) is distinct from 'array' or jsonb_array_length(words)>120
     or jsonb_typeof(ids) is distinct from 'array' or jsonb_array_length(ids)>120
     or jsonb_typeof(examples) is distinct from 'array' or jsonb_array_length(examples)>12
     or jsonb_typeof(practice) is distinct from 'array' or jsonb_array_length(practice)>12
     or jsonb_typeof(pages) is distinct from 'array' or jsonb_array_length(pages)>1200 then raise exception 'Invalid learning references';end if;
   for v in select value from jsonb_array_elements(words) loop
     if jsonb_typeof(v)<>'string' or not exists(select 1 from jsonb_array_elements(terms) t where t->>'w'=v#>>'{}') then raise exception 'Unknown learning word';end if;
   end loop;
   for v in select value from jsonb_array_elements(ids) loop
     if jsonb_typeof(v)<>'number' or (v#>>'{}') !~ '^[0-9]{1,3}$' or (v#>>'{}')::int>=jsonb_array_length(lines) then raise exception 'Unknown source line';end if;
   end loop;
   if g->>'kind'='structure' and not exists(select 1 from jsonb_array_elements(patterns) t where t#>>'{}'=g->>'pattern') then raise exception 'Unknown learning construction';end if;
   for v in select value from jsonb_array_elements(examples||practice) loop
     if jsonb_typeof(v)<>'string' or length(v#>>'{}') not between 1 and 6000 then raise exception 'Invalid source practice';end if;
   end loop;
   for v in select value from jsonb_array_elements(pages) loop
     if jsonb_typeof(v)<>'number' or (v#>>'{}') !~ '^[0-9]{1,4}$' or (v#>>'{}')::int not between 1 and 1200 then raise exception 'Invalid slide reference';end if;
   end loop;
   out_plan:=out_plan||jsonb_build_array(jsonb_build_object('id',k,'kind',g->>'kind','title',g->>'title','words',words,'pattern',coalesce(g->>'pattern',''),'lineIndices',ids,'examples',examples,'sourcePractice',practice,'slidePages',pages,'minutes',n,'practicePrompt',g->>'practicePrompt'));
 end loop;return out_plan;
end$$;
revoke all on function huayu_launch.snapshot_learning_plan(jsonb,jsonb,jsonb,jsonb) from public,anon,authenticated;
do $$
declare r record; f text; sig regprocedure;
begin
 for r in select * from (values
 ('public.huayu_launch_save(jsonb)','jsonb_array_length(p_data->''study'') not between 1 and 15','jsonb_array_length(p_data->''study'') not between 1 and 120'),
 ('public.huayu_launch_snapshot(uuid,text,jsonb)','p_kind=''study'' and n not between 1 and 50','p_kind=''study'' and n not between 1 and 120'),
 ('public.huayu_launch_study_draft(text,uuid,jsonb)','jsonb_array_length(p_items) not between 1 and 50','jsonb_array_length(p_items) not between 1 and 120'),
 ('public.huayu_launch_study_media(text,integer)','p_index > 49','p_index > 119'),
 ('public.huayu_launch_study_resume(text,text,uuid,integer,integer,jsonb)','if n not between 1 and 50 then raise exception ''Study items not available''','if n not between 1 and 120 then raise exception ''Study items not available'''),
 ('public.huayu_launch_activity_media_asset(text,uuid,text,uuid[],text,uuid,integer,integer)','p_index not between 0 and 49) or (p_line is not null','p_index not between 0 and (case when p_action=''read_study'' then 119 else 49 end)) or (p_line is not null'),
 ('public.huayu_launch_study_audio_batch(text,text,uuid,integer,integer,text)','not p_total between 1 and 250','not p_total between 1 and 360'),
 ('huayu_launch.snapshot_reader_data(jsonb)','return jsonb_build_object(''lines'',res,''vocab'',terms,''grammar'',patterns);','return jsonb_build_object(''lines'',res,''vocab'',terms,''grammar'',patterns)||case when r ? ''learningPlan'' then jsonb_build_object(''learningPlan'',huayu_launch.snapshot_learning_plan(r->''learningPlan'',res,terms,patterns)) else ''{}''::jsonb end;')
 ) as x(signature,old,new) loop
  sig:=to_regprocedure(r.signature);if sig is null then raise exception 'Missing expected function: %',r.signature;end if;
  f:=pg_get_functiondef(sig);
  if strpos(f,r.new)>0 then continue;end if;
  if strpos(f,r.old)=0 then raise exception 'Unexpected definition: %',r.signature;end if;
  if length(f)-length(replace(f,r.old,''))<>length(r.old) then raise exception 'Ambiguous definition: %',r.signature;end if;
  execute replace(f,r.old,r.new);
 end loop;
end$$;
alter table huayu_launch.study_resume_drafts drop constraint study_resume_drafts_cursor_check;
alter table huayu_launch.study_resume_drafts add constraint study_resume_drafts_cursor_check check(cursor between 0 and 119);
alter table huayu_launch.study_audio_batches drop constraint study_audio_batches_n_total_check;
alter table huayu_launch.study_audio_batches add constraint study_audio_batches_n_total_check check(n_total between 1 and 360);
commit;
