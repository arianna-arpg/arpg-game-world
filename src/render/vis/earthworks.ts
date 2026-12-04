import { hash01, mix, shade, withAlpha } from './color';
import { propSurface } from './propSurface';
import { fieldStone } from './terrainProps';

type Brush = CanvasRenderingContext2D;
type Point = readonly [number, number];
export type EarthForm = 'turf' | 'peat' | 'turned' | 'dug';

function contour(points: readonly Point[]): Path2D {
  const p = new Path2D();
  p.moveTo(...points[0]);
  for (const [x, y] of points.slice(1)) p.lineTo(x, y);
  p.closePath();
  return p;
}

/** A soft material wash inside the silhouette. Its two axes follow the bank,
 * so the light describes a long ridge even at a small world radius. */
function wash(c: Brush, x: number, y: number, w: number, h: number, color: string, alpha: number): void {
  c.save(); c.translate(x,y); c.scale(w,h);
  const fade = c.createRadialGradient(0,0,0,0,0,1);
  fade.addColorStop(0,withAlpha(color,alpha));
  fade.addColorStop(.55,withAlpha(color,alpha*.62));
  fade.addColorStop(1,withAlpha(color,0));
  c.fillStyle=fade; c.fillRect(-1,-1,2,2); c.restore();
}

/** Break the uncut bank into short, rounded sections. The larger changes
 * of direction still define the silhouette when the fringe is subpixel. */
function brokenEdge(points: readonly Point[], seed: number): Point[] {
  const broken: Point[]=[];
  for(let i=0;i<points.length-1;i++){
    const [x,y]=points[i], [nx,ny]=points[i+1];
    const t=.30+hash01(seed,i+18)*.31;
    broken.push([x,y],[x+(nx-x)*t,y+(ny-y)*t+(hash01(seed,i+71)-.5)*.12]);
  }
  broken.push(points[points.length-1]);
  return broken;
}

/** The spade lifts a wedge, leaving a crease under its lip. Its lit side
 * runs along the cut and then disappears into the unbroken soil. */
function spadeCut(c: Brush, x: number, y: number, w: number, h: number,
  angle: number, soil: string, cap: string): void {
  c.save(); c.translate(x,y); c.rotate(angle); c.scale(w,h);
  const clod = new Path2D();
  clod.moveTo(-.95,.16); clod.quadraticCurveTo(-.82,-.54,-.37,-.63);
  clod.lineTo(-.12,-.83); clod.quadraticCurveTo(.33,-.91,.69,-.40);
  clod.lineTo(1,-.18); clod.quadraticCurveTo(.49,.24,-.02,.38);
  clod.lineTo(-.41,.29); clod.closePath();
  c.fillStyle = withAlpha(shade(soil,-.52),.65);
  c.save(); c.translate(.056,.35); c.fill(clod); c.restore();
  const face = c.createLinearGradient(0,-.80,.12,.43);
  face.addColorStop(0,shade(cap,.22)); face.addColorStop(.47,cap);
  face.addColorStop(1,mix(soil,cap,.28));
  c.fillStyle=face; c.fill(clod);
  c.restore();
}

/** Coordinates are in radii. The near lip divides one continuous landform
 * into a crown and a slope. The geometry tapers into the floor at both ends. */
