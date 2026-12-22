export const SITE = {
  name: '高考物理满分宝典',
  shortName: '满分宝典',
  english: 'Physics Full-Score Fieldbook',
  tagline: '把会做的全做对，把难的拆成会做的。',
  description:
    '面向新高考物理的满分训练系统：16 题诊断、16 节核心微课、1500 道原创精编题、200 套 100 分仿真模考、草稿纸手写演算、错题间隔复习与公式速查。无需登录，数据仅保存在本机。',
};

export interface NavItem {
  href: string;
  label: string;
  shortLabel?: string;
}

export const NAV_ITEMS: NavItem[] = [
  { href: '/path', label: '满分路线', shortLabel: '路线' },
  { href: '/map', label: '知识地图', shortLabel: '地图' },
  { href: '/practice', label: '专项训练', shortLabel: '训练' },
  { href: '/mock', label: '仿真模考', shortLabel: '模考' },
  { href: '/review', label: '错题本', shortLabel: '错题' },
  { href: '/formulas', label: '公式速查', shortLabel: '公式' },
];

export const MOBILE_TABS: NavItem[] = [
  { href: '/', label: '首页', shortLabel: '首页' },
  { href: '/path', label: '满分路线', shortLabel: '路线' },
  { href: '/practice', label: '专项训练', shortLabel: '训练' },
  { href: '/review', label: '错题本', shortLabel: '错题' },
];

export const FOOTER_GROUPS: Array<{ title: string; links: NavItem[] }> = [
  {
    title: '训练闭环',
    links: [
      { href: '/diagnose', label: '满分诊断' },
      { href: '/practice', label: '专项训练' },
      { href: '/mock', label: '仿真模考' },
      { href: '/review', label: '错题本' },
    ],
  },
  {
    title: '学习内容',
    links: [
      { href: '/path', label: '满分路线' },
      { href: '/map', label: '知识地图' },
      { href: '/formulas', label: '公式速查' },
      { href: '/progress', label: '学习报告' },
    ],
  },
  {
    title: '使用说明',
    links: [
      { href: '/about', label: '关于与说明' },
      { href: '/search', label: '全站搜索' },
    ],
  },
];

export interface Gate {
  index: string;
  title: string;
  english: string;
  standard: string;
  signal: string;
  training: string;
  href: string;
  linkLabel: string;
}

export const FIVE_GATES: Gate[] = [
  {
    index: '01',
    title: '概念关',
    english: 'Define it',
    standard: '能用自己的话定义概念，说出适用条件，并举出一个反例或边界情形。',
    signal: '公式会背，但被问“为什么”就卡住；题目换个说法就不认识。',
    training: '读完每节微课的“核心重构”后合上页面，用三句话默写概念、条件和反例。',
    href: '/map',
    linkLabel: '回到知识地图',
  },
  {
    index: '02',
    title: '模型关',
    english: 'Recognize it',
    standard: '读完题干能圈出研究对象、物理过程、关键参量和临界词，并匹配到标准模型。',
    signal: '题做得慢，常常不是不会算，而是不知道“从哪下手”。',
    training: '按模块做中档专项，做完先写“触发词 → 模型”，再看解析。',
    href: '/practice?tier=medium&count=10',
    linkLabel: '练中档模型题',
  },
  {
    index: '03',
    title: '方法关',
    english: 'Choose it',
    standard: '能说清为什么用动能定理而不是动量守恒，为什么画 v-t 图而不是列方程组。',
    signal: '解析看得懂，自己做却想不到；方法总是“碰巧”选对。',
    training: '每道解答题在草稿纸顶部写一行“我选了什么规律、依据是什么”，再做自评。',
    href: '/practice?type=solve&count=6',
    linkLabel: '练解答题方法',
  },
  {
    index: '04',
    title: '计算关',
    english: 'Compute it',
    standard: '先字母后数值，量纲、单位、数量级和临界值四项检查形成肌肉记忆。',
    signal: '思路正确却总算错；单位漏写；结果明显不合理却没有发现。',
    training: '每次专项限时完成，草稿分区书写；错一题就记录错在符号、运算还是单位。',
    href: '/mock',
    linkLabel: '用仿真卷检验',
  },
  {
    index: '05',
    title: '规范关',
    english: 'Write it',
    standard: '解答题写全“对象、过程、原始方程、结果、讨论”，对照评分点能稳定拿满分。',
    signal: '答案对了却拿不到满分；步骤跳跃，阅卷老师找不到得分点。',
    training: '所有解答题先自评再看得分；若自评低于满分，把失分点写进错题本。',
    href: '/practice?type=solve&count=6',
    linkLabel: '规范表达训练',
  },
];

