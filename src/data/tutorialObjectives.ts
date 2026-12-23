import type { SceneCardSpec, SceneObjectiveSpec, SceneRoadSpec } from './scenes';

export const TUTORIAL_DIRECTIONS = ['north', 'east', 'south', 'west'] as const;
export type TutorialDirection = typeof TUTORIAL_DIRECTIONS[number];

const DIRECTION_WORDS: Record<TutorialDirection, { dir: string; Dir: string; adj: string; Adj: string }> = {
  north: { dir: 'north', Dir: 'North', adj: 'northern', Adj: 'Northern' },
  east:  { dir: 'east',  Dir: 'East',  adj: 'eastern',  Adj: 'Eastern' },
  south: { dir: 'south', Dir: 'South', adj: 'southern', Adj: 'Southern' },
  west:  { dir: 'west',  Dir: 'West',  adj: 'western',  Adj: 'Western' },
};

function formatDirection(template: string, direction: TutorialDirection): string {
  const w = DIRECTION_WORDS[direction];
  return template
    .replaceAll('{dir}', w.dir)
    .replaceAll('{Dir}', w.Dir)
    .replaceAll('{adj}', w.adj)
    .replaceAll('{Adj}', w.Adj);
}

/** Faction fiction composes the same two measurements. New factions choose a
 *  row; the director never branches on their identities. */
export interface TutorialJourney {
  tileset: string;
  objective: SceneObjectiveSpec;
  road?: SceneRoadSpec;
  skyCycle: number;
  assaultSky?: { cycle: number; transitionSec: number };
  intro: SceneCardSpec;
  clashLine: string;
  wake: string;
  earlyWake: string;
  templates?: { prompt: string; introLine: string };
}

const eastRoad: SceneRoadSpec = { direction: 'east', radius: 76, spacing: 64 };

const journey = (
  tileset: string,
  journeyArt: NonNullable<SceneObjectiveSpec['journeyArt']>,
  label: string,
  promptTemplate: string,
  kind: 'road' | 'elapsed',
  introLineTemplate: string,
  clashLine: string,
  wake: string,
  earlyWake: string,
): TutorialJourney => ({
  tileset,
  objective: {
    journeyArt,
    label,
    prompt: formatDirection(promptTemplate, 'east'),
    progress: { kind, amount: kind === 'road' ? 6000 : 96 },
    interruptAt: 0.82,
  },
  road: eastRoad,
  skyCycle: 0.44,
  intro: {
    title: 'HOLLOW WAKE', brandPresentation: 'story',
    lines: [
      'The old roads run longer than they used to. The towns grow few, and the lights grow far between.',
      'You have walked for days on the promise of one: LASTLIGHT, where the candles are said never to gutter.',
      formatDirection(introLineTemplate, 'east'),
    ],
    button: 'Walk on',
  },
  clashLine,
  wake,
  earlyWake,
  templates: { prompt: promptTemplate, introLine: introLineTemplate },
});

/** Re-aim a journey's road, opening card, and objective prose to any cardinal bearing. */
export function tutorialJourneyForDirection(base: TutorialJourney, direction: TutorialDirection): TutorialJourney {
  const baseDir = base.road?.direction ?? 'east';
  if (direction === baseDir) return base;
  const tpl = base.templates;
  const prompt = tpl ? formatDirection(tpl.prompt, direction) : base.objective.prompt;
  const introLine = tpl ? formatDirection(tpl.introLine, direction) : base.intro.lines[2];
  return {
    ...base,
    road: base.road ? { ...base.road, direction } : undefined,
    objective: { ...base.objective, prompt },
    intro: {
      ...base.intro,
      lines: [base.intro.lines[0], base.intro.lines[1], introLine],
    },
  };
}

export const TUTORIAL_JOURNEYS = {
  goblin: journey(
    'meadow', 'lantern', 'Continue to Lastlight',
    'Press {dir} toward Lastlight, along the road or through the grass, while holding off the green tide.',
    'road',
    '{Dir}, the old milestones promised. One more mile, though something green is moving in the grass.',
    'A goblin outrider has spotted you in the grass. Strike it down before it calls the pack.',
    'The horn. The green tide. Lastlight still somewhere beyond you — then nothing at all.',
    'The road. The grass alive with them. Lastlight never reached — then nothing at all.',
  ),
  undead: {
    ...journey(
      'downs', 'barrows', 'Survive the night',
      'Stand your ground among the barrows and fight back the risen dead until dawn breaks.',
      'elapsed',
      'Dusk has found you among the barrows. Keep your breath until morning. The ditch-dead have begun to stir.',
      'One of the ditch-dead has caught your warmth. Put it back into the earth.',
      'The lament. The graves answering. Dawn still hours away — then nothing at all.',
      'Cold hands. The last breath leaving you. No dawn — then nothing at all.',
    ),
    assaultSky: { cycle: 0.70, transitionSec: 5 },
  },
  beastkin: journey(
    'grassland', 'horns', 'Escape the hunting grounds',
    'Push {dir} toward the boundary stones, by road or open grass, to break past the war-herds.',
    'road',
    'Horn calls pass between the hills. Beyond the {adj} hunting stones, they say, the tribes must turn back.',
    'A horned outrunner has marked your scent. Bring it down before the hunters close.',
    'The stampede. The hunting stones still ahead — then nothing at all.',
    'Hooves on the road. The hunting grounds closing around you — then nothing at all.',
  ),
  demon: journey(
    'cinderlands', 'cinders', 'Outlast the cinder rain',
    'Endure the falling cinders and beat back the pit-spawn until the firestorm spends itself.',
    'elapsed',
    'The wind carries hot ash. Wait out the burning, you tell yourself. Even the pit must run out of breath.',
    'A pit-imp has found you through the drifting ash. Snuff it out where it stands.',
    'The Pyrefather. A sky of fire that never spent itself — then nothing at all.',
    'Ash in your lungs. The burning still falling — then nothing at all.',
  ),
  carven: journey(
    'hallowfield', 'harvest', 'Leave the harvest fields',
    'Head {dir} past the grinning lanterns, on the road or across the furrows, to escape the reaping.',
    'road',
    'The field lanterns are grinning. Keep {dir} through the harvest country. You owe the reaping nothing.',
    'A grinning gourdling has stirred among the rows. Cut it apart to clear your path.',
    'The gleaning. Your name among a harvest still uncounted — then nothing at all.',
    'The field-rows walking. No end to the harvest — then nothing at all.',
  ),
  chitin: journey(
    'hivesands', 'seethe', 'Weather the Seethe',
    'Hold your footing and fend off the chittering brood until the swarm passes over.',
    'elapsed',
    'A clicking travels under the earth. Let the swarm pass, you tell yourself. There must be an end to it.',
    'A Seethe skimmer has locked onto your steps. Crush it before the brood answers.',
    'The Swarmfather. Wings blotting out a sky that never cleared — then nothing at all.',
    'The clicking inside every breath. The swarm still coming — then nothing at all.',
  ),
  gnoll: journey(
    'foothills', 'pack', 'Get beyond the laughing packs',
    'Drive {dir} toward the far ridge, along the trail or over the hills, to shake the hunting packs.',
    'road',
    'Laughter follows every footstep. Beyond the {adj} ridge, perhaps, the packs will lose your scent.',
    'A laughing prowler has tracked you down. Put it down before the pack hears.',
    'The Packfather. Laughter beyond the ridge you never crossed — then nothing at all.',
    'Teeth in the dusk. The ridge still out of reach — then nothing at all.',
  ),
} satisfies Record<string, TutorialJourney>;
