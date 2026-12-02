/* Reel — procedural "footage" for concept sites.
   Draws cinematic placeholder shots on <canvas> so the sites can show
   motion without hosting video. Swap for real clips in production. */
(function () {
  const TAU = Math.PI * 2;
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function rng(seed) {
    let s = (seed * 2654435761) >>> 0 || 1;
    return function () {
      s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
      return (s % 1000003) / 1000003;
    };
  }
  function hex(h) { h = h.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  function rgba(h, a) { const c = hex(h); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function mix(a, b, t) { const x = hex(a), y = hex(b); return 'rgb(' + Math.round(x[0] + (y[0] - x[0]) * t) + ',' + Math.round(x[1] + (y[1] - x[1]) * t) + ',' + Math.round(x[2] + (y[2] - x[2]) * t) + ')'; }
  function vgrad(c, y0, y1, stops) { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }

  const PALETTES = {
    dusk:   ['#0d0e13', '#2b2236', '#8b4c3d', '#e39b5e', '#f6dcae'],
    tide:   ['#05080c', '#0e2431', '#1f4c5e', '#82b5be', '#e8f0ea'],
    sodium: ['#08070a', '#1c1510', '#6e3c13', '#f0a03f', '#ffe4ad'],
    frost:  ['#0b0e12', '#26313a', '#5e707b', '#b9c7cd', '#f3f5f4'],
    ember:  ['#0b0605', '#2c100b', '#7b2417', '#d4573b', '#f7c39c'],
    moss:   ['#070a08', '#16211a', '#37523e', '#91aa8b', '#e6ecdb'],
    ink:    ['#060608', '#15161c', '#33343f', '#8d8f9c', '#ecebe6'],
    rose:   ['#0c0709', '#2a141c', '#6d3441', '#d98b8f', '#f8e1d6']
  };

  // Periodic 1D terrain from summed sines (integer frequencies so it wraps cleanly)
  function terrain(R) {
    const w = [];
    for (let i = 0; i < 5; i++) w.push({ f: 1 + Math.floor(R() * (3 + i * 3)), p: R() * TAU, a: 1 / (i + 1.2) });
    return function (u) { let v = 0, n = 0; for (const k of w) { v += Math.sin(u * TAU * k.f + k.p) * k.a; n += k.a; } return v / n; };
  }

  const SCENES = {
    horizon: {
      init: function (R) {
        return { sunX: 0.3 + R() * 0.4, dust: Array.from({ length: 80 }, function () { return { x: R(), y: 0.5 + R() * 0.5, s: 0.6 + R() * 1.6, v: 0.004 + R() * 0.014, a: 0.15 + R() * 0.5 }; }) };
      },
      draw: function (c, w, h, t, P, D) {
        const hz = h * 0.64;
        c.fillStyle = vgrad(c, 0, hz, [[0, P[0]], [0.5, P[1]], [0.86, P[2]], [1, P[3]]]);
        c.fillRect(0, 0, w, hz + 1);
        const sx = w * D.sunX + Math.sin(t * 0.05) * w * 0.01, sy = hz - h * 0.035, sr = h * 0.075;
        let g = c.createRadialGradient(sx, sy, 0, sx, sy, Math.max(w, h) * 0.55);
        g.addColorStop(0, rgba(P[4], 0.6)); g.addColorStop(0.12, rgba(P[3], 0.3)); g.addColorStop(1, rgba(P[3], 0));
        c.fillStyle = g; c.fillRect(0, 0, w, h);
        c.fillStyle = P[4]; c.beginPath(); c.arc(sx, sy, sr, 0, TAU); c.fill();
        for (let i = 0; i < 6; i++) { c.fillStyle = rgba(P[3], 0.06); c.fillRect(0, hz - h * (0.015 + i * 0.03) + Math.sin(t * 0.3 + i) * 1.5, w, h * 0.01); }
        c.fillStyle = vgrad(c, hz, h, [[0, P[1]], [1, P[0]]]);
        c.fillRect(0, hz, w, h - hz);
        for (let i = 0; i < 16; i++) {
          const y = hz + i * i * h * 0.0016 + 1;
          const ww = sr * (1.5 - i * 0.05) * (1 + 0.15 * Math.sin(t * 1.4 + i * 1.7));
          c.fillStyle = rgba(P[4], 0.4 * (1 - i / 16));
          c.fillRect(sx - ww, y, ww * 2, 1 + i * 0.22);
        }
        c.fillStyle = rgba(P[4], 0.45); c.fillRect(0, hz, w, Math.max(1, h * 0.002));
        for (const p of D.dust) {
          const x = (((p.x - t * p.v) % 1) + 1) % 1 * w, y = p.y * h + Math.sin(t * 0.6 + p.x * 30) * 3;
          c.fillStyle = rgba(P[4], p.a * 0.55); c.fillRect(x, y, p.s, p.s);
        }
      }
    },

    city: {
      init: function (R) {
        return {
          b: Array.from({ length: 58 }, function () { return { x: R(), y: 0.12 + R() * 0.8, r: 0.025 + R() * 0.08, c: R() < 0.55 ? 3 : (R() < 0.6 ? 4 : 2), a: 0.1 + R() * 0.38, v: (R() - 0.5) * 0.012, ph: R() * TAU }; }),
          s: Array.from({ length: 7 }, function () { return { y: 0.58 + R() * 0.34, v: 0.06 + R() * 0.16, l: 0.12 + R() * 0.3, c: R() < 0.5 ? 3 : 4, o: R() * 1.4 }; })
        };
      },
      draw: function (c, w, h, t, P, D) {
        c.fillStyle = vgrad(c, 0, h, [[0, P[0]], [1, P[1]]]); c.fillRect(0, 0, w, h);
        c.globalCompositeOperation = 'lighter';
        for (const b of D.b) {
          const x = (((b.x + t * b.v) % 1) + 1) % 1 * w, y = b.y * h, r = b.r * h * (1 + 0.06 * Math.sin(t * 0.8 + b.ph));
          const g = c.createRadialGradient(x, y, r * 0.55, x, y, r);
          g.addColorStop(0, rgba(P[b.c], b.a * (0.75 + 0.25 * Math.sin(t * 0.9 + b.ph)))); g.addColorStop(1, rgba(P[b.c], 0));
          c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
        }
        for (const s of D.s) {
          const x = (((s.o + t * s.v) % 1.4) - 0.2) * w, len = s.l * w;
          const g = c.createLinearGradient(x - len, 0, x, 0);
          g.addColorStop(0, rgba(P[s.c], 0)); g.addColorStop(1, rgba(P[s.c], 0.7));
          c.fillStyle = g; c.fillRect(x - len, s.y * h, len, Math.max(1, h * 0.004));
        }
        c.globalCompositeOperation = 'source-over';
      }
    },

    sea: {
      init: function (R) { return { mx: 0.3 + R() * 0.4, ph: Array.from({ length: 48 }, function () { return R() * TAU; }) }; },
      draw: function (c, w, h, t, P, D) {
        const hz = h * 0.42, mx = w * D.mx, my = h * 0.16;
        c.fillStyle = vgrad(c, 0, hz, [[0, P[0]], [1, P[2]]]); c.fillRect(0, 0, w, hz);
        let g = c.createRadialGradient(mx, my, 0, mx, my, h * 0.4);
        g.addColorStop(0, rgba(P[4], 0.35)); g.addColorStop(1, rgba(P[4], 0));
        c.fillStyle = g; c.fillRect(0, 0, w, hz);
        c.fillStyle = P[4]; c.beginPath(); c.arc(mx, my, h * 0.028, 0, TAU); c.fill();
        c.fillStyle = vgrad(c, hz, h, [[0, P[1]], [1, P[0]]]); c.fillRect(0, hz, w, h - hz);
        const n = D.ph.length, step = Math.max(6, w / 110);
        for (let i = 0; i < n; i++) {
          const k = i / n, y = hz + Math.pow(k, 1.8) * (h - hz), amp = 0.6 + k * h * 0.014, cyc = 3 + (1 - k) * 12;
          c.strokeStyle = rgba(P[3], 0.06 + k * 0.26); c.lineWidth = 0.6 + k * 1.6; c.beginPath();
          for (let x = 0; x <= w + step; x += step) {
            const yy = y + Math.sin((x / w) * TAU * cyc + t * (0.5 + k * 0.9) + D.ph[i]) * amp;
            if (x === 0) c.moveTo(x, yy); else c.lineTo(x, yy);
          }
          c.stroke();
          const gw = h * 0.02 + k * w * 0.07;
          for (let j = 0; j < 3; j++) {
            const gx = mx + Math.sin(t * 1.6 + D.ph[i] * 3 + j * 2.1) * gw;
            c.fillStyle = rgba(P[4], 0.15 + 0.55 * k * Math.abs(Math.sin(t * 2.2 + i + j)));
            c.fillRect(gx, y - amp * 0.3, 2 + k * 16, Math.max(1, k * 2.5));
          }
        }
      }
    },

    ridges: {
      init: function (R) { return { L: Array.from({ length: 6 }, function () { return terrain(R); }), sx: 0.2 + R() * 0.6 }; },
      draw: function (c, w, h, t, P, D) {
        c.fillStyle = vgrad(c, 0, h, [[0, P[3]], [0.45, P[2]], [1, P[1]]]); c.fillRect(0, 0, w, h);
        const sx = w * D.sx, sy = h * 0.3;
        const g0 = c.createRadialGradient(sx, sy, 0, sx, sy, h * 0.7);
        g0.addColorStop(0, rgba(P[4], 0.55)); g0.addColorStop(1, rgba(P[4], 0));
        c.fillStyle = g0; c.fillRect(0, 0, w, h);
        const n = D.L.length, step = Math.max(4, w / 120);
        for (let l = 0; l < n; l++) {
          const k = l / (n - 1), base = h * (0.42 + k * 0.42), amp = h * (0.07 + k * 0.1), off = t * (0.003 + k * 0.012), f = D.L[l];
          c.fillStyle = mix(P[2], P[0], 0.15 + k * 0.85);
          c.beginPath(); c.moveTo(0, h);
          for (let x = 0; x <= w + step; x += step) { const u = ((x / w) * (0.6 + k * 0.3) + off) % 1; c.lineTo(x, base - f(u) * amp); }
          c.lineTo(w, h); c.closePath(); c.fill();
          const fg = c.createLinearGradient(0, base - amp * 1.2, 0, base + amp * 0.6);
          fg.addColorStop(0, rgba(P[4], 0)); fg.addColorStop(1, rgba(P[4], 0.16 * (1 - k)));
          c.fillStyle = fg; c.fillRect(0, base - amp * 1.2, w, amp * 1.8);
        }
      }
    },

    road: {
      init: function (R) { return { lights: Array.from({ length: 40 }, function () { return { x: R(), y: R(), a: R(), c: R() < 0.7 ? 3 : 4 }; }) }; },
      draw: function (c, w, h, t, P, D) {
        const vx = w * 0.5 + Math.sin(t * 0.25) * w * 0.02, vy = h * 0.45;
        c.fillStyle = vgrad(c, 0, vy, [[0, P[0]], [1, P[1]]]); c.fillRect(0, 0, w, vy + 1);
        for (const L of D.lights) {
          const x = L.x * w, y = vy - L.y * h * 0.05;
          c.fillStyle = rgba(P[L.c], 0.3 + 0.5 * Math.abs(Math.sin(t * 0.7 + L.a * 9)));
          c.fillRect(x, y, Math.max(1, w * 0.0018), Math.max(1, w * 0.0018));
        }
        c.fillStyle = P[0]; c.fillRect(0, vy, w, h - vy);
        c.beginPath(); c.moveTo(vx - w * 0.006, vy); c.lineTo(vx + w * 0.006, vy); c.lineTo(vx + w * 0.95, h); c.lineTo(vx - w * 0.95, h); c.closePath();
        c.fillStyle = vgrad(c, vy, h, [[0, P[1]], [1, mix(P[1], P[2], 0.5)]]); c.fill();
        const hg = c.createRadialGradient(vx, h * 1.05, 0, vx, h * 1.05, h * 0.75);
        hg.addColorStop(0, rgba(P[4], 0.28)); hg.addColorStop(1, rgba(P[4], 0));
        c.fillStyle = hg; c.fillRect(0, vy, w, h - vy);
        c.strokeStyle = rgba(P[4], 0.35); c.lineWidth = Math.max(1, w * 0.0015);
        c.beginPath(); c.moveTo(vx, vy); c.lineTo(vx - w * 0.8, h); c.moveTo(vx, vy); c.lineTo(vx + w * 0.8, h); c.stroke();
        const N = 14;
        for (let i = 0; i < N; i++) {
          const s = ((i / N + t * 0.22) % 1), p0 = s * s * s, p1 = Math.min(1.2, p0 * 1.35 + 0.002);
          const y0 = vy + (h - vy) * p0, y1 = vy + (h - vy) * p1, w0 = w * 0.004 * p0 * 2.5, w1 = w * 0.004 * p1 * 2.5;
          c.fillStyle = rgba(P[4], 0.85);
          c.beginPath(); c.moveTo(vx - w0, y0); c.lineTo(vx + w0, y0); c.lineTo(vx + w1, y1); c.lineTo(vx - w1, y1); c.closePath(); c.fill();
          const px = w * 0.86 * p0, ph = h * 0.06 * p0;
          c.fillStyle = rgba(P[3], 0.9);
          c.fillRect(vx - px - w * 0.002 * p0, y0 - ph, Math.max(1, w * 0.004 * p0), ph);
          c.fillRect(vx + px, y0 - ph, Math.max(1, w * 0.004 * p0), ph);
        }
      }
    },

    window: {
      init: function (R) { return { m: Array.from({ length: 90 }, function () { return { x: R(), y: R(), s: 0.6 + R() * 1.6, v: 0.002 + R() * 0.006, ph: R() * TAU }; }), wx: 0.12 + R() * 0.2 }; },
      draw: function (c, w, h, t, P, D) {
        const fl = h * 0.76;
        const bg = c.createLinearGradient(0, 0, w, 0);
        bg.addColorStop(0, P[1]); bg.addColorStop(1, P[0]);
        c.fillStyle = bg; c.fillRect(0, 0, w, fl);
        c.fillStyle = vgrad(c, fl, h, [[0, mix(P[1], P[0], 0.4)], [1, P[0]]]); c.fillRect(0, fl, w, h - fl);
        const drift = Math.sin(t * 0.06) * w * 0.02;
        const u = Math.min(w, h * 1.6);
        const x0 = w * D.wx + drift, y0 = h * 0.14, pw = u * 0.3, ph = h * 0.46, sk = u * 0.06;
        function patch(alpha, grow) {
          c.fillStyle = rgba(P[4], alpha);
          c.beginPath();
          c.moveTo(x0 - grow, y0 - grow); c.lineTo(x0 + pw + grow, y0 + sk * 0.3 - grow);
          c.lineTo(x0 + pw + grow, y0 + ph + sk * 0.3 + grow); c.lineTo(x0 - grow, y0 + ph + grow); c.closePath(); c.fill();
        }
        for (let i = 6; i >= 0; i--) patch(0.05 + (6 - i) * 0.035, i * u * 0.004);
        c.fillStyle = rgba(P[0], 0.55);
        c.fillRect(x0 + pw * 0.48, y0, Math.max(2, w * 0.008), ph + sk * 0.3);
        c.fillRect(x0, y0 + ph * 0.5, pw, Math.max(2, h * 0.012));
        c.fillStyle = rgba(P[4], 0.22);
        c.beginPath(); c.moveTo(x0 + u * 0.08, fl); c.lineTo(x0 + pw + u * 0.25, fl); c.lineTo(x0 + pw + u * 0.38, h); c.lineTo(x0 + u * 0.12, h); c.closePath(); c.fill();
        const beam = c.createLinearGradient(w, 0, x0, h);
        beam.addColorStop(0, rgba(P[4], 0.12)); beam.addColorStop(1, rgba(P[4], 0));
        c.fillStyle = beam;
        c.beginPath(); c.moveTo(w * 1.05, -h * 0.1); c.lineTo(w * 1.05, h * 0.25); c.lineTo(x0 + pw, y0 + ph); c.lineTo(x0, y0); c.closePath(); c.fill();
        for (const m of D.m) {
          const x = x0 + (m.x * 1.4) * (w - x0) * 0.8, y = (((m.y - t * m.v) % 1) + 1) % 1 * h * 0.8;
          c.fillStyle = rgba(P[4], 0.25 + 0.4 * Math.abs(Math.sin(t * 0.8 + m.ph)));
          c.fillRect(x + Math.sin(t * 0.4 + m.ph) * 6, y, m.s, m.s);
        }
      }
    },

    cyc: {
      init: function (R) { return { k: R() }; },
      draw: function (c, w, h, t, P, D) {
        const cove = h * 0.62;
        c.fillStyle = vgrad(c, 0, cove, [[0, P[2]], [1, P[3]]]); c.fillRect(0, 0, w, cove);
        c.fillStyle = vgrad(c, cove, h, [[0, P[3]], [0.12, P[4]], [1, P[3]]]); c.fillRect(0, cove, w, h - cove);
        const glow = c.createRadialGradient(w * 0.5, cove, 0, w * 0.5, cove, w * 0.55);
        glow.addColorStop(0, rgba(P[4], 0.55)); glow.addColorStop(1, rgba(P[4], 0));
        c.fillStyle = glow; c.fillRect(0, 0, w, h);
        function stand(x, dir) {
          const top = h * 0.2, base = h * 0.92;
          c.strokeStyle = P[0]; c.lineWidth = Math.max(1.5, w * 0.003);
          c.beginPath(); c.moveTo(x, top); c.lineTo(x, base); c.moveTo(x, base); c.lineTo(x - w * 0.03, h); c.moveTo(x, base); c.lineTo(x + w * 0.03, h); c.stroke();
          c.save(); c.translate(x, top); c.rotate(dir * 0.5);
          c.fillStyle = P[0]; c.fillRect(-w * 0.055, -h * 0.07, w * 0.11, h * 0.14);
          c.fillStyle = rgba(P[4], 0.9 + 0.1 * Math.sin(t * 3)); c.fillRect(-w * 0.05, -h * 0.065 + h * 0.135 * (dir > 0 ? 0 : 0), w * 0.1, h * 0.012);
          c.restore();
        }
        stand(w * 0.12 + Math.sin(t * 0.1) * 2, 1);
        stand(w * 0.88, -1);
        c.fillStyle = rgba(P[0], 0.18);
        c.beginPath(); c.ellipse(w * 0.5, h * 0.82, w * 0.18, h * 0.03, 0, 0, TAU); c.fill();
      }
    }
  };

  // Shared film grain + vignette
  let grain = null;
  function getGrain() {
    if (grain) return grain;
    grain = document.createElement('canvas'); grain.width = grain.height = 160;
    const g = grain.getContext('2d'), d = g.createImageData(160, 160);
    for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 34; }
    g.putImageData(d, 0, 0);
    return grain;
  }
  function finish(c, w, h, opts) {
    const v = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.55)');
    c.fillStyle = v; c.fillRect(0, 0, w, h);
    if (opts.grain !== false) {
      const p = c.createPattern(getGrain(), 'repeat');
      c.save(); c.translate(-Math.random() * 160, -Math.random() * 160);
      c.globalAlpha = 0.36; c.fillStyle = p; c.fillRect(0, 0, w + 160, h + 160); c.restore();
    }
    if (opts.letterbox) { const lb = h * opts.letterbox; c.fillStyle = '#000'; c.fillRect(0, 0, w, lb); c.fillRect(0, h - lb, w, lb); }
  }

  const MAXPX = 1.7e6;
  function fit(canvas) {
    const r = canvas.getBoundingClientRect();
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let w = Math.max(2, Math.round(r.width * dpr)), h = Math.max(2, Math.round(r.height * dpr));
    if (w * h > MAXPX) { const s = Math.sqrt(MAXPX / (w * h)); w = Math.round(w * s); h = Math.round(h * s); }
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; return true; }
    return false;
  }

  const cache = new WeakMap();
  function dataFor(canvas, scene, seed) {
    let m = cache.get(canvas);
    const key = scene + ':' + seed;
    if (!m) { m = {}; cache.set(canvas, m); }
    if (!m[key]) m[key] = SCENES[scene].init(rng(seed));
    return m[key];
  }

  function drawShot(canvas, shot, t, opts) {
    const c = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
    const S = SCENES[shot.scene] || SCENES.horizon, P = PALETTES[shot.palette] || PALETTES.dusk;
    const D = dataFor(canvas, shot.scene, shot.seed || 1);
    const zoom = 1 + (opts.push ? Math.min(0.06, t * 0.006) : 0);
    c.save();
    if (zoom !== 1) { c.translate(w / 2, h / 2); c.scale(zoom, zoom); c.translate(-w / 2, -h / 2); }
    S.draw(c, w, h, t + (shot.offset || 0), P, D);
    c.restore();
    finish(c, w, h, opts || {});
  }

  // A looping sequence of shots with hard cuts, like a cut-down reel.
  function player(canvas, shots, opts) {
    opts = opts || {};
    let raf = 0, playing = false, start = 0, pausedAt = 0, lastShot = -1, visible = true;
    const total = shots.reduce(function (a, s) { return a + (s.dur || 4); }, 0);
    function frame(now) {
      if (!playing) return;
      fit(canvas);
      const el = ((now - start) / 1000) % total;
      let acc = 0, idx = 0;
      for (let i = 0; i < shots.length; i++) { if (el < acc + (shots[i].dur || 4)) { idx = i; break; } acc += shots[i].dur || 4; }
      const local = el - acc;
      drawShot(canvas, shots[idx], local, { push: true, letterbox: opts.letterbox, grain: opts.grain });
      if (local < 0.18) { const c = canvas.getContext('2d'); c.fillStyle = 'rgba(0,0,0,' + (1 - local / 0.18) * 0.6 + ')'; c.fillRect(0, 0, canvas.width, canvas.height); }
      if (idx !== lastShot) { lastShot = idx; opts.onShot && opts.onShot(idx, shots[idx]); }
      opts.onTime && opts.onTime(el, total);
      raf = requestAnimationFrame(frame);
    }
    const api = {
      play: function () { if (playing) return; if (!visible) { api._auto = true; return; } playing = true; start = performance.now() - pausedAt * 1000; raf = requestAnimationFrame(frame); },
      pause: function () { api._auto = false; if (!playing) return; playing = false; pausedAt = ((performance.now() - start) / 1000) % total; cancelAnimationFrame(raf); },
      toggle: function () { playing ? api.pause() : api.play(); return playing; },
      get playing() { return playing; },
      total: total,
      seek: function (sec) { pausedAt = sec; start = performance.now() - sec * 1000; lastShot = -1; if (!playing) { fit(canvas); still(); } },
      destroy: function () { api.pause(); io && io.disconnect(); }
    };
    function still() {
      let acc = 0, idx = 0;
      for (let i = 0; i < shots.length; i++) { if (pausedAt < acc + (shots[i].dur || 4)) { idx = i; break; } acc += shots[i].dur || 4; }
      drawShot(canvas, shots[idx], Math.max(1.5, pausedAt - acc), { letterbox: opts.letterbox, grain: opts.grain });
      if (idx !== lastShot) { lastShot = idx; opts.onShot && opts.onShot(idx, shots[idx]); }
    }
    fit(canvas); still();
    let io = null;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(function (es) {
        visible = es[0].isIntersecting;
        if (!visible && playing) { api.pause(); api._auto = true; }
        else if (visible && api._auto) { api._auto = false; api.play(); }
      });
      io.observe(canvas);
    }
    if (opts.autoplay && !reduced) api.play();
    window.addEventListener('resize', function () { if (!playing && fit(canvas)) still(); });
    return api;
  }

  // Thumbnails: <canvas data-scene data-palette data-seed>; animate while the
  // closest [data-hover] ancestor is hovered or focused.
  function mountThumb(canvas) {
    if (canvas._reel) return;
    const shot = { scene: canvas.dataset.scene, palette: canvas.dataset.palette, seed: +canvas.dataset.seed || 1 };
    const base = 2 + (shot.seed % 7) * 0.9;
    let raf = 0, t0 = 0, acc = 0;
    function paint(t) { fit(canvas); drawShot(canvas, shot, base + t, { grain: true }); }
    function loop(now) { paint(acc + (now - t0) / 1000); raf = requestAnimationFrame(loop); }
    const host = canvas.closest('[data-hover]') || canvas;
    function on() { if (reduced || raf) return; t0 = performance.now(); raf = requestAnimationFrame(loop); }
    function off() { if (!raf) return; cancelAnimationFrame(raf); raf = 0; acc += (performance.now() - t0) / 1000; }
    host.addEventListener('pointerenter', on); host.addEventListener('pointerleave', off);
    host.addEventListener('focusin', on); host.addEventListener('focusout', off);
    canvas._reel = { paint: function () { paint(acc); } };
    const draw = function () { if (canvas.getBoundingClientRect().width > 0) paint(acc); };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { draw(); } });
      io.observe(canvas);
    } else draw();
  }
  function auto(root) {
    (root || document).querySelectorAll('canvas[data-scene]').forEach(mountThumb);
  }
  let rt = 0;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () { document.querySelectorAll('canvas[data-scene]').forEach(function (cv) { cv._reel && cv.getBoundingClientRect().width > 0 && cv._reel.paint(); }); }, 120);
  });

  window.Reel = { player: player, auto: auto, drawShot: drawShot, fit: fit, palettes: PALETTES, scenes: Object.keys(SCENES), reduced: reduced };
})();
