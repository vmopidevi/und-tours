// Phone layout, without a browser: the loading picture's crop, the jersey
// number field, and the rules the panel's fit depends on. What only a browser
// can measure (the panel's height, titles against buttons) is in
// ../tools/phone-webkit.mjs, run as `npm run check:phone`.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {wardrobe} from './extras/wardrobe.mjs';
import {starting} from './people/looks.mjs';
const page=fs.readFileSync(new URL('./template.html',import.meta.url),'utf8');

{ // The whole Dome and statue, on every upright phone from 320 x 460 up.
  const jpg=fs.readFileSync(new URL('./assets/cover.jpg',import.meta.url));let at=2;
  while(![0xc0,0xc1,0xc2].includes(jpg[at+1]))at+=2+jpg.readUInt16BE(at+2);
  const W=jpg.readUInt16BE(at+7),H=jpg.readUInt16BE(at+5),u=W/1200;
  const dome={left:566*u,right:654*u,top:92*u}; // Measured on the picture itself.
  const [,fx,fy]=page.match(/@media\(max-aspect-ratio:1\/1\)\{:root\{--focus:(\d+)% (\d+)%\}\}/).map(Number),zoom=+page.match(/@keyframes drift\{from\{transform:scale\(([\d.]+)\)/)[1];
  assert(/#poster\{[^}]*object-fit:cover;object-position:var\(--focus\)/.test(page));
  for(let w=320;w<=480;w+=5)for(let h=w*1.4;h<=w*2.3;h+=10)for(const z of [1,zoom]){
    const s=Math.max(w/W,h/H),x=v=>((w-W*s)*fx/100+v*s-w/2)*z+w/2,y=v=>((h-H*s)*fy/100+v*s-h/2)*z+h/2;
    assert(x(dome.left)>=8&&x(dome.right)<=w-8&&y(dome.top)>=8,`Dome cut off at ${w} x ${h.toFixed(0)}`);
  }
  // Sideways, with and without Safari's bars.
  const wide=+page.match(/@media\(max-height:540px\) and \(min-aspect-ratio:19\/10\)\{:root\{--focus:50% (\d+)%\}\}/)[1],usual=+page.match(/--focus:50% (\d+)%;/)[1];
  for(let w=568;w<=960;w+=4)for(let h=270;h<=440;h+=5)for(const z of [1,zoom]){
    const s=Math.max(w/W,h/H),y=((h-H*s)*(w/h>=1.9?wide:usual)/100+dome.top*s-h/2)*z+h/2;assert(y>=4,`Statue cut off sideways at ${w} x ${h}`);
  }
}

{ // The number field. Safari puts the caret where it likes and ignores
  // select(), so typing must give the new number from any old one and any caret.
  class Node{
    constructor(tag){Object.assign(this,{tag,kids:[],style:{setProperty(k,v){this[k]=v}},attrs:{},value:'',hidden:false,scrollHeight:0,scrollTop:0,clientHeight:0,on:{}});const set=new Set();
      this.classList={add:c=>set.add(c),remove:c=>set.delete(c),contains:c=>set.has(c),toggle:(c,on)=>on?set.add(c):set.delete(c)}}
    append(...k){this.kids.push(...k)} replaceChildren(...k){this.kids=k} setAttribute(k,v){this.attrs[k]=v} removeAttribute(k){delete this.attrs[k]}
    addEventListener(k,f){this.on[k]=f} focus(){this.onfocus?.()} blur(){this.onblur?.()}
    find(f){if(f(this))return this;for(const k of this.kids){const hit=k?.find?.(f);if(hit)return hit}}
  }
  const store={};
  Object.assign(globalThis,{document:{createElement:t=>new Node(t),documentElement:{clientHeight:695}},matchMedia:()=>({matches:true}),requestAnimationFrame:f=>f(),visualViewport:{height:695,offsetTop:0,addEventListener(k,f){this[k]=f}}});
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{setItem:(k,v)=>{store[k]=v}}});
  for(const old of ['1','12','45','99','07'])for(const caret of [0,1,2]){
    const panel=new Node('aside'),me={look:{...starting,outfit:'green',number:old},dress(){}};
    wardrobe(panel,me,{changed(){},closed(){}});
    const field=panel.find(n=>n.id==='jerseyNumber'),kept=()=>JSON.parse(store.visitor).number;
    const type=text=>{let c=Math.min(caret,field.value.length);for(const d of text){if(field.value.length>=2)continue;field.value=field.value.slice(0,c)+d+field.value.slice(c);c++;field.oninput()}};
    const tap=()=>{field.onfocus();field.onclick()};
    tap();assert.equal(field.placeholder,old);type('81');assert.equal(field.value,'81');assert.equal(kept(),'81');field.onblur();assert.equal(field.value,'81');
    // Again straight away, one digit, too many digits, and left empty.
    tap();type('77');field.onblur();assert.equal(kept(),'77');tap();type('5');field.onblur();assert.equal(kept(),'5');
    tap();type('817');field.onblur();assert.equal(kept(),'81');tap();field.onblur();assert.equal(field.value,'81');
    // With the keyboard up only the field stays, right above it.
    tap();assert(panel.classList.contains('typing'));visualViewport.height=360;visualViewport.resize();assert.equal(panel.style['--keys'],'335px');
    field.onblur();assert(!panel.classList.contains('typing'));visualViewport.height=695;
  }
}

// Done is outside the part that scrolls, and a panel that scrolls says so.
const source=fs.readFileSync(new URL('./extras/wardrobe.mjs',import.meta.url),'utf8');
assert(/body,typed,more,done\)/.test(source)&&page.includes('#closet .body{overflow:auto')&&page.includes('#closet.scrolls .more{display:flex')&&/#closet \.done\{[^}]*flex:none/.test(page));
assert(page.includes('#closet.typing{top:auto!important;bottom:var(--keys,46%)!important'));
console.log('Phone layout passed: loading picture, jersey number, panel rules.');