function raisedBank(c: Brush, seed: number, form: EarthForm, soil: string, cap: string): void {
  const peat = form === 'peat', turf = form === 'turf';
  const top: Point[] = [[-1.36,.14],[-1.15,-.09],[-.98,-.13],[-.80,-.34],[-.45,-.39],
    [-.27,-.49],[.05,-.47],[.31,-.58],[.61,-.46],[.84,-.43],[1.06,-.25],[1.30,-.13],[1.36,.025]];
  const lip: Point[] = peat
    ? [[1.36,.025],[.95,.12],[.75,.07],[.66,-.13],[.16,-.08],[.10,.15],[-.38,.23],[-.66,.19],[-1.04,.28],[-1.36,.14]]
    : [[1.36,.025],[1.03,.11],[.76,.09],[.50,.17],[.23,.14],[-.04,.26],[-.31,.24],[-.60,.34],[-.85,.25],[-1.14,.27],[-1.36,.14]];
  const crest = top.map(([x,y], i): Point => [x, y + (i===0 || i===top.length-1 ? 0 : (hash01(seed,i)-.5)*.12)]);
  const toe = lip.map(([x,y],i): Point => {
    const rise = Math.sin(i * Math.PI / (lip.length - 1));
    return [x + rise*.07, y + rise*(peat ? .42 : .26) + rise*hash01(seed,i+14)*.07];
  });
  const brokenLip = brokenEdge(lip,seed);
  const crown = contour([...brokenEdge(crest,seed+8), ...brokenLip]);
  const slope = contour([...brokenLip, ...brokenEdge(toe,seed+19).reverse()]);

  c.fillStyle = propSurface(c, soil, 'earth', 1.35);
  c.fill(slope);
  c.save();
  c.clip(slope);
  const bankShade = c.createLinearGradient(0,-.07,0,.66);
  bankShade.addColorStop(0, shade(soil,-.51));
  bankShade.addColorStop(.57, soil);
  bankShade.addColorStop(1, shade(soil,-.34));
  c.fillStyle = bankShade;
  c.fillRect(-1.5,-.5,3,1.6);
  wash(c,-.40,.38,.72,.18,shade(cap,.27),.43);
  wash(c,.51,.16,.36,.21,shade(soil,-.66),.69);
  if (peat) {
    // Compress the last season's reeds into two interrupted bedding lines.
    for (const [x,y,width] of [[-.98,.35,.77],[-.78,.47,.61],[.08,.12,.63],[.31,.22,.64]]) {
      c.strokeStyle = shade(mix(soil, cap, .68),.11);
      c.lineWidth = .040;
      c.beginPath(); c.moveTo(x,y); c.lineTo(x+width*.22,y+.025);
      c.quadraticCurveTo(x+width*.64,y-.016,x+width,y-.073); c.stroke();
    }
  } else {
    // Torn roots hang from a few overhangs. Leave the rest of the bank quiet.
    for (const i of [3,6,7]) {
      const [x,y] = lip[i], d = .13 + hash01(seed,i+25)*.14;
      c.lineWidth = .028;
      c.strokeStyle = shade(mix(soil,cap,.72),.12);
      c.beginPath(); c.moveTo(x,y-.01);
      c.bezierCurveTo(x+.09,y+.04,x-.02,y+d*.72,x+.065,y+d);
      c.moveTo(x+.034,y+d*.44); c.lineTo(x+.13,y+d*.61); c.stroke();
    }
  }
  c.restore();

  c.fillStyle = propSurface(c, cap, turf ? 'verdant' : 'earth', 1.34);
  c.fill(crown);
  c.save();
  c.clip(crown);
  const slopeLight = c.createLinearGradient(-.02,-.56,.13,.37);
  slopeLight.addColorStop(0,withAlpha(shade(cap,-.44),.64));
  slopeLight.addColorStop(.28,withAlpha(shade(cap,.32),.66));
  slopeLight.addColorStop(.56,withAlpha(cap,.2));
  slopeLight.addColorStop(1,withAlpha(shade(soil,-.50),.79));
  c.fillStyle=slopeLight; c.fillRect(-1.5,-.8,3,1.5);
  for(const [x,y,w,h] of [[-.75,-.08,.49,.23],[-.18,-.17,.58,.25],[.49,-.22,.41,.20]]){
    wash(c,x+w*.27,y+h*.56,w*.98,h*.83,shade(soil,-.58),.45);
    wash(c,x,y,w,h,shade(cap,.33),.64);
  }
  if (turf) {
    const tear = new Path2D();
    tear.moveTo(-.97,.17); tear.bezierCurveTo(-.75,.04,-.57,.10,-.46,-.01);
    tear.quadraticCurveTo(-.32,-.13,-.14,-.12); tear.lineTo(-.04,-.18);
    tear.quadraticCurveTo(-.16,-.03,-.35,-.005); tear.lineTo(-.46,.09);
    tear.quadraticCurveTo(-.70,.08,-.97,.17);
    c.fillStyle = mix(cap,soil,.76); c.fill(tear);
  } else {
    const cuts: Point[] = peat ? [[-.75,.04],[.23,-.22],[.68,-.07]] : [[-.65,.07],[-.12,-.23],[.36,.08],[.77,-.23]];
    cuts.forEach(([x,y],i)=>{
      const w=.22+hash01(seed,i+64)*.11;
      spadeCut(c,x,y,w,peat?.093:.14,-.69+hash01(seed,i+75)*.55,soil,cap);
    });
  }
  // Scattered coarse grains follow the leading edge of the ridge. They
  // cluster by the break rather than covering the surface like screen noise.
  for (const [cx,cy] of [[-.89,-.11],[-.37,-.13],[-.04,.08],[.37,-.33],[.81,-.18]]) {
    for (let i=0;i<12;i++) {
      const x=cx+(hash01(seed+cx,i)-.5)*.48, y=cy+(hash01(seed+cy,i+32)-.5)*.22;
      c.fillStyle = i%3 ? withAlpha(shade(cap,-.54),.63) : withAlpha(shade(cap,.45),.76);
      c.beginPath(); c.moveTo(x,y);
      c.lineTo(x+.040+hash01(i,seed+9)*.05,y-.027); c.lineTo(x+.018,y+.026); c.fill();
    }
  }
  c.restore();

  if (turf || peat) {
    // Small groups of bent blades grow out of the top, with space between tufts.
    const patches: Point[] = turf ? [[-.85,-.21],[-.42,.015],[-.28,-.35],[.65,-.33],[.93,-.11]] : [[-.97,-.17],[.55,-.32]];
    patches.forEach(([x,y],i)=>{
      const baseX = x + (hash01(seed,i+91)-.5)*.16;
      for (let j=0; j<4; j++) {
        const high=.13 + hash01(seed+i,j+87)*.23, lean=(j-1.6)*.085+.065;
        const bx=baseX+(j-1.5)*.035;
        c.fillStyle = j%2 ? shade(cap,peat ? .26 : .23) : shade(cap,-.28);
        c.beginPath(); c.moveTo(bx-.024,y+.025);
        c.quadraticCurveTo(bx+lean*.47,y-high*.64,bx+lean,y-high);
        c.quadraticCurveTo(bx+lean*.36,y-high*.34,bx+.024,y); c.fill();
      }
    });
  }
}

