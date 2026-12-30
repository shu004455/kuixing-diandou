'use strict';
function createGame(platform,atlas,images){
  const g=platform.ctx, ink='#382322',red='#a62820',paper='#fff4d9',C=195;
  const store=platform.read()||{};
  const LIMIT=333, STEP=20;
  let best=Math.min(LIMIT,Math.max(0,Math.floor(Number(store.best)||0))),music=store.music!==false,sound=store.sound!==false,haptic=store.haptic!==false;
  let mode='cover',score=0,t=0,clock=0,phase=.98,angle=.34,scale,H,W,offset,hud,button,bar,base,len,begin,topSafe;
  let drift=0,travel=0,coast=0,impact=0,hits=[],gallery=false,selected=-1,rank,beat,record;
  const clamp=(x,b=1)=>Math.max(0,Math.min(b,x));
  const roles=[0,1,4,3,2]; // sprite sheet indices in order of appearance
  const levels=[0];
  for(let n=20;n<LIMIT;n*=2)levels.push(n);
  const tierAt=n=>levels.filter(bound=>bound<=n).length-1;
  const difficulty=n=>Math.floor(Math.min(n,LIMIT)/STEP);
  const tier=()=>tierAt(score);
  const current=()=>tier()%roles.length;
  const goal=()=>levels[tier()+1]||LIMIT;
  const unlocked=()=>Math.min(roles.length,tierAt(Math.max(score,best))+1);
  // Only a new group of 20 changes the scrolling speed and star size.
  const speed=()=>7.5+.36*difficulty(score);
  const starScale=row=>1-.006*difficulty(row);
  // Tighten collision tolerance without changing star size or brush timing.
  const hitRadius=row=>29.4*starScale(row);
  let entered=0,albumAge=0;
  const titles=['初学点墨','文思泉涌','妙笔生花','金榜题名','魁星点斗','星河入墨'];
  const lines=['阿嚏！笔朝上！','咚！再跳一下！','瞧，笔下开花！','金榜有你名！','看我独占鳌头！','冲呀！就差一点！'];
  // Quantiles of a fixed local simulation. No server or player identities.
  const quantiles=[[0,0],[241,1],[297,2],[388,4],[563,8],[828,16],[869,18],[883,19],[995,32],[1057,64],[1096,128],[1116,256],[1127,307],[1132,332],[1133,LIMIT+1]];
  const trials=Array.from({length:1133},(_,i)=>{
    const k=quantiles.findIndex(a=>a[0]>i),[a,u]=quantiles[k-1],[b,v]=quantiles[k];
    return Math.floor(u+(v-u)*(i-a)/(b-a));
  });
  const marks=[0,1,2,4,8,16,32,64,128,256,LIMIT];
  const hist=marks.map((n,i)=>trials.filter(x=>x>=n&&x<(marks[i+1]||LIMIT+1)).length/((marks[i+1]||LIMIT+1)-n));
  function perch(){
    const h=Math.min(126,H*.149);
    return {x:70,y:H*.756+Math.sin(clock*2)*2,h,role:roles[current()]};
  }
  function resize(w,h,top=0,bottom=0){
    scale=Math.min(w/390,h/668);W=w/scale;offset=(W-390)/2;H=h/scale;
    topSafe=top/scale;hud=Math.max(topSafe+29,H*.152);
    button=Math.min(H*.944,H-bottom/scale-30);bar=button-46;
    base=Math.min(H*.785,bar-67);len=H*.186;begin=Math.min(.863*H,button-51);
  }
  const save=()=>platform.write({best,music,sound,haptic});
  function play(name){
    if(!sound)return;
    const gain=name==='pop' ? .21*Math.sqrt(7.5/speed()) :
      name==='seal' ? 1 : name==='swish' ? .46 : .65;
    platform.play(name,gain);
  }
  function soundtrack(){
    if(platform.music)platform.music(music,mode==='end'&&sound&&t>=1.26&&t<2.28 ? .19:.49);
  }
  function musicPosition(){
    if(mode==='cover')return [292,begin+55];
    return [37,mode==='end'?Math.max(46,topSafe+26):hud+54];
  }
  function musicButton(){
    const [x,y]=musicPosition();
    g.save();g.translate(x,y);
    circle(0,1,17,'#79431d');circle(0,0,16,'#efbc66');
    circle(0,0,14.5,gradient(0,30,music?['#fff9df','#ffdda1']:['#765546','#482a1b']));
    const c=music?'#942b16':'#fff2d6';
    poly([-4,5,-4,-6,6,-8,6,3],c,2);poly([-4,-4,6,-6],c,2);
    circle(-6,5,3.1,c);circle(4,3,3.1,c);
    if(!music)poly([-9,-8,9,9],'#ffe891',2.6);
    g.restore();
  }
  function vib(){if(haptic)platform.vibrate();}
  function change(next){mode=next;t=0;soundtrack();}
  function aim(){angle=.348*Math.sin(phase-t*2.76);}
  function reset(){
    score=0;travel=0;coast=0;hits=[];entered=clock;phase=(Math.random()>.5?1:-1)*1.24;
    change('aim');aim();
  }
  function launch(){
    // Freeze the angle actually shown in the most recent frame.
    drift=Math.tan(angle);change('fly');play('swish');vib();
  }
  function settle(){
    beat=trials.filter(x=>x<score).length;rank=trials.filter(x=>x>score).length+1;
    record=score>best;best=Math.max(best,score);save();
    change('end');
  }
  // Distance along the column in star spacings. Use a common coordinate system
  // for the aim tolerance so the same release works on long and short screens.
  const firstRow=()=>((base-len)/H-.46-21/844)/.0797;
  const lateral=row=>drift*(.325*844-21+row*.0797*844*Math.min(1,Math.sqrt(Math.abs(drift)/.11)));
  function advance(dt){
    // Spend leftover frame time at the new speed after crossing a threshold.
    while(dt>0&&mode==='fly'){
      const distance=firstRow()+score;
      const rate=speed(),until=Math.max(0,distance-travel)/rate;
      if(dt<until){travel+=dt*rate;break;}
      travel=distance;dt-=until;
      if(Math.abs(lateral(score))>hitRadius(score)){
        impact=travel;change('miss');play('miss');vib();break;
      }
      hits.push({born:clock-dt,row:score,seed:Math.random()*10});score++;
      play('pop');
      if(score===LIMIT){
        impact=travel;change('clear');play('complete');vib();break;
      }
      if(score===levels[tier()]){
        entered=clock-dt;play('complete');vib();
      }else if(score===1||score%10===0)vib();
    }
  }
  function update(dt){
    if(gallery){if(selected>=0)albumAge+=clamp(dt,.1);return;}
    dt=clamp(dt,.1);clock+=dt;t+=dt;
    if(mode==='end'){
      if((t-dt<1.26&&t>=1.26)||(t-dt<2.28&&t>=2.28))soundtrack();
      if(t-dt<1.44&&t>=1.44){play('seal');vib();}
      return;
    }
    if(mode==='aim'){aim();return;}
    if(mode==='fly')advance(dt);
    else if(mode==='miss'){
      travel=impact+t*14;
      if(t>.73&&clock-entered>2.02)settle();
    }else if(mode==='clear'&&t>1.06)settle();
    if(mode==='fly'||mode==='miss'||mode==='clear'){
      coast=travel-1.46*(1-Math.exp(-travel*.33));
      hits=hits.filter(p=>clock-p.born<.55);
    }
  }
  function key(){
    if(gallery){if(selected!==-1)selected=-1;else gallery=false;return;}
    if(mode==='cover'){
      reset();phase=.98;aim();play('swish');return;
    }
    if(mode==='aim')launch();else if(mode==='end'&&t>.24)reset();
  }
  function tap(x,y){
    x=x/scale-offset;y/=scale;
    if(gallery){
      if(selected!==-1){selected=-1;return;}
      const i=slots().findIndex(([a,b])=>Math.abs(x-a)<57&&Math.abs(y-b)<85);
      if(i<0)gallery=false;else if(i<unlocked()){selected=i;albumAge=0;}
      return;
    }
    const [mx,my]=musicPosition();
    if(Math.abs(mx-x)<22&&Math.abs(my-y)<22){
      music=!music;save();soundtrack();return;
    }
    if(mode==='cover'){
      if(Math.abs(y-begin)<35&&Math.abs(x-C)<148)key();
      else if(Math.abs(y-begin-55)<22&&Math.abs(x-C)<63)gallery=true;
      return;
    }
    if(mode==='end'&&x<71&&Math.abs(y-button)<28){change('cover');return;}
    if(Math.abs(y-bar)<20){
      if(x<85){sound=!sound;save();soundtrack();play('pop');return;}
      if(x>305){haptic=!haptic;save();vib();return;}
    }
    if(mode==='aim'){
      const a=perch();
      if(Math.abs(x-a.x)<56&&y>a.y-a.h&&y<a.y+21){gallery=true;return;}
    }
    if(Math.abs(y-button)<27&&x>6&&x<384){
      if(mode==='end'&&x>318){gallery=true;return;}
      key();
    }
  }
  function sprite(key,x,y,s=1){
    const [a,b,w,h]=atlas[key];
    g.drawImage(images.art,3*a,3*b,3*w,3*h,x-w*s/2,y-h*s/2,w*s,h*s);
  }
  // Use the same tabular glyphs in the web and mini-game canvases.
  function figureWidth(run,face){
    let width=0;
    for(const c of run)width+=face[c][0];
    return width;
  }
  function drawFigures(run,face,x,y,em,color){
    g.save();g.translate(x,y+em*.352);g.scale(em/1000,-em/1000);
    g.fillStyle=color;g.beginPath();
    let offset=0;
    for(const c of run){
      const [advance,outline]=face[c];
      for(const [op,a,b,d,e] of outline){
        if(op===0)g.moveTo(offset+a,b);
        else if(op===1)g.lineTo(offset+a,b);
        else if(op===2)g.quadraticCurveTo(offset+a,b,offset+d,e);
        else g.closePath();
      }
      offset+=advance;
    }
    g.fill();g.restore();
  }
  // 笔 = ⺮ (six strokes) + 毛 (four strokes). Use the button lettering at text size.
  function drawBi(x,y,size,color,bold){
    g.save();
    g.translate(x+size*.5,y);
    g.scale(size*.0094,size*.0094);
    g.translate(-50,-50);
    g.strokeStyle=color;g.lineWidth=bold?10:7.6;g.lineCap='round';g.lineJoin='round';
    g.beginPath();
    g.moveTo(21,5);g.quadraticCurveTo(16,18,6,27);
    g.moveTo(17,14);g.lineTo(43,14);
    g.moveTo(29,15);g.lineTo(34,26);
    g.moveTo(62,5);g.quadraticCurveTo(58,17,49,26);
    g.moveTo(59,14);g.lineTo(94,14);
    g.moveTo(74,15);g.lineTo(81,25);
    g.moveTo(80,35);g.quadraticCurveTo(54,40,17,41);
    g.moveTo(14,57);g.lineTo(85,51);
    g.moveTo(6,74);g.lineTo(93,66);
    g.moveTo(44,40);g.lineTo(44,84);g.quadraticCurveTo(44,93,54,93);
    g.lineTo(82,93);g.quadraticCurveTo(92,93,92,81);
    g.stroke();g.restore();
  }
  function text(str,x,y,size,col=ink,align='center',bold=true){
    g.fillStyle=col;g.textAlign=align;g.textBaseline='middle';
    g.font=(bold?'bold ':'')+size+'px sans-serif';
    if(!/[0-9笔]/.test(str)){g.fillText(str,x,y);return;}
    const face=atlas.figures[0],em=size*1.09;
    const runs=str.split(/((?:Lv\.)?[0-9]+|笔)/).filter(Boolean);
    const spans=runs.map(run=>{
      if(run==='笔')return size;
      if(/[0-9]/.test(run))return figureWidth(run,face)*em/1000;
      const m=g.measureText?g.measureText(run):null;
      return m?m.width:run.length*size;
    });
    const w=spans.reduce((a,b)=>a+b,0);
    let left=align==='center'?x-w/2:align==='right'?x-w:x;
    g.textAlign='left';
    runs.forEach((run,i)=>{
      if(run==='笔')drawBi(left,y,size,col,bold);
      else if(/[0-9]/.test(run))drawFigures(run,face,left,y,em,col);
      else g.fillText(run,left,y);
      left+=spans[i];
    });
  }
  function poly(p,color,width=0){
    g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
    if(width){g.lineWidth=width;g.strokeStyle=color;g.stroke();}else{g.fillStyle=color;g.fill();}
  }
  function circle(x,y,r,fill,w=0){
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);
    if(w){g.lineWidth=w;g.strokeStyle=fill;g.stroke();}else{g.fillStyle=fill;g.fill();}
  }
  function box(x,y,w,h,r,fill,line=3,color=ink){
    x-=w/2;y-=h/2;
    g.beginPath();g.moveTo(x+r,y);
    g.lineTo(x+w-r,y-.65);g.quadraticCurveTo(x+w-.7,y-1,x+w,y+r);
    g.lineTo(x+w+.5,y+h-r);g.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
    g.lineTo(x+r,y+h+.7);g.quadraticCurveTo(x-1,y+h+1,x,y+h-r);
    g.lineTo(x-.5,y+r);g.quadraticCurveTo(x,y+.3,x+r,y);g.closePath();
    g.fillStyle=fill;g.fill();if(line){g.strokeStyle=color;g.lineWidth=line;g.stroke();}
  }
  function gradient(y,h,colors){
    const fill=g.createLinearGradient(0,y-h*.5,0,y+h*.5);
    colors.forEach((c,i)=>fill.addColorStop(i/(colors.length-1),c));return fill;
  }
  function tablet(x,y,w,h,bright=false,busy=false){
    const r=Math.min(18,h*.42), edge=gradient(y,h,['#fff8c6','#edb964','#965224','#ffe59b']);
    const tones=busy?['#a99c89','#675953','#56433a']:bright?['#fa7652','#d43c27','#ad2118','#851813']:['#fffef2','#ffedcc','#edd2a4'];
    box(x,y+3,w,h,r,'#603420',2,'#55301b9c');
    box(x,y,w,h,r,edge,1.3,'#89491e');
    box(x,y-1,w-6,h-6,r-3,gradient(y,h,tones),1,bright?'#933118':'#be864a');
    if(bright&&!busy){
      box(x,y-1,w-13,h-13,r-6,'#ffffff00',.9,'#ffe9a29e');
      for(const side of [-1,1]){
        g.save();g.translate(x+(w/2-27)*side,y-1);g.scale(-side*(w<236 ? .68 : .86),1);
        g.strokeStyle='#ffdc87';g.lineWidth=1.6;
        g.beginPath();g.moveTo(-9,1);g.lineTo(11,1);
        g.bezierCurveTo(20,0,15,-11,10,-6);g.quadraticCurveTo(8,-4,11,-3);
        g.moveTo(-3,6);g.lineTo(17,6);g.quadraticCurveTo(22,6,25,1);g.stroke();
        star(32,0,3.5,'#ffdf87');g.restore();
      }
    }
  }
  function number(value,x,y,height,color,maxWidth){
    const run=String(value),face=atlas.figures[1],units=figureWidth(run,face);
    const em=Math.min(height/.72,1000*maxWidth/units);
    drawFigures(run,face,x-units*em/2000,y,em,color);
  }
  function counters(){
    tablet(66,hud,104,42);sprite('hit',39,hud,.82);
    number(score,85,hud,21,red,47);
    tablet(324,hud,104,42);sprite('his',297,hud,.82);
    number(best,343,hud,21,ink,47);
  }
  function star(x,y,r,col){
    poly([x,y-r*1.4,x+r*.22,y-r*.25,x+r,y,x+r*.22,y+r*.23,x,y+r*1.4,x-r*.21,y+r*.23,x-r,y,x-r*.22,y-r*.25],col);
  }
  function cloud(x,y,k){
    sprite('dais',x,y-1,.9*k);
  }
  function cover(){
    const logoY=Math.max(H*.162,topSafe+45);
    const y0=logoY+Math.min(H*.082,59);
    const bottom=begin-55;
    const pic=images.cover;
    // Leave the original PNG intact. Only exclude transparent margins at draw time.
    const group3D=pic.width===1048&&pic.height===1501;
    const framed=!group3D&&pic.width/pic.height<.735;
    const left=group3D?23:framed?pic.width*.085:0;
    const up=group3D?139:framed?pic.height*.161:0;
    const srcW=group3D?1025:framed?pic.width*.892:pic.width;
    const srcH=group3D?1240:framed?pic.height*.697:pic.height;
    const h=Math.min(bottom-y0,375*srcH/srcW);
    const w=h*srcW/srcH;
    const y=y0+(bottom-y0-h)*.54;
    g.save();g.translate(C,y+h*.96);g.scale(1,.095);
    const shade=g.createRadialGradient(0,0,0,0,0,w*.41);
    shade.addColorStop(0,'#35100996');shade.addColorStop(1,'#35100900');
    circle(0,0,w*.41,shade);g.restore();
    g.save();g.shadowColor='#4523166e';g.shadowBlur=8*scale;g.shadowOffsetY=4*scale;
    sprite('logo',C,logoY,Math.min(1.04,H/808));
    g.shadowBlur=5*scale;g.shadowColor='#3d140e55';
    g.drawImage(pic,left,up,srcW,srcH,C-w/2,y,w,h);g.restore();
    tablet(C,begin,252,58,true);sprite('start',C,begin-1,1.04);
    const glint=(clock%4)/4;
    if(glint<.5)star(C-100+glint*400,begin-27,5*Math.sin(glint*2*Math.PI),'#fff8c8');
    const baseY=begin+55;
    box(C,baseY,113,30,15,'#4e3225e6',1,'#f5cf8c');
    text('文 运 图 鉴',C,baseY,13,'#fff7d6');
  }
  const pi=Math.PI, tau=2*pi;
  const out=p=>1-(1-clamp(p))**3;
  const smooth=p=>{const z=clamp(p);return z*z*(3-2*z);};
  const arch=p=>4*clamp(p)*(1-clamp(p));
  function flare(x,y,r){
    if(r<.02)return;
    sprite('light',x,y,r*.046);
    star(x,y,r,'#ffcd43');star(x,y,.72*r,'#fffefa');
  }
  function confetti(x,y,p,count,w,h){
    if(p<=0||p>=1)return;
    g.save();g.globalAlpha=clamp(5*(1-p))*clamp(p*7);
    const colors=['#fff6bc','#ffbf30','#eb5035','#ffe46d','#41bda6'];
    for(let i=0;i<count;i++){
      const a=i*2.39996,dx=w*Math.cos(a)*(.73+.27*Math.sin(31*i));
      const dy=h*(.6+.4*Math.sin(a));
      g.save();g.translate(x+dx*p,y-dy*p+h*p*p*.75);
      g.rotate(a+10*p);
      if(i%4===0)sprite('star',0,0,.08+.14*Math.sin(p*pi));
      else{g.fillStyle=colors[i%5];g.fillRect(-2,-4,4,8*Math.sin(a+p*13));}
      g.restore();
    }
    g.restore();
  }
  function wind(p,h,front,sprint){
    // The near and far halves of each spiral pass on opposite sides of the toy.
    g.save();g.globalAlpha=clamp(p*6)*clamp((1-p)*3.4);
    for(let j=0;j<2;j++){
      const turn=p*tau*1.55+j*pi;
      for(let i=0;i<26;i++){
        const a=turn-.095*i;
        if((Math.sin(a)>0)!==front)continue;
        const xx=a=>Math.cos(a)*64,yy=a=>-h*.15-h*.72*p+Math.sin(a)*16+(turn-a)*8;
        const x=xx(a),y=yy(a);
        if(sprint&&i%8===0)sprite('star',x,y,.29-i*.006);
        else poly([x,y,xx(a-.105),yy(a-.105)],j?'#fff3a7':'#98ffee',.4+4*(1-i/26));
        if(i===0)flare(x,y,8);
      }
    }
    g.restore();
  }
  // Local units are relative to the centre of the small cloud platform.
  function paperCrane(x,y,s,phase,dir){
    const flap=15*Math.cos(phase);
    g.save();g.translate(x,y);g.scale(s*dir,s);g.rotate(-.18+.17*Math.sin(phase));
    poly([-9,1,-12,-13-flap*.7,6,0],'#df8440');
    poly([-17,-5,1,6,10,-.5,-5,-1],'#fff9d9');
    poly([1,6,5,0,12,-11,13,-7],'#ffe7a3');
    poly([12,-11,19,-6,13,-7],'#bd3519');
    poly([1,4,-15,-4-flap,5,-1],'#fffdf1');
    poly([-15,-4-flap,-3,-1,1,4],'#f4b954');
    poly([-14,-4-flap,5,-1],'#ffcf64',.8);
    g.restore();
  }
  function sneeze(age,h){
    for(let j=0;j<3;j++){
      const u=(age-.4-j*.102)/1.04;
      if(u<=0||u>=1)continue;
      const side=j===1?-1:1,spread=out(u/.68);
      const x=side*(spread*(j===2?47:55)+6*Math.sin(u*9));
      const y=-h*.56-u*u*h*.61+Math.sin(u*8+j)*11;
      g.save();g.globalAlpha=clamp((1-u)*4.5);
      for(let m=1;m<=4;m++)flare(x-side*m*3,y+m*5,3.2-m*.56);
      paperCrane(x,y,(j===2 ? .65 : .94)*out(u/.27),u*19+j,side);
      g.restore();
    }
  }
  function drum(age,top){
    const grow=out(age/.16)*(1-smooth((age-.98)/.35));
    if(!grow)return;
    g.save();g.translate(0,5);g.scale(grow,1);
    const y=top-5;
    g.save();g.scale(1,.24);
    circle(0,-4,46,'#8a331e');g.restore();
    g.fillStyle=gradient(y/2,-y,['#fd8841','#d7361e','#971526','#681322']);
    g.fillRect(-46,y,92,-y);
    for(let i=-2;i<=2;i++)poly([i*17-8,y+4,i*17,-1,i*17+8,y+4],'#ffca61',1.6);
    g.save();g.translate(0,y);g.scale(1,.22);
    circle(0,0,48,'#872b19');circle(0,0,46,'#ffbb41');circle(0,0,42,'#ffedbd');circle(0,0,35,'#e77731',2);g.restore();
    for(let i=-4;i<=4;i++)circle(i*10,y+11-3*(i/4)**2,1.9,'#ffdb79');
    g.restore();
    for(const hit of [.28,.88]){
      const u=(age-hit)/.39;
      if(u<0||u>1)continue;
      for(const side of [-1,1]){
        g.save();g.translate(side*(48+13*u),-35-38*out(u));g.rotate(side*.24);
        g.globalAlpha=clamp((1-u)*4);
        for(let i=0;i<3;i++){
          g.rotate(side*.48);poly([-2,-13,0,-30,3,-13],'#ffda49');
        }
        circle(0,0,12,'#9d2714');circle(0,0,11,'#ffe7a4');text('咚',0,0,15,'#b31c14');
        g.restore();
      }
    }
  }
  function bloom(x,y,r,angle){
    if(r<=0)return;
    g.save();g.translate(x,y);g.rotate(angle);
    for(let n=0;n<5;n++){
      g.rotate(tau/5);
      circle(0,-r*.56,r*.46,'#b61b30');
      circle(0,-r*.58,r*.39,n%2?'#ff7e83':'#ffabc0');
      circle(0,-r*.34,r*.17,'#f34262');
    }
    circle(0,0,r*.23,'#fff0a0');
    g.restore();
  }
  function flowerInk(age,h){
    const f=out((age-.4)/.94);
    if(!f||age>2.28)return;
    g.save();g.globalAlpha=clamp((2.28-age)*2.1);
    for(const s of [1,-1]){
      const at=u=>[s*(31+u*29+9*Math.sin(u*7)), -8-u*h*.94];
      const stop=smooth((age-(s===1 ? .4 : .54))/.57);
      for(let i=0;i<16*stop;i++){
        const a=i/16,b=Math.min((i+1)/16,stop);
        poly([...at(a),...at(b)],'#633220',5-4*a);
      }
      for(let j=0;j<5;j++){
        const n=.23+j*.19,[x,y]=at(n),open=clamp((stop-n)*9);
        if(!open)continue;
        const k=(j%2?-1:1)*s*10*open;
        poly([x,y,x+k,y-9*open],'#73311a',2);
        bloom(x+k,y-9*open,(j%2?8:11)*(open+.27*arch(open)),j+age*.61);
      }
    }
    for(let i=0;i<11;i++){
      const u=clamp((age-.82-.05*i)/.97);
      if(u>0&&u<1){
        g.save();g.translate((i%2?1:-1)*(50+14*Math.sin(i+u*6)),h*(u-.98));
        g.rotate(i+u*9);g.scale(1,.55);circle(0,0,4*arch(u),'#ffb0bd');g.restore();
      }
    }
    g.restore();
  }
  function edict(age,h){
    for(const side of [-1,1]){
      const t0=age-(side<0 ? .18 : .3),f=out(t0/.45)*(1-smooth((t0-1.33)/.39));
      if(!f)continue;
      const x=side*(53+4*arch(t0/.6)),y=-h*.98;
      const w=24,len=f*85;
      g.save();g.translate(x,y);
      g.rotate(-side*(.48*(1-f)+.1*Math.sin(9*t0)*Math.max(0,1-t0)+.036));
      g.fillStyle=gradient(len/2,len,['#751115','#d22f19','#ae2218','#7a0f15']);g.fillRect(-w/2,0,w,len);
      for(const sign of [-1,1])poly([sign*10,0,sign*10,len],'#ffd37c',1);
      g.save();g.beginPath();g.rect(-12,0,24,len);g.clip();
      const glyphs=side<0?'金榜':'题名';
      text(glyphs[0],0,30,18,'#fff2ae');text(glyphs[1],0,54,18,'#fff2ae');
      star(0,11,3,'#ffe394');star(0,73,3,'#ffe394');g.restore();
      for(const end of [0,len]){
        box(0,end,31,5,2,gradient(end,5,['#fff4a7','#ffbe4a','#964d14']),1,'#823512');
      }
      poly([0,len+3,0,len+13],'#ffc947',2);circle(0,len+10,3,'#fcab32');
      poly([0,len+12,3,len+21,-3,len+21],'#dc291b');
      g.restore();
    }
  }
  function surf(age){
    const f=clamp((age-.42)/1.33);
    if(!f||f===1)return;
    for(const s of [-1,1]){
      const k=out(f/.32)*(1-smooth((f-.52)/.48));
      g.save();g.translate(s*14,1);g.scale(s*k,k);
      g.fillStyle=gradient(-34,68,['#8bfff2','#27c1cf','#1962a0']);
      g.beginPath();g.moveTo(-14,6);
      g.bezierCurveTo(25,-9,8,-82,53,-64);
      g.quadraticCurveTo(29,-60,46,-33);
      g.quadraticCurveTo(65,-1,28,6);g.closePath();g.fill();
      g.lineWidth=2.4;g.strokeStyle='#e0fffa';g.stroke();
      for(const [x,y,r] of [[51,-64,5],[43,-64,7],[36,-59,5],[40,-54,4],[40,-45,3]])circle(x,y,r,'#e1fff7');
      g.strokeStyle='#89eedf';g.beginPath();g.moveTo(3,1);g.quadraticCurveTo(28,-18,30,-48);g.stroke();
      g.restore();
      for(let j=0;j<10;j++){
        const u=clamp((f-j*.023)/.69);
        if(u>0&&u<1){
          const x=s*(29+(22+17*Math.sin(j*4))*out(u));
          const y=-arch(u)*(61+39*Math.sin(1+j*13));
          if(j%3===0)sprite('star',x,y,.29*arch(u));
          else circle(x,y,(2+j%4)*arch(u),j%2?'#fffdeb':'#6df7ec');
        }
      }
    }
  }
  function starsOfOffice(p,h){
    const dipper=[[-62,-.65],[-53,-.93],[-28,-1.13],[-3,-1.08],[17,-1.27],[55,-1.14],[47,-.9],[-3,-1.08]];
    g.save();g.globalAlpha=clamp((1-p)*3)*clamp(p*9);
    for(let i=1;i<dipper.length;i++){
      const f=clamp(p*15-i+1),[x,y]=dipper[i-1],[a,b]=dipper[i];
      if(f>0){
        poly([x,y*h,x+f*(a-x),h*(y+f*(b-y))],'#fff5ae',1.65);
        flare(x,y*h,6+4*Math.sin(f*pi));
      }
    }
    for(let i=-2;i<=2;i++){
      g.fillStyle=gradient(-h*.6,h*1.5,['#fff6c300','#fff2a998','#fffbd400']);
      g.fillRect(i*25-4,-h*1.35,8,h*1.5);
    }
    g.restore();
  }
  function meteor(p,x,y,h){
    if(p<.48){
      g.save();g.globalAlpha=arch(p/.48);
      for(let i=-3;i<=3;i++){
        const a=x+12*i,b=y-h*.4;
        poly([a-9,b,a-60,b-115+15*Math.cos(i*3),a+10,b],i%2?'#ff9b32':'#fff697');
      }
      g.restore();
    }else{
      const u=(p-.48)/.52;
      g.save();g.globalAlpha=(1-u)**.7;
      for(let j=0;j<2;j++){
        g.save();g.scale(1,.3);
        circle(0,0,6+out(u)*(j?76:56),j?'#fff6b3':'#ffb12e',1+6*(1-u));g.restore();
      }
      for(let i=0;i<16;i++){
        const a=-pi*(i+.5)/16,r=out(u)*(52+21*Math.sin(12*i));
        const xx=r*Math.cos(a),yy=-1.7*r*Math.sin(-a)+60*u*u;
        poly([xx,yy,xx*.63,yy+14],'#ffce5e',2);
        flare(xx,yy,7*(1-u));
      }
      g.restore();
    }
  }
  function entrance(index,age,h,sprint=false){
    let x=0,y=0,tilt=0,k=1,drumTop=0;
    const p=clamp(age/1.28),s=clamp(age/.91);
    if(index===0&&sprint){
      // Return for the last thirteen stars, riding a comet.
      const ride=1-smooth((s-.37)/.45);
      x=-112*(1-out(s/.63))+12*arch(s/.69);
      y=-66*arch(s/.7)-13*arch((s-.7)/.3);
      tilt=.43*Math.sin(s*8)*(1-s);
      if(ride>0){
        for(let j=5;j>0;j--)poly([x,y+6,x-77,y+j*8-16],j%2?'#ffe269':'#ff9c47',3*ride);
        sprite('star',x,y+9,.91*ride);
      }
      if(s<1)wind(s,h,false,true);
    }else if(index===0){
      const inhale=arch(age/.43),hop=arch((age-.43)/.51),land=arch((age-.94)/.29);
      x=-104*(1-out(age/.32))-12*hop+4*land;
      y=19*(1-out(age/.25))-14*inhale-27*hop-5*land;
      tilt=.22*inhale-.26*hop+.09*land;
      k=.75+.25*out(age/.4);
      if(p<1)wind(p,h,false,false);
    }else if(index===1){
      // The drum skin and feet meet on both beats.
      const a=clamp(age/.28),flip=clamp((age-.28)/.6),b=clamp((age-.88)/.34);
      drumTop=(-28+11*arch((age-.28)/.11)+8*arch((age-.88)/.11))*(1-smooth((age-.98)/.35));
      const flight=-65*(1-a*a)-63*arch(flip)-23*arch(b);
      k=.64+.36*out(age/.67);
      y=drumTop+flight+h*(1-k)*.5;
      x=-18*(1-a)+8*arch(flip)-5*arch(b);
      tilt=tau*smooth((flip-.05)/.91)+.25*Math.sin(b*tau)*(1-b);
    }else if(index===2){
      const tap=arch((age-.31)/.38),b=arch((age-.68)/.46);
      x=-66*(1-out(age/.45))+11*tap-6*b;
      y=-25*arch(age/.49)-17*b;
      tilt=-.45*(1-smooth(age/.35))+.24*tap-.19*b;
      k=.48+.52*out(age/.37)+.06*b;
    }else if(index===3){
      const descend=smooth(age/.69),bow=arch((age-.72)/.49);
      y=-95*(1-descend)-11*arch((age-.69)/.26);
      x=12*Math.sin(pi*descend);tilt=-.25*Math.sin(descend*tau)+.095*bow;
      k=.4+.6*descend-.12*bow;y+=h*.06*bow;
      if(age<.95)starsOfOffice(age/.95,h);
    }else{
      const fall=clamp(age/.46),leap=clamp((age-.46)/.59),skip=clamp((age-1.05)/.28);
      x=-50*(1-fall)+12*Math.sin(leap*tau);
      y=-115*(1-fall*fall)-50*arch(leap)-10*arch(skip);
      tilt=-.52*(1-fall)+.29*Math.sin(leap*tau);
      k=.5+.5*fall+.08*arch(leap);
      if(age<.96)meteor(age/.96,x,y,h);
    }
    const idle=Math.max(0,age-1.32);
    y-=1.7*(1-Math.cos(idle*2.9));tilt+=Math.sin(idle*(2.4+index*.24))*.025;
    const riding=index===0&&!sprint?1-smooth((p-.25)/.13):0;
    cloud(x*riding,y*riding,h/112);
    if(index===1&&age<1.33){
      drum(age,drumTop);
      for(const side of [-1,1])confetti(side*46,-h*.32,(age-.3)/1.02,13,53,185);
    }
    if(index===2)flowerInk(age,h);
    g.save();g.translate(x,y-h/2-1);g.globalAlpha=clamp(.12+age*4.7);
    g.rotate(tilt);g.scale(k,k);
    sprite('light',0,0,h*.014);
    platform.paintHero(g,images.hero,0,0,116,images.full,roles[index],h);
    g.restore();
    if(index===0){
      if(!sprint&&age<1.7)sneeze(age,h);
      if(sprint&&s<1)wind(s,h,true,true);
    }
    if(index===3&&age<2.05)edict(age,h);
    if(index===4)surf(age);
  }
  function speech(level,age,pinned=false){
    const f=clamp((age-(level===5 ? .59 : .97))*6);
    if(!f||(!pinned&&age>3))return;
    const s=lines[level],w=15*s.length+25;
    g.save();g.globalAlpha=f*(pinned?1:clamp((3-age)*4));
    g.translate(0,6*(1-f));const pop=.8+.2*f+.1*Math.sin(Math.PI*f);g.scale(pop,pop);
    g.shadowColor='#49220c85';g.shadowBlur=5*scale;g.shadowOffsetY=2*scale;
    box(0,0,w,33,14,'#fff7dd',2,'#8f4e20');
    g.shadowBlur=0;g.shadowOffsetY=0;
    poly([-12,16,-4,25,4,15],'#8f4e20',2.2);
    poly([-13,14,-4,24,5,14],'#fff7dd');
    text(s,1,0,15,'#65280f');
    g.restore();
  }
  function guardian(){
    const {x,y,h}=perch();
    g.save();g.translate(x,y);
    entrance(current(),clock-entered,h,tier()===5);
    box(0,9,53,21,10,'#be3823',2,'#71351b');
    box(0,9,50,18,9,'#ac281c',1,'#ffdc81');
    text('Lv.'+(tier()+1),0,9,12.5,'#fff9de');
    star(-35,8,4,'#efad36');star(35,8,4,'#efad36');
    g.restore();
  }
  function background(){
    g.drawImage(images.sky,-offset,0,W,H);
    for(let n=0;n<15;n++){
      const x=8+(n*137)%377,y=H*(.06+((n*.378+clock*.019)%1)*.78);
      const z=1+Math.sin(clock*2.5+n*79);
      star(x,y,2*z,'#fff5b6');
    }
    if(mode==='cover')return;
    if(mode!=='end')guardian();else awardStage();
  }
  function drawStars(){
    const spacing=H*.0797, scale0=Math.min(1.08,H/840);
    const y=H*.46+(coast-score)*spacing;
    const skip=Math.max(0,Math.floor((y-H-44)/spacing));
    for(let j=skip;score+j<LIMIT&&y-j*spacing>-43;j++){
      const Y=y-j*spacing,k=scale0*starScale(score+j);
      const wave=clock*3.1+(j+score)*1.71;
      const glint=Math.max(0,Math.cos(wave))**7;
      g.save();
      g.globalAlpha=.095+.12*glint;
      sprite('light',C,Y,k*1.07);
      g.globalAlpha=1;
      sprite('star',C,Y,k);
      if(glint>.04){
        const x=C-10*k,top=Y-7*k;
        sprite('light',x,top,glint*.37);
        star(x,top,8*glint*k,'#fffef7');
      }
      g.restore();
    }
  }
  function brush(){
    const dx=travel<firstRow()?travel*H*.0797*drift:lateral(travel-firstRow())-len*Math.sin(angle);
    const x=C+dx,y=base-(travel-coast)*H*.0797;
    g.save();g.translate(x,y);g.rotate(angle);
    if(mode!=='aim'){
      // Distance-based streaks grow with the actual flight speed.
      const tail=Math.min(76,speed()*6)*clamp(travel*1.7);
      if(tail>0){
        g.save();
        g.globalAlpha=.72;
        poly([-5,0,0,tail,5,0],gradient(tail/2,tail,['#ffed88','#f6ab3650','#fff4ad00']));
        for(let j=0;j<8;j++){
          const u=(travel*.54+j*.37)%1,d=(j%2?1:-1)*(6+j*1.68);
          g.globalAlpha=.84*arch(u);
          poly([d,tail*u*.66,d,tail*(.36+u*.66)],j%3?'#fff8bd':'#ffca53',1.5);
        }
        g.restore();
      }
    }
    g.shadowColor='#351a1199';g.shadowBlur=3*scale;g.shadowOffsetY=2.6*scale;
    // The bristle tip lies at -len, the double gold end cap is the pivot.
    sprite('brush',0,-.465*len,len*1.07/160);
    g.restore();
  }
  function burst(p){
    const age=clock-p.born,u=age/.55;
    const y=H*(.46+(coast-p.row)*.0797)-age*H*.74;
    g.save();g.translate(C,y);
    if(age<.155&&p.row===score-1){
      const f=age/.155;
      g.globalAlpha=1-f*f;
      circle(0,0,26+f*39,'#ffe397bc',1.5);
      sprite('light',0,0,1.4-f*.6);
      g.rotate(f*.43);
      sprite('star',0,0,(1-f)*1.05*starScale(p.row));
      star(0,0,36*Math.sin(f*Math.PI),'#fffef0');
    }
    g.globalAlpha=(1-u)**1.7;
    for(let j=0;j<10;j++){
      const a=p.seed+j*2.4,d=(16+u*120)*(1+.29*Math.sin(j*32+p.seed));
      g.save();g.translate(d*Math.cos(a),d*Math.sin(a)+u*u*74);
      if(j%3===0){
        g.rotate(a+u*6);sprite('star',0,0,.23*(1-u));
      }else{
        const r=(4+3*Math.sin(j*15+p.seed))*(1-u);
        star(0,0,r*1.4,'#ffbf32');star(0,0,r,'#fffde7');
        circle(11,7,1.7*(1-u),'#ffe695');
      }
      g.restore();
    }
    g.restore();
  }
  function awardStage(){
    const win=score===LIMIT,top=bar-396,origin=perch();
    const f=smooth(t/.59),rise=arch(t/.59),land=arch((t-.59)/.28);
    const h=origin.h+(Math.min(178,Math.max(54,top-Math.max(62,topSafe+14)))-origin.h)*f;
    const x=origin.x+(C-origin.x)*f+21*rise;
    const y=origin.y+(top-8-origin.y)*f-53*rise-8*land+2*f*Math.sin(t*3);
    g.save();g.globalAlpha=f;g.fillStyle=win?'#531f1948':'#391d1740';g.fillRect(-offset,0,W,H);
    const center=top-h*.52;
    g.translate(C,center);g.rotate(t*.22);
    const rays=g.createRadialGradient(0,0,h*.19,0,0,h*1.52);
    rays.addColorStop(0,win?'#ffe274bf':'#ffe7ab83');rays.addColorStop(1,'#ffed9000');
    for(let j=0;j<18;j++){
      g.rotate(tau/18);poly([0,0,h*1.52,-h*.13,h*1.52,h*.13],rays);
    }
    sprite('light',0,0,h*.018);g.restore();
    g.save();g.translate(x,y);
    cloud(0,0,h*.0087);
    g.rotate(.18*rise-.065*land);
    platform.paintHero(g,images.hero,0,-h*.5-2,Math.max(116,h),images.full,roles[current()],h);
    g.restore();
    if(t>.43){
      const p=out((t-.43)/.63);
      for(let i=0;i<8;i++){
        const side=i%2?1:-1,a=.25+Math.floor(i/2)*.69;
        const xx=C+side*(.54+Math.sin(a)*.38)*h*p,yy=center+Math.cos(a)*.45*h*p+Math.sin(i+t*3)*5;
        const r=(.83+.17*Math.sin(4*t+i))*p;
        if(win&&i>=2&&i<6){
          g.save();g.translate(xx,yy);g.rotate(side*(.27+.13*Math.cos(t*2+i)));
          sprite('star',0,0,r*.45);g.restore();
        }else flare(xx,yy,8*r);
      }
    }
    if(win){
      for(let j=0;j<4;j++){
        const p=(t-.39-j*.39)/1.65;
        confetti(j%2?325:65,center+42,p,24,121,286);
      }
    }
  }
  function scrollRoll(y){
    const gold=gradient(y,17,['#995228','#ffcf67','#ffffc7','#db8c27','#743514']);
    box(C,y,367,13,5,gradient(y,14,['#903924','#e48042','#ab3320','#611611']),1.4,'#6e3516');
    for(const side of [-1,1]){
      box(C+side*181,y,14,19,3,gold,1.3,'#723419');
      box(C+side*168,y,5,14,1,gold,.6,'#80361c');
    }
    poly([43,y-3,347,y-3],'#ffe494',1.1);
  }
  function rankSeal(){
    const f=clamp((t-1.2)/.24);
    if(!f)return;
    const bounce=arch((t-1.44)/.18);
    g.save();g.translate(C,151);g.rotate(-.028-.25*(1-f));
    const z=1+.68*(1-f*f)-.06*bounce;g.scale(z,z);g.globalAlpha=clamp(2*f);
    box(0,0,196,38,8,'#a12519',2,'#671b12');
    box(0,0,189,32,6,'#b52b19',1,'#ffcd75');
    text('挑战榜  第 '+rank+' 名',0,0,18,'#fff3c5');
    g.restore();
    const p=clamp((t-1.44)/.56);
    if(p>0&&p<1)for(let i=0;i<12;i++){
      const s=i%2?1:-1;
      flare(C+s*(93+out(p)*(23+i*4)),151+(i%6-2.5)*12*out(p),7*(1-p));
    }
  }
  function results(){
    const cleared=score===LIMIT,level=tier(),next=goal();
    const top=bar-396,open=smooth((t-.36)/.69);
    const count=out((t-.61)/.82),inkFlow=out((t-1.02)/.88);
    if(t<.29)return;
    const bottom=371*open;
    g.save();g.translate(0,top);g.globalAlpha=clamp((t-.29)/.14);
    g.save();g.beginPath();g.rect(4,-3,382,bottom+4);g.clip();
    box(C,185,358,370,9,gradient(220,300,['#ffedbf','#fff7e1','#ffeac1']),3,gradient(185,370,['#ffedab','#bb752d','#8b491a']));
    g.save();g.clip();
    g.fillStyle=gradient(72,154,cleared?['#8c351d','#661f18','#471915']:['#6b4231','#472820','#3f2019']);
    g.fillRect(12,-2,366,149);
    g.restore();
    const caption=cleared?'文 运 圆 满':record?'刷 新 最 佳':'文 运 榜';
    text(caption,C,28,17,'#ffe39a');
    for(const s of [-1,1]){
      poly([C+s*64,28,C+s*127,28],'#c8934c',1);
      flare(C+s*66,28,4.4);flare(C+s*132,28,3.5);
    }
    poly([C,49,C,103],'#f4ce8266',1);
    number(Math.round(score*count),109,71,33,'#ffdc76',136);
    number((100*beat/trials.length*count).toFixed(1)+'%',280,71,30,'#ffdc76',143);
    text('点亮星数',109,102,13,paper);
    text('超越率',280,102,13,paper);
    text('超过 '+Math.round(beat*count)+' 局  ·  共 '+trials.length+' 局模拟挑战',C,124,12,'#ffe6c1','center',false);
    const progress=(score-levels[level])/(next-levels[level]);
    text('Lv.'+(level+1)+'  '+titles[level],34,194,16,ink,'left');
    text(cleared?'全部点亮':('再点亮 '+(next-score)+(next===LIMIT?' 颗通关':' 颗晋级')),357,194,13,ink,'right',false);
    box(C,215,322,6,3,'#d6b991',1.3);
    g.fillStyle=red;g.fillRect(35,213,320*progress*inkFlow,4);
    if(progress>0&&inkFlow<1)flare(35+320*progress*inkFlow,215,6*arch(inkFlow));
    text(cleared?LIMIT+' 颗文运星全部点亮，恭喜通关！':record?'刷新本机最佳，妙笔生花！':score?'这一笔收下了 '+score+' 份文运。':'等笔尖摆到正上方，再出笔。',34,235,13,ink,'left',false);
    text('成绩分布',34,264,15,ink,'left');text('本机最佳 '+best+' 颗',357,264,13,ink,'right',false);
    const last=marks.length-1,pos=x=>34+322*x/last;
    function graph(x){
      const i=Math.min(last-1,Math.floor(x)),f=x-i;
      return 336-46*((hist[i]*Math.cos(f*1.571)**2+hist[i+1]*Math.sin(f*1.571)**2)/Math.max(...hist))**.64;
    }
    g.save();g.beginPath();g.rect(31,282,328*inkFlow,62);g.clip();
    g.beginPath();g.moveTo(34,336);
    for(let i=0;i<=last*20;i++)g.lineTo(pos(i/20),graph(i/20));
    g.lineTo(356,336);g.closePath();g.lineWidth=1.6;g.strokeStyle=ink;g.stroke();g.clip();
    for(let i=-18;i<109;i++)poly([34+i*3,338,84+i*3,288],'#654022aa',.8);
    g.restore();
    marks.forEach((n,i)=>text(String(n),pos(i),349,12,ink,'center',false));
    const ix=marks.filter(n=>n<=score).length-1,ind=ix===last?last:ix+(score-marks[ix])/(marks[ix+1]-marks[ix]);
    const pin=clamp((t-1.53)/.35);
    if(pin>0){
      const y=graph(ind)-18*(1-out(pin));
      circle(pos(ind),y,5.4+arch(pin)*2,ink);circle(pos(ind),y,4.3+arch(pin)*2,red);
      text('你',pos(ind),y-16,13,red);
    }
    rankSeal();
    g.restore();
    scrollRoll(0);scrollRoll(bottom);
    g.restore();
  }
  function controls(){
    const end=mode==='end',busy=mode==='fly'||mode==='miss'||mode==='clear';
    for(const l of [true,false]){
      let x=l?43:347;tablet(x,bar,57,29);
      text((l?'音效':'震动')+((l?sound:haptic)?'开':'关'),x,bar,12);
    }
    const next=trials.find(x=>x>score);
    const lv=tier()+1;
    const remaining=goal()-score;
    const message=score===LIMIT?LIMIT+' 颗全部点亮！':('Lv.'+lv+'  ·  再点亮 '+remaining+(goal()===LIMIT?' 颗通关':' 颗晋级'));
    const hint=busy?message:end?(score===LIMIT?'文运圆满，独占鳌头！':next?'再点亮 '+(next-score)+' 颗，追平上一名':'这一笔，独占鳌头！'):'笔尖对准星星时，点一下出笔';
    box(C,bar,206,34,16,'#201d1bcf',0);text(hint,C,bar,13.4,'#fffaf1');
    tablet(C,button,end?226:354,47,true,busy);
    if(mode==='clear')text('挑战成功',C,button,20,paper);
    else sprite(end?'retry':busy?'busy':'fire',C,button-1,(busy||end) ? .89 : 1);
    if(end){tablet(349,button,56,47);sprite('book',349,button,.89);
      tablet(41,button,56,47);sprite('home',41,button,.89);}
  }
  function slots(){return [[83,H*.5-90],[307,H*.5-90],[83,H*.5+87],[307,H*.5+87],[195,H*.5]];}
  function album(){
    g.fillStyle='#130f0cbb';g.fillRect(-offset,0,W,H);
    box(C,H/2,362,462,20,paper,4,'#c18b4d');
    text('文 运 图 鉴',C,H/2-195,23,red);
    if(selected<0){
      slots().forEach(([x,y],i)=>{
        if(i<unlocked()){
          platform.paintHero(g,images.hero,x,y-10,102,images.full,roles[i],123);
        }else{
          cloud(x,y+13,.69);text('?',x,y-20,36,'#b38c52');
          text('点亮 '+levels[i]+' 颗解锁',x,y+40,12,'#704416');
        }
        text('Lv.'+(i+1),x,y+64,13,red);
      });
      text('点角色重播出场  ·  点空白返回',C,H/2+199,14);
    }else{
      g.save();g.beginPath();g.rect(17,H/2-175,356,350);g.clip();
      g.translate(C,H/2+144);g.scale(1.57,1.57);
      entrance(selected,albumAge,126);g.restore();
      g.save();g.translate(C,H/2-144);g.scale(1.25,1.25);
      speech(selected,albumAge,true);g.restore();
      text('轻点返回图鉴',C,H/2+199,14);
    }
  }
  function render(){
    g.save();g.scale(scale,scale);g.translate(offset,0);g.lineJoin='round';g.lineCap='round';
    background();
    if(mode==='cover'){cover();musicButton();if(gallery)album();g.restore();return;}
    if(mode!=='end'){
      drawStars();
      if(mode==='clear'){
        const u=clamp(t/1.06);
        g.save();g.translate(C,H*.35+.11*H*out(u));g.globalAlpha=arch(u);
        sprite('light',0,0,3.5);g.rotate(tau*smooth(u));sprite('star',0,0,.8+arch(u)*1.25);
        for(let i=0;i<12;i++) {
          g.rotate(pi/6);flare(0,86+16*Math.sin(i*4+u*9),7+2*Math.cos(i));
        }
        g.restore();
      }else if(mode!=='miss'||t<.52){g.save();if(mode==='miss')g.globalAlpha=clamp((.52-t)*5);brush();g.restore();}
      hits.forEach(burst);counters();
      const a=perch();
      g.save();g.translate(a.x+5,a.y-a.h-35);speech(tier(),clock-entered);g.restore();
    }else results();
    controls();musicButton();if(gallery)album();
    g.restore();
  }
  aim();
  return {resize,update,render,key,tap,state:()=>({score,best,line:lines[tier()],age:clock-entered,elapsed:t,limit:LIMIT,level:tier()+1,role:roles[current()],speed:speed(),next:goal(),radius:hitRadius(score),unlocked:unlocked(),angle,mode,music,sound,haptic,gallery,selected,button,bar,beat,rank,begin})};
}
if(typeof module!=='undefined')module.exports=createGame;
