// 控制器：状态、页面切换、弹窗队列、所有按钮动作
(function (g) {
  'use strict';
  var LS = g.LS = g.LS || {};

  var ui = {
    screen: 'start', tab: 'life',
    eraId: '2026', cityId: 'newtier1', majorId: 'cs',
    talentPool: [], talents: [], seed: '', name: '', startStep: 0,
    selectedStock: null, trackId: null,
    modalQueue: [], state: null
  };

  function drawTalentPool() {
    var tmp = { rngState: LS.RNG.hashSeed(String(Date.now()) + Math.random()) };
    ui.talentPool = LS.RNG.shuffle(tmp, LS.Data.talents.map(function (t) { return t.id; })).slice(0, 10);
    ui.talents = [];
  }
  drawTalentPool();

  function render() {
    var app = document.getElementById('app');
    var tabbar = document.getElementById('tabbar');
    if (ui.screen === 'start') {
      app.innerHTML = LS.Render.startScreen(ui);
      tabbar.style.display = 'none';
    } else if (ui.state && ui.state.gameOver) {
      app.innerHTML = LS.Render.gameOver(ui.state);
      tabbar.style.display = 'none';
    } else {
      var s = ui.state;
      var html = ui.tab === 'life' ? LS.Render.lifeTab(s, ui)
        : ui.tab === 'invest' ? LS.Render.investTab(s, ui)
        : ui.tab === 'people' ? LS.Render.peopleTab(s, ui)
        : ui.tab === 'company' ? LS.Render.companyTab(s, ui)
        : ui.tab === 'settings' ? LS.Render.settingsTab(s, ui)
        : LS.Render.chronicleTab(s, ui);
      app.innerHTML = html;
      tabbar.style.display = 'flex';
      var tabs = tabbar.querySelectorAll('button');
      tabs.forEach(function (b) { b.classList.toggle('active', b.dataset.tab === ui.tab); });
    }
    renderModal();
  }

  function renderModal() {
    var mask = document.getElementById('modalMask');
    var modal = document.getElementById('modal');
    if (!ui.modalQueue.length) { mask.style.display = 'none'; return; }
    var m = ui.modalQueue[0];
    mask.style.display = 'flex';
    modal.innerHTML = m.html;
  }

  function showModal(html) { ui.modalQueue.push({ html: html }); renderModal(); }
  function closeModal() { ui.modalQueue.shift(); render(); }
  function toast(text) {
    var t = document.createElement('div');
    t.className = 'toast'; t.textContent = text;
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 3200);
  }

  function copyText(text, okMsg) {
    function legacy() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.focus(); ta.select();
        var ok = document.execCommand && document.execCommand('copy');
        ta.remove(); return !!ok;
      } catch (e) { return false; }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(okMsg); },
        function () { toast(legacy() ? okMsg : '复制失败，请手动记下：' + text); });
    } else {
      toast(legacy() ? okMsg : '复制失败，请手动记下：' + text);
    }
  }

  function showEvent(pending) {
    ui.state.pendingEvent = pending;
    var h = '<div class="label">' + pending.cat + '事件 · ' + ui.state.age + '岁 ' + ui.state.year + '年' + ui.state.month + '月</div>' +
      '<h2 style="margin-top:6px">' + LS.esc(pending.title) + '</h2>' +
      '<p class="small-text" style="font-size:16px;line-height:1.7;margin:10px 0 16px">' + LS.esc(pending.text) + '</p>';
    pending.choices.forEach(function (c) {
      h += '<button class="btn choice" onclick="UI.chooseEvent(' + c.idx + ')">' + LS.esc(c.label) +
        (c.hint ? '<span class="hint">' + LS.esc(c.hint) + '</span>' : '') + '</button>';
    });
    showModal(h);
  }

  function handleAdvanceResult(r) {
    if (r.yearReport) {
      var y = r.yearReport;
      showModal('<div class="label">年末结算</div><h2 style="margin-top:6px">' + y.year + '年 · ' + y.age + '岁</h2>' +
        '<div class="card" style="margin-top:12px">' +
        '<div class="row"><span>年收入</span><b>' + LS.fmtMoney(y.income) + '</b></div>' +
        '<div class="row"><span>年支出</span><b>' + LS.fmtMoney(y.expense) + '</b></div>' +
        '<div class="row"><span>投资盈亏</span><b class="' + (y.investPL >= 0 ? 'up' : 'down') + '">' + LS.fmtMoney(y.investPL) + '</b></div>' +
        '<div class="row"><span>净资产</span><b>' + LS.fmtMoney(y.netWorth) + '（' + (y.netWorthChange >= 0 ? '+' : '') + LS.fmtMoney(y.netWorthChange) + '）</b></div>' +
        (y.note ? '<p class="small-text" style="margin-top:8px">' + LS.esc(y.note) + '</p>' : '') + '</div>' +
        '<button class="btn" onclick="UI.closeModal()">继续</button>');
    }
    if (r.alerts && r.alerts.length) {
      showModal('<div class="label">需要你处理</div><h2 style="margin-top:6px">快进停下了</h2>' +
        r.alerts.map(function (a) { return '<div class="card" style="margin-top:10px"><p class="small-text">' + LS.esc(a.text) + '</p></div>'; }).join('') +
        '<button class="btn" onclick="UI.closeModal()">知道了</button>');
    }
    if (r.event) showEvent(r.event);
    if (ui.state.gameOver) ui.modalQueue = [];
  }

  g.UI = {
    pickStart: function (key, val) { ui[key] = val; render(); },
    startField: function (key, val) { ui[key] = val; }, // 输入不重渲染，保焦点
    startNext: function () { if (ui.startStep < 5) ui.startStep++; render(); var sc = document.getElementById('screenScroll'); if (sc) sc.scrollTop = 0; },
    startBack: function () { if (ui.startStep > 0) ui.startStep--; render(); var sc = document.getElementById('screenScroll'); if (sc) sc.scrollTop = 0; },
    randomName: function () { ui.name = LS.randomName(); render(); },
    randomSeed: function () { ui.seed = 'seed-' + Math.random().toString(36).slice(2, 8); render(); },
    copySeed: function () {
      var seed = ui.state ? ui.state.seed : (ui.seed || '').trim();
      if (!seed) { toast('种子还是空的（留空=随机），先点「随机种子」生成一个再复制。'); return; }
      copyText(seed, '种子已复制：' + seed + '，发给朋友可打同一世界线。');
    },
    setTheme: function (mode) { LS.Theme.set(mode); render(); toast('主题已切换：' + (mode === 'light' ? '浅色' : mode === 'dark' ? '深色' : '跟随系统')); },
    deleteSave: function (slot) { LS.Save.erase(slot); toast('已删除' + (slot === 'auto' ? '自动存档' : '存档槽' + slot)); render(); },
    toggleTalent: function (id) {
      var i = ui.talents.indexOf(id);
      if (i >= 0) ui.talents.splice(i, 1);
      else if (ui.talents.length < 3) ui.talents.push(id);
      render();
    },
    redrawTalents: function () { drawTalentPool(); render(); },
    startGame: function () {
      var seed = (ui.seed || '').trim();
      ui.state = LS.newGame({ name: (ui.name || '').trim() || undefined, eraId: ui.eraId, cityId: ui.cityId, majorId: ui.majorId, talents: ui.talents, seed: seed || undefined });
      ui.screen = 'game'; ui.tab = 'life';
      LS.Save.save(ui.state, 'auto');
      render();
      showModal('<h2>22岁，毕业了</h2><p class="small-text" style="line-height:1.7;margin:10px 0">现金 ¥3,000，助学贷款 ¥24,000。先找份工作站稳脚跟——注意初创公司的 offer：工资低，但期权可能让你一夜翻身，也可能归零。股票、彩票、副业、爱慕者、创业，每条路都有代价。</p><button class="btn" onclick="UI.closeModal();UI.findJob()">看工作 offer</button>');
    },
    loadGame: function (slot) {
      var s = LS.Save.load(slot);
      if (!s) { toast('存档不存在'); return; }
      ui.state = s; ui.screen = 'game'; ui.tab = 'life'; ui.modalQueue = [];
      render(); toast('读档成功。未来行情已重新洗牌。');
    },
    saveGame: function (slot) { LS.Save.save(ui.state, slot); toast('已存档到槽' + slot); render(); },
    restart: function () { ui.screen = 'start'; ui.state = null; ui.modalQueue = []; ui.startStep = 0; drawTalentPool(); render(); },
    setTab: function (tab) { ui.tab = tab; render(); var sc = document.getElementById('screenScroll'); if (sc) sc.scrollTop = 0; window.scrollTo(0, 0); },
    closeModal: closeModal,

    setMode: function (id) {
      var mode = LS.Data.lifeModes.filter(function (m) { return m.id === id; })[0];
      ui.state.lifeMode = id;
      ui.state.schedule = Object.assign({}, mode.schedule);
      render();
    },
    adjustSchedule: function (key, delta) {
      var sc = ui.state.schedule;
      sc[key] = LS.clamp(sc[key] + delta, 0, 10);
      render();
    },
    advanceWeek: function () {
      var r = LS.Time.advanceWeek(ui.state);
      render(); handleAdvanceResult(r);
    },
    fastForward: function (kind) {
      var weeks = LS.Time.weeksToSavePoint(ui.state, kind);
      var r = LS.Time.fastForward(ui.state, weeks);
      render();
      if (r.stoppedReason === 'done') toast('快进完成：推进了 ' + r.weeksAdvanced + ' 周，一切平稳。');
      handleAdvanceResult(r);
    },
    chooseEvent: function (idx) {
      var result = LS.EventEngine.resolve(ui.state, ui.state.pendingEvent, idx);
      ui.state.pendingEvent = null;
      ui.modalQueue.shift();
      showModal('<p class="small-text" style="font-size:16px;line-height:1.7">' + LS.esc(result) + '</p><button class="btn" onclick="UI.closeModal()">继续</button>');
      render();
    },

    findJob: function () {
      var offers = LS.Systems.Career.genOffers(ui.state);
      ui.pendingOffers = offers;
      var h = '<div class="label">求职</div><h2 style="margin-top:6px">三个 offer，选一个</h2>';
      offers.forEach(function (o, i) {
        h += '<div class="card"><div class="row"><h3>' + LS.esc(o.companyName) + '</h3><span class="sub">' + o.typeName + '</span></div>' +
          '<p class="small-text">月薪 <b>' + LS.fmtMoney(o.salary) + '</b> · ' + o.desc + '</p>';
        if (o.type === 'startup') {
          h += '<p class="small-text" style="margin-top:6px">赛道：' + o.track + ' · ' + o.round + '<br>' + o.founderHint +
            '<br>期权：<b>' + o.optionShares.toLocaleString() + ' 股</b>，4年 vesting。上市暴富，倒闭归零。</p>';
        }
        h += '<button class="btn" onclick="UI.acceptJob(' + i + ')">接受这个 offer</button></div>';
      });
      h += '<button class="btn secondary" onclick="UI.closeModal()">都不满意，再等等</button>';
      showModal(h);
    },
    acceptJob: function (i) {
      if (!ui.pendingOffers) return;
      if (ui.state.job) LS.Systems.Career.quitJob(ui.state);
      LS.Systems.Career.acceptOffer(ui.state, ui.pendingOffers[i]);
      ui.modalQueue = [];
      render(); toast('入职成功！排好日程，推进时间吧。');
    },
    quitJob: function () { LS.Systems.Career.quitJob(ui.state); render(); toast('已辞职。'); },

    selectStock: function (id) { ui.selectedStock = id; render(); },
    researchStock: function (id) { toast(LS.Systems.Stocks.research(ui.state, id)); render(); },
    buyStock: function (id, amount) {
      if (amount === 0) amount = ui.state.cash;
      toast(LS.Systems.Stocks.buy(ui.state, id, amount)); render();
    },
    sellStock: function (id, frac) { toast(LS.Systems.Stocks.sell(ui.state, id, frac)); render(); },
    stopLoss: function (id, pct) { toast(LS.Systems.Stocks.setStopLoss(ui.state, id, pct)); render(); },
    buyLotto: function (n) { toast(LS.Systems.Lottery.buyLotto(ui.state, n)); render(); },
    buyScratch: function (n) { toast(LS.Systems.Lottery.buyScratch(ui.state, n)); render(); },

    admirer: function (name, verb) {
      var result = LS.Systems.Admirers.interact(ui.state, name, verb);
      render();
      showModal('<p class="small-text" style="font-size:16px;line-height:1.7">' + LS.esc(result) + '</p><button class="btn" onclick="UI.closeModal()">继续</button>');
    },

    pickTrack: function (id) { ui.trackId = id; render(); },
    startStartup: function () {
      var amount = parseInt(document.getElementById('startupAmount').value, 10) || 0;
      var name = document.getElementById('startupName').value.trim();
      toast(LS.Systems.Startup.start(ui.state, ui.trackId, amount, name || undefined));
      render();
    },
    hire: function (n) { toast(LS.Systems.Startup.hire(ui.state, n)); render(); },
    layoff: function (n) { toast(LS.Systems.Startup.layoff(ui.state, n)); render(); },
    marketing: function (amt) { toast(LS.Systems.Startup.marketingPush(ui.state, amt)); render(); },
    setPrice: function (lvl) { toast(LS.Systems.Startup.setPrice(ui.state, lvl)); render(); },
    takeSalary: function (amt) { toast(LS.Systems.Startup.takeSalary(ui.state, amt)); render(); },
    fundraise: function () {
      var amount = parseInt(document.getElementById('fundAmount').value, 10) || 0;
      var equity = (parseFloat(document.getElementById('fundEquity').value) || 15) / 100;
      var result = LS.Systems.Startup.fundraise(ui.state, amount, equity);
      render();
      showModal('<p class="small-text" style="font-size:16px;line-height:1.7">' + LS.esc(result) + '</p><button class="btn" onclick="UI.closeModal()">继续</button>');
    },
    saveSettings: function () {
      ui.state.settings.cashWarn = parseInt(document.getElementById('setCashWarn').value, 10) || 2000;
      ui.state.settings.healthWarn = parseInt(document.getElementById('setHealthWarn').value, 10) || 35;
      ui.state.settings.stockAlertPct = parseFloat(document.getElementById('setStockAlert').value) || 8;
      toast('设置已保存'); render();
    },
    copyFeedback: function () {
      if (!ui.state) { toast('先开始一局，再复制反馈快照。'); return; }
      var text = LS.Feedback.buildSnapshot(ui.state);
      function fallback() {
        showModal('<div class="label">试玩反馈 ' + LS.VERSION + '</div><h2 style="margin-top:6px">手动复制这段</h2>' +
          '<p class="sub" style="margin:8px 0">自动复制不可用，长按/全选下面文本复制，粘贴到聊天里，再补一句你的问题或建议。</p>' +
          '<textarea id="feedbackText" rows="14" readonly>' + LS.esc(text) + '</textarea>' +
          '<button class="btn" onclick="UI.closeModal()">关闭</button>');
        var ta = document.getElementById('feedbackText');
        if (ta) { ta.focus(); ta.select(); }
      }
      function legacyCopy() {
        try {
          var ta = document.createElement('textarea');
          ta.value = text;
          ta.style.position = 'fixed'; ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.focus(); ta.select();
          var ok = document.execCommand && document.execCommand('copy');
          ta.remove();
          return !!ok;
        } catch (e) { return false; }
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          toast('反馈快照已复制，粘贴到聊天里发我就行。');
        }, function () {
          if (legacyCopy()) toast('反馈快照已复制，粘贴到聊天里发我就行。');
          else fallback();
        });
      } else if (legacyCopy()) {
        toast('反馈快照已复制，粘贴到聊天里发我就行。');
      } else {
        fallback();
      }
    }
  };

  function tickClock() {
    var el = document.getElementById('statusTime');
    if (!el) return;
    var d = new Date();
    el.textContent = d.getHours() + ':' + (d.getMinutes() < 10 ? '0' : '') + d.getMinutes();
  }
  document.addEventListener('DOMContentLoaded', function () {
    if (LS.Theme) LS.Theme.init();
    tickClock(); setInterval(tickClock, 20000);
    render();
  });
})(window);
