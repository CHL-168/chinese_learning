-- Additive: do not modify existing releases, login, attempts, or recordings.
begin;
create or replace function public.huayu_launch_class_roster_history(p_class uuid,p_link uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $f$
declare me uuid:=auth.uid(); li huayu_launch.links; bank jsonb; records jsonb;
begin
 if me is null or not coalesce(huayu_suite.is_teacher(me),false) or not exists(
   select 1 from huayu_launch.history_classes c where c.id=p_class and c.owner=me
 ) then raise exception 'Class not available' using errcode='42501'; end if;
 select l.* into li from huayu_launch.links l
 join huayu_launch.history_link_classes a on a.link=l.id and a.class=p_class
 join huayu_launch.units u on u.id=l.unit and u.owner=me
 where l.id=p_link and l.owner=me and l.kind in ('study','exam');
 if li.id is null then raise exception 'Class activity not available' using errcode='42501'; end if;
 select case when jsonb_typeof(u.data->li.kind)='array' then u.data->li.kind else '[]'::jsonb end into bank
 from huayu_launch.units u where u.id=li.unit and u.owner=me;
 with roster as (
   select r.seat,s.id from huayu_launch.seat_roster r
   join huayu_launch.learners s on s.id=r.student and s.owner=me and s.enabled
   where r.class=p_class
 ), attempts as (
   select w.id,w.student,w.done,w.attempt_no,w.updated,w.voice
   from huayu_launch.work w join roster r on r.id=w.student where w.link=p_link
 ), status as (
   select r.seat,r.id,
    case when bool_or(a.done) then 'done' when count(a.id)>0 then 'ongoing' else 'not_started' end progress
   from roster r left join attempts a on a.student=r.id group by r.seat,r.id
 )
 select coalesce(jsonb_agg(jsonb_build_object('seat',s.seat,'learner_id',s.id,'progress',s.progress,
    'pending',exists(
      select 1 from attempts w cross join lateral jsonb_array_elements(bank) with ordinality as q(item,idx)
      left join huayu_launch.item_reviews f on f.work_id=w.id and f.item_idx=q.idx-1
      where w.student=s.id and q.idx between 1 and 150 and f.published_at is null
        and ((li.kind='study' and (f.media is not null or nullif(btrim(f.written_response),'') is not null))
            or (li.kind='exam' and w.done and q.item->>'type'='speaking'
                and coalesce(huayu_launch.audio(w.voice->>((q.idx-1)::text)),false)))
    )) order by s.seat::integer),'[]'::jsonb) into records from status s;
 return jsonb_build_object('ok',true,'rows',records);
end
$f$;
revoke all on function public.huayu_launch_class_roster_history(uuid,uuid) from public,anon,authenticated;
grant execute on function public.huayu_launch_class_roster_history(uuid,uuid) to authenticated;

-- Only the explicitly selected, already saved and never-published drafts in one attempt.
-- All must still match the teacher's reviewed text/score; otherwise update none.
create or replace function public.huayu_launch_publish_feedback_batch(p_work uuid,p_items jsonb)
returns jsonb language plpgsql security definer set search_path='' as $f$
declare me uuid:=auth.uid(); wi huayu_launch.work; li huayu_launch.links; bank jsonb; wanted integer; changed integer;
begin
 if me is null or not coalesce(huayu_suite.is_teacher(me),false)
 then raise exception 'Teacher access required' using errcode='42501'; end if;
 select w.* into wi from huayu_launch.work w join huayu_launch.links l on l.id=w.link and l.owner=me
 join huayu_launch.learners s on s.id=w.student and s.owner=me
 where w.id=p_work;
 if wi.id is null then raise exception 'Work not available' using errcode='42501'; end if;
 select * into li from huayu_launch.links l where l.id=wi.link and l.owner=me;
 select u.data->li.kind into bank from huayu_launch.units u where u.id=li.unit and u.owner=me;
 if li.kind not in ('study','exam') or (li.kind='exam' and not wi.done) or jsonb_typeof(bank) is distinct from 'array'
 then raise exception 'Work not available' using errcode='42501'; end if;
 if jsonb_typeof(p_items) is distinct from 'array' then raise exception 'Invalid selection' using errcode='22023'; end if;
 wanted:=jsonb_array_length(p_items);
 if wanted not between 1 and 150 or octet_length(p_items::text)>350000
 then raise exception 'Invalid selection' using errcode='22023'; end if;
 if (select count(distinct t.idx) from jsonb_to_recordset(p_items) as t(idx integer,feedback text,score integer))<>wanted
 then raise exception 'Invalid selection' using errcode='22023'; end if;
 update huayu_launch.item_reviews f set published_feedback=f.draft_feedback,published_score=f.draft_score,published_at=now()
 from jsonb_to_recordset(p_items) as t(idx integer,feedback text,score integer)
 where f.work_id=wi.id and f.item_idx=t.idx and f.item_idx between 0 and 149 and f.item_idx<jsonb_array_length(bank)
 and f.published_at is null and nullif(btrim(f.draft_feedback),'') is not null
 and f.draft_feedback=t.feedback and f.draft_score is not distinct from t.score
 and (li.kind='exam' or f.media is not null or nullif(btrim(f.written_response),'') is not null);
 get diagnostics changed=row_count;
 if changed<>wanted then raise exception 'Feedback changed or already published' using errcode='40001'; end if;
 return jsonb_build_object('ok',true,'published',changed);
end
$f$;
revoke all on function public.huayu_launch_publish_feedback_batch(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.huayu_launch_publish_feedback_batch(uuid,jsonb) to authenticated;
commit;
notify pgrst,'reload schema';
