---
name: academic-deck-engine
description: 用自研 HTML/CSS/JS → Chromium → PptxGenJS 引擎制作可编辑学术 PPTX 与矢量 PDF，适用于单篇论文组会汇报、论文复现报告、多 Session 周报/进展汇报；含文献旅程、本文相关材料与本文使用材料、复现路线、学术写作规范、可配置校徽模板和排版/交付测试。不用于按题目排列组合选题，也不替代论文精读本身。
---

# Academic Deck Engine

把已有文献理解或工作记录变成一场能讲、能改、能验收的学术汇报。最终同时交付 **可编辑 PPTX** 与 **矢量 PDF**，两者来自同一套手写 HTML/CSS/JS 版式。设计质量按真实成品要求：蓝横幅白底、克制的学术编辑排版、原始图拆 panel、段落级原生文本框。

## 先判断输入处在哪一步

| 输入 | 本 skill 的动作 |
|---|---|
| 只有选题/关键词 | 不做选题筛选；请用户提供目标论文或完成选题后的候选清单。 |
| 只有一篇论文 | **先筛选材料并做论文精读**，再做 PPT。不要凭摘要直接写完整汇报。可按需使用 `paper-guided-read`；产出精读 dossier 后再进入下面的内容计划。 |
| 已有论文精读笔记/复现资料包 | 直接做 PPT；先核对笔记/数据/图的来源、页码、版本与缺口，再规划。 |
| 多个 Session 的工作记录 | 做周报/进展汇报。先按时间线抽取已完成、证据、决策、阻塞、下一步，再组稿。 |
| 已有草稿 PPT/HTML | 判断是内容问题、版式问题还是导出问题，保留有效内容，做最小必要修改。 |

内容模式、章节骨架与取材优先级见 [references/content-modes.md](references/content-modes.md)。单篇论文如果只有原文，先读 [references/paper-intake.md](references/paper-intake.md)；其中规定材料筛选、论文精读 dossier 与开工门槛。

## 内容规则（比视觉优先）

1. **论文分析视角，术语原样保留。** 通俗解释只能附加在术语之后，不能把科学术语替换成钥匙、工厂、四道关、切片、武器、考场、成绩单等故事词。写作细则见 [references/writing-style.md](references/writing-style.md)。
2. **每个数字都要说明它是什么参数/统计量。** 写明定义、方向、单位、样本、模型、验证层级；例如 auROC 要说明是排序判别概率，0.84 要说明来自内部交叉验证还是独立测试。不要把血糖曲线下面积 AUC 与性能指标 auROC 混写。
3. **文献旅程要精细。** 单篇论文至少交代：直接前作与领域空白、本文增量、同一团队前后工作、后续引用/复现/争议。只写“后来团队做了某某”不够；每篇要写清它改变了什么、与本文关系、DOI/年份。方法见 [references/literature-journey.md](references/literature-journey.md)。
4. **默认谈复现，不主动设计新实验。** 重点区分 **本文相关材料**（论文、补充材料、source data、报告规范、审稿/修回记录、更正声明等）与 **本文使用的材料**（数据、代码、protocol、试剂/问卷/设备/软件、模型参数、外部数据库）。给可执行的复现步骤、验收指标、环境/时间/数据缺口。只有用户明确要求扩展时才写新研究设想，并标“拟议、尚未执行”。见 [references/materials-and-reproduction.md](references/materials-and-reproduction.md)。
5. **摘要克制。** 默认一页放原文摘要并做简短解读；中文翻译放附录或省略，不单独占一页照读，不把摘要讲成三页。把篇幅留给研究设计、图、统计口径、文献旅程、材料与复现。
6. **讲图必须裁 panel。** 主图按论点拆成单 panel 或同主题小 panel 放大；正文写出看哪里、轴/单位/颜色、能证明什么、不能证明什么。不要用一张缩小的全图配大段泛泛而谈。
7. **作者声称与我们的判断分开。** 原文结论、作者解释、我们的推断/审稿人质疑用不同措辞；未核实的引用标待核，不编造后续文献、DOI、数据或复现结果。
8. **去掉“不是／而是”类对举与问号标题。** 结论用正面陈述。默认禁用：`不是、不只是、不止、并非、而非、不等于、而不是、不靠、而是、？`；确需否定时改为“属于……”“与……有区别”“未达到……”。导出审计会检查。

## 视觉规则

