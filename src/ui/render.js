// 界面渲染：开局 / 人生 / 投资 / 人物 / 公司 / 年表
(function (g) {
  'use strict';
  var LS = g.LS = g.LS || {};
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
  LS.esc = esc;

  function attrBar(label, val, max) {
    max = max || 100;
    var pct = LS.clamp(val / max * 100, 0, 100);
    var cls = pct < 30 ? 'low' : pct < 55 ? 'mid' : 'high';
    return '<div class="attr"><div class="row"><span>' + label + '</span><b>' + Math.round(val) + '</b></div>' +
      '<div class="bar"><div class="' + cls + '" style="width:' + pct + '%"></div></div></div>';
  }

  LS.Render = {
    startScreen: function (ui) {
      var step = ui.startStep || 0;
      var titles = ['你叫什么', '选择时代', '选择城市', '选择专业', '天赋十选三', '确认这一生'];
      var h = '<div class="start-head"><h1>贫困书生<br>到上市公司老板</h1>' +
        '<p class="sub" style="margin:8px 0 4px">竖屏纯文字人生模拟。一局 2 小时起步，每局不可复制。</p></div>';

      // 第一步顶部：继续存档
      if (step === 0) {
        ['auto', '1', '2', '3'].forEach(function (slot) {
          var info = LS.Save.info(slot);
          if (info) h += '<button class="btn secondary" onclick="UI.loadGame(\'' + slot + '\')">继续存档（' + (slot === 'auto' ? '自动' : '槽' + slot) + '）：' + esc(info.name) + ' · ' + info.age + '岁 · ' + info.year + '年 · 现金' + LS.fmtMoney(info.cash) + '</button>';
        });
      }

      // 进度指示
      h += '<div class="step-progress"><span class="label">开局 ' + (step + 1) + '/6 · ' + titles[step] + '</span><div class="step-dots">';
      for (var i = 0; i < 6; i++) h += '<span class="dot' + (i === step ? ' active' : i < step ? ' done' : '') + '"></span>';
      h += '</div></div>';

      h += '<div class="start-card" key="' + step + '">';
      if (step === 0) {
        h += '<h2 style="margin-top:0">你叫什么</h2>' +
          '<p class="sub">给这一生起个名字，留空随机生成。</p>' +
          '<div class="row" style="gap:8px"><input type="text" id="nameInput" maxlength="12" placeholder="输入名字（留空随机）" value="' + esc(ui.name || '') + '" oninput="UI.startField(\'name\',this.value)" style="flex:1">' +
          '<button class="btn small secondary" onclick="UI.randomName()">随机名字</button></div>' +
          '<h2>世界种子</h2>' +
          '<p class="sub">种子决定这一局的行情与命运。填相同种子，可与朋友打同一世界线；留空随机。</p>' +
          '<div class="row" style="gap:8px"><input type="text" id="seedInput" placeholder="留空随机" value="' + esc(ui.seed || '') + '" oninput="UI.startField(\'seed\',this.value)" style="flex:1">' +
          '<button class="btn small secondary" onclick="UI.randomSeed()">随机种子</button>' +
          '<button class="btn small secondary" onclick="UI.copySeed()">复制种子</button></div>';
      } else if (step === 1) {
        h += '<h2 style="margin-top:0">选择时代</h2>';
        LS.Data.eras.forEach(function (e) {
          h += '<div class="card selectable' + (ui.eraId === e.id ? ' selected' : '') + '" onclick="UI.pickStart(\'eraId\',\'' + e.id + '\')"><h3>' + e.name + (ui.eraId === e.id ? ' ✓' : '') + '</h3><p class="sub">' + e.desc + ' 风口：' + e.hot.join('、') + '</p></div>';
        });
      } else if (step === 2) {
        h += '<h2 style="margin-top:0">选择城市</h2><div class="grid2">';
        LS.Data.cities.forEach(function (c) {
          h += '<div class="card selectable' + (ui.cityId === c.id ? ' selected' : '') + '" onclick="UI.pickStart(\'cityId\',\'' + c.id + '\')"><h3>' + c.name + (ui.cityId === c.id ? ' ✓' : '') + '</h3><p class="sub">' + c.desc + '</p></div>';
        });
        h += '</div>';
      } else if (step === 3) {
        h += '<h2 style="margin-top:0">选择专业</h2><div class="grid2">';
        LS.Data.majors.forEach(function (m) {
          h += '<div class="card selectable' + (ui.majorId === m.id ? ' selected' : '') + '" onclick="UI.pickStart(\'majorId\',\'' + m.id + '\')"><h3>' + m.name + (ui.majorId === m.id ? ' ✓' : '') + '</h3><p class="sub">' + m.desc + '</p></div>';
        });
        h += '</div>';
      } else if (step === 4) {
        h += '<h2 style="margin-top:0">天赋十选三 <span class="sub">（已选 ' + ui.talents.length + '/3）</span></h2>';
        ui.talentPool.forEach(function (tid) {
          var t = LS.Data.talents.filter(function (x) { return x.id === tid; })[0];
          var sel = ui.talents.indexOf(tid) >= 0;
          h += '<div class="card selectable' + (sel ? ' selected' : '') + '" onclick="UI.toggleTalent(\'' + tid + '\')"><div class="row"><h3>' + t.name + (sel ? ' ✓' : '') + '</h3><span class="sub">' + (t.good ? '正面' : '负面') + '</span></div><p class="sub">' + t.desc + '</p></div>';
        });
        h += '<button class="btn secondary" onclick="UI.redrawTalents()">重新抽天赋</button>';
      } else {
        var era = LS.Data.eras.filter(function (e) { return e.id === ui.eraId; })[0];
        var city = LS.Data.cities.filter(function (c) { return c.id === ui.cityId; })[0];
        var major = LS.Data.majors.filter(function (m) { return m.id === ui.majorId; })[0];
        var talentNames = ui.talents.map(function (id) { return LS.Data.talents.filter(function (t) { return t.id === id; })[0].name; }).join('、');
        h += '<h2 style="margin-top:0">确认这一生</h2><div class="card">' +
          '<div class="row" style="padding:6px 0"><span class="label">名字</span><b>' + esc(ui.name && ui.name.trim() ? ui.name.trim() : '（随机生成）') + '</b></div>' +
          '<div class="row" style="padding:6px 0"><span class="label">种子</span><b>' + esc(ui.seed && ui.seed.trim() ? ui.seed.trim() : '（随机）') + '</b></div>' +
          '<div class="row" style="padding:6px 0"><span class="label">时代</span><b>' + era.name + '</b></div>' +
          '<div class="row" style="padding:6px 0"><span class="label">城市</span><b>' + city.name + '</b></div>' +
          '<div class="row" style="padding:6px 0"><span class="label">专业</span><b>' + major.name + '</b></div>' +
          '<div class="row" style="padding:6px 0"><span class="label">天赋</span><b>' + talentNames + '</b></div>' +
          '<p class="sub" style="margin-top:8px">初始：现金 ¥3,000 · 助学贷款 ¥24,000 · 22岁</p></div>';
      }
      h += '</div>';

      // 上一步 / 下一步
      h += '<div class="row start-nav">';
      if (step > 0) h += '<button class="btn secondary" style="flex:1" onclick="UI.startBack()">← 上一步</button>';
      if (step < 5) {
        var canNext = step !== 4 || ui.talents.length === 3;
        h += '<button class="btn" style="flex:2" ' + (canNext ? '' : 'disabled') + ' onclick="UI.startNext()">' +
          (step === 4 && ui.talents.length !== 3 ? '先选满 3 个天赋（' + ui.talents.length + '/3）' : '下一步 →') + '</button>';
      } else {
        h += '<button class="btn" style="flex:2" onclick="UI.startGame()">开始这一生</button>';
      }
      h += '</div>';
      h += '<p class="sub" style="text-align:center;margin-top:10px">版本 ' + LS.VERSION + '</p>';
      return h;
    },

    header: function (s) {
      var nw = LS.netWorth(s);
      return '<div class="card"><div class="row" style="margin-bottom:8px"><span class="label"><b style="color:var(--text);font-size:14px">' + esc(s.name || '无名书生') + '</b> · ' + LS.VERSION + '</span>' +
        '<button class="btn small secondary feedback-btn" onclick="UI.copyFeedback()">反馈</button></div>' +
        '<div class="row"><div><div class="label">' + s.age + '岁 · ' + s.year + '年' + s.month + '月 第' + s.week + '周</div>' +
        '<div class="big-num">' + LS.fmtMoney(nw) + '</div><div class="label">净资产</div></div>' +
        '<div style="text-align:right"><div class="label">现金</div><b>' + LS.fmtMoney(s.cash) + '</b>' +
        '<div class="label" style="margin-top:6px">负债</div><b class="' + (s.debt > 0 ? 'up' : '') + '">' + LS.fmtMoney(s.debt) + '</b></div></div>' +
        '<div class="grid3" style="margin-top:12px">' +
        attrBar('健康', s.health) + attrBar('精力', s.energy) + attrBar('幸福', s.happiness) +
        attrBar('声誉', s.reputation) + attrBar('人脉', s.network, 200) + attrBar('道德', s.morality) +
        '</div><p class="small-text muted" style="margin-top:8px">能力：专业' + Math.round(s.ability.pro) + ' · 管理' + Math.round(s.ability.mgmt) +
        ' · 销售' + Math.round(s.ability.sales) + ' · 投资' + Math.round(s.ability.invest) +
        '　天赋：' + s.talents.map(function (id) { return LS.Data.talents.filter(function (t) { return t.id === id; })[0].name; }).join('、') + '</p></div>';
    },

    lifeTab: function (s, ui) {
      var h = LS.Render.header(s);
      // 工作状态
      h += '<div class="card"><h3>工作</h3>';
      if (s.startup) {
        h += '<p class="small-text">你是「' + esc(s.startup.name) + '」的老板（' + s.startup.trackName + '），持股' + Math.round(s.startup.equity * 100) + '%。去「公司」页经营。</p>';
      } else if (s.job) {
        h += '<p class="small-text">「' + esc(s.job.companyName) + '」（' + s.job.typeName + '）· 月薪 <b>' + LS.fmtMoney(s.job.salary) + '</b> · 绩效 ' + Math.round(s.job.perf) + ' · 在职 ' + s.job.monthsInJob + ' 个月</p>';
        if (s.options && !s.options.resolved) {
          h += '<p class="small-text" style="margin-top:6px">期权：' + s.options.shares.toLocaleString() + ' 股，已 vesting ' + s.options.vestedMonths + '/48 个月，纸面价值约 <b>' + LS.fmtMoney(s.options.paperValue) + '</b>（公司上市/被收购才兑现，倒闭归零）</p>';
        }
        h += '<button class="btn small secondary" onclick="UI.findJob()">看新机会（跳槽）</button><button class="btn small secondary" onclick="UI.quitJob()">辞职</button>';
      } else {
        h += '<p class="small-text">你现在没有工作。房租和吃饭每天都在烧钱。</p><button class="btn" onclick="UI.findJob()">找工作（看3个 offer）</button>';
      }
      h += '</div>';

      // 周日程
      var labels = { work: '工作/公司', study: '学习', side: '副业', social: '社交', research: '投资研究', rest: '休息' };
      var total = 0; for (var k in s.schedule) total += s.schedule[k];
      h += '<div class="card"><div class="row"><h3>本周日程</h3><span class="sub">共 ' + total + '/10 点</span></div>';
      h += '<div style="margin:8px 0">';
      LS.Data.lifeModes.forEach(function (m) {
        h += '<span class="chip' + (s.lifeMode === m.id ? ' selected' : '') + '" onclick="UI.setMode(\'' + m.id + '\')">' + m.name + '</span>';
      });
      h += '</div>';
      for (var key in labels) {
        h += '<div class="row" style="padding:6px 0"><span>' + labels[key] + '</span><div class="stepper">' +
          '<button onclick="UI.adjustSchedule(\'' + key + '\',-1)">−</button><span class="val">' + s.schedule[key] + '</span>' +
          '<button onclick="UI.adjustSchedule(\'' + key + '\',1)">+</button></div></div>';
      }
      h += '<button class="btn" ' + (total !== 10 ? 'disabled' : '') + ' onclick="UI.advanceWeek()">推进一周</button>';
      h += '<div class="grid3"><button class="btn secondary small" onclick="UI.fastForward(\'month\')">⏩ 到月末发薪</button>' +
        '<button class="btn secondary small" onclick="UI.fastForward(\'quarter\')">⏩ 到季度末</button>' +
        '<button class="btn secondary small" onclick="UI.fastForward(\'year\')">⏩ 到年末</button></div>';
      h += '<p class="sub">快进按当前生活模式自动推进，遇重大事件/现金警戒/健康告急/持仓异动会自动停下。</p></div>';

      // 日志
      h += '<div class="card"><h3>近况</h3>';
      if (!s.log.length) h += '<p class="sub">暂无记录。先找份工作，或研究一下投资。</p>';
      s.log.slice(0, 15).forEach(function (l) {
        h += '<div class="log-item ' + l.kind + '"><span class="muted">' + l.y + '.' + l.m + '</span> ' + esc(l.text) + '</div>';
      });
      h += '</div>';
      return h;
    },

    investTab: function (s, ui) {
      var h = LS.Render.header(s);
      h += '<div class="card"><div class="row"><h3>股市（虚构）</h3><span class="sub">宏观：' + s.stocks.macro + '</span></div>' +
        '<p class="sub">每局公司基本面随机生成，大涨跌必有新闻。调研可揭示基本面与管理层风评。</p></div>';
      // 持仓
      var holdingIds = Object.keys(s.stocks.holdings);
      if (holdingIds.length) {
        h += '<div class="card"><h3>我的持仓</h3>';
        holdingIds.forEach(function (id) {
          var c = LS.Systems.Stocks.company(s, id), hd = s.stocks.holdings[id];
          var pl = (c.price - hd.avgCost) * hd.shares;
          h += '<div class="row" style="padding:6px 0"><span><b>' + c.name + '</b> ' + hd.shares + '股<br><span class="sub">成本¥' + hd.avgCost.toFixed(2) + ' 现价¥' + c.price.toFixed(2) + (hd.stopLoss ? ' 止损¥' + hd.stopLoss.toFixed(2) : '') + '</span></span>' +
            '<b class="' + (pl >= 0 ? 'up' : 'down') + '">' + LS.fmtMoney(pl) + '</b></div>';
        });
        h += '</div>';
      }
      // 选中公司详情
      if (ui.selectedStock) {
        var c = LS.Systems.Stocks.company(s, ui.selectedStock);
        if (c) {
          var blocks = '▁▂▃▄▅▆▇█';
          var hist = c.history.slice(-24);
          var mn = Math.min.apply(null, hist), mx = Math.max.apply(null, hist);
          var spark = hist.map(function (p) { return blocks[Math.min(7, Math.floor((p - mn) / Math.max(mx - mn, 0.01) * 8))]; }).join('');
          h += '<div class="card"><div class="row"><h3>' + c.name + ' <span class="sub">' + c.sector + '</span></h3>' +
            '<b class="' + (c.changePct >= 0 ? 'up' : 'down') + '">¥' + c.price.toFixed(2) + ' (' + (c.changePct >= 0 ? '+' : '') + c.changePct.toFixed(1) + '%)</b></div>' +
            '<div class="spark ' + (c.changePct >= 0 ? 'up' : 'down') + '">' + spark + '</div>' +
            '<p class="small-text" style="margin:8px 0">' + LS.Systems.Stocks.insight(s, c.id) + '</p>' +
            '<button class="btn small secondary" onclick="UI.researchStock(\'' + c.id + '\')">调研（耗精力）</button>' +
            '<button class="btn small" onclick="UI.buyStock(\'' + c.id + '\',10000)">买1万</button>' +
            '<button class="btn small" onclick="UI.buyStock(\'' + c.id + '\',50000)">买5万</button>' +
            '<button class="btn small secondary" onclick="UI.buyStock(\'' + c.id + '\',0)">全仓</button>' +
            '<button class="btn small secondary" onclick="UI.sellStock(\'' + c.id + '\',0.5)">卖一半</button>' +
            '<button class="btn small secondary" onclick="UI.sellStock(\'' + c.id + '\',1)">清仓</button>' +
            '<button class="btn small secondary" onclick="UI.stopLoss(\'' + c.id + '\',0.1)">止损-10%</button>' +
            '<button class="btn small secondary" onclick="UI.stopLoss(\'' + c.id + '\',0.2)">止损-20%</button></div>';
        }
      }
      // 公司列表
      h += '<div class="card"><h3>全部公司（点选查看）</h3>';
      s.stocks.companies.slice().sort(function (a, b) { return b.changePct - a.changePct; }).forEach(function (c) {
        h += '<div class="row stock-row" style="padding:7px 0;border-bottom:1px solid var(--border)" onclick="UI.selectStock(\'' + c.id + '\')">' +
          '<span><b>' + c.name + '</b> <span class="sub">' + c.sector + (c.dead ? ' · 已退市' : '') + '</span></span>' +
          '<span>¥' + c.price.toFixed(2) + ' <b class="' + (c.changePct >= 0 ? 'up' : 'down') + '">' + (c.changePct >= 0 ? '+' : '') + c.changePct.toFixed(1) + '%</b></span></div>';
      });
      h += '</div>';
      // 新闻
      h += '<div class="card"><h3>市场新闻</h3>';
      s.stocks.news.slice(0, 12).forEach(function (n) {
        h += '<div class="log-item"><span class="muted">' + n.y + '.' + n.m + '</span> ' + esc(n.text) + '</div>';
      });
      h += '</div>';
      // 彩票
      h += '<div class="card"><h3>彩票</h3><p class="small-text">累计投入 ' + LS.fmtMoney(s.lottery.spent) + '，中奖 ' + LS.fmtMoney(s.lottery.won) +
        '。期望为负，买的是梦想，别上头。</p>' +
        '<button class="btn small" onclick="UI.buyLotto(1)">大乐透1注 ¥5</button>' +
        '<button class="btn small" onclick="UI.buyLotto(10)">大乐透10注 ¥50</button>' +
        '<button class="btn small secondary" onclick="UI.buyScratch(1)">刮刮乐1张 ¥20</button>' +
        '<button class="btn small secondary" onclick="UI.buyScratch(5)">刮刮乐5张 ¥100</button></div>';
      return h;
    },

    peopleTab: function (s, ui) {
      var h = LS.Render.header(s);
      h += '<h2>爱慕者</h2><p class="sub" style="margin-bottom:10px">没有伴侣系统。她们可能资助你、投资你，也可能骗你。动机隐藏，靠线索和查证判断。</p>';
      var active = s.admirers.filter(function (a) { return a.active; });
      if (!active.length) h += '<div class="card"><p class="small-text">暂时没有人走进你的生活。提升声誉、社交和事业，她们会出现。</p></div>';
      active.forEach(function (a) {
        h += '<div class="card"><div class="row"><h3>' + a.name + '</h3><span class="sub">' + a.job + ' · 认识' + a.monthsKnown + '个月</span></div>' +
          '<p class="small-text">' + esc(a.intro) + '</p>' +
          '<p class="small-text muted" style="margin:6px 0">好感 ' + Math.round(a.affection) + ' · 信任 ' + Math.round(a.trust) + '</p>';
        if (a.clues.length) {
          h += '<p class="small-text"><b>线索：</b></p>';
          a.clues.forEach(function (c) { h += '<p class="small-text muted">· ' + esc(c) + '</p>'; });
        }
        if (a.stage === 'offer' && a.offerText) h += '<p class="small-text" style="margin:8px 0"><b>她的提议：</b>' + esc(a.offerText) + '</p>';
        h += '<div style="margin-top:8px">' +
          '<button class="btn small" onclick="UI.admirer(\'' + a.name + '\',\'chat\')">聊天</button>' +
          '<button class="btn small secondary" onclick="UI.admirer(\'' + a.name + '\',\'gift\')">送礼 ¥800</button>' +
          '<button class="btn small secondary" onclick="UI.admirer(\'' + a.name + '\',\'borrowTest\')">借钱试探</button>' +
          '<button class="btn small secondary" onclick="UI.admirer(\'' + a.name + '\',\'investigate\')">查背景 ¥3,000</button>';
        if (a.stage === 'offer') h += '<button class="btn small" onclick="UI.admirer(\'' + a.name + '\',\'acceptOffer\')">接受提议</button>';
        h += '<button class="btn small danger" onclick="UI.admirer(\'' + a.name + '\',\'reject\')">明确拒绝</button></div></div>';
      });
      var past = s.admirers.filter(function (a) { return !a.active; });
      if (past.length) {
        h += '<div class="card"><h3>过往</h3>' + past.map(function (a) { return '<p class="small-text muted">' + a.name + '（' + a.job + '）——已离开你的生活。</p>'; }).join('') + '</div>';
      }
      return h;
    },

    companyTab: function (s, ui) {
      var h = LS.Render.header(s);
      if (!s.startup) {
        h += '<h2>创业</h2><p class="sub" style="margin-bottom:10px">需要至少 ¥80,000 现金启动（你现在有 ' + LS.fmtMoney(s.cash) + '）。选赛道、投入启动资金，之后每月为现金流负责。</p>';
        LS.Data.tracks.forEach(function (t) {
          h += '<div class="card selectable' + (ui.trackId === t.id ? ' selected' : '') + '" onclick="UI.pickTrack(\'' + t.id + '\')"><h3>' + t.name + '</h3><p class="sub">' + t.desc + '</p></div>';
        });
        h += '<div class="card"><h3>启动投入</h3><input type="number" id="startupAmount" value="' + Math.min(Math.max(s.cash, 0), 300000) + '" step="10000">' +
          '<input type="text" id="startupName" placeholder="公司名（留空随机）">' +
          '<button class="btn" ' + (s.cash < 80000 || !ui.trackId ? 'disabled' : '') + ' onclick="UI.startStartup()">创办公司</button>' +
          (s.cash < 80000 ? '<p class="sub">现金不足8万。先打工攒钱、炒股、拿期权，或者……中个奖。</p>' : '') + '</div>';
        return h;
      }
      var c = s.startup;
      h += '<div class="card"><div class="label">' + c.trackName + ' · ' + c.round + '</div><h1 style="font-size:24px">' + esc(c.name) + '</h1>' +
        '<div class="grid2" style="margin-top:12px">' +
        '<div><div class="label">公司现金</div><b class="' + (c.cash < 0 ? 'up' : '') + '">' + LS.fmtMoney(c.cash) + '</b></div>' +
        '<div><div class="label">估值（你持股' + Math.round(c.equity * 100) + '%）</div><b>' + LS.fmtMoney(c.valuation) + '</b></div>' +
        '<div><div class="label">月营收</div><b>' + LS.fmtMoney(c.monthlyRevenue) + '</b></div>' +
        '<div><div class="label">月成本</div><b>' + LS.fmtMoney(c.monthlyCost) + '</b></div>' +
        '<div><div class="label">员工</div><b>' + c.employees + ' 人</b></div>' +
        '<div><div class="label">士气</div><b>' + Math.round(c.morale) + '</b></div></div>' +
        '<div style="margin-top:12px">' + attrBar('产品力', c.product, 200) + attrBar('营销热度', c.marketing, 200) + attrBar('公司口碑', c.reputation) + '</div></div>';
      h += '<div class="card"><h3>经营动作</h3>' +
        '<button class="btn small" onclick="UI.hire(1)">招1人</button><button class="btn small" onclick="UI.hire(5)">招5人</button>' +
        '<button class="btn small secondary" onclick="UI.layoff(1)">裁1人</button>' +
        '<button class="btn small" onclick="UI.marketing(20000)">营销投2万</button>' +
        '<button class="btn small" onclick="UI.marketing(100000)">营销投10万</button>' +
        '<button class="btn small secondary" onclick="UI.setPrice(0.85)">降价走量</button>' +
        '<button class="btn small secondary" onclick="UI.setPrice(1)">平价</button>' +
        '<button class="btn small secondary" onclick="UI.setPrice(1.3)">涨价保毛利</button>' +
        '<button class="btn small secondary" onclick="UI.takeSalary(20000)">支取2万到个人</button></div>';
      h += '<div class="card"><h3>融资谈判</h3><p class="sub">想要多少钱、愿意让多少股权。让得越多越容易成，但你的控制权越少。</p>' +
        '<label class="label">融资金额</label><input type="number" id="fundAmount" value="1000000" step="100000">' +
        '<label class="label">让出股权 %</label><input type="number" id="fundEquity" value="15" min="1" max="49">' +
        '<button class="btn" onclick="UI.fundraise()">去路演谈判</button></div>';
      return h;
    },

    chronicleTab: function (s, ui) {
      var h = LS.Render.header(s);
      h += '<div class="card"><h3>人生年表</h3>';
      s.chronicle.slice().reverse().forEach(function (c) {
        h += '<div class="log-item"><span class="muted">' + c.age + '岁 · ' + c.year + '.' + c.month + '</span> ' + esc(c.text) + '</div>';
      });
      h += '</div><div class="card"><h3>试玩反馈</h3><p class="sub">点下面按钮复制当前局面快照（版本 ' + LS.VERSION + '、种子、财务、持仓、最近大事记），粘贴到聊天里，再补一句你的问题或建议。</p>' +
        '<button class="btn secondary" onclick="UI.copyFeedback()">复制反馈快照</button>' +
        '<p class="sub" style="margin-top:6px">存档、主题、快进阈值、人生目标都在底部「设置」里。</p></div>';
      h += '<button class="btn danger" onclick="UI.restart()">放弃这一生，重新开始</button>';
      return h;
    },

    // 人生目标清单：按状态自动判定 完成/进行中/未解锁（链式推进）
    goals: function (s) {
      var nw = LS.netWorth(s);
      var list = [
        { name: '站稳脚跟：找到一份工作', done: !!(s.job || s.startup), hint: '先有收入，再谈梦想' },
        { name: '还清负债', done: s.debt <= 0, hint: '助学贷款 ¥24,000 是起点' },
        { name: '月薪过万', done: !!(s.job && s.job.salary >= 10000) || !!s.startup, hint: '跳槽、晋升或创业' },
        { name: '攒到第一桶金（现金 ¥10万）', done: s.cash >= 100000, hint: '打工、副业、投资、期权、彩票……' },
        { name: '净资产突破 ¥100万', done: nw >= 1000000, hint: '让钱开始为你打工' },
        { name: '创办自己的公司', done: !!s.startup, hint: '需要至少 ¥80,000 启动资金' },
        { name: '完成一轮融资', done: !!(s.startup && s.startup.round !== '自有资金'), hint: '天使轮起步，股权换增长' },
        { name: '公司估值突破 ¥1亿', done: !!(s.startup && s.startup.valuation >= 100000000), hint: '扩张期的大门' },
        { name: '净资产突破 ¥1000万', done: nw >= 10000000, hint: '财务自由的门槛' },
        { name: '净资产突破 ¥1亿 · 上市敲钟', done: nw >= 100000000, hint: '贫困书生的终点站' }
      ];
      var currentFound = false;
      list.forEach(function (g) {
        if (g.done) g.status = 'done';
        else if (!currentFound) { g.status = 'current'; currentFound = true; }
        else g.status = 'locked';
      });
      return list;
    },

    settingsTab: function (s, ui) {
      var h = LS.Render.header(s);
      h += '<h2>设置</h2>';

      // 主题
      var mode = LS.Theme ? LS.Theme.get() : 'auto';
      h += '<div class="card"><h3>外观主题</h3><div class="segmented">';
      [['light', '浅色'], ['dark', '深色'], ['auto', '跟随系统']].forEach(function (m) {
        h += '<button class="seg' + (mode === m[0] ? ' selected' : '') + '" onclick="UI.setTheme(\'' + m[0] + '\')">' + m[1] + '</button>';
      });
      h += '</div><p class="sub" style="margin-top:8px">立即生效并记住选择；跟随系统时随手机深/浅色模式自动切换。</p></div>';

      // 人生目标
      h += '<div class="card"><h3>人生目标</h3>';
      LS.Render.goals(s).forEach(function (g) {
        var icon = g.status === 'done' ? '✓' : g.status === 'current' ? '◎' : '○';
        var tag = g.status === 'done' ? '已完成' : g.status === 'current' ? '进行中' : '未解锁';
        h += '<div class="row goal ' + g.status + '" style="padding:7px 0"><span>' + icon + ' ' + g.name +
          '<br><span class="sub">' + g.hint + '</span></span><span class="sub">' + tag + '</span></div>';
      });
      h += '</div>';

      // 游戏设置
      h += '<div class="card"><h3>游戏设置</h3>' +
        '<label class="label">默认生活模式（快进按此推进）</label><div style="margin:6px 0">';
      LS.Data.lifeModes.forEach(function (m) {
        h += '<span class="chip' + (s.lifeMode === m.id ? ' selected' : '') + '" onclick="UI.setMode(\'' + m.id + '\')">' + m.name + '</span>';
      });
      h += '</div><label class="label">现金警戒线（快进打断）</label><input type="number" id="setCashWarn" value="' + s.settings.cashWarn + '">' +
        '<label class="label">健康警戒线</label><input type="number" id="setHealthWarn" value="' + s.settings.healthWarn + '">' +
        '<label class="label">持仓异动提醒 %</label><input type="number" id="setStockAlert" value="' + s.settings.stockAlertPct + '">' +
        '<button class="btn secondary" onclick="UI.saveSettings()">保存设置</button></div>';

      // 存档管理
      h += '<div class="card"><h3>存档管理</h3>';
      [['auto', '自动存档（年末）'], ['1', '存档槽 1'], ['2', '存档槽 2'], ['3', '存档槽 3']].forEach(function (slot) {
        var info = LS.Save.info(slot[0]);
        h += '<div class="row" style="padding:7px 0"><span>' + slot[1] +
          (info ? '<br><span class="sub">' + esc(info.name) + ' · ' + info.age + '岁 · ' + info.year + '年 · 现金' + LS.fmtMoney(info.cash) + '</span>' : '<br><span class="sub">空</span>') +
          '</span><span>' +
          (slot[0] !== 'auto' ? '<button class="btn small secondary" onclick="UI.saveGame(\'' + slot[0] + '\')">保存</button>' : '') +
          (info ? '<button class="btn small" onclick="UI.loadGame(\'' + slot[0] + '\')">读取</button>' +
            '<button class="btn small danger" onclick="UI.deleteSave(\'' + slot[0] + '\')">删除</button>' : '') +
          '</span></div>';
      });
      h += '<p class="sub">读档后未来行情重新洗牌，防刷股票。</p></div>';

      // 关于
      h += '<div class="card"><h3>关于</h3>' +
        '<p class="small-text"><b>贫困书生到上市公司老板</b> · 版本 ' + LS.VERSION + '</p>' +
        '<p class="sub" style="margin:6px 0">竖屏纯文字人生模拟：22 岁贫困毕业，打工、期权、股票、彩票、爱慕者、创业——第一桶金有很多条路，每条都有代价。一局 2 小时起步，每局不可复制。</p>' +
        '<div class="row" style="padding:6px 0"><span class="label">主角</span><b>' + esc(s.name || '无名书生') + '</b></div>' +
        '<div class="row" style="padding:6px 0"><span class="label">世界种子</span><span><b>' + esc(s.seed) + '</b> ' +
        '<button class="btn small secondary" onclick="UI.copySeed()">复制种子</button></span></div>' +
        '<button class="btn secondary" onclick="UI.copyFeedback()">复制反馈快照</button></div>';

      h += '<button class="btn danger" onclick="UI.restart()">放弃这一生，重新开始</button>';
      return h;
    },

    gameOver: function (s) {
      var nw = LS.netWorth(s);
      var score = Math.round(nw / 10000 + s.reputation + s.happiness + s.health);
      var title = nw >= 100000000 ? '上市敲钟，商业传奇' : nw >= 10000000 ? '财务自由，隐形冠军'
        : nw >= 2000000 ? '中产逆袭，小有成就' : nw >= 300000 ? '安稳一生，不负韶华'
        : nw >= 0 ? '平凡是真，知足常乐' : '负债累累，愿下辈子好运';
      var h = '<h1>' + esc(s.name || '无名书生') + ' 的一生</h1><div class="card" style="margin-top:16px"><div class="label">结局</div>' +
        '<div class="big-num" style="font-size:26px">' + title + '</div>' +
        '<p class="small-text" style="margin-top:8px">' + esc(s.gameOver.text) + '</p>' +
        '<div class="grid2" style="margin-top:14px">' +
        '<div><div class="label">最终净资产</div><b>' + LS.fmtMoney(nw) + '</b></div>' +
        '<div><div class="label">巅峰净资产</div><b>' + LS.fmtMoney(s.stats.peakNetWorth) + '</b></div>' +
        '<div><div class="label">经历事件</div><b>' + s.stats.eventsSeen + ' 个</b></div>' +
        '<div><div class="label">做出决策</div><b>' + s.stats.decisions + ' 次</b></div>' +
        '<div><div class="label">综合评分</div><b>' + score + '</b></div>' +
        '<div><div class="label">种子</div><b>' + esc(s.seed) + '</b></div></div></div>';
      h += '<div class="card"><h3>人生年表</h3>';
      s.chronicle.forEach(function (c) {
        h += '<div class="log-item"><span class="muted">' + c.age + '岁 · ' + c.year + '.' + c.month + '</span> ' + esc(c.text) + '</div>';
      });
      h += '</div><button class="btn secondary" onclick="UI.copyFeedback()">复制反馈快照（' + LS.VERSION + '）</button>' +
        '<button class="btn" onclick="UI.restart()">再活一次</button>';
      return h;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
