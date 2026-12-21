// 事件池：创业/公司经营类 + 投资类
(function (g) {
  'use strict';
  var LS = g.LS = g.LS || {};
  function W(state) { return LS.era(state).wage; }
  function hasStartup(s) { return !!s.startup; }
  var events = [];

  var startupScenes = [
    { t: '核心员工要走', x: '你的核心员工被对手高薪挖角，来找你谈。' },
    { t: '客户投诉上热搜', x: '一条客户投诉视频火了，评论区一边倒骂你们。' },
    { t: '供应链断供', x: '主要供应商突然涨价30%，不接受就断供。' },
    { t: '对手价格战', x: '竞争对手大降价抢市场，你的订单明显下滑。' },
    { t: '大客户邀约', x: '一家大公司想成为你们的客户，但要求苛刻、账期长。' },
    { t: '合伙人分歧', x: '合伙人想激进扩张，你想稳扎稳打，吵了一架。' },
    { t: '监管检查', x: '监管部门上门检查，合规上有几处瑕疵。' },
    { t: '产品爆款', x: '你们的产品突然被大V推荐，订单暴增，产能跟不上。' }
  ];
  startupScenes.forEach(function (sc, i) {
    events.push({
      id: 'startup_scene_' + i, cat: '创业', weight: 11, cooldown: 10, cond: hasStartup, tags: i === 7 ? ['opportunity'] : ['crisis'],
      title: sc.t, text: sc.x,
      choices: [
        { label: '花钱解决', hint: '公司现金↓ 口碑↑', effects: { energy: -10 },
          result: '你果断花钱处理，危机解除，公司口碑反而提升了。',
          action: function (s) { if (s.startup) { s.startup.cash -= Math.round(40000 * W(s)); s.startup.reputation = LS.clamp(s.startup.reputation + 8, 0, 100); } } },
        { label: '亲自下场硬扛', hint: '耗健康精力', effects: { health: -4, energy: -25 }, chance: 0.65,
          result: '你亲自下场把事情摆平了，团队士气大振。',
          action: function (s) { if (s.startup) s.startup.morale = LS.clamp(s.startup.morale + 10, 0, 100); },
          failEffects: { health: -4, happiness: -8 }, failText: '你拼尽全力还是没扛住，损失不小。',
          failAction: null },
        { label: '拖一拖再说', hint: '可能恶化', chance: 0.4,
          result: '事情自己平息了，虚惊一场。',
          failEffects: { reputation: -6, happiness: -6 }, failText: '拖成了大问题，公司口碑和现金流都受损。' }
      ]
    });
  });

  // 融资/上市节点事件
  events.push(
    { id: 'startup_investor_interest', cat: '创业', weight: 7, cooldown: 18, cond: hasStartup, tags: ['opportunity'],
      title: '投资人上门',
      text: '一家投资机构主动找上门，对你们赛道很感兴趣，想约聊聊。',
      choices: [
        { label: '认真准备路演', effects: { energy: -15 }, chance: 0.6,
          result: '路演效果很好！去「公司」页谈融资吧，成功率大增。',
          action: function (s) { if (s.startup) s.startup.reputation = LS.clamp(s.startup.reputation + 10, 0, 100); s.reputation = LS.clamp(s.reputation + 5, 0, 100); },
          failEffects: { happiness: -4 }, failText: '投资人听完说「再看看」，没了下文。' },
        { label: '婉拒，自己造血', effects: { morality: 2 }, result: '你决定不拿外部的钱。慢，但自由。' }
      ] },
    { id: 'startup_acquire_offer', cat: '创业', weight: 4, cooldown: 30, cond: function (s) { return !!s.startup && s.startup.valuation > 3000000; }, tags: ['opportunity'],
      title: '收购邀约',
      text: function (s) { return '一家大公司提出以' + LS.fmtMoney(s.startup.valuation * 1.2) + '收购你的公司。卖掉套现，还是继续做大？'; },
      choices: [
        { label: '卖掉，落袋为安', effects: { happiness: 15 },
          result: function (s) {
            var gain = Math.round(s.startup.valuation * 1.2 * s.startup.equity);
            s.cash += gain; s.yearStats.income += gain;
            LS.addChronicle(s, '以' + LS.fmtMoney(s.startup.valuation * 1.2) + '卖掉公司，个人套现' + LS.fmtMoney(gain) + '。');
            s.startup = null;
            return '签字打款，套现' + LS.fmtMoney(gain) + '。你成了财务自由的人。接下来呢？';
          } },
        { label: '不卖，我要上市', effects: { reputation: 6 },
          result: '你拒绝了收购。团队热血沸腾：老板要带我们敲钟！', chronicle: '拒绝收购邀约，立志上市。' }
      ] }
  );

  // —— 投资类事件 ——
  var investScenes = [
    { t: '股吧大神', x: '股吧里一位「大神」晒出收益截图，喊单某只股票，粉丝疯狂跟买。' },
    { t: '朋友荐股', x: '朋友神秘兮兮地说有只股票要起飞，让你赶紧上车。' },
    { t: '牛市氛围', x: '身边人人都在谈股票，连菜市场大妈都在荐股。' },
    { t: '熊市恐慌', x: '市场连续大跌，新闻全是悲观论调，你的持仓绿得发慌。' },
    { t: '理财产品推销', x: '银行客户经理推荐一款「年化8%保本」的理财产品。' }
  ];
  investScenes.forEach(function (sc, i) {
    events.push({
      id: 'invest_scene_' + i, cat: '投资', weight: 7, cooldown: 16,
      title: sc.t, text: sc.x,
      choices: [
        { label: '冷静分析，不跟风', effects: { ability: { invest: 3 } },
          result: '你做了自己的功课。市场里活得久的，都是不跟风的。' },
        { label: '小仓位试试', effects: { energy: -6 }, chance: 0.45,
          result: function (s) { var gain = Math.round(LS.RNG.range(s, 3000, 20000) * W(s)); s.cash += gain; return '小赚一笔：' + LS.fmtMoney(gain) + '。运气不错，别上头。'; },
          failEffects: function (s) { return { cash: -Math.round(8000 * W(s)), happiness: -5 }; },
          failText: '跟风被套，割肉离场。教训：别人的喊单，别人的出货。' },
        { label: '反向操作', effects: { ability: { invest: 2 } }, chance: 0.5,
          result: '众人贪婪我恐惧，你的逆向操作奏效了。',
          failEffects: { happiness: -4 }, failText: '逆向操作被趋势碾压。市场疯狂的时间，比你想象的久。' }
      ]
    });
  });

  // 彩票沉迷链
  events.push({
    id: 'lottery_addiction', cat: '投资', weight: 8, cooldown: 12, tags: ['crisis'],
    cond: function (s) { return s.lottery.addiction > 35; },
    title: '彩票上头',
    text: '你发现自己买彩票越来越频繁，总觉得「下一注就中」。这个月已经花了不少。',
    choices: [
      { label: '戒掉，设上限', effects: { happiness: -3, morality: 3 },
        result: '你给自己定了规矩：每月最多100元。', action: function (s) { s.lottery.addiction = 10; } },
      { label: '再买一注大的', effects: function (s) { return { cash: -2000 }; }, chance: 0.05,
        result: function (s) { s.cash += 50000; return '居然中了5万！但这会让你更上头……'; },
        failEffects: { happiness: -6 }, failText: '又打水漂了。沉没成本在拉着你往下沉。',
        action: function (s) { s.lottery.addiction = LS.clamp(s.lottery.addiction + 15, 0, 100); } }
    ]
  });

  // 无工作无公司时的创业念头（引导）
  events.push({
    id: 'startup_idea', cat: '创业', weight: 6, cooldown: 20, tags: ['opportunity'],
    cond: function (s) { return !s.startup && s.cash >= 80000 && s.age >= 24; },
    title: '创业的念头',
    text: '手里有了一笔积蓄，你开始认真考虑：是继续打工，还是自己干？',
    choices: [
      { label: '去「公司」页看看赛道', effects: { ability: { mgmt: 2 } }, result: '你研究了几个赛道，心里有了数。创业窗口在「公司」页。' },
      { label: '再攒攒，稳一点', effects: { happiness: 2 }, result: '你决定再积累一段时间。' }
    ]
  });

  LS.registerEvents(events);
})(typeof window !== 'undefined' ? window : globalThis);
