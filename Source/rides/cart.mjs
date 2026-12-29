import {workshop,tyre,rounded,ring,frame,add,unit,X,Y,Z,tau} from './shapes.mjs'

const blue=0x143154, rubber=0x242629, trim=0x363a3f, black=0x17191b
const gold=0xdba951, cream=0xeadcc0, seam=0xc4ac85, silver=0xb8b9b7
const axle=.835, radius=.228

function wheelsAndHubs({root,wheels,group,batch}) {
  for(const end of [-1,1]) for(const s of [-1,1]) {
    const node=group(root,[s*.5,radius,end*axle],Y,end<0?'front':'rear')
    wheels.push({node,radius,steers:end<0})
    const m=batch(node,'wheel',.53,.16), axis=[s,0,0]
    const center=[0,0,0]
    tyre(m,radius,.2,.1016,36,26)
    m.turn(black,center,axis,[[-.092,.105],[.081,.105]],24)
    m.turn(silver,center,axis,[[.078,.106],[.093,.111],[.101,.109],[.102,.099,1],[.085,.085]],32,false)
    m.turn(0x25282b,center,axis,[[.081,.093],[.088,.088],[.093,.05]],20)
    for(const [y,z] of ring(8,t=>[Math.cos(t),Math.sin(t)])) {
      const section=(h,w,x)=>[[.085,-w],[x,-w],[x,w],[.085,w]].map(([a,b])=>[s*a,h*y-b*z,h*z+b*y])
      const rows=[section(.036,.013,.106),section(.065,.011,.104),section(.098,.016,.098)]
      m.skin(silver,s>0?rows.reverse():rows,true)
    }
    m.turn(silver,center,axis,[[.089,.049],[.106,.046],[.109,.036]],16)
    m.turn(0x333438,center,axis,[[.1,.16],[.101,.155],[.099,.151]],32,false)
    m.turn(trim,center,axis,[[.109,.024],[.11,.021]],16)
    for(const [y,z] of ring(4,t=>[.034*Math.cos(t),.034*Math.sin(t)]))
      m.rod(black,[s*.108,y,z],[s*.11,y,z],.006,6)
  }
}

// Each row is a cross section through a horizontal shell, from bottom to top.
function shell(m,color,sections,n=5) {
  m.skin(color,sections.map(([y,w,d,z,r])=>rounded(w,d,r,n).map(([x,v])=>[x,y,z-v])),true)
}

function lowerBody(paint,mat,detail) {
  mat.pad(black,[0,.208,0],[.557,1.98,.084],.11,.012,Y,2)
  mat.pad(trim,[0,.256,0],[1.144,1.153,.064],.062,.009,Y,2)
  for(const s of [-1,1]) {
    mat.pad(rubber,[s*.572,.235,0],[1.16,.083,.076],.037,.012,[s,0,0],3,[0,0,-s])
    detail.pad(0x747679,[s*.576,.278,-.136],[.05,.6,.008],.016,0,Y)
    for(let i=0;i<8;i++) mat.rod(black,[s*(.08+i*.059),.287,-.44],[s*(.08+i*.059),.287,.08],.006,8)
  }
  for(const e of [-1,1]) {
    const z=e*axle
    mat.rod(black,[-.5,.227,z],[.5,.227,z],.046)
    mat.pad(black,[0,.262,e*.8],[.567,.146,.637],.064,.017,Z,2)
    shell(paint,blue,[[.299,.561,.712,e*.81,.06],[.355,.614,.749,e*.808,.072],
      [.473,.702,.748,e*.807,.098],[.52,.79,.748,e*.807,.1],[.582,.83,.735,e*.806,.094]],3)
    // Swept wheel openings, rolled edge, return into the wheel well.
    for(const s of [-1,1]) {
      const rows=[],lip=[]
      for(let i=0;i<=20;i++) {
        const t=-1.39+i*2.78/20, c=Math.cos(t), d=Math.sin(t)
        const f=(x,y,h)=>[s*x,y,z+d*h]
        const bottom=.213+c*.284
        const span=.575-.053*d*d-.044*d**8
        rows.push([f(.27,bottom,.303),f(span-.025,bottom,.303),f(span,bottom+.017,.303),
          f(span,.529,.304),f(span-.013,.548,.304),f(.27,.547,.304)])
        const edge=(x,h)=>f(span+x,.213+c*h,h)
        lip.push([edge(-.052,.279),edge(.004,.279),edge(.021,.287),edge(.022,.303),edge(.017,.313),edge(-.033,.321)])
      }
      paint.skin(blue,s>0?rows:rows.reverse(),true)
      mat.skin(trim,s>0?lip:lip.reverse(),true)
    }
    shell(mat,rubber,[[.26,.926,.114,e*1.12,.052],[.277,1.045,.147,e*1.127,.069],
      [.307,1.084,.17,e*1.132,.081],[.37,1.085,.173,e*1.132,.082],[.396,1.049,.148,e*1.127,.069],
      [.404,.996,.122,e*1.119,.06]],3)
    mat.pad(trim,[0,.347,e*1.215],[.69,.102,.015],.045,.005,Z,2)
    for(const s of [-1,1]) detail.rod(black,[s*.3,.349,e*1.211],[s*.3,.349,e*1.225],.014)
  }
  // Seat pedestal and footwell bulkhead.
  shell(paint,blue,[[.28,1.03,.443,.281,.06],[.32,1.08,.467,.274,.08],
    [.588,1.122,.492,.28,.092],[.637,1.1,.487,.28,.08]])
  shell(mat,trim,[[.28,.99,.166,-.527,.05],[.363,1.035,.168,-.535,.055],
    [.654,1.074,.21,-.581,.072]])
}

