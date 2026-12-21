<p align="center">
  <img src="docs/assets/banner.png?v=2.6.10" alt="DSH 界面增强 v2.6.10｜工作区分组、树形会话层级、子智能体实时工作步骤、电脑操作应用名扫光、图标折叠导航、原生右侧栏、悬浮面板扫光、余额与用量、文字渐入、随机点阵鲸鱼" />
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
<a href="https://github.com/deepseek-ai/deepseek-harness"><img alt="DeepSeek Harness plugin" src="https://img.shields.io/badge/DeepSeek%20Harness-plugin-4D6BFE.svg?style=flat-square&labelColor=161b22&logo=deepseek&logoColor=white"/></a>
</div>

[![DSH Market](https://raw.githubusercontent.com/2BingLing/dsh-market/master/assets/readme/badge-listed-zh.svg)](https://dsh.market/)

<br>

<a href="https://github.com/moyuer233/dsh-ui-enhance#-star-history">Star history</a>  |
<a href="https://github.com/moyuer233/dsh-ui-enhance#%E5%AE%89%E8%A3%85">安装</a>  |
<a href="https://github.com/moyuer233/dsh-ui-enhance/issues">Issues</a>  |
<a href="https://github.com/moyuer233/dsh-ui-enhance#-%E8%B4%A1%E7%8C%AE">贡献</a>  |
<a href="https://github.com/moyuer233/dsh-ui-enhance#%EF%B8%8F-%E8%B5%9E%E5%8A%A9%E6%B8%A0%E9%81%93">投喂作者🍚</a>  |
<a href="README_EN.md">English</a>

</div>

**DSH 界面增强**（`@moyuer233/dsh-ui-enhance`）是面向 DeepSeek Harness 的本地界面增强插件，原名「更好的侧边栏」。它在原生界面之上提供工作区分组、可折叠图标栏、滚动自适应的小图标导航和可拖动的悬浮会话面板，并用全页随机点阵鲸鱼、克制的滑移动效、流式墨迹渐入与 DeepSeek 余额用量监控完善日常体验。**子智能体工作时，悬浮会话面板会用它的最新工作步骤代替名称，新增文字沿用现有文字渐入逐字淡入，鼠标悬停立即恢复原名；自动电脑操作运行期间，应用名带蓝白高光扫光，不工作即保持静止。** 所有自有功能开关和余额设置都集中在右侧栏的「界面增强设置」标签页。

---

<p align="center">
  <a href="docs/assets/showcase.png" title="点击查看 2240 × 11092 高清原图">
    <img src="docs/assets/showcase.png?v=2.6.10" width="100%" alt="DSH 界面增强 · 界面示意：全景界面、工作区分组与拖动分组、树形连接线与会话层级、主题色插入线、折叠侧边栏与滚动后的小图标折叠、悬浮会话面板与运行边缘扫光、子智能体实时工作步骤与悬停恢复原名、自动电脑操作应用名扫光、鲸鱼代码背景、会话头部余额显示、文字渐入特效和设置页面" />
  </a>
</p>

<p align="center"><sub><b>文字渐入特效在工作步骤展示为“详细”时可取得最佳显示效果</sub></p>

### ✨ v2.6.10 更新亮点

- **子智能体实时步骤**：工作时，会话面板的名称位置实时显示最新工作步骤；鼠标悬停恢复原生名称，工作结束或空闲后也显示原名。预览跟随主会话节奏，只在段首行完成时更新，并复用现有文字渐入。
- **电脑操作应用名扫光**：自动电脑操作的应用名仅在运行中带扫光动画，空闲或结束保持原生静态文字。
- **体验修复**：悬浮面板松手后不再持续模糊，移除拖动握把，放大会话头部设置滑杆图标。
- 每个功能与修复递增 `0.0.1`，详细说明见 [GitHub Releases](https://github.com/moyuer233/dsh-ui-enhance/releases)。

## 安装

当前版本 `2.6.10`，npm 包名 `@moyuer233/dsh-ui-enhance`，要求 `engines.dsh: ^0.3.0-rc.3`。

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
| `docs/assets/banner.svg` | README 横幅（历史矢量稿，当前展示使用 PNG） |

## 🧩 实现说明

宿主只给会话行提供扩展位，没有公开的自定义工作区组槽位。插件不替换 `sidebar.workspaces` 的原生工作区浏览器，而是在 `shell.overlay` 绘制分组标题与工具条，对原生列表做非破坏性增强：用 CSS `order` 聚合组内行、用外边距给标题留位、折叠时隐藏组内行。行、会话、悬停卡片、工作区对话框、权限判断和原生菜单仍由宿主管理。

右键菜单通过 `contextMenus.register` 以数据项贡献（工作区菜单 `order: 160`，自定义 `workspaceGroup` 目标；会话菜单 `order: 650` 提供危险项「删除会话」），自动获得宿主菜单的键盘导航、子菜单、禁用态、明暗主题和焦点处理。

性能上，侧栏布局使用自适应采样、按形状特化比较器与每帧合并的拖拽标签写入；流式部分使用批末单次根发现、历史根懒接管、同文本追加 O(1) 路径、增量 CSS Highlight、按变更根几何同步与自动解除的 ResizeObserver。

## 📝 注意事项

- 分组、侧栏布局与动效在浏览器端运行，不上传或同步本地分组与面板位置。会话删除由宿主端仅本机路由完成：要求已认证的同源 JSON POST，经 DSH `sessionPersistence` 定位实际 JSONL 根目录，取得与写入方相同的跨进程写租约后清除投影缓存、移出会话目录并删除。当前不支持 SQLite 会话持久化；外部备份不在清理范围内。
- 流式墨迹不拦截网络、不修改宿主 Markdown、复制内容或 React 状态；仅覆盖显示层，结束后恢复原生呈现并清理全部临时图层。会话面板的子智能体实时步骤也复用这套文字渐入，原生名称始终保留在 DOM 中供悬停与读屏使用。
- `.tools/` 为宿主参考、截图与调试资料，不属于 npm 发布内容。

## 📥 Download history

<a href="https://www.npmjs.com/package/@moyuer233/dsh-ui-enhance">
  <img src="docs/assets/npm-downloads.svg" alt="npm Download History — daily downloads of @moyuer233/dsh-ui-enhance" width="760" />
</a>

## ⭐ Star history

<a href="https://star-history.com/#moyuer233/dsh-ui-enhance&Date">
  <img src="https://api.star-history.com/svg?repos=moyuer233/dsh-ui-enhance&type=Date" alt="Star History Chart" width="640" />
</a>

## 🤝 贡献

- **Bugs**：请在 [Issues](https://github.com/moyuer233/dsh-ui-enhance/issues) 提供复现步骤、DSH 版本、插件版本及涉及区域。
- **Code**：建议先开 issue 描述改动，再提交 PR；推送前运行 `npm test`、`node --check client.js`、`npm pack --dry-run --json`，并在 DSH 安装验证界面。
- **提交信息**：一行说明改动，不提交构建产物、临时日志、本机专用路径或备份目录。
- **界面改动**：保持宿主原生语义、键盘与读屏体验；动效遵循 Glide 为主、少量 Pop 点缀，不做点击内缩或松手回弹。

## ❤️ 赞助渠道

有没有好心人给我点大白饭钱维护项目...QAQ：

<a href="https://afdian.com/a/moyuer233">
  <img src="https://img.shields.io/badge/%E7%88%B1%E5%8F%91%E7%94%B5-%E6%89%93%E8%B5%8F-946CE6?style=flat-square&labelColor=161b22" alt="爱发电" />
</a>

## 📄 Licence

本项目采用 **MIT License**，版权归 moyuer233 所有。完整条款见 [LICENSE](LICENSE)。

DSH（DeepSeek Harness）名称、界面与商标归其权利人所有；本插件为非官方扩展，与 DeepSeek 无隶属或背书关系。

## 收录授权

本项目授权 [DSH Plugin](https://dsh-plugin.org/) 收录本仓库，并在该站展示插件信息。
