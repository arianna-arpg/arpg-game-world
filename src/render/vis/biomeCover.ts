/** The Wildlands and Sunlands underpainting. The world grid owns all
 * placements, including strokes spanning the edge of a cached chunk. */
import { noise } from './wallFinishes';
import { hash01, mix } from './color';
const pigments: Record<string,string>={
 // turf shade / mid / sun / bank / leaf shade / crown / rim / stone / petal
 meadow:'62794b 91a44d b6b95b bb9657 314f35 56803b a1bc54 898476 fff1b8',
 downs:'70594b 9c854d bba25c b18159 504338 825449 c28188 938574 e8a4b4',
 grassland:'8d7842 b39b50 d6bb67 bb8452 5d6038 8f8536 d8c164 9b7c62 e28248',
 forest:'35553b 668544 9baf56 ae8250 1e4432 478540 93bf50 7b8477 ffd56a',
 deepwood:'213e39 416647 73924a 806745 133830 286345 80ac52 6b7970 f0a658',
 heartwood:'30543f 668141 a5af54 ad793c 2a492d 587f31 d9bc44 868163 f9d274',
 gloamwood:'282437 423f51 626055 6e5553 1f2336 364459 748776 716971 b392d5',
 marsh:'364638 63733f 989344 806242 243d30 4c713f a5b455 747669 edac67',
 foothills:'5e6742 8d944d b5a75d b68f60 204033 377054 83a653 8e8573 f8ca72',
 highland:'51595a 797c67 a59c7d 967758 273f42 3b6359 7d966a 85838a d396ba',
 taiga:'506b75 809890 b0b9a1 7b736a 193640 246156 679382 687985 ff8877',
 tundra:'829dae b3c6cc e1e5d5 89867e 30454c 496462 98a08a 687484 a2d9f5',

 // Shade, middle, light, earth, dark leaf, leaf, sun leaf, mineral, flower
 beach:'ba8e53 d8b469 ebd396 ba8758 164d3a 428b48 a6c854 827361 ff855c',
 peninsula:'849556 b9b961 e1ce82 b3945f 204932 599341 c1d362 8a8168 ffa55a',
 strand:'a07a54 c5a467 e1c887 93714e 444d2d 878741 d4b861 746e66 e59762',
 brine_flats:'957659 bcaa83 d6c69c a08665 4d6042 838551 a9b96d 847870 f7be78',
 mangrove_tangle:'365c4e 607748 91a450 786041 17382d 357444 98b350 6b705c e59973',
 drowned_margin:'397d7c 699d87 abc08f 90845e 144737 34745c 90b667 536669 ff8968',
 jungle:'18483d 3e7347 87a34a 8c7247 102e2b 277047 a5c846 627164 f57e6b',
 needles:'884f36 b4763c cf9f52 924a32 49422a 858235 c6ae4d a04c36 ffbd5b',
 tableland:'904c36 be7449 e8ab67 ae5934 504635 8d853e cab458 ac533b f09b50',
 desert:'ac6938 d89a4e ecc77a ce8f4e 214a3a 428052 9ab858 af6748 f27951',
 sandsea:'b57037 e0a558 f3d688 d18f48 254b40 4a7e52 9db454 ab6643 f8a74d',
 saltflat:'ac9480 d0be9f e8e0bf bd955c 425141 679064 c4bf6d 987867 f6815c',
 hivesands:'945030 bf7139 e29e53 8f552c 494128 848c4b cbbc65 8c4c32 f8bb45',
 courtland:'996644 c78b51 e1b66b a55736 3b5537 768b46 d7b753 994b33 f39146'
};
const {sin,cos,floor,round,max,min,PI}=Math;
const ramps=new Map<string,string[]>();
export function biomeCover(c:CanvasRenderingContext2D,id:string|undefined,ox:number,oy:number,C:number):boolean {
 if (!id || !Object.hasOwn(pigments,id)) return false;
 const [lo,mid,lit,earth,deeps,leaf,tip]=pigments[id].split(' ').map(p=>'#'+p);
 const jungle=id==='jungle'||id==='mangrove_tangle',steppe=id==='grassland',crag=id==='highland',ice=id==='tundra';
 const alpine=crag||id==='foothills',sunlit=jungle||['beach','strand','peninsula','drowned_margin','needles','desert','tableland','sandsea','hivesands','courtland'].includes(id);
 const arid=sunlit&&!jungle&&!['beach','strand','peninsula','drowned_margin'].includes(id);
 let ramp=ramps.get(id);
 if(!ramp){ramp=Array.from({length:129},(_,i)=>i<64?mix(lo,mid,i/64):mix(mid,lit,(i-64)/64));ramps.set(id,ramp)}
 const width=steppe?245:crag?115:150,height=steppe?78:crag?174:133;
 // Render the three-unit colour sampling lattice in a single image upload.
 const x=floor(ox/3),y=floor(oy/3),n=Math.ceil(C/3)+2;
 const tile=document.createElement('canvas');tile.width=tile.height=n;
 const g=tile.getContext('2d')!, pixels=g.createImageData(n,n), rgba=pixels.data;
 const colors=ramp.map(k=>parseInt(k.slice(1),16));
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const u=(x+i)*3,v=(y+j)*3;
  const yy=v+u*(jungle?-.18:arid?.26:.08)+15*sin(u*.014+v*.016);
  const a=u+v*(alpine?.65:.22),b=v+u*(steppe?.19:.05);
  const q=sunlit?.49*noise(u/136,yy/121)+.29*noise(u/70,yy/(arid?41:61))+.14*noise(u/47,yy/(arid?15:32))+.08*noise(u/12,v/8):
    noise(a/width,b/height)*.58+noise(a/64+8,b/52)*.25+noise(a/17,b/13)*.12+noise(a/7,b/4)*.05;
  const color=colors[max(0,min(128,round(128*(.5+(q-.5)*(sunlit?1.24:1.13)))) )],k=4*(j*n+i);
  rgba[k]=color>>16;rgba[k+1]=color>>8&255;rgba[k+2]=color&255;rgba[k+3]=255;
 }
 g.putImageData(pixels,0,0);
 c.save();c.translate(-ox,-oy);c.imageSmoothingEnabled=false;c.drawImage(tile,x*3,y*3,n*3,n*3);
 const step=jungle?24:31;
 for(let j=floor((oy-50)/step);j<(oy+C+50)/step;j++)for(let i=floor((ox-50)/step);i<(ox+C+50)/step;i++){
  let h=0;const r=()=>hash01(i,j,++h*31);
  const X=(i+r())*step,Y=(j+r())*step,rich=noise(X/65+15,Y/59);
  const tint=r(),angle=steppe?-.23:crag?-.86:ice?-.38:(r()-.5)*1.6;
  for(let k=0;k<7;k++){
   const u=X+(r()-.5)*38,v=Y+(r()-.5)*32;
   if(jungle){
    const a=2*PI*r(),dx=cos(a),dy=sin(a),L=3+r()*9;
    c.fillStyle=(k===2?earth:k%2?tip:deeps)+'80';
    c.beginPath();c.moveTo(u,v);c.quadraticCurveTo(u+.45*L*dx-2*dy,v+.45*L*dy+2*dx,u+L*dx,v+L*dy);
    c.quadraticCurveTo(u+.45*L*dx+2*dy,v+.45*L*dy-2*dx,u,v);c.fill();
   } else {
    const L=(2+11*r())*(steppe||ice?1.8:1);
    c.fillStyle=(tint<.28?earth:tint<.51?lit:tint<.8?lo:mid)+(k?'30':'51');
    c.beginPath();c.ellipse(u,v,L,L*(crag?.54:.28),angle,0,2*PI);c.fill();
   }
  }
  if(!arid&&!ice&&!crag&&tint<(jungle?.09:.35)&&rich>.39){
    for(let k=-2;k<3;k++){
      const h=5+8*r(),bend=h*(k*.38+(steppe?.85:.18));
      c.fillStyle=(k%2?tip:leaf)+'b3'; c.beginPath();c.moveTo(X+k*2,Y);
      c.quadraticCurveTo(X+k*2+bend*.35-2,Y-h*.6,X+k*2+bend,Y-h);c.lineTo(X+k*2+1,Y);c.fill();
    }
  }
 }
 c.restore();return true;
}
