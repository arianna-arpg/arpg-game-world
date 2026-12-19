/** The terrain tells which invasion arrived. The champion's entrance identifies its sender. */
export const RIFTWORK_FORMS = ['steppe','foundry','river','sanctum','scar'] as const;
export type RiftworkForm=typeof RIFTWORK_FORMS[number];
export const RIFTWORK_TIME={erupt:2.65,occupied:2.85,repel:2.65,threshold:1.85,bearing:2.12,cinders:.82} as const;
/** A fresh gate uncovers the same silhouette that folds shut when its owner falls.
 * A gate received from an older snapshot is already open. */
export function riftworkClosure(time: number, openedAt?: number): number {
  return openedAt === undefined ? 0 : Math.max(0, Math.min(1, 1 - (time - openedAt) / 0.9));
}
export type RiftworkBeat=keyof typeof RIFTWORK_TIME;
export interface RiftworkArt {kind:'riftwork';form:RiftworkForm;beat:RiftworkBeat}
export const riftworkKey=(form:RiftworkForm,beat:RiftworkBeat)=>`riftwork_${form}_${beat}` as const;
export const RIFTWORK_MOMENTS=Object.fromEntries(RIFTWORK_FORMS.flatMap(form=>
  (Object.keys(RIFTWORK_TIME) as RiftworkBeat[]).map(beat=>[riftworkKey(form,beat),{kind:'riftwork',form,beat}]))) as
  Record<ReturnType<typeof riftworkKey>,RiftworkArt>;
