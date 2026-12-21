# Changelog / 更新日志

从 `2.6.1` 起，每个新功能或缺陷修复增加 `0.0.1` 版本号。`2.6.2`–`2.6.8` 是本次发布周期内的增量版本记录；npm 上按 `2.6.9` 一次发布，包含下列全部改动。

Starting from `2.6.1`, every new feature or bug fix increments the version by `0.0.1`. Versions `2.6.2`–`2.6.8` record increments in this release cycle; npm publishes them together as `2.6.9`.

## [2.6.9] - 2026-12-21

### 简体中文

- **修复｜子智能体实时步骤的渐入动画**：移除私有的整行渐入与相位重启，改用真实的 `aria-hidden` 子节点承载实时步骤，并接入现有“文字渐入”引擎的逐字淡入；只淡入新增字形，不重播同段内容，遵循文字渐入开关与减少动态效果设置。提交 `d9f6a61`。
- **English**: **Fix — fade-in for live subagent steps.** Replaced the private whole-line fade and phase restart with a real `aria-hidden` child adopted by the existing streaming-ink engine. Only newly arrived glyphs fade, unchanged paragraph text never replays, and the existing fade-in toggle and reduced-motion setting still apply. Commit `d9f6a61`.

## [2.6.8] - 2026-12-21

### 简体中文

- **功能｜实时步骤更新反馈**：为子智能体工作步骤的文本变化加入渐入过渡（由 `2.6.9` 演进为复用现有文字渐入）。提交 `64a5f2b`。
- **English**: **Feature — transition feedback for updated live steps.** Added a fade-in when the subagent work-step text changes (evolved in `2.6.9` to reuse the existing text ink animation). Commit `64a5f2b`.

## [2.6.7] - 2026-12-21

### 简体中文

- **修复｜子智能体预览节奏过快**：不再逐字累积并展示整段流式内容，改为跟随主会话的原生节奏：流式推理与正文只在当前段首行完成时更新摘要，未完成时仅显示“思考／输出”，隐藏签名标签并去掉加粗标记。提交 `4e985dd`。
- **English**: **Fix — subagent preview updated too fast.** Stopped dumping every streamed character. The preview now follows the main conversation’s native pacing: running reasoning and answer text update only when a paragraph’s first line completes; until then only the “Thinking / Output” title is shown. Signature tags are hidden and bold markers removed. Commit `4e985dd`.

## [2.6.6] - 2026-12-21

### 简体中文

- **修复｜自动电脑操作应用名的扫光方向**：按反馈反转高光移动方向。提交 `cd94afb`。
- **English**: **Fix — sweep direction for active computer-use app names.** Reversed the highlight travel direction as requested. Commit `cd94afb`.

## [2.6.5] - 2026-12-21

### 简体中文

- **功能｜会话面板实时活动标签**：
  - 子智能体工作时，会话面板中的名称位置实时显示最新工作步骤（流式推理、正文输出与工具调用）；鼠标悬停该行恢复原生名称，工作结束或空闲后继续显示原名。停用时立即释放实时订阅与引用。
  - 自动电脑操作的应用名仅在应用真正处于运行状态时显示扫光动画；空闲、结束或减少动态效果时保持原生静态文字。
  - 提交 `1ceb0dc`。
- **English**: **Feature — live activity labels in the session panel.**
  - While a subagent works, its name in the session panel shows the latest work step (streamed reasoning, answer text, or tool calls). Hovering the row restores the native name; finishing or going idle also restores it. Live subscriptions and references are released as soon as the row stops.
  - A computer-use application’s name carries a sweep animation only while the app is actively running; idle, finished, and reduced-motion states keep the native static label.
  - Commit `1ceb0dc`.

## [2.6.4] - 2026-12-21

### 简体中文

- **修复｜悬浮会话面板松手后持续模糊**：保留按下抬升、松手回落的缩放与阴影动画；移除长期驻留的 `will-change: transform` 合成提示，避免 Chromium 沿用缩放栅格缓存。拖动、加载与尺寸夹紧位置统一取整到整数 CSS 像素，并自动修正旧版本保存的小数位置。提交 `8f0f4cb`。
- **English**: **Fix — floating panel stayed blurry after release.** Kept the original press-lift and release-settle scale/shadow animation. Removed the permanent `will-change: transform` hint so Chromium no longer kept the stale scaled raster. Drag, load, and resize-clamped positions snap to whole CSS pixels, and fractional positions saved by older versions are corrected on load. Commit `8f0f4cb`.

## [2.6.3] - 2026-12-21

### 简体中文

- **修复｜移除悬浮面板拖动握把**：删除右上角 `⠿` 伪元素及其专属动效，保留在面板表面拖动、位置记忆与运行边缘扫光。提交 `2bd96b8`。
- **English**: **Fix — removed the floating-panel drag grip.** Deleted the top-right `⠿` pseudo-element and its dedicated motion while keeping drag-from-surface, remembered placement, and the running edge sweep. Commit `2bd96b8`.

## [2.6.2] - 2026-12-21

### 简体中文

- **修复｜设置入口的调节滑杆图标偏小**：会话头部设置按钮改用 20px 的官方 `IconSlidersTwoOutlineRegular`，保持 28×28 点击热区、位置与原生按钮 / Tooltip 行为不变。提交 `00a9dc1`。
- **English**: **Fix — settings sliders icon looked too small.** Enlarged the official `IconSlidersTwoOutlineRegular` in the chat-header settings button to 20px while keeping the 28×28 hit target, position, and native button/Tooltip behavior unchanged. Commit `00a9dc1`.

## 文档与展示 / Documentation & artwork

- 更新中英文 README、横幅与界面长图，加入子智能体实时步骤、悬停恢复原名、应用名扫光等新特性展示；同步新版本号与真实图片尺寸。
- Updated both READMEs, banners, and interface posters to showcase live subagent steps, hover restoration, and app-name shimmer, with refreshed version labels and real image dimensions.
- 保留英文 README、npm 下载历史图表与自动刷新工作流（`1267443`）以及离线渲染说明；这些文档改动不单独增加运行时补丁版本。
- Kept the English README, the npm download-history chart and scheduled refresh workflow (`1267443`), and the offline rendering guide. These documentation changes do not add runtime patch versions.

[2.6.9]: https://github.com/moyuer233/dsh-ui-enhance/commit/d9f6a61
[2.6.8]: https://github.com/moyuer233/dsh-ui-enhance/commit/64a5f2b
[2.6.7]: https://github.com/moyuer233/dsh-ui-enhance/commit/4e985dd
[2.6.6]: https://github.com/moyuer233/dsh-ui-enhance/commit/cd94afb
[2.6.5]: https://github.com/moyuer233/dsh-ui-enhance/commit/1ceb0dc
[2.6.4]: https://github.com/moyuer233/dsh-ui-enhance/commit/8f0f4cb
[2.6.3]: https://github.com/moyuer233/dsh-ui-enhance/commit/2bd96b8
[2.6.2]: https://github.com/moyuer233/dsh-ui-enhance/commit/00a9dc1
