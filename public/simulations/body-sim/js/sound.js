'use strict';
/* sound.js — synthesized audio for the simulator. No asset files:
   the heartbeat, ambient pad and UI blips are all generated with WebAudio.
   Browsers require a user gesture before audio starts, so the context is
   created/resumed lazily on first interaction. */

const Sound = {
  ctx: null,
  master: null,        // master gain (mute + overall level)
  buses: {},           // ui / heart / ambient buses
  ambientNodes: null,  // pad oscillators while playing
  lastZoom: 0,

  /* settings — persisted by main.js as settings.sound */
  muted: false,
  volumes: { master: 0.5, ui: 0.6, heart: 0.7, ambient: 0.5 },
  flags: { heartbeat: false, ambient: false, ui: true },

  /* create + resume the AudioContext (call from any user-gesture handler) */
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      for (const name of ['ui', 'heart', 'ambient']) {
        const g = this.ctx.createGain();
        g.connect(this.master);
        this.buses[name] = g;
      }
      this.applyVolumes();
      if (this.flags.ambient && !this.muted) this.ambientStart();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  },

  applyVolumes() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.muted ? 0 : this.volumes.master, t, 0.03);
    this.buses.ui.gain.setTargetAtTime(this.flags.ui ? this.volumes.ui : 0, t, 0.03);
    this.buses.heart.gain.setTargetAtTime(this.flags.heartbeat ? this.volumes.heart : 0, t, 0.03);
    this.buses.ambient.gain.setTargetAtTime(this.flags.ambient ? this.volumes.ambient : 0, t, 0.08);
  },
  setMuted(on) {
    this.muted = !!on;
    this.ensure();
    this.applyVolumes();
    if (this.flags.ambient && !this.muted) this.ambientStart();
  },

  setVolume(name, v) {
    this.volumes[name] = clamp(v, 0, 1);
    this.applyVolumes();
  },
  setFlag(name, on) {
    this.flags[name] = !!on;
    this.ensure();
    this.applyVolumes();
    if (name === 'ambient') this.flags.ambient ? this.ambientStart() : this.ambientStop();
  },

  /* ── one enveloped oscillator burst ── */
  _tone(bus, freq, dur, vol, type = 'sine', slideTo = null) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(this.buses[bus] || this.master);
    o.start(t);
    o.stop(t + dur + 0.05);
  },

  /* ── UI: quiet blips ── */
  click() {
    if (!this.flags.ui || !this.ctx) return;
    this._tone('ui', 660, 0.09, 0.12, 'triangle', 440);
  },
  toggle() {
    if (!this.flags.ui || !this.ctx) return;
    this._tone('ui', 520, 0.10, 0.12, 'triangle', 620);
  },
  zoom() {
    if (!this.flags.ui || !this.ctx) return;
    const now = performance.now();
    if (now - this.lastZoom < 70) return; /* throttle wheel spam */
    this.lastZoom = now;
    this._tone('ui', 340, 0.07, 0.08, 'sine', 420);
  },

  /* ── heartbeat: "lub-dub", two low thumps with pitch drop ── */
  heartbeat(strength = 1) {
    if (!this.flags.heartbeat || !this.ctx) return;
    const v = 0.5 * clamp(strength, 0.3, 1);
    this._tone('heart', 62, 0.16, v, 'sine', 38);          /* lub */
    setTimeout(() => this._tone('heart', 52, 0.13, v * 0.7, 'sine', 34), 130); /* dub */
  },

  /* ── ambient pad: three slow, slightly detuned voices through a soft filter ── */
  ambientStart() {
    if (!this.ctx || this.ambientNodes) return;
    const t = this.ctx.currentTime;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.6;
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.06;             /* one swell every ~17 s */
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start(t);

    const voices = [[110.0, 0.5], [164.8, 0.35], [220.5, 0.25]].map(([f, v]) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      o.detune.value = (Math.random() - 0.5) * 8;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(v, t + 3);
      o.connect(g);
      g.connect(filter);
      o.start(t);
      return o;
    });
    filter.connect(this.buses.ambient);
    this.ambientNodes = { voices, lfo, filter };
  },
  ambientStop() {
    if (!this.ctx || !this.ambientNodes) return;
    const t = this.ctx.currentTime;
    const nodes = this.ambientNodes;
    this.ambientNodes = null;
    for (const o of nodes.voices) {
      o.frequency.setTargetAtTime(o.frequency.value, t, 0.2);
      try { o.stop(t + 1.2); } catch (e) { /* already stopped */ }
    }
    try { nodes.lfo.stop(t + 1.2); } catch (e) { /* already stopped */ }
  },
};
