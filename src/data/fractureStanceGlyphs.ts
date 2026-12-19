import type { GlyphDef, GlyphOp } from '../render/vis/parts';

// Worn in body space (+X forward). Leave space around the actual hitbox and keep spell warnings separate.
export const FRACTURE_STANCE_GLYPHS = {
  seerSlipstream: { ops: [
    { kind:'poly', pts:[[.74,.14],[.13,.51],[-.48,.60],[-1.36,.50],[-2.03,.23],[-1.11,.30],[-.61,.27],[.04,.30]], smooth:true, mirror:true, color:'#9177ad', outline:true },
    { kind:'path', pts:[[.27,.36],[-.42,.50],[-1.14,.43],[-1.85,.26]], smooth:true, mirror:true, color:'#eee1ff', wR:.075 },
    { kind:'poly', pts:[[-.21,0],[.24,-.31],[.87,0],[.24,.31]], color:'#31213e', outline:true },
    { kind:'poly', pts:[[-.08,0],[.27,-.085],[.79,0],[.27,.085]], color:'#fff0ff' },
  ] },
  vanguardVanes: { ops: [
    { kind:'poly', pts:[[.37,.43],[.39,.89],[.05,1.47],[-.20,1.23],[-.46,1.63],[-.65,1.27],[-1.03,1.48],[-.82,.82],[-.45,.54]], mirror:true, color:'#443857', outline:true },
    { kind:'poly', pts:[[.28,.64],[.05,1.45],[-.20,1.23],[-.46,1.58],[-.64,1.26],[-.99,1.44],[-.31,.68]], mirror:true, color:'#ac9abd' },
    ...[[.04,1.41],[-.46,1.55],[-.95,1.41]].map(([x,y]):GlyphOp=>({
      kind:'path', pts:[[.17,.60],[-.08,.84],[x,y]], mirror:true, color:'#57496e', wR:.085,
    })),
    { kind:'disc', x:.18, y:.62, rx:.16, ry:.12, mirror:true, color:'#e7e5e6', outline:true },
  ] },
  horrorGape: { ops: [
    { kind:'poly', pts:[[.07,.38],[.46,.76],[1.08,.83],[1.63,.44],[1.83,.18],[1.32,.37],[.92,.49],[.49,.49]], smooth:true, mirror:true, color:'#a76c85', outline:true },
    { kind:'path', pts:[[.22,.46],[.61,.72],[1.06,.69],[1.52,.43]], smooth:true, mirror:true, color:'#f1cbb1', wR:.10 },
    ...[[.65,.56,.22],[.99,.54,.30],[1.32,.41,.21]].map(([x,y,length]):GlyphOp=>({
      kind:'poly', pts:[[x-.095,y+.045],[x+.095,y],[x+.12,y-length]], mirror:true, color:'#ffe5bf', outline:true,
    })),
    { kind:'disc', x:.32, y:.43, rx:.135, ry:.095, mirror:true, color:'#623449' },
  ] },
  tyrantShears: { ops: [
    { kind:'poly', pts:[[-.13,.59],[.19,.93],[.84,1.09],[1.48,.74],[1.79,.20],[1.33,.53],[.84,.64],[.31,.54]], mirror:true, color:'#322137', outline:true },
    { kind:'poly', pts:[[.18,.86],[.87,1.02],[1.45,.71],[1.79,.20],[1.35,.60],[.81,.82]], mirror:true, color:'#cfa7e7' },
    { kind:'path', pts:[[.27,.58],[.76,.73],[1.24,.63]], mirror:true, color:'#ae75c7', wR:.055 },
    { kind:'poly', pts:[[.83,.72],[1.18,.60],[1.38,.39],[1.17,.48]], mirror:true, color:'#805b9c' },
  ] },
  sovereignFork: { ops: [
    { kind:'poly', pts:[[.05,.47],[.53,.68],[1.37,.53],[1.58,.32],[.70,.35],[.34,.28]], mirror:true, color:'#378495', outline:true },
    { kind:'poly', pts:[[.41,.52],[.60,.62],[1.34,.50],[1.58,.32],[.77,.46]], mirror:true, color:'#b5f7e5' },
    { kind:'path', pts:[[1.44,-.38],[1.26,-.17],[1.52,-.11],[1.36,.10],[1.49,.18],[1.42,.37]], color:'#204860', wR:.135 },
    { kind:'path', pts:[[1.44,-.38],[1.26,-.17],[1.52,-.11],[1.36,.10],[1.49,.18],[1.42,.37]], color:'#e9ffff', wR:.061 },
    { kind:'path', pts:[[1.45,-.09],[1.70,-.02],[1.62,.08]], color:'#a0f5ff', wR:.051, sway:{ ay:.045, freq:9 } },
  ] },
  hellionExhaust: { ops: [
    { kind:'poly', pts:[[-.33,.43],[-.84,.53],[-1.32,.44],[-1.10,.63],[-1.68,.59],[-2.12,.88],[-1.50,.82],[-1.72,1.01],[-.98,.88],[-.48,.77]], smooth:true, mirror:true, color:'#c4522b', outline:true, sway:{ax:.055,freq:8} },
    { kind:'poly', pts:[[-.49,.52],[-.87,.64],[-1.30,.61],[-1.16,.73],[-1.88,.83],[-1.19,.84],[-.71,.73]], smooth:true, mirror:true, color:'#ffb63d' },
    { kind:'path', pts:[[-.53,.63],[-.83,.69],[-1.23,.76]], smooth:true, mirror:true, color:'#fff1aa', wR:.085 },
    { kind:'disc', x:-2.15, y:.96, rx:.085, ry:.043, mirror:true, color:'#ffe59a', sway:{ax:.12,ay:.04,freq:7} },
    { kind:'disc', x:-1.86, y:1.07, rx:.050, ry:.034, mirror:true, color:'#f5a45c', sway:{ax:.09,ay:.06,freq:9} },
    { kind:'poly', pts:[[-.28,.38],[-.49,.39],[-.69,.54],[-.67,.82],[-.45,.81],[-.25,.64]], mirror:true, color:'#764133', outline:true },
    { kind:'path', pts:[[-.59,.52],[-.57,.73]], mirror:true, color:'#ffd075', wR:.09 },
  ] },
} satisfies Record<string, GlyphDef>;
