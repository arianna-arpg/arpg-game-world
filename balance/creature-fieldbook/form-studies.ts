import './form-art';

// A shared overhead stance anchors each family. Equipment, faces, exposed
// shoulders, hand positions and the moving part are chosen in the rows below.
export const frames:Record<string,string>={
  outrider:'stride:bark@-3,0,94 vest:bark@-6,0,100,111 *heavyArm@-8,-39,89,92 *hideShoulder@-7,-46,94 orcEars@13,0,105 bogCrest@16,0,100 jawTusk:bone@17,0,102',
  warband:'stride:coal@-4,0,106 girth@-5,0,100,117 *heavyArm@-8,-46,110,108 *hideShoulder@-9,-52,115 orcEars@11,0,116 bogCrest@16,0,113 jawTusk:bone@19,0,116',
  plated:'stride:coal@-4,0,100 ringMail:iron@-5,0,110,121 *heavyArm@-5,-45,105,112 *cappedShoulder:iron@-7,-52,114 orcEars@12,0,111 ramGuard:iron@15,0,104 jawTusk@16,0,118',
  seer:'stride:bark@-12,0,84 longDrape@-4,0,106,115 *sleeveArm@-4,-44,108 stole:bone@-1,0,95 orcEars:moss@16,0,100 bogCrest:moss@18,0,97 jawTusk@19,0',
  warren:'tail@-33,0,99,91 scaledHeel@-5,0,96 vest:bark@-9,0,87,92 *talonArm@-4,-35,94 *scaleMantle@-9,-37,84 koboldCrown@18,0,101',
  warden:'tail@-37,0,90,125 scaledHeel@-5,0,111 ringMail@-5,0,102 *talonArm@-4,-42,104 *cappedShoulder:iron@-4,-45,93 koboldCrown@19,0,104',
  marsh:'tail@-34,0,102,125 scaledHeel@-2,0,105 vest@-4,0,91,97 *talonArm@-3,-37,99 *scaleMantle@-2,-40,94',
  spring:'*haunch@-10,-21,104,96 scaledHeel@-2,0,100 girth@-6,0,97 *talonArm@-1,-39,102',
  pilgrim:'stride:bark@-9,0,84 longDrape@0,0,93,96 *sleeveArm@-6,-39,97 stole@-7,0,92',
  guard:'stride:coal@-6,0,93 ringMail@-4,0,95 *sleeveArm@-6,-43,102 *cappedShoulder@-6,-46,94',
  choir:'*wing@-6,-27,102,100 pleats@-6,0,94,88 *sleeveArm@-4,-41,99 stole:gold@-8,0,96',
  haloGuard:'*wing@-10,-31,101,104 stride@-9,0,91 ringMail@-5,0,105 *sleeveArm@-4,-43,100 *cappedShoulder:gold@-4,-47,95',
  crone:'longDrape@-2,0,99,105 *sleeveArm@-8,-38,98 *leaf@-4,-31,56 stole@-9,0,88',
  hulking:'stride@-8,0,112 girth@-4,0,115,128 *heavyArm@-8,-46,106,116 *hideShoulder@-10,-54,124',
  rootkin:'*root@-28,-14,76,80,-36 barkRings@-4,0,102 *barkArm@-6,-34,96',
  revenant:'stride:ash@-9,0,84 splitWrap@-5,0,96 *hungArm@-8,-30,93',
  penitent:'*haunch@-15,-12,80,84 fusedSpine@-7,0,100 *hungArm@-6,-31,105,112',
  wasted:'stride@-5,0,75 fusedSpine@-9,0,89,91 *hungArm@-5,-29,87,105',
  vacancy:'stride:coal@-5,0,96 ringMail@-4,0,107 *shortCuff@-2,-41,116,111 *cappedShoulder@-8,-49,98 hollowRing@12,0,96',
  spirit:'pleats@-5,0,105,91 *sleeveArm@-5,-35,94 *veil@-9,-32,70',
  ocean:'seaKilt@-14,0,102,90 scaledHeel@-7,0,94 fishSkirt@-2,0,110,106 *saltFin@0,-42,105 *shellPauldrons@-7,-43,90',
  swimmer:'fishSkirt@-5,0,88,83 *saltFin@-4,-34,93,95',
  hybrid:'girth@-6,0,89,91 *talonArm@-5,-37,96'
};

