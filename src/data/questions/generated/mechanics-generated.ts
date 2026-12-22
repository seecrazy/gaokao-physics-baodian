import type { Question } from '../../types';
import {
  generateModuleQuestions,
  STANDARD_FILL_TIERS,
  STANDARD_MULTI_TIERS,
  STANDARD_SINGLE_TIERS,
  STANDARD_SOLVE_TIERS,
  type MultiSpec,
  type NumericSpec,
  type SolveSpec,
} from './factory';

const numericSpecs: NumericSpec[] = [
  {
    lessonId: 'linear-motion',
    stem: (v) =>
      `一物体以 $v_0=${v.v0}\\,\\mathrm{m/s}$ 的初速度沿直线做匀加速运动，加速度 $a=${v.a}\\,\\mathrm{m/s^2}$，经过 $t=${v.t}\\,\\mathrm{s}$，求这段时间内的位移。`,
    vars: (i) => ({ v0: 10 + 2 * i, a: 2 + (i % 4), t: 2 + (i % 5) }),
    value: (v) => v.v0 * v.t + 0.5 * v.a * v.t * v.t,
    unit: 'm',
    distractors: (_v, value) => [value * 0.5, value * 1.5, value + 10],
    solution: (v, value) =>
      `由匀变速直线运动位移公式 $x=v_0t+\\frac12at^2$，代入 $v_0=${v.v0}\\,\\mathrm{m/s}$、$a=${v.a}\\,\\mathrm{m/s^2}$、$t=${v.t}\\,\\mathrm{s}$，得 $x=${value}\\,\\mathrm{m}$。`,
    hint: '直接使用匀变速直线运动的位移公式，注意初速度与加速度同向。',
    mistake: '漏掉 $\\frac12at^2$ 项，或把时间平方漏写。',
  },
  {
    lessonId: 'newton-models',
    stem: (v) =>
      `质量为 $m=${v.m}\\,\\mathrm{kg}$ 的物体放在水平地面上，物体与地面间的动摩擦因数 $\\mu=${v.mu}$。用大小为 $F=${v.F}\\,\\mathrm{N}$ 的水平拉力拉动物体，取 $g=10\\,\\mathrm{m/s^2}$，求物体的加速度大小。`,
    vars: (i) => ({ m: 2 + (i % 5), F: 12 + 2 * i, mu: 0.2 }),
    value: (v) => (v.F - v.mu * v.m * 10) / v.m,
    unit: 'm/s^2',
    distractors: (v, value) => [v.F / v.m, value + 1, Math.max(0, value - 1)],
    solution: (v, value) =>
      `支持力 $N=mg=${v.m * 10}\\,\\mathrm{N}$，滑动摩擦力 $f=\\mu N=${v.mu * v.m * 10}\\,\\mathrm{N}$。由牛顿第二定律 $F-f=ma$，得 $a=\\frac{F-f}{m}=${value}\\,\\mathrm{m/s^2}$。`,
    hint: '先求支持力和滑动摩擦力，再用牛顿第二定律求加速度。',
    mistake: '把拉力直接当作合力，忽略摩擦力。',
  },
  {
    lessonId: 'linear-motion',
    stem: (v) =>
      `汽车以 $v_0=${v.v0}\\,\\mathrm{m/s}$ 的速度在平直公路上行驶，紧急刹车后做匀减速直线运动，加速度大小为 $a=${v.a}\\,\\mathrm{m/s^2}$。求汽车从刹车到停止所通过的位移。`,
    vars: (i) => ({ v0: 12 + 2 * i, a: 3 + (i % 4) }),
    value: (v) => (v.v0 * v.v0) / (2 * v.a),
    unit: 'm',
    distractors: (_v, value) => [value * 0.5, value * 1.5, value + 10],
    solution: (v, value) =>
      `刹车到停止的末速度为零，由 $0-v_0^2=-2ax$ 得 $x=\\frac{v_0^2}{2a}=\\frac{${v.v0}^2}{2\\times ${v.a}}\\,\\mathrm{m}=${value}\\,\\mathrm{m}$。`,
    hint: '刹车问题先确认汽车在所求时间内是否已经停止；本题直接求停止距离。',
    mistake: '把刹车时间当成已知量，或把加速度的正负号代错。',
  },
];

