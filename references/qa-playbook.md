# 测试、事故案例与交付清单（v2）

## 1. 自动审计

| 工具 | 检查 | 边界 |
|---|---|---|
| `node tools/audit_handoff.mjs . [--strict]` | handoff结构、作者/单位、摘要全文、原文章节与图顺序、实验链字段、术语首次解释位置、资产存在、材料 read_status | 不能证明解释正确；只保证不把未读材料/缺字段伪装完整 |
| `node tools/audit_layout.mjs .` | 每页横幅/校徽/白底、标题不溢出、文字不出画布/不压页脚 | 不判断内容/审美；校徽探出横幅是模板允许 |
| `node tools/audit_design.mjs .` | 封面无rail、内页有rail；卡片/rule-box计数、等宽三列、archetype连用、正文字号、文本密度；可见粗体是否红色 | 底线；合法标注框不算卡片；三列一页可用于流程整体 |
| `python tools/audit_outputs.py . --base X` | PPTX/PDF页数一致、每页原生文本框+视觉底层、notes非空、禁用对举/问号与AI元话语0 | 不检测PPT变形/字体推进；必须Office抽查 |
| `node tools/audit_interactive.mjs .` | 连续滚动、封面无目录且隐藏大纲、全局sticky、滚动更新高亮、跳转/hash、←→/Home、折叠，缩短rail模拟长目录中部居中/底部贴底 | 正常模式；render=1另查静态 |

Demo smoke (v2 starter) 应有：3页、每页rail、90+原生语义框级别、PDF同页、notes3、design/layout/output通过；确切数字以最新运行输出为准。真实项目还要审 `handoff`。

## 2. 必须人工/Office检查

1. 全页 contact sheet 看节奏：连续同版式、字太小、图太小、重复框/横线、每页都结论式大标题等。
2. 原尺寸逐页看首/尾/最长：封面PDF原页清晰度与直立；期刊大字；作者byline是否折3行导致与下方贡献重叠；摘要原文/译文是否读完，底边是否压页脚；读图页三栏注是否过长；图上框/箭头/标号是否盖住曲线/文字/图例；脚注16px以上。
3. 渲染 HTML `?render=1` 通过 ≠ Office。必须用 PowerPoint/LibreOffice 重新渲染最终 PPTX 的关键页：长摘要、作者页、公式、标注图两侧 native 文本与 raster 对齐、旁栏底边。本文 v2 的 P1/P4/P8/P9 都曾在 Chromium inspection 发现并修正布局。
4. 测试交互：运行 `tools/audit_interactive.mjs`，并人工滚轮/触控看连续滚动阅读：封面没有目录；roll到内页全局sticky栏出现；当前章/子项跟随；长目录平滑居中且顶/底 clamp；目录独立滚动不会劫持正文；点击跳转与按钮焦点下键盘。导出PPTX检查每个内页目录子项真实内部跳转（hlinkClick action ppaction://hlinksldjump），封面0。折叠/滚动交互只属HTML，不说PPTX能折叠。
5. 内容审核：逐项回原文；作者贡献、中文名、图例口径、图中读数“约”、n与验证层级。特别查图/正文不一致（例如图例按HbA1c、正文用OGTT2h血糖），在页内标出。
6. README列主文件、可编辑范围、测试数字、样本范围（如9页样张非完整汇报）、未拷入/未做的材料；不要夸大。

## 3. 真事故库（v1→v2）

| 症状 | 根因 | 修正/预防 |
|---|---|---|
| 每页像三栏报告，作者也拆4部门12人卡片；术语三栏 | 旧规则只有字体颜色，没有页面语法；Agent默认用等宽栏目+顶线装内容 | v2 rail+archetype；作者byline横向、贡献行；3列总量限制+audit_design |
| 第2页先甩具体结论/数字，摘要被压成“问题发现证据” | 旧`content-modes`写“按论证顺序、不按页码”；dossier总览先结论；模板鼓励每页主命题 | 文献模式强制原文阅读序；摘用完整原文+全译；结论放证据之后 |
| 期刊名/信息不显眼，封面灰暗网页截图 | 从网页复制截图，信息分栏太碎；封面套话多 | PDF高分辨率重裁清晰题头；刊名巨大、卷期DOI/版本一眼可见；只叫“文献精读” |
| 摘要太少（GlucoAgent只丢原文摘要色块）或太多（拆3页分析） | 无固定下限/上限；“摘要克制”被误读成省掉翻译 | 默认原文1页+全译1页；不强制第三页修辞；完整、可读 |
| 无作者团队页或只有名字 | CSV字段少；旧skill未强制Author Contributions/中文名 | handoff必填authors/roles/affiliations；中国团队核实name_zh；缺则警告不编造 |
| 讲图直接讲结果，不问实验为什么/怎么做 | dossier是结论式摘要、PPT Agent不做实验映射 | handoff每图experiment；页面先实验再读数；Prose notes跟同一链 |
| 图序与原文不同（Fig3a在前、Fig1b在后），图小字密 | 按“论点”重排而非首次引用；没拆panel/标注 | figures.order按原文；视觉大图；编号与reading rail同号；超密拆页 |
| 图与解释需读者自己对照 | 没有图层标注API | annotatedFigure红框/箭头/号码；视觉层保留；读数约估标明 |
| 术语表提前三页，读者仍不懂图中词 | 把术语独立成词汇表而非首次需要处解释 | handoff terms.explain_at；摘要/背景/图旁inline解释；词汇表仅附录 |
| 计划/复现路线占多页，实际没做 | 旧skill要求2–4页材料与复现路线，误把计划当内容 | materials规则重写：默认只报告读过/做过；未做路线不占正文；落地标准=打开/运行/产物 |
| 相关材料只列标题，“文献旅程”空泛 | Agent未读外文，只生成列表 | materials.related写read_status/what_it_adds；literature_context写读哪部分+连接；metadata_only不进解释正文 |
| 出现“组会汇报/关键词/一张实验桌四个人”等AI模板话术 | 模板占位/标题造词 | 去关键词标签与套话；作者页按原文；禁夸张隐喻 |
| 为丰富样式换成圆角框/横条堆 | 把“前端”理解成装饰组件 | 编辑设计靠字体、留白、非对称网格、原图标注；audit_design cards=0/rule boxes提醒 |
| HTML/PDF看似正常，PPTX文本压图/换行 | Chromium与Office字体advance不同；框宽/位置太紧 | 导出留slack，Office重渲；精简文字/给框宽；每版改后重导并查原生文本数 |
| 折叠目录在PPTX点不开/不能折叠 | PPTX是平面，PptxGenJS只支持链接/动作 | HTML提供折叠；PPTX/PDF静态rail、PPTX子项内部链；README说明限制 |

