# 封面日期字体库

每条档案都有封面文字记录、1–10 样张和可应用到日期的 WOFF2。浏览器和 iPhone 小组件使用同一套数字轮廓，字体包含 0–9 与小数点，样张末尾的 10 由 1 和 0 组合。

[封面清单](covers.json)保存了每张封面的主体文字以及数字的字重、字宽、倾斜角度和字距。没有可辨识标题的封面会记录用于设计的图案。重复使用同一张封面的档案保留相同设计。

《BORN TO BE》和《With YOU-th》的数字由样张重绘或描摹。《Handle with Care》《Set the Tempo》和《TEN: The Story Goes On》直接使用各自数字样张的彩色原稿和轮廓，另有配套的日期小数点。项目原创字稿采用 MIT 授权。采用上游开源轮廓的派生字体沿用各自的授权。其余字体从开源字形出发，按封面标题的笔画风格调整，属于为日期制作的演绎。它们沿用各自的 [上游授权与版权声明](licenses)，可在 [字体来源](sources.json)里找到固定版本。发布的网页和 Scriptable 脚本也附上字体授权。

## 封面展示数字

[下载可编辑字稿与授权](lettering/cover-display-sources.zip)。压缩包按档案 ID 分目录保存数字轮廓。分层设计的字稿含字面与反光色层，部分既有位图字体另附透明字图。TTF、WOFF2 和样张可在 v0.24.0 的字体分享包中按同一 ID 查找。《Armageddon》《Supernova》和《Lemonade》复用《Black Mamba》的轮廓，并按各自封面调整配色。关于开源字形的来源，可对照 covers.json 中的 upstream 或 source 字段及 licenses 目录。

## 封面原稿校准

已有的三套彩色重绘之外，每张封面都有一套单独校准的日期数字和 1–10 样张。取样按已核对的标题区域，记录印刷墨色、笔画宽度、倾斜和纹理起伏。确实印有可辨识数字的《BETWEEN 1&2》《Al1》《SECTOR 17》保留对应数字的描摹轮廓。其他数字按标题的笔画与排版补绘。

[取样区域](lettering/reference-regions.json) · [校准数据](lettering/reference-fit.json) · [印刷数字描摹](lettering/reference-digit-outlines.json)

《Kyawa Poppin’ Doo!》的日期使用专门重绘的糖果贴纸字。封面处理配置中的 `edgeColors` 可按数字修改描边和背边配色，同时保留奶白字面、原有高光和轮廓。

## 彩色字形

字体库中的每条档案另有彩色 WOFF2。逐张复核标题的宽窄、笔画粗细、转角、倾斜和装饰。[封面处理配置](finishes.json)记录单色用墨，或描边、错位阴影、金属渐变、颗粒和格纹。双色标题的年份和月日分别使用相应配色。涉及两种字形的标题也分别保留笔画轮廓。

