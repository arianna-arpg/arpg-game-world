// Original Aether and Highlands finishes. Draw after cutouts and masonry,
// including marks that extend into this crop from a neighbouring chunk.
import { Edges } from './edges.js';
import { Wild } from './wild.js';
const {sin,cos,abs,max,min,floor,atan2,PI}=Math,T=2*PI;
const {seed,rand,clamp}=Wild;
// A shifting pad and the empty sky it leaves behind have the same baked
// silhouette. Only the permanent banks receive this lip. The flux layer
// owns every moving platform, even when it happens to touch the shore.
const openSky = new Set(['cloud_void','flux_void','cloud_lane','cloud_flux','cloud_flux_b','cloud_flux_c']);
function shelf(q,b,walk,night){
 const cell=walk.cell,shade=Edges.tools(q);
   const light=night?'#dad0fb':'#fffef1',middle=night?'#a09ad5':'#d9ebff',dark=night?'#68649a':'#88a9cc';
   const facing=[[0,-1],[1,0],[0,1],[-1,0]];
   for(let Y=(floor(b.y/cell)-3)*cell;Y<b.y+b.h+3*cell;Y+=cell)for(let X=(floor(b.x/cell)-3)*cell;X<b.x+b.w+3*cell;X+=cell){
    const x=X+cell*.5,y=Y+cell*.5;
    if(!openSky.has(walk.regionAt(x,y)))continue;
    const n=rand(seed(X,Y)+177);
    for(const [dx,dy] of facing){
     const k=walk.regionAt(x+dx*cell,y+dy*cell);
     if(!/^(ground|aureate_court|cloud_frail|span_veiled)$/.test(k))continue;
     const u=x-b.x+dx*cell*.5,v=y-b.y+dy*cell*.5;
     q.save();q.translate(u,v);q.rotate(atan2(dx,-dy));
     shade.wash(0,cell*.15,cell*1.42,cell*.88,dark+'b7');
     shade.wash(0,-cell*.22,cell*1.78,cell*.95,middle+'d8');
     for(let j=-1;j<=1;j++){
      const U=cell*(j*.38+(n()-.5)*.2),V=cell*(n()*.12-.1);
      const R=cell*(.32+.37*n()),H=cell*(.23+.25*n());
      const f=q.createLinearGradient(0,V-H,0,V+H);
      f.addColorStop(0,middle+'00');f.addColorStop(.49,middle+'ee');
      f.addColorStop(.78,dy<0?light:middle);f.addColorStop(1,dy<0?middle:dark);
      q.fillStyle=f;q.beginPath();q.ellipse(U,V,R,H,-.18,0,T);q.fill();
      shade.wash(U-R*.27,V+H*.17,R*1.38,H*1.27,light+(dy<0?'ac':'77'));
      if(n()<.29)shade.dot(U,V+H+n()*4,1.3,light+'b0')
     }
     q.restore()
    }
   }

}

