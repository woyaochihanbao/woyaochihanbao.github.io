/**
 * 博客 feed 跨域代理（Cloudflare Worker，可选）
 * ------------------------------------------------------------
 * 什么时候需要它：
 *   主页在 a.com，博客在 b.com，浏览器直接 fetch(b.com/feed.xml) 会被 CORS 拦。
 *   把这个 Worker 部署到自己账号下，得到
 *     https://feed-proxy.<你的子域>.workers.dev
 *   然后在 site.config.js 里：
 *     feed.url   = 'https://b.com/feed.xml'
 *     feed.proxy = 'https://feed-proxy.<你的子域>.workers.dev/?url='
 *
 * 安全：只允许白名单里的域名，避免被当成公开代理刷流量。
 * 部署：Cloudflare 控制台 → Workers → 新建 → 粘贴本文件 → 保存部署。
 *      免费额度每天 10 万次请求，个人站完全够用。
 */

// ↓↓↓ 改成你自己博客的域名，可以多个 ↓↓↓
const ALLOWED_HOSTS = [
  'blog.example.com',
  '你的 notionnext 域名.vercel.app',
];

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Access-Control-Max-Age': '86400',
};

export default {
  async fetch(request) {
    if (request.method === 'OPTIONS') return new Response(null, { headers: CORS });

    const url = new URL(request.url).searchParams.get('url');
    if (!url) return json({ error: '缺少 ?url= 参数' }, 400);

    let target;
    try {
      target = new URL(url);
    } catch {
      return json({ error: 'url 不是合法地址' }, 400);
    }

    if (target.protocol !== 'https:') return json({ error: '只允许 https' }, 400);

    // 白名单为空数组时允许任意域名（方便先跑通），上线前务必填上自己的域名
    if (ALLOWED_HOSTS.length && !ALLOWED_HOSTS.includes(target.hostname)) {
      return json({ error: '域名不在白名单：' + target.hostname }, 403);
    }

    try {
      const upstream = await fetch(target.toString(), {
        headers: {
          'User-Agent': 'nova-site-feed-reader/1.0',
          Accept: 'application/feed+json, application/json, application/rss+xml, application/atom+xml, text/xml, */*',
        },
        // Cloudflare 边缘缓存 10 分钟，博客更新不会立刻反映，但源站压力小
        cf: { cacheTtl: 600, cacheEverything: true },
        signal: AbortSignal.timeout(8000),
      });

      const body = await upstream.text();
      return new Response(body, {
        status: upstream.status,
        headers: {
          ...CORS,
          'Content-Type': upstream.headers.get('Content-Type') || 'text/xml; charset=utf-8',
          'Cache-Control': 'public, max-age=600',
        },
      });
    } catch (err) {
      return json({ error: '抓取上游失败', detail: String(err && err.message) }, 502);
    }
  },
};

function json(obj, status) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8' },
  });
}