// id, stance, palette, game radius, movement, then custom layers.
export const formStudies = `
empyrean_saltstep pilgrim lilac 18 pin/thrust ~halfCloak@-9,-16,97,80 hollowCowl@14,0,111 pin:ivory@42,37,93,102,-4
empyrean_catcher pilgrim ivory 22 longHand/curl ~*longHand@-18,-32,111,95,-22 -sleeveArm *longHand@5,-29,100,96,18 templeMask:crimson@13,0,86 halo@78,0,97,114
empyrean_little_strategos pilgrim crimson 14 tablet/orbit ~*fan@-14,-27,122,118,-25 soulCrown:bone@18,0,92 crest:gold@-4,-14,59 tablet:ivory@54,-46,78 tablet:ivory@74,-10,76 tablet:ivory@69,32,79
empyrean_crownless_atlas hulking granite 81 arc/lift+handWrap ~halfCloak:lapis@-14,-22,91,83 stoneBrow@14,0,104 arc:sun@-24,0,201,169,-90 *handWrap@-19,-73,113
empyrean_opal_lancer haloGuard ice 24 spear@10:42/thrust+handWrap -wing ~*silkwing:ivory@-5,-31,89,93,-16 halfCloak:teal@-21,-8,82,71 ironVisor:pearl@16,0,98 halo@14,0,109 spear:gold@29,52,125,103,-8 handWrap:ivory@45,50,77
empyrean_lily_intercessor choir rose 22 sleeveArm/offer -wing ~*silkwing:ivory@-11,-26,82,101,-17 *leaf:pearl@35,-43,54,63,39 templeMask:pearl@17,0,88 halo@12,0,87
empyrean_eastgate_aegis haloGuard lapis 32 shield/brace+disk ~*feather:honey@-12,-42,88,77,15 ramGuard:gold@12,0,102 brassClasp@-9,0,56 shield:gold@48,45,146,130,8 disk:sun@46,45,76
empyrean_snowbow choir ice 24 highCord/pull+handWrap,lowCord/counterpull,flight@54:-51/release -wing ~silkwing@-10,-30,97,103,5 ~feather:lapis@-9,33,113,106,-87 -sleeveArm drawArm@-4,-37,99,101 bowArm@0,46,104,92 templeMask:pearl@16,0,98 highCord@54,-51 lowCord@54,109 archerBow:ivory@58,29,98,97 grip@78,29,70,71 flight:ice@42,29 handWrap:pearl@39,30,76
empyrean_ember_seraph haloGuard crimson 40 wing/flare ~*wing:ivory@-23,-29,91,99,-25 ~*sicklewing:ember@8,-33,82,89,25 templeMask:gold@14,0,106 halo@8,0,97 knife:sun@48,45,122
empyrean_high_stair choir royal 48 longHand/offer ~*silkwing:sun@-18,-26,103,104,-16 -sleeveArm *longHand:ivory@-2,-38,103,98,4 templeMask:gold@19,0,91 halo@16,0,146,139
empyrean_open_hand choir jade 24 longHand/offer -sleeveArm *longHand:copper@-1,-43,105,95,10 ~*feather:coral@-13,-33,93,86,34 templeMask:linen@17,0,89 brassClasp@-16,0,80
empyrean_vermilion haloGuard crimson 50 wing/flare ~*wing:ember@-26,-24,90,89,-31 ~*wing:wine@10,-31,81,93,33 stole:gold@-12,0,107 templeMask:sun@15,0,98 crown@7,0,61,74,-90
empyrean_nights_diadem choir royal 38 sicklewing/fold -wing ~*sicklewing:midnight@1,-21,117,112,-14 shutterFace:lilac@15,0,94 crown:ivory@3,0,86,90,-90
empyrean_noon choir saffron 58 feather/fan ~*feather@-27,-22,108,102,27 ~*fan@-19,-35,124,119,-13 templeMask:copper@15,0,109 crown@-2,0,84,85,-90 halo@9,0,114
empyrean_gate guard ember 21 shield/brace+tablet+arc ironVisor@11,0,97 shield@41,48,133,163 tablet:ivory@42,44,82,68 arc:ivory@51,46,80,53,90
empyrean_glaive guard fern 24 spear/thrust+handWrap ~halfCloak:saffron@-11,-14,88,78 scales@-18,0,72 ironVisor@16,0,92 spear:gold@42,45,123,123,-8 handWrap:fern@43,44,78
empyrean_arbalist guard lapis 18 boltStock/draw+handWrap -sleeveArm ~drawArm@-3,-35,104,96 ~bowArm@0,42,94,83 ~halfCloak@-19,0,91 quiver:bark@-39,-30,78,115,32 ironVisor:iron@14,0,93 boltStock:copper@59,26,97,98,-4 handWrap@28,27,73 handWrap@69,29,73
empyrean_surgeon pilgrim gold 19 tablet/offer+grip templeMask:ivory@16,0,87 tablet:ivory@60,37,79 grip:bone@41,39,82 backKit:crimson@-20,-42,91,85,30
empyrean_duelist guard plum 20 knife/slash ~halfCloak@-17,8,83,72,12 templeMask:pearl@16,0,96 knife:ivory@41,42,123,108,6 knife:iron@37,-42,91,84,180
empyrean_ram guard lapis 27 maul/strike *plate:copper@-8,-47,97,84 ribs:brass@-28,0,69,87 ramGuard:brass@13,0,104 maul:copper@49,47,122,138,-6
empyrean_surveyor pilgrim ivory 20 diamond/open+pin ironVisor:brass@21,0,94 diamond:brass@66,37,90,121,-20 pin@67,33,68,79,87 book:lapis@42,-41,74
sunfen_boughdraw marsh emerald 21 upperstring/drawstring+handWrap,lowerstring/counterdraw,reedarrow@34:-41/loose -talonArm drawArm@-4,-38,92,96 bowArm@0,40,76,81 monitorCrown@-12,0,85,91 quiver:bark@-32,-34,103,87,12 upperstring:ivory@29,-41 lowerstring:ivory@29,81 reedbow:bark@46,23,79,90 grip@55,24,58,66 reedarrow:reed@34,23,86,75 handWrap@33,26,73
sunfen_siltweave_netter marsh copper 19 net/sweep skinkBrow@17,0,99 net:reed@47,40,122,109,27 backKit:reed@-36,-23,72
sunfen_veilfin_surveyor marsh ice 23 crook/lift ~*sail@-10,-23,99,111 skinkShield@16,0,91 crook:brass@48,42,120,96,-10
sunfen_reedvault spring fern 17 maul/strike *flipper@-27,-28,87,75,-47 toad@19,0,123 maul:granite@48,41,81,81
sunfen_darttongue spring lapis 16 tongue/flick spots:honey@-28,1,69 toad@16,0,117 tongue:rose@55,0,84
sunfen_raincall_cantor spring violet 24 longHand/offer -talonArm *longHand@-5,-45,99 reedThroat:honey@25,0,112,137
sunfen_floodback_ferryman spring russet 40 paddle/sweep *cappedShoulder:clay@-5,-41,105 toad@17,0,129 paddle:granite@44,39,116,84,154
sunfen_reedblade marsh emerald 21 spear/thrust skinkShield@20,0,107 crest@-5,-12,72 spear:fern@44,47,121,123,-8
sunfen_bankshield marsh bog 23 shield/brace dewlap:clay@24,0,93 skinkBrow@20,0,110,94 shield:clay@39,41,116,113,16
sunfen_mudrunner marsh jade 19 spear/thrust *flipper@-33,-23,68,74,-28 raptorSnout@19,0,93 spear:reed@39,44,104,90,-7 spear:reed@24,-44,91,83,-18
sunfen_channelhook marsh sea 25 crook/thrust *hideShoulder@-4,-45,98 skinkBrow@21,0,118 crook:bark@41,43,144,123,5
sunfen_canopy_stalker marsh moss 18 talonArm/curl -tail ~curl@-43,2,121,101 skinkShield@19,0,103 *eye@28,-22,58,69
sunfen_siltvoice_tender marsh bog 22 basin/offer+grip dewlap@19,0,128 skinkBrow@17,0,89 basin:clay@67,17,105 *grip@54,-24,71,84,17
sunfen_frillcrest_marshal marsh russet 28 knife/slash ~halfCloak:reed@-17,-11,98 *fan:reed@21,-17,115,113 skinkBrow@27,0,97 knife:gold@46,46,119
sunfen_crestback_breaker hulking emerald 38 maul/strike ~tail@-39,1,107 ~sail@-13,-11,118,131 shingleSkull@18,0,107 maul:granite@51,51,135,124
fungal_coralbranch_runner rootkin coral 16 branch/flare *branch:crimson@7,-11,89,106,-25 *hook@43,-42,60,67,25
fungal_shelfwall_warder rootkin ochre 29 shelf/brace shelf@-28,-27,137,116 shelf@0,-36,124,118 shelf@33,-35,101,89 hook@44,40,96,91,111
fungal_maneveil_grappler rootkin ivory 25 longHand/curl -barkArm *longHand@-5,-42,114,107 *veil@9,-24,112,92 mycelialVisor@22,0,87
fungal_saddleback_breaker hulking wine 46 heavyArm/strike *shelf@-24,-31,108,97 *shelf@8,-36,96,91 mantleVent@27,0,104
fungal_inkcowl_creeper rootkin ink 16 hungArm/curl -barkArm *hungArm@-6,-31,118,126 inkcap@-14,0,111,117 mycelialVisor@32,0,89
fungal_veilgill_fanbearer rootkin lilac 23 fan/flare *tentacle@34,-40,87,96,-44 cap@-12,0,144,128,81 *fan@26,-15,91,93
sylvan_seedpod_slinger rootkin fern 20 bulb/thrust ~branch@-34,0,81,94,-83 leafCowl@21,0,88 bulb:honey@52,41,124,104
sylvan_willowveil_binder rootkin jade 26 branch/sweep ~*frond@-15,-35,114,109,-36 *branch@29,-42,81,97,31 *veil@1,-28,91 leafCowl@21,0,92
sylvan_coppice_gatekeeper rootkin bark 57 arc/open ~*leaf@-23,-28,91 *branch@34,-38,95,104,35 arc@3,0,162,147,-90 socket@21,0,91
eldritch_knucklefold_hauler penitent flesh 33 hungArm/strike ~veil@-14,-23,116 *hideShoulder@-10,-36,114 hungArm@0,-44,121,115 sealedEffigy@27,4,87
kobold_boltporter warren copper 15 boltStock/draw+handWrap -talonArm ~drawArm@-3,-35,104,96 ~bowArm@0,42,82,83 ~paddle@-34,0,92,78 quiver:bark@-37,-30,98,93,30 boltStock:iron@55,26,83,86,-4 handWrap@28,27,73 handWrap@60,29,73
kobold_reedstalker marsh moss 14 pin/thrust *flipper@-27,-28,69,70,-41 skinkBrow@20,0,100 pin:reed@41,43,139,109,10
kobold_slabback warden coal 18 slab/brace scales:iron@-56,0,88,69 slab:granite@40,45,95,173,9 axe:iron@47,-41,82,99,-11
kobold_craghook warren clay 16 hook/curl ~quills@-42,-5,78,73,13 hook:iron@43,-40,81,86,7 hook:iron@48,38,62,70,99
kobold_frillchanter warren teal 17 longHand/offer -talonArm ~*fan@11,-31,126,116,9 *longHand@-4,-36,90,90 *fan@18,-16,86,97
kobold_warrenmaw warden russet 19 knife/slash -koboldCrown warrenCrusher@14,0,112 *knife:iron@46,-42,107,118,5
orc_javelin_reaver outrider moss 23 spear/thrust+handWrap ~*pin:bone@-43,-26,91,78,-135 hairRidge:coal@18,0,83 spear:iron@50,44,121,106,-5 handWrap:bark@47,44,88
orc_gorehook warband bog 24 hook/curl *hook:iron@42,-48,92,88,6 *bands:bone@24,-65,34,41,-21
orc_breachram plated moss 28 maul/thrust+barredFist *horn:bone@8,-21,73,69,-49 *plate:granite@-26,-51,74 maul:bark@66,4,160,123,88 *barredFist:iron@60,-43,83
orc_ashveil pilgrim coal 24 branch/lift+grip -sleeveArm *longHand:moss@-6,-41,95,89 witchCowl@17,0,117 *fang:ivory@38,-11,54,53,-52 branch:bone@46,49,100,92,113 grip:moss@50,48,73
orc_razorcrest outrider fern 22 knife/slash+handWrap cappedShoulder:iron@-8,-44,102 hairRidge:crimson@15,0,120,150 *knife:iron@47,-47,113,115,-15 *handWrap:bark@43,-44,72
orc_cragstrider warband moss 32 barredFist/strike ~slab:bark@-41,0,62,292 *slab:granite@-45,-57,86,105,18 *horn:ivory@6,-21,59,60,-53 barredFist:granite@53,-50,134
chitin_sicklecrest_mantid hybrid moss 24 scythe/slash ~*bugleg@-30,-14,106,90 ~*bugleg@-15,-19,116,98,-25 ~*leaf@-15,-27,77,91 mantisBrow@23,0,103 *scythe@41,-39,84,106,13 crest@8,-9,72
deepsea_thresher_tidewarden ocean lagoon 26 tail/slap -seaKilt ~tail@-36,-3,115,119,28 reefShark@22,0,92 shield:sea@49,48,98
fenwick_novice crone bog 17 crook/lift veil@-21,-28,80 witchCowl@14,0,114 crook:reed@48,41,104,103,17
reedknife_gatherer crone reed 17 scythe/slash ~*leaf:fern@-31,-23,85,78 reedCowl@19,0,111 scythe:iron@41,38,113,112,97
thornstitch_poppet rootkin reed 16 branch/sweep branch@33,-33,72,80,14 branch@41,36,56,75,144 strawMask:linen@16,0,95 bands@-23,0,51,74
peatback_porter hulking bark 21 heavyArm/brace ~*frond:reed@-35,-22,96,91,-36 hump@-33,0,109 rootSkull@24,0,89
mothveil_hexer crone plum 19 batwing/fold ~*flywing@-22,-31,99,99 ~*batwing@1,-23,103,97 *orb:ivory@-32,-61,49 witchCowl@17,0,109
marrowreed_piper crone bark 19 pin/lift+handWrap ~*frond@-29,-19,83,80,-37 strawMask:bone@20,0,103 pin:reed@49,-32,133,126,96 handWrap@51,-36,76
spindleroot_binder rootkin reed 23 branch/curl ~*root@-17,-23,95,88,17 *branch@34,-40,88,92,25 *frond@-27,-23,71,86 strawMask@19,0,86
nettlehook_reaper crone fern 25 scythe/slash ~stride:bark@-9,0,103 halfCloak@-18,-14,94 witchCowl@16,0,97 scythe:iron@50,41,111,115,77
glassfen_augur crone jade 20 crystal/offer+grip *fan@4,-23,92 reedCowl@19,0,106 crystal:ice@64,42,87,95,-32 grip:linen@45,40,77
elderbriar_matron crone bark 30 longHand/curl -sleeveArm ~*branch@-6,-32,108,113 hump@-31,1,89 longHand@0,-47,119,116 shortCuff@4,40,104,92,21 witchCowl@23,0,116
mirebell_colossus rootkin bog 70 heavyArm/strike -barkArm *heavyArm@-7,-47,120,116 bell@-3,0,158,143,88 shelf@-25,-20,102,88
rookery_grandmother crone smoke 32 wing/flare ~*wing@-6,-27,114,105 ~*talon@-23,-20,82 witchCowl@9,0,111 rookCrown@27,0,91
oathroot_strangler rootkin bark 47 branch/curl ~*branch@-13,-25,103,126,-23 *branch@28,-34,103,111,44 ribs@-7,0,91,99 hollowRing@18,0,73
stillwater_oracle swimmer lagoon 30 fan/flare ~coil@-28,0,111,117 ~*fan@11,-25,121,126 reedCowl@22,0,117 orb@57,-39,71
mudheel_fetch wasted clay 14 hungArm/curl veil@-23,-16,71 sealedEffigy@21,0,86 *handWrap@49,-32,92
duskdistaff_spinner rootkin reed 23 scythe/slash ~*bugleg@-16,-27,109,117,-37 ~*bugleg@-42,-19,89,90 loom@-35,0,107,93 *scythe@37,-31,87,93,31
ashkneeler wasted coal 15 longHand/scratch -hungArm -stride ~*haunch@-31,-14,89,84 ribs:bone@-17,0,83,94 boneCrown@17,0,88 *longHand@6,-38,110,108
splitstep_wretch wasted flesh 16 hungArm/curl -stride stride:ash@-14,-6,87,116,33 plate@-12,-26,78 socket@24,4,73 *knife@48,-31,62,61,-20
tongueless_votary penitent ash 14 longHand/curl *longHand@-23,-28,87,99,-30 throat@19,0,93 bands:bone@21,0,69
veilwretch wasted linen 16 hungArm/scratch halfCloak@-3,-5,91,88 veil@33,0,111,96,86
debtgnaw wasted ash 14 hungArm/step -stride ~*haunch@-36,-11,79,84 sealedEffigy@24,0,89 chain@-39,28,84,85,165
chainseam_gaoler revenant coal 25 heavyArm/strike heavyArm:flesh@-1,-45,127,128 ribs:iron@-22,0,89,94 sealedEffigy:flesh@17,0,88 chain:iron@59,38,111
carrion_bellower penitent flesh 23 splitLip/gape *hideShoulder@-7,-38,112 throat@11,0,119,124 splitLip@38,0,101
hingesaint wasted wine 27 veil/open *veil@-6,-18,113,109,-39 hollowRing@15,0,106 *hook:bone@39,-37,62,68,24
lament_stack wasted ash 32 sealedEffigy/look longNape:flesh@-10,0,84,92 sealedEffigy@0,0,79 sealedEffigy@29,-2,72 sealedEffigy@64,1,67
tallyflayer revenant flesh 27 longHand/curl -hungArm ~*feather@-16,-29,106,77,21 sealedEffigy@20,0,84 longHand@-1,-41,112,122 shortCuff@2,42,125,101,18
pyre_confessor wasted ember 43 whip/sweep *whip@38,-37,119,114,-18 ribs:bone@-15,0,109,125 boneCrown@25,0,96
rackborne penitent flesh 53 hook/curl ~slab:iron@-42,0,57,224 loom:iron@-36,-24,134,143,-9 hook@43,40,93,89,110 sealedEffigy@21,0,91
doorless_prelate revenant wine 49 prelateNape/lift+veil *longHand@-19,-40,108,96,-19 prelateNape@-4,0,84,86 *veil@49,-5,54,58
lastbreath_choir penitent linen 56 throat/vent+sealedEffigy ~*root@-28,-17,105 *throat:flesh@8,-32,104,94 throat@32,0,112 *sealedEffigy@28,-35,74 sealedEffigy@53,0,82
kneeling_bastion penitent iron 62 heavyArm/strike slab@-14,-44,103,139 heavyArm:flesh@14,41,124,124,128 sealedEffigy@23,0,86
usury_regent revenant flesh 47 longHand/curl *longHand@-20,-31,106,113,-31 prelateNape@1,0,77,84 crown:iron@56,0,74,75,-82
hollowstep_recruit vacancy ash 19 longHand/curl -shortCuff *longHand:bone@-4,-41,91,91 -cappedShoulder cappedShoulder@-5,-43,86
ragbell_roamer spirit linen 16 bell/vent -veil bell@-7,0,137,125,86 hollowCowl@25,0,91 veil@-17,-37,73,76
cinderwrap_drudge revenant smoke 16 hungArm/step bands@-13,0,91,92 bulb@-26,-43,96 shutterFace@21,0,88
quietplate_sentinel vacancy iron 21 shortCuff/brace -shortCuff *shortCuff@0,-48,119,126 *disk@-6,-47,105,99 plate@-29,0,63,83 hollowRing@11,0,112,106
palesleeve_scrabbler spirit linen 14 hungArm/scuttle -sleeveArm ~*hungArm@-22,-31,83,92,-66 *hungArm@-4,-33,97,103 hollowCowl@21,0,107
borrowed_stride relic ink 18 stride/step stride@-17,0,131,144 coat@-3,0,60,107 *shortCuff@-4,-23,76,74 hollowRing@21,0,98
threshold_warder vacancy ash 23 shield/brace+arc shield@41,46,128,136 arc:ivory@47,46,83,74,80 hook@45,-36,78
hush_lantern_guide spirit lilac 20 lantern/lift -veil longDrape:smoke@-4,0,108,90 hollowCowl@18,0,108 *orb:ice@-56,-52,37 orb:ice@-84,-21,41 lantern:honey@70,52,134
vacancy_hookbearer vacancy smoke 22 crook/sweep plate@-7,-43,92 crook:iron@46,43,143,109,19
folded_choir spirit violet 20 veil/fan ~*veil@-24,-32,108,93 ~*veil@8,-27,104,96 hollowCowl@14,0,97
morrowglass_listener spirit lilac 22 fan/listen *fan@17,-22,106,117 hollowCowl@17,0,97 eye@41,0,47
stillthread_weaver revenant linen 21 longHand/curl -hungArm ~*longHand@-23,-26,99,92,-63 *longHand@-4,-33,109,96,16 bands@-12,0,84,95
absent_face_mimic pilgrim ash 19 shutterFace/look+forwardCollar shutterFace@18,0,103 forwardCollar@24,0,58,76 tablet@-21,-19,67,66
doorless_bastion vacancy granite 42 slab/brace -shortCuff *heavyArm@-6,-48,108 *slab@44,-49,114,95,13
pall_cantor spirit plum 27 veil/flare ~*veil@0,-32,112,107 hollowCowl@14,0,102,120 crest@21,-14,76
unseated_marshal vacancy ink 30 knife/slash ~halfCloak:royal@-21,0,96 plate:brass@-7,-49,91 knife:iron@43,44,132,119,8
hollow_vigil_colossus relic ash 73 hungArm/curl stride@-24,0,114,146 *hungArm@-3,-41,133,128 *cappedShoulder@-10,-53,102 hollowRing@-12,0,143,151 socket@32,0,87
last_lull_abbess spirit lilac 41 horn/offer ~*veil@-22,-29,112,103 hollowCowl@14,0,113 *horn@48,-42,92,111,22 *orb:pearl@30,-15,45 orb:pearl@43,0,46
ashcord_pilgrim revenant ash 18 crook/brace bands@-22,0,80,82 hollowCowl@17,0,93 bulb@-28,-38,93,103 crook@50,42,99,119,20
echofoil_duelist vacancy violet 21 knife/slash -cappedShoulder knife:pearl@44,44,121,115,8 knife:iron@45,-42,88,89,-22
shroudwing_keeper spirit ink 25 batwing/flare ~*batwing@6,-28,113,103 ~*feather@-29,-17,91,79,31 hollowCowl@18,0,101
unclaimed_regent spirit royal 44 heavyArm/curl -sleeveArm *heavyArm@-8,-47,109,113 hollowRing@19,0,102 crown:brass@11,0,89,90,-84
blind_cantor penitent bone 24 maw/gape ~stilt@-35,0,81,87,-58 *finger@26,-27,96,105,27 maw@29,0,96,124
vestige_oracle swimmer lilac 41 longHand/curl ~*veil@-20,-27,104 *longHand@-4,-31,109,106 *tentacle@29,-13,76,78,-17 *tentacle@21,-6,79,71,-54 eye@22,0,93,84
palimpsest_colossus penitent flesh 76 heavyArm/strike ~slab@-31,-14,137,113 heavyArm@-2,-47,122,128 sealedEffigy@8,-20,77 sealedEffigy@32,14,85,88,26
barrowhorn_minotaur hulking bark 36 axe/strike+handWrap -stride ~clovenStride:coal@-6,0,111,115 *bands:linen@28,-62,38,52,-23 bullHorns:bone@20,0,110,116 bullPoll@19,0,113 axe:granite@55,52,126,122,12 handWrap@54,51,101
slatebrow_cyclops hulking granite 54 maul/strike ~halfCloak:sand@-19,-14,122,107 singleBrow@19,0,118 maul@52,47,133,132,6
ragwing_harpy hybrid ash 20 wing/flare -talonArm ~*wing@-5,-32,115,103 ~*veil@-26,-11,88,85,-19 ~*talon@-32,-21,86,94,-47 templeMask:flesh@17,0,94
ochreburrow_hulk hulking ochre 36 heavyArm/dig -stride ~*bugleg@-23,-21,97,86,-22 ~shell@-16,0,91,94 beetleBrow@16,0,116 *hook@55,-43,77,81,34 *orb@34,-17,35
gloamgulp_banderhobb spring bog 38 frogGape/gape -talonArm *hungArm@-2,-40,107,121 frogGape@23,0,137
sablecourt_rakshasa pilgrim saffron 22 longHand/curl ~tail@-41,0,110 -sleeveArm *longHand@-10,-38,106,85 stole:royal@-15,0,103 tigerCrown@22,0,98
vaultsilk_drider spider violet 40 crook/lift vest@15,0,74,71 *sleeveArm@18,-29,81 bugMask@41,0,89 crook@53,34,108,101,6
cairnveil_naga coil granite 35 fan/flare -wedge *fan@33,-10,98,99 serpentMask@43,0,98 crown@33,0,71,78,-84
kilncoil_salamander hybrid ember 27 spear/thrust ~coil@-29,0,114,123 *fins@13,-17,91 skinkShield@22,0,101 spear@41,43,116,99,17 *fang@49,-11,52
spindlecap_sneak rootkin smoke 15 barkArm/curl morel@-8,0,96,86,-10 mycelialVisor@30,0,72
thornhush_listener rootkin fern 27 leaf/listen -root ~*stilt@-9,-14,97,103,-31 *leaf@12,-20,105,103 leafCowl@22,0,96
reedlung_bellower spring reed 28 throat/vent throat@12,0,134,139 tube@2,-22,83 tube@19,-14,99,111,21 splitLip@27,0,87
riftseam_strider hybrid rift 37 scythe/slash ~*stilt@-14,-11,113,110,-41 *plate@-1,-34,87,79 eye@16,0,77 scythe@30,-34,98,102,12 hook@39,42,89,94,112
slatehook_reaver hybrid smoke 24 scythe/slash ~*bugleg@-30,-19,111,106 ~*bugleg@-8,-24,96,94,-34 -talonArm plate@-11,0,122,125 reaverSkull:bone@23,0,105 *scythe:bone@21,-34,109,121
fenroot_devourer rootkin moss 41 root/sweep *leaf@1,-24,93,96 ribs:bark@-12,0,112,124 rootSkull@26,0,108 root@46,37,119,117,134
gutterwing_gargoyle hybrid granite 24 buttress/flare ~*buttress@-9,-28,104,109 ~*talon@-28,-16,97,106,-39 *horn@17,-16,89,71,-32 stoneBrow@22,0,99
deepsea_frilljaw_marauder ocean sea 25 knife/slash *fan:coral@22,-23,87,92 reefShark@23,0,105 knife:bone@52,43,117
deepsea_moray_coilbinder swimmer teal 23 crook/sweep ~coil@-21,0,121,119 moraySkull@25,0,95,111 crook:bone@45,41,127,107,3
deepsea_ray_veilguard ocean gloom 26 sail/brace ~*sail@-6,-33,112,118 -seaKilt ~tail@-26,0,113,85 pin:bone@-64,1,82,62,162 tideMask@23,0,94
deepsea_nautilus_bastion swimmer coral 36 heavyArm/brace -saltFin *heavyArm@-7,-38,96,93 ~*tentacle@22,-23,82,87,5 *tentacle@22,-11,92,82,-37 shellcoil@-21,0,127,122
deepsea_sawshark_reaver ocean smoke 28 saw/thrust reefShark@22,0,87 saw@60,0,88 *knife:bone@43,-47,99,98,-11
deepsea_lionfish_thorncaller swimmer coral 22 fan/flare ~seaKilt@-26,0,111,94 ~*fan@-21,-30,166,160 ~*quills:ivory@-6,-32,127,131 *fins:ivory@16,-15,94 tideMask@19,0,99 bands:ivory@-26,0,76,88
deepsea_hammerhead_bulwark ocean lagoon 31 tideboss/brace hammerhead@35,0,99,94 reefmark@-29,0,91,89 tideboss:sea@44,58,115,113
deepsea_mako_reefblade ocean teal 22 knife/slash -shellPauldrons reefShark@24,0,111,97 *knife:ivory@51,-47,112,107,-17
deepsea_merrow_spearfang swimmer algae 23 spear/thrust ~coil@-24,0,112,123 *fins:coral@16,-15,84,81 tideMask@22,0,96 spear:bone@46,42,114
deepsea_angler_mawstalker penitent midnight 23 paleMaw/gape paleMaw@24,0,122,118 crook@23,-21,87,85,-53 lantern@56,-60,91
orc_pit_brawler warband fern 26 barredFist/strike *barredFist:iron@53,-48,119 *bands:linen@20,-67,40,52,-28
orc_forgekeeper outrider bog 22 maul/strike+handWrap ~*pin:iron@-24,-28,87,86,-136 backKit:clay@-36,2,79,115,85 maul:iron@46,44,128,111,9 handWrap:bark@45,44,84 hook:granite@45,-41,60,62,26
orc_pathfinder outrider moss 21 highCord/pull+handWrap,lowCord/counterpull,flight@54:-51/release ~halfCloak:fern@-14,-9,107,97 quiver:bark@-42,-24,113,97,8 hairRidge:coal@13,0,88,62 -heavyArm ~drawArm@-4,-37,105,102 ~bowArm@0,46,104,102 highCord:ivory@54,-51 lowCord:ivory@54,109 archerBow:bark@58,29,100,97 grip:moss@78,29,70,71 flight:bone@42,29 handWrap:moss@39,30,81 brassClasp@-10,-48,65
orc_marrowmender seer bone 22 basin/offer+orb backKit:bark@-47,-17,70,80,73 crook:bark@46,45,109,107,19 halo:gold@95,40,53 basin:clay@55,-44,95 orb:teal@59,-45,48
orc_chainwarden warband fern 26 chain/sweep *horn:bone@2,-20,69,80,-55 cappedShoulder:coal@-7,-56,118 loom:iron@-8,-56,100,83,3 chain:iron@65,48,125,129,14 backKit:coal@-42,5,93,93,87
orc_tusk_marshal warband bog 27 knife/slash+handWrap ~*fan:copper@-26,-30,116,116,-18 *cappedShoulder:copper@-9,-52,128 *horn@7,-21,77,80,-63 crown:copper@8,0,61,73,-90 knife:iron@54,49,125,140,6 handWrap:bark@51,51,89
orc_ironwall plated moss 26 shield/brace shield:iron@50,51,153,136,12 maul:granite@53,-51,87,90,-28 plate:coal@-33,0,61,101
orc_hooklancer outrider fern 24 crook/thrust+handWrap ~halfCloak:maroon@-15,-12,99,87 cappedShoulder:iron@-5,-45,82 crook:iron@48,45,146,120,10 handWrap:bark@46,46,93
orc_emberseer seer teal 22 crook/lift+orb+grip ~*quills:bone@-17,-31,97,98,21 backKit:copper@-45,9,65,87,-76 crook:bark@48,47,116,121,14 orb:ember@97,34,95 grip:moss@48,47,78
orc_siegehammer plated bog 30 maul/strike+barredFist *plate:granite@-14,-53,114,109,-12 ribs:bone@-33,0,74,116 maul:granite@54,44,131,138,8 barredFist:iron@50,44,88
orc_warhorn outrider moss 24 horn/lift ~branch:brass@-26,-30,106,97,-35 stole:iron@-21,0,91 horn:honey@49,35,143,135,58
orc_bonehunter outrider bog 24 boltStock/draw+handWrap -heavyArm ~drawArm@-3,-35,104,96 ~bowArm@0,42,94,83 ~quiver:bark@-38,-31,104,110,24 ribs:bone@-28,0,83,100 cappedShoulder:bone@-9,48,89,92,171 boltStock:bark@62,26,98,98,-4 handWrap@28,27,73 handWrap@69,29,73
kobold_burrow_miner warden ochre 13 axe/strike ironVisor:iron@9,0,95 axe:iron@49,45,105,117,12 lantern:honey@53,-45,123
kobold_cask_alchemist warren clay 15 orb/offer ~*basin:ochre@-42,-35,114,121 book:bark@-28,7,67 orb:teal@58,36,85
kobold_war_drummer warren copper 15 pin/strike crest@9,-6,52 disk:bark@61,3,123 *pin:ivory@42,-41,69,60,43
kobold_scale_standard warren fern 16 spear/lift+halo+veil spear:brass@26,-44,116,97,28 veil:crimson@-11,-62,124,101,-24 halo@-33,-72,41
kobold_brood_keeper warren ochre 16 basin/offer+orb *fan@13,-12,84,79 basin@45,47,106 orb:ivory@44,46,66 crook:reed@47,-37,89,90,3
kobold_cave_stalker warren coal 13 knife/slash *horn@6,-17,56,61,-49 stole:crimson@-18,0,81 *knife:iron@44,-38,91,101,-13
kobold_hammer_warden warden copper 17 maul/strike ramGuard:copper@10,0,84 maul:iron@49,47,117,112,3
kobold_wing_runner warren ember 14 batwing/fold ~*batwing@-2,-22,99,99,-7 pin:reed@40,41,96,87,18
kobold_spear_scout warren sand 14 spear/thrust ~feather@-35,-29,86,73,23 spear:brass@47,43,126,110,-6
kobold_shield_guard warden copper 16 shield/brace shield:iron@44,48,107,104 knife:bone@49,-39,86,87,-11
kobold_sling_hunter warren bark 14 chain/sweep chain@58,36,123,99,-26 backKit:clay@-42,-18,69
kobold_snare_trapper warren bog 14 net/sweep net:reed@48,-39,108,104,-7 coil:reed@-29,28,43,50
kobold_ember_shaman warren ember 17 crook/lift+orb ~*quills:bone@0,-29,87,98,28 crook@43,44,111 orb:honey@87,26,79
kobold_cinder_chief warden crimson 19 axe/strike *plate:brass@-11,-42,68 crown:honey@11,0,79,85,-90 axe:iron@50,44,114,125,8
`;
