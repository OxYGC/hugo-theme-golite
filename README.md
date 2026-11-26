# GoLite

一个给个人博客用的 Hugo 主题：**快、轻盈、灵动、易操作**。不引入前端框架，浏览器里只做三件必要的事——给代码着色、给文章建索引、换页时替换主内容区。

[![Hugo 0.159+](https://img.shields.io/badge/Hugo-%E2%89%A50.159.0%20extended-FF4088?logo=hugo&logoColor=white)](https://gohugo.io/)
[![License MIT](https://img.shields.io/badge/license-MIT-3DA639.svg)](LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-8A2BE2.svg)](#参与贡献)

GoLite 从 Hugo Book 与 SeoTax 一脉相承，把「文档站的分层导航」和「博客的阅读节奏」拼在一起：左侧一棵按 section 组织的 Tab 树，右侧一块不整页刷新的正文区，配色与字号由一套 CSS 变量统一管控。

## 界面构成

```text
+--------------------------------------------------------------+
| 顶栏        站点标识 / 菜单 / 搜索(/) / 深浅色 / 设置            |
+------------+-----------------------------+-------------------+
| 侧栏        | 正文                         | 目录               |
| Tab 树      |  Markdown 渲染               | 当前小节高亮        |
| 文章 | 报表  |  代码块 / 短代码 / 图表       |                   |
+------------+-----------------------------+-------------------+
| 跑马灯栏    站点状态滚动条（建站天数 / 字数 / 音乐）              |
+--------------------------------------------------------------+
| 右下角浮动  回到顶部 / 到底部 / 邮箱                            |
+--------------------------------------------------------------+
```

<!-- 截图占位：把首页或文章页截图存为 images/screenshot.png，然后插入 ![GoLite](images/screenshot.png) -->

## 特点

| 模块 | 你能得到什么 | 实现方式 |
| --- | --- | --- |
| 导航 | 左侧 Tab 树按 section 分组，目录即层级，当前页自动高亮；窄屏由顶栏按钮开合 | `params.sidebar`，纯模板渲染，无前端路由库 |
| 换页 | 站内跳转只替换正文区，顶栏、侧栏、播放器、设置面板不重载 | 不依赖路由库的 SPA 壳，关闭后自动退回传统多页 |
| 搜索 | 按 `/` 唤起，支持标题级锚点索引、命中词高亮、键盘操作 | 默认 Fuse.js 离线索引；可切 pagefind / algolia / CSE，失败回落本地 |
| 代码 | 行号、一键复制、语言标签；shell 块里命令名自动补色，不破坏复制内容 | 客户端 highlight.js 单一配色引擎，避免浅色下黑白交错 |
| 写作 | 18 个短代码：提示块、步骤条、标签页、数据表(可导出 CSV)、卡片、徽章、指标卡、流程图、公式、友链… | `layouts/_shortcodes/`，参数即 Markdown 属性 |
| 阅读 | 深浅色切换、阅读进度、目录跟随、图片点击放大 | 主题变量 + 少量原生 JS |
| 集成 | giscus / Disqus 评论（缺配置不渲染，探测失败静默收回）、Service Worker 缓存 | 全部走 `params`，不配置即不加载 |
| 多语言 | 27 种语言文案，界面文字随 `locale` 切换 | `i18n/*.yaml` |

设计上的取舍只有一条：**能用 Hugo 模板在构建期算出来的，就不放到浏览器里算**。所以没有 hydration、没有虚拟 DOM，首屏就是最终 HTML。

## 快速开始

### 环境要求

- Hugo **extended** ≥ 0.159.0（主题用到 SCSS 编译）
- Git（用 submodule 或 Modules 方式安装时）

```bash
hugo version   # 输出里应含 extended
```

### 安装

**方式一：Git submodule（推荐）**

```bash
hugo new site my-blog && cd my-blog
git init
git submodule add https://github.com/yourname/hugo-theme-golite.git themes/golite
echo "theme = 'golite'" >> hugo.toml
```

**方式二：Hugo Modules**

```bash
hugo mod init github.com/yourname/my-blog
hugo mod get github.com/yourname/hugo-theme-golite
```

```toml
# hugo.toml
[module]
  [[module.imports]]
    path = 'github.com/yourname/hugo-theme-golite'
```

**方式三：直接复制**

下载仓库压缩包，把整个目录放到站点的 `themes/golite/`，再设置 `theme = 'golite'`。

> 上面命令里的 `yourname` 换成仓库实际的 GitHub 账号或组织名。

### 最小配置

```toml
baseURL = 'https://example.org/'
title = '我的博客'
theme = 'golite'
locale = 'zh-cn'

[markup.highlight]
  noClasses = false        # 必须：让客户端 highlight.js 接管配色
```

其余参数都有安全缺省值，按需覆盖即可，见下面的配置参考。

### 写第一篇文章并预览

```bash
hugo new content posts/hello.md
hugo server -D
```

```toml
+++
title = '你好，GoLite'
date = 2026-11-27T10:00:00+08:00
draft = false
categories = ['随笔']
tags = ['hugo']
+++

正文从这里开始。
```

浏览器打开 <http://localhost:1313>。`posts/` 与 `reports/` 下的文章会分别进入侧栏的两个 Tab。

## 目录结构

```text
hugo-theme-golite/
├── assets/
│   ├── css/            # SCSS 源，构建成单个 CSS
│   └── js/             # 按需加载的模块（SPA、搜索、代码块、设置面板…）
├── exampleSite/        # 示例站内容与配置，可直接跑起来看效果
├── i18n/               # 27 种语言文案
├── images/             # 主题预览图（screenshot.png / tn.png）
├── layouts/            # 模板、局部模板与 18 个短代码
├── static/             # 自托管的第三方脚本（mermaid / katex / fuse）
├── LICENSE
└── theme.toml
```

示例站目录名不是 `golite` 时，用 `--theme` 显式指定：

```bash
cd exampleSite
hugo server --themesDir ../.. --theme hugo-theme-golite
```

## 常用命令

| 场景 | 命令 |
| --- | --- |
| 本地预览（含草稿） | `hugo server -D` |
| 生产构建 | `hugo --gc --minify` |
| 清理产物后重建 | `hugo --gc --minify --cleanDestinationDir` |
| 新建文章 | `hugo new content posts/hello.md` |
| submodule 模式拉取主题 | `git submodule update --init --recursive` |

## 浏览器支持

Chromium、Firefox、Safari 最近两个大版本。SPA 换页与本地搜索依赖 JavaScript；脚本被禁用或抓取失败时，站点退回整页导航，正文照常可读。

## 短代码一览

写法统一为 `{{< 名字 参数 >}}…{{< /名字 >}}`，参数如表。

| 短代码 | 用途 | 主要参数 |
| --- | --- | --- |
| `hint` | 提示块 | 首个位置参数定配色 |
| `steps` | 步骤条 | Inner 放有序列表 |
| `tabs` / `tab` | 标签页分组 | `tabs` 给组名，`tab` 给页签标题 |
| `data-table` | 内联 CSV 表格 | `headers` `file-name` `align-center` `enable-download` |
| `card` | 卡片容器，可整卡链接 | `href` `class` |
| `columns` | 分栏布局 | `ratio="2:1"`，Inner 用 `<--->` 分隔各栏 |
| `badge` | 行内徽章 | `title` `value` `style` |
| `site-stats` | 站点规模指标卡 | 无，构建期计数 |
| `mermaid` | 流程图/时序图 | Inner 写 mermaid 语法 |
| `katex` | 数学公式 | Inner 写 TeX |
| `image` | 带说明与点击放大的图 | `src` `alt` `caption` `width` |
| `bookmark` | 外链书签卡 | `url` `title` `description` |
| `button` | 按钮式链接 | `href` `class` |
| `series` | 系列文章导航 | 首个位置参数为系列名 |
| `friend-links` | 友链卡片墙 | 无，读站点数据 |
| `i18n` | 按当前语言输出文案 | 位置参数为 i18n 键名 |
| `html` | 透传一段 HTML | Inner |

完整的渲染结果与参数示例在 `exampleSite/content.*` 里能直接对照。

---

## 配置参考

本文用中文完整列出 GoLite 主题的全部可配置项与用法。所有配置都写在站点的
`hugo.toml`（或 `hugo.yaml` / `hugo.json`）中，位于 `[params.*]` 表下；代码高亮
一项位于顶层 `[markup.highlight]`。每一项都给出配置示例，未配置的项按文中说明
使用安全缺省值。

> 提示：修改 `hugo.toml` 的 `params` 表后，`hugo server` 有时不会热重载这部分，
> 需要重启一次开发服务器才能生效。

### 1. 导航栏站点标识（`params.topbar`）

导航栏最左侧的 logo 与站点标题，均可配置。

| 配置项 | 类型 | 缺省 | 说明 |
| --- | --- | --- | --- |
| `logo` | 字符串 | 空 | logo 图片路径（如 `/logo.svg`）。留空则回落主题默认图标。 |
| `title` | 字符串 | 空 | 站点标题文字。留空则回落站点全局 `title`。 |

```toml
[params.topbar]
logo = ''      # 留空用主题默认图标；填路径则显示自定义 logo
title = ''     # 留空回落到站点 title；填文字则显示自定义标题
```

点击站点标识会跳转首页，且点击瞬间不再出现大色块（浏览器默认 tap 高亮已去除）。

---

### 2. 左侧边栏 Tab 树导航（`params.sidebar`）

左侧边栏顶部提供两个 Tab（默认「文章」「报表」），各自渲染一棵按 section 组织的
树形层级列表；点击条目在内容区显示，不整页刷新。

| 配置项 | 类型 | 缺省 | 说明 |
| --- | --- | --- | --- |
| `enabled` | 布尔 | `true` | 关闭（`false`）则回落旧版侧栏菜单（profile/links/languages 等）。 |
| `articlesSection` | 字符串 | `posts` | 「文章」Tab 的数据源 section 目录名。 |
| `reportsSection` | 字符串 | `reports` | 「报表」Tab 的数据源 section 目录名。 |
| `articlesTitle` | 字符串 | `文章` | 「文章」Tab 的显示文案。 |
| `reportsTitle` | 字符串 | `报表` | 「报表」Tab 的显示文案。 |

```toml
[params.sidebar]
enabled = true
articlesSection = 'posts'    # content/posts 下的文章构成「文章」树
reportsSection = 'reports'   # content/reports 下的报表构成「报表」树
articlesTitle = '文章'
reportsTitle = '报表'
```

- 树形层级由目录结构决定：子目录作为可展开的父节点，普通文章作为叶节点。
- 当前页对应的叶节点会自动高亮，并切换到其所属 Tab；SPA 换页后选中态实时重算。
- 侧栏满高无缝：顶边贴导航栏下缘，底边贴跑马灯栏边框（无跑马灯栏时直达视口底）。

---

### 3. 底部跑马灯栏（`params.marquee`）

固定在视口底部的状态栏，滚动展示站点运行天数、访客数、浏览量等。

| 配置项 | 类型 | 缺省 | 说明 |
| --- | --- | --- | --- |
| `siteStarted` | 字符串 | 空 | 建站日期（`YYYY-MM-DD`）。配置后显示「运行天数」项。 |
| `visitors` | 布尔 | `true` | 显隐「访客数」占位项。 |
| `pageviews` | 布尔 | `true` | 显隐「浏览量」占位项。 |

```toml
[params.marquee]
siteStarted = '2026-01-01'
# visitors = true   # 显式置 false 可隐藏访客项
# pageviews = true  # 显式置 false 可隐藏浏览量项
```

#### 3.1 音乐（`params.marquee.music`）

| 配置项 | 类型 | 缺省 | 说明 |
| --- | --- | --- | --- |
| `enabled` | 布尔 | `true` | 音乐入口总开关。 |
| `autoPlay` | 布尔 | `true` | 是否自动播放（受浏览器自动播放策略约束）。 |

##### 3.1.1 网易云外链播放器（`params.marquee.music.netease`）

配置 `songId` 后，音乐入口切换为网易云 outchain 外链播放器。

| 配置项 | 类型 | 缺省 | 说明 |
| --- | --- | --- | --- |
| `songId` | 字符串 | 空 | 网易云歌曲 ID。配置后启用外链播放器；删除本表则回落自建 `tracks` 播放器。 |
| `embed` | 布尔 | `false` | `true` 且有 `songId` 时，把 outchain iframe **常驻嵌入**跑马灯栏右侧音乐位（加宽、等高）；`false` 维持「隐藏常驻层 + 点击音乐图标展开」的既有链路。 |

```toml
[params.marquee.music.netease]
songId = '3316260875'
embed = false   # true：嵌入常驻音乐位；false：点击图标展开
```

- 无论 `embed` 开或关，播放器容器都渲染在 `<main>` 之外，SPA 换页不卸载、音频不中断。
- `embed = true` 时固定框加宽，左侧滚动轨道可用宽度自动收缩，不重叠、不穿破。
- 非网易云的自建 `tracks` 播放列表模式不受 `embed` 影响。

##### 3.1.2 自建播放列表（`params.marquee.music.tracks`）

未配置 `netease.songId` 时，使用本表逐首定义音频条目。

```toml
[[params.marquee.music.tracks]]
name = 'Ambient A'
url = '/music/ambient-a.wav'

[[params.marquee.music.tracks]]
name = 'Ambient B'
url = '/music/ambient-b.wav'
```

---

### 4. 右下角悬浮工具条（`params.toolbar`）

| 配置项 | 类型 | 缺省 | 说明 |
| --- | --- | --- | --- |
| `email` | 字符串 | 空 | 邮箱地址。留空则邮箱按钮不渲染。 |
| `items` | 数组 | 缺省三钮 | 不配置时回落标配三钮（一键顶部 / 一键底部 / 邮箱）。 |

每个 `items` 元素可用 `preset`（`top` / `bottom` / `mail`）或自定义
`name` / `url` / `icon`。

```toml
[params.toolbar]
email = ''
# [[params.toolbar.items]]
#   preset = 'top'
# [[params.toolbar.items]]
#   preset = 'bottom'
# [[params.toolbar.items]]
#   preset = 'mail'
# [[params.toolbar.items]]
#   name = 'RSS'
#   url = '/index.xml'
#   icon = 'globe'
```

---

### 5. 搜索（`params.search`）

| 配置项 | 类型 | 缺省 | 说明 |
| --- | --- | --- | --- |
| `enabled` | 布尔 | `true` | 搜索入口总开关。 |
| `engine` | 字符串 | `local` | 搜索引擎：`local`（离线 fuse）/ `pagefind` / `algolia` / `cse`；远程引擎缺配置或失败自动回落 `local`。 |
| `anchorify` | 布尔 | `true` | 是否按标题小节逐段建索引。 |
| `contentLength` | 整数 | `300` | 单条摘要字符上限（`0` = 不截断）。 |

```toml
[params.search]
engine = 'local'
anchorify = true
contentLength = 300
```

按下 `/`（或点击导航栏搜索入口）打开搜索面板：单行头部（图标 + 输入框 + 清除 + 关闭），
底部常驻快捷键提示（`↑` `↓` 选择、`↵` 打开、`esc` 关闭），「查看全部结果」链接在面板右下角。
窄屏下面板收为 `calc(100% - 2rem)`、顶部贴 `6vh`。摘要里的命中词以内联高亮显示，
不会被 HTML 实体切断。

---

### 6. SPA 导航壳（`params.spa`）

| 配置项 | 类型 | 缺省 | 说明 |
| --- | --- | --- | --- |
| `enabled` | 布尔 | `true` | `true` 时站内链接走「仅替换主内容区」的壳内切换，常驻层（导航栏 / 跑马灯栏 / 播放器 / 设置）不重载。置 `false` 一键退回传统多页。 |

```toml
[params.spa]
enabled = true
```

无 JS 或抓取失败时，站点始终整页可用。

---

### 7. 代码高亮（`[markup.highlight]`）

主题以客户端 highlight.js 为唯一高亮配色引擎。为保证浅色模式不再「黑白交错」，
需让服务端 Chroma 只输出类名、不注入内联深色底：

```toml
[markup.highlight]
noClasses = false
```

实际配色由主题变量 `--hljs-background` 驱动，亮暗两态各自连续。

代码块只输出纯文本 `<code class="language-*">`，由客户端 highlight.js 单次着色，
因此浅色模式不会再出现「深色底 + 浅色字」的交错。

#### 7.1 调色板与改色入口

浅色取 VS Code Light+ 语义（关键字蓝、字符串暗红、类型青、函数橄榄），深色取 One Dark 色相但
底色沿用站点自己的 `#1a1f2e`，不引入 One Dark 的 `#282c34`。

改色只需改 `assets/css/variables/_highlight.scss` 里的变量，映射规则本身不用动：

| 变量 | 影响 |
| --- | --- |
| `--hljs-background` / `--hljs-border` | 代码块底与 1px 描边（浅色 `#ffffff` / `#dfe4ee`，深色 `#1a1f2e` / `#2b3346`） |
| `--hljs-color` | 正文（未着色部分） |
| `--hljs-keyword` / `--hljs-string` / `--hljs-number` | 关键字、字符串、数字 |
| `--hljs-type` / `--hljs-title` / `--hljs-variable` | 类型、函数与类名、变量 |
| `--hljs-comment` / `--hljs-built_in` | 注释、内建命令（shell 补色也复用这个） |

全部走 CSS 变量，切主题只换 `[data-theme]` 根属性，不重跑脚本。

#### 7.2 shell 命令补色

highlight.js 的 bash 语法只标注释、内建命令和变量，`brew install hugo`、`hugo server -D` 里的命令名
会留在正文色里，一段安装命令看起来是一片灰。主题在着色后补一道 `enrichShellCommands()`：

- 只处理 `bash` / `sh` / `shell` / `console` / `zsh` 五种块（按 `data-lang` 判断）；
- 逐行取行首词，包成 `span.hljs-built_in.golite-shell-cmd`；有行号表时按 `.hljs-ln-code` 单元格走，
  单行块没有行号表则直接处理 `<code>`；
- 行首已被 hljs 着色（注释、内建命令、字符串）、首字符是提示符（`$`、`#`、`>`）、
  或命中保留字表（`if`/`fi`/`export`/`cd`/`echo` 等）时跳过；
- 处理过的块打上 `data-golite-shell="1"`，SPA 换页或重复调用不会二次包裹；只改 DOM 文本节点，
  复制按钮取到的仍是原始源码。

要去掉这项增强，删掉 `head.html` 里 `enrichShellCommands(root)` 那一行即可，其余着色不受影响。

站点若用到默认包之外的语法（内置按需加载 `solidity`、`powershell`），首次出现时才异步拉取对应
语言模块；其余未知语言自动降级为纯文本，不会中断整页着色。

---

### 8. 评论（`params.comments`）

| 配置项 | 类型 | 缺省 | 说明 |
| --- | --- | --- | --- |
| `enabled` | 布尔 | `true` | 评论总开关；可在单篇文章 front matter 用 `comments.enabled` 覆盖。 |
| `provider` | 字符串 | 空 | 评论服务：`giscus` 或 `disqus`。 |

#### 8.1 Giscus（`params.comments.giscus`）

```toml
[params.comments]
enabled = true
provider = 'giscus'

[params.comments.giscus]
repo = 'user/repo'
repoId = 'R_xxx'
category = 'Announcements'
categoryId = 'DIC_xxx'
mapping = 'pathname'      # pathname | url | og:title | repo | discussion | specific
inputPosition = 'top'     # top | bottom
```

`repo`、`repoId`、`category`、`categoryId` 四项必须全部填写。缺任意一项时整块评论区不渲染
（`.comments-wrap` 与它的上间距一并消失），页面底部不会出现空壳或报错的评论区。

评论服务不可达时同样是静默降级：注入 client.js 之前先对 `https://giscus.app/client.js` 做一次
`no-cors` + `no-cache` 的探测请求（超时 3.5 秒），探测失败、超时或脚本加载出错时整个评论区被收回，
读者看不到浏览器自带的连接失败页，也不会留下空白 iframe。探测成功结果在同一次文档生命周期内复用，
站内换页不会重复探测；失败不缓存，恢复网络后换页或刷新即可重新显示评论。

#### 8.2 Disqus（`params.comments.disqus`）

```toml
[params.comments]
provider = 'disqus'

[params.comments.disqus]
shortname = 'your-forum'
```

评论主题会随站点亮暗切换自动联动（Giscus）。

---

### 9. 侧栏菜单项（`params.menu`）

仅在 `params.sidebar.enabled = false`（回落旧菜单）时相关。

| 配置项 | 类型 | 缺省 | 说明 |
| --- | --- | --- | --- |
| `categories` | 布尔 | `false` | 是否显示分类树。 |
| `categoryOrder` | 字符串 | `name` | 分类排序方式（`name` / `count`）。 |
| `recentPosts` | 布尔 | `false` | 是否显示最新文章列表。 |
| `profileImage` | 字符串 | 空 | 旧菜单头像。 |
| `logoImage` | 字符串 | 空 | 旧菜单 logo。 |

---

### 10. 文章与目录

```toml
[params.posts]
section = 'posts'   # 主文章 section（用于判定文章页版式）
sort = 'date'       # 列表排序

[tableOfContents]
startLevel = 2      # ToC 起始标题层级
endLevel = 4        # ToC 结束标题层级

[params.toc]
enabled = true      # 右侧目录总开关
```

---

### 11. 站点资源与图标（`params.assets`）

```toml
[params.assets]
favicon = '/favicon.ico'
favicon16x16 = '/favicon-16x16.png'
favicon32x32 = '/favicon-32x32.png'
apple_touch_icon = '/apple-touch-icon.png'
safari_pinned_tab = '/safari-pinned-tab.svg'
opengraph = '/og.png'
```

---

### 12. 图片处理（`params.images`）

```toml
[params.images]
rootPath = 'images'       # 页面资源图片根目录
maxImageSize = 1360       # 图片最大尺寸（px）
roundedCorners = true     # 是否圆角
```

---

### 13. 社交链接（`params.social`）

```toml
[params.social]
github = 'your-username'
twitter = 'your-handle'
```

---

### 14. Service Worker（`params.serviceWorker`）

```toml
[params.serviceWorker]
enabled = false   # 是否注册离线缓存 Service Worker
```

---

### 15. 页面背景与滚动流畅度

页面背景是一层很淡的方格网格，不引入图片、不随视口变形（`background-size: 20px 20px`）。
线色是 CSS 变量，可随站点配色覆盖：

| 变量 | 亮色缺省 | 暗色缺省 |
| --- | --- | --- |
| `--bg-grid-line` | `rgba(15, 23, 42, 0.045)` | `rgba(148, 163, 184, 0.055)` |

```css
/* 关掉方格背景 */
:root { --bg-grid-line: transparent; }
```

滚动流畅度无需配置：页面滚动期间 `<html>` 会挂上 `is-scrolling`，导航栏、侧栏菜单与跑马灯栏
三块毛玻璃临时降为实色，停止滚动约 140ms 后自动恢复玻璃态；顶部进度条改走 `transform: scaleX()`，
避开逐帧重排；目录高亮只在归属小节变化时才改 class。

---

### 16. 短代码：指标卡与实色卡片

`{{< site-stats >}}` 输出站点规模指标：文章数（`params.posts.section` 范围内的常规页）、
分类数、标签数。数值在构建期算好，新增或删除内容后重新构建即同步。

```markdown
{{< site-stats >}}
```

`{{< card >}}` 支持 `class` 参数。卡片直接落在页面背景上时（推广页、关于页），
加 `class="surface-card"` 给它一层实色底与细阴影，避免方格线穿过文字：

```markdown
{{< card class="surface-card" >}}
<h3>标题</h3>
<p>正文</p>
{{< /card >}}
```

---

### 配置速查表

| 能力 | 配置位 | 缺省 |
| --- | --- | --- |
| 导航栏站点标识可配置 | `params.topbar.logo` / `params.topbar.title` | 空（回落默认图标 / 站点 title） |
| 一级下拉 Tab 点击直达首子项 | 无需配置（模板固定策略） | 全站生效 |
| 站点名点击无瞬时色块 | 无需配置 | 全站生效 |
| 左侧边栏 Tab 树导航 | `params.sidebar.*` | `enabled = true` |
| 侧栏满高无缝 | 无需配置 | 全站生效 |
| 设置齿轮 GitHub 描边 + IO 开关 | 无需配置 | 全站生效 |
| 网易云嵌入音乐位 | `params.marquee.music.netease.embed` | `false` |
| 代码高亮单一引擎 | `[markup.highlight] noClasses` | `false` |
| 方格背景线色 | CSS 变量 `--bg-grid-line` | 随亮暗主题 |
| 滚动期毛玻璃降级 | 无需配置（`is-scrolling`） | 全站生效 |
| 站点规模指标卡 | 短代码 `{{< site-stats >}}` | 构建期自动计数 |
| 实色卡片 | `{{< card class="surface-card" >}}` | 透明底 + 细边框 |

---

## 参与贡献

- 提 issue 时附上 Hugo 版本（`hugo version` 的完整输出）、复现步骤与期望结果，有截图更好。
- PR 保持单一目的，提交信息用 `feat:` / `fix:` / `docs:` / `refactor:` 前缀。
- 改样式前先确认用的是主题变量而不是硬编码色值；改模板后至少看三种宽度：≥1200 / 768 / ≤480。
- 不要把 `public/`、`resources/` 与本地截图产物提交进仓库。

## 许可证

MIT，详见 [LICENSE](LICENSE)。Copyright (c) 2026 Minyeob Kim。

## 致谢

- [Hugo Book](https://github.com/alex-shpak/hugo-book) — Alex Shpak，三层目录与侧栏骨架的源头
- [SeoTax](https://github.com/minyeamer/hugo-seotax) — 标签、搜索与深浅色的基础
- highlight.js、highlightjs-line-numbers、Fuse.js、Mermaid、KaTeX、giscus — 浏览器端能力
