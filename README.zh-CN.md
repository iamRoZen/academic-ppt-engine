# Academic PPT Engine（学术 PPT 引擎）

[English](README.md) | [简体中文](README.zh-CN.md)

一套面向学术汇报的**前端到 PowerPoint 引擎**：用 HTML/CSS/JS 手写幻灯片，交给 Chromium 排版，同时导出**可编辑 PPTX** 与**矢量 PDF**。

它起源于一份 45 页的论文精读汇报，后来整理成可复用的 Skill，适用于组会文献汇报、论文复现报告和多 Session 周报/进展汇报。

## 它有什么特点

- **不用 python-pptx 排页面。** 幻灯片是真正的 HTML/CSS，公式用 KaTeX，Chromium 是排版引擎。
- **可编辑的 PPTX，不是整页截图拼出来的。** 标题、段落、图注、标签都会写成原生 PowerPoint 文本框——每个语义块一个框，保留自动换行、对齐、行距、段内换行和行内富文本。公式、论文原图、线条、校徽留在栅格化视觉底层。
- **矢量 PDF。** 同一份 HTML 直接打印，文字和公式可检索。
- **学术汇报默认风格。** 蓝横幅 + 白底、克制的编辑排版、第一页原文截图直立放大、论文原图按 panel 裁切、每个数字写清统计量口径。
- **内容工作流内置在 Skill 里。** 前作与后续文献旅程、“本文相关材料”与“本文使用的材料”、补充材料清点，以及复现优先的下一步框架。
- **可替换的学校标识。** 默认附带复旦大学 / 复旦大学上海医学院示例；在 `src/config.mjs` 里可以换成任意学校的官方校徽组合或单徽。
- **自带验收。** 检查横幅/校徽/页脚碰撞、原生文本框、备注、页数与禁用句式。

## 成品展示

一份完全用这套引擎制作的 45 页论文精读汇报：

- [可编辑 PPTX](showcase/cgm-ml-paper-report.pptx)：45 页、696 个原生文本框、每页带口述备注
- [矢量 PDF](showcase/cgm-ml-paper-report.pdf)：45 页
- [六页速览](showcase/preview-grid.jpg)

![六页速览](showcase/preview-grid.jpg)

示例论文为 Metwally 等，*Nature Biomedical Engineering* 2025;9(8):1222–1239，DOI [10.1038/s41551-024-01311-6](https://doi.org/10.1038/s41551-024-01311-6)。示例里的汇报人信息已脱敏为占位内容。论文图片归原作者所有，按该文 CC BY 4.0 协议使用。

## 快速开始

环境要求：Node.js 20+、npm，以及可用的 Chromium/Chrome。Playwright 会自动查找浏览器；如果安装在别处，设置 `CHROME_PATH`。

```bash
git clone https://github.com/iamRoZen/academic-ppt-engine.git
cd academic-ppt-engine

node scripts/new_deck.mjs ../my-talk
cd ../my-talk
npm install

# 替换 src/slides.mjs、src/notes.mjs、assets/ 和 src/config.mjs
npm run build       # HTML -> dist/deck.html + deck_print.html
npm run render      # Chromium -> _preview/png/s01.png ...
npm run pdf         # 矢量 deck-output.pdf
npm run pptx        # 可编辑 deck-output.pptx，含逐页备注

node tools/audit_layout.mjs .
python tools/audit_outputs.py . --base deck-output
```

可选的 Python 审计依赖：`python-pptx` 和 `PyMuPDF`。

## PPTX 是怎么生成的

```text
src/slides*.mjs  ->  HTML/CSS + KaTeX  ->  Chromium
                                           |-- 打印 -> 矢量 PDF
                                           |-- 隐藏普通文字 -> 视觉底层 PNG
                                           `-- DOM 语义块 + PptxGenJS -> 原生文本框 + 备注
```

每个标题、正文段落、图注和标签都能在 PowerPoint 内直接修改。KaTeX 公式、论文原图/表格、线条与校徽仍在图片层；需要改这些内容时，修改 HTML 源并重新构建。更多细节见 [引擎结构说明](references/engine-guide.md)。

## 作为 Skill 使用

仓库根目录本身就是一个 Skill（`SKILL.md` + `agents/`、`assets/`、`references/`、`scripts/`）。把它复制或克隆到你的 skills 目录后，用 **`$academic-ppt-engine`** 调用；也可以直接使用 starter 脚手架。

Skill 支持三种内容模式：

| 模式 | 重点 |
|---|---|
| 单篇论文组会汇报 | 研究问题 → 设计 → 图表与统计 → 文献旅程 → 材料与复现 |
| 论文复现报告 | 原始结果 vs 复现结果、偏差、环境、失败记录、成本 |
| 多 Session 周报 | 已完成工作、证据、决策、阻塞、下一步 |

如果只给一篇论文，Skill 会先做材料筛选与论文精读，不会从摘要直接跳到幻灯片；论文汇报的默认下一步是**怎么复现**，不会主动替你设计新实验。

## 仓库结构

```text
SKILL.md                  给 Agent 的工作流与硬性规则
agents/openai.yaml        Skill 界面元数据
assets/starter/           可直接运行的 HTML -> PPTX/PDF 引擎模板
references/               写作、文献旅程、材料与复现、版式、校徽、测试文档
scripts/new_deck.mjs      创建新的 deck 项目
scripts/audit_layout.mjs  Chromium 排版审计
scripts/audit_outputs.py  PPTX/PDF/备注审计
showcase/                 45 页成品示例
```

## 测试

- `scripts/audit_layout.mjs`：检查每页是否有可见的品牌横幅、校徽、标题溢出、白底、文字压页脚、出画布。
- `scripts/audit_outputs.py`：检查页数、原生文本框、备注，以及 PPTX/PDF 中的禁用句式计数。
- starter 已在隔离目录做过端到端冒烟测试；showcase 通过两项审计。

## 许可与标识

代码与文档使用 [MIT License](LICENSE)。学校名称、校徽以及示例论文中的图片不在 MIT 授权范围内，权利归各自机构/作者所有。请把示例品牌替换为你所在机构的官方素材。
