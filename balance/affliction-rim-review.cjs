// node balance/debuff-coverage.cjs --rim-before / --rim-after
const batch=require('./combat-popup-batch.cjs');
exports.entry=batch.entry+require('./paired-combat-camera.cjs').entry+`
import {STATUS_DEFS as rimDefs} from './engine/status';
import {AfflictionRim,composeAfflictionPaint,drawAfflictionLayers} from './render/vis/afflictionEdge';
import {collectActiveFx} from './render/screenFx';
import {FAMILY_RIMS,RIM_MATERIALS,AFFLICTION_CUE_CFG} from './data/afflictionCues';
import {applyDot as rimDot} from './engine/damage';
import {mod as rimMod} from './engine/stats';
import {weakPointBonus as rimBonus} from './engine/weakpoints';
import {STATUS_PRESENTATION as screenRows} from './render/statusPresentation';
window.rimQa={screenRows,rimDot,rimMod,rimBonus,config:AFFLICTION_CUE_CFG,AfflictionRim,FAMILY_RIMS,composeAfflictionEdge:composeAfflictionPaint,drawAfflictionLayers,collectActiveFx,RIM_MATERIALS,sideBand:AFFLICTION_CUE_CFG.sideBand};
window.rimDefs=rimDefs;`;
const cases=[["soul_frost","Soulfrost","Thin ice blades grow in faceted fans. The open spaces between them distinguish Soulfrost from a freeze."],
  ["soul_shock","Soulstorm","Two charged wisps feed an irregular fork of lavender lightning. Follow the spark between them."],
  ["soul_venom","Soulvenom","Watch the venom collect at the points of the paired fangs and fall away."],
  ["stonelashed","Stonelashed","Small ochre fragments tumble down the lower edges. The trail stays close to the ground."],
  ["hemorrhage","Hemorrhage","Deep cuts open along the sides and a dark red bead runs from each wound."],
  ["wither_agony","Withering Agony","Violet thorns push in as the wound grows stronger. Pressure controls how far they reach."],
  ["unravelling","Unravelling","The braid parts as more strands pull loose. Each application loosens another turn."],
  ["torment","Tormented","Weighted hooks drag down on short chains, echoing the slowing effect at the victim’s feet."],
  ["contagion","Virulent Blight","Spore clusters bud and drift apart. Look for the spreading spores above the blistered rim."],
  ["bog_rot","Bog-Rotted","Peat, moss and small fungal caps push up at the bottom of each side. The rest of the screen stays clear."],
  ["brine_burn","Brine-Burned","A little tide retreats from a crust of pale salt and leaves angular crystals behind."],
  ["time_rot","Time Rot","Broken hourglasses shed sand between the two halves. Added stacks feed the stream."],
  ["soul_frost+soul_shock","Ice and storm","Compare the ice fans with the forks. The second affliction begins later and lingers briefly after the first."],
  ["soul_venom+contagion","Venom and blight","Two greens. Falling venom leaves the fangs while spores rise from clusters."],
  ["wither_agony+stonelashed","Thorns and falling stone","Watch the purple growth behind the falling chips. The terrain sting stays low."],
  ["hemorrhage+torment","Open wounds and chains","Dark cuts and hanging links share the sides without tinting the center."],
  ["bog_rot+brine_burn","Peat and salt","A staged overlap at the edge of two terrain hazards. The fungus recedes while the salt remains."],
  ["unravelling+time_rot","Thread and sand","Successive stacks of both ailments. Watch the filaments and the hourglass streams change independently."]].map(([keys,title,note])=>({
  keys:keys.split('+'),id:'rim-'+keys.replace(/_/g,'-').replace('+','-and-'),title,note
}));
const controls=[["unhorsed","Unhorsed","A stirrup drops as its leather strap snaps. The open buckle hangs loose while the rider is stunned."],
  ["wilted","Bled Out","The last bronze leaves fold and hang limp. The victim is helpless and takes heavier hits."],
  ["entranced","Entranced","A pearl swings beneath a lilac crescent while the trance holds."],
  ["stasis","Stasis","The two hands of a split clock arrest together. The clock stays still until time resumes."],
  ["silence","Silenced","Stitches close across a violet seal. Find the same binding on the spell in the hotbar."],
  ["disarm","Disarmed","A blade shears at its hilt. Look for the matching fracture across attack slots."],
  ["rooted","Rooted","Four roots fasten to the edge. Each alternating struggle frees one and the fourth releases the movement Art."],
  ["bolted","Bolted","Paired hoofprints flee up the sides as panic costs the runner evasion."],
  ["transfixed","Transfixed","A chartreuse lure trembles inside an open lantern. Movement can go astray even though the bar stays usable."],
  ["seized","Seized","Knuckles curl over the rim as the captor lifts the victim. Watch the grip stay steady through the hold."],
  ["swallowed","Swallowed","Two rows of teeth close on a dark throat as the victim vanishes inside the captor."],
  ["sunscorched","Sunscorched","Each exposure lights another ray. The scene stops one step short of Heatstroke."],
  ["beheld","Beheld","The eyelid parts with each glimpse. Seven of eight stacks leave the victim just short of being Seen."],
  ["maddened","Maddened","A pair of opposing masks rocks back and forth. Madness can turn a strike against friend or foe."],
  ["glassbound","Glassbound","Thin panes close into a glass prison. The cage here runs out of time and melts away intact."],
  ["living_bomb","Tinderbrand","A live coal splits to expose its glowing core as the fuse runs short."],
  ["fulgur_brand","Fulgurweb","Current crosses the strands of a conductive web. A nearby ally is in reach."],
  ["doombrand","Doombrand","The horns of the violet brand converge on a falling point as detonation approaches."],
  ["powder_charge","Powder Charge","A burning cord runs down to the powder keg. A second charge adds to the blast without resetting the fuse."],
  ["armor_shred","Armor Shred","Riveted scales slip out of line as armor is stripped away."],
  ["frailty","Frailty","Three brittle ribs buckle in turn as outgoing damage falls."],
  ["crit_vulnerability","Critical Vulnerability","A barbed sight draws in on an exposed heart as incoming hits gain critical chance."],
  ["silence+disarm","Spell and weapon locks","Watch the spell bind first, then the blade break. The locks lift in the same order."],
  ["sunscorched+beheld","Sun and gaze","Count lit rays above the opening eye. Each buildup advances independently."],
  ["armor_shred+crit_vulnerability","Armor and exposed vitals","Separated plates and a narrowing sight share the edge. Neither penalty has a timed blast here."],
  ["living_bomb+powder_charge","Two live fuses","The coal burns through first. The powder cord keeps its own time through reapplication."],
  ["maddened+fulgur_brand","Madness and conduction","Look for the tilting masks above the charged web. The nearby ally can be caught in the discharge."],
  ["entranced+transfixed","Trance and lure","The pearl swings while the trance holds. The lantern remains briefly after control returns."]].map(([keys,title,note])=>({
  control:true,keys:keys.split('+'),id:'rim-'+keys.replace(/_/g,'-').replace('+','-and-'),title,note
}));
cases.push(...controls);
exports.controls=controls;
const movement=[["heatstroke","Heatstroke","A scorched sun sags behind rising waves of heat. Watch the stride shorten while it burns."],
  ["winded_gasp","Winded · empty bellows","Bronze bellows squeeze shut and drag open as the bearer catches breath. This is the heavy exposure window."],
  ["guttered","Guttered","A low wick spits pinpricks of flame beneath a long trail of smoke."],
  ["sap_starved","Running Dry","A dry branch drains its last beads of amber sap."],
  ["sporemired","Spore-Mired","Pale fans of fungus unfurl and shed a veil of fine spores. The ground costs both speed and chaos resistance."],
  ["sundered","Sundered","The guard splits along a lightning-shaped seam. The bearer can still move through the opening."],
  ["brittle","Brittle","Cracks spread through chilled candle wax in three stages. Each stack slows the bearer and exposes it to harder hits."],
  ["melting","Melting","Hot wax streams off a burning taper. The bearer speeds up and takes more damage."],
  ["unmade","Unmade","A second outline slips out of a torn silhouette. The bearer can still act, more slowly."],
  ["winded","Winded · hard landing","A short breath escapes in pale curls after a fall. This lighter penalty affects movement alone."],
  ["infected_miasma","Miasmal","Heavy sacs breathe out green vapor. The infection makes its bearer slower and stronger."],
  ["infected_adrenal","Adrenal","Bright bubbles race along a pulsing artery as the bearer quickens."],
  ["infected_mutant","Mutant","A hooked growth sprouts from a violet knot. The strain trades a little speed for stronger hits."],
  ["sodden","Sodden","Wet reeds bow under the weight of swamp water. The blades fade as the mud releases over 0.44 seconds."],
  ["wading","Wading","Small ripples split around a shallow ford. The wake recedes as the last drag lifts over 0.20 seconds."],
  ["soulchill","Soul-Chilled","A pale spirit trails cold ribbons behind it. Soul-Chill dulls Insight and slows the bearer."],
  ["swimming","Swimming","The shallow wake yields to a curling breaker. Watch the hero change depth without the previous double slowdown, then regain speed on dry ground."],
  ["bogged","Bogged","Mud bubbles subside over 0.40 seconds as the drag lifts. The existing low fungal growth marks the separate sting of Bog Rot."],
  ["lamprey_flop","Flopping","A stranded lamprey twists and flicks its tail through the vulnerable moment after detachment."],
  ["seabed","Seabed","Ribbon kelp bends above a bed of shells. Fine bubbles rise as footing slips under water."],
  ["ensnared","Ensnared","A sucker-lined tentacle curls into a hook. The initial stun ends first. The grasp now lets go the moment the bearer leaves the field."],
  ["caulmired","Caul-Mired","A thin membrane stretches between pulses of living tissue. The pull is slight."],
  ["blightmired","Blight-Mired","Blackened leaf veins spread through a tangle of sickly growth."],
  ["boreal_pole","Boreal Pole","A north-seeking needle settles inside a fork of iron. Each stack adds a field line."],
  ["hoof_trampled","Hoof-Trampled","An iron shoe stamps into cracked earth. A second impact deepens the print."],
  ["wading+soulchill","Shallow soul current","A spirit glides above the ripples. The chill and the footing have separate durations."],
  ["swimming+soulchill","Deep soul current","Compare the spirit with the breaker below it as the crossing goes from shallow to deep and back."],
  ["heatstroke+wading","Dousing Heatstroke","Watch the sun subside when the hero steps into water. The shallow wake stays until dry land."],
  ["brittle+hoof_trampled","Cold wax and iron","The wax fractures in three stages while the iron shoe lands twice."],
  ["unmade+boreal_pole","Unmade and magnetized","Watch the torn silhouette drift away while the compass needle steadies."],
  ["blightmired+ensnared","Blight and tentacles","Blight lingers alongside an active grasp. The tentacle releases its grip independently."],
  ["infected_adrenal+sporemired","Adrenal in the Bloom","Quick bubbles and drifting spores separate a speed gain from a movement penalty."],
  ["winded+sundered","A fall with broken guard","A breath curls away while the split guard remains open. Both effects allow movement."]].map(([keys,title,note])=>({
  movement:true,keys:keys.split('+'),id:'rim-'+keys.replace(/_/g,'-').replace('+','-and-'),title,note
}));
cases.push(...movement);
exports.movement=movement;
const stacks=[["rattled_bones","Lodged Splinters","Ivory splinters collect in bundles as the count climbs to thirty. Watch them fall away independently. Only the skeletal arrow Arts that exploit them gain damage."],
  ["vulnerable","Vulnerable","Five fastenings pull apart along an open seam. Each exposed section increases damage taken."],
  ["harried","Harried","A fly joins the swarm with each stack. Their wings crowd the bearer’s sight, reducing accuracy and detection."],
  ["austral_pole","Austral Pole","A copper magnet draws the needle south. Each charge adds a field line and strips armor and lightning resistance."],
  ["penumbra_marked","Penumbra Marked","The shadow takes three bites out of a golden disc. Resistance and damage mitigation fall as the eclipse advances."],
  ["spore_pollinated","Spore-Pollinated","Three pollen pods open in sequence. Each one makes the bearer more vulnerable to Cultivar Arts."],
  ["aegis_sheared","Aegis-Sheared","Charge drains from the vanes of a Leyden vessel. A spent vane marks lost attack and cast speed and more damage taken."],
  ["rattled_bones+vulnerable","Splinters and a torn seam","A rising fan of bone and a widening seam. The splinters fall out individually while the seam remains open."],
  ["harried+spore_pollinated","Flies and pollen","Count the insects above the opening pods. One interferes with aim and the other strengthens incoming Cultivar hits."],
  ["austral_pole+penumbra_marked","Magnet and eclipse","The copper needle holds south while a shadow eclipses the warm disc. Similar colors, separate silhouettes."],
  ["spore_pollinated+aegis_sheared","Growth and discharge","The pods open as the vessel drains, separating the Cultivar penalty from the loss of momentum."],
  ["harried+rattled_bones","Swarm and splinters","Six wingbeats and thirty splinters reach their limits at different times. The bone bundles loosen in stages."],
  ["vulnerable+penumbra_marked","Torn seam and eclipse","The seam opens over five stages. The dark disc advances in three. Both expose the bearer to heavier hits."]].map(([keys,title,note])=>({
  stacking:true,keys:keys.split('+'),id:'rim-'+keys.replace(/_/g,'-').replace('+','-and-'),title,note
}));
const crossings=movement.filter(c=>c.keys.some(k=>['swimming','wading','sodden','ensnared','seabed','bogged'].includes(k)));
cases.push(...stacks);
exports.stacks=stacks;
for(const c of crossings)c.crossing=true;
exports.crossings=crossings;
const readings=[["temporal_drag","Temporal Drag","A pendulum labors beneath a half-speed escapement. The whole actor slows, including cooldowns and ongoing damage."],
["indecision","Indecision","A blade and a wand start to strike, hesitate and draw back. Both attacks and casting slow down."],
["slippery","Slippery","A boot skids across an ice shelf. The twin grooves show lost traction while turning."],
["reeling","Reeling","The iris of an Insight eye loses focus. Broken sparks fail to reach the pupil while Insight regeneration is blocked."],
["voided","Voided","A breach opens through a violet shield. Returning charge drains into the gap, delaying shield recovery."],
["sear","Seared","A hot iron cauterizes one half of a healing cross. Incoming healing falls by half."],
["fogveiled","Fog-Veiled","An outline fades behind drifting banks of mist. The bearer is harder to detect."],
["canopied","Canopied","Overlapping leaves unfurl into a shelter. Watch the silhouette disappear beneath the branches."],
["waxlight","Candlelit","A taper burns down in a brass holder. Its steady light makes the bearer easier to detect."],
["bewilder","Bewildered","A wandering sight drifts off a moving target. The aim penalty affects creature targeting. It does not steer the player’s cursor."],
["smothered","Smothered","Soot and heavy folds of cloth close over a single eye. Sight range and accuracy fall."],
["gloomveiled","Gloom-veiled","A violet curtain narrows the view to a thin slit. The bearer also becomes harder for others to see."],
["temporal_drag+indecision","Slow time and hesitation","The pendulum slows the entire actor. The blade and wand add a separate delay to attacks and spells."],
["reeling+voided","Insight and shield disruption","The eye loses its light as charge drains out of the fractured shield. Each recovers independently."],
["voided+sear","Two kinds of recovery","The cracked shield tracks recharge. The branded cross shows healing received."],
["fogveiled+waxlight","Candle in the fog","Mist conceals the bearer while candlelight draws attention. Both influences stay visible."],
["canopied+slippery","Lost footing under cover","Leaves shelter the bearer as a boot slides out from under them. Watch for the last skid when the leaves clear."],
["smothered+gloomveiled","Soot and shadow","The blindfold hurts accuracy. The purple curtain also hides the bearer. Both narrow sight."]].map(([keys,title,note])=>({
  reading:true,keys:keys.split('+'),id:'rim-'+keys.replace(/_/g,'-').replace('+','-and-'),title,note
}));
const crowds=[["shared-seam","Three at one height",["harried","vulnerable","austral_pole"],"Three designs used to land on the same patch of the screen. Watch their spacing as the third arrives."],
["full-rack","Seven at maximum",["rattled_bones","vulnerable","harried","austral_pole","penumbra_marked","spore_pollinated","aegis_sheared"],"All seven stacking penalties reach their natural caps together. The swarm, seam and magnet used to cover each other."],
["stack-storm","Twelve stacking penalties",["rattled_bones","vulnerable","harried","austral_pole","penumbra_marked","spore_pollinated","aegis_sheared","armor_shred","frailty","brittle","hoof_trampled","crit_vulnerability"],"Heavy stacking fills both edges. Follow the splinters as the first volleys fall away."],
["crossfire","Incoming damage and stacks",["rattled_bones","vulnerable","harried","austral_pole","penumbra_marked","spore_pollinated","aegis_sheared","soul_frost","soul_shock","soul_venom","burn","bleed","poison"],"Charged frost, lightning and venom compete with seven stacking effects. The broad fire, blood and poison cues keep their own motion."],
["mass-dispel","Twenty at once",["rattled_bones","vulnerable","harried","austral_pole","penumbra_marked","spore_pollinated","aegis_sheared","armor_shred","frailty","brittle","hoof_trampled","crit_vulnerability","sundered","winded","blightmired","soulchill","caulmired","sporemired","infected_mutant","lamprey_flop"],"Twenty conditions arrive in a single wave. Eighteen clear together, leaving the torn seam and splinters to expand again."]].map(([slug,title,keys,note])=>({crowd:true,keys,id:'rim-'+slug,title,note}));
cases.push(...crowds,...readings);
const marks=[["death_warrant","Death Warrant","A skeletal duelist’s blade pins a warrant under a red wax seal. Rending Cut can spend the mark on a heavier strike."],
["ignite_attractor","Pyreheart","A pair of curved ribs closes around a hot core. The inward motion signals a focus for nearby burns. The mark alone deals no damage."],
["taunted","Taunted","A copper war horn sounds in short waves. Turning on someone other than the challenger weakens the hit."],
["prey_marked","Prey-Marked","A scent trail leads a hunting hound to a print. The mark draws predators and increases damage taken."],
["exposed","Exposed","A narrow wound opens as life enters the vulnerable band. Watch its center brighten during the higher damage window, then go dark below it."],
["blooming","Blooming","A bud opens with the remaining time. This view isolates the marker on a hero. See Gravebloom for the actual summon and burst."],
["crestborne","Crestborne","A rider balances on a travelling crest. The marker follows a moving front and adds no movement penalty of its own."],
["soaked","Soaked","Water beads on a hanging strip of cloth. The last drop gathers and falls. Wet interactions apply even on dry ground."],
["cultivar_seeded","Seeded","A hooked seed catches in a tangle of rootlets. Carrying it past a Cultivar can tend the plant."],
["mistfed","Mist-Fed","Pale mist flows into a pair of ribs, sustaining its bearer. A creature in its own fog gains damage and life regeneration."],
["weaken","Weakened","A blade buckles at the hilt and droops. Its bearer deals less damage."],
["jinxed","Jinxed","A crooked die tumbles into a poor roll. A second shadow follows the throw."],
["despair","Desolation","Four broken ward stones lose fire, cold, lightning and chaos resistance together."],
["agony","Agony","Spiked jaws wrench apart a breastplate. Armor and evasion both fall."],
["death_warrant+taunted","Duelist’s challenge","Watch the wax seal stay closed as the challenge horn sounds. The mark and the taunt expire independently."],
["prey_marked+exposed","Scent and weak point","The scent trail keeps drawing predators while the wound opens and closes with the bearer’s life."],
["ignite_attractor+soaked","Fire and water","Embers move toward the core and water drains downwards. Wetness and the mark can coexist."],
["blooming+cultivar_seeded","Bud and carrier","The flower follows a timer. The dry hooked seed waits for contact. Only the first opens."],
["crestborne+soaked","Riding the surge","The rider moves with the surge above the drenched cloth. Both markers have their own clocks."],
["mistfed+weaken","Sustained and weakened","Mist nourishes the ribs while a buckling sword shows the separate damage penalty."],
["jinxed+despair","An unlucky curse","The falling die changes the roll. The four fragments signal a loss of resistances."],
["agony+despair","Broken defenses","The breastplate comes apart while the four ward stones loosen. Compare physical defenses with resistances."],
["taunted+weaken+agony+jinxed","Four curses","The horn, blade, jaws and die make room for each other as the curses arrive and clear."]].map(([keys,title,note])=>({
  marker:true,keys:keys.split('+'),id:'rim-'+keys.replace(/_/g,'-').replace(/\+/g,'-and-'),title,note
}));
cases.push(...marks,{marker:true,summon:true,id:'rim-gravebloom',keys:['blooming'],title:'Gravebloom summon',
  note:'Watch the summoned skeleton beside the enemy. The bud opens on the minion as its burst approaches. The summoner stays clear.'});
