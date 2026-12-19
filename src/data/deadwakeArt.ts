/** Shared by the field, the kill registry and the native renderer. */
export const TIDE_FORMS = ['file','surge','pikes'] as const;
export const COMMAND_FORMS = ['crook','jaw','choir','standard'] as const;
export type TideForm = typeof TIDE_FORMS[number];
export type CommandForm = typeof COMMAND_FORMS[number];
export const WAKE_TIMING = {
  entry:2.45, track:.82, bearing:2.35, muster:2.25, rout:2.35, fallen:1.7,
  ebb:2.4, gateOpen:1.8, gateClose:2.15, throne:2.45, purge:2.45, crown:1.8, escape:2.6, crumble:2.55,
} as const;
type ColumnBeat='entry'|'track'|'bearing';
type CommandBeat='muster'|'rout'|'fallen';
type HallBeat=Exclude<keyof typeof WAKE_TIMING,ColumnBeat|CommandBeat>;
export type WakeArt={kind:'wakeColumn';beat:ColumnBeat;form:TideForm}|
  {kind:'wakeCommand';beat:CommandBeat;form:CommandForm}|{kind:'wakeHall';beat:HallBeat};
export const columnKey=(beat:ColumnBeat,form:TideForm)=>`wake_${beat}_${form}` as const;
export const commandKey=(beat:CommandBeat,form:CommandForm)=>`wake_${beat}_${form}` as const;
export const hallKey=(beat:HallBeat)=>`wake_${beat}` as const;
type Key=ReturnType<typeof columnKey|typeof commandKey|typeof hallKey>;
const columnBeats:ColumnBeat[]=['entry','track','bearing'];
const commandBeats:CommandBeat[]=['muster','rout','fallen'];
const hallBeats:HallBeat[]=['ebb','gateOpen','gateClose','throne','purge','crown','escape','crumble'];
export const WAKE_MOMENTS=Object.fromEntries([
  ...TIDE_FORMS.flatMap(form=>columnBeats.map(beat=>[columnKey(beat,form),{kind:'wakeColumn',beat,form}])),
  ...COMMAND_FORMS.flatMap(form=>commandBeats.map(beat=>[commandKey(beat,form),{kind:'wakeCommand',beat,form}])),
  ...hallBeats.map(beat=>[hallKey(beat),{kind:'wakeHall',beat}]),
]) as Record<Key,WakeArt>;
