// synthesized sounds + soft music box (WebAudio, no files)
const SFX = (() => {
  let ac = null, master = null, nbuf = null, muted = false, musicOn = true;
  try { muted = localStorage.getItem('perfume-mute') === '1'; musicOn = localStorage.getItem('perfume-music') !== '0'; } catch (e) {}
  function ctx() {
    if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = muted ? 0 : .5; master.connect(ac.destination); }
    if (ac.state === 'suspended') ac.resume(); return ac;
  }
  function noise() { const a = ctx(); if (!nbuf) { nbuf = a.createBuffer(1, a.sampleRate * 2, a.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const s = a.createBufferSource(); s.buffer = nbuf; s.loop = true; return s; }
  function burst({type = 'bandpass', freq = 1000, q = 1, peak = .3, a = .005, d = .2, delay = 0, sweep}) {
    if (muted) return; const A = ctx(), t = A.currentTime + delay, s = noise(), f = A.createBiquadFilter(), g = A.createGain();
    f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q; if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t + a + d);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d);
    s.connect(f).connect(g).connect(master); s.start(t, Math.random()); s.stop(t + a + d + .05);
  }
  function tone({freq = 440, type = 'sine', peak = .2, a = .004, d = .25, delay = 0, slide, out}) {
    if (muted && !out) return; const A = ctx(), t = A.currentTime + delay, o = A.createOscillator(), g = A.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + a + d);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d);
    o.connect(g).connect(out || master); o.start(t); o.stop(t + a + d + .05);
  }
  const S = {};
  S.click = () => tone({freq: 1400, type: 'triangle', peak: .05, d: .05});
  S.pick = () => { tone({freq: 2400, peak: .06, d: .25}); tone({freq: 3600, peak: .03, d: .3, delay: .02}); };
  S.drop = () => { tone({freq: 1500 + Math.random() * 300, slide: 600, peak: .12, d: .12}); burst({freq: 3000, q: 4, peak: .03, d: .05, delay: .02}); };
  let pourN = null;
  S.pour = on => { if (muted) return; const A = ctx();
    if (on && !pourN) { const s = noise(), f = A.createBiquadFilter(), g = A.createGain(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = .8; g.gain.value = 0; g.gain.linearRampToValueAtTime(.14, A.currentTime + .2);
      s.connect(f).connect(g).connect(master); s.start(); pourN = {s, g, f}; const wob = () => { if (!pourN) return; f.frequency.setTargetAtTime(700 + Math.random() * 600, A.currentTime, .05); setTimeout(wob, 90); }; wob(); }
    if (!on && pourN) { const p = pourN; pourN = null; p.g.gain.setTargetAtTime(0, A.currentTime, .06); p.s.stop(A.currentTime + .4); } };
  S.swirl = () => { burst({freq: 600, q: 1.2, peak: .16, a: .2, d: 1.2, sweep: 1400}); for (let i = 0; i < 5; i++) tone({freq: 2600 + i * 180, peak: .02, d: .1, delay: .2 + i * .2}); };
  S.clink = () => { [3100, 4700, 6200].forEach((f, i) => tone({freq: f, peak: .07 / (i + 1), d: .5})); };
  S.spray = () => { burst({type: 'highpass', freq: 3000, q: .5, peak: .25, a: .02, d: .45}); burst({type: 'highpass', freq: 3500, q: .5, peak: .18, a: .02, d: .35, delay: .55}); };
  S.rest = () => { [523, 659, 784, 1047].forEach((f, i) => tone({freq: f, peak: .06, d: .8, delay: i * .18})); };
  S.ding = () => { [784, 988, 1175, 1568].forEach((f, i) => tone({freq: f, type: 'triangle', peak: .09, d: .6, delay: i * .1})); };
  S.sparkle = () => { for (let i = 0; i < 7; i++) tone({freq: 2000 + Math.random() * 2500, peak: .035, d: .2, delay: i * .06}); };

  // ---------- music box (original) ----------
  let mg = null, timer = null, step = 0, next = 0;
  const CH = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59], [46, 50, 53, 57], [45, 48, 52, 55], [50, 53, 57, 60], [43, 47, 50, 55]];
  const MEL = [76, -1, 72, 74, 76, -1, 79, 77, 76, -1, 74, -1, 72, -1, 71, 72, 74, -1, 72, 69, 71, -1, 67, -1, 69, -1, 72, 71, 69, -1, 65, 67, 69, 72, 74, 76, 77, -1, 76, 74, 72, -1, 74, -1, 76, -1, -1, -1,
    74, -1, 72, 71, 72, -1, 69, -1, 72, 74, 76, 79, 77, -1, 74, -1, 71, -1, 72, 74, 72, -1, 67, -1, 71, -1, 74, -1, 72, -1, -1, -1];
  const hz = n => 440 * Math.pow(2, (n - 69) / 12), BEAT = .32;
  function box(n, t, v) { const A = ac; [1, 2, 3.02, 4.2].forEach((h, i) => { const o = A.createOscillator(), g = A.createGain(); o.frequency.value = hz(n) * h;
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v / (i * 1.6 + 1), t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + 1.6 / (i + 1)); o.connect(g).connect(mg); o.start(t); o.stop(t + 1.7); }); }
  function pad(ch, t) { const A = ac; ch.forEach(n => { const o = A.createOscillator(), g = A.createGain(), f = A.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = hz(n - 12); f.type = 'lowpass'; f.frequency.value = 700;
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.012, t + .9); g.gain.linearRampToValueAtTime(.0001, t + BEAT * 8 + .4); o.connect(f).connect(g).connect(mg); o.start(t); o.stop(t + BEAT * 8 + .5); }); }
  function sched() { while (next < ac.currentTime + .6) { const i = step % MEL.length; if (i % 8 === 0) pad(CH[(i / 8) % CH.length], next);
      if (MEL[i] > 0) box(MEL[i], next, .05); if (i % 2 === 0) { const ch = CH[Math.floor(i / 8) % CH.length]; box(ch[(i / 2) % 4] + 12, next + BEAT * .5, .018); }
      step++; next += BEAT; } }
  S.startMusic = () => { if (!musicOn || timer) return; const A = ctx(); if (!mg) { mg = A.createGain(); mg.gain.value = .55; mg.connect(master); } next = A.currentTime + .2; timer = setInterval(sched, 120); };
  S.stopMusic = () => { clearInterval(timer); timer = null; };
  S.setMusic = on => { musicOn = on; try { localStorage.setItem('perfume-music', on ? '1' : '0'); } catch (e) {} on ? S.startMusic() : S.stopMusic(); };
  S.setMuted = m => { muted = m; try { localStorage.setItem('perfume-mute', m ? '1' : '0'); } catch (e) {} if (master) master.gain.value = m ? 0 : .5; };
  Object.defineProperty(S, 'muted', {get: () => muted}); Object.defineProperty(S, 'musicOn', {get: () => musicOn});
  return S;
})();
