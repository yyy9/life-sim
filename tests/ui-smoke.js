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
'src/engine/version.js', 'src/engine/rng.js', 'src/data/world.js', 'src/engine/state.js', 'src/engine/unlock.js',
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
if (step > 0) assert(LS.Render.primaryBar({ screen: 'start', startStep: step, talents: startUi.talents }).includes('UI.startBack()'), '第' + (step + 1) + '步底部应可返回上一步');
}
startUi.startStep = 0;
const startHtml = LS.Render.startScreen(startUi);
assert(startHtml.includes(LS.VERSION), '开局页应显示版本号');
assert(startHtml.includes('nameInput') && startHtml.includes('UI.randomName()'), '第一步应有名字输入与随机名字');
assert(startHtml.includes('seedInput') && startHtml.includes('UI.randomSeed()') && startHtml.includes('UI.copySeed()'), '第一步应有种子输入/随机/复制');
const headerHtml = LS.Render.header(s);
assert(headerHtml.includes(LS.VERSION), '顶部状态卡应常驻版本号');
assert(headerHtml.includes('UI.copyFeedback()') && headerHtml.includes('反馈'), '顶部应有反馈按钮');
const tasksHtml = LS.Render.tasksTab(s, {});
assert(tasksHtml.includes('人生目标') && tasksHtml.includes('人生年表'), '任务详细页应有目标链+年表');
assert(tasksHtml.includes('复制反馈快照'), '任务详细页应有复制反馈快照按钮');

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
['外观主题', '浅色', '深色', '跟随系统', '任务详细', '游戏设置', '默认生活模式',
 '现金警戒线', '存档管理', '自动存档', '关于', LS.VERSION, '复制种子', '复制反馈快照'].forEach(k =>
assert(settingsHtml.includes(k), '设置页缺少: ' + k));
assert(!settingsHtml.includes('进行中'), '目标状态应移到任务详细页，设置里不重复');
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

// ---- v0.3：四页签结构 / 渐进解锁 / bottom sheet / 主按钮固定底部 / 无滚动条 ----
const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
['人生', '工作', '任务详细', '设置'].forEach(k => assert(indexHtml.includes(k), '底部页签缺少: ' + k));
assert((indexHtml.match(/data-tab=/g) || []).length === 4, '底部应只保留 4 个大板块');
assert(indexHtml.includes('primaryBar') && indexHtml.includes('sheetMask'), '应有底部主按钮区与小窗口容器');
const css = fs.readFileSync(path.join(root, 'src/ui/style.css'), 'utf8');
assert(css.includes('::-webkit-scrollbar') && css.includes('scrollbar-width: none'), '应隐藏侧面/底部滚动条');
assert(css.includes('.primary-bar') && css.includes('.sheet'), '应有主按钮区与 bottom sheet 样式');

// 开局只解锁职业，其余锁定卡片+条件提示
const fresh = LS.newGame({ eraId: '2026', cityId: 'newtier1', majorId: 'cs', talents: ['juanwang','social','investor'], seed: 'unlock-1' });
assert(fresh.unlocks.career && !fresh.unlocks.lottery && !fresh.unlocks.stocks && !fresh.unlocks.startup && !fresh.unlocks.admirers, '开局应只解锁职业');
const workLocked = LS.Render.workTab(fresh, {});
assert((workLocked.match(/未解锁/g) || []).length >= 4, '未解锁玩法应显示锁定卡片');
assert(workLocked.includes('现金达到 ¥10,000'), '股票锁定卡应写明解锁条件');
assert(workLocked.includes('人脉达到 20'), '创业锁定卡应写明解锁条件');
// 达标解锁：入职→彩票，现金1万→股票，现金8万+人脉20→创业
LS.Systems.Career.acceptOffer(fresh, LS.Systems.Career.genOffers(fresh)[0]);
let newly = LS.Unlock.check(fresh).map(d => d.id);
assert(newly.includes('lottery') && fresh.unlocks.lottery, '有收入后应解锁彩票');
fresh.cash = 10000;
newly = LS.Unlock.check(fresh).map(d => d.id);
assert(newly.includes('stocks'), '现金1万应解锁股票');
fresh.cash = 80000; fresh.network = 20;
newly = LS.Unlock.check(fresh).map(d => d.id);
assert(newly.includes('startup'), '现金8万+人脉20应解锁创业');
assert(LS.Unlock.check(fresh).length === 0, '已解锁不应重复提示');
const workOpen = LS.Render.workTab(fresh, { offers: LS.Systems.Career.genOffers(fresh) });
assert(workOpen.includes('全部公司') && workOpen.includes('选赛道'), '解锁后工作页应出现股票列表与创业赛道');
assert(workOpen.includes('UI.openStock(') && workOpen.includes('UI.openOffer(') && workOpen.includes('UI.openTrack('), '列表点击应打开小窗口');
// 旧存档无 unlocks：按状态推导
const legacy2 = JSON.parse(JSON.stringify(fresh)); delete legacy2.unlocks;
global.localStorage.setItem('lifesim-save-3', JSON.stringify({ savedAt: Date.now(), state: legacy2 }));
const loadedLegacy = LS.Save.load('3');
assert(loadedLegacy.unlocks && loadedLegacy.unlocks.stocks && loadedLegacy.unlocks.startup, '旧存档应推导已解锁玩法');
// bottom sheet 渲染：股票详情 / 公司 offer / 赛道
const stockSheet = LS.Render.stockSheet(fresh, fresh.stocks.companies[0].id);
assert(stockSheet.includes('sheet-handle') && stockSheet.includes('买1万') && stockSheet.includes('止损-10%'), '股票小窗口应含交易操作');
const offerSheet = LS.Render.offerSheet(fresh, LS.Systems.Career.genOffers(fresh)[0], 0);
assert(offerSheet.includes('加入这家公司'), '公司小窗口应含入职按钮');
const trackSheet = LS.Render.trackSheet(fresh, LS.Data.tracks[0]);
assert(trackSheet.includes('创办公司') && trackSheet.includes('startupAmount'), '赛道小窗口应含创办表单');
// 主按钮固定底部：开局下一步 / 人生推进一周 / 其他页无推进按钮
const startPrimary = LS.Render.primaryBar({ screen: 'start', startStep: 1, talents: [] });
assert(startPrimary.includes('下一步') && startPrimary.includes('上一步'), '开局下一步应在底部主按钮区');
assert(!LS.Render.startScreen(startUi).includes('UI.startNext()'), '开局页面中间不应再有下一步按钮');
const lifePrimary = LS.Render.primaryBar({ screen: 'game', tab: 'life', state: fresh });
assert(lifePrimary.includes('推进一周') && lifePrimary.includes('月末发薪'), '人生页底部应有推进+快进');
assert(LS.Render.primaryBar({ screen: 'game', tab: 'work', state: fresh }) === '', '工作页不应有推进按钮');
assert(!LS.Render.lifeTab(fresh, {}).includes('UI.advanceWeek()'), '人生页中间不应散落推进按钮');
// 解锁事件存在
assert(!!LS.EventEngine.byId('unlock_lottery_shop') && !!LS.EventEngine.byId('unlock_stock_colleague'), '应有彩票/股票解锁事件');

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
