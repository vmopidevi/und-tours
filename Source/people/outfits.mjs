// Paints cloth. Every outfit is colour, stripes and numbers of our own: no
// school marks, no lettering. Add one here and list it in looks.mjs.
import {numerals} from './numerals.mjs';
const navy='#142842',gold='#c9ad68',green='#167342',yellow='#f4c528',white='#f3f1e8';
// top: part to show. shirt: base colour. number: chest and back numerals.
export const wear={
  walkon:{top:'jersey',shirt:navy,number:()=>'45',ink:{fill:white},pants:gold,socks:[white,[navy,.40,.425],[gold,.375,.40],[navy,.35,.375]],shoes:{upper:'#26262a',sole:'#1b1b1d',line:'#4a4a50'}},
  green:{top:'jersey',shirt:green,number:l=>l.number,ink:{fill:yellow,trim:white,trimWidth:.42},cuff:[yellow,white],pants:gold,socks:[green],shoes:{}},
  tee:{top:'top',shirt:l=>l.tee==='navy'?navy:'#17643d',chest:l=>l.tee==='navy'?[gold,white,gold]:[white,gold,white],jeans:true,shoes:{}}
};
// Rows of the garment canvas run in metres: see the islands in build-people.
export function shirt(canvas,data,look){
  const o=wear[look.outfit],size=1024,c=canvas(size,size),g=c.getContext('2d'),{metresPerUnit:unit,hemY,sleeveV}=data.print,m=size/unit;
  const y=h=>size-(h-hemY)*m;
  g.fillStyle=typeof o.shirt==='function'?o.shirt(look):o.shirt;g.fillRect(0,0,size,size);
  // Shoulder height sets where a number sits, whatever the body.
  const top=data.bones.reduce((a,b)=>({...a,[b.name]:(b.parent?a[b.parent]:0)+b.position[1]}),{})['upperarm.r'];
  if(o.number){
    const text=o.number(look),squeeze=text.length>1?.96:1;
    // The chest wraps wide, which stretches a number: draw it narrower and taller.
    numerals(g,text,size*.25,y(top-.07),.2*m,{...o.ink,squeeze:squeeze*.76});
    numerals(g,text,size*.75,y(top-.05),.225*m,{...o.ink,squeeze});
    for(const u of [.25,.75])numerals(g,text,size*u,size*(1-sleeveV)+.075*m,.082*m,{...o.ink,squeeze});
  }
  if(o.chest)o.chest(look).forEach((color,i)=>{g.fillStyle=color;const h=[.012,.034,.012][i],at=top-.135-[0,.02,.062][i];g.fillRect(0,y(at),size,h*m)});
  // A little unevenness in the dye, so large areas are not perfectly flat.
  let n=7;const rnd=()=>(n=(n*16807)%2147483647)/2147483647;
  for(let i=0;i<5200;i++){g.fillStyle=rnd()>.5?'#ffffff':'#000000';g.globalAlpha=.018;g.fillRect(rnd()*size,rnd()*size,1+rnd()*2,3+rnd()*9)}
  g.globalAlpha=1;return c;
}
// Socks are painted by height above the ground, 0 to 60 cm.
export function socks(canvas,look,knee=.538){
  const o=wear[look.outfit],c=canvas(4,512),g=c.getContext('2d'),[base,...bands]=o.socks??[white];
  g.fillStyle=base;g.fillRect(0,0,4,512);
  // Stripes keep their distance below the knee on any build.
  const drop=.538-knee;
  for(let [color,a,b] of bands){a-=drop;b-=drop;g.fillStyle=color;g.fillRect(0,512-b/.6*512,4,(b-a)/.6*512)}
  return c;
}
// A plain leather trainer, painted on the shoe's own layout. The free texture
// that comes with the mesh shows a real maker's shoe, so it is not used.
export function shoe(canvas,{upper='#ecebe4',sole='#d8d4c6',line='#b9b6aa'}){
  const c=canvas(512,512),g=c.getContext('2d'),P=pts=>pts.map(([x,y])=>[(x-270)/900*512,y/900*512]);
  const path=(pts,close)=>{g.beginPath();P(pts).forEach(([x,y],i)=>g[i?'lineTo':'moveTo'](x,y));if(close)g.closePath()};
  g.fillStyle='#1d1e20';g.fillRect(0,0,512,512);
  path([[288,300],[484,238],[560,425],[830,440],[955,215],[1155,272],[1040,530],[925,775],[860,850],[735,905],[585,855],[505,765],[388,560]],true);g.fillStyle=upper;g.fill();
  g.lineJoin=g.lineCap='round';
  const edge=[[300,298],[400,560],[515,765],[590,848],[735,895],[855,843],[917,765],[1032,522],[1142,272]];
  path(edge);g.strokeStyle=sole;g.lineWidth=44;g.stroke();g.strokeStyle=line;g.lineWidth=2;
  path([[338,290],[436,545],[545,745],[606,815],[735,850],[840,812],[888,745],[994,510],[1104,262]]);g.stroke();
  // Toe cap, quarter and eyestay seams.
  g.lineWidth=1.4;for(const s of [[[560,700],[650,745],[735,755],[820,745],[900,690]],[[600,455],[628,620],[660,690],[735,705],[805,690],[812,620],[828,455]],[[470,440],[520,560],[625,620]],[[985,430],[930,560],[812,620]]]){path(s);g.stroke()}
  g.fillStyle='#00000012';path([[630,455],[640,640],[675,685],[790,685],[790,640],[800,455]],true);g.fill();
  for(let i=0;i<6;i++){const y=490+i*33;g.strokeStyle='#00000040';g.lineWidth=9;path([[632,y+3],[800,y+3]]);g.stroke();g.strokeStyle=upper;g.lineWidth=7;path([[632,y],[800,y]]);g.stroke()}
  g.fillStyle='#3b3834';path([[495,95],[740,12],[1130,50],[1155,130],[1120,195],[920,180],[660,255],[520,215]],true);g.fill();
  return c;
}
