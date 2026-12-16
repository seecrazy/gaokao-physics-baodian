export type ModuleId =
  | 'mechanics'
  | 'curvilinear'
  | 'energy-momentum'
  | 'electricity'
  | 'magnetism'
  | 'waves-optics'
  | 'thermal-modern'
  | 'experiments';

export type LessonLevel = '基础' | '中档' | '压轴';

export interface LessonMeta {
  slug: string;
  title: string;
  summary: string;
  /** 建议学习时长（分钟），含当堂检测 */
  duration: number;
  level: LessonLevel;
  tags: string[];
}

export interface ModuleDef {
  id: ModuleId;
  index: string;
  glyph: string;
  english: string;
  title: string;
  tagline: string;
  description: string;
  examWeight: string;
  models: string[];
  lessons: LessonMeta[];
}

export const MODULES: ModuleDef[] = [
  {
    id: 'mechanics',
    index: '01',
    glyph: '力',
    english: 'Mechanics',
    title: '力学基础',
    tagline: '运动和力的关系，是一切模型的起点',
    description:
      '从匀变速直线运动的图像与公式出发，建立「受力分析 → 求加速度 → 追过程」的牛顿力学主线，覆盖追及、连接体、传送带与板块模型。',
    examWeight: '约 18–26 分',
    models: ['刹车与追及', '连接体', '传送带', '板块模型'],
    lessons: [
      {
        slug: 'linear-motion',
        title: '匀变速直线运动与图像',
        summary: '把 v、x、a、t 放进同一幅图：先判运动性质，再选公式，避开刹车与追及的典型陷阱。',
        duration: 30,
        level: '中档',
        tags: ['匀变速直线运动', 'v-t 图像', '追及相遇', '刹车问题'],
      },
      {
        slug: 'newton-models',
        title: '牛顿运动定律与典型模型',
        summary: '从受力分析到连接体、传送带与板块，掌握「整体求 a、隔离求力」的标准流程。',
        duration: 35,
        level: '压轴',
        tags: ['受力分析', '连接体', '传送带', '板块模型'],
      },
    ],
  },
  {
    id: 'curvilinear',
    index: '02',
    glyph: '曲',
    english: 'Curvilinear & Gravity',
    title: '曲线运动与万有引力',
    tagline: '把曲线拆成直线，把天体看成圆周',
    description:
      '用运动的合成与分解处理平抛，用向心力方程处理圆周运动，再用万有引力提供向心力这一条主线串起卫星与变轨。',
    examWeight: '约 12–18 分',
    models: ['平抛分解', '竖直圆周临界', '卫星参量', '变轨对接'],
    lessons: [
      {
        slug: 'projectile-circular',
        title: '平抛运动与圆周运动',
        summary: '运动的合成与分解、向心力来源与竖直面圆周的临界条件，一次理清。',
        duration: 30,
        level: '中档',
        tags: ['平抛运动', '圆周运动', '向心力', '临界速度'],
      },
      {
        slug: 'gravitation-space',
        title: '万有引力与卫星变轨',
        summary: '一条核心方程串起卫星参量、黄金代换、变轨与第一宇宙速度。',
        duration: 30,
        level: '中档',
        tags: ['万有引力', '卫星参量', '变轨', '第一宇宙速度'],
      },
    ],
  },
  {
    id: 'energy-momentum',
    index: '03',
    glyph: '能',
    english: 'Energy & Momentum',
    title: '能量与动量',
    tagline: '过程的两种账本：空间看能，时间看动量',
    description:
      '动能定理与机械能守恒处理力的空间积累，动量定理与动量守恒处理力的时间积累；两大守恒定律是解决综合压轴题的底盘。',
    examWeight: '约 14–22 分',
    models: ['机车启动', '动能定理', '板块模型', '弹性碰撞'],
    lessons: [
      {
        slug: 'work-energy',
        title: '功、动能定理与机械能守恒',
        summary: '力的空间积累看功与能，抓住过程与初末状态，避开「有摩擦仍用机械能守恒」。',
        duration: 35,
        level: '中档',
        tags: ['功与功率', '动能定理', '机械能守恒', '机车启动'],
      },
      {
        slug: 'momentum-collisions',
        title: '动量定理与碰撞模型',
        summary: '力的时间积累看冲量与动量，建立正方向意识，分清弹性碰撞与完全非弹性碰撞。',
        duration: 35,
        level: '压轴',
        tags: ['动量定理', '动量守恒', '碰撞', '板块模型'],
      },
    ],
  },
  {
    id: 'electricity',
    index: '04',
    glyph: '电',
    english: 'Electric Field & Circuits',
    title: '电场与电路',
    tagline: '场的性质看受力与能量，电路看干路与支路',
    description:
      '从电场强度、电势、电势差到电容，解决带电粒子在电场中的加速与偏转；再用闭合电路欧姆定律处理动态电路与功率问题。',
    examWeight: '约 16–24 分',
    models: ['电场线与等势面', '带电粒子偏转', '动态电路', '含容电路'],
    lessons: [
      {
        slug: 'electric-field',
        title: '电场的性质与带电粒子偏转',
        summary: '场强、电势、电势差、电容一次贯通，掌握加速 + 偏转的类平抛解法。',
        duration: 35,
        level: '中档',
        tags: ['电场强度', '电势差', '电容器', '带电粒子偏转'],
      },
      {
        slug: 'circuits-dynamic',
        title: '闭合电路欧姆定律与动态电路',
        summary: '从 E=U+Ir 出发，处理动态电路、功率极值与电容器所带电荷量。',
        duration: 35,
        level: '中档',
        tags: ['闭合电路', '动态电路', '功率极值', '含容电路'],
      },
    ],
  },
  {
    id: 'magnetism',
    index: '05',
    glyph: '磁',
    english: 'Magnetism & Induction',
    title: '磁场与电磁感应',
    tagline: '洛伦兹力画圆，磁通量变化生电',
    description:
      '磁场中带电粒子的圆周运动靠几何，电磁感应靠「磁通量变化」与能量守恒；再把交变电流的有效值、变压器与远距离输电打通。',
    examWeight: '约 16–24 分',
    models: ['洛伦兹力圆周', '放缩圆与旋转圆', '单杆切割', '变压器'],
    lessons: [
      {
        slug: 'magnetic-field',
        title: '磁场与带电粒子在磁场中的运动',
        summary: '左手定则、圆周半径与周期，再用几何关系找圆心、定半径、算时间。',
        duration: 35,
        level: '压轴',
        tags: ['安培力', '洛伦兹力', '圆周运动', '几何关系'],
      },
      {
        slug: 'induction-ac',
        title: '电磁感应与交变电流',
        summary: '楞次定律定方向、法拉第定律算大小，再把单杆模型与交变电流四值、变压器连成线。',
        duration: 40,
        level: '压轴',
        tags: ['楞次定律', '法拉第定律', '单杆模型', '交变电流', '变压器'],
      },
    ],
  },
  {
    id: 'waves-optics',
    index: '06',
    glyph: '波',
    english: 'Waves, Vibration & Optics',
    title: '振动、波与光',
    tagline: '振动是点的故事，波是点的合唱',
    description:
      '理解简谐运动的对称性与波的传播规律，掌握光的折射、全反射与双缝干涉；这部分题型稳定，是必须拿满的分数。',
    examWeight: '约 10–16 分',
    models: ['波形图与振动图', '波的多解', '全反射', '双缝干涉'],
    lessons: [
      {
        slug: 'vibration-waves',
        title: '机械振动与机械波',
        summary: '简谐运动的对称性、波的图像与传播方向，学会用「同侧法」判断质点振动。',
        duration: 30,
        level: '中档',
        tags: ['简谐运动', '机械波', '波的图像', '波长与周期'],
      },
      {
        slug: 'optics-light',
        title: '光的折射、全反射与波动性',
        summary: '折射定律与光路几何、全反射临界角、双缝干涉与光的波动性，一次掌握。',
        duration: 30,
        level: '中档',
        tags: ['折射定律', '全反射', '双缝干涉', '光的波动性'],
      },
    ],
  },
  {
    id: 'thermal-modern',
    index: '07',
    glyph: '热',
    english: 'Thermal & Modern Physics',
    title: '热学与近代物理',
    tagline: '宏观看气体状态，微观看能量量子',
    description:
      '用气体实验定律与热力学第一定律处理气缸问题，用光电效应方程、能级跃迁与质能方程处理近代物理；概念清楚就能稳稳拿分。',
    examWeight: '约 10–16 分',
    models: ['活塞气体', '热力学第一定律', '光电效应', '能级与核反应'],
    lessons: [
      {
        slug: 'gas-thermo',
        title: '气体实验定律与热力学第一定律',
        summary: '选清研究对象与不变参量，用气体实验定律与 ΔU=Q+W 解决气缸与图像问题。',
        duration: 30,
        level: '中档',
        tags: ['理想气体', '气体实验定律', '热力学第一定律', '分子动理论'],
      },
      {
        slug: 'quantum-nuclear',
        title: '光电效应、原子结构与核反应',
        summary: '光子、电子、能级与原子核：把零散结论串成能量与守恒两条主线。',
        duration: 30,
        level: '中档',
        tags: ['光电效应', '能级跃迁', '半衰期', '核反应与质能方程'],
      },
    ],
  },
  {
    id: 'experiments',
    index: '08',
    glyph: '验',
    english: 'Experiments & Expression',
    title: '实验与规范',
    tagline: '会做，还要写对；写对，才拿满分',
    description:
      '纸带、光电门、验证机械能守恒与动量守恒，伏安法、测电源电动势与内阻；同时把计算题的「五步满分表达」固化成习惯。',
    examWeight: '约 12–18 分',
    models: ['纸带逐差', '验证机械能守恒', '伏安法', '测电动势与内阻'],
    lessons: [
      {
        slug: 'mechanics-experiments',
        title: '力学实验的核心方法',
        summary: '纸带求速度与加速度、平衡摩擦力、验证机械能守恒与动量守恒，抓住原理与误差。',
        duration: 30,
        level: '中档',
        tags: ['打点计时器', '逐差法', '验证机械能守恒', '动量守恒实验'],
      },
      {
        slug: 'electric-experiments',
        title: '电学实验设计与满分规范',
        summary: '伏安法内外接、测电源电动势与内阻的系统误差，以及计算题「五步满分表达」。',
        duration: 35,
        level: '压轴',
        tags: ['伏安法', '测电源电动势与内阻', '误差分析', '规范表达'],
      },
    ],
  },
];

export const MODULE_MAP = new Map<ModuleId, ModuleDef>(MODULES.map((module) => [module.id, module]));

export function getModule(id: ModuleId): ModuleDef {
  const module = MODULE_MAP.get(id);
  if (!module) throw new Error(`未知模块：${id}`);
  return module;
}

export interface LessonWithModule extends LessonMeta {
  moduleId: ModuleId;
  moduleTitle: string;
  moduleIndex: string;
  order: number;
}

export const LESSONS: LessonWithModule[] = MODULES.flatMap((module) =>
  module.lessons.map((lesson, index) => ({
    ...lesson,
    moduleId: module.id,
    moduleTitle: module.title,
    moduleIndex: module.index,
    order: Number(module.index.slice(0, 2)) * 2 - 1 + index,
  })),
);

export const LESSON_MAP = new Map<string, LessonWithModule>(LESSONS.map((lesson) => [lesson.slug, lesson]));

export function getLesson(slug: string): LessonWithModule {
  const lesson = LESSON_MAP.get(slug);
  if (!lesson) throw new Error(`未知微课：${slug}`);
  return lesson;
}
