/* =====================================================================
   NEXORA loading screen controller
   - Paints an original, illustrated spray-paint mural on canvas, layer by
     layer, the way a writer would: wall → colour swipes → sunset disc →
     skyline → drips & splatter → logo sprayed on → stencil tagline.
   - Progress is driven by real work: DOM, logo decode, web fonts, every
     <img> on the page, window "load", plus NexoraLoader.track(promise).
   - Everything is seeded, so a resize repaints the same artwork instantly.
   ===================================================================== */
(function () {
  "use strict";

  var root = document.documentElement;
  var el = document.getElementById("nexo-loader");
  if (!el) return;

  var reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var now = function () { return performance.now(); };

  /* ---------------- timeline (ms from page start) ---------------- */
  var T = reduced
    ? { wall: 0, paint: 0, tag: 200, ui: 300, minBar: 900, hold: 200 }
    : { wall: 300, paint: 750, tag: 4000, ui: 4300, minBar: 2400, hold: 700 };
  var FAILSAFE = 15000;

  /* ---------------- DOM ---------------- */
  var q = function (s) { return el.querySelector(s); };
  var art = q(".nl-art");
  var logoWrap = q(".nl-logo");
  var logoImg = q(".nl-logo-img");
  var tagline = q(".nl-tagline");
  var wallCanvas = q(".nl-wall"), wallCtx = wallCanvas.getContext("2d");
  var muralCanvas = q(".nl-mural"), muralCtx = muralCanvas.getContext("2d");
  var logoCanvas = q(".nl-logo-paint"), logoCtx = logoCanvas.getContext("2d");
  var dustCanvas = q(".nl-dust"), dustCtx = dustCanvas.getContext("2d");
  var exitCanvas = q(".nl-exit"), exitCtx = exitCanvas.getContext("2d");
  var maskCanvas = document.createElement("canvas"), maskCtx = maskCanvas.getContext("2d");
  var bar = q(".nl-bar"), fill = q(".nl-bar-fill"), head = q(".nl-bar-head");
  var pctEl = q(".nl-pct"), statusEl = q(".nl-status");
  var drips = Array.prototype.slice.call(el.querySelectorAll(".nl-drip"));

  /* =================================================================
     1. REAL PROGRESS TRACKING
     ================================================================= */
  var tasks = [];
  var startedAt = now();

  function track(promiseOrFn, weight) {
    var t = { w: weight || 1, done: false, start: now() };
    tasks.push(t);
    var p = typeof promiseOrFn === "function" ? new Promise(promiseOrFn) : promiseOrFn;
    Promise.resolve(p).then(finish, finish);
    function finish() { t.done = true; }
    return p;
  }
  function realProgress() {
    var total = 0, got = 0, t = now();
    for (var i = 0; i < tasks.length; i++) {
      var k = tasks[i];
      total += k.w;
      // pending tasks creep forward (never to completion) so the bar never looks frozen
      got += k.done ? k.w : k.w * 0.55 * (1 - Math.exp(-(t - k.start) / 2600));
    }
    return total ? got / total : 1;
  }
  function allSettled() {
    for (var i = 0; i < tasks.length; i++) if (!tasks[i].done) return false;
    return true;
  }
  function imgReady(img) {
    return new Promise(function (res) {
      if (img.complete && img.naturalWidth) return res();
      img.addEventListener("load", res, { once: true });
      img.addEventListener("error", res, { once: true });
    });
  }

  track(new Promise(function (res) {
    if (document.readyState !== "loading") res();
    else document.addEventListener("DOMContentLoaded", res, { once: true });
  }), 1);

  var logoReady = track(imgReady(logoImg).then(function () {
    return logoImg.decode ? logoImg.decode().catch(function () {}) : null;
  }), 2);

  var fontsReady = track(new Promise(function (res) {
    var link = document.getElementById("nexo-fonts");
    var go = function () {
      if (!document.fonts || !document.fonts.load) return res();
      Promise.all([
        document.fonts.load('400 1em "Anton"', "NEXORA0123456789%"),
        document.fonts.load('400 1em "Permanent Marker"', "NXR"),
        document.fonts.load('500 1em "Space Grotesk"')
      ]).then(res, res);
    };
    if (!link || link.sheet) go();
    else { link.addEventListener("load", go, { once: true }); link.addEventListener("error", res, { once: true }); }
    setTimeout(res, 4000);
  }), 2);

  Array.prototype.forEach.call(document.images, function (img) {
    if (!el.contains(img)) track(imgReady(img), 1);
  });

  track(new Promise(function (res) {
    if (document.readyState === "complete") res();
    else window.addEventListener("load", res, { once: true });
  }), 3);

  /* =================================================================
     2. PAINT TOOLKIT
     ================================================================= */
  var P = {
    sun: ["255,204,70", "255,154,40", "255,100,58", "255,52,118", "205,58,205", "128,72,255"],
    cyan: "25,200,255", blue: "47,110,255", magenta: "255,47,170", purple: "140,70,255",
    orange: "255,138,31", cream: "245,236,220", dark: "16,11,26", dark2: "27,16,42",
    black: "6,5,9", white: "255,255,255"
  };

  function rng(seed) { // mulberry32
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function gauss(r) { return (r() + r() + r() + r() - 2) / 2; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  // A "puff" sprite = one burst of a spray can: dense core, soft falloff, speckled rim.
  var spriteCache = {};
  function sprite(rgb, v) {
    var key = rgb + "|" + (v || 0);
    if (spriteCache[key]) return spriteCache[key];
    var S = 96, c = document.createElement("canvas");
    c.width = c.height = S;
    var g = c.getContext("2d"), h = S / 2;
    var gr = g.createRadialGradient(h, h, 0, h, h, h);
    gr.addColorStop(0, "rgba(" + rgb + ",1)");
    gr.addColorStop(.38, "rgba(" + rgb + ",.7)");
    gr.addColorStop(.72, "rgba(" + rgb + ",.16)");
    gr.addColorStop(1, "rgba(" + rgb + ",0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, S, S);
    var r = rng(rgb.length * 977 + (v || 0) * 131 + 7);
    g.fillStyle = "rgba(" + rgb + ",.75)";
    for (var i = 0; i < 170; i++) {
      var a = r() * 6.283, d = h * (.42 + .58 * Math.sqrt(r())), s = .8 + r() * 1.6;
      g.fillRect(h + Math.cos(a) * d, h + Math.sin(a) * d, s, s);
    }
    return (spriteCache[key] = c);
  }
  function puff(ctx, rgb, x, y, size, a, r) {
    ctx.globalAlpha = a;
    ctx.drawImage(sprite(rgb, r ? (r() * 3) | 0 : 0), x - size / 2, y - size / 2, size, size);
  }
  function specks(ctx, rgb, x, y, rad, n, aMax, r) {
    ctx.fillStyle = "rgb(" + rgb + ")";
    for (var i = 0; i < n; i++) {
      var a = r() * 6.283, d = rad * Math.sqrt(r()), s = .6 + r() * 1.6;
      ctx.globalAlpha = r() * aMax;
      ctx.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d, s, s);
    }
  }
  // serpentine nozzle path over a box — how a writer fills an area
  function serp(t, rows, x0, y0, x1, y1, r) {
    var f = t * rows, row = Math.min(rows - 1, f | 0), u = f - row;
    if (row % 2) u = 1 - u;
    return [x0 + (x1 - x0) * u, y0 + (y1 - y0) * (row + .5) / rows + (r() - .5) * (y1 - y0) / rows * .5];
  }

  /* =================================================================
     3. LAYOUT + WALL
     ================================================================= */
  var G = { W: 0, H: 0, M: 0, k: 1, cx: 0, cy: 0, lw: 0, lh: 0, tagBottom: 0 };

  function offsetIn(node, anc) {
    var x = 0, y = 0;
    while (node && node !== anc) { x += node.offsetLeft; y += node.offsetTop; node = node.offsetParent; }
    return { x: x, y: y };
  }
  function sizeCanvas(c, ctx, w, h, k) {
    c.width = Math.round(w * k);
    c.height = Math.round(h * k);
    ctx.setTransform(k, 0, 0, k, 0, 0);
  }

  function layout() {
    var W = art.clientWidth, H = art.clientHeight;
    var k = Math.min(window.devicePixelRatio || 1, 1.75);
    if (W * H * k * k > 4.5e6) k = Math.sqrt(4.5e6 / (W * H));
    var o = offsetIn(logoWrap, art), ot = offsetIn(tagline, art);
    G = {
      W: W, H: H, M: Math.min(W, H), k: k,
      lw: logoWrap.offsetWidth, lh: logoWrap.offsetHeight,
      cx: o.x + logoWrap.offsetWidth / 2, cy: o.y + logoWrap.offsetHeight / 2,
      tagBottom: ot.y + tagline.offsetHeight
    };
    sizeCanvas(wallCanvas, wallCtx, W, H, k);
    sizeCanvas(muralCanvas, muralCtx, W, H, k);
    sizeCanvas(logoCanvas, logoCtx, G.lw, G.lh, k);
    sizeCanvas(maskCanvas, maskCtx, G.lw, G.lh, k);
    drawWall();
  }

  function drawWall() {
    var ctx = wallCtx, W = G.W, H = G.H, M = G.M, r = rng(101), i;
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#0b0a0e";
    ctx.fillRect(0, 0, W, H);

    // bricks
    var bh = Math.max(18, M * .042), bw = bh * 2.35, gap = Math.max(1.6, bh * .085);
    for (var row = 0, y = 0; y < H; row++, y += bh) {
      for (var x = row % 2 ? -bw / 2 : 0; x < W; x += bw) {
        var l = 15 + r() * 11, w2 = r() * 4;
        ctx.fillStyle = "rgb(" + ((l + w2) | 0) + "," + ((l - 1) | 0) + "," + ((l + 3) | 0) + ")";
        ctx.fillRect(x + gap / 2, y + gap / 2, bw - gap, bh - gap);
        if (r() < .22) {
          ctx.fillStyle = "rgba(0,0,0,.35)";
          ctx.fillRect(x + gap + r() * bw * .6, y + gap + r() * bh * .5, 2 + r() * bw * .2, 1 + r() * bh * .25);
        }
      }
    }
    // patches of grey "buff" paint where old pieces were covered
    for (i = 0; i < 5; i++) {
      var bx = r() * W, by = r() * H, bww = M * (.15 + r() * .3), bhh = M * (.08 + r() * .2);
      ctx.globalAlpha = .55;
      ctx.fillStyle = "rgb(" + (21 + (r() * 6 | 0)) + ",20,25)";
      ctx.fillRect(bx, by, bww, bhh);
    }
    // grime & stains
    for (i = 0; i < 7; i++) {
      var sx = r() * W, sy = r() * H, sr = M * (.1 + r() * .35);
      var gr = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr);
      gr.addColorStop(0, "rgba(0,0,0,.45)");
      gr.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalAlpha = 1;
      ctx.fillStyle = gr;
      ctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
    }
    // concrete grain
    var n = Math.min(26000, (W * H / 90) | 0);
    for (i = 0; i < n; i++) {
      ctx.globalAlpha = .04 + r() * .12;
      ctx.fillStyle = r() < .5 ? "#fff" : "#000";
      ctx.fillRect(r() * W, r() * H, 1, 1);
    }
    // light falls off toward the top and the street
    var lg = ctx.createLinearGradient(0, 0, 0, H);
    lg.addColorStop(0, "rgba(0,0,0,.55)");
    lg.addColorStop(.35, "rgba(0,0,0,0)");
    lg.addColorStop(.8, "rgba(0,0,0,.1)");
    lg.addColorStop(1, "rgba(0,0,0,.6)");
    ctx.globalAlpha = 1;
    ctx.fillStyle = lg;
    ctx.fillRect(0, 0, W, H);
  }

  /* =================================================================
     4. THE MURAL — a list of timed paint layers
     ================================================================= */
  var scene = { layers: [], drips: [], t0: 0, clock: 0, started: false, raf: 0, logoLayer: null, logoShown: false };

  function addDrip(x, y, rgb, r, scale) {
    scene.drips.push({
      x: x, y: y, c: rgb,
      len: (18 + r() * 110) * (scale || 1),
      w: 1.6 + r() * 2.6,
      start: scene.clock + r() * 300,
      dur: 2200 + r() * 4200,  // slow drips keep the wall alive
      drawn: 0, bulb: false
    });
  }

  function buildScene() {
    var W = G.W, H = G.H, M = G.M, cx = G.cx, cy = G.cy, lw = G.lw, lh = G.lh;
    var ctx = muralCtx, L = [];
    scene.drips = [];
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, W, H);
    maskCtx.clearRect(0, 0, lw, lh);

    // ---- sunset disc behind the logo
    var R = Math.min(lw * .36, H * .3, W * .42), sx = cx + lw * .13, sy = cy - lh * .18;

    // ---- skyline geometry (seeded)
    var rs = rng(555), bld = [], minCenterTop = G.tagBottom + Math.max(28, M * .05);
    for (var x = -20; x < W + 20;) {
      var bw = M * (.035 + rs() * .065);
      var edge = Math.abs((x + bw / 2) / W - .5) * 2;
      var top = H - (M * .1 + M * .42 * Math.pow(edge, 1.5) + rs() * M * .07);
      if (x + bw > cx - lw * .55 && x < cx + lw * .55) top = Math.max(top, minCenterTop);
      top = Math.max(top, H * .3);
      bld.push({ x: x, w: bw, top: top, step: rs() < .35 ? rs() * .5 + .25 : 0, ant: rs() < .2 });
      x += bw - 1;
    }
    var sky = new Path2D(), skyTop = H;
    bld.forEach(function (b) {
      sky.rect(b.x, b.top, b.w, H - b.top + 10);
      if (b.step) sky.rect(b.x + b.w * .2, b.top - b.w * b.step, b.w * .6, b.w * b.step + 2);
      if (b.ant) sky.rect(b.x + b.w * .48, b.top - b.w * (b.step + .9), 2, b.w * (b.step + .9));
      skyTop = Math.min(skyTop, b.top - b.w * (b.step + .9));
    });
    var windows = [], rw = rng(909);
    bld.forEach(function (b) {
      var cw = Math.max(5, b.w / 5), ch = cw * 1.5;
      for (var wy = b.top + ch; wy < H - ch; wy += ch * 1.6) {
        for (var wx = b.x + cw * .6; wx < b.x + b.w - cw * 1.2; wx += cw * 1.5) {
          if (rw() < .07 && windows.length < 140) windows.push([wx, wy, cw * .7, ch * .55, rw()]);
        }
      }
    });

    // ---- layers --------------------------------------------------
    // 0. faded old tags already on the wall
    var oldTags = [["NXR", .1, .14], ["2026", .82, .1], ["NEXORA", .72, .55], ["NXR CREW", .06, .6], ["1.0", .9, .4]];
    L.push({ t0: 0, dur: 300, n: oldTags.length, seed: 11, emit: function (i, t, r) {
      var tg = oldTags[i];
      ctx.save();
      ctx.translate(tg[1] * W, tg[2] * H);
      ctx.rotate(-.18 + r() * .2);
      ctx.font = (M * (.035 + r() * .03)) + 'px "Permanent Marker", cursive';
      ctx.globalAlpha = .08 + r() * .06;
      ctx.fillStyle = "rgb(" + P.cream + ")";
      ctx.fillText(tg[0], 0, 0);
      ctx.restore();
    }});

    // 1. two big crossing colour swipes (painted first so the sun lands over them)
    function swipe(t0, dur, n, ax, ay, bx2, by2, width, cols, seed, ndrips) {
      L.push({ t0: t0, dur: dur, n: n, seed: seed, emit: function (i, t, r) {
        var px = ax + (bx2 - ax) * t, py = ay + (by2 - ay) * t;
        var nx = -(by2 - ay), ny = bx2 - ax, nl = Math.hypot(nx, ny); nx /= nl; ny /= nl;
        var wdt = width * (.35 + .65 * Math.pow(Math.sin(Math.PI * clamp(t * 1.05, 0, 1)), .45));
        var col = cols[r() < t ? 1 : 0];
        for (var j = 0; j < 3; j++) {
          var o = gauss(r) * wdt * .35;
          puff(ctx, col, px + nx * o, py + ny * o, wdt * (.7 + r() * .5), .42, r);
        }
        specks(ctx, col, px, py, wdt * 1.05, 14, .5, r);
        if (ndrips && i % Math.floor(n / (ndrips + 1)) === 0 && i > 0 && i < n - 4) {
          addDrip(px + nx * wdt * .3, py + Math.abs(ny) * wdt * .35, col, r, wdt / 60);
        }
      }});
    }
    swipe(0, 650, 70, cx - lw * .8, cy + lh * .95, cx + lw * .75, cy - lh * 1.1, lh * .5, [P.cyan, P.blue], 21, 3);
    swipe(250, 550, 60, cx - lw * .7, cy - lh * .95, cx + lw * .82, cy + lh * .7, lh * .3, [P.magenta, P.purple], 22, 2);

    // 2. sunset disc, sprayed in horizontal passes top→bottom
    var sunRows = 12, sunN = 300;
    L.push({ t0: 450, dur: 1100, n: sunN, seed: 31, emit: function (i, t, r) {
      var p = serp(t, sunRows, sx - R * 1.05, sy - R, sx + R * 1.05, sy + R, r);
      var band = clamp(Math.round(((p[1] - (sy - R)) / (2 * R)) * 5 + (r() - .5)), 0, 5);
      ctx.save();
      ctx.beginPath(); ctx.arc(sx, sy, R, 0, 6.283); ctx.clip();
      puff(ctx, P.sun[band], p[0], p[1], R * .42 * (.8 + r() * .4), .6, r);
      ctx.restore();
      // overspray past the edge
      var a = Math.atan2(p[1] - sy, p[0] - sx), dEdge = R - Math.hypot(p[0] - sx, p[1] - sy);
      if (dEdge < R * .3) {
        ctx.fillStyle = "rgb(" + P.sun[band] + ")";
        for (var j = 0; j < 10; j++) {
          var aa = a + (r() - .5) * .35, rr = R * (1 + Math.abs(gauss(r)) * .1);
          ctx.globalAlpha = r() * .55;
          ctx.fillRect(sx + Math.cos(aa) * rr, sy + Math.sin(aa) * rr, 1.4, 1.4);
        }
      }
    }});
    // retro cut-lines through the lower half of the sun
    L.push({ t0: 1560, dur: 380, n: 4 * 26, seed: 32, emit: function (i, t, r) {
      var s = (i / 26) | 0, u = (i % 26) / 25;
      var yy = sy + R * (.2 + s * .2), th = R * (.03 + s * .022);
      var hw = Math.sqrt(Math.max(0, R * R - (yy - sy) * (yy - sy)));
      ctx.save();
      ctx.beginPath(); ctx.arc(sx, sy, R + 3, 0, 6.283); ctx.clip();
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#0b0a0e";
      var x0 = sx - hw - 4 + (2 * hw + 8) * Math.max(0, u - 1 / 25), x1 = sx - hw - 4 + (2 * hw + 8) * u;
      ctx.fillRect(x0, yy - th / 2, x1 - x0 + 1, th);
      puff(ctx, P.black, x1, yy, th * 2.2, .5, r);
      ctx.restore();
    }});
    // drips off the bottom of the sun
    L.push({ t0: 1500, dur: 500, n: 7, seed: 33, emit: function (i, t, r) {
      var a = Math.PI * (.22 + .56 * (i / 6) + (r() - .5) * .05);
      addDrip(sx + Math.cos(a) * R * .98, sy + Math.sin(a) * R * .98, P.sun[4 + (r() < .5 ? 1 : 0)], r, 1.1);
    }});

    // 3. dark halo so the logo reads against the art
    L.push({ t0: 1500, dur: 450, n: 50, seed: 41, emit: function (i, t, r) {
      var p = serp(t, 3, cx - lw * .4, cy - lh * .22, cx + lw * .4, cy + lh * .22, r);
      puff(ctx, P.black, p[0], p[1], lh * .9, .11, r);
    }});

    // 4. skyline silhouette, sprayed across the bottom
    var skyRows = Math.max(3, Math.ceil((H - skyTop) / (M * .075))), perRow = Math.ceil(W / (M * .045));
    var skyN = Math.min(1100, skyRows * perRow);
    var skyGrad = ctx.createLinearGradient(0, skyTop, 0, H);
    skyGrad.addColorStop(0, "rgb(46,20,66)");
    skyGrad.addColorStop(.35, "rgb(22,11,34)");
    skyGrad.addColorStop(1, "rgb(7,5,11)");
    var rowH = (H + 20 - skyTop) / skyRows;
    L.push({ t0: 1250, dur: 1050, n: skyN, seed: 51, emit: function (i, t, r) {
      var row = Math.min(skyRows - 1, (t * skyRows) | 0);
      var u = t * skyRows - row, u0 = Math.max(0, u - 1.5 / perRow);
      if (row % 2) { u = 1 - u; u0 = 1 - u0; }
      var xa = -20 + (W + 40) * Math.min(u, u0), xb = -20 + (W + 40) * Math.max(u, u0);
      var y0 = skyTop - 10 + row * rowH;
      ctx.save();
      ctx.clip(sky);
      ctx.globalAlpha = 1;
      ctx.fillStyle = skyGrad;
      ctx.fillRect(xa - 2, y0 - 1, xb - xa + 4, rowH + 2);
      puff(ctx, r() < .5 ? P.dark : P.dark2, -20 + (W + 40) * u, y0 + rowH / 2, M * .1, .35, r);
      ctx.restore();
    }});
    // sunset rim-light along the rooftops
    L.push({ t0: 2150, dur: 500, n: bld.length, seed: 52, emit: function (i, t, r) {
      var b = bld[i], f = clamp((b.x + b.w / 2) / W, 0, 1);
      var col = f < .5 ? P.orange : P.magenta;
      var topY = b.step ? b.top - b.w * b.step : b.top;
      var x0 = b.step ? b.x + b.w * .2 : b.x, ww = b.step ? b.w * .6 : b.w;
      ctx.globalAlpha = .75;
      ctx.fillStyle = "rgb(" + col + ")";
      ctx.fillRect(x0, topY, ww, 2);
      specks(ctx, col, x0 + ww / 2, topY, ww * .5, 10, .4, r);
    }});
    // lit windows
    L.push({ t0: 2250, dur: 650, n: windows.length || 1, seed: 53, emit: function (i) {
      var w = windows[i]; if (!w) return;
      ctx.globalAlpha = .35 + w[4] * .45;
      ctx.fillStyle = w[4] < .7 ? "rgb(255,190,90)" : w[4] < .9 ? "rgb(" + P.orange + ")" : "rgb(" + P.cyan + ")";
      ctx.fillRect(w[0], w[1], w[2] * .8, w[3] * .8);
    }});

    // 5. splatter & flicks around the composition
    var splCols = [P.magenta, P.cyan, P.orange, P.cream, P.purple];
    L.push({ t0: 1900, dur: 500, n: 22, seed: 61, emit: function (i, t, r) {
      var a = r() * 6.283, rx = lw * (.55 + r() * .35), ry = lh * (1 + r() * .9);
      var x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
      if (y > skyTop + 20) y = skyTop - r() * 40;
      var col = splCols[i % splCols.length], big = 2.5 + r() * 7;
      ctx.globalAlpha = .7 + r() * .3;
      ctx.fillStyle = "rgb(" + col + ")";
      ctx.beginPath(); ctx.arc(x, y, big, 0, 6.283); ctx.fill();
      for (var j = 0, m = 6 + (r() * 12 | 0); j < m; j++) {
        var a2 = r() * 6.283, d2 = big * (1.3 + r() * 4.5);
        ctx.beginPath(); ctx.arc(x + Math.cos(a2) * d2, y + Math.sin(a2) * d2, .5 + r() * 1.6, 0, 6.283); ctx.fill();
      }
      var fa = a + (r() - .5) * .8, fl = big * (3 + r() * 5); // flick streak
      for (j = 0; j < 7; j++) {
        var f = j / 6;
        ctx.beginPath(); ctx.arc(x + Math.cos(fa) * fl * f, y + Math.sin(fa) * fl * f, big * .55 * (1 - f) + .4, 0, 6.283); ctx.fill();
      }
    }});

    // 6. the logo, sprayed on through a growing paint mask
    var logoRows = 4, logoN = 170;
    var logoLayer = { t0: 2000, dur: 1000, n: logoN, seed: 71, logo: true, emit: function (i, t, r) {
      var p = serp(t, logoRows, -lw * .04, -lh * .05, lw * 1.04, lh * 1.05, r);
      puff(maskCtx, P.white, p[0], p[1], lh * .75 * (.8 + r() * .4), .75, r);
      specks(maskCtx, P.white, p[0], p[1], lh * .55, 30, .9, r);
      if (i === logoN - 1) { maskCtx.globalAlpha = 1; maskCtx.fillStyle = "#fff"; maskCtx.fillRect(0, 0, lw, lh); }
    }};
    L.push(logoLayer);

    // 7. fresh tags in the corners
    var tags = [
      { s: "NXR", x: .07, y: .22, size: .095, rot: -.13, fill: P.cream, stroke: P.magenta },
      { s: "1.0", x: .86, y: .3, size: .075, rot: .1, fill: P.orange, stroke: P.black }
    ];
    L.push({ t0: 2700, dur: 400, n: tags.length, seed: 81, emit: function (i, t, r) {
      var tg = tags[i], fs = M * tg.size, x = tg.x * W, y = tg.y * H;
      if (W < 600) { fs *= 1.2; y = tg.y * H * .8; }
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(tg.rot);
      ctx.font = fs + 'px "Permanent Marker", cursive';
      ctx.lineJoin = "round";
      ctx.globalAlpha = .95;
      ctx.shadowColor = "rgba(" + tg.stroke + ",.8)";
      ctx.shadowBlur = 10;
      ctx.lineWidth = fs * .12;
      ctx.strokeStyle = "rgb(" + tg.stroke + ")";
      ctx.strokeText(tg.s, 0, 0);
      ctx.shadowBlur = 4;
      ctx.shadowColor = "rgba(" + tg.fill + ",.6)";
      ctx.fillStyle = "rgb(" + tg.fill + ")";
      ctx.fillText(tg.s, 0, 0);
      var tw = ctx.measureText(tg.s).width;
      ctx.restore();
      for (var j = 0; j < 3; j++) {
        var along = tw * (.15 + .3 * j);
        addDrip(x + along * Math.cos(tg.rot), y + fs * .05 + along * Math.sin(tg.rot), tg.fill, r, .6);
      }
    }});

    L.forEach(function (l) { l.emitted = 0; l.r = rng(l.seed); });
    scene.layers = L;
    scene.logoLayer = logoLayer;
  }

  function compositeLogo() {
    var lw = G.lw, lh = G.lh;
    logoCtx.globalAlpha = 1;
    logoCtx.globalCompositeOperation = "source-over";
    logoCtx.clearRect(0, 0, lw, lh);
    logoCtx.drawImage(maskCanvas, 0, 0, lw, lh);
    logoCtx.globalCompositeOperation = "source-in";
    logoCtx.drawImage(logoImg, 0, 0, lw, lh);
    logoCtx.globalCompositeOperation = "source-over";
  }

  function paintFrame(elapsed) {
    var active = false, logoDirty = false, i, L;
    for (i = 0; i < scene.layers.length; i++) {
      L = scene.layers[i];
      var p = clamp((elapsed - L.t0) / L.dur, 0, 1);
      var target = Math.round(p * L.n);
      while (L.emitted < target) {
        scene.clock = L.t0 + (L.emitted / L.n) * L.dur;
        L.emit(L.emitted, L.emitted / Math.max(1, L.n - 1), L.r);
        L.emitted++;
        if (L.logo) logoDirty = true;
      }
      if (L.emitted < L.n) active = true;
    }
    var ctx = muralCtx;
    for (i = 0; i < scene.drips.length; i++) {
      var d = scene.drips[i];
      var qd = clamp((elapsed - d.start) / d.dur, 0, 1);
      var len = d.len * (1 - Math.pow(1 - qd, 2.4));
      ctx.fillStyle = "rgb(" + d.c + ")";
      if (len > d.drawn) {
        ctx.globalAlpha = .9;
        var w = d.w * (1 - .35 * (d.drawn / d.len));
        ctx.fillRect(d.x - w / 2, d.y + d.drawn, w, len - d.drawn + .6);
        d.drawn = len;
      }
      if (qd >= 1 && !d.bulb) {
        d.bulb = true;
        ctx.globalAlpha = .9;
        ctx.beginPath(); ctx.arc(d.x, d.y + d.len, d.w * .8, 0, 6.283); ctx.fill();
      }
      if (qd < 1) active = true;
    }
    ctx.globalAlpha = 1;
    maskCtx.globalAlpha = 1;
    if (logoDirty && !scene.logoShown) compositeLogo();
    if (!scene.logoShown && scene.logoLayer && scene.logoLayer.emitted >= scene.logoLayer.n) {
      scene.logoShown = true;
      phase("is-logo");
    }
    return active;
  }

  function runPaint() {
    cancelAnimationFrame(scene.raf);
    (function loop() {
      if (paintFrame(now() - scene.t0)) scene.raf = requestAnimationFrame(loop);
    })();
  }

  function repaint() { // after a resize: same seeded artwork, caught up to the current moment
    cancelAnimationFrame(scene.raf);
    layout();
    buildScene();
    if (scene.started) {
      if (reduced) paintFrame(Infinity);
      else runPaint();
    }
  }

  /* =================================================================
     5. AMBIENT PAINT MIST
     ================================================================= */
  var dust = { parts: [], raf: 0, on: false };
  var MIST = [P.cream, P.orange, P.magenta, P.cyan, P.cream, P.purple];

  function layoutDust() {
    dustCanvas.width = innerWidth;
    dustCanvas.height = innerHeight;
    var n = Math.min(60, Math.round(innerWidth * innerHeight / 22000)), r = Math.random;
    dust.parts = [];
    for (var i = 0; i < n; i++) {
      dust.parts.push({
        x: r() * innerWidth, y: r() * innerHeight,
        vx: (r() - .5) * .16, vy: -(.06 + r() * .3),
        s: .5 + r() * 1.6, c: MIST[i % MIST.length], ph: r() * 6.283, sp: .006 + r() * .02
      });
    }
  }
  function runDust() {
    if (reduced) return;
    dust.on = true;
    var last = now();
    (function loop() {
      if (!dust.on) return;
      var t = now(), k = Math.min(3, (t - last) / 16.7), W = dustCanvas.width, H = dustCanvas.height;
      last = t;
      dustCtx.clearRect(0, 0, W, H);
      for (var i = 0; i < dust.parts.length; i++) {
        var p = dust.parts[i];
        p.ph += p.sp * k;
        p.x += (p.vx + Math.sin(p.ph) * .12) * k;
        p.y += p.vy * k;
        if (p.y < -10) { p.y = H + 10; p.x = Math.random() * W; }
        if (p.x < -10) p.x = W + 10; else if (p.x > W + 10) p.x = -10;
        dustCtx.globalAlpha = .12 + .3 * (.5 + .5 * Math.sin(p.ph * 2));
        dustCtx.fillStyle = "rgb(" + p.c + ")";
        dustCtx.fillRect(p.x, p.y, p.s, p.s);
      }
      dust.raf = requestAnimationFrame(loop);
    })();
  }

  /* =================================================================
     6. PROGRESS UI
     ================================================================= */
  var STATUS = [
    [0, "Loading experience..."],
    [22, "Mixing the paint..."],
    [44, "Preparing your world..."],
    [68, "Tagging the streets..."],
    [86, "Almost there..."]
  ];
  var ui = { shown: 0, lastInt: -1, barW: 0, statusIdx: 0, statusAt: 0, uiStart: 0, skip: false, done: false };

  function measureBar() { ui.barW = bar.offsetWidth; }

  var statusTimer;
  function setStatus(text) {
    clearTimeout(statusTimer);
    statusEl.classList.add("is-swapping");
    statusTimer = setTimeout(function () {
      statusEl.textContent = text;
      statusEl.classList.remove("is-swapping");
    }, 220);
  }
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  function tick() {
    if (ui.done) return;
    var t = now();
    var real = allSettled() ? 1 : Math.min(.99, realProgress());
    var cap = ui.skip ? 1 : ease(Math.min(1, (t - ui.uiStart) / T.minBar));
    if (t - startedAt > FAILSAFE) { real = 1; cap = 1; }
    var target = Math.min(real, cap) * 100;

    ui.shown += (target - ui.shown) * (target >= 100 ? .16 : .085);
    if (target - ui.shown < .25) ui.shown = target;

    var p = ui.shown;
    fill.style.transform = "translate3d(" + (p - 100) + "%,0,0)";
    head.style.transform = "translate3d(" + (ui.barW * p / 100) + "px,0,0)";

    var n = Math.floor(p);
    if (n !== ui.lastInt) {
      ui.lastInt = n;
      pctEl.textContent = n + "%";
      bar.setAttribute("aria-valuenow", n);
      for (var i = 0; i < drips.length; i++) {
        if (!drips[i].classList.contains("is-on") && n >= +drips[i].dataset.at) drips[i].classList.add("is-on");
      }
    }
    if (ui.statusIdx < STATUS.length - 1 && n >= STATUS[ui.statusIdx + 1][0] && t - ui.statusAt > 700) {
      ui.statusIdx++; ui.statusAt = t; setStatus(STATUS[ui.statusIdx][1]);
    }

    if (p >= 100) return complete();
    requestAnimationFrame(tick);
  }

  /* =================================================================
     7. SEQUENCE + EXIT
     ================================================================= */
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var skipResolve, skipped = new Promise(function (r) { skipResolve = r; });
  var at = function (ms) { return Promise.race([wait(Math.max(0, ms - (now() - startedAt))), skipped]); };
  var phase = function (c) { el.classList.add(c); };

  function skipIntro() {
    if (ui.skip) return;
    ui.skip = true;
    el.classList.add("no-skip");
    skipResolve();
    if (scene.started && !reduced) scene.t0 -= 60000; // finish painting on the next frame
  }

  function complete() {
    ui.done = true;
    setStatus("Welcome to NEXORA");
    phase("is-complete");
    wait(ui.skip ? 200 : T.hold).then(exit);
  }

  // black roller strokes paint over the whole wall, then the site appears
  function exit() {
    var done = function () {
      phase("is-exit");
      root.classList.remove("nexo-loading");
      root.classList.add("nexo-ready");
      el.setAttribute("aria-busy", "false");
      document.dispatchEvent(new CustomEvent("nexora:ready"));
      setTimeout(teardown, 700);
    };
    if (reduced) return done();

    var W = innerWidth, H = innerHeight, bands = 5, per = 34, r = rng(4242);
    exitCanvas.width = W;
    exitCanvas.height = H;
    var strokes = [];
    for (var b = 0; b < bands; b++) {
      strokes.push({
        t0: b * 105, dur: 260, y: H * (b + .5) / bands, tilt: (r() - .5) * H * .08,
        dir: b % 2 ? -1 : 1, size: H / bands * 1.9, emitted: 0
      });
    }
    var t0 = now(), ctx = exitCtx;
    (function loop() {
      var e = now() - t0, active = false;
      strokes.forEach(function (s) {
        var X = function (v) { return s.dir > 0 ? -W * .15 + W * 1.3 * v : W * 1.15 - W * 1.3 * v; };
        var target = Math.round(clamp((e - s.t0) / s.dur, 0, 1) * per);
        while (s.emitted < target) {
          var u0 = Math.max(0, (s.emitted - 1) / (per - 1)), u = s.emitted / (per - 1);
          var x = X(u), yy = s.y + s.tilt * (u - .5);
          var xa = Math.min(X(u0), x), xb = Math.max(X(u0), x);
          ctx.globalAlpha = 1;
          ctx.fillStyle = "#050507";
          ctx.fillRect(xa - 2, yy - s.size * .33, xb - xa + 4, s.size * .66);
          puff(ctx, P.black, x, yy, s.size * 1.1, .9, r);
          s.emitted++;
        }
        if (s.emitted < per) active = true;
      });
      if (active) requestAnimationFrame(loop); else done();
    })();
  }

  function teardown() {
    dust.on = false;
    cancelAnimationFrame(dust.raf);
    cancelAnimationFrame(scene.raf);
    window.removeEventListener("resize", onResize);
    removeEventListener("keydown", skipIntro);
    el.remove();
  }

  var resizeTimer;
  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { repaint(); layoutDust(); measureBar(); }, 150);
  }

  function start() {
    layout();
    buildScene();
    layoutDust();
    window.addEventListener("resize", onResize);
    el.addEventListener("pointerdown", skipIntro);
    addEventListener("keydown", skipIntro);

    at(T.wall).then(function () {
      phase("is-wall");
      runDust();
      // the logo must be decoded and the tag font present before the can starts spraying
      return Promise.all([
        at(T.paint),
        Promise.race([logoReady, wait(3000)]),
        Promise.race([fontsReady, wait(1500)])
      ]);
    }).then(function () {
      // fonts may have changed the tagline's metrics: re-measure before painting
      layout();
      buildScene();
      scene.started = true;
      scene.t0 = now() - (ui.skip ? 60000 : 0);
      if (reduced) { paintFrame(Infinity); phase("is-logo"); }
      else runPaint();
      return at(T.tag);
    }).then(function () {
      phase("is-tag");
      return at(T.ui);
    }).then(function () {
      phase("is-ui");
      measureBar();
      ui.uiStart = now();
      ui.statusAt = ui.uiStart;
      requestAnimationFrame(tick);
    });
  }

  window.NexoraLoader = { track: track, skip: skipIntro };
  start();
})();
