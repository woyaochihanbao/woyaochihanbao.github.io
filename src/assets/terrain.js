/* ============================================================
   首屏背景：三维线框地形
   纯 Canvas 2D 手写投影，无 WebGL / 无依赖。
   高度场一次性预计算，动画只做数组采样 → 手机上也不卡。
   ============================================================ */
(function () {
  'use strict';

  var canvas = document.getElementById('terrain');
  if (!canvas) return;
  var ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  var REDUCE = false;
  try { REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  /* ── 确定性 Perlin 噪声 ───────────────────────────── */
  var seed = 20261203;
  function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
  var perm = new Uint8Array(256);
  for (var i = 0; i < 256; i++) perm[i] = i;
  for (var k = 255; k > 0; k--) {
    var j = Math.floor(rnd() * (k + 1));
    var tmp = perm[k]; perm[k] = perm[j]; perm[j] = tmp;
  }
  var P = new Uint8Array(512);
  for (var m = 0; m < 512; m++) P[m] = perm[m & 255];

  function fade(t) { return t * t * t * (t * (t * 6 - 15) + 10); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function grad(h, x, y) {
    switch (h & 3) {
      case 0: return x + y;
      case 1: return -x + y;
      case 2: return x - y;
      default: return -x - y;
    }
  }
  function noise2(x, y) {
    var X = Math.floor(x) & 255, Y = Math.floor(y) & 255;
    x -= Math.floor(x); y -= Math.floor(y);
    var u = fade(x), v = fade(y);
    var aa = P[P[X] + Y], ab = P[P[X] + Y + 1];
    var ba = P[P[X + 1] + Y], bb = P[P[X + 1] + Y + 1];
    return lerp(
      lerp(grad(aa, x, y), grad(ba, x - 1, y), u),
      lerp(grad(ab, x, y - 1), grad(bb, x - 1, y - 1), u), v
    );
  }
  function fbm(x, y) {
    var sum = 0, amp = 1, f = 1, norm = 0;
    for (var o = 0; o < 4; o++) {
      sum += noise2(x * f, y * f) * amp;
      norm += amp; amp *= 0.5; f *= 2.07;
    }
    return sum / norm;
  }

  /* ── 预计算高度场（可循环采样）───────────────────── */
  var FW = 192, FH = 192;
  var FIELD = new Float32Array(FW * FH);
  for (var y = 0; y < FH; y++) {
    for (var x = 0; x < FW; x++) {
      // 边缘做环形混合，保证循环采样不跳变
      var u = x / FW, v = y / FH;
      var a = fbm(u * 7, v * 7);
      var b = fbm((u - 1) * 7, v * 7);
      var c = fbm(u * 7, (v - 1) * 7);
      var d = fbm((u - 1) * 7, (v - 1) * 7);
      FIELD[y * FW + x] = lerp(lerp(a, b, u), lerp(c, d, u), v);
    }
  }
  function sample(u, v) {
    u = u - Math.floor(u); v = v - Math.floor(v);
    var fx = u * FW, fy = v * FH;
    var x0 = Math.floor(fx), y0 = Math.floor(fy);
    var tx = fx - x0, ty = fy - y0;
    var x1 = (x0 + 1) % FW, y1 = (y0 + 1) % FH;
    x0 = x0 % FW; y0 = y0 % FH;
    return lerp(
      lerp(FIELD[y0 * FW + x0], FIELD[y0 * FW + x1], tx),
      lerp(FIELD[y1 * FW + x0], FIELD[y1 * FW + x1], tx), ty
    );
  }

  /* ── 场景参数 ────────────────────────────────────── */
  var W = 0, H = 0, DPR = 1;
  var mobile = window.innerWidth < 760;
  var COLS = mobile ? 64 : 104;
  var ROWS = mobile ? 40 : 64;
  var SPAN = 170;        // 半宽
  var DEPTH = 300;
  var AMP = 46;
  var CAM_H = 100;
  var focal = 0, camZ = 0, horizon = 0, sNear = 0;

  var mx = 0, my = 0, tmx = 0, tmy = 0;
  var t = 0, last = 0, raf = 0;
  var scrollP = 0;

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 1.75);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    focal = H * 1.2;
    sNear = (W * 0.66) / SPAN;         // 近处地形铺满并略超出屏幕
    camZ = focal / sNear;
    horizon = H * 0.18;
    draw();
  }

  /* ── 渲染一帧 ────────────────────────────────────── */
  function draw() {
    ctx.clearRect(0, 0, W, H);

    var hz = horizon + my * 14 + scrollP * H * 0.10;
    var camH = CAM_H + scrollP * 70;
    var shiftX = mx * 26;
    var cx = W * 0.5 + mx * -18;

    // 远处地平线的暖光
    var glow = ctx.createRadialGradient(cx, hz, 0, cx, hz, W * 0.62);
    glow.addColorStop(0, 'rgba(255,110,40,0.26)');
    glow.addColorStop(0.4, 'rgba(255,94,31,0.09)');
    glow.addColorStop(1, 'rgba(255,94,31,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    var i, j, dz, s, h, sx, sy;
    var cols = COLS, rows = ROWS;
    // 顶点缓存，横纵线共用，避免重复投影
    var pts = new Float32Array((cols + 1) * (rows + 1) * 3); // x, y, depthAlpha

    for (j = 0; j <= rows; j++) {
      var z = (j / rows) * DEPTH;
      dz = z + camZ;
      s = focal / dz;
      for (i = 0; i <= cols; i++) {
        var u = 0.18 + (i / cols) * 0.62;
        var v = (j / rows) * 0.62 + t;
        h = sample(u, v) * AMP;
        sx = cx + ((i / cols - 0.5) * 2 * SPAN + shiftX) * s;
        sy = hz + (camH - h) * s;
        var idx = (j * (cols + 1) + i) * 3;
        pts[idx] = sx;
        pts[idx + 1] = sy;
        pts[idx + 2] = 1 - j / rows;   // 1 = 近, 0 = 远
      }
    }

    ctx.lineWidth = 1;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // 横线（沿 x）：按行着色，近暖远冷
    for (j = 0; j <= rows; j++) {
      var near = 1 - j / rows;
      var alpha = Math.pow(near, 1.2) * 0.72;
      if (alpha < 0.012) continue;
      var r = Math.round(lerp(72, 255, near));
      var g = Math.round(lerp(104, 132, near));
      var b = Math.round(lerp(132, 62, near));
      ctx.strokeStyle = 'rgba(' + r + ',' + g + ',' + b + ',' + alpha.toFixed(3) + ')';
      ctx.beginPath();
      for (i = 0; i <= cols; i++) {
        var p = (j * (cols + 1) + i) * 3;
        if (i === 0) ctx.moveTo(pts[p], pts[p + 1]);
        else ctx.lineTo(pts[p], pts[p + 1]);
      }
      ctx.stroke();
    }

    // 纵线（沿 z）：更细更淡，制造网格纵深
    var step = mobile ? 4 : 3;
    for (i = 0; i <= cols; i += step) {
      for (j = 0; j < rows; j++) {
        var p0 = (j * (cols + 1) + i) * 3;
        var p1 = ((j + 1) * (cols + 1) + i) * 3;
        var a = Math.pow(1 - j / rows, 1.5) * 0.30;
        if (a < 0.012) continue;
        ctx.strokeStyle = 'rgba(255,132,72,' + a.toFixed(3) + ')';
        ctx.beginPath();
        ctx.moveTo(pts[p0], pts[p0 + 1]);
        ctx.lineTo(pts[p1], pts[p1 + 1]);
        ctx.stroke();
      }
    }
  }

  /* ── 主循环 ─────────────────────────────────────── */
  function loop(now) {
    raf = requestAnimationFrame(loop);
    var dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (document.hidden) return;

    // 首屏滚过去后定格，省电也让正文更安静
    if (scrollP >= 1) return;

    t += dt * 0.0075;
    mx += (tmx - mx) * 0.045;
    my += (tmy - my) * 0.045;
    draw();
  }

  window.addEventListener('resize', resize, { passive: true });

  window.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    tmx = (e.clientX / window.innerWidth - 0.5) * 2;
    tmy = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  window.addEventListener('scroll', function () {
    scrollP = Math.min(window.scrollY / Math.max(window.innerHeight, 1), 1);
    canvas.style.opacity = String(1 - scrollP * 0.55);
    if (scrollP >= 1) { /* 停在最后一帧即可 */ }
    else draw();
  }, { passive: true });

  resize();
  canvas.classList.add('on');

  if (REDUCE) {
    // 减少动态效果：只画一帧静态地形
    t = 0.15; draw();
  } else {
    last = performance.now();
    raf = requestAnimationFrame(loop);
  }

  // 离开页面时停表
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
    else if (!raf && !REDUCE) { last = performance.now(); raf = requestAnimationFrame(loop); }
  });
})();