/** An excavated grave drops below the floor. The broken far lip exposes
 * the cut wall and roots; displaced earth lies to one side of the trench. */
function trench(c: Brush, seed: number, soil: string, cap: string): void {
  const rim: Point[] = [[-1.34,.04],[-1.20,-.24],[-.92,-.31],[-.78,-.44],[-.29,-.45],
    [.19,-.55],[.77,-.51],[1.12,-.37],[1.31,-.19],[1.17,.18],[.86,.33],[.27,.39],
    [.04,.34],[-.50,.47],[-.98,.40],[-1.23,.26]];
  const wall = brokenEdge([...rim,rim[0]],seed);
  const cut = contour(wall);
  // The spade throws a wider lip on the near side. In places the far bank
  // meets the undisturbed floor with only a hairline of exposed soil.
  const disturbed = wall.map(([x,y],i): Point => {
    const width=.018+hash01(seed,i+62)*(y>0?.17:.087);
    return [x*(1+width*.73),y+(y>0?width:-width)];
  });
  c.fillStyle = propSurface(c, mix(soil,cap,.36), 'earth', 1.36);
  c.fill(contour(disturbed));
  c.fillStyle = propSurface(c, soil, 'earth', 1.35); c.fill(cut);
  c.save();
  c.clip(cut);
  const hollow = c.createLinearGradient(0,-.49,.12,.45);
  hollow.addColorStop(0, shade(soil,-.18));
  hollow.addColorStop(.46, shade(soil,-.53));
  hollow.addColorStop(1, shade(soil,-.82));
  c.fillStyle = hollow;
  c.fillRect(-1.45,-.75,2.9,1.35);
  wash(c,-.31,-.34,.64,.16,cap,.46);
  c.fillStyle = shade(soil,-.69);
  c.fill(contour([[-1.16,.17],[-.78,.05],[-.61,-.12],[-.13,-.11],[.51,-.22],
    [.86,-.18],[.68,.13],[.19,.23],[-.52,.38],[-1.02,.36]]));
  // An offset seam on the far wall and a few sheared blocks in the floor
  // establish depth even when the floor itself is almost black.
  c.fillStyle = shade(soil,-.29);
  c.fill(contour([[-1.22,-.19],[-.74,-.31],[-.36,-.34],[-.60,-.23],[-.83,-.18],[-1.03,-.04]]));
  c.fillStyle = mix(soil,cap,.27);
  c.fill(contour([[.91,-.41],[1.25,-.24],[1.10,-.09],[.86,-.14],[1.01,-.20]]));
  spadeCut(c,-.31,.15,.19,.068,-.06,shade(soil,-.61),shade(soil,-.36));
  spadeCut(c,.28,.07,.13,.054,-.19,shade(soil,-.61),shade(soil,-.43));
  c.strokeStyle = mix(soil,cap,.46);
  c.lineWidth=.035;
  for (const i of [2,4,5,7]) {
    const [x,y]=rim[i];
    c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo(x-.055,y+.12,x+.045,y+.20); c.stroke();
  }
  c.restore();
  c.strokeStyle = mix(soil,cap,.76);
  c.lineWidth = .058;
  c.beginPath(); c.moveTo(...rim[2]); c.lineTo(...rim[3]); c.lineTo(...rim[4]);
  c.moveTo(...rim[6]); c.lineTo(...rim[7]); c.stroke();
  c.fillStyle = propSurface(c, cap, 'earth', 1.1);
  c.fill(contour([[-1.11,.42],[-.72,.36],[-.48,.31],[-.18,.35],[.13,.26],[.37,.35],[.18,.52],[-.27,.69],[-.71,.66],[-.89,.54]]));
  spadeCut(c,-.62,.48,.38,.16,.09,soil,cap);
  spadeCut(c,-.01,.40,.25,.105,-.31,soil,mix(soil,cap,.77));
  spadeCut(c,.72,-.50,.25,.12,-.16,soil,cap);
  spadeCut(c,-1.20,-.10,.18,.14,-.91,soil,cap);
  spadeCut(c,1.13,.13,.17,.09,-.70,soil,cap);
}

