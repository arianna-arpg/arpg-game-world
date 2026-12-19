import { FALLEN_SIGNS } from './odysseyAtlas';
import { RIFT_WAKE_SECONDS } from './riftWake';
import { ESCAPE_WAKE_SECONDS } from './escapeWake';
import { ASSAULT_FINISH_SECONDS } from './assaultFinish';
import { KEEPER_FINISH_SECONDS } from './keeperFinish';
import { DEN_RETURN_SECONDS } from './denReturn';
import { LAIR_FINISH_SECONDS } from './lairFinish';
import { POPULATION_FINISH_SECONDS } from './populationFinish';

/** A finish belongs to the last physical fixture. Radius is the fixture's body size. */
export const FIELD_FINISH_SECONDS = {
  ...POPULATION_FINISH_SECONDS,
  ...LAIR_FINISH_SECONDS,
  ...DEN_RETURN_SECONDS,
  ...KEEPER_FINISH_SECONDS,
  ...ASSAULT_FINISH_SECONDS,
  ...ESCAPE_WAKE_SECONDS,
  ...RIFT_WAKE_SECONDS,
  ...FALLEN_SIGNS,
  spire: 1.65, circuit: 1.65, ley: 1.5, seam: 1.7, pyre: 1.6, cache: 1.7,
  wrath: 1.55, haste: 1.45, bulwark: 1.65, blood: 1.7, storm: 1.5, gilded: 1.6,
  mending: 1.75, still: 1.85,
} as const;
export type FieldFinish = keyof typeof FIELD_FINISH_SECONDS;
export const fieldFinishSeconds = (form?: FieldFinish): number | undefined => form && FIELD_FINISH_SECONDS[form];
export const fieldFinishKey = (form: FieldFinish) => `fieldFinish_${form}` as const;
export type FieldFinishArt = {kind:'fieldFinish'; form: FieldFinish};
export const FIELD_FINISH_MOMENTS = Object.fromEntries(
  (Object.keys(FIELD_FINISH_SECONDS) as FieldFinish[]).map(form => [fieldFinishKey(form), {kind:'fieldFinish', form}])
) as Record<ReturnType<typeof fieldFinishKey>, FieldFinishArt>;
