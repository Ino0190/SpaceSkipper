'use strict';
const FarlineMeshData=Object.create(null);
function createPortScene(canvas){
  if(!window.THREE)return null;
  const T=window.THREE, traffic=FarlineTraffic;
  let renderer;
  try{renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});}
  catch{return null;}
  if(!renderer.capabilities.isWebGL2&&!renderer.extensions.has('OES_standard_derivatives')){renderer.dispose();return null;}
  renderer.setClearColor(0,0);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene(),surveyCamera=new T.OrthographicCamera(-1,1,1,-1,.1,6000);
  const followCamera=new T.PerspectiveCamera(56,1,.8,6000),sky=createOrbitalSky(T);
  const eyeCamera=new T.PerspectiveCamera(64,1,.16,6000),helm=createFarlineHelm(T);
  let camera=surveyCamera;renderer.autoClear=false;
  const ambient=new T.HemisphereLight(0xc7def4,0x344768,.91);
  const sun=new T.DirectionalLight(0xffe5c6,2.74),rim=new T.DirectionalLight(0x7cc7ff,1.76);
  sun.position.set(-340,225,118);rim.position.set(150,90,-210);sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-248,right:248,top:248,bottom:-248,near:80,far:850});
  sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.00018;sun.shadow.normalBias=.055;
  scene.add(ambient,sun,rim);for(const light of [ambient,sun,rim])light.layers.enable(1);
  const finish=createHullFinish(T),metal=finish.material;
  const portFinish=FarlinePortFinish.create(T);
  portFinish.glow.scale.setScalar(traffic.stationScale);
  portFinish.glow.rotation.y=-traffic.stationHeading;scene.add(portFinish.glow);
  const foredeck=metal.clone(),glassFront={value:0};
  foredeck.onBeforeCompile=shader=>{
    metal.onBeforeCompile(shader);
    shader.uniforms.glassFront=glassFront;
    shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>',
      '#include <clipping_planes_fragment>\n if(hullPos.x < glassFront) discard;');
    shader.fragmentShader=shader.fragmentShader.replace('varying float finish;', 'uniform float glassFront; varying float finish;');
  };
  const enamel=new Set(['#cccbbd','#e9e5d4','#e8dcc6','#e5af4b','#90acac','#a7bdba','#776690','#99543f','#758b68','#a63843','#8d303c','#a65751','#c55755','#526474','#7e929e','#808a59','#a3aa76','#c84435']);
  const trims=new Set(['#d7753f','#8f4957','#427f92']);
  const library=new Map(),solids=new Map(),objects=new Map(),point=new T.Vector3();
  let lost=false,system=-1,mode='port',lastFlight='oblique',wasDocked=true,orbitYaw=.65,orbitPitch=.45,magnification=1.36,lookYaw=0,lookPitch=0,bearing=-.55,elevation=.55,w=0,h=0,zoom=1;
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;});
  canvas.addEventListener('webglcontextrestored',()=>{lost=false;});
  function request(id){
    if(library.has(id))return;
    library.set(id,null);
    const script=document.createElement('script');
    script.src='assets/solids/'+id+'.js';
    script.onload=()=>{
      const data=FarlineMeshData[id];delete FarlineMeshData[id];script.remove();
      if(!data)return;
      const bytes=Uint8Array.from(atob(data.buffer),c=>c.charCodeAt(0)),v=data.vertices;
      const coords=Float32Array.from(new Int16Array(bytes.buffer,0,3*v),n=>n/250);
      const positions=new T.BufferAttribute(coords,3),normals=new T.BufferAttribute(new Int8Array(bytes.buffer,6*v,3*v),3,true);
      const colourIndex=new Uint8Array(bytes.buffer,9*v,v),index=new T.BufferAttribute(new Uint16Array(bytes.buffer,10*v),1);
      library.set(id,{positions,normals,colourIndex,index,palette:data.palette,labels:data.labels});
    };
    script.onerror=()=>script.remove();
    document.head.append(script);
  }
  function geometry(id,paint){
    const key=id+'/'+paint;
    if(solids.has(key))return solids.get(key);
    const source=library.get(id);if(!source){request(id);return null;}
    const colours=source.palette.map(hex=>{
      if(id.startsWith('naval-')){
        if(paint!=='stock'&&hex==='#398e91')hex=paint==='indigo'?'#a08bdb':'#e1a35c';
      }else if(paint!=='stock'&&enamel.has(hex))hex=paint==='indigo'?'#556eae':'#bb5949';
      else if(paint!=='stock'&&trims.has(hex))hex=paint==='indigo'?'#a3d3da':'#ebc28c';
      return new T.Color(hex);
    });
    const types=source.palette.map((hex,i)=>source.labels?FarlinePortFinish.surface(source.labels[i],hex):finish.kind(id,hex));
    const kinds=new Uint8Array(source.colourIndex.length);
    const rgb=new Uint8Array(source.colourIndex.length*3);
    source.colourIndex.forEach((idx,i)=>{
      kinds[i]=types[idx];const c=colours[idx];rgb[3*i]=Math.round(c.r*255);rgb[3*i+1]=Math.round(c.g*255);rgb[3*i+2]=Math.round(c.b*255);
    });
    const geo=new T.BufferGeometry();geo.setIndex(source.index);geo.setAttribute('position',source.positions);
    geo.setAttribute('surfaceKind',new T.BufferAttribute(kinds,1));
    geo.setAttribute('normal',source.normals);geo.setAttribute('color',new T.BufferAttribute(rgb,3,true));geo.computeBoundingSphere();
    solids.set(key,geo);return geo;
  }
  const jetShape=new T.ConeGeometry(1,1,12,1,true);
  jetShape.translate(0,.5,0);jetShape.rotateZ(Math.PI/2);
  const jetSkin=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending,
    vertexShader:`varying float tail;void main(){tail=clamp(-position.x,0.,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying float tail;void main(){
      float hot=exp(-tail*5.);
      vec3 c=mix(vec3(.23,.43,1.),vec3(.76,1.,1.),hot);
      gl_FragColor=vec4(c,(1.-tail)*(.34+.61*hot+.12*cos(tail*21.)));
    }`});
  function place(key,id,paint,pose,height,thrust,time,contact=null){
    const geo=geometry(id,paint);if(!geo)return false;
    let mesh=objects.get(key);
    if(!mesh){
      mesh=new T.Mesh(geo,key==='port'?portFinish.material:metal);mesh.castShadow=mesh.receiveShadow=true;objects.set(key,mesh);scene.add(mesh);
    }
    if(mesh.userData.geometryId!==id){
      mesh.clear();
      for(const [x,z,y=0,radius=.95] of FarlineModels[id].mouths){
        const flame=new T.Mesh(jetShape,jetSkin);
        flame.position.set(x,y,z);flame.userData.aperture=radius*.75;mesh.add(flame);
      }
      if(key==='self')mesh.traverse(part=>part.layers.enable(1));
      mesh.userData.geometryId=id;
    }
    mesh.geometry=geo;mesh.userData.contact=contact;

    mesh.scale.setScalar(traffic.stationScale*(key==='port'?1:Farline.hullScale));mesh.position.set(pose.x,height,pose.z);mesh.rotation.y=-pose.heading;
    mesh.children.forEach((jet,i)=>{
      jet.visible=thrust>.025;
      if(jet.visible){
        const r=jet.userData.aperture;
        jet.scale.set(r*((id.includes('-e')?9.5:7.5)+.30*Math.sin(time*12+i))*thrust,r,r);
      }
    });
    return true;
  }
  // The ship lights and approach beacons share one transparent draw call.
  const maxLights=160,positions=new Float32Array(maxLights*3),colours=new Float32Array(maxLights*3),sizes=new Float32Array(maxLights);
  const lightGeo=new T.BufferGeometry();
  lightGeo.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));
  lightGeo.setAttribute('color',new T.BufferAttribute(colours,3).setUsage(T.DynamicDrawUsage));
  lightGeo.setAttribute('size',new T.BufferAttribute(sizes,1).setUsage(T.DynamicDrawUsage));
  const lightInk=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{pixels:{value:1},focal:{value:0}},vertexShader:`
      attribute float size;attribute vec3 color;uniform float pixels,focal;varying vec3 tint;
      void main(){tint=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        float scale=focal>0.?focal/max(1.,gl_Position.w):pixels;gl_PointSize=clamp(size*scale,2.,46.);}`,
    fragmentShader:`varying vec3 tint;
      void main(){float r=2.*length(gl_PointCoord-vec2(.5));if(r>1.)discard;
        float glow=pow(1.-r,2.25);
        gl_FragColor=vec4(mix(tint,vec3(1.),.62*(1.-smoothstep(.03,.25,r))),glow);}`});
  const lights=new T.Points(lightGeo,lightInk);lights.frustumCulled=false;lights.renderOrder=2;scene.add(lights);
  let count=0;
  function light(x,y,z,colour,size){
    positions[count*3]=x;positions[count*3+1]=y;positions[count*3+2]=z;
    colours.set(colour,count*3);sizes[count++]=size;
  }
  const red=[1,.13,.055],green=[.13,.97,.55],blue=[.21,.68,1],warm=[1,.65,.24],white=[.83,1,.96];
  function runningLights(mesh,ship,time,thrust,phase){
    const model=FarlineModels[ship.geometry],extent=model.size;
    function lamp(x,y,z,colour,size){
      point.set(x,y,z).multiplyScalar(mesh.scale.x).applyQuaternion(mesh.quaternion).add(mesh.position);
      light(point.x,point.y,point.z,colour,size*Farline.hullScale);
    }
    // Centre each engine glow on the open end of the nozzle.
    if(thrust)for(const [x,z,y=0,r=.95] of model.mouths)lamp(x-r*.42,y,z,blue,(7.5+.6*Math.sin(time*12+phase))*Math.sqrt(r*thrust));
    for(const side of [-1,1])lamp(-extent[0]*.22,extent[1]*.13,side*extent[2]*.46,side<0?red:green,4.8);
    const pulse=Math.pow(.5+.5*Math.cos(time*2.6+phase),10);
    lamp(-extent[0]*.28,extent[1]*.54,0,white,3+5*pulse);
  }
  function approachLights(system,time,inbound){
    const berth=traffic.mooring(system),c=Math.cos(berth.heading),s=Math.sin(berth.heading);
    for(let i=0;i<5;i++){
      const depth=32+i*14;
      const pulse=.5+.5*Math.cos(time*2.5+(inbound?i:-i)*1.05);
      for(const side of [-1,1]){
        const offset=side*24;
        light(berth.x+depth*c-offset*s,-3,berth.z+depth*s+offset*c,inbound?green:warm,3.8+4*pulse);
      }
    }
  }
  // A rail-mounted hoist works the quay alongside the traffic lane. Units here are CAD metres.
  const hoist=new T.Group(),carriage=new T.Group(),sling=new T.Group(),cratePaint=new T.MeshStandardMaterial({roughness:.76});
  const steel=new T.MeshStandardMaterial({color:0x576875,roughness:.60,metalness:.36});
  const yellow=new T.MeshStandardMaterial({color:0xe6a353,roughness:.54,metalness:.24});
  const box=new T.BoxGeometry(1,1,1);
  function boxes(parent,material,placements){
    const batch=new T.InstancedMesh(box,material,placements.length),part=new T.Object3D();
    placements.forEach(([x,y,z,length,height,width],i)=>{
      part.position.set(x,y,z);part.scale.set(length,height,width);part.updateMatrix();
      batch.setMatrixAt(i,part.matrix);
    });
    batch.castShadow=true;batch.receiveShadow=true;parent.add(batch);
  }
  boxes(hoist,steel,[[-12.5,1.85,0,25,.7,6.2],[-23,5,-2.3,.8,6.6,.8],[-2,5,-2.3,.8,6.6,.8],
    [-23,8.5,0,.8,.75,5.5],[-2,8.5,0,.8,.75,5.5]]);
  boxes(hoist,yellow,[[-12.5,9.0,0,24,.95,.85],[-12.5,10.6,0,24,.38,.48]]);
  const lattice=new T.InstancedMesh(box,yellow,12),brace=new T.Object3D();
  for(let i=0;i<12;i++){
    brace.position.set(-23.5+2*i,9.82,0);brace.rotation.z=(i%2?-1:1)*Math.atan2(1.6,2);
    brace.scale.set(Math.hypot(1.6,2),.24,.34);brace.updateMatrix();lattice.setMatrixAt(i,brace.matrix);
  }
  lattice.castShadow=true;hoist.add(lattice);
  boxes(carriage,yellow,[[0,8.15,1.03,1.85,1.25,1.25]]);
  boxes(carriage,steel,[[0,8.34,1.68,1.52,.55,.08]]);
  boxes(carriage,steel,[[0,8.9,0,2.55,1.5,1.55]]);
  const cable=new T.Mesh(box,steel);carriage.add(cable);
  const {length:crateLength,width:crateWidth,height:crateHeight}=FarlineModels.kamome.container;
  boxes(sling,cratePaint,[[0,crateHeight/2,0,crateLength,crateHeight,crateWidth]]);
  for(const x of [-.36,.36]){
    boxes(sling,yellow,[[x*crateLength,crateHeight*.51,0,.10,crateHeight*1.02,crateWidth+.03]]);
  }
  const liftingBar=crateHeight*1.02+.14;
  boxes(sling,yellow,[[0,liftingBar-.07,0,crateLength*.82,.14,.24]]);
  sling.scale.setScalar(Farline.hullScale);
  carriage.add(sling);hoist.add(carriage);hoist.scale.setScalar(traffic.stationScale);scene.add(hoist);
  // The berth identifier is fixed to the crane gantry, so it can be read on either approach.
  const signCanvas=document.createElement('canvas');signCanvas.width=512;signCanvas.height=96;
  const signTexture=new T.CanvasTexture(signCanvas);signTexture.colorSpace=T.SRGBColorSpace;
  signTexture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  const signInk=new T.MeshBasicMaterial({map:signTexture}),signFace=new T.PlaneGeometry(14.2,2.6);
  boxes(hoist,steel,[[-12.5,7.46,-2.3,14.6,2.92,.32]]);
  for(const side of [-1,1]){
    const face=new T.Mesh(signFace,signInk);face.position.set(-12.5,7.46,-2.3+side*.18);
    face.rotation.y=side>0?0:Math.PI;hoist.add(face);
  }
  function berthSign(port){
    const ctx=signCanvas.getContext('2d');
    ctx.fillStyle='#15232b';ctx.fillRect(0,0,512,96);
    ctx.fillStyle='#efaf6a';ctx.fillRect(0,0,11,96);ctx.fillRect(18,0,4,96);
    ctx.fillStyle='#d5f3eb';ctx.font='bold 57px monospace';ctx.textBaseline='middle';
    ctx.fillText(port.en,39,51);
    ctx.fillStyle='#9dc8c7';ctx.textAlign='right';ctx.font='bold 42px monospace';
    ctx.fillText('01',486,51);ctx.textAlign='left';signTexture.needsUpdate=true;
  }
  function moveHoist(system,time){
    const base=traffic.mooring(system),state=traffic.freightLift(system,time);
    const offset=state.side*traffic.stationScale;
    hoist.position.set(base.x-Math.sin(base.heading)*offset,0,base.z+Math.cos(base.heading)*offset);
    hoist.rotation.y=-base.heading;carriage.position.x=state.x;
    sling.position.y=2.2+state.height;
    const hook=sling.position.y+liftingBar*Farline.hullScale;
    cable.scale.set(.13,8.2-hook,.13);cable.position.y=(8.2+hook)/2;
  }
  // The same ring serves every route from the current system.
  const gateParts=new Map();
  function gatePiece(material,geometry){
    const vertices=geometry.index?geometry.toNonIndexed():geometry;
    if(!gateParts.has(material))gateParts.set(material,{position:[],normal:[]});
    const part=gateParts.get(material);
    for(const field of ['position','normal'])part[field].push(...vertices.attributes[field].array);
    vertices.dispose();if(vertices!==geometry)geometry.dispose();
  }
  function ringSection(material,start,end,inner,outer,z,depth){
    const path=new T.Shape();
    path.absarc(0,0,outer,start,end,false);
    path.absarc(0,0,inner,end,start,true);path.closePath();
    const bevel=material==='lamp'||material==='coil'?.10:.32;
    const geo=new T.ExtrudeGeometry(path,{depth,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,curveSegments:12});
    gatePiece(material,geo.translate(0,0,z));
  }
  const opening=Farline.gates[0].radius;
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,b=a+Math.PI/6;
    ringSection('frame',a,b,opening+1,opening+9,-5,10);
    ringSection('plate',a+.025,b-.025,opening+3,opening+(i%3?12:16),-7,14);
    ringSection('rim',a+.04,b-.04,opening,opening+2,-8,16);
    // Paired coil housings bridge the front and rear faces of each powered segment.
    for(const z of [-12,9]){
      ringSection('coil',a+.07,b-.07,opening+3.2,opening+5.1,z,3);
      ringSection('rim',a+.075,b-.075,opening+5.4,opening+6.5,z-.4,3.8);
    }
    for(const t of [a+.07,b-.07]){
      const radius=opening+5;
      gatePiece('frame',new T.BoxGeometry(7,2.7,26).rotateZ(t).translate(radius*Math.cos(t),radius*Math.sin(t),0));
    }
    if(i%3===0){
      ringSection('copper',a+.13,b-.13,opening+5,opening+18,-10,20);
      ringSection('lamp',a+.14,b-.14,opening+8,opening+13,-10.5,21);
    }
    ringSection('frame',a+.03,b-.03,opening-.3,opening+1,-8.5,17);
    for(const z of [-6,5])
      ringSection('lamp',a+.065,b-.065,opening-.65,opening+.1,z,1.25);
    for(let j=0;j<4;j++){
      const t=a+.092+j*.102,r=opening+6;
      gatePiece('rim',new T.BoxGeometry(2.2,1.15,2).rotateZ(t).translate(r*Math.cos(t),r*Math.sin(t),12));
    }
  }
  for(const side of [-1,1])for(const z of [-80,-54,-30]){
    gatePiece('frame',new T.BoxGeometry(3.2,2.6,9).translate(side*28,-14,z));
    gatePiece('lamp',new T.BoxGeometry(2,.6,5).translate(side*28,-12.45,z));
  }
  const gateGeometry=new Map();
  for(const [name,attributes] of gateParts){
    const geo=new T.BufferGeometry();
    for(const [key,value] of Object.entries(attributes))geo.setAttribute(key,new T.Float32BufferAttribute(value,3));
    gateGeometry.set(name,geo);
  }
  const gateCoats={frame:new T.MeshStandardMaterial({color:0x485762,metalness:.45,roughness:.61}),
    plate:new T.MeshStandardMaterial({color:0xc4c9c5,metalness:.34,roughness:.54}),
    copper:new T.MeshStandardMaterial({color:0xc47e4c,metalness:.34,roughness:.49}),
    rim:new T.MeshStandardMaterial({color:0x435b65,metalness:.4,roughness:.5}),
    coil:new T.MeshBasicMaterial({color:0x68e1ed}),lamp:new T.MeshBasicMaterial({color:0x4f8290})};
  // Coordinates stay on the gate when it is reoriented in another system.
  for(const [name,coat] of Object.entries(gateCoats)){
    const emitting=name==='lamp'||name==='coil';
    coat.extensions={derivatives:true};
    coat.customProgramCacheKey=()=>emitting?'gate-strips':'gate-alloy';
    coat.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
        varying vec3 ringPoint;`).replace('#include <begin_vertex>',`#include <begin_vertex>
        ringPoint=position;`);
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
        varying vec3 ringPoint;
        float seam(float coord,float width){
          float aa=max(.001,fwidth(coord));
          return 1.-smoothstep(width-aa*.5,width+aa*.5,abs(fract(coord+.5)-.5));
        }`).replace('#include <color_fragment>',`#include <color_fragment>
          float arc=atan(ringPoint.y,ringPoint.x)/6.2831853;
          float radius=length(ringPoint.xy);
          ${emitting?`
            float split=seam(arc*192.,.054);
            diffuseColor.rgb*=mix(vec3(.80,1.,1.),vec3(.10,.18,.21),.85*split);
          `:`
            float turn=fract(arc*12.);
            float join=max(seam(arc*48.,.014),.55*seam(radius/5.+.2,.012));
            vec2 bolt=vec2((fract(arc*48.+.5)-.5)*7.5,mod(radius+.6,4.1)-2.05);
            float d=length(bolt);float aa=max(.025,fwidth(d));
            float recess=1.-smoothstep(.26-aa,.26+aa,d);
            float head=1.-smoothstep(.14-aa,.14+aa,d);
            diffuseColor.rgb*=.94+.06*cos(turn*25.)-.49*join-.62*recess+.55*head;
          `}`);
    };
  }
  const gateGroup=new T.Group();gateGroup.name='warp-gate';
  for(const [key,geo] of gateGeometry){
    gateGroup.add(new T.Mesh(geo,gateCoats[key]));
  }
  // The field stays at the gate. Its centre clears when the route is inactive.
  const fieldInk=new T.ShaderMaterial({uniforms:{time:{value:0},charge:{value:0},armed:{value:0}},
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 disk;void main(){disk=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 disk;uniform float time,charge,armed;
      void main(){
        float r=length(disk),a=atan(disk.y,disk.x);
        float edge=exp(-abs(1.-r)*8.);
        float line=.5+.5*cos((1.-r)*95.+sin(a*7.+time)*1.3-time*2.);
        float spokes=pow(.5+.5*cos(a*12.-time*.65),7.);
        float intensity=.08+.28*armed+.35*charge;
        float glow=edge*(.23+.62*line*line+.31*spokes)+charge*pow(.5+.5*cos(r*35.-time*8.),5.)*.43;
        gl_FragColor=vec4(mix(vec3(.10,.52,.95),vec3(.54,1.,.93),line*edge),intensity*glow);
      }`});
  gateGroup.add(new T.Mesh(new T.CircleGeometry(opening,96),fieldInk));
  const streams=[];
  for(let i=0;i<60;i++){
    const a=i*2.399963,r=opening*(.43+.54*((i*29)%59)/59),z=133*((i*19)%59)/59;
    streams.push(Math.cos(a)*r,Math.sin(a)*r,z,Math.cos(a)*r,Math.sin(a)*r,z+4+i%9);
  }
  const streamGeo=new T.BufferGeometry();streamGeo.setAttribute('position',new T.Float32BufferAttribute(streams,3));
  const streamInk=new T.LineBasicMaterial({color:0x93e4ff,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  const wake=new T.LineSegments(streamGeo,streamInk);gateGroup.add(wake);
  scene.add(gateGroup);
  function project(x,z,y=0){
    point.set(x,y,z).applyMatrix4(camera.matrixWorldInverse);
    const pixels=camera.isPerspectiveCamera?h/(2*Math.tan(camera.fov*Math.PI/360)*Math.max(1,-point.z)):zoom;
    point.applyMatrix4(camera.projectionMatrix);
    return {x:(point.x+1)*w/2,y:(1-point.y)*h/2,visible:point.z>=-1&&point.z<=1,pixels};
  }
  function playerBounds(){
    const mesh=objects.get('self'),geo=mesh.geometry;
    if(!geo.boundingBox)geo.computeBoundingBox();
    const {min,max}=geo.boundingBox;
    let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
    for(let i=0;i<8;i++){
      point.set(i&1?max.x:min.x,i&2?max.y:min.y,i&4?max.z:min.z).applyMatrix4(mesh.matrixWorld).project(camera);
      const x=(1+point.x)*w/2,y=(1-point.y)*h/2;
      left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
    }
    return {left,right,top,bottom};
  }
  function render(game,time,thrust,width,height,scale){
    if(lost||width<=0||height<=0)return false;
    const f=game.flight,port=Farline.ports[f.system],contacts=traffic.contacts(f,time),fit=Farline.outfit(game.s);
    if(system!==f.system){
      for(const mesh of objects.values())scene.remove(mesh);
      const gate=Farline.gates[f.system];
      cratePaint.color.set(port.colour);berthSign(port);
      portFinish.configure(FarlineModels[port.id].stationLights||[]);
      gateGroup.position.set(gate.x,14,gate.y);gateGroup.rotation.y=Math.atan2(gate.dx,gate.dy);
      objects.clear();system=f.system;bearing=port.id==='vesper'?.98:-.55;elevation=.55;
    }
    if(wasDocked!==f.docked){
      if(f.docked)mode='port';else if(mode==='port')mode=lastFlight;
      wasDocked=f.docked;
    }
    const inspect=mode==='inspect',cockpit=mode==='helm',portrait=width<height*.85;
    if(w!==width||h!==height){
      w=width;h=height;renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.7));renderer.setSize(w,h,false);
    }
    const dock=f.docked,berth=traffic.playerBerth(system,game.ship),self=dock?berth:{x:f.x,z:f.y,heading:f.heading};
    count=0;
    let complete=place('port',port.id,'stock',{x:0,z:0,heading:traffic.stationHeading},0,false,time);
    const selfHeight=dock?(berth.height??2):f.height;
    complete=place('self',game.ship.geometry,fit.paint,self,selfHeight,!dock&&thrust,time)&&complete;
    for(const [key,mesh] of objects){
      if(mesh.userData.contact&&!contacts.includes(mesh.userData.contact)){
        scene.remove(mesh);objects.delete(key);
      }
    }
    let inbound=false;
    for(const c of contacts){
      const p=traffic.pose(c,time,f);
      inbound ||= traffic.inbound(p.status);
      const ready=place(c.id,c.ship.geometry,c.ship.paint,p,p.height,p.thrust,time,c);
      if(ready)runningLights(objects.get(c.id),c.ship,time,p.thrust,c.slot);
      complete=ready&&complete;
      if(c.ship.model==='tengai'){
        const tender=traffic.deckFlight(c,time,p,f);
        complete=place(c.id+'-tender',traffic.tenderShip.geometry,'stock',tender,tender.height,false,time,c)&&complete;
      }
    }
    if(!complete)return false;
    const ownMesh=objects.get('self');ownMesh.material=cockpit?foredeck:metal;
    if(cockpit)glassFront.value=FarlineHelmSeats[game.ship.model][3];
    if(!cockpit)runningLights(ownMesh,game.ship,time,!dock&&thrust,.6);
    approachLights(system,time,inbound);moveHoist(system,time);
    lightGeo.setDrawRange(0,count);
    for(const attr of Object.values(lightGeo.attributes))attr.needsUpdate=true;
    gateGroup.visible=!dock;
    const lamp=gateCoats.lamp.color;
    if(f.charge)lamp.setRGB(.68,1,.96);
    else if(f.target==='gate'&&f.gateTo!=null){
      const pulse=.1*Math.sin(time*3);lamp.setRGB(.24+pulse,.88+pulse,.81);
    }else lamp.setHex(0x4f8290);
    const powered=f.target==='gate'&&f.gateTo!=null;
    fieldInk.uniforms.time.value=time;fieldInk.uniforms.armed.value=Number(powered);
    const transit=f.charge?1-f.charge/Farline.jumpDuration:0;
    const primed=powered&&game.readiness();
    fieldInk.uniforms.charge.value=f.charge ? .22+.78*Math.sin(transit*Math.PI) : (primed ? .22 : 0);
    gateCoats.coil.color.setHex(f.charge?0xd3ffff:powered?0x79ecf8:0x3e7a91);
    wake.visible=!!f.charge;wake.position.z=f.jumpDirection*(-36+52*transit);
    wake.scale.z=f.jumpDirection*(.4+1.1*transit);streamInk.opacity=.72*Math.sin(transit*Math.PI);
    // Keep the flight plane aligned with the helm, even while switching elevation.
    let aimX=self.x,aimZ=self.z,aimY=selfHeight,screenX=.5,screenY=.54;
    const chase=mode==='chase';
    let yaw=0,pitch=mode==='top'?Math.PI*.4999:.88;
    if(inspect){
      if(!ownMesh.geometry.boundingSphere)ownMesh.geometry.computeBoundingSphere();
      const sphere=ownMesh.geometry.boundingSphere;
      point.copy(sphere.center).applyEuler(ownMesh.rotation).multiplyScalar(ownMesh.scale.x).add(ownMesh.position);
      aimX=point.x;aimY=point.y;aimZ=point.z;screenY=.49;
      yaw=orbitYaw-self.heading;pitch=orbitPitch;
      zoom=Math.min(w*.78,h*.67)*magnification/(2*sphere.radius*ownMesh.scale.x);
    }else if(dock&&!cockpit){
      yaw=bearing;pitch=elevation;
      zoom=Math.min(w*(portrait?.89:.56),h*(portrait?.49:.82))/(FarlineModels[port.id].span*traffic.stationScale);
      aimX=aimY=aimZ=0;screenX=portrait?.53:.73;screenY=portrait?.23:.46;
    }else zoom=scale*1.16;
    if(cockpit){
      camera=eyeCamera;camera.aspect=w/h;camera.fov=helmFov(w,h);
      point.fromArray(FarlineHelmSeats[game.ship.model]).multiplyScalar(ownMesh.scale.x).applyEuler(ownMesh.rotation).add(ownMesh.position);
      camera.position.copy(point);
      const a=self.heading+lookYaw,cp=Math.cos(lookPitch);
      camera.lookAt(point.x+Math.cos(a)*cp,point.y+Math.sin(lookPitch),point.z+Math.sin(a)*cp);
    }else if(chase){
      camera=followCamera;camera.clearViewOffset();camera.aspect=w/h;
      const aheadX=Math.cos(self.heading),aheadZ=Math.sin(self.heading);
      const length=FarlineModels[game.ship.geometry].size[0]*traffic.stationScale;
      const setback=length*(portrait?2.8:2.0),rise=length*.78;
      camera.position.set(aimX-aheadX*setback,aimY+rise,aimZ-aheadZ*setback);
      camera.lookAt(aimX+aheadX*length*.82,aimY+length*.34,aimZ+aheadZ*length*.82);
      zoom=h/(2*Math.tan(camera.fov*Math.PI/360)*Math.hypot(setback,rise));
    }else{
      camera=surveyCamera;
      const cos=Math.cos(pitch);
      camera.position.set(aimX+1300*Math.sin(yaw)*cos,aimY+1300*Math.sin(pitch),aimZ+1300*Math.cos(yaw)*cos);
      camera.lookAt(aimX,aimY,aimZ);
      camera.left=-w*screenX/zoom;camera.right=w*(1-screenX)/zoom;
      camera.top=h*screenY/zoom;camera.bottom=-h*(1-screenY)/zoom;
    }
    camera.layers.set(inspect?1:0);camera.updateProjectionMatrix();camera.updateMatrixWorld();
    lightInk.uniforms.pixels.value=zoom*renderer.getPixelRatio();
    lightInk.uniforms.focal.value=camera.isPerspectiveCamera?h*renderer.getPixelRatio()/(2*Math.tan(camera.fov*Math.PI/360)):0;
    portFinish.setTime(time);
    sun.castShadow=dock||(!inspect&&Math.hypot(f.x,f.y)<320);
    if(inspect){
      sun.position.set(-340,225,118);sun.color.setHex(0xffe5c6);rim.intensity=1.76;ambient.intensity=.91;
    }else{
      const azimuth=-1.29+.32*Math.sin(system*1.7);
      sun.position.set(350*Math.sin(azimuth),165+23*Math.cos(system),350*Math.cos(azimuth));
      sun.color.setHex(0xffdcac);rim.intensity=.90;ambient.intensity=.72;
    }
    renderer.clear();
    sky.draw(renderer,f,time,w,h,(dock&&!cockpit)||inspect,inspect,inspect?yaw:bearing,inspect?pitch:elevation,chase||cockpit,self.heading+lookYaw,cockpit?lookPitch:0);
    renderer.clearDepth();renderer.render(scene,camera);
    if(cockpit)helm.draw(renderer,game,f,self,lookYaw,lookPitch,w,h,time,objects);
    return true;
  }
  const ray=new T.Raycaster();
  function pick(x,y){
    if(mode==='helm'&&helm.covers(x,y,w,h))return null;
    ray.setFromCamera({x:2*x/w-1,y:1-2*y/h},camera);
    const meshes=[...objects.values()].filter(mesh=>mode!=='helm'||mesh!==objects.get('self'));
    const hit=ray.intersectObjects(meshes,false)[0];
    if(hit)return hit.object.userData.contact;
    // Small distant craft remain tappable even where a finger covers the entire silhouette.
    let closest=null,distance=20;
    for(const m of meshes){
      if(!m.userData.contact)continue;
      const p=project(m.position.x,m.position.z,m.position.y),d=Math.hypot(x-p.x,y-p.y);
      if(p.visible&&d<distance){closest=m;distance=d;}
    }
    if(!closest)return null;
    const pos=closest.position.clone().project(camera);
    ray.setFromCamera(pos,camera);
    return ray.intersectObjects(meshes,false)[0]?.object===closest?closest.userData.contact:null;
  }
  function selectMode(value){
    mode=value;
    if(['oblique','top','chase'].includes(mode))lastFlight=mode;
    if(mode==='helm')lookYaw=lookPitch=0;
  }
  function rotate(dx,dy){
    if(mode==='helm'){
      lookYaw=Math.max(-2.25,Math.min(2.25,lookYaw+dx*.007));
      lookPitch=Math.max(-.85,Math.min(1,lookPitch-dy*.006));
    }else if(mode==='inspect'){
      orbitYaw-=dx*.008;orbitPitch=Math.max(-1.54,Math.min(1.54,orbitPitch+dy*.008));
    }else if(mode==='port'){
      bearing-=dx*.008;elevation=Math.max(.11,Math.min(1.48,elevation+dy*.007));
    }
  }
  return {render,project,playerBounds,pick,rotate,selectMode,maskHelm:helm.mask,get zoom(){return zoom;},get mode(){return mode;},
    get helmPitch(){return lookPitch;},get chasing(){return mode==='chase';},get skyBearing(){return mode==='inspect'?orbitYaw:mode==='helm'?lookYaw:bearing+.55;},
    zoomBy(factor){magnification=Math.max(.56,Math.min(3.2,magnification*factor));},
    leave(dock){selectMode(dock?'port':lastFlight);}};
}
