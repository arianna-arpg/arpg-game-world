import type {Plate} from './portraitInk';
import {bonepicker,matron,pyrekeeper,skinner,trapper} from './packReturns';
import {archer,chaser,earthshaker,mounted} from './tribalRiders';

// The rider is also visible twice in the siegeback painting. It has one
// definition here and the historic viewer retains the older pair.
export const packAndTribes=new Map<string,Plate & {gear?:string}>([
  ['gnoll_trapper',{family:'Upright',frame:'pack trapper',mark:'side bow, swinging jaw trap and square pack',radius:18,paint:trapper,gear:'bow and snare'}],
  ['gnoll_bonepicker',{family:'Upright',frame:'bonepicker',mark:'bound ribs and a skull ready to throw',radius:16,paint:bonepicker,gear:'ribs and skull'}],
  ['gnoll_pyrekeeper',{family:'Upright',frame:'pyrekeeper',mark:'flaring brand above a split red robe',radius:19,paint:pyrekeeper,gear:'brand'}],
  ['gnoll_matron',{family:'Upright',frame:'den mother',mark:'pale ruff, torn pennant and green healing stone',radius:23,paint:matron,gear:'standard and staff'}],
  ['gnoll_skinner',{family:'Upright',frame:'skinner',mark:'red face paint and two turned blades',radius:16,paint:skinner,gear:'paired blades'}],
  ['howdah_archer',{family:'Beastkin',frame:'seated archer',mark:'folded hooves, compact horns and a drawn bow',radius:13,paint:archer,gear:'bow and quiver'}],
  ['beastkin_earthshaker',{family:'Beastkin',frame:'ground priest',mark:'heavy open horns and a square stone maul',radius:24,paint:earthshaker,gear:'maul'}],
  ['beastkin_chaser',{family:'Beastkin',frame:'herd runner',mark:'swept horns and a forked spear',radius:20,paint:chaser,gear:'spears'}],
  ['siegeback_aurochs',{family:'Beast',frame:'war aurochs',mark:'two horned archers on the timber platform',radius:38,paint:mounted}]
]);