export interface RoutePhase {
  weeks: string;
  title: string;
  focus: string;
  tasks: string[];
}

export interface StartRoute {
  id: 'foundation' | 'steady' | 'full';
  name: string;
  targetScore: number;
  targetLabel: string;
  english: string;
  band: string;
  summary: string;
  weeklyPlan: string;
  phases: RoutePhase[];
  checkpoint: string;
}

export const START_ROUTES: StartRoute[] = [
  {
    id: 'foundation',
    name: '筑基路线',
    targetScore: 75,
    targetLabel: '目标 75 分',
    english: 'Foundation first',
    band: '诊断正确率低于 65%，或基础题经常丢分',
    summary: '先止损，再提速。把概念、公式条件和基础题正确率拉满，暂时不碰压轴。',
    weeklyPlan: '每周 5 天 × 40 分钟 + 周末 1 次 60 分钟复盘',
    phases: [
      {
        weeks: '第 1–2 周',
        title: '概念清零',
        focus: '先补诊断中最弱的两个模块，每节微课读完立刻做当堂 4 题。',
        tasks: ['每天 1 节微课 + 当堂检测', '错题当天归因，不隔夜', '公式先背条件，再记形式'],
      },
      {
        weeks: '第 3–5 周',
        title: '基础题稳拿',
        focus: '按模块刷完所有基础题，目标正确率稳定在 90% 以上，再进入中档。',
        tasks: ['每天 1 组 6 题基础专项', '每三天回看一次公式速查', '错题按 1 / 3 / 7 天复习'],
      },
      {
        weeks: '第 6–8 周',
        title: '中档题起步',
        focus: '把选择题中档题和实验题基础空拿下，完成第一次仿真模考并逐题自评。',
        tasks: ['每周 2 组中档专项', '完成 1 次完整仿真模考', '只精做解答题第（1）问'],
      },
    ],
    checkpoint: '第 4 周与第 8 周各重做一次满分诊断，目标正确率提升到 75% 以上。',
  },
  {
    id: 'steady',
    name: '进阶路线',
    targetScore: 88,
    targetLabel: '目标 88 分',
    english: 'From good to great',
    band: '诊断正确率 65%–84%，基础题较稳但中档题和规范表达常丢分',
    summary: '把“会做但做不全、做不快”的题变成稳定得分点，建立模型识别与自评习惯。',
    weeklyPlan: '每周 5 天 × 50 分钟 + 周末 1 次限时模考或专项',
    phases: [
      {
        weeks: '第 1–2 周',
        title: '漏洞定向修复',
        focus: '按诊断结果补最弱的两个模块，重点看母题精讲与评分点。',
        tasks: ['2 节微课 + 每组 8 题中档专项', '每道解答题必须自评', '建立“触发词 → 模型”清单'],
      },
      {
        weeks: '第 3–5 周',
        title: '中档题提速',
        focus: '限时完成选择题与实验题，把平均每题用时压到目标线以内。',
        tasks: ['隔天 1 组 10 题混合专项', '每周 2 道实验题自评', '错题本清零到期任务'],
      },
      {
        weeks: '第 6–8 周',
        title: '整卷与压轴前两问',
        focus: '每周 1 套仿真卷；计算题主攻前两问，压轴题按步骤拿分。',
        tasks: ['每周 1 次 75 分钟整卷', '模考后 24 小时内完成自评', '重做错题直到能独立讲清'],
      },
    ],
    checkpoint: '第 8 周模考目标 88 分以上，选择题错误不超过 1 题，解答题自评失分不超过 4 分。',
  },
  {
    id: 'full',
    name: '冲顶路线',
    targetScore: 100,
    targetLabel: '目标 100 分',
    english: 'Chase the last points',
    band: '诊断正确率 85% 以上，基础与中档较稳，偶尔在压轴、计算或规范上失分',
    summary: '不靠盲目刷量，靠“零失误 + 压轴拆解 + 满分表达”。把每一次失分都追到具体步骤。',
    weeklyPlan: '每周 5 天 × 60 分钟 + 周末 1 次整卷与复盘',
    phases: [
      {
        weeks: '第 1–2 周',
        title: '消灭偶发失分',
        focus: '重做全部压轴题和曾经失分的解答题，逐条核对评分点。',
        tasks: ['每天 2 道解答题规范书写', '整理“计算失误清单”', '限时选择 + 实验组合练'],
      },
      {
        weeks: '第 3–5 周',
        title: '压轴题模型拆解',
        focus: '专攻板块、传送带、带电粒子、电磁感应单杆四类综合模型，训练分段拿分。',
        tasks: ['每周 3 道压轴题分步自评', '每道题画过程图并标临界', '错题间隔复习不跳关'],
      },
      {
        weeks: '第 6–8 周',
        title: '考场节奏固化',
        focus: '每周 2 次 75 分钟仿真模考，固定时间分配、检查顺序和草稿分区。',
        tasks: ['模考严格计时不查资料', '自评误差控制在 2 分以内', '每周复盘一次时间分配'],
      },
    ],
    checkpoint: '连续两次仿真模考达到 95 分以上，且失分都能归因为具体步骤而非“粗心”。',
  },
];

