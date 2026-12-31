'use strict';
// CAD metres become flight coordinates using the same transform as the 3D mesh.
function createShipTraffic(traffic,hulls){
  const unit=Farline.stationScale*Farline.hullScale,shapes=new Map();
  let previous=new Map(),lastSystem=-1,lastSelf=null;
  function shape(id){
    if(shapes.has(id))return shapes.get(id);
    const hull=hulls[id],points=hull.outline.map(([x,z])=>[x*unit,z*unit]);
    const radius=Math.max(...points.map(([x,z])=>Math.hypot(x,z)));
    const result={points,radius,bottom:hull.bottom*unit,top:hull.top*unit};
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
    const keep=Math.exp(-dt*1.1);
    function add(id,geometry,nominal,weight,state){
      const ref=previous.get(id),p={...nominal};
      if(ref&&!state){p.x+=ref.offX*keep;p.z+=ref.offZ*keep;}
      const b=body(id,geometry,p,weight,state);b.nominal=nominal;b.old=ref;
      b.dx=ref?Math.max(-65,Math.min(65,(nominal.x-ref.routeX)/dt)):0;
      b.dz=ref?Math.max(-65,Math.min(65,(nominal.z-ref.routeZ)/dt)):0;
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
    const reserved=f.docked||f.dockPass||f.charge||!lastSelf||lastSelf.docked!==f.docked||
      Math.hypot(pp.x-lastSelf.x,pp.z-lastSelf.z)>Math.max(30,ship.top*dt*2);
    const self=body('self',ship.geometry,pp,reserved?0:1);bodies.push(self);
    let vx=f.vx,vz=f.vy,contact=null;
    // Predict encounters between lane traffic. Correct early, then release the offset
    // smoothly after passing. Moored hulls and a ship under dock control hold their place.
    for(let i=0;i<bodies.length-2;i++)for(let j=i+1;j<bodies.length-1;j++){
      const a=bodies[i],b=bodies[j];
      if(!a.old||!b.old||a.parent||b.parent||a.top<=b.bottom||b.top<=a.bottom||!(a.weight+b.weight))continue;
      const rx=b.p.x-a.p.x,rz=b.p.z-a.p.z,dvx=b.dx-a.dx,dvz=b.dz-a.dz;
      const approach=rx*dvx+rz*dvz;if(approach>=0)continue;
      const look=Math.min(.95,-approach/(dvx*dvx+dvz*dvz));
      const ox=b.p.x,oz=b.p.z;b.p.x+=dvx*look;b.p.z+=dvz*look;
      const hit=overlap(a,b,3);b.p.x=ox;b.p.z=oz;
      if(!hit)continue;
      let nx=hit.nx,nz=hit.nz;
      if(nx*rx+nz*rz<0){nx=-nx;nz=-nz;}
      const correction=Math.min(hit.depth,dt*11),share=a.weight/(a.weight+b.weight);
      displace(a,-nx*correction*share,-nz*correction*share);displace(b,nx*correction*(1-share),nz*correction*(1-share));
    }
    for(let pass=0;pass<20;pass++){
      let largest=0;
      for(let i=0;i<bodies.length-1;i++)for(let j=i+1;j<bodies.length;j++){
        const a=bodies[i],b=bodies[j];
        if((a.parent===b||b.parent===a)&&(a.attached||b.attached||a.p.status==='発艦中'||b.p.status==='発艦中'||a.p.status==='着艦進入'||b.p.status==='着艦進入'))continue;
        const player=b===self;
        const gap=player?.22:2.2;
        const hit=overlap(a,b,gap);if(!hit||hit.depth<.001)continue;
        const {depth,nx,nz}=hit;largest=Math.max(largest,depth);
        // A parked deck tender follows any displacement of its carrier.
        const aa=a.attached?a.parent:a,bb=b.attached?b.parent:b;
        let aw=aa.weight,bw=bb.weight;
        if(player&&!reserved){aw=0;bw=1;}
        if(aw+bw===0){aw=1;} // A newly arrived hull yields to the reserved player berth.
        const move=depth+.006,fa=aw/(aw+bw),fb=1-fa;
        if(fa)displace(aa,-nx*move*fa,-nz*move*fa);
        if(fb)displace(bb,nx*move*fb,nz*move*fb);
        if(player&&!reserved){
          const rvx=a.old?(a.p.x-a.old.x)/dt:0,rvz=a.old?(a.p.z-a.old.z)/dt:0;
          const closing=(vx-rvx)*nx+(vz-rvz)*nz;
          if(closing<0){
            const change=Math.min(-closing,ship.top);
            vx+=nx*change;vz+=nz*change;
          }
          contact=a.name;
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
    return {poses,x:self.p.x,y:self.p.z,vx,vz,contact};
  }
  return {step};
}
