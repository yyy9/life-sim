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
documentElement: { attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return this.attrs[k]; } },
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
'src/ui/theme.js', 'src/ui/feedback.js', 'src/ui/render.js', 'src/ui/app.js'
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
const startUi = { eraId: '2026', cityId: 'newtier1', majorId: 'cs', talentPool: ['juanwang','social','investor','sickly','ironbody','chosen','gambler','frugal','salesking','guiren'], talents: [], seed: '', name: '', startStep: 0 };
const stepTitles = ['你叫什么', '选择时代', '选择城市', '选择专业', '天赋十选三', '确认这一生'];
for (let step = 0; step < 6; step++) {
startUi.startStep = step;
if (step === 5) startUi.talents = ['juanwang', 'social', 'investor'];
const html = LS.Render.startScreen(startUi);
assert(html.includes((step + 1) + '/6'), '开局第' + (step + 1) + '步应有进度指示');
assert(html.includes(stepTitles[step]), '开局第' + (step + 1) + '步标题应为' + stepTitles[step]);
if (step > 0) assert(html.includes('UI.startBack()'), '第' + (step + 1) + '步应可返回上一步');
}
startUi.startStep = 0;
const startHtml = LS.Render.startScreen(startUi);
assert(startHtml.includes(LS.VERSION), '开局页应显示版本号');
assert(startHtml.includes('nameInput') && startHtml.includes('UI.randomName()'), '第一步应有名字输入与随机名字');
assert(startHtml.includes('seedInput') && startHtml.includes('UI.randomSeed()') && startHtml.includes('UI.copySeed()'), '第一步应有种子输入/随机/复制');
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
assert(snap.includes('主角：'), '快照应包含主角名字');
const named = LS.newGame({ name: '测试书生', eraId: '2026', cityId: 'newtier1', majorId: 'cs', talents: ['juanwang','social','investor'], seed: 'name-1' });
assert(named.name === '测试书生', '名字应进入游戏状态');
assert(LS.Render.header(named).includes('测试书生'), '顶部应显示名字');
assert(LS.Feedback.buildSnapshot(named).includes('主角：测试书生'), '快照应显示名字');
assert(named.chronicle[0].text.includes('测试书生'), '年表首条应带名字');
const unnamed = LS.newGame({ eraId: '2026', cityId: 'newtier1', majorId: 'cs', talents: ['juanwang','social','investor'], seed: 'name-2' });
assert(unnamed.name && unnamed.name.length >= 2, '留空应随机生成名字');
// 旧存档兼容：无名字字段
const legacy = JSON.parse(JSON.stringify(named)); delete legacy.name;
global.localStorage.setItem('lifesim-save-2', JSON.stringify({ savedAt: Date.now(), state: legacy }));
assert(LS.Save.load('2').name === '无名书生', '旧存档读档应补默认名');
// 设置页：主题/目标/游戏设置/存档/关于
const settingsHtml = LS.Render.settingsTab(s, {});
['外观主题', '浅色', '深色', '跟随系统', '人生目标', '进行中', '游戏设置', '默认生活模式',
 '现金警戒线', '存档管理', '自动存档', '关于', LS.VERSION, '复制种子', '复制反馈快照'].forEach(k =>
assert(settingsHtml.includes(k), '设置页缺少: ' + k));
const goals = LS.Render.goals(s);
assert(goals.some(g => g.status === 'done') && goals.some(g => g.status === 'current'), '目标应有完成与进行中状态');
// 主题：切换持久化 + auto 解析
LS.Theme.set('dark');
assert(global.localStorage.getItem('lifesim-theme') === 'dark', '主题选择应持久化');
assert(global.document.documentElement.attrs['data-theme'] === 'dark', '深色应立即生效');
LS.Theme.set('light');
assert(global.document.documentElement.attrs['data-theme'] === 'light', '浅色应立即生效');
global.matchMedia = () => ({ matches: true, addEventListener() {} });
assert(LS.Theme.resolve('auto') === 'dark', 'auto 应跟随系统深色');
global.matchMedia = () => ({ matches: false, addEventListener() {} });
assert(LS.Theme.resolve('auto') === 'light', 'auto 应跟随系统浅色');
LS.Theme.set('auto');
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