export const EXAM_STEPS = [
  {
    index: '01',
    title: '读题建模',
    english: 'Model',
    text: '先圈研究对象和过程，再画受力/运动/电路示意图，标出已知量、临界词与所求量。',
  },
  {
    index: '02',
    title: '选律列式',
    english: 'Equations',
    text: '先确定规律与依据，再写原始方程；不跳步、不直接代数字，矢量先规定正方向。',
  },
  {
    index: '03',
    title: '求解校验',
    english: 'Check',
    text: '先解字母式，再代入数值；检查量纲、单位、数量级，以及临界条件是否满足。',
  },
  {
    index: '04',
    title: '规范落笔',
    english: 'Write',
    text: '对象、过程、原始方程、结果、讨论五项写清；让阅卷老师一眼看到每个得分点。',
  },
];

export const ANSWER_TEMPLATE = [
  {
    step: '定对象',
    text: '以谁为研究对象？是单个物体还是系统？',
    example: '以滑块和木板组成的系统为研究对象。',
  },
  {
    step: '明过程',
    text: '从哪个状态到哪个状态？过程中受什么力、做什么功？',
    example: '从滑块滑上木板到两者达到共同速度，水平方向不受外力。',
  },
  {
    step: '列原式',
    text: '写出规律名称和原始方程，不跳步；矢量式先规定正方向。',
    example: '取向右为正方向，由动量守恒定律：$mv_0=(m+M)v$。',
  },
  {
    step: '算结果',
    text: '先化简再代入，带单位；结果用字母或数值表示要明确。',
    example: '$v=2\\,\\mathrm{m/s}$，方向水平向右。',
  },
  {
    step: '作讨论',
    text: '临界、多解、取值范围和方向要说明；检验结果是否符合物理情境。',
    example: '滑块未滑离木板，需满足 $\\Delta s\\le L$；本题 $\\Delta s=6\\,\\mathrm{m}$。',
  },
];

export const SAMPLE_ANSWER = {
  eyebrow: 'Scoring points · 评分点拆解',
  title: '一道 10 分题，分是怎么拿稳的？',
  prompt:
    '质量 $m=1\\,\\mathrm{kg}$ 的滑块以 $v_0=6\\,\\mathrm{m/s}$ 滑上静止在光滑水平面上、质量 $M=2\\,\\mathrm{kg}$ 的长木板，滑块与木板间动摩擦因数 $\\mu=0.2$，$g=10\\,\\mathrm{m/s^2}$，滑块始终未滑离木板。求两者共同速度及滑块相对木板滑动的距离。',
  rows: [
    {
      label: '定对象 · 明条件',
      detail: '滑块与木板组成系统，水平方向不受外力，取向右为正方向，从滑上到共速。',
      score: '2 分',
    },
    {
      label: '列原始方程',
      detail: '由动量守恒定律：$mv_0=(m+M)v$，解得 $v=2\\,\\mathrm{m/s}$，方向水平向右。',
      score: '2 分',
    },
    {
      label: '能量关系',
      detail: '由能量守恒，系统损失的机械能等于摩擦生热：$Q=\\frac12mv_0^2-\\frac12(m+M)v^2=12\\,\\mathrm{J}$。',
      score: '4 分',
    },
    {
      label: '求相对位移',
      detail: '由 $Q=\\mu mg\\Delta s$ 得 $\\Delta s=\\frac{12}{0.2\\times1\\times10}\\,\\mathrm{m}=6\\,\\mathrm{m}$，并检验 $\\Delta s\\le L$。',
      score: '2 分',
    },
  ],
  footer: '满分不是写得多，而是每个得分点都在它该在的位置。',
};

