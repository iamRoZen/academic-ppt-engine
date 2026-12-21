# 引擎结构与扩展指南（v2）

## 1. 项目结构

```text
<target>/
  package.json / package-lock.json
  handoff.json               结构化论文交接（从精读包整理）
  src/config.mjs             BRANDING / DEFAULT_FOOTER / DECK_TITLE
  src/outline.mjs            OUTLINE 章节树 → rail + 交互折叠/跳页 + PPT 内链
  src/style.css              v2 编辑系统：rail、正文安全区、annotatedFigure、reading-rail
  src/lib.mjs                slide()/foot()/tex()/img()/fig()/A/O；meta.archetype
  src/figures.mjs            annotatedFigure() 红框/箭头/编号
  src/slides.mjs             builders；可拆 slides_*.mjs 汇总
  src/notes.mjs              {1:'口述稿',…} 与 builders 一一对应
  src/build.mjs              生成 dist/deck.html（交互）与 deck_print.html（静态）
  src/render.mjs             Chromium 逐页 2× PNG → _preview/png
  src/export.mjs             Chromium 打印矢量 PDF（另有已弃用的 image-only 分支）
  src/export_editable.mjs    每语义块一个原生文本框的 hybrid PPTX
  tools/audit_handoff.mjs    结构化交接完整性
  tools/audit_layout.mjs     页框/溢出/页脚重叠
  tools/audit_design.mjs     卡片/三栏脚手架/同版式连用/字号/文本密度
  tools/audit_outputs.py     PPTX/PDF/notes/禁用词
  assets/media/              校徽、清晰原首页、原图、panel 裁图
```

## 2. slide() 与页面语法

`slide(n, cls, body, footOpts={}, bannerTitle=null, meta={})`

- n 实为忽略的占位；最终页号由 builders 顺序决定。
- body 内 `<h2 class="headline sm">` 指定时自动移入蓝横幅；无论是否同时传 `bannerTitle`，页内 h2 都移除，避免重复。body 不再留大标题字号碰撞。
- `meta.archetype` 用于样式审计，如 `cover/colophon/title-anatomy/author-byline/background-essay/abstract-verbatim/abstract-translation/figure-experiment/figure-results/progress-ledger`。不要所有页都用默认 `prose`；按实际语法声明。
- `.inner` 已按 rail 对齐：`padding:64px 82px 74px 260px`，加 `.has-banner` 顶144px。内容绝对定位的 left 从 260 起、right 限 1518。原起点 92 的旧模板需重排，不要混用。

## 3. outline.mjs 与交互

```js
export const OUTLINE = [
  {id:'open',num:'00',label:'开卷',children:[{label:'封面',slide:1}]},
  {id:'results',num:'04',label:'方法与结果',children:[
    {label:'研究设计 1a',slide:8},{label:'血糖曲线 1b',slide:9},
  ]},
];
```

- 标签保持短（约 ≤8 汉字/数字），否则 rail 17px 会折成两行。章、子项顺序与幻灯片顺序一致；子项 `slide` 为1-based。
- `build.mjs` 只在第2页起注入静态 `chapter-rail` 快照，封面 `rawSlides[0]` 不注入。`dist/deck.html` 把封面放 `#cover-wrap`、内页放 `#reader > #outline-global + #stage`，正常模式隐藏内嵌 rail，仅显示一个全局 sticky `#outline-global`；所有内页在文档流中连续滚动、当前卡片居中吸附。JS `measureActive()` 按视口中线找当前页，`setActive()` 同步高亮章/子项、展开状态、进度、hash、title，`centerActive()` 让当前子项在 `.outline-scroll` 居中并 clamp 顶端/底端。封面 active 时 body 加 `is-cover-active` 隐藏全局 rail。点击章切换 `is-collapsed/aria-expanded`，点子项调用 `go(slide)`；←/→/Home/End 等在按钮/链接焦点下继续有效。状态本次页面内存保留。
- `?render=1&slide=NN` runtime 会移除 `reading-deck` 类并加 `render`：单页激活、内嵌静态 rail 可见（封面无 rail），全局 rail 隐藏。`deck_print.html` 是全部内页静态 rail 的打印版，用于 PNG/PDF/PPTX。
- `export_editable.mjs` 把子项锚文字写为 native text box 并附 `hyperlink:{slide:n, tooltip}`，PowerPoint 内可点击跳到对应页；章按钮没有折叠动作。**折叠只在交互 HTML。**
- 新 deck 的章节必须改 `outline.mjs`；不要保留 smoke 示例。

## 4. annotatedFigure()

