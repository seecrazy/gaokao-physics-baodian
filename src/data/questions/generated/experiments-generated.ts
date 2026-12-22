import type { Question } from '../../types';
import {
  EXPERIMENT_SOLVE_TIERS,
  fmt,
  generateModuleQuestions,
  STANDARD_FILL_TIERS,
  STANDARD_MULTI_TIERS,
  STANDARD_SINGLE_TIERS,
  type MultiSpec,
  type NumericSpec,
  type SolveSpec,
} from './factory';

const numericSpecs: NumericSpec[] = [
  {
    lessonId: 'mechanics-experiments',
    stem: (v) =>
      `在“探究匀变速直线运动”的实验中，打点计时器打出的纸带上相邻两个计数点间的时间间隔为 $T=0.10\\,\\mathrm{s}$。测得连续两段位移 $x_1=${v.x1}\\,\\mathrm{m}$、$x_2=${v.x2}\\,\\mathrm{m}$。求小车的加速度大小。`,
    vars: (i) => ({ x1: 0.02 + 0.002 * i, x2: 0.03 + 0.002 * i }),
    value: (v) => (v.x2 - v.x1) / 0.01,
    unit: 'm/s^2',
    distractors: (_v, value) => [value * 0.5, value * 2, value + 1],
    solution: (v, value) =>
      `由逐差公式 $x_2-x_1=aT^2$，得 $a=\\frac{x_2-x_1}{T^2}=\\frac{${v.x2}-${v.x1}}{0.10^2}\\,\\mathrm{m/s^2}=${value}\\,\\mathrm{m/s^2}$。`,
    hint: '匀变速直线运动中，连续相等时间间隔内的位移差等于 $aT^2$。',
    mistake: '把 $T=0.10\\,\\mathrm{s}$ 平方漏掉，或把位移差写成 $x_1-x_2$。',
  },
  {
    lessonId: 'mechanics-experiments',
    stem: (v) =>
      `打点计时器纸带上相邻计数点间的时间间隔 $T=0.10\\,\\mathrm{s}$。测得某两点间的位移 $x_1=${v.x1}\\,\\mathrm{m}$，再隔一个计数点的位移 $x_2=${v.x2}\\,\\mathrm{m}$。求这两点间平均速度的大小。`,
    vars: (i) => ({ x1: 0.02 + 0.002 * i, x2: 0.03 + 0.002 * i }),
    value: (v) => (v.x2 - v.x1) / 0.2,
    unit: 'm/s',
    distractors: (_v, value) => [value * 0.5, value * 2, value + 1],
    solution: (_v, value) =>
      `两点间的时间间隔为 $2T=0.20\\,\\mathrm{s}$，平均速度 $\\bar v=\\frac{x_2-x_1}{2T}=${value}\\,\\mathrm{m/s}$。`,
    hint: '平均速度等于位移除以对应时间，注意“隔一个计数点”对应 $2T$。',
    mistake: '把时间间隔仍按 $T$ 计算，或把位移差写成单个位移。',
  },
  {
    lessonId: 'electric-experiments',
    stem: (v) =>
      `用伏安法测量一段导体的电阻，测得导体两端电压 $U=${v.U}\\,\\mathrm{V}$，通过导体的电流 $I=${v.I}\\,\\mathrm{A}$。求这段导体的电阻。`,
    vars: (i) => ({ U: 2 + 0.1 * i, I: 0.2 + 0.01 * i }),
    value: (v) => v.U / v.I,
    unit: '\\Omega',
    distractors: (_v, value) => [value * 0.5, value * 2, value + 10],
    solution: (v, value) => `由欧姆定律 $R=\\frac{U}{I}=\\frac{${v.U}}{${v.I}}\\,\\Omega=${value}\\,\\Omega$。`,
    hint: '伏安法测电阻用 $R=U/I$，注意电压和电流要对应同一段导体。',
    mistake: '把电阻写成 $I/U$，或把电压、电流的单位换算错。',
  },
];

