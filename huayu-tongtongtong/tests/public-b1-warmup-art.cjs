const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),crypto=require('crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../data/guest-b1');
const lesson=JSON.parse(fs.readFileSync(path.join(root,'lesson.json'))),{assets,...content}=lesson;
const slide=lesson.slides[0],study=lesson.study.find(x=>x.studyCoverageId==='task-1-1op6iqd');
assert.ok(lesson.slides.length>0&&lesson.slides.length<=400);assert.equal(lesson.study.length,32);assert.equal(lesson.exam.length,20);
assert.equal(slide.sourceCoverage?.practiceType,'warmup');assert.ok(study);assert.equal(slide.imageId,study.media.imageId);assert.notEqual(study.media.imageId,study.media.parallelImageId);
assert.match(slide.alt,/黑板教學、電腦投影、互動與遠距教學/);assert.match(study.media.stimulus,/教室線稿/);assert.doesNotMatch(study.media.stimulus,/原教材教室照片/);
const referenced=JSON.stringify(content),paths=new Set();
for(const [id,a] of Object.entries(assets)) {assert.ok(referenced.includes(id),`unreferenced media ${a.path}`);assert.ok(!paths.has(a.path));paths.add(a.path);const bytes=fs.readFileSync(path.join(root,a.path));assert.equal(bytes.length,a.bytes);assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),a.sha256);assert.equal(path.basename(a.path).slice(0,24),a.sha256.slice(0,24));}
const allPaths=fs.readdirSync(path.join(root,'media')).map(x=>'media/'+x);assert.deepEqual(new Set(allPaths),paths);
const asset=assets[slide.imageId];assert.equal(asset.mime,'image/png');const png=fs.readFileSync(path.join(root,asset.path));assert.equal(png.readUInt32BE(16),1240);assert.equal(png.readUInt32BE(20),430);assert.ok(png.length<100000,'simple artwork must stay lightweight');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox']});try{
 const page=await browser.newPage();const data='data:image/png;base64,'+png.toString('base64');
 await page.setContent(`<canvas width="1240" height="430"></canvas><img src="${data}">`);
 const color=await page.evaluate(async()=>{const im=document.querySelector('img');await im.decode();const c=document.querySelector('canvas').getContext('2d');c.drawImage(im,0,0);const d=c.getImageData(0,0,1240,430).data;let n=0,black=0,white=0;for(let i=0;i<d.length;i+=4){if(d[i]!==d[i+1]||d[i]!==d[i+2])n++;if(d[i]<30)black++;if(d[i]>245)white++;}return{colored:n,black,white,total:d.length/4}});
 assert.equal(color.colored,0);assert.ok(color.black>5000);assert.ok(color.white>color.total*.8,'keep visual detail sparse');
 console.log(`PASS public B1 classroom warm-up: exact same line artwork in slide and study, distinct transfer context, ${Object.keys(assets).length} referenced assets SHA/size verified, truly monochrome (${Math.round(color.white/color.total*100)}% white), no source photo claim.`);
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
