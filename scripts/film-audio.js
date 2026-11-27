import { BusSound } from '../src/sound.js';
import { BOARDING_CUT,DURATION,motion,tapeState } from '../src/tape.js';

function stereoWave(buffer) {
  const bytes=new ArrayBuffer(44+buffer.length*4),view=new DataView(bytes);
  function id(offset,text) {
    for(let i=0;i<text.length;i++)view.setUint8(offset+i,text.charCodeAt(i));
  }
  id(0,'RIFF');view.setUint32(4,bytes.byteLength-8,true);id(8,'WAVE');id(12,'fmt ');
  view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,2,true);
  view.setUint32(24,buffer.sampleRate,true);view.setUint32(28,buffer.sampleRate*4,true);
  view.setUint16(32,4,true);view.setUint16(34,16,true);id(36,'data');
  view.setUint32(40,buffer.length*4,true);
  for(let channel=0;channel<2;channel++){
    const samples=buffer.getChannelData(channel);
    for(let i=0;i<samples.length;i++){
      const value=Math.max(-1,Math.min(1,samples[i]));
      view.setInt16(44+i*4+channel*2,Math.round(value*(value<0?32768:32767)),true);
    }
  }
  return new Blob([bytes],{type:'audio/wav'});
}

export async function renderSoundtrack() {
  const rate=48000,ctx=new OfflineAudioContext(2,DURATION*rate,rate),sound=new BusSound();
  sound.prepare(ctx);sound.enabled=true;
  for(let tick=0;tick<DURATION*60;tick++){
    const t=tick/60;
    sound.update(t,motion(t),tapeState(t).door,true,t<BOARDING_CUT,t);
  }
  sound.master.gain.cancelScheduledValues(DURATION-.12);
  sound.master.gain.setTargetAtTime(0,DURATION-.12,.023);
  const wav=stereoWave(await ctx.startRendering());
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result.slice(reader.result.indexOf(',')+1));
    reader.onerror=()=>reject(reader.error);
    reader.readAsDataURL(wav);
  });
}
