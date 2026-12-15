/* ==========================================================================
   《矿业经济学》期末速成复习系统 — 交互逻辑 & 渲染引擎
   ========================================================================== */
(function () {
  "use strict";

  const state = {
    activeModule: "overview",
    priorityFilter: "all",       // all | hot | star | pin
    chapterFilter: "all",        // all | ch1..ch8 | newlaw
    qTypeFilter: "all",          // all | fill | single | multi | judge | short | calc | case
    activeExamIdx: 0,            // 0 = 模拟卷A, 1 = 模拟卷B
    searchQuery: "",
    allAnswersShown: false,
    mastered: loadMastered()
  };

  function loadMastered() {
    try {
      const raw = localStorage.getItem("mining_econ_mastered_v1");
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }
  function saveMastered() {
    try {
      localStorage.setItem("mining_econ_mastered_v1", JSON.stringify(state.mastered));
    } catch (e) {}
  }

  // HTML 转义
  function esc(str) {
    if (str === undefined || str === null) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // 把 {{答案}} 转成可点击展开的填空遮罩
  function renderCloze(text) {
    if (!text) return "";
    return esc(text).replace(/\{\{([^}]+)\}\}/g, function (_, ans) {
      const cls = state.allAnswersShown ? "cloze revealed" : "cloze";
      return `<span class="${cls}" title="点击切换显示/隐藏">${ans}</span>`;
    });
  }

  // 提示消息
  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), 2400);
  }

  // 渲染 KaTeX 公式（含无网兜底友好显示）
  function renderMath(container) {
    if (!container) return;
    if (typeof window.renderMathInElement === "function") {
      try {
        window.renderMathInElement(container, {
          delimiters: [
            { left: "$$", right: "$$", display: true },
            { left: "$", right: "$", display: false },
            { left: "\\[", right: "\\]", display: true },
            { left: "\\(", right: "\\)", display: false }
          ],
          throwOnError: false,
          strict: false
        });
      } catch (e) {
        console.warn("KaTeX render warning:", e);
      }
    }
  }

  function priorityBadge(p) {
    if (p === "hot") return '<span class="badge badge-hot">🔥 必考/极高频</span>';
    if (p === "star") return '<span class="badge badge-star">⭐ 重点掌握</span>';
    return '<span class="badge badge-pin">📌 了解/记忆</span>';
  }

  function sourceBadge(src) {
    if (!src) return "";
    const isOrig = src.indexOf("课件原题") !== -1 || src.indexOf("原题") !== -1;
    return `<span class="badge badge-source ${isOrig ? "original" : ""}">${esc(src)}</span>`;
  }

  function getTotalTrackableItems() {
    const m1 = window.MINING_DATA.module1 || { chapters: [] };
    let total = 0;
    m1.chapters.forEach(c => total += (c.points || []).length);
    const m2 = window.MINING_DATA.module2 || { otherTypes: [], elasticity: { examples: [] } };
    total += (m2.elasticity && m2.elasticity.examples ? m2.elasticity.examples.length : 0);
    (m2.otherTypes || []).forEach(t => total += (t.examples || []).length);
    return total;
  }

  function updateProgressUI() {
    const total = getTotalTrackableItems();
    const done = Object.keys(state.mastered).filter(k => state.mastered[k]).length;
    const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;
    document.getElementById("progressText").textContent = `${done} / ${total} (${pct}%)`;
    document.getElementById("progressFill").style.width = `${pct}%`;
  }

  // ==================== 模块 0：考情总览 ====================
  function renderOverview() {
    const m1 = window.MINING_DATA.module1;
    const m2 = window.MINING_DATA.module2;
    const m3 = window.MINING_DATA.module3;
    const m4 = window.MINING_DATA.module4;

    const kpCount = m1.chapters.reduce((s, c) => s + c.points.length, 0);
    const hotCount = m1.chapters.reduce((s, c) => s + c.points.filter(p => p.priority === "hot").length, 0);
    const qbCount = Object.values(m3.types).reduce((s, arr) => s + arr.length, 0);

    return `
      <div class="hero-banner">
        <h2>《矿业经济学》期末速成突击手册</h2>
        <p>100% 忠实于刘建兴老师全套授课课件（课件一至课件八 + 新修订《矿产资源法》 + 《课程总复习》 + 6套随堂练习PPT + 2份采矿权评估报告），直击期末 100 分命题大纲。</p>
        <div class="hero-stats">
          <div class="hero-stat"><div class="num">${kpCount}</div><div class="lbl">核心考点（🔥必考 ${hotCount} 项）</div></div>
          <div class="hero-stat"><div class="num">30分</div><div class="lbl">计算题大头（弹性必考1题）</div></div>
          <div class="hero-stat"><div class="num">${qbCount}</div><div class="lbl">分题型精编刷题库</div></div>
          <div class="hero-stat"><div class="num">2 套</div><div class="lbl">100分全真期末模拟卷</div></div>
        </div>
      </div>

      <div class="section-header" id="ov-blueprint">
        <h3>📋 一、期末考试命题结构与抢分策略</h3>
        <span class="section-meta">满分 100 分</span>
      </div>
      <div class="card">
        <table class="data-table">
          <thead>
            <tr>
              <th>题型</th>
              <th>题量 × 分值</th>
              <th>总分</th>
              <th>命题来源与突击重点</th>
            </tr>
          </thead>
          <tbody>
            <tr><td><strong>一、填空题</strong></td><td>20题 × 0.5分</td><td><strong>10分</strong></td><td>矿产资源属性、品位双指标、市场结构4类、市场组织3类、定价形式、矿业权评估3大方法、折现率3构成、三率指标等</td></tr>
            <tr><td><strong>二、单选题</strong></td><td>10题 × 1分</td><td><strong>10分</strong></td><td>直接高频出自5套随堂练习PPT原题（绪论、矿业政策、供需理论、矿产市场、投资决策、矿业权）</td></tr>
            <tr><td><strong>三、多选题</strong></td><td>5题 × 2分</td><td><strong>10分</strong></td><td>矿业生产特征、可持续开发目标、需求弹性类型、矿产卡特尔组织、资金时间价值、项目风险不确定因素</td></tr>
            <tr><td><strong>四、判断题</strong></td><td>10题 × 1分</td><td><strong>10分</strong></td><td>弹性与销售收入关系（极易错！）、比较静态/动态分析、矿址选址、矿产储备形式、矿业权流转审批与价格调整系数</td></tr>
            <tr><td><strong>五、简答题</strong></td><td>3题 × 5分</td><td><strong>15分</strong></td><td>矿业生产4阶段/10特征、需求弹性分类、规模经济原因、NPV与IRR联系区别、采矿权人权利/发证4作用/三率与监督管理</td></tr>
            <tr style="background:#fef2f2;"><td><strong style="color:#dc2626;">六、计算题 🔥</strong></td><td>3题 × 10分</td><td><strong style="color:#dc2626;">30分</strong></td><td><strong style="color:#dc2626;">硬性必考：1道弹性计算题！</strong>另2道高频出自：资金等值换算/名义与实际利率、静态投资回收期、NPV、IRR直线内插法、盈亏平衡分析、增值税/资源税计算</td></tr>
            <tr><td><strong>七、案例分析题</strong></td><td>1题 × 15分</td><td><strong>15分</strong></td><td>供需政策冲击（出口管制/限产的短长期市场反应）或 矿山项目盈亏平衡+风险识别+绿色矿山/新矿法综合评估</td></tr>
          </tbody>
        </table>
      </div>

      <div class="section-header" id="ov-files">
        <h3>📂 二、已深度解析的全部课件与习题统计</h3>
        <span class="section-meta">共 18 份课程文件</span>
      </div>
      <div class="card">
        <table class="data-table">
          <thead>
            <tr>
              <th>序号</th>
              <th>课件 / 资料名称</th>
              <th>核心主题与考试权重</th>
              <th>对应随堂练习原题</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>1</td><td>课件一：矿业经济学绪论（61页）</td><td>矿业4阶段、10大生产特征、5大地位作用、乘数效应、我国矿产4特点、4大问题、实证/规范分析</td><td rowspan="2">《绪论和矿业政策练习题》<br/>单选27 + 多选14 + 判断5 + 填空4 + 简答15</td></tr>
            <tr><td>2</td><td>课件二：矿业政策理论（56页）</td><td>市场失灵、工业化国家（资源稀缺/丰富）政策、发展中国家双重目标与3种合作方式、我国矿业与保护性矿种政策</td></tr>
            <tr><td>3</td><td>课件三：矿产品生产及供需理论（85页）</td><td><strong>🔥 极高分章：</strong>收益递减、等产量/等成本线、耗竭理论、荷兰病、规模经济、品位双指标、<strong>需求/供给/交叉/收入弹性及计算</strong>、储量分类</td><td>《生产供需理论练习》+ 课件三第55页原题<br/>单选15 + 多选3 + 判断2 + 填空2 + 简答9 + 弹性计算3大题 + 案例2</td></tr>
            <tr><td>4</td><td>课件四：矿产市场与价格（47页）</td><td>4大市场结构、决定市场结构4因素、3类市场组织与卡特尔（OPEC/CIPEC/IBA）、均衡价格、2大定价形式、供需影响因素、世界交易所</td><td>《矿产市场练习题》<br/>单选7 + 多选4 + 判断3 + 填空3 + 简答8 + 论述1</td></tr>
            <tr><td>5</td><td>课件五：矿业投资与决策（153页）</td><td><strong>🔥 最高分章：</strong>投资6特点、融资4来源、基建估算3法、成本8项、增值税/所得税/资源税、单复利/实际利率、7大等值公式、回收期、NPV、IRR插值、盈亏平衡、敏感性分析</td><td>《投资理论练习题》+ 课件五随堂例题与习题1-10<br/>选择37 + 填空1 + 简答7 + 计算1+10 + 案例2</td></tr>
            <tr><td>6</td><td>课件六：矿业权评估理论与方法（43页）</td><td>矿业权一/二级市场、3大评估途径、DCF现金流量法、收益权益法、可比销售法、折现率3构成、30年服务年限原则</td><td>《矿业权章节练习题》+ 2份采矿权评估PDF案例<br/>选择4 + 填空3 + 判断4 + 简答1</td></tr>
            <tr><td>7</td><td>课件七：矿产资源法律法规（39页）+ 新修订《矿产资源法》（20页）</td><td>宪法所有权4权能、矿业权与所有权关系/区别、发证4作用、采矿权人权利义务、关闭矿山资料；<strong>新法亮点（物权登记与许可分离、探采直通车、竞争出让、生态修复专章等）</strong></td><td rowspan="2">《矿产资源法规与监督管理练习题》（9页补充原题）<br/>单选5 + 填空4 + 判断5 + 简答2 + 案例1（已全部录入原题库）</td></tr>
            <tr><td>8</td><td>课件八：矿山生产的监督管理（71页）+ 《课程总复习》</td><td>监督管理主体与初/中/后期内容、三大工作制度（年报三平衡、三率考核、年检）、三级矿量保有期、矿山三率指标、土地复垦</td></tr>
          </tbody>
        </table>
      </div>

      <div class="section-header" id="ov-plan">
        <h3>⚡ 三、考前 6 小时极限速成路线</h3>
        <span class="section-meta">按投入产出比排序</span>
      </div>
      <div class="card">
        <ol class="kp-points">
          <li><strong>第 1~2 小时（稳拿 30 分计算题）：</strong>直奔 <strong>模块2【计算题专项突破】</strong>，优先吃透置顶的 <strong>🔥 弹性计算必考专题</strong>（务必亲手算一遍课件三第55页原题），再依次过一遍 <strong>NPV / IRR 直线内插法 / 静态回收期 / 盈亏平衡 / 名义与实际利率 / 增值税与资源税</strong>。</li>
          <li><strong>第 3~4 小时（扫荡 40 分客观题）：</strong>打开 <strong>模块1</strong> 筛选 <code>🔥 必考/极高频</code> 速读，然后进入 <strong>模块3【分题型刷题库】</strong>，用“隐藏答案”模式把填空、单选、多选、判断各过一遍（尤其警惕“缺乏弹性涨价增收、富有弹性降价增收”等高频陷阱）。</li>
          <li><strong>第 5 小时（攻克 30 分简答与案例）：</strong>背诵 <strong>模块3</strong> 简答题与案例题的<strong>采分点清单</strong>（每条记关键词，考试按点作答）。</li>
          <li><strong>第 6 小时（全真演练查漏）：</strong>做 <strong>模块4【模拟卷 A &amp; B】</strong>，对照答案与采分标准自评，查漏补缺，也可一键导出 PDF 考前速览！</li>
        </ol>
      </div>
    `;
  }

  // ==================== 模块 1：核心考点速通手册 ====================
  function renderModule1(forPrintAll) {
    const m1 = window.MINING_DATA.module1;
    const q = forPrintAll ? "" : state.searchQuery.trim().toLowerCase();
    const pFilter = forPrintAll ? "all" : state.priorityFilter;
    const cFilter = forPrintAll ? "all" : state.chapterFilter;

    let html = `
      <div class="hero-banner" style="background: linear-gradient(135deg, #0f172a 0%, #1e40af 100%);">
        <h2>📖 模块 1：核心考点速通手册</h2>
        <p>全面覆盖《矿业经济学》八大章节及 2024 新修订《矿产资源法》。每个知识点标明重要分级（🔥必考 / ⭐重点 / 📌了解）；所有专业晦涩定义严格保留课件【原定义】，并配备【大白话解释】与【矿山场景举例】助你秒懂速记！</p>
      </div>
    `;

    let shownCount = 0;

    m1.chapters.forEach(ch => {
      if (cFilter !== "all" && ch.id !== cFilter) return;

      const pts = ch.points.filter(pt => {
        if (pFilter !== "all" && pt.priority !== pFilter) return false;
        if (q) {
          const blob = [
            ch.title, pt.title, pt.summary || "", pt.examTip || "",
            ...(pt.bullets || []),
            pt.definition ? (pt.definition.original + pt.definition.plain + pt.definition.example) : ""
          ].join(" ").toLowerCase();
          return blob.includes(q);
        }
        return true;
      });

      if (pts.length === 0) return;

      html += `
        <div class="section-header" id="m1-${ch.id}">
          <h3>${esc(ch.title)}</h3>
          <span class="section-meta">本章 ${pts.length} 个核心考点</span>
        </div>
      `;

      pts.forEach(pt => {
        shownCount++;
        const isDone = !!state.mastered[pt.id];
        html += `
          <article class="card card-${pt.priority}" id="${pt.id}">
            <div class="card-head">
              <div class="card-title-row">
                ${priorityBadge(pt.priority)}
                <h4 class="card-title">${esc(pt.title)}</h4>
              </div>
              <button class="master-toggle ${isDone ? "checked" : ""} no-print" data-master-id="${pt.id}">
                ${isDone ? "✅ 已掌握" : "⬜ 标记已学"}
              </button>
            </div>
            ${pt.summary ? `<p style="margin:4px 0 8px;">${renderCloze(pt.summary)}</p>` : ""}
            ${pt.definition ? `
              <div class="def-triple">
                <div class="def-box def-box-orig"><span class="def-tag">【原定义】</span>${renderCloze(pt.definition.original)}</div>
                <div class="def-box def-box-plain"><span class="def-tag">【大白话解释】</span>${esc(pt.definition.plain)}</div>
                <div class="def-box def-box-example"><span class="def-tag">【举例分析】</span>${esc(pt.definition.example)}</div>
              </div>
            ` : ""}
            ${pt.bullets && pt.bullets.length ? `
              <ul class="kp-points">
                ${pt.bullets.map(b => `<li>${renderCloze(b)}</li>`).join("")}
              </ul>
            ` : ""}
            ${pt.table ? renderTable(pt.table) : ""}
            ${pt.examTip ? `<div class="exam-tip">💡 <strong>命题提示：</strong>${esc(pt.examTip)}</div>` : ""}
          </article>
        `;
      });
    });

    if (shownCount === 0) {
      html += `<div class="card"><p style="text-align:center;color:var(--text-muted);">未找到匹配的知识点，请切换筛选条件或清除搜索关键词。</p></div>`;
    }
    return html;
  }

  function renderTable(tbl) {
    if (!tbl || !tbl.headers || !tbl.rows) return "";
    return `
      <table class="data-table">
        <thead><tr>${tbl.headers.map(h => `<th>${esc(h)}</th>`).join("")}</tr></thead>
        <tbody>
          ${tbl.rows.map(r => `<tr>${r.map(c => `<td>${renderCloze(c)}</td>`).join("")}</tr>`).join("")}
        </tbody>
      </table>
    `;
  }

  // ==================== 模块 2：计算题专项突破 ====================
  function renderModule2(forPrintAll) {
    const m2 = window.MINING_DATA.module2;
    const el = m2.elasticity;
    const ansCls = state.allAnswersShown ? "" : "collapsed";
    const btnText = state.allAnswersShown ? "🙈 隐藏解题步骤" : "👁️ 查看分步详解";

    let html = `
      <div class="elasticity-hero" id="m2-elasticity">
        <h2>🔥 必考置顶专题：弹性计算题满分突破（期末必考 1 题 = 10 分！）</h2>
        <p>${esc(el.subtitle)}</p>
      </div>

      <div class="card card-hot">
        <div class="card-head">
          <div class="card-title-row">
            <span class="badge badge-hot">🔥 核心公式全家桶</span>
            <h4 class="card-title">一、四大弹性公式 + 参数含义 + 经济/几何意义</h4>
          </div>
        </div>
        <div class="formula-grid">
          ${el.formulas.map(f => `
            <div class="formula-card">
              <div class="formula-name">${esc(f.name)}</div>
              <div class="formula-math">${f.math}</div>
              <div class="formula-params">${esc(f.params)}</div>
              ${f.meaning ? `<div class="formula-params" style="margin-top:4px;color:#0f172a;"><strong>经济意义：</strong>${esc(f.meaning)}</div>` : ""}
            </div>
          `).join("")}
        </div>
        ${renderTable(el.revenueTable)}
      </div>

      <div class="card card-hot">
        <h4 class="card-title" style="margin-bottom:8px;">二、弹性计算“万能四步解题模板” &amp; 易错点避坑指南</h4>
        <div class="template-box">
          <strong>🧭 万能解题模板（拿满步骤分）：</strong>
          <ol class="kp-points">
            ${el.templateSteps.map(s => `<li>${esc(s)}</li>`).join("")}
          </ol>
        </div>
        <div class="pitfall-box">
          <strong>⚠️ 期末高频易错点避坑指南：</strong>
          <ul class="kp-points">
            ${el.pitfalls.map(p => `<li>${esc(p)}</li>`).join("")}
          </ul>
        </div>
      </div>

      <div class="section-header" id="m2-elasticity-ex">
        <h3>📝 三、弹性计算课件原题 &amp; 经典母题分步拆解</h3>
        <span class="section-meta">${el.examples.length} 道必刷精题</span>
      </div>
      ${el.examples.map((ex, i) => renderCalcExampleCard(ex, `弹性例题 ${i + 1}`, ansCls, btnText)).join("")}

      <div class="section-header" id="m2-others">
        <h3>🧮 四、其他核心计算题专项汇总（剩余 20 分冲刺阵地）</h3>
        <span class="section-meta">共 ${m2.otherTypes.length} 大高频计算专题</span>
      </div>
    `;

    m2.otherTypes.forEach((tp, idx) => {
      html += `
        <div class="section-header" id="m2-${tp.id}" style="border-bottom-color: #475569; margin-top: 22px;">
          <h3>${idx + 1}. ${esc(tp.title)}</h3>
          ${priorityBadge(tp.priority)}
        </div>
        <div class="card card-${tp.priority}">
          <div class="formula-grid">
            ${tp.formulas.map(f => `
              <div class="formula-card">
                <div class="formula-name">${esc(f.name)}</div>
                <div class="formula-math">${f.math}</div>
                <div class="formula-params">${esc(f.params)}</div>
              </div>
            `).join("")}
          </div>
          ${tp.table ? renderTable(tp.table) : ""}
          ${tp.tips ? `<div class="exam-tip">💡 <strong>避坑与提速技巧：</strong>${esc(tp.tips)}</div>` : ""}
        </div>
        ${tp.examples.map((ex, j) => renderCalcExampleCard(ex, `${tp.shortName}例题 ${j + 1}`, ansCls, btnText)).join("")}
      `;
    });

    return html;
  }

  function renderCalcExampleCard(ex, label, ansCls, btnText) {
    const isDone = !!state.mastered[ex.id];
    return `
      <div class="q-card" id="${ex.id}">
        <div class="q-meta">
          <div class="q-meta-left">
            <span class="q-num">${esc(label)}</span>
            ${sourceBadge(ex.source)}
            ${ex.tag ? `<span class="badge badge-hot">${esc(ex.tag)}</span>` : ""}
          </div>
          <button class="master-toggle ${isDone ? "checked" : ""} no-print" data-master-id="${ex.id}">
            ${isDone ? "✅ 已会算" : "⬜ 标记会算"}
          </button>
        </div>
        <div class="q-stem">${esc(ex.question)}</div>
        ${ex.table ? renderTable(ex.table) : ""}
        <div class="q-actions">
          <button class="btn btn-outline btn-sm btn-toggle-ans">${btnText}</button>
        </div>
        <div class="answer-panel ${ansCls}">
          <div class="answer-key">📌 标准答案：${esc(ex.answer)}</div>
          <div class="answer-explain">${ex.steps}</div>
        </div>
      </div>
    `;
  }

  // ==================== 模块 3：分题型刷题库 ====================
  const Q_TYPE_META = [
    { key: "fill", title: "一、填空题", desc: "期末 0.5分×20题=10分 · 点击蓝色横线即可单独核对关键字" },
    { key: "single", title: "二、单选题", desc: "期末 1分×10题=10分 · 优先覆盖全部随堂练习PPT原题" },
    { key: "multi", title: "三、多选题", desc: "期末 2分×5题=10分 · 少选/多选/错选易丢分，务必记准选项要点" },
    { key: "judge", title: "四、判断题", desc: "期末 1分×10题=10分 · 重点攻克概念偷换与正反逻辑陷阱" },
    { key: "short", title: "五、简答题", desc: "期末 5分×3题=15分 · 按采分点分条记忆，考试分点作答" },
    { key: "calc", title: "六、计算题", desc: "期末 10分×3题=30分 · 弹性计算必考 + 投资/税收/盈亏平衡" },
    { key: "case", title: "七、案例分析题", desc: "期末 15分×1题=15分 · 供需政策分析 + 矿山投资与绿色矿山综合评估" }
  ];

  function renderModule3(forPrintAll) {
    const m3 = window.MINING_DATA.module3;
    const q = forPrintAll ? "" : state.searchQuery.trim().toLowerCase();
    const tFilter = forPrintAll ? "all" : state.qTypeFilter;

    let html = `
      <div class="hero-banner" style="background: linear-gradient(135deg, #064e3b 0%, #047857 100%);">
        <h2>📝 模块 3：分题型刷题库（全 7 种考试题型）</h2>
        <p>严格遵循“课件原题优先、缺失题型基于课件核心知识改编”原则。所有题目答案与解析默认隐藏，点击“查看答案”即可逐题自测，或点击右上角“全部显示答案”快速背诵！</p>
      </div>
    `;

    let totalRendered = 0;

    Q_TYPE_META.forEach(meta => {
      if (tFilter !== "all" && tFilter !== meta.key) return;
      const list = (m3.types[meta.key] || []).filter(item => {
        if (!q) return true;
        const blob = [
          item.q, item.source || "", item.answer || "", item.explain || "",
          ...(item.options || []), ...(item.rubric || [])
        ].join(" ").toLowerCase();
        return blob.includes(q);
      });

      if (list.length === 0) return;

      html += `
        <div class="section-header" id="m3-${meta.key}">
          <h3>${meta.title}（共 ${list.length} 题）</h3>
          <span class="section-meta">${meta.desc}</span>
        </div>
      `;

      list.forEach((item, idx) => {
        totalRendered++;
        html += renderQuestionCard(item, idx + 1, meta.key);
      });
    });

    if (totalRendered === 0) {
      html += `<div class="card"><p style="text-align:center;color:var(--text-muted);">未找到匹配的题目，请调整筛选条件或搜索关键词。</p></div>`;
    }
    return html;
  }

  function renderQuestionCard(item, num, typeKey, scoreLabel) {
    const ansCls = state.allAnswersShown ? "" : "collapsed";
    const btnText = state.allAnswersShown ? "🙈 隐藏答案与解析" : "👁️ 查看答案与解析";
    const stemHtml = typeKey === "fill" ? renderCloze(item.q) : esc(item.q);

    return `
      <div class="q-card">
        <div class="q-meta">
          <div class="q-meta-left">
            <span class="q-num">第 ${num} 题</span>
            ${scoreLabel ? `<span class="badge badge-score">${esc(scoreLabel)}</span>` : ""}
            ${sourceBadge(item.source)}
            ${item.hot ? `<span class="badge badge-hot">🔥 高频必刷</span>` : ""}
          </div>
        </div>
        <div class="q-stem">${stemHtml}</div>
        ${item.table ? renderTable(item.table) : ""}
        ${item.options && item.options.length ? `
          <ul class="q-options">
            ${item.options.map(opt => `<li class="opt-item">${esc(opt)}</li>`).join("")}
          </ul>
        ` : ""}
        <div class="q-actions">
          <button class="btn btn-outline btn-sm btn-toggle-ans">${btnText}</button>
        </div>
        <div class="answer-panel ${ansCls}">
          <div class="answer-key">✅ 标准答案：${esc(item.answer)}</div>
          ${item.rubric && item.rubric.length ? `
            <div style="margin-top:6px;"><strong>🎯 采分点与得分标准：</strong>
              <ul class="rubric-list">${item.rubric.map(r => `<li>${r}</li>`).join("")}</ul>
            </div>
          ` : ""}
          ${item.explain ? `<div class="answer-explain" style="margin-top:6px;"><strong>📖 解析：</strong>${item.explain}</div>` : ""}
        </div>
      </div>
    `;
  }

  // ==================== 模块 4：全真期末模拟卷（2 套） ====================
  function renderSingleExam(exam, examIndex) {
    const p = exam.parts;
    const totalScore =
      p.fill.score + p.single.score + p.multi.score + p.judge.score +
      p.short.score + p.calc.score + p.case.score;

    return `
      <div class="exam-paper-header" id="exam-paper-${examIndex}">
        <h2>${esc(exam.title)}</h2>
        <div class="exam-paper-info">${esc(exam.subtitle)} ｜ 考试时间：120 分钟 ｜ 满分：<strong>${totalScore} 分</strong></div>
        <table class="score-table">
          <thead>
            <tr>
              <th>题号</th>
              <th>一、填空</th>
              <th>二、单选</th>
              <th>三、多选</th>
              <th>四、判断</th>
              <th>五、简答</th>
              <th>六、计算(含弹性)</th>
              <th>七、案例分析</th>
              <th>总分</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>配分</strong></td>
              <td>${p.fill.score}分 (${p.fill.items.length}×0.5)</td>
              <td>${p.single.score}分 (${p.single.items.length}×1)</td>
              <td>${p.multi.score}分 (${p.multi.items.length}×2)</td>
              <td>${p.judge.score}分 (${p.judge.items.length}×1)</td>
              <td>${p.short.score}分 (${p.short.items.length}×5)</td>
              <td><strong style="color:#dc2626;">${p.calc.score}分 (${p.calc.items.length}×10)</strong></td>
              <td>${p.case.score}分 (${p.case.items.length}×15)</td>
              <td><strong>${totalScore}分</strong></td>
            </tr>
            <tr>
              <td><strong>自测得分</strong></td>
              <td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="exam-part-title" id="exam${examIndex}-fill">
        <span>一、填空题（每题 0.5 分，共 20 题，计 10 分）</span>
        <span>10 分</span>
      </div>
      ${p.fill.items.map((it, i) => renderQuestionCard(it, i + 1, "fill", "0.5分")).join("")}

      <div class="exam-part-title" id="exam${examIndex}-single">
        <span>二、单项选择题（每题 1 分，共 10 题，计 10 分）</span>
        <span>10 分</span>
      </div>
      ${p.single.items.map((it, i) => renderQuestionCard(it, i + 1, "single", "1分")).join("")}

      <div class="exam-part-title" id="exam${examIndex}-multi">
        <span>三、多项选择题（每题 2 分，共 5 题，计 10 分）</span>
        <span>10 分</span>
      </div>
      ${p.multi.items.map((it, i) => renderQuestionCard(it, i + 1, "multi", "2分")).join("")}

      <div class="exam-part-title" id="exam${examIndex}-judge">
        <span>四、判断题（每题 1 分，共 10 题，计 10 分）</span>
        <span>10 分</span>
      </div>
      ${p.judge.items.map((it, i) => renderQuestionCard(it, i + 1, "judge", "1分")).join("")}

      <div class="exam-part-title" id="exam${examIndex}-short">
        <span>五、简答题（每题 5 分，共 3 题，计 15 分）</span>
        <span>15 分</span>
      </div>
      ${p.short.items.map((it, i) => renderQuestionCard(it, i + 1, "short", "5分")).join("")}

      <div class="exam-part-title" id="exam${examIndex}-calc" style="background:#991b1b;">
        <span>六、计算题（每题 10 分，共 3 题，计 30 分｜第 1 题必考弹性计算！）</span>
        <span>30 分</span>
      </div>
      ${p.calc.items.map((it, i) => renderQuestionCard(it, i + 1, "calc", i === 0 ? "10分·必考弹性" : "10分")).join("")}

      <div class="exam-part-title" id="exam${examIndex}-case">
        <span>七、案例分析题（共 1 题，计 15 分）</span>
        <span>15 分</span>
      </div>
      ${p.case.items.map((it, i) => renderQuestionCard(it, i + 1, "case", "15分")).join("")}
    `;
  }

  function renderModule4(forPrintAll) {
    const exams = window.MINING_DATA.module4.exams;
    if (forPrintAll) {
      return exams.map((ex, idx) => `
        <div class="${idx > 0 ? "print-page-break" : ""}">
          ${renderSingleExam(ex, idx)}
        </div>
      `).join("");
    }

    const activeExam = exams[state.activeExamIdx] || exams[0];
    return `
      <div class="exam-tabs no-print">
        ${exams.map((ex, idx) => `
          <button class="btn ${idx === state.activeExamIdx ? "btn-primary" : "btn-secondary"} btn-switch-exam" data-exam-idx="${idx}">
            📄 ${esc(ex.shortTitle)}（100分）
          </button>
        `).join("")}
        <button id="btnPrintBlankExam" class="btn btn-outline" title="隐藏所有答案导出空白卷，模拟考场闭卷手写">
          📝 导出空白自测卷 PDF
        </button>
      </div>
      ${renderSingleExam(activeExam, state.activeExamIdx)}
    `;
  }

  // ==================== 筛选栏与二级目录 ====================
  function renderFilterBar() {
    const bar = document.getElementById("filterBar");
    if (state.activeModule === "module1") {
      const m1 = window.MINING_DATA.module1;
      bar.classList.remove("hidden");
      bar.innerHTML = `
        <span class="filter-label">重点筛选：</span>
        <button class="chip ${state.priorityFilter === "all" ? "active" : ""}" data-pfilter="all">全部考点</button>
        <button class="chip chip-hot ${state.priorityFilter === "hot" ? "active" : ""}" data-pfilter="hot">🔥 只看必考/极高频</button>
        <button class="chip chip-star ${state.priorityFilter === "star" ? "active" : ""}" data-pfilter="star">⭐ 重点掌握</button>
        <button class="chip chip-pin ${state.priorityFilter === "pin" ? "active" : ""}" data-pfilter="pin">📌 了解/记忆</button>
        <span class="filter-label" style="margin-left:10px;">章节：</span>
        <select id="chapterSelect" class="chip" style="padding:5px 10px;border-radius:8px;">
          <option value="all" ${state.chapterFilter === "all" ? "selected" : ""}>全部章节（共9专题）</option>
          ${m1.chapters.map(c => `<option value="${c.id}" ${state.chapterFilter === c.id ? "selected" : ""}>${esc(c.shortTitle)}</option>`).join("")}
        </select>
      `;
    } else if (state.activeModule === "module3") {
      bar.classList.remove("hidden");
      bar.innerHTML = `
        <span class="filter-label">题型筛选：</span>
        <button class="chip ${state.qTypeFilter === "all" ? "active" : ""}" data-qfilter="all">全部7种题型</button>
        ${Q_TYPE_META.map(m => `
          <button class="chip ${state.qTypeFilter === m.key ? "active" : ""}" data-qfilter="${m.key}">${m.title.replace(/^[一二三四五六七]、/, "")}</button>
        `).join("")}
      `;
    } else {
      bar.classList.add("hidden");
      bar.innerHTML = "";
    }
  }

  function renderSubNav() {
    const titleEl = document.getElementById("subNavTitle");
    const listEl = document.getElementById("subNavList");
    let links = [];

    if (state.activeModule === "overview") {
      titleEl.textContent = "总览导航";
      links = [
        { href: "#ov-blueprint", text: "📋 期末命题结构与分值" },
        { href: "#ov-files", text: "📂 全部18份课件扫描统计" },
        { href: "#ov-plan", text: "⚡ 考前6小时速成路线" }
      ];
    } else if (state.activeModule === "module1") {
      titleEl.textContent = "章节直达";
      links = window.MINING_DATA.module1.chapters.map(c => ({
        href: `#m1-${c.id}`,
        text: c.shortTitle
      }));
    } else if (state.activeModule === "module2") {
      titleEl.textContent = "计算专题直达";
      links = [
        { href: "#m2-elasticity", text: "🔥 弹性计算必考专题" },
        { href: "#m2-elasticity-ex", text: "📝 弹性课件原题拆解" },
        ...window.MINING_DATA.module2.otherTypes.map((t, i) => ({
          href: `#m2-${t.id}`,
          text: `${i + 1}. ${t.shortName}`
        }))
      ];
    } else if (state.activeModule === "module3") {
      titleEl.textContent = "题型直达";
      links = Q_TYPE_META.map(m => ({ href: `#m3-${m.key}`, text: m.title }));
    } else if (state.activeModule === "module4") {
      titleEl.textContent = "模拟卷大题直达";
      const idx = state.activeExamIdx;
      links = [
        { href: `#exam${idx}-fill`, text: "一、填空题 (10分)" },
        { href: `#exam${idx}-single`, text: "二、单选题 (10分)" },
        { href: `#exam${idx}-multi`, text: "三、多选题 (10分)" },
        { href: `#exam${idx}-judge`, text: "四、判断题 (10分)" },
        { href: `#exam${idx}-short`, text: "五、简答题 (15分)" },
        { href: `#exam${idx}-calc`, text: "六、计算题 (30分·含弹性)" },
        { href: `#exam${idx}-case`, text: "七、案例分析题 (15分)" }
      ];
    }

    listEl.innerHTML = links
      .map(l => `<a class="sub-nav-link" href="${l.href}">${esc(l.text)}</a>`)
      .join("");
  }

  // ==================== 主渲染入口 ====================
  function render() {
    // 更新左侧一级导航高亮
    document.querySelectorAll("#moduleNav .nav-item").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.module === state.activeModule);
    });

    renderFilterBar();
    renderSubNav();

    const container = document.getElementById("viewContainer");
    let html = "";
    if (state.activeModule === "overview") html = renderOverview();
    else if (state.activeModule === "module1") html = renderModule1(false);
    else if (state.activeModule === "module2") html = renderModule2(false);
    else if (state.activeModule === "module3") html = renderModule3(false);
    else if (state.activeModule === "module4") html = renderModule4(false);

    container.innerHTML = html;
    renderMath(container);
    updateProgressUI();
    syncToggleAllButton();
  }

  function syncToggleAllButton() {
    const btn = document.getElementById("btnToggleAllAnswers");
    if (state.allAnswersShown) {
      btn.textContent = "🙈 全部隐藏答案";
      btn.dataset.state = "shown";
    } else {
      btn.textContent = "👁️ 全部显示答案";
      btn.dataset.state = "hidden";
    }
  }

  // ==================== 事件绑定 ====================
  function bindEvents() {
    // 一级模块切换
    document.getElementById("moduleNav").addEventListener("click", e => {
      const btn = e.target.closest(".nav-item");
      if (!btn) return;
      state.activeModule = btn.dataset.module;
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
      document.getElementById("sidebar").classList.remove("mobile-open");
    });

    // 侧边栏折叠
    document.getElementById("btnToggleSidebar").addEventListener("click", () => {
      const sb = document.getElementById("sidebar");
      if (window.innerWidth <= 960) {
        sb.classList.toggle("mobile-open");
      } else {
        sb.classList.toggle("collapsed");
      }
    });

    // 搜索
    const searchInput = document.getElementById("searchInput");
    const clearBtn = document.getElementById("btnClearSearch");
    searchInput.addEventListener("input", () => {
      state.searchQuery = searchInput.value;
      clearBtn.classList.toggle("hidden", !state.searchQuery);
      if (state.activeModule === "overview" && state.searchQuery.trim()) {
        state.activeModule = "module1";
      }
      render();
    });
    clearBtn.addEventListener("click", () => {
      searchInput.value = "";
      state.searchQuery = "";
      clearBtn.classList.add("hidden");
      render();
    });

    // 筛选栏委托
    document.getElementById("filterBar").addEventListener("click", e => {
      const pBtn = e.target.closest("[data-pfilter]");
      if (pBtn) {
        state.priorityFilter = pBtn.dataset.pfilter;
        render();
        return;
      }
      const qBtn = e.target.closest("[data-qfilter]");
      if (qBtn) {
        state.qTypeFilter = qBtn.dataset.qfilter;
        render();
      }
    });
    document.getElementById("filterBar").addEventListener("change", e => {
      if (e.target.id === "chapterSelect") {
        state.chapterFilter = e.target.value;
        render();
      }
    });

    // 主内容区交互委托（展开/折叠答案、填空遮罩、选项高亮、打卡、切换模拟卷）
    document.getElementById("viewContainer").addEventListener("click", e => {
      // 填空关键字显隐
      const cloze = e.target.closest(".cloze");
      if (cloze) {
        cloze.classList.toggle("revealed");
        return;
      }

      // 单题答案展开/折叠
      const ansBtn = e.target.closest(".btn-toggle-ans");
      if (ansBtn) {
        const card = ansBtn.closest(".q-card");
        const panel = card.querySelector(".answer-panel");
        const isCollapsed = panel.classList.toggle("collapsed");
        ansBtn.textContent = isCollapsed
          ? (state.activeModule === "module2" ? "👁️ 查看分步详解" : "👁️ 查看答案与解析")
          : (state.activeModule === "module2" ? "🙈 隐藏解题步骤" : "🙈 隐藏答案与解析");
        if (!isCollapsed) renderMath(panel);
        return;
      }

      // 选项点击自测高亮
      const opt = e.target.closest(".opt-item");
      if (opt) {
        opt.classList.toggle("selected");
        return;
      }

      // 知识点打卡
      const masterBtn = e.target.closest(".master-toggle");
      if (masterBtn) {
        const id = masterBtn.dataset.masterId;
        state.mastered[id] = !state.mastered[id];
        saveMastered();
        masterBtn.classList.toggle("checked", state.mastered[id]);
        masterBtn.textContent = state.mastered[id]
          ? (state.activeModule === "module2" ? "✅ 已会算" : "✅ 已掌握")
          : (state.activeModule === "module2" ? "⬜ 标记会算" : "⬜ 标记已学");
        updateProgressUI();
        return;
      }

      // 切换模拟卷 A / B
      const examBtn = e.target.closest(".btn-switch-exam");
      if (examBtn) {
        state.activeExamIdx = Number(examBtn.dataset.examIdx);
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      // 导出空白自测卷 PDF
      if (e.target.closest("#btnPrintBlankExam")) {
        document.body.classList.remove("printing-all");
        document.body.classList.add("print-blank-exam");
        showToast("正在生成空白自测卷 PDF（已隐藏答案与填空关键字）...");
        setTimeout(() => {
          window.print();
          document.body.classList.remove("print-blank-exam");
        }, 120);
      }
    });

    // 全局一键显示/隐藏答案
    document.getElementById("btnToggleAllAnswers").addEventListener("click", () => {
      state.allAnswersShown = !state.allAnswersShown;
      const container = document.getElementById("viewContainer");
      container.querySelectorAll(".answer-panel").forEach(p => {
        p.classList.toggle("collapsed", !state.allAnswersShown);
        if (state.allAnswersShown) renderMath(p);
      });
      container.querySelectorAll(".btn-toggle-ans").forEach(b => {
        b.textContent = state.allAnswersShown
          ? (state.activeModule === "module2" ? "🙈 隐藏解题步骤" : "🙈 隐藏答案与解析")
          : (state.activeModule === "module2" ? "👁️ 查看分步详解" : "👁️ 查看答案与解析");
      });
      container.querySelectorAll(".cloze").forEach(c => {
        c.classList.toggle("revealed", state.allAnswersShown);
      });
      syncToggleAllButton();
      showToast(state.allAnswersShown ? "已展开当前页面全部答案与填空关键字" : "已隐藏全部答案，进入自测背诵模式");
    });

    // 导出当前视图 PDF（自动展开答案）
    document.getElementById("btnPrintCurrent").addEventListener("click", () => {
      document.body.classList.remove("printing-all", "print-blank-exam");
      renderMath(document.getElementById("viewContainer"));
      showToast("请在打印弹窗中将目标打印机设为“另存为 PDF”");
      setTimeout(() => window.print(), 150);
    });

    // 导出全套 4 大模块 PDF
    document.getElementById("btnPrintAll").addEventListener("click", () => {
      const printBox = document.getElementById("printAllContainer");
      printBox.innerHTML = `
        <div>${renderOverview()}</div>
        <div class="print-page-break">${renderModule1(true)}</div>
        <div class="print-page-break">${renderModule2(true)}</div>
        <div class="print-page-break">${renderModule3(true)}</div>
        <div class="print-page-break">${renderModule4(true)}</div>
      `;
      renderMath(printBox);
      document.body.classList.remove("print-blank-exam");
      document.body.classList.add("printing-all");
      showToast("已汇编全套 4 大模块与 2 套模拟卷，正在唤起 PDF 导出...");
      setTimeout(() => {
        window.print();
        document.body.classList.remove("printing-all");
      }, 280);
    });

    // 返回顶部
    const backTop = document.getElementById("btnBackTop");
    window.addEventListener("scroll", () => {
      backTop.classList.toggle("hidden", window.scrollY < 320);
    });
    backTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  }

  // 初始化
  window.addEventListener("DOMContentLoaded", () => {
    bindEvents();
    render();
    // 等 KaTeX defer 脚本加载完毕后再兜底渲染一次
    window.addEventListener("load", () => {
      renderMath(document.getElementById("viewContainer"));
    });
  });
})();
