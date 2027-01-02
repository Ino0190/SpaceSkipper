'use strict';
// CAD metres and part labels are shared by the in-game mesh and the pre-rendered views.
const FarlinePortFinish=(()=>{
  const kind={paint:0,steel:1,deck:2,window:3,dome:4,cell:5,ceramic:6,furnace:7,guide:8,beacon:9,flood:10,strip:11,lens:12,dish:13};
  function surface(name,hex){
    if(name.endsWith('作業投光面'))return hex==='#d1ecff'?kind.strip:kind.flood;
    if(/クレーンの警戒灯|標識灯/.test(name))return kind.beacon;
    if(/接岸灯|進入灯|誘導灯|表示灯|埋込灯|門側の作業灯|検疫灯/.test(name))return kind.guide;
    if(name==='発光湯口')return kind.furnace;
    if(name==='放射灯のレンズ')return kind.lens;
    if(name==='観測ドーム'||name==='棟の天窓')return kind.dome;
    if(/光電セル/.test(name))return kind.cell;
    if(/反射パネル|中央鏡/.test(name))return kind.dish;
    if(/耐火炉殻|鉱石受け 斜壁/.test(name))return kind.ceramic;
    if(/摩耗板|整備床|作業床|冷却床・|エプロン|鋳造工場床|桟橋舗装|客船桟橋|貨物桟橋|桟橋の耐圧床|受け渡しデッキ/.test(name))return kind.deck;
    if(hex==='#29738b')return kind.window;
    if(['#35444e','#687781','#929a9c','#202e39'].includes(hex))return kind.steel;
    return kind.paint;
  }
  function lamp(name,hex,box){
    const type=surface(name,hex);
    if(type<kind.furnace||type>kind.lens)return null;
    const {min,max}=box;
    const y=type===kind.flood||type===kind.strip?min.y-.04:max.y+.04;
    return [type,...[(min.x+max.x)/2,y,(min.z+max.z)/2].map(v=>Math.round(v*100)/100)];
  }
  function create(T,planet){
    const pools=Array.from({length:8},()=>new T.Vector4()),flux=pools.map(()=>new T.Vector3());
    const time={value:0},active={value:0};
    const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.67,metalness:.16});
    material.extensions={derivatives:true};
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{portPools:{value:pools},portFlux:{value:flux},portPoolCount:active,portTime:time,reflectedPlanet:planet.surface,planetLongitude:planet.longitude});
      shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
        attribute float surfaceKind; varying float pk; varying vec3 pp,pn;`)
        .replace('#include <begin_vertex>',`#include <begin_vertex>
          pk=surfaceKind; pp=position; pn=normal;`);
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
        varying float pk; varying vec3 pp,pn;
        uniform sampler2D reflectedPlanet; uniform float planetLongitude;
        uniform vec4 portPools[8]; uniform vec3 portFlux[8]; uniform int portPoolCount; uniform float portTime;
        float joint(float x,float width){
          float aa=max(fwidth(x),.0002);
          return (1.-smoothstep(width-aa*.5,width+aa*.5,abs(fract(x+.5)-.5)))*(1.-smoothstep(.16,.52,aa));
        }
        float panelTint(vec2 id){return fract(sin(dot(id,vec2(13.41,21.73)))*1435.24);}
        float beaconPulse(float phase){return pow(.5+.5*cos(portTime*2.18+phase),8.);}
        `).replace('#include <color_fragment>',`#include <color_fragment>
        vec3 face=normalize(pn); vec3 axis=abs(face);
        vec2 m=axis.y>max(axis.x,axis.z)?pp.xz:(axis.x>axis.z?pp.zy:pp.xy);
        vec3 emission=vec3(0.);
        float polish=0.;
        if(pk<2.5||abs(pk-6.)<.4){
          bool deck=abs(pk-2.)<.4,steel=abs(pk-1.)<.4,ceramic=abs(pk-6.)<.4;
          vec2 pitch=deck?vec2(5.,3.):steel?vec2(5.6,2.5):ceramic?vec2(3.6,1.22):vec2(4.8,2.7);
          vec2 uv=m/pitch;uv.x+=.5*mod(floor(uv.y),2.);
          float detail=1.-smoothstep(.13,.56,max(fwidth(m.x)/pitch.x,fwidth(m.y)/pitch.y));
          float seam=max(joint(uv.x,.014),joint(uv.y,.022));
          float lip=max(joint(uv.x+.021,.012),joint(uv.y+.034,.014));
          float plateTone=panelTint(floor(uv));
          float bolt=length((abs(fract(uv)-.5)-vec2(.438,.397))*pitch);
          float stud=1.-smoothstep(.075,.075+max(.02,fwidth(bolt)),bolt);
          diffuseColor.rgb*=mix(1.,.79+.31*plateTone,detail)*(1.-.54*seam+.13*lip-.42*stud*detail);
          if(deck){
            // Maintenance lanes run along the working deck, with worn safety paint and metre marks.
            float lane=abs(mod(m.y+6.,12.)-6.);
            float stripe=1.-smoothstep(.07,.07+max(.025,fwidth(lane)),abs(lane-2.2));
            float dash=joint(m.x*.5,.16);
            float marks=stripe*(.28+.72*dash)*detail*(.56+.24*plateTone);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.43,.12),marks);
            float tread=joint((m.x+m.y)*3.,.17);
            diffuseColor.rgb*=.87+.13*tread;
          }
          if(ceramic)diffuseColor.rgb*=mix(vec3(.75,.63,.51),vec3(1.24,1.08,.92),plateTone*.65+.35);
          if(steel)polish=.26;
        }else if(abs(pk-3.)<.4){
          vec2 uv=m/vec2(1.52,1.42);
          float bars=max(joint(uv.x,.068),joint(uv.y,.105));
          float room=panelTint(vec2(floor(uv.x*.49),floor(uv.y)));
          float nearDetail=1.-smoothstep(.24,.72,max(fwidth(uv.x),fwidth(uv.y)));
          vec3 tint=mix(vec3(.25,.62,.90),vec3(1.,.53,.20),smoothstep(.38,.75,room));
          emission=mix(vec3(.17,.24,.26),(.10+.85*smoothstep(.22,.42,room))*tint,nearDetail)*(1.-.90*bars);
          diffuseColor.rgb*=.35;polish=.82;
        }else if(abs(pk-4.)<.4||pk>12.5){
          float ribs=abs(pk-4.)<.4?joint(pp.y/1.65,.025):max(joint(m.x/4.2,.012),joint(m.y/2.1,.014));
          diffuseColor.rgb*=1.-.42*ribs;polish=pk>12.5?.79:1.;
        }else if(abs(pk-5.)<.4){
          float grid=max(joint(m.x*1.32,.026),joint(m.y*1.96,.045));
          diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.42,.57,.93),vec3(.18,.24,.30),grid);polish=.68;
        }else if(abs(pk-7.)<.4){
          emission=vec3(2.65,.57,.055)*(.77+.23*cos(pp.y*2.6));
        }else if(abs(pk-9.)<.4){
          emission=vec3(2.1,.075,.015)*(.23+.77*beaconPulse(pp.x*.019));
        }else{
          emission=vColor*(pk>9.5?1.9:1.05);
        }`).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
          roughnessFactor=mix(.76,.18,polish);`).replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
          metalnessFactor=abs(pk-1.)<.4?.63:(pk>12.5?.66:.15);`)
        .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
          totalEmissiveRadiance+=emission;`)
        .replace('#include <opaque_fragment>',`
          vec3 eye=isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition);
          vec3 skyRay=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
          float grazing=pow(1.-clamp(dot(eye,normal),0.,1.),2.);
          float band=exp(-pow((skyRay.y-.18)*4.8,2.));
          outgoingLight+=polish*vec3(.21,.38,.55)*(.09+.62*band+grazing*.40);
          if(pk>12.5){
            // A mirror facet sees either deep space or a portion of the planet below the dock.
            vec3 down=normalize(vec3(.28,-.87,.41));
            vec3 east=normalize(cross(down,vec3(0.,1.,0.)));
            vec3 north=cross(east,down);
            float mu=dot(skyRay,down);
            vec2 disk=vec2(dot(skyRay,east),dot(skyRay,north))/.80;
            vec3 globeNormal=vec3(disk,sqrt(max(.0001,1.-dot(disk,disk))));
            vec2 uv=vec2(planetLongitude+atan(globeNormal.x,globeNormal.z)/6.2831853,.5+asin(clamp(globeNormal.y,-1.,1.))/3.1415927);
            vec3 ground=texture2D(reflectedPlanet,uv).rgb;
            float sunlit=.12+.83*max(0.,dot(globeNormal,normalize(vec3(-.55,.43,.71))));
            float visible=smoothstep(.59,.61,mu);
            vec3 reflected=mix(vec3(.008,.013,.025),ground*sunlit+.035*vec3(.4,.65,.96),visible);
            outgoingLight=outgoingLight*.44+reflected*.72;
          }
          for(int i=0;i<8;i++){
            if(i>=portPoolCount)break;
            vec3 delta=portPools[i].xyz-pp;float dist=length(delta);
            vec3 dir=delta/max(dist,.001);
            float reach=1.-smoothstep(0.,portPools[i].w,dist);
            float cone=portFlux[i].b>.08?smoothstep(.10,.64,dir.y):1.;
            outgoingLight+=portFlux[i]*(.09+diffuseColor.rgb)*max(0.,dot(face,dir))*reach*reach*cone;
          }
          #include <opaque_fragment>`);
    };
    const pixels={value:1},vp=new T.Vector2();
    const halo=new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,
      uniforms:{portTime:time,pixels},vertexShader:`
        attribute vec3 tint;attribute float lampType; varying vec3 glowTint;varying float power;
        uniform float portTime,pixels;
        void main(){
          float pulse=pow(.5+.5*cos(portTime*2.18+position.x*.019),8.);
          bool warning=abs(lampType-9.)<.4;
          power=warning?.18+.82*pulse:(abs(lampType-8.)<.4?.72+.28*cos(portTime*1.6+position.x*.085):.82);
          float diameter=warning?3.1:lampType==8.?2.1:lampType==7.?3.9:3.2;
          glowTint=tint;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
          gl_PointSize=clamp(diameter*pixels*abs(projectionMatrix[1][1])*length(modelMatrix[0].xyz)/max(gl_Position.w,.001),2.4,38.);
        }`,fragmentShader:`varying vec3 glowTint;varying float power;void main(){
          float r=length(gl_PointCoord-.5)*2.;if(r>=1.)discard;
          gl_FragColor=vec4(mix(glowTint,vec3(1.),.63*(1.-smoothstep(.03,.28,r))),power*pow(1.-r,2.7));}`});
    const glow=new T.Points(new T.BufferGeometry(),halo);glow.frustumCulled=false;glow.renderOrder=1;
    glow.onBeforeRender=renderer=>{pixels.value=renderer.getDrawingBufferSize(vp).y*.5;};
    function configure(lights){
      const coords=[],colours=[],types=[];active.value=0;
      for(const [type,x,y,z] of lights){
        const rgb=type===kind.beacon?[1,.12,.045]:type===kind.furnace?[1,.42,.09]:type===kind.flood?[1,.79,.50]:type===kind.strip?[.65,.84,1]:[.54,.98,.93];
        coords.push(x,y,z);colours.push(...rgb);types.push(type);
        if([kind.furnace,kind.flood,kind.strip].includes(type)&&active.value<pools.length){
          const idx=active.value++;
          pools[idx].set(x,y,z,type===kind.strip?24:type===kind.flood?14:10);
          flux[idx].fromArray(type===kind.furnace?[3,.74,.055]:type===kind.strip?[2.1,3.5,4.8]:[3.7,2.2,.78]);
        }
      }
      glow.geometry.dispose();const g=new T.BufferGeometry();glow.geometry=g;
      g.setAttribute('position',new T.Float32BufferAttribute(coords,3));
      g.setAttribute('tint',new T.Float32BufferAttribute(colours,3));
      g.setAttribute('lampType',new T.Float32BufferAttribute(types,1));glow.visible=types.length>0;
    }
    return {material,glow,configure,setTime(value){time.value=value;},dispose(){material.dispose();glow.geometry.dispose();halo.dispose();}};
  }
  return {surface,lamp,create};
})();
