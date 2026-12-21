// 事件池：机遇/危机/连锁主线（贵人、扶持、中奖后遗症、骗局揭晓等）
(function (g) {
  'use strict';
  var LS = g.LS = g.LS || {};
  function W(state) { return LS.era(state).wage; }
  var events = [];

  // —— 连锁：做好事的回报（道德事件埋的因）——
  events.push({
    id: 'chain_good_deed', cat: '连锁', weight: 0, cooldown: 999, once: true, tags: ['relief'],
    title: '善有善报',
    text: '一年前你扶起的那位老人，他的儿子找上门来——原来是本地一家银行的行长。他说：「老爷子念叨你一年了。以后贷款、业务，有事找我。」',
    choices: [
      { label: '接受这份人情', effects: { network: 15, reputation: 8, happiness: 8, flag: 'banker_friend' },
        result: '你多了一个银行行长的人脉。关键时刻，这能救命。',
        chronicle: '当年扶起的老人，儿子是银行行长。善有善报。' },
      { label: '婉拒，不图回报', effects: { morality: 8, reputation: 10, happiness: 6 },
        result: '你婉拒了。行长肃然起敬，反而更想帮你了。' }
    ]
  });

  // —— 连锁：中大奖后遗症 ——
  events.push({
    id: 'chain_lottery_aftermath', cat: '连锁', weight: 0, cooldown: 999, tags: ['crisis'],
    title: '中奖之后',
    text: '中奖的消息不知怎么传开了。亲戚轮番上门借钱，陌生人打来推销电话，还有人自称是你的远房表叔。',
    choices: [
      { label: '低调处理，换号码，钱存起来', effects: { happiness: -4, morality: 3 },
        result: '你换了号码，对外只说中了小奖。风波慢慢平息，钱保住了。' },
      { label: '大方散财，改善家人生活', effects: function (s) { return { cash: -Math.round(s.cash * 0.25), happiness: 12, reputation: 8 }; },
        result: '你给父母买了房，给亲戚发了红包。家里人扬眉吐气，但伸手的人也更多了。' },
      { label: '拿钱去投资/创业', effects: { ability: { invest: 3 } },
        result: '你决定让钱生钱。去「投资」页或「公司」页大展拳脚吧——守财比中奖难。' }
    ]
  });

  // —— 连锁：骗局揭晓（爱慕者骗钱型）——
  events.push({
    id: 'chain_scam_reveal', cat: '连锁', weight: 0, cooldown: 999, tags: ['crisis'],
    title: '人去楼空',
    text: '那个「内部渠道项目」的收益再也没有到账。她的微信头像灰了，电话成了空号。报警后警察说：这是典型的杀猪盘，追回希望渺茫。',
    choices: [
      { label: '认栽，记住教训', effects: { happiness: -15, ability: { invest: 5 }, morality: 2 },
        result: '10万买了个教训：天上不会掉馅饼，掉的都是陷阱。你的投资眼光反而被迫升级了。',
        chronicle: '被爱慕者设局骗走10万，痛定思痛。' },
      { label: '四处追讨，不死心', effects: { energy: -25, happiness: -10 }, chance: 0.2,
        effects2: null,
        result: '你多方奔走，居然追回了一部分！',
        action: function (s) { s.cash += 30000; },
        failEffects: { energy: -25, happiness: -12 }, failText: '折腾两个月，一分没追回，还耽误了正事。' }
    ]
  });

  // —— 政策扶持隐藏剧情 ——
  events.push({
    id: 'opp_policy_hometown', cat: '政策', weight: 5, cooldown: 30, tags: ['opportunity'],
    cond: function (s) { return s.cityId === 'hometown' || s.cityId === 'small'; },
    title: '返乡扶持',
    text: '县里出台返乡创业扶持政策：大学生返乡创业可申请无息贷款和场地补贴，但要提交商业计划并接受考核。',
    choices: [
      { label: '认真申报', effects: { energy: -15 }, chance: 0.65,
        effects2: null, result: '申报通过！无息贷款和补贴到账，创业启动资金有着落了。',
        action: function (s) { s.cash += 200000; s.yearStats.income += 200000; },
        chronicle: '拿到返乡创业扶持，无息贷款20万。',
        failEffects: { happiness: -5 }, failText: '材料被打回，名额给了别人。政策的钱不好拿。' },
      { label: '嫌麻烦，算了', effects: {}, result: '你放弃了申报。机会窗口就此关闭。' }
    ]
  });
  events.push({
    id: 'opp_policy_talent', cat: '政策', weight: 5, cooldown: 30, tags: ['opportunity'],
    cond: function (s) { return s.ability.pro >= 55; },
    title: '人才引进',
    text: '你所在的城市推出人才引进计划，凭你的专业能力可以申请安家费和购房补贴。',
    choices: [
      { label: '申请安家费', effects: function (s) { return { cash: Math.round(80000 * W(s)), reputation: 5 }; },
        result: '安家费到账。知识改变命运，这句话具象化了。', chronicle: '凭专业能力拿到人才安家费。' },
      { label: '不申请，保持自由', effects: { happiness: 2 }, result: '你不想被协议绑住。自由无价。' }
    ]
  });

  // —— 贵人/机遇骨架 ——
  var opportunityScenes = [
    { t: '贵人提点', x: '一位前辈看你顺眼，饭局上提点了你几句行业内幕和做人道理。' },
    { t: '意外之财', x: '你早年买的一个域名/藏品，突然有人出高价收购。' },
    { t: '比赛机会', x: '一个行业比赛开放报名，奖金丰厚，还能露脸。' },
    { t: '自媒体风口', x: '你随手发的一条内容突然火了，粉丝暴涨。' },
    { t: '朋友的项目', x: '朋友创业邀你入股，说是下一个独角兽，投多少你定。' },
    { t: '远亲遗产', x: '一位远房亲戚去世，律师联系你：你在一份遗嘱名单上，但家族其他人有异议。' }
  ];
  opportunityScenes.forEach(function (sc, i) {
    events.push({
      id: 'opp_scene_' + i, cat: '机遇', weight: 6, cooldown: 22, tags: ['opportunity'],
      title: sc.t, text: sc.x,
      choices: [
        { label: '抓住机会，全力投入', effects: { energy: -18 }, chance: 0.55,
          result: function (s) {
            var gain = Math.round(LS.RNG.range(s, 20000, 120000) * W(s));
            s.cash += gain; s.yearStats.income += gain;
            return '机会抓住了！直接收益' + LS.fmtMoney(gain) + '，还打开了新局面。';
          },
          effects2: null,
          failEffects: { happiness: -6, energy: -10 }, failText: '投入了精力却没成。但这次经历本身也是学费。' },
        { label: '谨慎观望', effects: { ability: { invest: 1.5 } },
          result: '你观望了一阵，机会溜走了，但你也没损失什么。' },
        { label: '小额试水', effects: function (s) { return { cash: -Math.round(8000 * W(s)) }; }, chance: 0.5,
          result: function (s) {
            var gain = Math.round(LS.RNG.range(s, 15000, 50000) * W(s));
            s.cash += gain;
            return '小额试水成功，赚了' + LS.fmtMoney(gain) + '。';
          },
          failEffects: { happiness: -3 }, failText: '试水的水花没溅起来，小亏一笔。' }
      ]
    });
  });

  // —— 危机骨架 ——
  var crisisScenes = [
    { t: '房东跑路', x: '房东卷了押金跑路，二房东限你三天搬走。' },
    { t: '手机被偷', x: '手机在地铁上被偷，资料和照片全没了。' },
    { t: '账号被盗', x: '支付账号被盗，卡里的钱被转走一部分。' },
    { t: '交通事故', x: '骑车被剐蹭，对方全责，但你伤了腿要休养。' },
    { t: '网贷催收', x: '你早年借的一笔网贷利滚利，催收电话打到了公司。' }
  ];
  crisisScenes.forEach(function (sc, i) {
    events.push({
      id: 'crisis_scene_' + i, cat: '危机', weight: 5, cooldown: 20, tags: ['crisis'],
      title: sc.t, text: sc.x,
      choices: [
        { label: '花钱消灾', effects: function (s) { return { cash: -Math.round(10000 * W(s)), happiness: -4 }; },
          result: '破财免灾。钱能解决的问题，都不算最大的问题。' },
        { label: '硬扛维权', effects: { energy: -20 }, chance: 0.5,
          result: '维权成功，损失追回来了，还长了经验。',
          failEffects: function (s) { return { cash: -Math.round(8000 * W(s)), happiness: -8, energy: -10 }; },
          failText: '维权无果，身心俱疲，最后还是自己买单。' }
      ]
    });
  });

  // —— 喘息/小确幸 ——
  var reliefScenes = [
    { t: '老友重逢', x: '多年没联系的老朋友突然来你的城市出差，你们聊到深夜。' },
    { t: '意外假期', x: '公司放了几天假，你终于能喘口气。' },
    { t: '妈妈的包裹', x: '收到妈妈寄的包裹，全是你爱吃的，附一张纸条：「别太累。」' },
    { t: '小有成就', x: '你负责的项目被客户点名表扬。' }
  ];
  reliefScenes.forEach(function (sc, i) {
    events.push({
      id: 'relief_scene_' + i, cat: '日常', weight: 7, cooldown: 12, tags: ['relief'],
      title: sc.t, text: sc.x,
      choices: [
        { label: '享受这一刻', effects: { happiness: 9, energy: 12, health: 3 },
          result: '生活不只有KPI。这一刻的温暖，够撑很久。' },
        { label: '顺便聊聊正事', effects: { happiness: 4, network: 4 },
          result: '温暖之余，你还拓展了人脉。' }
      ]
    });
  });

  // —— 时代大事件 ——
  events.push(
    { id: 'era_shock_1', cat: '时代', weight: 3, cooldown: 60, once: true, tags: ['crisis'],
      title: '时代的一粒沙',
      text: '一场突如其来的行业震荡席卷而来：你所在的行业大洗牌，有人一夜失业，有人逆势崛起。',
      choices: [
        { label: '主动转型学习新技能', effects: { ability: { pro: 8 }, energy: -20, cash: -10000 },
          result: '你抢先转型，成了新风口的第一批人。', chronicle: '行业震荡中主动转型，抓住新风口。' },
        { label: '守住现有位置', effects: { happiness: -6 }, chance: 0.5,
          result: '你熬过了震荡，位置保住了。', failEffects: { happiness: -12 }, failText: '你的岗位被优化了，时代抛弃你时，连招呼都不打。',
          action: function (s) { if (s.job && LS.RNG.chance(s, 0.5)) s.job = null; } }
      ] },
    { id: 'era_shock_2', cat: '时代', weight: 3, cooldown: 60, once: true, tags: ['opportunity'],
      title: '风口来了',
      text: '一个新的风口正在形成，早期入局的人已经开始赚钱。猪都能飞起来的那种风口。',
      choices: [
        { label: '果断入局', effects: { energy: -20 }, chance: 0.5,
          result: function (s) { var gain = Math.round(LS.RNG.range(s, 50000, 250000) * W(s)); s.cash += gain; return '你站上了风口，赚了' + LS.fmtMoney(gain) + '！'; },
          failEffects: function (s) { return { cash: -Math.round(30000 * W(s)), happiness: -8 }; },
          failText: '风口是真的，但你进场太晚，成了接盘侠。' },
        { label: '不追风口', effects: { morality: 2 }, result: '你看着别人起飞又坠落，心态稳如老狗。' }
      ] }
  );

  LS.registerEvents(events);
})(typeof window !== 'undefined' ? window : globalThis);
