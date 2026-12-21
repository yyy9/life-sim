// 事件池：生活类（家庭/健康/道德/日常，参数化变体）
(function (g) {
  'use strict';
  var LS = g.LS = g.LS || {};
  function W(state) { return LS.era(state).wage; }
  var events = [];

  // —— 骨架：亲戚借钱 ——
  var relatives = ['表哥', '堂弟', '二舅', '远房表姐', '老家邻居家的儿子', '高中同学'];
  relatives.forEach(function (who, i) {
    events.push({
      id: 'life_borrow_' + i, cat: '家庭', weight: 7, cooldown: 16,
      title: '亲戚开口',
      text: who + '打来电话：做生意/买房/周转，想借一笔钱，说好半年还。',
      choices: [
        { label: '借，亲情为重', hint: '可能打水漂', chance: 0.5,
          effects: function (s) { return { cash: -Math.round(15000 * W(s)), reputation: 3 }; },
          result: '半年后，钱连本带利回来了，还附带一箱老家特产。',
          failEffects: function (s) { return { cash: -Math.round(15000 * W(s)), happiness: -6 }; },
          failText: '半年过去了，对方电话开始打不通。这笔钱大概率没了。' },
        { label: '哭穷拒绝', effects: { happiness: -2, reputation: -2 },
          result: '你说自己还欠着贷款。对方悻悻挂了电话，过年见面有点尴尬。' },
        { label: '借一半，写借条', effects: function (s) { return { cash: -Math.round(7000 * W(s)) }; }, chance: 0.7,
          result: '借条写得明明白白，对方按时还了。亲兄弟明算账。',
          failEffects: function (s) { return { cash: -Math.round(7000 * W(s)), happiness: -4 }; },
          failText: '有借条也没用，对方就是没钱还。' }
      ]
    });
  });

  // —— 骨架：父母相关 ——
  var parentScenes = [
    { t: '妈妈的电话', x: '妈妈打电话来，绕了半天，问你今年过年回不回家，工资涨没涨，有没有对象。', minAge: 22 },
    { t: '父亲体检', x: '父亲体检报告出来了，有几项指标异常，需要复查。', minAge: 28 },
    { t: '父母催婚', x: '过年回家，七大姑八大姨轮番上阵，话题只有一个：结婚。', minAge: 26 },
    { t: '老家修房', x: '老家的房子漏雨，父母想修一修，问你能不能支援点。', minAge: 25 },
    { t: '母亲住院', x: '母亲突然住院，需要手术，费用不低。', minAge: 32 }
  ];
  parentScenes.forEach(function (sc, i) {
    events.push({
      id: 'life_parent_' + i, cat: '家庭', weight: 8, cooldown: 18, minAge: sc.minAge,
      title: sc.t, text: sc.x,
      choices: [
        { label: '出钱出力，陪到底', effects: function (s) { return { cash: -Math.round(12000 * W(s)), happiness: 6, morality: 5, energy: -12 }; },
          result: '你请假陪护/出钱出力。父母嘴上说不用，心里记了一辈子。' },
        { label: '寄钱，人不回去', effects: function (s) { return { cash: -Math.round(8000 * W(s)), happiness: -3 }; },
          result: '钱寄到了，人没到。电话那头沉默了几秒。' },
        { label: '实在抽不开身', effects: { happiness: -8, morality: -4 },
          result: '工作太忙，你没能回去。夜里想起来，心里堵得慌。' }
      ]
    });
  });

  // —— 骨架：健康事件 ——
  var healthScenes = [
    { t: '腰椎报警', x: '久坐的腰开始抗议，站起来眼前发黑。' },
    { t: '体检红灯', x: '体检报告：脂肪肝、尿酸高、颈椎曲度变直。医生说再这样下去要出大事。' },
    { t: '失眠成瘾', x: '连续一个月凌晨三点还睡不着，靠咖啡续命。' },
    { t: '牙疼要命', x: '智齿发炎，半边脸肿了，治牙的报价让你肉疼。' },
    { t: '流感中招', x: '流感季你中招了，高烧39度，还惦记着工作。' }
  ];
  healthScenes.forEach(function (sc, i) {
    events.push({
      id: 'life_health_' + i, cat: '健康', weight: 8, cooldown: 14, tags: ['crisis', 'health'],
      title: sc.t, text: sc.x,
      choices: [
        { label: '认真治疗+调整作息', effects: function (s) { return { cash: -Math.round(4000 * W(s)), health: 10, energy: 10 }; },
          result: '花钱治病，开始运动。身体是革命的本钱，这次记住了。' },
        { label: '吃点药扛过去', effects: { health: -4, energy: -10 }, chance: 0.6,
          result: '扛过去了，但身体记了账。', failEffects: { health: -12, cash: -8000 }, failText: '小病拖成大病，住院一周，花钱又遭罪。' },
        { label: '不管它，继续拼', effects: { health: -7, happiness: -3 }, result: '你把体检报告塞进抽屉。身体的账，迟早要还。' }
      ]
    });
  });

  // —— 骨架：道德抉择 ——
  var moralScenes = [
    { t: '捡到钱包', x: '地铁上捡到一个钱包，里面有现金和证件，没人看见。' },
    { t: '报销猫腻', x: '同事教你把私人消费混进报销单「大家都这么干」。' },
    { t: '数据造假', x: '领导暗示你把汇报数据「优化」一下，方便过审。' },
    { t: '老人摔倒', x: '路边老人摔倒，围观的人都在犹豫，你离得最近。' },
    { t: '内幕消息', x: '朋友私下告诉你一只股票有「内部消息」，让你赶紧买。' }
  ];
  moralScenes.forEach(function (sc, i) {
    events.push({
      id: 'life_moral_' + i, cat: '道德', weight: 6, cooldown: 20,
      title: sc.t, text: sc.x,
      choices: [
        { label: '守住底线', effects: { morality: 6, reputation: 4, happiness: 3 },
          result: '你做了对的事。没人表扬你，但你睡得踏实。',
          schedule: i === 3 ? { id: 'chain_good_deed', afterMonths: 14 } : undefined },
        { label: '占个便宜', effects: function (s) { return { cash: Math.round(6000 * W(s)), morality: -8, happiness: 2 }; }, chance: 0.8,
          result: '便宜占到了，没人发现。只是心里有点虚。',
          failEffects: { reputation: -12, morality: -8, happiness: -8 }, failText: '事情败露，声誉扫地，领导也对你有了看法。' }
      ]
    });
  });

  // —— 骨架：消费诱惑 ——
  var consumeScenes = [
    { t: '新手机发布', x: '新款手机发布，旧手机卡得让你心烦。分期付款看起来很香。' },
    { t: '朋友结婚', x: '好朋友结婚，份子钱加来回路费，是一笔不小的开支。' },
    { t: '租房涨价', x: '房东通知下季度涨租，不接受就搬走。' },
    { t: '车的心动', x: '同事提了新车，你也动了买车的心思。' },
    { t: '旅游邀约', x: '朋友组局去旅行，AA下来要花掉你一个多月工资。' },
    { t: '健身房推销', x: '健身房年卡促销，销售的话术让你差点掏卡。' }
  ];
  consumeScenes.forEach(function (sc, i) {
    events.push({
      id: 'life_consume_' + i, cat: '日常', weight: 8, cooldown: 12,
      title: sc.t, text: sc.x,
      choices: [
        { label: '花！人生苦短', effects: function (s) { return { cash: -Math.round(9000 * W(s)), happiness: 9 }; },
          result: '钱花出去了，快乐是真实的。' },
        { label: '克制，存钱优先', effects: { happiness: -3, morality: 1 },
          result: '你忍住了。看着存款数字，心里踏实了一点。' },
        { label: '折中方案', effects: function (s) { return { cash: -Math.round(3500 * W(s)), happiness: 4 }; },
          result: '花小钱办大事，快乐和存款兼顾了。' }
      ]
    });
  });

  // —— 骨架：社交局 ——
  var socialScenes = [
    { t: '校友聚会', x: '大学校友聚会，有人已经混得风生水起，有人还在挣扎。' },
    { t: '行业沙龙', x: '一个行业沙龙，来的都是圈内人，门票不便宜。' },
    { t: '老同学求助', x: '老同学创业找你帮忙引荐资源。' },
    { t: '饭局上的大佬', x: '朋友饭局上坐着一位行业大佬，你有机会搭话。' }
  ];
  socialScenes.forEach(function (sc, i) {
    events.push({
      id: 'life_social_' + i, cat: '社交', weight: 7, cooldown: 14,
      title: sc.t, text: sc.x,
      choices: [
        { label: '主动社交，交换资源', effects: { energy: -12, network: 6, ability: { sales: 1.5 } }, chance: 0.7,
          result: '你主动出击，加了好几个关键联系人。', failEffects: { energy: -12, happiness: -3 }, failText: '你硬着头皮社交，效果一般，还累得够呛。' },
        { label: '低调旁观', effects: { network: 1.5, happiness: 1 }, result: '你听了很多行业内幕，默默记在心里。' },
        { label: '不去，回家休息', effects: { energy: 12, health: 2 }, result: '你选择了休息。社交场合的热闹，不属于今晚的你。' }
      ]
    });
  });

  LS.registerEvents(events);
})(typeof window !== 'undefined' ? window : globalThis);
