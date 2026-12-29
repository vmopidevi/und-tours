import {workshop,tyre,ring,rounded,add,unit,X,Y,Z} from './shapes.mjs'

const navy=0x183458, dark=0x21262d, graphite=0x42474e, alloy=0x999fa2, gold=0xd5a253
const r=.127, axle=.433, rake=unit([0,1,.208])

export function scooter(T) {
  const {root,body,anchor,wheels,batch,group,finish}=workshop(T)
  const chassis=batch(body,'enamel',.32,.37)
  const trim=batch(body,'graphite',.66)
  const pivot=[0,r,-axle], steer=group(body,pivot,Y,'fork')
  const metal=batch(steer,'enamel',.32,.37), controls=batch(steer,'graphite',.66)
  const head=batch(steer,'head',.2,.1,{emissive:0xffefcf})
  const tail=batch(body,'tail',.24,.1,{emissive:0xff1905})
  for(const front of [true,false]) {
    const node=group(root,front?pivot:[0,r,axle],Y,front?'front':'rear')
    wheels.push({node,radius:r,steers:front})
    const m=batch(node,'wheels',.52,.17)
    tyre(m,r,.062,.071,32,18)
    m.turn(graphite,[0,0,0],X,[[-.033,.065],[-.03,.074],[.03,.074],[.033,.065]],24)
    for(const s of [-1,1]) {
      const axis=[s,0,0]
      m.turn(dark,[0,0,0],axis,[[.033,.062],[.035,.058],[.036,.039]],24,false)
      if(front) for(const p of ring(6,t=>[s*.034,.05*Math.cos(t),.05*Math.sin(t)]))
        m.rod(alloy,p,add(p,axis,.0024),.0028,6)
      m.turn(gold,[0,0,0],axis,[[.0332,.064],[.034,.061]],24,false)
      m.turn(graphite,[0,0,0],axis,[[.034,.04],[.038,.035],[.04,.019]],18)
    }
    if(!front) {
      m.turn(alloy,[0,0,0],X,[[-.044,.058,1],[-.041,.058,1],[-.041,.043,1],[-.044,.043,1]],32,false,true)
      for(const p of ring(18,t=>[-.0441,.051*Math.sin(t),.051*Math.cos(t)]))
        m.rod(dark,p,add(p,X,-.0006),.0028,6)
      for(const p of ring(6,t=>[-.042,.046*Math.sin(t),.046*Math.cos(t)]))
        m.rod(alloy,[-.042,0,0],p,.005,6)
    }
  }
  // Battery pan and rubber deck. The front sections rise into the head tube.
  const deck=[[-.381,.342,.045,.065],[-.356,.316,.06,.066],[-.324,.272,.074,.068],
    [-.292,.207,.072,.078],[-.264,.154,.061,.11],
    [-.23,.114,.056,.154],[-.19,.112,.056,.17],[.227,.112,.056,.17],[.256,.113,.05,.145],[.27,.118,.042,.112]]
  chassis.skin(navy,deck.map(([z,y,h,w])=>rounded(w,h,.015,3).map(([x,v])=>[x,y+v,z])),true)
  trim.pad(dark,[0,.142,.015],[.16,.467,.008],.034,.002,Y)
  for(let i=-5;i<=5;i++)
    trim.rod(graphite,[i*.012,.146,-.198],[i*.012,.146,.227],.0018,8)
  anchor('footFront',body,[-.024,.1478,-.105])
  anchor('footRear',body,[.024,.1478,.127])
  for(const s of [-1,1]) {
    chassis.rod(gold,[s*.085,.122,-.19],[s*.085,.122,.222],.002,7)
    chassis.rod(gold,[s*.077,.122,-.23],[s*.085,.122,-.19],.002,7)
    const x=s*.052
    chassis.pad(graphite,[x,.121,.336],[.036,.234,.019],.016,.004,X,3)
    chassis.rod(alloy,[x,r,axle],[s*.066,r,axle],.011,8)
    metal.pad(navy,[s*.05,.076,.016],[.19,.042,.017],.018,.004,X,3,[0,1,.208])
    metal.rod(alloy,[s*.054,0,0],[s*.062,0,0],.011,8)
  }
  trim.pad(dark,[-.046,.163,.389],[.05,.042,.024],.014,.005,X,3,[0,1,1])
  chassis.rod(alloy,[-.057,.164,.391],[-.061,.164,.391],.005,6)
  trim.rod(graphite,[-.071,.09,.153],[-.074,.075,.336],.007)
  chassis.turn(graphite,[-.072,.09,.159],X,[[-.012,.011],[-.009,.015],[.01,.015]],12)
  trim.pad(dark,[-.073,.076,.332],[.026,.042,.008],.008,0,Y)

  function mudguard(part,center,from,to,steps) {
    const section=[[-.038,.13],[-.038,.139],[-.031,.145],[0,.15],[.031,.145],[.038,.139],[.038,.13],
      [.027,.136],[0,.141],[-.027,.136]].reverse()
    part.skin(dark,Array.from({length:steps+1},(_,i)=>{
      const t=from+(to-from)*i/steps
      return section.map(([x,h])=>add(center,[x,h*Math.cos(t),h*Math.sin(t)]))
    }),true)
  }
  mudguard(trim,[0,r,axle],-1.6,.92,20)
  mudguard(controls,[0,0,0],-.55,1.22,13)
  controls.pad(graphite,[0,.144,.027],[.099,.037,.021],.014,.004,rake,2)
  for(const s of [-1,1])
    metal.rod(alloy,[s*.057,.142,.029],[s*.061,.142,.029],.005,8)
  for(const s of [-1,1]) {
    trim.tube(graphite,[[s*.047,.131,.431],[s*.048,.154,.463],[s*.034,.216,.536]],.004,6,5)
    trim.rod(dark,[s*.034,.126,.244],[s*.033,.145,.301],.012,8)
  }
  trim.pad(graphite,[0,.225,.541],[.066,.034,.022],.012,.004,[0,.55,.835])
  tail.pad(0xc5251b,[0,.232,.552],[.056,.022,.007],.008,.002,[0,.55,.835])
  metal.turn(navy,[0,0,0],rake,[[.151,.052],[.156,.059],[.173,.06],[.184,.055],[.201,.039],[.214,.034]],24)
  metal.turn(graphite,[0,0,0],rake,[[.258,.034],[.262,.034]],20)
  chassis.turn(graphite,pivot,rake,[[.207,.037],[.214,.04],[.249,.04],[.258,.036]],20)
  metal.turn(navy,[0,0,0],rake,[[.254,.03],[.35,.029],[.93,.0195],[.97,.023],[1.01,.021]],24)
  metal.turn(gold,[0,0,0],rake,[[.26,.032],[.272,.032]],24)
  metal.turn(graphite,[0,0,0],rake,[[.274,.033],[.28,.037],[.319,.037],[.33,.031]],24)
  metal.rod(alloy,[-.042,.286,.059],[.042,.286,.059],.015)
  controls.pad(dark,[0,.339,.099],[.032,.101,.019],.014,.004,[0,-.204,.979])
  // Swept bars, end caps, bell, brake lever and a flush display.
  const bar=[0,.979,.204]
  metal.tube(navy,[[-.243,.993,.235],[-.134,.993,.218],bar,[.134,.993,.218],[.243,.993,.235]],.013,16,12)
  for(const s of [-1,1]) {
    const dir=unit([s,0,.15]), origin=[s*.125,.993,.218]
    controls.turn(dark,origin,dir,[[0,.019],[.006,.021],[.012,.0165],[.113,.0175],[.118,.019],[.124,.016]],16)
    metal.turn(gold,origin,dir,[[.009,.020],[.013,.02]],16)
    metal.turn(graphite,origin,dir,[[.123,.015],[.126,.014],[.127,.011]],16)
    metal.turn(dark,origin,dir,[[.127,.007],[.128,.006]],12)
    for(let i=0;i<9;i++) controls.turn(graphite,origin,dir,[[.023+i*.01,.0176],[.025+i*.01,.0176]],10,false)
    anchor(s<0?'gripL':'gripR',steer,add(origin,dir,.067),dir)
  }
  controls.pad(dark,bar,[.061,.113,.054],.023,.01,Y)
  metal.pad(0x0d1924,add(bar,Y,.028),[.047,.088,.006],.016,.001,Y)
  metal.turn(graphite,[0,1.01,.232],Y,[[0,.009],[.001,.009],[.003,.007]],14)
  controls.rod(dark,[.108,.994,.216],[.108,.977,.245],.011)
  controls.pad(graphite,[.108,.975,.248],[.029,.023,.009],.009,.002,[0,.7,.7])
  controls.rod(graphite,[-.109,.992,.218],[-.11,.99,.172],.014)
  metal.rod(alloy,[-.109,.996,.175],[-.109,1.006,.175],.006,8)
  metal.tube(graphite,[[-.11,.99,.17],[-.14,.982,.16],[-.207,.976,.171],[-.219,.978,.168]],.005,10)
  metal.turn(graphite,[-.074,.99,.215],Y,[[0,.01],[.014,.011],[.016,.019],[.028,.018],[.033,.01]],14)
  const lamp=[0,.941,.176]
  controls.turn(graphite,lamp,Z,[[-.051,.026],[-.047,.029],[-.011,.029],[.015,.019]],24)
  metal.turn(gold,lamp,Z,[[-.053,.026],[-.048,.028]],24,false)
  controls.rod(dark,add(lamp,Z,.007),[0,.962,.199],.017,12)
  head.turn(0xe9e6d9,lamp,Z,[[-.057,.012],[-.055,.021],[-.052,.024]],24)
  controls.tube(dark,[[-.11,.99,.172],[-.094,.921,.122],[-.029,.837,.136],[-.028,.607,.141],
    [-.029,.451,.132],[-.038,.322,.082],[-.028,.226,.055]],.004,31)
  for(const h of [.457,.78]) controls.turn(dark,[0,0,0],rake,[[h,.031-(h-.457)*.015],[h+.011,.031-(h-.457)*.015]],16)
  trim.tube(dark,[[-.027,.35,-.383],[-.044,.24,-.31],[-.065,.13,-.215]],.004,10)
  trim.tube(dark,[[-.073,.116,.219],[-.064,.155,.31],[-.05,.174,.376]],.004,10)
  return finish(steer,rake,1)
}
