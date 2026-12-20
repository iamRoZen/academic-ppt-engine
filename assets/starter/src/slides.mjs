import { tex, img, slide } from './lib.mjs';

// Smoke-test deck for the engine. Replace these builders with real content.
// Each builder returns one slide; the array order defines final numbering and speaker-note keys.

function demoCover() {
  return slide(1, 'cover', `
    <div style="position:absolute;left:100px;top:146px;font:700 18px/1.2 var(--sans);letter-spacing:.18em;color:var(--red)">原始论文页面截图　·　在此替换为真实截图</div>
    <div style="position:absolute;left:110px;top:190px;width:1380px;height:470px;border:1px solid #C9D6E8;outline:6px solid #F1F5FB;display:flex;align-items:center;justify-content:center;background:#fff">
      <div style="text-align:center"><div style="font:700 38px/1.3 var(--sans);color:var(--navy)">Place the first page screenshot here</div><div style="font:400 25px/1.6 var(--sans);color:var(--muted);margin-top:12px">直立 · 居中 · 大幅 · 不使用旋转或装饰性纸夹</div></div>
    </div>
    <div style="position:absolute;left:110px;top:710px;width:1390px">
      <div style="font-family:var(--serif);font-weight:700;font-size:38px;line-height:1.3;color:var(--navy)">示例论文题目：从可穿戴信号预测代谢表型</div>
      <div style="font:400 21px/1.62 var(--sans);color:var(--ink-soft);margin-top:9px">Author A, Author B, Author C, et al. <i>Journal Name</i>, 2025, 1(1): 1–12. DOI: 10.0000/example</div>
      <div style="font:500 20px/1.55 var(--sans);color:var(--muted);margin-top:7px"><b style="color:var(--red);font-weight:700">汇报人：姓名</b>　·　20XX 年 XX 月 XX 日　·　组会文献汇报</div>
    </div>
  `, { left: '' }, '组会文献汇报｜示例题目');
}

function demoArticle() {
  return slide(2, '', `
    <div class="inner">
      <div class="kicker">研究方法 · 指标定义与验证口径</div>
      <h2 class="headline sm" style="margin-top:11px">示例正文页｜定义、公式与数字都要交代口径</h2>
      <p class="lead" style="margin-top:10px;width:1410px;font-size:25px">每个术语首次出现给出英文全称与定义；每个数字同时写明参数、队列、模型与验证层级。</p>
      <div style="position:absolute;left:92px;top:270px;width:650px">
        <div style="font:700 20px/1.3 var(--sans);letter-spacing:.09em;color:var(--red);border-bottom:2px solid var(--ink);padding-bottom:10px">术语与定义</div>
        <p style="font:400 24px/1.74 var(--sans);color:var(--ink-soft);margin-top:16px"><b style="color:var(--ink)">auROC</b>：随机取一阴一阳时，模型给阳性更高预测得分的概率；0.5 为随机排序，1 为完美排序。</p>
        <p style="font:400 24px/1.74 var(--sans);color:var(--ink-soft);margin-top:13px"><b style="color:var(--ink)">交叉验证</b>：同一批人内分折训练与验证；独立验证使用未参与训练的新队列。</p>
      </div>
      <div style="position:absolute;left:806px;top:270px;width:702px">
        <div style="font:700 20px/1.3 var(--sans);letter-spacing:.09em;color:var(--teal);border-bottom:2px solid var(--ink);padding-bottom:10px">公式直接排印</div>
        <div style="margin-top:22px">${tex(String.raw`\mathrm{IE}(\%)=\frac{\int_0^{180}C_{p,\mathrm{OGTT}}\,dt-\int_0^{180}C_{p,\mathrm{IIGI}}\,dt}{\int_0^{180}C_{p,\mathrm{OGTT}}\,dt}\times100`,{display:true,size:27})}</div>
        <div style="margin-top:18px;padding:13px 18px;background:rgba(14,107,99,.075);border-bottom:1px solid rgba(14,107,99,.34);font:400 22px/1.64 var(--sans);color:var(--ink-soft)"><b style="color:var(--teal)">排版提示：</b>正文使用语义块；图注与页脚之间至少保留 30px，避免长英文或小字号换行造成压页脚。</div>
      </div>
    </div>
  `, { left: '示例出处 · 替换为真实论文页码与图号' });
}

function demoProgress() {
  return slide(3, '', `
    <div class="inner">
      <div class="kicker">多 Session 周报 · 进展、证据与下一步</div>
      <h2 class="headline sm" style="margin-top:11px">示例周报页｜结论先行，每项进展附证据与产出</h2>
      <div style="position:absolute;left:92px;right:92px;top:238px;display:grid;grid-template-columns:1fr 1fr 1fr;column-gap:38px">
        <div style="border-top:3px solid var(--navy);padding-top:15px"><div style="font:700 27px/1.35 var(--sans);color:var(--navy)">已完成</div><p style="font:400 23px/1.72 var(--sans);color:var(--ink-soft);margin-top:11px">写明交付物、完成日期与验证方式。用数据或文件说话，保留可追溯链接。</p></div>
        <div style="border-top:3px solid var(--red);padding-top:15px"><div style="font:700 27px/1.35 var(--sans);color:var(--red)">当前判断</div><p style="font:400 23px/1.72 var(--sans);color:var(--ink-soft);margin-top:11px">区分已证实、暂定与未验证。关键数字标注单位、统计量与样本量。</p></div>
        <div style="border-top:3px solid var(--teal);padding-top:15px"><div style="font:700 27px/1.35 var(--sans);color:var(--teal)">阻塞与下一步</div><p style="font:400 23px/1.72 var(--sans);color:var(--ink-soft);margin-top:11px">列出负责人、截止时间、所需资源与验收标准。拟议工作明确标注尚未执行。</p></div>
      </div>
    </div>
  `, { left: '周报示例 · 内容来自 Session 记录时逐条标注来源' });
}

export const builders = [demoCover, demoArticle, demoProgress];
