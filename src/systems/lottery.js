// 彩票系统：大乐透式 + 刮刮乐，中大奖连锁，成瘾链
(function (g) {
  'use strict';
  var LS = g.LS = g.LS || {};
  LS.Systems = LS.Systems || {};

  // 大乐透：5元一注，极低概率巨奖（游戏内调高到可体验：头奖约1/200万）
  function buyLotto(state, count) {
    var cost = count * 5;
    if (cost > state.cash) return '现金不够。';
    state.cash -= cost;
    state.lottery.spent += cost;
    state.lottery.tickets += count;
    state.lottery.addiction = LS.clamp(state.lottery.addiction + count * 0.15, 0, 100);
    var won = 0, best = '';
    for (var i = 0; i < count; i++) {
      var r = LS.RNG.next(state);
      var lucky = LS.hasTalent(state, 'chosen') ? 1.8 : 1;
      if (r < 0.0000005 * lucky) { won += 8000000; best = '头奖'; }
      else if (r < 0.00001 * lucky) { won += 200000; best = best || '二等奖'; }
      else if (r < 0.0003) { won += 3000; best = best || '三等奖'; }
      else if (r < 0.01) { won += 100; best = best || '四等奖'; }
      else if (r < 0.08) { won += 10; }
    }
    if (won > 0) {
      var tax = won > 10000 ? Math.round(won * 0.2) : 0;
      state.cash += won - tax;
      state.lottery.won += won - tax;
      state.happiness = LS.clamp(state.happiness + (won > 100000 ? 30 : 5), 0, 100);
      if (won >= 200000) {
        LS.addChronicle(state, '彩票中了' + best + '，税后到账' + LS.fmtMoney(won - tax) + '！');
        LS.EventEngine.schedule(state, 'chain_lottery_aftermath', 1);
      }
      return '🎉 中了' + (best || '小奖') + '！到账' + LS.fmtMoney(won - tax) + (tax ? '（已扣20%税）' : '') + '。';
    }
    return '买了' + count + '注大乐透，颗粒无收。期望值是负的，记住。';
  }

  // 刮刮乐：20元一张，小奖频繁，期望为负
  function buyScratch(state, count) {
    var cost = count * 20;
    if (cost > state.cash) return '现金不够。';
    state.cash -= cost;
    state.lottery.spent += cost;
    state.lottery.tickets += count;
    state.lottery.addiction = LS.clamp(state.lottery.addiction + count * 0.3, 0, 100);
    var won = 0;
    for (var i = 0; i < count; i++) {
      var r = LS.RNG.next(state);
      if (r < 0.001) won += 10000;
      else if (r < 0.01) won += 500;
      else if (r < 0.06) won += 100;
      else if (r < 0.18) won += 40;
      else if (r < 0.35) won += 20;
    }
    state.cash += won;
    state.lottery.won += won;
    if (won > cost) state.happiness = LS.clamp(state.happiness + 4, 0, 100);
    return '刮了' + count + '张刮刮乐，花' + LS.fmtMoney(cost) + '，中' + LS.fmtMoney(won) + '。' +
      (won > cost ? '小赚，快乐是真的。' : '店家含泪赚走差价。');
  }

  LS.Systems.Lottery = { buyLotto: buyLotto, buyScratch: buyScratch };
})(typeof window !== 'undefined' ? window : globalThis);
