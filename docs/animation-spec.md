# Chillpaw 动效帧规格

**用户standing要求（12-25）：多帧合成流畅动效；输出帧数 = 常用帧数 × 1.2。**

## 基准与目标

| 动画 | 常用基准 | ×1.2 目标 | 实现 |
|---|---|---|---|
| walk 循环 | 8 帧/循环 @12fps | **10 帧/循环 @14.4fps**（GIF delay 7cs≈14.3fps） | walkA/walkB 关键帧 + minterpolate 光流补间 |
| sleep/idle 循环 | 6 帧 @8fps | **8 帧 @9.6fps** | sleep 关键帧 + 呼吸形变补间 |
| one-shot（tap/dizzy） | 12 帧 @15fps | **14 帧 @18fps** | 姿态关键帧 + 补间 |

## 帧源路线

1. **现在**：现有静帧关键帧 + ffmpeg `minterpolate`（光流 in-between）合成 → qf-gif-studio 出合规 GIF
2. **v2**：ComfyUI i2v（master 静图→每动作视频片段）抽真视频帧，吃 character-animation-skill 的 U²-Net 抠像 + 变速 easing
3. **v3 升级项**：agent-sprite-forge（脚接触注册防滑步 + 循环点测量），等 fal/xAI video key

## 已装 skill

- `character-animation`（~/.hermes/skills/character-animation）：帧→SVG/WebP/GIF 装配、抠像、插值
- `@indiv-qf/qf-gif-studio`（~/.hermes/profiles/default/skills/）：九预设+七缓动、调色板、微信/Slack 规格校验器