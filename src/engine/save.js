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
        return { savedAt: d.savedAt, age: d.state.age, year: d.state.year, cash: d.state.cash };
      } catch (e) { return null; }
    },
    erase: function (slot) {
      var st = storage(); if (st) st.removeItem(KEY + slot);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