- 默认模板：**深蓝横幅 #072C61 + 纯白正文**，1600×900 CSS 画布。所有页面共用顶部横幅、标题、页脚与页码。主色深海军蓝，关键词朱砂红，辅助深青与赭金；大标题可用华文中宋，正文微软雅黑，数字 Georgia，公式 KaTeX。
- **右上角校徽**：默认复旦大学红色圆形校徽在左、复旦大学上海医学院红色盾形院徽在右，素材已随 starter 提供。替换学校时只用官方 VI/原模板母版素材，保持校徽比例与红/白/反白规范；可选范围与主题见 [references/branding-and-themes.md](references/branding-and-themes.md)。
- **第一页**：原文首页截图**摆正、居中、尽量大**（参考宽约 1380px），不旋转、不加纸夹装饰；下面才放中译题目、作者、卷期、DOI、汇报人日期。
- 版式用直角、细线、留白、清晰网格；避免圆角卡片、重阴影、渐变按钮、Emoji 图标、模板占位符。视觉层级靠字号、字重、色彩与留白。
- 图、公式、表格：原始图从原 PDF/补充材料高清裁切；公式直接排；原表太大时整页横版附录，正文另做精简解读但不改数。
- 排版预算、坐标、字号与常见事故见 [references/design-and-layout.md](references/design-and-layout.md)。必须把标题、正文、图注当作语义段而不是逐行标签。

## 自研引擎：从零起一个 deck

引擎随本 skill 放在 `assets/starter/`。在目标目录执行：

```bash
node scripts/new_deck.mjs <target-folder>
cd <target-folder>
npm install
# 编辑 src/config.mjs（校名/页脚）、src/slides.mjs、src/notes.mjs、assets/
npm run build
npm run render
npm run pdf
npm run pptx
node tools/audit_layout.mjs .
python tools/audit_outputs.py . --base deck-output
```

- 不要用 python-pptx 做版式；它只可用于读取/验收。版式全部在 `src/style.css` 与 `src/slides*.mjs`。
- `slide()` 自动编号并把普通页的 `<h2 class="headline">` 抬进横幅；强观点/章节页可传显式 `bannerTitle`。每个 builder 返回一页，`notes.mjs` 的 key 与最终页号一一对应。
- **PPTX 导出必须是段落级原生文本框**：`export_editable.mjs` 先用 Chromium 截无字视觉底层（原图/底色/线条/KaTeX 留在底层），再按 DOM 语义块给每个标题、整段正文、图注、标签写一个 PptxGenJS 文本框，保留自动换行、对齐、行距、段内换行、粗斜体/颜色 runs。不要退回整页图片，也不要退回一行一个文本框。
- PDF 由 Chromium 直接打印，文字与公式矢量可搜索。PNG 仅作中间渲染，不是最终交付。
- 架构、文件职责、常见改动见 [references/engine-guide.md](references/engine-guide.md)。starter 的 3 页演示只用于冒烟测试，必须替换为真实内容。

## 交付前必须验收

自动化测试只是底线，最终必须人工看成品：

1. `node tools/audit_layout.mjs .`：检查每页横幅/校徽、白底、标题溢出、文字压页脚、元素出画布。退出码必须 0。
2. `python tools/audit_outputs.py . --base deck-output`：检查 PDF/PPTX 页数一致、每页有视觉层与原生文字、备注非空、禁用句式计数为 0。退出码必须 0。
3. 查看全部页面缩略图找节奏与空白；再以原尺寸检查：封面截图、每页横幅标题、最长段落、最密术语页、底部图注/页脚、表格页。不能只看缩略图。
4. 用 LibreOffice/Office 渲染最终 PPTX 的若干密集页（摘要、公式、图注、四栏、表格），确认原生文字与底层对齐、没有换行压页脚。Chromium 通过不等于 PPTX 渲染通过。
5. 交付时给出 PPTX、PDF、讲稿、源目录；说明可编辑范围：普通文字可改；原图、校徽、线条、KaTeX 公式仍在图像底层，改公式/大改版回源重建。不要声称整份 PPT 每个像素都可编辑。

常见翻车与复现步骤见 [references/qa-playbook.md](references/qa-playbook.md)。文件被预览器锁定时用新文件名导出并更新 README，不覆盖正在被占用的 PDF。

## References 导航

- 内容模式与页面骨架：[content-modes.md](references/content-modes.md)
- 只有原文时的材料筛选/精读门槛：[paper-intake.md](references/paper-intake.md)
- 精细文献旅程：[literature-journey.md](references/literature-journey.md)
- 本文相关材料、本文使用材料、复现计划：[materials-and-reproduction.md](references/materials-and-reproduction.md)
- 学术措辞、统计数字、摘要/图表写法：[writing-style.md](references/writing-style.md)
- 版式系统、字号、坐标预算：[design-and-layout.md](references/design-and-layout.md)
- 校徽可选范围、主题与替换规则：[branding-and-themes.md](references/branding-and-themes.md)
- 引擎源码结构、扩展与排错：[engine-guide.md](references/engine-guide.md)
- 测试、事故案例与交付清单：[qa-playbook.md](references/qa-playbook.md)
