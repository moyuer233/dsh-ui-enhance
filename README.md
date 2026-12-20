<p align="center">
  <img src="docs/assets/banner.svg" alt="DSH 界面增强" />
</p>

<div align="center">

<b>简体中文</b>

<br>

<div>
<a href="https://www.npmjs.com/package/@moyuer233/dsh-ui-enhance"><img src="https://img.shields.io/npm/v/@moyuer233/dsh-ui-enhance?style=flat-square&labelColor=161b22&color=CB3837" alt="npm version" /></a>
<a href="https://github.com/moyuer233/dsh-ui-enhance/releases"><img src="https://img.shields.io/github/v/release/moyuer233/dsh-ui-enhance?style=flat-square&labelColor=161b22&color=2088FF" alt="release" /></a>
<a href="https://github.com/moyuer233/dsh-ui-enhance/commits/main"><img src="https://img.shields.io/github/last-commit/moyuer233/dsh-ui-enhance?style=flat-square&labelColor=161b22&color=2088FF" alt="last commit" /></a>
<a href="https://github.com/moyuer233/dsh-ui-enhance/blob/main/LICENSE"><img src="https://img.shields.io/github/license/moyuer233/dsh-ui-enhance?style=flat-square&labelColor=161b22&color=3DA639" alt="license MIT" /></a>
<a href="#-安装" title="兼容 DSH ^0.3.0-rc.3"><img src="https://img.shields.io/badge/DSH-%5E0.3.0--rc.3-2088FF?style=flat-square&labelColor=161b22" alt="DSH compatibility" /></a>
<a href="https://www.npmjs.com/package/@moyuer233/dsh-ui-enhance"><img src="https://img.shields.io/npm/dm/@moyuer233/dsh-ui-enhance?style=flat-square&labelColor=161b22&color=3DA639" alt="downloads" /></a>
<a href="https://www.npmjs.com/package/@moyuer233/dsh-ui-enhance"><img src="https://img.shields.io/npm/dt/@moyuer233/dsh-ui-enhance?style=flat-square&label=total%20downloads&labelColor=161b22&color=CB3837" alt="total downloads" /></a>
<a href="https://github.com/moyuer233/dsh-ui-enhance/stargazers"><img src="https://img.shields.io/github/stars/moyuer233/dsh-ui-enhance?style=flat-square&labelColor=161b22&color=F5B301" alt="stars" /></a>
<a href="https://github.com/moyuer233/dsh-ui-enhance/forks"><img src="https://img.shields.io/github/forks/moyuer233/dsh-ui-enhance?style=flat-square&labelColor=161b22&color=8957E5" alt="forks" /></a>
</div>

<br>

<a href="#-功能">功能</a> ｜
<a href="#-安装">安装</a> ｜
<a href="https://github.com/moyuer233/dsh-ui-enhance/issues">Issues</a>

</div>

**DSH 界面增强**（`@moyuer233/dsh-ui-enhance`）是面向 DeepSeek Harness 的本地界面增强插件，原名「更好的侧边栏」。它把工作区分组、可折叠图标栏、自适应小图标导航、悬浮会话面板、全页随机点阵鲸鱼、克制的滑移动效、流式墨迹渐入，以及 DeepSeek 余额与用量监控收进同一个插件。

## ✨ 功能

### 工作区与分组

