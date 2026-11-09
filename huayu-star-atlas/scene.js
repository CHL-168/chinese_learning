// One WebGL context renders the visible dioramas into responsive canvas viewports.
const AtlasScene = (() => {
  const T = window.THREE;
  if(T) T.ColorManagement.legacyMode = false;
  const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer, frame = 0, previous = 0, flightStart = -10000, beacon = 0;
  const views = new Map(), materials = new Map(), geometries = new Map();
  const colors = ['#c8996f','#81aaa9','#88a17a','#bea068','#a293aa','#c79d76'];
  const seedRandom = seed => () => ((seed = (Math.imul(1664525,seed)+1013904223)>>>0) / 4294967296);
  const geo = (key, create) => { if(!geometries.has(key)) geometries.set(key,create()); return geometries.get(key); };
  const mat = (color, metal=0) => {
    const key = color+metal;
    if(!materials.has(key)) materials.set(key,new T.MeshStandardMaterial({color,roughness:metal?.46:.84,metalness:metal,flatShading:false}));
    return materials.get(key);
  };
  function put(parent,geometry,material,x=0,y=0,z=0) {
    const m=new T.Mesh(geometry, typeof material==='string'?mat(material):material);
    m.position.set(x,y,z);parent.add(m);return m;
  }
  function group(parent,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;}
  function box(p,c,x,y,z,w,h,d){const m=put(p,geo('box',()=>new T.BoxGeometry()),c,x,y,z);m.scale.set(w,h,d);return m;}
  function ball(p,c,x,y,z,w,h=w,d=w){const m=put(p,geo('ball',()=>new T.SphereGeometry(1,28,18)),c,x,y,z);m.scale.set(w,h,d);return m;}
  function cyl(p,c,x,y,z,top,bottom,h,n=28){return put(p,geo(['c',top,bottom,h,n].join(),()=>new T.CylinderGeometry(top,bottom,h,n)),c,x,y,z);}
  function ring(p,c,x,y,z,r,t){return put(p,geo(['r',r,t].join(),()=>new T.TorusGeometry(r,t,7,64)),c,x,y,z);}
  function hoop(p,c,y,r,t){const m=ring(p,c,0,y,0,r,t);m.rotation.x=Math.PI/2;return m;}
  function rod(p,c,a,b,r=.035){
    const av=new T.Vector3(...a),bv=new T.Vector3(...b),v=bv.clone().sub(av);
    const o=cyl(p,c,0,0,0,r,r,v.length(),9);o.position.copy(av.add(bv).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o;
  }
  function label(p,word,x,y,z,size,background,ink='#fff1bd'){
    const c=document.createElement('canvas');c.width=256;c.height=128;const ctx=c.getContext('2d');
    if(background){ctx.fillStyle=background;ctx.fillRect(4,4,248,120);ctx.strokeStyle=ink;ctx.lineWidth=4;ctx.strokeRect(10,10,236,108);}
    ctx.fillStyle=ink;ctx.font='bold 78px "Songti TC",serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(word,128,70);
    const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;
    const m=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthWrite:false}));m.scale.set(size,size/2,1);m.position.set(x,y,z);p.add(m);return m;
  }
  function asteroid(p,id){
    const rand=seedRandom(215+id),g=new T.IcosahedronGeometry(1,3),pos=g.attributes.position, rgb=[];
    const palette=new T.Color(colors[id]),shade=new T.Color();
    for(let i=0;i<pos.count;i+=3){
      const y=pos.getY(i);shade.copy(palette).multiplyScalar(.70+rand()*.30+Math.max(0,y)*.3);
      for(let j=i;j<i+3;j++){const x=pos.getX(j),a=pos.getY(j),z=pos.getZ(j);
        const noise=1+.049*Math.sin(9*x+2*z)*Math.cos(6*z-3*a)+.044*Math.cos(5*x+7*a);
        pos.setXYZ(j,x*1.68*noise,Math.min(.18,a*1.25)*noise-.32,z*1.47*noise);
        rgb.push(shade.r,shade.g,shade.b);
      }
    }
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();
    put(p,g,new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.95}));
    // Coloured mineral outcrops and small satellites break the planet silhouette.
    for(let i=0;i<24;i++){
      const angle=rand()*Math.PI*2,rad=1.26+rand()*.24;const s=.045+rand()*.13;
      const rock=put(p,geo('rock',()=>new T.IcosahedronGeometry(1)),i%4===0?'#dfbb88':colors[id],rad*Math.cos(angle),-.14,rad*.83*Math.sin(angle));rock.scale.set(s*1.5,s,s);rock.rotation.z=rand()*2;
    }
    for(let i=0;i<4;i++){
      const a=rand()*6.28,s=.055+rand()*.08;const m=put(p,geo('rock',()=>new T.IcosahedronGeometry(1)),colors[id],Math.cos(a)*(1.9+i*.12),-.53-i*.16,Math.sin(a)*1.2);m.scale.setScalar(s);
    }
  }
  const brass='#c79551', cream='#eddbb0',coral='#b65845',teal='#568b8c',dark='#3b4857';
  function observatory(p,x,z,s,roof){
    const g=group(p,x,-.1,z);g.scale.setScalar(s);
    cyl(g,brass,0,.08,0,.63,.68,.16);cyl(g,cream,0,.44,0,.54,.59,.66);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;const pane=box(g,i%3===0?'#f6cc7f':'#466d74',.552*Math.sin(a),.45,.552*Math.cos(a),.135,.30,.025);pane.rotation.y=a;
    }
    cyl(g,brass,0,.81,0,.62,.62,.12);ball(g,roof,0,.84,0,.57,.5,.57);
    for(let i=0;i<4;i++){const band=ring(g,brass,0,.84,0,.57,.014);band.scale.y=.87;band.rotation.y=i*Math.PI/4;}
    cyl(g,brass,0,1.43,0,.025,.065,.38);ball(g,'#ffdc8e',0,1.65,0,.075);
  }
  function rocket(p){
    const g=group(p);const profile=[[.21,0],[.36,.13],[.49,.54],[.52,.94],[.47,1.38],[.31,1.82],[.15,2.12],[.025,2.30]];
    put(g,new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),48),cream);
    cyl(g,coral,0,2.075,0,.026,.323,.48);cyl(g,coral,0,.23,0,.428,.365,.17);
    cyl(g,dark,0,-.015,0,.22,.29,.18);hoop(g,brass,.43,.458,.036);hoop(g,brass,1.55,.41,.022);
    for(let i=0;i<3;i++){
      const wing=new T.Shape();wing.moveTo(.28,.83);wing.quadraticCurveTo(.80,.57,.84,-.2);wing.lineTo(.57,-.10);wing.lineTo(.36,.18);wing.closePath();
      const fin=put(g,new T.ExtrudeGeometry(wing,{depth:.075,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.035,bevelThickness:.03}),coral);fin.rotation.y=i*2*Math.PI/3;
    }
    const port=group(g,0,1.15,.49);ball(port,'#345b70',0,0,0,.203,.203,.06);ring(port,brass,0,0,.035,.209,.044);ball(port,'#a4d9d7',-.055,.055,.055,.057,.048,.016);
    for(let i=0;i<10;i++){const a=i*.628;ball(port,cream,.207*Math.cos(a),.207*Math.sin(a),.07,.014);}
    return g;
  }
  function tree(p,x,z,s){
    const g=group(p,x,-.10,z);g.scale.setScalar(s);cyl(g,'#74513b',0,.28,0,.075,.12,.65,9);
    for(let i=0;i<3;i++){const leaf=put(g,geo('crown',()=>new T.IcosahedronGeometry(1,1)),['#628679','#4e796d','#80a08a'][i],(i-1)*.11,.72+i*.19,.06*i);leaf.scale.set(.34-i*.045,.42-i*.045,.31-i*.035);}
  }
  function book(p,x,y,z,w,d,color,twist=0){
    const g=group(p,x,y,z);g.rotation.y=twist;box(g,color,0,0,0,w+.065,.07,d+.055);
    box(g,'#ddc89d',0,.115,0,w,.17,d);
    for(let k=0;k<3;k++)box(g,'#b69d78',.01,.065+k*.042,d/2+.002,w*.93,.008,.008);
    box(g,color,0,.229,0,w+.065,.065,d+.055);box(g,color,-w*.49,.11,0,.09,.22,d+.06);
    for(const a of [-.31,.30])box(g,brass,-w*.50,.13,d*a,.12,.23,.045);
    return g;
  }
  function archive(p,anim){
    book(p,-.25,0,0,1.65,1.13,'#704945',-.2);book(p,-.13,.28,.08,1.4,.91,'#527476',.18);
    const open=group(p,-.04,.61,.1);open.rotation.y=.1;
    for(const side of [-1,1]){const pg=group(open,side*.43,0,0);pg.rotation.z=side*.17;
      box(pg,'#865c42',0,0,0,.90,.09,1.02);box(pg,'#f9e6bb',0,.075,0,.84,.11,.97);
      for(let i=0;i<7;i++)box(pg,'#9a7b58',0,.133,-.34+i*.103,.55-(i%3)*.06,.008,.013);
    }
    for(let i=0;i<3;i++){const b=book(p,-.75+i*.32,.48,-.58,.83,.58,['#915647','#688176','#ab8249'][i]);b.rotation.z=1.36+i*.14;}
    const sc=group(p,.91,.12,.50);for(const x of [-.23,.23]){const roll=cyl(sc,'#f2cf89',x,0,0,.1,.1,.57);roll.rotation.x=Math.PI/2;}box(sc,cream,0,-.015,0,.47,.055,.5);
    ['文','字','書'].forEach((k,i)=>anim.push({type:'float',mesh:label(p,k,-.85+i*.8,1.26+.22*(i%2),-.43,.55),phase:i}));
  }
  function dialogue(p,anim){
    observatory(p,-.78,-.18,.93,'#7ab6ae');observatory(p,.85,-.34,.80,'#7fa3af');
    for(let k=0;k<3;k++){
      const points=[];for(let i=0;i<=36;i++){const x=i/36;points.push(new T.Vector3(-.78+1.63*x,.68+Math.sin(x*Math.PI)*(.44+k*.12),-.24+.08*k));}
      put(p,new T.TubeGeometry(new T.CatmullRomCurve3(points),36,.015,6,false),'#f9d590');
    }
    cyl(p,'#b78657',.12,.25,.63,.39,.39,.09);cyl(p,brass,.12,.08,.63,.06,.1,.31);
    ball(p,'#87aba7',.12,.38,.6,.13,.09,.10);cyl(p,cream,.03,.35,.83,.047,.039,.06);
    for(let i=0;i<2;i++)anim.push({type:'float',mesh:label(p,['你好','請問'][i],-.73+i*1.55,1.52+i*.13,-.1,.65,'#41777c'),phase:i});
  }
  function garden(p,anim){
    tree(p,-.88,-.44,1.25);tree(p,.92,-.46,.80);
    cyl(p,'#8e503c',0,.08,.17,.36,.24,.43,18);cyl(p,'#b97154',0,.27,.17,.395,.395,.09,18);
    rod(p,'#4f794f',[0,.30,.17],[.04,1.29,.15],.04);
    for(const [x,y] of [[.13,.73],[-.13,.96]]){const leaf=ball(p,'#5a895f',x,y,.17,.19,.058,.085);leaf.rotation.z=Math.sign(x)*.52;}
    for(let i=0;i<12;i++){const a=i*2.4,r=.19*(1-i/18);const petal=ball(p,['#bd554f','#dc786c','#c45c55'][i%3],.04+r*Math.cos(a),1.27+i*.016,.15+r*Math.sin(a),.17,.13,.11);petal.rotation.y=-a;}
    for(let i=0;i<5;i++){const x=-1+i*.46,z=.56+.18*Math.cos(i*2);if(Math.abs(x)<.25)continue;rod(p,'#477358',[x,-.1,z],[x,.24,z],.018);ball(p,'#e9bf77',x,.25,z,.087,.06,.08);}
    for(let i=0;i<2;i++){const g=group(p,.52+i*.30,.04,.65-i*.14);g.rotation.y=.2;box(g,['#bd916a','#94a27c'][i],0,0,0,.29,.31,.27);label(g,['艹','木'][i],0,.02,.16,.34);}
    anim.push({type:'float',mesh:label(p,'玫瑰',.03,1.86,.12,.78,'#56705a'),phase:1});
    label(p,'樹',-.98,1.53,-.45,.48,'#566d58');
    const bird=group(p,.95,.75,.06);ball(bird,'#e4bb71',0,0,0,.15,.11,.09);ball(bird,'#efcc87',.12,.08,0,.08);ball(bird,dark,.15,.10,.058,.015);rod(bird,brass,[.19,.07,0],[.29,.07,0],.025);
  }
  function gear(p,x,y,z,r,color,n){
    const g=group(p,x,y,z);ring(g,color,0,0,0,r*.76,r*.14);ring(g,cream,0,0,0,r*.22,r*.06);
    for(let i=0;i<n;i++){
      const a=i*2*Math.PI/n,m=box(g,color,r*.89*Math.sin(a),r*.89*Math.cos(a),0,r*.21,r*.22,r*.22);m.rotation.z=-a;
      if(i%2===0)rod(g,color,[0,0,0],[r*.75*Math.sin(a),r*.75*Math.cos(a),0],r*.045);
    }return g;
  }
  function machinery(p,anim){
    for(const [x,y,z,r,c,n] of [[-.49,.72,-.18,.89,brass,16],[.65,.39,.01,.56,'#91a7a0',12],[.15,.12,.47,.38,'#a0684c',10]]) {
      rod(p,dark,[x,-.13,z-.16],[x,y,z-.16],.09);anim.push({type:'gear',mesh:gear(p,x,y,z,r,c,n),phase:x});
    }
    const track=ring(p,'#e5bc79',0,.43,0,1.45,.026);track.rotation.set(1.08,.26,.45);
    ['先','再'].forEach((w,i)=>label(p,w,-.95+i*1.88,.85+i*.24,.14,.47,'#735e42'));
  }
  function lighthouse(p,anim){
    const g=group(p,-.14,-.12,0);
    cyl(g,'#a99782',0,.10,0,.56,.65,.2);
    for(let i=0;i<5;i++){cyl(g,i%2===0?cream:coral,0,.31+i*.275,0,.41-i*.036,.445-i*.036,.28); }
    box(g,'#424e57',0,.37,.40,.16,.37,.05);for(let i=0;i<2;i++)box(g,dark,0,.89+i*.39,.33-i*.045,.10,.16,.045);
    cyl(g,brass,0,1.64,0,.48,.46,.10);cyl(g,'#ffda89',0,1.86,0,.265,.265,.38,10);
    for(let i=0;i<8;i++){const a=i*.785;rod(g,brass,[.31*Math.cos(a),1.67,.31*Math.sin(a)],[.31*Math.cos(a),2.05,.31*Math.sin(a)],.024);}
    cyl(g,'#597a7d',0,2.16,0,.02,.47,.30);ball(g,brass,0,2.37,0,.065);
    const beamGroup=group(g,0,1.88,0);const beam=cyl(beamGroup,new T.MeshBasicMaterial({color:'#ffe095',transparent:true,opacity:.16,depthWrite:false}),.86,0,0,.34,.03,1.70);
    beam.rotation.z=-Math.PI/2;anim.push({type:'beacon',mesh:beamGroup,phase:0});
    const constellation=[[-1.24,1.45,-.48],[-.86,1.91,-.67],[.16,2.13,-.72],[.95,1.69,-.49],[1.28,.99,-.3],[.95,.68,.09]];
    constellation.forEach((pt,i)=>{ball(p,'#f6cf8e',...pt,.048);if(i){const link=rod(p,'#f6d18a',constellation[i-1],pt,.014);anim.push({type:'link',mesh:link,phase:i});}});
    tree(p,.94,-.38,.70);
  }
  function port(p,anim){
    const pad=group(p,-.40,-.10,.33);cyl(pad,'#657e80',0,.06,0,.73,.78,.16);cyl(pad,cream,0,.17,0,.65,.73,.08);hoop(pad,brass,.223,.53,.022);
    const ship=rocket(pad);ship.position.set(-.02,.29,0);ship.rotation.z=-.23;ship.rotation.y=.23;ship.scale.setScalar(1.22);anim.push({type:'ship',mesh:ship,phase:0});
    observatory(p,.82,-.23,.98,'#62928e');observatory(p,-1.01,-.62,.55,'#809f9d');
    const deck=group(p,.60,.03,.70);deck.rotation.y=.25;box(deck,'#987852',0,0,0,.99,.12,.42);
    for(let i=0;i<6;i++)box(deck,'#e0c391',-.41+i*.16,.079,0,.12,.04,.39);
    for(const x of [-.43,0,.43]){rod(deck,brass,[x,.07,.21],[x,.36,.21],.02);ball(deck,'#f4d59a',x,.39,.21,.045);}
    rod(deck,brass,[-.43,.32,.21],[.43,.32,.21],.013);
    const mast=group(p,1.13,-.1,.28);rod(mast,brass,[0,0,0],[0,1.4,0],.025);
    const flag=new T.Shape();flag.moveTo(0,0);flag.lineTo(.45,-.08);flag.lineTo(0,-.22);flag.closePath();put(mast,new T.ShapeGeometry(flag),new T.MeshStandardMaterial({color:coral,side:T.DoubleSide}),0,1.36,0);
    tree(p,-1.2,.20,.6);tree(p,.44,-.88,.74);
  }
  const builders=[archive,dialogue,garden,machinery,lighthouse,port];
  function setup(){
    if(renderer)return true;if(!T)return false;
    try{renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:false,powerPreference:'low-power'});renderer.outputEncoding=T.sRGBEncoding;renderer.setClearColor(0,0);return true;}catch{return false;}
  }
  const fallbackViews=new Map();
  let unavailable=false;
  function poster(el,id,detail){
    const layer=document.createElement('div');layer.className='poster-model';el.append(layer);
    layer.style.backgroundImage='url("art/model-'+id+'.png")';
    if(!detail)return;
    const atlas=new Image();let index=0,start=null,origin=0;
    atlas.onload=()=>{layer.classList.add('turntable');layer.style.backgroundImage='url("'+atlas.src+'")';rotate(index);};
    atlas.src='art/turn-'+id+'.webp';
    function rotate(n){index=(n%16+16)%16;layer.style.backgroundPosition=(index%4)*100/3+'% '+Math.floor(index/4)*100/3+'%';}
    el.onpointerdown=e=>{start=e.clientX;origin=index;el.setPointerCapture(e.pointerId);};
    el.onpointermove=e=>{if(start!==null)rotate(origin+Math.round((e.clientX-start)/13));};
    el.onlostpointercapture=el.onpointerup=()=>start=null;
    el.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();rotate(index+(e.key==='ArrowLeft'?-1:1));}};
    fallbackViews.set(el,layer);
  }
  function add(el,id,detail=false){
    if(!el||views.has(el))return;
    if(unavailable||!setup()){unavailable=true;poster(el,id,detail);return;}
    const canvas=document.createElement('canvas');el.append(canvas);const ctx=canvas.getContext('2d');
    const scene=new T.Scene(),root=group(scene),anim=[];asteroid(root,id);builders[id](root,anim);
    if(detail&&motion){
      const visitor=rocket(scene);visitor.scale.setScalar(.22);visitor.rotation.z=-1.02;
      anim.push({type:'arrival',mesh:visitor,start:performance.now()});
    }
    scene.add(new T.HemisphereLight('#fff0d7','#7d7082',1.18));
    const key=new T.DirectionalLight('#fff0cb',1.8);key.position.set(-4,8,6);scene.add(key);
    const rim=new T.DirectionalLight('#ffbd92',.88);rim.position.set(4,3,-4);scene.add(rim);
    const camera=new T.OrthographicCamera(-3,3,2.5,-2.5,.1,60);camera.position.set(2.0,2.55,8);camera.lookAt(0,id===5?.72:.40,0);
    root.rotation.y=id===5?-.27:-.25;
    const v={el,id,canvas,ctx,scene,camera,root,anim,detail,hover:false,angle:0,zoom:detail&&motion?.72:1,dirty:true,visible:true,last:0};
    views.set(el,v);if(observer)observer.observe(el);
    if(detail){
      let grip=null;
      el.onpointerdown=e=>{grip=e.clientX;el.setPointerCapture(e.pointerId);};
      el.onpointermove=e=>{if(grip===null)return;v.angle+=(e.clientX-grip)*.014;grip=e.clientX;v.dirty=true;};
      el.onlostpointercapture=()=>grip=null;el.onpointerup=()=>grip=null;
      el.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();v.angle+=e.key==='ArrowLeft'?-.24:.24;v.dirty=true;}};
    }
    if(!frame)frame=requestAnimationFrame(draw);
  }
  const observer=window.IntersectionObserver?new IntersectionObserver(entries=>{entries.forEach(e=>{const v=views.get(e.target);if(v){v.visible=e.isIntersecting;v.dirty=true;}});}):null;
  function draw(now){
    frame=requestAnimationFrame(draw);if(document.hidden||now-previous<32)return;previous=now;
    const modal=document.querySelector('dialog[open]');for(const v of views.values()){
      if(!v.visible||(!v.detail&&modal)||(!v.el.offsetWidth)||(!v.el.offsetHeight))continue;
      if(!v.dirty&&(!motion||now-v.last<(v.detail||v.hover?32:v.id===5?95:180)))continue;
      const w=v.el.clientWidth,h=v.el.clientHeight,dpr=Math.min(devicePixelRatio,1.7);
      const cw=Math.max(1,Math.round(w*dpr)),ch=Math.max(1,Math.round(h*dpr));
      if(v.canvas.width!==cw||v.canvas.height!==ch){v.canvas.width=cw;v.canvas.height=ch;}
      renderer.setSize(cw,ch,false);const t=now/1000;
      const span=v.id===5?Math.max(4.88,5.1*h/w):Math.max(v.detail?4.95:4.15,4.32*h/w);
      v.camera.top=span/2;v.camera.bottom=-span/2;v.camera.left=-span*w/h/2;v.camera.right=-v.camera.left;
      const target=v.hover?1.13:1;v.zoom+=(target-v.zoom)*(motion?.22:1);
      const age=(now-flightStart)/1000,fly=age>=0&&age<1?Math.sin(age*Math.PI):0;
      v.camera.zoom=v.zoom+(v.id===5?fly*.12:0);v.camera.updateProjectionMatrix();
      v.root.rotation.y=-.24+v.angle+(motion?Math.sin(t*.15+v.id)*.055:0);
      v.root.position.y=motion?Math.sin(t*.65+v.id)*.027:0;
      for(const a of v.anim){
        if(a.type==='float'){if(a.base===undefined)a.base=a.mesh.position.y;a.mesh.position.y=a.base+(motion?Math.sin(t*1.3+a.phase)*.048:0);}
        if(a.type==='arrival'){
          const u=Math.min(1,(now-a.start)/1050);a.mesh.visible=u<1;
          a.mesh.position.set(-2.5+4.9*u,.65+Math.sin(u*Math.PI)*.8+u*.8,1.2-u*1.3);
        }
        if(a.type==='gear')a.mesh.rotation.z=motion?t*.16*Math.sign(a.phase):0;
        if(a.type==='ship'){a.mesh.position.y=.29+fly*1.35;a.mesh.position.x=-.02+fly*.5;}
        if(a.type==='beacon'){a.mesh.visible=beacon>0;a.mesh.rotation.y=motion?t*.8:-.3;}
        if(a.type==='link')a.mesh.visible=a.phase<=beacon;
      }
      renderer.render(v.scene,v.camera);v.ctx.clearRect(0,0,cw,ch);v.ctx.drawImage(renderer.domElement,0,0);v.last=now;v.dirty=false;
    }
  }
  function remove(el){if(fallbackViews.has(el)){fallbackViews.delete(el);el.replaceChildren();}const v=views.get(el);if(!v)return;observer?.unobserve(el);views.delete(el);v.scene.traverse(o=>{if(o.material?.map){o.material.map.dispose();o.material.dispose();}if(o.geometry&&![...geometries.values()].includes(o.geometry))o.geometry.dispose();if(o.material&&!o.material.map&&![...materials.values()].includes(o.material))o.material.dispose();});el.replaceChildren();}
  window.addEventListener('resize',()=>views.forEach(v=>v.dirty=true));
  return {add,remove,hover(el,state){const v=views.get(el);if(v){v.hover=state;v.dirty=true;}},light(n){beacon=n;views.forEach(v=>v.dirty=true);},launch(){flightStart=performance.now();},get motion(){return motion;}};
})();
