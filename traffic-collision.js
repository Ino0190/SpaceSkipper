'use strict';
// CAD metres become flight coordinates using the same transform as the 3D mesh.
function createShipTraffic(traffic,hulls){
  const unit=Farline.stationScale*Farline.hullScale,shapes=new Map();
  let previous=new Map(),lastSystem=-1,lastSelf=null;
  function shape(id){
    if(shapes.has(id))return shapes.get(id);
    const hull=hulls[id],points=hull.outline.map(([x,z])=>[x*unit,z*unit]);
    const radius=Math.max(...points.map(([x,z])=>Math.hypot(x,z)));
    const result={points,radius,response:Farline.handling(id),bottom:hull.bottom*unit,top:hull.top*unit};
    shapes.set(id,result);return result;
  }
  function body(id,geometry,p,weight,state=null){
    const hull=shape(geometry),c=Math.cos(p.heading),s=Math.sin(p.heading);
    const points=hull.points.map(([x,z])=>[x*c-z*s,x*s+z*c]);
    return {id,geometry,p,hull,points,weight,state,bottom:p.height+hull.bottom,top:p.height+hull.top};
  }
  // Minimum separating translation between the two oriented convex footprints.
  // Vertical clearance is tested first, so ships in different flight lanes can pass.
  function overlap(a,b,gap){
    if(a.top<=b.bottom||b.top<=a.bottom)return null;
    const dx=b.p.x-a.p.x,dz=b.p.z-a.p.z,range=a.hull.radius+b.hull.radius+gap;
    if(dx*dx+dz*dz>=range*range)return null;
    let depth=Infinity,nx=0,nz=0;
    for(const polygon of [a.points,b.points]){
      for(let i=0;i<polygon.length;i++){
        const start=polygon[i],end=polygon[(i+1)%polygon.length];
        let u=start[1]-end[1],v=end[0]-start[0];const len=Math.hypot(u,v);
        if(len<.001)continue;
        u/=len;v/=len;let a0=Infinity,a1=-Infinity,b0=Infinity,b1=-Infinity;
        for(const [x,z] of a.points){const d=x*u+z*v;a0=Math.min(a0,d);a1=Math.max(a1,d);}
        for(const [x,z] of b.points){const d=x*u+z*v;b0=Math.min(b0,d);b1=Math.max(b1,d);}
        const offset=dx*u+dz*v,positive=a1-b0-offset+gap,negative=b1+offset-a0+gap;
        if(positive<=0||negative<=0)return null;
        const d=Math.min(positive,negative);
        if(d<depth){depth=d;const sign=positive<=negative?1:-1;nx=u*sign;nz=v*sign;}
      }
    }
    return {depth,nx,nz};
  }
  function safetyGap(a,b){return 9+Math.min(9,(a.hull.radius+b.hull.radius)*.08);}
  function flightActor(f,c){
    if(c.distress)return f.distress||f.raider;
    if(c.pirate)return f.raider;
    if(!f.encounter)return null;
    if(c.fleet==='blockade')return f.encounter.blockade[c.slot-9];
    if(c.fleet==='escort')return [f.encounter.escort,f.encounter.freight,f.encounter.guard][c.slot-5];
    return null;
  }
  function displace(b,dx,dz){
    b.p.x+=dx;b.p.z+=dz;
    if(b.carried){b.carried.p.x+=dx;b.carried.p.z+=dz;}
  }
  function step(f,ship,time,dt){
    if(lastSystem!==f.system){previous=new Map();lastSelf=null;lastSystem=f.system;}
    const records=new Map(),bodies=[],contacts=traffic.contacts(f,time);
    const gate=Farline.gates[f.system],station=Farline.ports[f.system].station;
    const portRadius=Math.max(220,FarlineModels[station].span*Farline.stationScale*.5+65);
    function controlled(p,radius){
      return Math.hypot(p.x,p.z)<=portRadius+radius||
        Math.hypot(p.x-gate.x,p.z-gate.y)<=Farline.jumpRange+65+radius;
    }
    function add(id,geometry,nominal,weight,state){
      const ref=previous.get(id),p={...nominal};
      if(ref&&!state){
        const keep=Math.exp(-dt*1.1*shape(geometry).response);
        p.x+=ref.offX*keep;p.z+=ref.offZ*keep;
      }
      const b=body(id,geometry,p,weight,state);b.nominal=nominal;b.old=ref;
      b.dx=ref?Math.max(-65,Math.min(65,(nominal.x-ref.routeX)/dt)):0;
      b.dz=ref?Math.max(-65,Math.min(65,(nominal.z-ref.routeZ)/dt)):0;
      b.controlled=controlled(p,b.hull.radius);
      records.set(id,b);bodies.push(b);return b;
    }
    for(const c of contacts){
      const raw=traffic.nominalPose(c,time,f),actor=flightActor(f,c);
      const parked=['係留中','接岸中','荷下ろし中','積み込み中','救難信号','救援待ち'].includes(raw.status);
      const b=add(c.id,c.ship.geometry,raw,parked?0:1/Math.max(8,shape(c.ship.geometry).radius),actor);
      b.name=c.name;
      if(c.ship.model==='tengai'){
        const route=traffic.deckFlight(c,time,b.p);
        const tender=add(c.id+'-tender',traffic.tenderShip.geometry,route,1/8,null);
        tender.name=traffic.tenderShip.name;tender.parent=b;
        if(route.status==='甲板待機'){tender.p.x=route.x;tender.p.z=route.z;tender.attached=true;b.carried=tender;}
      }
    }
    const port=f.docked?traffic.playerBerth(f.system,ship):null;
    const pp=port?{...port,height:port.height??2}:{x:f.x,z:f.y,height:f.height,heading:f.heading};
    const continuous=lastSelf&&lastSelf.docked===f.docked&&Math.hypot(pp.x-lastSelf.x,pp.z-lastSelf.z)<=Math.max(30,ship.top*dt*2);
    const reserved=f.docked||f.dockPass||f.charge||!continuous;
    const self=body('self',ship.geometry,pp,reserved?0:1);bodies.push(self);
    self.controlled=controlled(pp,self.hull.radius);
    const selfDx=reserved?(continuous&&!f.docked?(pp.x-lastSelf.x)/dt:0):f.vx;
    const selfDz=reserved?(continuous&&!f.docked?(pp.z-lastSelf.z)/dt:0):f.vy;
    let vx=f.vx,vz=f.vy,contact=null,avoiding=null;
    // Keep a clear passage before the hulls meet. A moving ship yields sideways;
    // beside a fixed berth it is the pilot's manoeuvring jets that steer and brake.
    if(self.controlled){
      for(const a of records.values()){
        if(a.attached||a.top<=self.bottom||self.top<=a.bottom)continue;
        const dx=selfDx-a.dx,dz=selfDz-a.dz,speed=Math.hypot(dx,dz);
        if(speed<1)continue;
        const rx=a.p.x-pp.x,rz=a.p.z-pp.z,along=(rx*dx+rz*dz)/speed;
        if(along<=0)continue;
        const gap=safetyGap(a,self),radius=a.hull.radius+self.hull.radius+gap;
        const look=Math.min(3.6,1.1+radius/100+.7*(1/a.hull.response-1)),timeToPass=along/speed;
        if(along>speed*look+radius)continue;
        let nx=-dz/speed,nz=dx/speed;
        const side=rx*nx+rz*nz;
        if(Math.abs(side)>radius)continue;
        if(side<0){nx=-nx;nz=-nz;}
        const x0=pp.x,z0=pp.z,t=Math.min(look,timeToPass);
        pp.x+=dx*t;pp.z+=dz*t;
        const risk=overlap(a,self,gap+4);pp.x=x0;pp.z=z0;
        if(!risk)continue;
        const edge=Math.max(...self.points.map(([x,z])=>x*nx+z*nz))-Math.min(...a.points.map(([x,z])=>x*nx+z*nz));
        const clear=Math.max(0,edge+gap+4-Math.abs(side));
        if(a.weight||reserved){
          const rate=Math.min(65*a.hull.response,12+clear/Math.max(.18,timeToPass*.55));
          displace(a,nx*Math.min(clear,rate*dt),nz*Math.min(clear,rate*dt));
        }else{
          const sideThrust=Math.min(ship.accel,2*clear/Math.max(.16,timeToPass*timeToPass));
          vx-=nx*sideThrust*dt;vz-=nz*sideThrust*dt;
          const closing=Math.max(0,(vx-a.dx)*dx/speed+(vz-a.dz)*dz/speed);
          const safeSpeed=Math.sqrt(2*ship.accel*Math.max(0,along-radius));
          const braking=Math.min(Math.max(0,closing-safeSpeed),ship.accel*dt);
          vx-=braking*dx/speed;vz-=braking*dz/speed;
        }
        avoiding=a.name;
      }
    }
    // Predict encounters between lane traffic. Correct early, then release the offset
    // smoothly after passing. Moored hulls and a ship under dock control hold their place.
    for(let i=0;i<bodies.length-2;i++)for(let j=i+1;j<bodies.length-1;j++){
      const a=bodies[i],b=bodies[j];
      if(!a.old||!b.old||a.parent||b.parent||a.top<=b.bottom||b.top<=a.bottom||!(a.weight+b.weight))continue;
      const rx=b.p.x-a.p.x,rz=b.p.z-a.p.z,dvx=b.dx-a.dx,dvz=b.dz-a.dz;
      const approach=rx*dvx+rz*dvz;if(approach>=0)continue;
      const protectedPair=a.controlled||b.controlled;
      const look=Math.min(protectedPair?2:.95,-approach/(dvx*dvx+dvz*dvz));
      const ox=b.p.x,oz=b.p.z;b.p.x+=dvx*look;b.p.z+=dvz*look;
      const hit=overlap(a,b,protectedPair?safetyGap(a,b)+3:3);b.p.x=ox;b.p.z=oz;
      if(!hit)continue;
      let nx=hit.nx,nz=hit.nz;
      if(nx*rx+nz*rz<0){nx=-nx;nz=-nz;}
      const correction=Math.min(hit.depth,dt*(protectedPair?22:11)),share=a.weight/(a.weight+b.weight);
      displace(a,-nx*correction*share,-nz*correction*share);displace(b,nx*correction*(1-share),nz*correction*(1-share));
    }
    for(let pass=0;pass<20;pass++){
      let largest=0;
      for(let i=0;i<bodies.length-1;i++)for(let j=i+1;j<bodies.length;j++){
        const a=bodies[i],b=bodies[j];
        if((a.parent===b||b.parent===a)&&(a.attached||b.attached||a.p.status==='発艦中'||b.p.status==='発艦中'||a.p.status==='着艦進入'||b.p.status==='着艦進入'))continue;
        const player=b===self;
        const protectedPair=player?self.controlled:a.controlled||b.controlled;
        const gap=protectedPair?safetyGap(a,b):player?.22:2.2;
        const hit=overlap(a,b,gap);if(!hit||hit.depth<.001)continue;
        const {depth,nx,nz}=hit;largest=Math.max(largest,depth);
        // A parked deck tender follows any displacement of its carrier.
        const aa=a.attached?a.parent:a,bb=b.attached?b.parent:b;
        let aw=aa.weight,bw=bb.weight;
        if(player&&!reserved){
          if(self.controlled&&aw>0){aw=1;bw=0;}
          else{aw=0;bw=1;}
        }
        if(aw+bw===0){aw=1;} // A newly arrived hull yields to the reserved player berth.
        const move=depth+.006,fa=aw/(aw+bw),fb=1-fa;
        if(fa)displace(aa,-nx*move*fa,-nz*move*fa);
        if(fb)displace(bb,nx*move*fb,nz*move*fb);
        if(player&&!reserved){
          if(self.controlled){avoiding=a.name;if(!fb)continue;}
          const rvx=a.old?(a.p.x-a.old.x)/dt:0,rvz=a.old?(a.p.z-a.old.z)/dt:0;
          const closing=(vx-rvx)*nx+(vz-rvz)*nz;
          if(closing<0){
            const change=Math.min(-closing,ship.top);
            vx+=nx*change;vz+=nz*change;
          }
          if(!self.controlled)contact=a.name;
        }
      }
      if(largest<.001)break;
    }
    const history=new Map(),poses=new Map();
    for(const [id,b] of records){
      const offX=b.p.x-b.nominal.x,offZ=b.p.z-b.nominal.z;
      // Encounters own their flight state; keep radio, navigation and events on that same hull.
      if(b.state){b.state.x=b.p.x;b.state.y=b.p.z;}
      history.set(id,{offX,offZ,x:b.p.x,z:b.p.z,routeX:b.state?b.p.x:b.nominal.x,routeZ:b.state?b.p.z:b.nominal.z});poses.set(id,b.p);
    }
    previous=history;lastSelf={x:self.p.x,z:self.p.z,docked:f.docked};
    return {poses,x:self.p.x,y:self.p.z,vx,vz,contact,avoiding};
  }
  return {step};
}
