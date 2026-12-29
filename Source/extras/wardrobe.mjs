import {bodies,skins,outfits,tidy} from '../people/looks.mjs';
// The panel that dresses the visitor's own character. The character itself
// stands in the real scene beside it, so there is no separate preview.
export function wardrobe(panel,me,{changed,closed}){
  const page=globalThis.visualViewport;
  const node=(tag,props={},...kids)=>{const n=Object.assign(document.createElement(tag),props);n.append(...kids);return n};
  const rows=[];let look=me.look,busy=0;
  async function set(change){
    look=tidy({...look,...change});paintRows();save();
    const mine=++busy;panel.setAttribute('aria-busy','true');
    try{await me.dress(look)}catch(error){console.error(error)}
    if(mine===busy)panel.removeAttribute('aria-busy');changed();
  }
  const save=()=>{try{localStorage.setItem('visitor',JSON.stringify(look))}catch{/* Private viewers may refuse storage. */}};
  function group(title,kind,items,key,face){
    const list=node('div',{className:'pick '+kind});list.setAttribute('role','group');list.setAttribute('aria-label',title);
    for(const item of items){
      const b=node('button',{type:'button'});b.setAttribute('aria-label',item.label);if(kind==='swatch')b.title=item.label;face(b,item);
      b.onclick=()=>set({[key]:item.id});list.append(b);rows.push(()=>{b.setAttribute('aria-pressed',String(look[key]===item.id));b.hidden=!!item.for&&!item.for.includes(look.body)});
    }
    return node('section',{className:'for-'+key},node('h3',{textContent:title}),list);
  }
  const dot=(b,i)=>{b.style.setProperty('--c',i.color)},word=(b,i)=>{b.textContent=i.label};
  const outfit=group('Outfit','outfits',outfits,'outfit',(b,i)=>{
    const chip=node('i');chip.style.background=i.chip[0];chip.style.color=i.chip[1];chip.textContent=i.mark??'';
    b.append(chip,node('span',{},node('b',{textContent:i.label}),node('em',{textContent:i.note})));if(i.id==='green')rows.push(()=>{chip.textContent=look.number});
    if(i.id==='tee')rows.push(()=>{chip.style.background=look.tee==='navy'?'#142842':'#17643d'});
  });
  // Choose your own number on the green jersey.
  const number=node('input',{type:'text',inputMode:'numeric',maxLength:2,autocomplete:'off',id:'jerseyNumber',value:look.number});
  number.oninput=()=>{number.value=number.value.replace(/\D/g,'').slice(0,2);if(number.value)set({number:number.value})};
  // Typing replaces the old number. iOS ignores select() here and leaves the
  // caret in front, so a tap empties the field and shows the old number faintly.
  const empty=()=>{number.placeholder=look.number;number.value=''};
  number.onclick=empty;
  number.onfocus=()=>{
    empty();if(!matchMedia('(any-pointer:coarse) and (max-width:539px),(any-pointer:coarse) and (max-height:540px)').matches)return;
    // Only the number stays, just above the keyboard. Out of sight for one
    // frame, the field gives Safari no reason to scroll the visitor away.
    number.style.transform='translateY(-2000px)';requestAnimationFrame(()=>{number.style.transform='';above()});
    panel.classList.add('typing');above();
  };
  number.onblur=()=>{if(!number.value)number.value=look.number;panel.classList.remove('typing');cue()};
  // The keyboard lies over the page without resizing it. Until its height is
  // known, or with a keyboard of another kind, wait a little below the middle.
  function above(){
    if(!panel.classList.contains('typing'))return;
    const hidden=page?document.documentElement.clientHeight-page.height-page.offsetTop:0;
    panel.style.setProperty('--keys',hidden>90?hidden+'px':'46%');
  }
  page?.addEventListener('resize',above);page?.addEventListener('scroll',above);
  for(const type of ['keydown','keyup'])number.addEventListener(type,e=>{if(e.key==='Enter')number.blur();if(e.key!=='Escape')e.stopPropagation()});
  const digits=node('label',{className:'extra',htmlFor:'jerseyNumber'},node('span',{textContent:'Your number'}),number);
  const typed=node('button',{type:'button',className:'typed',textContent:'OK'});typed.onmousedown=e=>e.preventDefault();typed.onclick=()=>number.blur();
  const tee=group('Tee color','swatch',[{id:'green',label:'Green',color:'#17643d'},{id:'navy',label:'Navy',color:'#142842'}],'tee',dot);
  rows.push(()=>{digits.hidden=look.outfit!=='green';tee.hidden=look.outfit!=='tee'});
  const done=node('button',{type:'button',className:'done',textContent:'Done'});done.onclick=closed;
  const shut=node('button',{type:'button',className:'round',innerHTML:'<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>'});shut.setAttribute('aria-label','Close');shut.onclick=closed;
  const more=node('i',{className:'more',innerHTML:'More below<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>'});more.setAttribute('aria-hidden','true');
  const body=node('div',{className:'body'},outfit,digits,tee,group('Build','choices',bodies,'body',word),group('Skin','swatch',skins,'skin',dot));
  // Say so when there is more below the edge.
  const cue=()=>panel.classList.toggle('scrolls',body.scrollHeight-body.scrollTop-body.clientHeight>6);
  body.onscroll=cue;globalThis.addEventListener?.('resize',cue);
  panel.replaceChildren(node('div',{className:'head'},node('small',{textContent:'Your character'}),shut),
    body,typed,more,done);
  function paintRows(){for(const f of rows)f();if(!panel.hidden)cue()}
  paintRows();
  return {get isOpen(){return !panel.hidden},show(on){panel.hidden=!on;if(!on)number.blur();if(on){body.scrollTop=0;cue();shut.focus({preventScroll:true})}}};
}