export function drawEarthwork(c: Brush, r: number, seed: number, form: EarthForm,
  earth: string, surface: string, ground: string, stone?: string): void {
  const soil = mix(earth, ground, .12);
  const cap = mix(surface, form === 'turf' ? ground : soil, form === 'turf' ? .13 : .30);
  c.save(); c.scale(r,r);
  wash(c,-.29,.37,1.33,.46,mix(ground,soil,.65),.68);
  wash(c,.72,.02,.83,.46,mix(ground,soil,.62),.63);
  if (form === 'dug') trench(c,seed,soil,cap);
  else raisedBank(c,seed,form,soil,cap);
  c.restore();
  // Fragments collect by the shovel's exit and the downhill end.
  const fragments = stone
    ? [[-.94,-.43,.48,.26],[-.46,-.56,.36,.21],[.93,.37,.43,.23],[.50,.51,.22,.14]]
    : [[-.76,.54,.19,.12],[-.45,.60,.14,.08],[.90,.29,.21,.11],[1.23,.20,.12,.07]];
  fragments.forEach(([x,y,w,h],i)=>{
    const drift = (hash01(seed,i+38)-.5)*.14;
    fieldStone(c,(x+drift)*r,(y+drift*.55)*r,w*r,h*r,stone ?? mix(soil,cap,.40),seed+i);
  });
}
