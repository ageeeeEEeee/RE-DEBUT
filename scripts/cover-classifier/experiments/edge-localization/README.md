# 封面规则花纹的接缝取样实验

给定一张封面和需要延展的一侧，程序检查图案位移、接缝颜色和取样区风险，输出候选取样框。输出 `preserve` 时保留原构图。这个命令用于离线局部试接，网页自动排版继续使用网站内置模型。

## 运行

安装依赖，下载官方 DINOv2 ViT-S/14 权重 `dinov2_vits14_pretrain.pth`。程序会核对权重的 SHA-256。使用自己能处理的封面文件。[Meta 官方权重说明](https://github.com/facebookresearch/dinov2#pretrained-models-via-pytorch-hub)

```sh
python -m pip install -r requirements.txt
python run.py cover.jpg --checkpoint dinov2_vits14_pretrain.pth --side left --preview preview.png
```

`box` 是原图中取样区的相对坐标，依次为左、上、宽、高。其他位移和尺寸以 240×240 检测图的像素为单位，统一按待延展边在左侧计算。预览只绘制候选对应的局部接缝。

在 37 张沿边缘标注的留出封面中，13 张有可取样区。原网页检测的首选合格数为 2 张，局部匹配加保护后为 6 张，仍有 1 张触及禁选区。大图案、扫描条纹和带标题的框形版式需要继续验证。

匹配思路参考 [TMR 官方实现](https://github.com/Chipmunk-g4/Template-Matching-and-Regression) 和 [Image Quilting](https://billf.mit.edu/publication/image-quilting-texture-synthesis-and-transfer/)。