// These original vignettes specified intensity but no shape, so the
// renderer chose generic notches. Record the old strengths for replay.
const legacy=[["queasy","Queasy","A knot tightens at the stomach. Each new coil costs casting speed. This sample stops one stack short of Retching."],
  ["retching","Retching","A bent figure heaves in pulses. Actions slow and casts can be interrupted."],
  ["seen","Seen","A radiant watching eye holds its focus. Once marked, the bearer takes more damage."],
  ["decay","Decaying","Violet veins eat through a leaf as its edges flake away. Watch life drain with the rot."],
  ["disoriented","Disoriented","A compass needle loses its bearings as stacks build. The sample stops short of reversing movement."],
  ["addled","Addled","Two cards exchange places at the casting hand. The next Art may be scrambled."],
  ["queasy+retching","The last heave","The final Queasy stack breaks the knot. A doubled-over figure takes its place when interruption becomes possible.",true],
  ["beheld+seen","Under the Ocular","The last Beheld stack becomes Seen. The fully open eye throws out rays as damage taken rises.",true],
  ["disoriented+widdershins","Reversed bearings","At the final stack the wandering compass gives way to the existing reversal effect.",true],
  ["addled+decay","Rot and misdirection","Cards exchange places above the decaying leaf. Watch the loss of life continue independently."],
  ["queasy+seen+decay+disoriented+addled","Five threats together","Follow the knot, staring eye, leaf, compass and cards as they crowd the sides and recede. The center stays open."]];
