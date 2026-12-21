// A fissure's basalt lip, reflected light and incandescent core all follow
// one fracture. Sample in local space so a receding camera cannot reroll it.
type Point = [number, number];
export function cragSeed(x: number, y: number, radius: number): number {
  return Math.imul(Math.round(x*8),0x1f123bb5)^Math.imul(Math.round(y*8),0x5f356495)^Math.imul(Math.round(radius*8),0x4f1bbcdc);
}
export function emberCrag(c: CanvasRenderingContext2D, x: number, y: number, radius: number, angle = 0, seed = cragSeed(x,y,radius)) {
  if (!(radius>0)) return;
  const rand=()=>{
    seed=(seed+0x6d2b79f5)|0;
    let z=Math.imul(seed^(seed>>>15),seed|1);
    z^=z+Math.imul(z^(z>>>7),z|61);
    return ((z^(z>>>14))>>>0)/4294967296;
  };
  const {sin,PI}=Math;
  const mode=Math.floor(rand()*7),s=rand()<.5?-1:1;
  const path=(pts:Point[],color:string,w=0)=>{
    c.beginPath();
    for(const [u,v] of pts)c.lineTo(u,v);
    if(w){c.strokeStyle=color;c.lineWidth=w;c.stroke()}
    else{c.closePath();c.fillStyle=color;c.fill()}
  };
  function heat(u:number,v:number,w:number,h:number,color:string){
    c.save();c.translate(u,v);c.scale(w,h);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,color);g.addColorStop(1,'#b2311600');
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  }
  c.save();c.translate(x,y);c.rotate(angle-.56+rand()*.95);c.scale(radius/40,radius/40);
  c.lineJoin=c.lineCap='round';
  const faults: {p:Point[],width:number,lip:Point[]}[]=[];
  function crack(a:Point,b:Point,bow:number,width:number,count:number,fork=false){
    const p:Point[]=[];
    const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1;
    const normal:Point=[-dy/len,dx/len];
    for(let i=0;i<=count;i++){
      const t=i/count;
      const v=(i===0||i===count)?0:bow*sin(PI*t)+(rand()-.5)*width*1.35;
      p.push([a[0]+dx*t+normal[0]*v,a[1]+dy*t+normal[1]*v]);
    }
    const lip=p.map((_,i):Point=>{
      const t=i/count;
      const d=width*(.48+rand()*.68)*(fork?1-t:sin(PI*t)**.62);
      return [normal[0]*d,normal[1]*d];
    });
    faults.push({p,width,lip});return p;
  }
  // Both rims pinch together at a tip. The incandescent layers share the
  // outline, including the pinched necks between wider pockets of magma.
  function seam({p,lip}:typeof faults[number],color:string,scale:number){
    const bank=(s:number)=>p.map(([u,v],i):Point=>[u+s*lip[i][0],v+s*lip[i][1]]);
    path([...bank(scale),...bank(-scale).reverse()],color);
  }
  const a=crack([-39,rand()*9-5],[37,rand()*13-7],mode===1?13*s:mode===2?-10*s:s*rand()*5,3.3+rand()*2.4,12);
  if(mode===0||mode===2)crack(a[3],a[10],(mode===0?8:17)*s,2.8,7);
  if(mode===3)crack([-24,15*s],[25,10*s],4*s,3.5,9);
  if(mode===4)crack([-13,-23],[14,26],6*s,2.7,9);
  for(let j=0;j<3+mode%4;j++){
    const i=2+Math.floor(rand()*8),v=j%2?s:-s;
    const fork=crack(a[i],[a[i][0]+(rand()-.5)*32,v*(13+rand()*14)],v*3,1.6+rand(),5,true);
    if(mode>=5)crack(fork[2],[fork[2][0]+10*s,fork[2][1]+6*v],2,.95,3,true);
  }
  heat(0,1,52,32,'#1e1225cf');
  for(const fault of faults){
    const {p,width}=fault;
    seam(fault,'#31192786',1.82);
    for(let i=1;i<p.length-1;i++){
      if(rand()>.81)continue;
      const [u,v]=p[i],side=rand()<.5?-1:1,h=width*(.4+rand()*1.36),w=h*(.7+.76*rand());
      const q=v+side*width*1.18;
      const rock:Point[]=[[u-w,q],[u-w*.6,q-h*.75],[u+w*.4,q-h],[u+w,q],[u+w*.5,q+h*.53],[u-w*.4,q+h*.6]];
      path(rock,'#392937');path(rock,'#291d2b',.68);
      path([rock[0],rock[1],rock[2],[u+w*.35,q],[u-w*.3,q+h*.28]],rand()<.62?'#73554d':'#594451');
      path(rock.slice(0,3),'#c68a60',.69);
      if(radius>15)path([rock[4],[u+w,q+h*.9],[u+w*.71,q+h*1.14]],'#8f6760');
    }
  }
  for(const f of faults)seam(f,'#170f20',1.19);
  for(const f of faults)seam(f,'#8a291c',.77);
  for(const fault of faults){
    const {p,width}=fault;
    seam(fault,'#ff6720',.43);
    for(let j=1;j<p.length-1;j++){
      const [u,v]=p[j];
      if(rand()<.46){heat(u,v,width*2.1,width*2,'#ff6a1ba6');path([p[j-1],p[j]],'#ffdb68',width*.25)}
      if(width>3&&rand()<.49)path([[u-2,v],[u,v-width*.52],[u+3,v],[u+.3,v+1.6]],'#ffbf45');
    }
  }
  c.restore();
}
