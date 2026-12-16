import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import {test} from 'node:test';

const html=readFileSync(new URL('../launch.html',import.meta.url),'utf8');
const code=name=>html.match(new RegExp('function '+name+'\\(text\\)\\{[^]*?\\n\\}'))?.[0];
const parse=text=>JSON.parse(runInNewContext(code('azureDialogueTurns')+'\n'+code('assessmentDialogueTurns')+'\nJSON.stringify(assessmentDialogueTurns(text))',{text}));

test('Taiwan Mandarin authoring fixture maps distinct voices by role',()=>{
 assert.deepEqual(parse('阿哲（男）：週末要不要去逛夜市？\n小晴（女）：我想先搭捷運。\n阿哲（男）：晚上六點見。\n小晴（女）：好。').map(t=>t.voice),['male','female','male','female']);
});
test('explicit two-man / two-woman scripts are rejected for OpenAI assessment',()=>{
 for (const voice of ['男','女']) assert.throws(()=>parse('阿哲（'+voice+'）：你好。\n小晴（'+voice+'）：早安。'),/一位男聲和一位女聲/);
});
test('existing names and monologue remain compatible',()=>{
 assert.deepEqual(parse('小晴：你好。\n阿哲：早安。').map(t=>t.voice),['female','male']);
 assert.equal(parse('明天的活動改到晚上六點。'),null);
});
