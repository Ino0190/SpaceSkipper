'use strict';

function createDriveAudio(context,output){
  const field=context.createBuffer(2,Math.round(context.sampleRate*3.2),context.sampleRate);
  const left=field.getChannelData(0),right=field.getChannelData(1);
  let seed=129782;
  function noise(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/2147483648-1;
  }
  for(let i=0;i<left.length;i++){
    const centre=noise()*.69;
    left[i]=centre+.31*noise();right[i]=centre+.31*noise();
  }

  // A brief FM sweep marks ignition. The sustained field has no pitched oscillator.
  function ignition(output,t){
    const carrier=context.createOscillator(),modulator=context.createOscillator();
    const index=context.createGain(),envelope=context.createGain();
    modulator.frequency.setValueAtTime(377,t);
    modulator.frequency.exponentialRampToValueAtTime(186,t+.45);
    index.gain.setValueAtTime(133,t);
    index.gain.exponentialRampToValueAtTime(1,t+.44);
    carrier.frequency.setValueAtTime(164,t);
    carrier.frequency.exponentialRampToValueAtTime(285,t+.09);
    carrier.frequency.exponentialRampToValueAtTime(94,t+.52);
    envelope.gain.setValueAtTime(0,t);
    envelope.gain.linearRampToValueAtTime(.39,t+.075);
    envelope.gain.exponentialRampToValueAtTime(.001,t+.55);
    modulator.connect(index).connect(carrier.frequency);
    carrier.connect(envelope).connect(output);
    modulator.start(t);carrier.start(t);modulator.stop(t+.56);carrier.stop(t+.56);
    carrier.onended=()=>{for(const node of [carrier,modulator,index,envelope])node.disconnect();};
  }

  let voice=null,lastRelease=-Infinity;
  function ignite(boosted){
    const t=context.currentTime,air=context.createBufferSource();
    const body=context.createBiquadFilter(),sheen=context.createBiquadFilter();
    const phase=context.createBiquadFilter(),blend=context.createGain(),volume=context.createGain();
    air.buffer=field;air.loop=true;
    body.type='bandpass';body.Q.value=.78;
    body.frequency.setValueAtTime(640,t);
    body.frequency.exponentialRampToValueAtTime(boosted?350:285,t+.58);
    sheen.type='bandpass';sheen.Q.value=1.35;sheen.frequency.value=1250;
    phase.type='allpass';phase.Q.value=1.1;phase.frequency.value=740;
    blend.gain.value=.62;volume.gain.value=0;
    air.connect(body).connect(volume);
    // Blend phase-shifted and direct noise for a moving notch in the upper band.
    air.connect(sheen).connect(blend).connect(volume);sheen.connect(phase).connect(blend);
    volume.connect(output);
    if(t-lastRelease>.38)ignition(volume,t);
    air.start(t,t%field.duration);
    air.onended=()=>{for(const node of [air,body,sheen,phase,blend,volume])node.disconnect();};
    return {air,sheen,phase,volume,load:-1,speed:-1};
  }
  function stop(){
    if(!voice)return;
    const t=context.currentTime;
    voice.volume.gain.setTargetAtTime(0,t,.025);
    voice.air.stop(t+.16);lastRelease=t;voice=null;
  }
  function update(load,speed,boosted){
    if(load<.018){stop();return;}
    voice||=ignite(boosted);
    if(Math.abs(voice.load-load)<.012&&Math.abs(voice.speed-speed)<.012)return;
    voice.load=load;voice.speed=speed;
    const t=context.currentTime;
    // Speed opens the upper band; thrust controls loudness.
    voice.sheen.frequency.setTargetAtTime(1050+430*load+870*speed+(boosted?300:0),t,.14);
    voice.phase.frequency.setTargetAtTime(520+960*load+190*speed,t,.21);
    voice.volume.gain.setTargetAtTime(.27*Math.pow(load,.72),t,.042);
  }
  return {update,stop};
}
