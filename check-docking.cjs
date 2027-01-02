'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const context = vm.createContext({});
for (const file of ['flight.js', 'assets/fleet/catalog.js', 'traffic.js', 'assets/solids/ship-hulls.js', 'traffic-collision.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, file), 'utf8'), context, {filename: file});
}
const [world, traffic] = vm.runInContext('Math.random = () => 0.62; [Farline, FarlineTraffic]', context);

function approach(port, model) {
  const ship = world.ships.findIndex(s => s.model === model);
  const game = world.create({...world.create().s, port, ship, owned: [ship]});
  const gate = world.gates[port];
  const heading = Math.atan2(-gate.y, -gate.x);
  // Begin on the gate side of the port, on the route across the active traffic lanes.
  game.depart({x: gate.x - 40 * Math.cos(heading), z: gate.y - 40 * Math.sin(heading), heading});
  assert.ok(game.harborGuidance());
  let hit = false;
  for (let i = 0; i < 45 * 60 && game.flight.auto; i++) {
    game.tick(1 / 60);
    if (game.takeEvent()?.kind === 'contact') hit = true;
  }
  assert.ok(game.readiness() && !game.flight.auto, model + ' failed to settle at ' + world.ports[port].name);
  assert.equal(hit, false, 'Ship made contact on the gate-to-berth approach');
  game.action();
  if (traffic.playerBerth(port, game.ship).covered) {
    assert.equal(game.flight.dockPass, '入庫中');
    for (let i = 0; i < 7 * 60 && !game.flight.docked; i++) game.tick(1 / 60);
  }
  assert.ok(game.flight.docked);
  assert.equal(game.takeEvent()?.kind, 'dock');
}

approach(0, 'tsunagi');
approach(3, 'tsubame');
approach(3, 'beninagi');


// These two routes require cancelling sideways drift before lining up at the ring.
for(const [port,index] of [[3,6],[6,9]]){
  const g=world.create({...world.create().s,port,ship:index,owned:[index]});
  g.route(world.ports[port].links[0]);const next=g.flight.gateTo;
  g.depart(traffic.playerBerth(port,g.ship));
  for(let i=0;i<420&&g.flight.dockPass;i++)g.tick(1/60);
  g.toggleAuto();
  for(let i=0;i<3600&&g.flight.auto;i++)g.tick(1/60);
  assert.ok(!g.flight.auto&&g.readiness(),'Failed to align at a gate');
  g.action();for(let i=0;i<90&&g.flight.charge;i++)g.tick(1/60);
  assert.equal(g.flight.system,next);
}

// Fly square hulls through a reproducible head-on encounter, measuring their actual
// edge separation rather than relying on the contact notification.
function crossing(cx,cz,parked,protectedArea) {
  const unit=world.stationScale*world.hullScale,dt=1/60;
  const hull={bottom:-2,top:2,outline:[[-6,-6],[6,-6],[6,6],[-6,6]]};
  const ship={geometry:'square',top:180,accel:110};
  const other={id:'other',ship,name:'試験船'};
  const nominal=t=>({x:cx+(parked?0:24-12*t),z:cz,height:14,heading:0,status:parked?'係留中':'航行中'});
  const sim=vm.runInContext('createShipTraffic',context)({contacts:()=>[other],nominalPose:(_,t)=>nominal(t)},{square:hull});
  const f={x:cx-115,y:cz,vx:80,vy:0,height:14,heading:0,system:0,docked:false};
  let hit=false,minGap=Infinity,early=false;
  for(let k=0;k<260;k++){
    f.x+=f.vx*dt;f.y+=f.vy*dt;
    const t=k*dt,result=sim.step(f,ship,t,dt),p=result.poses.get('other');
    const gap=Math.max(Math.abs(p.x-result.x),Math.abs(p.z-result.y))-12*unit;
    minGap=Math.min(minGap,gap);hit ||= !!result.contact;
    if(parked)assert.ok(Math.hypot(p.x-cx,p.z-cz)<.001,'A moored ship moved');
    if(result.avoiding&&gap>35)early ||= parked?result.vx<79.99||Math.abs(result.vz)>.01:Math.abs(p.z-cz)>.01;
    Object.assign(f,{x:result.x,y:result.y,vx:result.vx,vy:result.vz});
  }
  if(protectedArea){
    assert.ok(early,'No advance manoeuvre');assert.ok(minGap>8.9,'Clearance '+minGap);assert.equal(hit,false);
  }else assert.ok(hit,'Normal flight should retain physical contact');
}
crossing(0,0,true,true);
crossing(world.gates[0].x,world.gates[0].y,false,true);
crossing(920,780,false,false);

const isolated=vm.createContext({});
for(const f of ['flight.js','assets/fleet/catalog.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,f),'utf8'),isolated);
const physics=vm.runInContext('Farline',isolated);
function handlingTrial(index){
  const game=physics.create({...physics.create().s,ship:index});
  game.depart({x:680,z:330,heading:0});
  const dt=1/60,speed=()=>Math.hypot(game.flight.vx,game.flight.vy);
  for(let i=0;i<30;i++)game.tick(dt,{thrust:1});
  const pickup=speed();
  for(let i=0;i<1800&&speed()<100;i++)game.tick(dt,{thrust:1});
  assert.ok(speed()>=100);
  let distance=0;const startSpeed=speed();
  for(let i=0;i<600&&speed()>startSpeed/2;i++){
    const {x,y}=game.flight;game.tick(dt,{brake:true});
    distance+=Math.hypot(game.flight.x-x,game.flight.y-y);
  }
  assert.ok(speed()<=startSpeed/2);
  for(let i=0;i<30;i++)game.tick(dt,{turn:1});
  return {pickup,distance,turn:Math.abs(game.flight.heading)};
}
const small=handlingTrial(0),large=handlingTrial(11);
assert.ok(small.pickup>2*large.pickup && small.turn>2*large.turn && large.distance>1.6*small.distance);
console.log('Harbour and gate clearance, open-space contact, docking and size-dependent handling passed.',{small,large});
