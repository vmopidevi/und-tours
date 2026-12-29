// Put a ride's parts where its state says. Shared by the walk and the tests.
export function setPose(T,m,r){
  m.root.position.set(r.x,r.y,r.z);m.root.rotation.set(0,-r.yaw,0,'YXZ');
  // The scooter tips as one piece. The cart's body moves on its springs.
  if(r.id==='scooter'){m.root.rotateZ(-r.lean);m.root.rotateX(r.pitch)}else m.body.rotation.set(r.pitch,0,-r.roll);
  for(const w of m.wheels)w.node.rotation.set(-r.spin*(m.wheels[0].radius/w.radius),w.steers&&r.id==='cart'?-r.steer:0,0,'YXZ');
  m.steer.node.quaternion.copy(m.by.setFromAxisAngle(m.steer.axis,-r.steer*m.turns)).multiply(m.rest);
  m.root.updateMatrixWorld(true);
}
// A real cart turns its wheel three times as far. Arms would have to cross.
setPose.prepare=(T,m)=>{m.rest=m.steer.node.quaternion.clone();m.by=new T.Quaternion();m.turns=Math.min(m.steer.ratio,1.3)};
