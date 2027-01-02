'use strict';
function createSectorView(canvas){
  const backdrop=canvas.getContext('2d',{alpha:false}),modelLayer=document.getElementById('models3d');
  const ink=document.getElementById('overlay'),overlay=ink.getContext('2d'),scene=createPortScene(modelLayer);
  const byId=id=>document.getElementById(id),cameraButton=byId('cameraBtn'),cameraTools=byId('cameraTools'),space=byId('space');
  let shownMode=null,shownDock=null;
  function cameraUI(mode,dock){
    if(shownMode===mode&&shownDock===dock)return;
    shownMode=mode;shownDock=dock;space.dataset.view=mode;
    cameraTools.hidden=!mode;if(!mode)return;
    for(const opt of cameraButton.options){
      opt.hidden=(opt.value==='port'&&!dock)||(['oblique','top','chase'].includes(opt.value)&&dock);
      opt.disabled=opt.hidden;
    }
    cameraButton.value=mode;
    const inspect=mode==='inspect',helm=mode==='helm';
    byId('cameraActions').hidden=!inspect&&!helm;
    byId('zoomIn').hidden=byId('zoomOut').hidden=!inspect;
    byId('lookAhead').hidden=!helm;byId('helmLaunch').hidden=!dock||!helm;
    byId('cameraBack').textContent=dock?'港へ戻る':'航行視点へ';
  }
  let g=backdrop,active3D=false,isDocked=true,targets=[];
  let pointer=null,hover=null,nextProbe=0;
  const worlds=Farline.ports.map(p=>{const img=new Image();img.src='assets/'+p.surface+'.webp';return img;});
  const fleet=FarlineModels,images=new Map();
  function sprite(id,view,x,y,width){
    const key=id+'-'+view;
    let image=images.get(key);
    if(!image){
      image=new Image();FarlineAssets.setImage(image,key);images.set(key,image);
    }
    if(!image.complete||!image.naturalWidth)return;
    const height=width*image.naturalHeight/image.naturalWidth;
    g.drawImage(image,x-width/2,y-height/2,width,height);
  }
  let w=0,h=0,scale=1,dpr=1,seed=125698;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const stars=Array.from({length:335},()=>[random(),random(),random(),random()]);
  const starDirections=Array.from({length:1300},()=>{
    const az=random()*Math.PI*2,up=2*random()-1,flat=Math.sqrt(1-up*up);
    return [flat*Math.cos(az),flat*Math.sin(az),up,.4+random()*.6];
  });
  const dust=new Image();dust.src='assets/dust-belt.webp';
  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight;dpr=Math.min(2,window.devicePixelRatio||1);
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}
    if(ink.width!==canvas.width||ink.height!==canvas.height){ink.width=canvas.width;ink.height=canvas.height;}
    scale=Math.max(.51,Math.min(1.25,Math.min(w/780,h/520)));
  }
  const poly=(points,fill,line)=>{g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=fill;g.fill();if(line){g.strokeStyle=line;g.lineWidth=.45;g.stroke();}};
  function ring(x,y,r,front){
    g.save();g.translate(x,y);g.rotate(-.26);
    for(let i=0;i<33;i++){
      const rad=r*(1.11+i*.016);
      g.beginPath();g.ellipse(0,0,rad,rad*.255,0,front?0:Math.PI,front?Math.PI:2*Math.PI);
      g.lineWidth=r*(i%9===0?.009:.0038);g.strokeStyle='rgba('+[181+(i%5)*9,146+(i%7)*6,112+(i%3)*9].join(',')+','+(.10+.19*(1+Math.sin(i*1.33))/2)+')';g.stroke();
    }g.restore();
  }
  function planet(index,x,y,r){
    const img=worlds[index],hasRing=index===0||index===3;
    const halo=g.createRadialGradient(x,y,r*.83,x,y,r*1.12);halo.addColorStop(0,'transparent');halo.addColorStop(.67,'rgba(108,143,161,.10)');halo.addColorStop(1,'transparent');
    g.fillStyle=halo;g.fillRect(x-r*1.13,y-r*1.13,r*2.26,r*2.26);
    if(hasRing)ring(x,y,r,false);
    if(img.complete&&img.naturalWidth)g.drawImage(img,x-r/.962,y-r/.962,2*r/.962,2*r/.962);
    if(hasRing)ring(x,y,r,true);
  }
  function vessel(x,y,angle,zoom,ship,thrust,t){
    const model=fleet[ship.geometry],pixelsPerMetre=zoom*FarlineTraffic.stationScale*Farline.hullScale;
    g.save();g.translate(x,y);g.rotate(angle);g.scale(pixelsPerMetre,pixelsPerMetre);
    if(thrust){
      for(const [nozzleX,nozzleY,,radius=.95] of model.mouths){
        const aperture=radius*.75;
        const length=aperture*((ship.engine?9.5:7.5)+.3*Math.sin(12*t+nozzleY))*thrust;
        const plume=g.createLinearGradient(nozzleX-length,0,nozzleX+.15,0);
        plume.addColorStop(0,'#419aff00');plume.addColorStop(.66,'#59bdffb8');plume.addColorStop(1,'#dcffff');
        poly([[nozzleX+.12,nozzleY-aperture],[nozzleX-length,nozzleY],[nozzleX+.12,nozzleY+aperture]],plume);
      }
    }
    sprite(ship.image,'top',0,0,model.span);
    g.restore();
  }
  function fallback(game,time,thrust,dock,portrait){
    const f=game.flight,port=Farline.ports[f.system],center={x:w*.5,y:h*.54};
    const span=fleet[port.station].span,metre=FarlineTraffic.stationScale;
    const chartWidth=portrait?Math.min(w*.63,h*.30):Math.min(w*.43,h*.65);
    const zoom=dock?chartWidth/(span*metre):scale;
    const px=x=>dock?w*(portrait?.52:.72)+x*zoom:center.x+(x-f.x)*zoom;
    const py=z=>dock?h*(portrait?.23:.43)+z*zoom:center.y+(z-f.y)*zoom;
    g.save();g.translate(px(0),py(0));g.rotate(FarlineTraffic.stationHeading);
    sprite(port.station,'top',0,0,span*metre*zoom);
    for(const [type,x,,z] of fleet[port.station].stationLights||[]){
      if(type!==9)continue; // Crane and mast beacons are visible from overhead.
      const pulse=Math.pow(.5+.5*Math.cos(time*2.18+x*.019),8);
      g.globalAlpha=.16+.82*pulse;g.fillStyle='#ff866c';
      g.beginPath();g.arc(x*metre*zoom,z*metre*zoom,Math.max(1.2,metre*zoom*.66),0,Math.PI*2);g.fill();
    }
    g.restore();
    const base=FarlineTraffic.mooring(f.system),cos=Math.cos(base.heading),sin=Math.sin(base.heading);
    function equipment(x,z){
      return [px(base.x+metre*(x*cos-z*sin)),py(base.z+metre*(x*sin+z*cos))];
    }
    const lift=FarlineTraffic.freightLift(f.system,time),from=equipment(-23,lift.side),to=equipment(-2,lift.side);
    g.save();g.strokeStyle='#c79652';g.lineWidth=dock?1.7:2.2*scale;
    g.beginPath();g.moveTo(...from);g.lineTo(...to);g.stroke();
    const [cx,cy]=equipment(lift.x,lift.side),unit=metre*Farline.hullScale*zoom;
    const {length,width}=fleet.kamome.container;
    g.save();g.translate(cx,cy);g.rotate(base.heading);g.fillStyle=port.colour;
    g.fillRect(-length*unit/2,-width*unit/2,length*unit,width*unit);g.restore();
    const inbound=FarlineTraffic.rosters[f.system].slice(3,5).some(ship=>FarlineTraffic.inbound(FarlineTraffic.pose(ship,time).status));
    for(let i=0;i<5;i++){
      g.globalAlpha=.55+.43*Math.cos(time*2.5+(inbound?i:-i)*1.05);g.fillStyle=inbound?'#97ffe1':'#ffbc6c';
      for(const side of [-1,1]){
        const [x,y]=equipment((32+i*14)/metre,side*24/metre);
        g.beginPath();g.arc(x,y,dock?1.35:1.75*scale,0,Math.PI*2);g.fill();
      }
    }
    g.restore();
    const layers=[];
    for(const c of FarlineTraffic.contacts(f,time)){
      const pose=FarlineTraffic.pose(c,time,f);layers.push({pose,ship:c.ship,thrust:pose.thrust,c});
      if(c.ship.model==='tengai')layers.push({pose:FarlineTraffic.deckFlight(c,time,pose,f),ship:FarlineTraffic.tenderShip});
    }
    const self=dock?FarlineTraffic.playerBerth(f.system,game.ship):{x:f.x,z:f.y,heading:f.heading,height:f.height};
    const x=px(self.x),y=py(self.z);
    layers.push({pose:self,ship:game.ship,thrust:!dock&&thrust});
    if(port.id==='vesper'&&(dock?self.covered:f.dockPass))layers.push({roof:true,pose:{height:14.4*metre}});
    layers.sort((a,b)=>(a.pose.height??2)-(b.pose.height??2));
    for(const layer of layers){
      if(layer.roof){
        g.save();g.translate(px(0),py(0));g.rotate(FarlineTraffic.stationHeading);
        sprite(port.id,'roof-top',0,0,span*metre*zoom);g.restore();continue;
      }
      const p=layer.pose,sx=px(p.x),sy=py(p.z);
      vessel(sx,sy,p.heading,zoom,layer.ship,layer.thrust,time);
      if(layer.c)targets.push({c:layer.c,x:sx,y:sy});
    }
    const [hullLength,,beam]=fleet[game.ship.geometry].size,halfUnit=metre*Farline.hullScale*zoom/2;
    const along=Math.abs(Math.cos(self.heading)),across=Math.abs(Math.sin(self.heading));
    const rx=halfUnit*(hullLength*along+beam*across),ry=halfUnit*(hullLength*across+beam*along);
    return {left:x-rx,right:x+rx,top:y-ry,bottom:y+ry};
  }
  function markContact(contact,time,flight){
    g.save();g.textAlign='left';g.textBaseline='middle';
    const heading=contact.name+'　·　'+FarlineTraffic.pose(contact,time,flight).status;
    const flag='所属　'+FarlineTraffic.affiliation(contact,flight);
    g.font='600 12px system-ui,sans-serif';
    const width=Math.min(w-8,Math.ceil(Math.max(g.measureText(heading).width,g.measureText(flag).width))+22);
    const height=45,x=Math.max(4,Math.min(w-width-4,pointer.x+14));
    const y=Math.max(4,Math.min(h-height-4,pointer.y>height+12?pointer.y-height-9:pointer.y+14));
    g.fillStyle='#10212af2';g.fillRect(x,y,width,height);
    g.fillStyle='#8bd9d0';g.fillRect(x,y,2,height);
    g.fillStyle='#f1f6f6';g.fillText(window.arcadeText(heading),x+10,y+13,width-16);
    g.font='12px system-ui,sans-serif';g.fillStyle='#b3ece3';g.fillText(window.arcadeText(flag),x+10,y+31,width-16);
    g.restore();
  }
  function markPlayer(bounds,name){
    const {left,right,top,bottom}=bounds,cx=(left+right)/2;
    g.save();
    g.font='600 12px system-ui,sans-serif';g.textAlign='left';g.textBaseline='middle';
    const badge=34,width=badge+g.measureText(name).width+16,height=22;
    const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
    const x=clamp(cx-width/2,5,w-width-5);
    // On a tilted hull, the corners of its projected box can be well outside the plating.
    const inset=Math.max(0,(bottom-top-20)*.24);
    const upper=top+inset,lower=bottom-inset;
    const above=upper>height+17||lower+height+17>h;
    const y=clamp(above?upper-height-12:lower+12,5,h-height-5);
    const baseX=clamp(cx,x+9,x+width-9),baseY=above?y+height:y;
    // Point into the silhouette, or toward the berth when it is outside the port overview.
    const tipX=clamp(cx,2,w-2),tipY=clamp(above?upper-2:lower+2,2,h-2);
    const angle=Math.atan2(tipY-baseY,tipX-baseX);
    const accent='#d6f7a1',dark='#102029';
    g.lineJoin='round';g.lineCap='round';
    g.beginPath();g.moveTo(baseX,baseY);g.lineTo(tipX,tipY);
    g.strokeStyle=dark;g.lineWidth=4;g.stroke();
    g.strokeStyle=accent;g.lineWidth=1.5;g.stroke();
    g.save();g.translate(tipX,tipY);g.rotate(angle);
    g.beginPath();g.moveTo(0,0);g.lineTo(-7,-3.5);g.lineTo(-7,3.5);g.closePath();
    g.strokeStyle=dark;g.lineWidth=2;g.stroke();g.fillStyle=accent;g.fill();g.restore();
    g.fillStyle=dark;g.fillRect(x,y,width,height);
    g.strokeStyle=accent;g.lineWidth=1;g.strokeRect(x+.5,y+.5,width-1,height-1);
    g.fillStyle=accent;g.fillRect(x,y,badge,height);
    g.fillStyle=dark;g.fillText(window.arcadeText('自船'),x+5,y+height/2);
    g.fillStyle='#f5faee';g.fillText(window.arcadeText(name),x+badge+8,y+height/2);
    g.restore();
  }
  function draw(game,t,thrust,contactOnAir){
    if(canvas.clientWidth!==w || canvas.clientHeight!==h)resize();
    if(!w||!h)return;
    g=backdrop;g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle='#060b16';g.fillRect(0,0,w,h);
    const f=game.flight,port=Farline.ports[f.system],dock=f.docked,portrait=w<h*.85;
    isDocked=dock;targets=[];
    const azimuth=scene?(scene.mode==='helm'?(dock?FarlineTraffic.playerBerth(f.system,game.ship).heading:f.heading)+scene.skyBearing:scene.mode==='inspect'||dock?scene.skyBearing:scene.chasing?f.heading:0):0;
    const inside=scene?.mode==='helm',lookPitch=inside?scene.helmPitch:0;
    if(dust.complete&&dust.naturalWidth){
      const wide=Math.max(w*1.23,h*2.15),offset=(wide-w)*(.5+.44*Math.sin(azimuth+f.system*.71));
      if(inside)g.drawImage(dust,-offset,-h*.46+h*.35*Math.sin(lookPitch),wide,h*1.92);
      else g.drawImage(dust,-offset,-h*.08,wide,h*1.15);
    }
    if(inside){
      const c=Math.cos(azimuth),s=Math.sin(azimuth),cp=Math.cos(lookPitch),sp=Math.sin(lookPitch);
      const focal=h/(2*Math.tan(helmFov(w,h)*Math.PI/360));g.fillStyle='#dfebe9';
      for(const [x,z,y,light] of starDirections){
        const along=x*c+z*s,depth=along*cp+y*sp;if(depth<.10)continue;
        const sx=w*.5+focal*(z*c-x*s)/depth,sy=h*.5-focal*(y*cp-along*sp)/depth;
        if(sx<0||sx>=w||sy<0||sy>=h)continue;
        g.globalAlpha=light;const dot=light>.95?1.6:.83;g.fillRect(sx,sy,dot,dot);
      }
    }else for(const [u,v,z,a] of stars){
      const px=((u*w-f.x*z*.11-azimuth*w/(Math.PI*2))%w+w)%w,py=((v*h-f.y*z*.11)%h+h)%h;
      g.fillStyle=z>.97?'#eac8a2':a>.8?'#afcfdf':'#dbe1db';g.globalAlpha=.26+z*.70;
      const n=z>.96?1.85:.5+z*.8;g.fillRect(px,py,n,n);if(z>.987){g.fillRect(px-2,py+.5,6,.5);g.fillRect(px+.5,py-2,.5,6);}
    }g.globalAlpha=1;
    active3D=!!scene?.render(game,t,thrust,w,h,scale);
    modelLayer.hidden=!active3D;
    const mode=active3D?scene.mode:'';
    cameraUI(mode,dock);
    let selfBounds;
    if(active3D){
      if(mode!=='helm'&&mode!=='inspect')selfBounds=scene.playerBounds();
    }else{
      if(dock)planet(f.system,w*(portrait?.68:.82),h*(portrait?.21:.46),Math.min(w*(portrait?.44:.23),h*.39));
      else planet(f.system,w*.72-f.x*.12,h*.26-f.y*.12,Math.min(w,h)*.19);
      selfBounds=fallback(game,t,thrust,dock,portrait);
    }
    g=overlay;g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
    if(mode==='inspect'){hover=null;canvas.style.cursor='grab';return;}
    if(pointer&&!f.charge&&!document.getElementById('dialog').open){
      if(!nextProbe||t>=nextProbe){hover=pick(pointer.x,pointer.y);nextProbe=t+.12;}
    }else hover=null;
    canvas.style.cursor=hover?'pointer':active3D&&(dock||mode==='helm')?'grab':'default';
    if(contactOnAir&&!contactOnAir.distress&&(dock||contactOnAir.role!=='旗艦')&&!hover){
      const state=FarlineTraffic.pose(contactOnAir,t,f);
      const marker=active3D?scene.project(state.x,state.z,state.height):targets.find(v=>v.c===contactOnAir);
      if(marker&&marker.visible!==false&&marker.x>15&&marker.x<w-72&&marker.y>32&&marker.y<h-38){
        const x=marker.x+6,y=marker.y-9;
        g.save();g.lineWidth=1;g.strokeStyle='#95cfc3';g.beginPath();
        g.moveTo(x,y);g.lineTo(x+8,y-12);g.lineTo(x+15,y-12);g.stroke();
        g.font='600 11px system-ui,sans-serif';g.textAlign='left';g.lineWidth=3;g.strokeStyle='#0c1924';
        g.strokeText(window.arcadeText(contactOnAir.name),x+18,y-9);g.fillStyle='#ccf1e6';g.fillText(window.arcadeText(contactOnAir.name),x+18,y-9);g.restore();
      }
    }
    if(hover&&!FarlineTraffic.contacts(f,t).includes(hover))hover=null;
    if(dock||f.dockPass){
      if(selfBounds)markPlayer(selfBounds,game.ship.name);
      if(hover)markContact(hover,t,f);
      return;
    }
    const center={x:w*.5,y:h*.54};
    const screen=(x,z)=>active3D?scene.project(x,z,14):{x:center.x+(x-f.x)*scale,y:center.y+(z-f.y)*scale};
    const stricken=f.distress|| (f.raider?.disguised?f.raider:null);
    if(stricken&&stricken.phase!=='departing'&&stricken.phase!=='leaving'){
      const p=screen(stricken.x,stricken.y);
      if(p.visible!==false){
        const chasing=stricken.phase==='chasing',colour=chasing?'#ff9679':'#ffda8d';
        const label=(chasing?'敵船':stricken.phase==='relayed'?'救援待ち':'SOS')+' · '+FarlineTraffic.distressShips[f.system].name;
        g.save();g.strokeStyle=colour;g.lineWidth=1;g.globalAlpha=.45+.4*Math.pow(Math.cos(t*2.4),2);
        g.beginPath();g.arc(p.x,p.y,Math.max(14,27*(p.pixels||scale)),0,2*Math.PI);g.stroke();
        g.globalAlpha=1;g.font='600 12px system-ui,sans-serif';g.textAlign='center';g.lineWidth=3;g.strokeStyle='#111b26';
        const labelY=p.y-Math.max(20,32*(p.pixels||scale));g.strokeText(window.arcadeText(label),p.x,labelY);g.fillStyle=colour;g.fillText(window.arcadeText(label),p.x,labelY);g.restore();
      }
    }
    const gate=Farline.gates[f.system];
    const wpt=f.target==='distress'?f.distress:f.target==='gate'?gate:game.waypoint(),marker=screen(wpt.x,wpt.y),{x:tx,y:ty}=marker,c=f.target==='gate'?'#e9b37c':'#85cec3';
    g.strokeStyle=c;g.lineWidth=1.1;
    if(marker.visible!==false&&f.target!=='gate'&&f.target!=='distress')for(let n=0;n<4;n++){g.beginPath();g.arc(tx,ty,(f.target==='port'?game.dockingLimits().radius:30)*(marker.pixels||scale),n*Math.PI/2+.09,n*Math.PI/2+1.12);g.stroke();}
    const p=screen(gate.x,gate.y),r=gate.radius*scale;
    const armed=f.target==='gate'&&f.gateTo!=null;
    if(!active3D){
      g.save();g.translate(p.x,p.y);g.rotate(gate.heading+Math.PI/2);
      for(const [radius,stroke,line] of [[r+3,'#586a78',9],[r+5,'#acb6b6',3],[r,armed?'#97f6db':'#537681',2]]){
        g.beginPath();g.ellipse(0,0,radius,radius*.43,0,0,Math.PI*2);g.strokeStyle=stroke;g.lineWidth=line;g.stroke();
      }
      g.restore();
    }
    if(p.visible!==false&&Math.hypot(f.x-gate.x,f.y-gate.y)<320){
      const label=f.gateTo==null?'ワープ門 · 行き先未設定':'ワープ門 → '+Farline.ports[f.gateTo].name;
      const pos=active3D?scene.project(gate.x,gate.y,14+gate.radius+18):{x:p.x,y:p.y-r};pos.y-=9;
      g.save();g.font='600 12px system-ui,sans-serif';g.textAlign='center';g.lineWidth=3;g.strokeStyle='#101d29';
      g.strokeText(window.arcadeText(label),pos.x,pos.y);g.fillStyle=armed?'#b6f4df':'#a6bbbf';g.fillText(window.arcadeText(label),pos.x,pos.y);g.restore();
    }
    if(marker.visible!==false&&f.target==='survey'){poly([[tx,ty-9],[tx+7,ty],[tx,ty+8],[tx-7,ty]],'#77b6b3');}
    let dx=tx-center.x,dy=ty-center.y;
    if(marker.visible===false){
      const side=-(wpt.x-f.x)*Math.sin(f.heading)+(wpt.y-f.y)*Math.cos(f.heading);
      dx=(side<0?-1:1)*w;dy=h*.65;
    }
    if(Math.hypot(dx,dy)>78){
      const k=Math.min(1,(w*.5-28)/(Math.abs(dx)||1),(h*.37)/(Math.abs(dy)||1));
      if(k<1){g.save();g.translate(center.x+dx*k,center.y+dy*k);g.rotate(Math.atan2(dy,dx));poly([[8,0],[-6,-5],[-3,0],[-6,5]],c);g.restore();}
    }
    for(const flagship of [FarlineTraffic.rosters[f.system][5],f.drone&&FarlineTraffic.blockades[f.system][0]]){
      if(!flagship)continue;
      const pos=FarlineTraffic.pose(flagship,t,f);
      const p=active3D?scene.project(pos.x,pos.z,pos.height):screen(pos.x,pos.z);
      if(p.visible===false||p.x<10||p.x>w-10||p.y<20||p.y>h)continue;
      const enemy=flagship.fleet==='blockade';
      const label=FarlineTraffic.fleetName(flagship)+'　3隻';
      g.save();g.font='600 11px system-ui,sans-serif';g.textAlign='center';g.lineWidth=3;g.strokeStyle='#111b26';
      const half=g.measureText(label).width/2,labelX=Math.max(half+3,Math.min(w-half-3,p.x)),labelY=p.y-21;
      g.strokeText(window.arcadeText(label),labelX,labelY);g.fillStyle=enemy?'#ffad88':'#9ee1d4';g.fillText(window.arcadeText(label),labelX,labelY);g.restore();
    }
    g.save();g.lineCap='round';
    for(const b of f.bolts){
      const a=screen(b.x,b.y),end=screen(b.x-b.vx*.095,b.y-b.vy*.095);
      if(a.visible===false||end.visible===false)continue;
      g.beginPath();g.moveTo(a.x,a.y);g.lineTo(end.x,end.y);
      g.strokeStyle=b.hostile?'#ff976d':'#70e3f6';g.globalAlpha=.32;g.lineWidth=6;g.stroke();
      g.globalAlpha=1;g.lineWidth=2.4;g.stroke();
    }
    for(const ship of f.encounter?[f.encounter.escort,f.encounter.guard,f.encounter.freight,...f.encounter.blockade]:[]){
      if(!ship?.flash)continue;
      const k=ship.flash/.44,pos=screen(ship.x,ship.y);
      if(pos.visible===false)continue;
      g.globalAlpha=k;g.lineWidth=1+k*2;g.strokeStyle=f.encounter.blockade.includes(ship)?'#ffc6a2':'#9bf0f5';
      g.beginPath();g.ellipse(pos.x,pos.y,(32-9*k)*(pos.pixels||scale),(26-7*k)*(pos.pixels||scale),0,0,Math.PI*2);g.stroke();
    }
    g.restore();

    if(f.charge&&!active3D){g.save();g.translate(center.x,center.y);g.strokeStyle='rgba(155,215,224,.55)';for(let i=0;i<70;i++){const a=stars[i][0]*6.28,r=(stars[i][1]*700+t*230)%700;g.beginPath();g.moveTo(Math.cos(a)*r,Math.sin(a)*r);g.lineTo(Math.cos(a)*(r+35),Math.sin(a)*(r+35));g.stroke();}g.restore();}
    if(selfBounds)markPlayer(selfBounds,game.ship.name);
    if(hover)markContact(hover,t,f);
  }
  const focusCanvas=()=>canvas.focus({preventScroll:true});
  cameraButton.onchange=()=>{scene.selectMode(cameraButton.value);focusCanvas();};
  byId('zoomIn').onclick=()=>scene.zoomBy(1.22);
  byId('zoomOut').onclick=()=>scene.zoomBy(1/1.22);
  byId('lookAhead').onclick=()=>scene.selectMode('helm');
  byId('cameraBack').onclick=()=>{scene.leave(isDocked);focusCanvas();};
  byId('helmLaunch').onclick=()=>byId('launchBtn').click();
  function pick(x,y){
    if(active3D)return scene.mode==='inspect'?null:scene.pick(x,y);
    let distance=22,found=null;
    for(const item of targets){
      const d=Math.hypot(item.x-x,item.y-y);if(d<distance){distance=d;found=item.c;}
    }
    return found;
  }
  function controls(hail){
    const pointers=new Map();
    let gap=0;
    const pinchDistance=()=>{
      const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y);
    };
    canvas.addEventListener('wheel',e=>{
      if(!active3D||scene.mode!=='inspect')return;
      e.preventDefault();
      const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?h:1);
      scene.zoomBy(Math.exp(-Math.max(-180,Math.min(180,delta))*.0028));
    },{passive:false});
    canvas.addEventListener('pointerdown',e=>{
      if(e.button!==0)return;
      pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false});
      canvas.setPointerCapture(e.pointerId);
      if(pointers.size>1){for(const p of pointers.values())p.moved=true;gap=pinchDistance();}
    });
    canvas.addEventListener('pointermove',e=>{
      const p=pointers.get(e.pointerId);
      if(!p){
        if(e.pointerType==='mouse'&&!pointers.size){const rect=canvas.getBoundingClientRect();pointer={x:e.clientX-rect.left,y:e.clientY-rect.top};}
        return;
      }
      pointer=null;
      const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
      if(pointers.size>1){
        const next=pinchDistance();
        if(active3D&&scene.mode==='inspect'&&gap>1&&next>1)scene.zoomBy(next/gap);
        gap=next;return;
      }
      p.moved||=Math.hypot(p.x-p.startX,p.y-p.startY)>5;
      if(p.moved&&active3D)scene.rotate(dx,dy);
    });
    canvas.addEventListener('pointerup',e=>{
      const p=pointers.get(e.pointerId);pointers.delete(e.pointerId);gap=0;
      if(p&&!p.moved){
        const rect=canvas.getBoundingClientRect(),contact=pick(e.clientX-rect.left,e.clientY-rect.top);
        if(contact)hail(contact);
      }
    });
    canvas.addEventListener('pointerleave',()=>{pointer=hover=null;nextProbe=0;});
    for(const name of ['pointercancel','lostpointercapture'])canvas.addEventListener(name,e=>{pointers.delete(e.pointerId);gap=0;});
    canvas.addEventListener('keydown',e=>{
      if(!isDocked||!active3D||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code))return;
      e.preventDefault();scene.rotate(e.code==='ArrowLeft'?-10:e.code==='ArrowRight'?10:0,e.code==='ArrowUp'?8:e.code==='ArrowDown'?-8:0);
    });
  }
  return {draw(game,time,thrust,contact){
    draw(game,time,thrust,contact);
    if(active3D&&scene.mode==='helm')scene.maskHelm(overlay,w,h);
  },resize,controls};
}
