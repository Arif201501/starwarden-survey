// STARWARDEN — audio.js
// All sound is synthesized with WebAudio oscillators — no audio files.
// Thrust hum, scan ping, pickup chime, survey fanfare, impact thud, alarm.

export function createAudio() {
  const audio = {
    ctx: null, master: null, hum: null, humGain: null, muted: false,
  };

  audio.ensure = () => {
    if (audio.ctx) {
      if (audio.ctx.state === 'suspended') audio.ctx.resume();
      return;
    }
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audio.ctx = new Ctx();
      audio.master = audio.ctx.createGain();
      audio.master.gain.value = audio.muted ? 0 : 0.5;
      audio.master.connect(audio.ctx.destination);
      // Continuous engine hum, gain driven by thrust each frame.
      audio.hum = audio.ctx.createOscillator();
      audio.hum.type = 'sawtooth';
      audio.hum.frequency.value = 52;
      const filter = audio.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 240;
      audio.humGain = audio.ctx.createGain();
      audio.humGain.gain.value = 0;
      audio.hum.connect(filter);
      filter.connect(audio.humGain);
      audio.humGain.connect(audio.master);
      audio.hum.start();
    } catch {
      audio.ctx = null;
    }
  };

  audio.setThrust = (on, boost) => {
    if (!audio.ctx || !audio.humGain) return;
    const target = on ? (boost ? 0.16 : 0.09) : 0;
    audio.humGain.gain.setTargetAtTime(target, audio.ctx.currentTime, 0.08);
    audio.hum.frequency.setTargetAtTime(boost ? 78 : 52, audio.ctx.currentTime, 0.1);
  };

  audio.setMuted = (muted) => {
    audio.muted = muted;
    if (audio.master && audio.ctx) {
      audio.master.gain.setTargetAtTime(muted ? 0 : 0.5, audio.ctx.currentTime, 0.05);
    }
  };

  function blip(freqA, freqB, dur, type, vol) {
    if (!audio.ctx || !audio.master) return;
    const t = audio.ctx.currentTime;
    const osc = audio.ctx.createOscillator();
    const gain = audio.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqA, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqB), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(audio.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  audio.ping = () => blip(880, 420, 0.5, 'sine', 0.25);
  audio.chime = () => {
    blip(660, 660, 0.14, 'sine', 0.22);
    setTimeout(() => blip(990, 990, 0.22, 'sine', 0.22), 110);
  };
  audio.fanfare = () => {
    [523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => blip(f, f, 0.3, 'triangle', 0.22), i * 120);
    });
  };
  audio.thud = () => blip(140, 45, 0.28, 'square', 0.3);
  audio.alarm = () => blip(520, 380, 0.18, 'square', 0.12);
  audio.win = () => {
    [392, 523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => blip(f, f, 0.4, 'triangle', 0.2), i * 140);
    });
  };
  return audio;
}
