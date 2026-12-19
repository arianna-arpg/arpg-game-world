/** A stock sign is chosen by the package row; the event mechanics never branch on species. */
export const STOCK_FORMS=['fleece','claw','web','hoof','plain'] as const;
export type StockForm=typeof STOCK_FORMS[number];
export const DROVE_BEATS={wreck:2.5,approach:2.1,scavenged:2.6,abandoned:2.5,press:.82,penned:1.65,setDown:1.65,counted:1.85,lost:1.85,purse:2.35,flawless:2.7,reeve:2.15,mended:2.45} as const;
export type DroveBeat=keyof typeof DROVE_BEATS;
export type DroveArt={kind:'stockyard';beat:DroveBeat;form:StockForm;worn?:boolean};
export const droveKey=(beat:DroveBeat,form:StockForm='plain')=>`stockyard_${beat}_${form}` as const;
export const DROVE_MOMENTS=Object.fromEntries((Object.keys(DROVE_BEATS) as DroveBeat[]).flatMap(beat=>
  (['press','penned','setDown','counted','lost'].includes(beat)?STOCK_FORMS:['plain'] as const).map(form=>[droveKey(beat,form),{kind:'stockyard',beat,form,worn:beat==='counted'}]))) as Record<ReturnType<typeof droveKey>,DroveArt>;
