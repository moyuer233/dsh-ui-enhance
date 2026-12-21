# 横幅与界面预览：离线渲染方法

本项目的顶部横幅和 README 界面示意全部由本工作区的 HTML/CSS **离线合成渲染**。它们不是实机截图，不读取真实会话、账号、用量或工作区数据；界面里的项目名、会话标题、余额数字都是虚构示例。界面结构、颜色、图标、动效参数则从当前插件源码、DSH 原生组件和主题 token 还原。

## 产物与源文件

| 产物 | 尺寸 / 格式 | 源文件 |
| --- | --- | --- |
| `docs/assets/banner.png` | 中文横幅，3200 × 1000 RGBA 透明圆角（约 1.53 MB） | `.tools/showcase/banner.html` + `banner.css` + 共享 `showcase.css` + `whale-frame52.png` |
| `docs/assets/showcase.png` | 中文界面长图，2240 × 11092 RGB（约 7.08 MB；单张长海报） | `.tools/showcase/showcase.html` + `showcase.css` + `whale-frame52.png` |
| `docs/assets/banner-en.png` | 英文横幅，3200 × 1000 RGBA 透明圆角（约 1.54 MB） | `.tools/showcase/banner-en.html` + `banner-en.css` + 共享 `showcase.css` + `whale-frame52.png` |
| `docs/assets/showcase-en.png` | 英文界面长图，2240 × 11610 RGB（约 7.56 MB；单张长海报） | `.tools/showcase/showcase-en.html` + `showcase-en.css` + `whale-frame52.png` |
| `.tools/showcase/whale-frame52.png` | 2304 × 1296，RGBA（约 313 KB） | 由 `lib/assets/breach-atlas-43c5305a3d4d.webp` 第 52 帧用 Pillow 生成 |

`.tools/` 被 `.gitignore` 忽略，不进入 npm 包也不提交到 GitHub；它是本工作区保留的渲染工坊。发布到仓库的是最终图片及本方法文档。编辑 `docs/assets/` 成图后，记得同步中英文 README 中的图片路径、尺寸与替代文本。旧的 `docs/assets/banner.svg` 与四张旧示意 PNG 仅留作历史文件，README 已不引用。

## 环境

- Windows + PowerShell 7（示例命令直接可运行）。
- Google Chrome 159 或兼容版本，无头模式完成布局、字体、渐变与 SVG 渲染。系统需有 Segoe UI Variable / Microsoft YaHei UI / Cascadia Code 等字体，缺字体会改变换行和高度。
- Python + Pillow 仅用于从官方鲸鱼图集生成透明点阵素材及验收 PNG 尺寸。
- 全程不需要启动 DSH GUI、不需要 CUA 截图，也不需要访问网络；虚构数据直接写在 HTML 中。

## 一、生成透明点阵鲸鱼素材

插件实际运行时用 Canvas 将 `lib/assets/breach-atlas-43c5305a3d4d.webp` 的每格 192 × 108 像素逐点画成小圆：像素 R 通道编码半径 `r / 255 × cell`，G 通道编码 alpha，B 恒为 0。图集共 12 列 × 12 行、137 帧；第 52 帧（从 0 计）跃水轮廓最完整。

下面把该帧按与插件一致的半径/透明度公式离线画为透明 PNG。这里选第 52 帧、最终每格 12px、2 倍超采样后缩小，圆点 alpha 已乘插件实际静止不透明参数 `activeOpacity=0.65 × 0.8`；各海报场景再通过 CSS `opacity` 调整水印强弱。

```python
# 保存到 .tools/showcase/render_whale.py 后用 python 运行（路径按本机）
from PIL import Image, ImageDraw

src = Image.open(r'H:\bettersidebar\lib\assets\breach-atlas-43c5305a3d4d.webp').convert('RGB')
frame = 52                         # 0-based；可按需选择其他帧
ox, oy = (frame % 12) * 192, (frame // 12) * 108
ss = 2                             # 2x 超采样
cell = 12 * ss                     # 最终每格 12 CSS px
W, H = 192 * cell, 108 * cell
canvas = Image.new('RGBA', (W, H), (255, 255, 255, 0))
draw = ImageDraw.Draw(canvas)
for y in range(108):
    for x in range(192):
        r, g, b = src.getpixel((ox + x, oy + y))
        if g < 4 or r < 1:
            continue
        rad = max(0.35, r / 255 * cell)
        cx, cy = (x + 0.5) * cell, (y + 0.5) * cell
        alpha = int(255 * min(1, (g / 255) * 0.65 * 0.8))
        draw.ellipse((cx - rad, cy - rad, cx + rad, cy + rad), fill=(244, 247, 255, alpha))
canvas = canvas.resize((W // ss, H // ss), Image.Resampling.LANCZOS)
canvas.save(r'H:\bettersidebar\.tools\showcase\whale-frame52.png')
print(canvas.size)                  # (2304, 1296)
```

不要把 webp 原图直接当透明图使用：它是 RGB 编码的半径/强度数据，直接贴图不会得到圆形点阵与柔和浅蓝白水印。