// Each optics layer follows the cowl radius. Sweep across the face so the
// lens rolls around the corner, with a slight rise towards the indicator.
function optics(s,mat,detail,head) {
  function lens(m,color,x0,x1,height,depth,thickness,count) {
    const rows=[]
    for(let i=0;i<=count;i++) {
      const angle=(i/count-.5)*Math.PI
      const u=Math.sin(angle)
      const x=x0+(x1-x0)*(.5+.5*u)
      const y=.607+.133*(x-.383)
      const z=-1.026-Math.sqrt(.148**2-Math.max(0,x-.432)**2)
      const h=height*(1-.1*u)*(.32+.68*Math.sqrt(1-u**6))
      rows.push(rounded(h,thickness,Math.min(thickness*.38,h*.35),1).map(([v,w])=>
        [s*x,y+v,z-depth+w+Math.max(0,y+v-.619)*.185]))
    }
    m.skin(color,s>0?rows:rows.reverse(),true)
  }
  lens(mat,black,.211,.555,.13,-.003,.034,12)
  lens(detail,silver,.226,.54,.108,.012,.014,12)
  lens(head,0xe5e8e5,.237,.487,.086,.019,.015,10)
  lens(detail,0xe49a37,.49,.53,.072,.019,.014,5)
}

function cowls(paint,mat,detail,head,tail) {
  shell(paint,blue,[[.51,1.066,.72,-.813,.124],[.538,1.139,.76,-.797,.141],
    [.619,1.16,.761,-.794,.147],[.671,1.157,.746,-.79,.15],[.721,1.13,.689,-.78,.16],
    [.815,1.083,.494,-.708,.17],[.837,1.048,.425,-.695,.151],[.846,.95,.358,-.688,.13]],7)
  shell(detail,gold,[[.683,1.157,.739,-.788,.154],[.693,1.151,.728,-.786,.156]],7)
  shell(paint,blue,[[.515,1.069,.747,.804,.102],[.545,1.137,.754,.803,.112],
    [.673,1.147,.743,.811,.118],[.698,1.134,.716,.814,.125],[.712,1.089,.663,.809,.107]])
  shell(detail,gold,[[.657,1.15,.75,.811,.119],[.666,1.15,.75,.811,.119]])
  for(const s of [-1,1]) {
    optics(s,mat,detail,head)
    const q=[s*.409,.588,1.168]
    mat.pad(black,q,[.24,.111,.048],.047,.009,Z,3)
    tail.pad(0xbe1b13,add(q,Z,.023),[.212,.086,.023],.038,.009)
    detail.pad(0xe4ddca,add(add(q,Z,.036),X,-s*.065),[.05,.057,.005],.022)
  }
  mat.pad(black,[0,.532,-1.173],[.366,.106,.043],.05,.012)
  // Rolled hood joint follows the shoulder behind the headlamps.
  for(const s of [-1,1]) {
    const joint=[[.693,.398,-1.146],[.721,.389,-1.1245],[.815,.36,-.955],
      [.837,.351,-.9075],[.843,.342,-.868],[.844,.339,-.822]]
    const rows=joint.map(([y,x,z])=>ring(6,t=>[s*x+.003*Math.cos(t),y-.002*Math.sin(t),z+.002*Math.sin(t)]))
    paint.skin(0x0d1e34,rows.map(row=>row.reverse()),true)
  }
  for(let i=-1;i<=1;i++) mat.rod(trim,[-.157,.532+i*.023,-1.194],[.157,.532+i*.023,-1.194],.005,6)

  // Open load tray with raised perimeter rail and drainage channels.
  mat.pad(trim,[0,.735,.837],[1.185,.69,.079],.088,.016,Y,2)
  mat.pad(black,[0,.77,.836],[1.113,.613,.024],.061,0,Y)
  for(let i=-6;i<=6;i++) mat.rod(trim,[i*.079,.78,.6],[i*.079,.78,1.1],.011,6)
  const rail=[[.734,1.167,.67],[.875,1.19,.698],[.892,1.19,.698],[.898,1.175,.681],
    [.898,1.125,.631],[.887,1.102,.613],[.768,1.073,.572]]
  mat.pad(black,[0,.83,1.187],[.253,.072,.021],.028,.006,Z,2)
  detail.rod(0x878c8e,[-.095,.84,1.199],[.095,.84,1.199],.009,8)
  for(const s of [-1,1]) {
    mat.rod(black,[s*.478,.755,1.178],[s*.478,.89,1.185],.004,5)
    mat.pad(black,[s*.343,.741,1.18],[.117,.042,.02],.015,0,Z,2)
    detail.rod(0x75797d,[s*.287,.745,1.19],[s*.399,.745,1.19],.009,6)
  }
  mat.skin(trim,rail.map(([y,w,d])=>rounded(w,d,.072,4).map(([x,v])=>[x,y,.836-v])),false,[3,4])
}