## 4. 真事故补记（v2样张实作）

- 修改`slide()`后仍传显式bannerTitle导致页内h2未移除：已统一总是移除h2；用render查重复大标题。
- 左rail子项标签含`· Fig. 1a`过长→折两行、进度条视觉乱：短标签“研究设计 1a”。
- 作者页横向byline在22.5px折3行与下方贡献重叠：改21.2px、手动两行6+6、贡献下移到348px； affiliations改通栏2行防跨列错乱。
- Fig1a初始宽度1160图底712→caption+三注压footer；改1080×约471 top180，注top696用19.3px，能读且底≤830。红框底边曾横穿原图“Validation at research unit”，把框高延到91%避免盖字。标注坐标必须渲染后检查，不能只看数值。
- Fig1b右栏初版超出900画布至936；用compact（标题23/正文20/项距14）+精简为4行口径核对才过layout audit。一直缩小字号不是办法；先删冗余/Padding。
- design audit碰到15px meta-label与11.5px superscript误报：meta label升到16px；审计只忽略上下标标号，不放宽正文下限。
- 校徽故意超出横幅顶部在render.mjs报`IMG OVERFLOW`是预期；`audit_layout`排除`.template-banner`，如果它报正文才处理。

## 4.1 第二轮反馈事故（v2.1）

- 旧v2只在墨蓝上加粗（`<b>`浏览器默认色被沿用），长段摘要扫读不清：改为`b,strong{color:var(--red)}`，摘要/中译/图中标签/关键数字统一朱砂红；audit_design检查可见粗体颜色。
- 旧v2每张slide都注入rail，封面也有：build不再给封面注入；正常读取时内页静态rail隐藏，只由一个全局sticky目录承载。
- 旧v2一次只显示一页，长稿需逐页切换：HTML改为连续滚动文档流和中心吸附；封面当前时大纲隐藏，内页入画后才显示；render/PPTX/PDF保留逐页静态。
- 旧v2 outline不下滚，长目录到下面看不到当前项：`.outline-scroll`独立滚动，当前项切到中部时平滑居中；到末端scrollTop被clamp在max，首尾项保持可见。
- 旧v2点击按钮/链接后，键盘监听把事件忽略导致←/Home失效：监听取消对a/button的一律拦截，仅空格保留原生按钮/链接语义；回归覆盖焦点停留时。
- 文案中出现“先交代实验”“先看实验”“先给结论”式元话语：样张visible/notes全部改写为直接陈述，`audit_outputs`新增元话语正则（排除“预先/优先/事先/原有/争先”等自然词，保留“升至…后回落”等真实顺序描述）。

## 5. 交付清单

- [ ] `handoff.json` + `dossier/` 或等价来源底稿（可复核）
- [ ] `dist/deck.html` 连续阅读交互主讲版（封面无目录、全局sticky目录、折叠/跳转、长目录居中/贴边）＋ `dist/deck_print.html`
- [ ] `*.pptx`：原生段落/标签框、视觉底层、notes、rail内链；README说明可编辑范围
- [ ] `*.pdf`：同版矢量/可搜文本，页数一致
- [ ] `讲稿.md` / notes：与最终页号一致，按“实验→观察→解释/边界”口述
- [ ] `README.md`：样本范围或完整交付、内容/素材来源、测试数字、运行命令、限制
- [ ] `src/`、`assets/`、`tools/`、`package*.json` 可重建
- [ ] tests output 存档（audit logs），visual contact sheet可选附
