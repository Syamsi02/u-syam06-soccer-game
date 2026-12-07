// Kampung Kickoff — audio: every sound is synthesized with WebAudio,
// so the game ships no sound files and needs no network.

export function createAudio() {
  let ctx = null;
  let crowdGain = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      crowdGain = ctx.createGain();
      crowdGain.gain.value = 0.0;
      crowdGain.connect(ctx.destination);
      startCrowdBed();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  // A soft looped crowd bed: filtered noise, barely audible, swells on goals.
  function startCrowdBed() {
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 480;
    filter.Q.value = 0.6;
    const bed = ctx.createGain();
    bed.gain.value = 0.05;
    noise.connect(filter).connect(bed).connect(crowdGain);
    noise.start();
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    gain.gain.setValueAtTime(vol, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    osc.connect(gain).connect(c.destination);
    osc.start();
    osc.stop(c.currentTime + dur);
  }

  function noiseBurst(dur, vol, freq) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const len = Math.floor(c.sampleRate * dur);
    const buffer = c.createBuffer(1, len, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq || 900;
    filter.Q.value = 0.8;
    const gain = c.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(c.destination);
    src.start();
  }

  return {
    unlock() { ensure(); },
    kick(power) {
      tone(140, 0.09, 'triangle', 0.5, 60);
      noiseBurst(0.06, 0.25, 500);
      void power;
    },
    whistle(long) {
      tone(2350, long ? 0.7 : 0.25, 'square', 0.12);
      tone(2480, long ? 0.7 : 0.25, 'square', 0.08);
    },
    cheer() {
      noiseBurst(1.4, 0.6, 1100);
      tone(660, 0.5, 'sine', 0.15, 880);
      if (crowdGain && ctx) {
        crowdGain.gain.setValueAtTime(0.5, ctx.currentTime);
        crowdGain.gain.exponentialRampToValueAtTime(0.06, ctx.currentTime + 2.5);
      }
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
  };
}