- **新建、重命名、归档、解散分组**：支持右键菜单与 `F2`；新建／重命名使用与宿主一致的模态窗口、校验和错误提示。
- **未分组新会话**：宿主顶部「新会话」按钮与 `Ctrl+N` 直接创建未分组会话，保留原新会话图标；无需先选工作区，行为与删除工作区后遗留的未分组会话一致。工作区行内新建会话仍归属对应工作区。
- **拖拽排序与归档恢复**：拖动分组标题上下调整顺序，带主题色插入线；归档组可从底部入口恢复，归档／解散／移出均支持撤销。
- **拖拽入组、新建组与移出**：工作区拖到分组标题即可入组；拖到另一个工作区上可新建组或移入分组，已分组工作区可拖出或拖到未分组区域。
- **宿主右键菜单增强**：保留宿主全部原菜单项，加入「移入分组」子菜单与「移出分组」。
- **右键永久删除会话**：任意会话右键菜单新增「删除会话」，通过 DSH 同款居中模态弹窗确认后，删除该会话的本地 JSONL 日志目录并清除 DSH 投影缓存；默认聚焦「取消」，不可撤销，与归档分开。仅支持默认 JSONL 持久化，SQLite 等其他后端会明确提示不支持；运行中、已加载或其他进程持有写租约的会话会拒绝删除并提示先停止或切换。暂存日志清理失败时会提示尚未完成并自动重试，重启时继续清扫。
- **树形层级**：分组 → 工作区 → 会话使用统一的 SVG 圆角树线、节点对齐和 20px 层级缩进；运行中的会话显示宿主原生旋转状态，线条避让图标与状态。
- **视觉与无障碍**：分组标题和工作区行统一 32px 高、4px 间距，沿用宿主主题 token；支持明暗主题、键盘操作与读屏播报。

### 侧栏与悬浮面板

- **可折叠图标栏**：Windows 下点击原生折叠按钮后收成 68px 图标栏，保留插件、自动化任务、上下文洞察、代码评审、技能工坊、更多和用户头像等入口。收起与展开全程缓动：侧栏轨道平滑伸缩，导航图标从原位置滑向 68px 图标栏并同步缩放，原生折叠／展开按钮也连贯形变；展开时工作区面板随后轻淡入，减少动态效果时直接切换。
- **一键返回对话**：图标栏顶部出现「返回对话」按钮，直接回到当前会话；回到对话后自动隐藏。
- **滚动感知的自适应小图标导航**：侧栏在顶部且列表未滚动时保留原生纵向带文字入口；滚动外层侧栏或工作区／会话列表后，自动收成吸顶的一行 28px 小图标按钮（17px 图标、4px 间距），悬停显示名称。折叠后图标行与「工作区」标题工具栏都常驻固定，翻动工作区／会话列表时只有列表内容滚动，两行不跟随；外层与列表都回到顶部再恢复纵向。切换只用合成层动画：小图标从原纵向位置 FLIP 滑入横排，工作区区域同步滑入固定位置；恢复时反向滑回并渐入标签，减少动态效果时直接切换。工作区／会话列表本身就是原生内层滚动容器，滚轮、触摸板和中键自动滚动都直接由它处理；折叠释放的高度会等量留在内层内容底部，因此内层滚动范围与位置保持稳定，不会夹回顶部或回弹。插件只被动观察滚动位置与尺寸，不拦截滚轮／触摸，不写入或重置滚动位置。
- **悬浮会话面板**：不挤压正文列，面板覆盖在对话右侧上方；拖动握把调整位置并记住位置，保留宿主原生开关、分栏折叠、活动列表和操作；会话运行中时边框同步扫光。

### 随机点阵鲸鱼

- **全页随机发生**：官方点阵跃水动画不再只藏在空白新会话的点击里。无论正在对话、看任务板、打开插件或设置，它都会在任意页面背景上随机出现；每次随机决定等待时间、落点位置和大小，一轮约 5.7 秒，首轮约 2–6 秒后到来，之后每轮间隔约 7–24 秒。
- **只做背景水印**：沿用官方 137 帧点阵图集与淡入淡出，低透明度单色点阵浮在界面之上，不拦截鼠标、滚动或键盘，不替换、不隐藏官方原本的新会话鲸鱼；同一时刻只播放一条。
- **自动省电与降级**：仅在真正跃水时创建动画帧，播完即停；页面切到后台立即停止，不排队补播。系统开启 `prefers-reduced-motion` 时完全不自动播放，恢复后重新随机计时；图集加载失败只提示一次，不影响其他界面功能。

### 动效

- **Glide 为主、Pop 点缀**：菜单、气泡、弹窗、设置分区、活动详情和侧栏宽度采用克制的滑移／渐入；回弹仅用于悬停轻抬、箭头轻弹、状态徽标和小提示。
- **点击可靠**：宿主按钮、插件卡片、输入框和图标保留原生交互与过渡；所有点击内缩、松手回弹和弹簧缩放已移除，不会因按下缩小而丢失边缘点击。
- **切换稳定**：主页面切换与返回对话直接同步更新，不再创建顶层 View Transition 快照，不覆盖全局滚动行为，避免切回会话时先偏上再回正或截断点击。
- **减少动态效果**：系统开启 `prefers-reduced-motion` 时关闭动画。

