# Nova · 个人主页

暗色、大排版、首屏是实时渲染的三维线框地形。零运行时依赖：没有框架、没有 CDN、没有外链字体，`dist/` 里就是全部。

**一份产物，同时部署到 GitHub Pages、Cloudflare、EdgeOne。**

---

## 1. 本地跑起来

```bash
npm run build     # 生成 dist/
npm run dev       # 构建 + 起本地预览 http://127.0.0.1:5173
```

不需要 `npm install`——构建只用 Node 内置模块（Node 18+）。

也可以直接双击 `dist/index.html` 用浏览器打开，没有构建依赖、没有跨域问题。

## 2. 改内容：只动 `site.config.js`

| 想改什么 | 改哪里 |
|---|---|
| 名字、首屏大字、简介 | `name` / `headline` / `intro` |
| 首屏那行小字 | `meta` |
| 首屏描边水印 | `ghost` |
| 关于我、最近在忙 | `about` / `now` |
| 技术跑马灯、技术分组 | `marquee` / `skills` |
| 邮箱、社交链接 | `email` / `links` |
| 文章列表 | `articles` / `feed` |

首屏大字里用 `**词**` 标出橙色高亮，`\n` 换行。

## 3. 加一个新项目

1. 把项目文件放进 `projects/<目录名>/`（纯静态，入口是 `index.html`）
2. 放一张缩略图，比如 `thumb.webp`（1600×1000 左右）
3. 在 `site.config.js` 的 `projects` 里加一段：

```js
{
  slug: 'my-project',          // 网址里的名字
  name: '项目名',
  subtitle: 'SUBTITLE',
  desc: '一两句话讲清楚这是什么。',
  tags: ['标签一', '标签二'],
  year: '2026',
  source: 'my-project',        // 对应 projects/ 下的目录
  thumb: 'thumb.webp',
}
```

4. `npm run build`

项目会被拷到 `dist/projects/<slug>/`，首页自动生成卡片。**资源请用相对路径**（`assets/app.js` 而不是 `/assets/app.js`），这样挂到子目录和任意域名下都不会失效。

## 4. 三平台同时部署

### 思路

三家都吃同一份 `dist/`。**各自连同一个 GitHub 仓库**，push 一次，三家各自构建部署，不用管密钥、不用写流水线。

### 第一步：推上 GitHub

```bash
git init
git add -A
git commit -m "personal site"
git branch -M main
git remote add origin git@github.com:<你的账号>/<仓库名>.git
git push -u origin main
```

### 第二步：GitHub Pages

仓库 → **Settings → Pages → Build and deployment → Source 选 `GitHub Actions`**。

仓库里已经带好了 `.github/workflows/pages.yml`，push 到 `main` 就会自动构建并发布到 `https://<账号>.github.io/<仓库名>/`。

> 想用 `账号.github.io` 根域名，把仓库名命名为 `<账号>.github.io`。
> 本项目全部用相对路径，挂在子路径下也能正常工作。

### 第三步：Cloudflare（Workers 静态资源站）

> **注意**：本项目用的是 **Workers + 静态资源**，不是 Pages 项目。
> Cloudflare 现在把 Pages 的新建流程并进了 Workers，`wrangler.toml` 里也必须写成
> `[assets] directory = "./dist"` 而不是 `pages_build_output_dir`，否则构建时
> `wrangler deploy` 会报 `Missing entry-point`。

控制台 → **Workers & Pages → Create → Workers → Connect to Git**，选同一个仓库。

首次连接要授权 Cloudflare 读取你的 GitHub 账号，这是 OAuth 流程，只能在浏览器里点。

| 字段 | 填什么 |
|---|---|
| Worker name | `nova-site`（**必须与 `wrangler.toml` 里的 `name` 一致**） |
| Production branch | `main` |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` ← **不要**写成 `wrangler pages deploy` |
| Build output directory | 留空（输出目录已在 `wrangler.toml` 里声明） |

再到 **Environment variables** 加一条 `NODE_VERSION` = `22`，避免构建机默认版本将来漂移。

得到 `https://nova-site.<账号子域>.workers.dev`。以后 push 到 `main` 自动重新部署。

**自定义域名**已写在 `wrangler.toml` 里，重新部署即生效，Cloudflare 会自动建 DNS 记录并签证书：

```toml
routes = [
  { pattern = "websocket.qzz.io", custom_domain = true }
]
```

> `routes` **必须写在 `[assets]` 之前**。TOML 的表段是向下生效的，写在后面会被归进
> `assets` 表，wrangler 报 `Unexpected fields found in assets field: "routes"` 然后静默忽略。

