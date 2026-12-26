const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const html=fs.readFileSync(process.argv[2]||require('node:path').join(__dirname,'..','launch.html'),'utf8'),src=html.slice(html.indexOf('const SLIDE_PACKAGE_TARGET'),html.indexOf('// end legacy image capacity helper'));
(async()=>{
 const b=await chromium.launch({executablePath:process.env.HUAYU_CHROME||undefined,args:['--no-sandbox']});
 try{
 const p=await b.newPage(),out=await p.evaluate(async src=>{
 const fn=new Function('okImage','T','CLASSROOM_PALETTE','let lastArtworkRequest=0;'+src+'return enrichDraftScenes')(x=>typeof x==='string'&&x.length<550000&&/^data:image\/(jpeg|png|webp);base64,/.test(x),s=>String(s??'').trim(),'pine-paper');
 const images=Array.from({length:12},(_,j)=>{const c=document.createElement('canvas');c.width=1000;c.height=750;const x=c.getContext('2d');
 x.fillStyle='#faf6eb';x.fillRect(0,0,1000,750);let seed=j+3;const n=()=>((seed=(Math.imul(1664525,seed)+1013904223)|0)>>>0)%65521;
 // Deterministic, near-white pixel texture increases lossless PNG input size while keeping the line-art fixture compressible.
 const data=x.getImageData(0,0,1000,750);for(let i=0;i<24000;i++){const at=(n()%750*1000+n()%1000)*4;data.data[at]=246+n()%5;data.data[at+1]=242+n()%5;}x.putImageData(data,0,0);
 for(let i=0;i<500;i++){x.fillStyle=['#42705e','#b18667','#e0ccaf','#546457'][n()%4];x.fillRect(n()%1000,n()%750,n()%18+1,n()%11+1)}
 x.fillStyle='#212d23';x.font='bold 94px serif';x.fillText('Park '+j,140,310);x.strokeRect(140,340,420,200);return c.toDataURL('image/png');});
 const slides=images.map((_,i)=>({sceneDescription:'公園 '+i,...(i<4?{image:images[i]}:{})}));slides.push({title:'No image'}, {title:'Not a scene'});
 const audio='x'.repeat(1250000),unit={slides,study:[{audio}],exam:[{audio:'separate'}]},original=JSON.stringify(unit),calls=[];
 const args={budget:508724,paceMs:0,maxCalls:6,request:async s=>{const i=+(s.match(/公園 (\d+)/)[1]);calls.push(i);return {image:images[i]}}};
 const first=await fn(slides,args),firstCalls=[...calls],next=await fn(first.slides,args),nextCalls=[...calls];
 const sizes=next.slides.slice(0,12).map(s=>s.image?.length||0);
 const dims=await Promise.all(next.slides.slice(0,12).map(async s=>{if(!s.image)return [];const im=new Image();im.src=s.image;await im.decode();return [im.naturalWidth,im.naturalHeight]}));
 const repeat=await fn(Array.from({length:12},()=>({sceneDescription:'公園 2'})),args),repeatCalls=calls.length-nextCalls.length;
 const floor=await fn(slides,{...args,budget:80000}),floorCalls=calls.length-nextCalls.length-repeatCalls;
 let extraCalls=0;const badArgs={...args,request:async()=>{extraCalls++;return {image:images[0]}},pack:async()=>null};
 const bad=await fn([{sceneDescription:'scene'}],badArgs),retry=await fn([{sceneDescription:'scene'}],{...badArgs,previousBlock:bad.capacity});
 return {sizes,dims,input:images.map(x=>x.length),firstCalls,nextCalls,firstMissing:first.missing,nextMissing:next.missing,firstBlock:first.capacity,nextBlock:next.capacity,repeatCalls,repeatSize:repeat.slides.reduce((n,s)=>n+(s.image?.length||0),0),floorBlock:floor.capacity,floorCalls,badBlock:bad.capacity,retryBlock:retry.capacity,extraCalls,pristine:original===JSON.stringify(unit),total:new TextEncoder().encode(JSON.stringify({...unit,slides:next.slides})).length};
 },src);
 console.log(JSON.stringify(out));
 assert(out.input.every(n=>n>=90000&&n<550000));assert.equal(out.firstMissing,2);assert.equal(out.firstCalls.length,6);assert.equal(out.nextMissing,0);
 assert.deepEqual(out.nextCalls,[4,5,6,7,8,9,10,11]);assert(out.pristine);assert(out.sizes.reduce((n,s)=>n+s,0)+128*12<=508724);assert(out.total<1780000);
 assert(out.dims.every(([w,h])=>w>=480&&h>=340));assert.equal(out.repeatCalls,1);assert(out.repeatSize+128*12<=508724);assert.equal(out.floorCalls,0);
 assert(out.floorBlock&&out.badBlock&&out.retryBlock);assert.equal(out.extraCalls,1);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
