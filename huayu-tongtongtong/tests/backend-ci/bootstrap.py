"""Compose source-only fixture from synthetic prerequisite schema and exact repo migrations."""
from pathlib import Path
import re,sys
here=Path(__file__).resolve().parent
sup=here.parent.parent/'supabase'
def read(name): return (sup/name).read_text()
def section(s,start,end):
    assert s.count(start)==1 and end in s[s.index(start)+len(start):], (start,end)
    return s[s.index(start):s.index(end,s.index(start)+len(start))]
def definition(s,name,upper=False):
    m=re.search(r'create (?:or replace )?function '+re.escape(name)+r'\([^\n]*[\s\S]*?\bas\s+(\$\w*\$)[\s\S]*?\1\s*;',s,re.I)
    assert m, name
    return m.group(0)
snapshot=read('huayu_independent_activity_snapshot.sql')
# Preserve exact snapshot table/trigger/validation definition; skip guard that
# expects unavailable historical base definitions, then install exact replacement.
chunks=[(here/'baseline.sql').read_text(),
    snapshot[:snapshot.index('-- Abort without touching a newer')],
    section(snapshot,'create table if not exists huayu_launch.snapshot_class_binding','do $guard$'),
    definition(snapshot,'huayu_launch.entry'),
    definition(snapshot,'public.huayu_launch_open'),
    "revoke all on function public.huayu_launch_open(text) from public,anon,authenticated;grant execute on function public.huayu_launch_open(text) to authenticated;",
    definition(snapshot,'public.huayu_launch_publish_class'),
    'revoke all on function public.huayu_launch_publish_class(uuid,uuid,text) from public,anon,authenticated;grant execute on function public.huayu_launch_publish_class(uuid,uuid,text) to authenticated;',
    'commit;',
    read('huayu_fixed_accounts.sql'),
    re.search(r'do \$guard\$[\s\S]+?end \$guard\$;',read('huayu_study_resume_phase5.sql')).group(0),
    section(read('huayu_attempt_history.sql'),'begin;','create or replace function public.huayu_launch_item_review('),'commit;',
    read('huayu_learner_course_home.sql'),read('huayu_classroom_question.sql'),
    read('huayu_classroom_choice_reports.sql'),read('huayu_persistent_slide_sharing.sql'),
    definition(read('huayu_task_cards_study_gloss.sql'),'huayu_launch.public_task_card'),
    definition(read('huayu_slide_keyword_gloss.sql'),'huayu_launch.public_slide_keyword_gloss'),
    read('huayu_slide_image_storage.sql'),read('huayu_material_readiness.sql'),
    read('huayu_deck_snapshot_r94.sql'),read('huayu_class_seat_portal.sql'),
    "notify pgrst,'reload schema';"]
sys.stdout.write('\n'.join(chunks)+'\n')
