/**
 * 站点配置 —— 日常只需要改这一个文件。
 * 改完 `npm run build`，三处部署共用同一份产物。
 */

module.exports = {
  // ── 我是谁 ────────────────────────────────────────────
  name: 'Nova',
  title: 'Nova — 把想法做成能点开的东西',
  mark: 'N',
  // 首屏那两行大字。换行用 \n，想高亮的词用 **包起来**
  headline: '把想法，\n做成**能点开**的东西。',
  // 首屏背景那个描边英文水印（全大写最好看）
  ghost: 'WORKS',
  intro:
    '白天写代码，晚上拆东西。喜欢能把抽象概念摊在眼前的东西——一张可以拖拽的地形图、一段会呼吸的动画、一个省掉重复劳动的小工具。',
  // 首屏左下角那行小字
  meta: ['CHINA', 'INDEPENDENT MAKER', 'EST. 2026'],

  // ── 关于我 ────────────────────────────────────────────
  about: [
    '我不太喜欢只停留在「想」的阶段。一个想法如果值得，就把它做出来，哪怕粗糙，也比躺在备忘录里强。',
    '这个站点既是作品集，也是草稿本。做成的东西放在「做点东西」，没想清楚的先丢进「所思所想」。',
  ],
  now: '最近在折腾三维地形可视化，以及怎么把标注塞得又密又不打架。',

  // ── 技术 ──────────────────────────────────────────────
  // 跑马灯那一行，越多越好滚
  marquee: ['JavaScript', 'Three.js', 'WebGL', 'Python', 'Canvas', 'GIS / DEM', 'Node.js', 'CSS', '数据可视化', 'SVG'],
  skills: [
    { group: '做得最多', items: ['JavaScript / TypeScript', 'Python', '前端工程化', '数据可视化'] },
    { group: '正在深入', items: ['Three.js / WebGL', '地理空间数据', '着色器与动效'] },
    { group: '顺手会用', items: ['Node.js', 'Shell / Git', '静态站点架构'] },
  ],

  // ── 联系方式（href 留空则自动隐藏）──────────────────────
  email: '', // 留空则自动隐藏整个「聊两句」区块
  links: [
    { label: 'GitHub', href: 'https://github.com/woyaochihanbao' },
    { label: '小红书', href: '' },
    { label: 'B 站', href: '' },
  ],

  // ── 项目 ──────────────────────────────────────────────
  // source: projects/ 下的目录名，构建时整目录拷进 dist/projects/<slug>/
  //         填 null 则是外链项目，用 href 跳走
  // thumb:  缩略图，相对 projects/<source>/，没有就不显示图
  projects: [
    {
      slug: 'terrain',
      name: '中国三维地势图',
      subtitle: 'CHINA TERRAIN 3D',
      desc: '可以实时缩放、旋转的 WebGL 地形模型。在开源项目基础上补齐了 40 余座主要山峰与 28 处典型地貌，并给标注加了一套按视距分级的显示规则——拉远看骨架，放大看细节。',
      tags: ['Three.js', 'WebGL', '地形数据'],
      year: '2026',
      source: 'terrain',
      thumb: 'thumb.webp',
    },
    {
      slug: 'call',
      name: '极简通话',
      subtitle: 'P2P VIDEO CALL',
      desc: '基于 PeerJS 的点对点视频通话。打开即用，不需要注册，也不需要服务器中转——房间号就写在网址里，把链接发过去就能通。',
      tags: ['WebRTC', 'PeerJS'],
      year: '2025',
      source: 'call',
      thumb: null,
    },
    // 复制上面这段往里加就行
  ],

  // ── 所思所想：只是文章「展示位」，不是博客系统 ──────────
  // 这里手动放几条，标题 + 日期 + 摘要 + 链接，任何平台的文章都行。
  // url 留空 = 只显示文字，不可点击。
  articles: [
    {
      title: '把标注从 3 个加到 60 个之后',
      date: '2026-12-02',
      summary: '加标注最难的不是找经纬度，是忍住不把所有知道的名字都堆上去。',
      url: '',
    },
    {
      title: '同一个网站，为什么要放三个地方',
      date: '2026-12-03',
      summary: '静态站最大的自由，是托管平台随时可换——前提是域名在你自己手里。',
      url: '',
    },
  ],

  // 以后有了博客站（NotionNext / 静态博客 / Cloudflare D1 都行），
  // 把 feed 填上，最新文章会自动追加到上面的列表里，不用改代码、不用重新构建。
  // 支持 RSS 2.0 / Atom / JSON Feed。
  feed: {
    url: '',      // 例如 https://blog.example.com/feed.xml
    proxy: '',    // 跨域时填代理前缀，见 workers/feed-proxy.js；同源就留空
    limit: 5,     // 最多显示几条远程文章
  },
  blogHome: '',   // 「全部文章」按钮的链接，留空则不显示

  // ── 页脚 ──────────────────────────────────────────────
  footer: '用 HTML、Canvas 和一点固执做的。',
  icp: '', // 走国内节点才需要，留空不显示
};