**备选：不走 Git 集成，纯命令行上传**

```bash
CLOUDFLARE_API_TOKEN=xxx CLOUDFLARE_ACCOUNT_ID=xxx npx wrangler deploy
```

缺点是每次改完都要手动跑一次。本项目构建**零依赖**，不需要装任何 npm 包。

> 部署后 `public/_headers` 里的安全头和缓存策略由 Cloudflare 自动生效，不需要额外配置。

### 第四步：EdgeOne Makers（国内访问用）

控制台 → **Pages → 新建项目 → 连接 Git 仓库**，同样选这个仓库：

- 构建命令：`npm run build`
- 输出目录：`dist`

需要实名认证。国内节点，访问速度和稳定性都比前两家好。

### 结果

```
git push
   ├─→ GitHub Actions → gh.websocket.qzz.io（备用，也是 <账号>.github.io 的重定向目标）
   ├─→ Cloudflare     → websocket.qzz.io（主站）+ nova-site.<账号>.workers.dev
   └─→ EdgeOne        → <项目>.edgeone.app（预留）
```

---

## 5. 域名怎么分（这一步最容易想错）

**同一个域名，DNS 同一时刻只能指向一个地方。** 所以「三家同时配置」不是把一个域名同时指给三家，而是下面两种玩法之一。

### 当前实际配置

| 地址 | 指向 | 状态 |
|---|---|---|
| `websocket.qzz.io` | Cloudflare Workers（`custom_domain`） | 主站，橙色云代理，CF 自动签证书 |
| `nova-site.0web.workers.dev` | Cloudflare Workers | 免费默认地址，备用 |
| `gh.websocket.qzz.io` | GitHub Pages（CNAME → `woyaochihanbao.github.io`，**DNS only / 灰色云**） | 备用，主站挂了还能看 |
| `woyaochihanbao.github.io` | GitHub Pages | 自动 301 到上面的 `gh.` 域名 |

> **`gh.` 那条必须关代理（灰色云）。** 开着橙色云时 DNS 解析到的是 Cloudflare 的 IP，
> GitHub 校验自定义域名时看不到 `github.io`，证书会一直卡在
> `Domain's DNS record could not be retrieved`。这是 GitHub Pages 的硬限制，绕不过。
>
> Cloudflare 那边正好相反：`custom_domain` 必须开着代理，由 CF 托管证书。

### 玩法 A：子域名分流（简单，推荐先这样）

| 域名 | 指向 | 用途 |
|---|---|---|
| `example.com` | Cloudflare | 主站 |
| `gh.example.com` | GitHub Pages | 兜底备份（灰色云） |
| `cn.example.com` | EdgeOne | 国内加速（需要备案） |

三家都支持自定义域名 + 自动 HTTPS，在各自面板的「自定义域名」里添加，再回 DNS 服务商加一条 CNAME 即可。

### 玩法 B：按线路智能解析（一个域名，国内外分流）

用支持分线路的 DNS（DNSPod 免费版就有「境内 / 境外」线路）：

- `example.com` 境内线路 → CNAME 到 EdgeOne
- `example.com` 境外线路 → CNAME 到 Cloudflare

访客自动走到快的那个，两家互为备份。GitHub Pages 留作第三份冷备份，不挂域名也行。

> 走国内节点 + 自己的域名，通常需要 ICP 备案。不想备案就用玩法 A 的 `*.pages.dev` / `*.edgeone.app` 默认域名，或主站放 Cloudflare。

**无论如何，早点买一个自己的域名。** 有了它，托管平台就只是可以随时替换的柜子。

---

## 6. 博客：现在不用建，以后接得上

主页的「所思所想」只是**文章展示位**，不是博客系统。两种用法可以混着来：

**手动放几条**（现在就能用）——在 `site.config.js` 的 `articles` 里填标题、日期、摘要、链接。任何平台的文章都行：公众号、知乎、Notion、别人的博客。`url` 留空就只显示文字不可点。

**自动同步**（以后有了博客站）——填上 `feed`：

```js
feed: {
  url: 'https://blog.example.com/feed.xml',
  proxy: '',   // 跨域时填，见下
  limit: 5,
},
blogHome: 'https://blog.example.com',
```

浏览器会在滚动到该区块时才去抓取，解析后追加到列表里（标题带橙点的是远程文章）。支持 **RSS 2.0 / Atom / JSON Feed**。抓取失败只会在列表末尾留一行小字，绝不影响页面其他部分。

### 三种博客路线怎么接