const multiSpecs: MultiSpec[] = [
  {
    lessonId: 'linear-motion',
    stem: (v) =>
      `一质点沿直线运动，其速度—时间图像为：$0\\sim ${v.t1}\\,\\mathrm{s}$ 内速度由 $0$ 均匀增大到 $${v.vmax}\\,\\mathrm{m/s}$，随后 $${v.t2}\\,\\mathrm{s}$ 内保持该速度不变，最后 $${v.t3}\\,\\mathrm{s}$ 内均匀减小到 $0$。下列说法正确的是（　　）`,
    vars: (i) => ({ vmax: 4 + 2 * i, t1: 2 + (i % 3), t2: 2 + (i % 3), t3: 2 + (i % 3) }),
    statements: (v) => {
      const total = 0.5 * v.vmax * v.t1 + v.vmax * v.t2 + 0.5 * v.vmax * v.t3;
      return [
        { text: `$0\\sim ${v.t1}\\,\\mathrm{s}$ 内加速度大小为 $${v.vmax / v.t1}\\,\\mathrm{m/s^2}$`, correct: true },
        { text: `全过程总位移为 $${total}\\,\\mathrm{m}$`, correct: true },
        { text: `中间 $${v.t2}\\,\\mathrm{s}$ 内质点做匀加速直线运动`, correct: false },
        { text: `全过程平均速度等于 $${v.vmax / 2}\\,\\mathrm{m/s}$`, correct: false },
      ];
    },
    solution: (v) => {
      const total = 0.5 * v.vmax * v.t1 + v.vmax * v.t2 + 0.5 * v.vmax * v.t3;
      return `$0\\sim ${v.t1}\\,\\mathrm{s}$ 内加速度 $a=\\frac{${v.vmax}}{${v.t1}}\\,\\mathrm{m/s^2}$，A 正确。全过程位移等于图线与时间轴围成的面积，即 $${total}\\,\\mathrm{m}$，B 正确。中间阶段速度不变，是匀速直线运动，C 错误。平均速度 $\\bar v=\\frac{${total}}{${v.t1 + v.t2 + v.t3}}\\,\\mathrm{m/s}$，不等于 $${v.vmax / 2}\\,\\mathrm{m/s}$，D 错误。`;
    },
    hint: 'v-t 图像的斜率表示加速度，图线与时间轴围成的面积表示位移。',
    mistake: '把中间匀速阶段误认为匀加速，或用 $v_{\\max}/2$ 代替全过程平均速度。',
  },
  {
    lessonId: 'newton-models',
    stem: (v) =>
      `质量为 $m=${v.m}\\,\\mathrm{kg}$ 的物体放在水平地面上，物体与地面间的动摩擦因数 $\\mu=${v.mu}$。用大小为 $F=${v.F}\\,\\mathrm{N}$ 的水平拉力拉动物体，取 $g=10\\,\\mathrm{m/s^2}$。下列说法正确的是（　　）`,
    vars: (i) => ({ m: 2 + (i % 4), F: 12 + 2 * i, mu: 0.2 }),
    statements: (v) => [
      { text: `地面对物体的支持力大小为 $${v.m * 10}\\,\\mathrm{N}$`, correct: true },
      { text: `物体所受滑动摩擦力大小为 $${v.mu * v.m * 10}\\,\\mathrm{N}$`, correct: true },
      { text: `物体所受合力大小为 $${v.F}\\,\\mathrm{N}$`, correct: false },
      { text: `物体的加速度大小为 $${v.F / v.m}\\,\\mathrm{m/s^2}$`, correct: false },
    ],
    solution: (v) => {
      const acceleration = (v.F - v.mu * v.m * 10) / v.m;
      return `竖直方向平衡，支持力 $N=mg=${v.m * 10}\\,\\mathrm{N}$，A 正确。滑动摩擦力 $f=\\mu N=${v.mu * v.m * 10}\\,\\mathrm{N}$，B 正确。水平方向合力为 $F-f=${v.F - v.mu * v.m * 10}\\,\\mathrm{N}$，不是 $${v.F}\\,\\mathrm{N}$，C 错误。加速度 $a=\\frac{F-f}{m}=${acceleration}\\,\\mathrm{m/s^2}$，不是 $${v.F / v.m}\\,\\mathrm{m/s^2}$，D 错误。`;
    },
    hint: '先做受力分析，再判断每个选项对应的力或加速度。',
    mistake: '忽略摩擦力，或把支持力误写成 $mg+F$。',
  },
];

