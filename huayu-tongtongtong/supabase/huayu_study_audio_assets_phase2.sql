-- Additive private study-audio store. Apply after huayu_study_guide_phase1.sql.
begin;
create table if not exists huayu_launch.study_audio_assets (
 owner uuid not null references auth.users(id) on delete cascade,
 key text not null check(key ~ '^[a-f0-9]{64}$'),
 mp3 bytea not null check(octet_length(mp3) between 16 and 345000),
 created_at timestamptz not null default now(),
 primary key(owner,key)
);
alter table huayu_launch.study_audio_assets enable row level security;
revoke all on huayu_launch.study_audio_assets from public,anon,authenticated;

create or replace function huayu_launch.study_audio_refs(v jsonb)
returns jsonb language sql immutable set search_path='' as $$
 select case when jsonb_typeof(v)='array' then
   case when jsonb_array_length(v) between 1 and 48 and not exists (
       select 1 from jsonb_array_elements(v) a where jsonb_typeof(a)<>'string' or (a#>>'{}') !~ '^[a-f0-9]{64}$'
   ) then v else '[]'::jsonb end
  else '[]'::jsonb end
$$;
revoke all on function huayu_launch.study_audio_refs(jsonb) from public,anon,authenticated;

create or replace function huayu_launch.study_owned_audio_refs(p_owner uuid,p_refs jsonb)
returns boolean language sql stable set search_path='' as $$
 select jsonb_array_length(huayu_launch.study_audio_refs(p_refs))>0 and not exists(
  select 1 from jsonb_array_elements_text(huayu_launch.study_audio_refs(p_refs)) k(key)
  where not exists(select 1 from huayu_launch.study_audio_assets a where a.owner=p_owner and a.key=k.key)
 )
$$;
revoke all on function huayu_launch.study_owned_audio_refs(uuid,jsonb) from public,anon,authenticated;

create or replace function public.huayu_launch_study_audio_asset(p_action text,p_key text,p_audio text default null,p_token text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); entry_row record; owner_id uuid; doc jsonb; audio bytea; total bigint;
begin
 if me is null or coalesce(p_key,'') !~ '^[a-f0-9]{64}$' or p_action not in ('read','write') then
  raise exception 'Invalid study audio request' using errcode='22023';
 end if;
 if p_token is not null then
  if p_action<>'read' or p_token !~ '^[a-f0-9]{64}$' then
   raise exception 'Study audio is not authorized' using errcode='42501';
  end if;
  select * into entry_row from huayu_launch.entry(p_token,me);
  if entry_row.id is null or entry_row.kind<>'study' then
   raise exception 'Study audio is not authorized' using errcode='42501';
  end if;
  select u.data into doc from huayu_launch.units u where u.id=entry_row.unit and u.owner=entry_row.owner;
  owner_id:=entry_row.owner;
  if doc is null or not (
    exists(select 1 from jsonb_array_elements(case when jsonb_typeof(doc->'study')='array' then doc->'study' else '[]'::jsonb end) t(v)
      where ((t.v#>>'{media,source}')='study_playlist' and (t.v#>'{media,enabled}')='true'::jsonb and (t.v#>'{media,pending}') is distinct from 'true'::jsonb and huayu_launch.study_audio_refs(t.v#>'{media,playlist}') ? p_key)
        or (btrim(coalesce(t.v->>'example',''))<>'' and t.v#>>'{referenceVoice,base}'=left(btrim(t.v->>'example'),1200) and huayu_launch.study_audio_refs(t.v#>'{referenceVoice,playlist}') ? p_key))
    or exists(select 1 from jsonb_array_elements(case when jsonb_typeof(doc#>'{study,0,reader,lines}')='array' then doc#>'{study,0,reader,lines}' else '[]'::jsonb end) t(v)
      where huayu_launch.study_audio_refs(t.v->'playlist') ? p_key)
  ) then raise exception 'Study audio is not authorized' using errcode='42501'; end if;
 else
  if not coalesce(huayu_suite.is_teacher(me),false)
   then raise exception 'Teacher required' using errcode='42501';end if;
  owner_id:=me;
 end if;
 if p_action='write' then
  if coalesce(length(p_audio),0) not between 40 and 460024 or p_audio !~ '^data:audio/mpeg;base64,[A-Za-z0-9+/]+={0,2}$' then
   raise exception 'Study audio must be MP3 under 345 KB' using errcode='22023';
  end if;
  audio:=decode(split_part(p_audio,',',2),'base64');
  if octet_length(audio) not between 16 and 345000 or not (substring(audio from 1 for 3)=convert_to('ID3','UTF8') or (get_byte(audio,0)=255 and (get_byte(audio,1)&224)=224)) then
   raise exception 'Study audio must be MP3 under 345 KB' using errcode='22023';
  end if;
  perform pg_advisory_xact_lock(hashtext(me::text),761051);
  if not exists(select 1 from huayu_launch.study_audio_assets a where a.owner=owner_id and a.key=p_key) then
   select coalesce(sum(octet_length(a.mp3)),0) into total from huayu_launch.study_audio_assets a where a.owner=owner_id;
   if total+octet_length(audio)>64000000 then raise exception '此教師的自學新音檔已達容量上限' using errcode='22023';end if;
   insert into huayu_launch.study_audio_assets(owner,key,mp3) values(owner_id,p_key,audio);
  end if;
  return jsonb_build_object('ok',true,'key',p_key);
 end if;
 select a.mp3 into audio from huayu_launch.study_audio_assets a where a.owner=owner_id and a.key=p_key;
 return case when audio is null then jsonb_build_object('ok',false) else jsonb_build_object('ok',true,'audio','data:audio/mpeg;base64,'||replace(encode(audio,'base64'),E'\n','')) end;
end
$$;
revoke all on function public.huayu_launch_study_audio_asset(text,text,text,text) from public,anon,authenticated;
grant execute on function public.huayu_launch_study_audio_asset(text,text,text,text) to authenticated;
commit;
