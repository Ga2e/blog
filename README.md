# 深蓝孤岛 / Deep Blue Isle

一个像素立体风格的个人博客。技术上 **Astro 7 + React 岛 + SSG + GitHub Actions**，全部 Node.js 工具链；视觉上是「白纸陈列柜 + 深蓝深海」：顶部一块夜海像素画，底部一块山与古镇的像素画，中间是竖向排列的立体文章板。

## 设计意图

| 画像里的一条 | 落在哪个选择上 |
| --- | --- |
| 不喜欢 Minecraft 那种方块堆叠 | 没有等距体素场景；立体感只靠 3px 描边 + 零模糊硬阴影 + 4px 内底边，是「实心塑料板」而不是「我的世界」 |
| 喜欢山、海、古镇、深邃 | 顶部：星野、月亮与海；底部：左侧近景高峰 + 古镇，右侧海角与远海，透视左近右远 |
| 喜欢日文 | 眉标、页脚站名、副句用日文，作为氛围层（不做 i18n） |
| 喜欢机器人与 AI / 孤独 / 蓝调 | 机器人只在站点图标里（像素机器人）；文案与配色承担气质：白底藏青、暗色沉到 `#050A14` |
| 白色为主的像素立体 | 亮色白底 + 深藏青描边 + 硬阴影；暗色整体沉下去，两端的像素画各自有一套深蓝配色 |

**像素规则（改样式时请守住）**：无渐变遮罩、无毛玻璃、无大圆角、无模糊阴影、不用 emoji 当图标；描边固定 3px，阴影偏移固定 6px（小元素 4px），切角步长 6px，字号只用像素字体的 12/24/36/48/60 这几个档。

### 日文层（氛围，不是 i18n）

| 位置 | 日文 |
| --- | --- |
| 文章区眉标 | 最新の記事 |
| 页脚站名 | 深蓝孤岛 ｜ 深い青の孤島 DEEP BLUE ISLE |
| 页脚副句 | 遠い島で、静かにピクセルを描く。 |

所有日文都带 `lang="ja"`，字体与中文同一套像素字体（12px + `letter-spacing: 1px`，保证字形落在整数像素上）。

## 技术栈

- **Astro 7**：静态站点生成（`output: 'static'`），`astro build` 直接产出 `dist/`
- **React 19 + @astrojs/react**：只用在交互岛上（目前只有 `ThemeToggle`）
- **TypeScript**（strict）+ `astro check`
- **Fusion Pixel 12px Proportional SC**（OFL-1.1，`@fontsource` 自托管）：中文/日文像素字体，只用于标题与 UI；正文用系统无衬线保证长文可读
- **Astro content collections**：文章是 `src/content/posts/*.md`，frontmatter 由 zod 校验
- 无外部 CDN、无埋点、无第三方请求

## 快速开始

```bash
npm install          # Node.js >= 22.23.4
npm run dev          # http://localhost:4321 （监听 0.0.0.0，局域网可达）
npm run build        # 产出 dist/
npm run preview      # 预览构建结果
npm run check        # TypeScript / Astro 诊断
```

改文案、导航、社交链接 → 只改 `src/data/site.ts`。
改颜色、描边、阴影、字体 → 只改 `src/styles/tokens.css`（像素画配色在 `lib/pixel/*` 里）。

## 页面结构

```
[顶栏]            Ga2e 像素字标 + 搜索放大镜（按 `/` 也能开）+ 主题切换（手机端另有菜单按钮，展开「文章 / 后台」）
[像素画横幅]      横版 720×360 的星空：星 + 一条银河 + 3 颗行星（其中一颗带环）+ 月亮；画布透明，直接长在主页背景上
[最新文章]        竖向列表：编号牌 001/002 + 日期标签 + 标题 + 摘要，每行是一块有厚度的板
[地面]            底部像素画：左侧近景高山 + 古镇，右侧海角与远海
[页脚]            社交图标 + 版权（站名 / 日文名 / 拉丁名 / 副句都已删）
```

没有 Hero、没有关于页、没有探索条：整页只有「一块像素画 + 一列文章」，身份放在顶栏，页脚只留版权。

