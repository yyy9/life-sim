// 存档：localStorage，3 个槽 + 自动存档
(function (g) {
  'use strict';
  var LS = g.LS = g.LS || {};
  var KEY = 'lifesim-save-';

  function storage() {
    try { return g.localStorage || null; } catch (e) { return null; }
  }

  LS.Save = {
    save: function (state, slot) {
      var st = storage(); if (!st) return false;
      try {
        st.setItem(KEY + slot, JSON.stringify({ savedAt: Date.now(), state: state }));
        return true;
      } catch (e) { return false; }
    },
    load: function (slot) {
      var st = storage(); if (!st) return null;
      try {
        var raw = st.getItem(KEY + slot);
        if (!raw) return null;
        var data = JSON.parse(raw);
        // 旧存档兼容：v0.2.0 前无名字字段，给默认名
        if (!data.state.name) data.state.name = LS.DEFAULT_NAME || '无名书生';
        // 旧存档兼容：无解锁字段时按当前状态推导已解锁玩法（静默，不弹窗）
        if (LS.Unlock) LS.Unlock.ensure(data.state);
        // 普通模式读档后未来重新洗牌：扰动 rngState，防 SL 刷股票
        data.state.rngState = (data.state.rngState ^ (Date.now() & 0xffff)) >>> 0;
        return data.state;
      } catch (e) { return null; }
    },
    info: function (slot) {
      var st = storage(); if (!st) return null;
      try {
        var raw = st.getItem(KEY + slot);
        if (!raw) return null;
        var d = JSON.parse(raw);
        return { savedAt: d.savedAt, age: d.state.age, year: d.state.year, cash: d.state.cash, name: d.state.name || '无名书生' };
      } catch (e) { return null; }
    },
    erase: function (slot) {
      var st = storage(); if (st) st.removeItem(KEY + slot);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