// Use one axis per connected stair run, seeded from its first world cell.
function ascents(c,b,f){
 const {line,shape,grad,at,flake,wash}=Edges.tools(c);
 const z=f.cell,visited=new Set(),adj=[[1,0],[-1,0],[0,1],[0,-1]];
 const tag=(x,y)=>f.regionAt((x+.5)*z,(y+.5)*z);
 c.save();c.translate(-b.x,-b.y);
 for(let i=floor((b.x-130)/z);i<=(b.x+b.w+130)/z;i++)for(let j=floor((b.y-130)/z);j<=(b.y+b.h+130)/z;j++){
  if(tag(i,j)!=='tier_ramp'||visited.has(i+':'+j))continue;
  const cells=[];
  const add=(x,y)=>{
   const k=x+':'+y;
   if(x>=0&&y>=0&&x<f.cols&&y<f.rows&&!visited.has(k)&&tag(x,y)==='tier_ramp'){
    visited.add(k); cells.push([x,y])
   }
  };
  add(i,j);if(!cells.length)continue;
  for(const [x,y] of cells)for(const [u,v] of adj)add(x+u,y+v);
  cells.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  let nx=0,ny=0,X=0,Y=0;
  for(const [x,y] of cells){
   X+=(x+.5)*z;Y+=(y+.5)*z;
   for(const [u,v] of adj){
    const k=tag(x+u,y+v),p=k==='butte_top'?1:k==='ground'?-1:0;
    nx+=p*u;ny+=p*v
   }
  }
  X/=cells.length;Y/=cells.length;
  const a=atan2(ny,nx)+PI/2,n=rand(seed(...cells[0]));
   // Fit a worn spine in the cut. Its shoulders and aprons overlap both
   // neighbours. No square clip or flat fill at the first or last riser.
   const {arc,alpha}=Edges.tools(c),axis=cells.map(([i,j])=>{
    const dx=(i+.5)*z-X,dy=(j+.5)*z-Y;
    return {u:dx*cos(a)+dy*sin(a),v:-dx*sin(a)+dy*cos(a)}
   });
   const end=max(...axis.map(p=>p.v))+z*.43,start=min(...axis.map(p=>p.v))-z*.43;
   const W=min(55,max(28,cells.length*z*z/(end-start)*.46));
   at(X,Y,a,()=>{
    const spine=v=>sin(v*.032)*2.3;
    const ramp=v=>clamp(min((v-start)/(1.8*z),(end-v)/(1.8*z)));
    for(const p of axis){
     wash(p.u,p.v,1.7*z,1.7*z,p.v<0?'#cb8e59b5':'#cf8d5899');
     for(let k=0;k<10;k++)flake(p.u+z*(n()-.5),p.v+z*(n()-.5),n()*15,1+n()*5,k%2?'#f4be7248':'#66342735',n,n()*.5)
    }
    for(let v=start-8;v<end+9;v+=9){
     const x=spine(v);
     wash(x,v,1.8*W,42,'#e6aa715c');
     for(const s of [-1,1]){
      const edge=x+s*(W+2+n()*6),big=ramp(v),r=4+n()*5+big*7;
      wash(edge,v,26,21,'#54272070');
      flake(edge,v+2,r+2,r*.9,'#542a27bc',n);
      flake(edge,v,r,r*.85,'#ae6236',n);
      flake(edge-s,v-2,r*.83,r*.54,'#e8a463',n);
      flake(edge-s*2,v-3,r*.63,r*.27,'#f9ca85',n);
      for(let k=0;k<6;k++)flake(edge+s*(n()*22-6),v+n()*23-11,n()*6,n()*3,k%2?'#713b2c7c':'#ffc777a9',n,n())
     }
    }
    for(let v=start+6;v<end-6;v+=12+n()*5){
     const x=spine(v),half=W*(.79+n()*.12),l=x-half-n()*6,r=x+half+n()*6;
     const h=1.3+n()*2.2,j=n()*4-2;
     alpha(.17+ramp(v)*.83,()=>{
      // Each line is a broken outcrop, with a sunward lip and a shallow
      // underside. Grit still shows between consecutive runs.
      const row=(l,r,d)=>{
       const m=(l+r)*.5;
       shape([l,v+d+1,l+4,v+d-2,m,v+d+j-2,r-2,v+d-1,r,v+d+2,r-6,v+d+4,m,v+d+j+h,l+3,v+d+h],grad(0,v-3,0,v+6,'#f4bd7e','#bb7242','#75412e'),'#713d2a',.9);
       line('#ffdb98',1.65,l+2,v+d,l+6,v+d-1.6,m,v+d+j-1.4,r-4,v+d-.6);
       arc(l+5,v+d-4,m,v+d-7,r-7,v+d-5,'#eec1848a',2)
      };
      if(n()<.5){const join=l+(r-l)*(.22+n()*.56);row(l,join,0);row(join+2,r,1.5)}
      else row(l,r,0)
     })
    }
    for(const b of [start,end]){
     const s=b<0?-1:1;
     wash(0,b,1.55*W,51,b<0?'#d6945aa0':'#d7996191');
     for(let k=0;k<144;k++){
      const u=n()*1.9-.89,v=b+s*(n()*73-26);
      const r=(n()**2)*max(1,7-abs(v-b)*.09);
      flake(u*(W+10),v,r+1,r*.5+.5,k%3?'#f5cb879b':'#79433387',n,n()*.9)
     }
     for(let k=0;k<7;k++){
      const x=(n()-.5)*W*1.25;
      arc(x,b-17*s,x-4,b+s*9,x+4,b+29*s,'#fee5a238',1+n()*3)
     }
    }
   });

 }
 c.restore()
}

// Lee ripples and clay fissures follow the actual movement bands.
function lee(c,b,f){
 const z=f.cell, at=(i,j)=>f.regionAt((i+.5)*z,(j+.5)*z);
 const {wash,line,arc}=Edges.tools(c);
 c.save();c.translate(-b.x,-b.y);
 for(let j=floor((b.y-3*z)/z);j<=(b.y+b.h+3*z)/z;j++)for(let i=floor((b.x-3*z)/z);i<=(b.x+b.w+3*z)/z;i++){
  const k=at(i,j);
  if(k!=='softsand'&&k!=='hardpan')continue;
  const n=rand(seed(i,j)),x=(i+.5)*z,y=(j+.5)*z,hard=k==='hardpan';
  wash(x,y,1.29*z,1.25*z,hard?'#ffeab956':'#62331864');
  const a=n()*z*.4, v=y+(n()-.5)*z*.72, u=x+(n()-.5)*z*.5;
  if(hard){
   if(n()<.6)continue;
   line('#8753386a',.89,u-9,v+2,u-5,v-1,u+1,v-1,u+7,v-7);
   line('#fce7a984',.83,u-5,v,u+1,v,u+4,v-3)
  }else{
   const w=z*.54+a;
   for(let t=0;t<3;t++){
    const Y=v+t*4;
    arc(u-w,Y+3,u,Y-5,u+w,Y-5,'#66371943',1.55);
    arc(u-w,Y+2,u,Y-6,u+w,Y-6,'#ffdd9888',.96)
   }
  }
 }
 c.restore()
}
export function finishBanks(c,zone,f,x,y,size){
 const b={x,y,w:size,h:size};
 if(zone.layoutType==='needles')ascents(c,b,f);
 if(zone.layoutType==='dunefield')lee(c,b,f);
 if(zone.theme.understory==='cloudsea'||/^aether/.test(zone.tileset)){
  c.save();shelf(c,b,f,zone.tileset==='aether_vesper');c.restore()
 }
}
