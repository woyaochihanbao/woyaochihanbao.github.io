#!/usr/bin/env node
/**
 * 构建：src/ + public/ + projects/*  →  dist/
 * 零依赖，只用 Node 内置模块。产物是纯静态文件，三家平台通用。
 *
 * 文章列表只是「展示位」：手动条目在构建时写进 HTML；
 * 远程 feed 由浏览器运行时抓取（assets/blog.js），不需要重新构建。
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = __dirname;
const DIST = path.join(ROOT, 'dist');
const cfg = require('./site.config.js');

const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const copyDir = (from, to) => {
  if (!fs.existsSync(from)) return false;
  fs.mkdirSync(to, { recursive: true });
  fs.cpSync(from, to, { recursive: true });
  return true;
};

// ── 清理 & 静态资源 ─────────────────────────────────────
if (fs.existsSync(DIST)) fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });
copyDir(path.join(ROOT, 'src'), DIST);
copyDir(path.join(ROOT, 'public'), DIST);

// ── 主站资源内容指纹 ────────────────────────────────────
// 给 css/js 文件名带上内容哈希：内容一变文件名就变，
// 于是可以放心在 _headers 里给 /assets/* 设一年 immutable。
// 不带哈希就上长缓存，改一行代码用户会一直看到旧版本。
// 只处理 dist/assets 顶层——子项目（projects/）的引用由各自的构建产物决定，改名会打断它们。
const ASSET_DIR = path.join(DIST, 'assets');
const fingerprinted = {}; // 原名 → 带哈希的名字
if (fs.existsSync(ASSET_DIR)) {
  for (const f of fs.readdirSync(ASSET_DIR)) {
    const ext = path.extname(f);
    if (ext !== '.css' && ext !== '.js') continue;
    const full = path.join(ASSET_DIR, f);
    const buf = fs.readFileSync(full);
    const h = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 8);
    const next = `${path.basename(f, ext)}.${h}${ext}`;
    fs.renameSync(full, path.join(ASSET_DIR, next));
    fingerprinted[f] = next;
  }
}

// ── 项目卡片 ────────────────────────────────────────────
const works = [];
cfg.projects.forEach((p, i) => {
  let href = p.href || '#';
  if (p.source) {
    const ok = copyDir(path.join(ROOT, 'projects', p.source), path.join(DIST, 'projects', p.slug));
    if (ok) href = `./projects/${p.slug}/`;
    else console.warn(`  ! projects/${p.source} 不存在，${p.slug} 只能指向 href`);
  }
  const hasThumb = p.source && p.thumb && fs.existsSync(path.join(ROOT, 'projects', p.source, p.thumb));
  const num = String(i + 1).padStart(2, '0');

  works.push(`
      <article class="work">
        <a class="work__media${hasThumb ? '' : ' work__media--empty'}" href="${esc(href)}" aria-label="${esc(p.name)}">
          <span class="work__tag">${esc(p.year || '')}</span>
          ${hasThumb
            ? `<img src="./projects/${esc(p.slug)}/${esc(p.thumb)}" alt="${esc(p.name)} 预览" loading="${i === 0 ? 'eager' : 'lazy'}" decoding="async">`
            : `<span class="work__glyph">${esc((p.name || '?').slice(0, 1))}</span>`}
        </a>
        <div class="work__body">
          <span class="work__idx">${num} /</span>
          <h3 class="work__name"><a href="${esc(href)}">${esc(p.name)}</a></h3>
          ${p.subtitle ? `<p class="work__sub">${esc(p.subtitle)}</p>` : ''}
          <p class="work__desc">${esc(p.desc)}</p>
          <ul class="work__tags">${(p.tags || []).map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
          <a class="work__go" href="${esc(href)}">${p.href ? '访问项目' : '打开项目'}<i aria-hidden="true">→</i></a>
        </div>
      </article>`);
});

// ── 文章条目（手动部分）────────────────────────────────
function noteHTML(a, remote) {
  const inner = `
        <span class="note__date">${esc((a.date || '').replace(/-/g, '.'))}</span>
        <div>
          <h3 class="note__title">${esc(a.title)}</h3>
          ${a.summary ? `<p class="note__sum">${esc(a.summary)}</p>` : ''}
        </div>
        <span class="note__arrow" aria-hidden="true">${a.url ? '↗' : ''}</span>`;
  return a.url
    ? `\n      <a class="note${remote ? ' note--remote' : ''}" href="${esc(a.url)}" target="_blank" rel="noopener noreferrer">${inner}\n      </a>`
    : `\n      <div class="note note--static">${inner}\n      </div>`;
}

const articles = (cfg.articles || []).slice().sort((a, b) => (a.date < b.date ? 1 : -1));
const noteList = articles.length
  ? articles.map((a) => noteHTML(a, false)).join('')
  : `\n      <p class="notes__empty">还没写东西。有了博客站之后，在 site.config.js 里填 feed.url，这里会自动列出最新文章。</p>`;

// ── 其余片段 ────────────────────────────────────────────
const headline = String(cfg.headline || '')
  .split('\n')
  .map((l) => `<span class="line"><span>${esc(l).replace(/\*\*([^*]+)\*\*/g, '<em>$1</em>')}</span></span>`)
  .join('');

const marqueeItems = (cfg.marquee || []).map((t) => `<span>${esc(t)}</span><i aria-hidden="true"></i>`).join('');

const vars = {
  title: cfg.title,
  name: cfg.name,
  mark: cfg.mark,
  intro: cfg.intro,
  ghost: cfg.ghost || 'WORKS',
  headline,
  meta: (cfg.meta || []).map((m) => `<span>${esc(m)}</span>`).join(''),
  projects: works.join(''),
  count: String(cfg.projects.length).padStart(2, '0'),
  marquee: marqueeItems + marqueeItems, // 两份才能无缝滚动
  skills: (cfg.skills || []).map((g) => `
      <div class="stack__group">
        <h3>${esc(g.group)}</h3>
        <ul>${g.items.map((it) => `<li>${esc(it)}</li>`).join('')}</ul>
      </div>`).join(''),
  notes: noteList,
  notecount: String(articles.length).padStart(2, '0'),
  blogmore: cfg.blogHome
    ? `<a class="notes__more" href="${esc(cfg.blogHome)}" target="_blank" rel="noopener noreferrer">全部文章 ↗</a>`
    : '',
  feedconfig: JSON.stringify({
    url: (cfg.feed && cfg.feed.url) || '',
    proxy: (cfg.feed && cfg.feed.proxy) || '',
    limit: (cfg.feed && cfg.feed.limit) || 5,
  }),
  about: (cfg.about || []).map((p) => `<p>${esc(p)}</p>`).join('\n        '),
  now: cfg.now || '',
  links: (cfg.links || []).filter((l) => l.href)
    .map((l) => `<a href="${esc(l.href)}" target="_blank" rel="noopener noreferrer">${esc(l.label)}</a>`).join('\n          '),
  email: cfg.email || '',
  // 没填邮箱时整个联系区块收起来，避免留下空的 mailto:
  contactclass: cfg.email ? '' : ' is-hidden',
  footer: cfg.footer || '',
  year: String(new Date().getFullYear()),
  icp: cfg.icp ? `<a class="icp" href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer">${esc(cfg.icp)}</a>` : '',
};

let html = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');

// 把 HTML 里的引用换成带哈希的文件名
Object.keys(fingerprinted).forEach((from) => {
  html = html.split(`./assets/${from}`).join(`./assets/${fingerprinted[from]}`);
});

Object.keys(vars).forEach((k) => {
  html = html.split('{{' + k + '}}').join(vars[k] == null ? '' : String(vars[k]));
});
const left = html.match(/\{\{[a-zA-Z]+\}\}/g);
if (left) console.warn('  ! 未替换占位符：', [...new Set(left)].join(', '));
fs.writeFileSync(path.join(DIST, 'index.html'), html);

// ── 汇总 ───────────────────────────────────────────────
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => {
  const f = path.join(d, e.name);
  return n + (e.isDirectory() ? walk(f) : fs.statSync(f).size);
}, 0);

console.log(`✓ dist/  ${(walk(DIST) / 1048576).toFixed(2)} MB`);
console.log(`  项目 ${cfg.projects.length} · 文章 ${articles.length} · feed ${cfg.feed && cfg.feed.url ? '已配置' : '未配置（仅显示手动条目）'}`);
