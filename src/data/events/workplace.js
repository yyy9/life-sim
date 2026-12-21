// 事件池：职场类（参数化模板 × 场景变体）
(function (g) {
  'use strict';
  var LS = g.LS = g.LS || {};
  function W(state) { return LS.era(state).wage; }
  function hasJob(s) { return !!s.job; }

  var events = [];

  // —— 骨架1：加班抉择 × 场景 ——
  var overtimeScenes = [
    '项目上线在即，领导在群里@所有人：今晚通宵，明天给客户演示。',
    '月底冲刺，部门还差20%业绩，主管盯着你。',
    '同事请假，他手里的活全压到了你头上，deadline是明天。',
    '老板临时起意要一份报告，明早汇报，今晚必须做完。',
    '系统出故障，客户在电话里咆哮，需要人连夜修复。',
    '年终述职材料被打回重做，今晚不改完就赶不上评审。'
  ];
  overtimeScenes.forEach(function (scene, i) {
    events.push({
      id: 'work_overtime_' + i, cat: '职场', weight: 10, cooldown: 10, cond: hasJob,
      title: '加班抉择', text: scene,
      choices: [
        { label: '通宵干完', hint: '绩效↑ 健康↓', effects: { health: -3, energy: -25, happiness: -4, ability: { pro: 1 } },
          result: '你干到凌晨四点。领导在群里点了你的名表扬，但你的黑眼圈也上了脸。',
          action: function (s) { if (s.job) s.job.perf = LS.clamp(s.job.perf + 8, 0, 100); } },
        { label: '做到十点，准时走', hint: '平衡', effects: { energy: -10 },
          result: '你完成了核心部分就撤了。领导没说什么，但记下了。',
          action: function (s) { if (s.job) s.job.perf = LS.clamp(s.job.perf - 2, 0, 100); } },
        { label: '找借口推掉', hint: '幸福↑ 绩效↓↓', effects: { happiness: 4, reputation: -2 },
          result: '你推掉了。同事替你熬了夜，看你的眼神变了。',
          action: function (s) { if (s.job) s.job.perf = LS.clamp(s.job.perf - 10, 0, 100); } }
      ]
    });
  });

  // —— 骨架2：同事求助/甩锅 ——
  var colleagueScenes = [
    { t: '同事甩锅', x: '项目出了问题，同事在会上暗示是你的环节拖了后腿。' },
    { t: '同事借钱', x: '关系一般的同事私下找你借钱，说下个月就还。' },
    { t: '同事邀功', x: '你做的方案被同事拿去汇报，功劳全成了他的。' },
    { t: '同事求助', x: '新来的实习生被难题卡住，眼巴巴看着你。' },
    { t: '茶水间八卦', x: '同事们在议论领导的私事，拉你一起聊。' },
    { t: '背锅侠', x: '领导让你在报告上签字，数据你没核实过。' }
  ];
  colleagueScenes.forEach(function (sc, i) {
    events.push({
      id: 'work_colleague_' + i, cat: '职场', weight: 9, cooldown: 12, cond: hasJob,
      title: sc.t, text: sc.x,
      choices: [
        { label: '正面处理，讲清事实', hint: '声誉↑ 可能得罪人', chance: 0.65,
          effects: { reputation: 4, network: 2 }, result: '你不卑不亢地讲清了事实，在场的人都记住了你的靠谱。',
          failEffects: { reputation: -3, happiness: -5 }, failText: '场面闹僵了，领导觉得你「不好相处」。' },
        { label: '忍了，息事宁人', hint: '幸福↓ 无风险', effects: { happiness: -4 },
          result: '你咽下了这口气。夜里躺在床上，越想越气。' },
        { label: '私下解决', hint: '耗精力，人脉↑', effects: { energy: -12, network: 4, happiness: 2 },
          result: '你私下把话说开，对方反而成了你的人脉。' }
      ]
    });
  });

  // —— 骨架3：猎头/跳槽机会 ——
  for (var h = 0; h < 5; h++) {
    (function (i) {
      events.push({
        id: 'work_headhunter_' + i, cat: '职场', weight: 6, cooldown: 26, tags: ['opportunity'],
        cond: function (s) { return !!s.job && s.job.monthsInJob >= 8; },
        title: '猎头来电',
        text: function (s) {
          return '猎头打来电话：一家公司看中你的背景，薪资可以谈到现在的' + (130 + i * 8) + '%，但要尽快决定。';
        },
        choices: [
          { label: '去面试看看', hint: '耗精力，可能跳槽涨薪', chance: 0.55,
            effects: { energy: -15 }, result: function (s) {
              if (s.job) { s.job.salary = Math.round(s.job.salary * (1.12 + i * 0.02)); }
              return '面试通过！新公司薪资大幅提升，你跳槽了。';
            },
            chronicle: '跳槽涨薪，职业生涯上了一个台阶。',
            failEffects: { energy: -15, happiness: -3 }, failText: '面试没过，白折腾一场，还差点被现领导知道。' },
          { label: '拒绝，安心现岗', hint: '稳定', effects: { happiness: 2 },
            result: '你婉拒了。猎头说保持联系——这条线留着。', },
          { label: '拿 offer 跟领导谈加薪', hint: '高风险高回报', chance: 0.5,
            effects: {}, result: function (s) {
              if (s.job) s.job.salary = Math.round(s.job.salary * 1.15);
              return '领导怕你走，给你涨了薪。';
            },
            failEffects: { reputation: -4 }, failText: '领导表面安抚，转头把你列入了「不稳定因素」名单。',
            action: function (s) { if (s.job) s.job.perf = LS.clamp(s.job.perf - 5, 0, 100); } }
        ]
      });
    })(h);
  }

  // —— 骨架4：技能/证书投资 ——
  var certScenes = [
    { t: '考证窗口', x: '行业证书报名开始，考下来跳槽能涨薪，但要备考三个月、报名费不菲。' },
    { t: '付费课程', x: '一门口碑不错的进阶课程在招生，价格等于你半个月工资。' },
    { t: '读研念头', x: '同学在职读研的消息传来，你也动了心。' },
    { t: '英语短板', x: '一个外企机会卡在英语上，你意识到这是短板。' }
  ];
  certScenes.forEach(function (sc, i) {
    events.push({
      id: 'work_cert_' + i, cat: '职场', weight: 7, cooldown: 18,
      title: sc.t, text: sc.x,
      choices: [
        { label: '投资自己，报名', hint: '花钱，能力↑↑', effects: function (s) { return { cash: -Math.round(6000 * W(s)), ability: { pro: 6 }, energy: -15 }; },
          result: '你咬牙报了名。接下来几个月，下班后的时间都给了学习。' },
        { label: '自学免费资源', hint: '慢，但免费', effects: { ability: { pro: 2.5 }, energy: -10 },
          result: '你收藏了一堆免费教程，坚持了三周，学到一些真东西。' },
        { label: '算了，没时间', hint: '无变化', effects: { happiness: 1 }, result: '你关掉了报名页面。以后再说吧。' }
      ]
    });
  });

  // —— 独立职场事件 ——
  events.push(
    { id: 'work_bonus', cat: '职场', weight: 6, cooldown: 20, cond: hasJob, tags: ['relief'],
      title: '年终奖', text: '公司今年效益不错，年终奖比预期多。',
      choices: [
        { label: '存起来/还债', effects: function (s) { return { cash: Math.round((s.job ? s.job.salary : 6000) * 1.5) }; }, result: '奖金到账，你第一时间存了起来。安全感+1。' },
        { label: '犒劳自己和家人', effects: function (s) { return { cash: Math.round((s.job ? s.job.salary : 6000) * 0.8), happiness: 10 }; }, result: '给爸妈寄了钱，自己也吃了顿好的。赚钱的意义具象化了。' }
      ] },
    { id: 'work_layoff_rumor', cat: '职场', weight: 6, cooldown: 20, cond: hasJob, tags: ['crisis'],
      title: '裁员传闻', text: '公司里人心惶惶，传闻要裁掉20%的人。',
      choices: [
        { label: '主动表现，争取留下', effects: { energy: -20, health: -2 }, chance: 0.75,
          result: '你拼命表现，名单公布时没有你。', failEffects: { happiness: -8 }, failText: '你还是上了名单边缘，领导找你谈了话。',
          action: function (s) { if (s.job) s.job.perf = LS.clamp(s.job.perf + 6, 0, 100); } },
        { label: '提前骑驴找马', effects: { energy: -12, network: 3 }, result: '你悄悄更新了简历，开始接触外面的机会。' },
        { label: '躺平听天由命', effects: { happiness: 2 }, chance: 0.6, result: '传闻是假的，虚惊一场。', failEffects: { happiness: -10 }, failText: '裁员成真，你的部门首当其冲。' }
      ] },
    { id: 'work_boss_dinner', cat: '职场', weight: 8, cooldown: 12, cond: hasJob,
      title: '陪酒局', text: '领导带你去见客户，酒桌上你被频频敬酒。',
      choices: [
        { label: '硬着头皮喝', effects: { health: -4, network: 5, reputation: 2 }, result: '你喝到断片，但客户记住了你，领导也满意。胃在抗议。' },
        { label: '以茶代酒，靠谈吐', effects: { network: 3, ability: { sales: 2 } }, chance: 0.6, result: '你谈吐得体，客户反而高看你一眼。', failEffects: { reputation: -3 }, failText: '客户觉得你不给面子，场面冷了下来。' },
        { label: '找借口先走', effects: { happiness: 3, reputation: -3 }, result: '你提前离场，睡了个好觉。领导第二天没提这事，但也没再带你见客户。' }
      ] },
    { id: 'work_side_offer', cat: '职场', weight: 7, cooldown: 14, tags: ['opportunity'],
      title: '私活邀约', text: '前同事找你接个私活，报酬不错，但要占用接下来一个月的晚上。',
      choices: [
        { label: '接！赚钱要紧', effects: function (s) { return { cash: Math.round(12000 * W(s)), energy: -20, health: -2 }; }, result: '一个月熬夜赶工，钱到账了。累，但值。' },
        { label: '拒绝，保健康', effects: { health: 2, happiness: 3 }, result: '你拒绝了。钱是赚不完的，命是自己的。' }
      ] },
    { id: 'work_unemployed', cat: '职场', weight: 12, cooldown: 6,
      cond: function (s) { return !s.job && !s.startup; },
      title: '失业的日子', text: '没有工作的日子，房租和吃饭都在烧钱，焦虑与日俱增。',
      choices: [
        { label: '海投简历', effects: { energy: -15 }, result: '你投了上百份简历，去「人生」页看看新 offer 吧。' },
        { label: '先打零工过渡', effects: function (s) { return { cash: Math.round(3500 * W(s)), energy: -18, happiness: -4 }; }, result: '送外卖/做兼职先活下去。体面不值钱，现金流值钱。' },
        { label: '趁机充电', effects: { ability: { pro: 4 }, happiness: -2 }, result: '你把失业期变成了学习期，能力悄悄涨了。' }
      ] }
  );

  LS.registerEvents(events);
})(typeof window !== 'undefined' ? window : globalThis);
