/** Only world-wide arrivals also receive a bearing outside the viewport. */
export const ARRIVAL_STYLES = {
  banshee:{seconds:2.35,bearing:true}, pitLord:{seconds:2.4,bearing:true},
  hoarder:{seconds:2.5,bearing:true}, reedChorus:{seconds:2.35,bearing:true}, tableScamp:{seconds:2.45,bearing:true,acrossFloors:true},
  listeningGround:{seconds:2.4,bearing:false}, abyssMouth:{seconds:2.25,bearing:false},
  calderaSigh:{seconds:2.65,bearing:false}, kilnDraw:{seconds:2.55,bearing:false}, wakingCoils:{seconds:2.5,bearing:false},
  challenge:{seconds:2.1,bearing:true},
} as const;
export type ArrivalForm=keyof typeof ARRIVAL_STYLES;
export type ArrivalArt={kind:'fieldArrival';form:ArrivalForm;distant:boolean;worn:boolean;upright:boolean;raised:boolean};
export const arrivalKey=(form:ArrivalForm,distant=false)=>`fieldArrival_${form}${distant?'_bearing':''}` as const;
const forms=Object.keys(ARRIVAL_STYLES) as ArrivalForm[];
export const ARRIVAL_MOMENTS=Object.fromEntries(forms.flatMap(form=>
  (ARRIVAL_STYLES[form].bearing?[false,true]:[false]).map(distant=>[
    arrivalKey(form,distant),{kind:'fieldArrival',form,distant,worn:!distant,upright:form!=='wakingCoils',raised:distant} satisfies ArrivalArt,
  ]))) as Record<ReturnType<typeof arrivalKey>,ArrivalArt>;
export const ARRIVAL_ACROSS_FLOORS=new Set<string>(forms.filter(form=>'acrossFloors' in ARRIVAL_STYLES[form] && ARRIVAL_STYLES[form].acrossFloors)
  .map(form=>'world:'+arrivalKey(form)));
export const ARRIVAL_BEARINGS=new Map<string,string>(forms.filter(form=>ARRIVAL_STYLES[form].bearing)
  .map(form=>['world:'+arrivalKey(form),'world:'+arrivalKey(form,true)]));
