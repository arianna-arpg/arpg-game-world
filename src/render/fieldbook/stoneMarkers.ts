import {study} from './passSeventeen';
import type {Brush} from './portraitInk';

const granite='#777680',pale='#a5a4a1',stone='#938d81',ocean='#519fa9',frost='#caefff';
function still(d:Brush){
  const {t,bone,e,oval,ring,b,l,fleck}=d;
  oval('#686862',0,33,62,33);
  b(stone,-52,18,-38,48,2,66,38,48,53,22,0,8);
  oval(pale,0,2,81,55);
  l('#e3daba',5,-63,26,-21,52,42,44,71,21);
  oval('#dedfc9',0,-10,83,51);
  e('#285a69',0,-11,72,41);
  e(ocean,0,-7,68,35);
  for(let j=0;j<3;j++){
    const r=16+17*j+t*10;
    ring('#d0fff5',j?3:5,-7,-8,r,.53*r,.05,j*.56,5.64-j*.2);
  }
  fleck(bone,-8,-9,6);
  oval(stone,61,56,21,13,-.44);oval(pale,54,50,17,9,-.44);
}
function barrow(d:Brush){
  const {t,gold,oval,p,l,cord,fleck,gem,halo}=d;
  p('#514b58',-77,-29,-55,-59,62,-53,77,36,38,58,-75,55);
  p('#232232',-43,-44,46,-42,44,41,-37,41);
  for(const x of [-1,1]){
    p(granite,x*36,-37,x*69,-43,x*64,40,x*38,41);
    l('#b6b4af',5,44*x,-29,42*x,34);
    p(stone,35*x,22,70*x,21,78*x,42,33*x,42);
  }
  p(granite,-83,-32,-73,-64,-13,-79,59,-72,83,-43,78,-28,-43,-25);
  p(pale,-82,-42,-70,-63,-11,-77,58,-69,75,-45,23,-36);
  l('#515060',4,21,-70,26,-56,15,-51,19,-36);
  p('#887c73',-22,-77,-27,-87,12,-91,9,-77,4,-27,-14,-27);
  gem(gold,-6,-54,18,1.48);
  for(let j=0;j<3;j++){
    const w=40+j*10,y=34+j*13;
    p(j===2?stone:pale,-w,y,w,y,w+7,y+13,-w-6,y+13);
  }
  oval(granite,-69,51,23,14,-.34);oval(stone,-83,62,14,10);
  oval(pale,69,44,14,16);
  // The sword remains lodged in the threshold while the seal glows.
  halo('#89e4ff',0,26,35+t*14);
  p(frost,-5,0,5,0,3,37,-3,37);l('#588ba2',2,1,6,1,35);
  cord('#97573a',6,0,-14,0,1);fleck(gold,0,-16,6);cord(gold,5,-17,4,0,0,17,4);
}
function father(d:Brush){
  const {t,oval,ring,p,l,fleck,gem}=d;
  p('#706359',-53,24,-28,2,39,5,60,35,53,70,-46,77);
  p('#b09575',-56,28,32,11,59,37,43,55,-18,66,-54,55);
  p('#977a59',-32,-78,-9,-95,24,-84,42,-44,31,49,-8,62,-43,42,-48,-33);
  p('#d6b68c',-32,-77,16,-79,30,-42,8,50,-42,41,-48,-33);
  p('#f0d3a6',-44,-47,-31,-82,5,-97,23,-81,7,-58);
  l('#91623b',5,-30,43,-20,26,-10,31,0,23);
  ring('#76543e',6,-5,-13,22);
  ring('#ffe39b',4,-5,-13,14,14,t,0,4.84);
  fleck('#ffefbc',-5+22*Math.cos(2*t),-13+22*Math.sin(2*t),5);
  gem('#ffeabd',-5,-13,7,t);
  for(const [x,y,w] of [[45,39,24],[57,23,12],[-47,55,17],[-52,42,12]])oval(stone,x,y,w,w*.65);
}
function mooring(d:Brush){
  const {t,gold,oval,ring,p,cord,fleck}=d;
  p(granite,-65,29,-29,4,42,8,73,29,54,59,-13,74,-65,58);
  p('#83878c',-49,-21,50,-21,42,36,-10,51,-46,33);
  cord('#b97b43',11,-35,20,-105,26,-92,86,-31,88,29,68+t*10,94,86+t*13);
  for(let j=0;j<3;j++){
    const y=-2+j*12;
    cord('#ddb877',8,-48,y,0,y+31,45,y);
  }
  oval('#607582',0,-24,66,39);oval('#92a9ae',0,-35,65,34);
  ring('#d5ded5',4,0,-35,58,27);
  oval('#364553',0,-36,24,13);
  ring(gold,4,0,-35,15,8,.17*t);
  for(const x of [-40,40])fleck(frost,x,-35,5);
}
study('stillwater_basin','Shrine','highland font','a smooth basin and spreading ripples',23,still);
study('barrow_stone','Shrine','barrow threshold','a buried sword below the lintel',25,barrow);
study('stonefather_menhir','Shrine','memory stone','a scored spiral above cairn stones',26,father);
study('mooring_stone','Shrine','quay bollard','a rope polished collar and three turns',22,mooring);
