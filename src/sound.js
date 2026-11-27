import { random, smooth } from './geometry.js';

// All of the location sound is synthesized in the browser after the listener unmutes.
export class BusSound {
  constructor() {
    this.ctx=null;
    this.enabled=false;
    this.previous=-1;
  }

  prepare(context) {
    if(this.ctx) return;
    const c=this.ctx=context??new AudioContext();
    this.master=c.createGain(); this.master.gain.value=.0;
    const limiter=c.createDynamicsCompressor();
    this.master.connect(limiter).connect(c.destination);
    const noise=c.createBuffer(1,c.sampleRate*3,c.sampleRate), data=noise.getChannelData(0), r=random(117);
    for(let i=0;i<data.length;i++) data[i]=r()*2-1;
    const loop=(type,frequency,q,pan=0,offset=0)=>{
      const source=c.createBufferSource(), filter=c.createBiquadFilter(), gain=c.createGain();
      const stereo=c.createStereoPanner();stereo.pan.value=pan;
      source.buffer=noise; source.loop=true; filter.type=type; filter.frequency.value=frequency;
      filter.Q.value=q; gain.gain.value=0;
      source.connect(filter).connect(gain).connect(stereo).connect(this.master); source.start(0,offset);
      return {filter,gain,stereo};
    };
    const tone=(type,freq)=>{
      const source=c.createOscillator(), gain=c.createGain();
      source.type=type; source.frequency.value=freq; gain.gain.value=0;
      source.connect(gain).connect(this.master); source.start(); return {source,gain};
    };
    this.motor=tone('sine',56);
    const pulses=Float32Array.from([0,1,.54,.37,.22,.16,.095,.083,.065,.049,.039,.027]);
    this.motor.source.setPeriodicWave(c.createPeriodicWave(new Float32Array(pulses.length),pulses));
    this.body=tone('triangle',48); this.gearWhine=tone('sine',252);
    this.hull=tone('sine',99);this.ferry=tone('sine',148);
    this.road=loop('lowpass',490,.57);
    this.rain=loop('bandpass',2400,.6,-.46,.23);
    this.gutter=loop('highpass',3300,.65,.56,1.27);
    this.air=loop('bandpass',1740,.76,-.66,1.82);
    this.taxi=loop('bandpass',940,.65,.72,.85);
  }

  async toggle() {
    this.prepare();
    if(this.ctx.state==='suspended') await this.ctx.resume();
    this.enabled=!this.enabled;
    return this.enabled;
  }

  chime(now) {
    const c=this.ctx;
    for(const [hz,delay] of [[698.46,0],[554.37,.22]]) {
      const source=c.createOscillator(), volume=c.createGain(), start=now+delay;
      source.frequency.value=hz; source.type='sine';
      volume.gain.setValueAtTime(.0001,start);
      volume.gain.exponentialRampToValueAtTime(.075,start+.013);
      volume.gain.exponentialRampToValueAtTime(.0001,start+.91);
      source.connect(volume).connect(this.master); source.start(start); source.stop(start+.93);
      source.onended=()=>{source.disconnect();volume.disconnect();};
    }
  }

  knock(hz,level,decay,pan,now) {
    const c=this.ctx;
    const osc=c.createOscillator(),gain=c.createGain(),stereo=c.createStereoPanner();
    osc.type='triangle';osc.frequency.setValueAtTime(hz,now);
    osc.frequency.exponentialRampToValueAtTime(hz*.53,now+decay);
    gain.gain.setValueAtTime(level,now);gain.gain.exponentialRampToValueAtTime(.0001,now+decay);
    stereo.pan.value=pan;
    osc.connect(gain).connect(stereo).connect(this.master);osc.start(now);osc.stop(now+decay+.012);
    osc.onended=()=>{osc.disconnect();gain.disconnect();stereo.disconnect();};
  }

  silence() {
    if(this.ctx)this.master.gain.setTargetAtTime(0,this.ctx.currentTime,.035);
  }

  update(t,travel,door,playing,exterior,when) {
    if(!this.ctx) return;
    const now=when??this.ctx.currentTime;
    const {speed,rpm,power,distance}=travel;
    const set=(param,v)=>param.setTargetAtTime(v,now,.055);
    const outside=exterior ? 1 : smooth(30.4,32.7,t);
    const onPier=exterior?0:smooth(31,39,t);
    set(this.master.gain,this.enabled && playing ? .73 : 0);
    const firing=rpm/20*(1+.0037*Math.sin(t*12.6));
    set(this.motor.source.frequency,firing);set(this.motor.gain.gain,(.064+.057*power)*(1-.79*onPier));
    set(this.body.source.frequency,firing*.5);set(this.body.gain.gain,(.034+.030*power)*(1-.77*outside));
    set(this.gearWhine.source.frequency,120+travel.velocity*21.5);
    set(this.gearWhine.gain.gain,.0085*speed*(.34+power)*(1-.78*outside));
    set(this.road.gain.gain,speed*(.13+.10*outside)*(1-.73*onPier));
    set(this.road.filter.frequency,190+speed*390+outside*360);
    set(this.rain.filter.frequency,1050+outside*1550+door*330);
    set(this.rain.gain.gain,.028+.079*outside+door*.018);
    set(this.gutter.gain.gain,.006+outside*.034);
    const pass=Math.exp(-((t-8.7)**2)/1.65);
    set(this.taxi.gain.gain,.12*pass);set(this.taxi.filter.frequency,810+430*(1-smooth(8.1,9.5,t)));
    const vessel=smooth(33.9,34.6,t)*(1-smooth(35.9,36.7,t));
    set(this.hull.gain.gain,.035*vessel);set(this.ferry.gain.gain,.013*vessel);
    const brakes=smooth(25.45,25.64,t)*(1-smooth(25.78,26.39,t));
    const cylinder=smooth(26.58,26.79,t)*(1-smooth(27.22,28.78,t));
    set(this.air.gain.gain,brakes*.26+cylinder*.21);
    if(this.enabled && playing && t>this.previous && t-this.previous<.65) {
      if(this.previous<16.8 && t>=16.8)this.chime(now);
      if(travel.indicator && Math.floor(this.previous/.37)!==Math.floor(t/.37))
        this.knock(travel.signalOn?840:645,.025*(1-.85*outside),.022,.42,now);
      if(this.previous<28.87 && t>=28.87)this.knock(148,.09,.12,-.67,now);
      for(const joint of [17,54,88,121,158]) {
        if(this.lastDistance<joint && distance>=joint)this.knock(83,.047*speed,.15,0,now);
        if(this.lastDistance<joint+6.97 && distance>=joint+6.97)this.knock(65,.058*speed,.15,0,now);
      }
    }
    this.previous=t;this.lastDistance=distance;
  }
}
