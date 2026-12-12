// audio.js — procedural WebAudio chimes and thuds. No audio files, no network:
// every sound is two oscillators and a gain envelope, created on first click.

let ctx = null;

function ensureCtx() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.08, slideTo = null, delay = 0) {
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

/** Named sound effects used across the UI. `muted` is honoured by the caller. */
const sfx = {
  click() { tone(660, 0.06, 'triangle', 0.04); },
  card() { tone(520, 0.09, 'triangle', 0.06, 780); },
  hit() { tone(180, 0.14, 'sawtooth', 0.07, 70); tone(90, 0.18, 'sine', 0.1, 45); },
  hurt() { tone(240, 0.2, 'sawtooth', 0.07, 110); },
  block() { tone(340, 0.1, 'square', 0.035, 300); },
  coin() { tone(990, 0.08, 'sine', 0.05); tone(1320, 0.12, 'sine', 0.05, null, 0.07); },
  burn() { tone(1400, 0.16, 'sawtooth', 0.025, 300); },
  turn() { tone(440, 0.1, 'triangle', 0.05); tone(587, 0.12, 'triangle', 0.05, null, 0.08); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.06, null, i * 0.11)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.06, null, i * 0.16)); },
  bell() { tone(196, 0.9, 'sine', 0.12); tone(294, 0.7, 'sine', 0.05); tone(98, 1.1, 'sine', 0.1); },
};