## 二、渲染界面预览长海报

`showcase.html` 是有意写死的 1120px 画布：外层 `.poster` 带深蓝径向光晕、点阵背景与 36px 左右留白，内部是 01 全景 DSH 窗景和 02–11 共十张细节卡。所有界面用真实 div/SVG 搭建，不引用截图；CSS 在 `showcase.css`，SVG 图标为文档内的 `<symbol>` 定义，鲸鱼以 `<img src="whale-frame52.png">` 绝对定位低透明度叠加。

### 1. 修改后先量高度

`showcase.html` 末尾的内联脚本在加载后把 `.poster` 实际高度写到根节点 `data-measure`。改了文案、字号、卡片间距或增删内容后，先量新高度，切勿沿用旧数字：

```powershell
$chrome = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
$root = 'H:\bettersidebar'
$profile = "$root\.tools\showcase\chrome-render"

& $chrome --headless=new --disable-gpu --no-sandbox --hide-scrollbars --no-first-run `
  "--user-data-dir=$profile" --window-size=1120,1200 --virtual-time-budget=2500 `
  --dump-dom "file:///H:/bettersidebar/.tools/showcase/showcase.html" |
  Select-String -Pattern 'data-measure="\d+"' | Select-Object -First 1
```

当前最终版输出 `data-measure="5546" data-whale="2304"`：画布 1120 × 5546 CSS px，2 倍渲染即 2240 × 11092 PNG。`data-whale` 应等于素材自然宽度 2304，若是 0 说明图片路径或相对资源没加载。

### 2. 一键渲染最终 PNG

Chrome 的窗口高度就是海报视口高度，宽度必须是 1120；`--force-device-scale-factor=2` 输出 Retina 级 2x 图，`--screenshot=...` 直接写最终资产：

```powershell
$height = 5546   # 用上一步 data-measure 的新值替换
& $chrome --headless=new --disable-gpu --no-sandbox --hide-scrollbars --no-first-run `
  --force-color-profile=srgb "--user-data-dir=$profile" `
  "--window-size=1120,$height" --force-device-scale-factor=2 `
  --virtual-time-budget=3500 --run-all-compositor-stages-before-draw `
  "--screenshot=$root\docs\assets\showcase.png" `
  "file:///H:/bettersidebar/.tools/showcase/showcase.html"
```

最终像素尺寸应为 `2240 × (2 × height)`、RGB、底部为海报深色背景而非白边。当前成图 2240 × 11092，约 7.08 MB。

### 3. 自动验收布局（避免裁切/溢出）

`.tools/showcase/qa.html` 是诊断副本：在 `showcase.html` 注入测量脚本，加载后追加隐藏的 `<pre id="__qa">` JSON（用 `lastIndexOf` 定位，不能与脚本源码中的字符串混淆）。它记录每张 `.feature` / `.shot` / `.dock` 的上下边界、`scrollWidth/Height` 与 `clientWidth/Height`，以及子元素相对 `offsetParent` 是否越界（`clipNodes`）。用与量高度相同的 `--dump-dom` 读取，确认每张卡 `scrollHeight <= clientHeight`、`clipNodes.length === 0`、设置页 `.starcta` 底边在 `.dock` 底边之上、余额 chips 不超出 `.convhead`。

此前验收实际发现并修复过：设置页 Star 按钮底部超出 13px（增高 `.settingshot`）、半宽余额头部 chips 向右溢出 153px（把余额头部与渐入改为整行 `.feature.span2`）。改动后应重新跑这一步，不要凭目测交付。`qa.html`、`showcase-en-qa.html`、`banner-check.png`、`ref.html` 都是诊断/历史参考，不是发布素材。

### 4. 英文版变体与排版验收

英文长海报由 `showcase-en.html` + `showcase-en.css` 生成：从中文源复制后翻译所有可见 UI 文案，不改变结构、颜色、图标或数据含义。英文单词较长，`showcase-en.css` 末尾有专门的英文排版覆盖：收紧顶部余额条字号/内边距让 `Refine fade-in` 完整显示；主题色图例允许 1–3 行换行；设置页 `.settingshot` 增至 842px 容纳两行英文说明和英文 Star 文案；About 标签列宽 56px；鲸鱼代码示例缩短并加宽编辑器；暗化背景的 `.transcript` 用 `width:auto` 防止横向溢出。模拟对话正文全部为英文，渐入特效段落按英文字母逐字形生成 opacity 阶梯。

英文当前实测 `.poster` 高度 **5805 CSS px**，2x 输出 **2240 × 11610**。验收同样注入 QA 脚本检查：不得出现非装饰性 `scrollWidth > clientWidth`、文字省略或 `.dock` 底部裁切；唯一允许的溢出是 `.whalestage` 内故意伸出裁切边的鲸鱼装饰图片。若英文文案再变长，应重新量高并检查 `.fhead`、`.theme-legend`、`.dock .rs` 和三个 `<pre class="code">`。

## 三、渲染顶部横幅

横幅是独立 1600 × 500 CSS px 画布：左侧品牌渐变图标、渐变标题、v2.6.10 胶囊与新能力标签（其中“子智能体实况”“应用名扫光”换成专属消息／星光图标）；右侧是纯 HTML/CSS 缩绘的 DSH 实景窗景（横向图标导航、树线/主题色当前会话下划线、余额条、点阵鲸鱼、带扫光的悬浮会话面板；面板内展开子智能体实时步骤（尾部逐字降低透明度以示意现有文字渐入）、悬停原名（带鼠标指针）与空闲原名三态，运行中的电脑操作应用名带高对比蓝白扫光静态截帧），共用 `showcase.css` 的组件变量与图标，再由 `banner.css` 覆盖成横幅比例。整个 `.banner` 有 32px 圆角，主体导出透明圆角 PNG。

英文件 `banner-en.html` + `banner-en.css` 使用英文标题 “DSH UI Enhance”、英文副标题与更紧凑的 17.2px 标签字号，使每行四个标签仍落在 746px 左栏内；画面结构与透明导出方式相同。

**鲸鱼防遮挡布局**：横幅右侧缩绘窗 `.bwin` 高 432px；点阵鲸鱼 `.bwin .bwhale` 固定为 `left:211px; top:160px; width:274px; opacity:.74; right:auto`。按官方帧52在 192×108 单元中的有效边界，鲸鱼实际点阵约位于窗口局部 x=281–455、y=170–288，中心约 (368, 229)，接近缩略窗内容区中心（约 (380, 232)）；它在悬浮面板（局部 x≥461、y≥125）左侧留出约 6px 间隙，不再被面板遮住，并以半透明点阵水印覆盖在对话正文上方，符合插件全页鲸鱼覆盖层的真实表现。若调整窗高、文字块或面板位置，要重新按有效边界核算。

```powershell
$bannerArgs = @('--headless=new','--disable-gpu','--no-sandbox','--hide-scrollbars','--no-first-run',
  '--force-color-profile=srgb','--force-device-scale-factor=2','--window-size=1600,500',
  '--default-background-color=00000000','--virtual-time-budget=3500','--run-all-compositor-stages-before-draw',
  "--user-data-dir=$profile", "--screenshot=$root\docs\assets\banner-en.png",
  'file:///H:/bettersidebar/.tools/showcase/banner-en.html')
