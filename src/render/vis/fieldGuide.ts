import type { FieldGuide } from '../../world/fieldGuide';
import { type Brush, pi, tau, sin, cos, sides, pose, arc, pale, bone, brass, dusk, frond } from './keeperBrush';
import { panel, oval, thread, ease } from './odysseyBrush';
import { night, red, aqua, gold, line, gleam, bead, drop, gauge } from './waymarkBrush';

type Guide<K extends FieldGuide['kind']> = Extract<FieldGuide,{kind:K}>;
const violet='#c3a0ff',ice='#88ddff',teal='#26aaa1',jade='#a4e59c',rust='#a2482c';

function board(c:Brush,t:number){
  for(const s of sides)line(c,s*8,12,s*8,-8,brass,3);
  panel(c,[-14,-7,0,-14,14,-7,13,6,-13,6],'#794834',bone);
  for(const s of sides){
    pose(c,5*s,-6,.14*s+.14*sin(t*4+s));
    panel(c,[-4,0,4,0,4,11,1,9,-4,11],s<0?bone:pale,dusk,1);
    line(c,-2,4,2,4,rust);line(c,-2,7,0,7,rust);bead(c,0,0,1.7,red);c.restore();
  }
  gleam(c,0,-10,2.4+.6*sin(5*t),violet);
}
function leaf(c:Brush,x:number,y:number,angle:number,len:number,color:string){
  pose(c,x,y,angle);frond(c,len,6,1,color,pale);c.restore();
}
function flame(c:Brush,x:number,y:number,t:number){
  const lean=2.4*sin(6*t);
  pose(c,x,y);
  panel(c,[-6,2,-5,-6,-3,-3,lean,-13,4,-5,6,-7,6,1,3,5,-3,5],'#f86529','#ffb248');
  drop(c,0,1,.53,gold);c.restore();
}
function skull(c:Brush,x:number,y:number){
  pose(c,x,y);
  panel(c,[-7,-2,-4,-6,4,-6,7,-2,6,3,3,4,3,7,-3,7,-3,4,-6,3],bone,night,1.6);
  for(const s of sides)oval(c,s*2.9,0,1.8,2,dusk,.3*s);
  line(c,0,4,0,6,dusk,1.2);c.restore();
}
function harvest(c:Brush,m:Guide<'gather'>,t:number){
  const {tint}=m,pulse=sin(3.8*t);
  switch(m.art){
    case 'amberbole':
      panel(c,[-10,9,-8,-2,-12,-9,-7,-12,-3,-5,3,-12,9,-9,1,-1,0,11],'#a05c33','#ffc175',1.7);
      line(c,-5,7,-4,-1,'#562e26',2.3);
      drop(c,6,3+pulse,.89+.09*pulse,tint);
      break;
    case 'gloomcap':
      for(const s of sides){
        pose(c,5*s,s*3,s*.25);c.scale(s<0?1:.74,s<0?1:.74);
        thread(c,1,10,-1,6,0,-1,bone,3);
        oval(c,0,0,8,2.8,teal);
        panel(c,[-9,0,-6,-6,-1,-9,4,-8,9,0],tint,night);
        oval(c,-3,-5,1.4,1.4,teal);oval(c,3,-3,1,1,teal);c.restore();
      }
      for(let i=0;i<3;i++){
        const f=(t*.57+i/3)%1;
        pose(c,6+3*sin(i*3+f*2),-3-f*10,0,sin(pi*f));bead(c,0,0,1.5,tint);c.restore();
      }
      break;
    case 'geode':
      panel(c,[-13,3,-10,-4,-5,2,0,4,11,-3,13,5,6,11,-7,10],'#604779',violet);
      for(const s of [-1,1,0]){
        pose(c,s*3,5,s*.63);const y=s?-13:-18;
        panel(c,[-3,0,-3,y+4,0,y,3,y+4,3,0],tint,'#513770');
        line(c,1,-2,1,y+5,'#8766db',2);c.restore();
      }
      gleam(c,0,-9,2+pulse,pale);
      break;
    case 'sunstone':
      panel(c,[-13,-3,-7,2,0,4,11,-5,13,3,6,11,-7,11],'#b46736',tint);
      pose(c,0,-4,.46*t);
      for(let i=0;i<8;i++){c.rotate(pi/4);line(c,6,0,10,0,gold,2);}
      bead(c,0,0,5,tint);c.restore();
      break;
    case 'frostvein':
      panel(c,[-12,5,-9,-7,0,-13,9,-7,12,5,5,10,-6,10],'#356892',ice);
      pose(c,0,-1);
      for(let i=0;i<6;i++){
        c.rotate(pi/3);line(c,0,0,9,0,pale,2);
        for(const s of sides)line(c,4,0,6+1.2*pulse,s*2.8,tint,1.7);
      }
      c.restore();
      break;
    case 'marrowheap':
      for(const s of sides){
        pose(c,0,2,s*(.53+.07*pulse));line(c,-12,0,12,0,bone,3.5);
        for(const k of sides)for(const h of sides)bead(c,k*12,h*1.6,2.1,tint);
        c.restore();
      }
      skull(c,0,-3);
      break;
    case 'cinderbloom':
      for(const s of sides){
        leaf(c,0,10,-pi/2+s*(.99+.13*pulse),15,'#c3311c');
        leaf(c,0,8,-pi/2+s*.69,16,'#ff8735');
      }
      flame(c,0,1,t);break;
    case 'tideglass':
      panel(c,[-4,8,-6,-6,2,-13,8,-8,5,6],teal,tint,2);
      line(c,3,-9,-2,3,pale,1.8);
      thread(c,-12,1,-3,10,5,2,'#36c8c8',5);
      thread(c,-12,0,-6,9,4,1,pale,2.1);
      arc(c,7,2,5,5,-pi*.9+.3*pulse,pi*.86,tint,2.7);break;
    case 'cropstone':
      for(const s of sides){
        pose(c,0,6,s*.39+.12*pulse);
        line(c,0,0,0,-18,tint,2);
        for(let i=0;i<3;i++)for(const k of sides)oval(c,2*k,-7-3.6*i,1.7,2.8,gold,k*.65);
        c.restore();
      }
      panel(c,[-10,9,-5,2,2,1,9,4,11,10],'#906447',bone);break;
    case 'aetherbloom':
      pose(c,0,-2);
      for(let i=0;i<6;i++){
        c.rotate(pi/3);oval(c,9+.95*pulse,0,4.5,2.9,tint);
      }
      oval(c,0,0,6,6,'#7e56aa');gleam(c,0,0,4+.5*pulse,pale);c.restore();break;
    case 'gather':
      for(const s of sides)leaf(c,0,0,-pi/2+s*.6+.13*pulse,14,jade);
      panel(c,[-12,-1,12,-1,8,9,-8,9],brass,bone,2);line(c,-7,4,7,4,dusk);break;
  }
}