## 目录结构

```
src/
  pages/index.astro          首页（像素画横幅 / 文章列表 / 底部地面）
  layouts/BaseLayout.astro   head、主题内联脚本、页头、页脚
  components/
    PixelHeader.astro        顶栏 + 移动端像素菜单
    PixelBanner.tsx          React 岛：顶部像素画（24fps，滚动驱动俯仰）
    PixelIcon.astro          像素图标（12×12 矩形网格，currentColor）
    PixelTerrain.tsx         React 岛：底部像素画地面（12fps）
    ThemeToggle.tsx          React 岛：主题切换（无闪烁、无水合不一致）
  lib/pixel/
    sky.ts                   星空场景：星 / 银河 / 行星 / 月亮 + 针孔相机 + 亮暗两套配色
    terrain.ts               地面场景：山峰 / 古镇 / 海角 / 远海 + 亮暗两套配色
    sprite.ts                像素精灵绘制（字符网格 → fillRect）
  data/site.ts               站点配置
  content.config.ts          文章集合 schema
  content/posts/*.md         文章
  styles/tokens.css          设计 token（亮/暗两套）
  styles/global.css          基础样式 + 像素件（.px-panel / .px-box / .px-btn / .tag / .eyebrow）
.github/workflows/deploy.yml 构建并发布到 GitHub Pages
public/
  favicon.svg                站点图标 = Ga2e 标记（蓝底白 G）
  logo.svg                   个人标识大图，可直接当头像 / OG 图
```

## 标识：Ga2e 的像素标记与字标

一个 12×12 的像素字母标：**G** 的右侧开口处留一粒浮着的像素点（开局的一颗星 / 岛外的一点光）。头栏里是「方块标记 + 像素字标 Ga2e」的组合；字标在 `src/components/BrandWordmark.astro`，四个 5×7 字形排成 23×7 网格，构建时把连续格合并成一条 path。

- 网格 12×12，和 `PixelIcon` 同一套；`shape-rendering="crispEdges"`，整数倍放大永远不糊
- 两种形态：头栏用 `currentColor`（蓝底白字，跟着主题走）；`public/logo.svg` / `favicon.svg` 自带 `#2A5BD7` 底，可直接当头像
- 头栏里尺寸 24px（12 格 × 2px，正好对齐像素网格）

## 顶部像素画（一整幅星空 + 向下位移场）

顶部不是一段循环动画，而是一台**有物理模型的针孔相机**：

整块元素就是一片星空：没有地面、山脊、水体，也没有云，星铺满整个画布，而且**不画底色** —— 主页背景直接透上来。底下仍然是一台**有物理模型的针孔相机**：

1. 天空当成一个球面：每颗星都有方位角 `az` 与仰角 `el`
2. 投影用小孔成像：`x = W/2 + f·X/Z`、`y = 地平线 − f·Y/Z`（`X/Y/Z` 是「方向 × 距离」的世界坐标），水平视场 **104°**；越靠画面边缘的星被拉得越开，跟真的相机一样
3. **运动不是相机，而是一个向下位移场**：`Δy = progress × (24 + 48·r) × gain`，其中 `r = |y − 中线| ÷ 半高`（中线上是 0、上下边缘是 1），`gain = 1/(1 + d/22)`。所以**全部向下，但中间那条水平线最慢、越往上下两边越快，越远走得越少** —— 这种「速度随位置变」的场没有对应的刚体相机，但正是它把「整幅平面在滑」变成有纵深的流动
4. **四层距离**（1.2~2.2 / 2.5~5 / 6~14 / 20~70）：越近画得越大（1/2/3px）、越亮、位移也越多（一次滚动 8~32px，上一版近处能到 100px 以上）；密度仍是先在画面坐标均匀撒点、再反投影回天球（`atan2` / `asin`），所以不会顶部稀底部密
5. 月亮挂在右上方（距离 80，只走 ~10px）；另外散布着 **3 颗行星**，明暗面按「像素法线 · 指向月亮的方向」算朗伯项，朝月亮那一侧亮，带环的那颗把环分成前后两半画。三颗距离拉开（3.5 / 12 / 45），实测一次滚动分别走 25 / 32 / 20 px
6. 星刻意压暗压疏：最亮一档是偏冷的 `#b9c9e2`（不是纯白），主体 420 颗 + 银河 150 颗，平均约 1 颗 / 450 px²，十字光芒只在极少数上闪，整体不刺眼

