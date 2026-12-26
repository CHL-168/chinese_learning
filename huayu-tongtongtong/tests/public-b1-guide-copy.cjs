const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),site='https://public-b1-guide.test/',lesson=JSON.parse(fs.readFileSync(path.join(root,'data/guest-b1/lesson.json')));
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webp':'image/webp','.png':'image/png'};
const titles=['教｜一鍵轉化 3P 教學脈絡','學｜隨時啟動情境式自學','評｜精準對標 TBCL 評量','析｜看見教材與習得的落差'];
const bodies=['依序編排詞彙、句型與篇章，無縫銜接呈現、練習與運用。','整合教材示範、語音與即時練習，自主掌控選段與回顧進度。','貼合TOCFL題型設計單元檢核，真實反映學習者能力表現。','追蹤詞彙複現率與形式線索，支持教師依據實證修訂教學。'];
(async()=>{const browser=await chromium.launch({executablePath:process.env.HUAYU_TEST_CHROMIUM||process.env.CHROMIUM||undefined,args:['--no-sandbox']});try{
 for(const viewport of [{width:1440,height:900},{width:820,height:1180},{width:390,height:844}]){
  const page=await browser.newPage({viewport}),errors=[],unexpected=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async r=>{const q=r.request(),u=new URL(q.url());if(u.origin!==new URL(site).origin||q.method()!=='GET'){unexpected.push(q.method()+' '+q.url());return r.abort()}const local=path.join(root,decodeURIComponent(u.pathname.slice(1)));if(!fs.existsSync(local)||!fs.statSync(local).isFile())return r.fulfill({status:404});return r.fulfill({body:fs.readFileSync(local),contentType:mime[path.extname(local)]||'application/octet-stream'});});
  await page.goto(site+'launch.html#guest-demo');await page.locator('#public-b1-guide').click();
  assert.equal(await page.locator('#h').textContent(),'設計理念與使用說明');
  assert.equal(await page.locator('#app h2').textContent(),'從完整教材，到真正做得到的華語溝通');
  const cards=page.locator('#app .public-b1-grid > .demo-card');assert.equal(await cards.count(),4);
  assert.deepEqual(await cards.locator('h3').allTextContents(),titles);assert.deepEqual(await cards.locator('p').allTextContents(),bodies);
  const layout=await cards.evaluateAll(nodes=>({wide:document.documentElement.scrollWidth-innerWidth,cards:nodes.map(c=>{const r=c.getBoundingClientRect(),h=c.querySelector('h3').getBoundingClientRect(),p=c.querySelector('p').getBoundingClientRect();return {inside:r.width>0&&h.left>=r.left&&h.right<=r.right+1&&p.left>=r.left&&p.right<=r.right+1&&p.bottom<=r.bottom+1&&p.top>=h.bottom-1,clipped:c.scrollWidth-c.clientWidth>1};})}));
  assert(layout.wide<=1&&layout.cards.every(c=>c.inside&&!c.clipped),JSON.stringify(layout));
  assert.equal(await page.getByRole('heading',{name:'本課 Can-do 目標',exact:true}).count(),1);
  assert.deepEqual(await page.locator('#app ol li').allTextContents(),lesson.goals);
  const help=page.locator('#app details');assert.equal(await help.locator('summary').textContent(),'使用說明');await help.locator('summary').click();assert(await help.evaluate(x=>x.open));
  assert.equal(await page.locator('#public-b1-return').textContent(),'返回示範總覽');await page.locator('#public-b1-return').click();await page.locator('#public-b1-guide').waitFor();
  assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);console.log('PASS exact public B1 guide copy, '+viewport.width+'px, no clipping/overflow, goals/help/return intact, no external requests');await page.close();
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