const solveSpecs: SolveSpec[] = [
  {
    lessonId: 'linear-motion',
    stem: (v) =>
      `甲车以 $v_0=${v.v0}\\,\\mathrm{m/s}$ 的速度在平直公路上匀速行驶，经过停在路边的乙车时，乙车立即以 $a=${v.a}\\,\\mathrm{m/s^2}$ 的加速度沿同方向匀加速启动。求：`,
    vars: (i) => ({ v0: 10 + 2 * i, a: 1 + (i % 3) }),
    steps: [
      {
        ask: '乙车追上甲车之前，两车之间的最大距离',
        value: (v) => (v.v0 * v.v0) / (2 * v.a),
        unit: 'm',
        solution: (v, value) =>
          `两车速度相等时距离最大，$at_1=v_0$，得 $t_1=\\frac{v_0}{a}=\\frac{${v.v0}}{${v.a}}\\,\\mathrm{s}$。最大距离 $\\Delta x=\\frac{v_0^2}{2a}=${value}\\,\\mathrm{m}$。`,
      },
      {
        ask: '乙车追上甲车所需的时间',
        value: (v) => (2 * v.v0) / v.a,
        unit: 's',
        solution: (_v, value) =>
          `追上时两车位移相等：$v_0t=\\frac12at^2$，解得 $t=\\frac{2v_0}{a}=${value}\\,\\mathrm{s}$（舍去 $t=0$）。`,
      },
    ],
    hint: '追上前速度相等时距离最大；追上时两车位移相等。',
    mistake: '误认为乙车速度达到甲车速度时追上甲车，或解二次方程后不取舍。',
  },
  {
    lessonId: 'newton-models',
    stem: (v) =>
      `倾角 $\\theta=37^\\circ$ 的足够长斜面固定在水平面上，质量 $m=${v.m}\\,\\mathrm{kg}$ 的物块从斜面顶端由静止释放，物块与斜面间的动摩擦因数 $\\mu=${v.mu}$。取 $g=10\\,\\mathrm{m/s^2}$，$\\sin37^\\circ=0.6$，$\\cos37^\\circ=0.8$。求：`,
    vars: (i) => ({ m: 1 + (i % 3), mu: 0.2 + 0.1 * (i % 3), t: 2 + i }),
    steps: [
      {
        ask: '物块沿斜面下滑的加速度大小',
        value: (v) => 6 - 8 * v.mu,
        unit: 'm/s^2',
        solution: (_v, value) =>
          `沿斜面方向，重力分力 $mg\\sin37^\\circ$ 向下，摩擦力 $\\mu mg\\cos37^\\circ$ 向上，故 $a=g(\\sin37^\\circ-\\mu\\cos37^\\circ)=${value}\\,\\mathrm{m/s^2}$。`,
      },
      {
        ask: (v) => `由静止释放后 $t=${v.t}\\,\\mathrm{s}$ 内下滑的位移`,
        value: (v) => 0.5 * (6 - 8 * v.mu) * v.t * v.t,
        unit: 'm',
        solution: (v, value) =>
          `由 $x=\\frac12at^2$，代入 $a=${6 - 8 * v.mu}\\,\\mathrm{m/s^2}$、$t=${v.t}\\,\\mathrm{s}$，得 $x=${value}\\,\\mathrm{m}$。`,
      },
    ],
    hint: '沿斜面方向列牛顿第二定律，注意摩擦力方向与相对运动方向相反。',
    mistake: '把重力直接当作沿斜面的合力，或把 $\cos\theta$ 与 $\sin\theta$ 用反。',
  },
  {
    lessonId: 'newton-models',
    stem: (v) =>
      `光滑水平面上，质量 $m_A=${v.m1}\\,\\mathrm{kg}$ 的物体 A 与质量 $m_B=${v.m2}\\,\\mathrm{kg}$ 的物体 B 用轻绳水平相连。用 $F=${v.F}\\,\\mathrm{N}$ 的水平恒力向右拉物体 B，使 A、B 一起向右加速运动。求：`,
    vars: (i) => ({ m1: 2 + (i % 4), m2: 3 + (i % 4), F: 20 + 2 * i }),
    steps: [
      {
        ask: 'A、B 一起运动的加速度大小',
        value: (v) => v.F / (v.m1 + v.m2),
        unit: 'm/s^2',
        solution: (_v, value) =>
          `把 A、B 视为整体，水平方向只受拉力 $F$，故 $a=\\frac{F}{m_A+m_B}=${value}\\,\\mathrm{m/s^2}$。`,
      },
      {
        ask: '轻绳中的张力大小',
        value: (v) => (v.m1 * v.F) / (v.m1 + v.m2),
        unit: 'N',
        solution: (_v, value) =>
          `隔离 A，水平方向只受绳的张力 $T$，故 $T=m_Aa=${value}\\,\\mathrm{N}$。`,
      },
    ],
    hint: '先用整体法求加速度，再隔离 A 求绳的张力。',
    mistake: '隔离 B 时漏掉拉力 $F$，或把整体加速度算成 $F/m_A$。',
  },
  {
    lessonId: 'linear-motion',
    stem: (v) =>
      `一辆汽车从静止开始以 $a_1=${v.a1}\\,\\mathrm{m/s^2}$ 匀加速行驶 $t_1=${v.t1}\\,\\mathrm{s}$，随后以 $a_2=${v.a2}\\,\\mathrm{m/s^2}$ 匀减速行驶 $t_2=${v.t2}\\,\\mathrm{s}$。求：`,
    vars: (i) => ({
      a1: 2 + (i % 3),
      t1: 3 + i,
      a2: 1 + (i % 2),
      t2: 2 + (i % 3),
    }),
    steps: [
      {
        ask: '汽车在加速阶段末的速度大小',
        value: (v) => v.a1 * v.t1,
        unit: 'm/s',
        solution: (_v, value) => `由 $v=a_1t_1$，得 $v=${value}\\,\\mathrm{m/s}$。`,
      },
      {
        ask: '加速阶段的位移',
        value: (v) => 0.5 * v.a1 * v.t1 * v.t1,
        unit: 'm',
        solution: (_v, value) => `由 $x_1=\\frac12a_1t_1^2$，得 $x_1=${value}\\,\\mathrm{m}$。`,
      },
      {
        ask: '减速阶段的位移',
        value: (v) => v.a1 * v.t1 * v.t2 - 0.5 * v.a2 * v.t2 * v.t2,
        unit: 'm',
        solution: (v, value) =>
          `减速阶段初速度为 $v=${v.a1 * v.t1}\\,\\mathrm{m/s}$，由 $x_2=vt_2-\\frac12a_2t_2^2$，得 $x_2=${value}\\,\\mathrm{m}$。`,
      },
      {
        ask: '全过程的总位移',
        value: (v) => 0.5 * v.a1 * v.t1 * v.t1 + v.a1 * v.t1 * v.t2 - 0.5 * v.a2 * v.t2 * v.t2,
        unit: 'm',
        solution: (_v, value) => `总位移 $x=x_1+x_2=${value}\\,\\mathrm{m}$。`,
      },
    ],
    hint: '分阶段处理：先算加速阶段末速度，再把该速度作为减速阶段初速度。',
    mistake: '减速阶段仍从静止开始套公式，或把加速度方向的正负号弄错。',
  },
];

export const mechanicsGeneratedQuestions: Question[] = generateModuleQuestions({
  moduleId: 'mechanics',
  startId: 25,
  numericSpecs,
  multiSpecs,
  solveSpecs,
  solveCounts: [11, 11, 11, 10],
  solveScores: [...Array(15).fill(10), ...Array(14).fill(12), ...Array(14).fill(16)],
  singleTiers: STANDARD_SINGLE_TIERS,
  fillTiers: STANDARD_FILL_TIERS,
  multiTiers: STANDARD_MULTI_TIERS,
  solveTiers: STANDARD_SOLVE_TIERS,
});
