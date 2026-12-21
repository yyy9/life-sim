// 试玩反馈：把当前局面生成一段可直接粘贴到聊天里的文本快照。
// 纯函数，不依赖 DOM，方便测试；复制动作在 app.js 的 UI.copyFeedback。
(function (g) {
'use strict';
var LS = g.LS = g.LS || {};

var PHASE_NAMES = {
work: '打工期', invest: '副业/投资期', startup: '创业期',
capital: '资本期', retire: '退休期', over: '已结算'
};

function jobLine(s) {
if (s.startup) {
var c = s.startup;
return '公司：「' + c.name + '」（' + c.trackName + ' · ' + c.round + '）估值' + LS.fmtMoney(c.valuation) +
'，持股' + Math.round(c.equity * 100) + '%，员工' + c.employees + '人，公司现金' + LS.fmtMoney(c.cash) +
'，月营收' + LS.fmtMoney(c.monthlyRevenue) + '/月成本' + LS.fmtMoney(c.monthlyCost);
}
if (s.job) {
var line = '职业：「' + s.job.companyName + '」（' + s.job.typeName + '）月薪' + LS.fmtMoney(s.job.salary) +
'，绩效' + Math.round(s.job.perf) + '，在职' + s.job.monthsInJob + '个月';
if (s.options &&!s.options.resolved) {
line += '；期权' + s.options.shares.toLocaleString() + '股，已vesting ' + s.options.vestedMonths +
'/48个月，纸面价值约' + LS.fmtMoney(s.options.paperValue);
}
return line;
}
return '职业：无业';
}

function holdingsLines(s) {
if (!s.stocks ||!s.stocks.holdings) return ['持仓：无'];
var ids = Object.keys(s.stocks.holdings);
if (!ids.length) return ['持仓：无'];
var lines = ['持仓（' + ids.length + '只）：'];
ids.forEach(function (id) {
var h = s.stocks.holdings[id];
var c = LS.Systems && LS.Systems.Stocks? LS.Systems.Stocks.company(s, id): null;
if (!c) { lines.push('- ' + id + ' ' + h.shares + '股'); return;}
var value = Math.round(h.shares * c.price);
var pl = Math.round((c.price - h.avgCost) * h.shares);
lines.push('- ' + c.name + '（' + c.sector + '）' + h.shares + '股，成本¥' + h.avgCost.toFixed(2) +
'，现价¥' + c.price.toFixed(2) + '，市值' + LS.fmtMoney(value) +
'，盈亏' + (pl >= 0? '+': '') + LS.fmtMoney(pl) +
(h.stopLoss? '，止损¥' + h.stopLoss.toFixed(2): ''));
});
return lines;
}

LS.Feedback = {
buildSnapshot: function (s) {
var era = LS.era? LS.era(s): null;
var city = LS.city? LS.city(s): null;
var lines = [];
lines.push('【试玩反馈 ' + LS.VERSION + '】');
lines.push('主角：' + (s.name || '无名书生'));
lines.push('种子：' + s.seed + (era? ' · 时代' + era.name: '') + (city? ' · ' + city.name: ''));
lines.push('时间：' + s.age + '岁，' + s.year + '年' + s.month + '月第' + s.week + '周 · 阶段：' +
(PHASE_NAMES[LS.phase(s)] || LS.phase(s)));
lines.push('财务：现金' + LS.fmtMoney(s.cash) + '，负债' + LS.fmtMoney(s.debt) +
'，净资产' + LS.fmtMoney(LS.netWorth(s)));
lines.push('状态：健康' + Math.round(s.health) + ' 精力' + Math.round(s.energy) +
' 幸福' + Math.round(s.happiness) + ' 声誉' + Math.round(s.reputation) +
' 人脉' + Math.round(s.network) + ' 道德' + Math.round(s.morality));
lines.push('能力：专业' + Math.round(s.ability.pro) + ' 管理' + Math.round(s.ability.mgmt) +
' 销售' + Math.round(s.ability.sales) + ' 投资' + Math.round(s.ability.invest));
lines.push(jobLine(s));
lines = lines.concat(holdingsLines(s));
if (s.lottery && (s.lottery.spent > 0 || s.lottery.won > 0)) {
lines.push('彩票：累计投入' + LS.fmtMoney(s.lottery.spent) + '，中奖' + LS.fmtMoney(s.lottery.won));
}
var recent = (s.chronicle || []).slice(-5);
lines.push('最近大事记：');
if (!recent.length) lines.push('- （暂无）');
recent.forEach(function (c) {
lines.push('- ' + c.age + '岁·' + c.year + '.' + c.month + ' ' + c.text);
});
lines.push('我的问题/建议：');
return lines.join('\n');
}
};
})(typeof window!== 'undefined'? window: globalThis);
