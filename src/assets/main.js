/* ============================================================
   主页交互：卡片 3D 倾斜 / 导航当前位置
   ------------------------------------------------------------
   滚动入场动画在 CSS 里（animation-timeline: view()），
   不依赖 JS。这个文件挂了，页面照样完整可读。
   ============================================================ */
(function () {
  'use strict';

  var reduce = false;
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var hasIO = 'IntersectionObserver' in window;

  /* ── 项目图 3D 倾斜 ───────────────────────────────── */
  if (!reduce && window.matchMedia('(hover: hover)').matches) {
    Array.prototype.forEach.call(document.querySelectorAll('.work'), function (card) {
      var media = card.querySelector('.work__media');
      if (!media) return;
      var raf = 0, rx = 0, ry = 0;

      function apply() {
        raf = 0;
        media.style.transform =
          'perspective(1100px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg)';
      }

      card.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'touch') return;
        var r = media.getBoundingClientRect();
        if (!r.width || !r.height) return;
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        // 指针在图外时收敛回正
        var inside = px > -0.6 && px < 0.6 && py > -0.6 && py < 0.6;
        ry = inside ? px * 7 : 0;
        rx = inside ? -py * 7 : 0;
        if (!raf) raf = requestAnimationFrame(apply);
      });

      card.addEventListener('pointerleave', function () {
        rx = 0; ry = 0;
        if (!raf) raf = requestAnimationFrame(apply);
      });
    });
  }

  /* ── 导航当前位置 ─────────────────────────────────── */
  if (hasIO) {
    var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav a'));
    var map = {};
    navLinks.forEach(function (a) {
      var id = a.getAttribute('href');
      if (id && id.charAt(0) === '#') map[id.slice(1)] = a;
    });

    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var link = map[en.target.id];
        if (!link) return;
        if (en.isIntersecting) {
          navLinks.forEach(function (a) { a.style.color = ''; });
          link.style.color = 'var(--hot)';
        }
      });
    }, { rootMargin: '-45% 0px -45% 0px' });

    Object.keys(map).forEach(function (id) {
      var sec = document.getElementById(id);
      if (sec) spy.observe(sec);
    });
  }
})();
