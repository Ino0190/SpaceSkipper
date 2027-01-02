'use strict';
// The colour indices already identify glazing, lamps, solar cells and metal in the CAD export.
function createHullFinish(T,portIds=Farline.ports.map(p=>p.id)){
  const surfaces={
    '#35444e':1,'#687781':1,'#929a9c':1,'#202e39':1,
    '#29738b':2,'#8ac7d0':4,'#a7e9e0':4,'#f06351':4,'#62c9b4':4,
    '#304d70':5,'#365d85':5,'#395c7c':5,'#ee9c57':6
  };
  const ports=new Set(portIds);
  function kind(id,hex){
    if(id.startsWith('beninagi')&&hex==='#8ac7d0')return 2;
    if(!ports.has(id) && (hex==='#f2b954'||hex==='#e8c37b'))return 7;
    if(hex==='#29738b'&&ports.has(id))return 3;
    return surfaces[hex]||0;
  }
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.56,metalness:.26});
  material.extensions={derivatives:true};
  material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
      attribute float surfaceKind;varying float finish;varying vec3 hullPos,faceNormal;`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        finish=surfaceKind;hullPos=position;faceNormal=normal;`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      varying float finish;varying vec3 hullPos,faceNormal;
      float groove(float u,float width){
        float a=max(fwidth(u),.0001),d=abs(fract(u+.5)-.5);
        return (1.-smoothstep(width-a*.48,width+a*.48,d))*(1.-smoothstep(.22,.55,a));
      }
      vec2 skinUV(){
        vec3 n=abs(faceNormal);
        return n.y>max(n.x,n.z)?hullPos.xz:n.x>n.z?hullPos.zy:hullPos.xy;
      }`)
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec2 m=skinUV();vec3 glazing=vec3(0.);float plateVariation=0.;float exposedEdge=0.;
        if(finish<1.5){
          // Stagger the longitudinal joints; tone down grooves once the plates become subpixel.
          vec2 tile=m/vec2(3.9,1.63);tile.x+=.37*floor(tile.y);
          float seam=max(groove(tile.x,.012),groove(tile.y,.018));
          float variation=fract(sin(dot(floor(tile),vec2(15.7,8.63)))*2351.);
          float detail=1.-smoothstep(.15,.60,max(fwidth(m.x)/3.9,fwidth(m.y)/1.63));
          // The raised edge catches sunlight; fasteners follow the panel margins in CAD metres.
          vec2 edge=abs(fract(tile)-.5)*vec2(3.9,1.63);
          float screw=length(edge-vec2(1.82,.68));
          float rivet=(1.-smoothstep(.035,.035+max(.012,fwidth(screw)),screw))*detail;
          exposedEdge=max(groove(tile.x+.014,.009),groove(tile.y+.022,.011))*detail;
          plateVariation=(variation-.5)*detail;
          diffuseColor.rgb*=1.+.19*plateVariation-.34*seam+.13*exposedEdge-.38*rivet;
        }else if(finish<3.5){
          vec2 windowUV=m/vec2(.93,.88);float mullion=max(groove(windowUV.x,.105),groove(windowUV.y,.12));
          if(finish>2.5){
            float room=fract(sin(dot(floor(windowUV),vec2(9.2,4.3)))*1937.);
            float lit=smoothstep(.21,.31,room);
            glazing=mix(vec3(.31,.78,1.),vec3(1.0,.57,.23),smoothstep(.62,.85,room))*lit*(1.-mullion)*.94;
          }else glazing=vec3(.004,.014,.026);
          diffuseColor.rgb*=finish>2.5?.42:.17;
        }else if(finish>4.5&&finish<5.5){
          float bus=max(groove(m.x*1.25,.027),groove(m.y*2.,.048));
          diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.43,.54,.84),vec3(.18,.21,.25),bus);
        }`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        if(finish<1.5)roughnessFactor=clamp((finish>.5?.37:.60)+plateVariation*.17-exposedEdge*.18,.21,.78);
        else if(finish<3.5)roughnessFactor=.18;`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        totalEmissiveRadiance+=glazing;
        if(finish>3.5&&finish<4.5)totalEmissiveRadiance+=vColor*1.45;
        if(finish>5.5&&finish<6.5)totalEmissiveRadiance+=vec3(1.3,.29,.04);
        if(finish>6.5)totalEmissiveRadiance+=vec3(.24,.098,.016);`)
      .replace('#include <opaque_fragment>',`
        vec3 eye=isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition);
        vec3 reflection=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
        float grazing=pow(1.-clamp(dot(eye,normal),0.,1.),3.);
        float glazingMask=(finish>1.5&&finish<3.5)?1.:0.;
        float reflectedSky=smoothstep(-.20,.27,reflection.y);
        vec3 canopy=mix(vec3(.012,.025,.043),vec3(.042,.12,.20),reflectedSky);
        float horizon=exp(-abs(reflection.y-.09)*17.);
        outgoingLight+=glazingMask*(canopy+vec3(.26,.36,.40)*horizon);
        float rimLight=smoothstep(-.35,.83,reflection.y)*(.055+.34*grazing);
        outgoingLight+=mix(vec3(.25,.49,.80),vec3(.67,.87,1.),glazingMask)*rimLight*(.29+glazingMask);
        outgoingLight+=glazingMask*vec3(.16,.29,.39)*exp(-abs(reflection.y+.17)*12.);
        // A broad reflected sky leaves painted tops legible and a narrower stripe picks out exposed metal.
        float metalMask=step(.5,finish)*(1.-step(1.5,finish));
        float sheen=smoothstep(.08,.68,reflection.y)*(1.-smoothstep(.68,.96,reflection.y));
        outgoingLight+=vec3(.18,.27,.36)*sheen*(.23+.68*metalMask)*(.21+.79*grazing);
        #include <opaque_fragment>`);
  };
  return {kind,material};
}