const multiSpecs: MultiSpec[] = [
  {
    lessonId: 'mechanics-experiments',
    stem: (v) =>
      `在“探究加速度与力、质量的关系”实验中，小车质量 $M=${v.M}\\,\\mathrm{kg}$，砂和砂桶的总质量 $m=${v.m}\\,\\mathrm{kg}$，取 $g=10\\,\\mathrm{m/s^2}$。下列说法正确的是（　　）`,
    vars: (i) => ({ M: 0.5 + 0.1 * i, m: 0.02 + 0.01 * (i % 4) }),
    statements: (v) => [
      { text: '平衡摩擦力时，不应把砂桶挂在小车上', correct: true },
      { text: '实验中应使砂和砂桶的总质量远小于小车质量', correct: true },
      { text: `砂和砂桶总重力大小约为 $${fmt(v.m * 10)}\\,\\mathrm{N}$，可近似作为绳的拉力`, correct: true },
      { text: '每次改变小车质量后，都必须重新平衡摩擦力', correct: false },
    ],
    solution: (v) =>
      `平衡摩擦力时只让小车拖着纸带在木板上运动，不挂砂桶，A 正确。只有砂和砂桶总质量远小于小车质量时，绳的拉力才近似等于砂和砂桶的总重力，B 正确。砂和砂桶总重力 $mg=${fmt(v.m * 10)}\\,\\mathrm{N}$，C 正确。改变小车质量不影响重力沿斜面的分力与摩擦力的平衡关系，不需要重新平衡摩擦力，D 错误。`,
    hint: '本实验的两个关键：平衡摩擦力时不挂砂桶；砂和砂桶总质量远小于小车质量。',
    mistake: '认为改变小车质量后必须重新平衡摩擦力，或把砂桶总重力与绳的拉力处处等同。',
  },
  {
    lessonId: 'electric-experiments',
    stem: (v) =>
      `在“测量电源电动势和内阻”的实验中，测得电源电动势 $E=${v.E}\\,\\mathrm{V}$、内阻 $r=${v.r}\\,\\Omega$。下列说法正确的是（　　）`,
    vars: (i) => ({ E: 3 + 0.1 * i, r: 0.5 + 0.1 * (i % 5) }),
    statements: (v) => [
      { text: '电压表应并联在电源两端', correct: true },
      { text: '电流表应串联在干路中', correct: true },
      { text: `若外电路短路，通过电源的电流理论上为 $${fmt(v.E / v.r)}\\,\\mathrm{A}$`, correct: true },
      { text: '作 $U-I$ 图像，纵截距表示电源内阻', correct: false },
    ],
    solution: (v) =>
      `测量电源电动势和内阻时，电压表测路端电压，应并联在电源两端，A 正确。电流表测干路电流，应串联在干路中，B 正确。外电路短路时 $I_{\\text{短}}=\\frac{E}{r}=${fmt(v.E / v.r)}\\,\\mathrm{A}$，C 正确。由 $U=E-Ir$，$U-I$ 图像的纵截距表示电源电动势，斜率的绝对值表示内阻，D 错误。`,
    hint: '由闭合电路欧姆定律 $U=E-Ir$ 理解图像的纵截距与斜率。',
    mistake: '忽略电流表内阻对图像斜率的影响，或把纵截距当作内阻。',
  },
];

