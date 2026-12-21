// 玩法渐进解锁：赚钱玩法不在开局全摆出来，选择/事件/达标后才出现。
// 解锁状态存 state.unlocks；旧存档按当前状态推导（ensure 静默补齐，不弹提示）。
(function (g) {
  'use strict';
  var LS = g.LS = g.LS || {};

  var DEFS = [
    { id: 'career', name: '职业', hint: '开局即可用',
      cond: function () { return true; } },
    { id: 'lottery', name: '彩票', hint: '找到工作有收入后，或路过彩票站事件后解锁',
      cond: function (s) { return !!(s.job || s.startup || s.flags.unlock_lottery || (s.lottery && s.lottery.spent > 0)); } },
    { id: 'stocks', name: '股票投资', hint: '现金达到 ¥10,000，或同事聊起炒股/开户事件后解锁',
      cond: function (s) {
        return s.cash >= 10000 || !!s.flags.unlock_stocks ||
          !!(s.stocks && s.stocks.holdings && Object.keys(s.stocks.holdings).length);
      } },
    { id: 'startup', name: '创业开公司', hint: '现金达到 ¥80,000 且人脉达到 20 后解锁',
      cond: function (s) { return !!s.startup || !!s.flags.unlock_startup || (s.cash >= 80000 && s.network >= 20); } },
    { id: 'admirers', name: '爱慕者', hint: '有人走进你的生活后出现（声誉、社交、事业都会提高概率）',
      cond: function (s) { return !!(s.flags.unlock_admirers || (s.admirers && s.admirers.length)); } }
  ];

  function ensure(state) {
    if (!state.unlocks) state.unlocks = {};
    DEFS.forEach(function (d) {
      if (state.unlocks[d.id] === undefined) state.unlocks[d.id] = !!d.cond(state);
    });
    return state.unlocks;
  }

  LS.Unlock = {
    defs: DEFS,
    ensure: ensure,
    isUnlocked: function (state, id) { ensure(state); return !!state.unlocks[id]; },
    // 检查新解锁：把达标项置为已解锁，返回本次新解锁的定义列表（供 UI 弹窗提示）
    check: function (state) {
      ensure(state);
      var newly = [];
      DEFS.forEach(function (d) {
        if (!state.unlocks[d.id] && d.cond(state)) {
          state.unlocks[d.id] = true;
          newly.push(d);
          if (LS.addChronicle) LS.addChronicle(state, '解锁新玩法：' + d.name + '。');
        }
      });
      return newly;
    },
    hint: function (id) {
      var d = DEFS.filter(function (x) { return x.id === id; })[0];
      return d ? d.hint : '';
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