### 流式输出

- **纯透明度墨迹渐入**：最终回答正文、思考／运行命令主摘要和过程标题的新文字以 200ms `ease-out` 淡入；过程行原生循环扫光隐藏，不再出现渐入结束后额外扫光，最终回答语义颜色与代码语法高亮保留。
- **多行、多段同时渐入**：同一批多行及多个文本节点在同一帧启动，行内逐字／逐词错峰；长单词、URL、emoji 按字素簇拆分成独立字形，折行后仍定位在各自原生行。
- **不抢滚动、不跳位**：不裁剪宿主布局高度，不拦截或延迟宿主滚动；内容重排、字体、类名、样式变化或容器滚动时实时重测字形位置、行高与裁剪区域，移除覆盖层不跳动、不溢出。
- **性能友好**：切回会话时批末单次发现新增节点，历史摘要与过程标题只在文本更新时懒接管；大段既有正文不重播，只渐入后续新增内容；纯追加走 O(1) 路径，结构重写只重绘真正变化的尾段。逐字渐入有硬预算：单批超过 180 字符或当前活跃字形超过 120 个时，该批直接使用宿主原生文本显示，不再创建覆盖 span 与动画，避免大量多行输出、代码块或日志刷屏拖垮渲染。

### DeepSeek 用量监控

