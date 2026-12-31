'use strict';

function createEventAudio(context,output){
  // Use short, local samples for the gate field and the inharmonic ring of a credit counter.
  const rate=32000,air=context.createBuffer(2,rate*.73,rate);
  let seed=74031;
  function noise(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/2147483648-1;
  }
  const left=air.getChannelData(0),right=air.getChannelData(1);
  for(let i=0;i<left.length;i++){
    const mid=noise()*.74;
    left[i]=mid+.26*noise();right[i]=mid+.26*noise();
  }
  function warp(){
    const t=context.currentTime,source=context.createBufferSource(),filter=context.createBiquadFilter();
    const rush=context.createGain(),sub=context.createOscillator(),body=context.createGain();
    source.buffer=air;filter.type='bandpass';filter.Q.value=.85;
    filter.frequency.setValueAtTime(640,t);
    filter.frequency.exponentialRampToValueAtTime(3250,t+.085);
    filter.frequency.exponentialRampToValueAtTime(270,t+.65);
    rush.gain.setValueAtTime(.001,t);rush.gain.exponentialRampToValueAtTime(.83,t+.052);
    rush.gain.exponentialRampToValueAtTime(.32,t+.23);rush.gain.exponentialRampToValueAtTime(.001,t+.72);
    sub.frequency.setValueAtTime(224,t);sub.frequency.exponentialRampToValueAtTime(79,t+.115);
    sub.frequency.exponentialRampToValueAtTime(44,t+.54);
    body.gain.setValueAtTime(0,t);body.gain.linearRampToValueAtTime(.19,t+.021);
    body.gain.exponentialRampToValueAtTime(.001,t+.57);
    source.connect(filter).connect(rush).connect(output);sub.connect(body).connect(output);
    source.start(t);sub.start(t);sub.stop(t+.58);
    source.onended=()=>{for(const n of [source,filter,rush,sub,body])n.disconnect();};
  }
  const coin=context.createBuffer(1,rate*.19,rate),samples=coin.getChannelData(0);
  for(let i=0;i<samples.length;i++){
    const t=i/rate,angle=2*Math.PI*t;
    const ring=.16*Math.sin(angle*1583)*Math.exp(-t*33)+.09*Math.sin(angle*2671)*Math.exp(-t*47)
      +.057*Math.sin(angle*4103)*Math.exp(-t*83);
    samples[i]=(ring+.18*noise()*Math.exp(-t*310))*Math.min(1,t/.0014);
  }
  function credits(amount){
    const count=Math.min(12,4+Math.ceil(amount/160));
    const tones=[1,.89,1.12,.96,1.05];let t=context.currentTime;
    for(let i=0;i<count;i++){
      const source=context.createBufferSource(),level=context.createGain(),last=i===count-1;
      source.buffer=coin;source.playbackRate.value=last?1.30:tones[i%tones.length];
      level.gain.value=last ? .85 : .58+.10*(i%2);
      source.connect(level).connect(output);source.start(t);
      source.onended=()=>{source.disconnect();level.disconnect();};
      t+=i===count-2 ? .135 : .068+.007*(i%3);
    }
  }
  return {warp,credits};
}
