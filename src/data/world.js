// 世界基础数据：时代 / 城市 / 专业 / 天赋 / 赛道 / 名字池
(function (g) {
  'use strict';
  var LS = g.LS = g.LS || {};
  LS.Data = LS.Data || {};

  LS.Data.eras = [
    { id: '2010', year: 2010, name: '2010 · 移动互联网前夜', desc: '房价还没起飞，智能机刚普及，团购大战正酣。', wage: 0.45, rent: 0.4, hot: ['电商', '团购', '手游'] },
    { id: '2016', year: 2016, name: '2016 · 双创与直播元年', desc: '共享经济、直播、P2P，钱多得烫手，坑也多。', wage: 0.75, rent: 0.75, hot: ['直播', '共享经济', '内容创业'] },
    { id: '2022', year: 2022, name: '2022 · 疫情尾声与新能源', desc: '大厂裁员，新能源和出海是少数亮色。', wage: 1.0, rent: 1.0, hot: ['新能源', '出海电商', '预制菜'] },
    { id: '2026', year: 2026, name: '2026 · AI 时代', desc: 'AI 应用爆发，传统岗位被重构，银发经济崛起。', wage: 1.1, rent: 1.05, hot: ['AI 应用', '机器人', '银发经济'] }
  ];

  LS.Data.cities = [
    { id: 'tier1', name: '一线城市', desc: '机会最多，房租最狠，人脉密度高。', wage: 1.35, rent: 3200, network: 1.3 },
    { id: 'newtier1', name: '新一线', desc: '性价比之选，创业扶持不少。', wage: 1.05, rent: 1800, network: 1.0 },
    { id: 'small', name: '小城市', desc: '工资低但生活便宜，熟人社会。', wage: 0.7, rent: 800, network: 0.7 },
    { id: 'hometown', name: '返乡', desc: '住家里省房租，有返乡扶持，但天花板低。', wage: 0.6, rent: 200, network: 0.6 }
  ];

  LS.Data.majors = [
    { id: 'cs', name: '计算机', pro: 14, invest: 4, desc: '进大厂/创业都吃香，但卷。' },
    { id: 'finance', name: '金融', pro: 8, invest: 14, desc: '离钱最近，投资眼光天生好。' },
    { id: 'marketing', name: '市场营销', pro: 8, sales: 14, desc: '会讲故事，创业和销售占优。' },
    { id: 'engineering', name: '工科', pro: 12, mgmt: 4, desc: '扎实，制造业/硬件路线。' },
    { id: 'liberal', name: '文科', pro: 6, sales: 8, desc: '表达能力强，考公/内容路线。' },
    { id: 'medicine', name: '医学', pro: 12, desc: '越老越吃香，前期穷得稳定。' }
  ];

  // 天赋：含负面，十选三
  LS.Data.talents = [
    { id: 'juanwang', name: '卷王', desc: '工作效率+30%，但精力消耗更快', good: true },
    { id: 'social', name: '社牛', desc: '社交收益翻倍，人脉涨得快', good: true },
    { id: 'chosen', name: '天选之子', desc: '机遇事件权重大幅提高', good: true },
    { id: 'investor', name: '理财高手', desc: '投资眼光+15，研报更准', good: true },
    { id: 'guiren', name: '贵人缘', desc: '更容易遇到愿意帮你的人', good: true },
    { id: 'ironbody', name: '铁打的身体', desc: '健康衰减减半，熬夜不掉血', good: true },
    { id: 'salesking', name: '天生销售', desc: '销售能力+15，谈判占优', good: true },
    { id: 'learner', name: '学霸体质', desc: '学习收益+50%', good: true },
    { id: 'frugal', name: '省钱达人', desc: '生活成本-30%', good: true },
    { id: 'storyteller', name: '讲故事的人', desc: '副业/自媒体爆发概率提高', good: true },
    { id: 'sickly', name: '体弱多病', desc: '健康上限低，容易生病', good: false },
    { id: 'gambler', name: '赌徒心态', desc: '彩票/投机收益波动放大，容易上头', good: false },
    { id: 'introvert', name: '社恐', desc: '社交收益减半，但专注力强', good: false },
    { id: 'spendthrift', name: '月光体质', desc: '生活成本+40%，幸福感来得容易', good: false },
    { id: 'unlucky', name: '倒霉蛋', desc: '危机事件权重提高，但绝处逢生概率也高', good: false },
    { id: 'stubborn', name: '一根筋', desc: '认准的事效率高，转向成本大', good: false }
  ];

  LS.Data.tracks = [
    { id: 'milktea', name: '新茶饮连锁', baseCost: 250000, margin: 0.18, growth: 0.6, risk: 0.7, desc: '门槛低、竞争惨烈、现金流快。' },
    { id: 'aiapp', name: 'AI 应用', baseCost: 400000, margin: 0.35, growth: 1.4, risk: 1.2, desc: '风口浪尖，要么起飞要么被巨头碾过。' },
    { id: 'pet', name: '宠物经济', baseCost: 180000, margin: 0.25, growth: 0.9, risk: 0.6, desc: '年轻人愿意为毛孩子花钱。' },
    { id: 'elderly', name: '银发服务', baseCost: 200000, margin: 0.22, growth: 0.8, risk: 0.5, desc: '老龄化是确定的未来，慢但稳。' },
    { id: 'crossborder', name: '跨境电商', baseCost: 300000, margin: 0.28, growth: 1.1, risk: 1.0, desc: '赚汇率差，也吃政策和物流的亏。' },
    { id: 'content', name: '内容/自媒体公司', baseCost: 120000, margin: 0.3, growth: 1.0, risk: 0.9, desc: '轻资产，靠爆款活着。' },
    { id: 'robot', name: '机器人/硬件', baseCost: 800000, margin: 0.32, growth: 1.5, risk: 1.4, desc: '烧钱、周期长、想象空间大。' },
    { id: 'food', name: '预制菜/食品', baseCost: 220000, margin: 0.15, growth: 0.7, risk: 0.8, desc: '民以食天，食品安全是命门。' }
  ];

  LS.Data.sectors = ['AI', '半导体', '新能源', '医药', '消费', '地产', '游戏', '黄金', '军工', '农业'];
  LS.Data.companyNameParts = {
    prefix: ['星辰', '蓝海', '恒力', '天工', '云帆', '磐石', '晨曦', '极光', '华骏', '智联', '宏图', '飞跃', '金桥', '玉衡', '开元', '凌云', '瑞丰', '安途', '明州', '沧海'],
    suffix: { 'AI': '智能', '半导体': '微电', '新能源': '能源', '医药': '生物', '消费': '食品', '地产': '置业', '游戏': '互娱', '黄金': '矿业', '军工': '重工', '农业': '农牧' }
  };

  LS.Data.npcNames = {
    male: ['阿强', '老周', '大刘', '小陈', '建国', '志远', '浩然', '子豪', '文博', '天宇'],
    female: ['小雨', '晓彤', '佳怡', '思琪', '婉清', '梦瑶', '欣怡', '若兰', '诗涵', '一诺'],
    boss: ['王总', '李总', '张总', '刘总', '陈总'],
    colleague: ['隔壁工位的老吴', '同组的小赵', '产品经理阿May', '测试老郑', '实习生小林']
  };

  LS.Data.lifeModes = [
    { id: 'steady', name: '稳健打工', schedule: { work: 4, study: 1, side: 1, social: 1, research: 0, rest: 3 }, desc: '上班、少量学习、保证休息。' },
    { id: 'grind', name: '全力搞钱', schedule: { work: 5, study: 0, side: 3, social: 0, research: 1, rest: 1 }, desc: '加班+副业拉满，拿健康换钱。' },
    { id: 'study', name: '备考充电', schedule: { work: 3, study: 4, side: 0, social: 0, research: 1, rest: 2 }, desc: '投资自己，为跳槽/创业蓄力。' },
    { id: 'health', name: '养生回血', schedule: { work: 3, study: 1, side: 0, social: 2, research: 0, rest: 4 }, desc: '回血、陪家人、修人脉。' },
    { id: 'invest', name: '专盯投资', schedule: { work: 3, study: 1, side: 0, social: 1, research: 4, rest: 1 }, desc: '研究行情，寻找机会。' },
    { id: 'startup', name: '公司攻坚', schedule: { work: 6, study: 1, side: 0, social: 2, research: 0, rest: 1 }, desc: '创业后专用，全身心扑在公司。' }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
