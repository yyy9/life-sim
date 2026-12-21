// 界面渲染 v0.3：四页签（人生/工作/任务详细/设置），一个页面一个主焦点。
// 推进主按钮固定底部（primaryBar），详情操作走底部小窗口（bottom sheet）。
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

  function lockedCard(icon, title, hint) {
    return '<div class="card locked-card"><div class="row"><h3>' + icon + ' ' + title + '</h3><span class="lock-tag">未解锁</span></div>' +
      '<p class="sub">' + hint + '</p></div>';
  }

  LS.Render = {
    // ---------- 开局卡片流（下一步按钮在底部 primaryBar，不在页面中间） ----------
    startScreen: function (ui) {
      var step = ui.startStep || 0;
      var titles = ['你叫什么', '选择时代', '选择城市', '选择专业', '天赋十选三', '确认这一生'];
      var h = '<div class="start-head"><h1>贫困书生<br>到上市公司老板</h1>' +
        '<p class="sub" style="margin:8px 0 4px">竖屏纯文字人生模拟。一局 2 小时起步，每局不可复制。</p></div>';
      if (step === 0) {
        ['auto', '1', '2', '3'].forEach(function (slot) {
          var info = LS.Save.info(slot);
          if (info) h += '<button class="btn secondary" onclick="UI.loadGame(\'' + slot + '\')">继续存档（' + (slot === 'auto' ? '自动' : '槽' + slot) + '）：' + esc(info.name) + ' · ' + info.age + '岁 · ' + info.year + '年 · 现金' + LS.fmtMoney(info.cash) + '</button>';
        });
      }
      h += '<div class="step-progress"><span class="label">开局 ' + (step + 1) + '/6 · ' + titles[step] + '</span><div class="step-dots">';
      for (var i = 0; i < 6; i++) h += '<span class="dot' + (i === step ? ' active' : i < step ? ' done' : '') + '"></span>';
      h += '</div></div>';
      h += '<div class="start-card">';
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
      h += '<p class="sub" style="text-align:center;margin-top:10px">版本 ' + LS.VERSION + '</p>';
      return h;
    },

    // 顶部只留最关键的：名字/年龄/现金/净资产（只在人生页出现，不重复刷屏）
    header: function (s) {
      return '<div class="topbar"><div><b class="top-name">' + esc(s.name || '无名书生') + '</b>' +
        '<span class="sub"> ' + s.age + '岁 · ' + s.year + '年' + s.month + '月 第' + s.week + '周 · ' + LS.VERSION + '</span></div>' +
        '<button class="btn small secondary feedback-btn" onclick="UI.copyFeedback()">反馈</button></div>' +
        '<div class="hero"><div class="label">净资产</div><div class="big-num">' + LS.fmtMoney(LS.netWorth(s)) + '</div>' +
        '<div class="row hero-sub"><span>现金 <b>' + LS.fmtMoney(s.cash) + '</b></span>' +
        '<span>负债 <b class="' + (s.debt > 0 ? 'up' : '') + '">' + LS.fmtMoney(s.debt) + '</b></span>' +
        '<span>' + (s.startup ? '「' + esc(s.startup.name) + '」老板' : s.job ? esc(s.job.companyName) : '无业') + '</span></div></div>';
    },

    pageTitle: function (title, sub) {
      return '<div class="page-head"><h1>' + title + '</h1>' + (sub ? '<p class="sub">' + sub + '</p>' : '') + '</div>';
    },

    // ---------- 人生（主线：状态 + 日程 + 近况，推进按钮在底部） ----------
    lifeTab: function (s, ui) {
      var h = LS.Render.header(s);
      h += '<div class="card"><div class="grid3">' +
        attrBar('健康', s.health) + attrBar('精力', s.energy) + attrBar('幸福', s.happiness) +
        attrBar('声誉', s.reputation) + attrBar('人脉', s.network, 200) + attrBar('道德', s.morality) +
        '</div><p class="small-text muted" style="margin-top:8px">能力：专业' + Math.round(s.ability.pro) + ' · 管理' + Math.round(s.ability.mgmt) +
        ' · 销售' + Math.round(s.ability.sales) + ' · 投资' + Math.round(s.ability.invest) + '</p></div>';

      var labels = { work: '工作/公司', study: '学习', side: '副业', social: '社交', research: '投资研究', rest: '休息' };
      var total = 0; for (var k in s.schedule) total += s.schedule[k];
      h += '<div class="card"><div class="row"><h3>本周日程</h3><span class="sub">共 ' + total + '/10 点</span></div><div style="margin:8px 0">';
      LS.Data.lifeModes.forEach(function (m) {
        h += '<span class="chip' + (s.lifeMode === m.id ? ' selected' : '') + '" onclick="UI.setMode(\'' + m.id + '\')">' + m.name + '</span>';
      });
      h += '</div>';
      for (var key in labels) {
        h += '<div class="row" style="padding:6px 0"><span>' + labels[key] + '</span><div class="stepper">' +
          '<button onclick="UI.adjustSchedule(\'' + key + '\',-1)">−</button><span class="val">' + s.schedule[key] + '</span>' +
          '<button onclick="UI.adjustSchedule(\'' + key + '\',1)">+</button></div></div>';
      }
      if (total !== 10) h += '<p class="sub">日程要凑满 10 点才能推进（还差 ' + (10 - total) + ' 点）。</p>';
      h += '</div>';

      h += '<div class="card"><h3>近况</h3>';
      if (!s.log.length) h += '<p class="sub">暂无记录。去「工作」页找份工作，先站稳脚跟。</p>';
      s.log.slice(0, 8).forEach(function (l) {
        h += '<div class="log-item ' + l.kind + '"><span class="muted">' + l.y + '.' + l.m + '</span> ' + esc(l.text) + '</div>';
      });
      h += '</div>';
      return h;
    },

    // ---------- 工作（赚钱玩法分区，渐进解锁，下滑浏览） ----------
    workTab: function (s, ui) {
      LS.Unlock.ensure(s);
      var h = LS.Render.pageTitle('工作', '赚钱的路都在这里，一条一条解锁。现金 ' + LS.fmtMoney(s.cash));

      // 职业（开局可见）
      h += '<h2 class="section-title">职业</h2>';
      if (s.startup) {
        h += '<div class="card"><h3>「' + esc(s.startup.name) + '」老板</h3><p class="small-text">' + s.startup.trackName + ' · 持股' + Math.round(s.startup.equity * 100) + '%。经营在下方「创业开公司」区。</p></div>';
      } else if (s.job) {
        h += '<div class="card"><div class="row"><h3>' + esc(s.job.companyName) + '</h3><span class="sub">' + s.job.typeName + '</span></div>' +
          '<p class="small-text">月薪 <b>' + LS.fmtMoney(s.job.salary) + '</b> · 绩效 ' + Math.round(s.job.perf) + ' · 在职 ' + s.job.monthsInJob + ' 个月</p>';
        if (s.options && !s.options.resolved) {
          h += '<p class="small-text" style="margin-top:6px">期权 ' + s.options.shares.toLocaleString() + ' 股 · 已 vesting ' + s.options.vestedMonths + '/48 个月 · 纸面价值约 <b>' + LS.fmtMoney(s.options.paperValue) + '</b></p>';
        }
        h += '<div style="margin-top:8px"><button class="btn small secondary" onclick="UI.refreshOffers()">看新机会（跳槽）</button>' +
          '<button class="btn small secondary" onclick="UI.quitJob()">辞职</button></div></div>';
      } else {
        h += '<div class="card"><p class="small-text">你现在没有工作。房租和吃饭每天都在烧钱。</p>' +
          '<button class="btn" onclick="UI.refreshOffers()">查看工作机会</button></div>';
      }
      if (ui.offers && ui.offers.length && !s.startup) {
        h += '<div class="card"><h3>可选公司（点开看详情）</h3>';
        ui.offers.forEach(function (o, i) {
          h += '<div class="row list-row" onclick="UI.openOffer(' + i + ')"><span><b>' + esc(o.companyName) + '</b> <span class="sub">' + o.typeName + '</span></span>' +
            '<span>月薪 <b>' + LS.fmtMoney(o.salary) + '</b> <span class="muted">›</span></span></div>';
        });
        h += '<button class="btn small secondary" onclick="UI.refreshOffers()">换一批</button></div>';
      }

      // 爱慕者（事件触发后出现）
      h += '<h2 class="section-title">人脉与爱慕者</h2>';
      if (!s.unlocks.admirers) {
        h += lockedCard('♡', '爱慕者', LS.Unlock.hint('admirers'));
      } else {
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
      }

      // 彩票
      h += '<h2 class="section-title">彩票</h2>';
      if (!s.unlocks.lottery) {
        h += lockedCard('🎟', '彩票', LS.Unlock.hint('lottery'));
      } else {
        h += '<div class="card"><p class="small-text">累计投入 ' + LS.fmtMoney(s.lottery.spent) + '，中奖 ' + LS.fmtMoney(s.lottery.won) + '。期望为负，买的是梦想，别上头。</p>' +
          '<div style="margin-top:8px"><button class="btn small" onclick="UI.buyLotto(1)">大乐透1注 ¥5</button>' +
          '<button class="btn small" onclick="UI.buyLotto(10)">大乐透10注 ¥50</button>' +
          '<button class="btn small secondary" onclick="UI.buyScratch(1)">刮刮乐1张 ¥20</button>' +
          '<button class="btn small secondary" onclick="UI.buyScratch(5)">刮刮乐5张 ¥100</button></div></div>';
      }

      // 股票投资
      h += '<h2 class="section-title">股票投资</h2>';
      if (!s.unlocks.stocks) {
        h += lockedCard('↗', '股票投资', LS.Unlock.hint('stocks') + '（当前现金 ' + LS.fmtMoney(s.cash) + '）');
      } else {
        var holdingIds = Object.keys(s.stocks.holdings);
        h += '<div class="card"><div class="row"><h3>股市（虚构）</h3><span class="sub">宏观：' + s.stocks.macro + '</span></div>' +
          '<p class="sub">大涨跌必有新闻，点公司打开小窗口交易。</p>';
        if (holdingIds.length) {
          h += '<h3 style="margin-top:12px">我的持仓</h3>';
          holdingIds.forEach(function (id) {
            var c = LS.Systems.Stocks.company(s, id), hd = s.stocks.holdings[id];
            var pl = (c.price - hd.avgCost) * hd.shares;
            h += '<div class="row list-row" onclick="UI.openStock(\'' + c.id + '\')"><span><b>' + c.name + '</b> ' + hd.shares + '股<br><span class="sub">成本¥' + hd.avgCost.toFixed(2) + ' 现价¥' + c.price.toFixed(2) + '</span></span>' +
              '<b class="' + (pl >= 0 ? 'up' : 'down') + '">' + LS.fmtMoney(pl) + '</b></div>';
          });
        }
        h += '<h3 style="margin-top:12px">全部公司（下滑浏览）</h3>';
        s.stocks.companies.slice().sort(function (a, b) { return b.changePct - a.changePct; }).forEach(function (c) {
          h += '<div class="row list-row" onclick="UI.openStock(\'' + c.id + '\')">' +
            '<span><b>' + c.name + '</b> <span class="sub">' + c.sector + (c.dead ? ' · 已退市' : '') + '</span></span>' +
            '<span>¥' + c.price.toFixed(2) + ' <b class="' + (c.changePct >= 0 ? 'up' : 'down') + '">' + (c.changePct >= 0 ? '+' : '') + c.changePct.toFixed(1) + '%</b> <span class="muted">›</span></span></div>';
        });
        h += '</div>';
        h += '<div class="card"><h3>市场新闻</h3>';
        s.stocks.news.slice(0, 8).forEach(function (n) {
          h += '<div class="log-item"><span class="muted">' + n.y + '.' + n.m + '</span> ' + esc(n.text) + '</div>';
        });
        h += '</div>';
      }

      // 创业开公司
      h += '<h2 class="section-title">创业开公司</h2>';
      if (!s.unlocks.startup && !s.startup) {
        h += lockedCard('▦', '创业开公司', LS.Unlock.hint('startup') + '（当前现金 ' + LS.fmtMoney(s.cash) + ' · 人脉 ' + Math.round(s.network) + '）');
      } else if (!s.startup) {
        h += '<div class="card"><h3>选赛道（点开看详情）</h3><p class="sub">启动至少 ¥80,000，之后每月为现金流负责。</p>';
        LS.Data.tracks.forEach(function (t) {
          h += '<div class="row list-row" onclick="UI.openTrack(\'' + t.id + '\')"><span><b>' + t.name + '</b><br><span class="sub">' + t.desc + '</span></span><span class="muted">›</span></div>';
        });
        h += '</div>';
      } else {
        var c = s.startup;
        h += '<div class="card"><div class="label">' + c.trackName + ' · ' + c.round + '</div><h1 style="font-size:24px">' + esc(c.name) + '</h1>' +
          '<div class="grid2" style="margin-top:12px">' +
          '<div><div class="label">公司现金</div><b class="' + (c.cash < 0 ? 'up' : '') + '">' + LS.fmtMoney(c.cash) + '</b></div>' +
          '<div><div class="label">估值（持股' + Math.round(c.equity * 100) + '%）</div><b>' + LS.fmtMoney(c.valuation) + '</b></div>' +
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
          '<button class="btn small secondary" onclick="UI.takeSalary(20000)">支取2万到个人</button>' +
          '<button class="btn" onclick="UI.openFundraise()">融资谈判</button></div>';
      }
      return h;
    },

    // ---------- 任务详细（目标链 + 年表） ----------
    tasksTab: function (s, ui) {
      var h = LS.Render.pageTitle('任务详细', esc(s.name || '无名书生') + ' · ' + s.age + '岁 · 净资产 ' + LS.fmtMoney(LS.netWorth(s)));
      h += '<div class="card"><h3>人生目标</h3>';
      LS.Render.goals(s).forEach(function (g) {
        var icon = g.status === 'done' ? '✓' : g.status === 'current' ? '◎' : '○';
        var tag = g.status === 'done' ? '已完成' : g.status === 'current' ? '进行中' : '未解锁';
        h += '<div class="row goal ' + g.status + '" style="padding:7px 0"><span>' + icon + ' ' + g.name +
          '<br><span class="sub">' + g.hint + '</span></span><span class="sub">' + tag + '</span></div>';
      });
      h += '</div>';
      h += '<div class="card"><h3>人生年表</h3>';
      s.chronicle.slice().reverse().forEach(function (c) {
        h += '<div class="log-item"><span class="muted">' + c.age + '岁 · ' + c.year + '.' + c.month + '</span> ' + esc(c.text) + '</div>';
      });
      h += '</div>';
      h += '<button class="btn secondary" onclick="UI.copyFeedback()">复制反馈快照</button>';
      return h;
    },

    goals: function (s) {
      var nw = LS.netWorth(s);
      var list = [
        { name: '站稳脚跟：找到一份工作', done: !!(s.job || s.startup), hint: '先有收入，再谈梦想' },
        { name: '还清负债', done: s.debt <= 0, hint: '助学贷款 ¥24,000 是起点' },
        { name: '月薪过万', done: !!(s.job && s.job.salary >= 10000) || !!s.startup, hint: '跳槽、晋升或创业' },
        { name: '攒到第一桶金（现金 ¥10万）', done: s.cash >= 100000, hint: '打工、副业、投资、期权、彩票……' },
        { name: '净资产突破 ¥100万', done: nw >= 1000000, hint: '让钱开始为你打工' },
        { name: '创办自己的公司', done: !!s.startup, hint: '现金 ¥80,000 + 人脉 20 解锁创业' },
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

    // ---------- 设置 ----------
    settingsTab: function (s, ui) {
      var h = LS.Render.pageTitle('设置', '');
      var mode = LS.Theme ? LS.Theme.get() : 'auto';
      h += '<div class="card"><h3>外观主题</h3><div class="segmented">';
      [['light', '浅色'], ['dark', '深色'], ['auto', '跟随系统']].forEach(function (m) {
        h += '<button class="seg' + (mode === m[0] ? ' selected' : '') + '" onclick="UI.setTheme(\'' + m[0] + '\')">' + m[1] + '</button>';
      });
      h += '</div><p class="sub" style="margin-top:8px">立即生效并记住选择；跟随系统时随手机深/浅色模式自动切换。</p></div>';

      h += '<div class="card"><div class="row"><span><b>人生目标</b><br><span class="sub">目标链与年表在「任务详细」页</span></span>' +
        '<button class="btn small secondary" onclick="UI.setTab(\'tasks\')">去看看 ›</button></div></div>';

      h += '<div class="card"><h3>游戏设置</h3>' +
        '<label class="label">默认生活模式（快进按此推进）</label><div style="margin:6px 0">';
      LS.Data.lifeModes.forEach(function (m) {
        h += '<span class="chip' + (s.lifeMode === m.id ? ' selected' : '') + '" onclick="UI.setMode(\'' + m.id + '\')">' + m.name + '</span>';
      });
      h += '</div><label class="label">现金警戒线（快进打断）</label><input type="number" id="setCashWarn" value="' + s.settings.cashWarn + '">' +
        '<label class="label">健康警戒线</label><input type="number" id="setHealthWarn" value="' + s.settings.healthWarn + '">' +
        '<label class="label">持仓异动提醒 %</label><input type="number" id="setStockAlert" value="' + s.settings.stockAlertPct + '">' +
        '<button class="btn secondary" onclick="UI.saveSettings()">保存设置</button></div>';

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

      h += '<div class="card"><h3>关于</h3>' +
        '<p class="small-text"><b>贫困书生到上市公司老板</b> · 版本 ' + LS.VERSION + '</p>' +
        '<p class="sub" style="margin:6px 0">竖屏纯文字人生模拟：22 岁贫困毕业，打工、期权、股票、彩票、爱慕者、创业——赚钱的路一条一条解锁，每条都有代价。</p>' +
        '<div class="row" style="padding:6px 0"><span class="label">主角</span><b>' + esc(s.name || '无名书生') + '</b></div>' +
        '<div class="row" style="padding:6px 0"><span class="label">世界种子</span><span><b>' + esc(s.seed) + '</b> ' +
        '<button class="btn small secondary" onclick="UI.copySeed()">复制种子</button></span></div>' +
        '<button class="btn secondary" onclick="UI.copyFeedback()">复制反馈快照</button></div>';

      h += '<button class="btn danger" onclick="UI.restart()">放弃这一生，重新开始</button>';
      return h;
    },

    // ---------- 底部主按钮区（固定在行动栏上方，拇指区） ----------
    primaryBar: function (ui) {
      if (ui.screen === 'start') {
        var step = ui.startStep || 0;
        var h = '<div class="primary-row">';
        if (step > 0) h += '<button class="btn secondary primary-back" onclick="UI.startBack()">← 上一步</button>';
        if (step < 5) {
          var canNext = step !== 4 || ui.talents.length === 3;
          h += '<button class="btn primary-main" ' + (canNext ? '' : 'disabled') + ' onclick="UI.startNext()">' +
            (step === 4 && ui.talents.length !== 3 ? '先选满 3 个天赋（' + ui.talents.length + '/3）' : '下一步 →') + '</button>';
        } else {
          h += '<button class="btn primary-main" onclick="UI.startGame()">开始这一生</button>';
        }
        return h + '</div>';
      }
      if (!ui.state) return '';
      if (ui.state.gameOver) {
        return '<div class="primary-row"><button class="btn primary-main" onclick="UI.restart()">再活一次</button></div>';
      }
      if (ui.tab !== 'life') return '';
      var s = ui.state, total = 0;
      for (var k in s.schedule) total += s.schedule[k];
      return '<div class="primary-ff">' +
        '<button class="ff-btn" onclick="UI.fastForward(\'month\')">⏩ 月末发薪</button>' +
        '<button class="ff-btn" onclick="UI.fastForward(\'quarter\')">⏩ 季度末</button>' +
        '<button class="ff-btn" onclick="UI.fastForward(\'year\')">⏩ 年末</button></div>' +
        '<div class="primary-row"><button class="btn primary-main" ' + (total !== 10 ? 'disabled' : '') +
        ' onclick="UI.advanceWeek()">推进一周</button></div>';
    },

    // ---------- 底部小窗口（bottom sheet） ----------
    stockSheet: function (s, id) {
      var c = LS.Systems.Stocks.company(s, id);
      if (!c) return '';
      var hd = s.stocks.holdings[id];
      var blocks = '▁▂▃▄▅▆▇█';
      var hist = c.history.slice(-24);
      var mn = Math.min.apply(null, hist), mx = Math.max.apply(null, hist);
      var spark = hist.map(function (p) { return blocks[Math.min(7, Math.floor((p - mn) / Math.max(mx - mn, 0.01) * 8))]; }).join('');
      var news = s.stocks.news.filter(function (n) { return n.text.indexOf(c.name) >= 0; }).slice(0, 5);
      var h = '<div class="sheet-handle"></div><div class="row"><h2 style="margin:0">' + c.name + ' <span class="sub">' + c.sector + '</span></h2>' +
        '<b class="' + (c.changePct >= 0 ? 'up' : 'down') + '">¥' + c.price.toFixed(2) + ' (' + (c.changePct >= 0 ? '+' : '') + c.changePct.toFixed(1) + '%)</b></div>' +
        '<div class="spark ' + (c.changePct >= 0 ? 'up' : 'down') + '" style="margin:10px 0">' + spark + '</div>' +
        '<p class="small-text">' + LS.Systems.Stocks.insight(s, c.id) + '</p>';
      if (hd) {
        var pl = (c.price - hd.avgCost) * hd.shares;
        h += '<div class="card" style="margin-top:12px"><div class="row"><span>持仓 ' + hd.shares + '股</span><b class="' + (pl >= 0 ? 'up' : 'down') + '">盈亏 ' + LS.fmtMoney(pl) + '</b></div>' +
          '<p class="sub">成本¥' + hd.avgCost.toFixed(2) + (hd.stopLoss ? ' · 止损¥' + hd.stopLoss.toFixed(2) : '') + '</p></div>';
      }
      if (news.length) {
        h += '<h3 style="margin-top:14px">相关新闻</h3>';
        news.forEach(function (n) { h += '<div class="log-item"><span class="muted">' + n.y + '.' + n.m + '</span> ' + esc(n.text) + '</div>'; });
      }
      h += '<div style="margin-top:14px">' +
        '<button class="btn small secondary" onclick="UI.researchStock(\'' + c.id + '\')">调研（耗精力）</button>' +
        '<button class="btn small" onclick="UI.buyStock(\'' + c.id + '\',10000)">买1万</button>' +
        '<button class="btn small" onclick="UI.buyStock(\'' + c.id + '\',50000)">买5万</button>' +
        '<button class="btn small secondary" onclick="UI.buyStock(\'' + c.id + '\',0)">全仓</button>' +
        '<button class="btn small secondary" onclick="UI.sellStock(\'' + c.id + '\',0.5)">卖一半</button>' +
        '<button class="btn small secondary" onclick="UI.sellStock(\'' + c.id + '\',1)">清仓</button>' +
        '<button class="btn small secondary" onclick="UI.stopLoss(\'' + c.id + '\',0.1)">止损-10%</button>' +
        '<button class="btn small secondary" onclick="UI.stopLoss(\'' + c.id + '\',0.2)">止损-20%</button></div>' +
        '<p class="sub" style="margin-top:8px">现金 ' + LS.fmtMoney(s.cash) + ' · 下滑或点空白处关闭</p>';
      return h;
    },

    offerSheet: function (s, o, i) {
      if (!o) return '';
      var h = '<div class="sheet-handle"></div><div class="row"><h2 style="margin:0">' + esc(o.companyName) + '</h2><span class="sub">' + o.typeName + '</span></div>' +
        '<div class="big-num" style="margin:10px 0">' + LS.fmtMoney(o.salary) + '<span class="sub"> /月</span></div>' +
        '<p class="small-text">' + o.desc + '</p>';
      if (o.type === 'startup') {
        h += '<div class="card" style="margin-top:12px"><p class="small-text">赛道：' + o.track + ' · ' + o.round + '<br>' + o.founderHint +
          '<br>期权：<b>' + o.optionShares.toLocaleString() + ' 股</b>，4年 vesting。上市暴富，倒闭归零。</p></div>';
      }
      h += '<button class="btn" onclick="UI.acceptJob(' + i + ')">加入这家公司</button>' +
        '<button class="btn secondary" onclick="UI.closeSheet()">再看看别的</button>';
      return h;
    },

    trackSheet: function (s, t) {
      if (!t) return '';
      return '<div class="sheet-handle"></div><h2 style="margin:0">' + t.name + '</h2>' +
        '<p class="small-text" style="margin:10px 0">' + t.desc + '</p>' +
        '<p class="sub">参考启动成本约 ' + LS.fmtMoney(t.baseCost) + ' · 毛利 ' + Math.round(t.margin * 100) + '% · 风险 ' + t.risk + '</p>' +
        '<label class="label" style="display:block;margin-top:14px">启动投入（至少 ¥80,000，现金 ' + LS.fmtMoney(s.cash) + '）</label>' +
        '<input type="number" id="startupAmount" value="' + Math.min(Math.max(s.cash, 0), 300000) + '" step="10000">' +
        '<input type="text" id="startupName" placeholder="公司名（留空随机）">' +
        '<button class="btn" ' + (s.cash < 80000 ? 'disabled' : '') + ' onclick="UI.startStartup(\'' + t.id + '\')">创办公司</button>' +
        '<button class="btn secondary" onclick="UI.closeSheet()">再看看别的赛道</button>';
    },

    fundraiseSheet: function (s) {
      return '<div class="sheet-handle"></div><h2 style="margin:0">融资谈判</h2>' +
        '<p class="sub" style="margin:8px 0">想要多少钱、愿意让多少股权。让得越多越容易成，但你的控制权越少。当前估值 ' + LS.fmtMoney(s.startup.valuation) + '，你持股' + Math.round(s.startup.equity * 100) + '%。</p>' +
        '<label class="label">融资金额</label><input type="number" id="fundAmount" value="1000000" step="100000">' +
        '<label class="label">让出股权 %</label><input type="number" id="fundEquity" value="15" min="1" max="49">' +
        '<button class="btn" onclick="UI.fundraise()">去路演谈判</button>' +
        '<button class="btn secondary" onclick="UI.closeSheet()">先不融</button>';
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
      h += '</div><button class="btn secondary" onclick="UI.copyFeedback()">复制反馈快照（' + LS.VERSION + '）</button>';
      return h;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
