const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),site='https://r6-split.test/',lesson=require('../data/guest-b1/lesson.json');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg'};
// Generic ordered-playback regression using three existing legacy public clips.
// This tests transport and playback order only; it makes no assertion that
// these clips are segments of any unreleased lesson or the same text.
(async()=>{const idList=Object.entries(lesson.assets).filter(([,a])=>a.mime==='audio/mpeg').slice(0,3).map(([id])=>id),slot={playlistIds:idList};
 assert.equal(new Set(idList).size,3);
 const b=await chromium.launch({executablePath:process.env.HUAYU_TEST_CHROMIUM||undefined,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 try{for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
 const p=await b.newPage({viewport});const errs=[],fetched=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==new URL(site).origin||r.request().method()!=='GET')return r.abort();const rel=decodeURIComponent(u.pathname.slice(1)),file=path.join(root,rel);if(!fs.existsSync(file)||!fs.statSync(file).isFile())return r.fulfill({status:404});if(rel.endsWith('.mp3'))fetched.push(rel);return r.fulfill({body:fs.readFileSync(file),contentType:mime[path.extname(file)]||'application/octet-stream'});});
 await p.goto(site+'launch.html#guest-demo');await p.locator('#public-b1-study').click();await p.locator('#study-journey [data-journey-module=vocabulary]').waitFor();
 const result=await p.evaluate(async ids=>{let complete=false;const errors=[];const audio=document.createElement('audio');audio.id='split-proof';document.body.append(audio);await playStudyPlaylist(audio,ids,{storage:true,onError:e=>errors.push(e.message),onComplete:()=>{complete=true}});const wait=async fn=>{let i=0;while(!fn()&&i++<300)await new Promise(r=>setTimeout(r,30));if(!fn())throw Error('playlist did not advance')};const played=[];for(let i=0;i<ids.length;i++){await wait(()=>audio.currentTime>.08&&audio.src&&!played.includes(audio.src));played.push(audio.src);audio.currentTime=Math.max(0,audio.duration-.05);}await wait(()=>complete);audio.remove();return {played:played.length,errors,complete};},slot.playlistIds);
 assert.deepEqual(result,{played:3,errors:[],complete:true});assert.deepEqual(errs,[]);
 const paths=slot.playlistIds.map(id=>'data/guest-b1/'+lesson.assets[id].path);assert.deepEqual(fetched.filter(x=>paths.includes(x)),paths);
 console.log('PASS 3 existing legacy audio clips play in order to completion',viewport.width);await p.close();
 }}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
