/* A quiet room, made of filtered noise and two low tones, with a long concrete echo. Off until asked for. */
export function sound() {
  let c = null, out, wet, on = false;
  const build = () => {
    c = new (window.AudioContext || window.webkitAudioContext)(); out = c.createGain(); out.gain.value = 0; out.connect(c.destination);
    const n = c.sampleRate * 4, ir = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2) * (1 - Math.exp(-i / 900)); }
    wet = c.createConvolver(); wet.buffer = ir; const wg = c.createGain(); wg.gain.value = 0.5; wet.connect(wg).connect(out);
    const nb = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = nb.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = (b + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = b * 3; } const s = c.createBufferSource(); s.buffer = nb; s.loop = true; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 220; const g = c.createGain(); g.gain.value = 0.22; s.connect(f).connect(g).connect(out); s.start();
    [55, 82.6].forEach((q, i) => { const o = c.createOscillator(), a = c.createGain(); o.frequency.value = q; a.gain.value = i ? 0.018 : 0.035; o.connect(a).connect(out); o.start(); });
  };
  const ping = (f, v, len, type = 'sine') => { if (!on) return; const t = c.currentTime, o = c.createOscillator(), a = c.createGain(); o.type = type; o.frequency.value = f; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + 0.004); a.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(a); a.connect(out); a.connect(wet); o.start(t); o.stop(t + len + 0.05); };
  const SC = [523.3, 587.3, 698.5, 784, 880, 1046.5];
  return {
    toggle() { if (!c) build(); on = !on; c.resume(); out.gain.setTargetAtTime(on ? 0.9 : 0, c.currentTime, 0.3); return on; },
    tick(i) { ping(SC[i % 6] * (i % 2 ? 1 : 0.5), 0.05, 0.5); }, place() { ping(392, 0.09, 1.2); setTimeout(() => ping(587.3, 0.07, 1.4), 90); }, thud() { ping(48, 0.5, 1.6); },
    pause(p) { if (c) p ? c.suspend() : on && c.resume(); }, close() { if (c) c.close(); },
  };
}