```js
import {annotatedFigure} from './figures.mjs';
annotatedFigure({
  src:'assets/media/fig1b.png', alt:'原文 Fig.1b', width:920,height:499,
  style:'position:absolute;left:260px;top:269px;',
  marks:[{n:'1',x:54.5,y:9.3,rect:{x:53.2,y:7.1,w:9.8,h:19.7},
          leader:{x1:..,y1:..,x2:..,y2:..},tone:'red'}],
  caption:'<b>原文 Fig. 1b</b> · …'
});
```

- x/y/rect 是相对显示图的百分比（0–100）；`leader` 为像素坐标，从徽标附近到目标。先按截图测坐标，再渲染看框/箭头是否遮挡数据或标签。
- tone：`red/teal/gold/navy`。整份 deck 建议全用红框红标，颜色留给数据本身；同图最多 3–4 个主要标注，避免图层污染。
- 标注层 `.fig-overlay[data-visual-text]`：`export_editable` 在提取文本与隐藏文字两处跳过它，留 raster；PDF 矢量；图注/旁栏是正常文本。
- 图像必须保持比例（width/height 用原图比例，允许1px取整）；主体不可裁掉坐标/轴题/验证标签。为底部三注留白的公式：图 top+height+caption≈ ≤700，注 top≈700，三行内 ≤838。
- 右栏 `.reading-rail.compact` 正文20px/标题23px/项间距14px；常规 `.reading-rail` 适合短栏；不要压到页脚。

## 5. 文本语义块导出（保留并增强）

- 一个标题/段落/图注/标签 → 一个原生文本框；不按视觉行拆。列表各项/表格单元按语义。
- `data-visual-text` 内文字不成为 native；普通文字透明后截图作为视觉底层。
- 富文本 runs（粗/斜/色/上下标/字距/段内换行）保留；混有 KaTeX 的块整块留 raster。
- 内部导航：仅 `[data-slide-link]` 的 run 带 PptxGenJS `hyperlink:{slide:n}`；注意 PowerPoint 可能按主题显示链接色/下划线，排版验收看实际 Office。导航文本仍需原生可用。
- 单行文字框宽给 slack 防 Office 字体推进换行；长段给约2%余量。新 CSS 的 meta-label 16px、sup/sub 小字号会成 run，不应被 design audit 当正文失败。
- `notes.mjs` 同步进 PPTX notes；`export.mjs --mode notes` 可写讲稿 md。文案审计扫描 AI 元话语（“先说/先看/先给结论/首先/接下来我们来看”等）与禁用对举；`audit_design` 扫描可见 `b/strong` 是否呈模板红色。`export_editable` 里颜色照旧写入原生 runs。

## 6. 构建与审计顺序

```powershell
node src/build.mjs
node src/render.mjs [--only 4,8]
node src/export.mjs --mode pdf --base output-name
node src/export_editable.mjs --base output-name
node tools/audit_handoff.mjs . --strict
node tools/audit_layout.mjs .
node tools/audit_design.mjs .
python tools/audit_outputs.py . --base output-name
```

- `audit_layout` 会检查文字与页脚重叠；它不把校徽故意探出横幅顶部当错，render 的 IMG OVERFLOW 提示常是校徽假阳性，以 audit_layout 为准；正文/右栏底部溢出会失败。
- `audit_design` 读 render=1 的 DOM。`cards`：圆角/投影/填充边框的大容器=0；`ruleBoxes`：只用单边线做块的大元素（尽量0）；`triples`：等宽三列容器，整份 ≤ max(1,40%)；同一 archetype 连5页失败；正文<15.5px失败（sup/sub、rail/footer等排除）；非摘要>1450非空字符硬失败，>1150警告。它是结构底线，不评判审美。
- `audit_outputs` 仍查页数/原生框/视觉层/notes/禁用对举与元话语；内页目录含有 CONTENTS 而无内部跳转形状会失败。封面无目录无需链接。另人工看全部页/最终PPTX和交互实际滚动。

## 7. 常见扩展

- 新组件先加 `style.css` 语义类，在 `slides.mjs` 写 builder；不要复制圆角卡片内联样式。导出若新组件含装饰伪元素，确保只出现在视觉底层即可（普通文字仍在边界内）。
- 修改 v2 starter 后重跑 smoke：新目录 scaffold → npm install → build/render/pdf/pptx → audit_handoff(可跳过无handoff demo)/layout/design/outputs。
- 作图：外部资产放 `assets/media`；重绘数据图标“据原文数据绘制”；原图与标注截图放 README 说明。引用原论文页码/图号。
- 旧 v1 项目不会自动迁移；新任务 scaffold v2。需要迁移时优先重建版式骨架，不要直接把旧内联卡片样式套进 rail。
