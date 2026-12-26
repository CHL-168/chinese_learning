const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{PGlite}=require(process.env.HUAYU_PGLITE_PATH||'@electric-sql/pglite');
test('shared rolling 24h policy applies 500 to every teacher and 3000 sitewide, retaining permission and cooldown',async()=>{
 const db=await PGlite.create();
 const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222',other='33333333-3333-4333-8333-333333333333';
 try{
 await db.exec(`create role anon;create role authenticated;create schema auth;create schema huayu_suite;create schema huayu_launch;
 create table huayu_launch.teachers(id uuid primary key);
 create table huayu_launch.limits(owner uuid,mode text,created timestamptz default now());
 create table huayu_launch.learners(owner uuid,enabled boolean);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 create function huayu_suite.is_teacher(me uuid) returns boolean language sql stable as $$select exists(select 1 from huayu_launch.teachers where id=me)$$;
 insert into huayu_launch.teachers values ('${a}'),('${b}');`);
 for(const f of ['huayu_teacher_rate_gate.sql','huayu_teacher_rate_status.sql']) await db.exec(fs.readFileSync(path.join(__dirname,'../supabase',f),'utf8'));
 const user=async id=>db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);
 const status=async()=> (await db.query('select public.huayu_launch_rate_status() x')).rows[0].x;
 const call=async mode=>db.query('select public.huayu_launch_gate($1)',[mode]);
 const rows=async(id,count,age='1 hour')=>db.query('insert into huayu_launch.limits(owner,mode,created) select $1::uuid,case when x%2=0 then \'tts\' else \'draft\' end,now()-$3::interval from generate_series(1,$2::int) x',[id,count,age]);
 await user(a);await rows(a,499);await rows(a,20,'25 hours');let s=await status();assert.equal(s.teacher,499);assert.equal(s.teacher_limit,500);assert.equal(s.site_limit,3000);assert.equal(s.site,499);
 assert.equal((await call('analyse')).rows[0].huayu_launch_gate,true);s=await status();assert.equal(s.teacher,500);assert(s.teacher_next);await assert.rejects(()=>call('tts'),/Rate cap/);
 await user(b);s=await status();assert.equal(s.teacher,0);assert.equal(s.teacher_limit,500);assert.equal((await call('ocr')).rows[0].huayu_launch_gate,true);await assert.rejects(()=>call('draft'),/Rate cap/);
 await user(other);await assert.rejects(()=>status(),/Teacher required/);await assert.rejects(()=>call('tts'),/Teacher required/);
 await user(b);await db.exec("update huayu_launch.limits set created=now()-interval '1 hour' where created>now()-interval '1 minute'");await rows(other,2499);s=await status();assert.equal(s.site,3000);assert.equal(s.teacher,1);assert(s.site_next);await assert.rejects(()=>call('tts'),/Rate cap/);
 await db.exec("delete from huayu_launch.limits where owner='33333333-3333-4333-8333-333333333333'");await db.exec("insert into huayu_launch.learners select '22222222-2222-4222-8222-222222222222',true from generate_series(1,30)");await assert.rejects(()=>call('learner'),/Class size limit/);
 }finally{await db.close();}
});