for(const [effects,title,note,ladder] of legacy){
  const keys=effects.split('+');
  cases.push({id:'rim-'+keys.join('-and-'),marker:true,legacy:true,ladder,title,note,keys});
}
const families=[["burn","Burning","A living flame licks up the edge. Watch the white core swell after a stronger ignite replaces the first."],
  ["soul_burn","Soulfire","A ghostly face floats in a hollow flame. Soulfire keeps its own clock beside a regular ignite."],
  ["flamewreathed","Flame-Wreathed","A row of burning grass leans into the moving fire front. Each application renews the same flames."],
  ["starfire","Star-Seared","A falling white star throws off a forked tail. The mark tracks the sear from a passing comet."],
  ["scorch","Scorched","Charred scales split along a glowing seam. Watch the embers escape through the cracks."],
  ["sulphur_sting","Sulphur-Stung","Lemon-yellow crystals vent curled fumes. A mineral hazard still deals fire damage."],
  ["scalded","Scalded","Steam unwinds from the lip of a rolling wave. This short terrain scald carries no stored attack."],
  ["impaled","Impaled","Plain steel takes any damaging hit. A cold strike spends the stored wound."],
  ["impaled_physical","Physical Impale","A riveted broadhead holds through cold damage. A physical hit drives it through."],
  ["impaled_fire","Fire Impale","A red-hot barb sheds sparks. A cold strike leaves it lodged until a fire hit follows."],
  ["impaled_cold","Cold Impale","Frost grows in angled facets along the steel. A fire hit leaves the shard lodged. Cold releases it."],
  ["impaled_lightning","Lightning Impale","An arc jumps between the two prongs. A cold strike leaves them in place. Lightning spends the bank."],
  ["impaled_chaos","Chaos Impale","A twisted thorn traps a violet mote between its hooks. Cold leaves it lodged until chaos damage lands."],
  ["poison","Poisoned","Venom rises in a skull-shaped vial with each dose. Watch the fluid line and the exact stack count together."],
  ["bleed","Bleeding","Ragged cuts open under fresh wounds. Each stack adds a cut and a bead of blood."],
  ["shock","Shocked","Electric forks bridge two sparking contacts. Watch the change as the shock grows stronger."],
  ["doom","Doomed","A violet death mask draws its jaws shut as the stored curse approaches its final tick."],
  ["befuddlement","Befuddled","A spell thread snaps between two separated ends. A cast can fail while the curse holds."],
  ["mired","Mired","A boot strains upward against ropes of sticky earth. The pull ends with the movement penalty."],
  ["burn+scorch","Flame and cinder","Two fire sources share the ember drift. Each keeps its own outline and clears at its own time."],
  ["soul_burn+flamewreathed+starfire","Three fires","Find the ghost, burning grass and comet as their timers overlap."],
  ["sulphur_sting+scalded","Vent and runoff","Crystals vent sulphur while a hot wave releases steam. Watch the sources clear separately."],
  ["impaled_fire+burn","Fire lodged and burning","A hot barb sits beside the live flame. Only the flame hurts over time. Both expire without a hit."],
  ["impaled_lightning+shock","Lightning bank and Shock","The forked spike stores damage. The exposed contacts show Shock and its amplification."],
  ["impaled_physical+bleed","Puncture and cuts","The broadhead remains lodged as cuts accumulate. Only the cuts bleed."],
  ["impaled+impaled_chaos+impaled_cold","Selective release","The fire strike spends only plain steel. The cold strike releases the frozen barb. The chaos thorn expires unused."],
  ["impaled_physical+impaled_fire+impaled_cold+impaled_lightning+impaled_chaos","Five loaded barbs","Each weapon has its own profile. A single set of small metal spikes frames the screen. All five time out without a discharge."],
  ["doom+befuddlement","Two curses","The interrupted thread flickers alongside the closing mask. Only Doom stores damage."],
  ["poison+bleed+mired","Venom in the mire","The boot, venom vial and cuts share the sides. Compare the changes in the two stack counters."],
  ["burn+bleed+poison+impaled_cold+doom+shock","Under pressure","Six threats draw from the same screen space. The icy barb expires without a matching hit. Watch the other five clear independently."],
  ["scalded+soaked","Wet and scalded","The second hit banks more scald on a wet target. Steam builds above the wave, then a cleanse removes the stored heat."]];