渲染 24fps（比底部地面高，翻动才跟手），离屏即停；`prefers-reduced-motion` 下静止，但仍会随滚动重画；`rAF` 被节流（窗口遮挡/最小化）时由滚动事件补帧。逻辑分辨率 **720×360（横版 2:1）**，CSS 放大 + `image-rendering: pixelated`。横幅**铺满「上面」但不吃满整屏**：宽度 100%，高度 `min(calc(100svh - 71px), 70svh)` —— 留约 30% 视口高度给正文，首屏能看到「最新文章」标题和第一张卡片的一截；画布 `object-fit: cover` 填满这一整块。窄屏（≤720px）另限 `min(calc(100svh - 71px), 76vw)`，否则 2:1 的画面被竖向裁太狠，月亮和行星会飞出画面。画布是**透明**的：不画任何底色，主页的 `--bg` 和 12px 像素网格直接透上来（和底部地面同一套做法），横幅与页面之间没有色块分界。

## 底部地面是怎么画的

1. 同样 640×200 的 `<canvas>`，天空部分**透明**，所以山脉以上透出页面的网格背景；画布底边直接贴住页脚（中间不留缝）
2. 透视是从左（近）到右（远）：左边房子 26px 宽、越往右缩到 8px；地面线从左下往右上抬；右边三分之一是海角之外的海面
3. 图层顺序：远山 → 中山 → 远海（远亮近暗）→ 浪线 → 岛影 → 小船 → 近景岩壁 → 地面 → 海角崖壁 → 古镇（阶梯屋顶 + 窗灯明灭）→ 教堂 → 灯塔（每 3.2 秒闪一次）→ 前沿地边
4. 亮暗两套配色在 `terrain.ts` 里；窗灯和灯塔是整幅画里唯一的暖色

## 字体体积说明

`@fontsource` 的 Fusion Pixel 只提供 `latin` 这一个子集文件，实际是整包 CJK 字形，**woff2 约 602 KB**。首屏只加载这一个字体文件，`font-display: swap`。

要压到 100 KB 以内，路线是用 npm 的 `subset-font` 生成只含实际用字的 woff2（Node 脚本，不引入 Python），产物放 `public/fonts/` 再用 `@font-face` 指过去。

## 部署到 GitHub Pages

1. 改 `astro.config.mjs` 里的 `site`（例如 `https://你的用户名.github.io`）。若是项目仓库（`/<repo>`），同时加 `base: '/<repo>'`
2. 推到 `main` 分支
3. 仓库 Settings → Pages → Source 选 **GitHub Actions**
4. 之后每次 push 都会跑 `.github/workflows/deploy.yml`：`npm ci` → `npm run build` → 上传 `dist/` → 部署

## 路线

- **Phase 2**：`/posts` 列表页、`/posts/[slug]` 详情页（Shiki 高亮 + 像素标注样式）、标签页、RSS、sitemap、搜索
- **Phase 3**：`/admin` 后台编辑器 —— 块编辑器 + 斜杠命令（/标题 /图片 /代码 /引用 /分割线）、`Cmd+B/I/K` 行内格式、粘贴图片自动转存、frontmatter 用表单（标题/摘要/标签/封面/草稿开关）、实时预览切换，产出 `.md` 下载或经 GitHub API 提交 PR
- **Phase 4**：评论/互动、访问统计

## 当前限制（有意为之）

- 首页文章行是**展示行，不是链接**：详情页在 Phase 2，先把内容管线（Markdown → 集合 → 列表）跑通
- 顶栏「后台」显示为 `soon`，不建空路由，避免 404
- 没有 sitemap / RSS 文件（Phase 2），因此 head 里也没有对应 `<link>`
- 只有 `index.astro` 一个页面；`/posts/*` 访问会 404