'use strict';
// Local cockpit coordinates are in metres with the pilot looking down -Z.
function createFarlineHelm(T){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(64,1,.025,15);
  camera.rotation.order='YXZ';
  const displays=createHelmInstruments(T),interiors=new Map();
  function metal(color,roughness=.60,metalness=.24){
    const mat=new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide});
    mat.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 cabinPoint;')
        .replace('#include <begin_vertex>','#include <begin_vertex>\ncabinPoint=position;');
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 cabinPoint;')
        .replace('#include <color_fragment>',`#include <color_fragment>
          vec3 mm=cabinPoint*670.;float grain=fract(sin(dot(floor(mm),vec3(12.2,24.3,6.84)))*1736.);
          float density=max(length(dFdx(mm)),length(dFdy(mm)));
          diffuseColor.rgb*=1.+(grain-.5)*.12*(1.-smoothstep(.6,2.4,density));`);
    };
    mat.extensions={derivatives:true};return mat;
  }
  const luminous=color=>new T.MeshBasicMaterial({color});
  const graphite=metal(0x29353a),rubber=metal(0x192228,.87,.03),black=metal(0x0f191e,.68,.12);
  const alloy=metal(0x9da6a3,.40,.46),fastener=metal(0x56636a,.39,.54);
  const ochre=metal(0xca8744),handle=metal(0x484d4c,.87,.03);
  const whiteLight=luminous(0xffe3bb),greenLight=luminous(0x99e8c9),amberLight=luminous(0xffb75f);
  const colours={cabin:metal(0xa6afa9),freight:metal(0x788e8d),bridge:metal(0x526775)};
  const freight=new Set(['kamome','mizunagi','yadokari','kurogane','tsunagi']);
  const bridge=new Set(['aobane','iwashiro','beninagi','suiheki','tengai','shirotae','kokuyo','okita','yukikaze']);
  // Soft reflections on enamel and metal come from the windows, headliner and deck.
  function cabinReflections(renderer){
    const canvas=document.createElement('canvas');canvas.width=256;canvas.height=128;
    const g=canvas.getContext('2d'),ambient=g.createLinearGradient(0,0,0,128);
    ambient.addColorStop(0,'#7a8894');ambient.addColorStop(.43,'#52616a');
    ambient.addColorStop(.59,'#526067');ambient.addColorStop(1,'#202b30');
    g.fillStyle=ambient;g.fillRect(0,0,256,128);
    for(let i=0;i<4;i++){
      const x=16+i*61;g.fillStyle=i===1?'#e3c39d':'#cddde3';g.fillRect(x,34,40,24);
      g.fillStyle='#f2ddba';g.fillRect(x+4,18,20,3);
    }
    const env=new T.CanvasTexture(canvas);env.colorSpace=T.SRGBColorSpace;env.mapping=T.EquirectangularReflectionMapping;
    const filter=new T.PMREMGenerator(renderer),target=filter.fromEquirectangular(env);scene.environment=target.texture;
    env.dispose();filter.dispose();
  }
  const pane=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,
    vertexShader:`varying vec2 paneUV;varying vec3 eye,n;void main(){
      paneUV=uv;vec4 p=modelViewMatrix*vec4(position,1.);eye=-p.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*p;}`,
    fragmentShader:`varying vec2 paneUV;varying vec3 eye,n;void main(){
      float incidence=abs(dot(normalize(eye),normalize(n)));
      float edge=1.-smoothstep(0.,.052,min(min(paneUV.x,1.-paneUV.x),min(paneUV.y,1.-paneUV.y)));
      float glint=exp(-pow((paneUV.y+.16*paneUV.x-.065)*26.,2.));
      gl_FragColor=vec4(mix(vec3(.22,.40,.45),vec3(.68,.77,.70),glint),.018+.05*edge+.040*glint+.045*pow(1.-incidence,2.));}`});
  const cabinLight=new T.HemisphereLight(0xe6f0fa,0x68747b,1.37);
  const sun=new T.DirectionalLight(0xffe5c7,2.55);sun.position.set(-1.6,1.45,-4.0);
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-3.3,right:3.3,top:2.9,bottom:-2.9,near:.1,far:10});
  sun.shadow.bias=-.00015;sun.shadow.normalBias=.002;sun.shadow.autoUpdate=false;
  const fill=new T.DirectionalLight(0xa8d9e9,.97);fill.position.set(2,.4,.8);scene.add(cabinLight,sun,fill);
  const bounce=new T.DirectionalLight(0xffe4c8,.83);bounce.position.set(-.1,.5,1.8);scene.add(bounce);

  function mesh(parent,geo,mat,x=0,y=0,z=0){
    const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m;
  }
  function group(parent,x=0,y=0,z=0){
    const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
  }
  // Chamfered equipment cases have a narrow rolled lip and a flat metal face.
  function caseShape(w,h,d,c){
    c=Math.min(c,w*.28,h*.28);
    const x=w/2,y=h/2,shape=new T.Shape();
    const corners=[[-x+c,-y],[x-c,-y],[x,-y+c],[x,y-c],[x-c,y],[-x+c,y],[-x,y-c],[-x,-y+c]];
    corners.forEach(([a,b],i)=>i?shape.lineTo(a,b):shape.moveTo(a,b));shape.closePath();
    const bevel=Math.min(.006,c*.25,d*.18);
    return new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:1,curveSegments:1}).translate(0,0,-d/2);
  }
  function plate(p,mat,x,y,z,w,h,d,c=.025){return mesh(p,caseShape(w,h,d,c),mat,x,y,z);}
  function block(p,mat,x,y,z,w,h,d){return mesh(p,new T.BoxGeometry(w,h,d),mat,x,y,z);}
  function beam(p,mat,a,b,w,d=w){
    const start=new T.Vector3(...a),end=new T.Vector3(...b),axis=end.clone().sub(start);
    const m=plate(p,mat,0,0,0,w,axis.length(),d,w*.16);
    m.position.copy(start).lerp(end,.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());return m;
  }
  function round(p,mat,x,y,z,r,depth,sides=16){
    return mesh(p,new T.CylinderGeometry(r,r,depth,sides).rotateX(Math.PI/2),mat,x,y,z);
  }
  function skin(p,mat,points){
    const coords=[];
    for(let i=1;i<points.length-1;i++)coords.push(...points[0],...points[i],...points[i+1]);
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));geo.computeVertexNormals();return mesh(p,geo,mat);
  }
  function screw(p,x,y,z){
    round(p,fastener,x,y,z,.010,.006,8);
    const slot=block(p,black,x,y,z+.0034,.010,.002,.001);slot.rotation.z=.69;
  }
  // Bake non-moving parts into one mesh per finish so the fasteners, mouldings and vents
  // do not each add a draw call. Console textures keep their own UVs.
  function batch(root){
    root.updateWorldMatrix(true,true);
    const inverse=root.matrixWorld.clone().invert(),sets=new Map();
    root.traverse(m=>{
      if(!m.isMesh)return;
      let dst=sets.get(m.material);
      if(!dst){dst={position:[],normal:[],uv:[]};sets.set(m.material,dst);}
      const source=m.geometry,geo=source.index?source.toNonIndexed():source;
      geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,m.matrixWorld));
      for(const key of ['position','normal','uv']){
        const attr=geo.attributes[key];
        if(attr)for(const n of attr.array)dst[key].push(n);
        else for(let i=0;i<geo.attributes.position.count*2;i++)dst.uv.push(0);
      }
      geo.dispose();if(geo!==source)source.dispose();
    });
    root.clear();
    for(const [mat,attrs] of sets){
      const geo=new T.BufferGeometry();
      for(const [key,values] of Object.entries(attrs))geo.setAttribute(key,new T.Float32BufferAttribute(values,key==='uv'?2:3));
      mesh(root,geo,mat);
    }
  }
  function monitor(p,x,y,z,w,h,skinMaterial){
    const cut=Math.min(.033,h*.14);
    plate(p,graphite,x,y,z,w,h,.075,cut);
    plate(p,rubber,x,y,z+.040,w-.028,h-.029,.022,cut*.72);
    mesh(p,new T.PlaneGeometry(w-.065,h-.052),skinMaterial,x,y,z+.062);
    for(const side of [-1,1])for(const edge of [-1,1])screw(p,x+side*(w/2-.018),y+edge*(h/2-.015),z+.043);
  }
  function vent(p,x,y,z,w,h){
    plate(p,black,x,y,z,w,h,.010,.009);
    for(let i=1;i<7;i++)block(p,fastener,x,y-h*.44+i*h*.11,z+.008,w*.87,.005,.009);
  }
  function keys(p,x,y,z,count){
    for(let i=0;i<count;i++){
      const xx=x+i*.049;
      plate(p,rubber,xx,y,z,.040,.033,.015,.004);
      block(p,i===0?greenLight:alloy,xx,y+.003,z+.009,.021,.003,.001);
    }
  }
  function dial(p,x,y,z){
    round(p,black,x,y,z,.037,.016);round(p,fastener,x,y,z+.016,.029,.025,12);
    block(p,whiteLight,x,y+.010,z+.030,.003,.015,.002);
  }
  function placard(label,sub){
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;
    const g=canvas.getContext('2d');g.fillStyle='#283032';g.fillRect(0,0,512,96);
    g.fillStyle='#eed0a0';g.font='bold 47px sans-serif';g.fillText(window.arcadeText(label),14,49);
    g.fillStyle='#c9d1c6';g.font='25px monospace';g.fillText(window.arcadeText(sub),17,81);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    return new T.MeshBasicMaterial({map});
  }
  const latchLabel=placard('CANOPY RELEASE','開放ハンドル');
  const cabinAir=placard('CABIN AIR','船内換気');
  function gauge(p,x,y,z,r,kind){
    const compass=kind==='heading',canvas=document.createElement('canvas');canvas.width=canvas.height=256;
    const g=canvas.getContext('2d');g.translate(128,128);
    g.fillStyle='#142327';g.fillRect(-128,-128,256,256);
    const start=compass?0:-Math.PI*.80,end=compass?Math.PI*2:Math.PI*.80,ticks=compass?72:40;
    for(let i=0;i<=ticks;i++){
      const a=start+(end-start)*i/ticks,major=i%(compass?6:10)===0;
      g.save();g.rotate(a);g.fillStyle=major?'#e2debd':'#94b5af';g.fillRect(-1.8,-113,3.6,major?16:8);g.restore();
      if(major&&(!compass||i<ticks)){
        const value=compass?String(i*5).padStart(3,'0'):Math.round(100*i/ticks);
        g.font='bold '+(compass?'19':'23')+'px monospace';g.fillStyle='#e0dec9';g.textAlign='center';g.textBaseline='middle';
        g.fillText(window.arcadeText(value),Math.sin(a)*79,-Math.cos(a)*79);
      }
    }
    g.fillStyle='#a8c2bb';g.font='bold 18px sans-serif';g.textAlign='center';g.fillText(window.arcadeText(compass?'方位':'積載 %'),0,40);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    round(p,black,x,y,z,r+.014,.038,40);round(p,alloy,x,y,z+.018,r+.006,.016,40);
    round(p,black,x,y,z+.032,r+.002,.013,40);
    mesh(p,new T.CircleGeometry(r,48),new T.MeshBasicMaterial({map}),x,y,z+.042);
    const pointer=group(p,x,y,z+.046);
    skin(pointer,amberLight,[[-r*.042,-r*.22,0],[r*.042,-r*.22,0],[0,r*.82,0]]);
    round(p,fastener,x,y,z+.051,r*.074,.009);
    return pointer;
  }
  function station(p,x,y,z,width,paint,kind,angle=0){
    const console=group(p,x,y,z);console.rotation.order='YXZ';console.rotation.set(-.33,angle,0);
    plate(console,rubber,0,-.058,-.066,width+.064,.458,.22,.075);
    plate(console,paint,0,-.025,0,width,.406,.12,.053);
    plate(console,black,0,.187,.026,width+.03,.038,.152,.014);
    const central=.64;
    monitor(console,0,.013,.080,central,.256,displays.main);
    keys(console,-.155,-.148,.085,6);dial(console,-.267,-.137,.08);dial(console,.264,-.137,.08);
    let pointer;
    if(width>1.28){
      for(const side of [-1,1]){
        const xx=side*(central/2+(width/2-central/2)*.50),wing=Math.min(.36,width/2-central/2-.04);
        if(kind==='freight'&&side>0){
          pointer=gauge(console,xx,.014,.082,.108,'load');
        }else if(kind==='bridge'&&side<0){
          pointer=gauge(console,xx,.012,.082,.112,'heading');
        }else if(kind==='bridge'){
          vent(console,xx,.072,.081,wing*.68,.073);
          for(let i=0;i<4;i++){
            const xx2=xx+(i-1.5)*.060;
            round(console,black,xx2,-.014,.085,.014,.015);
            round(console,i===3?amberLight:greenLight,xx2,-.014,.097,.009,.007);
            const toggle=plate(console,alloy,xx2,-.060,.095,.012,.031,.016,.004);toggle.rotation.x=.48;
          }
        }else monitor(console,xx,.008,.068,wing,.251,side<0?displays.scope:displays.drive);
        keys(console,xx-.074,-.146,.071,4);
      }
    }
    if(kind==='freight'){
      for(const sign of [-1,1])for(let i=0;i<3;i++){
        const mark=block(console,ochre,sign*(width/2-.045-i*.032),.187,.106,.016,.027,.002);mark.rotation.z=-.48;
      }
    }
    if(pointer){
      // Preserve the needle's local dial axis when batching the static console around it.
      p.updateWorldMatrix(true,true);p.attach(pointer);
    }
    return pointer;
  }
  function build(kind,forwardBridge){
    const rig=new T.Group(),fixed=group(rig),paint=colours[kind],wide=kind==='bridge',truck=kind==='freight';
    const front=wide?-2.32:truck?-1.48:-1.35;
    const lower=wide?1.98:truck?1.12:1.07,upper=wide?2.27:truck?1.13:.66;
    const belt=forwardBridge?-.94:wide?-.62:truck?-.52:-.48,header=wide?1.11:truck?.66:.56;
    const roofZ=front+(wide?.04:truck?.13:.23),rear=wide?2.35:1.18;
    const flank=wide?2.65:truck?1.36:1.18;
    const lowerCorners=[],upperCorners=[],windows=[];
    for(const side of [-1,1]){
      const p=[side*lower,belt,front],q=[side*upper,header,roofZ],
            backLow=[side*flank,belt+.03,rear],backHigh=[side*flank,header,rear];
      lowerCorners.push(p);upperCorners.push(q);
      windows.push([p,q,backHigh,backLow]);
      // Rubber glazing channels sit behind the coloured, bolted interior section of each post.
      beam(fixed,rubber,p,q,wide?.12:.086,wide?.15:.11);
      const inboard=vec=>[vec[0]-side*.018,vec[1],vec[2]+.034];
      beam(fixed,paint,inboard(p),inboard(q),wide?.076:.054,.064);
      beam(fixed,paint,p,backLow,wide?.12:.086,.12);
      beam(fixed,paint,q,backHigh,.115,.12);
      const sill=p.map((n,j)=>n+(backLow[j]-n)*.66),lintel=q.map((n,j)=>n+(backHigh[j]-n)*.70);
      windows.pop();windows.push([p,q,lintel,sill],[sill,lintel,backHigh,backLow]);
      beam(fixed,rubber,sill,lintel,.096,.095);beam(fixed,paint,inboard(sill),inboard(lintel),.065,.063);
      skin(fixed,paint,[p,backLow,[side*flank,-1.36,rear],[side*lower,-1.36,front]]);
      for(let i=0;i<3;i++){
        const v=.18+i*.32;
        const pos=p.map((n,j)=>n+(q[j]-n)*v);
        screw(fixed,pos[0]-side*.018,pos[1],pos[2]+.079);
      }
      const deck=group(fixed,side*(wide?1.89:truck?1.11:.99),belt-.17,.0);
      deck.rotation.y=-side*Math.PI/2;
      plate(deck,graphite,0,0,0,rear*.98,.27,.12);
      vent(deck,.10,0,.066,.35,.14);dial(deck,-.25,0,.072);
      // The latch sits on the sill and the liner overlaps its lower mounting flange.
      const fitting=group(fixed,side*(lower-.055),belt+.035,front+.28);fitting.rotation.y=-side*.67;
      plate(fitting,rubber,0,0,0,.205,.128,.054,.019);
      for(const end of [-1,1])round(fitting,alloy,end*.074,0,.037,.021,.038);
      beam(fitting,ochre,[-.074,.008,.063],[.074,.008,.063],.030,.033);
      if(!wide)mesh(fitting,new T.PlaneGeometry(.178,.034),latchLabel,0,-.048,.038);
      const foot=group(fixed,side*(flank-.105),belt-.31,.06);foot.rotation.y=-side*Math.PI/2;
      plate(foot,rubber,0,0,0,.71,.24,.028,.04);
      for(let j=0;j<9;j++)block(foot,graphite,-.295+j*.073,0,.023,.056,.157,.020);
      if(kind==='cabin'){
        // Paired overhead runners follow the swept canopy back to the pressure bulkhead.
        beam(fixed,alloy,[side*.66,header+.024,roofZ],[side*.82,header+.075,rear],.040,.046);
      }
    }
    const [a,b]=lowerCorners,[c,d]=upperCorners;
    const bridgePosts=forwardBridge?[-1.65,-.56,.56,1.65]:[-.91,.91];
    if(wide){
      const lowerEdges=[a,...bridgePosts.map(x=>[x,belt,front]),b];
      const upperEdges=[c,...bridgePosts.map(x=>[x*(forwardBridge?1.06:1.22),header,roofZ]),d];
      for(let i=0;i<lowerEdges.length-1;i++)windows.push([lowerEdges[i],lowerEdges[i+1],upperEdges[i+1],upperEdges[i]]);
    }else if(truck){
      const post=[lower*.47,belt,front],top=[upper*.60,header,roofZ];
      windows.push([a,post,top,c],[post,b,d,top]);beam(fixed,rubber,post,top,.050,.073);
      beam(fixed,alloy,[post[0],post[1],front+.044],[top[0],top[1],roofZ+.044],.018,.019);
    }else windows.push([a,b,d,c]);
    skin(fixed,graphite,[a,b,[lower,-1.40,front],[-lower,-1.40,front]]);
    skin(fixed,graphite,[c,d,[flank,header+.005,rear],[-flank,header+.005,rear]]);
    skin(fixed,rubber,[[-flank,-1.36,rear],[flank,-1.36,rear],[lower,-1.36,front],[-lower,-1.36,front]]);
    skin(fixed,paint,[[-flank,-1.36,rear],[flank,-1.36,rear],[flank,header,rear],[-flank,header,rear]]);
    beam(fixed,rubber,a,b,.102,.16);beam(fixed,paint,c,d,wide?.125:.092,.14);
    // Map lamps are recessed into the overhead frame.
    for(const side of [-1,1]){
      const box=group(fixed,side*upper*.59,header-.023,roofZ+.038);
      plate(box,graphite,0,0,0,.24,.055,.084,.015);block(box,whiteLight,0,-.018,.044,.162,.011,.006);
    }
    // Overhead console spans the centre of the pressure frame, with recessed map lights.
    const brow=group(fixed,0,header-.012,roofZ+.058);
    plate(brow,paint,0,0,0,wide?1.12:.64,.117,.101,.034);
    for(const side of [-1,1]){
      const xx=side*(wide?.40:.217);
      vent(brow,xx,.004,.057,.125,.060);
      const stripe=block(brow,whiteLight,xx,-.046,.055,.118,.009,.008);stripe.rotation.x=-.20;
    }
    mesh(brow,new T.PlaneGeometry(.168,.032),cabinAir,0,.014,.060);
    for(let j=0;j<3;j++)block(brow,j===0?greenLight:fastener,j*.027-.027,-.029,.060,.016,.008,.008);
    if(wide){
      // Additional stations and return windows read as a bridge when the pilot turns their head.
      for(const x of bridgePosts){
        const topX=x*(forwardBridge?1.06:1.22);
        beam(fixed,graphite,[x,belt,front],[topX,header,roofZ],forwardBridge?.041:.072,.095);
        beam(fixed,forwardBridge?ochre:fastener,[x,belt,front+.05],[topX,header,roofZ+.05],forwardBridge?.014:.027,.022);
      }
      for(const side of [-1,1]){
        const wing=group(fixed,side*1.42,-.46,-1.87);wing.rotation.set(-.28,-side*.16,0,'YXZ');
        plate(wing,paint,0,-.07,-.03,.91,.39,.24,.055);
        monitor(wing,-.11,0,.095,.36,.24,side<0?displays.scope:displays.drive);
        vent(wing,.24,0,.104,.17,.13);keys(wing,-.16,-.164,.107,5);
        // Short armrest and separate back pad on the watch officer's chair.
        const chair=group(fixed,side*1.50,-.64,-.88);
        plate(chair,rubber,0,.19,.18,.45,.57,.13,.07);
        plate(chair,graphite,0,-.06,-.06,.48,.13,.52,.04);
        plate(chair,handle,0,.57,.20,.29,.15,.11,.04);
        for(const edge of [-1,1])beam(chair,alloy,[edge*.075,.40,.19],[edge*.075,.55,.19],.020);
        const post=new T.CylinderGeometry(.074,.104,.47,18);mesh(chair,post,fastener,0,-.385,-.04);
        plate(chair,black,0,-.625,-.04,.42,.11,.42,.038);plate(chair,graphite,0,-.692,-.04,.50,.052,.51,.020);
        for(const edge of [-1,1]){
          plate(chair,handle,edge*.20,.22,.10,.064,.44,.12,.024);
          plate(chair,graphite,edge*.29,.13,-.07,.08,.073,.34,.027);
        }
      }
    }else if(truck){
      // Safety markings on the reinforced windscreen brackets of the working bridge.
      for(const side of [-1,1]){
        beam(fixed,alloy,[side*1.12,belt+.03,front+.22],[side*1.36,belt+.03,.44],.05,.055);
        const bracket=group(fixed,side*.83,header-.08,roofZ+.05);
        plate(bracket,ochre,0,0,0,.18,.086,.092,.014);
        for(let j=-1;j<2;j++){const stripe=block(bracket,graphite,j*.040,0,.050,.020,.078,.003);stripe.rotation.z=-.38;}
      }
    }
    // Acoustic liner panels and recessed strip lights follow the roof. The lateral conduit
    // runs along the pressure shell and is supported by clamps at each frame.
    for(const side of [-1,1]){
      const x=side*flank*.62;
      for(const z of [front*.50,.35,rear*.69]){
        const liner=group(fixed,x,header-.025,z);liner.rotation.x=Math.PI/2;
        plate(liner,graphite,0,0,0,flank*.50,.58,.042,.053);
        vent(liner,0,0,.034,flank*.31,.30);
      }
      for(const z of [-.20,rear*.56]){
        const lamp=group(fixed,side*flank*.89,header-.045,z);lamp.rotation.x=Math.PI/2;
        plate(lamp,black,0,0,0,.094,.44,.06,.025);
        plate(lamp,whiteLight,0,0,.034,.042,.344,.013,.011);
      }
      const wallX=side*(flank-.06);
      beam(fixed,fastener,[wallX,belt-.20,.18],[wallX,belt-.20,rear-.10],.027);
      for(const z of [.24,rear*.57,rear-.15])block(fixed,alloy,wallX,belt-.21,z,.043,.052,.027);
    }
    for(const poly of windows){
      // All faces carry UVs from sill to roof, including the bridge's split windscreen.
      const reordered=poly[0][1]<poly[1][1]?[poly[0],poly[3],poly[2],poly[1]]:poly;
      const g=skin(fixed,pane,reordered);g.geometry.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,0,1,1,0,1],2));
    }
    // Service plates and heel rails break up the deck under the consoles.
    for(let row=0;row<(wide?5:3);row++)for(let col=-1;col<=1;col++){
      const panel=group(fixed,col*(wide?.78:.56),-1.349,front+.64+row*(wide?.82:.71));panel.rotation.x=-Math.PI/2;
      const w=wide?.76:.55,h=wide?.805:.70;
      plate(panel,graphite,0,0,0,w,h,.014,.020);
      for(const side of [-1,1])screw(panel,side*(w*.5-.035),h*.5-.038,.010);
      for(let j=0;j<6;j++)block(panel,handle,(j-2.5)*.041,0,.011,.014,h*.58,.007);
    }
    // A sealed aft hatch and side padding remain visible at the limits of free look.
    const aft=group(fixed,0,-.15,rear-.012);aft.rotation.y=Math.PI;
    plate(aft,rubber,0,0,0,.83,1.57,.072,.14);plate(aft,paint,0,0,.046,.74,1.46,.060,.11);
    vent(aft,0,.21,.083,.35,.18);beam(aft,ochre,[.23,-.20,.14],[.23,.035,.14],.039);
    // The glare shield and its pedestal join the lower fuselage; the panel is inclined towards the eye.
    const deskZ=wide?-1.44:truck?-1.25:-1.16,deskY=forwardBridge?-.64:wide?-.54:truck?-.48:-.45,deskW=wide?1.68:truck?1.52:1.43;
    skin(fixed,rubber,[a,b,[deskW*.52,deskY+.17,deskZ-.09],[-deskW*.52,deskY+.17,deskZ-.09]]);
    plate(fixed,graphite,0,deskY-.40,deskZ-.02,deskW*.81,.65,.40,.09);
    const pointer=station(fixed,0,deskY,deskZ,deskW,paint,kind);
    let needleAngle=0;
    if(pointer){rig.attach(pointer);needleAngle=pointer.rotation.z;}
    // Raised switch guards and inset rail on the lip of the instrument housing.
    for(const side of [-1,1]){
      const rail=group(fixed,side*(deskW*.5-.090),deskY+.15,deskZ+.03);
      for(const end of [-1,1])beam(rail,fastener,[end*.046,0,0],[end*.046,.027,.025],.011);
      beam(rail,alloy,[-.046,.027,.025],[.046,.027,.025],.011);
    }
    for(const side of [-1,1]){
      const xx=side<0?(wide?-.50:-.43):wide?.63:.40,zz=wide?-.81:-.62;
      plate(fixed,graphite,xx,-.913,zz,.265,.73,.36,.038);
      const rail=group(fixed,xx,-.55,zz);rail.rotation.x=-.57;
      plate(rail,graphite,0,0,0,.27,.34,.19,.048);plate(rail,paint,0,0,.09,.245,.30,.03,.037);
      vent(rail,0,-.088,.111,.13,.064);
    }
    const lever=group(rig,wide?-.50:-.43,wide?-.53:-.50,wide?-.83:-.64);
    for(const side of [-1,1]){
      beam(lever,alloy,[side*.035,0,0],[side*.035,.153,-.029],.018,.021);
    }
    const grip=round(lever,handle,0,.159,-.029,.035,.136,16);grip.rotation.y=Math.PI/2;
    for(const s of [-1,1]){const cap=round(lever,ochre,s*.071,.159,-.029,.032,.008);cap.rotation.y=Math.PI/2;}
    const cx=wide?0:.40,cy=wide?-.58:-.51,cz=wide?-.80:-.66;
    if(wide){
      plate(fixed,graphite,0,-.99,cz,.20,.65,.27,.037);
      plate(fixed,paint,0,-.664,cz,.23,.15,.25,.038);
    }
    for(let i=0;i<3;i++){
      const r=.095-i*.014;mesh(fixed,new T.CylinderGeometry(r*.91,r,.023,16),rubber,cx,cy-.047+i*.018,cz);
    }
    const control=group(rig,cx,cy,cz);
    round(control,black,0,0,0,.083,.06);
    if(wide||truck){
      const y=.175;beam(control,alloy,[0,0,0],[0,y,-.036],.036);
      beam(control,graphite,[-.14,y,-.035],[.14,y,-.035],.034);
      for(const side of [-1,1]){
        beam(control,handle,[side*.14,y-.025,-.029],[side*.15,y+.075,-.007],.046);
        round(control,fastener,side*.14,y,-.010,.017,.011);
      }
    }else{
      beam(control,fastener,[0,0,0],[0,.14,-.040],.029);
      const grip=plate(control,handle,0,.171,-.038,.079,.119,.074,.025);grip.rotation.x=-.24;
      plate(control,graphite,0,.218,-.020,.087,.057,.046,.013);
      round(control,ochre,.020,.222,.007,.012,.010);
    }
    batch(fixed);batch(lever);batch(control);
    fixed.traverse(m=>{if(m.isMesh&&m.material!==pane){m.castShadow=true;m.receiveShadow=true;}});
    for(const movable of [lever,control])movable.traverse(m=>{if(m.isMesh)m.receiveShadow=true;});
    rig.visible=false;scene.add(rig);
    const browY=deskY+.18;
    const desk=[[-deskW*.52,-1.36,deskZ],[deskW*.52,-1.36,deskZ],[deskW*.52,browY,deskZ],[-deskW*.52,browY,deskZ]];
    const vectors=poly=>poly.map(v=>new T.Vector3(...v));
    return {rig,lever,control,pointer,needleAngle,windows:windows.map(vectors),desk:vectors(desk)};
  }
  let current=null,previousHeading=0,previousTime=-1,steer=0;
  function draw(renderer,game,flight,pose,yaw,pitch,w,h,time,contacts){
    const model=game.ship.model,kind=bridge.has(model)?'bridge':freight.has(model)?'freight':'cabin';
    if(!scene.environment)cabinReflections(renderer);
    const cabin=model==='beninagi'?'flagship':kind;
    if(!interiors.has(cabin))interiors.set(cabin,build(kind,model==='beninagi'));
    const next=interiors.get(cabin),switching=current!==next;
    if(switching){if(current)current.rig.visible=false;current=next;current.rig.visible=true;sun.shadow.needsUpdate=true;}
    const dt=time-previousTime,delta=pose.heading-previousHeading;
    if(switching||dt<=0||dt>.3||flight.docked)steer=0;
    else{
      const rate=Math.atan2(Math.sin(delta),Math.cos(delta))/dt;
      steer+=(Math.max(-1,Math.min(1,rate/game.ship.turn))-steer)*(1-Math.exp(-dt*14));
    }
    previousTime=time;previousHeading=pose.heading;
    if(current.pointer){
      const value=kind==='bridge'?pose.heading:(Farline.used(game.s)/game.ship.capacity-.5)*Math.PI*1.6;
      // Rotate about the sloped dial face's own normal.
      current.pointer.rotation.z=current.needleAngle-value;
    }
    current.control.rotation.z=-steer*.31;
    current.lever.rotation.x=.15-flight.engineLoad*.67;
    displays.update(game,flight,pose,contacts,time);
    camera.aspect=w/h;camera.fov=helmFov(w,h);camera.updateProjectionMatrix();camera.rotation.set(pitch,-yaw,0);
    renderer.clearDepth();renderer.render(scene,camera);
  }
  const ray=new T.Raycaster();
  function covers(x,y,w,h){
    if(!current)return false;
    ray.setFromCamera({x:x*2/w-1,y:1-y*2/h},camera);
    return ray.intersectObject(current.rig,true).some(hit=>hit.object.material!==pane);
  }
  // Project the glazing through the same camera to keep exterior markers off the console and headliner.
  function pathFor(polygons,w,h){
    const path=new Path2D();
    for(const poly of polygons){
      const points=poly.map(p=>p.clone().applyMatrix4(camera.matrixWorldInverse)),visible=[];
      for(let i=0;i<points.length;i++){
        const a=points[i],b=points[(i+1)%points.length],front=a.z<=-camera.near;
        if(front)visible.push(a);
        if(front!==(b.z<=-camera.near))visible.push(a.clone().lerp(b,(-camera.near-a.z)/(b.z-a.z)));
      }
      if(visible.length<3)continue;
      visible.forEach((v,i)=>{
        v.applyMatrix4(camera.projectionMatrix);const x=(v.x+1)*w*.5,y=(1-v.y)*h*.5;
        if(i)path.lineTo(x,y);else path.moveTo(x,y);
      });path.closePath();
    }
    return path;
  }
  let lastMask='',aperture,deskMask;
  function mask(ctx,w,h){
    if(!current)return;
    const key=[current.rig.id,w,h,camera.rotation.x,camera.rotation.y].join('/');
    if(key!==lastMask){
      aperture=pathFor(current.windows,w,h);deskMask=pathFor([current.desk],w,h);lastMask=key;
    }
    ctx.save();ctx.fillStyle='#fff';ctx.globalCompositeOperation='destination-in';ctx.fill(aperture);
    ctx.globalCompositeOperation='destination-out';ctx.fill(deskMask);ctx.restore();
  }
  return {draw,covers,mask};
}
function helmFov(width,height){
  return 64+14*Math.max(0,Math.min(1,(1.18-width/height)/.64));
}
