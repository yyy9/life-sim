// 事件池：日常百态（多骨架参数化，扩充事件池规模与生活气息）
(function (g) {
  'use strict';
  var LS = g.LS = g.LS || {};
  function W(state) { return LS.era(state).wage; }
  var events = [];

  // 通用三选一骨架：投入 / 观望 / 放弃，收益随场景参数变化
  function trio(id, cat, title, text, opt) {
    opt = opt || {};
    events.push({
      id: id, cat: cat, weight: opt.weight || 7, cooldown: opt.cooldown || 14,
      cond: opt.cond, minAge: opt.minAge, tags: opt.tags,
      title: title, text: text,
      choices: [
        { label: opt.a || '全力投入', hint: opt.ah || '耗精力，可能有回报', effects: { energy: -14 }, chance: opt.p || 0.55,
          result: function (s) {
            var gain = Math.round(LS.RNG.range(s, opt.lo || 800, opt.hi || 7000) * W(s));
            if (opt.money !== false) { s.cash += gain; s.yearStats.income += gain; }
            if (opt.ability) s.ability[opt.ability] = LS.clamp(s.ability[opt.ability] + 3, 0, 200);
            if (opt.network) s.network = LS.clamp(s.network + opt.network, 0, 200);
            return (opt.win || '投入有了回报。') + (opt.money !== false ? '收益' + LS.fmtMoney(gain) + '。' : '');
          },
          failEffects: { happiness: -5, energy: -8 }, failText: opt.lose || '投入了精力，结果不如人意。' },
        { label: opt.b || '量力而行', hint: '小投入小回报', effects: { energy: -6, happiness: 2 },
          result: opt.mid || '你适度参与，不赚不亏，心态平稳。' },
        { label: opt.c || '算了，不掺和', hint: '保精力', effects: { energy: 6, happiness: 1 },
          result: opt.skip || '你选择了置身事外，保存精力。' }
      ]
    });
  }

  // 副业类
  var sideScenes = [
    ['摆摊试水', '夜市有个摊位空出来，租金便宜，你想试试摆摊卖小吃/小商品。'],
    ['接单平台', '接单平台上有一个报酬不错的单子，但要求一周交付。'],
    ['二手倒卖', '你发现某款产品在二手平台有差价空间。'],
    ['写小说', '你脑子里有个故事，写成网文说不定能签约。'],
    ['做短视频', '你想做一个垂直领域的短视频账号，记录打工日常。'],
    ['家教兼职', '家长群里有人找家教，周末上课，时薪可观。'],
    ['跑腿代驾', '周末代驾/跑腿需求旺盛，辛苦钱也是钱。'],
    ['技能变现', '你的专业技能可以在网上开小课/做咨询。'],
    ['团购团长', '小区团购招团长，佣金看着不多，但胜在稳定。'],
    ['游戏代练', '你游戏打得不错，有人出钱请你代练上分。']
  ];
  sideScenes.forEach(function (sc, i) {
    trio('daily_side_' + i, '副业', sc[0], sc[1], { a: '认真搞副业', ah: '耗精力，可能爆发', p: 0.5, lo: 1500, hi: 16000, win: '副业做起来了！', lose: '副业没起色，还耽误了休息。', ability: 'sales' });
  });

  // 学习成长类
  var learnScenes = [
    ['读书计划', '你列了个书单，涉及商业、心理学、历史。'],
    ['学一门语言', '你想把英语/日语捡起来，机会总是留给有准备的人。'],
    ['编程进阶', '新技术框架火了，不学就要落后。'],
    ['理财自学', '你决定系统学投资理财，而不是听消息炒股。'],
    ['演讲练习', '你报名了演讲俱乐部，克服当众讲话的恐惧。'],
    ['行业报告', '一份深度行业报告流传出来，值得花周末研读。'],
    ['考驾照', '驾照还没考，拖了好几年了。'],
    ['学做饭', '外卖吃腻了，你想学做饭，省钱又健康。']
  ];
  learnScenes.forEach(function (sc, i) {
    trio('daily_learn_' + i, '成长', sc[0], sc[1], { a: '坚持学下去', ah: '能力↑', p: 0.75, money: false, ability: i === 3 ? 'invest' : 'pro', win: '坚持有了效果，能力实打实涨了。', lose: '三天打鱼两天晒网，学了个寂寞。' });
  });

  // 朋友/社交类
  var friendScenes = [
    ['朋友创业拉你入伙', '朋友创业，邀你以技术/资源入股，不用出钱但要出时间。'],
    ['老友借宿', '老朋友来你的城市找工作，想在你这借宿一阵。'],
    ['朋友婚礼随礼', '又一个朋友结婚，份子钱水涨船高。'],
    ['组局露营', '朋友组局周末露营，AA费用不低但很解压。'],
    ['朋友的内推', '朋友公司在招人，可以内推你，岗位比现在好。'],
    ['失联的朋友', '多年没联系的朋友突然联系，寒暄之后话锋一转……'],
    ['球局邀约', '每周球局缺人，运动加社交一举两得。'],
    ['朋友的烦恼', '朋友深夜来电倾诉，你困得不行但他需要你。']
  ];
  friendScenes.forEach(function (sc, i) {
    trio('daily_friend_' + i, '社交', sc[0], sc[1], { a: '积极参与', ah: '人脉↑', p: 0.65, lo: 1000, hi: 12000, network: 5, win: '这段关系经营得值，人脉和机会都来了。', lose: '热脸贴了冷屁股，有点尴尬。' });
  });

  // 城市生活类
  var cityScenes = [
    ['通勤地狱', '地铁又挤爆了，你每天通勤两小时，考虑搬近一点但房租贵。'],
    ['搬家抉择', '现在的房子住得不舒服，要不要换个好点的？'],
    ['邻里纠纷', '楼上深夜扰民，沟通了几次没用。'],
    ['城市活动', '城市在办大型展会/音乐节，门票不便宜。'],
    ['老乡会', '同乡会在招新，里面有不少本地资源。'],
    ['健身房年卡', '健身房搞活动，年卡打五折。'],
    ['宠物念头', '你想养只猫/狗，陪伴和开销都要考虑。'],
    ['志愿者活动', '社区招志愿者，没报酬但能认识人。']
  ];
  cityScenes.forEach(function (sc, i) {
    trio('daily_city_' + i, '日常', sc[0], sc[1], { a: '花钱改善生活', ah: '幸福↑ 花钱', p: 0.7, lo: 500, hi: 4000, win: '生活品质提升了，心情也跟着好。', lose: '钱花了，效果一般。' });
  });

  // 职场进阶类
  var careerScenes = [
    ['跨部门项目', '一个跨部门项目缺人，干好了露脸，干砸了背锅。'],
    ['领导的私活', '领导私下让你帮忙处理他的私人事务。'],
    ['出差机会', '有个去外地/国外出差的机会，辛苦但长见识。'],
    ['内部竞聘', '部门主管岗位内部竞聘，你有资格参加。'],
    ['新系统上线', '公司上新系统，需要有人牵头落地。'],
    ['客户表扬', '客户专门写邮件表扬你，领导转发到了大群。'],
    ['团建活动', '公司团建去爬山，你其实只想躺着。'],
    ['年会表演', '年会节目征集，领导点名让你上。'],
    ['加班调休', '攒了一堆调休假，再不用就过期了。'],
    ['办公室政治', '两个派系明争暗斗，都想拉你站队。']
  ];
  careerScenes.forEach(function (sc, i) {
    trio('daily_career_' + i, '职场', sc[0], sc[1], {
      a: '主动承担', ah: '绩效/声誉↑', p: 0.6, lo: 800, hi: 8000, ability: 'mgmt',
      cond: function (s) { return !!s.job; },
      win: '你抓住了机会，在领导和同事面前刷了存在感。', lose: '出力不讨好，还惹了一身麻烦。'
    });
  });

  // 健康/生活方式类
  var healthScenes = [
    ['开始跑步', '你下载了跑步APP，决定从每天三公里开始。'],
    ['戒奶茶', '你算了笔账：每天一杯奶茶，一年好几千。'],
    ['早睡挑战', '你决定戒掉熬夜，十一点前睡觉。'],
    ['体检套餐', '公司体检太基础，你想自费加个深度套餐。'],
    ['心理咨询', '最近压力大到失眠，你考虑去做心理咨询。'],
    ['中医调理', '朋友推荐一位老中医，说调理效果很好。']
  ];
  healthScenes.forEach(function (sc, i) {
    events.push({
      id: 'daily_health_' + i, cat: '健康', weight: 7, cooldown: 16, tags: ['relief'],
      title: sc[0], text: sc[1],
      choices: [
        { label: '坚持执行', effects: { health: 7, energy: 8, happiness: 3 }, result: '坚持了下来，身体状态明显变好。' },
        { label: '三天热度', effects: { health: 1, happiness: -2 }, result: '坚持了三天，又回到了老样子。' },
        { label: '算了', effects: { happiness: 1 }, result: '你决定放过自己。' }
      ]
    });
  });

  // 家庭类补充
  var familyScenes = [
    ['给父母买保险', '你研究了半天，想给父母配上医疗险。'],
    ['老家宅基地', '老家宅基地确权，父母让你回去签字。'],
    ['弟弟妹妹求助', '弟弟/妹妹想来你的城市发展，投奔你。'],
    ['家族聚会', '家族聚会，长辈们轮番问你的收入和婚恋。'],
    ['父母学智能机', '父母想学用智能手机视频通话，你远程教学。'],
    ['祖辈遗产分配', '祖辈留下的老房子要分配，亲戚们各有想法。']
  ];
  familyScenes.forEach(function (sc, i) {
    trio('daily_family_' + i, '家庭', sc[0], sc[1], { a: '出钱出力', ah: '亲情↑', p: 0.7, lo: 500, hi: 6000, win: '家里事处理得妥妥当当，父母很欣慰。', lose: '好心办了难事，家里有点小摩擦。' });
  });

  // 投资观念类
  var investScenes = [
    ['定投计划', '你考虑每月定投指数基金，强制储蓄。'],
    ['存款搬家', '活期存款利息太低，你研究货币基金/定期。'],
    ['黄金避险', '金价创新高，你想配置一点黄金。'],
    ['朋友荐币', '朋友力荐某个虚拟币，说下个牛市十倍。'],
    ['房产念头', '你开始看房，首付还差一截，但房价在动。'],
    ['保险配置', '你意识到自己裸奔多年，该配重疾险了。']
  ];
  investScenes.forEach(function (sc, i) {
    trio('daily_invest_' + i, '投资', sc[0], sc[1], { a: '认真研究后行动', ah: '投资眼光↑', p: 0.6, lo: 800, hi: 10000, ability: 'invest', win: '这步棋走对了，资产配置更健康了。', lose: '时机不对，小亏一笔，买个教训。' });
  });

  // 玩法解锁事件：选择之后才出现对应赚钱玩法（渐进解锁）
  events.push({
    id: 'unlock_lottery_shop', cat: '机遇', weight: 9, cooldown: 999, once: true,
    cond: function (s) { return !(s.unlocks && s.unlocks.lottery); },
    title: '路过彩票站',
    text: '下班路上新开了一家彩票站，门口挂着「上周本店中出二等奖」的横幅，老板热情招呼你进去看看。',
    choices: [
      { label: '进去看看，买一注试试', hint: '解锁彩票玩法', effects: { cash: -5, happiness: 2, flag: 'unlock_lottery' },
        result: '你买了人生第一注。老板说：梦想还是要有的。彩票玩法已解锁，去「工作」页看看。' },
      { label: '记下位置，以后再说', hint: '解锁彩票玩法', effects: { flag: 'unlock_lottery' },
        result: '你记下了这家店。想买的时候，去「工作」页的彩票区。' },
      { label: '不碰这个，快步走开', hint: '保钱包', effects: { energy: 3 },
        result: '你目不斜视地走过去。等有了稳定收入，再考虑也不迟。' }
    ]
  });
  events.push({
    id: 'unlock_stock_colleague', cat: '机遇', weight: 9, cooldown: 999, once: true,
    cond: function (s) { return !!s.job && !(s.unlocks && s.unlocks.stocks); },
    title: '同事聊起炒股',
    text: '午休时同事们在聊股票：有人靠一只票赚了三个月工资，也有人被套得睡不着。券商开户广告正好弹出来。',
    choices: [
      { label: '开个户，先研究再下手', hint: '解锁股票投资', effects: { flag: 'unlock_stocks' },
        result: '你开了证券账户。提醒自己：大涨跌必有新闻，先看懂再买。股票投资已解锁，去「工作」页看看。' },
      { label: '先记下，攒够本金再说', hint: '解锁股票投资', effects: { flag: 'unlock_stocks' },
        result: '你把开户链接收藏了。现金攒到一万，就可以开始了。' },
      { label: '炒股？不如存银行', hint: '稳健', effects: { happiness: 1 },
        result: '你决定远离股市。等现金攒够一万，想法可能会变。' }
    ]
  });

  LS.registerEvents(events);
})(typeof window !== 'undefined' ? window : globalThis);
