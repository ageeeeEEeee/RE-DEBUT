# RE:DEBUT · 清透黑体

系统黑体标题，字重鲜明，留白适中。

## 网页字体规范

| 用途 | 字体 | 字号 | 字重 | 行高 |
| --- | --- | --- | --- | --- |
| 中文主标题 | -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei UI", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif | clamp(2.1rem, 5.1vw, 3.65rem) | 700 | 1.32 |
| 中文小标题 | 同主标题 | clamp(1.2rem, 2.2vw, 1.42rem) | 700 | 1.32 |
| 中文正文 | -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei UI", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif | 1rem | 400 | 1.72 |
| 英文作品名 | Courgette | 列表 1.19–1.42rem，详情 2.2–4.15rem | 400 | 列表 1.36，详情 1.22 |

## 间距与混排

- 作品卡片上下内边距为 13px，卡片间距为 11px。章节上边距为 clamp(25px, 4vw, 32px)。
- 导航和字段标签使用系统字体。日期使用等宽数字，年份、月份和日期在同一行。
- 中文横排使用全角标点和严格的行首行尾禁则。英文作品名保留官方大小写与标点，成员姓名按整名换行。
- 圆润方案的黄油体仅收录项目中文标题用字，新增字形可由系统字体回退。宋体方案优先采用设备上的宋体。其他文字按系统字体栈回退。

## 应用

网页引用导出的 theme.css 即可使用此方案。一级和二级标题、段落、日期、.record 与 .record-title 使用相应的字体与间距。网页设计保留淡紫和薄荷底色、磨砂导航与官方专辑封面。

字体的 SIL Open Font License 1.1 授权已嵌入导出的 CSS。
