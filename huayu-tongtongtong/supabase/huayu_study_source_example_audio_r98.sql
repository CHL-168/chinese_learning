-- R98: allow an exact source-example recording to reuse the existing R6
-- model-line media slot, without presenting it as the contextual P1 model.
-- No new table, grants, RLS, or asset-read scope. Older data is unchanged.
begin;
do $migration$
declare src text; anchor text; replacement text;
begin
 src:=pg_get_functiondef('huayu_launch.study_unit_public(jsonb,boolean)'::regprocedure);
 anchor:=$old$  models:=models||jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('sp',l->>'sp','zh',l->>'zh','py',left(l->>'py',1200),'tr',left(l->>'tr',1600)))||huayu_launch.study_unit_audio_slot(l,l->>'zh',include_ids));$old$;
 replacement:=$new$  if l?'sourceExample' and (l->'sourceExample' is distinct from 'true'::jsonb or u->>'kind' not in ('vocabulary','structure') or coalesce(l->>'sp','')<>'') then raise exception 'R98 source example must be a written vocabulary/construction source line';end if;
  models:=models||jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('sp',l->>'sp','zh',l->>'zh','py',left(l->>'py',1200),'tr',left(l->>'tr',1600),'sourceExample',case when l->'sourceExample'='true'::jsonb then true end))||huayu_launch.study_unit_audio_slot(l,l->>'zh',include_ids));$new$;
 if strpos(src,replacement)=0 then
  if strpos(src,anchor)=0 or length(src)-length(replace(src,anchor,''))<>length(anchor) then raise exception 'Unexpected R6 model-line definition; no R98 changes applied';end if;
  execute replace(src,anchor,replacement);
 end if;
 src:=pg_get_functiondef('huayu_launch.assert_study_unit_release(jsonb)'::regprocedure);
 anchor:=$old$  if u->>'kind' is distinct from g->>'kind' then raise exception 'R6 study kind mismatch';end if;$old$;
 replacement:=anchor||$new$
  if exists(select 1 from jsonb_array_elements(u#>'{learning,modelLines}') l
    where l->'sourceExample'='true'::jsonb and (not (coalesce(g->'examples','[]'::jsonb) ? (l->>'zh'))
     or strpos(regexp_replace(coalesce(doc->>'source',''),'[[:space:]]','','g'),regexp_replace(l->>'zh','[[:space:]]','','g'))=0)) then
    raise exception 'R98 source example audio must match a reviewed example and the original source';end if;$new$;
 if strpos(src,replacement)=0 then
  if strpos(src,anchor)=0 or length(src)-length(replace(src,anchor,''))<>length(anchor) then raise exception 'Unexpected R6 source validation; no R98 changes applied';end if;
  execute replace(src,anchor,replacement);
 end if;
end
$migration$;
commit;
