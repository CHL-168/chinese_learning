const assert=require('node:assert/strict');
async function advanceTo(host,target){
 for(let n=0;n<120;n++){
  if(await target.first().isVisible())return;
  const next=host.locator('[data-journey-screen-next]');if(!await next.isVisible()||!await next.isEnabled())break;
  const boundary=await next.getAttribute('data-journey-boundary');if(boundary==='block'||boundary==='home')break;
  await next.click();
 }
 throw Error('Target not visible in this study group: '+target);
}
async function checkSource(host,total){
 await host.locator('[data-journey-reference-open]').click();const region=host.locator('[data-journey-source-screen]');assert.equal(await region.locator('.j-reading li').count(),total);await host.locator('[data-journey-reference-back]').click();
}
async function goHome(host){await host.locator('.j-step-dialog [data-journey-home]').click();}
module.exports={advanceTo,checkSource,goHome};
