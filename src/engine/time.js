// 时间推进：周日程 → 月事件 → 季度/年末结算；快进模块与打断规则
(function (g) {
  'use strict';
  var LS = g.LS = g.LS || {};

  function applyScheduleWeek(state) {
    var sc = state.schedule;
    var era = LS.era(state);
    // 工作：绩效在月结算，这里耗精力、涨专业
    var energyCost = sc.work * 4 + sc.side * 3 + sc.study * 2 + sc.research * 2 + sc.social * 1.5;
    var energyGain = sc.rest * 9 + 18;
    if (state.job) energyCost *= state.job.stress;
    if (LS.hasTalent(state, 'juanwang')) energyCost *= 1.15;
    state.energy = LS.clamp(state.energy + energyGain - energyCost, 0, 100);

    var learnMul = LS.hasTalent(state, 'learner') ? 1.5 : 1;
    state.ability.pro = LS.clamp(state.ability.pro + sc.study * 0.07 * learnMul + sc.work * 0.015, 0, 200);
    state.ability.invest = LS.clamp(state.ability.invest + sc.research * 0.08, 0, 200);
    state.ability.sales = LS.clamp(state.ability.sales + sc.social * 0.03, 0, 200);
    if (state.startup) state.ability.mgmt = LS.clamp(state.ability.mgmt + sc.work * 0.04, 0, 200);

    var socialMul = LS.hasTalent(state, 'social') ? 2 : LS.hasTalent(state, 'introvert') ? 0.5 : 1;
    state.network = LS.clamp(state.network + sc.social * 0.35 * socialMul * LS.city(state).network, 0, 200);
    state.happiness = LS.clamp(state.happiness + sc.rest * 0.7 + sc.social * 0.4 - Math.max(0, sc.work - 5) * 1.2, 0, 100);

    // 副业收入：投入时间 × 能力 × 随机，偶尔爆发
    if (sc.side > 0) {
      var sideBase = sc.side * 260 * era.wage * (0.5 + state.ability.sales / 80 + state.ability.pro / 120);
      var sideIncome = Math.round(sideBase * LS.RNG.range(state, 0.3, 1.6));
      if (LS.RNG.chance(state, 0.02 + (LS.hasTalent(state, 'storyteller') ? 0.03 : 0))) {
        sideIncome += LS.RNG.int(state, 5000, 40000);
        LS.addLog(state, '🔥 副业爆单了！这周多赚' + LS.fmtMoney(sideIncome) + '。', 'good');
        state.reputation = LS.clamp(state.reputation + 3, 0, 100);
      }
      state.cash += sideIncome;
      state.yearStats.income += sideIncome;
    }
    // 健康：精力长期低位伤身，休息回血，年龄衰减
    if (state.energy < 25) state.health = LS.clamp(state.health - LS.RNG.range(state, 0.5, 1.8), 0, 100);
    else if (sc.rest >= 3) state.health = LS.clamp(state.health + 0.5, 0, LS.hasTalent(state, 'sickly') ? 75 : 100);
    var decay = state.age > 40 ? (state.age - 40) * 0.004 : 0;
    if (LS.hasTalent(state, 'ironbody')) decay /= 2;
    state.health = LS.clamp(state.health - decay, 0, 100);
  }

  function monthlySettlement(state) {
    var alerts = [];
    // 工资
    LS.Systems.Career.monthlyPay(state);
    // 生活成本：房租 + 吃饭交通
    var rent = LS.city(state).rent * LS.era(state).rent;
    var living = 2200 * LS.era(state).wage;
    if (LS.hasTalent(state, 'frugal')) living *= 0.7;
    if (LS.hasTalent(state, 'spendthrift')) living *= 1.4;
    // 消费随收入与年龄升级：赚得多花得也多，纯打工攒钱有天花板
    var lifestyle = (state.job ? state.job.salary * 0.32 : 0) + Math.max(0, state.age - 30) * 90 * LS.era(state).wage;
    var cost = Math.round(rent + living + lifestyle);
    state.cash -= cost;
    state.yearStats.expense += cost;
    // 赡养父母（30岁后概率增加）
    if (state.age >= 28) {
      var support = Math.round(800 * LS.era(state).wage);
      state.cash -= support;
      state.yearStats.expense += support;
    }
    // 负债利息（年化约18%，网贷水平）与自动还款
    if (state.debt > 0) {
      var interest = Math.round(state.debt * 0.015);
      state.debt += interest;
      var repay = Math.min(state.debt, Math.max(0, Math.round((state.cash - 3000) * 0.3)));
      if (repay > 0) { state.cash -= repay; state.debt -= repay; }
    }
    // 股票 / 公司 / 爱慕者月推进
    alerts = alerts.concat(LS.Systems.Stocks.tickMonth(state));
    alerts = alerts.concat(LS.Systems.Startup.tickMonth(state));
    alerts = alerts.concat(LS.Systems.Admirers.tickMonth(state));
    LS.ensureCash(state);
    // 打断规则检查
    if (state.cash < state.settings.cashWarn) alerts.push({ type: 'cash', text: '⚠ 现金只剩' + LS.fmtMoney(state.cash) + '，低于警戒线。' });
    if (state.health < state.settings.healthWarn) alerts.push({ type: 'health', text: '⚠ 健康告急（' + Math.round(state.health) + '），再拼下去要出事。' });
    if (state.debt > 200000) alerts.push({ type: 'debt', text: '⚠ 负债已达' + LS.fmtMoney(state.debt) + '，催收电话开始变多。' });
    return alerts;
  }

  function yearlySettlement(state) {
    var report = {
      year: state.year, age: state.age,
      income: state.yearStats.income, expense: state.yearStats.expense,
      investPL: state.yearStats.investPL,
      netWorth: LS.netWorth(state),
      netWorthChange: LS.netWorth(state) - state.yearStats.startNetWorth
    };
    // 调薪/晋升
    if (state.job) {
      var job = state.job;
      if (job.perf >= 75) {
        var raisePct = LS.RNG.range(state, 0.04, 0.1) * (state.age > 40 ? 0.35 : state.age > 32 ? 0.6 : 1);
        var raise = Math.round(job.salary * raisePct);
        job.salary += raise;
        report.note = '绩效优秀，月薪涨到' + LS.fmtMoney(job.salary) + '。';
        if (LS.RNG.chance(state, 0.35)) { job.level++; report.note += ' 晋升一级！'; state.reputation = LS.clamp(state.reputation + 5, 0, 100); }
      } else if (job.perf >= 50) {
        job.salary = Math.round(job.salary * 1.04);
        report.note = '绩效达标，月薪微调至' + LS.fmtMoney(job.salary) + '。';
      } else {
        report.note = '绩效垫底，被领导谈话，再这样要被优化了。';
        state.happiness = LS.clamp(state.happiness - 6, 0, 100);
      }
    }
    LS.addChronicle(state, state.year + '年结算：净资产' + LS.fmtMoney(report.netWorth) + '（年变化' + LS.fmtMoney(report.netWorthChange) + '）。');
    state.lastYearReport = report;
    state.yearStats = LS.freshYearStats(state);
    if (typeof localStorage !== 'undefined') LS.Save.save(state, 'auto');
    return report;
  }

  // 推进一周；返回 {alerts, event} event 为月末事件（需玩家处理）
  function advanceWeek(state) {
    if (state.gameOver) return { alerts: [], event: null };
    applyScheduleWeek(state);
    state.week++;
    var result = { alerts: [], event: null };
    if (state.week > 4) {
      state.week = 1;
      state.month++;
      state.totalMonths++;
      if (state.month > 12) {
        state.month = 1;
        state.year++;
        state.age++;
        result.yearReport = yearlySettlement(state);
        checkGameOver(state);
      }
      result.alerts = monthlySettlement(state);
      // 月事件
      if (!state.gameOver) result.event = LS.EventEngine.draw(state);
      state.stats.peakNetWorth = Math.max(state.stats.peakNetWorth, LS.netWorth(state));
    }
    return result;
  }

  function checkGameOver(state) {
    if (state.health <= 0) {
      state.gameOver = { reason: 'health', text: '身体垮了。' + state.age + '岁这一年，你倒在了追逐的路上。' };
    } else if (state.age >= 65) {
      state.gameOver = { reason: 'retire', text: '65岁，退休。回望一生，是时候结算了。' };
    } else if (state.debt > 1500000 && state.cash < 1000 && !state.startup) {
      state.gameOver = { reason: 'bankrupt', text: '负债' + LS.fmtMoney(state.debt) + '，彻底爆仓，成为失信被执行人。' };
    }
    if (state.gameOver) LS.addChronicle(state, state.gameOver.text);
  }

  // 快进：按生活模式推进到目标（weeks 数），遇打断规则/事件停下
  // 返回 {weeksAdvanced, alerts, event, stoppedReason}
  function fastForward(state, targetWeeks) {
    var mode = LS.Data.lifeModes.filter(function (m) { return m.id === state.lifeMode; })[0];
    if (mode) state.schedule = Object.assign({}, mode.schedule);
    var allAlerts = [];
    for (var i = 0; i < targetWeeks; i++) {
      var r = advanceWeek(state);
      if (r.alerts.length) {
        return { weeksAdvanced: i + 1, alerts: r.alerts, event: r.event, yearReport: r.yearReport, stoppedReason: 'alert' };
      }
      if (r.event) {
        return { weeksAdvanced: i + 1, alerts: [], event: r.event, yearReport: r.yearReport, stoppedReason: 'event' };
      }
      if (r.yearReport) {
        return { weeksAdvanced: i + 1, alerts: [], event: null, yearReport: r.yearReport, stoppedReason: 'year' };
      }
      if (state.gameOver) break;
    }
    return { weeksAdvanced: targetWeeks, alerts: allAlerts, event: null, stoppedReason: 'done' };
  }

  // 快进到下一个存档点：发薪（月末）/ 季度末 / 年末
  function weeksToSavePoint(state, kind) {
    var weeksLeftInMonth = 5 - state.week;
    if (kind === 'month') return weeksLeftInMonth;
    if (kind === 'quarter') {
      var monthsToQuarter = 3 - ((state.month - 1) % 3);
      return weeksLeftInMonth + (monthsToQuarter - 1) * 4;
    }
    // year
    return weeksLeftInMonth + (12 - state.month) * 4;
  }

  LS.Time = { advanceWeek: advanceWeek, fastForward: fastForward, weeksToSavePoint: weeksToSavePoint, monthlySettlement: monthlySettlement };
})(typeof window !== 'undefined' ? window : globalThis);