for(const [effects,title,note] of families){
  const keys=effects.split('+');
  cases.push({id:'rim-'+keys.join('-and-').replace(/_/g,'-'),family:true,title,note,keys});
}
// Specialized effects have a separate screen pass. Keep that pass in both takes.
const senses=[["chill","Chill","A snow crystal branches as Chill builds. Its open arms leave room for one more application."],
  ["frozen","Frozen","Ice closes over a figure. The deep blue silhouette stays visible inside the facets."],
  ["chill+frozen","The freeze point","Watch the last stack seal the crystal into a prison. The final application goes through the game’s own conversion.",true],
  ["faintness","Faintness","A feather loses its barbs as accuracy falls."],
  ["swoon","Swooning","A bowed head sinks between drifting feathers. Movement and attacks slow, but the player can still act."],
  ["faintness+swoon","Losing balance","At six stacks the feather gives way to a bowed head. Watch the pale wash settle as the slow ends.",true],
  ["petrifying","Petrifying","Limestone climbs a carved profile from the shoulders as movement and attacks slow."],
  ["petrified","Petrified","A stone bust sets on its plinth. A fault crosses the brow and the face goes still."],
  ["petrifying+petrified","Set in stone","The last stack cuts the figure into solid stone, locking the player in place.",true],
  ["harrowing","Harrowing","Violet talons close on a darting eye as accuracy and attack speed drop."],
  ["horrified","Horrified","A long hollow mouth opens in a violet mask. On a player, Horror increases incoming damage."],
  ["harrowing+horrified","Breaking point","The watchful eye gives way to a scream when the last stack lands.",true],
  ["blind","Blinded","A silver eye closes as the outer field darkens. Its lashes echo the lid on the status icon."],
  ["stun","Stunned","A small brass bell swings opposite its clapper. This single hit uses the normal short stun."],
  ["widdershins","Widdershins","A compass swings back on itself. The same rightward input moves the player left, then right once the reversal clears."],
  ["blind+harrowing","In the dark","The closed eye and the hunted eye share the edge. Only fear builds."],
  ["faintness+petrifying+harrowing","Three warnings","Three distinct buildups share the pale wash. Follow the feather, statue and eye separately."],
  ["petrified+horrified+swoon","Three afflictions","The stone face stays still between a sinking head and a screaming mask."],
  ["chill+petrifying","Rime and limestone","The branches grow outward while the stone rises from below."],
  ["frozen+stun","Ice and brass","The bell moves independently of the imprisoned figure. Watch the two release in sequence."],
  ["widdershins+blind","Lost bearings","The compass remains legible as the dark veil closes."],
  ["swoon+blind","Failing sight","The feathered head sinks beside a covered eye. Each wash has its own release."],
  ["stun+widdershins+horrified","Discord","Watch the bell, turning compass and mask arrive in sequence against the existing corner effects."],
  ["frozen+petrified+blind+horrified","Under siege","Ice, stone, darkness and dread overlap. Check the four silhouettes against the hotbar and the character."],
  ["chill+faintness+petrifying+harrowing+blind+widdershins+stun","Seven at once","Four separate buildups share the screen with blindness, reversed movement and stun. Watch the shapes make room and clear in order."]];
