/* Steel on stone, made on the spot. Off until asked for. */
export function sound() {
  let c = null, out, wet, rg, rf, on = false;
  const build = () => {
    c = new (window.AudioContext || window.webkitAudioContext)(); out = c.createGain(); out.gain.value = 0; const cp = c.createDynamicsCompressor(); out.connect(cp).connect(c.destination);
    const n = Math.floor(c.sampleRate * 1.8), ir = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 4); } wet = c.createConvolver(); wet.buffer = ir; const w = c.createGain(); w.gain.value = 0.22; wet.connect(w).connect(out);
    const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); let v = 0; for (let i = 0; i < d.length; i++) { v = (v + 0.06 * (Math.random() * 2 - 1)) / 1.06; d[i] = v * 3.2 * (0.8 + 0.2 * Math.sin(i / c.sampleRate * Math.PI * 2 * 11)); } const s = c.createBufferSource(); s.buffer = b; s.loop = true; rf = c.createBiquadFilter(); rf.type = 'bandpass'; rf.frequency.value = 320; rf.Q.value = 0.7; rg = c.createGain(); rg.gain.value = 0; s.connect(rf).connect(rg); rg.connect(out); rg.connect(wet); s.start();
  };
  const tone = (f, v, len, at = 0) => { const t = c.currentTime + at, o = c.createOscillator(), a = c.createGain(); o.frequency.value = f; a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(a); a.connect(out); a.connect(wet); o.start(t); o.stop(t + len); };
  const knock = (f, v, len) => { const t = c.currentTime, n = Math.floor(c.sampleRate * len), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 6); const s = c.createBufferSource(), q = c.createBiquadFilter(), a = c.createGain(); s.buffer = b; q.type = 'bandpass'; q.frequency.value = f; q.Q.value = 1.6; a.gain.value = v; s.connect(q).connect(a); a.connect(out); a.connect(wet); s.start(t); };
  const SC = [392, 440, 523.3, 587.3, 659.3, 784, 880, 1046.5];
  return {
    toggle() { if (!c) build(); on = !on; c.resume(); out.gain.setTargetAtTime(on ? 0.9 : 0, c.currentTime, 0.1); return on; },
    roll(v) { if (!on) return; rg.gain.setTargetAtTime(v * 0.5, c.currentTime, 0.04); rf.frequency.setTargetAtTime(180 + 260 * v, c.currentTime, 0.05); },
    hit(k) { if (!on) return; knock(k === 'wall' ? 420 : 900, 1.1, 0.16); tone(k === 'spring' ? 180 : 1850, 0.05, 0.35); tone(k === 'wall' ? 70 : 95, 0.35, 0.22); },
    cue(k, i) { if (!on) return; if (k === 'B') { knock(700, 0.7, 0.7); return; } knock(1300 + i * 90, 0.45, 0.09); tone(SC[i % 8] / 2, 0.07, 0.5); },
    pause(p) { if (c) p ? c.suspend() : on && c.resume(); }, close() { if (c) c.close(); },
  };
}
