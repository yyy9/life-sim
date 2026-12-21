// 股票系统：虚构公司每局随机生成基本面，新闻驱动涨跌，不可复制
(function (g) {
  'use strict';
  var LS = g.LS = g.LS || {};
  LS.Systems = LS.Systems || {};

  function init(state) {
    var companies = [];
    var usedNames = {};
    var sectors = LS.Data.sectors;
    for (var i = 0; i < 28; i++) {
      var sector = sectors[i % sectors.length];
      var name;
      do {
        name = LS.RNG.pick(state, LS.Data.companyNameParts.prefix) + LS.Data.companyNameParts.suffix[sector];
      } while (usedNames[name]);
      usedNames[name] = true;
      var quality = LS.RNG.range(state, 0.05, 0.95); // 基本面质量（隐藏）
      companies.push({
        id: 'c' + i, name: name, sector: sector,
        price: Math.round(LS.RNG.range(state, 4, 90) * 100) / 100,
        prevPrice: 0, changePct: 0,
        quality: quality,
        growth: LS.RNG.range(state, -0.02, 0.10) * (0.4 + quality), // 月度基本面漂移
        volatility: LS.RNG.range(state, 0.04, 0.16),
        integrity: LS.RNG.range(state, 0.1, 0.98), // 管理层诚信（隐藏，低=可能造假暴雷）
        dividendYield: quality > 0.6 ? LS.RNG.range(state, 0.01, 0.04) : 0,
        history: [], dead: false
      });
      companies[i].prevPrice = companies[i].price;
      companies[i].history.push(companies[i].price);
    }
    state.stocks = {
      companies: companies, holdings: {}, news: [],
      macro: LS.RNG.pick(state, ['宽松', '中性', '中性', '紧缩']),
      sectorHeat: {}, research: {} // research: companyId -> 了解程度 0-100
    };
    sectors.forEach(function (s) { state.stocks.sectorHeat[s] = LS.RNG.range(state, -1, 1); });
    addNews(state, '市场开盘：本局宏观环境为「' + state.stocks.macro + '」，28家虚构公司挂牌。记住，上一局的牛股这局可能是雷。', null, 0);
  }

  function company(state, id) {
    if (!state.stocks) return null;
    for (var i = 0; i < state.stocks.companies.length; i++)
      if (state.stocks.companies[i].id === id) return state.stocks.companies[i];
    return null;
  }

  function addNews(state, text, companyId, impact) {
    state.stocks.news.unshift({ y: state.year, m: state.month, text: text, companyId: companyId, impact: impact });
    if (state.stocks.news.length > 60) state.stocks.news.length = 60;
  }

  var NEWS_TEMPLATES = [
    { kind: 'earnings_good', text: function (c) { return c.name + '发布财报：营收超预期，净利润同比大增，机构上调评级。'; }, impact: [0.06, 0.16], cond: function (c) { return c.quality > 0.45; } },
    { kind: 'earnings_bad', text: function (c) { return c.name + '财报不及预期，毛利率下滑，管理层下调全年指引。'; }, impact: [-0.16, -0.06], cond: function (c) { return c.quality < 0.65; } },
    { kind: 'order', text: function (c) { return c.name + '拿下大额订单，金额接近去年全年营收的一半。'; }, impact: [0.05, 0.14], cond: function () { return true; } },
    { kind: 'policy', text: function (c) { return '政策利好' + c.sector + '板块，' + c.name + '被列入扶持名单。'; }, impact: [0.04, 0.12], cond: function () { return true; } },
    { kind: 'policy_bad', text: function (c) { return c.sector + '板块遭遇监管收紧，' + c.name + '业务受直接冲击。'; }, impact: [-0.14, -0.05], cond: function () { return true; } },
    { kind: 'rumor_good', text: function (c) { return '传闻：' + c.name + '或被巨头收购，股价异动拉升（未经证实）。'; }, impact: [0.05, 0.18], cond: function () { return true; }, rumor: true },
    { kind: 'rumor_bad', text: function (c) { return '传闻：' + c.name + '大股东质押爆仓风险，公司未予回应。'; }, impact: [-0.18, -0.06], cond: function () { return true; }, rumor: true },
    { kind: 'fraud', text: function (c) { return c.name + '被曝财务造假，审计机构辞任，股价连续跌停！'; }, impact: [-0.55, -0.35], cond: function (c) { return c.integrity < 0.35; } },
    { kind: 'breakthrough', text: function (c) { return c.name + '核心技术取得突破，产品通过客户验证，打开第二增长曲线。'; }, impact: [0.10, 0.25], cond: function (c) { return c.quality > 0.55; } },
    { kind: 'lawsuit', text: function (c) { return c.name + '陷入专利诉讼，面临高额索赔。'; }, impact: [-0.12, -0.05], cond: function () { return true; } }
  ];

  // 每月行情推进：基本面 + 板块 + 宏观 + 新闻冲击 + 噪声
  // 返回本月重大异动（供快进打断规则使用）
  function tickMonth(state) {
    var alerts = [];
    var macroDrift = state.stocks.macro === '宽松' ? 0.012 : state.stocks.macro === '紧缩' ? -0.012 : 0.002;
    // 宏观偶尔切换
    if (LS.RNG.chance(state, 0.04)) {
      state.stocks.macro = LS.RNG.pick(state, ['宽松', '中性', '紧缩', '危机']);
      addNews(state, '宏观转向：市场环境变为「' + state.stocks.macro + '」。', null, 0);
      if (state.stocks.macro === '危机') LS.addLog(state, '金融危机爆发，股市普跌，现金为王。', 'bad');
    }
    if (state.stocks.macro === '危机') macroDrift = -0.05;
    // 板块热度漂移
    for (var s in state.stocks.sectorHeat) {
      state.stocks.sectorHeat[s] = LS.clamp(state.stocks.sectorHeat[s] + LS.RNG.gauss(state) * 0.25, -1.5, 1.5);
    }
    // 本月新闻事件：抽 2-4 家公司出新闻
    var newsImpacts = {};
    var nNews = LS.RNG.int(state, 2, 4);
    for (var n = 0; n < nNews; n++) {
      var c = LS.RNG.pick(state, state.stocks.companies);
      if (c.dead) continue;
      var templates = NEWS_TEMPLATES.filter(function (t) { return t.cond(c); });
      if (!templates.length) continue;
      var tpl = LS.RNG.pick(state, templates);
      var impact = LS.RNG.range(state, tpl.impact[0], tpl.impact[1]);
      // 传闻下月可能证伪/证实：先记一半，留反转
      newsImpacts[c.id] = (newsImpacts[c.id] || 0) + impact;
      addNews(state, tpl.text(c), c.id, impact);
      if (tpl.kind === 'fraud') { c.quality = 0.05; c.growth = -0.06; }
      if (tpl.kind === 'breakthrough') { c.quality = LS.clamp(c.quality + 0.15, 0, 0.98); }
    }
    state.stocks.companies.forEach(function (c) {
      if (c.dead) return;
      c.prevPrice = c.price;
      var drift = c.growth * 0.5 + macroDrift + state.stocks.sectorHeat[c.sector] * 0.012;
      var noise = LS.RNG.gauss(state) * c.volatility * 0.55;
      var news = newsImpacts[c.id] || 0;
      var change = drift + noise + news;
      // 无新闻时限制单月涨跌幅，保证大涨跌必有新闻佐证
      if (!news) change = LS.clamp(change, -0.049, 0.049);
      change = LS.clamp(change, -0.65, 0.45);
      c.price = Math.max(0.2, Math.round(c.price * (1 + change) * 100) / 100);
      c.changePct = change * 100;
      c.history.push(c.price);
      if (c.history.length > 60) c.history.shift();
      if (c.price <= 0.25 && LS.RNG.chance(state, 0.3)) {
        c.dead = true;
        addNews(state, c.name + '退市，股东血本无归。', c.id, -1);
      }
      // 持仓异动提醒
      var h = state.stocks.holdings[c.id];
      if (h && Math.abs(c.changePct) >= state.settings.stockAlertPct) {
        alerts.push({ type: 'stock', text: '持仓「' + c.name + '」本月' + (c.changePct > 0 ? '大涨' : '大跌') + Math.abs(c.changePct).toFixed(1) + '%，现价¥' + c.price.toFixed(2) + '。' });
      }
      // 止损单执行
      if (h && h.stopLoss && c.price <= h.stopLoss) {
        var proceeds = Math.round(h.shares * c.price * 0.999);
        var pl = proceeds - Math.round(h.shares * h.avgCost);
        state.cash += proceeds;
        state.yearStats.investPL += pl;
        LS.addLog(state, '止损触发：卖出「' + c.name + '」全部持仓，到账' + LS.fmtMoney(proceeds) + '（盈亏' + LS.fmtMoney(pl) + '）。', pl >= 0 ? 'good' : 'warn');
        delete state.stocks.holdings[c.id];
      }
      // 股息（每年6月）
      if (state.month === 6 && h && c.dividendYield > 0) {
        var div = Math.round(h.shares * c.price * c.dividendYield);
        state.cash += div; state.yearStats.income += div;
        LS.addLog(state, '「' + c.name + '」分红到账' + LS.fmtMoney(div) + '。', 'good');
      }
    });
    return alerts;
  }

  function buy(state, id, amount) {
    var c = company(state, id);
    if (!c || c.dead || amount <= 0 || amount > state.cash) return '资金不足或股票不可买。';
    var shares = Math.floor(amount / c.price / 100) * 100;
    if (shares <= 0) return '金额太小，不够买一手（100股）。';
    var cost = Math.round(shares * c.price * 1.001);
    if (cost > state.cash) return '资金不足（含手续费）。';
    state.cash -= cost;
    var h = state.stocks.holdings[id] || { shares: 0, avgCost: 0, stopLoss: null };
    h.avgCost = (h.avgCost * h.shares + cost) / (h.shares + shares);
    h.shares += shares;
    state.stocks.holdings[id] = h;
    return '买入「' + c.name + '」' + shares + '股，花费' + LS.fmtMoney(cost) + '。';
  }

  function sell(state, id, fraction) {
    var c = company(state, id);
    var h = state.stocks.holdings[id];
    if (!c || !h) return '没有持仓。';
    var shares = Math.max(100, Math.floor(h.shares * (fraction || 1) / 100) * 100);
    shares = Math.min(shares, h.shares);
    var proceeds = Math.round(shares * c.price * 0.999);
    var pl = proceeds - Math.round(shares * h.avgCost);
    state.cash += proceeds;
    state.yearStats.investPL += pl;
    h.shares -= shares;
    if (h.shares <= 0) delete state.stocks.holdings[id];
    return '卖出「' + c.name + '」' + shares + '股，到账' + LS.fmtMoney(proceeds) + '（盈亏' + LS.fmtMoney(pl) + '）。';
  }

  function setStopLoss(state, id, pctBelowCost) {
    var h = state.stocks.holdings[id];
    if (!h) return '没有持仓。';
    h.stopLoss = Math.round(h.avgCost * (1 - pctBelowCost) * 100) / 100;
    return '止损价设为¥' + h.stopLoss.toFixed(2) + '（成本下方' + Math.round(pctBelowCost * 100) + '%）。';
  }

  // 调研：耗精力，提高对公司的了解，揭示基本面区间
  function research(state, id) {
    var c = company(state, id);
    if (!c) return '';
    if (state.energy < 10) return '精力不足，先休息。';
    state.energy = LS.clamp(state.energy - 10, 0, 100);
    var cur = state.stocks.research[id] || 0;
    var gain = 25 + state.ability.invest * 0.3 + (LS.hasTalent(state, 'investor') ? 15 : 0);
    state.stocks.research[id] = LS.clamp(cur + gain, 0, 100);
    state.ability.invest = LS.clamp(state.ability.invest + 0.4, 0, 200);
    return insight(state, id);
  }

  function insight(state, id) {
    var c = company(state, id);
    var lvl = state.stocks.research[id] || 0;
    if (lvl < 30) return '了解有限：' + c.sector + '板块，波动' + (c.volatility > 0.1 ? '大' : '适中') + '。';
    var qText = c.quality > 0.75 ? '基本面优秀，现金流健康' : c.quality > 0.55 ? '基本面良好' : c.quality > 0.35 ? '基本面平平' : '基本面堪忧，负债高企';
    var s = qText + '；板块热度' + (state.stocks.sectorHeat[c.sector] > 0.4 ? '高' : state.stocks.sectorHeat[c.sector] < -0.4 ? '低' : '中性') + '。';
    if (lvl >= 70) {
      s += c.integrity < 0.35 ? '⚠ 管理层风评很差，财报可信度存疑。' : c.integrity > 0.8 ? '管理层口碑极佳。' : '管理层无明显劣迹。';
      s += c.dividendYield > 0 ? '有稳定分红。' : '从不分红。';
    }
    return s;
  }

  LS.Systems.Stocks = { init: init, tickMonth: tickMonth, buy: buy, sell: sell, setStopLoss: setStopLoss, research: research, insight: insight, company: company };
})(typeof window !== 'undefined' ? window : globalThis);
