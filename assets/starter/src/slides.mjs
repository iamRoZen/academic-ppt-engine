import { slide } from './lib.mjs';

// Smoke-test deck for the v2 engine. Replace these builders with real, sourced content.
// The builders array order defines slide numbers and speaker-note keys. `meta.archetype`
// records the page grammar used by the design audit.

function demoCover() {
  return slide(1, 'cover', `
    <div style="position:absolute;left:292px;top:166px;width:1180px">
      <div class="eyebrow">文献精读　·　把原文首页截图放在这里</div>
      <div style="margin-top:14px;width:1180px;height:420px;border:1px solid #C9D6E8;display:flex;align-items:center;justify-content:center;background:#fff">
        <div style="text-align:center"><div style="font:700 36px/1.35 var(--sans);color:var(--navy)">原文论文首页截图</div><div style="font:400 23px/1.7 var(--sans);color:var(--muted);margin-top:8px">直立 · 居中 · 尽量大 · 保留刊头与 DOI</div></div>
      </div>
    </div>
    <div style="position:absolute;left:296px;top:628px;width:1180px">
      <div class="title-cn" style="font-size:36px;line-height:1.36">示例论文题目：从连续生理信号预测代谢表型</div>
      <div style="font:400 21px/1.62 var(--sans);color:var(--ink-soft);margin-top:10px">Author A, Author B, Author C, et al.　<i>Journal Name</i>, 2025, 1(1): 1–12.　DOI: 10.0000/example</div>
      <div style="font:500 19px/1.55 var(--sans);color:var(--muted);margin-top:5px">汇报人：姓名　·　20XX 年 XX 月 XX 日</div>
    </div>
  `, { left: '' }, '文献精读｜从连续生理信号预测代谢表型', { archetype: 'cover' });
}

function demoArticle() {
  return slide(2, '', `
    <div class="inner">
      <div class="eyebrow">读图方法 · 实验条件、图上证据与解释边界</div>
      <h2 class="headline sm" style="margin-top:10px">读图页｜一条曲线在回答什么问题</h2>
      <p class="deck-lead" style="margin-top:8px;width:1190px">每张主图先写清实验对象、干预或暴露、测量指标；再用图上的编号把观察与解释连起来。</p>
      <div style="position:absolute;left:260px;top:272px;width:700px">
        <div class="byline" style="font-size:31px">先问实验，再看数据。</div>
        <p style="font:400 26px/1.78 var(--sans);color:var(--ink-soft);margin-top:18px">右栏的三个编号与图内标注一一对应。读者先顺着实验流程找到应该看的位置，再读出方向、单位和比较对象，随后才进入解释。</p>
        <p style="font:400 24px/1.75 var(--sans);color:var(--ink-soft);margin-top:14px">术语在首次出现的段落直接解释。数字带着它的统计量身份出现。<span class="read-key">不把图注翻译当作结果讲解。</span></p>
      </div>
      <div class="reading-rail" style="position:absolute;left:1034px;top:268px;width:402px">
        <div class="read-item"><span class="read-n">1</span><span class="read-h">实验条件</span><p class="read-p">谁被观察，接受了什么处理，研究者改变了什么条件。</p></div>
        <div class="read-item"><span class="read-n">2</span><span class="read-h">再定位证据</span><p class="read-p">图内框选、箭头与编号指向具体坐标或 panel，讲解文字跟随同一编号。</p></div>
        <div class="read-item"><span class="read-n">3</span><span class="read-h">最后给边界</span><p class="read-p">说明这组结果支持哪条结论，以及样本、测量或设计尚不能回答什么。</p></div>
      </div>
    </div>
  `, { left: '示例出处 · 替换为真实论文页码与图号' }, '读图页｜一条曲线在回答什么问题', { archetype: 'figure-debrief' });
}

function demoProgress() {
  return slide(3, '', `
    <div class="inner">
      <div class="eyebrow">多 Session 周报 · 已有证据与下一步</div>
      <h2 class="headline sm" style="margin-top:10px">进展页｜汇报已完成的事情</h2>
      <p class="deck-lead" style="margin-top:8px;width:1190px">每项判断回链到实际运行的实验、代码、数据或交付物。尚未执行的工作只保留一句缺口说明。</p>
      <div style="position:absolute;left:260px;top:288px;width:1180px">
        <div style="display:grid;grid-template-columns:100px 1fr;column-gap:24px;padding:16px 0 17px;border-bottom:1px solid var(--line)">
          <div class="num italic" style="font-size:38px;color:var(--red)">01</div><div><h3 style="font:700 29px/1.35 var(--sans);color:var(--ink)">已经跑通的实验或分析</h3><p style="font:400 24px/1.65 var(--sans);color:var(--ink-soft);margin-top:4px">写出输入、操作、输出与验收指标，附运行日期和可复现产物。</p></div>
        </div>
        <div style="display:grid;grid-template-columns:100px 1fr;column-gap:24px;padding:16px 0 17px;border-bottom:1px solid var(--line)">
          <div class="num italic" style="font-size:38px;color:var(--teal)">02</div><div><h3 style="font:700 29px/1.35 var(--sans);color:var(--ink)">从结果里得到的判断</h3><p style="font:400 24px/1.65 var(--sans);color:var(--ink-soft);margin-top:4px">区分原始结果与汇报者解释，保留不一致的结果和失败记录。</p></div>
        </div>
        <div style="display:grid;grid-template-columns:100px 1fr;column-gap:24px;padding:16px 0 17px;border-bottom:1px solid var(--line)">
          <div class="num italic" style="font-size:38px;color:var(--gold)">03</div><div><h3 style="font:700 29px/1.35 var(--sans);color:var(--ink)">仍然缺少什么</h3><p style="font:400 24px/1.65 var(--sans);color:var(--ink-soft);margin-top:4px">说明阻塞、证据缺口与最小补齐动作；未完成路线图不占正文。</p></div>
        </div>
      </div>
    </div>
  `, { left: '周报示例 · 内容来自 Session 记录时逐条标注来源' }, '进展页｜汇报已完成的事情', { archetype: 'progress-ledger' });
}

export const builders = [demoCover, demoArticle, demoProgress];