集成自作者的 [dsh-deepseek-monitor](https://github.com/moyuer233/dsh-deepseek-monitor)，由同一个插件提供，不需要另装监控插件。

- **余额与用量**：在会话头部与侧边栏底部显示余额、今日/本月 Token 与费用、累计费用/Token；各信息段独立开关，长按拖动排序，点击打开完整详情与配置。
- **自动刷新与账号态**：默认复用 DSH 的 DeepSeek 账号登录态，每轮对话结束经宿主 SSE 刷新；也支持手动平台 Token 兜底和按 API Key 筛选。
- **余额提醒与充值**：低于阈值时使用 DSH 原生弹窗提醒，提供原生充值入口；配置同时保存在本地与宿主配置目录。余额面板不显示插件版本，也不包含版本检查或一键更新模块。
- **明确不含本地用量代理**：本集成没有代理进程、代理端口/健康检查、代理记账、定价计算、CLI 或对应界面，也不会读取旧的代理用量日志。插件只从 DeepSeek 平台查询账户用量与余额。

## 📱 界面示意

> 以下为仿照当前插件界面绘制的演示图，使用虚构工作区与会话数据，不是真实运行截图。

<table>
  <tr>
    <td align="center"><img src="docs/assets/sidebar-groups.png" width="360" alt="工作区分组示意" /><br />工作区分组：树形连接线与会话层级</td>
    <td align="center"><img src="docs/assets/collapsed-rail.png" width="360" alt="可折叠图标栏示意" /><br />68px 可折叠图标栏与一键返回对话</td>
  </tr>
  <tr>
    <td align="center"><img src="docs/assets/group-drag.png" width="360" alt="拖动分组示意" /><br />拖动分组与主题色插入线</td>
    <td align="center"><img src="docs/assets/floating-session-panel.png" width="360" alt="悬浮会话面板示意" /><br />悬浮会话面板与运行扫光</td>
  </tr>
</table>

## 安装

当前版本 `2.5.0`，npm 包名 `@moyuer233/dsh-ui-enhance`，要求 `engines.dsh: ^0.3.0-rc.3`。

```bash
# 从 npm 安装（推荐）
dsh plugin --profile web add @moyuer233/dsh-ui-enhance

# 或直接从 GitHub 安装
dsh plugin --profile web add github:moyuer233/dsh-ui-enhance
```

装完重启 DSH；客户端改动走 HMR，刷新页面即可。

### 🛠️ 源码验证

```bash
npm test
npm run benchmark
npm pack --dry-run
```

## 📁 项目结构

| 路径 | 说明 |
| --- | --- |
| `client.js` | 浏览器端自包含插件：分组状态模型、侧栏布局适配、React 覆盖层、拖拽、右键菜单、动效、流式墨迹与样式 |
| `index.js` | 宿主端入口：注册仅本机的会话删除路由，经 DSH 持久化与写租约删除 JSONL 目录、清除投影缓存，并重试未完成的暂存清理 |
| `cordis.patch.yml` | 注册 bundle 行 |
| `locale/*.json` | 插件列表标题与说明 |
| `test/client.mjs`、`test/apply.mjs`、`test/host.mjs`、`test/whale.mjs`、`test/nav.mjs`、`test/monitor.mjs` | 回归测试；`npm test` 验证模型、树形路径、缩进恢复、撤销边界、菜单与未分组会话接线、删除弹窗行为、流式预算与样式约束、随机点阵鲸鱼的随机调度与降级，以及宿主注入、写租约、投影缓存、失败回滚、清理重试与并发边界 |
| `test/benchmark.mjs` | 布局比较热路径基准；`npm run benchmark` |
| `icon.svg` | 原创插件图标 |
| `docs/assets/banner.svg` | README 横幅 |

## 🧩 实现说明

宿主只给会话行提供扩展位，没有公开的自定义工作区组槽位。插件不替换 `sidebar.workspaces` 的原生工作区浏览器，而是在 `shell.overlay` 绘制分组标题与工具条，对原生列表做非破坏性增强：用 CSS `order` 聚合组内行、用外边距给标题留位、折叠时隐藏组内行。行、会话、悬停卡片、工作区对话框、权限判断和原生菜单仍由宿主管理。

右键菜单通过 `contextMenus.register` 以数据项贡献（工作区菜单 `order: 160`，自定义 `workspaceGroup` 目标；会话菜单 `order: 650` 提供危险项「删除会话」），自动获得宿主菜单的键盘导航、子菜单、禁用态、明暗主题和焦点处理。

性能上，侧栏布局使用自适应采样、按形状特化比较器与每帧合并的拖拽标签写入；流式部分使用批末单次根发现、历史根懒接管、同文本追加 O(1) 路径、增量 CSS Highlight、按变更根几何同步与自动解除的 ResizeObserver。

## 📝 注意事项

- 分组、侧栏布局与动效在浏览器端运行，不上传或同步本地分组与面板位置。会话删除由宿主端仅本机路由完成：要求已认证的同源 JSON POST，经 DSH `sessionPersistence` 定位实际 JSONL 根目录，取得与写入方相同的跨进程写租约后清除投影缓存、移出会话目录并删除。当前不支持 SQLite 会话持久化；外部备份不在清理范围内。
- 流式墨迹不拦截网络、不修改宿主 Markdown、复制内容或 React 状态；仅覆盖显示层，结束后恢复原生呈现并清理全部临时图层。
- `.tools/` 为宿主参考、截图与调试资料，不属于 npm 发布内容。

## ⭐ Star history

<a href="https://star-history.com/#moyuer233/dsh-ui-enhance&Date">
  <img src="https://api.star-history.com/svg?repos=moyuer233/dsh-ui-enhance&type=Date" alt="Star History Chart" width="640" />
</a>

## 🤝 Contributing

- **Bugs**：请在 [Issues](https://github.com/moyuer233/dsh-ui-enhance/issues) 提供复现步骤、DSH 版本、插件版本及涉及区域。
- **Code**：建议先开 issue 描述改动，再提交 PR；推送前运行 `npm test`、`node --check client.js`、`npm pack --dry-run --json`，并在 DSH 安装验证界面。
- **提交信息**：一行说明改动，不提交构建产物、临时日志、本机专用路径或备份目录。
- **界面改动**：保持宿主原生语义、键盘与读屏体验；动效遵循 Glide 为主、少量 Pop 点缀，不做点击内缩或松手回弹。

## 📄 Licence

本项目采用 **MIT License**，版权归 moyuer233 所有。完整条款见 [LICENSE](LICENSE)。

DSH（DeepSeek Harness）名称、界面与商标归其权利人所有；本插件为非官方扩展，与 DeepSeek 无隶属或背书关系。