| 博客方案 | 怎么接到这个主页 |
|---|---|
| **NotionNext**（Notion 当后台） | 它自带 RSS，一般是 `https://你的域名/feed`。填进 `feed.url` 即可。跨域就配代理 |
| **静态博客**（Hugo / Astro / VitePress / Jekyll，放 GitHub Pages） | 同样生成 RSS 或 JSON Feed，填地址。也可以把博客作为本仓库 `projects/` 之外的一个目录一起构建，同源就不需要代理 |
| **Cloudflare D1 全栈站**（自己写后台） | 在 Worker 里加一个 `/feed.json` 路由，从 D1 查最新 N 篇，输出 JSON Feed。主页这边不用改任何代码 |

### 跨域怎么办

博客和主页不同域时，浏览器会拦。用仓库里现成的 `workers/feed-proxy.js`：

1. Cloudflare 控制台 → Workers → 新建 → 粘贴该文件 → 部署
2. 把文件顶部 `ALLOWED_HOSTS` 改成你的博客域名
3. 得到 `https://feed-proxy.<子域>.workers.dev`
4. 配置 `feed.proxy = 'https://feed-proxy.<子域>.workers.dev/?url='`

带 10 分钟边缘缓存，免费额度对个人站绰绰有余。博客和主页同域的话，`proxy` 留空。

---

## 7. 实现上值得一提的几件事

- **首屏地形**（`src/assets/terrain.js`）：Canvas 2D 手写透视投影，Perlin 噪声高度场**一次性预计算**，动画时只做数组采样，所以手机上也不卡。鼠标移动有视差，滚过首屏自动定格省电，页面切到后台会停表。
- **滚动入场**：用 CSS `animation-timeline: view()`，**不用 JS 隐藏内容**。支持的浏览器有渐入，不支持的一律直接可见——不会出现「脚本没跑，整页空白」。
- **降级**：`prefers-reduced-motion` 下所有动画关闭，地形只画一帧静态。
- **零外链**：字体走系统栈，图标是内联 SVG，没有 Google Fonts、没有 CDN，国内打开不会被卡住。
- **响应式**：小屏自动去掉水印、收紧导航、卡片改单列。

## 8. 目录

```
nova-site/
├── site.config.js          ← 日常只改这个
├── build.js                ← 构建脚本（零依赖）
├── dev.js                  ← 本地预览
├── src/
│   ├── index.html          ← 页面模板
│   └── assets/
│       ├── styles.css
│       ├── main.js         ← 卡片 3D 倾斜、导航高亮
│       ├── terrain.js      ← 首屏三维地形
│       └── blog.js         ← 可选的文章 feed 抓取
├── projects/terrain/       ← 中国三维地势图
├── public/                 ← favicon、robots、_headers
├── workers/feed-proxy.js   ← 可选的 feed 跨域代理
├── .github/workflows/      ← GitHub Pages 自动部署
└── wrangler.toml           ← Cloudflare 配置
```

`public/_headers` 里的安全响应头和缓存策略，Cloudflare 与 EdgeOne 都会识别，GitHub Pages 会忽略。

### 缓存策略

构建时会给主站的 css/js 加上**内容哈希**（`styles.c1e638a9.css`），内容一变文件名就变。
有了这层保证，这些文件才敢设一年 immutable；否则改一行代码用户会一直看到旧版。

| 路径 | Cache-Control | 理由 |
|---|---|---|
| `/`、`/index.html` | `max-age=0, must-revalidate` | HTML 每次协商，改完立刻生效 |
| `/assets/*` | `max-age=31536000, immutable` | 文件名带哈希，永不过期 |
| `/projects/*` | `max-age=3600` | 子项目文件名没哈希，只能给中等缓存 |
| 其它 | `max-age=0, must-revalidate` | Workers 默认值，安全兜底 |

改 `_headers` 时有两个坑，实测踩过：

1. **多条规则命中同一路径时，`Cache-Control` 是拼接而不是覆盖。** 拼成
   `max-age=0, must-revalidate, max-age=31536000, immutable` 之后浏览器只认第一个，
   长缓存完全失效。所以每条路径只能被**一条**规则设置 `Cache-Control`。
2. **通配符只支持结尾单个 `*`。** `/projects/*/assets/fonts/*` 这种双星不报错，
   但静默不匹配——你会以为字体吃了一年缓存，其实没有。

想让子项目也吃 immutable，得先把它们的资源也做指纹（改 `build.js` 里复制项目的逻辑），
否则改了子项目、浏览器还拿着旧文件，比不缓存更难排查。

