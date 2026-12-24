-- Candidate only: apply after activity_media_open_readiness, exam_forward,
-- cross_material_review, and learner_course_home. Never apply in production
-- until the companion browser and isolated migration acceptance succeeds.
begin;
create or replace function huayu_launch.whole_paper_count(doc jsonb,n int)
returns boolean language sql immutable set search_path='' as $$
 select coalesce(case coalesce(doc->>'examPaper','lesson')
 when 'lesson' then n between 1 and 12 when 'half' then n=20
 when 'review' then n=50 and doc->>'reviewPaperId'~'^[0-9a-f-]{36}$'
 else false end,false)
$$;
revoke all on function huayu_launch.whole_paper_count(jsonb,int) from public,anon,authenticated;

-- A frozen review copies question content verbatim while namespacing the
-- internal group identifier by originating bank to prevent unrelated groups
-- from being mistaken for one group. Original review rows stay unchanged.
create or replace function huayu_launch.review_release_items(rows jsonb)
returns jsonb language sql immutable set search_path='' as $$
 select jsonb_agg(((v->'item')-'authorNotes')||jsonb_build_object('reviewSourceBank',v->>'bank')||
  case when coalesce(v#>>'{item,group}','')<>'' then jsonb_build_object('group',(v->>'bank')||':'||(v#>>'{item,group}')) else '{}'::jsonb end order by o)
 from jsonb_array_elements(rows) with ordinality e(v,o)
$$;
revoke all on function huayu_launch.review_release_items(jsonb) from public,anon,authenticated;
-- Signed-off review rows are the source of truth, never client-supplied replacements.
create or replace function huayu_launch.review_matches(me uuid,doc jsonb)
returns boolean language sql stable set search_path='' as $$
 select exists(select 1 from huayu_launch.review_papers r
 where r.owner=me and r.id::text=doc->>'reviewPaperId'
 and r.title=doc->>'title'
 and not exists(select 1 from jsonb_array_elements(r.data->'rows') x where x->>'level' is distinct from doc->>'level')
 and doc->'exam'=huayu_launch.review_release_items(r.data->'rows'))
$$;
revoke all on function huayu_launch.review_matches(uuid,jsonb) from public,anon,authenticated;
create or replace function huayu_launch.whole_paper_media_ok(me uuid,q jsonb)
returns boolean language sql stable set search_path='' as $$
 select coalesce(case when q->>'tocflType' in ('a-read-picture','a-read-cloze','a-list-picture','b-speak-picture')
 then huayu_launch.activity_media_owned(me,jsonb_build_array(q->'imageId'),'image',1)
 when q->>'tocflType' in ('a-read-sentence','a-list-qa','a-list-dialogue-picture')
 then case when jsonb_typeof(q->'options')='array' then
 huayu_launch.activity_media_owned(me,q->'choiceImageIds','image',jsonb_array_length(q->'options')) else false end
 when q->>'tocflType'='a-speak-video' then huayu_launch.activity_media_owned(me,jsonb_build_array(q->'videoId'),'video',1)
 else true end,false)
$$;
revoke all on function huayu_launch.whole_paper_media_ok(uuid,jsonb) from public,anon,authenticated;

-- Return true only for complete, consecutive, same-source and same-options
-- reading groups. Reject single-item submission of these groups.
create or replace function huayu_launch.whole_group_valid(bank jsonb,idx int)
returns boolean language sql immutable set search_path='' as $$
 with target as (select bank->idx q), siblings as (
 select x,o from target cross join lateral jsonb_array_elements(bank) with ordinality e(x,o)
 where x->>'group'=q->>'group')
 select coalesce((select q->>'type'='reading' and q->>'tocflType' in ('a-read-complete','b-read-cloze')
 and coalesce(q->>'group','')<>'' and case when jsonb_typeof(q->'options')='array' then jsonb_array_length(q->'options')>=3 else false end
 and (select count(*)>=2 and count(*)=max(o)-min(o)+1 from siblings)
 and (q->>'tocflType'<>'a-read-complete' or ((select count(*)=5 and count(distinct x->>'answer')=5 from siblings) and jsonb_array_length(q->'options')=6))
 and not exists(select 1 from siblings where x->>'type' is distinct from q->>'type' or x->>'tocflType' is distinct from q->>'tocflType'
 or x->'source' is distinct from q->'source' or x->'sourceLevel' is distinct from q->'sourceLevel' or x->'sourceTbcl' is distinct from q->'sourceTbcl' or x->'stimulus' is distinct from q->'stimulus' or (q->>'tocflType'='a-read-complete' and x->'options' is distinct from q->'options') or (q->>'tocflType'='b-read-cloze' and case when jsonb_typeof(x->'options')='array' then jsonb_array_length(x->'options')<>4 else true end)
 or x?'imageId' or x?'choiceImageIds') from target),false)
$$;
revoke all on function huayu_launch.whole_group_valid(jsonb,int) from public,anon,authenticated;
-- Teacher chooses level/Band; 20-question classroom composite has 9/9/2.
-- Enforce exact type ordering, known subtype, applicable choice count and
-- source-level metadata if supplied, without inventing or requiring a new level.
create or replace function huayu_launch.whole_half_valid(me uuid,doc jsonb)
returns boolean language sql stable set search_path='' as $$
 select coalesce(doc->>'examBand' in ('A','B') and
 (exists(select 1 from huayu_launch.teacher_material_library m where m.owner=me and m.archived_at is null and m.material->>'source'=doc->>'source')
 or exists(select 1 from huayu_launch.units u where u.owner=me and u.data->'sourceChecked'='true'::jsonb and u.data->>'source'=doc->>'source'))
 and not exists(
 select 1 from jsonb_array_elements(doc->'exam') with ordinality e(x,o)
 where x->>'type' is distinct from case when o<=9 then 'reading' when o<=18 then 'listening' else 'speaking' end
 or (x?'sourceLevel' and x->>'sourceLevel' is distinct from doc->>'level')
 or (x?'sourceTbcl' and x->>'sourceTbcl' is distinct from doc->>'tbcl')
 or not coalesce(x->>'tocflType' like lower(doc->>'examBand')||'-'||case when o<=9 then 'read' when o<=18 then 'list' else 'speak' end||'-%',false)
 or coalesce(x->>'tocflType','') not in (
 select lower(doc->>'examBand')||'-'||v from unnest(case doc->>'examBand'
 when 'A' then array['read-sentence','read-picture','read-cloze','read-complete','read-comprehension','list-picture','list-qa','list-dialogue-picture','list-dialogue-text','speak-answer','speak-experience','speak-video']
 else array['read-cloze','read-comprehension','list-dialogue','list-monologue','speak-experience','speak-picture','speak-opinion'] end) v)
 or (x->>'type'<>'speaking' and case when jsonb_typeof(x->'options')='array' then
   jsonb_array_length(x->'options')<>case when x->>'tocflType'='a-read-complete' then 6
    when doc->>'examBand'='B' or x->>'tocflType' in ('a-read-comprehension','a-list-dialogue-text') then 4 else 3 end
   else true end)
 ),false)
$$;
revoke all on function huayu_launch.whole_half_valid(uuid,jsonb) from public,anon,authenticated;

-- Intentional six-option expansion for the Band A cloze matrix, no general
-- arbitrary inputs. Every answer must still be within the exact stored options.
alter table huayu_launch.item_choices drop constraint if exists item_choices_choice_check;
alter table huayu_launch.item_choices add constraint item_choices_choice_check check(choice between 0 and 5);
alter table huayu_launch.exam_forward_state add column if not exists plays jsonb not null default '{}'::jsonb;
alter table huayu_launch.exam_forward_state add column if not exists started_at timestamptz not null default now();
alter table huayu_launch.exam_forward_state add column if not exists played_at jsonb not null default '{}'::jsonb;
do $grant_range$
declare c text;
begin
 if not exists(select 1 from pg_catalog.pg_constraint where conrelid='huayu_launch.activity_media_grants'::regclass and conname='huayu_media_grant_index_range') then
  select conname into strict c from pg_catalog.pg_constraint
  where conrelid='huayu_launch.activity_media_grants'::regclass and contype='c'
    and pg_get_constraintdef(oid) like '%q_index%11%' and pg_get_constraintdef(oid) like '%work_id%';
  execute format('alter table huayu_launch.activity_media_grants drop constraint %I',c);
  alter table huayu_launch.activity_media_grants add constraint huayu_media_grant_index_range
   check((work_id is null and q_index is null) or (work_id is not null and q_index between 0 and 49));
 end if;
end $grant_range$;
do $migration$
declare s text; t text; pair text[];
begin
 s:=pg_get_functiondef('public.huayu_launch_snapshot(uuid,text,jsonb)'::regprocedure);
 if position('huayu_launch.whole_paper_count(doc,n)' in s)=0 then
  foreach pair slice 1 in array array[
  array['key in (''exam'',''examPaper'',''examBand'')','key in (''exam'',''examPaper'',''examBand'',''reviewPaperId'')'],
  array['if n<1 or n>(case when p_kind=''study'' then 50 else 12 end) then raise exception ''自學可含 1–50 項；單元短評量可含 1–12 題。'';end if;','if (p_kind=''study'' and n not between 1 and 50) or (p_kind=''exam'' and not huayu_launch.whole_paper_count(doc,n)) then raise exception ''卷型題數不符。'';end if;'],
  array['if p_kind=''exam'' and coalesce(doc->>''examPaper'',''lesson'')<>''lesson'' then raise exception ''整卷不能從短評量發放。'';end if;','if p_kind=''exam'' and doc->>''examPaper''=''half'' and not huayu_launch.whole_half_valid(me,doc) then raise exception ''課堂合卷級別、教材或分科題數不符。'';end if; if p_kind=''exam'' and doc->>''examPaper''=''review'' and not huayu_launch.review_matches(me,doc) then raise exception ''總複習來源不符。'' using errcode=''42501'';end if; if p_kind=''exam'' and doc->>''examPaper'' in (''half'',''review'') and exists(select 1 from jsonb_array_elements(doc->''exam'') with ordinality e(x,o) where x->>''tocflType'' in (''a-read-complete'',''b-read-cloze'') and not huayu_launch.whole_group_valid(doc->''exam'',o::int-1)) then raise exception ''共用題組不完整。'';end if;'],
  array['or item->>''tocflType'' in (''a-read-picture'',''a-read-cloze'',''a-list-picture'',''b-speak-picture'',''a-read-sentence'',''a-list-qa'',''a-list-dialogue-picture'',''a-read-complete'',''b-read-cloze'',''a-speak-video'')','or (coalesce(doc->>''examPaper'',''lesson'')=''lesson'' and item->>''tocflType'' in (''a-read-picture'',''a-read-cloze'',''a-list-picture'',''b-speak-picture'',''a-read-sentence'',''a-list-qa'',''a-list-dialogue-picture'',''a-read-complete'',''b-read-cloze'',''a-speak-video'')) or (coalesce(doc->>''examPaper'',''lesson'')<>''lesson'' and not huayu_launch.whole_paper_media_ok(me,item))'],
  array['jsonb_array_length(item->''options'') not between 2 and 5','jsonb_array_length(item->''options'') not between 2 and (case when doc->>''examPaper'' in (''half'',''review'') and item->>''tocflType''=''a-read-complete'' then 6 else 5 end)'],
  array['coalesce(item->>''answer'','''') !~ ''^[0-4]$''','coalesce(item->>''answer'','''') !~ ''^[0-5]$'''],
  array['tag:=sha256(convert_to(doc::text,''UTF8''));','if p_kind=''exam'' then doc:=jsonb_set(doc,''{exam}'',(select jsonb_agg(x-''authorNotes'' order by o) from jsonb_array_elements(doc->''exam'') with ordinality e(x,o)));end if;tag:=sha256(convert_to(doc::text,''UTF8''));']
  ] loop
   t:=replace(s,pair[1],pair[2]);if t=s then raise exception 'Whole-paper snapshot anchor mismatch: %',pair[1];end if;s:=t;
  end loop;
  execute s;
 end if;
 s:=pg_get_functiondef('public.huayu_launch_exam_forward(text,text,uuid,integer,integer,text)'::regprocedure);
 if position('huayu_launch.whole_paper_count' in s)=0 then
  t:=replace(s,'if n not between 1 and 12 then raise exception ''Only classroom short assessments are supported'' using errcode=''22023'';end if;',
  'if not exists(select 1 from huayu_launch.units u where u.id=l.unit and u.owner=l.owner and huayu_launch.whole_paper_count(u.data,n)) then raise exception ''Unsupported assessment version'' using errcode=''22023'';end if;');
  if t=s then raise exception 'Whole-paper forward limit anchor mismatch';end if;
  s:=replace(t,'or p_choice>4','or p_choice>5');if s=t then raise exception 'Whole-paper choice anchor mismatch';end if;
  t:=replace(s,'q:=bank->p_index;','q:=bank->p_index; if exists(select 1 from huayu_launch.units u where u.id=l.unit and u.data->>''examPaper'' in (''half'',''review'')) and huayu_launch.whole_group_valid(bank,p_index) then raise exception ''Use group submission'' using errcode=''22023'';end if;');
  if t=s then raise exception 'Whole-paper group guard anchor mismatch';end if;
  s:=replace(t,$a$if q->>'type'='speaking' then$a$,$b$if q->>'type'='listening' and exists(select 1 from huayu_launch.units u where u.id=l.unit and u.data->>'examPaper' in ('half','review')) and coalesce((state.plays->>p_index::text)::int,0)<(case when q->>'tocflType' in ('a-list-picture','a-list-qa','a-list-dialogue-picture') then 2 else 1 end) then raise exception 'Listening not yet played' using errcode='22023';end if;
  if q->>'type'='speaking' then$b$);
  if s=t then raise exception 'Whole-paper playback guard anchor mismatch';end if;execute s;
 end if;
 s:=pg_get_functiondef('huayu_launch.review_source_banks(uuid)'::regprocedure);
 if position('huayu_launch.whole_paper_count' in s)=0 then
  t:=replace(s,$a$coalesce(u.data->>'examPaper','lesson')='lesson'$a$,$b$coalesce(u.data->>'examPaper','lesson') in ('lesson','half') and huayu_launch.whole_paper_count(u.data,case when jsonb_typeof(u.data->'exam')='array' then jsonb_array_length(u.data->'exam') else 0 end)$b$);
  if t=s then raise exception 'Whole-paper review source anchor mismatch';end if;
  s:=replace(t,'^[0-4]$','^[0-5]$');if s=t then raise exception 'Whole-paper review choice anchor mismatch';end if;execute s;
 end if;
 s:=pg_get_functiondef('public.huayu_launch_activity_media_asset(text,uuid,text,uuid[],text,uuid,integer,integer)'::regprocedure);
 if position('huayu_launch.whole_paper_count(doc,' in s)=0 then
  t:=replace(s,$a$p_index not between 0 and 11$a$,$b$(not huayu_launch.whole_paper_count(doc,case when jsonb_typeof(doc->'exam')='array' then jsonb_array_length(doc->'exam') else 0 end) or p_index<0 or p_index>=jsonb_array_length(doc->'exam'))$b$);
  if t=s then raise exception 'Whole-paper media range anchor mismatch';end if;
  s:=replace(t,$a$media:=huayu_launch.activity_media_slots('exam',item,null,null);$a$,$b$media:=huayu_launch.activity_media_slots('exam',item,null,null);
  if doc->>'examPaper' in ('half','review') and item->>'type'='listening' and item->>'voiceId' is null and huayu_launch.audio(item->>'audio') then
    media:=media||jsonb_build_object('legacyAudio',item->>'audio');
  end if;$b$);
  if s=t then raise exception 'Whole-paper current-only legacy audio anchor mismatch';end if;execute s;
 end if;
 s:=pg_get_functiondef('public.huayu_launch_open(text)'::regprocedure);
 if position($tag$'examPaper',case when l.kind='exam'$tag$ in s)=0 then
  t:=replace(s,$old$'kind',l.kind,'dialogue'$old$,$new$'kind',l.kind,'examPaper',case when l.kind='exam' then u.data->>'examPaper' end,'dialogue'$new$);
  if t=s then raise exception 'Whole-paper open anchor mismatch';end if;
  s:=replace(t,$a$else (select jsonb_agg(jsonb_build_object('type',v->>'type',$a$,$b$else (select jsonb_agg(case when u.data->>'examPaper' in ('half','review') then jsonb_build_object('type',v->>'type') else jsonb_build_object('type',v->>'type',$b$);
  if s=t then raise exception 'Whole-paper forward-only open anchor mismatch';end if;
  t:=replace(s,$a$'options',case when v->>'type'!='speaking' then v->'options' end) order by i)$a$,$b$'options',case when v->>'type'!='speaking' then v->'options' end) end order by i)$b$);
  if t=s then raise exception 'Whole-paper open item boundary mismatch';end if;execute t;
 end if;
 s:=pg_get_functiondef('huayu_launch.attempt_apply(text,uuid,integer,boolean,jsonb,jsonb,boolean)'::regprocedure);
 if position('^[0-5]$' in s)=0 then
  t:=replace(s,'^[0-4]$','^[0-5]$');if t=s then raise exception 'Whole-paper scoring anchor mismatch';end if;execute t;
 end if;
 if to_regprocedure('public.huayu_launch_material_readiness()') is not null then
  s:=pg_get_functiondef('public.huayu_launch_material_readiness()'::regprocedure);
  if position('huayu_launch.whole_paper_count' in s)=0 then
   t:=replace(s,$a$(coalesce(data->>'examPaper','lesson')='lesson' and exam<=12)$a$,$b$(coalesce(data->>'examPaper','lesson') in ('lesson','half') and huayu_launch.whole_paper_count(data,exam))$b$);
   if t=s then raise exception 'Whole-paper material readiness anchor mismatch';end if;execute t;
  end if;
 end if;
end $migration$;

-- Group is derived from the immutable approved bank, never from browser-provided
-- boundaries. One RPC transaction, lock and validate the complete set before updates.
create or replace function public.huayu_launch_exam_group(
 p_action text,p_token text,p_work uuid,p_index int,p_choices jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid();l huayu_launch.links;w huayu_launch.work;s huayu_launch.exam_forward_state;
 bank jsonb;q jsonb; rows jsonb; first_i int;last_i int;num int;opts int; unique_choices boolean;v jsonb;j int;
begin
 if me is null or p_action is null or p_action not in ('preview','commit') or p_index is null then raise exception 'Invalid group' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended(me::text,83));
 l:=huayu_launch.entry(p_token,me);
 if l.id is null or l.kind<>'exam' then raise exception 'Assessment unavailable' using errcode='42501';end if;
 select x.* into w from huayu_launch.work x where x.id=p_work and x.student=me and x.link=l.id for update;
 if w.id is null or w.done then raise exception 'Assessment unavailable' using errcode='42501';end if;
 select u.data->'exam' into bank from huayu_launch.units u where u.id=l.unit and u.owner=l.owner;
 select x.* into s from huayu_launch.exam_forward_state x where x.work_id=w.id for update;
 if s.work_id is null or s.bank_fingerprint<>md5(bank::text) then raise exception 'Assessment changed or not started' using errcode='55000';end if;
 if not exists(select 1 from huayu_launch.units u where u.id=l.unit and u.owner=l.owner and u.data->>'examPaper' in ('half','review')) then
  return jsonb_build_object('available',false);end if;
 q:=bank->p_index;
 if p_index<0 or p_index>=jsonb_array_length(bank) or q->>'type' is distinct from 'reading' or q->>'tocflType' not in ('a-read-complete','b-read-cloze') or coalesce(q->>'group','')='' then
  if p_action='preview' and s.next_index=p_index then return jsonb_build_object('available',false);end if;
  raise exception 'Invalid group' using errcode='22023';end if;
 select min(o::int-1),max(o::int-1),count(*),jsonb_agg(jsonb_build_object('n',o::int-1,'prompt',x->>'prompt') || case when q->>'tocflType'='b-read-cloze' then jsonb_build_object('options',x->'options') else '{}'::jsonb end order by o)
 into first_i,last_i,num,rows from jsonb_array_elements(bank) with ordinality e(x,o) where x->>'group'=q->>'group';
 if first_i is distinct from p_index or not huayu_launch.whole_group_valid(bank,p_index) or num<2 or num<>last_i-first_i+1 or jsonb_typeof(q->'options') is distinct from 'array' or jsonb_array_length(q->'options')<3
 or exists(select 1 from jsonb_array_elements(bank) e(x) where x->>'group'=q->>'group' and
  (x->>'type' is distinct from q->>'type' or x->>'tocflType' is distinct from q->>'tocflType' or x->'source' is distinct from q->'source' or x->'sourceLevel' is distinct from q->'sourceLevel' or x->'sourceTbcl' is distinct from q->'sourceTbcl' or x->'stimulus' is distinct from q->'stimulus' or (q->>'tocflType'='a-read-complete' and x->'options' is distinct from q->'options') or (q->>'tocflType'='b-read-cloze' and case when jsonb_typeof(x->'options')='array' then jsonb_array_length(x->'options')<>4 else true end) or x?'imageId' or x?'choiceImageIds'))
 then
  if p_action='preview' and s.next_index=p_index then return jsonb_build_object('available',false);end if;
  raise exception 'Invalid group' using errcode='22023';end if;
 unique_choices:=q->>'tocflType'='a-read-complete';opts:=jsonb_array_length(q->'options');
 if p_action='preview' then
  if s.next_index<>first_i then raise exception 'Only the current group may be viewed' using errcode='55000';end if;
  return jsonb_build_object('available',true,'first',first_i,'last',last_i,'rows',rows,'stimulus',q->>'stimulus','options',q->'options','unique',unique_choices);
 end if;
 if jsonb_typeof(p_choices) is distinct from 'array' or jsonb_array_length(p_choices)<>num or exists(select 1 from jsonb_array_elements(p_choices) x where jsonb_typeof(x)<>'number' or x::text!~'^[0-5]$' or (x::text)::int>=opts) or (unique_choices and (select count(distinct x) from jsonb_array_elements(p_choices) x)<>num) then raise exception 'Invalid group choices' using errcode='22023';end if;
 if s.next_index=last_i+1 then
  for j in first_i..last_i loop if s.answers->j::text is distinct from p_choices->(j-first_i) then raise exception 'Already answered' using errcode='55000';end if;end loop;
 elsif s.next_index=first_i then
  for j in first_i..last_i loop s.answers:=s.answers||jsonb_build_object(j::text,p_choices->(j-first_i));end loop;
  s.next_index:=last_i+1;
  update huayu_launch.exam_forward_state set answers=s.answers,next_index=s.next_index where work_id=w.id;
  update huayu_launch.work set step=least(jsonb_array_length(bank),s.next_index+1),updated=now() where id=w.id;
 else raise exception 'Only the current group may be answered' using errcode='55000';end if;
 return jsonb_build_object('ok',true,'done',false,'work_id',w.id,'next_index',s.next_index,'total',jsonb_array_length(bank),'ready',s.next_index=jsonb_array_length(bank));
end $$;
revoke all on function public.huayu_launch_exam_group(text,text,uuid,int,jsonb) from public,anon,authenticated;
grant execute on function public.huayu_launch_exam_group(text,text,uuid,int,jsonb) to authenticated;
-- Playback limits survive reloads and stale tabs. No media identifier is returned.
create or replace function public.huayu_launch_exam_play(p_action text,p_token text,p_work uuid,p_index int)
returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid();l huayu_launch.links;w huayu_launch.work;s huayu_launch.exam_forward_state;bank jsonb;q jsonb;n int;lim int;
begin
 if p_action is null or p_action not in ('state','reserve','review') or me is null then raise exception 'Invalid playback request' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended(me::text,83));
 l:=huayu_launch.entry(p_token,me);if l.id is null or l.kind<>'exam' then raise exception 'Assessment unavailable' using errcode='42501';end if;
 select x.* into w from huayu_launch.work x where x.id=p_work and x.student=me and x.link=l.id for update;
 if w.id is null then raise exception 'Assessment unavailable' using errcode='42501';end if;
 select u.data->'exam' into bank from huayu_launch.units u where u.id=l.unit and u.owner=l.owner and u.data->>'examPaper' in ('half','review');
 if p_action='review' then
  if not w.done or bank is null then raise exception 'Assessment not submitted' using errcode='42501';end if;
  return jsonb_build_object('ok',true,'items',(select jsonb_agg(jsonb_build_object('type',x->>'type','prompt',x->>'prompt','stimulus',case when x->>'tocflType' is distinct from 'a-speak-video' then x->>'stimulus' end,'options',x->'options','answer',x->'answer','reason',case when x->>'type'<>'speaking' then x->>'reason' end) order by o) from jsonb_array_elements(bank) with ordinality e(x,o)));
 end if;
 if w.done then raise exception 'Assessment unavailable' using errcode='42501';end if;
 select x.* into s from huayu_launch.exam_forward_state x where x.work_id=w.id for update;
 if bank is null or s.work_id is null or s.bank_fingerprint<>md5(bank::text) or p_index is distinct from s.next_index or p_index>=jsonb_array_length(bank) then raise exception 'Only current question available' using errcode='55000';end if;
 q:=bank->p_index;
 lim:=case when q->>'type'<>'listening' then 0 when q->>'tocflType' in ('a-list-picture','a-list-qa','a-list-dialogue-picture') then 2 else 1 end;
 n:=coalesce((s.plays->>p_index::text)::int,0);
 if p_action='reserve' then
  if n>=lim then raise exception 'Playback limit reached' using errcode='22023';end if;
  if n>0 and clock_timestamp()<((s.played_at->>p_index::text)::timestamptz+interval '5 seconds') then raise exception 'Playback pause not elapsed' using errcode='55000';end if;
  n:=n+1;update huayu_launch.exam_forward_state set plays=s.plays||jsonb_build_object(p_index::text,n),played_at=s.played_at||jsonb_build_object(p_index::text,clock_timestamp()) where work_id=w.id;
 end if;
 return jsonb_build_object('ok',true,'used',n,'limit',lim,'startedAt',s.started_at,'nextPlayAt',case when n>0 then (coalesce((s.played_at->>p_index::text)::timestamptz,clock_timestamp())+interval '5 seconds') end,
  'question',case when p_action='state' then jsonb_build_object('type',q->>'type','tocflType',q->>'tocflType','prompt',q->>'prompt',
   'stimulus',case when q->>'type'<>'listening' and q->>'tocflType' is distinct from 'a-speak-video' then q->>'stimulus' end,
   'options',case when q->>'type'<>'speaking' then q->'options' end,
   'hasStoredAudio',q->>'type'='listening' and (q?'voiceId' or huayu_launch.audio(q->>'audio')),
   'hasStoredMedia',q?'imageId' or q?'voiceId' or q?'choiceImageIds',
   'hasStoredVideo',q->>'tocflType'='a-speak-video' and q?'videoId') end);
end $$;
revoke all on function public.huayu_launch_exam_play(text,text,uuid,int) from public,anon,authenticated;
grant execute on function public.huayu_launch_exam_play(text,text,uuid,int) to authenticated;
notify pgrst,'reload schema';
commit;
