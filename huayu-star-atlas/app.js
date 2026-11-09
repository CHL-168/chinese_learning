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
const descriptions=['閱讀旅人寫下的第一篇星港日記。','聽旅人向點燈人問路，再試著自己說一遍。','翻開詞卡，看詞義與例句，再聽聽它的讀音。','依照提示點選詞塊，把它們送上正確的軌道。','用五個問題回顧這段旅程。每答對一題，點亮一段星座。'];
const preview=[LESSON.reading[0].zh.split('。')[0]+'。',LESSON.dialogue[0].zh,'詞卡預覽　'+LESSON.words[0].zh+' · '+LESSON.words[0].py,'句型預覽　'+LESSON.patterns[0].form,LESSON.quiz[0].q];
function theme(el,p){for(const k of ['accent','space','cloud'])el.style.setProperty('--'+k,p[k]);}
const key='mandarin-atlas:'+LESSON.id;
let record={done:[],steps:[0,0,0,0,0],lights:0};
try{const o=JSON.parse(localStorage.getItem(key));if(o&&Array.isArray(o.done)&&Array.isArray(o.steps)){
  record.done=[...new Set(o.done.filter(i=>Number.isInteger(i)&&i>=0&&i<5))];
  record.steps=datasets.map((d,i)=>Math.max(0,Math.min(d.length-1,Number.isInteger(o.steps[i])?o.steps[i]:0)));
  record.lights=Math.max(0,Math.min(LESSON.quiz.length,Number.isInteger(o.lights)?o.lights:0));
}}catch{}
let station=0,step=0,pinyin=false,english=false,flipped=false,solved=false,chunks=[],player=null,utterance=null,audioToken=0,activeAudio='',lastInvoker=null,launchTimer=0;
const moduleDialog=$('#module'),util=$('#utility');
function save(){try{localStorage.setItem(key,JSON.stringify(record));}catch{}updateProgress();}
function updateProgress(){
  $('#progressNum').textContent=record.done.length+' / 5';$('#segments').innerHTML=modules.map((_,i)=>'<span class="'+(record.done.includes(i)?'on':'')+'"></span>').join('');
  document.querySelectorAll('.tag').forEach((e,i)=>e.textContent=(record.done.includes(i)?'✓ ':'')+'ST–0'+(i+1));AtlasScene.light(record.lights);
}
function stopAudio(){
  audioToken++;if(player){player.pause();player=null;}window.speechSynthesis?.cancel();utterance=null;activeAudio='';
  for(const b of document.querySelectorAll('[data-sound]'))b.innerHTML=icon('audio')+' 朗讀';
}
function listen(line,button){
  const already=activeAudio===line.zh;stopAudio();if(already)return;activeAudio=line.zh;const token=audioToken;
  button.innerHTML=icon('audio')+' 停止';const done=()=>{if(token===audioToken)stopAudio();};
  function synth(){
    if(token!==audioToken)return;const api=window.speechSynthesis;
    if(!api){$('#notice').textContent='此裝置未提供華語朗讀，可開啟拼音輔助閱讀。';done();return;}
    utterance=new SpeechSynthesisUtterance(line.zh);utterance.lang='zh-TW';utterance.rate=.83;
    const voice=api.getVoices().find(v=>/zh[-_]TW/i.test(v.lang))||api.getVoices().find(v=>/^(zh|cmn)([-_]|$)/i.test(v.lang));
    if(voice)utterance.voice=voice;utterance.onend=done;utterance.onerror=()=>{if(token===audioToken){$('#notice').textContent='目前的裝置無法播放華語語音，可開啟拼音閱讀。';done();}};api.speak(utterance);
  }
  if(line.audio){player=new Audio(line.audio);player.onended=done;player.onerror=synth;player.play().catch(()=>{if(player&&!player.error)synth();});}else synth();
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
  });updateProgress();
}
function openStation(i,from){
  clearTimeout(launchTimer);$('#launch').disabled=false;stopAudio();if(util.open)util.close();
  if(!moduleDialog.open)lastInvoker=from;station=i;step=record.steps[i];flipped=false;solved=false;chunks=[];
  const p=modules[i];theme($('#planetAside'),p);sky($('#planetAside .sky'),968+i);
  $('#stationTag').textContent='STATION / 0'+(i+1);$('#moduleTitle').textContent=p.name;$('#moduleKind').textContent=LESSON.title+'　／　'+p.kind;$('#moduleDesc').textContent=descriptions[i];
  if(!moduleDialog.open)moduleDialog.showModal();const model=$('#focusModel');AtlasScene.remove(model);AtlasScene.add(model,i,true);
  render();moduleDialog.querySelector('.module-body').scrollTop=0;moduleDialog.scrollTop=0;moduleDialog.querySelector('.close').focus({preventScroll:true});
}
moduleDialog.addEventListener('close',()=>{stopAudio();AtlasScene.remove($('#focusModel'));lastInvoker?.focus({preventScroll:true});});
function changeStep(n){stopAudio();step=n;record.steps[station]=n;flipped=false;solved=false;chunks=[];save();render();}
function complete(){
  if(!record.done.includes(station))record.done.push(station);save();
  if(station===4){moduleDialog.close();openLog();}else openStation(station+1,lastInvoker);
}
const makeButton=(text,cls,fn)=>{const b=document.createElement('button');b.className=cls;b.textContent=text;b.onclick=fn;return b;};
function toggle(name,val,fn){const b=makeButton(name,'pill',fn);b.setAttribute('aria-pressed',val);$('#tools').append(b);}
function render(){
  const list=datasets[station],item=list[step],last=step===list.length-1,tools=$('#tools'),body=$('#content'),actions=$('#actions');
  tools.replaceChildren();body.replaceChildren();actions.replaceChildren();$('#notice').textContent='';
  if(station<3){toggle('拼音',pinyin,()=>{pinyin=!pinyin;stopAudio();render();});toggle('英譯',english,()=>{english=!english;stopAudio();render();});}
  const wrap=document.createElement('div');wrap.className='sheet';body.append(wrap);
  const units=['段落','對話','詞卡','句型','挑戰'];wrap.innerHTML='<div class="meta">'+units[station]+' &nbsp; '+(step+1)+' / '+list.length+'</div>';
  if(station<3){
    const card=document.createElement('div');card.className=station===2?'flash':'text-line';wrap.append(card);
    if(item.who){const who=document.createElement('b');who.className='category';who.textContent=item.who;card.append(who);}
    const title=document.createElement(station===2?'strong':'p');title.textContent=item.zh;card.append(title);
    if(pinyin)card.insertAdjacentHTML('beforeend','<div class="phonetic" lang="zh-Latn">'+esc(item.py)+'</div>');
    if(english||(station===2&&flipped))card.insertAdjacentHTML('beforeend','<div class="translation" lang="en">'+esc(item.en)+'</div>');
    if(station===2&&flipped)card.insertAdjacentHTML('beforeend','<p>例句　'+esc(item.example)+'</p>');
    if(station===2){const flip=makeButton(flipped?'收起詞卡':'翻看詞義與例句','pill',()=>{flipped=!flipped;stopAudio();render();});wrap.append(flip);}
    const snd=makeButton('朗讀','speak',()=>listen(item,snd));snd.dataset.sound='';snd.innerHTML=icon('audio')+' 朗讀';wrap.append(' ',snd);
  }else if(station===3){
    wrap.insertAdjacentHTML('beforeend','<h3>'+esc(item.form)+'</h3><div class="hint">'+esc(item.meaning)+'</div><p>'+esc(item.prompt)+'</p><div class="answerline" aria-live="polite">'+(chunks.length?chunks.map(k=>esc(item.parts[k])).join(''):'依序點選下方詞塊')+'</div>');
    for(const k of item.order){const b=makeButton(item.parts[k],'chunk',()=>{chunks.push(k);render();});b.disabled=chunks.includes(k)||solved;wrap.append(b);}
    if(chunks.length&&!solved)wrap.append(makeButton('重新排列','pill',()=>{chunks=[];render();}));
    if(chunks.length===item.parts.length){solved=chunks.every((k,j)=>k===j);$('#notice').textContent=solved?'詞塊已對接！'+item.parts.join(''):'再試一次。'+item.meaning;}
  }else{
    const count=record.lights;wrap.insertAdjacentHTML('beforeend',constellation(count)+'<h3>'+esc(item.q)+'</h3>');
    item.options.forEach((s,j)=>{const b=makeButton(s,'option',()=>{
      const right=j===item.answer;$('#notice').textContent=right?'答對了！'+item.why:'再想想，回憶旅人的故事，然後重選一次。';
      if(right){solved=true;b.classList.add('correct');for(const x of wrap.querySelectorAll('.option'))x.disabled=true;record.lights=Math.max(record.lights,step+1);save();wrap.querySelector('svg').outerHTML=constellation(record.lights);actions.querySelector('.primary').disabled=false;}else b.disabled=true;
    });wrap.append(b);});
  }
  const previous=makeButton(step?'← 上一'+(['段','句','張','題','題'][station]):'← 返回星港','secondary',()=>step?changeStep(step-1):moduleDialog.close());actions.append(previous);
  const next=makeButton(last?(station===4?'完成航程 · 查看紀錄':'完成本站 · 前往下一站'):'下一'+['段','句','張','題','題'][station]+' →','primary',()=>last?complete():changeStep(step+1));
  next.disabled=station>=3&&!solved;actions.append(next);
}
function constellation(n){const pts=[[10,44],[43,14],[95,38],[143,13],[193,44],[238,20]];return '<svg aria-label="已點亮 '+n+' / 5 段星座" role="img" class="constellation" viewBox="0 0 250 60">'+pts.map(([x,y],i)=> (i?'<path d="M'+pts[i-1].join(' ')+' L'+x+' '+y+'" stroke="'+(i<=n?'#f4cb83':'#636b7b')+'" stroke-width="2" '+(i<=n?'':'stroke-dasharray="3 5"')+'/>':'')+'<circle cx="'+x+'" cy="'+y+'" r="'+(i<=n?4:2.8)+'" fill="'+(i<=n?'#ffe5a7':'#99a0af')+'"/>').join('')+'</svg>';}
function utility(title,html){$('#utilityTitle').textContent=title;$('#utilityContent').innerHTML=html;util.showModal();}
function openLog(){
  utility('航行紀錄','<p>'+esc(LESSON.title)+'　·　已完成 '+record.done.length+' / 5 站</p>');
  modules.forEach((p,i)=>{const b=makeButton('','log-row',()=>openStation(i,$('#logNav')));b.innerHTML='<span>'+icon(p.icon)+'　'+p.name+'</span><small>'+(record.done.includes(i)?'已完成 ✓':'前往探索 →')+'</small>';$('#utilityContent').append(b);});
}
document.querySelectorAll('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
for(const d of [moduleDialog,util])d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}});
$('#launch').onclick=()=>{const i=modules.findIndex((_,j)=>!record.done.includes(j));AtlasScene.launch();$('#launch').disabled=true;launchTimer=setTimeout(()=>openStation(i<0?0:i,$('#launch')),AtlasScene.motion?480:0);};
$('#homeNav').onclick=()=>window.scrollTo({top:0,behavior:AtlasScene.motion?'smooth':'instant'});$('#logNav').onclick=openLog;
$('#guide').onclick=()=>utility('探索指南','<p>選擇「啟程探索」，飛船會帶你前往第一座尚未完成的星球。也可以在學習星圖直接選站。</p><p>進入星球後，拖曳模型或用左右方向鍵環視。課文、對話與詞卡支援朗讀、拼音和英譯。</p><p>依序完成組句與五道測驗，讓燈塔點亮星座。航行紀錄儲存在目前瀏覽器。</p><p class="hint">本航程採用自編教材〈'+esc(LESSON.title)+'〉。</p>');
boot();