& $chrome @bannerArgs
```

输出应为 **3200 × 1000 RGBA**，四角 alpha=0（透明圆角），内部不透明。中文横幅最终约 1.53 MB，英文横幅约 1.54 MB。必须保留 `--default-background-color=00000000`，否则透明角会变白/黑。`banner.html` 末尾同样带只供 `--dump-dom` 的 QA 数据脚本；生产渲染固定 500px 高且 body overflow hidden，调试 pre 被裁在画布之外，不会进入成图。若重排布局想量各元素位置，可用 `--window-size=1600,700 --dump-dom` 读取 `<pre id="__qa">`。`banner-check.png` 是历史检查图，不是 README 横幅。

## 四、Pillow 验收与发布

```python
from PIL import Image
import os
for f in ['H:/bettersidebar/docs/assets/showcase.png', 'H:/bettersidebar/docs/assets/showcase-en.png', 'H:/bettersidebar/docs/assets/banner.png', 'H:/bettersidebar/docs/assets/banner-en.png']:
    im = Image.open(f)
    print(os.path.basename(f), im.size, im.mode, os.path.getsize(f), 'corner', im.getpixel((0, 0)))
# 预期：
# showcase.png    (2240, 11092) RGB  ~7.08 MB corner (8,13,25)
# showcase-en.png (2240, 11610) RGB  ~7.56 MB corner (8,13,24)
# banner.png      (3200, 1000)  RGBA ~1.53 MB corner (0,0,0,0)
# banner-en.png   (3200, 1000)  RGBA ~1.54 MB corner (0,0,0,0)
```

- 中文 `README.md` 顶部用 `docs/assets/banner.png`、界面长图用 `docs/assets/showcase.png`；英文 `README_EN.md` 对应使用 `docs/assets/banner-en.png` 与 `docs/assets/showcase-en.png`，两侧顶部互链语言版本。改尺寸时同步更新中英文 README 文案/alt 与本文件。
- 只提交 `docs/assets/*.png`、README、本方法文档等公开内容；`.tools/` 保留在本地即可。不要提交 `chrome-render/` 浏览器 profile、QA JSON 或临时参考图。
- 渲染素材只影响文档，不改插件运行时；但发布前仍建议 `git diff --check`，不要把说明图当真实截图宣传，成图页脚已注明“示意数据均为虚构、依据源码离线渲染、非实机截图”。
- 若未来某版只需小改文案：先改 HTML/CSS → 重量高度 → 删除旧 PNG 或让 Chrome 覆盖写出（Chrome `--screenshot` 会覆盖目标）→ 重新 Pillow 验收 → 更新 README → 提交推送。若是升级界面本身，回来同步更新 `showcase.html` 中的文案、样式与玩法，而不是在旧 PNG 上叠字。
