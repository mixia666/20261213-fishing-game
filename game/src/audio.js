// Tiny WebAudio synth: no files, no network. Every sound is a few oscillators
// and filtered noise, started only after the player's first gesture.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (ctx || muted) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo, delay = 0) {
  const ac = ensure();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, gain, filterFreq, delay = 0, type = "lowpass") {
  const ac = ensure();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = filterFreq;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  cast() { noise(0.32, 0.12, 1800, 0, "bandpass"); },
  plop() { tone(420, 0.16, "sine", 0.16, 120); noise(0.12, 0.08, 900); },
  nibble() { tone(880, 0.07, "sine", 0.05, 660); },
  bite() { tone(1180, 0.12, "triangle", 0.16, 1560); tone(1560, 0.16, "triangle", 0.12, 1900, 0.09); noise(0.2, 0.1, 1400); },
  hook(perfect) {
    tone(perfect ? 990 : 740, 0.14, "triangle", 0.15, perfect ? 1480 : 980);
    noise(0.18, 0.1, 1600);
  },
  reelClick() { noise(0.03, 0.045, 3200, 0, "highpass"); },
  splash(big) { noise(big ? 0.5 : 0.25, big ? 0.2 : 0.1, 1100); tone(300, 0.2, "sine", 0.06, 90); },
  snap() { tone(1600, 0.08, "square", 0.07, 300); noise(0.15, 0.12, 2400, 0, "highpass"); },
  escape() { tone(520, 0.35, "sine", 0.1, 220); },
  coin() { tone(1320, 0.09, "square", 0.05); tone(1760, 0.16, "square", 0.05, null, 0.08); },
  buy() { tone(880, 0.1, "triangle", 0.1); tone(1174, 0.14, "triangle", 0.1, null, 0.09); tone(1568, 0.2, "triangle", 0.1, null, 0.18); },
  caught(trophy) {
    const notes = trophy ? [523, 659, 784, 1046, 1318] : [523, 659, 784, 1046];
    notes.forEach((n, i) => tone(n, 0.24, "triangle", 0.12, null, i * 0.11));
    noise(0.4, 0.08, 1000, 0.05);
  },
  ui() { tone(660, 0.06, "sine", 0.05, 880); },
  denied() { tone(220, 0.16, "sine", 0.09, 180); },
};
