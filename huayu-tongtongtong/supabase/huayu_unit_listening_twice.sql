-- Unit 20-item assessments: two reservations for all listening subtypes.
-- Patch the installed definitions in place; leave review/official-like pacing,
-- timing checks, media grants, historical records and other exam types intact.
begin;
do $patch$
declare src text; anchor text; replacement text;
begin
 src:=pg_get_functiondef('public.huayu_launch_exam_play(text,text,uuid,int)'::regprocedure);
 if position('unit listening twice' in src)=0 then
  anchor:=$a$lim:=case when q->>'type'<>'listening' then 0 when q->>'tocflType' in ('a-list-picture','a-list-qa','a-list-dialogue-picture') then 2 else 1 end;$a$;
  replacement:=$b$-- unit listening twice
 lim:=case when q->>'type'<>'listening' then 0 when exists(select 1 from huayu_launch.units u where u.id=l.unit and u.owner=l.owner and u.data->>'examPaper'='half') or q->>'tocflType' in ('a-list-picture','a-list-qa','a-list-dialogue-picture') then 2 else 1 end;$b$;
  if length(src)-length(replace(src,anchor,''))<>length(anchor) then raise exception 'Playback limit anchor missing or ambiguous';end if;
  execute replace(src,anchor,replacement);
 end if;
 src:=pg_get_functiondef('public.huayu_launch_exam_forward(text,text,uuid,integer,integer,text)'::regprocedure);
 if position('unit listening twice' in src)=0 then
  anchor:=$a$(case when q->>'tocflType' in ('a-list-picture','a-list-qa','a-list-dialogue-picture') then 2 else 1 end) then raise exception 'Listening not yet played'$a$;
  replacement:=$b$(case when exists(select 1 from huayu_launch.units u where u.id=l.unit and u.owner=l.owner and u.data->>'examPaper'='half') or q->>'tocflType' in ('a-list-picture','a-list-qa','a-list-dialogue-picture') then 2 else 1 end) /* unit listening twice */ then raise exception 'Listening not yet played'$b$;
  if length(src)-length(replace(src,anchor,''))<>length(anchor) then raise exception 'Listening commit anchor missing or ambiguous';end if;
  execute replace(src,anchor,replacement);
 end if;
end
$patch$;
commit;
