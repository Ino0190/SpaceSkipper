'use strict';
// The displays are textures on the instrument faces. Bearings use the game's X/Z flight plane.
function createHelmInstruments(T){
  function display(width,height){
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas);
    texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
    const skin=new T.MeshBasicMaterial({map:texture,toneMapped:false});
    return {ctx,texture,skin};
  }
  const main=display(768,288),scope=display(336,280),drive=display(336,280);
  const white='#def1e6',green='#7be2c7',amber='#f6be72',muted='#8eafb0',line='#34535a';
  function text(g,value,x,y,size,colour=white,align='left',weight=550){
    g.fillStyle=colour;g.font=weight+' '+size+'px ui-monospace, Menlo, "Hiragino Sans", monospace';
    g.textBaseline='middle';g.textAlign=align;g.fillText(window.arcadeText(value),x,y);
  }
  function rule(g,x,y,xx,yy,colour,width=2){
    g.strokeStyle=colour;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(xx,yy);g.stroke();
  }
  function arc(g,x,y,r,start,end,colour,width){
    g.beginPath();g.arc(x,y,r,start,end);g.strokeStyle=colour;g.lineWidth=width;g.stroke();
  }
  function base(d){
    const g=d.ctx,fill=g.createLinearGradient(0,0,0,g.canvas.height);
    fill.addColorStop(0,'#173039');fill.addColorStop(.28,'#10272e');fill.addColorStop(1,'#09191e');
    g.fillStyle=fill;g.fillRect(0,0,g.canvas.width,g.canvas.height);
    d.texture.needsUpdate=true;return g;
  }
  function header(g,title,subtitle){
    text(g,title,16,20,20,green);text(g,subtitle,g.canvas.width-16,20,18,muted,'right');
    rule(g,14,40,g.canvas.width-14,40,line);
  }
  const degrees=rad=>(Math.round(rad*180/Math.PI)%360+360)%360;
  function navigation(ship,f,heading){
    const g=base(main),speed=f.docked?0:Math.round(Math.hypot(f.vx,f.vy));
    header(g,ship.name+'  /  航法',f.docked?'係留':f.auto?'自動航行':'手動航行');
    text(g,'船速',109,91,23,muted,'center');
    const low=Math.PI*.73,high=Math.PI*2.27,frac=Math.min(1,speed/ship.top);
    arc(g,109,158,83,low,high,line,7);
    if(frac>0)arc(g,109,158,83,low,low+(high-low)*frac,green,7);
    for(let i=0;i<=20;i++){
      const a=low+(high-low)*i/20,r=i%5?73:67;
      rule(g,109+Math.cos(a)*r,158+Math.sin(a)*r,109+Math.cos(a)*78,158+Math.sin(a)*78,i%5?line:muted);
    }
    text(g,speed,109,160,61,white,'center',650);
    text(g,'方位',249,84,24,muted);const hdg=degrees(heading);
    text(g,String(hdg).padStart(3,'0')+'°',475,104,65,white,'center',650);
    const left=238,right=729,middle=(left+right)/2;
    g.save();g.beginPath();g.rect(left,144,right-left,57);g.clip();
    for(let delta=-40;delta<=40;delta++){
      const mark=(hdg+delta+360)%360;if(mark%5)continue;
      const x=middle+delta*7.6,major=mark%10===0;
      rule(g,x,150,x,major?169:160,muted);if(major)text(g,mark,x,186,18,muted,'center');
    }
    g.restore();g.fillStyle=amber;g.beginPath();g.moveTo(middle-7,139);g.lineTo(middle+7,139);g.lineTo(middle,150);g.fill();
    rule(g,15,215,752,215,line);
    const shield=Math.max(0,Math.min(1,f.shield/ship.hull));
    text(g,'シールド',23,250,25,muted);text(g,Math.round(shield*100)+'%',175,250,29,shield<.3?amber:white,'center');
    for(let i=0;i<24;i++){g.fillStyle=i+.5<=shield*24?(shield<.3?amber:green):line;g.fillRect(238+i*20.5,242,16,14);}
  }
  function localScope(f,pose,contacts,waypoint){
    const g=base(scope);header(g,'近傍航跡','REL');
    const x=166,y=158,r=95;const range=420;
    for(const scale of [.34,.68,1])arc(g,x,y,r*scale,0,Math.PI*2,line,1.8);
    rule(g,x-r,y,x+r,y,line,1);rule(g,x,y-r,x,y+r,line,1);
    const c=Math.cos(pose.heading),s=Math.sin(pose.heading);
    function put(px,pz,isGoal){
      const dx=px-pose.x,dz=pz-pose.z;
      let side=(-s*dx+c*dz)/range,fore=(c*dx+s*dz)/range;
      const dist=Math.hypot(side,fore);if(dist>1){if(!isGoal)return;side/=dist;fore/=dist;}
      const xx=x+side*r,yy=y-fore*r;
      if(isGoal){g.strokeStyle=amber;g.lineWidth=2.5;g.beginPath();g.moveTo(xx,yy-6);g.lineTo(xx+6,yy);g.lineTo(xx,yy+6);g.lineTo(xx-6,yy);g.closePath();g.stroke();}
      else{g.fillStyle=green;g.fillRect(xx-2.7,yy-2.7,5.4,5.4);}
    }
    for(const m of contacts.values())if(m.userData.contact)put(m.position.x,m.position.z,false);
    if(!f.docked)put(waypoint.x,waypoint.y,true);
    g.fillStyle=white;g.beginPath();g.moveTo(x,y-8);g.lineTo(x+5,y+6);g.lineTo(x,y+3);g.lineTo(x-5,y+6);g.fill();
    text(g,'前方 ↑',16,258,18,muted);
  }
  function loadPanel(ship,f,game,load){
    const g=base(drive);header(g,'推進・積載','SYS');
    const rows=[['推力',Math.round(load*100)+'%',load,green],
      ['貨物',Farline.used(game.s)+' / '+ship.capacity,Farline.used(game.s)/ship.capacity,amber]];
    for(const [i,[label,value,frac,col]] of rows.entries()){
      const y=67+i*106;
      text(g,label,18,y,22,muted);text(g,value,315,y+14,38,white,'right');
      for(let k=0;k<22;k++){g.fillStyle=k+.5<=frac*22?col:line;g.fillRect(18+k*13.8,y+42,10.6,18);}
    }
  }
  let last=-Infinity,lastShip='',lastPort=-1,lastDock;
  function update(game,f,pose,contacts,t){
    if(t>=last&&t-last<.10&&game.ship.model===lastShip&&f.docked===lastDock&&f.system===lastPort)return;
    last=t;lastShip=game.ship.model;lastDock=f.docked;lastPort=f.system;
    navigation(game.ship,f,pose.heading);localScope(f,pose,contacts,game.waypoint());loadPanel(game.ship,f,game,f.engineLoad);
  }
  return {main:main.skin,scope:scope.skin,drive:drive.skin,update};
}
