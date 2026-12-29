// Ways to get around. The bar in template.html shows exactly these, in this
// order, and check.mjs keeps the two in step. No DOM or Three.js here.
const ride={keys:[['W A S D','Ride'],['Space','Brake'],['X','Faster'],['G','Get off'],['','Drag to look']],touch:'Left thumb drives · Right thumb looks'};
export const modes=[
  {id:'walk',label:'Walk',key:'KeyG',
    keys:[['W A S D','Walk'],['','Drag to look'],['X','2× speed'],['V','Change view']],touch:'Left thumb walks · Right thumb looks'},
  {id:'scooter',label:'Scooter',key:'KeyR',ride:true,...ride},
  {id:'cart',label:'Golf cart',key:'KeyC',ride:true,...ride},
  {id:'aerial',label:'Aerial',key:'KeyF',
    keys:[['W A S D','Fly'],['E','Up'],['Q','Down'],['','Drag to look']],touch:'Left thumb flies · Arrows change height'}
];
export const modeFor=code=>modes.find(m=>m.key===code)??null;
export const modeOf=p=>p.flying?'aerial':p.ride||'walk';
// On foot the visitor sees their own character unless they chose first person.
// Right at the carving it would stand in the way, so that view is always theirs.
export const seesSelf=({flying,ride,eyes,close})=>!flying&&!ride&&!eyes&&!close;
// What to remember for the next visit. Anything unreadable means the default.
export const viewKey='view',readEyes=get=>{try{return get(viewKey)==='first'}catch{return false}};
// Pressing a mode's own key again gets off, or comes back down.
export const pick=(id,now)=>id===now&&id!=='walk'?'walk':id;
// Keys and the stick, as a driver's hands and feet.
// A thumb never goes perfectly straight: ignore a slight lean, then turn gently at first.
const eased=x=>Math.sign(x)*Math.max(0,(Math.abs(x)-.1)/.9)**1.5;
export function driving({forward=0,side=0,thumb=0,turn=0,brake=0,fast=false,pace=1}){
  const c=v=>Math.min(1,Math.max(-1,v));
  // A thumb pushed up and across means full power and a turn, not half of each.
  return {throttle:c(forward*1.35),steer:c(side+eased(thumb)*1.15+turn),brake:brake?1:0,boost:fast||pace===2?1:0};
}
export const mph=v=>Math.round(Math.abs(v)*2.23694);
