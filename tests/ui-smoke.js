// UI 冒烟测试：node tests/ui-smoke.js
// 用桩 DOM 加载全部脚本（含 UI），验证版本号常驻、反馈按钮渲染、反馈快照内容与复制兜底弹窗。
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');

// --- 桩 DOM ---
function makeEl() {
return {
style: {}, innerHTML: '', textContent: '', className: '', value: '',
dataset: {}, classList: { toggle() {}, add() {}, remove() {}},
querySelectorAll: () => [], appendChild() {}, remove() {},
focus() {}, select() {}
};
}
const elements = {};
global.window = globalThis;
global.document = {
addEventListener() {},
getElementById(id) { return elements[id] || (elements[id] = makeEl());},
createElement: () => makeEl(),
body: makeEl()
// 无 execCommand：走手动复制兜底
};
Object.defineProperty(globalThis, 'navigator', { value: {}, configurable: true }); // 无 clipboard API：走兜底路径
global.localStorage = {
_d: {},
getItem(k) { return this._d[k] || null;},
setItem(k, v) { this._d[k] = v;},
removeItem(k) { delete this._d[k];}
};

const files = [
'src/engine/version.js', 'src/engine/rng.js', 'src/data/world.js', 'src/engine/state.js',
'src/engine/save.js', 'src/engine/events-engine.js', 'src/systems/career.js',
'src/systems/stocks.js', 'src/systems/lottery.js', 'src/systems/admirers.js',
'src/systems/startup.js', 'src/engine/time.js', 'src/data/events/workplace.js',
'src/data/events/life.js', 'src/data/events/opportunity.js',
'src/data/events/startup-events.js', 'src/data/events/daily.js',
'src/ui/feedback.js', 'src/ui/render.js', 'src/ui/app.js'
];
files.forEach(f => vm.runInThisContext(fs.readFileSync(path.join(root, f), 'utf8'), { filename: f}));
const LS = globalThis.LS;

let failures = 0;
function assert(cond, msg) {
if (!cond) { failures++; console.error('FAIL:', msg);}
}

assert(/^v\d+\.\d+\.\d+$/.test(LS.VERSION), '版本号格式异常: ' + LS.VERSION);

// 开一局并推进，制造持仓与年表
const s = LS.newGame({ eraId: '2026', cityId: 'newtier1', majorId: 'cs', talents: ['juanwang', 'social', 'investor'], seed: 'smoke-1'});
LS.Systems.Career.acceptOffer(s, LS.Systems.Career.genOffers(s)[0]);
s.cash += 50000;
LS.Systems.Stocks.buy(s, s.stocks.companies[0].id, 10000);
for (let i = 0; i < 8; i++) {
const r = LS.Time.advanceWeek(s);
if (r.event) LS.EventEngine.resolve(s, r.event, 0);
}

// 版本号常驻：开局页 / 顶部状态卡 / 年表页
const startHtml = LS.Render.startScreen({ eraId: '2026', cityId: 'newtier1', majorId: 'cs', talentPool: [], talents: [], seed: ''});
assert(startHtml.includes(LS.VERSION), '开局页应显示版本号');
const headerHtml = LS.Render.header(s);
assert(headerHtml.includes(LS.VERSION), '顶部状态卡应常驻版本号');
assert(headerHtml.includes('UI.copyFeedback()') && headerHtml.includes('反馈'), '顶部应有反馈按钮');
const chronicleHtml = LS.Render.chronicleTab(s, {});
assert(chronicleHtml.includes('复制反馈快照'), '年表页应有复制反馈快照按钮');

// 快照内容齐全
const snap = LS.Feedback.buildSnapshot(s);
['', '种子：smoke-1', '岁', '阶段：', '现金', '负债', '净资产',
'健康', '精力', '幸福', '声誉', '持仓', '最近大事记', '我的问题/建议'].forEach(k =>
assert(snap.includes(k), '快照缺少: ' + k));
assert(snap.includes(s.stocks.companies[0].name), '快照应包含持仓公司名');
console.log('--- 快照样例 ---\n' + snap + '\n----------------');

// 复制兜底：无 clipboard API 时弹窗展示文本
global.UI.startGame = global.UI.startGame; // 保持引用
// 直接把状态塞进控制器：走 loadGame 路径（先存档）
LS.Save.save(s, '1');
global.UI.loadGame('1');
global.UI.copyFeedback();
const modalHtml = elements.modal? elements.modal.innerHTML: '';
assert(modalHtml.includes('feedbackText'), '剪贴板不可用时应弹窗展示文本');
assert(modalHtml.includes('试玩反馈'), '兜底弹窗应包含快照文本');

if (failures) { console.error('\n' + failures + ' 项断言失败'); process.exit(1);}
console.log('UI 冒烟测试通过 ✓（版本 ' + LS.VERSION + '）');
