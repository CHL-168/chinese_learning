const assert=require('node:assert/strict');
async function advanceTo(host,target){
 for(let n=0;n<120;n++){
  if(await target.first().isVisible())return;
  const next=host.locator('[data-journey-screen-next]');if(!await next.isVisible()||!await next.isEnabled())break;
  const label=await next.textContent();if(label==='下一小段'||label==='回單元選段'||label==='返回學習')break;
  await next.click();
 }
 throw Error('Target not visible in this study group: '+target);
}
async function checkSource(host,total){
 await host.locator('[data-journey-reference-open]').click();let seen=0;
 while(true){const region=host.locator('[data-journey-source-screen]');seen+=await region.locator('.j-reading li').count();const next=host.locator('[data-journey-screen-next]');if(await next.textContent()==='返回學習')break;await next.click();}
 assert.equal(seen,total);await host.locator('[data-journey-reference-back]').click();
}
async function goHome(host){await host.locator('.j-step-dialog [data-journey-home]').click();}
module.exports={advanceTo,checkSource,goHome};
