/* 射程按中心距离计算，移速以每秒为单位，出手间隔对齐 50 毫秒模拟步长。 */
(() => {
  'use strict';
  const animals = {};
  // 主定位用于自动布阵和机器人组队，副定位标出兼具的作战能力。
  const secondary = {
    frog: '射手', spider: '辅助', panda: '辅助', penguin: '战士',
    octopus: '辅助', lion: '辅助', unicorn: '战士',
  };
  function define(id, name, role, cost, atk, hp, speed, range, interval, projectile, skill, desc) {
    const tier = cost <= 4 ? '普通' : cost <= 8 ? '稀有' : cost <= 16 ? '精英' : '神兽';
    const roles = secondary[id] ? [role, secondary[id]] : [role];
    animals[id] = { name, role, roles, cost, tier, atk, hp, speed, range, interval, projectile, skill, desc };
  }

  define(
    'dog',
    '小狗',
    '战士',
    3,
    4,
    21,
    146,
    97,
    1150,
    null,
    '汪汪冲锋',
    '首击伤害 +4，对远程改为 +7。'
  );
  define(
    'bunny',
    '兔子',
    '辅助',
    6,
    4,
    24,
    126,
    995,
    1500,
    'carrot',
    '萝卜加餐',
    '伙伴血量首次低于七成时，治疗伤势最重者 18 点。'
  );
  define(
    'cat',
    '橘猫',
    '射手',
    4,
    3,
    15,
    132,
    1230,
    1850,
    'yarn',
    '毛线飞球',
    '第一团毛线伤害 +3，之后隔次强化。'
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
    '开场为最近的非小鸡伙伴加 1 点攻击，不叠加。'
  );
  define(
    'panda',
    '熊猫',
    '坦克',
    8,
    7,
    72,
    116,
    116,
    1450,
    null,
    '竹叶野餐',
    '血量首次降至六成，为伤势最重的 4 位伙伴各回血 8 点。'
  );
  define(
    'fox',
    '狐狸',
    '战士',
    7,
    9,
    39,
    156,
    101,
    950,
    null,
    '灵巧闪身',
    '首次直击只受 1 点伤害，随后攻速提升。'
  );
  define(
    'pig',
    '小猪',
    '坦克',
    3,
    2,
    32,
    109,
    104,
    1400,
    null,
    '弹弹肚皮',
    '首次直击减伤 4 点，之后远程直击减伤 2 点。'
  );
  define(
    'frog',
    '青蛙',
    '辅助',
    4,
    3,
    17,
    121,
    1020,
    1500,
    'bubble',
    '泡泡雨',
    '首次命中使目标攻击降低 3 点，最低为 1。'
  );
  define(
    'bear',
    '棕熊',
    '战士',
    10,
    12,
    66,
    123,
    120,
    1300,
    null,
    '蜂蜜力量',
    '血量首次降至七成，攻击 +6。'
  );
  define(
    'penguin',
    '企鹅',
    '辅助',
    8,
    11,
    48,
    142,
    102,
    1200,
    null,
    '滑冰接力',
    '自己和最近队友的攻击间隔缩短约两成，不叠加。'
  );
  define(
    'koala',
    '考拉',
    '辅助',
    5,
    5,
    31,
    116,
    100,
    1100,
    null,
    '暖暖抱抱',
    '开场给最近的队友增加 16 点血量和上限。'
  );
  define(
    'hamster',
    '仓鼠',
    '战士',
    2,
    2,
    12,
    154,
    91,
    900,
    null,
    '坚果蓄力',
    '前两次出手各加 1 点攻击，持续整场。'
  );
  define(
    'hedgehog',
    '刺猬',
    '坦克',
    5,
    3,
    42,
    112,
    99,
    1350,
    null,
    '尖尖反刺',
    '反弹一半近战伤害，向上取整。'
  );
  define(
    'horse',
    '小马',
    '战士',
    9,
    12,
    59,
    150,
    107,
    1150,
    null,
    '疾驰冲锋',
    '首击伤害 +14，击退目标 160。'
  );
  define(
    'kangaroo',
    '袋鼠',
    '战士',
    10,
    11,
    56,
    149,
    116,
    1050,
    null,
    '弹跳飞踢',
    '每两脚击退 125，伤害 +8，对坦克改为 +16。'
  );
  define(
    'turtle',
    '陆龟',
    '坦克',
    11,
    9,
    96,
    102,
    113,
    1500,
    null,
    '缩壳抵挡',
    '首次濒死时保留 1 点血，免伤 3 秒。'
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
    '首击使周围敌人攻击降低 3 点，次要目标另受 8 点伤害。'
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
    '首击伤害 +6。目标血量不超过四成时，每击改为 +18。'
  );
  define(
    'polar',
    '北极熊',
    '坦克',
    16,
    12,
    120,
    120,
    128,
    1150,
    null,
    '冰掌封冻',
    '首击冰冻 2 秒，之后每 3 击再冻一次。'
  );
  define(
    'octopus',
    '章鱼',
    '射手',
    12,
    10,
    36,
    119,
    1160,
    1650,
    'drop',
    '墨汁缠绕',
    '首发墨汁群体定身 1 秒，之后每 3 发触发一次。'
  );
  define(
    'spider',
    '蜘蛛',
    '射手',
    7,
    6,
    26,
    115,
    1220,
    1550,
    'web',
    '蛛网减速',
    '首次命中使目标下次出手后的冷却翻倍。'
  );
  define(
    'butterfly',
    '蝴蝶',
    '辅助',
    11,
    6,
    36,
    132,
    1090,
    1450,
    'blossom',
    '花粉轻抚',
    '命中时为伤势最重的伙伴回血 8 点，最多 4 次。'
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
    '绕后优先攻击远程，首次命中钳制 2.2 秒。'
  );
  define(
    'lobster',
    '龙虾',
    '刺客',
    13,
    13,
    48,
    208,
    114,
    1200,
    null,
    '双钳突袭',
    '绕后优先攻击远程。首击伤害 +6，对远程改为 +10。'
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
    2450,
    'fire',
    '烈焰龙息',
    '龙息溅射 3 点，命中者每秒灼伤 2 点，持续 3 秒。'
  );
  define(
    'unicorn',
    '独角兽',
    '辅助',
    20,
    15,
    70,
    124,
    122,
    1000,
    null,
    '星光复苏',
    '首次倒下满血复活，另为伤势最重的 4 位队友各回血 12 点。'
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
      'frog cat'
    ),
    stage(
      '雏菊小径',
      0,
      16,
      '刺刺三兄弟',
      'hedgehog hedgehog hedgehog',
      '避开反伤',
      '刺猬只会反弹近战伤害。让橘猫和青蛙从远处出手，毛线球和泡泡都不怕尖刺。',
      'cat frog'
    ),
    stage(
      '云朵牧场',
      1,
      18,
      '小猪护卫队',
      'pig pig cat cat hamster',
      '突破盾墙',
      '小猪能抵挡投射物。让仓鼠贴身快攻，或让螃蟹绕过前排，钳住后面的射手。',
      'hamster crab'
    ),
    stage(
      '蜂蜜山岗',
      0,
      20,
      '狐狸巡逻队',
      'fox dog cat pig',
      '骗出闪避',
      '狐狸首次受击只掉 1 点血，随后攻速提升。用青蛙削弱对手，让兔子救援前排。',
      'frog bunny'
    ),

    stage(
      '蜜糖果园',
      2,
      22,
      '追风小队',
      'fox hamster dog spider chick',
      '拦住快攻',
      '狐狸和仓鼠贴身后越打越快。让刺猬顶在前面反伤，用蜘蛛拖慢它们的攻击。',
      'hedgehog spider'
    ),
    stage(
      '竹叶茶园',
      3,
      24,
      '竹叶野餐团',
      'panda panda bunny hamster',
      '集中火力',
      '熊猫血量降至六成时会给多名伙伴回血。用狐狸持续快攻，再派螃蟹绕后压住兔子。',
      'fox crab'
    ),
    stage(
      '毛线果铺',
      2,
      26,
      '全员橘猫',
      'cat cat cat cat cat cat',
      '绕后突袭',
      '让小猪挡住第一轮毛线球。把螃蟹放在对准橘猫的后排，开场就能绕过去钳住它。',
      'pig crab'
    ),
    stage(
      '橘子山丘',
      3,
      28,
      '跳跳接力队',
      'kangaroo penguin cat pig hamster',
      '打断连击',
      '企鹅帮小猪提速，袋鼠飞踢专克坦克。用蜘蛛拖慢出手，让小马撞开它们。',
      'spider horse'
    ),
    stage(
      '金穗广场',
      2,
      32,
      '重甲护卫队',
      'turtle hedgehog cat spider hamster',
      '突破重甲',
      '陆龟濒死时能免伤三秒。袋鼠可以把它踢退，螃蟹能绕过它直接攻击后排。',
      'kangaroo crab'
    ),
    stage(
      '泡泡海岸',
      4,
      36,
      '潮汐小队',
      'turtle frog crab octopus',
      '保护后排',
      '螃蟹会绕到你这边，陆龟又能缩壳拖时间。多带一位近战伙伴，别让后排落单。',
      'bear panda'
    ),
    stage(
      '钳子浅滩',
      5,
      40,
      '全员刺客',
      'lobster crab crab crab crab',
      '反制刺客',
      '对面全是刺客，龙虾还会对远程打出额外伤害。试一支全近战队伍，让它们一落地就撞上硬茬。',
      'bear hedgehog'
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
      'octopus octopus turtle penguin cat',
      '躲开定身',
      '两只章鱼会定住一片伙伴。把近战分到上下两侧，或让长射程的橘猫站在后方持续输出。',
      'cat lobster'
    ),
    stage(
      '珊瑚灯塔',
      4,
      52,
      '双钳守卫',
      'lobster lobster panda turtle cat pig',
      '前后夹击',
      '两只龙虾会先冲到后排。把射手放在中间，两翼留近战护卫，再派刺客干扰橘猫。',
      'panda crab'
    ),

    stage(
      '星光花田',
      6,
      54,
      '复苏花园',
      'unicorn bear panda lobster dog',
      '两次生命',
      '独角兽第一次倒下时会复活并治疗同伴。让老虎追击残血，争取在复活前先减掉几名对手。',
      'tiger lobster'
    ),
    stage(
      '萤火山道',
      7,
      58,
      '龙息哨兵',
      'dragon turtle pig spider crab dog',
      '避开龙息',
      '龙息会溅射并留下灼伤。手动把前排隔开一格，用刺客绕到后方，让巨龙少喷几次火。',
      'lobster crab'
    ),
    stage(
      '霜星湖畔',
      6,
      62,
      '冰火搭档',
      'polar dragon octopus spider pig',
      '破冰突围',
      '北极熊和章鱼拖住前排，巨龙趁机喷火。分散近战，再让龙虾和螃蟹去后方牵制射手。',
      'lobster crab'
    ),
    stage(
      '弦月之门',
      7,
      66,
      '月门骑士团',
      'unicorn lion lobster polar dog',
      '双线防守',
      '狮吼会削弱扎堆的近战，龙虾又会绕后。分开两翼，让耐打的伙伴保护一侧的远程主力。',
      'turtle unicorn'
    ),
    stage(
      '月亮山谷',
      7,
      76,
      '星月守护者',
      'dragon unicorn crab pig bunny butterfly crab',
      '决胜山谷',
      '兔子和蝴蝶负责治疗，独角兽还会复活。分散前排扛住龙息，突袭后方的治疗伙伴，给主力争取时间。',
      'dragon lobster'
    ),
  ];

  // 同价伙伴可分两站报到，每过一关都认识新伙伴。队伍与图鉴不决定解锁进度。
  const arrivals = [
    'chick hamster dog pig cat',
    'frog',
    'koala hedgehog',
    'crab',
    'bunny spider',
    'fox',
    'panda',
    'penguin horse',
    'kangaroo',
    'bear turtle',
    'butterfly octopus',
    'lobster lion',
    'tiger polar',
    'unicorn',
    'dragon',
  ];
  stages.forEach((s, i) => {
    s.unlocks = arrivals[i]?.split(' ') ?? [];
    for (const id of s.unlocks) animals[id].unlock = i + 1;
  });

  globalThis.EmojiDaLuanDou = { animals, stages, chapters, stats, bodyScale, maxBudget: 500 };
})();
