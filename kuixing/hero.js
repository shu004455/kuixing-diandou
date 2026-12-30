// Source windows for the shipped figurines, the 3-view model sheet, and the original hand-drawn sheet.
const toys=[[87,26,352,464],[567,24,370,452],[66,513,414,486],[574,515,378,486],[129,1020,301,500]];
const front=[[80,16,301,376],[86,407,322,376],[177,794,326,384],[88,1192,281,373],[130,1580,226,378]];
const cuts=[[202,47,464,573],[1254,12,521,582],[27,649,631,651],[668,412,684,820],[1372,600,419,670]];
function paintHero(ctx,img,x,y,w,full,index=2,maxH=1.1*w){
  const ratio=img.width/img.height;
  const [rects,baseW,baseH]=ratio>1?[cuts,1877,1311]:ratio<.65?[front,1248,1979]:[toys,1024,1536];
  let [left,top,width,height]=rects[index];
  const sx=img.width/baseW,sy=img.height/baseH;
  let s=Math.min(w/(width*sx),maxH/(height*sy));
  const dw=width*sx*s,dh=height*sy*s;
  ctx.drawImage(img,left*sx,top*sy,width*sx,height*sy,x-dw/2,y-dh/2,dw,dh);
}
// Flood only white background connected to a crop's perimeter. The source file is kept intact.
paintHero.isolate=function(img,canvas){
  try{
    const w=canvas.width=img.width,h=canvas.height=img.height;
    const ctx=canvas.getContext('2d');
    ctx.drawImage(img,0,0);
    const frame=ctx.getImageData(0,0,w,h),p=frame.data;
    const queue=new Uint32Array(w*h);let head=0,tail=0;
    function visit(i){
      const k=i*4;
      if(!p[k+3]||p[k]<237||p[k+1]<237||p[k+2]<237)return;
      p[k+3]=0;queue[tail++]=i;
    }
    if(w/h<.65){
      // The turnarounds include a black frame around row 3. Seed the white field inside each crop.
      for(const [x,y] of front)visit(Math.round(x*w/1248)+w*Math.round(y*h/1979));
    }
    for(let x=0;x<w;x++){visit(x);visit(w*(h-1)+x);}
    for(let y=0;y<h;y++){visit(y*w);visit(y*w+w-1);}
    while(head<tail){
      const j=queue[head++];
      if(j%w)visit(j-1);if(j%w<w-1)visit(j+1);
      if(j>=w)visit(j-w);if(j<w*(h-1))visit(j+w);
    }
    ctx.putImageData(frame,0,0);return canvas;
  }catch(e){return img;}
};
if(typeof module!=='undefined')module.exports=paintHero;