for(const [effects,title,note,ladder] of senses){
  const keys=effects.split('+');
  cases.push({id:'rim-'+keys.join('-and-'),special:true,ladder,title,note,keys});
}
exports.cases=cases;
exports.inspectBatches=(win,dir,refresh)=>{
  if(process.argv.includes('--rim-pixels')){
    return win.webContents.executeJavaScript('(()=>{try{return ('+inspectRimPixels.toString()+')()}catch(e){return {error:e.stack}}})()')
      .then(result=>{if(result.error)throw Error(result.error); console.log(result)});
  }
  const only=process.env.POPUP_REVIEW_CASE?.split(',');
  const tests=cases.filter(c=>!only||only.includes(c.id));
  if(!tests.length)throw Error('Unknown affliction');
  return batch.captureEncounters(win,dir,refresh,process.argv.includes('--rim-before'),tests,encounter);
};
async function encounter({id,title,note,keys,control,movement,stacking,reading,crowd,marker,summon,legacy,ladder,family,special,before}){
  const {makeSimWorld,seedGlobalRandom}=window.familyReview;
  const r=__game.renderer,opt=__game.settings(),reset=seedGlobalRandom(29063);
  const keep=(o,ks)=>Object.fromEntries(ks.map(k=>[k,o[k]]));
  const prior=keep(opt,['afflictionOverlays','floatKinds','noticeChannels','pickupFeed','uiScale','statusFalter']);
  const vis=keep(r,['hudMouse','couchAims','padAim','directorFocus','baseZoom','directorClean','worldOnly','directorCinematic','quietHud']);
  const viewport=r.captureViewport,defs=window.rimDefs;
  const old=Object.getOwnPropertyDescriptor(performance,'now');
  const soft=control||movement||stacking||reading||marker;
  const extended=movement||stacking||reading||crowd||marker||family||special;
  const fixed=window.rimQa.config.fixedSeats;
  const {config}=window.rimQa;
  const individual=config.familyDetails, specialized=config.specialDetails;
  const originalBloom=defs.blooming.bodyCue;
  const {screenRows}=window.rimQa;
  const oldEdges={queasy:.4,retching:.7,decay:.6,seen:.4,disoriented:.45,addled:.45};
  const restore=new Map();
  const {rimDot,rimMod,rimBonus}=window.rimQa;
  // Deep water also uses its shallow margin. Restore every touched definition.
  const painted=keys.includes('swimming')?[...keys,'wading']:keys;
  const original=painted.map(k=>defs[k].screenCue);
  const policy=painted.map(k=>defs[k].footing);
  const channels=[r.ctx,r.overlay.getContext('2d')],paint=channels.map(c=>c.fillText);
  const check=(test,msg)=>{if(!test)throw Error(msg)};
  try{
    if(special){opt.statusFalter=false;if(before)config.specialDetails=false}
    if(before&&family)config.familyDetails=false;
    if(before&&marker)delete defs.blooming.bodyCue;
    if(before&&movement)for(const key of painted)delete defs[key].footing;
    if(before&&crowd)window.rimQa.config.fixedSeats=true;
    if(before&&legacy)for(const key of keys){
      if(!Object.hasOwn(oldEdges,key))continue;
      restore.set(key,screenRows[key].screen);
      screenRows[key].screen={kind:'vignette',intensity:oldEdges[key],stacksScale:!!defs[key].buildup};
    }
    if(before&&!crowd&&!legacy&&!family&&!special)for(const key of painted)defs[key].screenCue={motif:soft?'soft':'generic',intensity:soft ? .5 : .7};
    const w=makeSimWorld('warrior',2951);
    check(w.devMintTileset('meadow',0,16,{seed:773311}),'arena');
    w.update(1/60);
    const at=window.pairedCombat.arenaStage(w),p=w.player;
    p.pos={...at};p.fillResources();w.actors=[p];p.facing=0;
    for(const [i,kind] of ['skeleton_warrior','zombie','skeleton_warrior'].entries()){
      const enemy=w.createMonster(kind,12,'enemy');
      enemy.tier=p.tier;enemy.pos={x:at.x+83+27*(i%2),y:at.y+(i-1)*53};
      enemy.stationary=true;enemy.brain=undefined;enemy.facing=Math.PI;enemy.spawnedAt=-25;
      w.actors.push(enemy);
    }
    const ally=w.actors[3],allyLife=ally.life;
    let conducted=false;
    if(soft||crowd||family||special){
      const {makeSkillInstance,SKILLS}=window.familyReview;
      p.skills=['cleave','fireball','dash','war_cry'].map(k=>makeSkillInstance(SKILLS[k],1));
      p.poise=0;p.poiseBroken=true;
      if(keys.includes('fulgur_brand'))ally.team=p.team;
    }
    const singleHit=family&&keys.length===1&&defs[keys[0]].dischargeOnHit;
    const selective=family&&keys.length===3&&keys.includes('impaled');
    const banked=family&&keys.includes('scalded')&&keys.includes('soaked');
    const released=new Set();
    if(singleHit||selective){
      p.sheet.setSource('target',['blockChance','evasion','spellDodge','energyShield'].map(k=>rimMod(k,'override',0)));
      p.fillResources();
      ally.sheet.setSource('attacker',[rimMod('accuracy','override',1e5),rimMod('critChance','override',0)]);
    }
    function strike(type,expected){
      const {makeSkillInstance,SKILLS}=window.familyReview;
      const hit=makeSkillInstance({...SKILLS.fireball,id:'rim_strike',tree:undefined,
        tags:['spell',type],baseDamage:{[type]:[6,6]},effects:[{type:'damage'}]},1);
      const life=p.life,prior=p.statuses.filter(s=>defs[s.id]?.dischargeOnHit);
      w.resolveHit(ally,hit,p);
      const spent=prior.filter(s=>!p.statuses.includes(s)).map(s=>s.id);
      check(life>p.life&&spent.join(',')===expected,'hit '+type+' lost '+(life-p.life)+' spent '+spent);
      for(const id of spent){
        check(w.flashes.some(f=>f.statusRelease?.trigger==='hit'&&f.statusRelease.status===id),'missing release '+id);
        released.add(id);
      }
    }
    let bud,bursted=false, activated=false,passed=false;
    if(summon){
      const {makeSkillInstance,SKILLS}=window.familyReview;
      p.skills[4]=makeSkillInstance(SKILLS.summon_skeleton,1);
      p.sheet.setSource('gravebloom',[rimMod('minionBloom','override',1.5),rimMod('minionBloomPower','override',.45)]);
      p.mana=p.maxMana();
    }
    const terrain={sodden:['swamp',.245],wading:['water',.385],swimming:['water',.31],
      bogged:['bog',.275],seabed:['deep_water',.42],ensnared:['tentacle_field',.123]};
    const crossing=movement&&keys.find(k=>terrain[k]);
    const base=p.sheet.get('moveSpeed');
    if(movement){
      for(const [j,a] of w.actors.slice(1).entries())a.pos={x:at.x+78*j-75,y:at.y-88};
      p.pos.x=at.x-115;
      if(crossing){
        const [kind,factor]=terrain[crossing],radius=base*(keys.includes('heatstroke') ? .22 : factor);
        const x=p.pos.x+base*(keys.includes('heatstroke') ? .61 : .265)+radius;
        w.addTempGround({x,y:at.y},keys.includes('soulchill')?'soul_water':kind,radius,10,
          {tier:p.tier,shallow:crossing==='wading'});
      }
    }
    w.update(1/60);w.texts=[];
    opt.afflictionOverlays='gentle';opt.uiScale=1;opt.pickupFeed=false;
    opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,false]));
    opt.noticeChannels=Object.fromEntries(['civic','world','events','war'].map(k=>[k,false]));
    r.couchAims=[];r.setCaptureViewport({w:960,h:540});r.setBaseZoom(1.48);
    r.worldOnly=r.directorCinematic=r.directorClean=false;r.padAim=null;r.quietHud={matches:false};
    r.hudMouse={x:-1,y:-1};r.directorFocus={x:at.x+5,y:at.y-6};
    for(let i=0;i<6;i++){r.render(w);await new Promise(done=>setTimeout(done,32))}
    const width=768,height=432,cam=window.pairedCombat.camera(w,r,before,width,height);
    const steps=["Before contact","Onset","Active","Clearing","Clear"];
    const shown=new Set(),leaks=[],trace=[],tiles=[],frames=[];
    const names=keys.map(k=>defs[k].label);
    for(const [i,c] of channels.entries())c.fillText=function(value,...args){
      if(names.includes(String(value))||/^[-+]\d+$/.test(String(value)))leaks.push(value);
      return paint[i].call(this,value,...args);
    };
    const initial=p.life;
    let now=6000;
    Object.defineProperty(performance,'now',{value:()=>now,configurable:true});
    const samples=extended?64:54;
    const peaks=new Map();let simultaneous=0;
    let changed=false,contact=false;
    for(let i=0;i<samples;i++){
      now=6000+i*50;
      keys.forEach((k,j)=>{
        const start=5+j*6,stack=k==='time_rot'||k==='unravelling';
        if(crowd){
          const wave=id==='rim-mass-dispel',from=wave?5:5+Math.floor(j*13/keys.length);
          const cap=defs[k].maxStacks??1,age=i-from;
          if(wave&&i===34&&j>=2)p.endStatus(k);
          if(age<0||age>7)return;
          for(let n=0;n<cap;n++){
            if(age!==Math.floor(7*n/cap))continue;
            const end=wave?50:37+(j*7)%13+(defs[k].independentStacks?Math.floor(7*n/cap):0);
            const dps=defs[k].dotType?initial*.016:0;
            p.applyStatus(k,dps,(end-i)/20/defs[k].duration,'pressure',{casterId:w.actors[1+j%3].id});
          }
          return;
        }
        if(family){
          const def=defs[k],cap=def.maxStacks??1,age=i-5-3*j,end=43+2*j;
          const scale=(end-i)/20/def.duration;
          if(banked&&k==='scalded'){
            if(i===5||i===18||i===27){
              p.applyStatus(k,4,1,'hot water',{casterId:ally.id});
              const s=p.statuses.find(s=>s.id===k);
              check(s?.dps===(i===5?4:i===18?10:16)&&s.bankFrac>0,'wet bank '+s?.dps);
            }
            if(i===39)p.endStatus(k);
          }else if(def.dischargeOnHit){
            if(!age)p.applyStatus(k,0,scale,'lodged',{casterId:ally.id,rupture:10,ruptureType:def.element});
            if(singleHit&&i===18&&def.dischargeMatchingType)strike(def.element==='cold'?'fire':'cold','');
            if(singleHit&&i===33)strike(def.dischargeMatchingType?def.element:'cold',k);
            if(selective&&j===0&&i===20)strike('fire','impaled');
            if(selective&&j===0&&i===33)strike('cold','impaled_cold');
          }else if(cap>1){
            for(let n=0;n<cap;n++)if(age===Math.round(n*19/(cap-1)))p.applyStatus(k,1.8,scale,'stack');
          }else if(def.cullsAtLethal){
            if(!age)p.applyStatus(k,0,scale,'doom',{casterId:ally.id,rupture:initial*.25,ruptureType:'chaos'});
          }else if(k==='shock'){
            if(age===0||age===17)p.applyStatus(k,0,scale,'lightning',{power:age===0?.4:1.8});
          }else if(k==='flamewreathed'){
            if(age===0||age===12||age===23)p.applyStatus(k,7,.8,'front');
          }else if(age===0||(k==='burn'&&age===16)){
            const rate=k==='burn'?(age===0?.026:.195):.082;
            p.applyStatus(k,def.dotType?initial*rate/Math.sqrt(keys.length):0,scale,'contact');
          }
          return;
        }
        if(special&&keys.length===1&&k==='stun'){
          if(i===12)p.applyStatus(k,0,1,'bell');
          return;
        }
        if(legacy||special){
          if(ladder&&j>0)return; // Only the engine can apply the successor.
          const age=i-5-3*j, def=defs[k], cap=def.maxStacks??1;
          for(let n=0;n<(def.buildup&&!ladder?cap-1:cap);n++){
            if(age!==Math.round(n*18/Math.max(1,cap-1)))continue;
            const next=ladder&&n===cap-1?defs[def.buildup.into]:def;
            // Stone stops other clocks. Shorten the staged grants by the
            // planned overlap so their natural releases still fit the take.
            const stone=special&&!ladder?keys.indexOf('petrified'):-1;
            const pause=stone>=0&&stone!==j?Math.max(0,44+2*stone-Math.max(i,5+3*stone)):0;
            const release=stone>j?47+2*stone:44+2*j;
            p.applyStatus(k,def.dotType?initial*.064:0,(release-i-pause)/20/next.duration,'edge check');
          }
          return;
        }
        if(marker){
          const age=i-5-j*4;
          if(summon){
            if(age===0)check(w.useSkill(p,p.skills[4],{x:at.x+48,y:at.y+5}),'summon refused');
          }else if(age===0){
            p.applyStatus(k,0,1.95/defs[k].duration,'mark',{casterId:w.actors[1+j%3].id});
          }else if(k==='exposed'&&(age===10||age===26)){
            rimDot(p,initial*(age===10?.105:.18),'chaos');
          }
          return;
        }
        if(reading){
          if(i!==start)return;
          const duration=k==='temporal_drag'?1.50:1.75;
          p.applyStatus(k,0,duration/defs[k].duration,'affliction',{casterId:w.actors[1+j].id});
          return;
        }
        if(stacking){
          const age=i-start,def=defs[k];
          // Long independent banks build in small volleys. Earlier hits
          // drop away while the newest splinters still have time left.
          for(let n=0;n<def.maxStacks;n++){
            if(age!==Math.floor(18*n/(def.maxStacks-1)))continue;
            const end=def.independentStacks?26+Math.floor(17*n/(def.maxStacks-1)):40;
            p.applyStatus(k,0,(end-age)/20/def.duration,'stack review',{casterId:w.actors[j+1].id});
          }
          return;
        }
        if(movement){
          if(k===crossing)return; // Applied and refreshed by the actual region.
          const count=defs[k].maxStacks??1,age=i-start;
          if(age>=0&&age%8===0&&age/8<count){
            p.applyStatus(k,0,(1.9-age/20)/defs[k].duration,'movement',{casterId:w.actors[j+1].id});
          }
          return;
        }
        if(control){
          const caster=w.actors[1+j],age=i-start;
          const count={sunscorched:7,beheld:7,armor_shred:9,crit_vulnerability:7,frailty:3}[k]??1;
          const interval=count===3?9:3;
          if(k==='rooted'&&[8,15,22,29].includes(age))p.struggleAgainstPin(age%2?-1:1);
          if(age<0||!(age%interval===0&&age/interval<count||k==='powder_charge'&&age===9))return;
          const duration=1.65-age/20;
          if(k==='seized'||k==='swallowed'){
            check(w.grabSeize(caster,p.skills[0],p,{verb:k==='seized'?'carry':'swallow',ratio:.1,holdSec:[1.45,1.45]}),'grab refused');
            return;
          }
          if(k==='glassbound')p.glassCage={hp:45,maxHp:45,remaining:duration,duration,burstMult:1,radius:110,
            damageType:'cold',applierId:caster.id,inst:p.skills[1],color:defs[k].color};
          const burst=['living_bomb','doombrand','powder_charge'].includes(k);
          p.applyStatus(k,0,duration/defs[k].duration,'test',{casterId:caster.id,
            ...(burst?{rupture:12,ruptureType:k==='doombrand'?'chaos':'fire',ruptureRadius:115}:{})});
          return;
        }
        if(i===start||stack&&(i===start+8||i===start+16)){
          const duration=1.65-(i-start)/20;
          p.applyStatus(k,initial*(stack ? .062 : .165)/keys.length,duration/defs[k].duration,'test',{casterId:w.actors[1+j].id});
        }
      });
      for(let j=0;j<3;j++){
        if(special&&keys.length===1&&keys[0]==='widdershins'&&((i>=12&&i<17)||(i>=48&&i<53))){
          const x=p.pos.x;
          w.moveActor(p,1,0,1/60);
          check(i<17?p.pos.x<x:p.pos.x>x,'incorrect movement direction at '+i);
        }
        if(movement&&p.pos.x<at.x+120)w.moveActor(p,1,0,1/60);
        w.update(1/60);
      }
      if(movement){
        const speed=p.sheet.get('moveSpeed');
        if(p.statuses.some(s=>keys.includes(s.id))&&Math.abs(speed-base)>.001)changed=true;
        if(crossing&&p.groundKind&&p.statuses.some(s=>s.id===crossing))contact=true;
        if(!before&&crossing){
          const footing=p.statuses.filter(s=>s.footing!==undefined);
          check(footing.filter(s=>defs[s.id].footing.group==='waterDepth').length<=1,'stacked water drag');
          if(id==='rim-swimming')check(speed>=base*.4-.001,'double slowdown');
          if(!p.groundKind&&crossing==='ensnared')check(!footing.some(s=>s.id===crossing),'grasp lingered');
        }
        trace.push([Math.round(p.pos.x*100),Math.round(p.pos.y*100),Math.round(speed*100),p.groundKind??null]);
      }
      if(summon){
        if(!bud){
          bud=w.actors.find(a=>a.owner===p&&a.bloomIn>0);
          // The regular summon chooses its own open spawn point. Stage a
          // stationary witness beside it and isolate burst damage from melee.
          if(bud){
            bud.stationary=true;bud.brain=undefined;
            ally.pos={x:bud.pos.x+39,y:bud.pos.y+12};
          }
        }
        if(w.flashes.some(f=>f.combatCue?.style==='companion_bloom'))bursted=true;
        if(bud?.statuses.some(s=>s.id==='blooming')&&bud.bloomIn>0)shown.add('blooming');
        trace.push([Math.round((bud?.bloomIn??0)*1000),!!bud?.dead,Math.round(ally.life*100)]);
      }
      if(marker&&keys.includes('exposed')){
        if(rimBonus(p)>0)activated=true;
        if(activated&&p.life/initial<.78&&!rimBonus(p))passed=true;
      }
      if(ally.hitFlashType==='lightning'&&ally.life<allyLife)conducted=true;
      const undo=seedGlobalRandom(8600+i);
      try{r.render(w)}finally{undo()}
      simultaneous=Math.max(simultaneous,r.frameFx.filter(f=>keys.includes(f.id)).length);
      for(const f of r.frameFx)if(keys.includes(f.id)){
        if(summon)throw Error('summon status leaked to owner');
        if(marker&&!before&&f.id==='exposed')check(f.detail?.windowOpen===(rimBonus(p)>0?1:0),'window drift');
        if(special)check(f.def.kind===screenRows[f.id].screen.kind&&f.def.kind!=='vignette','lost screen effect '+f.id);
        else if(family)check(f.def.motif&&!['generic','soft'].includes(f.def.motif),f.id+' fallback');
        else if(crowd)check(!['generic','soft'].includes(f.def.motif),f.id+' lost its shape');
        else if(legacy&&f.def.kind!=='vignette')check(f.id==='widdershins'&&f.def.kind==='spin','reversal lost');
        else if(before&&legacy)check(f.def.motif===(f.id==='beheld'?'beheld':undefined),'wrong baseline');
        else check(f.def.motif===(before?(soft?'soft':'generic'):f.id),f.id+' '+f.def.motif);
        if(!before&&control&&['living_bomb','powder_charge','doombrand'].includes(f.id)){
          const source=p.statuses.find(s=>s.id===f.id);
          check(source?.rupture>0&&Math.abs(f.detail.fuse-source.remaining/source.statusDuration)<1e-6,'fuse drift');
        }
        if(defs[f.id].maxStacks>1){
          const stacks=p.statuses.filter(s=>s.id===f.id).reduce((total,s)=>total+s.stacks,0);
          peaks.set(f.id,Math.max(peaks.get(f.id)??0,stacks));
          check(f.stackFraction===stacks/defs[f.id].maxStacks,'missed stack change '+f.id);
        }
        shown.add(f.id);
      }
      if(family){
        for(const f of w.flashes)if(f.statusRelease&&defs[f.statusRelease.status]?.dischargeOnHit)
          check(released.has(f.statusRelease.status),'unearned discharge');
        trace.push(p.statuses.map(s=>[s.id,s.rupture??0,s.bankFrac??0,s.dps,s.power??null]));
      }
      if(special)trace.push([p.pos.x,p.pos.y,...['accuracy','moveSpeed','attackSpeed','castSpeed','damageTaken'].map(k=>p.sheet.get(k))]);
      trace.push([Math.round(p.life*1e4),...p.statuses.map(s=>[s.id,s.stacks,Math.round(s.remaining*1000)])]);
      const tile=document.createElement('canvas');tile.width=width;tile.height=height;
      const g=tile.getContext('2d');
      g.drawImage(r.canvas,0,0,width,height);
      if(r.pixelScale!==1)g.drawImage(r.overlay,0,0,width,height);
      if((crowd||stacking||reading||marker||family||special?[3,special&&keys[0]==='stun'&&keys.length===1?14:9,25,41,62]:movement?[3,10,23,43,62]:[3,8,23,39,52]).includes(i))frames.push(cam.still(steps[frames.length],title+' · '+(i/20).toFixed(2)+' s',tile));
      tiles.push({tile});
    }
    if(control&&keys.some(k=>['living_bomb','powder_charge','doombrand'].includes(k)))check(initial>p.life,'armed payload never landed');
    if(keys.includes('fulgur_brand'))check(conducted,'ally never took lightning damage');
    if(movement){
      check(changed&&p.pos.x>at.x-110,'no change in stride '+JSON.stringify(trace[46]));
      if(crossing)check(contact,'missing region grant '+crossing+' '+JSON.stringify(trace[46]));
      check(Math.abs(p.sheet.get('moveSpeed')-base)<.001,'speed did not recover '+JSON.stringify(trace.at(-1)));
      if(keys.includes('heatstroke')&&crossing)check(!trace[2*23+1].slice(1).some(s=>s[0]==='heatstroke'),'dousing failed');
    }
    if(legacy&&keys.includes('decay'))check(initial>p.life,'missing decay damage');
    if(legacy||special)for(const k of keys)if(defs[k].buildup)check(peaks.get(k)===defs[k].maxStacks-1,'missed ladder '+k);
    if(summon)check(bud?.dead&&bursted&&ally.life<allyLife,'summon failed '+JSON.stringify({bud:bud?.pos,at,dead:bud?.dead,bursted,life:ally.life,allyLife,clock:bud?.bloomIn,seen:shown.size}));
    if(marker&&keys.includes('exposed'))check(activated&&passed,'missed life interval '+p.life+'/'+initial);
    if(crowd||(special&&!ladder))check(simultaneous===keys.length,'missed peak '+simultaneous);
    if(family){
      if(keys.some(k=>defs[k].dotType||defs[k].cullsAtLethal))check(p.life<initial,'damage never landed');
      if(keys.every(k=>defs[k].dischargeOnHit)&&!singleHit&&!selective)check(initial===p.life,'expiry hurt');
      if(singleHit||selective)check(released.size===(selective?2:1),'missing hit');
    }
    if(stacking||crowd||family)for(const k of keys)if(defs[k].maxStacks>1)check(peaks.get(k)===defs[k].maxStacks,'missed cap '+k);
    check(!leaks.length,'visible popup '+leaks[0]);
    check(shown.size===keys.length&&(crowd||soft||family||special||initial>p.life)&&!p.dead,'missing damage or effect '+JSON.stringify([...shown]));
    check(!p.statuses.some(s=>keys.includes(s.id))&&!r.frameFx.some(f=>keys.includes(f.id)),'missed expiry '+JSON.stringify(trace.at(-1)));
    const motion=cam.pack(tiles,[{label:'First contact',seconds:.25},{label:'Active',seconds:1.15},{label:'Clear',seconds:extended?3.1:2.55}]);
    // A changed exit curve deliberately changes the path after first
    // contact. Match initial footing, input, stage and sampling instead.
    const pairing=crossing?{at,crossing,base,start:trace.slice(0,10),goal:at.x+120,samples}:{at,trace};
    if(before)return {id,paired:true,pairing,motion,original:frames[2]};
    return {id,paired:true,pairing,motion,name:'Affliction · '+title,note:note+' Staged timing. Floating amounts are off in both clips.'+(special&&keys.some(k=>screenRows[k].screen.falter)?' Frame holds are disabled for this comparison.':''),
      previousCaption:special?'Original overlay':family?'Shared family':legacy?'Shared edge notches':summon?'Flower stamp':crowd?'Fixed positions':soft?'Soft vignette':'Shared edge notches',originalDescription:special?'Original overlay with floating text off':family?'Original family effect with floating text off':legacy?'Shared edge notches with floating text off':summon?'Static bloom on the summoned minion':crowd?'Fixed positions with shared opacity':soft?'Soft vignette with floating text off':'Shared edge notches with floating text off',frames,defaultFrame:2};
  }catch(e){return {error:id+' '+e.stack}}
  finally{
    for(const [id,screen] of restore)screenRows[id].screen=screen;
    if(marker){if(originalBloom)defs.blooming.bodyCue=originalBloom;else delete defs.blooming.bodyCue}
    if(special)config.specialDetails=specialized;
    if(family)config.familyDetails=individual;
    if(crowd)window.rimQa.config.fixedSeats=fixed;
    painted.forEach((key,i)=>{if(policy[i])defs[key].footing=policy[i];if(original[i])defs[key].screenCue=original[i];else delete defs[key].screenCue});
    if(old)Object.defineProperty(performance,'now',old);else delete performance.now;
    channels.forEach((c,i)=>c.fillText=paint[i]);
    Object.assign(r,vis);Object.assign(opt,prior);r.setCaptureViewport(viewport);reset();
  }
}

