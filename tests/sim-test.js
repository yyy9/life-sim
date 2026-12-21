// 引擎自测：node tests/sim-test.js
// 加载全部引擎/系统/数据文件（不含 UI），模拟多局人生，断言数值不崩。
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const files = [
  'src/engine/version.js', 'src/engine/rng.js', 'src/data/world.js', 'src/engine/state.js', 'src/engine/unlock.js', 'src/engine/save.js',
  'src/engine/events-engine.js', 'src/systems/career.js', 'src/systems/stocks.js',
  'src/systems/lottery.js', 'src/systems/admirers.js', 'src/systems/startup.js',
  'src/engine/time.js', 'src/data/events/workplace.js', 'src/data/events/life.js',
  'src/data/events/opportunity.js', 'src/data/events/startup-events.js', 'src/data/events/daily.js'
];
files.forEach(f => vm.runInThisContext(fs.readFileSync(path.join(root, f), 'utf8'), { filename: f }));
const LS = globalThis.LS;

let failures = 0;
function assert(cond, msg) {
  if (!cond) { failures++; console.error('FAIL:', msg); }
}

// 事件池规模与唯一性
const ids = new Set(LS.Events.map(e => e.id));
console.log('事件模板总数:', LS.Events.length, '唯一ID:', ids.size);
assert(LS.Events.length >= 150, '事件池应 >=150，实际 ' + LS.Events.length);
assert(ids.size === LS.Events.length, '事件ID有重复');
LS.Events.forEach(e => {
  assert(e.title && e.text && e.choices && e.choices.length >= 2, '事件结构不完整: ' + e.id);
});

function checkState(s, ctx) {
  const nums = [s.cash, s.debt, s.health, s.energy, s.happiness, s.reputation, s.network, s.morality,
    s.ability.pro, s.ability.mgmt, s.ability.sales, s.ability.invest, LS.netWorth(s)];
  nums.forEach((v, i) => assert(Number.isFinite(v), ctx + ' 数值非有限 index=' + i + ' val=' + v));
  assert(s.cash >= 0, ctx + ' 现金为负: ' + s.cash);
  assert(s.debt >= 0 && s.debt < 1e9, ctx + ' 负债爆炸: ' + s.debt);
  assert(s.health >= 0 && s.health <= 100, ctx + ' 健康越界: ' + s.health);
  s.stocks.companies.forEach(c => assert(Number.isFinite(c.price) && c.price > 0, ctx + ' 股价异常 ' + c.name + ' ' + c.price));
}

const eras = ['2010', '2016', '2022', '2026'];
const cities = ['tier1', 'newtier1', 'small', 'hometown'];
let outcomes = { startup: 0, bankruptCompany: 0, gameOver: 0, admirer: 0, rich: 0 };
const RUNS = 60;

for (let run = 0; run < RUNS; run++) {
  const s = LS.newGame({
    eraId: eras[run % 4], cityId: cities[run % 4], majorId: 'cs',
    talents: ['juanwang', 'social', 'investor'], seed: 'test-' + run
  });
  // 入职（轮换选 offer，覆盖初创期权链）
  const offers = LS.Systems.Career.genOffers(s);
  LS.Systems.Career.acceptOffer(s, offers[run % offers.length]);

  let weeks = 0;
  while (!s.gameOver && weeks < 52 * 45) {
    weeks++;
    // 随机行为：炒股/彩票/爱慕者/创业
    const roll = LS.RNG.next(s);
    if (roll < 0.02 && s.cash > 20000) {
      const c = LS.RNG.pick(s, s.stocks.companies);
      LS.Systems.Stocks.buy(s, c.id, 10000);
      LS.Systems.Stocks.setStopLoss(s, c.id, 0.15);
    } else if (roll < 0.03) {
      LS.Systems.Lottery.buyLotto(s, 5);
      LS.Systems.Lottery.buyScratch(s, 2);
    } else if (roll < 0.04 && s.admirers.some(a => a.active)) {
      const a = s.admirers.filter(x => x.active)[0];
      LS.Systems.Admirers.interact(s, a.name, LS.RNG.pick(s, ['chat', 'gift', 'borrowTest', 'investigate', 'acceptOffer']));
    } else if (roll < 0.05 && !s.startup && s.cash >= 150000) {
      LS.Systems.Startup.start(s, LS.RNG.pick(s, LS.Data.tracks).id, 120000);
      if (s.startup) { outcomes.startup++; LS.Systems.Startup.hire(s, 3); LS.Systems.Startup.fundraise(s, 500000, 0.15); }
    } else if (roll < 0.06 && s.startup) {
      LS.Systems.Startup.marketingPush(s, 20000);
    }
    if (!s.job && !s.startup && LS.RNG.chance(s, 0.3)) {
      LS.Systems.Career.acceptOffer(s, LS.Systems.Career.genOffers(s)[0]);
    }
    // 推进：混合单周与快进
    let r;
    if (weeks % 17 === 0) {
      s.lifeMode = LS.RNG.pick(s, LS.Data.lifeModes).id;
      r = LS.Time.fastForward(s, LS.Time.weeksToSavePoint(s, 'quarter'));
    } else {
      r = LS.Time.advanceWeek(s);
    }
    if (r.event) {
      const idx = LS.RNG.int(s, 0, r.event.choices.length - 1);
      LS.EventEngine.resolve(s, r.event, idx);
    }
    if (weeks % 52 === 0) checkState(s, 'run' + run + ' week' + weeks);
  }
  checkState(s, 'run' + run + ' final');
  if (s.gameOver) outcomes.gameOver++;
  if (s.admirers.length) outcomes.admirer++;
  if (LS.netWorth(s) > 1000000) outcomes.rich++;
  if (s.flags.failedOnce) outcomes.bankruptCompany++;
  // 存档序列化往返
  const round = JSON.parse(JSON.stringify(s));
  assert(round.seed === s.seed && Number.isFinite(LS.netWorth(round)), 'run' + run + ' 存档往返失败');
}

console.log('模拟局数:', RUNS, '结果分布:', outcomes);

// 种子可复现：同种子开局股票基本面一致
const a = LS.newGame({ eraId: '2026', cityId: 'tier1', majorId: 'cs', talents: ['social', 'juanwang', 'chosen'], seed: 'same' });
const b = LS.newGame({ eraId: '2026', cityId: 'tier1', majorId: 'cs', talents: ['social', 'juanwang', 'chosen'], seed: 'same' });
assert(a.stocks.companies[0].name === b.stocks.companies[0].name &&
       a.stocks.companies[0].quality === b.stocks.companies[0].quality, '同种子应生成同一世界');
const c2 = LS.newGame({ eraId: '2026', cityId: 'tier1', majorId: 'cs', talents: ['social', 'juanwang', 'chosen'], seed: 'different' });
assert(c2.stocks.companies.some((c, i) => c.quality !== a.stocks.companies[i].quality), '不同种子行情应不可复制');

if (failures) { console.error('\n' + failures + ' 项断言失败'); process.exit(1); }
console.log('\n全部测试通过 ✓');
