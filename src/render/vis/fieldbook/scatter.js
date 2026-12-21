import { Wild } from './wild.js';

// One stream per world site, including the neighbours whose brush reaches
// into this crop. A different bake order or view never changes a stroke.
export function* scatter({x,y,w,h},area,reach,salt) {
 const pitch=Math.sqrt(area);
 for(let j=Math.floor((y-reach)/pitch);j<=(y+h+reach)/pitch;j++){
  for(let i=Math.floor((x-reach)/pitch);i<=(x+w+reach)/pitch;i++){
   const n=Wild.rand(Wild.seed(i+371,j-219)+salt);
   yield [(i+n())*pitch,(j+n())*pitch,n,Math.floor(n()*0x1000000)];
  }
 }
}

export function grain(x,y) {
 let h=Wild.seed(x+927,y-257);
 h=Math.imul(h^(h>>>16),0x45d9f3b);
 return ((h^(h>>>16))>>>0)/4294967296;
}
