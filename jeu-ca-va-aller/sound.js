// Musique et sons originaux, fabriqués en direct par le navigateur : basse, clavier doux et balais.
const Snd = {
  ac: null, on: true, mode: 'title', step: 0, next: 0,
  init() {
    if (!this.ac) try {
      const a = this.ac = new (window.AudioContext || window.webkitAudioContext)(); this.out = a.createGain(); this.out.gain.value = this.on ? .55 : 0; this.out.connect(a.destination);
      const n = a.sampleRate * .5, b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this.noise = b; this.next = a.currentTime + .05; setInterval(() => this.tick(), 40);
    } catch { this.ac = null; }
    if (this.ac && this.ac.state !== 'running') this.ac.resume().catch(() => { });
  },
  set(on) { this.on = on; if (this.ac) this.out.gain.value = on ? .55 : 0; },
  tone(f, t, d, type = 'sine', v = .1, to) {
    if (!this.ac) return; const a = this.ac, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(this.out); o.start(t); o.stop(t + d + .02);
  },
  hiss(t, d, v = .1, f = 4000) {
    if (!this.ac) return; const a = this.ac, s = a.createBufferSource(), g = a.createGain(), q = a.createBiquadFilter(); s.buffer = this.noise; s.loop = true; q.type = 'bandpass'; q.frequency.value = f; q.Q.value = .7;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(q).connect(g).connect(this.out); s.start(t); s.stop(t + d + .02);
  },
  // 64 pas en ré mineur, notes en demi-tons au-dessus du ré
  bas: [0, , , 7, , , 10, , 12, , , 7, , 5, 3, , -2, , , 5, , , 8, , 10, , , 5, , 3, 2, , -4, , , 3, , , 7, , 8, , , 3, , 0, -2, , -5, , , 2, , , 5, , 7, , -5, , -3, , -1, ,],
  acc: [[12, 15, 19, 22], [10, 14, 17, 20], [8, 12, 15, 19], [7, 11, 14, 17]],
  mel: [, , , , 19, , 22, , 24, , , 22, , , 19, , , , , , 17, , 20, , 22, , , 20, , , 17, , , , , , 15, , 19, , 20, , , 19, , 15, , , 14, , , 17, , , 13, , 14, , , , , , , ,],
  tick() {
    const a = this.ac; if (!a || a.state !== 'running') return; if (this.next < a.currentTime - .3) this.next = a.currentTime + .05; const hz = n => 146.83 * 2 ** (n / 12);
    while (this.next < a.currentTime + .15) {
      const s = this.step++ % 64, m = this.mode, sp = { title: .15, play: .124, event: .116, bubble: .124, off: .14 }[m] * (this.rate || 1), t = this.next + (s % 2 ? sp * .22 : 0); this.next += sp; if (m === 'off') continue;
      const b = this.bas[s], ch = this.acc[s >> 4];
      if (b !== undefined) { this.tone(hz(b - 12), t, .3, 'triangle', .2); this.tone(hz(b - 12), t, .1, 'sine', .1); }
      if (s % 16 === 3 || s % 16 === 10) ch.forEach((n, i) => this.tone(hz(n), t + i * .006, m === 'bubble' ? .9 : .42, 'sine', .035));
      const n = this.mel[s]; if (n !== undefined && m !== 'event' && (m === 'bubble' || (this.step >> 6) % 2)) { this.tone(hz(n), t, .45, 'triangle', .055); this.tone(hz(n + 12), t, .2, 'sine', .015); }
      if (m === 'event') { if (s % 2 === 0) this.tone(hz(s % 8 === 6 ? 13 : 12), t, .09, 'triangle', .05); }
      if (m !== 'title') { if (s % 4 === 0) this.hiss(t, .09, .03, 7000); if (s % 8 === 4) this.hiss(t, .16, .06, 2200); if (s % 8 === 0) this.tone(95, t, .16, 'sine', .22, 42); }
    }
  },
  fx(n) {
    if (!this.ac) return; const t = this.ac.currentTime, q = (l, d, ty, v, g = .08) => l.forEach((f, i) => this.tone(f, t + i * g, d, ty, v));
    ({ jump: () => this.tone(260, t, .16, 'sine', .11, 470), coin: () => q([[880, 988, 1046, 1174, 1318, 1480, 1568, 1760][Math.min(7, this.run || 0)]], .14, 'sine', .07), lane: () => this.hiss(t, .09, .06, 1500), roll: () => this.hiss(t, .28, .09, 800), power: () => q([659, 880, 1108, 1318], .3, 'triangle', .09, .06), hit: () => { this.tone(150, t, .18, 'triangle', .22, 70); this.hiss(t, .08, .08, 900); }, thud: () => this.tone(110, t, .14, 'sine', .16, 55),
      sneeze: () => { this.hiss(t, .1, .05, 2600); this.hiss(t + .12, .2, .14, 1800); }, slip: () => this.tone(520, t, .35, 'sine', .09, 240), ears: () => q([1318, 1568], .22, 'sine', .07, .09), alarm: () => q([392, 370, 392], .2, 'triangle', .11, .12), zone: () => q([784, 988, 1174], .25, 'sine', .11, .07),
      early: () => q([330, 330], .12, 'triangle', .1, .16), call: () => { q([587, 740, 880, 1174], .5, 'sine', .1, .11); for (let i = 0; i < 9; i++) this.tone(1800 + i * 90, t + .1 + i * .1, .05, 'triangle', .035); }, item: () => q([587, 880, 1174, 1480], .6, 'sine', .09, .07), crack: () => { this.hiss(t + .1, .8, .07, 700); this.tone(294, t, .7, 'sine', .1, 196); },
      win: () => q([587, 740, 880, 1109, 1174], .8, 'triangle', .1, .13), click: () => this.tone(660, t, .08, 'sine', .08) })[n]?.();
  }
};
