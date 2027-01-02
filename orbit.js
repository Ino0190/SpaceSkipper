'use strict';
// Render the distant orbital bodies separately so the flight camera retains precision near the ship.
function createOrbitalSky(T){
  const sky=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,10000);
  camera.position.z=3500;
  const sunlight=new T.Vector3(-.88,.37,.20).normalize();
  const rig=new T.Group();sky.add(rig);
  const uniforms={
    surface:{value:null},longitude:{value:0},sun:{value:sunlight},localSun:{value:new T.Vector3()},
    air:{value:new T.Color()},ringed:{value:0}
  };
  const vertexShader=`
    varying vec3 p;varying vec3 n;varying vec2 tex;
    void main(){p=position;n=normalMatrix*normal;tex=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `;
  const ringDensity=`
    float bands(float r){
      float t=(r-1.24)/.64;
      float edge=smoothstep(0.,.03,t)*(1.-smoothstep(.94,1.,t));
      float gap=smoothstep(.008,.026,abs(t-.69)) * (.5+.5*smoothstep(.002,.014,abs(t-.81)));
      return edge*gap*(.36+.28*sin(t*17.)+.17*cos(t*48.)+.13*sin(t*156.));
    }
  `;
  const globe=new T.Mesh(new T.SphereGeometry(1,80,48),new T.ShaderMaterial({uniforms,vertexShader,fragmentShader:`
    uniform sampler2D surface;uniform float longitude,ringed;
    uniform vec3 sun,localSun,air;varying vec3 p,n;varying vec2 tex;
    ${ringDensity}
    void main(){
      vec3 N=normalize(n);float light=dot(N,sun),mu=clamp(N.z,0.,1.);
      vec3 paint=texture2D(surface,vec2(fract(tex.x+longitude),tex.y)).rgb;
      float shade=1.;
      if(ringed>.5&&abs(localSun.y)>.002){
        float d=-p.y/localSun.y;
        if(d>0.)shade-=.67*bands(length((p+localSun*d).xz));
      }
      float day=smoothstep(-.12,.58,light);
      vec3 color=paint*(.014+day*shade*(.22+.67*max(light,0.)));
      color+=air*(.11+.54*day)*pow(1.-mu,3.2);
      gl_FragColor=vec4(color,1.);
      #include <colorspace_fragment>
    }`}));
  rig.add(globe);
  const atmosphere=new T.Mesh(globe.geometry,new T.ShaderMaterial({uniforms,vertexShader,side:T.BackSide,
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,fragmentShader:`
    uniform vec3 air,sun;varying vec3 n;
    void main(){
      vec3 N=normalize(n);float b=sqrt(max(0.,1.-N.z*N.z))*1.045;
      float haze=exp(-max(b-1.,0.)*115.)*(.14+.78*smoothstep(-.36,.68,dot(N,sun)));
      gl_FragColor=vec4(air,haze);
      #include <colorspace_fragment>
    }`}));
  atmosphere.scale.setScalar(1.045);rig.add(atmosphere);
  const ring=new T.Mesh(new T.RingGeometry(1.24,1.88,128,1).rotateX(-Math.PI/2),
    new T.ShaderMaterial({uniforms,vertexShader,transparent:true,side:T.DoubleSide,forceSinglePass:true,depthWrite:false,fragmentShader:`
      uniform vec3 localSun;varying vec3 p;
      ${ringDensity}
      void main(){
        float r=length(p.xz),d=dot(-p,localSun);
        float shade=d>0.?smoothstep(.97,1.03,length(p+d*localSun)):1.;
        float density=clamp(bands(r),0.,1.);
        vec3 color=mix(vec3(.26,.27,.31),vec3(.77,.64,.48),density)*(.10+.9*shade);
        gl_FragColor=vec4(color,density*.91);
        #include <colorspace_fragment>
      }`}));
  ring.renderOrder=1;rig.add(ring);
  const loader=new T.TextureLoader(),textures=new Map();
  const atmospheres=[0xe7a984,0x95e5f4,0xaca9bc,0x9aceff,0xc3b6ec,0xc3d5ff,0xec9f78,0xb5c398,0xa1dcff,0xa5e6cd,0xd6bb9b];
  const inverseRig=new T.Quaternion();
  let current=-1;
  function draw(renderer,flight,time,w,h,dock,focus,bearing,elevation,chase,lookHeading,lookPitch){
    if(current!==flight.system){
      current=flight.system;const id=Farline.ports[current].surface;
      if(!textures.has(id)){
        const tex=loader.load(FarlineSurfaces[id]);tex.colorSpace=T.SRGBColorSpace;
        tex.wrapS=T.RepeatWrapping;textures.set(id,tex);
      }
      uniforms.surface.value=textures.get(id);uniforms.air.value.setHex(atmospheres[Farline.ports[current].layout]);
      ring.visible=current===0||current===3;uniforms.ringed.value=Number(ring.visible);
      rig.rotation.set(.34+current*.025,0,.26-current*.038,'ZXY');
      uniforms.localSun.value.copy(sunlight).applyQuaternion(inverseRig.copy(rig.quaternion).invert());
    }
    let radius,px,py;
    if(dock){
      const portrait=w<h*.85,angle=bearing+.55;
      radius=portrait?w*.69:Math.min(w*.44,h*.74);
      px=w*(portrait?.74:.87)-Math.atan2(Math.sin(angle),Math.cos(angle))*w*.76;
      py=(portrait?h*.31+radius*.49:h*1.07)+(elevation-.55)*h*.51;
      if(focus){px+=w*.09;py+=h*.07;}
    }else if(chase){
      radius=h*.62;
      const delta=Farline.gates[current].heading-lookHeading-.30;
      px=w*(.5+.83*Math.atan2(Math.sin(delta),Math.cos(delta)));py=h*(.96+lookPitch*.78);
    }else{
      radius=Math.min(w,h)*.28;px=w*.76-flight.x*.10;py=h*.26-flight.y*.09;
    }
    rig.position.set(px-w/2,h/2-py,0);rig.scale.setScalar(radius);
    camera.left=-w/2;camera.right=w/2;camera.top=h/2;camera.bottom=-h/2;
    camera.position.z=Math.max(3500,radius*3);camera.far=camera.position.z+radius*3;camera.updateProjectionMatrix();
    uniforms.longitude.value=.12+current*.133+(time*.0008)%1;
    renderer.render(sky,camera);
  }
  return {draw,surface:uniforms.surface,longitude:uniforms.longitude};
}
