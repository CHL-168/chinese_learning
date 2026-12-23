// Run: node --test huayu-tongtongtong/site-ui-language.test.cjs
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'site-ui-language.js'),'utf8');
const expected={'zh-Hant':'登入',en:'Sign in',vi:'Đăng nhập',id:'Masuk',ja:'ログイン'};
const dict=JSON.parse(source.match(/const messages = ([\s\S]*?);\n  const supported/)[1]);
test('locale switches localize only marked text; persist, reload and ignore unknown languages',()=>{
 let storage=null,listener,observe;
 const node=(key,text)=>({dataset:key?{uiKey:key}:{},textContent:text,childElementCount:0,lang:'',querySelectorAll:()=>[],matches:()=>Boolean(key),nodeType:1});
 const login=node('login','登入'), word=node(null,'臺灣'), option=node(null,'下一題'), stem=node(null,'請確認'), protectedNode=node('teacher','教學內容');protectedNode.childElementCount=1;
 const controls=['myCourses','learnMode','practiceMode','confirmNext','confirmSubmit','forwardOnly','resumeAssessment'].map(k=>node(k,k));
 const nodes=[login,word,option,stem,protectedNode,...controls], picker={value:'',addEventListener:(_,callback)=>listener=callback};
 const doc={readyState:'complete',querySelectorAll:()=>nodes.filter(n=>n.dataset.uiKey),getElementById:id=>id==='aom-interface-language'?picker:id==='app'?{}:null};
 const window={localStorage:{getItem:()=>storage,setItem:(_,v)=>storage=v}};
 const MutationObserver=function(cb){observe=cb;this.observe=()=>{}};
 const run=()=>vm.runInNewContext(source,{document:doc,window,MutationObserver});
 run();
 for(const [lang,label] of Object.entries(expected)){
  picker.value=lang;listener();
  assert.equal(login.textContent,label);assert.equal(login.lang,lang);assert.equal(storage,lang);
  assert.equal(word.textContent,'臺灣');assert.equal(option.textContent,'下一題');assert.equal(stem.textContent,'請確認');assert.equal(protectedNode.textContent,'教學內容');
  for(const control of controls)assert.equal(control.textContent,dict[lang][control.dataset.uiKey]);
 }
 run();assert.equal(picker.value,'ja');
 const added=node('nextQuestion','下一題'),unmarked=node(null,'下一題');observe([{addedNodes:[added,unmarked]}]);assert.equal(added.textContent,'次の問題');assert.equal(unmarked.textContent,'下一題');
 picker.value='xx';listener();assert.equal(storage,'ja');
});
test('all language dictionaries cover every static marked label',()=>{
 for(const file of ['about.html','launch.html']){
  const html=fs.readFileSync(path.join(__dirname,file),'utf8');
  for(const m of html.matchAll(/data-ui-key="([^"]+)"/g))for(const messages of Object.values(dict))assert.equal(typeof messages[m[1]],'string',file+': '+m[1]);
 }
});
