// 事件引擎：过滤 → 权重抽取 → 冷却 → 连锁/延迟（借鉴 Reigns 牌堆）
(function (g) {
'use strict';
var LS = g.LS = g.LS || {};
LS.Events = LS.Events || [];
LS.registerEvents = function (list) { LS.Events = LS.Events.concat(list);};

function eligible(state, ev) {
var cd = state.cooldowns[ev.id];
if (cd && state.totalMonths < cd) return false;
if (ev.once && state.flags['seen_' + ev.id]) return false;
if (ev.minAge && state.age < ev.minAge) return false;
if (ev.maxAge && state.age > ev.maxAge) return false;
if (ev.phases && ev.phases.indexOf(LS.phase(state)) < 0) return false;
if (ev.cond &&!ev.cond(state)) return false;
return true;
}

function weightOf(state, ev) {
var w = ev.weight || 10;
// 导演系统：连遭打击后提高喘息/贵人权重；平淡太久提高波澜
if (ev.tags) {
if (ev.tags.indexOf('relief') >= 0 && state.flags.recentHardship >= 2) w *= 2.5;
if (ev.tags.indexOf('opportunity') >= 0 && LS.hasTalent(state, 'chosen')) w *= 2;
if (ev.tags.indexOf('opportunity') >= 0 && LS.hasTalent(state, 'guiren')) w *= 1.6;
if (ev.tags.indexOf('crisis') >= 0 && LS.hasTalent(state, 'unlucky')) w *= 1.8;
if (ev.tags.indexOf('crisis') >= 0 && state.health < 40 && ev.tags.indexOf('health') >= 0) w *= 2;
}
return w;
}

LS.EventEngine = {
count: function () { return LS.Events.length;},
byId: function (id) {
for (var i = 0; i < LS.Events.length; i++) if (LS.Events[i].id === id) return LS.Events[i];
return null;
},
// 抽一个事件并实例化（文本参数在此刻定格）
draw: function (state) {
// 先看延迟连锁到期的
for (var i = 0; i < state.scheduled.length; i++) {
if (state.scheduled[i].atMonth <= state.totalMonths) {
var ev = LS.EventEngine.byId(state.scheduled[i].eventId);
state.scheduled.splice(i, 1);
if (ev) return LS.EventEngine.instantiate(state, ev);
}
}
var pool = LS.Events.filter(function (e) { return eligible(state, e);});
if (!pool.length) return null;
var picked = LS.RNG.weighted(state, pool, function (e) { return weightOf(state, e);});
return picked? LS.EventEngine.instantiate(state, picked): null;
},
instantiate: function (state, ev) {
state.cooldowns[ev.id] = state.totalMonths + (ev.cooldown || 18);
if (ev.once) state.flags['seen_' + ev.id] = true;
state.stats.eventsSeen++;
var text = typeof ev.text === 'function'? ev.text(state): ev.text;
var title = typeof ev.title === 'function'? ev.title(state): ev.title;
return {
eventId: ev.id, cat: ev.cat, title: title, text: text,
choices: ev.choices.map(function (c, idx) {
return { idx: idx, label: typeof c.label === 'function'? c.label(state): c.label, hint: c.hint || ''};
})
};
},
// 玩家做出选择，返回结果文本
resolve: function (state, pending, choiceIdx) {
var ev = LS.EventEngine.byId(pending.eventId);
if (!ev) return '（事件已过期）';
var choice = ev.choices[choiceIdx];
state.stats.decisions++;
var result = '';
var fx = function (e) { return typeof e === 'function' ? e(state) : e; };
if (choice.chance!== undefined &&!LS.RNG.chance(state, choice.chance)) {
// 失败分支
LS.applyEffects(state, fx(choice.failEffects));
result = typeof choice.failText === 'function'? choice.failText(state): (choice.failText || '事情没按你想的发展。');
if (choice.failSchedule) LS.EventEngine.schedule(state, choice.failSchedule.id, choice.failSchedule.afterMonths);
if (choice.failChronicle) LS.addChronicle(state, choice.failChronicle);
} else {
LS.applyEffects(state, fx(choice.effects));
result = typeof choice.result === 'function'? choice.result(state): (choice.result || '你做出了选择。');
if (choice.schedule) LS.EventEngine.schedule(state, choice.schedule.id, choice.schedule.afterMonths);
if (choice.chronicle) LS.addChronicle(state, choice.chronicle);
if (choice.action) choice.action(state);
}
if (ev.tags && ev.tags.indexOf('crisis') >= 0) state.flags.recentHardship = (state.flags.recentHardship || 0) + 1;
else if (ev.tags && ev.tags.indexOf('relief') >= 0) state.flags.recentHardship = 0;
LS.ensureCash(state);
LS.addLog(state, '[' + pending.title + '] ' + result, 'event');
return result;
},
schedule: function (state, eventId, afterMonths) {
state.scheduled.push({ eventId: eventId, atMonth: state.totalMonths + (afterMonths || 6)});
}
};
})(typeof window!== 'undefined'? window: globalThis);
