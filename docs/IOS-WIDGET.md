# 在 iPhone 主屏幕安装 RE:DEBUT 小组件

小号和中号都在中央显示原封面。纯色背景沿用封面取色，原图直接贴合底色。花纹背景沿用网页上的图案，封面边缘带柔和阴影。日期与网页共用封面专属数字轮廓。三套重绘数字还保留原稿的彩色材质。中号随封面使用对应排法，小号统一为单行。左上角显示团标和活动或发行名称，右下角显示日期。部分原封面随脚本分发，可离线显示。其他封面从档案的官方图源加载，脚本会缓存最近读取的原封面。没有可用图片时，小号显示渐变背景，中号显示网页的玻璃唱片底图。

小组件通过 Scriptable 运行，脚本自带八个团体的档案。团标取自各团体的官方站点，归各自权利人。[TWICE](https://www.twicejapan.com/) · [SEVENTEEN](https://www.pledis.co.kr/artist/detail/seventeen/) · [BLACKPINK](https://shop.blackpinkmusic.com/) · [ITZY](https://www.itzyjapan.com/) · [iLiFE!](https://ilife-heroines.com/) · [izna](https://izna-official.jp/s/n198/) · [IVE](https://ive-official.jp/contents/1/DIVE/common/logo-plofile.png) · [aespa](https://aespa-official.jp/aspect/wp-content/themes/aespa/img/logo.png)

## 安装

1. 在 iPhone 安装 [Scriptable](https://apps.apple.com/cn/app/scriptable/id1405459188)，打开一次。
2. 登录有仓库访问权限的 GitHub 账号，从[最新版本](https://github.com/ageeeeEEeee/RE-DEBUT/releases/latest)下载 `RE-DEBUT-iPhone-Widget.txt`，复制文件中的全部文本。在已部署的 RE:DEBUT 网页里，也可以通过「我的 → iPhone 主屏幕小组件」下载脚本。
3. 在 Scriptable 点右上角「＋」，新建名为「RE:DEBUT」的脚本，粘贴全文，点运行。菜单可预览小号或中号。
4. 长按 iPhone 主屏幕空白处，选择「编辑 → 添加小组件」，搜索「Scriptable」，选择小号或中号后添加。
5. 长按新组件，选择「编辑小组件」，在 **Script** 中选「RE:DEBUT」。

已安装过的用户可以直接替换原脚本全文。保留原脚本名称即可沿用桌面组件。运行脚本后点「切换团体」选择要显示的团体，再用预览查看效果。

## 固定展示档案记录

点按小组件打开设置，选「选择档案记录」。可输入标题或日期，也可留空浏览当前团体的全部记录。选中一条后，小号和中号会展示该记录的标题、日期和封面，旅程照常计时。再次打开设置即可更换记录，或点「跟随历史旅程」恢复随旅程切换。每个团体各自保存选择。

设置了点按打开网页时，可点中号左上角的团标进入设置。小号可在 Scriptable 中运行原脚本进入设置。

## 沿用网页旅程

在网页切换到要同步的团体，然后从「我的 → 导出 JSON」保存备份。把 JSON 放到 iPhone 的「文件」中，再在 Scriptable 运行「RE:DEBUT」，选择「导入网页旅程备份」。小组件沿用该团体的起点、进度、时区、日界线、倍速和暂停状态。如果旅程从出道前开始，或用过档案馆的「跳到这一天」，请用 v0.11.0 或更新版本的小组件脚本导入。网页里再次改变旅程设置后，可重新导入。收藏和已看状态由网页管理。

如果没有导入备份，小组件从出道日开始独立计时。在 Scriptable 内可以暂停、恢复或切换倍速。iOS 决定主屏幕实际刷新时间，设置变更可先用「预览」核对。

点按小组件默认打开 Scriptable 的设置菜单。有已部署的 HTTPS 网页地址时，可在菜单中设置点按后打开网页。电脑的 `127.0.0.1` 预览地址不能直接用作手机入口。

## 从源码构建

在项目根目录运行 `pnpm build:widget`，生成 `public/re-debut-widget.js`。复制此文件内容到 Scriptable。常规 `pnpm build` 也会生成它，并随网页构建一起部署。

小组件渲染入口在 `src/widget/scriptable.mjs`。日期、发行区间和网页备份与 RE:DEBUT 网页共用同一套逻辑。