export const PAIN_POINTS = [
  {
    index: '01',
    title: '会，但总错',
    english: 'Careless?',
    body: '公式都认识，一到计算就符号错、单位漏、临界忘。表面是粗心，本质是过程没有被拆成可检查的步骤。',
    fix: '用“先字母、后数值、再量纲”的固定流程，把检查变成习惯。',
  },
  {
    index: '02',
    title: '懂，但很慢',
    english: 'Too slow?',
    body: '解析一看就懂，自己做却要试半天。不是题做得少，而是没有把题干关键词和标准模型连起来。',
    fix: '按模型做专项，每道题先写“触发词 → 规律”，再动笔计算。',
  },
  {
    index: '03',
    title: '难，但会慌',
    english: 'Stuck?',
    body: '压轴题文字一长就发懵，或者在一道卡题上耗掉十几分钟，后面的送分题反而没时间做。',
    fix: '学会分段拿分和果断跳过；压轴题先拿前两问，整卷按 75 分钟节奏演练。',
  },
];

export const CLOSED_LOOP = [
  { index: '01', title: '诊断定位', text: '16 题找出最该先补的三个模块', href: '/diagnose' },
  { index: '02', title: '路线规划', text: '按起点选路线，明确每周动作', href: '/path' },
  { index: '03', title: '微课重构', text: '核心方法 + 母题 + 评分点', href: '/map' },
  { index: '04', title: '专项训练', text: '按模块、难度、题型组题', href: '/practice' },
  { index: '05', title: '仿真模考', text: '75 分钟整卷，练节奏与自评', href: '/mock' },
  { index: '06', title: '错题复盘', text: '间隔复习，把错因真正改掉', href: '/review' },
];

export const EXAM_TIME_PLAN = [
  { segment: '选择题（10 题）', time: '18–22 分钟', advice: '单选控制在 90 秒内，多选不确定就保守少选，拿一半分。' },
  { segment: '实验题（2 题）', time: '12–15 分钟', advice: '先读问题再读图，注意有效数字、单位和“保留几位”。' },
  { segment: '计算题（3 题）', time: '30–35 分钟', advice: '前两题稳拿，压轴题分问作答；单题卡住超过 4 分钟先跳过。' },
  { segment: '检查与涂卡', time: '5 分钟', advice: '先查姓名填涂和未答题，再查符号、单位与临界讨论。' },
];

export const FAQ = [
  {
    q: '这些题目是历年高考真题吗？',
    a: '不是。站内 1500 道精编题、诊断题与 200 套仿真卷均为原创编写，标注为“原创精编”，不会冒充真题。它们按照新高考物理的题型结构、难度层级和常见模型设计，适合用来训练方法与节奏。',
  },
  {
    q: '只适用于某个省份吗？',
    a: '内容以新高考物理 100 分制的共同主干为主，覆盖力学、电磁学、热学、光学、近代物理与实验。不同省份的题量、选修模块和赋分细则存在差异，请以本省考试说明和学校要求为准。',
  },
  {
    q: '需要注册账号吗？学习记录存在哪里？',
    a: '不需要登录，也没有后端服务器。答题记录、错题本、诊断结果和模考记录只保存在当前浏览器的 localStorage 中。清除浏览器数据、更换设备或使用隐私模式会导致记录不可用，建议在学习报告页定期导出 JSON 备份。',
  },
  {
    q: '为什么解答题要自己评分？',
    a: '物理计算题的得分点在过程里。站内解答题给出参考答案、详细解析和逐条评分点，需要你对照自己的书面过程逐项勾选。诚实自评才能暴露“会但写不全”的问题，这也是从 80 分走向 90 分以上的关键训练。',
  },
  {
    q: '诊断多少分才算“满分水平”？',
    a: '诊断用于定位漏洞，不是考试预测。90% 以上说明基础与中档客观题较稳，可以进入压轴拆解和整卷节奏训练；低于 65% 则建议先走筑基路线，把基础题正确率稳定下来。任何分数都不构成成绩承诺。',
  },
  {
    q: '如何部署到 GitHub Pages？',
    a: '仓库内置 GitHub Actions 工作流。推送到 main 分支后，在仓库 Settings → Pages 中选择 GitHub Actions 作为来源，工作流会自动安装依赖、按 Pages 配置的站点地址与子路径构建并部署。',
  },
];

export const PRACTICE_COUNT_OPTIONS = [
  { value: 6, label: '6 题 · 约 10 分钟' },
  { value: 10, label: '10 题 · 约 18 分钟' },
  { value: 15, label: '15 题 · 约 25 分钟' },
  { value: 0, label: '全部匹配题' },
];

export const GOAL_LABELS: Record<'foundation' | 'steady' | 'full', string> = {
  foundation: '基础补齐 · 目标 75 分',
  steady: '稳中求进 · 目标 88 分',
  full: '冲刺满分 · 目标 100 分',
};

export const GOAL_TARGET: Record<'foundation' | 'steady' | 'full', number> = {
  foundation: 75,
  steady: 88,
  full: 100,
};
