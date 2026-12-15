/* 射程按中心距离计算，移速以每秒为单位，出手间隔对齐 50 毫秒模拟步长。 */
(() => {
  'use strict';
  const animals = {};
  function define(id, name, role, cost, atk, hp, speed, range, interval, projectile, skill, desc) {
    const tier = cost <= 4 ? '普通' : cost <= 8 ? '稀有' : cost <= 16 ? '精英' : '神兽';
    animals[id] = { name, role, cost, tier, atk, hp, speed, range, interval, projectile, skill, desc };
  }

  define(
    'dog',
    '小狗',
    '战士',
    3,
    4,
    20,
    146,
    97,
    1150,
    null,
    '汪汪冲锋',
    '首次扑击额外造成 4 点伤害，扑向远程对手时改为额外造成 7 点。'
  );
  define(
    'bunny',
    '兔子',
    '辅助',
    4,
    3,
    15,
    126,
    995,
    1600,
    'carrot',
    '萝卜加餐',
    '首次有己方伙伴生命低于七成，给生命比例最低的一位恢复 12 点生命。'
  );
  define(
    'cat',
    '橘猫',
    '射手',
    4,
    3,
    14,
    132,
    1230,
    1950,
    'yarn',
    '毛线飞球',
    '首团毛线额外造成 3 点伤害，之后每隔一团再次强化。'
  );
  define(
    'chick',
    '小鸡',
    '辅助',
    1,
    1,
    4,
    139,
    91,
    1150,
    null,
    '啾啾打气',
    '开场给最近的非小鸡伙伴加 1 点攻击。每位伙伴只能接受一次打气。'
  );
  define(
    'panda',
    '熊猫',
    '坦克',
    6,
    7,
    44,
    116,
    116,
    1450,
    null,
    '竹叶野餐',
    '生命首次降到六成或以下，给全队在场伙伴各恢复 5 点生命。'
  );
  define(
    'fox',
    '狐狸',
    '战士',
    5,
    6,
    30,
    166,
    101,
    950,
    null,
    '灵巧闪身',
    '首次被直接击中只受 1 点伤害，此后出手间隔缩至 0.7 秒。'
  );
  define(
    'pig',
    '小猪',
    '坦克',
    3,
    3,
    24,
    109,
    104,
    1400,
    null,
    '弹弹肚皮',
    '首次被直接击中减伤 4 点，此后被投射物直接击中减伤 2 点，至少受到 1 点。'
  );
  define(
    'frog',
    '青蛙',
    '辅助',
    4,
    3,
    16,
    121,
    1020,
    1550,
    'bubble',
    '泡泡雨',
    '首次命中使目标攻击降低 3 点，最低降到 1。'
  );
  define(
    'bear',
    '棕熊',
    '战士',
    8,
    10,
    53,
    123,
    120,
    1300,
    null,
    '蜂蜜力量',
    '生命首次降到七成或以下，自身攻击增加 6 点。'
  );
  define(
    'penguin',
    '企鹅',
    '辅助',
    5,
    7,
    31,
    142,
    102,
    1200,
    null,
    '滑冰接力',
    '开场让自己和最近的一位队友出手间隔缩短约两成，同一伙伴只加速一次。'
  );
  define(
    'koala',
    '考拉',
    '辅助',
    3,
    3,
    15,
    116,
    100,
    1250,
    null,
    '暖暖抱抱',
    '开场给最近的另一位伙伴增加 10 点生命和生命上限。'
  );
  define(
    'hamster',
    '仓鼠',
    '战士',
    2,
    2,
    11,
    154,
    91,
    750,
    null,
    '坚果蓄力',
    '前两次扑击前各增加 1 点攻击，效果持续到战斗结束。'
  );
  define(
    'hedgehog',
    '刺猬',
    '坦克',
    4,
    4,
    29,
    112,
    99,
    1350,
    null,
    '尖尖反刺',
    '受到近战攻击时反弹所受伤害的一半，向上取整。'
  );
  define(
    'horse',
    '小马',
    '战士',
    6,
    8,
    41,
    169,
    107,
    1150,
    null,
    '疾驰冲锋',
    '首次冲撞把目标推开 160，额外造成 8 点伤害。'
  );
  define(
    'kangaroo',
    '袋鼠',
    '战士',
    7,
    8,
    40,
    149,
    116,
    1050,
    null,
    '弹跳飞踢',
    '每出手 2 次，第 2 次把目标踢退 125，额外造成 8 点伤害。'
  );
  define(
    'turtle',
    '陆龟',
    '坦克',
    8,
    6,
    60,
    102,
    108,
    1500,
    null,
    '缩壳抵挡',
    '首次生命归零时保留 1 点生命，躲进壳里免伤 3 秒。'
  );
  define(
    'lion',
    '狮子',
    '战士',
    14,
    15,
    73,
    137,
    124,
    1250,
    null,
    '狮吼威吓',
    '首次扑击将周围 315 内对手的攻击降低 3 点，最低降到 1。范围内的其他对手另受 8 点伤害。'
  );
  define(
    'tiger',
    '老虎',
    '战士',
    15,
    16,
    81,
    155,
    119,
    1000,
    null,
    '猛虎追击',
    '首次扑击额外造成 6 点伤害。对生命不超过四成的目标，每次扑击额外造成 18 点，二者不叠加。'
  );
  define(
    'polar',
    '北极熊',
    '坦克',
    16,
    16,
    104,
    120,
    128,
    1150,
    null,
    '冰掌封冻',
    '首次拍击冻结目标 2 秒，之后每出手 3 次再冻结一次。冻结时无法移动或出手。'
  );
  define(
    'octopus',
    '章鱼',
    '射手',
    9,
    8,
    26,
    119,
    1160,
    1600,
    'drop',
    '墨汁缠绕',
    '首次泼墨将目标及其周围 185 内的对手定身 1 秒，之后每出手 3 次再次缠绕。'
  );
  define(
    'spider',
    '蜘蛛',
    '射手',
    5,
    4,
    19,
    115,
    1220,
    1600,
    'web',
    '蛛网减速',
    '首次命中让目标下一次出手后的等待时间加倍。'
  );
  define(
    'butterfly',
    '蝴蝶',
    '辅助',
    7,
    4,
    22,
    132,
    1090,
    1450,
    'blossom',
    '花粉轻抚',
    '每朵花命中时，给己方生命比例最低的一位恢复 6 点生命。每只蝴蝶最多治疗 4 次。'
  );
  define(
    'crab',
    '螃蟹',
    '刺客',
    6,
    6,
    31,
    211,
    110,
    1050,
    null,
    '横行夹击',
    '开场用 2.2 秒绕到对面同一格，优先靠近远程对手。首次命中钳住目标 2.2 秒，令其无法移动和出手。'
  );
  define(
    'lobster',
    '龙虾',
    '刺客',
    11,
    11,
    46,
    208,
    114,
    1150,
    null,
    '双钳突袭',
    '开场用 1.95 秒绕到对面同一格，优先靠近远程对手。首次夹击额外造成 6 点伤害，对远程改为额外造成 10 点。'
  );
  define(
    'dragon',
    '巨龙',
    '射手',
    24,
    20,
    91,
    116,
    940,
    2250,
    'fire',
    '烈焰龙息',
    '每次龙息对目标周围 115 内的其他对手造成 3 点伤害。所有命中者每秒再受 2 点灼伤，持续 3 秒。'
  );
  define(
    'unicorn',
    '独角兽',
    '辅助',
    20,
    15,
    69,
    143,
    122,
    1000,
    null,
    '星光复苏',
    '首次生命归零时满血复活，为其他在场伙伴各恢复 20 点生命。'
  );

  // 各价位平滑递增，巨龙单独保留大体型。
  function bodyScale({ id }) {
    const { cost } = animals[id];
    if (cost <= 4) return 0.52 + (cost - 1) * 0.05;
    if (cost <= 8) return 0.72 + (cost - 5) * 0.035;
    if (cost <= 20) return 0.85 + (cost - 9) * 0.017;
    return 1.28;
  }
  function stats({ id }) {
    return { ...animals[id], size: bodyScale({ id }) };
  }
  // 每一区域五站。场景编号与关卡进度分开，方便在同一片风景里安排不同的对手。
  const chapters = [
    { name: '风车草原', land: 'meadow', icon: 'seedling' },
    { name: '蜜糖果园', land: 'orchard', icon: 'apple' },
    { name: '泡泡海岸', land: 'beach', icon: 'shell' },
    { name: '星月山谷', land: 'valley', icon: 'moon' },
  ];
  function stage(name, scene, budget, squad, ids, topic, hint, picks) {
    return {
      name,
      scene,
      budget,
      squad,
      team: ids.split(' ').map((id) => ({ id })),
      topic,
      hint,
      picks: picks.split(' '),
    };
  }
  const stages = [
    stage(
      '风车草甸',
      0,
      12,
      '春游小队',
      'pig chick frog',
      '前排与后排',
      '小猪在前面挡伤害，青蛙就能安心吐泡泡。给自己的射手也配一位近战伙伴吧。',
      'dog cat'
    ),
    stage(
      '苜蓿山坡',
      1,
      14,
      '仓鼠兄弟',
      'hamster hamster koala frog',
      '先手压制',
      '仓鼠头两次扑击都会加攻。试试在它们跑过来之前，先用远程伙伴消耗生命。',
      'spider cat'
    ),
    stage(
      '雏菊小径',
      0,
      16,
      '刺刺三兄弟',
      'hedgehog hedgehog hedgehog',
      '避开反伤',
      '刺猬只会反弹近战伤害。让橘猫和蜘蛛从远处出手，毛线球和蛛网都不怕尖刺。',
      'cat spider'
    ),
    stage(
      '云朵牧场',
      1,
      18,
      '小猪护卫队',
      'pig pig spider cat',
      '突破盾墙',
      '小猪能抵挡投射物。让狐狸贴身快攻，或让螃蟹绕过前排，钳住后面的射手。',
      'fox crab'
    ),
    stage(
      '蜂蜜山岗',
      0,
      20,
      '棕熊巡逻队',
      'bear pig spider hamster',
      '应对反扑',
      '棕熊受伤后攻击会变强。用青蛙削弱它，给前排配上能及时急救的兔子。',
      'frog bunny'
    ),

    stage(
      '蜜糖果园',
      2,
      22,
      '追风小队',
      'horse fox pig spider chick',
      '拦住冲锋',
      '小马会把最先遇到的伙伴撞开。多安排一位前排，让狐狸没法顺着缺口扑向射手。',
      'pig panda'
    ),
    stage(
      '竹叶茶园',
      3,
      24,
      '竹叶野餐团',
      'panda panda butterfly bunny',
      '集中火力',
      '熊猫生命降到六成就会给全队加血。集中火力先打倒一只，别让两只熊猫轮流把血补满。',
      'horse cat'
    ),
    stage(
      '毛线果铺',
      2,
      26,
      '全员橘猫',
      'cat cat cat cat cat cat',
      '绕后突袭',
      '六团毛线球一起飞来，很难扛住。用小猪挡住齐射，再让龙虾从后排绕到橘猫身边。',
      'pig lobster'
    ),
    stage(
      '橘子山丘',
      3,
      28,
      '跳跳接力队',
      'kangaroo penguin cat pig bear',
      '打断连击',
      '企鹅给邻近的伙伴提速，袋鼠每两脚就能踢退目标。用蜘蛛拖慢出手，再让坦克稳住前排。',
      'spider turtle'
    ),
    stage(
      '金穗广场',
      2,
      32,
      '狮王仪仗队',
      'lion hedgehog pig cat spider',
      '分散站位',
      '狮子第一声吼会削弱周围的伙伴。手动摆位时把前排上下拉开，留一只坦克在正中接招。',
      'turtle cat'
    ),

    stage(
      '泡泡海岸',
      4,
      36,
      '潮汐小队',
      'turtle bunny crab octopus spider',
      '保护后排',
      '螃蟹会绕到你这边，陆龟又能缩壳拖时间。多带一位近战伙伴，别让后排落单。',
      'bear panda'
    ),
    stage(
      '钳子浅滩',
      5,
      40,
      '全员刺客',
      'lobster lobster crab crab crab',
      '反制刺客',
      '对面全是刺客，龙虾还会对远程打出额外伤害。试一支全近战队伍，让它们一落地就撞上硬茬。',
      'bear polar'
    ),
    stage(
      '贝壳沙滩',
      4,
      44,
      '冰浪突击队',
      'polar penguin tiger pig chick',
      '掩护残血',
      '北极熊冻住前排，老虎对残血伙伴有额外伤害。让陆龟顶住第一轮，再用兔子或蝴蝶及时回血。',
      'turtle bunny'
    ),
    stage(
      '墨汁海湾',
      5,
      48,
      '深海画家',
      'octopus octopus turtle penguin butterfly dog cat',
      '躲开定身',
      '两只章鱼会定住一片伙伴。把近战分到上下两侧，或让长射程的橘猫站在后方持续输出。',
      'cat lobster'
    ),
    stage(
      '珊瑚灯塔',
      4,
      52,
      '双钳守卫',
      'lobster lobster panda turtle octopus cat pig',
      '前后夹击',
      '两只龙虾会先冲到后排。把射手放在中间，两翼留近战护卫，再派刺客干扰章鱼。',
      'panda crab'
    ),

    stage(
      '星光花田',
      6,
      54,
      '复苏花园',
      'unicorn bear panda chick lobster spider',
      '两次生命',
      '独角兽第一次倒下时会复活并治疗同伴。让老虎追击残血，争取在复活前先减掉几名对手。',
      'tiger lobster'
    ),
    stage(
      '萤火山道',
      7,
      58,
      '龙息哨兵',
      'dragon turtle pig spider cat crab chick dog',
      '避开龙息',
      '龙息会溅射并留下灼伤。手动把前排隔开一格，用刺客绕到后方，让巨龙少喷几次火。',
      'lobster crab'
    ),
    stage(
      '霜星湖畔',
      6,
      62,
      '冰火搭档',
      'polar dragon octopus penguin spider pig',
      '破冰突围',
      '北极熊和章鱼拖住前排，巨龙趁机喷火。分散近战，再让龙虾和螃蟹去后方牵制射手。',
      'lobster crab'
    ),
    stage(
      '弦月之门',
      7,
      66,
      '月门骑士团',
      'unicorn lion lobster polar cat chick',
      '双线防守',
      '狮吼会削弱扎堆的近战，龙虾又会绕后。分开两翼，让耐打的伙伴保护一侧的远程主力。',
      'turtle unicorn'
    ),
    stage(
      '月亮山谷',
      7,
      76,
      '星月守护者',
      'dragon unicorn crab turtle cat pig bunny butterfly',
      '决胜山谷',
      '兔子和蝴蝶负责治疗，独角兽还会复活。分散前排扛住龙息，突袭后方的治疗伙伴，给主力争取时间。',
      'dragon lobster'
    ),
  ];

  globalThis.EmojiDaLuanDou = { animals, stages, chapters, stats, bodyScale };
})();