/** Lattice emblems show the topology only. Their shimmer is decorative
 *  and never reproduces an answer or a live puzzle sequence. */
function court(c:Brush,m:Guide<'court'>,t:number){
  const a=m.art,b=sin(4*t);
  switch(a){
    case 'harp':case 'mute':{
      const mute=a==='mute',col=mute?ice:gold;
      thread(c,-10,-10,-10,10,7,11,col,3);
      line(c,7,11,10,-12,col,2.7);
      thread(c,-10,-10,0,-4,10,-12,col,2.4);
      for(let j=-1;j<=1;j++){
        const x=j*4,y=5+j*2;
        if(!mute)thread(c,x,-8,x+1.8*sin(9*t+j),0,x,y,bone,1.2);
        else{
          line(c,x,-8,x-b,-4,pale);line(c,x,y,x+1.5*b,2,pale);
        }
      }
      if(!mute)bead(c,-1,0,3.3,red);
      else line(c,-10,6,11,-6,violet,2.3);
      break;
    }
    case 'cross':case 'rail':case 'stitch':case 'facet':{
      const n=a==='cross'?5:a==='rail'?3:4,spacing=23/n;
      for(let i=0;i<n;i++)for(let j=0;j<n;j++){
        const u=i-(n-1)/2,v=j-(n-1)/2;
        if(a==='cross'&&u&&v||a==='stitch'&&i===j&&(i===1||i===2))continue;
        if(a==='facet'&&Math.abs(u)+Math.abs(v)!==2)continue;
        const x=u*spacing,y=v*spacing;
        const light=.5+.5*cos(t*3-u*.9-v*.6);
        pose(c,x,y,a==='facet'?pi/4:0,.67+light*.33);
        const r=spacing*(a==='facet'?.25:.31);
        panel(c,[-r,-r,r,-r,r,r,-r,r],light>.75?pale:a==='stitch'?violet:ice,a==='stitch'?'#a084ce':aqua,1);
        c.restore();
      }
      break;
    }
    case 'wheel':
      arc(c,0,0,10,10,0,tau,brass,2);
      for(let i=0;i<10;i++){
        const theta=i*tau/10,x=cos(theta),y=sin(theta);
        line(c,0,0,8*x,8*y,'#976540',1.25);
        bead(c,11*x,11*y,2.1,gold);
      }
      gleam(c,11*cos(2*t),11*sin(2*t),3,pale);bead(c,0,0,3,gold);break;
    case 'song':
      pose(c,0,.75*b,.07*b);
      for(const s of sides){
        oval(c,-1+s*6,6-s*2,4.5,3.25,ice,-.46);
        line(c,2+s*6,6-s*2,2+s*6,-9-s*2,pale,2.1);
      }
      line(c,-4,-7,8,-11,ice,3.6);c.restore();
      arc(c,-6,-2,6+b,9,pi*.9,pi*1.34,violet,2);
      break;
    case 'flies':
      for(const s of sides)leaf(c,0,11,-pi/2+s,15,teal);
      for(let i=0;i<3;i++){
        const u=3*t+i*2.1,x=8*cos(u*.72+i),y=-5+5*sin(u);
        pose(c,x,y,0,.4+.45*(.5+.5*cos(u)));oval(c,0,0,4,4,'#7ccb60');c.restore();
        gleam(c,x,y,2.45,pale);
      }
      break;
    case 'tempo':
      panel(c,[-10,10,-3,-11,3,-11,10,10],rust,gold,1.7);
      pose(c,0,6,.61*sin(5*t));line(c,0,0,0,-20,pale,2);
      panel(c,[-3,-11,-3,-16,3,-16,3,-11],ice,dusk);c.restore();
      line(c,-9,9,9,9,gold,3);bead(c,0,6,2.5,pale);break;
    case 'accord':
      for(const s of sides){
        pose(c,7*s,-10,s*.2*b);
        line(c,0,0,0,6,bone,2);
        panel(c,[0,4,5,11,0,18,-5,11],violet,pale,1.6);
        line(c,0,7,0,15,'#60399a');c.restore();
      }
      arc(c,0,2,11,10,.72,pi-.72,bone,1.6);break;
    case 'ember':
      for(let i=0;i<8;i++)bead(c,12*cos(i*pi/4),11*sin(i*pi/4),2+.4*sin(i+5*t),'#ff7a3c');
      flame(c,0,3,t);break;
    case 'iceLatch':case 'iceLattice':{
      const pair=a==='iceLattice';
      for(const s of sides){
        if(!pair&&s<0)continue;
        const y=pair?s*6:0,x=-s*(4+4*sin(2.8*t)),r=pair?4.4:6;
        line(c,-12,y+r,12,y+r,ice,2);
        arc(c,s*9,y,3.5,3.5,0,tau,gold,2);
        panel(c,[x-r,y-r,x+r,y-r,x+r,y+r,x-r,y+r],'#3ca7db',pale,1.6);
        line(c,x-r/2,y+r/2,x+r/2,y-r/2,aqua,1.8);
      }
      break;
    }
    case 'grave':
      panel(c,[-12,8,-12,-5,-8,-10,-3,-10,1,-6,1,8],'#6a727d',bone);
      line(c,-8,-4,-4,-4,bone);line(c,-8,0,-5,0,bone);
      pose(c,5,4,.46+.15*b);
      line(c,0,0,0,-13,brass,2.7);arc(c,0,-14,3,3,0,tau,bone,2);
      panel(c,[-4,-3,4,-3,4,3,0,7,-4,3],pale,night);c.restore();break;
    default:
      panel(c,[0,-13,11,0,0,13,-11,0],'#575892',ice,2);
      gleam(c,0,0,4+b,pale);
  }
}

