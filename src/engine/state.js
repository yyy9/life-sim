// 游戏状态创建与属性工具
(function (g) {
  'use strict';
  var LS = g.LS = g.LS || {};

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  LS.clamp = clamp;

  LS.fmtMoney = function (v) {
    if (!isFinite(v)) v = 0;
    var neg = v < 0; v = Math.abs(Math.round(v));
    var s;
    if (v >= 100000000) s = (v / 100000000).toFixed(2) + '亿';
    else if (v >= 10000) s = (v / 10000).toFixed(1) + '万';
    else s = String(v);
    return (neg ? '-' : '') + '¥' + s;
  };

  // 随机名字（开局留空时用；也供开局页「随机名字」按钮）
  LS.randomName = function () {
    var surnames = ['林', '陈', '苏', '顾', '沈', '陆', '江', '许', '周', '吴', '郑', '何', '罗', '梁', '宋', '谢', '韩', '唐', '冯', '于'];
    var given = ['子昂', '一舟', '清晏', '望舒', '知行', '云帆', '长风', '星野', '文澜', '景行', '思远', '明澈', '怀瑾', '若愚', '承宇', '嘉树', '亦舟', '书言', '青崖', '南乔'];
    return surnames[Math.floor(Math.random() * surnames.length)] +
      given[Math.floor(Math.random() * given.length)];
  };
  LS.DEFAULT_NAME = '无名书生';

  LS.newGame = function (opts) {
    var seedStr = opts.seed || String(Date.now());
    var state = {
      version: 1,
      name: (opts.name && String(opts.name).trim()) ? String(opts.name).trim().slice(0, 12) : LS.randomName(),
      seed: seedStr,
      rngState: LS.RNG.hashSeed(seedStr),
      eraId: opts.eraId, cityId: opts.cityId, majorId: opts.majorId,
      talents: opts.talents.slice(),
      age: 22, year: 0, month: 1, week: 1, totalMonths: 0,
      cash: 3000, debt: 0,
      health: 85, energy: 80, happiness: 55, reputation: 50, morality: 60, network: 10,
      ability: { pro: 20, mgmt: 5, sales: 10, invest: 10 },
      schedule: { work: 4, study: 1, side: 1, social: 1, research: 0, rest: 3 },
      lifeMode: 'steady',
      job: null, jobHistory: [],
      options: null, // 期权
      stocks: null, // 由股票系统初始化
      lottery: { spent: 0, won: 0, tickets: 0, addiction: 0, autoNumbers: null },
      admirers: [],
      startup: null,
      unlocks: { career: true, lottery: false, stocks: false, startup: false, admirers: false },
      flags: {}, cooldowns: {}, scheduled: [], // scheduled: {atMonth, eventId}
      chronicle: [], log: [],
      pendingEvent: null, pendingOffers: null,
      yearStats: null, lastYearReport: null,
      settings: { cashWarn: 2000, healthWarn: 35, stockAlertPct: 8 },
      gameOver: null,
      stats: { eventsSeen: 0, decisions: 0, peakNetWorth: 0 }
    };
    var era = LS.Data.eras.filter(function (e) { return e.id === opts.eraId; })[0];
    var major = LS.Data.majors.filter(function (m) { return m.id === opts.majorId; })[0];
    state.year = era.year;
    state.ability.pro += major.pro || 0;
    state.ability.invest += major.invest || 0;
    state.ability.sales += major.sales || 0;
    state.ability.mgmt += major.mgmt || 0;
    // 贫困书生：助学贷款
    state.debt = 24000;
    if (LS.hasTalent(state, 'investor')) state.ability.invest += 15;
    if (LS.hasTalent(state, 'salesking')) state.ability.sales += 15;
    if (LS.hasTalent(state, 'sickly')) state.health = 62;
    if (LS.hasTalent(state, 'ironbody')) state.health = 95;
    state.yearStats = LS.freshYearStats(state);
    LS.addChronicle(state, state.name + '，22岁，大学毕业，带着¥3,000和¥24,000助学贷款，来到' +
      LS.Data.cities.filter(function (c) { return c.id === opts.cityId; })[0].name + '。');
    LS.Systems.Stocks.init(state);
    return state;
  };

  LS.freshYearStats = function (state) {
    return { year: state.year, income: 0, expense: 0, investPL: 0, startNetWorth: LS.netWorth(state), notes: [] };
  };

  LS.hasTalent = function (state, id) { return state.talents.indexOf(id) >= 0; };
  LS.era = function (state) { return LS.Data.eras.filter(function (e) { return e.id === state.eraId; })[0]; };
  LS.city = function (state) { return LS.Data.cities.filter(function (c) { return c.id === state.cityId; })[0]; };

  LS.netWorth = function (state) {
    var v = state.cash - state.debt;
    if (state.stocks) {
      for (var id in state.stocks.holdings) {
        var h = state.stocks.holdings[id];
        var c = LS.Systems.Stocks.company(state, id);
        if (c) v += h.shares * c.price;
      }
    }
    if (state.startup) v += state.startup.valuation * state.startup.equity;
    if (state.options && !state.options.resolved) v += state.options.paperValue || 0;
    return Math.round(v);
  };

  LS.phase = function (state) {
    if (state.gameOver) return 'over';
    if (state.startup) return state.startup.valuation > 50000000 ? 'capital' : 'startup';
    if (state.age >= 60) return 'retire';
    if (LS.netWorth(state) > 300000 || state.age >= 30) return 'invest';
    return 'work';
  };

  // 统一属性增减，防 NaN、防爆炸
  LS.applyEffects = function (state, fx) {
    if (!fx) return;
    var num = function (v) { return isFinite(v) ? v : 0; };
    if (fx.cash) { state.cash += num(fx.cash); if (fx.cash > 0) state.yearStats.income += fx.cash; else state.yearStats.expense += -fx.cash; }
    if (fx.debt) state.debt = Math.max(0, state.debt + num(fx.debt));
    if (fx.health) state.health = clamp(state.health + num(fx.health), 0, 100);
    if (fx.energy) state.energy = clamp(state.energy + num(fx.energy), 0, 100);
    if (fx.happiness) state.happiness = clamp(state.happiness + num(fx.happiness), 0, 100);
    if (fx.reputation) state.reputation = clamp(state.reputation + num(fx.reputation), 0, 100);
    if (fx.morality) state.morality = clamp(state.morality + num(fx.morality), 0, 100);
    if (fx.network) state.network = clamp(state.network + num(fx.network), 0, 200);
    if (fx.ability) {
      for (var k in fx.ability) { var gain = num(fx.ability[k]); if (gain > 0) gain *= Math.max(0.1, 1 - state.ability[k] / 220); state.ability[k] = clamp(state.ability[k] + gain, 0, 200); }
    }
    if (fx.flag) state.flags[fx.flag] = true;
    if (fx.unflag) delete state.flags[fx.unflag];
  };

  LS.addLog = function (state, text, kind) {
    state.log.unshift({ y: state.year, m: state.month, text: text, kind: kind || 'info' });
    if (state.log.length > 120) state.log.length = 120;
  };
  LS.addChronicle = function (state, text) {
    state.chronicle.push({ age: state.age, year: state.year, month: state.month, text: text });
  };

  // 现金不够时自动借债（信用卡/网贷），利息在月结时算
  LS.ensureCash = function (state) {
    if (state.cash < 0) {
      var borrow = -state.cash;
      state.debt += borrow;
      state.cash = 0;
      LS.addLog(state, '现金见底，被迫借了' + LS.fmtMoney(borrow) + '周转（负债增加）。', 'warn');
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
