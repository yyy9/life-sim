// 种子随机：所有随机走这里，可复现、可分享种子
(function (g) {
  'use strict';
  var LS = g.LS = g.LS || {};

  function hashSeed(str) {
    var h = 2166136261 >>> 0;
    str = String(str);
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  // mulberry32，状态存在 state.rngState 里，随存档保存
  function next(state) {
    state.rngState = (state.rngState + 0x6D2B79F5) >>> 0;
    var t = state.rngState;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  LS.RNG = {
    hashSeed: hashSeed,
    next: next,
    range: function (state, min, max) { return min + next(state) * (max - min); },
    int: function (state, min, max) { return Math.floor(min + next(state) * (max - min + 1)); },
    pick: function (state, arr) { return arr[Math.floor(next(state) * arr.length)]; },
    chance: function (state, p) { return next(state) < p; },
    // 近似正态，mean 0 sd 1
    gauss: function (state) {
      var s = 0;
      for (var i = 0; i < 4; i++) s += next(state);
      return (s - 2) * 1.4;
    },
    shuffle: function (state, arr) {
      var a = arr.slice();
      for (var i = a.length - 1; i > 0; i--) {
        var j = Math.floor(next(state) * (i + 1));
        var t = a[i]; a[i] = a[j]; a[j] = t;
      }
      return a;
    },
    weighted: function (state, items, weightFn) {
      var total = 0, i, w;
      for (i = 0; i < items.length; i++) total += Math.max(0, weightFn(items[i]));
      if (total <= 0) return null;
      var r = next(state) * total;
      for (i = 0; i < items.length; i++) {
        w = Math.max(0, weightFn(items[i]));
        r -= w;
        if (r <= 0) return items[i];
      }
      return items[items.length - 1];
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
