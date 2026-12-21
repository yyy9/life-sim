// 打工系统：找工作 / 绩效 / 跳槽 / 期权（原始股）链
(function (g) {
  'use strict';
  var LS = g.LS = g.LS || {};
  LS.Systems = LS.Systems || {};

  var JOB_TYPES = [
    { type: 'bigco', name: '大厂', salaryMul: 1.6, stability: 0.8, growth: 0.8, stress: 1.4, desc: '钱多、卷、35岁危机真实存在。' },
    { type: 'state', name: '体制内/国企', salaryMul: 0.75, stability: 1.0, growth: 0.3, stress: 0.5, desc: '稳定、清闲、涨薪慢，人脉是硬通货。' },
    { type: 'startup', name: '初创公司', salaryMul: 0.8, stability: 0.45, growth: 1.5, stress: 1.3, desc: '低薪+期权，赌公司能上市。' },
    { type: 'small', name: '小公司', salaryMul: 0.9, stability: 0.7, growth: 0.7, stress: 0.9, desc: '什么都干，学得杂，平台小。' },
    { type: 'sales', name: '销售岗', salaryMul: 0.7, stability: 0.6, growth: 1.0, stress: 1.1, desc: '底薪低提成高，靠嘴吃饭。' }
  ];

  function baseSalary(state) {
    return 6500 * LS.era(state).wage * LS.city(state).wage * (1 + state.ability.pro / 200);
  }

  // 生成 3 个 offer，玩家选一个（选公司本身是投资判断）
  function genOffers(state) {
    var types = LS.RNG.shuffle(state, JOB_TYPES).slice(0, 3);
    return types.map(function (t) {
      var offer = {
        type: t.type, companyName: genCompanyName(state, t.type),
        salary: Math.round(baseSalary(state) * t.salaryMul * LS.RNG.range(state, 0.9, 1.15) / 100) * 100,
        stability: t.stability, growth: t.growth, stress: t.stress, desc: t.desc, typeName: t.name
      };
      if (t.type === 'startup') {
        // 初创公司隐藏质量：赛道热度、创始人、融资轮次是线索
        offer.startupQuality = LS.RNG.range(state, 0.05, 0.95); // 隐藏
        offer.track = LS.RNG.pick(state, LS.era(state).hot);
        offer.round = LS.RNG.pick(state, ['天使轮', 'Pre-A', 'A轮', 'B轮']);
        offer.founderHint = offer.startupQuality > 0.7 ? '创始人是连续创业者，上个项目成功退出。'
          : offer.startupQuality > 0.45 ? '创始人技术出身，第一次创业，产品有真实用户。'
          : offer.startupQuality > 0.25 ? '创始人很会讲故事，但产品还没上线。'
          : '创始人背景成谜，办公室里一半工位是空的。';
        offer.optionShares = LS.RNG.int(state, 20000, 120000); // 期权股数
        offer.strikePrice = LS.RNG.range(state, 0.5, 3);
      }
      return offer;
    });
  }

  function genCompanyName(state, type) {
    var names = {
      bigco: ['星辰科技', '云帆互联', '极光集团', '天工智能'],
      state: ['市属城投集团', '省属能源集团', '区属文旅集团'],
      startup: ['跳跳糖科技', '灵犀智能', '快马出行', '小满健康', '拾光文创', '闪电仓储'],
      small: ['宏达商贸', '恒信咨询', '明州传媒'],
      sales: ['金桥地产', '瑞丰保险', '安途汽车']
    };
    return LS.RNG.pick(state, names[type]);
  }

  function acceptOffer(state, offer) {
    state.job = {
      type: offer.type, typeName: offer.typeName, companyName: offer.companyName,
      salary: offer.salary, stability: offer.stability, growth: offer.growth, stress: offer.stress,
      perf: 50, monthsInJob: 0, level: 1,
      startupQuality: offer.startupQuality || null, track: offer.track || null
    };
    if (offer.type === 'startup' && offer.optionShares) {
      state.options = {
        companyName: offer.companyName, shares: offer.optionShares, strikePrice: offer.strikePrice,
        vestingMonths: 48, vestedMonths: 0, quality: offer.startupQuality, resolved: false, paperValue: 0
      };
      LS.addChronicle(state, '入职初创公司「' + offer.companyName + '」，月薪' + LS.fmtMoney(offer.salary) +
        '，另有 ' + offer.optionShares.toLocaleString() + ' 股期权（4年 vesting）。赌一把。');
    } else {
      LS.addChronicle(state, '入职「' + offer.companyName + '」（' + offer.typeName + '），月薪' + LS.fmtMoney(offer.salary) + '。');
    }
    LS.addLog(state, '入职「' + offer.companyName + '」，月薪' + LS.fmtMoney(offer.salary) + '。', 'good');
  }

  // 薪资天花板：防复利爆炸，打工路线有上限，暴富靠期权/投资/创业
  function salaryCap(state) {
    return Math.round(38000 * LS.era(state).wage * LS.city(state).wage * (0.7 + state.ability.pro / 200));
  }

  // 每月工资与绩效（月结时调用）
  function monthlyPay(state) {
    if (!state.job) return;
    var job = state.job;
    job.salary = Math.min(job.salary, salaryCap(state));
    job.monthsInJob++;
    // 绩效受日程工作投入与能力影响
    var workPts = state.schedule.work;
    var perfDelta = (workPts - 4) * 2.2 + (55 - job.perf) * 0.08 + (state.ability.pro - 50) * 0.02 + LS.RNG.gauss(state) * 4;
    if (LS.hasTalent(state, 'juanwang')) perfDelta += 3;
    job.perf = LS.clamp(job.perf + perfDelta, 0, 100);

    var pay = job.salary;
    if (job.type === 'sales') pay = Math.min(salaryCap(state), Math.round(job.salary * (0.6 + job.perf / 60 + state.ability.sales / 150)));
    state.cash += pay;
    state.yearStats.income += pay;

    // 年度调薪/晋升在年末结算里处理；这里处理裁员与初创公司命运
    if (job.type === 'startup') tickStartupJob(state);
    else if (LS.RNG.chance(state, (1 - job.stability) * 0.012) && job.perf < 45) {
      LS.addLog(state, '公司业务收缩，你被裁了。N+1 补偿' + LS.fmtMoney(job.salary * 2) + '。', 'bad');
      state.cash += job.salary * 2;
      LS.addChronicle(state, '被「' + job.companyName + '」裁员。');
      state.job = null;
      state.happiness = LS.clamp(state.happiness - 12, 0, 100);
    }
    if (state.age >= 35 && job.type === 'bigco' && LS.RNG.chance(state, 0.008)) {
      LS.addLog(state, '35岁危机：部门优化名单上有你。补偿' + LS.fmtMoney(job.salary * 6) + '，但再找工作难了。', 'bad');
      state.cash += job.salary * 6;
      LS.addChronicle(state, '35岁被大厂优化，拿了大礼包。');
      state.job = null;
    }
  }

  // 初创公司命运：融资/倒闭/被收购/上市，期权随之结算
  function tickStartupJob(state) {
    var job = state.job, opt = state.options;
    if (opt && !opt.resolved) {
      opt.vestedMonths = Math.min(opt.vestingMonths, opt.vestedMonths + 1);
      // 纸面价值随公司质量与时间漂移
      var vestedShares = opt.shares * opt.vestedMonths / opt.vestingMonths;
      opt.paperValue = Math.round(vestedShares * opt.strikePrice * (0.5 + opt.quality * 3) * (1 + opt.vestedMonths / 60));
    }
    var q = job.startupQuality || 0.4;
    var roll = LS.RNG.next(state);
    if (roll < (1 - q) * 0.02) {
      // 倒闭
      LS.addLog(state, '「' + job.companyName + '」资金链断裂，宣布解散。期权归零，工资还欠了一个月。', 'bad');
      LS.addChronicle(state, '初创公司「' + job.companyName + '」倒闭，期权化为废纸。');
      if (opt) { opt.resolved = true; opt.paperValue = 0; }
      state.job = null;
      state.happiness = LS.clamp(state.happiness - 15, 0, 100);
    } else if (roll < (1 - q) * 0.02 + q * 0.006 && job.monthsInJob > 18) {
      // 被收购
      var price = opt ? Math.round(opt.shares * (opt.vestedMonths / opt.vestingMonths) * opt.strikePrice * LS.RNG.range(state, 4, 12)) : 0;
      LS.addLog(state, '「' + job.companyName + '」被大厂收购！你的已 vesting 期权回购价' + LS.fmtMoney(price) + '。', 'good');
      LS.addChronicle(state, '公司被收购，期权变现' + LS.fmtMoney(price) + '。');
      state.cash += price; state.yearStats.income += price;
      if (opt) { opt.resolved = true; opt.paperValue = 0; }
    } else if (roll < (1 - q) * 0.02 + q * 0.006 + q * 0.004 && job.monthsInJob > 36) {
      // 上市
      var ipoPrice = opt ? Math.round(opt.shares * (opt.vestedMonths / opt.vestingMonths) * opt.strikePrice * LS.RNG.range(state, 15, 60)) : 0;
      LS.addLog(state, '「' + job.companyName + '」敲钟上市！你的期权价值' + LS.fmtMoney(ipoPrice) + '（限售期后可卖出，先到账一半）。', 'good');
      LS.addChronicle(state, '初创公司上市，原始股价值' + LS.fmtMoney(ipoPrice) + '，一夜翻身。');
      state.cash += Math.round(ipoPrice / 2); state.yearStats.income += Math.round(ipoPrice / 2);
      if (opt) { opt.resolved = true; opt.paperValue = 0; }
      state.reputation = LS.clamp(state.reputation + 15, 0, 100);
    } else if (LS.RNG.chance(state, q * 0.03)) {
      LS.addLog(state, '「' + job.companyName + '」完成新一轮融资，估值上涨，你的期权纸面价值提升。', 'info');
      if (opt) opt.quality = LS.clamp(opt.quality + 0.05, 0, 0.98);
      job.startupQuality = LS.clamp(q + 0.03, 0, 0.98);
    }
  }

  function quitJob(state) {
    if (!state.job) return;
    LS.addChronicle(state, '从「' + state.job.companyName + '」离职。');
    if (state.options && !state.options.resolved) {
      var vested = state.options.vestedMonths / state.options.vestingMonths;
      if (vested >= 0.25) {
        var buyback = Math.round(state.options.paperValue * 0.5);
        state.cash += buyback;
        LS.addLog(state, '离职时公司以' + LS.fmtMoney(buyback) + '回购了你已 vesting 的期权。', 'info');
      } else {
        LS.addLog(state, '离职时未满1年，期权全部作废。', 'warn');
      }
      state.options.resolved = true; state.options.paperValue = 0;
    }
    state.job = null;
  }

  LS.Systems.Career = { genOffers: genOffers, acceptOffer: acceptOffer, monthlyPay: monthlyPay, quitJob: quitJob, baseSalary: baseSalary, salaryCap: salaryCap };
})(typeof window !== 'undefined' ? window : globalThis);
