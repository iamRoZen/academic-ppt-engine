# 引擎结构与改动指南

## 1. 文件职责（scaffold 后的项目）

```text
<target>/
  package.json              katex + playwright-core + pptxgenjs
  src/config.mjs            品牌：横幅色、校徽位置/顺序、默认页脚
  src/style.css             全部手写版式与颜色 tokens（1600×900）
  src/lib.mjs               slide()/foot()/tex()/img()/fig()/A/O 辅助
  src/slides.mjs            builders 数组（可拆成 slides_*.mjs 后汇总）
  src/notes.mjs             与 builders 一一对应的口述备注
  src/build.mjs             HTML 生成：dist/deck.html + deck_print.html
  src/render.mjs            Chromium 逐页 2× PNG → _preview/png
  src/export.mjs            Chromium 打印矢量 PDF（image-only PPTX 分支已停用）
  src/export_editable.mjs   段落级原生文本框 PPTX
  assets/media/             校徽、原文首页截图等
  assets/panels/            原图拆 panel 裁图
  assets/orig/              原始图/补充图/表格大图
  tools/audit_layout.mjs    scaffold 自动复制的排版审计
  tools/audit_outputs.py    scaffold 自动复制的 PPTX/PDF/备注审计
```

## 2. 内容编辑

- `src/slides.mjs` 导出 `builders = [fn1, fn2, ...]`；顺序即最终页号。每个函数 `return slide(...)`；`slide` 自动编号。
- 普通页：`<div class="inner"><div class="kicker">…</div><h2 class="headline sm">标题</h2><p class="lead">…</p> …绝对定位内容…</div>`。h2 自动抬进横幅，不在正文占空间；`.inner` 顶部留 128px。长标题改短，不要靠缩字号硬塞。
- 强观点/章节页：`slide(n, 'statement', body, footOpts, '横幅标题')` 显式给 bannerTitle；白底墨蓝/朱砂大字，不用深色通栏。
- `notes.mjs` 是 `{1:'…',2:'…'}`；最终页数必须与 builders 数量一致。备注写口述稿：讲清每页要说的因果/口径/过渡，不堆术语。
- `tex(expr,{display:true,size:27})` 排 KaTeX；`img('assets/panels/x.png',{w:900})`；`fig(...)` 图注。原始图路径以 `dist/` 为根（build 会复制 assets）。

## 3. 构建与导出

```bash
npm install
npm run build          # node src/build.mjs
npm run render         # node src/render.mjs [--only 1,2,3] [--out _preview/png]
npm run pdf            # node src/export.mjs --mode pdf [--base name]
npm run pptx           # node src/export_editable.mjs [--base name]
node tools/audit_layout.mjs .
python tools/audit_outputs.py . --base deck-output
```

- `render.mjs` 输出 `_preview/png/sNN.png` 3200×1800；用于目检与备用。它也会打印 overflow 警告；KaTeX 的 MathML 内部节点与故意探出横幅的校徽可能是假阳性，以视觉与 `audit_layout` 为准。
- `export.mjs` 默认只打印 PDF（1600×900 CSS 页，矢量文字/公式可搜）。传 `--base final-name` 可改输出名。旧 image-only 分支不再使用。
- `export_editable.mjs`：启动 Chromium → 读取每页 DOM → 语义块提取 → 隐藏普通文字截 `_preview/editable_bg/sNN.png` → PptxGenJS 写 PPTX + notes。`--only` 仅调试提取不写整包；正式输出不带 `--only`。

## 4. 段落级原生文本框导出（核心不变量）

1. **语义块边界**：普通块级元素/弹性或网格项目/`.banner-title` 特殊整体。一个标题、一段正文、一个图注、一个标签各一个框；不要把每行拆框。列表用 `<br>` 的项仍可在一个框内多段。
2. **runs**：按文本节点计算样式（字体、字号、颜色、粗斜体、字距、上下标、下划线），相邻同样式合并更好；inline 元素的 CSS margin-left/right 在富文本中不会自动成空隙，需补空格/NBSP（starter 已处理）。
3. **隐藏文字**：只把已提取的普通文字设透明；`.katex` 保留为图像层；混合正文+KaTeX 的块整块保留 raster 并标 `data-native-skip`，不重复叠字。
4. **换行**：`<br>` 用上一 run `breakLine:true`，不要把 `\n` 当 run 文本重复断行。段落宽度用原块 content box，Office 字体 advance 略宽：单行标题/标签/图注/页脚给足不可见框宽余量；长段给约 2% 余量；居中/右对齐向两侧/左侧扩展以保持对齐。
5. **行距/对齐**：`lineSpacing` 用 CSS lineHeight×0.6 pt；`align` left/center/right/justify；y 取首行字形 top 而不是块含半行距的 top。 
6. **视觉底层**：每页仍是一张背景图（图/线/底色/公式/校徽）；这是 hybrid 可编辑，不是全原生矢量。README 必须如实说明。
7. **PPTX 验收**：用 python-pptx 数原生文本框，整份几十到几百个语义框合理；若每页框数等于视觉行数、或每页只有1个图片框，说明退化了。再用 LibreOffice 渲染密集页确认。

## 5. 常见改动

- 改校名/校徽：`src/config.mjs` + 替换 `assets/media/` 官方素材；必要时改 `style.css` 主题 tokens。
- 加一种页面：在 slides 模块写 builder，先在 Chromium 看 `sNN.png`，跑 layout audit；若文字块特殊，检查 paragraph 导出对齐。
- 图表新图：裁图后放入 assets/panels；不要用 HTML 重绘数据图冒充原图。新增 KaTeX 公式直接 `tex()`。
- PDF 文件被预览器锁定：`node src/export.mjs --mode pdf --base <新名>`；README 写清新文件为最终，旧 PDF 作废。不要把旧锁文件删改到失败仍反复重试。
- 依赖路径：`src/browser.mjs` 的 `findChromium()` 优先用环境 `CHROME_PATH`，否则自动发现 Playwright 缓存中的 Chrome/Chromium/headless-shell。若本机没有浏览器，安装 Playwright Chromium 或显式设置 `CHROME_PATH`。`audit_outputs.py` 需 python-pptx、PyMuPDF。

## 6. 为什么用 hybrid

纯 python-pptx 很难复刻手写 CSS 的精细排版；整页图片又不可编辑。当前方案用 Chromium 保真排版，再把普通文字按语义块写回原生 PowerPoint 文本框，兼顾视觉质量与可编辑性。公式/原图等 raster 是明确折衷，交付时说明。
