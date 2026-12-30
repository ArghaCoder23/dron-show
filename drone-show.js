/*
 * Drone Show Portrait
 * Plain HTML + CSS + JavaScript, single <canvas>, zero dependencies, runs completely offline.
 * Turns any portrait photo into a looping 27-second drone light show over a city skyline,
 * with single-stroke drone lettering, fireworks, and synthesized Web Audio firecracker sound.
 */
(() => {
  'use strict';

  // ---------- DOM references ----------
  const canvas = document.getElementById('scene');
  const ctx = canvas.getContext('2d');
  const photoInput = document.getElementById('photo-input');
  const welcomeEl = document.getElementById('welcome');
  const welcomeNameEl = document.getElementById('welcome-name');
  const welcomePickEl = document.getElementById('welcome-pick');
  const dropOverlay = document.getElementById('drop-overlay');
  const controlsEl = document.getElementById('controls');
  const btnPhoto = document.getElementById('btn-photo');
  const btnName = document.getElementById('btn-name');
  const btnReplay = document.getElementById('btn-replay');
  const btnSave = document.getElementById('btn-save');
  const btnSound = document.getElementById('btn-sound');
  const iconSoundOn = document.getElementById('icon-sound-on');
  const iconSoundOff = document.getElementById('icon-sound-off');

  // ---------- Constants from the tuned spec ----------
  const LOOP_DURATION = 27.0;
  const ANALYSIS_WIDTH = 360;
  const BLINK_PERIOD = 15.5;
  const BLINK_TIMES = [1.2, 5.1, 5.45, 9.6, 13.4];
  const BLINK_DURATION = 0.26;
  const FW_PALETTES = [
    [0, 30], [45, 55], [120, 160], [190, 210], [280, 320], [330, 350]
  ];
  const STORAGE_NAME_KEY = 'droneShowName';
  const STORAGE_SOUND_KEY = 'droneShowSound';

  // ---------- Single-stroke drone font (4x6 grid, y down) ----------
  const O_ = [[1, 0], [3, 0], [4, 1], [4, 5], [3, 6], [1, 6], [0, 5], [0, 1], [1, 0]];
  const P_ = [[0, 6], [0, 0], [3, 0], [4, 1], [4, 2], [3, 3], [0, 3]];
  const GLYPHS = {
    A: [[[0, 6], [2, 0], [4, 6]], [[0.7, 4], [3.3, 4]]],
    B: [[[0, 6], [0, 0], [3, 0], [4, 1], [4, 2], [3, 3], [0, 3]], [[3, 3], [4, 4], [4, 5], [3, 6], [0, 6]]],
    C: [[[4, 1], [3, 0], [1, 0], [0, 1], [0, 5], [1, 6], [3, 6], [4, 5]]],
    D: [[[0, 0], [0, 6], [2.5, 6], [4, 4.5], [4, 1.5], [2.5, 0], [0, 0]]],
    E: [[[4, 0], [0, 0], [0, 6], [4, 6]], [[0, 3], [3, 3]]],
    F: [[[4, 0], [0, 0], [0, 6]], [[0, 3], [3, 3]]],
    G: [[[4, 1], [3, 0], [1, 0], [0, 1], [0, 5], [1, 6], [3, 6], [4, 5], [4, 3.5], [2.5, 3.5]]],
    H: [[[0, 0], [0, 6]], [[4, 0], [4, 6]], [[0, 3], [4, 3]]],
    I: [[[1, 0], [3, 0]], [[2, 0], [2, 6]], [[1, 6], [3, 6]]],
    J: [[[4, 0], [4, 5], [3, 6], [1, 6], [0, 5]]],
    K: [[[0, 0], [0, 6]], [[4, 0], [0, 3.5]], [[1.3, 2.6], [4, 6]]],
    L: [[[0, 0], [0, 6], [4, 6]]],
    M: [[[0, 6], [0, 0], [2, 3], [4, 0], [4, 6]]],
    N: [[[0, 6], [0, 0], [4, 6], [4, 0]]],
    O: [O_],
    P: [P_],
    Q: [O_, [[2.5, 4.5], [4, 6]]],
    R: [P_, [[2, 3], [4, 6]]],
    S: [[[4, 1], [3, 0], [1, 0], [0, 1], [0, 2], [1, 3], [3, 3], [4, 4], [4, 5], [3, 6], [1, 6], [0, 5]]],
    T: [[[0, 0], [4, 0]], [[2, 0], [2, 6]]],
    U: [[[0, 0], [0, 5], [1, 6], [3, 6], [4, 5], [4, 0]]],
    V: [[[0, 0], [2, 6], [4, 0]]],
    W: [[[0, 0], [1, 6], [2, 3], [3, 6], [4, 0]]],
    X: [[[0, 0], [4, 6]], [[4, 0], [0, 6]]],
    Y: [[[0, 0], [2, 3], [4, 0]], [[2, 3], [2, 6]]],
    Z: [[[0, 0], [4, 0], [0, 6], [4, 6]]],
    '0': [O_],
    '1': [[[1, 1], [2, 0], [2, 6]], [[1, 6], [3, 6]]],
    '2': [[[0, 1], [1, 0], [3, 0], [4, 1], [4, 2], [0, 6], [4, 6]]],
    '3': [[[0, 1], [1, 0], [3, 0], [4, 1], [4, 2], [3, 3], [1.5, 3]], [[3, 3], [4, 4], [4, 5], [3, 6], [1, 6], [0, 5]]],
    '4': [[[3, 6], [3, 0], [0, 4], [4, 4]]],
    '5': [[[4, 0], [0, 0], [0, 3], [3, 3], [4, 4], [4, 5], [3, 6], [0, 6]]],
    '6': [[[4, 0.5], [3, 0], [1, 0], [0, 1], [0, 5], [1, 6], [3, 6], [4, 5], [4, 4], [3, 3], [0, 3]]],
    '7': [[[0, 0], [4, 0], [1.5, 6]]],
    '8': [[[1, 3], [0, 2], [0, 1], [1, 0], [3, 0], [4, 1], [4, 2], [3, 3], [1, 3], [0, 4], [0, 5], [1, 6], [3, 6], [4, 5], [4, 4], [3, 3]]],
    '9': [[[4, 3], [1, 3], [0, 2], [0, 1], [1, 0], [3, 0], [4, 1], [4, 5], [3, 6], [1, 6]]],
    '-': [[[1, 3], [3, 3]]],
    '!': [[[2, 0], [2, 4.2]], [[2, 6], [2, 6]]],
    '.': [[[2, 6], [2, 6]]],
    '\u2665': [[[2, 6], [0, 3], [0, 1], [1, 0], [2, 1], [3, 0], [4, 1], [4, 3], [2, 6]]]
  };

  // ---------- Small math helpers ----------
  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function smoothstep(x) {
    const t = clamp(x, 0, 1);
    return t * t * (3 - 2 * t);
  }

  function smootherstep(x) {
    const t = clamp(x, 0, 1);
    return t * t * t * (t * (t * 6 - 15) + 10);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  // Deterministic pseudo-random generator for stable skyline layouts
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function percentile(sortedArr, p) {
    if (!sortedArr.length) return 0;
    const idx = clamp(p * (sortedArr.length - 1), 0, sortedArr.length - 1);
    const lo = Math.floor(idx);
    const hi = Math.ceil(idx);
    return sortedArr[lo] + (sortedArr[hi] - sortedArr[lo]) * (idx - lo);
  }

  function rgbToHsv(r, g, b) {
    const rn = r / 255, gn = g / 255, bn = b / 255;
    const mx = Math.max(rn, gn, bn);
    const mn = Math.min(rn, gn, bn);
    const d = mx - mn;
    let h = 0;
    if (d > 1e-6) {
      if (mx === rn) h = ((gn - bn) / d) % 6;
      else if (mx === gn) h = (bn - rn) / d + 2;
      else h = (rn - gn) / d + 4;
      h *= 60;
      if (h < 0) h += 360;
    }
    const s = mx > 1e-6 ? d / mx : 0;
    return { h, s, v: mx };
  }

  function toCssRgb(r, g, b) {
    return `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
  }

  // Mix color 70% toward white for the bright centre dot
  function toCoreCssRgb(r, g, b) {
    const cr = r * 0.3 + 255 * 0.7;
    const cg = g * 0.3 + 255 * 0.7;
    const cb = b * 0.3 + 255 * 0.7;
    return `rgb(${Math.round(cr)},${Math.round(cg)},${Math.round(cb)})`;
  }

  function cleanName(raw) {
    if (!raw) return '';
    // Keep spaces and supported glyphs, uppercase, max 24 visual characters
    const stripped = String(raw).replace(/\uFE0F/g, '').toUpperCase().trim();
    const chars = Array.from(stripped).slice(0, 24);
    return chars.join('');
  }

  // ---------- Viewport & global state ----------
  let W = window.innerWidth;
  let H = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let horizon = H * 0.965;

  let skylineCanvas = document.createElement('canvas');
  let skylineCtx = skylineCanvas.getContext('2d');

  let currentImg = null;
  let currentName = '';
  let analyzedPhoto = null;
  let drones = []; // portrait + name + hidden eyelid drones
  let activeDrones = []; // drones that participate in the globe and launch sequence
  let layoutInfo = {
    left: 0, top: 0, portraitW: 0, portraitH: 0,
    blockH: 0, gap: 0, textH: 0, scale: 1, sp: 6, dotR: 1.4,
    cx: W / 2, cy: H * 0.45, globeRadius: 150,
    faceCX: W / 2, faceBCY: H * 0.5, headTop: 0,
    avgSkinR: 255, avgSkinG: 205, avgSkinB: 170,
    avoidBox: null
  };

  let showTime = 0; // position inside the 27 s loop
  let globalTime = 0; // continuous clock for blinking (mod 15.5)
  let lastFrameMs = performance.now();
  let hideControlsTimer = null;
  let isSaving = false;

  // Fireworks state
  let rockets = [];
  let sparks = [];
  let flashes = [];
  let nextLaunchIn = 0.6;

  // ---------- Synthesized Web Audio firecracker sound ----------
  const AudioFX = {
    ctx: null,
    master: null,
    noiseBuf: null,
    enabled: false,
    unlocked: false,

    initPreference() {
      try {
        this.enabled = localStorage.getItem(STORAGE_SOUND_KEY) === '1';
      } catch (_) {
        this.enabled = false;
      }
      this.updateIcon();
    },

    updateIcon() {
      const on = this.enabled;
      iconSoundOn.classList.toggle('hidden', !on);
      iconSoundOff.classList.toggle('hidden', on);
      btnSound.setAttribute('aria-pressed', on ? 'true' : 'false');
    },

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return false;
        this.ctx = new AudioCtx();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.7;

        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -16;
        comp.ratio.value = 6;
        this.master.connect(comp);
        comp.connect(this.ctx.destination);

        // 2-second white noise buffer shared by hiss, rumble, crack, and crackles
        const len = Math.floor(this.ctx.sampleRate * 2);
        this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.unlocked = this.ctx.state === 'running';
      return true;
    },

    resumeIfWanted() {
      if (this.enabled && !this.unlocked) {
        this.ensureContext();
      }
    },

    toggle() {
      this.enabled = !this.enabled;
      try {
        localStorage.setItem(STORAGE_SOUND_KEY, this.enabled ? '1' : '0');
      } catch (_) {}
      if (this.enabled) {
        this.ensureContext();
      }
      this.updateIcon();
    },

    makePanner(x) {
      if (this.ctx.createStereoPanner) {
        const p = this.ctx.createStereoPanner();
        p.pan.value = clamp((x / Math.max(1, W)) * 2 - 1, -1, 1);
        p.connect(this.master);
        return p;
      }
      return this.master;
    },

    playLaunch(x, duration) {
      if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const dest = this.makePanner(x);

      // 55% get a rising sine whistle
      if (Math.random() < 0.55) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        const f0 = 700 + Math.random() * 300;
        const f1 = 1800 + Math.random() * 900;
        osc.frequency.setValueAtTime(f0, now);
        osc.frequency.exponentialRampToValueAtTime(f1, now + duration);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.035, now + 0.08);
        g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
        osc.connect(g);
        g.connect(dest);
        osc.start(now);
        osc.stop(now + duration + 0.03);
      }

      // Band-pass noise hiss sliding from 2.5 kHz to 5 kHz
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      src.loop = true;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 3.0;
      filter.frequency.setValueAtTime(2500, now);
      filter.frequency.exponentialRampToValueAtTime(5000, now + duration);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.05, now + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      src.connect(filter);
      filter.connect(g);
      g.connect(dest);
      src.start(now);
      src.stop(now + duration + 0.03);
    },

    playBurst(x, y, isWillow) {
      if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
      const dest = this.makePanner(x);
      // Farther bursts sound slightly later and quieter
      const distNorm = clamp(Math.hypot((x - W * 0.5) / W, (horizon - y) / Math.max(1, H)), 0, 1);
      const delay = 0.04 + distNorm * 0.18;
      const vol = 1 - distNorm * 0.35;
      const t0 = this.ctx.currentTime + delay;

      // Low sine thump 95 -> 38 Hz over 0.45 s
      const thump = this.ctx.createOscillator();
      const thumpG = this.ctx.createGain();
      thump.type = 'sine';
      thump.frequency.setValueAtTime(95, t0);
      thump.frequency.exponentialRampToValueAtTime(38, t0 + 0.45);
      thumpG.gain.setValueAtTime(0.48 * vol, t0);
      thumpG.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.48);
      thump.connect(thumpG);
      thumpG.connect(dest);
      thump.start(t0);
      thump.stop(t0 + 0.5);

      // Low-pass noise rumble 1200 -> 160 Hz over 1.2-2 s
      const rumbleDur = 1.2 + Math.random() * 0.8;
      const rumbleSrc = this.ctx.createBufferSource();
      rumbleSrc.buffer = this.noiseBuf;
      rumbleSrc.loop = true;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1200, t0);
      lp.frequency.exponentialRampToValueAtTime(160, t0 + rumbleDur);
      const rumbleG = this.ctx.createGain();
      rumbleG.gain.setValueAtTime(0.32 * vol, t0);
      rumbleG.gain.exponentialRampToValueAtTime(0.0001, t0 + rumbleDur);
      rumbleSrc.connect(lp);
      lp.connect(rumbleG);
      rumbleG.connect(dest);
      rumbleSrc.start(t0, Math.random() * 0.5);
      rumbleSrc.stop(t0 + rumbleDur + 0.05);

      // Sharp 0.12 s high-pass noise crack
      const crackSrc = this.ctx.createBufferSource();
      crackSrc.buffer = this.noiseBuf;
      const crackHp = this.ctx.createBiquadFilter();
      crackHp.type = 'highpass';
      crackHp.frequency.value = 1800;
      const crackG = this.ctx.createGain();
      crackG.gain.setValueAtTime(0.36 * vol, t0);
      crackG.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.12);
      crackSrc.connect(crackHp);
      crackHp.connect(crackG);
      crackG.connect(dest);
      crackSrc.start(t0, Math.random() * 0.5);
      crackSrc.stop(t0 + 0.14);

      // Willows (and 35% of others) get tiny crackling pops
      if (isWillow || Math.random() < 0.35) {
        const count = Math.floor(26 + Math.random() * 31);
        const startOffset = isWillow ? 1.4 : 0.8;
        for (let i = 0; i < count; i++) {
          const pt = t0 + startOffset + Math.random() * 1.1;
          const dur = 0.012 + Math.random() * 0.02;
          const popSrc = this.ctx.createBufferSource();
          popSrc.buffer = this.noiseBuf;
          const popHp = this.ctx.createBiquadFilter();
          popHp.type = 'highpass';
          popHp.frequency.value = 2600 + Math.random() * 2400;
          const popG = this.ctx.createGain();
          const peak = (0.08 + Math.random() * 0.14) * vol;
          popG.gain.setValueAtTime(peak, pt);
          popG.gain.exponentialRampToValueAtTime(0.0001, pt + dur);
          popSrc.connect(popHp);
          popHp.connect(popG);
          popG.connect(dest);
          popSrc.start(pt, Math.random() * 1.5);
          popSrc.stop(pt + dur + 0.01);
        }
      }
    }
  };

  // ---------- 1. Skyline pre-render ----------
  function buildSkyline() {
    horizon = H * 0.965;
    skylineCanvas.width = Math.max(1, Math.round(W * dpr));
    skylineCanvas.height = Math.max(1, Math.round(H * dpr));
    skylineCtx = skylineCanvas.getContext('2d');
    skylineCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    skylineCtx.clearRect(0, 0, W, H);

    // Faint city glow behind buildings from 80% H to horizon
    const glowGrad = skylineCtx.createLinearGradient(0, H * 0.80, 0, horizon);
    glowGrad.addColorStop(0, 'rgba(70,35,90,0)');
    glowGrad.addColorStop(1, 'rgba(90,45,80,0.45)');
    skylineCtx.fillStyle = glowGrad;
    skylineCtx.fillRect(0, H * 0.80, W, horizon - H * 0.80);

    // Deterministic random buildings side by side
    const rand = mulberry32(Math.round(W * 13 + H * 37 + 101));
    const widthScale = clamp(W / 1100, 0.45, 1);
    const maxExtraH = W > H ? 0.10 : 0.07;

    let x = 0;
    while (x < W) {
      const bw = (18 + rand() * 55) * widthScale;
      const rH = rand();
      const bh = H * (0.03 + rH * rH * maxExtraH);
      const topY = horizon - bh;

      skylineCtx.fillStyle = '#030306';
      skylineCtx.fillRect(x, topY, bw + 0.5, bh + 1);

      // 12% get a 2 px antenna of height 2.5% H
      if (rand() < 0.12) {
        const antH = H * 0.025;
        const ax = x + bw * (0.3 + rand() * 0.4);
        skylineCtx.fillRect(ax - 1, topY - antH, 2, antH);
      }

      // Windows on a 6x7 px grid, 6% lit as 2x2 px dots
      for (let wy = topY + 4; wy < horizon - 4; wy += 7) {
        for (let wx = x + 3; wx < x + bw - 4; wx += 6) {
          if (rand() < 0.06) {
            const g = Math.round(190 + rand() * 50);
            const a = 0.25 + rand() * 0.35;
            skylineCtx.fillStyle = `rgba(255,${g},120,${a.toFixed(2)})`;
            skylineCtx.fillRect(wx, wy, 2, 2);
          }
        }
      }

      x += bw;
    }

    // Solid black below the horizon base line
    skylineCtx.fillStyle = '#000000';
    skylineCtx.fillRect(0, horizon, W, H - horizon + 2);
  }

  // ---------- 2. Photo reading & analysis ----------
  function sampleImageToCanvas(source, sx, sy, sw, sh, targetW) {
    const aspect = sh / Math.max(1, sw);
    const aw = targetW;
    const ah = Math.max(1, Math.round(targetW * aspect));
    const c = document.createElement('canvas');
    c.width = aw;
    c.height = ah;
    const cx = c.getContext('2d', { willReadFrequently: true });
    cx.drawImage(source, sx, sy, sw, sh, 0, 0, aw, ah);
    return { aw, ah, data: cx.getImageData(0, 0, aw, ah).data };
  }

  // Remove background using border k-means (k=4, 10 iterations) + flood-fill
  function removeBackground(data, aw, ah, protectOval, checkLeakage) {
    const n = aw * ah;
    const samples = [];
    const upperLimit = Math.floor(ah * 0.62);

    for (let y = 0; y < ah; y++) {
      const topRow = y < 3;
      const inUpper = y < upperLimit;
      if (!topRow && !inUpper) continue;
      for (let x = 0; x < aw; x++) {
        const edgeCol = inUpper && (x < 3 || x >= aw - 3);
        if (!topRow && !edgeCol) continue;
        const idx = (y * aw + x) * 4;
        if (data[idx + 3] < 128) continue;
        samples.push([data[idx], data[idx + 1], data[idx + 2]]);
      }
    }

    // Compute k-means clusters on background samples
    let clusters = [];
    let tol = 36;
    if (samples.length >= 4) {
      const k = 4;
      const centers = [];
      for (let i = 0; i < k; i++) {
        const s = samples[Math.floor((i + 0.5) * samples.length / k)];
        centers.push([s[0], s[1], s[2]]);
      }
      const counts = new Int32Array(k);
      const sums = new Float64Array(k * 3);

      for (let iter = 0; iter < 10; iter++) {
        counts.fill(0);
        sums.fill(0);
        for (let i = 0; i < samples.length; i++) {
          const sr = samples[i][0], sg = samples[i][1], sb = samples[i][2];
          let best = 0;
          let bestD = Infinity;
          for (let c = 0; c < k; c++) {
            const dr = sr - centers[c][0];
            const dg = sg - centers[c][1];
            const db = sb - centers[c][2];
            const d2 = dr * dr + dg * dg + db * db;
            if (d2 < bestD) { bestD = d2; best = c; }
          }
          counts[best]++;
          sums[best * 3] += sr;
          sums[best * 3 + 1] += sg;
          sums[best * 3 + 2] += sb;
        }
        for (let c = 0; c < k; c++) {
          if (counts[c] > 0) {
            centers[c][0] = sums[c * 3] / counts[c];
            centers[c][1] = sums[c * 3 + 1] / counts[c];
            centers[c][2] = sums[c * 3 + 2] / counts[c];
          }
        }
      }

      // Drop clusters with under 10% of the samples
      const minCount = samples.length * 0.10;
      for (let c = 0; c < k; c++) {
        if (counts[c] >= minCount) clusters.push(centers[c]);
      }
      if (!clusters.length) clusters = [centers[0]];

      // Tolerance from 85th percentile of sample distances
      const sampleDists = new Float32Array(samples.length);
      for (let i = 0; i < samples.length; i++) {
        const sr = samples[i][0], sg = samples[i][1], sb = samples[i][2];
        let bestD2 = Infinity;
        for (let c = 0; c < clusters.length; c++) {
          const dr = sr - clusters[c][0];
          const dg = sg - clusters[c][1];
          const db = sb - clusters[c][2];
          const d2 = dr * dr + dg * dg + db * db;
          if (d2 < bestD2) bestD2 = d2;
        }
        sampleDists[i] = Math.sqrt(bestD2);
      }
      sampleDists.sort();
      const spread = percentile(sampleDists, 0.85);
      tol = clamp(spread * 1.6 + 16, 24, 72);
    }

    const tol2 = tol * tol;
    const isBg = new Uint8Array(n);
    const queued = new Uint8Array(n);
    const queue = new Int32Array(n);
    let qHead = 0, qTail = 0;

    function inProtectedOval(x, y) {
      const dx = (x - protectOval.cx) / Math.max(1, protectOval.rx);
      const dy = (y - protectOval.cy) / Math.max(1, protectOval.ry);
      return dx * dx + dy * dy <= 1;
    }

    function canFlood(p) {
      const idx = p * 4;
      if (data[idx + 3] < 128) return true;
      if (!clusters.length) return false;
      const r = data[idx], g = data[idx + 1], b = data[idx + 2];
      for (let c = 0; c < clusters.length; c++) {
        const dr = r - clusters[c][0];
        const dg = g - clusters[c][1];
        const db = b - clusters[c][2];
        if (dr * dr + dg * dg + db * db < tol2) return true;
      }
      return false;
    }

    function trySeed(x, y) {
      const p = y * aw + x;
      if (queued[p] || inProtectedOval(x, y)) return;
      if (canFlood(p)) {
        queued[p] = 1;
        isBg[p] = 1;
        queue[qTail++] = p;
      }
    }

    // Seed from all four borders
    for (let x = 0; x < aw; x++) {
      trySeed(x, 0);
      trySeed(x, ah - 1);
    }
    for (let y = 0; y < ah; y++) {
      trySeed(0, y);
      trySeed(aw - 1, y);
    }

    // BFS flood fill through matching background pixels
    while (qHead < qTail) {
      const p = queue[qHead++];
      const x = p % aw;
      const y = (p - x) / aw;
      if (x > 0) trySeed(x - 1, y);
      if (x < aw - 1) trySeed(x + 1, y);
      if (y > 0) trySeed(x, y - 1);
      if (y < ah - 1) trySeed(x, y + 1);
    }

    // Build subject mask and also mark any transparent pixels as background
    const mask = new Uint8Array(n);
    for (let p = 0; p < n; p++) {
      mask[p] = (!isBg[p] && data[p * 4 + 3] >= 128) ? 1 : 0;
    }

    // Keep only the largest connected foreground component
    const visited = new Uint8Array(n);
    const compQueue = new Int32Array(n);
    let bestStart = -1;
    let bestSize = 0;
    const compId = new Int32Array(n);
    let currentId = 0;
    let bestId = 0;

    for (let p = 0; p < n; p++) {
      if (!mask[p] || visited[p]) continue;
      currentId++;
      let head = 0, tail = 0;
      compQueue[tail++] = p;
      visited[p] = 1;
      compId[p] = currentId;
      while (head < tail) {
        const cur = compQueue[head++];
        const cx = cur % aw;
        const cy = (cur - cx) / aw;
        if (cx > 0) {
          const nb = cur - 1;
          if (mask[nb] && !visited[nb]) { visited[nb] = 1; compId[nb] = currentId; compQueue[tail++] = nb; }
        }
        if (cx < aw - 1) {
          const nb = cur + 1;
          if (mask[nb] && !visited[nb]) { visited[nb] = 1; compId[nb] = currentId; compQueue[tail++] = nb; }
        }
        if (cy > 0) {
          const nb = cur - aw;
          if (mask[nb] && !visited[nb]) { visited[nb] = 1; compId[nb] = currentId; compQueue[tail++] = nb; }
        }
        if (cy < ah - 1) {
          const nb = cur + aw;
          if (mask[nb] && !visited[nb]) { visited[nb] = 1; compId[nb] = currentId; compQueue[tail++] = nb; }
        }
      }
      if (tail > bestSize) {
        bestSize = tail;
        bestId = currentId;
        bestStart = p;
      }
    }

    if (bestStart >= 0) {
      for (let p = 0; p < n; p++) {
        mask[p] = compId[p] === bestId ? 1 : 0;
      }
    }

    let outsideOvalFrac = 1;
    if (checkLeakage) {
      // Count how much of the surviving mask actually extends outside the protected oval.
      // On busy indoor rooms with dark hair touching the border, flood-fill can leak through
      // hair/clothes and leave barely anything outside the protected oval itself.
      let outsideOvalCount = 0;
      for (let y = 0; y < ah; y++) {
        for (let x = 0; x < aw; x++) {
          const p = y * aw + x;
          if (mask[p] && !inProtectedOval(x, y)) outsideOvalCount++;
        }
      }
      outsideOvalFrac = bestSize > 0 ? outsideOvalCount / bestSize : 0;
    }

    const ratio = bestSize / n;
    const failed = ratio < 0.05 || ratio > 0.92 || (checkLeakage && outsideOvalFrac < 0.22);
    return { mask, ratio, outsideOvalFrac, failed };
  }

  // Fallback soft head-and-shoulders oval when the background cannot be separated
  function makeHeadAndShouldersMask(aw, ah, face) {
    const mask = new Uint8Array(aw * ah);
    const fx = face.cx;
    const fy = face.cy - face.h * 0.04;
    const frx = face.w * 1.15;
    const fry = face.h * 1.05;
    const scx = face.cx;
    const scy = face.y + face.h * 1.85;
    const srx = Math.max(face.w * 2.15, aw * 0.38);
    const sry = Math.max(face.h * 1.35, ah * 0.48);
    for (let y = 0; y < ah; y++) {
      for (let x = 0; x < aw; x++) {
        const hdx = (x - fx) / Math.max(1, frx);
        const hdy = (y - fy) / Math.max(1, fry);
        const sdx = (x - scx) / Math.max(1, srx);
        const sdy = (y - scy) / Math.max(1, sry);
        if (hdx * hdx + hdy * hdy <= 1 || sdx * sdx + sdy * sdy <= 1) {
          mask[y * aw + x] = 1;
        }
      }
    }
    return mask;
  }

  // Find the face using YCbCr skin detection (or brightness fallback for B&W photos)
  function findFace(data, aw, ah, subjectMask) {
    const n = aw * ah;
    let subjTop = ah, subjBottom = 0;
    let satSum = 0, subjCount = 0;

    for (let y = 0; y < ah; y++) {
      for (let x = 0; x < aw; x++) {
        const p = y * aw + x;
        if (!subjectMask[p]) continue;
        if (y < subjTop) subjTop = y;
        if (y > subjBottom) subjBottom = y;
        const i = p * 4;
        const r = data[i], g = data[i + 1], b = data[i + 2];
        satSum += Math.max(r, g, b) - Math.min(r, g, b);
        subjCount++;
      }
    }

    const subjHeight = Math.max(1, subjBottom - subjTop + 1);
    const meanSat = subjCount > 0 ? satSum / subjCount : 0;
    const isGrayscale = meanSat < 16;

    const candidate = new Uint8Array(n);
    if (isGrayscale) {
      // Black-and-white fallback: brighter than 62nd percentile in upper 70% of subject
      const upperEnd = subjTop + subjHeight * 0.70;
      const lumList = [];
      for (let y = subjTop; y <= Math.min(ah - 1, Math.floor(upperEnd)); y++) {
        for (let x = 0; x < aw; x++) {
          const p = y * aw + x;
          if (!subjectMask[p]) continue;
          const i = p * 4;
          const Y = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
          lumList.push(Y);
        }
      }
      lumList.sort((a, b) => a - b);
      const cut = percentile(lumList, 0.62);
      for (let y = subjTop; y <= Math.min(ah - 1, Math.floor(upperEnd)); y++) {
        for (let x = 0; x < aw; x++) {
          const p = y * aw + x;
          if (!subjectMask[p]) continue;
          const i = p * 4;
          const Y = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
          if (Y > cut) candidate[p] = 1;
        }
      }
    } else {
      // Color skin test in YCbCr space (works across light and dark skin tones)
      const skinY = [];
      const skinMask = new Uint8Array(n);
      for (let p = 0; p < n; p++) {
        if (!subjectMask[p]) continue;
        const i = p * 4;
        const r = data[i], g = data[i + 1], b = data[i + 2];
        const Y = 0.299 * r + 0.587 * g + 0.114 * b;
        const Cb = 128 - 0.1687 * r - 0.3313 * g + 0.5 * b;
        const Cr = 128 + 0.5 * r - 0.4187 * g - 0.0813 * b;
        if (Y > 30 && Cr > 136 && Cr < 178 && Cb > 80 && Cb < 132 && r > b) {
          skinMask[p] = 1;
          skinY.push(Y);
        }
      }
      skinY.sort((a, b) => a - b);
      const minBright = percentile(skinY, 0.90) * 0.55;
      for (let p = 0; p < n; p++) {
        if (!skinMask[p]) continue;
        const i = p * 4;
        const Y = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        if (Y > minBright) candidate[p] = 1;
      }
    }

    // Connected blobs scoring
    const minBlob = Math.max(30, Math.round(n * 0.0004));
    const visited = new Uint8Array(n);
    const queue = new Int32Array(n);
    let bestScore = -1;
    let bestPixels = null;
    let bestBox = null;

    for (let p = 0; p < n; p++) {
      if (!candidate[p] || visited[p]) continue;
      let head = 0, tail = 0;
      queue[tail++] = p;
      visited[p] = 1;
      let minX = aw, maxX = 0, minY = ah, maxY = 0;
      let sumX = 0, sumY = 0;
      let touchesEdge = false;

      while (head < tail) {
        const cur = queue[head++];
        const cx = cur % aw;
        const cy = (cur - cx) / aw;
        if (cx < minX) minX = cx;
        if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy;
        if (cy > maxY) maxY = cy;
        sumX += cx;
        sumY += cy;
        if (cx === 0 || cx === aw - 1 || cy === 0 || cy === ah - 1) touchesEdge = true;

        if (cx > 0) {
          const nb = cur - 1;
          if (candidate[nb] && !visited[nb]) { visited[nb] = 1; queue[tail++] = nb; }
        }
        if (cx < aw - 1) {
          const nb = cur + 1;
          if (candidate[nb] && !visited[nb]) { visited[nb] = 1; queue[tail++] = nb; }
        }
        if (cy > 0) {
          const nb = cur - aw;
          if (candidate[nb] && !visited[nb]) { visited[nb] = 1; queue[tail++] = nb; }
        }
        if (cy < ah - 1) {
          const nb = cur + aw;
          if (candidate[nb] && !visited[nb]) { visited[nb] = 1; queue[tail++] = nb; }
        }
      }

      if (tail < minBlob) continue;
      const bw = maxX - minX + 1;
      const bh = maxY - minY + 1;
      const aspect = bh / Math.max(1, bw);
      const fill = tail / Math.max(1, bw * bh);
      const shapeAspect = (aspect >= 0.7 && aspect <= 3.0) ? 1.0 : 0.35;
      const shapeFill = fill > 0.4 ? 1.0 : fill > 0.25 ? 0.6 : 0.3;
      const edgeFactor = touchesEdge ? 0.12 : 1.0;
      const sizeFactor = tail > 0.25 * n ? 0.1 : 1.0;

      const avgX = sumX / tail;
      const centrality = Math.max(0.25, 1.0 - Math.abs(avgX / aw - 0.5) * 1.4);
      const topness = Math.max(0.25, 1.0 - clamp((minY - subjTop) / subjHeight, 0, 1) * 0.65);

      const score = Math.sqrt(tail) * shapeAspect * shapeFill * edgeFactor * sizeFactor * centrality * topness;
      if (score > bestScore) {
        bestScore = score;
        bestPixels = queue.slice(0, tail);
        bestBox = { minX, maxX, minY, maxY, bw, bh };
      }
    }

    if (!bestBox || !bestPixels) {
      const w = aw * 0.32;
      const h = w * 1.32;
      const cx = aw * 0.5;
      const y = ah * 0.16;
      return {
        x: cx - w / 2, y, w, h, cx, cy: y + h / 2,
        rx: w * 0.5 * 1.06, ry: h * 0.5 * 1.06,
        found: false
      };
    }

    // Size the face from the top 45% of the blob's rows (before neck/shoulders/hands)
    const topEnd = bestBox.minY + bestBox.bh * 0.45;
    const rowMin = new Int32Array(ah).fill(aw);
    const rowMax = new Int32Array(ah).fill(-1);
    let topSumX = 0, topCount = 0;

    for (let i = 0; i < bestPixels.length; i++) {
      const p = bestPixels[i];
      const px = p % aw;
      const py = (p - px) / aw;
      if (py <= topEnd) {
        if (px < rowMin[py]) rowMin[py] = px;
        if (px > rowMax[py]) rowMax[py] = px;
        topSumX += px;
        topCount++;
      }
    }

    const rowWidths = [];
    let rowCentreSum = 0;
    for (let y = bestBox.minY; y <= Math.min(ah - 1, Math.floor(topEnd)); y++) {
      if (rowMax[y] >= rowMin[y]) {
        rowWidths.push(rowMax[y] - rowMin[y] + 1);
        rowCentreSum += (rowMin[y] + rowMax[y]) * 0.5;
      }
    }
    rowWidths.sort((a, b) => a - b);
    const faceW = Math.max(16, percentile(rowWidths, 0.70) || bestBox.bw * 0.7);
    const faceH = 1.32 * faceW;
    const faceCX = rowWidths.length ? rowCentreSum / rowWidths.length : (topSumX / Math.max(1, topCount));
    const faceY = bestBox.minY - 0.08 * faceW;

    return {
      x: faceCX - faceW * 0.5,
      y: faceY,
      w: faceW,
      h: faceH,
      cx: faceCX,
      cy: faceY + faceH * 0.5,
      rx: faceW * 0.5 * 1.06,
      ry: faceH * 0.5 * 1.06,
      found: true
    };
  }

  // Run full photo pipeline: background removal, face detection, auto-crop, exposure, skin map, bust curve
  function analyzePhoto(img) {
    const origW = img.naturalWidth || img.width;
    const origH = img.naturalHeight || img.height;

    let sample = sampleImageToCanvas(img, 0, 0, origW, origH, ANALYSIS_WIDTH);
    let aw = sample.aw, ah = sample.ah, data = sample.data;

    // Pass 1 background removal with default protected oval
    let bg = removeBackground(data, aw, ah, {
      cx: aw * 0.50, cy: ah * 0.42, rx: aw * 0.13, ry: ah * 0.18
    });
    let face = findFace(data, aw, ah, bg.failed ? new Uint8Array(aw * ah).fill(1) : bg.mask);

    // Small person (full-body or group photo): crop original image and redo (a) and (b) once
    if (face.found && face.h < ah * 0.24 && face.w < aw * 0.26) {
      const toOrigX = origW / aw;
      const toOrigY = origH / ah;
      const cropW = Math.min(origW, face.w * 3.6 * toOrigX);
      const cropH = Math.min(origH, face.h * 3.3 * toOrigY);
      const cropX = clamp(face.cx * toOrigX - cropW * 0.5, 0, Math.max(0, origW - cropW));
      const cropY = clamp((face.y - 0.75 * face.h) * toOrigY, 0, Math.max(0, origH - cropH));

      sample = sampleImageToCanvas(img, cropX, cropY, cropW, cropH, ANALYSIS_WIDTH);
      aw = sample.aw; ah = sample.ah; data = sample.data;

      bg = removeBackground(data, aw, ah, {
        cx: aw * 0.50, cy: ah * 0.42, rx: aw * 0.13, ry: ah * 0.18
      });
      face = findFace(data, aw, ah, bg.failed ? new Uint8Array(aw * ah).fill(1) : bg.mask);
    }

    // Final pass background removal protecting 1.2x the face oval
    // (checkLeakage = true so busy rooms where flood-fill eats hair/shoulders fall back cleanly)
    const finalBg = removeBackground(data, aw, ah, {
      cx: face.cx, cy: face.cy, rx: face.rx * 1.2, ry: face.ry * 1.2
    }, true);
    const subjectMask = finalBg.failed ? makeHeadAndShouldersMask(aw, ah, face) : finalBg.mask;

    const n = aw * ah;
    const oldL = new Float32Array(n);
    const subjLums = [];
    for (let p = 0; p < n; p++) {
      const i = p * 4;
      const l = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
      oldL[p] = l;
      if (subjectMask[p]) subjLums.push(l);
    }
    subjLums.sort((a, b) => a - b);
    const p2 = percentile(subjLums, 0.02);
    const p985 = percentile(subjLums, 0.985);
    const range = Math.max(0.01, p985 - p2);

    // Find face 60th-percentile stretched brightness and solve gamma so it sits at 0.66
    const faceStretched = [];
    for (let y = Math.max(0, Math.floor(face.cy - face.ry)); y <= Math.min(ah - 1, Math.ceil(face.cy + face.ry)); y++) {
      for (let x = Math.max(0, Math.floor(face.cx - face.rx)); x <= Math.min(aw - 1, Math.ceil(face.cx + face.rx)); x++) {
        const dx = (x - face.cx) / Math.max(1, face.rx);
        const dy = (y - face.cy) / Math.max(1, face.ry);
        if (dx * dx + dy * dy <= 1) {
          const p = y * aw + x;
          if (subjectMask[p]) {
            faceStretched.push(clamp((oldL[p] - p2) / range, 0, 1));
          }
        }
      }
    }
    faceStretched.sort((a, b) => a - b);
    const face60 = clamp(percentile(faceStretched, 0.60) || 0.5, 0.05, 0.95);
    const gamma = clamp(Math.log(0.66) / Math.log(face60), 0.28, 3.8);

    // Apply exposure stretch + gamma, scaling RGB by newL / oldL to keep hue
    const expRGB = new Float32Array(n * 3);
    const lum = new Float32Array(n);
    for (let p = 0; p < n; p++) {
      const i = p * 4;
      const stretched = clamp((oldL[p] - p2) / range, 0, 1);
      const newL = Math.pow(stretched, gamma);
      lum[p] = newL;
      if (oldL[p] > 0.002) {
        const ratio = newL / oldL[p];
        expRGB[p * 3] = clamp(data[i] * ratio, 0, 255);
        expRGB[p * 3 + 1] = clamp(data[i + 1] * ratio, 0, 255);
        expRGB[p * 3 + 2] = clamp(data[i + 2] * ratio, 0, 255);
      } else {
        const v = newL * 255;
        expRGB[p * 3] = v;
        expRGB[p * 3 + 1] = v;
        expRGB[p * 3 + 2] = v;
      }
    }

    // Average face colour from centre half of the face oval
    let fR = 0, fG = 0, fB = 0, fL = 0, fCount = 0;
    const hrx = Math.max(1, face.rx * 0.5);
    const hry = Math.max(1, face.ry * 0.5);
    for (let y = Math.max(0, Math.floor(face.cy - hry)); y <= Math.min(ah - 1, Math.ceil(face.cy + hry)); y++) {
      for (let x = Math.max(0, Math.floor(face.cx - hrx)); x <= Math.min(aw - 1, Math.ceil(face.cx + hrx)); x++) {
        const dx = (x - face.cx) / hrx;
        const dy = (y - face.cy) / hry;
        if (dx * dx + dy * dy <= 1) {
          const p = y * aw + x;
          fR += expRGB[p * 3];
          fG += expRGB[p * 3 + 1];
          fB += expRGB[p * 3 + 2];
          fL += lum[p];
          fCount++;
        }
      }
    }
    const avgFR = fCount ? fR / fCount : 210;
    const avgFG = fCount ? fG / fCount : 175;
    const avgFB = fCount ? fB / fCount : 150;
    const faceBright = fCount ? fL / fCount : 0.6;
    const FACE_L = Math.max(0.3, faceBright);

    // Skin map: RGB distance < 62 from face average colour and brightness > 0.6 * faceBright
    const skinMap = new Uint8Array(n);
    const inFaceOval = new Uint8Array(n);
    const bustMask = new Uint8Array(n);
    let skinArea = 0;
    let headTop = ah;

    for (let y = 0; y < ah; y++) {
      for (let x = 0; x < aw; x++) {
        const p = y * aw + x;
        const fdx = (x - face.cx) / Math.max(1, face.rx);
        const fdy = (y - face.cy) / Math.max(1, face.ry);
        const onFace = (fdx * fdx + fdy * fdy <= 1);
        inFaceOval[p] = onFace ? 1 : 0;

        if (!subjectMask[p]) continue;
        if (y < headTop) headTop = y;

        // Bust curve so the straight bottom edge dissolves into rounded shoulders
        const dxNorm = (x - face.cx) / (aw * 0.5);
        const maxY = ah * 0.985 - ah * 0.06 * dxNorm * dxNorm;
        const inBust = y < maxY;
        if (inBust) bustMask[p] = 1;

        const dr = expRGB[p * 3] - avgFR;
        const dg = expRGB[p * 3 + 1] - avgFG;
        const db = expRGB[p * 3 + 2] - avgFB;
        const isSkin = (dr * dr + dg * dg + db * db < 62 * 62) && (lum[p] > 0.6 * faceBright);
        skinMap[p] = isSkin ? 1 : 0;

        if (inBust && (onFace || isSkin)) skinArea++;
      }
    }

    // Integral image of luminance for fast 17x17 local average checks on the face
    const stride = aw + 1;
    const integral = new Float64Array(stride * (ah + 1));
    for (let y = 0; y < ah; y++) {
      let rowSum = 0;
      const base = (y + 1) * stride;
      const prev = y * stride;
      for (let x = 0; x < aw; x++) {
        rowSum += lum[y * aw + x];
        integral[base + x + 1] = integral[prev + x + 1] + rowSum;
      }
    }

    // 3x3 blurred luminance gradient magnitude for hair & clothing line art
    const blurL = new Float32Array(n);
    for (let y = 0; y < ah; y++) {
      const y0 = Math.max(0, y - 1);
      const y1 = Math.min(ah - 1, y + 1);
      for (let x = 0; x < aw; x++) {
        const x0 = Math.max(0, x - 1);
        const x1 = Math.min(aw - 1, x + 1);
        let sum = 0, cnt = 0;
        for (let yy = y0; yy <= y1; yy++) {
          for (let xx = x0; xx <= x1; xx++) {
            sum += lum[yy * aw + xx];
            cnt++;
          }
        }
        blurL[y * aw + x] = sum / cnt;
      }
    }

    const grad = new Float32Array(n);
    const nonSkinGrads = [];
    for (let y = 1; y < ah - 1; y++) {
      for (let x = 1; x < aw - 1; x++) {
        const p = y * aw + x;
        if (!bustMask[p] || skinMap[p] || inFaceOval[p]) continue;
        const gx = blurL[p + 1] - blurL[p - 1];
        const gy = blurL[p + aw] - blurL[p - aw];
        const g = Math.hypot(gx, gy);
        grad[p] = g;
        nonSkinGrads.push(g);
      }
    }
    nonSkinGrads.sort((a, b) => a - b);
    const gradCutoff = percentile(nonSkinGrads, 0.62);

    // Real silhouette edge points (only when background separation succeeded,
    // so fallback head-and-shoulders ovals never draw an artificial border line)
    const edgePoints = [];
    if (!finalBg.failed) {
      for (let y = 1; y < ah - 1; y++) {
        for (let x = 1; x < aw - 1; x++) {
          const p = y * aw + x;
          if (!subjectMask[p]) continue;
          const dxNorm = (x - face.cx) / (aw * 0.5);
          const maxY = ah * 0.985 - ah * 0.06 * dxNorm * dxNorm;
          if (y >= maxY - 2) continue;

          const isEdge = !subjectMask[p - 1] || !subjectMask[p + 1] || !subjectMask[p - aw] || !subjectMask[p + aw];
          if (!isEdge) continue;

          // Inward normal pointing away from background so edge colour avoids bright rim halos
          let nx = 0, ny = 0;
          for (let dy = -2; dy <= 2; dy++) {
            for (let dx = -2; dx <= 2; dx++) {
              const xx = x + dx, yy = y + dy;
              if (xx >= 0 && xx < aw && yy >= 0 && yy < ah && subjectMask[yy * aw + xx]) {
                nx += dx;
                ny += dy;
              }
            }
          }
          const nLen = Math.hypot(nx, ny);
          if (nLen > 1e-4) { nx /= nLen; ny /= nLen; }
          else { nx = 0; ny = 0; }
          edgePoints.push({ x, y, nx, ny });
        }
      }
    }

    // Sorted strongest-first candidate line pixels (top 38% non-skin gradient)
    const lineCandidates = [];
    for (let p = 0; p < n; p++) {
      if (grad[p] > 0 && grad[p] >= gradCutoff) {
        const x = p % aw;
        const y = (p - x) / aw;
        lineCandidates.push({ x, y, g: grad[p] });
      }
    }
    lineCandidates.sort((a, b) => b.g - a.g);

    // Precompute rich tinted skin fallback colour for blinking eyelids
    const tintedSkin = tintColor(avgFR, avgFG, avgFB, faceBright, true);

    return {
      aw, ah, face, subjectMask, bustMask, skinMap, inFaceOval,
      expRGB, lum, integral, stride, FACE_L, faceBright,
      skinArea: Math.max(100, skinArea),
      headTop, edgePoints, lineCandidates,
      avgSkinR: tintedSkin.r, avgSkinG: tintedSkin.g, avgSkinB: tintedSkin.b
    };
  }

  // ASCII-art-inspired rich colour tinting for drone dots
  function tintColor(r, g, b, L, isSkin) {
    let cr = r * 1.35 + 30;
    let cg = g * 1.35 + 20;
    let cb = b * 1.35 + 25;
    const mean = (cr + cg + cb) / 3;
    cr = Math.max(0, mean + (cr - mean) * 1.45);
    cg = Math.max(0, mean + (cg - mean) * 1.45);
    cb = Math.max(0, mean + (cb - mean) * 1.45);
    const mx = Math.max(cr, cg, cb, 1);
    cr = (cr / mx) * 255;
    cg = (cg / mx) * 255;
    cb = (cb / mx) * 255;
    if (isSkin) {
      const v = Math.min(1, 0.5 + 0.7 * Math.pow(Math.max(0, L), 0.9));
      return { r: cr * v, g: cg * v, b: cb * v };
    }
    // Hair & clothing lines lifted toward white so strands read clearly
    return {
      r: Math.min(255, cr * 0.62 + 255 * 0.3),
      g: Math.min(255, cg * 0.62 + 255 * 0.3),
      b: Math.min(255, cb * 0.62 + 255 * 0.3)
    };
  }

  function localAvg17(ap, x, y) {
    const r = 8;
    const x0 = Math.max(0, Math.round(x) - r);
    const y0 = Math.max(0, Math.round(y) - r);
    const x1 = Math.min(ap.aw - 1, Math.round(x) + r);
    const y1 = Math.min(ap.ah - 1, Math.round(y) + r);
    const s = ap.stride;
    const I = ap.integral;
    const sum = I[(y1 + 1) * s + (x1 + 1)] - I[y0 * s + (x1 + 1)] - I[(y1 + 1) * s + x0] + I[y0 * s + x0];
    return sum / Math.max(1, (x1 - x0 + 1) * (y1 - y0 + 1));
  }

  function samplePatch(ap, cx, cy, rad) {
    const x0 = Math.max(0, Math.floor(cx - rad));
    const y0 = Math.max(0, Math.floor(cy - rad));
    const x1 = Math.min(ap.aw - 1, Math.ceil(cx + rad));
    const y1 = Math.min(ap.ah - 1, Math.ceil(cy + rad));
    let sr = 0, sg = 0, sb = 0, sl = 0;
    let cnt = 0, skinCnt = 0, darkCnt = 0, eyeDarkCnt = 0, eyeWhiteCnt = 0;
    const darkThresh = ap.FACE_L * 0.38;

    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const p = y * ap.aw + x;
        const r = ap.expRGB[p * 3];
        const g = ap.expRGB[p * 3 + 1];
        const b = ap.expRGB[p * 3 + 2];
        const l = ap.lum[p];
        sr += r; sg += g; sb += b; sl += l;
        cnt++;
        if (ap.skinMap[p]) skinCnt++;
        if (l < darkThresh) darkCnt++;
        if (l < ap.FACE_L * 0.42) eyeDarkCnt++;
        const hsv = rgbToHsv(r, g, b);
        if (l > ap.FACE_L * 0.85 && hsv.s < 0.28) eyeWhiteCnt++;
      }
    }
    if (!cnt) return null;
    return {
      r: sr / cnt, g: sg / cnt, b: sb / cnt, L: sl / cnt,
      skinFrac: skinCnt / cnt,
      darkFrac: darkCnt / cnt,
      hasEyeContrast: eyeDarkCnt > 0 && eyeWhiteCnt > 0
    };
  }

  // Fast spatial hash for minimum-distance checks between drones
  class SpatialHash {
    constructor(cellSize) {
      this.cell = Math.max(1, cellSize);
      this.buckets = new Map();
    }
    _key(cx, cy) {
      return (cx + 32768) * 65536 + (cy + 32768);
    }
    canPlace(x, y, minDist) {
      const c = this.cell;
      const md2 = minDist * minDist;
      const reach = Math.ceil(minDist / c);
      const bx = Math.floor(x / c);
      const by = Math.floor(y / c);
      for (let dy = -reach; dy <= reach; dy++) {
        for (let dx = -reach; dx <= reach; dx++) {
          const list = this.buckets.get(this._key(bx + dx, by + dy));
          if (!list) continue;
          for (let i = 0; i < list.length; i += 2) {
            const ddx = list[i] - x;
            const ddy = list[i + 1] - y;
            if (ddx * ddx + ddy * ddy < md2) return false;
          }
        }
      }
      return true;
    }
    add(x, y) {
      const k = this._key(Math.floor(x / this.cell), Math.floor(y / this.cell));
      let list = this.buckets.get(k);
      if (!list) {
        list = [];
        this.buckets.set(k, list);
      }
      list.push(x, y);
    }
  }

  // Build single-stroke drone lettering underneath the portrait
  function buildNameDrones(name, centerX, topY, textH) {
    if (!name || textH <= 0) return [];
    const chars = Array.from(name);
    const letterW = 4;
    const gapU = 1.6;
    const spaceW = 2.6;

    // Compute total width in font units
    let totalUnits = 0;
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      if (ch === ' ') totalUnits += spaceW;
      else if (GLYPHS[ch]) totalUnits += letterW;
      else continue;
      if (i < chars.length - 1) totalUnits += gapU;
    }
    if (totalUnits <= 0) return [];

    let unit = textH / 6;
    const maxW = W * 0.82;
    if (totalUnits * unit > maxW) {
      unit = maxW / totalUnits;
    }

    const startX = centerX - (totalUnits * unit) * 0.5;
    const step = 0.78 * unit;
    const minDist = 0.7 * step;
    const hash = new SpatialHash(Math.max(2, step));
    const list = [];

    let cursorU = 0;
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      if (ch === ' ') {
        cursorU += spaceW + gapU;
        continue;
      }
      const strokes = GLYPHS[ch];
      if (!strokes) continue;

      for (let s = 0; s < strokes.length; s++) {
        const poly = strokes[s];
        if (poly.length === 1 || (poly.length === 2 && poly[0][0] === poly[1][0] && poly[0][1] === poly[1][1])) {
          const px = startX + (cursorU + poly[0][0]) * unit;
          const py = topY + poly[0][1] * unit;
          if (hash.canPlace(px, py, minDist)) {
            hash.add(px, py);
            list.push({ x: px, y: py });
          }
          continue;
        }
        // Sample evenly along every segment of the polyline
        let carry = 0;
        for (let k = 0; k < poly.length - 1; k++) {
          const x0 = startX + (cursorU + poly[k][0]) * unit;
          const y0 = topY + poly[k][1] * unit;
          const x1 = startX + (cursorU + poly[k + 1][0]) * unit;
          const y1 = topY + poly[k + 1][1] * unit;
          const segLen = Math.hypot(x1 - x0, y1 - y0);
          if (segLen < 1e-4) continue;
          let d = k === 0 ? 0 : carry;
          while (d <= segLen) {
            const t = d / segLen;
            const px = lerp(x0, x1, t);
            const py = lerp(y0, y1, t);
            if (hash.canPlace(px, py, minDist)) {
              hash.add(px, py);
              list.push({ x: px, y: py });
            }
            d += step;
          }
          carry = d - segLen;
        }
        // Ensure final endpoint is represented
        const last = poly[poly.length - 1];
        const ex = startX + (cursorU + last[0]) * unit;
        const ey = topY + last[1] * unit;
        if (hash.canPlace(ex, ey, minDist)) {
          hash.add(ex, ey);
          list.push({ x: ex, y: ey });
        }
      }
      cursorU += letterW + gapU;
    }

    const r = 255, g = 196, b = 140;
    const color = toCssRgb(r, g, b);
    const coreColor = toCoreCssRgb(r, g, b);
    return list.map(pt => ({
      tx: pt.x, ty: pt.y,
      px: 0, py: 0,
      r, g, b,
      color, coreColor,
      baseAlpha: 1,
      isPortrait: false,
      isHair: false,
      isEye: false,
      isEyelid: false,
      isName: true,
      d: Math.random() * 0.22
    }));
  }

  // ---------- 3 & 4. Layout & Drone Placement ----------
  function rebuildDrones() {
    drones = [];
    activeDrones = [];

    if (!analyzedPhoto) {
      layoutInfo.avoidBox = null;
      return;
    }

    const ap = analyzedPhoto;
    const { aw, ah, face } = ap;
    const name = currentName;

    // Layout geometry
    const textH = name ? Math.min(H * 0.06, W * 0.1) : 0;
    const gap = name ? H * 0.02 : 0;
    const room = horizon - H * (W > H ? 0.14 : 0.11);
    const scale = Math.min((W * 0.9) / aw, (room - textH - gap) / ah);
    const portraitW = aw * scale;
    const portraitH = ah * scale;
    const spare = room - portraitH - gap - textH;
    const top = Math.max(H * 0.025, W > H ? (spare - H * 0.04) : (spare * 0.45));
    const left = (W - portraitW) * 0.5;
    const blockH = portraitH + gap + textH;

    // Drone spacing & sampling patch radius
    const sp = Math.max(5, Math.sqrt(
      (ap.skinArea * scale * scale) / (2400 * 0.62 * clamp(portraitW / 900, 0.6, 1))
    ));
    const rad = Math.max(1, Math.round((sp / scale) * 0.4));
    const dotR = Math.max(1.4, sp * 0.2);

    const hash = new SpatialHash(sp);

    function addDrone(px, py, r, g, b, opts) {
      const tx = left + px * scale;
      const ty = top + py * scale;
      const fade = 0.12 + 0.88 * smoothstep((ah * 0.985 - py) / (ah * 0.2));
      const drone = {
        tx, ty, px, py,
        r, g, b,
        color: toCssRgb(r, g, b),
        coreColor: toCoreCssRgb(r, g, b),
        baseAlpha: fade,
        isPortrait: true,
        isHair: !!(opts && opts.isHair),
        isEye: !!(opts && opts.isEye),
        isEyelid: !!(opts && opts.isEyelid),
        isName: false,
        d: Math.random() * 0.22
      };
      drones.push(drone);
      if (!drone.isEyelid) {
        activeDrones.push(drone);
      }
      return drone;
    }

    // 1) Silhouette along the real edge of the subject (sampled 2.2*rad inside)
    for (let i = 0; i < ap.edgePoints.length; i++) {
      const ep = ap.edgePoints[i];
      const tx = left + ep.x * scale;
      const ty = top + ep.y * scale;
      if (!hash.canPlace(tx, ty, 0.92 * sp)) continue;

      const sx = clamp(ep.x + ep.nx * 2.2 * rad, 0, aw - 1);
      const sy = clamp(ep.y + ep.ny * 2.2 * rad, 0, ah - 1);
      const patch = samplePatch(ap, sx, sy, rad);
      if (!patch) continue;

      const pIdx = Math.round(sy) * aw + Math.round(sx);
      const isSkin = ap.inFaceOval[pIdx] === 1 || ap.skinMap[pIdx] === 1;
      const c = tintColor(patch.r, patch.g, patch.b, patch.L, isSkin);
      hash.add(tx, ty);
      addDrone(ep.x, ep.y, c.r, c.g, c.b, { isHair: !isSkin && patch.L < ap.FACE_L * 0.72 });
    }

    // 2) Skin fill on an even hex grid with face-clarity feature gaps
    const rowStep = sp * 0.866;
    const eyeTopY = face.y + face.h * 0.12;
    const eyeBotY = face.y + face.h * 0.50;
    let rowIdx = 0;
    for (let sy = top; sy <= top + portraitH; sy += rowStep, rowIdx++) {
      const xOffset = (rowIdx & 1) ? sp * 0.5 : 0;
      const py = (sy - top) / scale;
      if (py < 0 || py >= ah) continue;
      for (let sx = left + xOffset; sx <= left + portraitW; sx += sp) {
        const px = (sx - left) / scale;
        if (px < 0 || px >= aw) continue;
        const pIdx = Math.round(py) * aw + Math.round(px);
        if (!ap.bustMask[pIdx]) continue;

        const onFace = ap.inFaceOval[pIdx] === 1;
        const patch = samplePatch(ap, px, py, rad);
        if (!patch) continue;

        if (!onFace && patch.skinFrac <= 0.5) continue;
        if (!hash.canPlace(sx, sy, 0.62 * sp)) continue;

        // Face clarity: turn eyes, brows, nostrils, and smile into sharp dark gaps
        if (onFace) {
          const avg17 = localAvg17(ap, px, py);
          const hsv = rgbToHsv(patch.r, patch.g, patch.b);
          const isLip = (hsv.h < 15 || hsv.h > 335) && hsv.s > 0.3;
          const tooDarkPatch = patch.darkFrac > 0.30;
          const belowLocal = patch.L < avg17 * 0.80 && !isLip;
          const belowFaceMin = patch.L < ap.FACE_L * 0.60;

          if (tooDarkPatch || belowLocal || belowFaceMin) {
            // Hidden eyelid drone lights up during blinks inside eye region
            if (py >= eyeTopY && py <= eyeBotY) {
              addDrone(px, py, ap.avgSkinR, ap.avgSkinG, ap.avgSkinB, { isEyelid: true });
            }
            continue;
          }
        }

        const isEyeDrone = onFace && py >= eyeTopY && py <= eyeBotY && patch.hasEyeContrast;
        const c = tintColor(patch.r, patch.g, patch.b, patch.L, true);
        hash.add(sx, sy);
        addDrone(px, py, c.r, c.g, c.b, { isEye: isEyeDrone });
      }
    }

    // 3) Hair & clothes as crisp lines (strongest 38% gradient, never filled)
    for (let i = 0; i < ap.lineCandidates.length; i++) {
      const cand = ap.lineCandidates[i];
      const sx = left + cand.x * scale;
      const sy = top + cand.y * scale;
      if (!hash.canPlace(sx, sy, 0.98 * sp)) continue;

      const patch = samplePatch(ap, cand.x, cand.y, rad);
      if (!patch) continue;
      const c = tintColor(patch.r, patch.g, patch.b, patch.L, false);
      hash.add(sx, sy);
      addDrone(cand.x, cand.y, c.r, c.g, c.b, { isHair: patch.L < ap.FACE_L * 0.85 });
    }

    // Single-stroke drone name underneath the portrait
    if (name) {
      const nameDrones = buildNameDrones(name, W * 0.5, top + portraitH + gap, textH);
      for (let i = 0; i < nameDrones.length; i++) {
        drones.push(nameDrones[i]);
        activeDrones.push(nameDrones[i]);
      }
    }

    // Assign launch spots behind the skyline (10 rows, sorted left-to-right by target x)
    const N = activeDrones.length;
    const byX = activeDrones.slice().sort((a, b) => a.tx - b.tx);
    const rows = 10;
    const cols = Math.max(1, Math.ceil(N / rows));
    for (let i = 0; i < N; i++) {
      const row = i % rows;
      const col = Math.floor(i / rows);
      byX[i].lx = W * 0.06 + (cols > 1 ? col / (cols - 1) : 0.5) * W * 0.88;
      byX[i].ly = H * 0.975 + row * H * 0.0016;
    }

    // Fibonacci sphere paired spatially by y-band and x order with portrait targets
    const fib = [];
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const y = N > 1 ? -1 + (2 * i) / (N - 1) : 0; // top (-1) to bottom (+1) in screen space
      const radAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      fib.push({ x: Math.cos(theta) * radAtY, y, z: Math.sin(theta) * radAtY });
    }
    const sphereByY = fib.sort((a, b) => a.y - b.y);
    const targetByY = activeDrones.slice().sort((a, b) => a.ty - b.ty);
    const bands = Math.max(1, Math.round(Math.sqrt(N) / 1.4));

    for (let b = 0; b < bands; b++) {
      const s0 = Math.floor((b * N) / bands);
      const s1 = Math.floor(((b + 1) * N) / bands);
      if (s1 <= s0) continue;
      const sb = sphereByY.slice(s0, s1).sort((a, c) => a.x - c.x);
      const tb = targetByY.slice(s0, s1).sort((a, c) => a.tx - c.tx);
      for (let i = 0; i < sb.length; i++) {
        tb[i].gx = sb[i].x;
        tb[i].gy = sb[i].y;
        tb[i].gz = sb[i].z;
      }
    }

    // Compute tight visible drone bounds so fireworks stay safely around the portrait
    let minDX = W, maxDX = 0, minDY = H, maxDY = 0;
    for (let i = 0; i < activeDrones.length; i++) {
      const dr = activeDrones[i];
      if (dr.tx < minDX) minDX = dr.tx;
      if (dr.tx > maxDX) maxDX = dr.tx;
      if (dr.ty < minDY) minDY = dr.ty;
      if (dr.ty > maxDY) maxDY = dr.ty;
    }
    const pad = Math.min(W, H) * 0.10;
    const avoidBox = activeDrones.length ? {
      x0: minDX - pad, y0: minDY - pad,
      x1: maxDX + pad, y1: maxDY + pad
    } : null;

    layoutInfo = {
      left, top, portraitW, portraitH, blockH, gap, textH, scale, sp, dotR,
      cx: W * 0.5,
      cy: top + blockH * 0.47,
      globeRadius: 0.4 * Math.min(W, blockH),
      faceCX: left + face.cx * scale,
      faceBCY: top + (face.y + face.h) * scale,
      headTop: ap.headTop,
      avgSkinR: ap.avgSkinR,
      avgSkinG: ap.avgSkinG,
      avgSkinB: ap.avgSkinB,
      avgSkinColor: toCssRgb(ap.avgSkinR, ap.avgSkinG, ap.avgSkinB),
      avgSkinCore: toCoreCssRgb(ap.avgSkinR, ap.avgSkinG, ap.avgSkinB),
      avoidBox
    };
  }

  // ---------- 6. Fireworks ----------
  function pickBurstTarget() {
    const avoid = layoutInfo.avoidBox;
    for (let attempt = 0; attempt < 30; attempt++) {
      const x = W * (0.04 + Math.random() * 0.92);
      const y = horizon * (0.08 + Math.random() * 0.72);
      if (!avoid || x < avoid.x0 || x > avoid.x1 || y < avoid.y0 || y > avoid.y1) {
        return { x, y };
      }
    }
    // Fallback to left or right side of portrait
    const leftSide = Math.random() < 0.5;
    return {
      x: leftSide ? W * (0.05 + Math.random() * 0.12) : W * (0.83 + Math.random() * 0.12),
      y: horizon * (0.14 + Math.random() * 0.42)
    };
  }

  function launchRocket(silent) {
    const target = pickBurstTarget();
    const duration = 0.9 + Math.random() * 0.6;
    rockets.push({
      x0: target.x + (Math.random() - 0.5) * 40,
      y0: horizon,
      x1: target.x,
      y1: target.y,
      x: target.x,
      y: horizon,
      px: target.x,
      py: horizon,
      age: 0,
      duration,
      silent: !!silent
    });
    if (!silent) {
      AudioFX.playLaunch(target.x, duration);
    }
  }

  function createBurst(x, y, silent, forceWillow) {
    const count = Math.floor(110 + Math.random() * 81);
    const shortSide = Math.min(W, H);
    const baseSpeed = shortSide * (0.20 + Math.random() * 0.12);
    const isRing = Math.random() < 0.30;
    const isWillow = forceWillow !== undefined ? forceWillow : Math.random() < 0.18;
    const pal = FW_PALETTES[Math.floor(Math.random() * FW_PALETTES.length)];
    const hue = pal[0] + Math.random() * (pal[1] - pal[0]);
    const color = isWillow ? 'rgb(255,200,120)' : `hsl(${hue.toFixed(1)},100%,64%)`;
    const flashColor = isWillow ? 'rgba(255,205,130,' : `hsla(${hue.toFixed(1)},100%,68%,`;

    for (let i = 0; i < count; i++) {
      const ang = isRing ? (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.04 : Math.random() * Math.PI * 2;
      const spd = isRing ? baseSpeed : baseSpeed * (0.35 + Math.random() * 0.65);
      const maxLife = isWillow ? (2.6 + Math.random() * 1.0) : (1.3 + Math.random() * 0.9);
      sparks.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        age: 0,
        maxLife,
        drag: isWillow ? 1.6 : 1.1,
        color
      });
    }

    flashes.push({
      x, y,
      radius: shortSide * 0.32,
      age: 0,
      duration: 0.6,
      colorPrefix: flashColor
    });

    if (!silent) {
      AudioFX.playBurst(x, y, isWillow);
    }
  }

  function updateFireworks(dt) {
    // Launch cadence increases during the portrait hold (6..20 s)
    nextLaunchIn -= dt;
    if (nextLaunchIn <= 0) {
      const activeShow = currentImg && showTime >= 6 && showTime <= 20;
      launchRocket(false);
      if (activeShow && Math.random() < 0.32) {
        launchRocket(false);
      }
      nextLaunchIn = activeShow ? (0.3 + Math.random() * 0.5) : (0.9 + Math.random() * 1.3);
    }

    // Update rising rockets (ease-out flight)
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.px = r.x;
      r.py = r.y;
      r.age += dt;
      const u = clamp(r.age / r.duration, 0, 1);
      const e = 1 - (1 - u) * (1 - u);
      r.x = lerp(r.x0, r.x1, u);
      r.y = lerp(r.y0, r.y1, e);
      if (u >= 1) {
        createBurst(r.x1, r.y1, r.silent);
        rockets.splice(i, 1);
      }
    }

    // Update burst sparks with drag and gravity
    const gravity = H * 0.09;
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.age += dt;
      if (s.age >= s.maxLife) {
        sparks.splice(i, 1);
        continue;
      }
      const damp = Math.exp(-s.drag * dt);
      s.vx *= damp;
      s.vy = s.vy * damp + gravity * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    }

    // Update radial burst flashes
    for (let i = flashes.length - 1; i >= 0; i--) {
      flashes[i].age += dt;
      if (flashes[i].age >= flashes[i].duration) {
        flashes.splice(i, 1);
      }
    }
  }

  function drawFireworks(targetCtx) {
    targetCtx.save();
    targetCtx.globalCompositeOperation = 'lighter';

    // Soft radial burst flashes
    for (let i = 0; i < flashes.length; i++) {
      const f = flashes[i];
      const u = clamp(f.age / f.duration, 0, 1);
      const a = 0.22 * (1 - u);
      if (a <= 0.002) continue;
      const grad = targetCtx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.radius);
      grad.addColorStop(0, `${f.colorPrefix}${a.toFixed(3)})`);
      grad.addColorStop(1, `${f.colorPrefix}0)`);
      targetCtx.fillStyle = grad;
      targetCtx.beginPath();
      targetCtx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
      targetCtx.fill();
    }

    // Rocket streaks
    targetCtx.strokeStyle = 'rgba(255,220,180,0.8)';
    targetCtx.lineWidth = 2;
    targetCtx.lineCap = 'round';
    for (let i = 0; i < rockets.length; i++) {
      const r = rockets[i];
      const dx = r.x - r.px;
      const dy = r.y - r.py;
      targetCtx.beginPath();
      targetCtx.moveTo(r.x - dx * 3.5, r.y - dy * 3.5);
      targetCtx.lineTo(r.x, r.y);
      targetCtx.stroke();
    }

    // Sparks drawn as 1.8 px round streaks from pos - 0.07s * velocity
    targetCtx.lineWidth = 1.8;
    targetCtx.lineCap = 'round';
    for (let i = 0; i < sparks.length; i++) {
      const s = sparks[i];
      const lifeRatio = s.age / s.maxLife;
      let alpha = Math.pow(Math.max(0, 1 - lifeRatio), 1.5);
      if (lifeRatio > 0.6) {
        alpha *= 0.6 + 0.4 * Math.sin(40 * s.age);
      }
      if (alpha <= 0.01) continue;
      targetCtx.globalAlpha = alpha;
      targetCtx.strokeStyle = s.color;
      targetCtx.beginPath();
      targetCtx.moveTo(s.x - s.vx * 0.07, s.y - s.vy * 0.07);
      targetCtx.lineTo(s.x, s.y);
      targetCtx.stroke();
    }

    targetCtx.restore();
  }

  // ---------- 5. Drone Show Rendering ----------
  function getBlinkAmount(tGlobal) {
    const m = ((tGlobal % BLINK_PERIOD) + BLINK_PERIOD) % BLINK_PERIOD;
    let maxB = 0;
    for (let i = 0; i < BLINK_TIMES.length; i++) {
      const dt = m - BLINK_TIMES[i];
      if (dt >= 0 && dt <= BLINK_DURATION) {
        const u = dt / BLINK_DURATION;
        const b = Math.pow(Math.sin(Math.PI * u), 0.7);
        if (b > maxB) maxB = b;
      }
    }
    return maxB;
  }

  function mixRgbCss(r0, g0, b0, r1, g1, b1, t) {
    const r = lerp(r0, r1, t);
    const g = lerp(g0, g1, t);
    const b = lerp(b0, b1, t);
    return {
      color: toCssRgb(r, g, b),
      core: toCoreCssRgb(r, g, b)
    };
  }

  function drawSkyAndDrones(targetCtx, tLoop, tBlink, forceEyesOpen) {
    // Sky gradient repainted every frame (no trails)
    const sky = targetCtx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#010207');
    sky.addColorStop(1, '#0a0b1a');
    targetCtx.fillStyle = sky;
    targetCtx.fillRect(0, 0, W, H);

    // Fireworks drawn behind the drones with additive blending
    drawFireworks(targetCtx);

    if (drones.length && analyzedPhoto) {
      const info = layoutInfo;
      const ap = analyzedPhoto;
      const R = info.dotR;
      const coreR = R * 0.58;
      const blink = forceEyesOpen ? 0 : getBlinkAmount(tBlink);

      // Globe rotation: exactly one full turn each time it forms
      const rot = Math.PI * 2 * (smootherstep((tLoop - 1.5) / 6.5) + smootherstep((tLoop - 19.6) / 6.5));
      const cosR = Math.cos(rot);
      const sinR = Math.sin(rot);

      // Subtle breathing transform about bottom-centre of the face
      const breathPhase = Math.sin((Math.PI * 2 * tLoop) / 4.8);
      const breathScale = 1 + 0.007 * breathPhase;
      const breathLift = -0.003 * info.portraitH * breathPhase;

      // Global fade out over 26..27 s
      const endFade = tLoop >= 26.0 ? (1 - smootherstep((tLoop - 26.0) / 1.0)) : 1;

      targetCtx.save();
      targetCtx.globalCompositeOperation = 'source-over';

      for (let i = 0; i < drones.length; i++) {
        const dr = drones[i];
        let x, y, alpha;

        // Compute alive portrait target position (continuous across phases)
        let ptx = dr.tx;
        let pty = dr.ty;
        if (dr.isPortrait) {
          ptx = info.faceCX + (dr.tx - info.faceCX) * breathScale;
          pty = info.faceBCY + (dr.ty - info.faceBCY) * breathScale + breathLift;

          if (dr.isHair) {
            const down = clamp((dr.py - info.headTop) / Math.max(1, ap.ah - info.headTop), 0, 1);
            const fdx = (dr.px - ap.face.cx) / Math.max(1, ap.face.rx);
            const fdy = (dr.py - ap.face.cy) / Math.max(1, ap.face.ry);
            const distOut = Math.hypot(fdx, fdy) - 1;
            const w = down * smoothstep(distOut / 0.35);
            if (w > 0.001) {
              const side = dr.tx < info.faceCX ? -1 : 1;
              ptx += w * (3.4 * Math.sin(1.1 * tLoop - dr.ty * 0.011) + Math.sin(2.3 * tLoop + dr.ty * 0.03))
                   + w * side * 1.1 * Math.sin(0.55 * tLoop - dr.ty * 0.0055);
              pty += w * 0.6 * Math.sin(1.1 * tLoop - dr.ty * 0.011 + 1.3);
            }
          }
        }

        // Hidden eyelid drones only illuminate while blinking during the portrait hold
        if (dr.isEyelid) {
          if (blink <= 0.01 || tLoop < 8.3 || tLoop > 19.3) continue;
          alpha = dr.baseAlpha * blink * endFade;
          if (alpha <= 0.01) continue;
          targetCtx.globalAlpha = alpha;
          targetCtx.fillStyle = info.avgSkinColor;
          targetCtx.beginPath();
          targetCtx.arc(ptx, pty, R, 0, Math.PI * 2);
          targetCtx.fill();
          targetCtx.fillStyle = info.avgSkinCore;
          targetCtx.beginPath();
          targetCtx.arc(ptx, pty, coreR, 0, Math.PI * 2);
          targetCtx.fill();
          continue;
        }

        // Globe position & depth brightness for this drone
        const rx = dr.gx * cosR + dr.gz * sinR;
        const rz = -dr.gx * sinR + dr.gz * cosR;
        const persp = 1 / (1.6 - rz * 0.5);
        const gx = info.cx + rx * info.globeRadius * persp * 1.25;
        const gy = info.cy + dr.gy * info.globeRadius * persp * 1.25;
        const gb = 0.35 + 0.65 * ((rz + 1) * 0.5);

        const d = dr.d;
        const oneMinusD = 1 - d;

        if (tLoop < 1.2) {
          x = dr.lx;
          y = dr.ly;
          alpha = 0.5 * smootherstep(clamp((tLoop - d * 2.5) / 0.5, 0, 1));
        } else if (tLoop < 4.0) {
          const q = smootherstep(clamp(((tLoop - 1.2) / 2.8 - d) / oneMinusD, 0, 1));
          x = lerp(dr.lx, gx, q);
          y = lerp(dr.ly, gy, q);
          alpha = lerp(0.5, gb, q);
        } else if (tLoop < 4.8) {
          x = gx;
          y = gy;
          alpha = gb;
        } else if (tLoop < 8.3) {
          const q = smootherstep(clamp(((tLoop - 4.8) / 3.5 - d) / oneMinusD, 0, 1));
          x = lerp(gx, ptx, q);
          y = lerp(gy, pty, q);
          alpha = lerp(gb, dr.baseAlpha, q);
        } else if (tLoop < 19.3) {
          x = ptx;
          y = pty;
          alpha = dr.baseAlpha;
        } else if (tLoop < 22.8) {
          const q = smootherstep(clamp(((tLoop - 19.3) / 3.5 - d) / oneMinusD, 0, 1));
          x = lerp(ptx, gx, q);
          y = lerp(pty, gy, q);
          alpha = lerp(dr.baseAlpha, gb, q);
        } else {
          const q = smootherstep(clamp(((tLoop - 22.8) / 3.4 - d) / oneMinusD, 0, 1));
          x = lerp(gx, dr.lx, q);
          y = lerp(gy, dr.ly, q);
          alpha = lerp(gb, 0.5, q);
        }

        alpha *= endFade;
        if (alpha <= 0.01) continue;

        let dotColor = dr.color;
        let coreColor = dr.coreColor;
        if (dr.isEye && blink > 0.01 && tLoop >= 8.3 && tLoop <= 19.3) {
          const mixed = mixRgbCss(dr.r, dr.g, dr.b, info.avgSkinR, info.avgSkinG, info.avgSkinB, blink);
          dotColor = mixed.color;
          coreColor = mixed.core;
        }

        // Crisp vector dot + bright centre dot (no glow, no shadow, no blur)
        targetCtx.globalAlpha = alpha;
        targetCtx.fillStyle = dotColor;
        targetCtx.beginPath();
        targetCtx.arc(x, y, R, 0, Math.PI * 2);
        targetCtx.fill();

        targetCtx.fillStyle = coreColor;
        targetCtx.beginPath();
        targetCtx.arc(x, y, coreR, 0, Math.PI * 2);
        targetCtx.fill();
      }

      targetCtx.restore();
    }

    // Skyline drawn on top of everything each frame
    targetCtx.drawImage(skylineCanvas, 0, 0, W, H);
  }

  // ---------- Main loop ----------
  function tick(nowMs) {
    const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastFrameMs) / 1000));
    lastFrameMs = nowMs;

    if (!isSaving) {
      globalTime += dt;
      showTime = (showTime + dt) % LOOP_DURATION;
      updateFireworks(dt);
      drawSkyAndDrones(ctx, showTime, globalTime, false);
    }

    requestAnimationFrame(tick);
  }

  // ---------- Save snapshot (always full held view at t=14 s with 6 open bursts) ----------
  function saveSnapshot() {
    if (!analyzedPhoto || isSaving) return;
    isSaving = true;

    const savedRockets = rockets;
    const savedSparks = sparks;
    const savedFlashes = flashes;

    rockets = [];
    sparks = [];
    flashes = [];

    // Place a balanced ring of 6 bursts around the portrait and advance ~0.55 s
    const cx = layoutInfo.cx;
    const cy = layoutInfo.cy;
    const rx = Math.min(W * 0.43, Math.max(layoutInfo.portraitW * 0.62, W * 0.30));
    const ry = Math.min(horizon * 0.38, Math.max(layoutInfo.blockH * 0.45, H * 0.24));
    const angles = [-2.55, -2.05, -0.58, -0.05, 2.75, 0.38];

    for (let i = 0; i < 6; i++) {
      const bx = clamp(cx + Math.cos(angles[i]) * rx, W * 0.08, W * 0.92);
      const by = clamp(cy + Math.sin(angles[i]) * ry, horizon * 0.12, horizon * 0.72);
      createBurst(bx, by, true, i === 1 || i === 4);
    }

    // Advance physics cleanly to 0.55 s so bursts are wide open
    const step = 1 / 60;
    const gravity = H * 0.09;
    for (let t = 0; t < 0.55; t += step) {
      for (let i = 0; i < sparks.length; i++) {
        const s = sparks[i];
        s.age += step;
        const damp = Math.exp(-s.drag * step);
        s.vx *= damp;
        s.vy = s.vy * damp + gravity * step;
        s.x += s.vx * step;
        s.y += s.vy * step;
      }
      for (let i = 0; i < flashes.length; i++) {
        flashes[i].age += step;
      }
    }

    const out = document.createElement('canvas');
    out.width = canvas.width;
    out.height = canvas.height;
    const octx = out.getContext('2d');
    octx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawSkyAndDrones(octx, 14.0, 0, true);

    // Restore live fireworks immediately
    rockets = savedRockets;
    sparks = savedSparks;
    flashes = savedFlashes;
    isSaving = false;

    const slug = currentName
      ? currentName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
      : 'portrait';
    const link = document.createElement('a');
    link.download = `${slug || 'portrait'}-drone-show.png`;
    link.href = out.toDataURL('image/png');
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  // ---------- Resize handling ----------
  function handleResize() {
    W = window.innerWidth;
    H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(W * dpr));
    canvas.height = Math.max(1, Math.round(H * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildSkyline();
    if (analyzedPhoto) {
      rebuildDrones();
    }
  }

  // ---------- Photo loading ----------
  function loadPhotoSrc(src, restartShow) {
    if (!src) {
      currentImg = null;
      analyzedPhoto = null;
      drones = [];
      activeDrones = [];
      welcomeEl.classList.remove('hidden');
      controlsEl.classList.add('hidden');
      return;
    }

    const img = new Image();
    img.onload = () => {
      currentImg = img;
      analyzedPhoto = analyzePhoto(img);
      rebuildDrones();
      welcomeEl.classList.add('hidden');
      controlsEl.classList.remove('hidden');
      wakeControls();
      if (restartShow) {
        showTime = 0;
        rockets = [];
        sparks = [];
        flashes = [];
        nextLaunchIn = 0.6;
      }
    };
    img.onerror = () => {
      currentImg = null;
      analyzedPhoto = null;
      drones = [];
      activeDrones = [];
      welcomeEl.classList.remove('hidden');
      controlsEl.classList.add('hidden');
    };
    img.src = src;
  }

  function loadFile(file) {
    if (!file || !file.type.startsWith('image/')) return;
    if (!currentImg && welcomeNameEl.value.trim()) {
      setName(welcomeNameEl.value);
    }
    const reader = new FileReader();
    reader.onload = () => loadPhotoSrc(reader.result, true);
    reader.readAsDataURL(file);
  }

  function setName(raw) {
    currentName = cleanName(raw);
    try {
      localStorage.setItem(STORAGE_NAME_KEY, currentName);
    } catch (_) {}
    if (analyzedPhoto) {
      rebuildDrones();
    }
  }

  // ---------- Auto-hiding control bar ----------
  function wakeControls() {
    controlsEl.classList.remove('faded');
    clearTimeout(hideControlsTimer);
    hideControlsTimer = setTimeout(() => {
      controlsEl.classList.add('faded');
    }, 2800);
  }

  // ---------- UI & keyboard events ----------
  window.addEventListener('resize', handleResize);
  window.addEventListener('mousemove', wakeControls, { passive: true });
  window.addEventListener('touchstart', wakeControls, { passive: true });

  canvas.addEventListener('click', () => {
    AudioFX.resumeIfWanted();
    wakeControls();
    if (analyzedPhoto) {
      showTime = 4.8; // jump straight to the globe -> face reveal
    }
  });

  btnPhoto.addEventListener('click', (e) => {
    e.stopPropagation();
    AudioFX.resumeIfWanted();
    photoInput.click();
  });

  welcomePickEl.addEventListener('click', () => {
    AudioFX.resumeIfWanted();
    photoInput.click();
  });

  photoInput.addEventListener('change', () => {
    if (photoInput.files && photoInput.files[0]) {
      loadFile(photoInput.files[0]);
      photoInput.value = '';
    }
  });

  btnName.addEventListener('click', (e) => {
    e.stopPropagation();
    AudioFX.resumeIfWanted();
    const entered = window.prompt('Name to write in drones under the portrait (leave empty for none):', currentName);
    if (entered !== null) {
      setName(entered);
    }
  });

  btnReplay.addEventListener('click', (e) => {
    e.stopPropagation();
    AudioFX.resumeIfWanted();
    showTime = 0;
  });

  btnSave.addEventListener('click', (e) => {
    e.stopPropagation();
    AudioFX.resumeIfWanted();
    saveSnapshot();
  });

  btnSound.addEventListener('click', (e) => {
    e.stopPropagation();
    AudioFX.toggle();
    wakeControls();
  });

  welcomeNameEl.addEventListener('input', () => {
    currentName = cleanName(welcomeNameEl.value);
    try {
      localStorage.setItem(STORAGE_NAME_KEY, currentName);
    } catch (_) {}
  });

  // Keyboard shortcuts: U photo, N name, R replay, S save, M sound
  window.addEventListener('keydown', (e) => {
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const key = e.key.toLowerCase();
    if (key === 'u') {
      photoInput.click();
    } else if (key === 'n') {
      const entered = window.prompt('Name to write in drones under the portrait (leave empty for none):', currentName);
      if (entered !== null) setName(entered);
    } else if (key === 'r') {
      showTime = 0;
    } else if (key === 's') {
      e.preventDefault();
      saveSnapshot();
    } else if (key === 'm') {
      AudioFX.toggle();
    }
  });

  // Drag-and-drop photo support anywhere on the page
  let dragDepth = 0;
  window.addEventListener('dragenter', (e) => {
    e.preventDefault();
    dragDepth++;
    dropOverlay.classList.remove('hidden');
  });
  window.addEventListener('dragover', (e) => {
    e.preventDefault();
  });
  window.addEventListener('dragleave', (e) => {
    e.preventDefault();
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) dropOverlay.classList.add('hidden');
  });
  window.addEventListener('drop', (e) => {
    e.preventDefault();
    dragDepth = 0;
    dropOverlay.classList.add('hidden');
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
      loadFile(e.dataTransfer.files[0]);
    }
  });

  // ---------- Debug/test hook for smooth verification ----------
  window.__droneShow = {
    seek(t) { showTime = ((t % LOOP_DURATION) + LOOP_DURATION) % LOOP_DURATION; },
    getState() {
      return {
        showTime,
        droneCount: drones.length,
        activeCount: activeDrones.length,
        eyelidCount: drones.filter(d => d.isEyelid).length,
        eyeCount: drones.filter(d => d.isEye).length,
        hairCount: drones.filter(d => d.isHair).length,
        nameCount: drones.filter(d => d.isName).length,
        face: analyzedPhoto ? analyzedPhoto.face : null,
        sp: layoutInfo.sp,
        name: currentName,
        soundEnabled: AudioFX.enabled,
        innerW: W,
        innerH: H
      };
    },
    triggerFireworkRing() {
      rockets = []; sparks = []; flashes = [];
      const cx = layoutInfo.cx, cy = layoutInfo.cy;
      const rx = Math.min(W * 0.43, Math.max(layoutInfo.portraitW * 0.62, W * 0.30));
      const ry = Math.min(horizon * 0.38, Math.max(layoutInfo.blockH * 0.45, H * 0.24));
      const angles = [-2.55, -2.05, -0.58, -0.05, 2.75, 0.38];
      for (let i = 0; i < 6; i++) {
        const bx = clamp(cx + Math.cos(angles[i]) * rx, W * 0.08, W * 0.92);
        const by = clamp(cy + Math.sin(angles[i]) * ry, horizon * 0.12, horizon * 0.72);
        createBurst(bx, by, true, i === 1 || i === 4);
      }
      const step = 1 / 60, gravity = H * 0.09;
      for (let t = 0; t < 0.55; t += step) {
        for (let i = 0; i < sparks.length; i++) {
          const s = sparks[i]; s.age += step;
          const damp = Math.exp(-s.drag * step);
          s.vx *= damp; s.vy = s.vy * damp + gravity * step;
          s.x += s.vx * step; s.y += s.vy * step;
        }
        for (let i = 0; i < flashes.length; i++) flashes[i].age += step;
      }
    },
    loadPhotoSrc,
    setName,
    saveSnapshot
  };

  // ---------- Boot ----------
  const params = new URLSearchParams(window.location.search);
  const urlName = params.get('name');
  const urlPhoto = params.get('photo');

  if (urlName !== null) {
    currentName = cleanName(urlName);
  } else {
    try {
      const saved = localStorage.getItem(STORAGE_NAME_KEY);
      currentName = saved !== null ? cleanName(saved) : '';
    } catch (_) {
      currentName = '';
    }
  }
  welcomeNameEl.value = currentName;

  AudioFX.initPreference();
  handleResize();

  const initialPhoto = urlPhoto || window.PHOTO_SRC || '';
  loadPhotoSrc(initialPhoto, true);

  requestAnimationFrame((t) => {
    lastFrameMs = t;
    tick(t);
  });
})();
