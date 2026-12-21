// The simulation owns the two collars. Nothing along the hanging span is solid.
// This painter is also compiled directly into the World Fieldbook.
type Spot = { x: number; y: number };
type Chain = { pos: Spot; radius: number; rot?: number; chainEnd?: Spot };
const tau = 2 * Math.PI;

export function ironSocket(g: CanvasRenderingContext2D, d: Chain): void {
  const {x,y}=d.pos, r=d.radius;
  g.save();
  g.translate(x,y);
  const grad=g.createRadialGradient(0,1,0,0,1,r*1.8);
  grad.addColorStop(0,'#190f1bef');
  grad.addColorStop(.61,'#29141ba9');
  grad.addColorStop(1,'#47221c00');
  g.fillStyle=grad;
  g.fillRect(-r*2,-r*2,r*4,r*4);
  g.lineWidth=1.2;
  for(let j=0;j<3;j++){
    g.fillStyle=['#402d33','#926451','#26212c'][j];
    g.strokeStyle=['#241726','#e9a55c','#572e29'][j];
    g.beginPath();
    for(let i=0;i<8;i++){
      const t=i*tau/8+.32;
      g.lineTo(Math.cos(t)*r*(1-j*.25),Math.sin(t)*r*(.77-j*.2)-j*1.65);
    }
    g.closePath();g.fill();g.stroke();
  }
  for(let i=0;i<6;i++){
    const a=i*tau/6;
    g.fillStyle=i<3?'#b7835d':'#ffcd85';
    g.beginPath();g.arc(.76*r*Math.cos(a),.54*r*Math.sin(a)-1.8,1.35,0,tau);g.fill();
  }
  g.restore();
}

export function titanChain(g: CanvasRenderingContext2D, d: Chain, t: number, hero?: Spot): void {
  const p=d.pos, end=d.chainEnd, turn=d.rot??0;
  const scale=Math.min(1.7,Math.max(.76,d.radius/11));
  const phase=turn+t*tau/4, sway=Math.sin(phase);
  const lift=(end?54:82)*scale;
  const sign=Math.cos(turn)<0?-1:1;
  const dx=end?end.x-p.x:sign*scale*(31+18*sway);
  const dy=end?end.y-p.y:-lift*(.91+.064*Math.sin(phase*2+.4));
  function at(u:number):Spot{
    const bow=Math.sin(Math.PI*u);
    return {x:p.x+u*dx+bow*scale*(12*Math.sin(phase-2*u)+6*Math.sin(4*u+turn)),
      y:p.y-3+dy*u-(end?bow*lift*(.92+.08*Math.cos(phase)):bow*scale*6*Math.cos(phase-u*3))};
  }
  // Equal distances along the curve keep the heavy links interlocked at the crest.
  const samples=[at(0)], lengths=[0];
  for(let i=1;i<=32;i++){
    const a=at(i/32), b=samples[i-1];
    samples.push(a); lengths.push(lengths[i-1]+Math.hypot(a.x-b.x,a.y-b.y));
  }
  const n=Math.max(7,Math.round((end?Math.hypot(dx,dy)+lift*.6:lift)/(8*scale)));
  const pitch=lengths[32]/n;
  g.save();
  g.lineCap='round';
  let j=1;
  for(let i=0;i<n;i++){
    const s=(i+.5)*pitch;
    while(j<32 && lengths[j]<s)j++;
    const a=samples[j-1],b=samples[j],u=(s-lengths[j-1])/Math.max(.001,lengths[j]-lengths[j-1]);
    const x=a.x*(1-u)+b.x*u,y=a.y*(1-u)+b.y*u;
    const near=hero?Math.min(1,Math.max(0,(47-Math.hypot(x-hero.x,y-hero.y))/24)):0;
    const w=pitch*.82,h=scale*(i%2===0?3.95:1.78);
    g.save();g.translate(x,y);
    if(near>0){
      // Clip just the passing link. Never punch holes in the scene or hero.
      g.globalAlpha*=1-near*.46;
      const span=Math.ceil(w+5*scale);
      g.beginPath();
      for(let y0=-span;y0<span;y0+=3){
        g.rect(-span,y0,span*2,3-1.4*near);
        for(let x0=-span;x0<span;x0+=4)g.rect(x0+(y0%2?2:0),y0+3-1.4*near,1.35,1.4*near);
      }
      g.clip();
    }
    g.rotate(Math.atan2(b.y-a.y,b.x-a.x));
    function arc(c:string,breadth:number,a0:number,a1:number){
      g.strokeStyle=c;g.lineWidth=breadth;
      g.beginPath();g.ellipse(0,0,w,h,0,a0,a1);g.stroke();
    }
    arc('#2b1e2c',3.4*scale,0,tau);
    arc(i%2===0?'#957567':'#725449',2.34*scale,0,tau);
    arc('#dab08a',1.17*scale,3.29,5.86);
    arc('#f08b46',.88*scale,.3,1.96);
    arc('#ffe1af',.85*scale,3.8+.43*Math.sin(phase+i),4.35+.43*Math.sin(phase+i));
    g.restore();
  }
  g.restore();
}
