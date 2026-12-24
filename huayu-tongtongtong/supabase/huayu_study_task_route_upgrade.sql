begin;
do $route_patch$
declare f text:=pg_get_functiondef('public.huayu_launch_study_learning(text,text,jsonb,integer,uuid)'::regprocedure);
begin
 if md5(f)<>'d8922d3e03fc194ab801256aef59ebf0' then raise exception 'Unexpected study progress function; no change';end if;
 if length(f)-length(replace(f,$route_old$'"vocabulary"','"structure"','"dialogue"','"text"'$route_old$,''))<>length($route_old$'"vocabulary"','"structure"','"dialogue"','"text"'$route_old$) then raise exception 'Ambiguous task validator anchor';end if;
 f:=replace(f,$route_old$'"vocabulary"','"structure"','"dialogue"','"text"'$route_old$,$route_new$'"vocabulary"','"structure"','"dialogue"','"text"','"task"'$route_new$);
 if length(f)-length(replace(f,$route_old$^(vocabulary|structure|dialogue|text)/$route_old$,''))<>length($route_old$^(vocabulary|structure|dialogue|text)/$route_old$) then raise exception 'Ambiguous task validator anchor';end if;
 f:=replace(f,$route_old$^(vocabulary|structure|dialogue|text)/$route_old$,$route_new$^(vocabulary|structure|dialogue|text|task)/$route_new$);
 if length(f)-length(replace(f,$route_old$('vocabulary','structure','dialogue','text')$route_old$,''))<>length($route_old$('vocabulary','structure','dialogue','text')$route_old$) then raise exception 'Ambiguous task validator anchor';end if;
 f:=replace(f,$route_old$('vocabulary','structure','dialogue','text')$route_old$,$route_new$('vocabulary','structure','dialogue','text','task')$route_new$);
 execute f;
 if md5(pg_get_functiondef('public.huayu_launch_study_learning(text,text,jsonb,integer,uuid)'::regprocedure))<>'f79fbfd1b6ca9475d2721896dd0bb473' then raise exception 'Unexpected route patch readback';end if;
end $route_patch$;
select md5(pg_get_functiondef('public.huayu_launch_study_learning(text,text,jsonb,integer,uuid)'::regprocedure))='f79fbfd1b6ca9475d2721896dd0bb473' as exact_definition;
commit;
