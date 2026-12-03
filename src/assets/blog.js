/* ============================================================
   最新文章 · 运行时抓取（可选）
   ------------------------------------------------------------
   这不是博客系统，只是「把别处写的文章标题列出来」。
   在 site.config.js 填 feed.url 后生效；不填就一次请求都不会发。
   支持 RSS 2.0 / Atom / JSON Feed。抓取失败不影响页面已有内容。
   ============================================================ */
(function () {
  'use strict';

  var cfg = window.BLOG || {};
  if (!cfg.url) return;                       // 没配 feed，什么都不做

  var list = document.getElementById('notesList');
  var section = document.getElementById('notes');
  if (!list || !section) return;

  var LIMIT = cfg.limit || 5;

  /* ── 解析 ─────────────────────────────────────────── */
  function textOf(el, sel) {
    var n = el.querySelector(sel);
    return n ? n.textContent.trim() : '';
  }

  function parseXML(xmlText) {
    var doc = new DOMParser().parseFromString(xmlText, 'text/xml');
    if (doc.querySelector('parsererror')) throw new Error('XML 解析失败');

    // RSS 2.0
    var items = Array.prototype.slice.call(doc.querySelectorAll('item'));
    if (items.length) {
      return items.map(function (it) {
        return {
          title: textOf(it, 'title'),
          url: textOf(it, 'link'),
          date: textOf(it, 'pubDate') || textOf(it, 'date'),
          summary: textOf(it, 'description').replace(/<[^>]+>/g, '').slice(0, 120),
        };
      });
    }

    // Atom
    var entries = Array.prototype.slice.call(doc.querySelectorAll('entry'));
    return entries.map(function (en) {
      var link = en.querySelector('link[rel="alternate"]') || en.querySelector('link');
      return {
        title: textOf(en, 'title'),
        url: link ? link.getAttribute('href') : '',
        date: textOf(en, 'updated') || textOf(en, 'published'),
        summary: textOf(en, 'summary').replace(/<[^>]+>/g, '').slice(0, 120),
      };
    });
  }

  function parseJSON(text) {
    var data = JSON.parse(text);
    var items = data.items || data.posts || [];
    return items.map(function (it) {
      return {
        title: it.title || '',
        url: it.url || it.external_url || it.link || '',
        date: it.date_published || it.published || it.date || '',
        summary: String(it.summary || it.content_text || '').slice(0, 120),
      };
    });
  }

  /* ── 渲染（全部走 textContent，外部内容不进 HTML）───── */
  function render(items) {
    var count = 0;
    items.forEach(function (a) {
      if (!a.title || count >= LIMIT) return;
      count++;

      var d = new Date(a.date);
      var date = isNaN(d) ? String(a.date || '').slice(0, 10)
        : d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0');

      var el = document.createElement(a.url ? 'a' : 'div');
      el.className = 'note note--remote';
      if (a.url) {
        el.href = a.url;
        el.target = '_blank';
        el.rel = 'noopener noreferrer';
      }

      var dateEl = document.createElement('span');
      dateEl.className = 'note__date';
      dateEl.textContent = date;

      var mid = document.createElement('div');
      var h = document.createElement('h3');
      h.className = 'note__title';
      h.textContent = a.title;
      mid.appendChild(h);
      if (a.summary) {
        var p = document.createElement('p');
        p.className = 'note__sum';
        p.textContent = a.summary;
        mid.appendChild(p);
      }

      var arrow = document.createElement('span');
      arrow.className = 'note__arrow';
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = a.url ? '↗' : '';

      el.appendChild(dateEl);
      el.appendChild(mid);
      el.appendChild(arrow);
      list.appendChild(el);
    });

    if (count) {
      var badge = section.querySelector('.sec__count');
      var local = list.querySelectorAll('.note:not(.note--remote)').length;
      if (badge) badge.textContent = String(local + count).padStart(2, '0');
    }
    return count;
  }

  function fail() {
    // 静默降级：只在列表末尾留一行小字，绝不弄出报错弹层
    var tip = document.createElement('p');
    tip.className = 'notes__empty';
    tip.textContent = '博客源暂时没拉到，已有的内容不受影响。';
    list.appendChild(tip);
  }

  /* ── 抓取 ─────────────────────────────────────────── */
  var started = false;

  function load() {
    if (started) return;
    started = true;

    var ctrl = 'AbortController' in window ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 9000);

    fetch(cfg.proxy ? cfg.proxy + encodeURIComponent(cfg.url) : cfg.url, {
      signal: ctrl ? ctrl.signal : undefined,
      headers: { Accept: 'application/feed+json, application/json, application/rss+xml, application/atom+xml, text/xml, */*' },
    })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.text();
      })
      .then(function (text) {
        var trimmed = text.trim();
        var items = trimmed.charAt(0) === '{' ? parseJSON(trimmed) : parseXML(trimmed);
        if (!items.length) throw new Error('feed 里没有文章');
        render(items);
      })
      .catch(function (err) {
        console.warn('[blog] 抓取失败：', err && err.message);
        fail();
      })
      .finally(function () { clearTimeout(timer); });
  }

  // 滚到附近再请求，不拖慢首屏
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { load(); io.disconnect(); }
      });
    }, { rootMargin: '400px 0px' });
    io.observe(section);
  } else {
    load();
  }
})();