/** The same cached portrait as the encounter UI, with a distinct frame
 *  for the reason this particular actor is being tracked. */
function target(c:Brush,m:Guide<'writ'|'straggler'>,t:number,tile?:HTMLCanvasElement){
  const b=sin(4*t);
  if(m.kind==='writ'){
    pose(c,0,-1,.055*b);
    panel(c,[-11,-12,11,-12,11,13,6,11,2,13,-4,11,-10,13],bone,brass,1.7);
    line(c,-10,-10,10,-10,'#fff3c7',1.6);
    oval(c,0,0,9.8,9.8,'#484052');
  }else{
    pose(c,0,0);
    oval(c,0,0,14,14,'#594352');
  }
  if(tile){
    const size=m.kind==='writ'?23:27;
    c.drawImage(tile,-size/2,-size/2,size,size);
  }else skull(c,0,0);
  if(m.kind==='writ'){
    bead(c,0,-11,2.7,brass);
    pose(c,8,8,-.25+.21*sin(5*t));
    if(m.phase==='posted'){
      panel(c,[-3,0,-3,8,0,6,3,8,3,0],red,rust);bead(c,0,0,4.6,'#dc382b');
      arc(c,0,0,3,3,0,tau,bone,1.3);
    }else{
      panel(c,[0,-5,5,0,0,6,-5,0],gold,dusk,1.5);gleam(c,0,0,2,pale);
    }
    c.restore();
  }else{
    for(const s of sides){
      const x=s*(14+.9*b);
      thread(c,10*s,-10,x*1.21,0,10*s,10,red,2.5);
      panel(c,[x, -3,x-s*4,0,x,3],pale,red,1);
    }
    for(let i=0;i<m.remaining;i++)bead(c,(i-(m.remaining-1)/2)*5,13,2.1,red);
  }
  c.restore();
}

