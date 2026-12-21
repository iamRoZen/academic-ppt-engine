# Academic PPT Engine（学术 PPT 引擎）· v2.1

[English](README.md) | [简体中文](README.zh-CN.md)

一套面向**文献精读、论文复现和阶段进展**的前端到 PowerPoint 引擎：用 HTML/CSS/JS 手写幻灯片，Chromium 排版，输出**交互式 HTML 主讲版 + 可编辑 PPTX + 矢量 PDF**。它不把圆角卡片换成另一种文本框；它把页序、实验解释、原图标注和编辑版式当作同一个问题。

## v2 的核心变化

- **阅读顺序回到论文**：封面清晰原页 → 期刊/版本 → 标题 → 作者团队 → 背景与前作 → 摘要原文 → 全译 → 原文正文章节/主图按原顺序。默认不在开头先甩结果。
- **精读包可直接交接**：新增 `schemas/paper-handoff.schema.json`、`references/handoff.md`、`tools/audit_handoff.mjs`。交接记录原文章节、作者/单位/贡献、摘要全文、术语首次解释处、逐图实验链、图上标注与材料阅读状态。可由论文或已有精读 dossier 整理。
- **摘要完整**：默认“摘要原文”一页 + “摘要中译”一页；标题只写这两个词，不压缩成结论摘要，不做关键词标签。术语随文解释。
- **每张图先有实验再看结果**：`experiment` 字段迫使作者交代为什么做、样本/条件、怎么做、测什么、对照；`annotatedFigure()` 在原图上叠红框、箭头、数字，旁栏同号讲读数/解释/边界。
- **朱砂红异色重点**：大段正文里的关键结果、数字、限定用 `b/strong` 朱砂红加粗，不靠墨蓝里只加粗；`audit_design` 验证可见强调实算颜色。摘要原文/中译尤其依赖这种远距离可读的对比。
- **连续滚动阅读＋全局可折叠目录**：封面不放目录。交互 HTML 把内页排在连续文档流并向视口中线吸附，只保留一个左侧 sticky 目录，随滚动切当前章/子项；当前项在独立滚动的长目录里平滑居中，到顶贴顶、到底贴底。PPTX/PDF 是内页静态目录（封面无目录），PPTX 保留透明命中形状的内部跳转机制；折叠/滚动只属 HTML。
- **反卡片墙的版式语法**：`cover / colophon / title-anatomy / author-byline / background-essay / abstract-verbatim / abstract-translation / figure-experiment / figure-results / progress-ledger…`，靠字体、留白、非对称网格与原图批注，不靠等宽三栏、横线小注和矩形框。
- **只汇报做过的事**：复现/周报默认不画未执行路线；它们只占一句缺口。技术落地要求真正找到/打开/运行产品、代码、数据、专利并留下证据。
- **更强的真实验收**：保留布局/输出检查，新增设计审计、handoff 审计、交互浏览器回归；文档记录了 Chromium 到桌面 PowerPoint 之间真正踩过的换行、上标间距、超链接样式等问题。

## 展示

`showcase/` 保留引擎 **v1** 的 45 页论文分析示例作为历史成品（696 个原生文本框、45 页矢量 PDF）。它证明了 hybrid 编辑与导出链路，不代表 v2 的编辑语法。

v2.1 的设计与内容实验是本地 9 页 CGM 精读样张：真实原文题头、期刊/版本、标题、作者 byline、背景、完整摘要原文/中译（红字异色重点）、Fig.1a 研究设计标注、Fig.1b 结果标注；含连续阅读HTML、可编辑PPTX、矢量PDF与浏览器/桌面PowerPoint测试。v2 starter 另行完成 3 页 smoke。

## 快速开始

要求 Node.js 20+、npm、Chromium/Chrome（`CHROME_PATH` 可指定）；Python 审计依赖 `python-pptx`、`PyMuPDF`。

```bash
git clone https://github.com/OWNER/academic-ppt-engine.git
cd academic-ppt-engine

node scripts/new_deck.mjs ../my-talk
cd ../my-talk
npm install

# 编辑 src/config.mjs, src/outline.mjs, src/slides.mjs, src/notes.mjs, assets/
# 如走文献精读，先在项目根写 handoff.json（从原文/精读包整理）
node tools/audit_handoff.mjs . --strict

npm run build       # dist/deck.html（交互折叠目录） + dist/deck_print.html
npm run render      # Chromium -> _preview/png/sNN.png
npm run pdf         # 矢量 deck-output.pdf
npm run pptx        # 可编辑 deck-output.pptx，含 notes 与内部导航

node tools/audit_layout.mjs .
node tools/audit_design.mjs .
node tools/audit_interactive.mjs .
python tools/audit_outputs.py . --base deck-output
```

## 引擎

```text
src/slides*.mjs / src/outline.mjs -> HTML/CSS + KaTeX -> Chromium
                                                     |-- 交互 HTML（章折叠、跳页）
                                                     |-- print -> 矢量 PDF
                                                     |-- 隐藏普通文字 -> 视觉底层 PNG
                                                     `-- 语义块 + PptxGenJS -> 原生文本框 + notes + PPT 内链
```

普通标题、整段正文、图注、标签为一个语义文本框；原图、红框/箭头、校徽、线和 KaTeX 在视觉底层。原生可编辑范围与限制写入每个项目 README。超链接命中层是透明形状，不改链接文字颜色/下划线。更多见 `references/engine-guide.md`、`design-and-layout.md`、`handoff.md`、`qa-playbook.md`。

## 使用 Skill

仓库根即 skill（`SKILL.md`、`agents/`、`assets/starter/`、`references/`、`schemas/`、`scripts/`）。放到 skills 目录后调用 `$academic-ppt-engine`。

| 模式 | 目标 |
|---|---|
| 单篇论文 / 已有精读包 | 按原文顺序做文献精读；完整摘要、作者团队、实验先于结果、原图标注、随文术语；默认不写计划 |
| 论文复现 / 技术落地 | 只报告实际做过的输入、操作、产物、对照、偏差与缺口；未执行不伪装 |
| 多 Session 周报 | 已完成、证据、决策、阻塞、下一步；每项回链产物 |

只有题录/摘要时，先补全文/精读产生 handoff；不会直接从关键词编 40 页。精读包与 PPT 通过 `handoff.json` 交接，原始顺序和事实来源可审计。

## 校徽与许可

默认复旦/上医示例；替换学校只用官方 VI/母版素材，规则见 `references/branding-and-themes.md`。代码与文档 MIT；学校名称、校徽及论文原图不在 MIT 授权内，权利归各自机构/作者。
