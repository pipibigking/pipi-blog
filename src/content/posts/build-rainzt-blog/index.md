---
title: 从零搭建我的个人博客：Astro 静态站点上线实战
published: 2026-11-22
updated: 2026-11-29
description: 记录这个二次元个人博客从本地开发、内容配置、Astro 构建到腾讯云 CloudBase 静态托管与域名访问的全过程，以及双主题、壁纸视频、Pagefind 搜索等核心功能的实现思路。
aiSummary: 文章按真实开发顺序记录：先搭 Astro + Svelte 项目骨架，再用 Markdown / MDX 管理内容，构建出 dist 静态文件，最后上传到腾讯云 CloudBase 并通过默认域名访问。适合想把自己的博客从本地推上线的读者。
image: ./cover.webp
tags: [博客搭建, Astro, Svelte, 静态托管, 腾讯云 CloudBase]
category: 博客
draft: false
---

## 为什么要搭这个博客

我想要一个真正属于自己的内容空间。它不只是用来发文章，也用来整理项目、记录折腾过程、放一些自己喜欢的页面和小工具。

最后，我把这套基于 Astro 深度改造的站点命名为 Aemeath 主题。它保留了静态生成速度快、SEO 友好、文章用 Markdown 管理这些优点，同时又能承载壁纸轮播、角色立绘、背景视频、樱花特效这类“有点花哨但很我喜欢”的交互。

现在的站点有两套完全独立的主题：壁纸风 Aemeath 和简洁阅读风 Pure。深浅色跟随系统或手动切换，站点主题单独存储；切页用 Swup 做无刷新替换，左侧头像和右侧信息栏不会跟着闪一下。

## 项目准备

开始之前，先确认本地已经准备好 Node.js 20+ 和 pnpm 9。项目通过 `preinstall` 强制使用 pnpm，所以下面统一用 `corepack pnpm` 调用。

项目主要结构大概是这样：

```txt
src/content/posts/     文章目录（Markdown / MDX）
src/config/            站点配置中心：导航、壁纸、音乐、友链、统计等
src/components/        Astro / Svelte 组件
src/layouts/           页面布局骨架
src/styles/            全局样式，含 Pure 简洁阅读主题
public/                静态资源（图片、视频、音乐、favicon）
dist/                  构建后的生产文件
scripts/               构建与文章管理脚本
```

其中最常用的是 `src/content/posts/` 和 `src/config/`。写文章进前者，改站名、导航、壁纸、音乐进后者。

## 本地运行

```bash
corepack pnpm install
corepack pnpm dev
```

浏览器打开终端给出地址即可预览，通常是 <http://localhost:4321>。

开发环境和生产环境有一个重要区别：开发环境会显示草稿文章，方便预览和调试；生产构建会自动过滤 `draft: true` 的文章。所以本地看到的文章数量可能比线上多，这是正常现象。

## 配置站点信息

站点的大部分基础信息都在 `src/config/siteConfig.ts` 里配置，例如站名、副标题、`site_url`、主题色、页面开关、分页数量等。

`site_url` 很重要：它会影响 RSS、站点地图、评论路径和分享链接。当前填的是腾讯云 CloudBase 默认域名：

```txt
https://pipihome-awkward-flyingfish-d8c3geffd15d7.webapps.tcloudbase.com
```

导航菜单在 `src/config/navBarConfig.ts` 里维护。现在保留的是主页、文章、站点统计、关于我、博客日志、留言，以及“我的”分组里的相册、追番、番组计划、工具等。带子菜单的项会渲染成下拉框；归档、朋友圈这类不用的入口已经移除。

## 写文章

文章使用 Markdown 或 MDX。最简单的一篇文章格式如下：

```md
---
title: 文章标题
published: 2026-11-29
description: 文章简介
image: ./cover.webp
tags: [博客搭建, Astro]
category: 博客
draft: false
---

这里开始写正文。
```

`published` 是发布时间，`draft: true` 表示只在本地开发时显示，`draft: false` 才会进入生产构建。

