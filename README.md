# RE:DEBUT

面向偶像爱好者的中文历史时间机和发行档案馆。支持 TWICE、SEVENTEEN、BLACKPINK、ITZY、iLiFE!、izna、IVE 和 aespa。各团体可从出道日启程，也可直接在档案馆浏览发行和公演记录。

[在线打开 RE:DEBUT](https://re-debut-glass.aromatichatch8.chatgpt.site/) · [试用档案导入](https://re-debut-glass.aromatichatch8.chatgpt.site/#/import) · [下载与版本](https://github.com/ageeeeEEeee/RE-DEBUT/releases)

![RE:DEBUT 旅程首页](docs/journey.png)

[字体方案对比](docs/font-comparison.jpg) · [默认排版规范](docs/design.md) · [专辑详情预览](docs/release-typography.jpg) · [移动端档案馆预览](docs/archive-mobile.png) · [安装 iPhone 主屏幕小组件](docs/IOS-WIDGET.md) · [开发与学习说明](docs/DEVELOPMENT.md)

## 运行与验证

需要 Node.js 22.12 或更新版本。项目使用 pnpm 10.32.1，依赖锁定在 `pnpm-lock.yaml`。应用无需环境变量或后端。

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

浏览器打开终端显示的本地地址。若系统没有 Corepack，可使用 `npm install -g pnpm@10.32.1` 安装 pnpm。

```sh
pnpm lint
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
pnpm preview
```

在 Linux 环境首次安装 Playwright 时，可用 `pnpm exec playwright install --with-deps chromium` 安装系统依赖。可以用 `PLAYWRIGHT_CHROMIUM_EXECUTABLE` 指向已有的 Chromium 浏览器。GitHub Actions 运行同一组检查。

## 功能

- **导入团体档案** — 在「档案馆」或「我的」打开「导入团体档案」。下载示例 ZIP 后可试用四类封面识别。浏览器结合 MobileNetV3 与局部边缘检测，给出素材类别、建议排版和取样区域。混合构图或待复核案例先预览完整封面，四种排版均可手动选择。确认后写入本机档案，JSON 备份可带走自建档案和图片。[训练与验证](scripts/cover-classifier/README.md#全球专辑封面复测)

- **旅程** — 从页面顶部切换团体。各团体分别保存旅程、倍速、收藏和观看记录。可从出道或指定日期启程，随时暂停和恢复，并用历史日历查看已走过的发行。
- **历史日历** — 默认显示所选团体截至当前历史日的活动，可点日期查看当天记录。
- **历史头图** — 纯色海报的原封面沿右侧与展示窗等高，剩余区域填充封面取色。有规则花纹的海报沿用原图的花纹。日期横排，可整行显示，也可在年份后换行。数字的字形、描边、投影和纹理按每张封面的标题定制。可按团体查看 1–10 样张，下载数字字体和彩色版本。缺少可用封面时显示默认唱片。[封面日期字体库](src/assets/fonts/cover-dates)
- **档案馆** — 按关键词、年份、类型、成员和观看状态筛选。有明确日期的记录卡片提供「从这里开始」和「跳到这一天」。详情还能标记已看、收藏或打开官方来源。
- **我的** — 查看收藏和观看统计，调整起点、时区和日界线，导出、导入或清除本机进度。
- **字体与排版** — 在「我的」中对照同一张专辑的四种中英文排版，点「应用到网页」后，当前浏览器会记住选择。可导出带字体和授权的独立 `theme.css` 与所选方案的 `design.md`。
- **PWA** — 在 HTTPS 或 localhost 下，支持的浏览器可安装。首次加载完成且 Service Worker 生效后，应用界面和内置档案可离线使用。官方外链仍需联网。

## 内容与版权

详情保留来源与核验日期。旅程、日历和档案馆使用官方封面链接，无法加载时显示唱片图标。团体发行按团体成员索引，个人发行关联对应成员。当前档案收录部分发行。SEVENTEEN 的正式出道日为 2015 年 5 月 26 日，首张迷你专辑《17 CARAT》另记于 5 月 29 日。[PLEDIS 出道资料](https://www.pledis.co.kr/artist/detail/seventeen/profile/) · [官方发行说明](https://www.youtube.com/watch?v=9rUFQJrCT7M)

项目代码和自制界面图形采用 [MIT](LICENSE)。团体名称、作品、来源页面、封面和衍生花纹归相应权利人。封面通过官方链接加载，网页和小组件内置部分原封面供离线预览。首页的玻璃唱片插图是本项目生成的原创视觉。这是非官方粉丝项目。

更新档案封面后，运行 `pnpm build:palettes` 刷新配色。该命令使用已安装的 Playwright Chromium，生成的数据只包含色相和饱和度。

网页的作品名与字标使用 Courgette，圆润方案的中文标题使用站酷庆科黄油体的标题字形子集。历史日期使用按封面整理和生成的字体，《BORN TO BE》和《With YOU-th》使用重绘数字。以上字体均随应用打包。中文正文使用设备上的苹方、微软雅黑等系统字体。[Courgette 授权](public/licenses/courgette-OFL.txt) · [黄油体授权](public/licenses/huangyou-OFL.txt) · [封面日期字体来源及授权](src/assets/fonts/cover-dates/README.md)

## 部署

`pnpm build` 生成 `dist/`，可部署到任意 HTTPS 静态托管。应用使用哈希路由和相对资源路径，可部署到项目子目录。

GitHub Pages 支持时，在仓库 **Settings → Pages** 选择 **GitHub Actions**，然后手动运行 **GitHub Pages** 工作流。可见性和 Pages 可用性由仓库设置和账户方案决定。发布站点前请确认预期受众。

首版进度保存在当前浏览器，清理网站数据或无痕会话结束会丢失进度。通过 JSON 迁移设备。账号、云同步、系统通知和微信小程序属于后续范围。
