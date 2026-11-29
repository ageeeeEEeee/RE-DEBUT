# Commons 封面增量训练

本实验向训练集加入 200 张人工视觉复核的 Wikimedia Commons 发行封面。原始训练图由 258 张增至 458 张，保留 368 张既有增强图。新增样本为 53 张纯色、5 张周期花纹、46 张不规则意象、38 张风景、58 张混合构图。逐张来源、授权与图像摘要见 [数据索引](sources.csv)。[Wikimedia Commons 专辑封面分类](https://commons.wikimedia.org/wiki/Category:Covers_of_music_albums)

整图对照和固定参数候选共用 MobileNetV3 Small 编码器和分类层设置。另一候选仅用验证集选择几何特征权重、正则化和复核阈值。Chromium 从导入页面比较两批固定封面。

| 浏览器指标 | 线上 0.28.0 | 整图对照 | 加 200 张，固定参数 | 加 200 张，验证选参 |
| --- | ---: | ---: | ---: | ---: |
| 原留出组四类判对 | 28/36 | 28/36 | 27/36 | 27/36 |
| 原留出组周期花纹 | 4/7 | 4/7 | 3/7 | 4/7 |
| 原留出组错误延展 | 0 | 0 | 0 | 2 |
| 独立复测四类判对 | 26/40 | 26/40 | 28/40 | 27/40 |
| 独立复测错误延展 | 0 | 0 | 0 | 8 |

原留出组共 44 张，其中 8 张混合构图。独立复测共 57 张，其中 17 张混合构图。错误延展表示推荐的纹理或柔和方案不适合参考构图，或取样框至少 15% 落入人工避让区。误用纯色填充另计。两个候选都保留为实验权重，浏览器继续使用 0.28.0 的权重。[原留出逐张结果](holdout-browser.json) · [独立复测逐张结果](independent-browser.json)

## 从特征复现

在本目录使用 Python 3.12 与 NumPy 运行以下命令。`features.npz` 含 927 条 MobileNetV3 特征、边缘统计与标签。固定配置的权重已与原始训练结果逐字节比较。复现分类层无需封面图片。

```powershell
$env:OPENBLAS_NUM_THREADS = '1'
python fit-transfer.py --snapshot features.npz --locked published-config.json --output rerun --trace rerun/trace.json
python fit-transfer.py --snapshot features.npz --output retuned
```

[固定参数候选](locked-model.json) · [验证选参候选](tuned-model.json) · [固定参数逐步训练记录](optimizer-trace.json)
