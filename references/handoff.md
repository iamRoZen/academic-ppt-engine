# 精读包 → PPT 的结构化交接（handoff v1）

精读包面向“学懂整篇论文”，PPT 面向“按原文顺序讲懂一场”。两者共享事实底稿，顺序和粒度不同。**PPT Agent 不得把精读包目录或“先给结论”的总览直接当作页序；应从 `handoff.json` 重建原文骨架。**

## 1. 最小流程

1. 读 `dossier/`：原文 PDF、补充材料、逐段原文/翻译/解释、逐图表卡、实验设计、术语、来源账本。没有现成包时按 `paper-intake.md` 产出；不要拿题录 CSV 代替。
2. 写 `handoff.json`（schema：`schemas/paper-handoff.schema.json`）。
3. `node tools/audit_handoff.mjs . --strict`，处理 error，逐条解释 warning。
4. 写 `src/outline.mjs`：章节树对应 handoff 的 front matter + 原文 sections；子项页码即点击目标。
5. 按页面语法写 `src/slides.mjs`；每张图用 `annotatedFigure()`，`marks` 与右/下栏解释共用编号。
6. 导出并用 `tools/audit_*.mjs` 验收。

## 2. 必填与来源

- `paper.title`, `journal.*`, `abstract.*`：必须来自原文/出版社页；预印本标 `version:"preprint"`，不要把作者自报录用写成已核验。
- `authors[]`：按原文顺序。`roles` 来自 Author Contributions，找不到就空并警告，不凭作者位次推断贡献。`equal_contribution` 照原文（共同一作与共同通讯各有标记，不能混）。`affiliations[]` 用原文上标对应；`city/country` 尽量补。中国团队补核实过的 `name_zh`，单列医院与城市；无法核实则省略并在备注说明，绝不音译猜名。
- `abstract.verbatim_paragraphs`：从正式 PDF 抽原文，核掉换行连字符；按逻辑段落拆成数组。`translation_paragraphs`：完整忠实翻译，与原文段落对齐。两者缺一都会在审计中提示。不做“压缩摘要”。
- `sections[]`：原文所有标题按出现顺序扁平化，`order` 严格递增、`level` 表层级。正文是 Methods-first 还是 Results-first 照原文，不拿汇报习惯改。
- `figures[]`：主文图/表按首次正文引用顺序。每张给：
  - `asset`（相对项目根的裁切图）与原图 `source_locator`；
  - `original_caption`（可局部节选但不得改数）；
  - `panels[]`（若拆子图，每 panel 的 id/asset/what_it_plots）；
  - `experiment{question,why,method,measure,controls?}`：从 Methods + 该 Results 段落还原“为什么做—怎么做—怎么读”；
  - `annotations[]`：`n,x,y,meaning`，可选 `rect`/leader；坐标为显示图的百分比；
  - `observations[]`：先写图中可见的轴、分组、方向、数值；`author_claim` 与 `our_interpretation` 分开；`boundary[]` 写设计/测量/外推限制。
- `terms[]`：`term`、必要时 `full_name`、大白话 `definition`、首次出现 `first_seen`、在哪些 `explain_at` 页首次需要。PPT 把这些解释放到对应段/图旁，不先堆三页术语表。
- `materials.related[]`：本文相关材料（原文、补充、数据/代码、注册、审稿文件等）；`read_status` 如实。`what_it_adds` 必须写读过之后知道的**具体内容**，不能填“补充材料”。`materials.used[]`：本文实际消耗的数据/代码/试剂/设备/量表等，写公开性/申请与缺口。
- `literature_context[]`：前作、同团队工作、方法来源、后续证据。`what_was_read` 写明全文/摘要/数据哪部分；`connection` 写它如何支撑、对照或改变本文问题。不要只列标题、DOI；没读的标 metadata_only，最多进来源附录。
- 可选 `execution` 证据：如果复现汇报，另存运行命令、commit/环境、原始输出、对照数值、日志、失败记录；`reproduction_plan` 不能冒充结果。

## 3. 从 handoff 到页面

| handoff 字段 | 默认页 / 用途 |
|---|---|
| title + journal | 封面原页、论文与期刊/版本页（标题分析可紧跟） |
| authors + affiliations + roles | 作者团队 byline 页；中国团队核实中文名、机构、城市 |
| literature_context + background | 研究背景：先提问/机制/前作，再进入本文 |
| abstract 原文/译文 | 两页完整呈现，标题只用“摘要原文/摘要中译” |
| sections + figures[].experiment | 保持原文顺序；每张主图先实验再结果；先大图＋标注再边界 |
| terms | 内联首次解释处；仅附录放可选速查表 |
| materials + 执行证据 | 放结论后作为证据/复现报告；未执行计划不占正文 |
| — | 附录：原始大表、扩展图、参考文献、已读材料账本 |

## 4. 审计的边界

`audit_handoff` 校验结构、顺序、路径与阅读状态，不能证明数据解释正确。仍然需要逐项回原文核对数字、图例和限定词。`metadata_only` 的外部材料不能用于解释性正文；`read_status:"fulltext_read"` 之外别写“全文作者指出”。任何从图上目测的数值写“约/据图估计”，不伪装成表格数据。
