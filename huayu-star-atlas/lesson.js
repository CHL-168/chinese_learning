// All lesson text and assessment keys live here. Optional audio paths are relative to index.html.
// A line has zh, py, en and optionally audio and who. A vocabulary entry also has example.
const LESSON = {
  id:'starport-first-day-v1',title:'星港的第一天',
  planets:[
    {name:'敘事書卷星',kind:'課文',icon:'book',short:'跟著旅人的腳步讀故事',accent:'#e7bd8e',space:'#4b3941',cloud:'#79584c'},
    {name:'迴聲交集星',kind:'對話',icon:'chat',short:'在觀測站開口問路',accent:'#9bcac6',space:'#29444d',cloud:'#426368'},
    {name:'萬物命名星',kind:'詞彙',icon:'leaf',short:'認識花園裡的字與詞',accent:'#b4ca93',space:'#34483f',cloud:'#5c6a4b'},
    {name:'邏輯軌道星',kind:'句型',icon:'orbit',short:'把詞塊組成一句話',accent:'#e4c380',space:'#4b4235',cloud:'#796746'},
    {name:'點燈試煉星',kind:'評量',icon:'star',short:'完成挑戰，點亮星座',accent:'#cfb5db',space:'#40374f',cloud:'#6a526e'}
  ],
  reading:[
    {zh:'今天是我在星港的第一天。我想去花園看玫瑰，可是我不知道怎麼走。',py:'Jīntiān shì wǒ zài xīnggǎng de dì yī tiān. Wǒ xiǎng qù huāyuán kàn méiguī, kěshì wǒ bù zhīdào zěnme zǒu.',en:'It is my first day at the starport. I want to see the roses in the garden, but I don’t know the way.'},
    {zh:'我走進觀測站，問一位點燈人：「請問，花園在哪裡？」他拿出地圖，指了指燈塔。',py:'Wǒ zǒujìn guāncèzhàn, wèn yí wèi diǎndēngrén: “Qǐngwèn, huāyuán zài nǎlǐ?” Tā náchū dìtú, zhǐ le zhǐ dēngtǎ.',en:'I go into the observatory and ask a lamplighter, “Excuse me, where is the garden?” He takes out a map and points to the lighthouse.'},
    {zh:'我先走到燈塔，再向右轉。花園就在燈塔旁邊！我坐在一棵樹下，畫下今天看到的第一朵玫瑰。',py:'Wǒ xiān zǒu dào dēngtǎ, zài xiàng yòu zhuǎn. Huāyuán jiù zài dēngtǎ pángbiān! Wǒ zuò zài yì kē shù xià, huà xià jīntiān kàndào de dì yī duǒ méiguī.',en:'First I walk to the lighthouse, then turn right. The garden is right next to it! I sit under a tree and draw the first rose I see today.'}
  ],
  dialogue:[
    {who:'旅人',zh:'請問，從這裡到花園怎麼走？',py:'Qǐngwèn, cóng zhèlǐ dào huāyuán zěnme zǒu?',en:'Excuse me, how do I get to the garden from here?'},
    {who:'點燈人',zh:'你先走到燈塔，再向右轉。',py:'Nǐ xiān zǒu dào dēngtǎ, zài xiàng yòu zhuǎn.',en:'First walk to the lighthouse, then turn right.'},
    {who:'旅人',zh:'花園在燈塔旁邊嗎？',py:'Huāyuán zài dēngtǎ pángbiān ma?',en:'Is the garden next to the lighthouse?'},
    {who:'點燈人',zh:'對！到了花園，你就會看到一棵大樹。',py:'Duì! Dào le huāyuán, nǐ jiù huì kàndào yì kē dà shù.',en:'Yes! When you get to the garden, you’ll see a big tree.'}
  ],
  words:[
    {zh:'花園',py:'huāyuán',en:'garden',example:'花園裡有很多花。'},
    {zh:'玫瑰',py:'méiguī',en:'rose',example:'我畫了一朵玫瑰。'},
    {zh:'地圖',py:'dìtú',en:'map',example:'請給我看一下地圖。'},
    {zh:'燈塔',py:'dēngtǎ',en:'lighthouse',example:'晚上，燈塔亮了。'},
    {zh:'旁邊',py:'pángbiān',en:'beside, next to',example:'花園在燈塔旁邊。'},
    {zh:'右轉',py:'yòu zhuǎn',en:'turn right',example:'走到燈塔，再向右轉。'}
  ],
  patterns:[
    {form:'先……，再……',meaning:'按先後順序說出兩個動作。',prompt:'告訴旅人去花園的路線。',parts:['我','先','走到燈塔，','再','向右轉。'],order:[3,0,4,1,2]},
    {form:'Ａ 在 Ｂ 旁邊',meaning:'以熟悉的地點為參照，說明位置。',prompt:'以燈塔為參照，說出花園的位置。',parts:['花園','在','燈塔','旁邊。'],order:[2,3,0,1]}
  ],
  quiz:[
    {q:'旅人去花園想做什麼？',options:['看玫瑰','買地圖','修理飛船'],answer:0,why:'課文第一段提到，旅人想去花園看玫瑰。'},
    {q:'向陌生人問路時，哪一句適合開頭？',options:['不用謝。','請問，花園在哪裡？','一路順風！'],answer:1,why:'「請問」可以用來禮貌地開始提問。'},
    {q:'哪個詞表示兩個地點彼此靠近？',options:['右轉','先','旁邊'],answer:2,why:'「旁邊」表示某個人或事物的一側或附近。'},
    {q:'依照點燈人的指示，旅人先做什麼？',options:['向右轉','走到燈塔','畫一朵玫瑰'],answer:1,why:'「先走到燈塔，再向右轉」用「先」標示第一個動作。'},
    {q:'你在花園，看見燈塔就在一旁。哪一句能告訴朋友燈塔的位置？',options:['燈塔在花園旁邊。','我先走到燈塔。','花園裡有玫瑰。'],answer:0,why:'「燈塔在花園旁邊」以花園為參照，說明燈塔的位置。'}
  ]
};
