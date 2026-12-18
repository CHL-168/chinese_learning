const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const file=process.argv[2]||require('node:path').join(__dirname,'../launch.html'),h=fs.readFileSync(file,'utf8');new Function([...h.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].at(-1)[1]);
const fn=h.slice(h.indexOf('async function learnerMediaDescriptor('),h.indexOf('function student(data,'));
const src=h.slice(h.indexOf('async function playStudyPlaylist('),h.indexOf('function stopStudyPlaylist('));
const calls=[], marker=new WeakMap(), ctx={api:async(n,p)=>{calls.push([n,p]);return {ok:true,media:{voiceId:'fixture'}}},studyPlaylist:a=>a,A:a=>a,activityMediaId:v=>v,stopStudyPlaylist:()=>{},studyPlayback:marker,readActivityMedia:async(id,opts)=>{calls.push([id,opts]);return 'data:audio/wav;base64,AA=='},studyReadClip:async(id,token)=>{calls.push([id,token]);return 'data:audio/wav;base64,AA=='}};
vm.runInNewContext(fn+src+';this.d=learnerMediaDescriptor;this.p=playStudyPlaylist;',ctx);
(async()=>{
 await ctx.d('exam','invite',3,'attempt'); assert.equal(calls[0][1].p_work,'attempt'); assert.equal(calls[0][1].p_index,3);
 await ctx.d('study','invite',null,null,0); assert.equal(calls[1][1].p_line,0); assert(!Object.hasOwn(calls[1][1],'p_work'));
 const a={isConnected:true,play:async()=>{},load:()=>{}};
 await ctx.p(a,['asset'],{storage:true,token:'invite',index:2});
 assert.equal(calls[2][1].index,2);assert.equal(calls[2][1].scope,'study');
 await ctx.p(a,['legacyHash'],{token:'invite'});assert.equal(calls[3][0],'legacyHash');assert.equal(calls[3][1],'invite');
 console.log('PASS combined parse, scoped current attempt, zero-based dialogue, private playlist and unchanged legacy transport');
})().catch(e=>{console.error(e);process.exitCode=1});
