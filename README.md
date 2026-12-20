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

**DSH 界面增强**（`@moyuer233/dsh-ui-enhance`）是面向 DeepSeek Harness 的本地界面增强插件，原名「更好的侧边栏」。它把工作区分组、可折叠图标栏、悬浮会话面板、克制的滑移动效和流式墨迹渐入收进同一个插件。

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

- **可折叠图标栏**：Windows 下点击原生折叠按钮后收成 68px 图标栏，保留插件、自动化任务、上下文洞察、代码评审、技能工坊、更多和用户头像等入口。
- **一键返回对话**：图标栏顶部出现「返回对话」按钮，直接回到当前会话；回到对话后自动隐藏。
- **悬浮会话面板**：不挤压正文列，面板覆盖在对话右侧上方；拖动握把调整位置并记住位置，保留宿主原生开关、分栏折叠、活动列表和操作；会话运行中时边框同步扫光。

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

当前版本 `2.2.1`，npm 包名 `@moyuer233/dsh-ui-enhance`，要求 `engines.dsh: ^0.3.0-rc.3`。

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
| `test/client.mjs`、`test/apply.mjs`、`test/host.mjs` | 回归测试；`npm test` 验证模型、树形路径、缩进恢复、撤销边界、菜单与未分组会话接线、删除弹窗行为、流式预算与样式约束，以及宿主注入、写租约、投影缓存、失败回滚、清理重试与并发边界 |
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
