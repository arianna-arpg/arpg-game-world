import type { GlyphDef, GlyphOp } from '../render/vis/parts';

// Phase anatomy sits on the body. The outer edges stay free for the short pursuit parts.
export const FRACTURE_PHASE_GLYPHS = {
  riftMantle: { ops: [
    { kind:'poly', pts:[[-1.04,.16],[-.81,.68],[-.37,.91],[.38,.66],[.62,.27],[.25,.12],[-.19,.23],[-.44,.12],[-.67,.23]], mirror:true, color:'#393047', outline:true },
    { kind:'poly', pts:[[-.81,.65],[-.40,.84],[-.06,.73],[-.41,.51]], mirror:true, color:'#877895' },
    { kind:'poly', pts:[[-.35,.47],[.04,.71],[.38,.58],[.51,.34],[.11,.49]], mirror:true, color:'#756284' },
    { kind:'path', pts:[[-.91,.13],[-.69,.23],[-.44,.12],[-.19,.23],[.25,.12],[.46,.20]], mirror:true, color:'#e4bafa', wR:.064 },
    { kind:'poly', pts:[[-.84,0],[-.49,-.06],[-.28,0],[-.49,.06]], color:'#fff1ff' },
  ] },
  rimeSails: { ops: [
    { kind:'poly', pts:[[.29,.33],[.09,.55],[-.91,1.28],[-.71,.91],[-1.21,1.03],[-.96,.68],[-1.32,.66],[-.77,.43],[-.09,.27]], mirror:true, color:'#67a5be', outline:true },
    { kind:'poly', pts:[[.09,.55],[-.91,1.28],[-.57,.80]], mirror:true, color:'#e1fbff' },
    { kind:'poly', pts:[[-.19,.49],[-1.21,1.03],[-.79,.70]], mirror:true, color:'#b3ddea' },
    { kind:'path', pts:[[.25,.34],[-.25,.50],[-1.16,.67]], mirror:true, color:'#e2ffff', wR:.055 },
  ] },
  sternumMaw: { ops: [
    { kind:'poly', pts:[[-.95,0],[-.66,-.39],[-.14,-.51],[.37,-.40],[.71,0],[.37,.40],[-.14,.51],[-.66,.39]], smooth:true, color:'#bb7485', outline:true },
    { kind:'poly', pts:[[-.83,0],[-.58,-.30],[-.07,-.39],[.35,-.30],[.61,0],[.35,.30],[-.07,.39],[-.58,.30]], smooth:true, color:'#291426' },
    ...[[-.49,.23],[-.20,.34],[.12,.31],[.35,.21]].map(([x,y]):GlyphOp=>({
      kind:'poly', pts:[[x-.11,y],[x+.10,y+.01],[x+.035,y*.27]], mirror:true, color:'#f4d9bc', outline:true,
    })),
    { kind:'path', pts:[[-.50,0],[-.28,.06],[-.12,0]], color:'#b5506b', wR:.07 },
  ] },
  leyHeart: { ops: [
    ...[0,1,2].flatMap((i):GlyphOp[]=>{
      const a=(i*2+1)*Math.PI/3, x=Math.cos(a), y=Math.sin(a);
      return [
        { kind:'path', pts:[[x*.96,y*.96],[x*.62-y*.14,y*.62+x*.14],[0,0]], color:'#4d6258', wR:.15 },
        { kind:'path', pts:[[x*.96,y*.96],[x*.62-y*.14,y*.62+x*.14],[0,0]], color:'#f5d780', wR:.055 },
        { kind:'disc', x:x*.92,y:y*.92, rx:.13,ry:.13,color:'#f4d28d',outline:true },
      ];
    }),
    { kind:'poly', pts:[[-.36,0],[-.02,-.34],[.43,0],[-.02,.34]], color:'#b98331', outline:true },
    { kind:'poly', pts:[[-.21,0],[-.02,-.27],[.33,0],[-.01,.09]], color:'#fff3b3' },
  ] },
  prismSight: { ops: [
    { kind:'poly', pts:[[-1.10,-.22],[.72,-.23],[1.16,-.12],[1.16,.12],[.72,.23],[-1.10,.22]], color:'#354960', outline:true },
    { kind:'path', pts:[[-.99,-.18],[.75,-.18],[1.08,-.09]], color:'#9ddfe0', wR:.055 },
    ...[[-.76,.23],[-.09,.32],[.66,.24]].flatMap(([x,s]):GlyphOp[]=>[
      { kind:'disc', x,y:0, rx:s*.67,ry:s*1.23, color:'#40586d', outline:true },
      { kind:'disc', x:x+.025,y:0, rx:s*.39,ry:s*.96, color:'#a7ebf5' },
      { kind:'path', pts:[[x+.015,-s*.64],[x+.052,-s*.15]], color:'#ffffff', wR:.045 },
    ]),
  ] },
  unwovenLattice: { ops: [
    ...[0,1,2].flatMap((i):GlyphOp[]=>{
      const s=i%2===0?1:-1, x=.26-i*.28, y=.39+i*.12;
      const pts:[number,number][]=[[x,s*y],[x-.28,s*(y+.37)],[x-.65,s*(y+.41)],[x-.70,s*(y+.12)],[x-1.01,s*(y+.13)],[x-1.18,s*(y+.58)]];
      const sway={ax:.035,ay:.06,freq:3.5,phase:i*2};
      return [{ kind:'path',pts,smooth:true,color:'#294959',wR:.15,sway },
        { kind:'path',pts,smooth:true,color:i===1?'#ffdfa3':'#a7f3dc',wR:.079,sway },
        { kind:'poly',pts:[[x-1.34,s*(y+.61)],[x-1.25,s*(y+.86)],[x-1.07,s*(y+.58)],[x-1.17,s*(y+.52)]],color:'#8bc9c1',outline:true,sway },
        { kind:'path',pts:[[x-1.25,s*(y+.81)],[x-1.17,s*(y+.57)]],color:'#effff4',wR:.044,sway }];
    }),
  ] },
  riftCrust: { ops: [
    { kind:'poly', pts:[[-1.0,.11],[-.75,.65],[-.23,.84],[.32,.65],[.55,.30],[.36,.08],[.02,.22],[-.28,.10],[-.61,.23]], mirror:true, color:'#453532', outline:true },
    { kind:'poly', pts:[[-.77,.57],[-.37,.73],[-.49,.45],[-.68,.31]], mirror:true, color:'#735c50' },
    { kind:'path', pts:[[-.92,0],[-.58,.19],[-.25,.04],[.01,.19],[.29,.05],[.49,.11]], mirror:true, color:'#ff813b', wR:.10 },
    { kind:'path', pts:[[-.58,.19],[-.45,.40],[-.23,.49],[-.19,.66]], mirror:true, color:'#f0a454', wR:.057 },
    { kind:'poly', pts:[[-.42,0],[-.23,-.06],[.04,0],[-.23,.06]], color:'#fff2a2' },
  ] },
  brimstoneMortars: { ops: [
    { kind:'poly', pts:[[-.82,.27],[-.62,.83],[-.16,1.01],[.33,.79],[.48,.39],[.07,.22]], mirror:true, color:'#574137', outline:true },
    { kind:'disc', x:.04,y:.60, rx:.34,ry:.30, mirror:true, color:'#bc8559', outline:true },
    { kind:'disc', x:.065,y:.60, rx:.25,ry:.21, mirror:true, color:'#312b2a' },
    { kind:'ring', x:.09,y:.60, rx:.17,ry:.13, a0:.30,a1:4.80,mirror:true,color:'#ed9e42',wR:.055 },
    { kind:'disc', x:.10,y:.60, rx:.075,ry:.066, mirror:true, color:'#ffe4a3' },
    { kind:'path', pts:[[-.62,.41],[-.52,.59],[-.43,.75]], mirror:true, color:'#a78368', wR:.075 },
  ] },
  forgeBellows: { ops: [
    { kind:'poly', pts:[[-1.08,0],[-.73,-.41],[.04,-.47],[.54,-.27],[.69,0],[.54,.27],[.04,.47],[-.73,.41]], color:'#78382b', outline:true },
    { kind:'poly', pts:[[-.90,0],[-.57,-.24],[.25,-.21],[.55,0],[.25,.21],[-.57,.24]], color:'#ffab46', outline:true },
    { kind:'path', pts:[[-.69,0],[-.21,-.052],[.35,0]], color:'#fff4b5', wR:.083 },
    ...[-.61,-.26,.10].map((x,i):GlyphOp=>({
      kind:'poly', pts:[[x-.08,.52-i*.035],[x+.13,.45],[x+.29,.11],[x+.11,.15],[x-.02,.34]], mirror:true, color:'#c48b67', outline:true,
    })),
  ] },
} satisfies Record<string,GlyphDef>;