如果文章需要配图，就建一个同名的文章目录：

```txt
src/content/posts/build-rainzt-blog/index.md
src/content/posts/build-rainzt-blog/cover.webp
src/content/posts/build-rainzt-blog/step-1.webp
```

正文里可以直接引用同目录图片：

```md
![示例配图](./step-1.webp)
```

## 生产构建

确认文章和配置没问题后，执行生产构建：

```bash
corepack pnpm build
```

这个命令不是只跑 Astro，它会连续做几件事：

```bash
node scripts/generate-icons.js
npx tsx scripts/generate-lqips.ts
astro build
npx tsx scripts/subset-fonts.ts
pagefind --site dist
```

分别对应：生成图标常量、生成图片模糊占位数据、生成静态站点、字体子集化、生成 Pagefind 搜索索引。

构建完成后，生产文件会出现在 `dist/`。部署到线上的就是这个目录里的内容。

## 本地预览生产版本

开发环境正常不代表生产构建一定正常，所以部署前最好跑一次预览：

```bash
corepack pnpm preview
```

这个预览服务读取的是 `dist`，更接近线上效果。如果这里正常、线上不正常，问题通常就出在部署目录或静态资源缓存上。

## 部署到腾讯云 CloudBase

线上使用的是腾讯云 CloudBase 静态网站托管。它只接收静态文件，不跑 Node 服务，所以 Waline 这类需要后端的评论系统要单独部署，再把地址填进 `src/config/commentConfig.ts`。

当前仓库没有配置 Git 自动部署 webhook，所以发布流程是手动上传：

1. 本地执行 `corepack pnpm build`
2. 把 `dist` 目录打包成 zip
3. 在 CloudBase 控制台进入静态网站托管，上传并解压
4. 覆盖旧文件，必要时清理旧的 `_astro` 目录
5. 通过默认域名访问线上站点

清空旧 `_astro` 资源很重要。Astro 生成的 CSS / JS 文件名带 hash，如果只覆盖不删除，旧资源可能残留，导致“本地正常、线上交互异常”。

## 线上验证

部署完成后，需要检查几个点：

```txt
https://pipihome-awkward-flyingfish-d8c3geffd15d7.webapps.tcloudbase.com/
https://pipihome-awkward-flyingfish-d8c3geffd15d7.webapps.tcloudbase.com/api/allPostMeta.json
https://pipihome-awkward-flyingfish-d8c3geffd15d7.webapps.tcloudbase.com/_astro/
```

首页能打开，说明静态文件没问题；`api/allPostMeta.json` 正常，说明文章元数据构建出来了；`_astro` 里的资源能访问，说明资源路径没问题。

如果刚部署完样式还是旧的，可以先强制刷新 `Ctrl + F5`，再检查线上 HTML 引用的资源文件名是不是最新构建生成的。

## Git 管理

源码托管在 [GitHub](https://github.com/pipibigking/pipi-blog)。常用流程：

```bash
git status
git add .
git commit -m "Update blog"
git push
```

`dist/`、`node_modules/`、日志文件不需要提交。源码、配置、文章、静态资源才是应该进入 Git 的内容。

## 后续更新文章

以后发新文章可以按这个流程：

1. 在 `src/content/posts/` 新建文章目录
2. 设置好 `published`、`tags`、`category`、`draft`
3. 本地 `corepack pnpm dev` 预览
4. 确认无误后 `corepack pnpm build`
5. 上传新的 `dist` 到 CloudBase
6. 访问线上域名确认

如果只是草稿，就保持 `draft: true`，等要发布时再改成 `false`。

## 小结

这个博客的核心链路可以概括成一句话：

用 Markdown 写内容，用 Astro 生成静态站点，用腾讯云 CloudBase 托管 `dist`，通过默认域名访问。

它不是最复杂的部署方式，但对个人博客来说很舒服：本地写作足够快，线上访问足够轻，出问题时也容易定位。后面无论是加文章、加工具页、改导航、换壁纸，基本都能围绕这套流程继续迭代。
