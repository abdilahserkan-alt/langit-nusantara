// All sound is synthesized with WebAudio — no audio files, no network.
// The engine hums with throttle, the wind rushes with speed, rings chime,
// crashes thud and landings get a little fanfare. Created lazily on the
// first user gesture (browsers block audio before one) and muted with M.
export function createAudio() {
  let context = null;
  let master = null;
  let engineOsc = null;
  let engineOsc2 = null;
  let engineGain = null;
  let windGain = null;
  let windFilter = null;
  let rumbleGain = null;
  let muted = false;

  function ensure() {
    if (context) {
      if (context.state === 'suspended') void context.resume();
      return true;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return false;
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(context.destination);
    // Engine: two detuned saws through a low-pass, pitch follows throttle.
    engineOsc = context.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 70;
    engineOsc2 = context.createOscillator();
    engineOsc2.type = 'sawtooth';
    engineOsc2.frequency.value = 71.5;
    engineGain = context.createGain();
    engineGain.gain.value = 0;
    const engineFilter = context.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 420;
    engineOsc.connect(engineFilter);
    engineOsc2.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(master);
    engineOsc.start();
    engineOsc2.start();
    // Wind: looped noise through a band-pass whose gain follows speed.
    const noiseLength = context.sampleRate * 2;
    const buffer = context.createBuffer(1, noiseLength, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < noiseLength; i += 1) data[i] = Math.random() * 2 - 1;
    const noise = context.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    windFilter = context.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 700;
    windFilter.Q.value = 0.6;
    windGain = context.createGain();
    windGain.gain.value = 0;
    noise.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(master);
    // Storm rumble: the same noise through a low-pass, faded in inside a storm.
    const rumbleFilter = context.createBiquadFilter();
    rumbleFilter.type = 'lowpass';
    rumbleFilter.frequency.value = 140;
    rumbleGain = context.createGain();
    rumbleGain.gain.value = 0;
    noise.connect(rumbleFilter);
    rumbleFilter.connect(rumbleGain);
    rumbleGain.connect(master);
    noise.start();
    return true;
  }

  function tone(freq, at, dur, type, vol) {
    if (!context) return;
    const osc = context.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(vol, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(at);
    osc.stop(at + dur + 0.05);
  }

  return {
    unlock() {
      ensure();
    },
    setMuted(value) {
      muted = value;
      if (master) master.gain.value = muted ? 0 : 0.5;
    },
    isMuted() {
      return muted;
    },
    /** Called every frame while flying: engine pitch + wind follow the plane. */
    update(throttle, speedKnots, flying, inStorm) {
      if (!context || !flying) {
        if (engineGain) engineGain.gain.value = 0;
        if (windGain) windGain.gain.value = 0;
        if (rumbleGain) rumbleGain.gain.value = 0;
        return;
      }
      const now = context.currentTime;
      engineOsc.frequency.setTargetAtTime(62 + throttle * 55, now, 0.1);
      engineOsc2.frequency.setTargetAtTime(63.5 + throttle * 55, now, 0.1);
      engineGain.gain.setTargetAtTime(0.05 + throttle * 0.05, now, 0.1);
      windGain.gain.setTargetAtTime(Math.min(0.16, speedKnots / 1600), now, 0.15);
      windFilter.frequency.setTargetAtTime(500 + speedKnots * 2.5, now, 0.15);
      if (rumbleGain) rumbleGain.gain.setTargetAtTime(inStorm ? 0.16 : 0, now, 0.2);
    },
    ring(combo) {
      if (!ensure()) return;
      const now = context.currentTime;
      const base = 660 * (1 + (combo - 1) * 0.06);
      tone(base, now, 0.35, 'sine', 0.25);
      tone(base * 1.5, now + 0.07, 0.4, 'sine', 0.2);
    },
    bonus() {
      if (!ensure()) return;
      const now = context.currentTime;
      [880, 1108, 1318, 1760].forEach((freq, i) => tone(freq, now + i * 0.08, 0.4, 'triangle', 0.22));
    },
    leg() {
      if (!ensure()) return;
      const now = context.currentTime;
      [523, 659, 784, 1046].forEach((freq, i) => tone(freq, now + i * 0.09, 0.5, 'triangle', 0.2));
    },
    supply() {
      if (!ensure()) return;
      const now = context.currentTime;
      tone(120, now, 0.25, 'sine', 0.4);
      [392, 523, 659, 784].forEach((freq, i) => tone(freq, now + 0.1 + i * 0.09, 0.45, 'triangle', 0.2));
    },
    crash() {
      if (!ensure()) return;
      const now = context.currentTime;
      tone(90, now, 0.5, 'sine', 0.5);
      tone(55, now + 0.05, 0.6, 'sine', 0.4);
    },
    /** Thunder clap on flying into a storm cell: two low rolling tones. */
    thunder() {
      if (!ensure()) return;
      const now = context.currentTime;
      tone(58, now, 1.3, 'sine', 0.5);
      tone(42, now + 0.12, 1.6, 'sine', 0.35);
      tone(90, now + 0.05, 0.5, 'sine', 0.2);
    },
    win() {
      if (!ensure()) return;
      const now = context.currentTime;
      [523, 659, 784, 1046, 1318].forEach((freq, i) => tone(freq, now + i * 0.11, 0.5, 'triangle', 0.22));
    },
    click() {
      if (!ensure()) return;
      tone(1200, context.currentTime, 0.08, 'square', 0.08);
    },
  };
}
