// 爱慕者系统（无伴侣/婚姻）：隐藏动机，互动试探，资助或骗钱
(function (g) {
  'use strict';
  var LS = g.LS = g.LS || {};
  LS.Systems = LS.Systems || {};

  var ARCHETYPES = {
    sincere: { name: '真心资助型', desc: '被你的才华/人品打动，愿意无偿帮你。' },
    investor: { name: '投资型', desc: '看中你的潜力，资助但要回报和话语权。' },
    scammer: { name: '骗钱型', desc: '先让你尝甜头，再找借口让你掏钱。' },
    dependent: { name: '情绪依赖型', desc: '需要大量陪伴，占用你的时间精力。' }
  };

  var PROFILES = [
    { name: '苏晚晴', job: '画廊主理人', intro: '在一次行业沙龙上，她听完你的发言，主动加了你微信：「你讲的东西，和别人不一样。」' },
    { name: '林小满', job: '自媒体博主', intro: '她在你的副业账号下留言三天，第四天私信：「我觉得你会火，要不要合作？」' },
    { name: '顾清晏', job: '投资机构分析师', intro: '路演茶歇时她拦住你：「你们赛道我看好，但你这个人，我更看好。」' },
    { name: '沈知遥', job: '海归创业者', intro: '朋友组局认识的，她全程只和你聊天，散场后发来消息：「下次单独聊聊你的项目？」' },
    { name: '陆曼妮', job: '奢侈品销售', intro: '你在商场帮她解了围，她请你喝咖啡，眼睛一直没离开你。' },
    { name: '江月白', job: '自由撰稿人', intro: '她说想采访「普通年轻人的奋斗」，但问题越问越私人。' }
  ];

  function spawn(state) {
    var used = state.admirers.map(function (a) { return a.name; });
    var pool = PROFILES.filter(function (p) { return used.indexOf(p.name) < 0; });
    if (!pool.length) return null;
    var p = LS.RNG.pick(state, pool);
    var motive = LS.RNG.weighted(state, Object.keys(ARCHETYPES), function (k) {
      if (k === 'sincere') return LS.hasTalent(state, 'guiren') ? 3 : 1.5;
      if (k === 'scammer') return state.cash > 100000 ? 2.5 : 1;
      return 2;
    });
    var admirer = {
      name: p.name, job: p.job, intro: p.intro, motive: motive, // motive 对玩家隐藏
      affection: LS.RNG.int(state, 40, 70), trust: 30, suspicion: 0,
      stage: 'new', // new -> warming -> offer -> resolved
      monthsKnown: 0, clues: [], investigated: false, active: true,
      giftGiven: 0, moneyTaken: 0
    };
    state.admirers.push(admirer);
    LS.addLog(state, '💌 ' + p.name + '（' + p.job + '）出现了：' + p.intro, 'event');
    return admirer;
  }

  function clueFor(state, a) {
    var clues = {
      sincere: ['她记得你随口提过的小事，并默默帮你解决了。', '她拒绝了你的贵重回礼：「我帮你不是图这个。」', '她的朋友圈很真实，有家人有老友，时间线连贯。'],
      investor: ['她聊起你的项目时，问题专业得像尽调。', '她说：「我可以投你，但我要看数据，也要董事席位。」', '她的人脉确实在行业里叫得上名。'],
      scammer: ['她说自己做跨境生意，但对物流细节一问三不知。', '她的朋友圈全是豪车酒店，却从没有一张和朋友的合影。', '她无意间说漏了另一个城市的生活，和之前的说法对不上。'],
      dependent: ['凌晨两点她发来十几条消息，只因你没回晚安。', '她开始干涉你和朋友的正常往来。', '她说：「没有你我什么都做不好。」']
    };
    var list = clues[a.motive];
    var c = list[Math.min(a.clues.length, list.length - 1)];
    if (a.clues.indexOf(c) < 0) a.clues.push(c);
    return c;
  }

  // 互动动词，返回结果文本
  function interact(state, name, verb) {
    var a = state.admirers.filter(function (x) { return x.name === name && x.active; })[0];
    if (!a) return '她已经不在你的生活里了。';
    if (verb === 'chat') {
      if (state.energy < 8) return '精力不足。';
      state.energy = LS.clamp(state.energy - 8, 0, 100);
      a.affection = LS.clamp(a.affection + LS.RNG.int(state, 3, 8), 0, 100);
      a.trust = LS.clamp(a.trust + 2, 0, 100);
      var text = '和' + a.name + '聊了很久。';
      if (LS.RNG.chance(state, 0.45)) text += ' 你注意到：' + clueFor(state, a);
      if (a.motive === 'dependent') { state.energy = LS.clamp(state.energy - 8, 0, 100); text += ' 她意犹未尽，你被掏空了。'; }
      maybeOffer(state, a);
      return text;
    }
    if (verb === 'gift') {
      var cost = 800;
      if (state.cash < cost) return '现金不够送像样的礼物。';
      state.cash -= cost; a.giftGiven += cost;
      a.affection = LS.clamp(a.affection + (a.motive === 'sincere' ? 4 : 10), 0, 100);
      maybeOffer(state, a);
      return a.motive === 'sincere' ? '她收下礼物，却回赠了你一本绝版书，比你的礼物还用心。' : '她很开心，拍照发了朋友圈。';
    }
    if (verb === 'investigate') {
      var fee = 3000;
      if (state.cash < fee) return '查背景要花' + LS.fmtMoney(fee) + '托人，你现在拿不出。';
      state.cash -= fee;
      a.investigated = true;
      a.suspicion = LS.clamp(a.suspicion + 20, 0, 100);
      var verdict = {
        sincere: '调查结果：背景干净，家境殷实，口碑很好。她接近你，纯粹是欣赏。',
        investor: '调查结果：确有投资机构背景，投过几个项目，有成功有失败，风格强势。',
        scammer: '⚠ 调查结果：她名下有多起借贷纠纷，所谓「跨境生意」查无此公司。高度疑似杀猪盘！',
        dependent: '调查结果：背景普通，但前任们评价一致——「太黏人，分手像离婚」。'
      }[a.motive];
      return verdict;
    }
    if (verb === 'borrowTest') {
      // 借钱试探：真心/投资型会借，骗钱型会反手向你借
      if (a.motive === 'sincere') {
        var amt1 = 20000; state.cash += amt1; a.moneyTaken -= amt1;
        return '你开口借2万周转，她二话不说转了过来：「不用急着还。」';
      }
      if (a.motive === 'investor') {
        return '她笑了：「借钱可以，但我们得聊聊你的项目值不值得投。把商业计划书发我。」';
      }
      if (a.motive === 'scammer') {
        return '她面露难色，反而说自己一笔货款被压住了，问你能不能先借她3万「周转三天」。⚠ 经典话术。';
      }
      return '她立刻转了5000，又追问你是不是遇到难处了，要不要她搬过来照顾你。';
    }
    if (verb === 'acceptOffer') return acceptOffer(state, a);
    if (verb === 'reject') {
      a.active = false; a.stage = 'resolved';
      state.happiness = LS.clamp(state.happiness - 3, 0, 100);
      if (a.motive === 'dependent') {
        state.reputation = LS.clamp(state.reputation - 5, 0, 100);
        return '你明确拒绝了' + a.name + '。她在社交平台发了小作文，你的声誉受了点影响，但你自由了。';
      }
      LS.addChronicle(state, '拒绝了' + a.name + '的示好，专注事业。');
      return '你体面地拒绝了' + a.name + '。她愣了一下，笑着说：「你会成功的。」';
    }
    return '';
  }

  function maybeOffer(state, a) {
    if (a.stage === 'new' && a.affection >= 65) {
      a.stage = 'offer';
      var offers = {
        sincere: a.name + '认真地说：「我手里有一笔闲钱，' + LS.fmtMoney(150000) + '，你拿去创业/周转，不用还，就当我投资你的未来。」',
        investor: a.name + '递来一份条款：「' + LS.fmtMoney(500000) + '天使投资，占股15%，我要一个董事席位。签不签你定。」',
        scammer: a.name + '兴奋地说：「我有个内部渠道的项目，投' + LS.fmtMoney(100000) + '，三个月翻倍，我已经投了，你要不要一起？」',
        dependent: a.name + '说：「我把工作辞了，以后专心陪你创业好不好？」'
      };
      a.offerText = offers[a.motive];
      LS.addLog(state, '💌 ' + a.offerText, 'event');
    }
  }

  function acceptOffer(state, a) {
    if (a.stage !== 'offer') return '她还没有提出什么。';
    a.stage = 'resolved';
    if (a.motive === 'sincere') {
      state.cash += 150000; state.yearStats.income += 150000;
      LS.addChronicle(state, a.name + '无偿资助' + LS.fmtMoney(150000) + '，雪中送炭。');
      a.active = false;
      return '你接受了资助。' + a.name + '说：「等你成功了，请我吃顿好的就行。」这笔钱没有代价，只有情分。';
    }
    if (a.motive === 'investor') {
      state.cash += 500000; state.yearStats.income += 500000;
      state.flags['angel_' + a.name] = true;
      if (state.startup) state.startup.equity = Math.max(0.3, state.startup.equity * 0.85);
      LS.addChronicle(state, '接受' + a.name + '的天使投资' + LS.fmtMoney(500000) + '（占股15%）。');
      a.active = false;
      return '签约打款。' + a.name + '成了你的投资人，开始每周要数据报表——压力和资源一起来了。';
    }
    if (a.motive === 'scammer') {
      if (state.cash < 100000) return '你想投，但现金不够100,000。';
      state.cash -= 100000; a.moneyTaken += 100000;
      LS.EventEngine.schedule(state, 'chain_scam_reveal', 2);
      a.active = false;
      return '你转了' + LS.fmtMoney(100000) + '过去。她发来一张收益截图：「看，已经开始赚了！」';
    }
    // dependent
    state.energy = LS.clamp(state.energy - 20, 0, 100);
    state.happiness = LS.clamp(state.happiness + 5, 0, 100);
    return '她真的辞了职，天天围着你转。温暖是温暖，但你的时间被切得稀碎。';
  }

  // 每月推进：新爱慕者出现概率、关系自然变化
  function tickMonth(state) {
    var alerts = [];
    state.admirers.forEach(function (a) { if (a.active) a.monthsKnown++; });
    var activeCount = state.admirers.filter(function (a) { return a.active; }).length;
    var p = 0.03 + state.reputation / 4000 + (LS.hasTalent(state, 'social') ? 0.02 : 0);
    if (activeCount < 2 && LS.RNG.chance(state, p)) {
      var a = spawn(state);
      if (a) alerts.push({ type: 'admirer', text: '💌 ' + a.name + '出现了，去「人物」页看看。' });
    }
    return alerts;
  }

  LS.Systems.Admirers = { spawn: spawn, interact: interact, tickMonth: tickMonth, ARCHETYPES: ARCHETYPES };
})(typeof window !== 'undefined' ? window : globalThis);
