// 主题：浅色 / 深色 / 跟随系统。选择持久化到 localStorage，立即生效。
// 解析后的主题写在 <html data-theme="light|dark">，style.css 用 CSS 变量切换整套配色。
(function (g) {
  'use strict';
  var LS = g.LS = g.LS || {};
  var KEY = 'lifesim-theme';
  var MODES = ['light', 'dark', 'auto'];

  function storage() {
    try { return g.localStorage || null; } catch (e) { return null; }
  }
  function systemDark() {
    try {
      return !!(g.matchMedia && g.matchMedia('(prefers-color-scheme: dark)').matches);
    } catch (e) { return false; }
  }

  LS.Theme = {
    modes: MODES,
    get: function () {
      var st = storage();
      var v = st ? st.getItem(KEY) : null;
      return MODES.indexOf(v) >= 0 ? v : 'auto';
    },
    resolve: function (mode) {
      mode = mode || LS.Theme.get();
      if (mode === 'light' || mode === 'dark') return mode;
      return systemDark() ? 'dark' : 'light';
    },
    apply: function () {
      var resolved = LS.Theme.resolve();
      if (g.document && g.document.documentElement) {
        g.document.documentElement.setAttribute('data-theme', resolved);
        g.document.documentElement.setAttribute('data-theme-mode', LS.Theme.get());
      }
      return resolved;
    },
    set: function (mode) {
      if (MODES.indexOf(mode) < 0) mode = 'auto';
      var st = storage();
      if (st) { try { st.setItem(KEY, mode); } catch (e) {} }
      return LS.Theme.apply();
    },
    init: function () {
      LS.Theme.apply();
      // 跟随系统时，系统切换深/浅色要实时跟上
      try {
        if (g.matchMedia) {
          var mq = g.matchMedia('(prefers-color-scheme: dark)');
          var onChange = function () { if (LS.Theme.get() === 'auto') LS.Theme.apply(); };
          if (mq.addEventListener) mq.addEventListener('change', onChange);
          else if (mq.addListener) mq.addListener(onChange);
        }
      } catch (e) {}
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
