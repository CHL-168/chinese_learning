'use strict';
const $=s=>document.querySelector(s);
const paths={
  orbit:'<ellipse cx="12" cy="12" rx="11" ry="5" transform="rotate(-36 12 12)"/><circle cx="12" cy="12" r="4"/>',
  book:'<path d="M3 4c3-1 6 0 9 2 3-2 6-3 9-2v14c-3-1-6 0-9 2-3-2-6-3-9-2zM12 6v14"/>',
  compass:'<circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5z"/>',
  rocket:'<path d="M9 15c2-6 6-10 12-12 0 6-4 11-10 14zM9 10l-5 1-2 4 6-1m4 3-1 5 4-2 1-5M6 18l-3 3"/><circle cx="16" cy="8" r="1.5"/>',
  arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',chat:'<path d="M3 4h14v10H8l-4 4v-4H3zM18 9h3v10h-3v2l-4-2h-3"/>',
  leaf:'<path d="M20 3C9 3 3 6 4 14c1 8 15 8 16-11ZM4 21 15 9"/>',
  star:'<path d="m12 2 2.6 6.5 7 .6-5.3 4.7 1.6 6.8-5.9-3.7-6 3.7 1.7-6.8L2.4 9l7-.6z"/>',
  audio:'<path d="M3 9h4l5-4v14l-5-4H3zM15 8q4 4 0 8m3-11q7 7 0 14"/>'
};
const icon=name=>'<svg aria-hidden="true" class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+paths[name]+'</svg>';
document.querySelectorAll('[data-icon]').forEach(i=>i.outerHTML=icon(i.dataset.icon));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function sky(el,seed,hero=false){
  let n=seed;const ran=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
  const w=hero?1150:300,h=hero?340:220;let stars='';
  for(let j=0;j<(hero?230:76);j++){
    const x=ran()*w,y=ran()*h,r=ran()*1.05+.23;
    stars+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+(j%4?'#ffedce':'#d4e4ed')+'" opacity="'+(.24+ran()*.60)+'"/>';
    if(j%19===0){const l=2.5+ran()*2.2;stars+='<path d="M'+(x-l)+' '+y+'h'+2*l+'M'+x+' '+(y-l)+'v'+2*l+'" stroke="#ffe1b1" opacity=".8" stroke-width=".7"/>';}
  }
  const orbits=hero?'<g fill="none" stroke="#dabb93" stroke-width=".8"><ellipse cx="860" cy="205" rx="255" ry="77" transform="rotate(-18 860 205)" opacity=".42" stroke-dasharray="3 5"/><ellipse cx="833" cy="191" rx="284" ry="93" transform="rotate(-18 833 191)" opacity=".24"/><ellipse cx="846" cy="186" rx="404" ry="157" transform="rotate(-19 846 186)" opacity=".18"/></g><g transform="translate(1052 65) rotate(-19)"><circle r="17" fill="url(#sat)"/><ellipse rx="30" ry="5.4" fill="none" stroke="#cfb38e" stroke-width="3"/></g><g opacity=".74" transform="translate(625 91)"><circle r="8" fill="url(#sat)"/></g><path d="m571 235 32 -15 30 8 25 -27" fill="none" stroke="#e4c59c" opacity=".35"/><g fill="#f0d7b1"><circle cx="571" cy="235" r="2"/><circle cx="603" cy="220" r="1.6"/><circle cx="633" cy="228" r="2"/><circle cx="658" cy="201" r="1.6"/></g>':'<ellipse cx="148" cy="125" rx="138" ry="48" transform="rotate(-17 148 125)" stroke="#f7d9a5" stroke-width="1" fill="none" stroke-dasharray="2 5" opacity=".32"/>';
  el.innerHTML='<svg viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="sat" x2="1" y2=".7" gradientUnits="objectBoundingBox"><stop stop-color="#e2bd94"/><stop offset="1" stop-color="#806069"/></linearGradient></defs>'+stars+orbits+'</svg>';
}
const modules=LESSON.planets;
const datasets=[LESSON.reading,LESSON.dialogue,LESSON.words,LESSON.patterns,LESSON.quiz];
const descriptions=['山本良介的留學生活　｜　教材 pp. 213–215','美心與可欣的對話　｜　教材 pp. 201–204','對話與短文生詞　｜　教材 pp. 205–207、216–217','本課語法、例句與練習','選詞重疊填空　｜　教材 pp. 218–219'];
const preview=modules.map(p=>p.short);
function theme(el,p){for(const k of ['accent','space','cloud'])el.style.setProperty('--'+k,p[k]);}
const key='mandarin-atlas:'+LESSON.id;
let record={done:[],steps:[0,0,0,0,0],lights:0};
try{const o=JSON.parse(localStorage.getItem(key));if(o&&Array.isArray(o.done)&&Array.isArray(o.steps)){
  record.done=[...new Set(o.done.filter(i=>Number.isInteger(i)&&i>=0&&i<5))];
  record.steps=datasets.map((d,i)=>Math.max(0,Math.min(d.length-1,Number.isInteger(o.steps[i])?o.steps[i]:0)));
  record.lights=Math.max(0,Math.min(LESSON.quiz.length,Number.isInteger(o.lights)?o.lights:0));
}}catch{}
let station=0,step=0,pinyin=false,english=false,flipped=false,solved=false,lastInvoker=null,launchTimer=0;
const moduleDialog=$('#module'),util=$('#utility');
function save(){try{localStorage.setItem(key,JSON.stringify(record));}catch{}updateProgress();}
function updateProgress(){
  $('#progressNum').textContent=record.done.length+' / 5';$('#segments').innerHTML=modules.map((_,i)=>'<span class="'+(record.done.includes(i)?'on':'')+'"></span>').join('');
  document.querySelectorAll('.tag').forEach((e,i)=>e.textContent=(record.done.includes(i)?'✓ ':'')+'ST–0'+(i+1));AtlasScene.light(Math.round(record.lights*5/LESSON.quiz.length));
}
function stopAudio(){
  const audio=$('#recording audio');if(audio)audio.pause();
}
function showRecording(){
  const box=$('#recording');
  const section=station===2?LESSON.words[step].section:null;
  const kind=station===0?'reading':station===1?'dialogue':station===2?section+'Words':null;
  if(box.dataset.track===kind)return;
  stopAudio();box.replaceChildren();box.dataset.track=kind||'';
  if(!kind)return;
  const names={reading:'短文全文',dialogue:'完整對話',dialogueWords:'對話生詞全組',readingWords:'短文生詞全組'};
  const label=document.createElement('label');label.htmlFor='bookAudio';label.textContent='教材錄音 · '+names[kind];
  const audio=document.createElement('audio');audio.id='bookAudio';audio.controls=true;audio.preload='none';
  audio.src='../audio/'+LESSON.tracks[kind];
  audio.onerror=()=>{$('#notice').textContent='教材錄音暫時無法載入，請稍後重試。';};box.append(label,audio);
}
const nodePositions=[[18,29],[67,20],[82,56],[59,80],[20,75],[50,49]];
const nodeViews=[];
function createMapNode(i){
  const hub=i===5,p=modules[i],node=document.createElement('button');
  node.className='map-node'+(hub?' hub':'');if(p)theme(node,p);
  node.style.setProperty('--x',nodePositions[i][0]+'%');node.style.setProperty('--y',nodePositions[i][1]+'%');
  node.setAttribute('aria-label',hub?'中央星港，啟程探索':p.name+'，'+p.kind);
  node.innerHTML='<span class="map-model"></span><span class="map-label"><b>'+ (hub?'中央星港':p.name)+'</b><small>'+(hub?'啟程':p.kind)+'</small></span>';
  $('#mapNodes').append(node);node.onclick=hub?()=>depart(node):()=>openStation(i,node);
  node.onpointerenter=node.onfocus=()=>AtlasScene.hover(nodeViews[i].view,true);
  node.onpointerleave=node.onblur=()=>AtlasScene.hover(nodeViews[i].view,false);
  return node.querySelector('.map-model');
}
function setView(map){
  $('#panorama').hidden=!map;$('#hero').hidden=map;$('.catalog').hidden=map;
  $('#panoramaTab').setAttribute('aria-pressed',String(map));$('#cardsTab').setAttribute('aria-pressed',String(!map));
  nodeViews.forEach(({view,home,mapSlot})=>(map?mapSlot:home).append(view));
  window.dispatchEvent(new Event('resize'));
}
function boot(){
  $('#lessonName').textContent=LESSON.title;sky($('.hero-sky'),612,true);AtlasScene.add($('.hero-view'),5);
  modules.forEach((p,i)=>{
    const b=document.createElement('button');b.className='card';theme(b,p);
    b.setAttribute('aria-label',p.name+'，'+p.kind+'。'+p.short);
    b.innerHTML='<div class="illustration"><div class="sky"></div><div class="thumb model-view"></div><span class="tag"></span><span class="preview">'+esc(preview[i])+'</span></div><div class="card-body"><span class="category">'+icon(p.icon)+p.kind+'</span><span class="card-arrow">'+icon('arrow')+'</span><h3>'+p.name+'</h3><small>'+p.short+'</small></div>';
    $('#cards').append(b);sky(b.querySelector('.sky'),330+i);const view=b.querySelector('.thumb');AtlasScene.add(view,i);
    b.onpointerenter=b.onfocus=()=>AtlasScene.hover(view,true);b.onpointerleave=b.onblur=()=>AtlasScene.hover(view,false);
    b.onclick=()=>openStation(i,b);
    nodeViews[i]={view,home:view.parentElement,mapSlot:createMapNode(i)};
  });
  const view=$('.hero-view');nodeViews[5]={view,home:$('#hero'),mapSlot:createMapNode(5)};
  sky($('.map-sky'),109,true);$('#panoramaTab').onclick=()=>setView(true);$('#cardsTab').onclick=()=>setView(false);
  setView(true);updateProgress();
}
function openStation(i,from){
  clearTimeout(launchTimer);$('#launch').disabled=false;stopAudio();if(util.open)util.close();
  if(!moduleDialog.open)lastInvoker=from;station=i;step=record.steps[i];flipped=false;solved=false;
  const p=modules[i];theme($('#planetAside'),p);sky($('#planetAside .sky'),968+i);
  $('#stationTag').textContent='STATION / 0'+(i+1);$('#moduleTitle').textContent=p.name;$('#moduleKind').textContent=LESSON.title+'　／　'+p.kind;$('#moduleDesc').textContent=descriptions[i];
  if(!moduleDialog.open)moduleDialog.showModal();const model=$('#focusModel');AtlasScene.remove(model);AtlasScene.add(model,i,true);
  render();moduleDialog.querySelector('.module-body').scrollTop=0;moduleDialog.scrollTop=0;moduleDialog.querySelector('.close').focus({preventScroll:true});
}
moduleDialog.addEventListener('close',()=>{stopAudio();AtlasScene.remove($('#focusModel'));lastInvoker?.focus({preventScroll:true});});
function changeStep(n){step=n;record.steps[station]=n;flipped=false;solved=false;save();render();}
function complete(){
  if(!record.done.includes(station))record.done.push(station);save();
  if(station===4){moduleDialog.close();openLog();}else openStation(station+1,lastInvoker);
}
const makeButton=(text,cls,fn)=>{const b=document.createElement('button');b.className=cls;b.textContent=text;b.onclick=fn;return b;};
function toggle(name,val,fn){const b=makeButton(name,'pill',fn);b.setAttribute('aria-pressed',val);$('#tools').append(b);}
function render(){
  const list=datasets[station],item=list[step],last=step===list.length-1,tools=$('#tools'),body=$('#content'),actions=$('#actions');
  tools.replaceChildren();body.replaceChildren();actions.replaceChildren();$('#notice').textContent='';
  if(station<3){toggle('拼音',pinyin,()=>{pinyin=!pinyin;render();});toggle('英譯',english,()=>{english=!english;render();});}
  showRecording();
  if(station===2||station===3){
    const jump=document.createElement('select');jump.className='jump';jump.setAttribute('aria-label',station===2?'選擇生詞':'選擇語法');
    list.forEach((x,k)=>{const o=document.createElement('option');o.value=k;o.textContent=(k+1)+' · '+(station===2?x.zh:x.form);o.selected=k===step;jump.append(o);});
    jump.onchange=()=>changeStep(Number(jump.value));tools.append(jump);
  }
  const wrap=document.createElement('div');wrap.className='sheet';body.append(wrap);
  const units=['段落','對話','詞卡','句型','挑戰'];wrap.innerHTML='<div class="meta">'+units[station]+' &nbsp; '+(step+1)+' / '+list.length+'</div>';
  if(station<3){
    const card=document.createElement('div');card.className=station===2?'flash':'text-line';wrap.append(card);
    if(station===2)card.insertAdjacentHTML('beforeend','<div class="meta">'+(item.section==='dialogue'?'對話生詞':'短文生詞')+' · '+esc(item.pos)+'</div>');
    if(item.who){const who=document.createElement('b');who.className='category';who.textContent=item.who;card.append(who);}
    const title=document.createElement(station===2?'strong':'p');title.textContent=item.zh;card.append(title);
    if(pinyin)card.insertAdjacentHTML('beforeend','<div class="phonetic" lang="zh-Latn">'+esc(item.py)+'</div>');
    if(english||(station===2&&flipped))card.insertAdjacentHTML('beforeend','<div class="translation" lang="en">'+esc(item.en)+'</div>');
    if(station===2&&flipped&&item.example)card.insertAdjacentHTML('beforeend','<p>例句　'+esc(item.example)+'</p>');
    if(station===2){const flip=makeButton(flipped?'收起詞卡':'翻看詞卡','pill',()=>{flipped=!flipped;render();});wrap.append(flip);}
    if(station<2){
      const questions=LESSON.discussion[station===0?'reading':'dialogue'];
      wrap.insertAdjacentHTML('beforeend','<details><summary>教材問題與討論 · '+(station===0?'p. 214':'p. 202')+'</summary><ol>'+questions.map(q=>'<li>'+esc(q)+'</li>').join('')+'</ol></details>');
    }
  }else if(station===3){
    wrap.insertAdjacentHTML('beforeend','<h3>'+esc(item.form)+'</h3><small class="meta">'+esc(item.page)+'</small><p>'+esc(item.structure)+'</p>');
    for(const example of item.examples)wrap.insertAdjacentHTML('beforeend','<p class="full-line">'+esc(example)+'</p>');
    const details=document.createElement('details');details.innerHTML='<summary>教材練習（'+item.exercises.length+' 題）</summary>';
    item.exercises.forEach((ex,j)=>{
      const row=document.createElement('div');row.className='exercise';
      const field=document.createElement('input');field.placeholder='寫下你的答案';field.setAttribute('aria-label','第 '+(j+1)+' 題答案');
      const fieldKey=key+':grammar:'+step+':'+j;
      try{field.value=localStorage.getItem(fieldKey)||'';}catch{}
      field.oninput=()=>{try{localStorage.setItem(fieldKey,field.value);}catch{}};
      row.append(ex.q,field);
      row.insertAdjacentHTML('beforeend','<details><summary>查看原站參考作答</summary>'+esc(ex.sample)+'</details>');details.append(row);
    });wrap.append(details);
  }else{
    wrap.insertAdjacentHTML('beforeend',constellation(record.lights)+'<div class="hint">'+esc(LESSON.wordBank)+'</div><h3>'+esc(item.q)+'</h3>');
    item.options.forEach((s,j)=>{const b=makeButton(s,'option',()=>{
      const right=j===item.answer;$('#notice').textContent=right?'答對了！'+item.q.replace(/＿+/,s):'再試一次，選出適合空格的重疊形式。';
      if(right){solved=true;b.classList.add('correct');for(const x of wrap.querySelectorAll('.option'))x.disabled=true;record.lights=Math.max(record.lights,step+1);save();wrap.querySelector('svg').outerHTML=constellation(record.lights);actions.querySelector('.primary').disabled=false;}else b.disabled=true;
    });wrap.append(b);});
  }
  const previous=makeButton(step?'← 上一'+(['段','句','張','題','題'][station]):'← 返回星港','secondary',()=>step?changeStep(step-1):moduleDialog.close());actions.append(previous);
  const next=makeButton(last?(station===4?'完成航程 · 查看紀錄':'完成本站 · 前往下一站'):'下一'+['段','句','張','題','題'][station]+' →','primary',()=>last?complete():changeStep(step+1));
  next.disabled=station===4&&!solved;actions.append(next);
}
function constellation(n){const pts=[[10,44],[63,14],[119,39],[179,13],[238,40]];return '<svg aria-label="已點亮 '+n+' / '+LESSON.quiz.length+' 段星座" role="img" class="constellation" viewBox="0 0 250 60">'+pts.map(([x,y],i)=> (i?'<path d="M'+pts[i-1].join(' ')+' L'+x+' '+y+'" stroke="'+(i<=n?'#f4cb83':'#636b7b')+'" stroke-width="2" '+(i<=n?'':'stroke-dasharray="3 5"')+'/>':'')+'<circle cx="'+x+'" cy="'+y+'" r="'+(i<=n?4:2.8)+'" fill="'+(i<=n?'#ffe5a7':'#99a0af')+'"/>').join('')+'</svg>';}
function utility(title,html){$('#utilityTitle').textContent=title;$('#utilityContent').innerHTML=html;util.showModal();}
function openLog(){
  utility('航行紀錄','<p>'+esc(LESSON.title)+'　·　已完成 '+record.done.length+' / 5 站</p>');
  modules.forEach((p,i)=>{const b=makeButton('','log-row',()=>openStation(i,$('#logNav')));b.innerHTML='<span>'+icon(p.icon)+'　'+p.name+'</span><small>'+(record.done.includes(i)?'已完成 ✓':'前往探索 →')+'</small>';$('#utilityContent').append(b);});
}
document.querySelectorAll('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
for(const d of [moduleDialog,util])d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}});
function depart(from){
  const i=modules.findIndex((_,j)=>!record.done.includes(j));clearTimeout(launchTimer);
  AtlasScene.launch();launchTimer=setTimeout(()=>openStation(i<0?0:i,from),AtlasScene.motion?480:0);
}
$('#launch').onclick=()=>depart($('#launch'));
$('#homeNav').onclick=()=>window.scrollTo({top:0,behavior:AtlasScene.motion?'smooth':'instant'});$('#logNav').onclick=openLog;
$('#guide').onclick=()=>utility('探索指南','<p>在全景星圖選擇一顆星球，或點中央星港，前往第一個尚未完成的單元。「星球卡片」提供另一種選站方式。</p><p>教材取自《時代華語 2》第 9 課〈你怕考試嗎？〉。短文、對話與生詞可播放教材錄音。句型站可對照教材例句練習，評量站每答對一題便點亮一段星座。</p><p>拖曳星球或按左右鍵環視。學習進度儲存在目前瀏覽器。</p><p><a href="../" target="_blank" rel="noopener">開啟原教材網站 ↗</a></p>');
boot();
