import { type Brush, arc, bone, brass, glint, oval, panel, pearl, pi, pose, ramp, sides, sin, tau, thread } from './callingBrush';

const ink='#0e1426', dusk='#293357', ice='#89f5ff', amber='#ff9b72';
export const pageSealMs=1590;

/** The same passing spirit meets each page, but the page itself closes.
 * The glyphs are drawn on the actual row, dock tile or folded menu. */
export function paintPageSeal(c:Brush,entry:string,tint:string,ms:number,quiet:boolean) {
  const t=quiet ? .58 : ms/pageSealMs;
  const u=ramp(t,.04,.41),recoil=sin(pi*ramp(t,.28,.56));
  pose(c,0,0,0,quiet?1:ramp(t,0,.11)*(1-ramp(t,.69,1)));
  c.lineJoin=c.lineCap='round';
  const halo=c.createRadialGradient(0,0,10,0,0,27);
  halo.addColorStop(0,'#080d20');halo.addColorStop(.5,'#0c152bec');halo.addColorStop(1,'#0f152500');
  c.fillStyle=halo;c.fillRect(-28,-28,56,56);
  const bar=(x:number,y:number,a:number,b:number,col:string,w=1.6)=>thread(c,x,y,(x+a)/2,(y+b)/2,a,b,col,w);
  const fold=1-u;
  pose(c,0,1+2*recoil);
  switch(entry){
    case 'inventory': {
      // Cord pulls the mouth of a travel pack shut.
      const r=5+6*fold;
      panel(c,[-r,-9,r,-9,10,1,9,9,5,11,-6,11,-10,8,-10,0],dusk,tint,1.7);
      thread(c,-5,-8,0,-22,5,-8,brass,2.1);
      for(const d of sides)thread(c,0,-3,4*d,-7,13*d*u,-2+4*fold,brass,2);
      panel(c,[-8,1,8,1,7,6,0,8,-7,6],ink,brass);
      pearl(c,0,4,2,bone);break;
    }
    case 'character':
      // The collar closes around a departing silhouette.
      for(const d of sides){
        pose(c,d*4*fold,0);c.scale(d,1);
        panel(c,[0,10,11,10,12,2,6,-2,0,4],dusk,tint,1.5);
        bar(0,8,7,1,brass,2);c.restore();
      }
      oval(c,0,-5-2*u,5,6,tint);
      thread(c,-3,-5,1,-3,4,-6,dusk,2);
      break;
    case 'passives':
      for(const d of sides){
        const x=d*(10-3*u);
        thread(c,0,10,0,-4,x,-6,tint,1.7);
        thread(c,0,7,x,8,12*d,3,brass,1.6);
        pearl(c,x,-6,3,ice);pearl(c,12*d,3,2.2,bone);
      }
      pearl(c,0,10,3,brass);glint(c,0,-10,5,tint);break;
    case 'map':
      for(let i=-1;i<=1;i++){
        const width=8-3*u,x=(i-.5)*width,s=i===0?1:-1;
        panel(c,[x,-9+s*2,x+width,-9-s*2,x+width,9-s*2,x,9+s*2],i===0?dusk:ink,tint,1.5);
        bar(x+1,1+s*2,x+width-1,1-s*2,brass,1.5);
      }
      pearl(c,-2,-3,2.6,amber);break;
    case 'journal':
      panel(c,[-8,-10,8,-10,8,11,-8,11],bone,brass);
      for(let i=-6;i<=6;i+=4)bar(-4,i,5,i,dusk,1.3);
      panel(c,[-8,-10,-8+16*u,-12,-8+16*u,9,-8,11],dusk,tint,1.7);
      bar(-5,-10,-5,9,brass,2);bar(3,5,3,14,amber,2.5);break;
    case 'skills':
      for(let j=0;j<3;j++){
        pose(c,0,0,pi*2*j/3+fold*.8);
        const y=-9-5*fold;
        panel(c,[0,y-4,5,y+2,0,y+6,-5,y+2],dusk,tint,1.5);
        c.restore();
      }
      glint(c,0,0,6,bone);break;
    default:
      // A fitted case for any inventory-backed container.
      panel(c,[-11,0,11,0,10,10,-10,10],dusk,brass,1.6);
      pose(c,-10,0,-.64*fold);
      panel(c,[0,0,0,-5,4,-9,16,-9,20,-5,20,0],ink,tint,1.6);
      bar(4,-7,4,0,brass,2);bar(16,-7,16,0,brass,2);c.restore();
      pearl(c,0,3,3,bone);
  }
  c.restore();
  // A thread of the hub's own light recoils and leaves two crossed ties.
  for(const d of sides){
    const x=d*(17-6*u);
    arc(c,0,0,17,17,d*pi/2-.8*u,d*pi/2+.8*u,tint,1.1);
    const k=ramp(t,.16,.42);
    if(k>0){
      const ex=x*(1-2*k),ey=-10+21*k;
      bar(x,-10,ex,ey,ink,3.4);bar(x,-10,ex,ey,amber,1.35);
      pearl(c,ex,ey,1.6,brass);
    }
  }
  const y=-4-12*u-3*recoil;
  thread(c,1,y,12*fold,y-3,5+3*sin(t*tau),y-6,tint,2.4);
  pearl(c,0,y,3.3,ice);glint(c,0,y,3+3*recoil,bone);
  c.restore();
}
