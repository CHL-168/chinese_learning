const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(process.argv[2]||path.join(__dirname,'../launch.html'),'utf8');
const root=path.join(__dirname,'..');
const app='https://guest-demo-upgrade.test/launch.html?legacy-demo=1';
const chrome=process.env.HUAYU_TEST_CHROMIUM||process.env.CHROMIUM||'/usr/bin/google-chrome';
const MIME={'.webp':'image/webp','.js':'application/javascript','.css':'text/css','.json':'application/json'};

function localFile(urlPath){
 const rel=decodeURIComponent(urlPath.replace(/^\//,''));
 const file=path.normalize(path.join(root,rel));
 if(!file.startsWith(root+path.sep) && file!==root)return null;
 return fs.existsSync(file)&&fs.statSync(file).isFile()?file:null;
}

async function open(browser, viewport){
 const page=await browser.newPage({viewport});
 const errors=[], writes=[];
 page.setDefaultTimeout(12000);
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 page.on('dialog',d=>d.accept());
 await page.route('**/*',async r=>{
  const q=r.request(),u=new URL(q.url());
  if(u.href===app||u.href===app+'#guest-demo')return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});
  if(u.hostname.endsWith('.supabase.co')||/\/(rest|auth|functions)\//.test(u.pathname)){writes.push(q.method()+' '+u.pathname);return r.fulfill({status:599,body:'blocked'});}
  if(u.origin===new URL(app).origin){
   const file=localFile(u.pathname);
   if(file)return r.fulfill({body:fs.readFileSync(file),contentType:MIME[path.extname(file)]||'application/octet-stream'});
  }
  return r.fulfill({status:404,body:''});
 });
 await page.goto(app+'#guest-demo');
 await page.locator('#demo-stage').waitFor();
 return {page,errors,writes};
}
async function noOverflow(page){
 const gap=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
 assert.ok(gap<=1,'horizontal overflow '+gap+' at '+JSON.stringify(page.viewportSize()));
}

(async()=>{
 const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
 for(const viewport of [{width:1440,height:900},{width:820,height:1180},{width:390,height:844}]){
 const {page,errors,writes}=await open(browser,viewport);
 await page.locator('#demo-tab-guide').click();
 assert.equal(await page.locator('[data-guide-view="idea"]').innerText(),'設計理念');
 assert.equal(await page.locator('.vision-hero').count(),1);
 assert.match(await page.locator('.vision-hero').innerText(),/TBCL/);
 await noOverflow(page);
 if(process.env.HUAYU_DESIGN_SHOTS)await page.screenshot({path:process.env.HUAYU_DESIGN_SHOTS+'/design-'+viewport.width+'.png',fullPage:true});
 for(const id of ['goal','language','teach','review']){
 await page.locator('[data-guide-node="'+id+'"]').click();
 assert.equal(await page.locator('[data-guide-node="'+id+'"]').getAttribute('aria-pressed'),'true');
 assert.ok((await page.locator('#guide-node-detail').innerText()).length>20);
 await noOverflow(page);
 }
 for(const id of ['lex','form','dialog','text']){
 await page.locator('[data-guide-module="'+id+'"]').click();
 assert.equal(await page.locator('#guide-module-detail li').count(),3);
 await noOverflow(page);
 }
 for(const id of ['prep','class','exam','analysis']){
 await page.locator('[data-guide-tbcl="'+id+'"]').click();
 assert.equal(await page.locator('[data-guide-tbcl="'+id+'"]').getAttribute('aria-pressed'),'true');
 assert.ok((await page.locator('#guide-tbcl-detail').innerText()).length>20);
 await noOverflow(page);
 }
 await page.locator('[data-guide-view="howto"]').click();
 assert.equal(await page.locator('#guide-howto svg').count(),1);
 await page.locator('[data-guide-role="student"]').click();
 await page.locator('[data-guide-unit="study"]').click();
 assert.equal(await page.locator('#guide-unit-study').count(),1);
 await noOverflow(page);
 assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);
 console.log('PASS design principles '+viewport.width+'px, all 12 stage controls, help intact, no overflow or backend writes');
 await page.close();
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
