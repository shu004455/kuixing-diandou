const createGame=require('./core.js');
const atlas=require('./atlas.js');
const paintHero=require('./hero.js');
const heroPath=require('./config.js');
const canvas=tt.createCanvas();
const ctx=canvas.getContext('2d');
const key='kuixing_balloons_v2';
let song,songPlaying=false,unlockedAudio=false,musicOn=true,musicVolume=.49;
function routeMusic(){
  if(!unlockedAudio)return;
  try{
    if(!song&&musicOn){
      song=tt.createInnerAudioContext();
      song.loop=true;
      song.onError(()=>{songPlaying=false;});
      song.src='assets/bgm.mp3';
    }
    if(!song)return;
    song.volume=musicVolume;
    if(musicOn&&visible){
      if(!songPlaying){song.play();songPlaying=true;}
    }else if(songPlaying){
      songPlaying=false;song.pause();
    }
  }catch(e){songPlaying=false;}
}
const platform={
  ctx,paintHero,
  read(){try{return tt.getStorageSync(key);}catch(e){return {};}},
  write(v){try{tt.setStorageSync(key,v);}catch(e){}},
  vibrate(){try{if(tt.vibrateShort)tt.vibrateShort({});}catch(e){}},
  music(on,volume){musicOn=on;musicVolume=volume;routeMusic();},
  play(name,volume){
    try{
      const a=tt.createInnerAudioContext();
      a.volume=volume;a.src='assets/'+name+'.wav';
      const clear=()=>{try{a.destroy();}catch(e){}};
      a.onEnded(clear);a.onError(clear);a.play();
    }catch(e){}
  }
};
let game,ratio,last=0,visible=true;
function resize(){
  const sys=tt.getSystemInfoSync();
  const width=sys.windowWidth||sys.screenWidth,height=sys.windowHeight||sys.screenHeight;
  ratio=Math.min(sys.pixelRatio||1,3);
  canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
  let top=sys.statusBarHeight||0,bottom=0;
  if(sys.safeArea){
    top=Math.max(top,sys.safeArea.top||0);
    bottom=Math.max(0,height-sys.safeArea.bottom||0);
  }
  try{
    if(tt.getMenuButtonBoundingClientRect)top=Math.max(top,tt.getMenuButtonBoundingClientRect().bottom+2||0);
  }catch(e){}
  if(game)game.resize(canvas.width,canvas.height,top*ratio,bottom*ratio);
}
function frame(){
  const now=Date.now();
  if(visible){
    game.update(last?(now-last)/1000:0);
    game.render();
    last=now;
  }
  requestAnimationFrame(frame);
}
function load(path){
  return new Promise((ok,fail)=>{
    const i=tt.createImage();i.onload=()=>ok(i);i.onerror=fail;i.src=path;
  });
}
resize();
Promise.all([load('assets/sky.jpg'),load('assets/art.png'),load(heroPath||'assets/roles.png'),load(require('./cover.js'))]).then(([sky,art,hero,cover])=>{
  const full=require('./layout.js');
  if(heroPath&&!full)hero=paintHero.isolate(hero,tt.createCanvas());
  game=createGame(platform,atlas,{sky,art,hero,cover,full});resize();
  tt.onTouchStart(e=>{
    const p=(e.changedTouches||e.touches)[0];
    if(p&&visible){
      game.tap(p.clientX*ratio,p.clientY*ratio);
      unlockedAudio=true;musicOn=game.state().music;routeMusic();
    }
  });
  if(tt.onWindowResize)tt.onWindowResize(resize);
  tt.onHide(()=>{visible=false;last=0;routeMusic();});
  tt.onShow(()=>{visible=true;last=0;routeMusic();});
  frame();
}).catch(e=>{
  console.error(e);
  ctx.fillStyle='#12294b';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle='white';ctx.textAlign='center';ctx.font=(16*ratio)+'px sans-serif';
  ctx.fillText('素材加载失败，请重新打开',canvas.width/2,canvas.height/2);
});