function cockpit(body,anchor,mat,detail,seat) {
  const rear=unit([0,-.15,1])
  mat.pad(rubber,[0,.626,.256],[1.128,.542,.069],.092,.024,Y)
  seat.pad(cream,[0,.693,.238],[1.147,.522,.121],.096,.052,Y,6)
  seat.pad(seam,[0,.716,.238],[1.149,.524,.007],.097,0,Y,6)
  // Twin raised seams divide the two seating positions.
  for(const s of [-1,1]) {
    seat.rod(seam,[s*.036,.752,.042],[s*.036,.752,.431],.0026,6)
    seat.rod(seam,[s*.036,.894,.382],[s*.036,1.111,.4145],.0026,6)
  }
  mat.pad(trim,[0,1.012,.537],[1.125,.337,.063],.092,.025,rear,5)
  seat.pad(cream,[0,1.005,.46],[1.129,.343,.125],.099,.054,rear,6)
  seat.pad(seam,[0,1.003,.442],[1.131,.345,.007],.1,0,rear,6)
  for(const s of [-1,1]) {
    mat.tube(rubber,[[s*.532,.593,.249],[s*.586,.695,.264],[s*.589,.843,.263],
      [s*.584,.907,.324],[s*.56,.911,.472],[s*.484,.865,.539],[s*.468,.679,.53]],.02,20,8)
    mat.rod(black,[s*.368,.623,.491],[s*.368,1.095,.561],.023)
    mat.pad(trim,[s*.371,.993,.571],[.064,.245,.042],.029,.009,rear,2)
    for(const h of [.931,1.072]) detail.rod(0x969797,[s*.371,h,.57],[s*.371,h,.595+.15*(h-.99)],.009,6)
  }
  anchor('seat',body,[-.276,.835,.268])
  anchor('back',body,[-.276,.994,.46-.011*.15-.0625/rear[2]],[0,1,.15])
  anchor('floor',body,[-.375,.293,-.255])
  anchor('exit',body,[-.989,0,-.085])
  const normal=unit([0,1,.7])
  for(const x of [-.31,-.192]) {
    mat.rod(black,[x,.278,-.316],[x,.348,-.379],.017)
    mat.pad(rubber,[x,.352,-.38],[.091,.123,.023],.017,.005,normal)
    for(let i=-2;i<=2;i++) {
      const p=add([x,.363,-.373],unit([0,.7,-1]),.021*i)
      detail.rod(0x62656a,add(p,X,-.032),add(p,X,.032),.003,6)
    }
  }
  anchor('pedal',body,[-.192,.3645,-.3704],normal)
  mat.pad(trim,[0,.842,-.55],[1.085,.144,.213],.069,.022,Z,4)
  for(const s of [-1,1]) {
    mat.pad(black,[s*.282,.84,-.447],[.412,.106,.021],.049,.007,Z,2)
    mat.rod(trim,[s*.407,.798,-.422],[s*.407,.853,-.422],.008,6)
    mat.rod(trim,[s*.113,.798,-.422],[s*.113,.853,-.422],.008,6)
    mat.rod(trim,[s*.407,.853,-.422],[s*.113,.853,-.422],.008,6)
    mat.pad(0x525659,[s*.282,.795,-.418],[.388,.023,.069],.01)
  }
  detail.pad(0x747678,[0,.839,-.425],[.082,.074,.017],.024,.006)
  detail.rod(black,[0,.839,-.419],[0,.839,-.409],.026,16)
  detail.rod(silver,[-.012,.839,-.409],[.012,.839,-.409],.003,6)
}