// node balance/debuff-coverage.cjs --rim-pixels
// Use the actual startup bundle. Keep the checks in memory and sample
// only side strips except for the test of the protected central area.
function inspectRimPixels(){
  const {AfflictionRim,composeAfflictionEdge,drawAfflictionLayers,collectActiveFx,RIM_MATERIALS,sideBand}=window.rimQa;
  const canvas=document.createElement('canvas'),c=canvas.getContext('2d',{willReadFrequently:true});
  const ids=[...Object.keys(RIM_MATERIALS),...Object.keys(window.rimQa.FAMILY_RIMS)],owner={};
  let samples=0,animated=0;
  for(const [w,h] of [[480,270],[960,540],[1440,900]]){
    canvas.width=w;canvas.height=h;
    const band=Math.ceil(Math.min(w,h)*sideBand);
    const guard=(v,msg)=>{if(!v)throw Error(w+'px · '+msg)};
    const shot=edge=>{
      samples++;c.clearRect(0,0,w,h);
      if(edge)drawAfflictionLayers(c,w,h,edge);
      const side=x=>c.getImageData(x,0,band,h).data;
      const left=side(0),right=side(w-band);
      let sum=0,west=0,east=0;
      for(let i=3;i<left.length;i+=4){
        west+=left[i];east+=right[i];sum+=left[i]+right[i];
      }
      return {left,right,sum,west,east};
    };
    const matches=(a,b)=>a.left.every((v,i)=>b.left[i]===v)&&a.right.every((v,i)=>b.right[i]===v);
    for(const id of ids){
      const rim=new AfflictionRim(),cap=window.rimDefs[id].maxStacks??1;
      const layer=(t,mode='gentle',stacks=1)=>composeAfflictionEdge(collectActiveFx([
        {id,dps:0,remaining:2,statusDuration:3,stacks,sourceName:'pixel test'}
      ]),{},mode,t);
      const live=t=>rim.sample(owner,t,layer(t),'gentle');
      const on=shot(live(0)),active=shot(live(.38)),refresh=shot(live(.38));
      guard(on.sum>0&&active.sum>on.sum&&active.west>0&&active.east>0,id+' onset');
      guard(matches(active,refresh),id+' unstable during refresh');
      const moved=shot(live(.7));
      if(!matches(active,moved))animated++;
      const exit=shot(rim.sample(owner,.82,undefined,'gentle'));
      guard(exit.sum>0&&exit.sum<moved.sum&&!rim.sample(owner,1.1,undefined,'gentle'),id+' release');
      const still=shot(layer(.2,'still'));
      guard(matches(still,shot(layer(.9,'still'))),id+' motion in Still');
      guard(!layer(.4,'off'),id+' visible in Off');
      if(['hoof_trampled','boreal_pole','brittle','rattled_bones','vulnerable','harried','austral_pole','penumbra_marked','spore_pollinated','aegis_sheared','bleed','poison','chill','petrifying','faintness','harrowing'].includes(id))
        guard(!matches(still,shot(layer(.2,'still',cap))),id+' stacks look identical');
    }
    const all=collectActiveFx(ids.map(id=>({id,remaining:3,dps:0,stacks:1})));
    const pressure=Object.fromEntries(ids.map(id=>[id,1]));
    // Confirm each design actually leaves pixels in its allocated space.
    // Include the render-only worst case with the entire catalogue at once.
    for(const count of [3,7,12,20,ids.length]){
      const packed=composeAfflictionEdge(all.slice(0,count),pressure,'still',.4);
      const capture=shot(packed);
      const fitted=packed.layers.filter(l=>l.profile.material);
      guard(fitted.length===count,'missing material '+fitted.length+'/'+count);
      for(const layer of fitted){
        let pixels=0;
        for(const {side,y,height} of layer.seats){
          const data=side<0?capture.left:capture.right;
          const lo=Math.ceil((y-height/2)*h),hi=Math.floor((y+height/2)*h);
          for(let n=lo*band*4+3;n<hi*band*4;n+=4)if(data[n]>0)pixels++;
        }
        guard(pixels>0,layer.family+' vanished among '+count);
      }
    }
    shot(composeAfflictionEdge(all,pressure,'gentle',.4));
    // Impale also frames the top and bottom. Preserve the central rectangle
    // and check the original full height independently for side-only designs.
    const center=c.getImageData(band,band,w-2*band,h-2*band).data;
    shot(composeAfflictionEdge(all.filter(f=>f.def.motif!=='impale'),pressure,'gentle',.4));
    guard(!c.getImageData(band,0,w-2*band,h).data.some(v=>v!==0),'side paint entered the playfield');
    guard(!center.some(v=>v!==0),'paint entered the playfield');
  }
  return {materials:ids.length,sizes:3,samples,animated};
}
