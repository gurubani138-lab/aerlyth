// In-process H5 integration. No network requests or external analytics by default.
export function report(name,fields={}){
 const detail=Object.freeze({event:name,version:'1.0.0',...fields})
 window.dispatchEvent(new CustomEvent('aerlyth:event',{detail}))
}
export function checkpoints(save){
 return {wallet:save.money,stage:save.here,bells:save.bells.filter(Boolean).length,
  crystals:save.picked.length,boss:save.defeated[3],cleared:save.cleared}
}
