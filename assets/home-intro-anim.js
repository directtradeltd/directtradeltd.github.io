/* Direct Trade — homepage intro animation (v300)
   Molecules (benzene, polymer chain, silane) + particle network + flowing waves.
   Drawn on a canvas behind .home-intro content. No external files. */
(function () {
  if (window.DTMoleculeBackground) return;

  function mount(sec) {
    if (!sec || !window.HTMLCanvasElement || sec.querySelector(':scope > .intro-canvas')) return;

    var cv = document.createElement('canvas');
    cv.className = 'intro-canvas';
    cv.setAttribute('aria-hidden', 'true');
    sec.insertBefore(cv, sec.firstChild);
    var ctx = cv.getContext('2d');
    if (!ctx) return;
    var ds = sec.dataset || {};
    var CFG = { sides: ds.molLayout === 'sides', x: parseFloat(ds.molX) || .77, y: parseFloat(ds.molY) || .27, scale: parseFloat(ds.molScale) || 1, alpha: parseFloat(ds.molAlpha) || 1 };

    /* v346 — random molecule placement on every load */
    function rnd(a, b) { return a + Math.random() * (b - a); }
    var SIDES = (function () { var ys = [rnd(.2, .34), rnd(.4, .56), rnd(.62, .82)], ys2 = [rnd(.22, .4), rnd(.5, .7)], flip = Math.random() < .5;
      var L = [[rnd(.06, .11), ys[0], rnd(0, 6)], [rnd(.06, .11), ys[1], rnd(0, 6)], [rnd(.06, .11), ys[2], rnd(0, 6)]], R = [[rnd(.89, .94), ys2[0], rnd(0, 6)], [rnd(.89, .94), ys2[1], rnd(0, 6)]];
      if (flip) { L.forEach(function (p) { p[0] = 1 - p[0]; }); R.forEach(function (p) { p[0] = 1 - p[0]; }); }
      return [L[0], R[0], L[1], R[1], L[2]]; })();
    function placeMolecules() {
      var w = sec.clientWidth, h = sec.clientHeight; if (!w || !h) return;
      if (w < 900) { ds.molPlaced = '1'; return; }
      var R0 = sec.getBoundingClientRect(), blocks = [];
      ds.molAvoid.split(',').forEach(function (sel) { sel = sel.trim(); if (!sel) return; [].forEach.call(document.querySelectorAll(sel), function (e) { if (e.hidden) return; var r = e.getBoundingClientRect(); if (r.width && r.height) blocks.push([r.left - R0.left, r.top - R0.top, r.right - R0.left, r.bottom - R0.top]); }); });
      blocks.push([0, 0, w, Math.min(h, 105)]);
      function clear(x, y) { var c = Math.min(x, y, w - x, h - y); for (var i = 0; i < blocks.length; i++) { var b = blocks[i], dx = Math.max(b[0] - x, 0, x - b[2]), dy = Math.max(b[1] - y, 0, y - b[3]); c = Math.min(c, Math.sqrt(dx * dx + dy * dy)); } return c; }
      var pts = [], step = Math.max(14, Math.round(Math.min(w, h) / 45));
      for (var y = step; y < h; y += step) for (var x = step; x < w; x += step) pts.push([x, y, clear(x, y)]);
      if (pts.length) { pts.sort(function (a, b) { return b[2] - a[2]; }); var best = pts[0][2], top = pts.filter(function (q) { return q[2] >= best * .7; }).slice(0, Math.max(8, Math.round(pts.length * .2))), pp = top[Math.floor(Math.random() * top.length)];
        var base = Math.min(h, 640) * .92, maxS = parseFloat(ds.molMax || ds.molScale) || .5, sc = Math.max(.3, Math.min(maxS, pp[2] / (.42 * base)));
        ds.molX = (pp[0] / w).toFixed(4); ds.molY = (pp[1] / h).toFixed(4); ds.molScale = sc.toFixed(3); }
      ds.molPlaced = '1';
    }
    if (ds.molAvoid) { var go = function () { setTimeout(placeMolecules, 700); }; if (document.readyState === 'complete') go(); else window.addEventListener('load', go); }

    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var W = 0, H = 0, dpr = 1, raf = 0, running = false, visible = true, last = 0, start = performance.now();
    var mouse = { x: -9999, y: -9999 };

    /* ---------- molecules ---------- */
    var COL = { C: '#83c8e9', H: '#e4f2fa', O: '#3fa6e0', Si: '#b7dcef' };
    var RAD = { C: .34, H: .2, O: .4, Si: .5 };

    function benzene() {
      var a = [], b = [], k, an;
      for (k = 0; k < 6; k++) { an = k * Math.PI / 3; a.push({ e: 'C', p: [1.4 * Math.cos(an), 1.4 * Math.sin(an), 0] }); }
      for (k = 0; k < 6; k++) { an = k * Math.PI / 3; a.push({ e: 'H', p: [2.45 * Math.cos(an), 2.45 * Math.sin(an), 0] }); b.push([k, (k + 1) % 6], [k, k + 6]); }
      return { a: a, b: b };
    }
    function chain() {
      var a = [], b = [], i;
      for (i = 0; i < 6; i++) { a.push({ e: 'C', p: [i * 1.25 - 3.1, (i % 2) * .85 - .4, 0] }); if (i) b.push([i - 1, i]); }
      [[1, 1], [3, -1], [5, 1]].forEach(function (s) { a.push({ e: 'O', p: [a[s[0]].p[0], a[s[0]].p[1] + s[1] * 1.25, .35] }); b.push([s[0], a.length - 1]); });
      return { a: a, b: b };
    }
    function silane() {
      var a = [{ e: 'Si', p: [0, 0, 0] }], b = [], s = 1.55 / Math.sqrt(3);
      [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].forEach(function (v, i) {
        a.push({ e: i === 0 ? 'O' : 'H', p: [v[0] * s, v[1] * s, v[2] * s] }); b.push([0, i + 1]);
      });
      return { a: a, b: b };
    }
    var MOLS = [
      { m: benzene(), pos: [0, 0, 0], sp: .00020, ph: 0 },
      { m: chain(), pos: [-4.4, -1.1, 2.6], sp: .00015, ph: 1.3 },
      { m: silane(), pos: [3.7, -1.5, -1], sp: .00028, ph: 2.1 },
      { m: silane(), pos: [3.1, 2.1, 3], sp: .00024, ph: 4.2 },
      { m: benzene(), pos: [-2.4, 2.0, 6.5], sp: .00017, ph: 3.4 }
    ];
    var D = 13;

    function drawMolecules(t) {
      var narrow = W < 900;
      if (ds.molAvoid && !ds.molPlaced) return;
      if (ds.molPlaced && !CFG.placedAt) { CFG.placedAt = performance.now(); }
      CFG.x = parseFloat(ds.molX) || CFG.x; CFG.y = parseFloat(ds.molY) || CFG.y; CFG.scale = parseFloat(ds.molScale) || CFG.scale;
      var fadeIn = CFG.placedAt ? Math.min(1, (performance.now() - CFG.placedAt) / 900) : 1;
      CFG.fade = fadeIn;
      var f = Math.min(H, 640) * (narrow ? .7 : .92) * CFG.scale;
      var cx = W * (narrow ? .8 : CFG.x), cy = H * (narrow ? .2 : CFG.y);
      var items = [];
      MOLS.forEach(function (o, idx) {
        var ocx = cx, ocy = cy, opos = o.pos;
        if (CFG.sides && !narrow) { var sd = SIDES[idx % SIDES.length]; ocx = W * sd[0]; ocy = H * sd[1]; opos = [0, 0, sd[2]]; }
        var ay = t * o.sp + o.ph, ax = t * o.sp * .63 + o.ph * .5;
        var cY = Math.cos(ay), sY = Math.sin(ay), cX = Math.cos(ax), sX = Math.sin(ax);
        var bob = Math.sin(t * .0004 + o.ph) * .22;
        var pts = o.m.a.map(function (at) {
          var x = at.p[0], y = at.p[1], z = at.p[2];
          var x1 = x * cY + z * sY, z1 = -x * sY + z * cY;
          var y1 = y * cX - z1 * sX, z2 = y * sX + z1 * cX;
          var X = x1 + opos[0], Y = y1 + opos[1] + bob, Z = z2 + opos[2], k = f / (Z + D);
          return { sx: ocx + X * k, sy: ocy + Y * k, Z: Z, k: k, e: at.e };
        });
        o.m.b.forEach(function (bd) { items.push({ b: 1, a: pts[bd[0]], c: pts[bd[1]], Z: (pts[bd[0]].Z + pts[bd[1]].Z) / 2 + .01 }); });
        pts.forEach(function (p) { items.push({ b: 0, p: p, Z: p.Z }); });
      });
      items.sort(function (a, b) { return b.Z - a.Z; });
      var base = (narrow ? .45 : .9) * CFG.alpha;
      items.forEach(function (it) {
        var al = Math.max(.22, Math.min(1, 1.15 - (it.Z + 3) / 10)) * base;
        if (it.b) {
          ctx.strokeStyle = 'rgba(131,200,233,' + (al * .5) + ')';
          ctx.lineWidth = Math.max(1, .11 * it.a.k);
          ctx.beginPath(); ctx.moveTo(it.a.sx, it.a.sy); ctx.lineTo(it.c.sx, it.c.sy); ctx.stroke();
        } else {
          var p = it.p, r = RAD[p.e] * p.k;
          var g = ctx.createRadialGradient(p.sx - r * .35, p.sy - r * .35, r * .1, p.sx, p.sy, r);
          g.addColorStop(0, '#ffffff'); g.addColorStop(.35, COL[p.e]); g.addColorStop(1, '#0b3350');
          ctx.globalAlpha = (al) * (CFG.fade || 1); ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(p.sx, p.sy, r, 0, 6.2832); ctx.fill(); ctx.globalAlpha = 1;
        }
      });
    }

    /* ---------- particles + waves ---------- */
    var ps = [];
    function seed() {
      var n = Math.round(Math.min(90, W * H / 11000));
      ps = [];
      for (var i = 0; i < n; i++) ps.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .22, vy: (Math.random() - .5) * .22, r: Math.random() * 1.3 + .5 });
    }
    function drawWaves(t) {
      for (var k = 0; k < 4; k++) {
        ctx.strokeStyle = 'rgba(117,191,228,' + (.05 + k * .025) + ')';
        ctx.lineWidth = 1; ctx.beginPath();
        for (var x = 0; x <= W; x += 8) {
          var y = H * (.8 + k * .045) + Math.sin(x * .006 + t * .00045 * (k + 1) + k) * 14 + Math.sin(x * .013 - t * .0003) * 6;
          if (x) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        ctx.stroke();
      }
    }
    function drawParticles(dt) {
      var i, j, p;
      for (i = 0; i < ps.length; i++) {
        p = ps[i];
        if (!reduce) { p.x += p.vx * dt; p.y += p.vy * dt; }
        if (p.x < 0 || p.x > W) p.vx *= -1;
        if (p.y < 0 || p.y > H) p.vy *= -1;
        var dx = p.x - mouse.x, dy = p.y - mouse.y, d = Math.sqrt(dx * dx + dy * dy);
        if (d < 130 && d > 0) { p.x += dx / d * .6 * dt; p.y += dy / d * .6 * dt; }
      }
      var L = 120, L2 = L * L;
      ctx.lineWidth = 1;
      for (i = 0; i < ps.length; i++) {
        var a = ps[i];
        for (j = i + 1; j < ps.length; j++) {
          var b = ps[j], ex = a.x - b.x, ey = a.y - b.y, d2 = ex * ex + ey * ey;
          if (d2 < L2) {
            ctx.strokeStyle = 'rgba(117,191,228,' + ((1 - Math.sqrt(d2) / L) * .22) + ')';
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
      }
      ctx.fillStyle = 'rgba(190,228,248,.7)';
      for (i = 0; i < ps.length; i++) { p = ps[i]; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill(); }
    }

    /* ---------- loop ---------- */
    function draw(t, dt) {
      ctx.clearRect(0, 0, W, H);
      drawWaves(t);
      drawParticles(dt);
      drawMolecules(t);
    }
    function frame(now) {
      if (!cv.offsetWidth) { last = 0; raf = requestAnimationFrame(frame); return; }
      var dt = last ? Math.min(3, (now - last) / 16.7) : 1; last = now;
      draw(now - start, dt);
      raf = requestAnimationFrame(frame);
    }
    function play() { if (running || reduce) return; running = true; last = 0; raf = requestAnimationFrame(frame); }
    function stop() { running = false; cancelAnimationFrame(raf); }

    function resize() {
      var r = sec.getBoundingClientRect();
      if (!r.width || !r.height) return;
      if (Math.abs(r.width - W) < 1 && Math.abs(r.height - H) < 1) return;
      var first = !W;
      W = r.width; H = r.height; dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (first || !ps.length) seed();
      if (reduce || !running) draw(2600, 1);
    }

    var ptr = CFG.sides ? window : sec;
    ptr.addEventListener('pointermove', function (e) { var r = sec.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
    (CFG.sides ? document.documentElement : sec).addEventListener('pointerleave', function () { mouse.x = mouse.y = -9999; });

    if (window.ResizeObserver) new ResizeObserver(resize).observe(sec); else window.addEventListener('resize', resize);
    if (window.IntersectionObserver) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible && !document.hidden) play(); else stop(); }).observe(sec);
    }
    document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else if (visible) play(); });

    resize();
    if (!window.IntersectionObserver) play();
  }

  window.DTMoleculeBackground = mount;
  mount(document.querySelector('.home-intro, [data-mol-bg]'));
})();