function roof(mat,seat,glass) {
  // Seat and roof share the same warm, matte finish.
  shell(seat,cream,[[1.732,1.137,2.054,.043,.157],[1.737,1.204,2.12,.043,.184],
    [1.75,1.22,2.135,.043,.189],[1.779,1.217,2.128,.043,.19],
    [1.796,1.186,2.087,.043,.19],[1.81,.971,1.85,.043,.176],[1.82,.544,1.2,.043,.161]],7)
  seat.pad(seam,[0,1.733,.044],[1.092,1.994,.014],.135,.005,Y)
  for(const s of [-1,1]) {
    const x=.519*s
    mat.tube(trim,[[x,.637,.483],[x,1.048,.58],[x,1.646,.715],[x,1.701,.728],[x,1.739,.757]],.024,10,8)
    mat.rod(trim,[x,.699,-.828],[x,1.737,-.594],.021,10)
    mat.rod(black,[x,.88,-.787],[x,.914,-.779],.024,10)
    mat.rod(black,[x,1.631,-.618],[x,1.665,-.61],.024,10)
    mat.pad(black,[x,.79,-.807],[.066,.076,.124],.027,.011,[0,.975,.22],2)
    for(const z of [-.6,.751]) mat.pad(trim,[x,1.728,z],[.078,.128,.043],.037,0,Y,2)
  }
  for(const h of [.854,1.695])
    mat.rod(trim,[-.52,h,-.793+(h-.854)*.225],[.52,h,-.793+(h-.854)*.225],.014,8)
  // Single double-sided pane, one transparent pass.
  const points=[[-.512,.846,-.795],[.512,.846,-.795],[.512,1.7,-.602],[-.512,1.7,-.602]]
  glass.pane(0xb1d6de,points)
}

function steering({body,group,anchor,batch},mat) {
  const center=[-.276,1.041,-.261], axis=unit([0,.68,.733])
  mat.turn(trim,center,axis,[[-.376,.054],[-.282,.046],[-.242,.035],[-.091,.024],[-.066,.043]],16)
  const node=group(body,center,Y,'steering wheel'), m=batch(node,'steering',.51,.12)
  const place=frame([0,0,0],axis)
  m.skin(rubber,ring(36,t=>ring(8,u=>place((.17+.016*Math.cos(u))*Math.cos(t),
    (.17+.016*Math.cos(u))*Math.sin(t),-.016*Math.sin(u)))),false,[],true)
  m.turn(trim,[0,0,0],axis,[[-.078,.042],[-.035,.059],[-.009,.054],[0,.045]],18)
  m.turn(black,[0,0,0],axis,[[0,.039],[.004,.033]],16)
  for(const angle of [-.165,Math.PI+.165,-Math.PI/2]) {
    const rows=[ [.038,.031,-.035],[.093,.017,-.019],[.164,.021,0] ].map(([r,w,d])=>
      rounded(w*2,.018,.007,2).map(([v,h])=>place(r*Math.cos(angle)-v*Math.sin(angle),r*Math.sin(angle)+v*Math.cos(angle),d+h)))
    m.skin(0x676b6f,rows,true)
  }
  for(const s of [-1,1]) anchor(s<0?'wheelL':'wheelR',node,place(s*.147224,.085,0),
    unit(place(.5,-s*.866,0)))
  return {node,axis}
}

export function cart(T) {
  const kit=workshop(T), {body,batch,anchor}=kit
  const paint=batch(body,'paint',.29,.31), mat=batch(body,'trim',.68)
  const detail=batch(body,'fittings',.37,.43), seat=batch(body,'upholstery',.71)
  const head=batch(body,'head',.24,.12,{emissive:0xffedc8})
  const tail=batch(body,'tail',.27,.12,{emissive:0xff1405})
  const glass=batch(body,'glass',.22,.02,{transparent:true,opacity:.16,side:T.DoubleSide,depthWrite:false})
  glass.mesh.material.forceSinglePass=true
  wheelsAndHubs(kit)
  lowerBody(paint,mat,detail)
  cowls(paint,mat,detail,head,tail)
  cockpit(body,anchor,mat,detail,seat)
  roof(mat,seat,glass)
  const {node,axis}=steering(kit,mat)
  return kit.finish(node,axis,3)
}
