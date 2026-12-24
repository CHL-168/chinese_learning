/* Course home presentation only; the server is the authorization boundary. */
(function(root){
 'use strict';
 const UUID=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
 const validId=x=>typeof x==='string'&&UUID.test(x);
 const orderValue=x=>typeof x==='string'&&!Number.isNaN(Date.parse(x))?Date.parse(x):Number.MAX_SAFE_INTEGER;
 function group(items){
  if(!Array.isArray(items))throw Error('未收到課程清單。');
  const classes=new Map(),links=new Set();
  for(const r of items){
   if(!r||!validId(r.link)||!validId(r.unit)||!validId(r.classId)||!['study','exam'].includes(r.kind)||
       (!validId(r.materialId)&&r.materialId!=='unit:'+r.unit)||
       !['not_started','ongoing','done'].includes(r.progress)||links.has(r.link))continue;
   links.add(r.link);
   let c=classes.get(r.classId);
   if(!c){c={id:r.classId,title:String(r.classLabel||'班級'),seat:String(r.seat||''),units:new Map()};classes.set(r.classId,c);}
   let u=c.units.get(r.materialId);
   if(!u){u={id:r.materialId,title:String(r.materialTitle||r.title||'單元'),order:orderValue(r.order),activities:[]};c.units.set(r.materialId,u);}
   u.order=Math.min(u.order,orderValue(r.order));
   u.activities.push({id:r.link,unit:r.unit,kind:r.kind,title:String(r.title||u.title),progress:r.progress,
    attempts:Number.isInteger(r.attempts)&&r.attempts>=0?r.attempts:0,
    latestAttempt:Number.isInteger(r.latestAttempt)&&r.latestAttempt>0?r.latestAttempt:null,
    completedAttempts:Number.isInteger(r.completedAttempts)&&r.completedAttempts>=0?r.completedAttempts:0});
  }
  return Array.from(classes.values()).map(c=>({...c,units:Array.from(c.units.values()).sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id))}));
 }
 const status={not_started:'尚未開始',ongoing:'進行中',done:'已完成'};
 function mount(host,items,{onOpen,focusLink=null}={}){
  const d=host.ownerDocument,make=(tag,txt,cls)=>{const n=d.createElement(tag);if(txt)n.textContent=txt;if(cls)n.className=cls;return n};
  const groups=group(items);host.replaceChildren();
  if(!groups.length){host.append(make('p','目前沒有已開放且可使用的學習活動。請老師確認本班已發放自學或評量。'));return}
  for(const c of groups){
   const classSection=make('section','','course-home-class');
   const title=make('h2',c.title+(c.seat?'｜座號 '+c.seat:''));classSection.append(title);
   const all=c.units.flatMap(u=>u.activities),done=all.filter(a=>a.progress==='done').length;
   const progress=make('progress');progress.max=all.length;progress.value=done;progress.setAttribute('aria-label','活動完成進度');
   classSection.append(make('p','活動完成 '+done+'／'+all.length+'（非能力達成率）','small'),progress);
   const nav=make('nav','','course-home-pager');nav.setAttribute('aria-label','單元導覽');
   const prev=make('button','上一單元'),next=make('button','下一單元'),select=make('select');prev.type=next.type='button';select.setAttribute('aria-label','選擇單元');
   c.units.forEach((u,i)=>{const o=make('option',(i+1)+'｜'+u.title);o.value=String(i);select.append(o);});
   const card=make('section','','course-home-unit');
   const heading=make('h3');heading.tabIndex=-1;card.append(heading);
   const area=make('div','','course-home-activities');card.append(area);
   const chosen=focusLink?c.units.findIndex(u=>u.activities.some(a=>a.id===focusLink)):-1;
   let index=chosen>=0?chosen:Math.max(0,c.units.findIndex(u=>u.activities.some(a=>a.progress!=='done')));
   function draw(focus){
    const u=c.units[index];select.value=String(index);prev.disabled=index===0;next.disabled=index===c.units.length-1;
    heading.textContent='第 '+(index+1)+'／'+c.units.length+' 單元：'+u.title;area.replaceChildren();
    for(const a of u.activities){
     const box=make('article','','course-home-activity');
     box.append(make('h4',(a.kind==='study'?'自學':'評量')+'｜'+a.title),make('p',status[a.progress]+(a.attempts?' · '+a.attempts+' 次紀錄，'+a.completedAttempts+' 次完成':''),'small'));
     const go=make('button',a.progress==='done'?'查看回饋／再次練習':a.progress==='ongoing'?'接續活動':'開始活動','primary');go.type='button';go.dataset.courseLink=a.id;
     go.onclick=()=>onOpen?.(a.id);
     box.append(go);area.append(box);
    }
    if(focus)heading.focus({preventScroll:true});
   }
   prev.onclick=()=>{if(index>0){index--;draw(true)}};next.onclick=()=>{if(index+1<c.units.length){index++;draw(true)}};
   select.onchange=()=>{index=Number(select.value);draw(true)};nav.append(prev,select,next);classSection.append(nav,card);host.append(classSection);draw(false);
  }
 }
 const api={group,mount};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.HuayuCourseHome=api;
})(typeof globalThis==='undefined'?window:globalThis);