纯色字体使用 COLR/CPAL。带纹理的字体使用 sbix，并保留基础 TrueType 轮廓。应用中的彩色细节在浏览器和 Scriptable 中用同源的透明字形图呈现。字面和边缘都接近封面底色时，日期会沿数字轮廓加柔影。 [OpenType sbix 规范](https://learn.microsoft.com/en-us/typography/opentype/spec/sbix)

## 重新生成

安装 Python、FontTools、Brotli 和 Pillow，然后运行 `python scripts/build-cover-date-fonts.py`。脚本从已固定的地址缓存源字体。普通网页构建直接使用本目录中已生成的文件。需要重新取样时，将原封面按档案 ID 命名放进同一目录，安装 NumPy、SciPy 和 VTracer，再运行 `python scripts/sample-cover-lettering.py --artwork <封面目录>`。

## TWICE

| 档案 | 封面主体文字或图案 | 1–10 | 字体 |
| --- | --- | --- | --- |
| THE STORY BEGINS | THE STORY BEGINS / TWICE | [看样张](specimens/twice/story-begins.png) | [WOFF2](typefaces/twice/story-begins.woff2) · [彩色](color-typefaces/twice/story-begins.woff2) |
| PAGE TWO | PAGETWO / 02 | [看样张](specimens/twice/page-two.png) | [WOFF2](typefaces/twice/page-two.woff2) · [彩色](color-typefaces/twice/page-two.woff2) |
| TWICEcoaster : LANE 1 | TWICEcoaster / LANE 1 | [看样张](specimens/twice/lane-one.png) | [WOFF2](typefaces/twice/lane-one.woff2) · [彩色](color-typefaces/twice/lane-one.woff2) |
| TWICEcoaster : LANE 2 | TWICEcoaster : LANE 2 | [看样张](specimens/twice/lane-two.png) | [WOFF2](typefaces/twice/lane-two.woff2) · [彩色](color-typefaces/twice/lane-two.woff2) |
| SIGNAL | SIGNAL | [看样张](specimens/twice/signal.png) | [WOFF2](typefaces/twice/signal.woff2) · [彩色](color-typefaces/twice/signal.woff2) |
| #TWICE | #TWICE | [看样张](specimens/twice/twice-jp.png) | [WOFF2](typefaces/twice/twice-jp.woff2) · [彩色](color-typefaces/twice/twice-jp.woff2) |
| twicetagram | Twicetagram | [看样张](specimens/twice/twicetagram.png) | [WOFF2](typefaces/twice/twicetagram.woff2) · [彩色](color-typefaces/twice/twicetagram.woff2) |
| Merry & Happy | Merry & Happy | [看样张](specimens/twice/merry-happy.png) | [WOFF2](typefaces/twice/merry-happy.woff2) · [彩色](color-typefaces/twice/merry-happy.woff2) |
| What is Love? | What is Love? | [看样张](specimens/twice/what-is-love.png) | [WOFF2](typefaces/twice/what-is-love.woff2) · [彩色](color-typefaces/twice/what-is-love.woff2) |
| Wake Me Up | Wake Me Up | [看样张](specimens/twice/wake-me-up.png) | [WOFF2](typefaces/twice/wake-me-up.woff2) · [彩色](color-typefaces/twice/wake-me-up.woff2) |
| Summer Nights | Summer Nights | [看样张](specimens/twice/summer-nights.png) | [WOFF2](typefaces/twice/summer-nights.woff2) · [彩色](color-typefaces/twice/summer-nights.woff2) |
| YES or YES | Yes or Yes! | [看样张](specimens/twice/yes-or-yes.png) | [WOFF2](typefaces/twice/yes-or-yes.woff2) · [彩色](color-typefaces/twice/yes-or-yes.woff2) |
| The year of "YES" | The year of "Yes" | [看样张](specimens/twice/year-of-yes.png) | [WOFF2](typefaces/twice/year-of-yes.woff2) · [彩色](color-typefaces/twice/year-of-yes.woff2) |
| FANCY YOU | FANCY / YOU | [看样张](specimens/twice/fancy-you.png) | [WOFF2](typefaces/twice/fancy-you.woff2) · [彩色](color-typefaces/twice/fancy-you.woff2) |
| HAPPY HAPPY | Happy Happy | [看样张](specimens/twice/happy-happy.png) | [WOFF2](typefaces/twice/happy-happy.woff2) · [彩色](color-typefaces/twice/happy-happy.woff2) |
| Breakthrough | Breakthrough | [看样张](specimens/twice/breakthrough.png) | [WOFF2](typefaces/twice/breakthrough.woff2) · [彩色](color-typefaces/twice/breakthrough.woff2) |
| Feel Special | Feel Special | [看样张](specimens/twice/feel-special.png) | [WOFF2](typefaces/twice/feel-special.woff2) · [彩色](color-typefaces/twice/feel-special.woff2) |
| MORE & MORE | MORE & MORE | [看样张](specimens/twice/more-and-more.png) | [WOFF2](typefaces/twice/more-and-more.woff2) · [彩色](color-typefaces/twice/more-and-more.woff2) |
| Fanfare | Fanfare | [看样张](specimens/twice/fanfare.png) | [WOFF2](typefaces/twice/fanfare.woff2) · [彩色](color-typefaces/twice/fanfare.woff2) |
| #TWICE3 | #TWICE3 | [看样张](specimens/twice/twice-three.png) | [WOFF2](typefaces/twice/twice-three.woff2) · [彩色](color-typefaces/twice/twice-three.woff2) |
| Eyes wide open | Eyes wide open | [看样张](specimens/twice/eyes-wide-open.png) | [WOFF2](typefaces/twice/eyes-wide-open.woff2) · [彩色](color-typefaces/twice/eyes-wide-open.woff2) |
| BETTER | BETTER | [看样张](specimens/twice/better.png) | [WOFF2](typefaces/twice/better.woff2) · [彩色](color-typefaces/twice/better.woff2) |
| CRY FOR ME | CRY FOR ME | [看样张](specimens/twice/cry-for-me.png) | [WOFF2](typefaces/twice/cry-for-me.woff2) · [彩色](color-typefaces/twice/cry-for-me.woff2) |
| Kura Kura | Kura Kura | [看样张](specimens/twice/kura-kura.png) | [WOFF2](typefaces/twice/kura-kura.woff2) · [彩色](color-typefaces/twice/kura-kura.woff2) |
| Taste of Love | Taste of Love | [看样张](specimens/twice/taste-of-love.png) | [WOFF2](typefaces/twice/taste-of-love.woff2) · [彩色](color-typefaces/twice/taste-of-love.woff2) |
| Perfect World | Perfect World | [看样张](specimens/twice/perfect-world.png) | [WOFF2](typefaces/twice/perfect-world.woff2) · [彩色](color-typefaces/twice/perfect-world.woff2) |
| The Feels | The Feels | [看样张](specimens/twice/the-feels.png) | [WOFF2](typefaces/twice/the-feels.woff2) · [彩色](color-typefaces/twice/the-feels.woff2) |
| Formula of Love: O+T=<3 | Formula of Love: O+T=<3 | [看样张](specimens/twice/formula.png) | [WOFF2](typefaces/twice/formula.woff2) · [彩色](color-typefaces/twice/formula.woff2) |
| Doughnut | Doughnut | [看样张](specimens/twice/doughnut.png) | [WOFF2](typefaces/twice/doughnut.woff2) · [彩色](color-typefaces/twice/doughnut.woff2) |
| #TWICE4 | #TWICE4 | [看样张](specimens/twice/twice-four.png) | [WOFF2](typefaces/twice/twice-four.woff2) · [彩色](color-typefaces/twice/twice-four.woff2) |
| IM NAYEON | IM NAYEON | [看样张](specimens/twice/im-nayeon.png) | [WOFF2](typefaces/twice/im-nayeon.woff2) · [彩色](color-typefaces/twice/im-nayeon.woff2) |
| Celebrate | Celebrate | [看样张](specimens/twice/celebrate.png) | [WOFF2](typefaces/twice/celebrate.woff2) · [彩色](color-typefaces/twice/celebrate.woff2) |
| BETWEEN 1&2 | BETWEEN 1&2 | [看样张](specimens/twice/between.png) | [WOFF2](typefaces/twice/between.woff2) · [彩色](color-typefaces/twice/between.woff2) · [第二套字形与配色](color-typefaces/twice/between-alternate.woff2) |
| MOONLIGHT SUNRISE | Moonlight Sunrise | [看样张](specimens/twice/moonlight.png) | [WOFF2](typefaces/twice/moonlight.woff2) · [彩色](color-typefaces/twice/moonlight.woff2) |
| READY TO BE | READY TO BE | [看样张](specimens/twice/ready-to-be.png) | [WOFF2](typefaces/twice/ready-to-be.woff2) · [彩色](color-typefaces/twice/ready-to-be.woff2) |
| Hare Hare | Hare Hare | [看样张](specimens/twice/hare-hare.png) | [WOFF2](typefaces/twice/hare-hare.woff2) · [彩色](color-typefaces/twice/hare-hare.woff2) |
| ZONE | ZYO'S ZONE | [看样张](specimens/twice/zone.png) | [WOFF2](typefaces/twice/zone.woff2) · [彩色](color-typefaces/twice/zone.woff2) |
| I GOT YOU | I GOT YOU | [看样张](specimens/twice/i-got-you.png) | [WOFF2](typefaces/twice/i-got-you.woff2) · [彩色](color-typefaces/twice/i-got-you.woff2) |
| With YOU-th | With YOU-th | [看样张](specimens/twice/with-you-th.png) | [WOFF2](typefaces/twice/with-you-th.woff2) · [彩色](color-typefaces/twice/with-you-th.woff2) |
| NA | NAYEON / Na | [看样张](specimens/twice/na.png) | [WOFF2](typefaces/twice/na.woff2) · [彩色](color-typefaces/twice/na.woff2) |
| DIVE | DIVE | [看样张](specimens/twice/dive.png) | [WOFF2](typefaces/twice/dive.woff2) · [彩色](color-typefaces/twice/dive.woff2) |
| abouTZU | abouTZU | [看样张](specimens/twice/aboutzu.png) | [WOFF2](typefaces/twice/aboutzu.woff2) · [彩色](color-typefaces/twice/aboutzu.woff2) |
| STRATEGY | Strategy | [看样张](specimens/twice/strategy.png) | [WOFF2](typefaces/twice/strategy.woff2) · [彩色](color-typefaces/twice/strategy.woff2) |
| READY TO BE in JAPAN SPECIAL | READY TO BE / SPECIAL | [看样张](specimens/twice/ready-to-be-live.png) | [WOFF2](typefaces/twice/ready-to-be-live.woff2) · [彩色](color-typefaces/twice/ready-to-be-live.woff2) |
| #TWICE5 | #TWICE5 | [看样张](specimens/twice/twice-five.png) | [WOFF2](typefaces/twice/twice-five.woff2) · [彩色](color-typefaces/twice/twice-five.woff2) |
| THIS IS FOR | THIS IS FOR | [看样张](specimens/twice/this-is-for.png) | [WOFF2](typefaces/twice/this-is-for.woff2) · [彩色](color-typefaces/twice/this-is-for.woff2) |
| ENEMY | ENEMY | [看样张](specimens/twice/enemy.png) | [WOFF2](typefaces/twice/enemy.woff2) · [彩色](color-typefaces/twice/enemy.woff2) |
| LIL FANTASY vol.1 | Lil Fantasy | [看样张](specimens/twice/lil-fantasy.png) | [WOFF2](typefaces/twice/lil-fantasy.woff2) · [彩色](color-typefaces/twice/lil-fantasy.woff2) |
| TEN: The Story Goes On | THE STORY GOES ON | [看样张](specimens/twice/ten.png) | [WOFF2](typefaces/twice/ten.woff2) · [彩色](color-typefaces/twice/ten.woff2) |

## SEVENTEEN

| 档案 | 封面主体文字或图案 | 1–10 | 字体 |
| --- | --- | --- | --- |
| SEVENTEEN 正式出道 | 17 CARAT | [看样张](specimens/seventeen/seventeen-debut.png) | [WOFF2](typefaces/seventeen/seventeen-debut.woff2) · [彩色](color-typefaces/seventeen/seventeen-debut.woff2) |
| 17 CARAT | 17 CARAT | [看样张](specimens/seventeen/seventeen-17-carat.png) | [WOFF2](typefaces/seventeen/seventeen-17-carat.woff2) · [彩色](color-typefaces/seventeen/seventeen-17-carat.woff2) |
| BOYS BE | BOYS BE | [看样张](specimens/seventeen/seventeen-boys-be.png) | [WOFF2](typefaces/seventeen/seventeen-boys-be.woff2) · [彩色](color-typefaces/seventeen/seventeen-boys-be.woff2) |
| LOVE&LETTER | Seventeen / LOVE | [看样张](specimens/seventeen/seventeen-love-letter.png) | [WOFF2](typefaces/seventeen/seventeen-love-letter.woff2) · [彩色](color-typefaces/seventeen/seventeen-love-letter.woff2) |
| Love & Letter (Repackage) | Seventeen | [看样张](specimens/seventeen/seventeen-love-letter-repackage.png) | [WOFF2](typefaces/seventeen/seventeen-love-letter-repackage.woff2) · [彩色](color-typefaces/seventeen/seventeen-love-letter-repackage.woff2) |
| Going Seventeen | Going Seventeen | [看样张](specimens/seventeen/seventeen-going-seventeen.png) | [WOFF2](typefaces/seventeen/seventeen-going-seventeen.woff2) · [彩色](color-typefaces/seventeen/seventeen-going-seventeen.woff2) |
| Al1 | Alone / 01 | [看样张](specimens/seventeen/seventeen-al1.png) | [WOFF2](typefaces/seventeen/seventeen-al1.woff2) · [彩色](color-typefaces/seventeen/seventeen-al1.woff2) |
| TEEN, AGE | TEEN, AGE | [看样张](specimens/seventeen/seventeen-teen-age.png) | [WOFF2](typefaces/seventeen/seventeen-teen-age.woff2) · [彩色](color-typefaces/seventeen/seventeen-teen-age.woff2) · [第二套字形与配色](color-typefaces/seventeen/seventeen-teen-age-alternate.woff2) |
| DIRECTOR'S CUT | Sunset | [看样张](specimens/seventeen/seventeen-directors-cut.png) | [WOFF2](typefaces/seventeen/seventeen-directors-cut.woff2) · [彩色](color-typefaces/seventeen/seventeen-directors-cut.woff2) |
| YOU MAKE MY DAY | 图案 · 缎带几何与钻石折线 | [看样张](specimens/seventeen/seventeen-you-make-my-day.png) | [WOFF2](typefaces/seventeen/seventeen-you-make-my-day.woff2) · [彩色](color-typefaces/seventeen/seventeen-you-make-my-day.woff2) |
| YOU MADE MY DAWN | 图案 · 立体盒面上的三角形与折线 | [看样张](specimens/seventeen/seventeen-you-made-my-dawn.png) | [WOFF2](typefaces/seventeen/seventeen-you-made-my-dawn.woff2) · [彩色](color-typefaces/seventeen/seventeen-you-made-my-dawn.woff2) |
| An Ode | An Ode | [看样张](specimens/seventeen/seventeen-an-ode.png) | [WOFF2](typefaces/seventeen/seventeen-an-ode.woff2) · [彩色](color-typefaces/seventeen/seventeen-an-ode.woff2) |
| Heng:garae | 헹가래 | [看样张](specimens/seventeen/seventeen-heng-garae.png) | [WOFF2](typefaces/seventeen/seventeen-heng-garae.woff2) · [彩色](color-typefaces/seventeen/seventeen-heng-garae.woff2) |
| ; [Semicolon] | Semicolon | [看样张](specimens/seventeen/seventeen-semicolon.png) | [WOFF2](typefaces/seventeen/seventeen-semicolon.woff2) · [彩色](color-typefaces/seventeen/seventeen-semicolon.woff2) |
| Your Choice | Your Choice | [看样张](specimens/seventeen/seventeen-your-choice.png) | [WOFF2](typefaces/seventeen/seventeen-your-choice.woff2) · [彩色](color-typefaces/seventeen/seventeen-your-choice.woff2) |
| Attacca | Attacca | [看样张](specimens/seventeen/seventeen-attacca.png) | [WOFF2](typefaces/seventeen/seventeen-attacca.woff2) · [彩色](color-typefaces/seventeen/seventeen-attacca.woff2) |
| Face the Sun | Face the Sun | [看样张](specimens/seventeen/seventeen-face-the-sun.png) | [WOFF2](typefaces/seventeen/seventeen-face-the-sun.woff2) · [彩色](color-typefaces/seventeen/seventeen-face-the-sun.woff2) |
| SECTOR 17 | Sector 17 | [看样张](specimens/seventeen/seventeen-sector-17.png) | [WOFF2](typefaces/seventeen/seventeen-sector-17.woff2) · [彩色](color-typefaces/seventeen/seventeen-sector-17.woff2) |
| SEVENTEENTH HEAVEN | SEVENTEENTH HEAVEN | [看样张](specimens/seventeen/seventeen-seventeenth-heaven.png) | [WOFF2](typefaces/seventeen/seventeen-seventeenth-heaven.woff2) · [彩色](color-typefaces/seventeen/seventeen-seventeenth-heaven.woff2) |
| FML | F M L | [看样张](specimens/seventeen/seventeen-fml.png) | [WOFF2](typefaces/seventeen/seventeen-fml.woff2) · [彩色](color-typefaces/seventeen/seventeen-fml.woff2) |
| 17 IS RIGHT HERE | 17 IS RIGHT HERE | [看样张](specimens/seventeen/seventeen-17-is-right-here.png) | [WOFF2](typefaces/seventeen/seventeen-17-is-right-here.woff2) · [彩色](color-typefaces/seventeen/seventeen-17-is-right-here.woff2) |
| SPILL THE FEELS | SPILL THE FEELS / SEVENTEEN | [看样张](specimens/seventeen/seventeen-spill-the-feels.png) | [WOFF2](typefaces/seventeen/seventeen-spill-the-feels.woff2) · [彩色](color-typefaces/seventeen/seventeen-spill-the-feels.woff2) |
| HAPPY BURSTDAY | HAPPY BURSTDAY | [看样张](specimens/seventeen/seventeen-happy-burstday.png) | [WOFF2](typefaces/seventeen/seventeen-happy-burstday.woff2) · [彩色](color-typefaces/seventeen/seventeen-happy-burstday.woff2) |

## BLACKPINK

| 档案 | 封面主体文字或图案 | 1–10 | 字体 |
| --- | --- | --- | --- |
| SQUARE ONE | SQUARE ONE / BLACKPINK | [看样张](specimens/blackpink/blackpink-square-one.png) | [WOFF2](typefaces/blackpink/blackpink-square-one.woff2) · [彩色](color-typefaces/blackpink/blackpink-square-one.woff2) |
| SQUARE TWO | SQUARE TWO / BLACKPINK | [看样张](specimens/blackpink/blackpink-square-two.png) | [WOFF2](typefaces/blackpink/blackpink-square-two.woff2) · [彩色](color-typefaces/blackpink/blackpink-square-two.woff2) |
| AS IF IT’S YOUR LAST | BLACKPINK | [看样张](specimens/blackpink/blackpink-as-if-its-your-last.png) | [WOFF2](typefaces/blackpink/blackpink-as-if-its-your-last.woff2) · [彩色](color-typefaces/blackpink/blackpink-as-if-its-your-last.woff2) |
| SQUARE UP | BLACKPINK | [看样张](specimens/blackpink/blackpink-square-up.png) | [WOFF2](typefaces/blackpink/blackpink-square-up.woff2) · [彩色](color-typefaces/blackpink/blackpink-square-up.woff2) |
| KILL THIS LOVE | BLACKPINK | [看样张](specimens/blackpink/blackpink-kill-this-love.png) | [WOFF2](typefaces/blackpink/blackpink-kill-this-love.woff2) · [彩色](color-typefaces/blackpink/blackpink-kill-this-love.woff2) |
| How You Like That | How you like that | [看样张](specimens/blackpink/blackpink-how-you-like-that.png) | [WOFF2](typefaces/blackpink/blackpink-how-you-like-that.woff2) · [彩色](color-typefaces/blackpink/blackpink-how-you-like-that.woff2) |
| Ice Cream (with Selena Gomez) | ICE Cream | [看样张](specimens/blackpink/blackpink-ice-cream.png) | [WOFF2](typefaces/blackpink/blackpink-ice-cream.woff2) · [彩色](color-typefaces/blackpink/blackpink-ice-cream.woff2) · [第二套字形与配色](color-typefaces/blackpink/blackpink-ice-cream-alternate.woff2) |
| THE ALBUM | BLACKPINK | [看样张](specimens/blackpink/blackpink-the-album.png) | [WOFF2](typefaces/blackpink/blackpink-the-album.woff2) · [彩色](color-typefaces/blackpink/blackpink-the-album.woff2) |
| Pink Venom | PINK VENOM | [看样张](specimens/blackpink/blackpink-pink-venom.png) | [WOFF2](typefaces/blackpink/blackpink-pink-venom.woff2) · [彩色](color-typefaces/blackpink/blackpink-pink-venom.woff2) |
| BORN PINK | BORN PINK | [看样张](specimens/blackpink/blackpink-born-pink.png) | [WOFF2](typefaces/blackpink/blackpink-born-pink.woff2) · [彩色](color-typefaces/blackpink/blackpink-born-pink.woff2) |
| JUMP | JUMP | [看样张](specimens/blackpink/blackpink-jump.png) | [WOFF2](typefaces/blackpink/blackpink-jump.woff2) · [彩色](color-typefaces/blackpink/blackpink-jump.woff2) |
| DEADLINE | DEADLINE | [看样张](specimens/blackpink/blackpink-deadline.png) | [WOFF2](typefaces/blackpink/blackpink-deadline.woff2) · [彩色](color-typefaces/blackpink/blackpink-deadline.woff2) |

## ITZY

| 档案 | 封面主体文字或图案 | 1–10 | 字体 |
| --- | --- | --- | --- |
| IT’z Different | IT'Z DIFFERENT / itzy | [看样张](specimens/itzy/itzy-different.png) | [WOFF2](typefaces/itzy/itzy-different.woff2) · [彩色](color-typefaces/itzy/itzy-different.woff2) |
| IT'z ICY | IT'Z ICY | [看样张](specimens/itzy/itzy-icy.png) | [WOFF2](typefaces/itzy/itzy-icy.woff2) · [彩色](color-typefaces/itzy/itzy-icy.woff2) |
| IT'z ME | IT'Z ME | [看样张](specimens/itzy/itzy-me.png) | [WOFF2](typefaces/itzy/itzy-me.woff2) · [彩色](color-typefaces/itzy/itzy-me.woff2) |
| Not Shy | NOT SHY | [看样张](specimens/itzy/itzy-not-shy.png) | [WOFF2](typefaces/itzy/itzy-not-shy.woff2) · [彩色](color-typefaces/itzy/itzy-not-shy.woff2) |
| GUESS WHO | GUE?? WHO | [看样张](specimens/itzy/itzy-guess-who.png) | [WOFF2](typefaces/itzy/itzy-guess-who.woff2) · [彩色](color-typefaces/itzy/itzy-guess-who.woff2) |
| CRAZY IN LOVE | CRAZY IN LOVE / LOCO | [看样张](specimens/itzy/itzy-crazy-in-love.png) | [WOFF2](typefaces/itzy/itzy-crazy-in-love.woff2) · [彩色](color-typefaces/itzy/itzy-crazy-in-love.woff2) · [第二套字形与配色](color-typefaces/itzy/itzy-crazy-in-love-alternate.woff2) |
| CHECKMATE | CHECKMATE / SNEAKERS | [看样张](specimens/itzy/itzy-checkmate.png) | [WOFF2](typefaces/itzy/itzy-checkmate.woff2) · [彩色](color-typefaces/itzy/itzy-checkmate.woff2) · [第二套字形与配色](color-typefaces/itzy/itzy-checkmate-alternate.woff2) |
| Boys Like You | Boys Like You | [看样张](specimens/itzy/itzy-boys-like-you.png) | [WOFF2](typefaces/itzy/itzy-boys-like-you.woff2) · [彩色](color-typefaces/itzy/itzy-boys-like-you.woff2) |
| CHESHIRE | CHESHIRE | [看样张](specimens/itzy/itzy-cheshire.png) | [WOFF2](typefaces/itzy/itzy-cheshire.woff2) · [彩色](color-typefaces/itzy/itzy-cheshire.woff2) |
| KILL MY DOUBT | KILL MY DOUBT | [看样张](specimens/itzy/itzy-kill-my-doubt.png) | [WOFF2](typefaces/itzy/itzy-kill-my-doubt.woff2) · [彩色](color-typefaces/itzy/itzy-kill-my-doubt.woff2) |
| BORN TO BE | BORN TO BE | [看样张](specimens/itzy/itzy-born-to-be.png) | [WOFF2](typefaces/itzy/itzy-born-to-be.woff2) · [彩色](color-typefaces/itzy/itzy-born-to-be.woff2) |
| GOLD | GOLD | [看样张](specimens/itzy/itzy-gold.png) | [WOFF2](typefaces/itzy/itzy-gold.woff2) · [彩色](color-typefaces/itzy/itzy-gold.woff2) |
| Girls Will Be Girls | Girls Will Be Girls | [看样张](specimens/itzy/itzy-girls-will-be-girls.png) | [WOFF2](typefaces/itzy/itzy-girls-will-be-girls.woff2) · [彩色](color-typefaces/itzy/itzy-girls-will-be-girls.woff2) |
| TUNNEL VISION | TUNNELVISION | [看样张](specimens/itzy/itzy-tunnel-vision.png) | [WOFF2](typefaces/itzy/itzy-tunnel-vision.woff2) · [彩色](color-typefaces/itzy/itzy-tunnel-vision.woff2) |
| Motto | MOTTO | [看样张](specimens/itzy/itzy-motto.png) | [WOFF2](typefaces/itzy/itzy-motto.woff2) · [彩色](color-typefaces/itzy/itzy-motto.woff2) |

## iLiFE!

| 档案 | 封面主体文字或图案 | 1–10 | 字体 |
| --- | --- | --- | --- |
| 星色トラベラー | 星色トラベラー | [看样张](specimens/ilife/ilife-hoshiiro-traveler-video.png) | [WOFF2](typefaces/ilife/ilife-hoshiiro-traveler-video.woff2) · [彩色](color-typefaces/ilife/ilife-hoshiiro-traveler-video.woff2) |
| iLiFE! 首场无观众公演 | プレデビューLIVE / 19:30start | [看样张](specimens/ilife/ilife-first-live.png) | [WOFF2](typefaces/ilife/ilife-first-live.woff2) · [彩色](color-typefaces/ilife/ilife-first-live.woff2) |
| iLiFE! 舞台出道 | プレデビューLIVE / 19:30start | [看样张](specimens/ilife/ilife-debut.png) | [WOFF2](typefaces/ilife/ilife-debut.woff2) · [彩色](color-typefaces/ilife/ilife-debut.woff2) |
| むげんだいすき | むげんだいすき | [看样张](specimens/ilife/ilife-mugen-daisuki.png) | [WOFF2](typefaces/ilife/ilife-mugen-daisuki.woff2) · [彩色](color-typefaces/ilife/ilife-mugen-daisuki.woff2) |
| 君セン! | キミセン | [看样张](specimens/ilife/ilife-kimi-sen.png) | [WOFF2](typefaces/ilife/ilife-kimi-sen.woff2) · [彩色](color-typefaces/ilife/ilife-kimi-sen.woff2) |
| アイドルライフスターターパック | アイドルライフスターターパック | [看样张](specimens/ilife/ilife-idol-life-starter-pack.png) | [WOFF2](typefaces/ilife/ilife-idol-life-starter-pack.woff2) · [彩色](color-typefaces/ilife/ilife-idol-life-starter-pack.woff2) |
| アイライフスターターパック! | アイライフスターターパック | [看样张](specimens/ilife/ilife-ilife-starter-pack.png) | [WOFF2](typefaces/ilife/ilife-ilife-starter-pack.woff2) · [彩色](color-typefaces/ilife/ilife-ilife-starter-pack.woff2) |
| アイドルライフブースターパック | アイドルライフブースターパック | [看样张](specimens/ilife/ilife-booster-pack.png) | [WOFF2](typefaces/ilife/ilife-booster-pack.woff2) · [彩色](color-typefaces/ilife/ilife-booster-pack.woff2) · [第二套字形与配色](color-typefaces/ilife/ilife-booster-pack-alternate.woff2) |
| サイクロンライフ | サイクロンライフ | [看样张](specimens/ilife/ilife-cyclone-life.png) | [WOFF2](typefaces/ilife/ilife-cyclone-life.woff2) · [彩色](color-typefaces/ilife/ilife-cyclone-life.woff2) · [第二套字形与配色](color-typefaces/ilife/ilife-cyclone-life-alternate.woff2) |
| #ラブコード | #ラブコード | [看样张](specimens/ilife/ilife-love-code.png) | [WOFF2](typefaces/ilife/ilife-love-code.woff2) · [彩色](color-typefaces/ilife/ilife-love-code.woff2) |
| のびしろグリッター | のびしろグリッター | [看样张](specimens/ilife/ilife-nobishiro-glitter.png) | [WOFF2](typefaces/ilife/ilife-nobishiro-glitter.woff2) · [彩色](color-typefaces/ilife/ilife-nobishiro-glitter.woff2) |
| キスハグ侵略者! | キスハグ侵略者！ | [看样张](specimens/ilife/ilife-kiss-hug.png) | [WOFF2](typefaces/ilife/ilife-kiss-hug.woff2) · [彩色](color-typefaces/ilife/ilife-kiss-hug.woff2) |
| LOML | LOML | [看样张](specimens/ilife/ilife-loml.png) | [WOFF2](typefaces/ilife/ilife-loml.woff2) · [彩色](color-typefaces/ilife/ilife-loml.woff2) |
| アイドルライフエクストラパック | アイドルライフエクストラパック | [看样张](specimens/ilife/ilife-extra-pack.png) | [WOFF2](typefaces/ilife/ilife-extra-pack.woff2) · [彩色](color-typefaces/ilife/ilife-extra-pack.woff2) · [第二套字形与配色](color-typefaces/ilife/ilife-extra-pack-alternate.woff2) |
| くりてぃかる♡ぷりちー | くりてぃかる♡ぷりちー | [看样张](specimens/ilife/ilife-critical-pretty.png) | [WOFF2](typefaces/ilife/ilife-critical-pretty.woff2) · [彩色](color-typefaces/ilife/ilife-critical-pretty.woff2) |
| ONE LiFE! 日本武道馆公演 | ONE LiFE! | [看样张](specimens/ilife/ilife-one-life.png) | [WOFF2](typefaces/ilife/ilife-one-life.woff2) · [彩色](color-typefaces/ilife/ilife-one-life.woff2) |
| To be alive | To be alive | [看样张](specimens/ilife/ilife-to-be-alive.png) | [WOFF2](typefaces/ilife/ilife-to-be-alive.woff2) · [彩色](color-typefaces/ilife/ilife-to-be-alive.woff2) |
| メロメラ | メロメラ | [看样张](specimens/ilife/ilife-meromera.png) | [WOFF2](typefaces/ilife/ilife-meromera.woff2) · [彩色](color-typefaces/ilife/ilife-meromera.woff2) |
| BRAVE GROOVE | 图案 · 青い星形とイラストの角型アクセント | [看样张](specimens/ilife/ilife-brave-groove.png) | [WOFF2](typefaces/ilife/ilife-brave-groove.woff2) · [彩色](color-typefaces/ilife/ilife-brave-groove.woff2) |
| MY HERO | My Hero | [看样张](specimens/ilife/ilife-my-hero.png) | [WOFF2](typefaces/ilife/ilife-my-hero.woff2) · [彩色](color-typefaces/ilife/ilife-my-hero.woff2) |
| きゃわぽっぴんどぅー | Kyawa☆Poppin'Doo! | [看样张](specimens/ilife/ilife-kyawapoppindoo.png) | [WOFF2](typefaces/ilife/ilife-kyawapoppindoo.woff2) · [彩色](color-typefaces/ilife/ilife-kyawapoppindoo.woff2) |
| MEGALiFE! 横滨公演 | アイドルライフメガパック | [看样张](specimens/ilife/ilife-megalife-live.png) | [WOFF2](typefaces/ilife/ilife-megalife-live.woff2) · [彩色](color-typefaces/ilife/ilife-megalife-live.woff2) · [第二套字形与配色](color-typefaces/ilife/ilife-megalife-live-alternate.woff2) |
| アイドルライフメガパック | アイドルライフメガパック | [看样张](specimens/ilife/ilife-mega-pack.png) | [WOFF2](typefaces/ilife/ilife-mega-pack.woff2) · [彩色](color-typefaces/ilife/ilife-mega-pack.woff2) · [第二套字形与配色](color-typefaces/ilife/ilife-mega-pack-alternate.woff2) |
| 愛情 Get more ディソナンス | 愛情Get moreディソナンス | [看样张](specimens/ilife/ilife-aijo-get-more-dissonance.png) | [WOFF2](typefaces/ilife/ilife-aijo-get-more-dissonance.woff2) · [彩色](color-typefaces/ilife/ilife-aijo-get-more-dissonance.woff2) |

## izna

| 档案 | 封面主体文字或图案 | 1–10 | 字体 |
| --- | --- | --- | --- |
| N/a | N/a | [看样张](specimens/izna/izna-n-a.png) | [WOFF2](typefaces/izna/izna-n-a.woff2) · [彩色](color-typefaces/izna/izna-n-a.woff2) |
| SIGN | SIGN | [看样张](specimens/izna/izna-sign.png) | [WOFF2](typefaces/izna/izna-sign.woff2) · [彩色](color-typefaces/izna/izna-sign.woff2) |
| SASS (Prod. THE HUB) | WORLD OF STREET WOMAN FIGHTER / OST | [看样张](specimens/izna/izna-sass.png) | [WOFF2](typefaces/izna/izna-sass.woff2) · [彩色](color-typefaces/izna/izna-sass.woff2) |
| BEEP | 图案 · 圆边心形糖果吊坠 | [看样张](specimens/izna/izna-beep.png) | [WOFF2](typefaces/izna/izna-beep.woff2) · [彩色](color-typefaces/izna/izna-beep.woff2) |
| Not Just Pretty | NOT JUST Pretty / Mamma Mia! | [看样张](specimens/izna/izna-not-just-pretty.png) | [WOFF2](typefaces/izna/izna-not-just-pretty.woff2) · [彩色](color-typefaces/izna/izna-not-just-pretty.woff2) · [第二套字形与配色](color-typefaces/izna/izna-not-just-pretty-alternate.woff2) |
| izna 首场 FAN-CON《Not Just Pretty》 | Not Just Pretty | [看样张](specimens/izna/izna-fancon.png) | [WOFF2](typefaces/izna/izna-fancon.woff2) · [彩色](color-typefaces/izna/izna-fancon.woff2) |
| Psycho (From “Operation: True Love”) | Psycho | [看样张](specimens/izna/izna-psycho.png) | [WOFF2](typefaces/izna/izna-psycho.woff2) · [彩色](color-typefaces/izna/izna-psycho.woff2) |
| Love All | Love All | [看样张](specimens/izna/izna-love-all.png) | [WOFF2](typefaces/izna/izna-love-all.woff2) · [彩色](color-typefaces/izna/izna-love-all.woff2) |
| SET THE TEMPO | Set The Tempo | [看样张](specimens/izna/izna-set-the-tempo.png) | [WOFF2](typefaces/izna/izna-set-the-tempo.woff2) · [彩色](color-typefaces/izna/izna-set-the-tempo.woff2) |
| HANDLE WITH CARE | HANDLE WITH CARE | [看样张](specimens/izna/izna-handle-with-care.png) | [WOFF2](typefaces/izna/izna-handle-with-care.woff2) · [彩色](color-typefaces/izna/izna-handle-with-care.woff2) |
| izna《WHO DAT GIRL?》首尔站 | WHO DAT? | [看样张](specimens/izna/izna-tour.png) | [WOFF2](typefaces/izna/izna-tour.woff2) · [彩色](color-typefaces/izna/izna-tour.woff2) |

## IVE

| 档案 | 封面主体文字或图案 | 1–10 | 字体 |
| --- | --- | --- | --- |
| ELEVEN | ELEVEN / IVE | [看样张](specimens/ive/ive-eleven.png) | [WOFF2](typefaces/ive/ive-eleven.woff2) · [彩色](color-typefaces/ive/ive-eleven.woff2) |
| LOVE DIVE | LOVE / DIVE | [看样张](specimens/ive/ive-love-dive.png) | [WOFF2](typefaces/ive/ive-love-dive.woff2) · [彩色](color-typefaces/ive/ive-love-dive.woff2) |
| After LIKE | After LIKE | [看样张](specimens/ive/ive-after-like.png) | [WOFF2](typefaces/ive/ive-after-like.woff2) · [彩色](color-typefaces/ive/ive-after-like.woff2) |
| ELEVEN -Japanese ver.- | IVE / ELEVEN | [看样张](specimens/ive/ive-eleven-jp.png) | [WOFF2](typefaces/ive/ive-eleven-jp.woff2) · [彩色](color-typefaces/ive/ive-eleven-jp.woff2) |
| LOVE DIVE -Japanese ver.- | LOVE DIVE | [看样张](specimens/ive/ive-love-dive-jp.png) | [WOFF2](typefaces/ive/ive-love-dive-jp.woff2) · [彩色](color-typefaces/ive/ive-love-dive-jp.woff2) |
| I've IVE | IVE / I’VE / I HAVE | [看样张](specimens/ive/ive-ive-ive.png) | [WOFF2](typefaces/ive/ive-ive-ive.woff2) · [彩色](color-typefaces/ive/ive-ive-ive.woff2) |
| WAVE | WAVE | [看样张](specimens/ive/ive-wave.png) | [WOFF2](typefaces/ive/ive-wave.woff2) · [彩色](color-typefaces/ive/ive-wave.woff2) |
| I WANT | IVE I WANT | [看样张](specimens/ive/ive-i-want.png) | [WOFF2](typefaces/ive/ive-i-want.woff2) · [彩色](color-typefaces/ive/ive-i-want.woff2) |
| I’VE MINE | I’VE MINE | [看样张](specimens/ive/ive-ive-mine.png) | [WOFF2](typefaces/ive/ive-ive-mine.woff2) · [彩色](color-typefaces/ive/ive-ive-mine.woff2) |
| IVE《SHOW WHAT I HAVE》横滨站 | SHOW WHAT I HAVE | [看样张](specimens/ive/ive-show-what-i-have.png) | [WOFF2](typefaces/ive/ive-show-what-i-have.woff2) · [彩色](color-typefaces/ive/ive-show-what-i-have.woff2) |
| All Night (feat. Saweetie) | ALL Night | [看样张](specimens/ive/ive-all-night.png) | [WOFF2](typefaces/ive/ive-all-night.woff2) · [彩色](color-typefaces/ive/ive-all-night.woff2) |
| Will | Will | [看样张](specimens/ive/ive-will.png) | [WOFF2](typefaces/ive/ive-will.woff2) · [彩色](color-typefaces/ive/ive-will.woff2) |
| IVE SWITCH | IVE / SWITCH | [看样张](specimens/ive/ive-ive-switch.png) | [WOFF2](typefaces/ive/ive-ive-switch.woff2) · [彩色](color-typefaces/ive/ive-ive-switch.woff2) |
| ALIVE | ALIVE | [看样张](specimens/ive/ive-alive.png) | [WOFF2](typefaces/ive/ive-alive.woff2) · [彩色](color-typefaces/ive/ive-alive.woff2) |
| IVE EMPATHY | IVE Empathy | [看样张](specimens/ive/ive-ive-empathy.png) | [WOFF2](typefaces/ive/ive-ive-empathy.woff2) · [彩色](color-typefaces/ive/ive-ive-empathy.woff2) |
| DARE ME | DARE ME | [看样张](specimens/ive/ive-dare-me.png) | [WOFF2](typefaces/ive/ive-dare-me.woff2) · [彩色](color-typefaces/ive/ive-dare-me.woff2) |
| Be Alright | Be Alright | [看样张](specimens/ive/ive-be-alright.png) | [WOFF2](typefaces/ive/ive-be-alright.woff2) · [彩色](color-typefaces/ive/ive-be-alright.woff2) |
| IVE SECRET | IVE / SECRET | [看样张](specimens/ive/ive-ive-secret.png) | [WOFF2](typefaces/ive/ive-ive-secret.woff2) · [彩色](color-typefaces/ive/ive-ive-secret.woff2) |
| REVIVE+ | REVIVE+ | [看样张](specimens/ive/ive-revive.png) | [WOFF2](typefaces/ive/ive-revive.woff2) · [彩色](color-typefaces/ive/ive-revive.woff2) |
| Fashion | Fashion | [看样张](specimens/ive/ive-fashion.png) | [WOFF2](typefaces/ive/ive-fashion.woff2) · [彩色](color-typefaces/ive/ive-fashion.woff2) |
| LUCID DREAM | LUCID / DREAM | [看样张](specimens/ive/ive-lucid-dream.png) | [WOFF2](typefaces/ive/ive-lucid-dream.woff2) · [彩色](color-typefaces/ive/ive-lucid-dream.woff2) |
| Looks Can Kill | LOOKS CAN KILL | [看样张](specimens/ive/ive-looks-can-kill.png) | [WOFF2](typefaces/ive/ive-looks-can-kill.woff2) · [彩色](color-typefaces/ive/ive-looks-can-kill.woff2) |

## aespa

| 档案 | 封面主体文字或图案 | 1–10 | 字体 |
| --- | --- | --- | --- |
| Black Mamba | BLACK MAMBA / aespa | [看样张](specimens/aespa/aespa-black-mamba.png) | [单色轮廓](typefaces/aespa/aespa-black-mamba.woff2) · [Mamba Arc Chrome 银铬彩色字体](color-typefaces/aespa/aespa-black-mamba.woff2) |
| Forever | aespa | [看样张](specimens/aespa/aespa-forever.png) | [WOFF2](typefaces/aespa/aespa-forever.woff2) · [彩色](color-typefaces/aespa/aespa-forever.woff2) |
| Next Level | NEXT LEVEL | [看样张](specimens/aespa/aespa-next-level.png) | [WOFF2](typefaces/aespa/aespa-next-level.woff2) · [彩色](color-typefaces/aespa/aespa-next-level.woff2) |
| Savage | SAVAGE | [看样张](specimens/aespa/aespa-savage.png) | [WOFF2](typefaces/aespa/aespa-savage.woff2) · [彩色](color-typefaces/aespa/aespa-savage.woff2) |
| Dreams Come True | DREAMS COME TRUE / aespa | [看样张](specimens/aespa/aespa-dreams-come-true.png) | [WOFF2](typefaces/aespa/aespa-dreams-come-true.woff2) · [彩色](color-typefaces/aespa/aespa-dreams-come-true.woff2) |
| Life’s Too Short (English Ver.) | Life’s Too Short | [看样张](specimens/aespa/aespa-lifes-too-short.png) | [WOFF2](typefaces/aespa/aespa-lifes-too-short.woff2) · [彩色](color-typefaces/aespa/aespa-lifes-too-short.woff2) |
| Girls | GIRLS | [看样张](specimens/aespa/aespa-girls.png) | [WOFF2](typefaces/aespa/aespa-girls.woff2) · [彩色](color-typefaces/aespa/aespa-girls.woff2) |
| aespa《SYNK : HYPER LINE》大阪站 | aespa / SYNK : HYPER LINE | [看样张](specimens/aespa/aespa-hyper-line-osaka.png) | [WOFF2](typefaces/aespa/aespa-hyper-line-osaka.woff2) · [彩色](color-typefaces/aespa/aespa-hyper-line-osaka.woff2) |
| Welcome To MY World (feat. nævis) | WELCOME | [看样张](specimens/aespa/aespa-welcome-to-my-world.png) | [WOFF2](typefaces/aespa/aespa-welcome-to-my-world.woff2) · [彩色](color-typefaces/aespa/aespa-welcome-to-my-world.woff2) |
| MY WORLD | MY WORLD | [看样张](specimens/aespa/aespa-my-world.png) | [WOFF2](typefaces/aespa/aespa-my-world.woff2) · [彩色](color-typefaces/aespa/aespa-my-world.woff2) |
| Better Things | aespa | [看样张](specimens/aespa/aespa-better-things.png) | [WOFF2](typefaces/aespa/aespa-better-things.woff2) · [彩色](color-typefaces/aespa/aespa-better-things.woff2) |
| ZOOM ZOOM | ZOOM ZOOM | [看样张](specimens/aespa/aespa-zoom-zoom.png) | [WOFF2](typefaces/aespa/aespa-zoom-zoom.woff2) · [彩色](color-typefaces/aespa/aespa-zoom-zoom.woff2) |
| Drama | DRAMA | [看样张](specimens/aespa/aespa-drama.png) | [WOFF2](typefaces/aespa/aespa-drama.woff2) · [彩色](color-typefaces/aespa/aespa-drama.woff2) |
| SYNK : HYPER LINE in JAPAN - Special Edition | aespa / SYNK : HYPER LINE | [看样张](specimens/aespa/aespa-hyper-line-video.png) | [WOFF2](typefaces/aespa/aespa-hyper-line-video.woff2) · [彩色](color-typefaces/aespa/aespa-hyper-line-video.woff2) |
| Supernova | 荧光粉螺旋轨道 | [看样张](specimens/aespa/aespa-supernova.png) | [WOFF2](typefaces/aespa/aespa-supernova.woff2) · [彩色](color-typefaces/aespa/aespa-supernova.woff2) |
| Armageddon | 草地上反复交错的螺旋符号 | [看样张](specimens/aespa/aespa-armageddon.png) | [WOFF2](typefaces/aespa/aespa-armageddon.woff2) · [彩色](color-typefaces/aespa/aespa-armageddon.woff2) |
| Hot Mess | HOT MESS / aespa | [看样张](specimens/aespa/aespa-hot-mess.png) | [WOFF2](typefaces/aespa/aespa-hot-mess.woff2) · [彩色](color-typefaces/aespa/aespa-hot-mess.woff2) |
| Whiplash | Whiplash | [看样张](specimens/aespa/aespa-whiplash.png) | [WOFF2](typefaces/aespa/aespa-whiplash.woff2) · [彩色](color-typefaces/aespa/aespa-whiplash.woff2) |
| SYNK : PARALLEL LINE in TOKYO DOME - Special Edition | SYNK : PARALLEL LINE | [看样张](specimens/aespa/aespa-parallel-line-video.png) | [WOFF2](typefaces/aespa/aespa-parallel-line-video.woff2) · [彩色](color-typefaces/aespa/aespa-parallel-line-video.woff2) |
| Dirty Work | aespa / DIRTY WORK | [看样张](specimens/aespa/aespa-dirty-work.png) | [WOFF2](typefaces/aespa/aespa-dirty-work.woff2) · [彩色](color-typefaces/aespa/aespa-dirty-work.woff2) |
| Rich Man | aespa / THE 6TH MINI ALBUM / RICH MAN | [看样张](specimens/aespa/aespa-rich-man.png) | [WOFF2](typefaces/aespa/aespa-rich-man.woff2) · [彩色](color-typefaces/aespa/aespa-rich-man.woff2) |
| ATTITUDE | ATTITUDE / aespa | [看样张](specimens/aespa/aespa-attitude.png) | [WOFF2](typefaces/aespa/aespa-attitude.woff2) · [彩色](color-typefaces/aespa/aespa-attitude.woff2) |
| LEMONADE | 亮黄色的柠檬切片与气泡 | [看样张](specimens/aespa/aespa-lemonade.png) | [WOFF2](typefaces/aespa/aespa-lemonade.woff2) · [彩色](color-typefaces/aespa/aespa-lemonade.woff2) |
| KISS N TELL | Kiss N Tell | [看样张](specimens/aespa/aespa-kiss-n-tell.png) | [WOFF2](typefaces/aespa/aespa-kiss-n-tell.woff2) · [彩色](color-typefaces/aespa/aespa-kiss-n-tell.woff2) |
