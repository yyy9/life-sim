// 创业系统：选赛道 / 招人 / 现金流 / 融资谈判 / 危机
(function (g) {
  'use strict';
  var LS = g.LS = g.LS || {};
  LS.Systems = LS.Systems || {};

  function canStart(state) {
    return !state.startup && state.cash >= 80000;
  }

  function start(state, trackId, investAmount, companyName) {
    var track = LS.Data.tracks.filter(function (t) { return t.id === trackId; })[0];
    if (!track || investAmount > state.cash || investAmount < 50000) return '启动资金不足（至少¥50,000）。';
    state.cash -= investAmount;
    var hotBonus = LS.era(state).hot.some(function (h) { return track.name.indexOf(h) >= 0 || h.indexOf(track.name.slice(0, 2)) >= 0; }) ? 1.3 : 1;
    state.startup = {
      name: companyName || (LS.RNG.pick(state, LS.Data.companyNameParts.prefix) + '科技'),
      trackId: trackId, trackName: track.name,
      cash: investAmount, equity: 1.0, valuation: investAmount * 2,
      employees: 1, product: 30 + state.ability.pro * 0.3, marketing: 10, reputation: 50,
      priceLevel: 1.0, // 定价倍率
      monthlyRevenue: 0, monthlyCost: 0, monthsAlive: 0, round: '自有资金',
      hotBonus: hotBonus, morale: 70
    };
    LS.addChronicle(state, '创办「' + state.startup.name + '」（' + track.name + '），投入' + LS.fmtMoney(investAmount) + '。老板生涯开始。');
    LS.addLog(state, '公司「' + state.startup.name + '」成立！去「公司」页经营。', 'good');
    if (state.job) LS.Systems.Career.quitJob(state);
    return '公司成立。接下来每个月都要为现金流负责了。';
  }

  function track(state) {
    return LS.Data.tracks.filter(function (t) { return t.id === state.startup.trackId; })[0];
  }

  // 每月经营结算
  function tickMonth(state) {
    var alerts = [];
    var s = state.startup;
    if (!s) return alerts;
    var t = track(state);
    s.monthsAlive++;
    // 产品随投入成长（日程 work 点数代表扑在公司上的时间）
    s.product = LS.clamp(s.product + state.schedule.work * 0.8 + LS.RNG.gauss(state) * 2 - 1.5, 0, 200);
    s.marketing = LS.clamp(s.marketing - 1.5, 0, 200);
    // 收入 = 规模 × 产品 × 营销 × 定价弹性 × 赛道 × 风口 × 随机
    var scale = Math.sqrt(s.employees) * 9000;
    var demand = (0.4 + s.product / 80) * (0.5 + s.marketing / 60) * (s.reputation / 60);
    var priceElastic = Math.pow(s.priceLevel, -1.2);
    var revenue = scale * demand * priceElastic * s.priceLevel * t.growth * s.hotBonus * LS.RNG.range(state, 0.75, 1.3);
    var cost = s.employees * 9500 * LS.era(state).wage + 8000 + revenue * (1 - t.margin) * 0.55;
    s.monthlyRevenue = Math.round(revenue);
    s.monthlyCost = Math.round(cost);
    var profit = s.monthlyRevenue - s.monthlyCost;
    s.cash += profit;
    s.valuation = Math.max(50000, Math.round(s.monthlyRevenue * 12 * (2 + t.growth) * (s.cash > 0 ? 1 : 0.4)));
    s.morale = LS.clamp(s.morale + (profit > 0 ? 2 : -4) + LS.RNG.gauss(state) * 2, 0, 100);
    if (s.morale < 30 && s.employees > 1 && LS.RNG.chance(state, 0.3)) {
      s.employees--;
      LS.addLog(state, '公司士气低落，一名核心员工离职，还带走了一批客户。', 'bad');
      s.reputation = LS.clamp(s.reputation - 8, 0, 100);
    }
    if (s.cash < 0) {
      alerts.push({ type: 'company', text: '⚠ 公司现金流为负（' + LS.fmtMoney(s.cash) + '），再撑不过两个月就要倒闭！去融资或裁员。' });
      if (s.cash < -s.monthlyCost * 2) {
        LS.addChronicle(state, '公司「' + s.name + '」现金流断裂，宣告破产。');
        LS.addLog(state, '💥 公司破产了。负债由你个人承担一部分：' + LS.fmtMoney(Math.abs(s.cash) * 0.5) + '。', 'bad');
        state.debt += Math.round(Math.abs(s.cash) * 0.5);
        state.reputation = LS.clamp(state.reputation - 20, 0, 100);
        state.happiness = LS.clamp(state.happiness - 25, 0, 100);
        state.startup = null;
        state.flags.failedOnce = true;
      }
    }
    if (s && s.monthlyRevenue > 500000 && !state.flags.revenueMilestone) {
      state.flags.revenueMilestone = true;
      LS.addChronicle(state, '公司月营收突破50万。');
    }
    return alerts;
  }

  function hire(state, count) {
    var s = state.startup; if (!s) return '';
    var cost = count * 5000;
    if (s.cash < cost) return '公司现金不够招聘费用。';
    s.cash -= cost;
    s.employees += count;
    s.product = LS.clamp(s.product + count * 1.5, 0, 200);
    return '招了' + count + '个人，团队现在' + s.employees + '人。每月人力成本约' + LS.fmtMoney(s.employees * 9500) + '。';
  }

  function layoff(state, count) {
    var s = state.startup; if (!s || s.employees <= 1) return '没人可裁了。';
    count = Math.min(count, s.employees - 1);
    s.employees -= count;
    s.morale = LS.clamp(s.morale - 15, 0, 100);
    s.reputation = LS.clamp(s.reputation - 5, 0, 100);
    return '裁了' + count + '人，省下成本，但士气和口碑受损。';
  }

  function marketingPush(state, amount) {
    var s = state.startup; if (!s) return '';
    if (s.cash < amount) return '公司现金不够。';
    s.cash -= amount;
    var gain = Math.sqrt(amount / 1000) * (1 + state.ability.sales / 100);
    s.marketing = LS.clamp(s.marketing + gain, 0, 200);
    if (LS.RNG.chance(state, 0.12 + (LS.hasTalent(state, 'storyteller') ? 0.1 : 0))) {
      s.marketing = LS.clamp(s.marketing + 30, 0, 200);
      s.reputation = LS.clamp(s.reputation + 10, 0, 100);
      return '🎉 营销爆了！一条内容刷屏，品牌热度暴涨。';
    }
    return '投了' + LS.fmtMoney(amount) + '做营销，热度提升。';
  }

  function setPrice(state, level) {
    var s = state.startup; if (!s) return '';
    s.priceLevel = LS.clamp(level, 0.5, 2.0);
    return '定价调整为市场价的' + Math.round(s.priceLevel * 100) + '%。' + (level > 1.2 ? '毛利高但销量会掉。' : level < 0.85 ? '走量路线，毛利薄。' : '');
  }

  // 融资谈判：askAmount 想要的钱，giveEquity 愿意让的股权比例
  function fundraise(state, askAmount, giveEquity) {
    var s = state.startup; if (!s) return '';
    var fairEquity = askAmount / (s.valuation + askAmount);
    var attractiveness = (s.monthlyRevenue > s.monthlyCost ? 1.3 : 0.8) * (0.7 + s.product / 150) * (0.8 + state.reputation / 250);
    var p = LS.clamp(0.75 * attractiveness * (giveEquity / Math.max(fairEquity, 0.01)) * 0.8, 0.05, 0.95);
    if (LS.RNG.chance(state, p)) {
      s.cash += askAmount;
      s.equity = Math.max(0.2, s.equity * (1 - giveEquity));
      s.valuation = Math.round(askAmount / giveEquity);
      s.round = s.round === '自有资金' ? '天使轮' : s.round === '天使轮' ? 'A轮' : s.round === 'A轮' ? 'B轮' : 'C轮+';
      LS.addChronicle(state, '公司完成' + s.round + '融资' + LS.fmtMoney(askAmount) + '，估值' + LS.fmtMoney(s.valuation) + '，你持股' + Math.round(s.equity * 100) + '%。');
      return '🎉 融资成功！到账' + LS.fmtMoney(askAmount) + '，你持股降至' + Math.round(s.equity * 100) + '%。投资人附带对赌：明年营收翻倍，否则股权再稀释。';
    }
    s.reputation = LS.clamp(s.reputation - 3, 0, 100);
    return '投资人听完路演，礼貌地拒绝了：「赛道不错，但数据还不够。」（提高营收/产品/让出更多股权可提高成功率）';
  }

  function takeSalary(state, amount) {
    var s = state.startup; if (!s) return '';
    if (s.cash < amount) return '公司现金不够。';
    s.cash -= amount; state.cash += amount;
    return '从公司支取' + LS.fmtMoney(amount) + '到个人账户。';
  }

  LS.Systems.Startup = { canStart: canStart, start: start, tickMonth: tickMonth, hire: hire, layoff: layoff, marketingPush: marketingPush, setPrice: setPrice, fundraise: fundraise, takeSalary: takeSalary };
})(typeof window !== 'undefined' ? window : globalThis);
