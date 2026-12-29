// Every choice in the closet. Add an outfit here and paint it in outfits.mjs.
export const bodies=[{id:'man',label:'Man'},{id:'woman',label:'Woman'}];
// tone multiplies the skin picture; warm and dark pictures are both CC0.
export const skins=[
  {id:'s1',label:'Fair',color:'#f0cdb4',map:'light',tone:'#fff4ee'},
  {id:'s2',label:'Light',color:'#dfb08e',map:'light',tone:'#ecd3c0'},
  {id:'s3',label:'Tan',color:'#c58e66',map:'light',tone:'#cfa488'},
  {id:'s4',label:'Brown',color:'#9a6643',map:'dark',tone:[2.1,1.8,1.6]},
  {id:'s5',label:'Deep',color:'#6f462e',map:'dark',tone:[1.36,1.16,1.04]},
  {id:'s6',label:'Dark',color:'#46291b',map:'dark',tone:[.92,.8,.74]}
];
// Hair is not a choice: each body has one style, always brown.
export const hairs={man:'short',woman:'ponytail'};
export const hairColors=[{id:'brown',label:'Brown',color:'#4a3020'}];
export const outfits=[
  {id:'walkon',label:'The Walk-On, 1975',note:'Navy No. 45, gold pants',chip:['#142842','#f5f4ed'],mark:'45',top:'jersey',legs:'football'},
  {id:'green',label:'The Green Jersey, 1977',note:'The USC game. Pick your number',chip:['#167342','#f4c528'],mark:'3',top:'jersey',legs:'football'},
  {id:'tee',label:'Game day tee',note:'Green or navy, with jeans',chip:['#17643d','#f2d89d'],top:'top',legs:'jeans'}
];
export const starting={body:'man',skin:'s3',outfit:'walkon',number:'3',tee:'green'};
export function tidy(look){
  const v={...starting,...look},ok=(list,id)=>list.some(i=>i.id===id);
  if(!ok(bodies,v.body))v.body=starting.body;if(!ok(skins,v.skin))v.skin=starting.skin;if(!ok(outfits,v.outfit))v.outfit=starting.outfit;
  // Replaces any hair saved by an earlier version.
  v.hair=hairs[v.body];v.hairColor='brown';
  v.number=/^\d{1,2}$/.test(v.number)?String(v.number):starting.number;if(v.tee!=='navy')v.tee='green';
  return v;
}
