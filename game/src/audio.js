// audio.js — all sound synthesized with WebAudio oscillators; no audio files.
// Author: lolsjjj. Clicks, dial ticks, keypad beeps, the tide bell, thunder.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function audioContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, seconds, type = 'sine', gainValue = 0.12, slideTo = null) {
  if (muted) return;
  const ac = audioContext();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + seconds);
  gain.gain.setValueAtTime(gainValue, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + seconds);
  osc.connect(gain).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + seconds);
}

function noiseBurst(seconds, gainValue = 0.08, filterFreq = 800) {
  if (muted) return;
  const ac = audioContext();
  if (!ac) return;
  const buffer = ac.createBuffer(1, ac.sampleRate * seconds, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const source = ac.createBufferSource();
  source.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ac.createGain();
  gain.gain.value = gainValue;
  source.connect(filter).connect(gain).connect(ac.destination);
  source.start();
}

export function playClick() { tone(660, 0.06, 'triangle', 0.06); }
export function playPickup() { tone(523, 0.1, 'triangle', 0.1); setTimeout(() => tone(784, 0.14, 'triangle', 0.1), 70); }
export function playDialTick() { tone(1180, 0.04, 'square', 0.035); }
export function playKeypadBeep() { tone(880, 0.09, 'sine', 0.09); }
export function playUnlock() {
  tone(392, 0.12, 'triangle', 0.12);
  setTimeout(() => tone(587, 0.16, 'triangle', 0.12), 110);
  setTimeout(() => tone(784, 0.24, 'triangle', 0.12), 230);
  noiseBurst(0.12, 0.05, 2400);
}
export function playWrongBuzz() { tone(140, 0.32, 'sawtooth', 0.09, 96); }
export function playBellNote(note) {
  // Slow = long low toll, quick = short bright strike.
  if (note === 'slow') {
    tone(196, 1.6, 'sine', 0.22);
    tone(294, 1.1, 'sine', 0.1);
    tone(523, 0.5, 'sine', 0.05);
  } else {
    tone(392, 0.45, 'sine', 0.18);
    tone(587, 0.3, 'sine', 0.08);
  }
}
export function playThunder() { noiseBurst(1.4, 0.14, 220); }
export function playFlame() { noiseBurst(0.5, 0.06, 1600); tone(330, 0.3, 'sine', 0.05, 440); }
export function playRainGust() { noiseBurst(2.2, 0.045, 900); }
export function playEndingChord() {
  [262, 330, 392, 523].forEach((f, i) => setTimeout(() => tone(f, 1.4, 'triangle', 0.1), i * 160));
}