/** On the edge, several stone and rift portraits collapse into the same
 *  bright point. Keep the material from the actual destruction effect and
 *  show its source still working. No implied spawn timer. */
function nest(c:Brush,m:Guide<'nest'>,t:number,portrait?:HTMLCanvasElement){
  const beat=sin(4*t);
  pose(c,0,-1);
  switch(m.art){
    case 'ossuary':
      for(const s of sides){
        line(c,s*10,-8,s*10,6,brass,3);
        bead(c,s*10,-8+beat,2.8,'#bc9aff');
      }
      line(c,-10,7,10,7,brass,3);
      skull(c,0,-2+beat);
      break;
    case 'cinders':
      for(const s of sides)panel(c,[s*5,8,s*12,-2,s*11,9],'#9e3a2f',red);
      flame(c,0,0,t);break;
    case 'scar':
      for(const s of sides){
        pose(c,s*beat,0);
        panel(c,[0,-13,9*s,-5,4*s,-3,10*s,3,0,10,4*s,2,1*s,-2,5*s,-4],'#8460c3',violet,1.5);
        c.restore();
      }
      gleam(c,0,1,3+beat,jade);break;
    case 'sling':
      line(c,-10,8,9,8,bone,2.5);
      for(const s of sides)line(c,s*7,7,0,-4,brass,3);
      pose(c,0,-3,.17*beat);
      line(c,-9,3,10,-7,pale,2.6);bead(c,-9,3,3,brass);
      line(c,10,-7,11,2,brass);bead(c,11,2,3.2,red);c.restore();break;
    case 'rime':
      for(const s of [-1,1,0]){
        const h=s?12:20+beat;
        pose(c,s*4,8,s*.65);
        panel(c,[-4,0,-4,5-h,0,-h,4,5-h,3,0],'#519ecb',ice);
        line(c,0,2-h,-1,-3,pale,1.6);c.restore();
      }
      break;
    case 'resonance':
      panel(c,[-4,8,-4,-8,0,-12,4,-8,4,8],'#536cb5',aqua,1.5);
      for(const s of sides){
        pose(c,0,-2);c.scale(s,1);
        arc(c,0,0,8,9,-.7,.7,pale,2);
        arc(c,0,0,12+beat,12+beat,-.62,.62,aqua,1.8);c.restore();
      }
      gleam(c,0,-2,2+beat,pale);break;
    case 'gills':
      for(const s of sides){
        pose(c,s*4,1,s*.44);oval(c,0,0,6,9,'#70ba6a');
        for(const j of [-1,0,1])arc(c,0,3*j-1,5,3,.2,pi-.2,bone,1.35);
        c.restore();
      }
      for(let i=0;i<3;i++)bead(c,i*5-5,-10+1.7*sin(t*3+i),1.8,jade);break;
    case 'clutch':
      for(const s of [-1,1,0]){
        pose(c,s*7,s?3:-3,s*.3+.1*beat);
        oval(c,0,0,5.2,8,rust);oval(c,0,-1,4.3,7,bone);
        thread(c,-2,-2,4,-5,1,3,'#bc6729',2.6);c.restore();
      }
      break;
    case 'wilt':
      pose(c,0,-2);
      for(let i=0;i<6;i++){
        c.rotate(pi/3);oval(c,8+beat,0,5,3.4,'#ec789e',.25);
      }
      c.scale(.78,.78);skull(c,0,0);c.restore();break;
    case 'caul':
      for(const s of sides)thread(c,s*9,-9,s*3,-3,s*6,9,red,2);
      oval(c,0,1,7+beat,9,'#bb3c5c');
      arc(c,0,0,6+beat,9,pi,pi*1.52,'#ffc6c0',2);
      bead(c,0,1,4,violet);break;
    case 'well':
      oval(c,0,5,12,5,teal);arc(c,0,5,11,4,0,tau,ice,2);
      pose(c,0,-4+beat,pi);drop(c,0,0,.82,aqua);c.restore();
      for(const s of sides)oval(c,s*2,-4+beat,1,1.55,night);break;
    case 'ribs':
      line(c,0,9,0,-11,bone,3);
      for(let i=0;i<4;i++)for(const s of sides){
        const y=i*5-10;
        thread(c,0,y,s*(14-i+beat),y-3,s*(10-i),y+4,bone,2.2);
      }
      break;
    case 'jar':
      panel(c,[-6,-9,6,-9,6,-5,10,0,6,8,-6,8,-10,0,-6,-5],'#873a32',gold,1.8);
      line(c,-7,-11,7,-11,bone,2.6);
      for(const s of sides)for(let i=-1;i<=1;i++)line(c,0,0,s*(6+.65*beat),i*3,bone,1.5);
      oval(c,0,0,3.5,5,night);bead(c,0,0,2.1,red);break;
    case 'tunnel':
      for(const s of sides)panel(c,[0,-6,s*12,6,s*13,9,0,8],'#ab6336',brass);
      oval(c,0,5,6,4,night);for(const s of sides)bead(c,s*2.2,4+beat,1.25,gold);
      for(let j=0;j<3;j++)bead(c,j*6-6,-7+2.4*sin(t*5+j),1.9,brass);break;
    case 'comb':
      for(const s of [-1,1,0]){
        pose(c,6*s,s?3:-7);
        panel(c,[-5,-3,0,-6,5,-3,5,3,0,6,-5,3],rust,gold,1.8);
        bead(c,0,0,2.5+beat*.55,gold);c.restore();
      }
      break;
    default:
      if(portrait)c.drawImage(portrait,-12,-13,24,24);
      else oval(c,0,0,7+beat,9,brass);
  }
  c.restore();
  // Shared three-tooth plinth for structures.
  for(const i of [-1,0,1])line(c,i*6-1.6,12-Math.abs(i),i*6+1.6,12-Math.abs(i),bone,2.6);
}

export function drawFieldGuide(c:Brush,m:FieldGuide,t:number,portrait?:HTMLCanvasElement,paid=1,from?:number){
  switch(m.kind){
    case 'board':return board(c,t);
    case 'gather':{
      harvest(c,m,t);
      const start=from??m.claimed,progress=start+(m.claimed-start)*ease(paid);
      gauge(c,progress/Math.max(1,m.need),m.tint);
      if(paid<1){
        const a=pi*(.79-.58*progress/Math.max(1,m.need));
        gleam(c,18*cos(a),18*sin(a),3*sin(paid*pi),pale);
      }
      return;
    }
    case 'court':return court(c,m,t);
    case 'nest':return nest(c,m,t,portrait);
    default:return target(c,m,t,portrait);
  }
}
