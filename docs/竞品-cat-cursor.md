# 竞品笔记：brocketdesign/cat-cursor

来源：<https://github.com/brocketdesign/cat-cursor>（2026-12-25 记录，154 stars，当天还在 push）
形态：macOS(Swift/AppKit) + Windows(C#) 原生 app，把**系统指针**换成程序化 3D 骨骼动物（猫/狐/兔/熊/狗 + 6 超级英雄）。
动画路线：3D 骨骼 + 每关节弹簧物理（Pose.swift），16 种动作；**不是精灵图**。
License：仓库**无 LICENSE 文件** = 默认全版权 → 借思路/参数，不抄代码和素材。

## 对我们有用的点（按价值排序）

### 1. 反应状态机（Follower.swift）—— 最直接可借鉴
- 空闲编排：idle → 6s 后 sit → 12–17s 随机 stretch → 40s 后 sleep；睡觉中鼠标一动先播 **wake 过渡**（loaf→bow→走），不是硬切。
  我们现状：8s 直接 loaf、醒来硬切 walk。→ M1 加 wake 过渡 + stretch 彩蛋。
- 点击 = 抬爪拍指针（左/右/双爪三变体）+ 音效 cue；拖拽 = drag 姿势；**滚动 = 蜷成球跟着滚**；音量变化 = meow。
- 摇晃检测：1.3s 内 ≥5 次快速左右反转 → 慢摇=purr、快摇=spin-fall  dizzy。→ 水豚版彩蛋候选。
- 站姿逻辑：猫站指针**后方**、 leash 拖尾决定朝向；**停手时转身面向观众**，身体不挡指针。→ 对我们朝向/翻转逻辑是直接参考。
- 手感参数：每动作弹簧速率分级（拍爪 46 快、sleep 11 慢）；**动作切换瞬间给 squash & stretch kick**（run→idle squash -2.6 等）。→ JS 里就是状态切换加一帧挤压回弹，便宜。

### 2. 步态数学（Pose.swift foot()）
 stance 55% / swing 45% 带抬腿弧的相位曲线；bob 用 2× 步频；gait 速率随速度缩放（unit/55，跑 unit/120）。
→ 调我们 2 帧循环的节奏/时长参考值；速度联动步频我们 demo 还没有。

### 3. 声音管线（promo/sound.py）
所有音效+音乐用 **Python 程序化生成 WAV**，零音频素材。
→ chillpaw 加音效走同一条路（Python 生成 → 仓库内置 wav）。

### 4. Make-your-own Studio（Style.swift / Studio.swift）
参数化角色配置：毛色/花纹/眼/耳/尾/配件/体型滑杆 + Surprise me + **emoji 或自己的照片当角色**。
→ M2 路线图同构：我们的 sprite registry 可以长成这个结构；"用户自带形象"正好接我们的 user-ref 美术管线。

### 5. 工程/市场验证
- 双平台移植 + GitHub Actions 跑 `--logictest`（不移动指针的自检）→ 我们 headless CDP 测试同思路。
- 宣传：demo.gif + square mp4 + YouTube shorts；安装摩擦（未签名 app 要手动 Open Anyway）→ 我们 web 零摩擦是优势。
- 需求验证：概念有人捧场（154★、视频、双端）。定位差异：他们=程序化 3D 多物种原生 app；我们=身份驱动精灵图（水豚+柚子）、web、小红书切口。不冲突。

## 仓库资源清单（12-25 补查，73 文件）
- **代码**：18 swift + 15 cs —— 猫的本体是程序化 3D 骨骼（Pose.swift），**没有精灵图/ pose 表/ 3D turnaround**，帧资源为零。
- **音频**：Sounds/ 11 个 wav = 5 SFX（fall/purr/roll/tap/tap2）+ 6 voice（cat/fox/bear/dog/bunny/picture）→ 我们 sounds.py 程序化合成的**时长/包络参考**，不直接抄（无 LICENSE）。
- **文档图**：characters.png = 12 只单姿势贴纸目录（角色选型页）；reactions.png = **10 个交互→姿势离散 2D 姿势**（Move/Click/Right click/Drag/Scroll/轻摇/音量/猛摇/开 app/晾着）；heroes.png、make-your-own.png = 宣传图；demo.gif = 动效计时参考。
- 结论：**能借的不是帧，是 reactions.png 的交互映射表**（我们缺 Drag/Scroll/回头瞥/开 app spinner）+ wav 听感参考 + demo.gif 计时；姿势帧仍要自己出。

## 不用的部分
3D 骨骼 rig 对 M0/M1 过重；16 动作超出当前需求； heroes/cape 系统暂缓。

## 落进 chillpaw 的候选（M1）
1. click → 抬爪拍 + squash kick 切换过渡
2. sleep↔walk 加 wake/stretch 过渡（不硬切）
3. 摇晃彩蛋（purr/dizzy 水豚版）
4. Python 生成音效（tap/sleep/purr）