const solveSpecs: SolveSpec[] = [
  {
    lessonId: 'mechanics-experiments',
    stem: (v) =>
      `在“探究匀变速直线运动”实验中，打点计时器打出的纸带上相邻计数点间的时间间隔 $T=0.10\\,\\mathrm{s}$。测得 $AB=${v.ab}\\,\\mathrm{m}$、$BC=${v.bc}\\,\\mathrm{m}$、$CD=${v.cd}\\,\\mathrm{m}$、$DE=${v.de}\\,\\mathrm{m}$。求：`,
    vars: (i) => ({
      ab: 0.020 + 0.001 * i,
      bc: 0.024 + 0.001 * i,
      cd: 0.028 + 0.001 * i,
      de: 0.032 + 0.001 * i,
    }),
    steps: [
      {
        ask: '小车的加速度大小',
        value: (v) => ((v.cd + v.de) - (v.ab + v.bc)) / (4 * 0.01),
        unit: 'm/s^2',
        solution: (_v, value) =>
          `用逐差法 $a=\\frac{(CD+DE)-(AB+BC)}{4T^2}=${value}\\,\\mathrm{m/s^2}$。`,
      },
      {
        ask: '打 $B$ 点时小车的瞬时速度大小',
        value: (v) => (v.ab + v.bc) / 0.2,
        unit: 'm/s',
        solution: (_v, value) => `$B$ 点速度等于 $AC$ 段平均速度：$v_B=\\frac{AB+BC}{2T}=${value}\\,\\mathrm{m/s}$。`,
      },
    ],
    hint: '加速度用逐差法，瞬时速度用相邻两点间的平均速度代替。',
    mistake: '逐差法分母漏掉 4，或把 $B$ 点速度用 $AB$ 段单独计算。',
  },
  {
    lessonId: 'mechanics-experiments',
    stem: (v) =>
      `在“验证动量守恒定律”实验中，入射小球质量 $m_1=${v.m1}\\,\\mathrm{kg}$，被碰小球质量 $m_2=${v.m2}\\,\\mathrm{kg}$。碰前入射小球速度 $v_1=${v.v1}\\,\\mathrm{m/s}$，碰后入射小球速度 $v_1'=${v.v1p}\\,\\mathrm{m/s}$，被碰小球速度 $v_2'=${v.v2p}\\,\\mathrm{m/s}$。求：`,
    vars: (i) => ({ m1: 0.2, m2: 0.1, v1: 1.0 + 0.05 * i, v1p: 0.3, v2p: 1.4 + 0.05 * i }),
    steps: [
      {
        ask: '碰前系统的总动量',
        value: (v) => v.m1 * v.v1,
        unit: 'kg\\cdot m/s',
        solution: (_v, value) => `碰前总动量 $p=m_1v_1=${value}\\,\\mathrm{kg\\cdot m/s}$。`,
      },
      {
        ask: '碰后系统的总动量',
        value: (v) => v.m1 * v.v1p + v.m2 * v.v2p,
        unit: 'kg\\cdot m/s',
        solution: (_v, value) => `碰后总动量 $p'=m_1v_1'+m_2v_2'=${value}\\,\\mathrm{kg\\cdot m/s}$。`,
      },
      {
        ask: '在误差允许范围内，碰前、碰后总动量的相对偏差',
        value: (v) =>
          Math.abs(v.m1 * v.v1 - (v.m1 * v.v1p + v.m2 * v.v2p)) / (v.m1 * v.v1),
        unit: '',
        solution: (_v, value) => `相对偏差 $\\frac{|p-p'|}{p}=${value}$，若在误差允许范围内即可验证动量守恒。`,
      },
    ],
    hint: '分别计算碰前、碰后系统总动量，再比较相对偏差。',
    mistake: '漏掉某个小球的质量，或把碰后速度的方向取错。',
  },
  {
    lessonId: 'electric-experiments',
    stem: (v) =>
      `用伏安法测量电阻 $R_x$，电压表示数 $U=${v.U}\\,\\mathrm{V}$，电流表示数 $I=${v.I}\\,\\mathrm{A}$。已知电流表内阻 $R_A=${v.RA}\\,\\Omega$，采用电流表内接法。求：`,
    vars: (i) => ({ U: 3 + 0.1 * i, I: 0.3 + 0.01 * i, RA: 0.5 }),
    steps: [
      {
        ask: '由电压表和电流表示数直接计算出的电阻',
        value: (v) => v.U / v.I,
        unit: '\\Omega',
        solution: (_v, value) => `测量值 $R_{\\text{测}}=\\frac{U}{I}=${value}\\,\\Omega$。`,
      },
      {
        ask: '待测电阻的真实值',
        value: (v) => v.U / v.I - v.RA,
        unit: '\\Omega',
        solution: (_v, value) => `电流表内接时 $R_{\\text{测}}=R_x+R_A$，故 $R_x=${value}\\,\\Omega$。`,
      },
      {
        ask: '测量值相对真实值的相对误差',
        value: (v) => v.RA / (v.U / v.I - v.RA),
        unit: '',
        solution: (_v, value) => `相对误差 $\\frac{R_A}{R_x}=${value}$。`,
      },
    ],
    hint: '电流表内接时，电压表测量的是待测电阻与电流表串联后的总电压。',
    mistake: '把电流表内阻加到测量值上，或把内接、外接的误差方向弄反。',
  },
  {
    lessonId: 'mechanics-experiments',
    stem: (v) =>
      `用单摆测量重力加速度，摆长为 $L=${v.L}\\,\\mathrm{m}$，测得完成 $n=50$ 次全振动的时间为 $t=${v.t}\\,\\mathrm{s}$。取 $\\pi^2=9.87$。求：`,
    vars: (i) => ({ L: 0.8 + 0.01 * i, t: 90 + 0.2 * i }),
    steps: [
      {
        ask: '单摆的周期',
        value: (v) => v.t / 50,
        unit: 's',
        solution: (v, value) => `周期 $T=\\frac{t}{n}=\\frac{${v.t}}{50}\\,\\mathrm{s}=${value}\\,\\mathrm{s}$。`,
      },
      {
        ask: '当地重力加速度的测量值',
        value: (v) => (4 * 9.87 * v.L) / (v.t / 50) ** 2,
        unit: 'm/s^2',
        solution: (_v, value) => `由 $T=2\\pi\\sqrt{\\frac{L}{g}}$ 得 $g=\\frac{4\\pi^2L}{T^2}=${value}\\,\\mathrm{m/s^2}$。`,
      },
      {
        ask: '若摆长测量值比真实值短了 $0.01\\,\\mathrm{m}$，按该测量值算出的重力加速度',
        value: (v) => (4 * 9.87 * (v.L - 0.01)) / (v.t / 50) ** 2,
        unit: 'm/s^2',
        solution: (_v, value) =>
          `摆长偏短会使 $g$ 的测量值偏小，按 $L-0.01\\,\\mathrm{m}$ 计算得 $g'=${value}\\,\\mathrm{m/s^2}$，小于真实值。`,
      },
    ],
    hint: '周期等于总时间除以全振动次数；单摆公式 $T=2\\pi\\sqrt{L/g}$。',
    mistake: '把 50 次全振动的时间当作一次周期，或把摆长与周期关系写反。',
  },
];

export const experimentsGeneratedQuestions: Question[] = generateModuleQuestions({
  moduleId: 'experiments',
  startId: 33,
  numericSpecs,
  multiSpecs,
  solveSpecs,
  solveCounts: [12, 12, 12, 11],
  solveScores: Array.from({ length: 47 }, () => 8),
  singleTiers: STANDARD_SINGLE_TIERS,
  fillTiers: STANDARD_FILL_TIERS,
  multiTiers: STANDARD_MULTI_TIERS,
  solveTiers: EXPERIMENT_SOLVE_TIERS,
});
